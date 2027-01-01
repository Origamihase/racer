// Fritzlar, der Marktplatz, wie man ihn hinter dem Rolandsbrunnen sieht: das olivgrüne Fachwerkhaus, das alte Kaufhaus mit Erker und
// spitzem Helm, das graublaue Haus und an der Ecke das kleine schwarze.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Vorderwände stehen unten bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster } from './ortsbild-goerlitz.js';

const FARBE = {
  weiss: PUTZ.weiss[0], putz: FASSADE.weiss, rot: mix(LACK.geranie, LACK.weinrot, 0.45), oliv: mix(HOLZ.dunkel, HOLZ.gruen, 0.55), gelb: mix(LACK.ocker, HOLZ.honig, 0.35),
  schwarz: mix(HOLZ.schwarz, P.ink, 0.45), blau: mix(LACK.taube, LACK.graphit, 0.62), schindel: mix(HOLZ.braun, DECKE.holzschindel, 0.4), ziegel: mix(DECKE.hellrot, DECKE.orange, 0.4), schiefer: mix(DECKE.schiefer, DECKE.schindel, 0.35), dunkel: mix(DECKE.pech, P.ink, 0.3),
  sockel: mix(STEIN.rotsand, STEIN.sandstein, 0.35), stufe: STEIN.gelbsand, glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), gold: mix(LACK.sonne, HOLZ.honig, 0.4), laden: mix(HOLZ.grau, STEIN.granit, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4),
};
const S = 1.22;
const TIEF = 11.6; // Tiefe der großen Häuser
const FLACH = { caps: 'f', sides: false };

// ---- Fachwerk ------------------------------------------------------------------------------------------------------------------------
/** Pfosten von y0 bis y1, unten und oben schließt ein Balken an. */
export const pfosten = (b, x, y0, y1, farbe, w = 0.28) => b.F.box(x, y0, 0.03, w, y1 - y0, 0.066, farbe, { skip: 'ktb' });
/** Waagerechter Balken von x0 bis x1, Unterkante bei y. */
export const riegel = (b, x0, x1, y, h, farbe, vor = 0.045) => b.F.box((x0 + x1) / 2, y, vor / 2 - 0.005, x1 - x0, h, vor + 0.01, farbe, { skip: 'k', bottom: true });
/** Schräger Balken zwischen zwei Punkten, flach auf der Wand. */
export function strebe(b, x0, y0, x1, y1, farbe, w = 0.24) {
  const h = w / 2 / (Math.abs(x1 - x0) / Math.hypot(x1 - x0, y1 - y0) || 1);
  if (Math.abs(y1 - y0) > Math.abs(x1 - x0)) {
    const q = w / 2 / (Math.abs(y1 - y0) / Math.hypot(x1 - x0, y1 - y0));
    b.F.extrude(outward([[x0 - q, y0], [x0 + q, y0], [x1 + q, y1], [x1 - q, y1]]), 0, 0.034, farbe, FLACH);
  } else b.F.extrude(outward([[x0, y0 - h], [x1, y1 - h], [x1, y1 + h], [x0, y0 + h]]), 0, 0.034, farbe, FLACH);
}
/** Zwei gebogene Fußhölzer in einem Feld: Sie laufen von beiden Pfosten herunter bis zur Mitte der Schwelle. */
function fuesse(b, x, y, w, h, farbe) {
  const n = b.lod ? 2 : 5;
  const viertel = (rx, ry) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [rx * Math.cos(a), ry * Math.sin(a)]; });
  const ring = [...viertel(w / 2, h * 0.9), ...viertel(w / 2 - 0.2, h * 0.56).reverse()];
  for (const s of [-1, 1]) b.F.extrude(outward(ring.map(([px, py]) => [x + s * (w / 2 - px), y + py])), 0, 0.034, farbe, FLACH);
}
/** Fenster mit weißen Sprossen. rahmen: Farbe der Leiste ringsum */
const licht = (b, x, y, w, h, rahmen, quer = 2) => fenster(b, x, y, w, h, { rahmen, rand: 0.09, holz: FARBE.holz, quer });
/**
 * Ein Stockwerk: Vorderwand bei z, die Seiten bis zur Rückwand, darunter der Balken, mit dem es über das untere hinausragt.
 * o: { r (halbe Breite), y0, y1, z, unten (z des Stockwerks darunter), wand, seite, balken, hoch (Höhe des Balkens) }
 */
function stock(b, o) {
  const { F } = b;
  const { r, y0, y1, z, unten, wand, seite = wand, balken, hoch = 0.3 } = o;
  F.rect(0, y0, z, 2 * r, y1 - y0, wand);
  const t = z + TIEF;
  for (const s of [-1, 1]) b.at(s * r, 0, z - t / 2, (s * Math.PI) / 2, () => F.rect(0, y0, 0, t, y1 - y0, seite));
  if (balken) F.box(0, y0, (z + 0.07 + unten - 0.04) / 2, 2 * r + 0.02, hoch, z + 0.07 - unten + 0.04, balken, { skip: 'k', bottom: true });
}
/** Rückwand eines Hauses als Vieleck [[x, y], …]. */
const hinten = (b, form, farbe) => b.at(0, 0, -TIEF, Math.PI, () => b.F.poly(outward(form).map(([x, y]) => [x, y, 0]), farbe));
/** Windbrett: ein Brett von z0 bis z1 entlang der Punkte [[x, y], …], d hoch. */
export function brett(b, punkte, d, z0, z1, farbe) {
  const form = [...punkte, ...punkte.map(([x, y]) => [x, y - d]).reverse()];
  b.F.extrude(outward(form), z0, z1, farbe, { bottom: true });
}

// ---- Links: das olivgrüne Haus mit dem braunen Schindelgiebel und der roten Haube ---------------------------------------------------------
const OLIV = { mitte: -9.4, r: 5.2, stock: [4.1, 7.15, 10.25], traufe: 13.2 };
function olivhaus(b) {
  const { F, G, lod } = b;
  const { weiss, putz, rot, oliv, gelb, schindel, ziegel, sockel, tief, glas } = FARBE;
  const { r, stock: Y, traufe } = OLIV;
  const Z = [0.14, 0.28, 0.42];
  // unten der Laden: Pfosten, drei große Scheiben auf rotem Sockel und links ein Durchgang
  F.rect(0, 0, 0, 2 * r, Y[0], oliv);
  for (const s of [-1, 1]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, Y[0], putz));
  F.rect(-3.95, 0.05, 0.016, 1.3, 2.85, putz);
  F.rect(-3.75, 0.05, 0.03, 0.9, 2.3, tief);
  for (const [x, w] of [[-1.72, 1.85], [0.95, 1.9], [3.62, 1.9]]) {
    F.box(x, 0.02, 0.03, w + 0.5, 0.55, 0.1, sockel, { skip: 'kb' });
    F.rect(x, 0.6, 0.016, w, 2.35, rot);
    G.rect(x + 0.03, 0.66, 0.03, w - 0.16, 2.22, glas, { licht: true });
    if (!lod) for (const s of [-1, 1]) F.extrude(outward([[x + s * (w / 2 + 0.02), 2.97], [x + s * (w / 2 - 0.34), 2.97], [x + s * (w / 2 + 0.02), 2.6]]), 0, 0.045, oliv, FLACH);
  }
  for (const x of [-4.95, -2.98, -0.42, 2.28, 4.95]) F.box(x, 0, 0.07, 0.4, 3.55, 0.16, oliv, { skip: 'kb' });
  F.box(0, 3.5, 0.06, 2 * r - 0.02, 0.4, 0.14, oliv, { skip: 'k', bottom: true });
  F.box(0, 3.04, 0.02, 2 * r - 0.02, 0.05, 0.08, rot, { skip: 'k', bottom: true });
  // die drei Stockwerke: Pfosten alle anderthalb Meter, dazwischen Fenster oder Streben
  const P0 = [-5.05, -4.1, -2.9, -1.55, -0.25, 1.1, 2.3, 3.6, 5.05];
  for (const [i, y0] of Y.entries()) b.at(0, 0, 0, 0, () => {
    const z = Z[i];
    const y1 = i < 2 ? Y[i + 1] : traufe;
    stock(b, { r, y0: y0 - 0.32, y1: y1 - (i < 2 ? 0.32 : 0), z, unten: i ? Z[i - 1] : 0, wand: weiss, seite: putz, balken: oliv, hoch: 0.32 });
    b.at(0, 0, z, 0, () => {
      const oben = y1 - (i < 2 ? 0.62 : 0.08);
      riegel(b, -r, r, y0, 0.06, rot, 0.09);
      riegel(b, -r + 0.03, r - 0.03, y0 + 0.06, 0.14, oliv);
      for (const x of P0) pfosten(b, x, y0 + 0.2, oben, oliv);
      riegel(b, -r + 0.03, r - 0.03, oben - 0.1, 0.18, oliv);
      if (i < 2) for (const [k, x] of P0.entries()) if (k) F.rect((x + P0[k - 1]) / 2, y1 - 0.53, 0.02, x - P0[k - 1] - 0.3, 0.2, gelb);
      const fw = lod ? 0.95 : 0.9;
      // Fenster: oben zwei Paare, im untersten Stock sechs nebeneinander
      for (const [k, x] of [-3.5, -2.23, -0.9, 0.42, 1.7, 2.95].entries()) {
        if (i && (k === 2 || k === 3)) continue;
        licht(b, x, y0 + 1.12, fw, 1.36, 0, 3);
        fuesse(b, x, y0 + 0.2, 1.02, 0.76, oliv);
        riegel(b, x - 0.55, x + 0.55, y0 + 0.97, 0.1, oliv);
      }
      // außen und in der Mitte: ein Querholz auf halber Höhe und schräge Streben
      riegel(b, 3.74, 4.91, y0 + 1.7, 0.15, oliv);
      strebe(b, 3.85, y0 + 0.2, 4.8, y0 + 1.72, oliv);
      if (!lod) strebe(b, 4.45, oben - 0.1, 4.92, oben - 0.55, oliv, 0.2);
      riegel(b, -4.91, -4.24, y0 + 1.7, 0.15, oliv);
      strebe(b, -4.32, y0 + 0.2, -4.86, y0 + 1.72, oliv);
      if (i) {
        riegel(b, -1.41, 0.96, y0 + 1.7, 0.15, oliv);
        for (const s of [-1, 1]) {
          strebe(b, -0.25 + s * 1.12, y0 + 0.2, -0.25 + s * 0.18, y0 + 1.72, oliv);
          if (!lod) strebe(b, -0.25 + s * 0.6, oben - 0.1, -0.25 + s * 0.1, oben - 0.58, oliv, 0.2);
        }
      }
    });
    // die Balkenköpfe mit ihren roten Knaggen
    if (!lod) for (const x of P0) {
      const [zu, zo] = [i ? Z[i - 1] : 0, z];
      if (!i) continue;
      F.box(x, y0 - 0.55, (zu + zo) / 2 + 0.05, 0.26, 0.23, zo - zu + 0.12, oliv, { skip: 'kt', bottom: true });
      F.box(x, y0 - 0.78, zu + 0.09, 0.2, 0.23, 0.16, rot, { skip: 'kt', bottom: true });
    }
  });
  // der Giebel: braune Schindeln, zwei Fenster, darüber die rote Haube
  const [ak, yk, za, first] = [2.75, 16.6, 0.8, 19.1];
  F.extrude([[-5.35, traufe - 0.05], [5.35, traufe - 0.05], [ak + 0.1, yk], [-ak - 0.1, yk]], 0.1, za - 0.3, schindel, { caps: 'f', bottom: true });
  b.at(0, 0, za - 0.3, 0, () => {
    for (const s of [-1, 1]) licht(b, s * 0.6, traufe + 1.35, 0.9, 1.05, 0, 2);
    F.extrude([[-1.45, traufe + 2.5], [1.45, traufe + 2.5], [1.1, traufe + 2.62], [-1.1, traufe + 2.62]], 0, 0.22, schindel, { bottom: true, caps: 'f' });
  });
  for (const s of [-1, 1]) brett(b, [[s * 5.55, traufe - 0.05], [s * (ak + 0.12), yk]], 0.24, -0.1, za, schindel);
  F.box(0, yk - 0.13, za / 2 + 0.05, 2 * ak + 0.5, 0.12, za + 0.1, FARBE.dunkel, { bottom: true });
  b.dach(() => {
    const zh = -TIEF - 0.3;
    for (const s of [-1, 1]) {
      const vier = (p) => F.quad(...(s > 0 ? p : p.reverse()), ziegel);
      vier([[s * 5.62, traufe - 0.1, za - 0.06], [s * 5.62, traufe - 0.1, zh], [s * ak, yk + 0.05, zh], [s * ak, yk + 0.05, za - 0.06]]);
      vier([[s * ak, yk + 0.05, za + 0.12], [s * ak, yk + 0.05, zh], [0, first, zh], [0, first, za - 2.3]]);
    }
    F.tri([-ak, yk + 0.05, za + 0.12], [ak, yk + 0.05, za + 0.12], [0, first, za - 2.3], ziegel);
  });
  for (const s of [-1, 1]) F.box(s * (r + 0.17), traufe - 0.3, -TIEF / 2 + 0.1, 0.36, 0.24, TIEF, schindel, { bottom: true });
  hinten(b, [[-r, 0], [r, 0], [r, traufe], [ak, yk], [0, first - 0.05], [-ak, yk], [-r, traufe]], putz);
}

// ---- In der Mitte: das alte Kaufhaus mit seinem Erker ---------------------------------------------------------------------------------------
const KAUF = { mitte: -0.8, r: 3.25, stock: [4.55, 7.7, 10.8], traufe: 14 };
function kaufhaus(b) {
  const { F, G, lod } = b;
  const { weiss, putz, rot, schwarz, schiefer, dunkel, stufe, tief, glas, holz, gold, sockel, eisen } = FARBE;
  const { r, stock: Y, traufe } = KAUF;
  const Z = [0.16, 0.3, 0.44];
  const [ER, EV, EB] = [0.8, 1.52, 0.78]; // halbe Breite des Erkers vorn und an der Wand, wie weit er vorspringt
  // unten zwei spitze Bögen mit rot-weißem Rand, dahinter die Laube mit Stufen und Schaufenstern
  const tor = [-1.55, 1.55];
  const wand = -0.4;
  F.extrude([[-r, 0], [r, 0], [r, Y[0] - 0.3], [-r, Y[0] - 0.3]], wand, 0, schwarz, { caps: 'fb', holes: tor.map(x => arch(x, 2.3, 0, 3.95, lod ? 4 : 10, true)) });
  for (const x of tor) {
    const rand = (w0, w1, vor, farbe) => {
      const weg = w => { const p = arch(x, 2.3 + 2 * w, 1.1, 2.85 + w, lod ? 4 : 10, true); return [...p.slice(1), p[0]]; };
      F.extrude(outward([...weg(w1), ...weg(w0).reverse()]), 0, vor, farbe, { caps: 'f' });
    };
    rand(0.01, 0.2, 0.03, rot);
    if (!lod) rand(0.07, 0.14, 0.045, holz);
  }
  const raum = -1.9;
  b.at(0, 0, raum, 0, () => {
    F.rect(0, 0, 0, 2 * r - 0.2, 4.2, putz);
    for (const x of tor) {
      F.rect(x + 0.1, 0.45, 0.015, 2.1, 3, holz);
      for (const s of [-0.5, 0.5]) { G.rect(x + 0.1 + s, 0.55, 0.03, 0.9, 1.95, glas, { licht: true }); G.rect(x + 0.1 + s, 2.62, 0.03, 0.9, 0.72, glas, { licht: true }); }
    }
  });
  for (const s of [-1, 1]) {
    b.at(s * (r - 0.1), 0, (raum + wand) / 2, (-s * Math.PI) / 2, () => F.rect(0, 0, 0, wand - raum, 4.2, putz));
    b.at(s * r, 0, (wand - TIEF) / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF + wand, Y[0] - 0.3, dunkel));
  }
  F.quad([-r + 0.1, 4.2, raum], [r - 0.1, 4.2, raum], [r - 0.1, 4.2, wand], [-r + 0.1, 4.2, wand], schwarz);
  for (let i = 0; i < 3; i++) { const vorn = wand - 0.02 - i * 0.45; F.box(0, i * 0.16 + (i ? 0 : 0.01), (raum + vorn) / 2, 2 * r - 0.22, i ? 0.16 : 0.15, vorn - raum, stufe, { skip: 'kb' }); }
  for (const [x, w] of [[-3, 0.52], [0, 0.82], [3, 0.52]]) F.box(x, 0, -0.17, w, 0.62, 0.46, sockel, { skip: 'b' });
  // am Mittelpfosten: die vergoldete Figur auf ihrer Konsole und die Streben, die den Erker tragen
  F.box(0, 2.42, 0.13, 0.5, 0.14, 0.3, rot, { skip: 'k', bottom: true });
  F.frust(0, 2.56, 0.16, 0.3, 0.24, 0.2, 0.18, 0.62, gold, { bottom: true });
  F.ball(0, 3.26, 0.16, 0.13, gold, { ws: 6, hs: lod ? 4 : 6 });
  if (!lod) F.box(0, 1.55, 0.02, 0.4, 0.6, 0.07, tief, { skip: 'k', bottom: true });
  for (const [x, z] of [[-1.15, 0.3], [-0.62, 0.72], [0, 0.8], [0.62, 0.72], [1.15, 0.3]]) F.rod([x * 0.12, 3.45, 0.02], [x, Y[0] - 0.24, z], 0.12, schwarz, { seg: 4, caps: true });

  // die drei Stockwerke: dunkles Holz, weiße Felder, rote Fensterrahmen, in der Mitte der Erker mit drei Seiten
  const seitlich = Math.hypot(EV - ER, EB);
  const winkel = Math.atan2(EB, EV - ER);
  for (const [i, y0] of Y.entries()) {
    const z = Z[i];
    const y1 = i < 2 ? Y[i + 1] : traufe;
    const oben = y1 - (i < 2 ? 0.3 : 0);
    stock(b, { r, y0: y0 - 0.3, y1: oben, z, unten: i ? Z[i - 1] : 0, wand: schwarz, seite: dunkel, balken: schwarz });
    const erker = v => [[-EV - v, z - 0.02], [-ER - v * 0.6, z + EB + v], [ER + v * 0.6, z + EB + v], [EV + v, z - 0.02]];
    loft(F, [[erker(0), y0 - 0.3], [erker(0), oben]], schwarz, { bottom: true, top: i === 2 });
    loft(F, [[erker(0.07), y0 - 0.3], [erker(0.07), y0]], schwarz, { bottom: true, top: true });
    /** Ein Feld: unten der weiße Streifen mit den gebogenen Hölzern, darüber das Fenster. */
    const feld = (x, w, fw, fh) => {
      F.rect(x, y0 + 0.12, 0.012, w, 0.95, weiss);
      fuesse(b, x, y0 + 0.12, w, 0.95, schwarz);
      if (fw) { licht(b, x, y0 + 1.36, fw, fh, rot); F.box(x, y0 + 1.18, 0.05, fw + 0.36, 0.09, 0.1, rot, { skip: 'k', bottom: true }); }
      else F.rect(x, y0 + 1.22, 0.012, w * 0.8, 1.4, weiss);
      if (i < 2) F.rect(x, y1 - 0.44, 0.012, w - 0.1, 0.1, weiss);
    };
    const fh = i ? 1.12 : 1.42;
    b.at(0, 0, z, 0, () => {
      for (const s of [-1, 1]) {
        feld(s * 2.33, 1.2, 0.86, fh);
        F.rect(s * 3.06, y0 + 1.2, 0.012, 0.12, fh + 0.25, weiss);
      }
    });
    b.at(0, 0, z + EB, 0, () => feld(0, 1.34, i ? 0.98 : 0.62, fh));
    for (const s of [-1, 1]) b.at((s * (ER + EV)) / 2, 0, z + EB / 2 - 0.01, s * winkel, () => feld(0, seitlich - 0.26, i < 2 ? 0.46 : 0, fh));
    // Balkenköpfe unter dem Vorsprung
    if (!lod) for (const x of [-3.12, -1.72, 1.72, 3.12]) F.box(x, y0 - 0.66, (i ? Z[i - 1] : 0) + 0.1, 0.24, 0.36, 0.3, schwarz, { skip: 'kt', bottom: true });
  }
  // der verschieferte Giebel, davor das achteckige Türmchen mit rotem Gesims und spitzem Helm
  const [z, first] = [Z[2], 18.6];
  const k = (first - traufe) / (r + 0.3);
  F.poly([[-r - 0.02, traufe, z], [r + 0.02, traufe, z], [r + 0.02, traufe + 0.3 * k - 0.08, z], [0, first - 0.08, z], [-r - 0.02, traufe + 0.3 * k - 0.08, z]], schiefer);
  for (const s of [-1, 1]) {
    brett(b, [[s * (r + 0.3), traufe + 0.05], [s * 0.6, first - 0.6 * k + 0.05]], 0.24, z - 0.1, z + 0.5, dunkel);
    brett(b, [[s * (r + 0.26), traufe - 0.17], [s * 0.6, first - 0.56 * k - 0.17]], 0.12, z - 0.08, z + 0.44, rot);
  }
  const acht = d => [[0.85 + d * 0.45, z + EB + 0.02 + d], [1.55 + d, z + 0.1 + d * 0.45], [1.55 + d, z - 1.35 - d * 0.45], [0.85 + d * 0.45, z - 2.05 - d]];
  const ring = (d, y) => [[...acht(d), ...acht(d).map(([x, zz]) => [-x, zz]).reverse()], y];
  loft(F, [ring(0, traufe - 0.02), ring(0, 17.15)], schiefer);
  const turmfenster = () => { fenster(b, 0, 15.4, 0.62, 0.84, { rahmen: rot, rand: 0.08, holz, quer: 2 }); F.box(0, 15.22, 0.06, 0.95, 0.09, 0.14, schiefer, { skip: 'k', bottom: true }); };
  b.at(0, 0, z + EB + 0.02, 0, turmfenster);
  for (const s of [-1, 1]) b.at(s * 1.2, 0, z + (EB + 0.12) / 2, s * Math.atan2(EB - 0.08, 0.7), turmfenster);
  loft(F, [ring(0.08, 16.98), ring(0.36, 17.3), ring(0.36, 17.52)], rot, { bottom: true });
  const mitte = z - 0.635;
  const helm = (w, y) => { const p = acht(0).map(([x, zz]) => [(x * w) / 1.55, mitte + ((zz - mitte) * w) / 1.5]); return [[...p, ...p.map(([x, zz]) => [-x, zz]).reverse()], y]; };
  b.dach(() => loft(F, [ring(0.42, 17.5), helm(1.72, 17.72), helm(1.08, 18.3), helm(0.8, 19.5), helm(0.46, 21.4), helm(0.17, 23.3)], schiefer, { bottom: true, smooth: 2 }));
  loft(F, [helm(0.175, 23.28), helm(0.07, 23.95)], holz);
  F.ball(0, 24.15, mitte, 0.2, eisen, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
  F.rod([0, 24.2, mitte], [0, 25.3, mitte], 0.035, eisen, { seg: 4, caps: true });
  F.box(0.12, 24.78, mitte, 0.42, 0.28, 0.03, eisen, { bottom: true });
  // das Dach dahinter
  b.dach(() => {
    for (const s of [-1, 1]) {
      const p = [[s * (r + 0.34), traufe - 0.06, z + 0.46], [s * (r + 0.34), traufe - 0.06, -TIEF - 0.3], [0, first, -TIEF - 0.3], [0, first, z + 0.46]];
      F.quad(...(s > 0 ? p : p.reverse()), schiefer);
    }
  });
  for (const s of [-1, 1]) F.box(s * (r + 0.13), traufe - 0.26, -TIEF / 2, 0.3, 0.2, TIEF + 0.2, dunkel, { bottom: true });
  hinten(b, [[-r, 0], [r, 0], [r, traufe], [0, first - 0.1], [-r, traufe]], dunkel);
}

// ---- Rechts: das graublaue Haus mit dem Giebel und dem roten Dach daneben ----------------------------------------------------------------------
const BLAU = { mitte: 7.15, r: 3.95, stock: [3.3, 6.15, 8.65], traufe: 11 };
function blauhaus(b) {
  const { F, G, lod } = b;
  const { weiss, putz, rot, blau, ziegel, dunkel, schiefer, sockel, glas, holz, laden } = FARBE;
  const { r, stock: Y, traufe } = BLAU;
  const Z = [0.1, 0.2, 0.3, 0.4];
  // unten: Steinsockel, links die Haustür, daneben drei hohe Fenster zwischen graublauen Brettern
  F.rect(0, 0, 0, 2 * r, Y[0] - 0.02, putz);
  for (const s of [-1, 1]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, Y[0] - 0.02, putz));
  F.box(0.95, 0, 0.02, 2 * r - 1.92, 0.62, 0.1, sockel, { skip: 'kb' });
  F.box(-2.92, 0.1, 0.03, 1.5, 2.86, 0.1, blau, { skip: 'k', bottom: true });
  F.rect(-2.92, 0.12, 0.09, 1.02, 2, laden);
  G.rect(-2.92, 1.42, 0.104, 0.74, 0.56, glas, { licht: true });
  G.rect(-2.92, 2.26, 0.09, 1.02, 0.5, glas, { licht: true });
  if (!lod) for (const s of [-0.24, 0.24]) F.rect(-2.92 + s, 0.3, 0.104, 0.36, 0.96, blau);
  F.box(-2.92, 0.01, 0.2, 1.6, 0.12, 0.42, sockel, { skip: 'kb' });
  for (const x of [-0.92, 1.12, 2.86]) {
    fenster(b, x, 0.78, 1.02, 2.02, { holz, quer: 3 });
    for (const s of [-1, 1]) F.box(x + s * 0.68, 0.76, 0.02, 0.22, 2.1, 0.06, blau, { skip: 'k', bottom: true });
    F.box(x, 0.64, 0.07, 1.7, 0.1, 0.18, FARBE.stufe, { skip: 'k', bottom: true });
  }
  // die Stockwerke mit roten Balkenköpfen
  const X = [-3.82, -2.65, -1.5, -0.4, 0.6, 1.7, 2.8, 3.82];
  const koepfe = (y, z) => { for (const x of X) F.box(x, y - 0.17, z + 0.06, 0.3, 0.15, 0.14, rot, { skip: 'k', bottom: true }); };
  for (const [i, y0] of [...Y, traufe].entries()) {
    const z = Z[i];
    const y1 = [...Y, traufe, 13.3][i + 1];
    if (i < 3) stock(b, { r, y0: y0 - 0.02, y1: y1 - 0.02, z, unten: i ? Z[i - 1] : 0, wand: weiss, seite: weiss, balken: blau, hoch: 0.24 });
    if (!lod || i < 3) koepfe(y0, i ? Z[i - 1] : 0);
    b.at(0, 0, z, 0, () => {
      const oben = y1 - 0.34;
      if (i === 3) return;
      for (const x of X) pfosten(b, x, y0 + 0.22, oben, blau);
      riegel(b, -r + 0.03, r - 0.03, oben, 0.16, blau);
      for (const x of [-2.07, -0.95, 1.15, 2.25]) {
        licht(b, x, y0 + 0.88, 0.8, 1.32, holz, 2);
        riegel(b, x - 0.5, x + 0.5, y0 + 0.62, 0.13, blau);
      }
      for (const [x0, x1, s] of [[-3.68, -2.79, 1], [-0.26, 0.46, -1], [2.94, 3.68, 1]]) {
        riegel(b, x0, x1, y0 + 0.75, 0.13, blau);
        strebe(b, s > 0 ? x0 + 0.1 : x1 - 0.1, y0 + 0.22, s > 0 ? x1 - 0.1 : x0 + 0.1, oben, blau, 0.22);
      }
    });
  }
  // das Dachgeschoss: links läuft das Dach schräg herunter, rechts steht die Wand bis unter das rote Dach
  const [zg, xf, y2] = [Z[3], -0.48, 13.3];
  const links = y => -r + 0.02 + ((y - traufe) * 0.72) / (y2 - traufe);
  F.box(0, traufe, (zg + 0.07 + Z[2] - 0.04) / 2, 2 * r + 0.02, 0.24, zg + 0.07 - Z[2] + 0.04, blau, { skip: 'k', bottom: true });
  F.poly([[-r, traufe - 0.02, zg], [r, traufe - 0.02, zg], [r, y2, zg], [links(y2), y2, zg]], weiss);
  b.at(0, 0, zg, 0, () => {
    for (const x of X.slice(1)) pfosten(b, x, traufe + 0.24, y2 - 0.1, blau);
    riegel(b, links(traufe + 1.1), r, traufe + 0.95, 0.14, blau);
    riegel(b, links(y2 - 0.2), r, y2 - 0.12, 0.2, blau);
    strebe(b, -3.85, traufe + 0.24, -3.22, y2 - 0.1, blau, 0.22);
    for (const [x0, x1] of [[-2.52, -1.62], [0.5, -0.28], [-1.4, -0.5], [2.95, 3.7]]) strebe(b, x0, traufe + 0.24, x1, y2 - 0.1, blau, 0.2);
    for (const x of [-2.07, 1.15]) { F.box(x, traufe + 1.12, 0.03, 0.84, 0.98, 0.1, laden, { skip: 'k', bottom: true }); if (!lod) for (let i = 0; i < 6; i++) F.rect(x, traufe + 1.22 + i * 0.14, 0.09, 0.62, 0.06, dunkel); }
  });
  // der Giebel darüber mit kleinem Walm und Wetterfahne
  const [zo, fl, fr, yw, w0] = [zg + 0.1, -3.55, 2.5, 16.4, 0.86];
  const xl = y => fl + ((y - y2) * (xf - w0 - fl)) / (yw - y2);
  const xr = y => fr - ((y - y2) * (fr - xf - w0)) / (yw - y2);
  F.box((fl + fr) / 2, y2, (zo + 0.07 + zg - 0.04) / 2, fr - fl, 0.22, zo + 0.07 - zg + 0.04, blau, { skip: 'k', bottom: true });
  if (!lod) for (const x of X.slice(1, 6)) F.box(x, y2 - 0.17, zg + 0.06, 0.3, 0.15, 0.14, rot, { skip: 'k', bottom: true });
  F.extrude([[fl, y2], [fr, y2], [xf + w0, yw], [xf - w0, yw]], zg - 0.2, zo, weiss, { caps: 'f', sides: false });
  b.at(0, 0, zo, 0, () => {
    const y3 = 15.35;
    for (const x of [-2.6, -1.68, -0.48, 0.72, 1.6]) pfosten(b, x, y2 + 0.22, Math.min(y3, Math.abs(x - xf) > 1.9 ? 14.85 : y3), blau, 0.2);
    riegel(b, xl(14.4) + 0.05, xr(14.4) - 0.05, 14.34, 0.13, blau);
    riegel(b, xl(y3) + 0.05, xr(y3) - 0.05, y3, 0.18, blau);
    for (const [x0, x1] of [[-1.8, -2.5], [-1.4, -0.62], [0.44, -0.34], [0.84, 1.5]]) strebe(b, x0, y2 + 0.22, x1, 14.36, blau, 0.18);
    pfosten(b, xf, y3 + 0.18, yw - 0.02, blau, 0.18);
    for (const s of [-1, 1]) strebe(b, xf + s * 0.62, y3 + 0.18, xf + s * 0.2, yw - 0.1, blau, 0.16);
    if (!lod) F.box(xf, yw - 0.3, 0.05, 0.3, 0.24, 0.12, rot, { skip: 'k', bottom: true });
  });
  const vorn = zo + 0.42;
  brett(b, [[fl - 0.28, y2 - 0.3], [xf - w0 - 0.02, yw + 0.12]], 0.26, zg + 0.02, vorn, laden);
  brett(b, [[fr + 0.24, y2 - 0.22], [xf + w0 + 0.02, yw + 0.12]], 0.26, zg + 0.02, vorn, laden);
  brett(b, [[-r - 0.3, traufe - 0.22], [links(y2) - 0.02, y2 + 0.06]], 0.26, zg - 0.16, vorn - 0.12, laden);
  F.box(xf, yw - 0.02, zo + 0.14, 2 * w0 + 0.5, 0.14, 0.86, laden, { bottom: true });
  const first = 17.55;
  const zs = -1.2;
  b.dach(() => {
    const zh = -TIEF - 0.3;
    F.tri([xf - w0 - 0.1, yw + 0.14, vorn + 0.08], [xf + w0 + 0.1, yw + 0.14, vorn + 0.08], [xf, first, zs], schiefer);
    // links zwei Stücke mit einem Knick, rechts eines
    F.quad([fl - 0.3, y2 - 0.26, zh], [fl - 0.3, y2 - 0.26, vorn - 0.06], [xf - w0 - 0.1, yw + 0.14, vorn - 0.06], [xf - w0 - 0.1, yw + 0.14, zh], schiefer);
    F.quad([-r - 0.34, traufe - 0.2, zh], [-r - 0.34, traufe - 0.2, vorn - 0.18], [links(y2) - 0.04, y2 + 0.04, vorn - 0.18], [links(y2) - 0.04, y2 + 0.04, zh], schiefer);
    F.poly([[xf - w0 - 0.1, yw + 0.14, zh], [xf - w0 - 0.1, yw + 0.14, vorn + 0.08], [xf, first, zs], [xf, first, zh]], schiefer);
    F.poly([[xf + w0 + 0.1, yw + 0.14, vorn + 0.08], [xf + w0 + 0.1, yw + 0.14, zh], [xf, first, zh], [xf, first, zs]], schiefer);
    F.quad([fr + 0.26, y2 - 0.18, vorn - 0.06], [fr + 0.26, y2 - 0.18, -6.2], [xf + w0 + 0.1, yw + 0.14, -6.2], [xf + w0 + 0.1, yw + 0.14, vorn - 0.06], schiefer);
    F.quad([r + 0.34, traufe - 0.2, -5.6], [r + 0.34, traufe - 0.2, zh], [xf + w0 + 0.1, yw + 0.14, zh], [xf + w0 + 0.1, yw + 0.14, -5.6], schiefer);
    // das rote Dach rechts: First längs zum Platz
    const [zf, yf, zr] = [-2.6, 16, -5.6];
    F.quad([1.2, y2 - 0.12, zg + 0.42], [r + 0.34, y2 - 0.12, zg + 0.42], [r + 0.34, yf, zf], [-0.2, yf, zf], ziegel);
    F.quad([r + 0.34, y2 - 0.12, zr - 0.02], [1.2, y2 - 0.12, zr - 0.02], [-0.2, yf, zf], [r + 0.34, yf, zf], ziegel);
  });
  // die Untersicht der Traufen
  F.box((fr + r) / 2 + 0.24, y2 - 0.3, zg + 0.205, r - fr + 0.16, 0.18, 0.43, laden, { bottom: true }); // (bis an die Kante des roten Dachs, sonst Himmel dazwischen)
  F.box(-r - 0.13, traufe - 0.42, -TIEF / 2, 0.3, 0.26, TIEF + 0.2, laden, { bottom: true });
  F.box(r + 0.13, traufe - 0.42, (-TIEF - 5.6) / 2, 0.3, 0.26, TIEF - 5.6, laden, { bottom: true });
  // die Wetterfahne
  F.rod([xf, first - 0.1, zs], [xf, first + 1.1, zs], 0.035, dunkel, { seg: 4, caps: true });
  F.box(xf - 0.34, first + 0.52, zs, 0.62, 0.34, 0.03, dunkel, { bottom: true });
  // rechts um die Ecke: die Wand bis unter das rote Dach, mit demselben Fachwerk
  b.at(r, 0, 0, Math.PI / 2, () => {
    F.poly([[-zg, traufe - 0.02, 0], [5.55, traufe - 0.02, 0], [5.55, y2 - 0.1, 0], [2.6, 15.9, 0], [-zg, y2, 0]], weiss);
    brett(b, [[-zg - 0.44, y2 - 0.1], [2.6, 16.02]], 0.24, 0.02, 0.36, schiefer);
    brett(b, [[2.6, 16.02], [5.64, y2 - 0.1]], 0.24, 0.02, 0.36, schiefer);
    for (const [y0, y1] of [[Y[0], Y[1]], [Y[1], Y[2]], [Y[2], traufe], [traufe, y2]]) {
      const weit = y0 === traufe ? 5.5 : TIEF - 0.1;
      riegel(b, -0.06, weit, y0 - 0.02, 0.24, blau);
      for (let x = 0.16; x < weit; x += 1.76) pfosten(b, x, y0 + 0.22, y1 - 0.02, blau);
      riegel(b, -0.06, weit, y0 + 1.1, 0.13, blau);
    }
    riegel(b, 0.95, 4.35, 14.35, 0.14, blau);
    for (const [x, y] of [[1.92, 14.95], [3.4, 14.95], [2.66, 15.6]]) pfosten(b, x, y2 - 0.02, y, blau, 0.2);
    for (const y0 of Y.slice(1)) for (const x of [2.8, 4.56]) licht(b, x, y0 + 0.88, 0.8, 1.32, holz, 2);
  });
  hinten(b, [[-r, 0], [r, 0], [r, traufe], [xf + w0, yw], [xf, first - 0.05], [xf - w0, yw], [-r, traufe]].map(([x, y]) => [-x, y]), putz);
}

// ---- An der Ecke: das kleine schwarze Fachwerkhaus -------------------------------------------------------------------------------------------------
const KLEIN = { mitte: 12.95, r: 1.6, stock: [2.4, 4.85, 7.15], traufe: 9.1, tief: 8.4 };
function eckhaus(b) {
  const { F, G, lod } = b;
  const { weiss, putz, rot, schwarz, ziegel, schiefer, glas, laden, tief: hohl } = FARBE;
  const { r, stock: Y, traufe, tief } = KLEIN;
  const first = 12;
  // unten weiß verputzt mit einem Schaufenster
  F.rect(0, 0, 0, 2 * r, Y[0], putz);
  F.rect(0.35, 0.5, 0.014, 1.7, 1.6, hohl);
  G.rect(0.35, 0.58, 0.028, 1.54, 1.1, glas, { licht: true });
  /** Ein Feld mit Andreaskreuz. */
  const kreuz = (x, y, w, h) => { strebe(b, x - w / 2 + 0.06, y, x + w / 2 - 0.06, y + h, schwarz, 0.16); b.at(0, 0, 0.004, 0, () => strebe(b, x + w / 2 - 0.06, y, x - w / 2 + 0.06, y + h, schwarz, 0.16)); };
  const stufen = [...Y, traufe];
  for (const [i, y0] of Y.entries()) {
    const y1 = stufen[i + 1];
    F.rect(0, y0, 0.08, 2 * r, y1 - y0, weiss);
    F.box(0, y0, 0.04, 2 * r + 0.02, 0.2, 0.26, schwarz, { skip: 'k', bottom: true });
    F.box(0, y0 + 0.06, 0.175, 2 * r + 0.05, 0.07, 0.04, rot, { skip: 'k', bottom: true });
    b.at(0, 0, 0.08, 0, () => {
      for (const x of [-r + 0.13, 0, r - 0.13]) pfosten(b, x, y0 + 0.2, y1, schwarz, 0.24);
      riegel(b, -r + 0.03, r - 0.03, y0 + 0.88, 0.14, schwarz);
      for (const x of [-0.74, 0.74]) {
        kreuz(x, y0 + 0.2, 1.24, 0.68);
        if (i < 2) licht(b, x, y0 + 1.12, 0.86, i ? 0.98 : 1.1, 0, 1);
        else { F.rect(x, y0 + 1.06, 0.03, 1.1, 0.72, laden); if (!lod) for (let k = 0; k < 4; k++) F.rect(x, y0 + 1.12 + k * 0.16, 0.045, 0.96, 0.07, hohl); }
      }
    });
  }
  // der Giebel: ein Pfosten, zwei Streben
  F.box(0, traufe, 0.04, 2 * r + 0.02, 0.2, 0.26, schwarz, { skip: 'k', bottom: true });
  F.box(0, traufe + 0.06, 0.175, 2 * r + 0.05, 0.07, 0.04, rot, { skip: 'k', bottom: true });
  const k = (first - traufe) / (r + 0.3);
  F.poly([[-r, traufe, 0.08], [r, traufe, 0.08], [r, traufe + 0.3 * k - 0.05, 0.08], [0, first - 0.05, 0.08], [-r, traufe + 0.3 * k - 0.05, 0.08]], weiss);
  b.at(0, 0, 0.08, 0, () => {
    pfosten(b, 0, traufe + 0.2, first - 0.55, schwarz, 0.2);
    riegel(b, -0.92, 0.92, traufe + 1.05, 0.13, schwarz);
    for (const s of [-1, 1]) strebe(b, s * 1.05, traufe + 0.2, s * 0.16, traufe + 1.06, schwarz, 0.16);
  });
  for (const s of [-1, 1]) brett(b, [[s * (r + 0.32), traufe - 0.02 * k + 0.05], [0, first + 0.07]], 0.28, 0.02, 0.5, laden);
  b.dach(() => {
    for (const s of [-1, 1]) {
      const p = [[s * (r + 0.34), traufe - 0.06, 0.46], [s * (r + 0.34), traufe - 0.06, -tief - 0.2], [0, first + 0.02, -tief - 0.2], [0, first + 0.02, 0.46]];
      F.quad(...(s > 0 ? p : p.reverse()), s > 0 ? ziegel : schiefer);
    }
  });
  // die beiden Seiten: rechts viele Kreuze und schmale Felder, wie man sie von der Gasse aus sieht
  for (const s of [-1, 1]) b.at(s * r, 0, -tief / 2 + 0.04, (s * Math.PI) / 2, () => {
    const h = tief / 2 + 0.04;
    F.rect(s * 0.04, 0, 0, 2 * h - 0.08, Y[0], putz);
    F.rect(0, Y[0], 0, 2 * h, traufe - Y[0], weiss);
    for (const [i, y0] of Y.entries()) {
      const y1 = stufen[i + 1];
      riegel(b, -h, h, y0, 0.2, schwarz, 0.08);
      riegel(b, -h - 0.02, h + 0.02, y0 + 0.06, 0.07, rot, 0.11);
      riegel(b, -h, h, y0 + 0.88, 0.12, schwarz);
      const n = 6;
      for (let j = 0; j <= n; j++) pfosten(b, -h + 0.14 + (j * (2 * h - 0.28)) / n, y0 + 0.2, y1 - 0.02, schwarz, 0.2);
      if (s > 0) for (let j = 0; j < n; j++) {
        const x = -h + 0.14 + ((j + 0.5) * (2 * h - 0.28)) / n;
        kreuz(x, y0 + 0.2, 1.24, 0.68);
        if (i < 2 && j % 2) licht(b, x, y0 + 1.1, 0.8, 1, 0, 1);
      }
    }
  });
  b.at(0, 0, -tief, Math.PI, () => F.poly([[-r, 0, 0], [r, 0, 0], [r, traufe, 0], [0, first - 0.05, 0], [-r, traufe, 0]], putz));
  for (const s of [-1, 1]) F.box(s * (r + 0.13), traufe - 0.24, -tief / 2, 0.3, 0.26, tief, schwarz, { bottom: true }); // (bis unter die Ziegel)
}

export const marktplatzFritzlar = bauwerk(37, 15.4, 31.2, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(OLIV.mitte, 0, 0, 0, () => olivhaus(b));
  b.at(KAUF.mitte, 0, 0, 0, () => kaufhaus(b));
  // zwischen den Häusern die graue Brettertür in den Gang
  b.F.box(2.82, 0, -0.75, 0.75, 2.9, 0.12, FARBE.laden, { skip: 'kb' });
  b.at(BLAU.mitte, 0, 0, 0, () => blauhaus(b));
  b.at(KLEIN.mitte, 0, 0, 0, () => eckhaus(b));
}));

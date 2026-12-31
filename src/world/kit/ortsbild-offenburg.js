// Offenburg, der Lindenplatz, wie man ihn hinter dem Hexenbrunnen sieht: links das grüne Eckhaus mit seinem Erker, dem großen Giebel und den Blechdächern
// über den Schaufenstern, rechts daneben das Kaufhaus von 1976 aus bunten Sandsteinplatten. Quellen, Fotos und was vereinfacht ist, stehen in plan/ORTE.md.
// Gerechnet wird in echten Metern, so groß steht es auch im Spiel. +z zeigt zum Platz, das Eckhaus steht vorn bei z = 0, das Kaufhaus etwas dahinter.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const FARBE = {
  gruen: mix(PUTZ.baltisch[1], LACK.tuerkis, 0.12), sockel: mix(FASSADE.beton, FASSADE.kiesel, 0.25), stein: mix(mix(STEIN.sandstein, FASSADE.kiesel, 0.5), FASSADE.kalk, 0.4), steinhell: mix(mix(FASSADE.sand, FASSADE.kalk, 0.65), STEIN.kalk, 0.15),
  laden: mix(FASSADE.creme, FASSADE.weiss, 0.7), lamelle: mix(FASSADE.kalk, STEIN.bruch, 0.3), holz: FASSADE.weiss, glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), schaufenster: mix(P.glassDark, DUNKEL, 0.55),
  ziegel: mix(mix(DECKE.holzschindel, DECKE.braun, 0.22), HOLZ.schwarz, 0.3), grat: mix(DECKE.holzschindel, HOLZ.schwarz, 0.45), brett: mix(HOLZ.schwarz, HOLZ.dunkel, 0.25), rotbraun: mix(LACK.weinrot, HOLZ.schwarz, 0.4),
  blech: mix(mix(DECKE.blechgruen, HOLZ.schwarz, 0.45), LACK.oliv, 0.3), falz: mix(DECKE.blechgruen, DECKE.kupfer, 0.15), rahmen: mix(P.darkMetal, P.ink, 0.65), backstein: mix(DECKE.rot, DECKE.dunkelrot, 0.35), eisen: mix(P.darkMetal, P.ink, 0.5),
  gold: mix(P.gold, LACK.ocker, 0.25), terra: mix(DECKE.terra, HOLZ.hell, 0.2), kleid: mix(LACK.graphit, LACK.taube, 0.35), latzhose: mix(LACK.taube, LACK.kornblume, 0.2), rosa: mix(PUTZ.bunt[4], LACK.lachs, 0.2), dachrot: mix(DECKE.hellrot, DECKE.rot, 0.4),
  beton: mix(FASSADE.weiss, FASSADE.kiesel, 0.45), platte: mix(STEIN.gelbsand, STEIN.sandstein, 0.35), gelbplatte: mix(STEIN.gelbsand, LACK.ocker, 0.3), hellplatte: mix(STEIN.hellsand, FASSADE.sand, 0.4), grauplatte: mix(mix(STEIN.rotsand, LACK.taube, 0.5), FASSADE.schiefer, 0.18),
  braunplatte: mix(mix(STEIN.rotsand, FASSADE.muschel, 0.55), STEIN.sandstein, 0.25), metall: mix(mix(HOLZ.teer, FASSADE.schiefer, 0.4), HOLZ.schwarz, 0.12), kaufdach: mix(mix(DECKE.dunkelrot, DECKE.braun, 0.75), HOLZ.schwarz, 0.2), kupfer: mix(DECKE.kupfer, DECKE.blechgruen, 0.6),
};
const FLACH = { caps: 'f', sides: false };

// ---- Das grüne Eckhaus ----------------------------------------------------------------------------------------------------------------------
// x zählt ab der Ecke mit dem Erker nach rechts. Der Grundriss: Front, abgeschnittene Ecke, linke Wand; TRAUFE und FIRST des langen Dachs.
const LINKS = -20.95; // hier steht die Ecke im Bild
const [XL, XR, TIEF] = [-1.5, 22.2, 9.8];
const ECKE = 1.1; // so weit reicht die abgeschnittene Ecke nach hinten
const [TRAUFE, FIRST, ZF] = [7.8, 13.1, -4.9];
const VOR = 0.5; // Dachüberstand
const FENSTER = [2.5, 5.04, 7.58, 10.12, 12.66, 15.2, 17.74, 20.28];
// der große Giebel: Oberkante des Dachs von links nach rechts, unten geschweift
const GIEBEL = [[-2, 8.4], [-0.7, 8.72], [0.45, 9.25], [1.56, 10.15], [2.9, 11.7], [4.5, 13.6], [5.56, 11.85], [6.67, 10.05], [7.5, 8.95], [8.4, 8.2], [9.5, 7.76]];

/** Fensterladen um x, w breit; von Nahem mit seinen Lamellen. */
function klappladen(b, x, y, w, h, z = 0) {
  const { F, lod } = b;
  const { laden, lamelle } = FARBE;
  F.box(x, y, z + 0.06, w, h, 0.07, laden, { skip: 'k', bottom: true });
  if (lod) return;
  for (let i = 0; i < 9; i++) if (i !== 4) F.rect(x, y + 0.12 + (i * (h - 0.24)) / 9, z + 0.1, w - 0.16, 0.055, lamelle);
}
/** Weißes Fenster mit Kreuz und zwei Läden. o: { w, h, rand, zu (Läden geschlossen), lw } */
function fenster(b, x, y, o) {
  const { F, G, lod } = b;
  const { w, h, rand, zu, lw } = o;
  const { steinhell, holz, glas } = FARBE;
  F.box(x, y - rand, 0.03, w + 2 * rand, h + 2 * rand, 0.08, steinhell, { skip: 'k', bottom: true });
  if (zu) for (const s of [-1, 1]) klappladen(b, x + s * w * 0.255, y, w * 0.49, h, 0.06);
  else {
    F.rect(x, y, 0.08, w, h, holz);
    const licht = b.brennt(x, y);
    const k = h * 0.66;
    for (const s of [-1, 1]) { G.rect(x + s * w * 0.235, y + 0.07, 0.095, w * 0.4, k - 0.1, glas, { licht }); G.rect(x + s * w * 0.235, y + k + 0.04, 0.095, w * 0.4, h - k - 0.11, glas, { licht }); }
    for (const s of [-1, 1]) klappladen(b, x + s * (w / 2 + rand + lw / 2 + 0.01), y, lw, h);
  }
  if (!lod) F.box(x, y - rand - 0.1, 0.07, w + 2 * rand + 0.12, 0.1, 0.18, steinhell, { skip: 'k', bottom: true });
}
/** Fenster im ersten Stock: im Gewände oben die Ohren und der Schlussstein. */
function stockfenster(b, x, y, zu, schmal = 1) {
  const { F, lod } = b;
  const { steinhell, stein } = FARBE;
  fenster(b, x, y, { w: 1.02 * schmal, h: 1.62, rand: 0.19, zu, lw: 0.55 * schmal });
  F.box(x, y + 1.72, 0.05, 1.5 * schmal, 0.2, 0.14, steinhell, { skip: 'k', bottom: true });
  F.box(x, y + 1.9, 0.045, 0.9 * schmal, 0.13, 0.12, steinhell, { skip: 'k', bottom: true });
  if (!lod) F.frust(x, y + 1.66, 0.09, 0.22, 0.14, 0.34, 0.16, 0.42, stein, { skip: 'k', bottom: true });
}
/** Dunkles Blechdach über den Schaufenstern: unten flach auslaufend, oben steil; w breit. */
function blechdach(b, x, w, vor = 1) {
  const { F, lod } = b;
  const { blech, falz, brett } = FARBE;
  F.box(x, 3.06, vor / 2, w, 0.15, vor, brett, { skip: 'kt', bottom: true }); // endet unter dem Blech
  b.dach(() => {
    F.frust(x, 3.2, 0, w + 0.2, 2 * vor + 0.2, w - 0.5, vor * 1.2, 0.3, blech, { skip: 'k', bottom: true });
    F.frust(x, 3.5, 0, w - 0.5, vor * 1.2, w - 0.8, 0.3, 0.52, blech, { skip: 'kb' });
    F.box(x, 4.02, 0.04, w - 0.76, 0.07, 0.24, falz, { skip: 'k', bottom: true });
  });
  if (lod) return;
  // die Stehfalze
  const n = Math.round(w / 0.62);
  for (let i = 1; i < n; i++) {
    const [u0, u1, u2] = [w + 0.14, w - 0.5, w - 0.8].map(q => x + (i / n - 0.5) * q);
    b.dach(() => {
      F.quad([u0 - 0.02, 3.215, vor + 0.1], [u0 + 0.02, 3.215, vor + 0.1], [u1 + 0.02, 3.515, vor * 0.6 + 0.015], [u1 - 0.02, 3.515, vor * 0.6 + 0.015], falz);
      F.quad([u1 - 0.02, 3.515, vor * 0.6 + 0.015], [u1 + 0.02, 3.515, vor * 0.6 + 0.015], [u2 + 0.02, 4.02, 0.165], [u2 - 0.02, 4.02, 0.165], falz);
    });
  }
}
/** Schaufenster von x0 bis x1 mit dunklem Rahmen, geteilt in n Scheiben; unten der Sockel bis y0. */
function schaufenster(b, x0, x1, y0, n) {
  const { F, G } = b;
  const { rahmen, schaufenster: glas, sockel } = FARBE;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  if (y0 > 0.3) F.box(m, 0, 0.02, w, y0, 0.06, sockel, { skip: 'kb' });
  F.rect(m, y0 > 0.3 ? y0 : 0, 0.03, w, 3.1 - (y0 > 0.3 ? y0 : 0), rahmen);
  for (let i = 0; i < n; i++) G.rect(x0 + ((i + 0.5) * w) / n, y0 + 0.1, 0.045, w / n - 0.14, 2.9 - y0, glas, { licht: true });
}
const BUCHSTABEN = {
  B: [[0, 0, 0, 1], [0, 1, 0.45, 1], [0.5, 0.94, 0.5, 0.6], [0, 0.52, 0.45, 0.52], [0.54, 0.44, 0.54, 0.06], [0, 0, 0.48, 0]], Ä: [[0, 0, 0.3, 1], [0.3, 1, 0.6, 0], [0.12, 0.34, 0.48, 0.34], [0.12, 1.2, 0.14, 1.2], [0.46, 1.2, 0.48, 1.2]], C: [[0.55, 1, 0.08, 1], [0, 0.92, 0, 0.08], [0.08, 0, 0.55, 0]],
  K: [[0, 0, 0, 1], [0, 0.42, 0.52, 1], [0.18, 0.58, 0.56, 0]], E: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0.5, 0.42, 0.5], [0, 0, 0.5, 0]], R: [[0, 0, 0, 1], [0, 1, 0.45, 1], [0.5, 0.94, 0.5, 0.56], [0, 0.48, 0.45, 0.48], [0.24, 0.46, 0.55, 0]], I: [[0, 0, 0, 1]],
};
/** Das Wort „Bäckerei“ in weißen Großbuchstaben, h hoch, Mitte bei x. */
function schild(b, x, y, z, h) {
  const { F } = b;
  const text = [...'BÄCKEREI'];
  for (const [i, c] of text.entries()) for (const [x0, y0, x1, y1] of BUCHSTABEN[c]) {
    const [dx, dy] = [(x1 - x0) * h, (y1 - y0) * h];
    b.xf([x + (i - 3.6) * h * 0.84 + ((x0 + x1) / 2 - 0.28) * h, y + ((y0 + y1) / 2) * h, z], [0, 0, Math.atan2(dy, dx)], 1, () => F.rect(0, -0.085 * h, 0, Math.hypot(dx, dy) + 0.17 * h, 0.17 * h, FARBE.holz));
  }
}
/** Der steinerne Erker auf der abgeschnittenen Ecke, darunter die Haustür zwischen zwei Pfeilern. Hier zeigt +z schräg nach links vorn. */
function erker(b) {
  const { F, G, lod } = b;
  const { stein, steinhell, holz, glas, schaufenster: dunkel, blech, falz, brett } = FARBE;
  const ring = (q, e = 0) => [[1.5 * q + e, -0.6], [1.45 * q + e, 0.35 * q + e * 0.7], [0, 1.02 * q + e], [-1.45 * q - e, 0.35 * q + e * 0.7], [-1.5 * q - e, -0.6]];
  const stufe = (y0, y1, q0, q1, e0, e1, farbe, o) => loft(F, [[ring(q0, e0), y0], [ring(q1, e1), y1]], farbe, { top: false, bottom: false, ...o });
  // die Haustür in ihrem Bogen
  F.rect(0, 0, 0.02, 1.78, 3.3, stein);
  F.extrude(arch(0, 1.2, 0, 2.72, lod ? 5 : 10), 0.02, 0.05, holz, { caps: 'f' });
  F.rect(0, 0.12, 0.065, 0.92, 1.95, dunkel);
  G.extrude(arch(0, 0.96, 2.18, 0.46, lod ? 5 : 8), 0.05, 0.065, glas, { ...FLACH, licht: true });
  for (const s of [-1, 1]) {
    F.box(s * 0.94, 0, 0.12, 0.5, 2.5, 0.5, stein, { skip: 'kbt' });
    F.box(s * 0.94, 0, 0.13, 0.62, 0.42, 0.62, steinhell, { skip: 'kb' });
    F.box(s * 0.94, 2.28, 0.13, 0.6, 0.18, 0.6, steinhell, { skip: 'k', bottom: true });
    F.box(s * 0.94, 2.46, 0.12, 0.5, 0.7, 0.5, stein, { skip: 'kbt' });
  }
  // der Kragstein, die Platte, die Brüstung
  stufe(3.05, 3.42, 0.62, 0.86, 0, 0, stein, { bottom: true });
  stufe(3.42, 3.72, 0.86, 1, 0, 0, stein);
  stufe(3.72, 3.94, 1, 1, 0.12, 0.12, steinhell, { top: true, bottom: true });
  stufe(3.94, 6.8, 1, 1, 0, 0, stein);
  stufe(4.84, 5, 1, 1, 0.08, 0.08, steinhell, { top: true, bottom: true });
  // je Seite ein Feld: vorn zwei Fenster, außen glatt; dazwischen die Pfeiler
  const pts = ring(1);
  for (let i = 1; i < 5; i++) {
    const [[ax, az], [bx, bz]] = [pts[i - 1], pts[i]];
    const l = Math.hypot(ax - bx, az - bz);
    b.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(ax < bx ? az - bz : bz - az, Math.abs(ax - bx)) * (ax < bx ? -1 : 1), () => {
      if (i === 1 || i === 4) { if (!lod) F.box(0, 5.12, 0.01, l * 0.55, 1.3, 0.05, steinhell, { skip: 'k', bottom: true }); return; }
      F.rect(0, 5.06, 0.02, 0.86, 1.42, holz);
      for (const [y, h] of [[5.12, 0.84], [6.03, 0.38]]) G.rect(0, y, 0.035, 0.72, h, glas, { licht: b.brennt(i, 5) });
      if (lod) return;
      for (const s of [-1, 1]) F.box(s * (l / 2 - 0.18), 5, 0.02, 0.24, 1.5, 0.08, steinhell, { skip: 'kb', bottom: true });
      F.box(0, 4.1, 0.01, l * 0.7, 0.58, 0.05, steinhell, { skip: 'k', bottom: true });
      F.box(0, 6.5, 0.02, 0.3, 0.24, 0.1, steinhell, { skip: 'k', bottom: true });
    });
  }
  stufe(6.72, 6.96, 1, 1, 0.12, 0.12, steinhell, { top: true, bottom: true });
  stufe(6.96, 7.1, 1, 1, 0.26, 0.26, brett, { bottom: true });
  b.dach(() => {
    stufe(7.1, 7.36, 1, 0.82, 0.28, 0.1, blech);
    stufe(7.36, 7.95, 0.82, 0.42, 0.1, 0, blech, { top: true });
    if (!lod) for (const s of [-1, 0, 1]) F.rod([s * 1.7, 7.12, s ? 0.55 : 1.28], [s * 0.62, 7.95, s ? 0.15 : 0.42], 0.035, falz, { seg: 4 });
  });
}
/** Gemauerter Schornstein mit seiner Abdeckung. */
function kamin(b, x, z, y0, y1, w, haube) {
  const { F } = b;
  const { backstein, brett } = FARBE;
  F.box(x, y0, z, w, y1 - y0, w * 0.8, backstein, { skip: 'bt' });
  b.dach(() => F.box(x, y1, z, w + 0.16, 0.12, w * 0.8 + 0.16, brett, { bottom: true }));
  if (!haube) return;
  for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.06), y1 + 0.12, z, 0.07, 0.24, 0.07, brett, { skip: 'bt' });
  b.dach(() => F.extrude(outward([[x - w * 0.62, y1 + 0.34], [x + w * 0.62, y1 + 0.34], [x + w * 0.3, y1 + 0.52], [x - w * 0.3, y1 + 0.52]]), z - w * 0.45, z + w * 0.45, brett, { bottom: true }));
}
/** Ein Vogelwesen aus Ton mit langem Schnabel, das auf seiner Stütze an der Wand sitzt; s: wohin es schaut (1: nach rechts), kleid: Farbe der Kleidung. */
function tonvogel(b, x, y, s, kleid) {
  const { F, lod } = b;
  const { terra, eisen } = FARBE;
  F.box(x, y - 0.1, 0.16, 0.34, 0.07, 0.32, eisen, { skip: 'k', bottom: true });
  b.xf([x, y + 0.34, 0.26], [0, 0, -s * 0.16], 1, () => F.ball(0, 0, 0, 0.21, kleid, { sy: 1.7, ws: lod ? 6 : 9, hs: lod ? 4 : 6 }));
  F.ball(x + s * 0.09, y + 0.82, 0.28, 0.16, terra, { ws: lod ? 6 : 8, hs: lod ? 3 : 5 });
  F.rod([x + s * 0.16, y + 0.82, 0.3], [x + s * 0.5, y + 0.66, 0.32], 0.07, terra, { r1: 0.015, seg: 5, caps: 'end' });
  F.rod([x + s * 0.06, y + 0.08, 0.32], [x + s * 0.34, y - 0.06, 0.38], 0.06, terra, { seg: 5 });
  F.rod([x + s * 0.34, y - 0.06, 0.38], [x + s * 0.36, y - 0.34, 0.36], 0.05, terra, { seg: 5, caps: 'end' });
}
/** Die goldene Brezel an ihrem Ausleger aus Schmiedeeisen; sie hängt quer zur Wand. */
function brezel(b) {
  const { F, lod } = b;
  const { gold, eisen } = FARBE;
  b.at(21.5, 0, 0, 0, () => {
    F.box(0, 4.1, 0.05, 0.07, 1.85, 0.07, eisen, { skip: 'k', bottom: true });
    F.rod([0, 5.05, 0.06], [0, 5.05, 1.3], 0.035, eisen, { seg: 4 });
    F.rod([0, 4.4, 0.06], [0, 5.02, 0.85], 0.03, eisen, { seg: 4 });
    F.rod([0, 5.05, 0.95], [0, 4.74, 0.95], 0.02, eisen, { seg: 4 });
    // der Bogen der Brezel und ihre beiden gekreuzten Enden, als Punkte in der Ebene quer zur Wand
    const n = lod ? 7 : 14;
    const bogen = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1.36 - (1.72 * i) / n); return [Math.cos(a) * 0.46, 4.34 + Math.sin(a) * 0.36]; });
    const zug = [[0.17, 4.6], [-0.02, 4.36], ...[...bogen].reverse(), [0.02, 4.36], [-0.17, 4.6]];
    for (let i = 1; i < zug.length; i++) { const [[z0, y0], [z1, y1]] = [zug[i - 1], zug[i]]; F.rod([0, y0, 0.95 + z0], [0, y1, 0.95 + z1], 0.075, gold, { seg: lod ? 4 : 6 }); }
  });
}
function gaube(b) {
  const { F, G, lod } = b;
  const { brett, holz, glas, ziegel, falz, rotbraun } = FARBE;
  const [Z, U, O] = [-0.5, 8.75, 10.05];
  b.at(14.4, 0, Z, 0, () => {
    F.box(0, U - 0.35, -1.5, 7.2, O - U + 0.35, 3, brett, { skip: 'kbt' });
    for (const s of [-1, 1]) {
      const x = s * 2.72;
      F.rect(x, U + 0.12, 0.02, 1.36, 1.06, holz);
      for (const q of [-1, 1]) for (const k of lod ? [0] : [0, 1]) G.rect(x + q * 0.33, U + 0.2 + k * 0.47, 0.035, 0.54, lod ? 0.9 : 0.42, glas, { licht: b.brennt(x, 9) });
    }
    // in der Mitte der kleine Giebel mit dem Bogenfenster aus vielen Scheiben
    const giebel = [[-1.95, U - 0.35], [1.95, U - 0.35], [1.95, O + 0.1], [0, O + 1.22], [-1.95, O + 0.1]];
    F.extrude(giebel, -2.6, 0.12, brett, { caps: 'f' });
    const n = lod ? 6 : 12;
    F.extrude(flachbogen(0, 3.1, U + 0.1, 1.66, 0.92, n), 0.12, 0.15, holz, { caps: 'f' });
    G.extrude(flachbogen(0, 2.84, U + 0.2, 1.44, 0.8, n), 0.15, 0.165, glas, { ...FLACH, licht: b.brennt(3, 9) });
    for (const x of [-0.72, 0, 0.72]) F.rect(x, U + 0.2, 0.18, 0.13, x ? 1.22 : 1.44, holz);
    if (!lod) { for (const x of [-1.1, -0.36, 0.36, 1.1]) F.rect(x, U + 0.2, 0.175, 0.05, Math.abs(x) > 1 ? 0.92 : 1.34, holz); for (const y of [0.42, 0.8]) F.rect(0, U + 0.2 + y, 0.175, 2.8, 0.05, holz); F.rect(0, U + 1.36, 0.175, 1.9, 0.05, holz); }
    // die Dächer: links und rechts flach auslaufend, in der Mitte als Giebel mit Kanten aus Kupfer
    b.dach(() => {
      for (const s of [-1, 1]) F.extrude([[-1.74, 0], [0, 0], [0, 0.14], [-1.74, 0.14]].map(([p, q]) => [p + (s > 0 ? 3.76 : -2.02), O + q]), -0.02, 0.24, ziegel, { caps: 'f', bottom: true });
      for (const s of [-1, 1]) F.quad(...[[s > 0 ? 2.02 : -3.76, O + 0.14, 0.24], [s > 0 ? 3.76 : -2.02, O + 0.14, 0.24], [s > 0 ? 3.76 : -2.02, O + 1.12, -2.6], [s > 0 ? 2.02 : -3.76, O + 1.12, -2.6]], ziegel);
      const k = 1.12 / 1.95;
      const dach = d => [[-2.25, O + 0.1 - 0.3 * k + d], [0, O + 1.22 + d], [2.25, O + 0.1 - 0.3 * k + d]];
      F.extrude(outward([...dach(0.02), ...dach(0.16).reverse()]), -2.8, 0.34, ziegel, { bottom: true });
      F.extrude(outward([...dach(0), ...dach(0.19).reverse()]), 0.32, 0.4, falz, { caps: 'f', bottom: true });
    });
    F.box(0, U - 0.1, 0.14, 7.24, 0.12, 0.12, rotbraun, { skip: 'k', bottom: true });
    if (!lod) for (const s of [-1, 1]) F.poly((s > 0 ? [[O + 0.12, 0.2], [O + 0.12, 0], [O + 1.1, -2.6]] : [[O + 1.1, -2.6], [O + 0.12, 0], [O + 0.12, 0.2]]).map(([y, z]) => [s * 3.75, y, z]), brett);
  });
}
function eckhaus(b) {
  const { F, lod } = b;
  const { gruen, sockel, ziegel, grat, brett, rotbraun, falz, blech, rahmen, eisen, kleid, latzhose } = FARBE;
  const m = (XL + XR) / 2;
  // die Wände: vorn bis in den Giebel, die abgeschnittene Ecke, links, rechts und hinten
  F.poly([[-0.1, 0, 0], [XR, 0, 0], [XR, TRAUFE - 0.1, 0], [9.2, TRAUFE - 0.1, 0], ...GIEBEL.slice(2, -1).reverse().map(([x, y]) => [x, y - 0.24, 0]), [-0.1, 8.75, 0]], gruen);
  const schraeg = Math.hypot(1.4, ECKE);
  const ry = Math.atan2(-ECKE, 1.4);
  b.at(-0.8, 0, -ECKE / 2, ry, () => { F.rect(0, 0, 0, schraeg, 8.5, gruen); erker(b); });
  b.at(XL, 0, -(TIEF + ECKE) / 2, -Math.PI / 2, () => {
    F.rect(0, 0, 0, TIEF - ECKE, 8.4, gruen);
    for (const x of [0.6, 3]) stockfenster(b, x - 1.2, 4.75, false, 0.8);
    blechdach(b, 0.3, 6.2, 0.9);
    schaufenster(b, -1.9, 0.1, 0.55, 1);
    schaufenster(b, 0.7, 2.7, 0.55, 1);
  });
  b.at(XR, 0, -TIEF / 2, Math.PI / 2, () => F.rect(0, 0, 0, TIEF, TRAUFE - 0.1, gruen));
  b.at(m, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, XR - XL, TRAUFE - 0.1, gruen));
  F.box((0.8 + XR) / 2 + 0.02, 0, 0.01, XR - 0.8, 0.42, 0.05, sockel, { skip: 'kbl' });
  b.at(XR, 0, -TIEF / 2, Math.PI / 2, () => F.box(0, 0, 0.01, TIEF, 0.42, 0.05, sockel, { skip: 'kb' }));
  // das lange Dach mit seinem Walm rechts
  const [xe, xf, za] = [XR + VOR, 16.4, -TIEF - VOR];
  const kehle = GIEBEL.slice(6).map(([x, y]) => [x, y - 0.05, VOR - ((y - 0.05 - TRAUFE) * (VOR - ZF)) / (FIRST - TRAUFE)]); // hier stößt es an das Giebeldach
  b.dach(() => {
    F.poly([[xe, TRAUFE, VOR], [xf, FIRST, ZF], [4.5, FIRST, ZF], ...kehle], ziegel);
    F.quad([xe, TRAUFE, za], [4.5, TRAUFE, za], [4.5, FIRST, ZF], [xf, FIRST, ZF], ziegel);
    F.tri([xe, TRAUFE, VOR], [xe, TRAUFE, za], [xf, FIRST, ZF], ziegel);
    F.rod([4.6, FIRST, ZF], [xf, FIRST, ZF], 0.12, grat, { seg: lod ? 4 : 6 });
    F.rod([xe - 0.05, TRAUFE + 0.03, VOR - 0.05], [xf, FIRST, ZF], 0.11, grat, { seg: lod ? 4 : 6 });
  });
  // Traufe: der dunkle Kasten, die rotbraune Leiste, die Rinne
  F.box((9.3 + xe) / 2, TRAUFE - 0.36, VOR / 2 - 0.02, xe - 9.3 - 0.06, 0.34, VOR - 0.04, brett, { skip: 'kt', bottom: true });
  F.box((9.3 + XR) / 2, TRAUFE - 0.52, 0.07, XR - 9.3, 0.17, 0.14, rotbraun, { skip: 'kt', bottom: true });
  F.box((9.3 + xe) / 2 + 0.05, TRAUFE - 0.08, VOR + 0.05, xe - 9.3 + 0.1, 0.13, 0.14, rahmen, { bottom: true });
  b.at(XR, 0, -TIEF / 2, Math.PI / 2, () => {
    F.box(0, TRAUFE - 0.36, VOR / 2 - 0.02, TIEF + 0.86, 0.34, VOR - 0.04, brett, { skip: 'kt', bottom: true });
    F.box(0, TRAUFE - 0.08, VOR + 0.05, TIEF + 0.98, 0.13, 0.14, rahmen, { bottom: true });
    F.box(-TIEF / 2 + 0.24, 0, 0.12, 0.11, TRAUFE - 0.36, 0.11, eisen, { skip: 'kbt' });
  });
  // das Giebeldach läuft bis nach hinten durch; vorn das dunkle Ortbrett, darunter die rotbraune Leiste, links oben eine Kante aus Kupfer
  const band = (o, u) => outward([...GIEBEL.map(([x, y]) => [x, y + o]), ...GIEBEL.map(([x, y]) => [x, y - u]).reverse()]);
  b.dach(() => F.extrude(band(0, 0.16), za, VOR - 0.02, ziegel, { bottom: true }));
  F.extrude(band(-0.02, 0.36), VOR - 0.05, VOR + 0.04, brett, { caps: 'fb', bottom: true });
  F.extrude(band(-0.18, 0.5), 0.3, 0.42, rotbraun, { caps: 'f', bottom: true });
  b.dach(() => F.extrude(band(0.05, -0.01), VOR - 0.12, VOR + 0.07, falz, { caps: 'f', bottom: true }));
  F.box(-1.72, 8.02, -TIEF / 2 + 0.3, 0.44, 0.26, TIEF + 0.4, brett, { skip: 't', bottom: true });
  b.dach(() => F.box(-2.03, 8.26, -TIEF / 2, 0.13, 0.12, TIEF + 0.9, falz, { bottom: true }));
  // hinten der Giebel des Querdachs
  b.at(0, 0, -TIEF, Math.PI, () => F.poly(outward(GIEBEL.map(([x, y]) => [-x, y - 0.24]).concat([[-9.2, TRAUFE - 0.3], [1.5, TRAUFE - 0.3]])).map(([x, y]) => [x, y, 0.01]), gruen));
  for (const [i, x] of FENSTER.entries()) stockfenster(b, x, 4.68, i === 2 || i === 4);
  for (const x of [3.05, 5.45]) fenster(b, x, 7.82, { w: 0.86, h: 1.32, rand: 0.11, lw: 0.5 });
  fenster(b, 4.5, 10.98, { w: 0.56, h: 0.86, rand: 0.09, lw: 0.3 });
  schaufenster(b, 0.98, 5.7, 0.55, 2);
  schaufenster(b, 6.5, 10.6, 0.12, 2);
  schaufenster(b, 11.4, 14.4, 0.12, 2);
  schaufenster(b, 15.2, 20.4, 0.12, 3);
  for (const [x, w] of [[3.56, 5.5], [8.92, 4.96], [18.3, 5.6]]) blechdach(b, x, w);
  blechdach(b, 13.4, 4.1, 1.22);
  F.box(13.4, 3.28, 1.2, 3.5, 0.62, 0.12, blech, { skip: 'k', bottom: true });
  schild(b, 13.42, 3.4, 1.275, 0.38);
  gaube(b);
  kamin(b, 2.7, -6.4, 10.4, 14.3, 0.9);
  kamin(b, 8.6, -5.6, 12, 14.2, 0.8, true);
  kamin(b, 12.6, -6.2, 11.4, 13.9, 0.85);
  tonvogel(b, 6.55, 6.86, 1, kleid);
  tonvogel(b, 7.6, 6.9, -1, latzhose);
  brezel(b);
}
/** Das rosa Giebelhaus gleich dahinter in der Seitenstraße. */
function hinterhaus(b) {
  const { F, lod } = b;
  const { rosa, dachrot, brett } = FARBE;
  const [x0, x1, t, f, z0, z1] = [-1.5, 5.6, 8.6, 15.4, -TIEF - 0.05, -18.9];
  const [m, k] = [(x0 + x1) / 2, (f - t) / ((x1 - x0) / 2)];
  const [th, fh] = [t - 0.08, f - 0.08]; // die Wände enden unter der Dachfläche
  F.poly([[x0, 0, z0], [x1, 0, z0], [x1, th, z0], [m, fh, z0], [x0, th, z0]], rosa);
  F.poly([[x1, 0, z1], [x0, 0, z1], [x0, th, z1], [m, fh, z1], [x1, th, z1]], rosa);
  for (const [s, x] of [[-1, x0], [1, x1]]) b.at(x, 0, (z0 + z1) / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, z0 - z1, th, rosa));
  const v = 0.35;
  b.dach(() => F.extrude(outward([[x0 - v, t - v * k], [m, f], [x1 + v, t - v * k], [x1 + v, t - v * k + 0.2], [m, f + 0.24], [x0 - v, t - v * k + 0.2]]), z1 - 0.2, z0 + 0.22, dachrot, { caps: 'fb', bottom: true }));
  if (!lod) F.box(m, 12.6, z0 + 0.03, 0.7, 0.9, 0.06, brett, { skip: 'k', bottom: true });
}

// ---- Das Kaufhaus von 1976 ------------------------------------------------------------------------------------------------------------------
// Zwei Abschnitte: links der mit der freien Ecke, rechts der, der etwas vortritt. x zählt ab der freien Ecke, die Front des linken steht bei z = 0.
const KAUF = { x: 6.45, z: -2.5, a: 8.6, w: 16.75, vor: 1, hinten: -16.7 };
const [BAND, WAND, OBEN] = [3.3, 4.2, 12.1]; // Unterkante des weißen Bands, Beginn und Ende der Platten
const NEIGUNG = 0.93;

/** Wand aus versetzten Sandsteinplatten in vier Tönen, w breit, von y0 bis y1; toene: Farben, wurf: Anfangswert der Reihe. */
function platten(b, w, y0, y1, toene, grund, wurf) {
  const { F, lod } = b;
  F.rect(0, y0, 0, w, y1 - y0, grund);
  let s = wurf;
  const zufall = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const [hoehe, lang] = lod ? [1.74, 3.2] : [0.58, 1.3];
  const reihen = Math.round((y1 - y0) / hoehe);
  const h = (y1 - y0) / reihen;
  for (let r = 0; r < reihen; r++) {
    let x = -w / 2;
    while (x < w / 2 - 0.05) {
      let l = lang * (0.6 + zufall() * 0.8);
      if (w / 2 - x - l < 0.5) l = w / 2 - x;
      const t = toene[Math.floor(zufall() * toene.length)];
      if (t) F.rect(x + l / 2, y0 + r * h + 0.015, 0.012, l - 0.03, h - 0.03, t);
      x += l;
    }
  }
}
/** Senkrechte Blenden aus braunem Metall vor den Fenstern, w breit. */
function blenden(b, x, y, w, h, n) {
  const { F, G } = b;
  const { metall, glas, rahmen } = FARBE;
  F.rect(x, y, 0.025, w, h, rahmen);
  G.rect(x, y + 0.08, 0.04, w - 0.16, h - 0.16, glas, { licht: b.brennt(x, y) });
  for (let i = 0; i < n; i++) b.at(x + ((i + 0.5) / n - 0.5) * w, 0, 0.2, 0.5, () => F.box(0, y - 0.05, 0, w / n * 0.62, h + 0.1, 0.08, metall, { bottom: true }));
}
/** Hohes Fenster an der Seite: dunkles Glas vom weißen Band bis zur Traufe, davor fünf weiße Rippen und zwei Querriegel. */
function hochfenster(b, x) {
  const { F, G } = b;
  const { beton, glas, rahmen } = FARBE;
  F.rect(x, WAND, 0.025, 2.5, OBEN - WAND, rahmen);
  for (const [y0, y1] of [[WAND + 0.1, 6], [6.2, 10.1], [10.3, OBEN - 0.1]]) G.rect(x, y0, 0.04, 2.36, y1 - y0, glas, { licht: b.brennt(x, y0) });
  for (const y of [6.02, 10.12]) F.box(x, y, 0.08, 2.5, 0.16, 0.1, beton, { skip: 'klr', bottom: true });
  for (let i = -2; i <= 2; i++) F.box(x + i * 0.52, WAND - 0.05, 0.19, 0.2, OBEN - WAND + 0.02, 0.36, beton, { skip: 'kt', bottom: true });
}
/** Schräges Dachfenster in einem Rahmen aus Kupfer; auf(z, t, d): Punkt auf der Dachfläche, t weit oberhalb der Traufe, d darüber. */
function dachfenster(b, auf, z, s) {
  const { F, G } = b;
  const { kupfer, rahmen, glas } = FARBE;
  const feld = (q, t0, t1, d) => [auf(z - s * q, t0, d), auf(z + s * q, t0, d), auf(z + s * q, t1, d), auf(z - s * q, t1, d)];
  b.dach(() => {
    F.quad(...feld(1, 1.1, 3.4, 0.06), kupfer);
    F.quad(...feld(0.84, 1.25, 3.2, 0.09), rahmen);
    G.quad(...feld(0.7, 1.35, 2.6, 0.11), glas);
  });
}
/** Weißes Vordach auf Rahmen aus Metall, vorn eine dicke Kante. */
function vordach(b, x0, x1, z, t) {
  const { F } = b;
  const { beton, rahmen } = FARBE;
  F.box((x0 + x1) / 2, 3.05, z + t / 2, x1 - x0, 0.14, t, rahmen, { skip: 'kt', bottom: true });
  b.dach(() => F.box((x0 + x1) / 2, 3.19, z + t / 2, x1 - x0 + 0.1, 0.46, t + 0.1, beton, { skip: 'k', bottom: true }));
}
function kaufhaus(b) {
  const { F, G, lod } = b;
  const { beton, platte, gelbplatte, hellplatte, grauplatte, braunplatte, kaufdach, rahmen, schaufenster: dunkel, glas } = FARBE;
  const { a, w, vor, hinten } = KAUF;
  const bunt = [gelbplatte, hellplatte, grauplatte, gelbplatte, null];
  const braun = [braunplatte, grauplatte, hellplatte, braunplatte, null];
  const T = -hinten;
  b.at(KAUF.x, 0, KAUF.z, 0, () => {
    // unten das Glas zwischen Pfeilern, darüber das weiße Band
    // Das Band steht 6 cm vor. An den Ecken laufen die vorderen Bänder um dieses Stück weiter (links, rechts), sonst sähe man dort durch das Haus
    const VB = 0.06;
    const band = (l, links, rechts) => F.box((rechts - links) / 2, BAND, VB / 2, l + links + rechts, WAND - BAND, VB, beton, { skip: 'kb', bottom: true });
    const unten = (l, ry, x, z, n, links, rechts) => b.at(x, 0, z, ry, () => {
      F.rect(0, 0, 0, l, BAND, rahmen);
      for (let i = 0; i < n; i++) G.rect(((i + 0.5) / n - 0.5) * l, 0.22, 0.02, l / n - 0.14, BAND - 0.3, dunkel, { licht: true });
      band(l, links, rechts);
    });
    unten(a, 0, a / 2, 0, 5, VB, 0);
    unten(w - a, 0, (a + w) / 2, vor, 5, VB, VB);
    unten(T, -Math.PI / 2, 0, hinten / 2, 6, 0, 0);
    b.at(w, 0, (vor + hinten) / 2, Math.PI / 2, () => {
      platten(b, T + vor, 0, BAND, braun, braunplatte, 83);
      band(T + vor, 0, 0);
      platten(b, T + vor, WAND, OBEN, braun, braunplatte, 47);
      for (const x of [3, 9.3]) hochfenster(b, x - (T + vor) / 2);
    });
    b.at(a, 0, vor / 2, -Math.PI / 2, () => { F.rect(0, 0, 0, vor, BAND, rahmen); F.rect(0, BAND, 0, vor, WAND - BAND, beton); });
    for (const [x, z] of [[0.5, 0], [w - 0.5, vor]]) F.box(x, 0, z + 0.03, 0.96, BAND, 0.12, grauplatte, { skip: 'kbt' });
    b.at(0, 0, -0.5, -Math.PI / 2, () => F.box(0, 0, 0.03, 0.96, BAND, 0.12, grauplatte, { skip: 'kbt' }));
    b.at(w / 2, 0, hinten, Math.PI, () => F.rect(0, 0, 0, w, OBEN + 0.2, platte));
    // die Wände aus Platten
    b.at(a / 2, 0, 0, 0, () => platten(b, a, WAND, OBEN, bunt, platte, 71));
    b.at((a + w) / 2, 0, vor, 0, () => platten(b, w - a, WAND, OBEN, braun, braunplatte, 29));
    b.at(0, 0, hinten / 2, -Math.PI / 2, () => platten(b, T, WAND, OBEN, bunt, platte, 13));
    b.at(a, 0, vor / 2, -Math.PI / 2, () => platten(b, vor, WAND, OBEN, braun, braunplatte, 5));
    // links die Fenster hinter ihren Blenden, daneben der schmale Schlitz aus Glas
    b.at(0, 0, 0.012, 0, () => blenden(b, 4.9, 4.95, 5.6, 2.9, lod ? 6 : 8));
    F.rect(a - 0.32, WAND + 0.3, 0.03, 0.44, 6.2, rahmen);
    G.rect(a - 0.32, WAND + 0.4, 0.045, 0.3, 6, glas, { licht: b.brennt(2, 2) });
    // die Traufe aus weißem Beton
    for (const [x0, x1, z] of [[-0.85, a - 0.1, 0.85], [a - 0.1, w + 0.15, vor + 0.85]]) {
      F.box((x0 + x1) / 2, OBEN - 0.02, (z + hinten) / 2, x1 - x0, 0.2, z - hinten - 0.3, beton, { skip: 'kt', bottom: true });
      F.box((x0 + x1) / 2, OBEN + 0.18, (z + hinten) / 2, x1 - x0, 0.34, z - hinten, beton, { skip: 'kt', bottom: true });
    }
    // das Dach links: zwei Schrägen, die an der freien Ecke einen Grat bilden; oben endet es an der weißen Scheibe
    const TR = OBEN + 0.5;
    const [xl, zv] = [-0.8, 0.8];
    const y1 = TR + (a - xl) * NEIGUNG;
    const zg = zv - (a - xl);
    b.dach(() => {
      F.quad([xl, TR, hinten], [xl, TR, zv], [a, y1, zg], [a, y1, hinten], kaufdach);
      F.tri([xl, TR, zv], [a, TR, zv], [a, y1, zg], kaufdach);
      F.rod([xl + 0.05, TR + 0.03, zv - 0.05], [a, y1, zg], 0.14, kaufdach, { seg: lod ? 4 : 6 });
      F.box((xl + a) / 2, TR - 0.02, (zv + hinten) / 2, a - xl + 0.04, 0.1, zv - hinten + 0.04, beton, { skip: 'k', bottom: true });
    });
    // das Dach rechts liegt höher; links schließt es die weiße Scheibe ab, rechts endet es als steiler Walm
    const zw = vor + 0.8;
    const f = y1 + 1.5;
    const zr = zw - (f - TR) / NEIGUNG;
    const we = w + 0.1;
    const xr = we - 5.6;
    const yh = f - (zr - hinten) * NEIGUNG * 0.6; // so hoch ist es hinten, wo das Haus abgeschnitten ist
    const xh = we - ((yh - TR) * 5.6) / (f - TR);
    b.dach(() => {
      F.quad([a, TR, zw], [we, TR, zw], [xr, f, zr], [a, f, zr], kaufdach);
      F.quad([a, f, zr], [xr, f, zr], [xh, yh, hinten], [a, yh, hinten], kaufdach);
      F.quad([we, TR, zw], [we, TR, hinten], [xh, yh, hinten], [xr, f, zr], kaufdach);
      F.rod([a + 0.4, f, zr], [xr, f, zr], 0.13, kaufdach, { seg: lod ? 4 : 6 });
      F.rod([we - 0.05, TR + 0.03, zw - 0.05], [xr, f, zr], 0.13, kaufdach, { seg: lod ? 4 : 6 });
      F.box((a + we) / 2, TR - 0.02, (zw + hinten) / 2, we - a + 0.04, 0.1, zw - hinten + 0.04, beton, { skip: 'k', bottom: true });
    });
    b.at(0, 0, 0, Math.PI / 2, () => b.dach(() => F.extrude(outward([[-zw - 0.03, TR - 0.1], [-zw - 0.03, TR + 0.22], [-zr, f + 0.26], [-hinten, yh + 0.26], [-hinten, TR - 0.1]]), a - 0.12, a + 0.46, beton, { caps: 'fb' })));
    b.at(0, 0, hinten, Math.PI, () => F.poly([[-we, TR - 0.1, 0.01], [-a, TR - 0.1, 0.01], [-a, yh - 0.05, 0.01], [-xh, yh - 0.05, 0.01]], beton));
    b.at((xl + a) / 2, 0, hinten, Math.PI, () => F.poly([[-(a - xl) / 2, OBEN + 0.2, 0.01], [(a - xl) / 2, OBEN + 0.2, 0.01], [(a - xl) / 2, TR - 0.05, 0.01], [-(a - xl) / 2, y1 - 0.05, 0.01]], beton));
    // je zwei Dachfenster links und rechts
    const n = Math.hypot(1, NEIGUNG);
    for (const z of [-2.6, -6.2]) dachfenster(b, (zz, t, d) => [xl + t / n - (d * NEIGUNG) / n, TR + (t * NEIGUNG) / n + d / n, zz], z, 1);
    const k = (f - TR) / (we - xr);
    const m = Math.hypot(1, k);
    for (const z of [-7.6, -10.4]) dachfenster(b, (zz, t, d) => [we - t / m + (d * k) / m, TR + (t * k) / m + d / m, zz], z, -1);
    // die beiden Vordächer, dazwischen das Glas über dem Eingang
    vordach(b, 0.95, a, 0.06, 2.2);
    vordach(b, a, a + 2.6, vor + 0.06, 1.2);
    vordach(b, w - 2.6, w - 0.1, vor + 0.06, 1.2);
    G.box(a + 4.05, 3.72, vor + 0.7, 3.2, 0.07, 1.2, glas, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 4; i++) F.box(a + 2.7 + i * 0.9, 3.6, vor + 0.66, 0.07, 0.12, 1.2, beton, { skip: 'k', bottom: true });
  });
}
export const lindenplatzOffenburg = bauwerk(46.8, 18.6, 23.4, b => {
  b.at(LINKS, 0, 0, 0, () => { eckhaus(b); hinterhaus(b); });
  kaufhaus(b);
});

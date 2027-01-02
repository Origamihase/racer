// Koblenz, der Rathaushof, wie man ihn hinter dem Schängelbrunnen sieht: hinten der lange weiße Flügel mit den sechs grauen Bögen,
// dem Schieferdach und den roten Gauben, links der Vorbau mit seinem Giebel, darüber die beiden Türme, die zum Jesuitenplatz stehen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';

const S = 1.28;
const FARBE = {
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.35), stein: mix(STEIN.granit, STEIN.kalk, 0.5), hell: mix(STEIN.kalk, FASSADE.weiss, 0.35), sims: mix(mix(STEIN.bruch, STEIN.granit, 0.5), P.ink, 0.12), rahmen: mix(FASSADE.weiss, FASSADE.frost, 0.6),
  schiefer: mix(DECKE.schiefer, P.ink, 0.12), rot: mix(mix(LACK.weinrot, DECKE.dunkelrot, 0.5), P.ink, 0.08), laden: mix(LACK.weinrot, DECKE.rot, 0.35), nische: mix(FASSADE.creme, LACK.ocker, 0.18), dunkel: mix(P.glassDark, P.ink, 0.55), ausgang: mix(FASSADE.nebel, LACK.salbei, 0.25),
  bronze: mix(FASSADE.anthrazit, P.ink, 0.35), pflaster: mix(STEIN.granit, STEIN.bruch, 0.55), glas: mix(P.glassDark, FASSADE.anthrazit, 0.25), eisen: mix(P.darkMetal, P.ink, 0.4), zinn: mix(FASSADE.zink, FASSADE.weiss, 0.3), licht: FASSADE.licht, tuer: mix(HOLZ.dunkel, P.ink, 0.5),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss -----------------------------------------------------------------------------------------------------------------
const [XL, XV, XR] = [-12.15, -8.55, 12.15]; // linkes Ende, Ecke am Vorbau, rechtes Ende
const [ZV, ZH, ZR] = [1.4, -4.1, -14.9]; // Vorderwand des Vorbaus, Hofwand, Rückwand
const BOGEN = Array.from({ length: 6 }, (_, i) => -6.9 + i * 3.3);
const [TRAUFE, FIRST, VOR] = [9.8, 16.8, 0.45];
const ZM = (ZH + ZR) / 2;
const STEIL = (FIRST - TRAUFE) / (ZH + VOR - ZM);
/** Tiefe, in der die vordere Dachfläche die Höhe y erreicht. */
const dachtiefe = y => ZH + VOR - (y - TRAUFE) / STEIL;

/** Zwei weiße Flügel mit Sprossen in einem grauen Gewände, y = Unterkante der Bank. */
function doppelfenster(b, x, y, h = 2.15) {
  const { F, G, lod } = b;
  const { stein, sims, rahmen, glas } = FARBE;
  F.box(x, y, 0.02, 1.9, h, 0.08, stein, { skip: 'k', bottom: true });
  F.box(x, y + h - 0.12, 0.03, 2.04, 0.16, 0.12, stein, { skip: 'k', bottom: true });
  F.box(x, y - 0.06, 0.04, 2.06, 0.13, 0.16, sims, { skip: 'k', bottom: true });
  const licht = b.brennt(x, y);
  for (const s of [-0.41, 0.41]) {
    F.rect(x + s, y + 0.2, 0.072, 0.66, h - 0.42, rahmen);
    const oben = (h - 0.42) * 0.36;
    G.rect(x + s, y + 0.27, 0.085, 0.5, h - 0.58 - oben, glas, { licht });
    G.rect(x + s, y + h - 0.21 - oben, 0.085, 0.5, oben - 0.06, glas, { licht });
    if (lod) continue;
    F.rect(x + s, y + 0.27, 0.097, 0.04, h - 0.56, rahmen);
    for (const q of [0.33, 0.66]) F.rect(x + s, y + 0.25 + (h - 0.58 - oben) * q, 0.097, 0.5, 0.04, rahmen);
    F.rect(x + s, y + h - 0.24 - oben / 2, 0.097, 0.5, 0.04, rahmen);
  }
}
/** Gesims über die Breite w: unten die Platte, darüber die vorspringende Kante. */
function gesims(b, x, y, w, h) {
  b.F.box(x, y, 0.04, w, h, 0.18, FARBE.stein, { skip: 'k', bottom: true });
  b.F.box(x, y + h, 0.09, w, 0.12, 0.3, FARBE.sims, { skip: 'k', bottom: true });
}
/** Ecksteine an der Kante x: abwechselnd lang und kurz, s = Richtung in die Wand. */
function ecksteine(b, x, s, y0, y1) {
  const n = Math.round((y1 - y0) / 0.46);
  const h = (y1 - y0) / n;
  if (b.lod) { b.F.box(x + s * 0.2, y0, 0.015, 0.36, y1 - y0, 0.05, FARBE.stein, { skip: 'kbt' }); return; }
  for (let i = 0; i < n; i++) { const w = i % 2 ? 0.3 : 0.48; b.F.box(x + s * (w / 2 + 0.02), y0 + i * h, 0.015, w, h - 0.02, 0.05, FARBE.stein, { skip: 'k', bottom: true }); }
}
/** Dunkles rundes Bildnis an der Wand. */
function medaillon(b, x, y) {
  const { F, lod } = b;
  F.extrude(circle(0.4, lod ? 8 : 16).map(([px, py]) => [x + px, y + py]), 0, 0.08, FARBE.bronze, { caps: 'f' });
  if (lod) return;
  F.extrude(circle(1, 9).map(([px, py]) => [x + px * 0.17, y + 0.03 + py * 0.24]), 0.08, 0.13, mix(FARBE.bronze, FASSADE.stahl, 0.3), { caps: 'f' });
  F.extrude(outward([[x - 0.24, y - 0.24], [x + 0.24, y - 0.24], [x + 0.1, y - 0.1], [x - 0.1, y - 0.1]]), 0.08, 0.12, mix(FARBE.bronze, FASSADE.stahl, 0.2), { caps: 'f' });
}
/** Rote Dachgaube mit geschlossenem Laden, unten bei y0; ihre Vorderwand steht bei z = 0, hinten steckt sie im Dach. */
function rotgaube(b, y0, tief) {
  const { F, lod } = b;
  const { rot, laden, schiefer, sims } = FARBE;
  F.box(0, y0 - 0.12, -tief / 2, 0.98, 1.3, tief, rot, { skip: 'kbt' });
  F.rect(0, y0 + 0.08, 0.012, 0.66, 0.96, laden);
  F.box(0, y0 - 0.06, 0.05, 1.06, 0.1, 0.14, sims, { skip: 'k', bottom: true });
  // vorn der rote Giebel mit seinem Bogen, dahinter das Dach aus Schiefer
  F.extrude([[-0.72, y0 + 1.16], [0.72, y0 + 1.16], [0.72, y0 + 1.28], [0, y0 + 1.72], [-0.72, y0 + 1.28]], -0.16, 0.2, rot, { bottom: true });
  b.dach(() => F.extrude([[-0.66, y0 + 1.17], [0.66, y0 + 1.17], [0.66, y0 + 1.26], [0, y0 + 1.67], [-0.66, y0 + 1.26]], -tief - 0.3, -0.16, schiefer, { bottom: true, caps: '' }));
  if (lod) return;
  F.extrude(circle(0.4, 12).filter(([, q]) => q >= -1e-9).map(([p, q]) => [p, y0 + 1.22 + q * 0.62]), 0.2, 0.215, laden, FLACH);
  for (const s of [-1, 1]) { F.box(s * 0.54, y0 + 0.5, -0.02, 0.14, 0.62, 0.12, rot, { skip: 'k', bottom: true }); F.box(s * 0.58, y0 + 0.06, -0.02, 0.18, 0.34, 0.12, rot, { skip: 'k', bottom: true }); }
}

// ---- Der lange Flügel mit den Bögen ---------------------------------------------------------------------------------------------------
function boegen(b) {
  const { F, lod } = b;
  const { weiss, stein, hell, sims, nische, dunkel, ausgang, tuer } = FARBE;
  const [w, h, dick, raum] = [2.4, 3.3, 0.9, 3.4];
  const kaempfer = h - w / 2;
  const xm = (XV + XR) / 2;
  const breit = XR - XV;
  b.at(0, 0, ZH, 0, () => {
    // (links bis 2 cm hinter die Ecke des Vorbaus, rechts schließt ein Streifen die 2 cm bis zur Seitenwand: sonst sähe man hindurch)
    b.at(xm - 0.02, 0, 0, 0, () => nischenwand(b, breit, 0, 4.6, BOGEN.map(x => x - xm + 0.02), w, h, dick, weiss));
    F.rect(XR - 0.02, 0, -0.003, 0.04, 4.6, weiss);
    // der Gang hinter den Bögen: helle Rückwand, Decke, unten ein dunkler Streifen
    F.rect(xm, 0, -raum, breit, 4.2, nische);
    F.box(xm, 0, -raum + 0.03, breit, 0.5, 0.06, dunkel, { skip: 'kb' });
    F.quad([XV, 4.1, -raum], [XR, 4.1, -raum], [XR, 4.1, -dick], [XV, 4.1, -dick], weiss);
    for (const s of [-1, 1]) b.at(s < 0 ? XV : XR, 0, -raum / 2, (-s * Math.PI) / 2, () => F.rect(0, 0, 0.02, raum, 4.2, nische));
    // im vierten Bogen die dunkle Tür, in den beiden rechten der Durchgang zum Jesuitenplatz
    F.rect((BOGEN[4] + BOGEN[5]) / 2, 0.02, -raum + 0.07, 6.6, 4, dunkel);
    F.extrude(arch(BOGEN[3], 1.7, 0.02, 2.9, lod ? 4 : 8), -raum + 0.06, -raum + 0.075, tuer, FLACH);
    for (const x of BOGEN.slice(4)) F.extrude(arch(x, 1.8, 0.02, 2.75, lod ? 4 : 8), -raum + 0.07, -raum + 0.09, ausgang, FLACH);
    // Pfeiler mit Fuß, Feld und Kämpfer
    const pfeiler = [XV + 0.24, ...BOGEN.slice(1).map(x => x - 1.65), BOGEN[5] + 1.65];
    for (const [i, x] of pfeiler.entries()) {
      const pw = i ? 0.94 : 0.48;
      F.box(x, 0, -dick / 2 + 0.05, pw, kaempfer, dick + 0.06, stein, { skip: 'kbt' });
      F.box(x, 0.06, -dick / 2 + 0.05, pw + 0.14, 0.2, dick + 0.18, hell, { skip: 'kb' });
      F.box(x, kaempfer - 0.2, -dick / 2 + 0.07, pw + 0.16, 0.24, dick + 0.2, hell, { skip: 'k', bottom: true });
      if (i && !lod) F.rect(x, 0.42, 0.092, 0.62, kaempfer - 0.78, hell);
    }
    // die Bogenläufe, oben ihr Schlussstein
    const n = lod ? 6 : 14;
    const lauf = (x, ra, ri) => {
      const kreis = r => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * Math.PI), kaempfer + r * Math.sin((i / n) * Math.PI)]);
      return [...kreis(ra), ...kreis(ri).reverse()];
    };
    for (const [i, x] of BOGEN.entries()) {
      F.extrude(lauf(x, w / 2 + 0.4, w / 2 - 0.02), -dick + 0.02, 0.09, stein, { caps: 'f', bottom: true });
      if (!lod) F.extrude(lauf(x, w / 2 + 0.41, w / 2 + 0.26), 0.09, 0.14, hell, { caps: 'f' });
      F.extrude([[x - 0.18, h - 0.06], [x + 0.18, h - 0.06], [x + 0.29, h + 0.5], [x - 0.29, h + 0.5]], 0.05, 0.26, hell, { caps: 'f', bottom: true });
      F.box(x, h + 0.5, 0.15, 0.7, 0.1, 0.26, sims, { skip: 'k', bottom: true });
      if (!lod && i === 2) F.extrude(circle(1, 8).map(([p, q]) => [x + p * 0.15, h + 0.22 + q * 0.2]), 0.26, 0.3, stein, { caps: 'f' });
    }
    for (const x of [BOGEN[0] + 1.65, BOGEN[1] + 1.65]) medaillon(b, x, 3.86);
    gesims(b, xm, 4.6, breit, 0.26);
  });
}
/** Rechteckring mit gekappten Ecken um (cx, cz): halbe Breite r, Kappe k. */
const ring8 = (cx, cz, r, k, y) => [[[-r + k, r], [r - k, r], [r, r - k], [r, -r + k], [r - k, -r], [-r + k, -r], [-r, -r + k], [-r, r - k]].map(([x, z]) => [cx + x, cz + z]), y];
/** Einer der beiden Ecktürme: Wand mit Ecksteinen, geschweifte Haube, rote Laterne, Kappe und Spitze. */
function turm(b, cx, fahne) {
  const { F, lod } = b;
  const { weiss, schiefer, rot, sims, dunkel, zinn, eisen } = FARBE;
  const R = 2.8;
  const cz = ZR + R;
  const OBEN = 13.3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.at(cx + Math.sin(a) * R, 0, cz + Math.cos(a) * R, a, () => {
      F.rect(0, TRAUFE - 0.6, 0, 2 * R, OBEN - TRAUFE + 0.6, weiss);
      const vorn = i !== 0 && Math.sign(Math.sin(a)) * Math.sign(cx) >= -0.5;
      if (!vorn) return; // zum Dach hin sieht man die Wand kaum
      ecksteine(b, -R, 1, TRAUFE + 0.2, OBEN - 0.02);
      ecksteine(b, R, -1, TRAUFE + 0.2, OBEN - 0.02);
      doppelfenster(b, 0, 10.7, 1.9);
    });
  }
  const gerade = (r, y) => ring8(cx, cz, r, r * 0.02, y);
  loft(F, [gerade(R + 0.12, OBEN), gerade(R + 0.34, OBEN + 0.3), gerade(R + 0.34, OBEN + 0.42)], sims, { bottom: true });
  const o = { bottom: true, smooth: 0.7 };
  b.dach(() => loft(F, [[3.24, 0.1, 13.72], [2.86, 0.16, 14.2], [2.62, 0.3, 14.9], [2.52, 0.5, 15.6], [2.24, 0.62, 16.25], [1.72, 0.55, 16.75], [1.2, 0.4, 16.95]].map(([r, k, y]) => ring8(cx, cz, r, k, y)), schiefer, o));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b.at(cx + Math.sin(a) * 2.7, 0, cz + Math.cos(a) * 2.7, a, () => rotgaube(b, 14.75, 0.9));
  }
  const ring = (r, y) => [ngon(8, r, Math.PI / 8, 0, 0, cx, cz), y];
  loft(F, [ring(1.3, 16.8), ring(1.26, 17.7)], schiefer, {});
  loft(F, [ring(1.36, 17.66), ring(1.5, 17.8), ring(1.5, 17.92)], rot, { bottom: true });
  loft(F, [ring(0.72, 17.9), ring(0.72, 19.5)], dunkel, {});
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    b.at(cx + Math.sin(a) * 1.16, 0, cz + Math.cos(a) * 1.16, a, () => {
      F.box(0, 17.9, 0, 0.26, 1.5, 0.26, rot, { skip: 'tb' });
      if (!lod) F.box(0, 19, 0.02, 0.36, 0.1, 0.36, rot, { bottom: true });
    });
    const m = (i * Math.PI) / 4;
    b.at(cx + Math.sin(m) * 1.1, 0, cz + Math.cos(m) * 1.1, m, () => F.extrude([[-0.46, 19.5], [-0.46, 18.98], ...Array.from({ length: (lod ? 2 : 6) + 1 }, (_, j, q = lod ? 2 : 6) => [-0.31 * Math.cos((j / q) * Math.PI), 19.02 + 0.3 * Math.sin((j / q) * Math.PI)]), [0.46, 18.98], [0.46, 19.5]], -0.1, 0.1, rot, { bottom: true }));
  }
  loft(F, [ring(1.3, 19.42), ring(1.36, 19.82), ring(1.66, 20.06), ring(1.66, 20.2)], rot, { bottom: true });
  b.dach(() => loft(F, [ring(1.7, 20.2), ring(1.32, 20.56), ring(1.34, 21.1), ring(1.16, 21.7), ring(0.7, 22.12), ring(0.2, 22.3)], schiefer, o));
  if (fahne) {
    b.dach(() => loft(F, [ring(0.36, 22.16), ring(0.16, 22.9), ring(0.05, 23.7)], schiefer, {}));
    F.rod([cx, 23.6, cz], [cx, 25.3, cz], 0.035, eisen, { seg: 5, caps: true });
    F.rod([cx - 0.5, 24.5, cz], [cx + 0.5, 24.5, cz], 0.03, eisen, { seg: 4, caps: true });
    F.rod([cx - 0.7, 24.95, cz], [cx + 0.4, 24.95, cz], 0.03, eisen, { seg: 4, caps: true });
    F.extrude(outward([[cx + 0.3, 24.8], [cx + 0.95, 24.8], [cx + 0.82, 24.95], [cx + 0.95, 25.1], [cx + 0.3, 25.1]]), cz - 0.03, cz + 0.03, eisen, { bottom: true });
    return;
  }
  loft(F, [ring(0.34, 22.16), ring(0.12, 22.8), ring(0.07, 23.6), ring(0.19, 23.7), ring(0.19, 24), ring(0.1, 24.2)], zinn, { bottom: true });
}
function fluegel(b) {
  const { F } = b;
  const { weiss, schiefer, sims, stein, eisen } = FARBE;
  const breit = XR - XV;
  b.at((XV + XR) / 2, 0, ZH, 0, () => {
    F.rect(0, 4.6, 0, breit, TRAUFE - 4.8, weiss);
    F.box(0, 8.98, 0.14, breit, 0.42, 0.28, stein, { skip: 'k', bottom: true });
    F.box(0, 9.4, 0.2, breit, 0.36, 0.4, sims, { skip: 'k', bottom: true });
    F.box(0, 9.72, VOR + 0.04, breit, 0.13, 0.14, eisen, { bottom: true });
  });
  for (const x of BOGEN) b.at(0, 0, ZH, 0, () => doppelfenster(b, x, 6));
  // die beiden Enden und die Rückwand; links steht in echt der nächste Flügel, dort und rechts laufen die gleichen Fenster weiter
  for (const s of [-1, 1]) b.at(s * XR, 0, ZM, (s * Math.PI) / 2, () => {
    const lang = ZH - ZR;
    F.rect(0, 0, 0, lang, TRAUFE - 0.2, weiss);
    gesims(b, 0, 4.6, lang, 0.26);
    F.box(0, 9.3, 0.18, lang, 0.46, 0.36, sims, { skip: 'k', bottom: true });
    for (const x of [-3.4, 0, 3.4]) { doppelfenster(b, x, 6); doppelfenster(b, x, 1.25); }
    F.box(0, 0, 0.02, lang - 0.04, 0.5, 0.1, stein, { skip: 'kb' });
  });
  b.at(0, 0, ZR, Math.PI, () => F.rect(0, 0, 0, 2 * XR, TRAUFE, weiss));
  // das Schieferdach, an den Enden abgewalmt
  const [xa, xf, za, ze] = [XR + VOR, XR + VOR - 4, ZH + VOR, ZR - VOR];
  b.dach(() => {
    F.quad([-xa, TRAUFE, za], [xa, TRAUFE, za], [xf, FIRST, ZM], [-xf, FIRST, ZM], schiefer);
    F.quad([xa, TRAUFE, ze], [-xa, TRAUFE, ze], [-xf, FIRST, ZM], [xf, FIRST, ZM], schiefer);
    F.tri([xa, TRAUFE, za], [xa, TRAUFE, ze], [xf, FIRST, ZM], schiefer);
    F.tri([-xa, TRAUFE, ze], [-xa, TRAUFE, za], [-xf, FIRST, ZM], schiefer);
  });
  // zwei Reihen roter Gauben, darüber die kleinen dreieckigen
  for (const [y, reihe] of [[11, BOGEN], [13.2, BOGEN]]) for (const x of reihe) b.at(x, 0, dachtiefe(y), 0, () => rotgaube(b, y, 1.3 / STEIL + 0.35));
  for (const x of BOGEN.slice(0, 5)) b.at(x, 0, dachtiefe(15.4), 0, () => F.extrude([[-0.5, 15.34], [0.5, 15.34], [0.5, 15.42], [0, 15.84], [-0.5, 15.42]], -0.7, 0.12, FARBE.rot, { bottom: true }));
}

// ---- Der Vorbau mit dem Giebel zum Hof ---------------------------------------------------------------------------------------------------
function vorbau(b) {
  const { F, G, lod } = b;
  const { weiss, stein, sims, schiefer, dunkel, eisen, licht } = FARBE;
  const [OBEN, SPITZE] = [13.3, 15.4];
  const lang = ZV - ZH;
  const zm = (ZV + ZH) / 2;
  const breit = XV - XL;
  const stock = [[1.25, 2.15], [6, 2.15], [10.35, 1.85]];
  const wand = (w, fenster) => {
    F.rect(0, 0, 0, w, OBEN - 0.1, weiss);
    F.box(0, 0, 0.02, w, 0.62, 0.1, stein, { skip: 'kb' });
    gesims(b, 0, 4.6, w, 0.26);
    gesims(b, 0, 9.2, w, 0.42);
    F.box(0, 12.6, 0.06, w, 0.4, 0.22, stein, { skip: 'k', bottom: true });
    F.box(0, 13, 0.16, w + 0.02, 0.28, 0.42, sims, { skip: 'k', bottom: true });
    for (const x of fenster) for (const [y, h] of stock) doppelfenster(b, x, y, h);
  };
  // zum Hof hin (nach rechts) zwei Fenster je Stock, dazwischen ein Bildnis, oben der Giebel
  b.at(XV, 0, zm, Math.PI / 2, () => {
    wand(lang, [-1.2, 1.66]);
    ecksteine(b, -lang / 2, 1, 0.62, 12.6);
    medaillon(b, 0.24, 3.86);
    F.extrude([[-lang / 2, OBEN - 0.12], [lang / 2, OBEN - 0.12], [0, SPITZE - 0.08]], -0.3, 0, weiss, { caps: 'f' });
    F.extrude(circle(1, lod ? 7 : 14).map(([p, q]) => [p * 0.5, 13.86 + q * 0.3]), 0, 0.03, dunkel, { caps: 'f' });
    // das Giebelgesims, beide Schrägen
    for (const s of [-1, 1]) F.extrude(outward([[s * (lang / 2 + 0.36), OBEN], [0, SPITZE], [0, SPITZE - 0.34], [s * (lang / 2 - 0.36), OBEN]]), 0, 0.34, stein, { caps: 'f', bottom: true });
  });
  // nach vorn ein Fenster je Stock, an der Ecke die Laterne
  b.at((XL + XV) / 2, 0, ZV, 0, () => {
    wand(breit, [-0.35]);
    ecksteine(b, breit / 2, -1, 0.62, 12.6);
    F.rod([breit / 2 - 0.3, 3.2, 0.02], [breit / 2 - 0.3, 3.3, 0.42], 0.035, eisen, { seg: 5, caps: true });
    if (!lod) F.rod([breit / 2 - 0.3, 2.96, 0.03], [breit / 2 - 0.3, 3.28, 0.3], 0.025, eisen, { seg: 4, caps: true });
    F.box(breit / 2 - 0.3, 3.28, 0.42, 0.2, 0.08, 0.2, eisen, { bottom: true });
    G.frust(breit / 2 - 0.3, 3.36, 0.42, 0.2, 0.2, 0.34, 0.34, 0.42, licht, { licht: true });
    F.frust(breit / 2 - 0.3, 3.78, 0.42, 0.42, 0.42, 0.08, 0.08, 0.26, eisen, { bottom: true });
  });
  b.at(XL, 0, zm, -Math.PI / 2, () => wand(lang, [0]));
  b.at((XL + XV) / 2, 0, ZH, Math.PI, () => F.rect(0, TRAUFE - 0.4, 0, breit, OBEN - TRAUFE + 0.4, weiss));
  // das Dach: First quer zum Hof, hinten steckt es im großen Dach
  const k = (SPITZE - OBEN) / (lang / 2 + 0.36);
  b.dach(() => b.at(0, 0, zm, Math.PI / 2, () => F.extrude(outward([[-lang / 2 - 0.36, OBEN], [0, SPITZE], [lang / 2 + 0.36, OBEN], [lang / 2 + 0.36, OBEN + 0.13], [0, SPITZE + 0.13], [-lang / 2 - 0.36, OBEN + 0.13]]), XL - 0.2, XV + 0.36, schiefer, { bottom: true })));
  b.at(XL, 0, zm, -Math.PI / 2, () => F.extrude([[-lang / 2, OBEN - 0.12], [lang / 2, OBEN - 0.12], [0, OBEN - 0.12 + (lang / 2) * k]], -0.3, 0, weiss, { caps: 'f' }));
}

export const rathaushofKoblenz = bauwerk(31.6, 18.4, 32.6, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  // das Pflaster des Hofs vor und unter den Bögen
  b.F.box((XV + XR) / 2, 0, -3.6, XR - XV, 0.07, 7.8, FARBE.pflaster, { skip: 'b' });
  boegen(b);
  fluegel(b);
  vorbau(b);
  turm(b, XL + 2.8, false);
  turm(b, XR - 2.8, true);
}));

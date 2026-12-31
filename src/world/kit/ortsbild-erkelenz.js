// Erkelenz, der Markt: vorn das weiß getünchte Alte Rathaus mit seinen spitzen Arkaden, dahinter St. Lambertus mit dem Turm aus
// Backstein und hellen Steinbändern.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. Das Rathaus steht fast in voller Größe (SR), die Kirche ist kleiner (SK), weil sie am Markt weiter hinten steht.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei, klinker, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { goldDial } from './wahrzeichen-berlin-bis-hannover.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { PI } = Math;
const FARBE = {
  weiss: mix(FASSADE.weiss, PUTZ.hell[0], 0.2), innen: mix(FASSADE.weiss, FASSADE.nebel, 0.35), schiefer: mix(DECKE.schiefer, DECKE.anthrazit, 0.55), stein: mix(FASSADE.stahl, FASSADE.nebel, 0.45), eisen: mix(FASSADE.stahl, P.ink, 0.6),
  fluegel: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tuer: mix(LACK.tanne, P.ink, 0.45), dunkel: mix(P.ink, FASSADE.anthrazit, 0.35), figur: mix(FASSADE.sandstein, PUTZ.ocker[1], 0.35),
  ziegel: mix(BACKSTEINE.klinker[1], FASSADE.sandstein, 0.22), turm: mix(BACKSTEINE.klinker[2], FASSADE.kiesel, 0.38), band: mix(FASSADE.sandstein, FASSADE.beton, 0.5), helm: mix(DECKE.anthrazit, DECKE.braun, 0.3), boden: mix(BACKSTEINE.klinker[2], STEIN.schiefer, 0.5),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const [SR, SK] = [0.88, 0.55];

// ==== Das Alte Rathaus ===================================================================================================================
const RAT = { b: 12.15, t: 18.5, traufe: 10.2, first: 18.6, decke: 4.75, halle: 11.1 };
/** Fenster mit Gitter aus Bleisprossen in seiner flachen Bogenblende. */
function saalfenster(b, x) {
  const { F, G, lod } = b;
  const [y, w, h] = [5.95, 1.5, 2.35];
  F.box(x, y - 0.18, 0.05, w + 0.36, 0.18, 0.2, FARBE.stein, VORN);
  F.rect(x, y, 0.02, w + 0.24, h + 0.16, FARBE.stein);
  F.rect(x, y + 0.02, 0.035, w, h, FARBE.fluegel);
  G.rect(x, y + 0.08, 0.05, w - 0.14, h - 0.14, FARBE.glas, { licht: b.brennt(x, y) });
  if (lod) return;
  for (const q of [-0.25, 0, 0.25]) F.rect(x + q * w, y + 0.06, 0.062, q ? 0.04 : 0.09, h - 0.1, FARBE.fluegel);
  for (const q of [0.25, 0.5, 0.75]) F.rect(x, y + h * q, 0.07, w - 0.1, 0.045, FARBE.fluegel);
}
/** Eine Wand mit spitzen Arkaden. offen: Mitten der Bögen, zu: Bögen, die nur als Blende zu sehen sind, saal: Mitten der Fenster. */
function arkadenwand(b, breite, offen, zu, saal) {
  const { F, lod } = b;
  const n = lod ? 6 : 12;
  const { weiss, eisen, stein } = FARBE;
  const loch = x => arch(x, 2.6, 0, 4.15, n, true);
  F.extrude([[0, 0], [breite, 0], [breite, RAT.traufe - 0.1], [0, RAT.traufe - 0.1]], -0.75, 0, weiss, { caps: 'fb', holes: offen.map(loch) });
  // Bogenläufe, einen Hauch vor der Wand
  for (const x of [...offen, ...zu]) F.extrude(arch(x, 3, 0, 4.5, n, true), 0, 0.05, weiss, { caps: 'f', holes: [loch(x)] });
  // Flache Blenden um die Fenster und das schmale Gesims darunter
  for (const x of saal) F.extrude(arch(x, 3.15, 5.35, 3.95, n), 0, 0.09, weiss, { caps: 'f', holes: [arch(x, 2.6, 5.35, 3.6, n)] });
  F.box(breite / 2, 5.05, 0.05, breite, 0.16, 0.14, stein, VORN);
  for (const x of saal) saalfenster(b, x);
  // Maueranker
  if (!lod) for (const x of offen.slice(1).map((v, i) => (v + offen[i]) / 2)) for (const y of [4.55, 8.9]) { F.rect(x, y - 0.26, 0.015, 0.07, 0.52, eisen); for (const q of [-0.26, 0.2]) F.rect(x, y + q, 0.02, 0.36, 0.06, eisen); }
}
function rathaus(b) {
  const { F, lod } = b;
  const { b: B, t: T, traufe, first, decke, halle } = RAT;
  const { weiss, innen, schiefer, stein, dunkel, figur, tuer, eisen, boden, fluegel } = FARBE;
  const front = [2.35, B / 2, B - 2.35];
  const lang = [2.3, 5.8, 9.3];
  const saal = [2.3, 5.8, 9.3, 12.8];
  arkadenwand(b, B, front, [], front);
  // Rechte Seite: drei offene Bögen, das Portal von 1756, ganz hinten ein kleines Fenster und der Wappenstein
  b.at(B, 0, 0, PI / 2, () => {
    arkadenwand(b, T, lang, [], saal);
    F.extrude(arch(12.9, 2.1, 0, 3.7, lod ? 5 : 10), 0, 0.12, stein, { caps: 'f' });
    F.extrude(arch(12.9, 1.55, 0.25, 3.1, lod ? 5 : 10), 0.12, 0.13, tuer, FLACH);
    if (!lod) { F.rect(12.9, 0.25, 0.145, 0.05, 3, dunkel); for (const s of [-1, 1]) F.rect(12.9 + s * 0.38, 1.25, 0.145, 0.44, 1.1, dunkel); }
    F.box(16.6, 5.95, 0.03, 1.1, 1.5, 0.06, stein, VORN); F.rect(16.6, 6.05, 0.075, 0.8, 1.3, fluegel);
    F.box(15.5, 4.5, 0.05, 0.75, 1.25, 0.14, stein, VORN);
    F.box(16.3, 1.6, 0.03, 0.8, 0.9, 0.06, stein, VORN); F.rect(16.3, 1.68, 0.075, 0.6, 0.74, dunkel);
  });
  // Linke Seite: zwei der fünf Bögen sind zugemauert
  b.at(0, 0, -T, -PI / 2, () => arkadenwand(b, T, lang.map(v => T - v).reverse(), [2.2, 5.7], [2.2, 5.7, 9.2, 12.7, 16.2]));
  b.at(B, 0, -T, PI, () => F.rect(-B / 2 + B, 0, 0, B, traufe - 0.1, weiss));
  // Die offene Halle: Boden aus Klinker, Decke, Wand mit der Tür
  const m = -(0.75 + halle) / 2;
  F.box(B / 2, 0, m, B - 1.5, 0.3, halle - 0.75, boden, { skip: 'b' });
  F.box(B / 2, decke, m, B - 1.5, 0.1, halle - 0.75, innen, { skip: 'tkflr', bottom: true });
  F.rect(B / 2, 0.3, -halle, B - 1.5, decke - 0.3, innen);
  F.rect(B - 4.1, 0.3, -halle + 0.02, 1.1, 2.3, dunkel);
  // Walmdach aus Schiefer: unten flacher, dann steil
  const ring = (d, dz, y) => [[[-d, d], [B + d, d], [B + d, -T - d], [-d, -T - d]].map(([x, z]) => [x, z + dz]), y];
  b.dach(() => {
    loft(F, [ring(0.42, 0, traufe - 0.02), ring(-0.85, 0, traufe + 1.05)], schiefer, { bottom: false, top: false });
    const [a, y0, zf] = [0.85, traufe + 1.05, 4.6];
    F.poly([[a, y0, -a], [B - a, y0, -a], [B / 2, first, -zf]], schiefer);
    F.poly([[B - a, y0, -a], [B - a, y0, -T + a], [B / 2, first, -T + zf], [B / 2, first, -zf]], schiefer);
    F.poly([[B - a, y0, -T + a], [a, y0, -T + a], [B / 2, first, -T + zf]], schiefer);
    F.poly([[a, y0, -T + a], [a, y0, -a], [B / 2, first, -zf], [B / 2, first, -T + zf]], schiefer);
  });
  F.poly([[-0.42, traufe - 0.03, 0.42], [-0.42, traufe - 0.03, -T - 0.42], [B + 0.42, traufe - 0.03, -T - 0.42], [B + 0.42, traufe - 0.03, 0.42]], innen, { beide: true });
  // Dachgauben mit spitzem Helm: vorn eine, rechts und links je zwei, dazu der Schornstein
  const gaube = () => {
    F.box(0, 0, -0.6, 0.95, 1.15, 1.5, schiefer, { skip: 'kb' });
    F.rect(0, 0.2, 0.17, 0.6, 0.75, fluegel);
    b.dach(() => F.frust(0, 1.15, -0.35, 1.35, 1.3, 0.05, 0.05, 1.7, schiefer, { bottom: true }));
    if (!lod) F.rod([0, 2.8, -0.35], [0, 3.4, -0.35], 0.03, eisen, { seg: 4 });
  };
  const hoehe = v => traufe + 1.05 + (first - traufe - 1.05) * (v - 0.85) / (B / 2 - 0.85);
  b.at(B / 2, hoehe(1.75) - 0.15, -1.3, 0, gaube);
  for (const z of [-5.6, -11.6]) { b.at(B - 1.7, hoehe(2.1) - 0.2, z, PI / 2, gaube); b.at(1.7, hoehe(2.1) - 0.2, z, -PI / 2, gaube); }
  F.box(B / 2 + 1.1, first - 3, -T + 4.2, 0.9, 3.6, 0.8, eisen, { skip: 'b' });
  // Marienfigur an der Ecke: Konsole, Figur, Baldachin
  b.at(B, 0, 0, PI / 4, () => {
    F.lathe(0, 4.7, 0.15, [[0.08, 0], [0.42, 0.45], [0.42, 0.6]], stein, { seg: 6, bottom: true });
    F.lathe(0, 5.3, 0.2, [[0.26, 0], [0.2, 0.75], [0.27, 1.05], [0.1, 1.3]], figur, { seg: lod ? 5 : 8 });
    F.ball(0, 6.72, 0.2, 0.17, figur, { ws: 6, hs: 5 });
    F.lathe(0, 7.05, 0.15, [[0.3, 0], [0.46, 0.12], [0.46, 0.3], [0.05, 0.42]], stein, { seg: 6, bottom: true });
  });
}

// ==== St. Lambertus ======================================================================================================================
/** Vierkantiger Kasten um (0, z) mit den Seiten w, d von y0 bis y1. */
const kasten = (F, x, z, w, d, y0, y1, farbe, o = {}) => F.box(x, y0, z, w, y1 - y0, d, farbe, { skip: 'b', ...o });
function kirchturm(b) {
  const { F, lod } = b;
  const { turm, band, dunkel, helm, eisen } = FARBE;
  const n = lod ? 5 : 8;
  const stufen = [[12.4, 0, 21], [11.9, 21, 34], [11.3, 34, 52]];
  for (const [w, y0, y1] of stufen) kasten(F, 0, 0, w, w, y0, y1, turm, { skip: y1 === 52 ? 'b' : 'b' });
  // Helle Steinbänder, unten dichter
  for (let y = 3; y < 33; y += lod ? 4.4 : 2.2) { const w = y < 20.5 ? 12.4 : 11.9; F.box(0, y, 0, w + 0.12, 0.55, w + 0.12, band, { bottom: true }); }
  for (const [y, w] of [[21, 12.7], [33.7, 12.6], [51.4, 12.2]]) F.box(0, y, 0, w, 0.7, w, band, { bottom: true });
  // Eckpfeiler mit Fialen
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const [a, w, y0, y1] of [[6.1, 1.9, 0, 21.4], [5.8, 1.6, 21.4, 34.2], [5.5, 1.3, 34.2, 52.3]]) kasten(F, sx * a, sz * a, w, w, y0, y1, turm);
    F.box(sx * 5.5, 52.3, sz * 5.5, 1.1, 3.4, 1.1, band, { skip: 'b' });
    F.frust(sx * 5.5, 55.7, sz * 5.5, 1.3, 1.3, 0.1, 0.1, 3.8, band, { bottom: true });
  }
  // Auf jeder Seite: zwei schlanke Fenster in der Mitte, zwei Schallöffnungen oben, Brüstung
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    for (const s of [-1, 1]) {
      F.extrude(arch(s * 2, 1.5, 24.5, 7.4, n, true), 5.95, 6.05, dunkel, { caps: 'f' });
      F.extrude(arch(s * 2, 2.5, 37, 11.6, n, true), 5.65, 5.95, band, { caps: 'f', holes: [arch(s * 2, 1.9, 37.4, 10.7, n, true)] });
      F.extrude(arch(s * 2, 1.9, 37.4, 10.7, n, true), 5.65, 5.7, dunkel, FLACH);
      if (!lod) { F.rect(s * 2, 37.4, 5.76, 0.22, 8.4, band); for (const y of [40, 42.6]) F.rect(s * 2, y, 5.74, 1.9, 0.18, band); }
    }
    F.box(0, 52.1, 5.75, 9.6, 0.25, 0.25, band, VORN); F.box(0, 53.4, 5.75, 9.6, 0.25, 0.25, band, VORN);
    for (let k = -4; k <= 4; k += lod ? 2 : 1) F.box(k * 1.05, 52.35, 5.75, 0.3, 1.05, 0.2, band, { skip: 'bt' });
  });
  // Achteckiger Helm mit Kranz, vier Uhren am Fuß, oben Kugel und Hahn
  const acht = (r, y) => [ngon(8, r, PI / 8), y];
  b.dach(() => {
    loft(F, [acht(4.7, 52.05), acht(4.35, 56.5), acht(1.75, 72)], helm, { top: false, bottom: false });
    loft(F, [acht(2.1, 71.7), acht(2.3, 72.2), acht(2.3, 72.9), acht(1.5, 73.3), acht(0.14, 81)], helm, { bottom: true });
  });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    F.box(0, 55.4, 3.85, 2.9, 2.9, 1.3, helm, { skip: 'kb', bottom: true });
    b.at(0, 56.85, 4.5, 0, () => { b.G.disc(0, 0, 0.02, 1.38, P.gold, { seg: lod ? 10 : 18 }); goldDial(b, 0, 0, 1.2, dunkel, P.gold); });
  });
  F.rod([0, 80.6, 0], [0, 83, 0], 0.09, eisen, { seg: 5 });
  F.ball(0, 81.4, 0, 0.36, P.gold, { ws: 8, hs: 6 });
}
function kirchenschiff(b) {
  const { F, lod } = b;
  const { ziegel, schiefer, dunkel, band } = FARBE;
  const n = lod ? 5 : 8;
  const [x0, x1] = [5.9, 24.2];
  const m = (x0 + x1) / 2;
  // Mittelschiff mit Satteldach, davor das Seitenschiff mit Pultdach
  kasten(F, m, 0, x1 - x0, 10, 0, 14.4, ziegel, { skip: 'bt' });
  b.dach(() => { for (const s of [-1, 1]) { const q = [[x0, 14.35, s * 5.4], [x1, 14.35, s * 5.4], [x1, 21.6, 0], [x0, 21.6, 0]]; F.poly(s > 0 ? q : q.reverse(), schiefer); } });
  F.box(m, 13.95, 5.15, x1 - x0, 0.38, 0.4, band, VORN);
  kasten(F, m, 7, x1 - x0, 4, 0, 6.2, ziegel, { skip: 'bt' });
  b.dach(() => F.quad([x0, 6.1, 9.35], [x1, 6.1, 9.35], [x1, 8.7, 5.02], [x0, 8.7, 5.02], schiefer));
  F.box(m, 5.75, 9.13, x1 - x0 - 0.06, 0.33, 0.3, band, VORN);
  for (const x of [8.2, 11.6, 15, 18.4, 21.8]) {
    F.extrude(arch(x, 1.5, 9.8, 2.9, n), 5.01, 5.04, dunkel, FLACH);
    F.rect(x, 1.8, 9.04, 1.7, 3.1, dunkel);
  }
}
function vierung(b) {
  const { F, lod } = b;
  const { ziegel, schiefer, dunkel, band } = FARBE;
  const n = lod ? 4 : 7;
  const x = 32.6;
  kasten(F, x, 0, 16.8, 16.8, 0, 29.8, ziegel, { skip: 'bt' });
  F.box(x, 29.3, 0, 17.1, 0.42, 17.1, band, { bottom: true });
  b.dach(() => F.frust(x, 29.75, 0, 17.8, 17.8, 0.1, 0.1, 9.4, schiefer, { bottom: true }));
  F.rod([x, 39, 0], [x, 41.6, 0], 0.09, FARBE.eisen, { seg: 4 });
  for (const [px, pz, a] of [[x, 8.4, 0], [x + 8.4, 0, PI / 2], [x - 8.4, 0, -PI / 2]]) b.at(px, 0, pz, a, () => {
    for (let i = -3; i <= 3; i++) F.extrude(arch(i * 2.1, 1.1, 25.6, 2.3, n), 0.01, 0.03, dunkel, FLACH);
    for (const v of a ? [] : [-4.5, 0, 4.5]) F.extrude(arch(v, 1.8, 7, 10, n), 0.01, 0.03, dunkel, FLACH);
  });
}

export const marktErkelenz = davorFrei(klinker(bauwerk(40, 18.6, 46.4, b => {
  platzpflaster(b.F, -20, 20, 1.6, -10);
  b.at(8.6, 0, 1.2, 0, () => b.xf([0, 0, 0], [0, 0, 0], SR, () => rathaus(b)));
  b.at(-15.6, 0, -14.8, 0, () => b.xf([0, 0, 0], [0, 0, 0], SK, () => { kirchturm(b); kirchenschiff(b); vierung(b); }));
}), FARBE.ziegel, FARBE.turm));

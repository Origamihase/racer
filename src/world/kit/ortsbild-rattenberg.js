// Rattenberg am Inn, wie man es hinter dem Notburgabrunnen sieht: das alte Rathaus, heute Bezirksgericht, mit Erker und Uhrtürmchen, daneben die
// Straßendurchfahrt (das „neue Tor“ von 1953) und rechts die Bürgerhäuser Bienerstraße 78, 79 und 80 in Creme, Altrosa und Grün.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, x = 0 ist das Fallrohr zwischen den beiden Hälften des Gerichts.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const S = 0.94;
const FARBE = {
  gericht: mix(mix(FASSADE.zink, FASSADE.kiesel, 0.4), P.wall[4], 0.3), gang: mix(mix(FASSADE.nebel, P.wall[4], 0.45), FASSADE.kalk, 0.25), weiss: FASSADE.frost, leibung: mix(FASSADE.zink, FASSADE.blech, 0.2), holz: mix(FASSADE.weiss, FASSADE.frost, 0.5),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), blech: mix(P.darkMetal, P.ink, 0.35), helm: mix(DECKE.zinn, P.ink, 0.42), ziegel: mix(mix(DECKE.braun, DECKE.dunkelrot, 0.35), DECKE.pech, 0.3), first: mix(DECKE.braun, DECKE.dunkelrot, 0.5), rohr: mix(P.darkMetal, P.ink, 0.45),
  marmor: mix(mix(STEIN.tuff, FASSADE.kalk, 0.5), STEIN.granit, 0.2), marmorhell: mix(mix(STEIN.tufflicht, FASSADE.kalk, 0.5), FASSADE.kiesel, 0.3), tor: mix(HOLZ.honig, HOLZ.hell, 0.35), torfuge: mix(HOLZ.honig, HOLZ.dunkel, 0.5), tief: mix(DUNKEL, STEIN.bruch, 0.1),
  schrift: mix(P.ink, DECKE.blechgruen, 0.25), blau: P.marine, rost: mix(P.rust, HOLZ.schwarz, 0.5), glocke: mix(P.brass, HOLZ.schwarz, 0.62), kamin: mix(FASSADE.kiesel, STEIN.bruch, 0.3), gold: mix(P.gold, P.brass, 0.4),
  creme: mix(mix(FASSADE.sand, FASSADE.kalk, 0.6), P.wall[4], 0.1), rosa: mix(mix(mix(STEIN.tuff, FASSADE.dunkelrot, 0.26), LACK.rosa, 0.16), STEIN.granit, 0.3), gruen: mix(mix(P.wall[4], DECKE.blechgruen, 0.3), FASSADE.zink, 0.42), ocker: mix(mix(FASSADE.lehm, FASSADE.sandstein, 0.35), STEIN.bruch, 0.2), laden: mix(P.glassDark, P.ink, 0.68),
  gesimsbraun: mix(HOLZ.braun, HOLZ.schwarz, 0.5), altstein: mix(FASSADE.kalk, STEIN.granit, 0.35), rahmenbraun: mix(HOLZ.stamm, LACK.weinrot, 0.25), rahmendunkel: mix(HOLZ.dunkel, HOLZ.schwarz, 0.4), stoff: mix(FASSADE.weiss, FASSADE.kiesel, 0.25), stoffrand: FASSADE.zink,
  rot: mix(LACK.geranie, LACK.weinrot, 0.3), rotnaht: mix(LACK.geranie, FASSADE.weiss, 0.45), sockelrot: mix(STEIN.rotsand, STEIN.tuff, 0.4), geranie: LACK.geranie, dach: mix(DECKE.zinn, DECKE.pech, 0.4),
};
const FLACH = { caps: 'f', sides: false };

const [XL, XM, X1, X2, X3, XR] = [-11.7, 0, 19.8, 25.8, 31.8, 37.7]; // linke Hälfte, rechte Hälfte mit dem Tor, drei Bürgerhäuser
const MITTE = -(XL + XR) / 2;
const [ZV, TIEF, HAUS] = [1.25, 12.2, 9.4]; // Straßenwand, Tiefe des Gerichts und der Bürgerhäuser
const TRAUFE = 13.82;
const [FIRST, LINKS] = [19.7, 18]; // Firsthöhen der beiden Hälften
const BAENKE = [4.2, 7.6, 11]; // so hoch liegen die Fensterbänke
const ERKER = 9.33;
const TOR = { x: 16.78, r: 2.72, kaempfer: 3.4, h: 2 };

/** Fenster in weißer Faschung: tiefe Leibung, zwei Flügel mit Sprossen. x Mitte, y Unterkante, w und h außen. */
function fenster(b, x, y, w, h, o = {}) {
  const { F, G, lod } = b;
  const { weiss, leibung, blech, glas } = FARBE;
  const { rahmen = weiss, sprossen = FARBE.holz, tief = leibung, reihen = 3, bank = true, rand = 0.13 } = o;
  F.box(x, y, 0.012, w, h, 0.05, rahmen, { skip: 'k', bottom: true });
  const [lw, lh] = [w - 2 * rand, h - rand - 0.06];
  F.rect(x, y + 0.06, 0.047, lw, lh, tief);
  const [fw, fh] = [lw - 0.16, lh - 0.17];
  F.rect(x, y + 0.08, 0.058, fw, fh, sprossen);
  const licht = b.brennt(x, y);
  if (lod) G.rect(x, y + 0.14, 0.07, fw - 0.12, fh - 0.12, glas, { licht });
  else {
    for (const s of [-1, 1]) G.rect(x + s * fw * 0.245, y + 0.15, 0.069, fw * 0.38, fh - 0.14, glas, { licht });
    for (let i = 1; i < reihen; i++) F.rect(x, y + 0.13 + ((fh - 0.12) * i) / reihen, 0.08, fw - 0.06, 0.035, sprossen);
  }
  if (!bank) return;
  F.box(x, y - 0.1, 0.075, w + 0.1, 0.13, 0.17, rahmen, { skip: 'k', bottom: true });
  F.box(x, y + 0.03, 0.09, w + 0.14, 0.035, 0.22, blech, { skip: 'k', bottom: true });
}
/** Fallrohr von y1 bis zum Boden, oben ein Stück zurück zur Rinne. */
function fallrohr(b, x, y1, unten = FARBE.rohr) {
  const { F, lod } = b;
  const seg = lod ? 3 : 6;
  F.rod([x, 1.9, 0.13], [x, y1 - 0.55, 0.13], 0.07, FARBE.rohr, { seg });
  F.rod([x, 0.05, 0.13], [x, 1.9, 0.13], 0.085, unten, { seg });
  F.rod([x, y1 - 0.55, 0.13], [x, y1, 0.4], 0.07, FARBE.rohr, { seg });
}
const BUCHSTABEN = {
  A: [[0, 0, 0.3, 1], [0.3, 1, 0.6, 0], [0.12, 0.34, 0.48, 0.34]], B: [[0, 0, 0, 1], [0, 1, 0.45, 1], [0.5, 0.94, 0.5, 0.6], [0, 0.52, 0.45, 0.52], [0.54, 0.44, 0.54, 0.06], [0, 0, 0.48, 0]],
  C: [[0.55, 1, 0.08, 1], [0, 0.92, 0, 0.08], [0.08, 0, 0.55, 0]], E: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0.5, 0.42, 0.5], [0, 0, 0.5, 0]], G: [[0.55, 1, 0.08, 1], [0, 0.92, 0, 0.08], [0.08, 0, 0.55, 0], [0.55, 0, 0.55, 0.45], [0.3, 0.45, 0.55, 0.45]],
  H: [[0, 0, 0, 1], [0.55, 0, 0.55, 1], [0, 0.5, 0.55, 0.5]], I: [[0.28, 0, 0.28, 1]], K: [[0, 0, 0, 1], [0, 0.42, 0.52, 1], [0.18, 0.58, 0.56, 0]], N: [[0, 0, 0, 1], [0, 1, 0.55, 0], [0.55, 0, 0.55, 1]],
  R: [[0, 0, 0, 1], [0, 1, 0.45, 1], [0.5, 0.94, 0.5, 0.56], [0, 0.48, 0.45, 0.48], [0.24, 0.46, 0.55, 0]], S: [[0.55, 1, 0.08, 1], [0, 0.92, 0, 0.58], [0.06, 0.5, 0.5, 0.5], [0.55, 0.42, 0.55, 0.08], [0.48, 0, 0, 0]],
  T: [[0, 1, 0.6, 1], [0.3, 0, 0.3, 1]], Z: [[0, 1, 0.55, 1], [0.55, 1, 0, 0], [0, 0, 0.55, 0]], 6: [[0.5, 1, 0, 0.5], [0, 0.5, 0, 0], [0, 0, 0.5, 0], [0.5, 0, 0.5, 0.45], [0, 0.45, 0.5, 0.45]], 7: [[0, 1, 0.5, 1], [0.5, 1, 0.15, 0]],
};
/** Ein Buchstabe aus geraden Strichen, h hoch, Mitte unten bei (x, y), um a gedreht. */
function zeichen(b, c, x, y, a, h, farbe, z = 0.03) {
  b.xf([x, y, z], [0, 0, a], h, () => {
    for (const [x0, y0, x1, y1] of BUCHSTABEN[c] ?? []) {
      const [dx, dy] = [x1 - x0, y1 - y0];
      b.xf([(x0 + x1) / 2 - 0.29, (y0 + y1) / 2, 0], [0, 0, Math.atan2(dy, dx)], 1, () => b.F.rect(0, -0.08, 0, Math.hypot(dx, dy) + 0.14, 0.16, farbe));
    }
  });
}

// ---- Das Bezirksgericht ------------------------------------------------------------------------------------------------------------------------
/** Umriss der Durchfahrt, unten offen: von rechts unten über den Korbbogen nach links unten. e: um so viel größer. */
const torbogen = (n, e = 0) => [[TOR.x + TOR.r + e, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [TOR.x + Math.cos(a) * (TOR.r + e), TOR.kaempfer + Math.sin(a) * (TOR.h + e)]; }), [TOR.x - TOR.r - e, 0]];
/** Vier Seiten des Erkers von links nach rechts, um e nach außen versetzt. */
const erkerring = (e = 0) => [[-1.55 - e, -0.3], [-1.55 - e, 0], [-0.86 - e * 0.55, 0.72 + e * 0.85], [0, 0.98 + e], [0.86 + e * 0.55, 0.72 + e * 0.85], [1.55 + e, 0], [1.55 + e, -0.3]];

/** Straßen- oder Rückwand der rechten Hälfte mit der Öffnung der Durchfahrt; s = −1 spiegelt sie für die Rückseite. */
function torwand(b, s) {
  const n = b.lod ? 6 : 14;
  const m = (XM + X1) / 2;
  const pts = [[XM, 0], ...torbogen(n).reverse(), [X1, 0], [X1, 13.7], [XM, 13.7]].map(([x, y]) => [s * (x - m), y]);
  b.at(m, 0, 0, 0, () => b.F.extrude(pts, -0.02, 0, FARBE.gericht, FLACH));
}
/** Die Durchfahrt: Wände und Gewölbe innen, vorn das weiße Band um den Bogen. */
function durchfahrt(b) {
  const { F, lod } = b;
  const { gang, weiss } = FARBE;
  const n = lod ? 6 : 14;
  const p = torbogen(n);
  for (let i = 0; i + 1 < p.length; i++) {
    const [[x0, y0], [x1, y1]] = [p[i], p[i + 1]];
    F.quad([x0, y0, 0], [x1, y1, 0], [x1, y1, -TIEF], [x0, y0, -TIEF], i === 0 || i === p.length - 2 ? gang : weiss);
  }
  F.extrude([...torbogen(n, 0.2), ...torbogen(n).reverse()], 0, 0.03, weiss, { caps: 'f', sides: !lod });
}
/** Der Erker: unten eine Brüstung aus rötlichem Stein auf Stufen, darüber dreimal vier Fenster und weiße Gesimse. */
function erker(b) {
  const { F, G, lod } = b;
  const { gericht, weiss, holz, glas, blech, marmor, marmorhell, rost } = FARBE;
  const ring = (y0, y1, e, farbe, e1 = e) => loft(F, [[erkerring(e), y0], [erkerring(e1), y1]], farbe, { top: false, bottom: true });
  const kappe = (y, e) => b.dach(() => loft(F, [[erkerring(e), y], [erkerring(e), y + 0.04]], blech, { top: true, bottom: true }));
  ring(3.9, 13.3, 0, gericht);
  // die Stufen darunter und die Brüstung mit ihren fünf Säulchen
  for (const [k, [y0, y1]] of [[2.62, 2.78], [2.78, 2.92], [2.92, 3.06]].entries()) loft(F, [[erkerring(-0.75 + k * 0.28).map(([x, z]) => [x, z * (0.35 + k * 0.25)]), y0], [erkerring(-0.6 + k * 0.28).map(([x, z]) => [x, z * (0.5 + k * 0.25)]), y1]], marmor, { top: false, bottom: true });
  ring(3.06, 3.2, 0.06, marmorhell, 0.1);
  ring(3.2, 3.9, -0.04, marmorhell);
  const ecken = erkerring(0.02).slice(1, 6);
  for (const [x, z] of ecken) F.cyl(x * 0.98, 3.2, z, 0.075, 0.075, 0.74, marmor, { seg: lod ? 4 : 7 });
  ring(3.9, 4.04, 0.09, marmor);
  for (const [i, y] of BAENKE.entries()) {
    ring(y - (i ? 0.2 : 0.14), y, i ? 0.1 : 0.12, i ? weiss : marmor, i ? 0.17 : 0.16);
    kappe(y, 0.19);
    if (i) { ring(y - 1.32, y - 1.16, 0.05, weiss, 0.12); kappe(y - 1.16, 0.14); }
    const seiten = erkerring().slice(1, 6);
    for (let k = 0; k < 4; k++) {
      const [[ax, az], [bx, bz]] = [seiten[k], seiten[k + 1]];
      const l = Math.hypot(bx - ax, bz - az);
      b.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bx - ax, bz - az) - Math.PI / 2, () => {
        const [w, h] = [l - 0.03, 1.72];
        F.rect(0, y + 0.04, 0.02, w, h, weiss);
        const [gw, gh] = [w - 0.3, h - 0.24];
        G.rect(0, y + 0.16, 0.034, gw, gh, glas, { licht: b.brennt(ERKER + ax, y) });
        if (!lod) for (const t of [1 / 3, 2 / 3]) F.rect(0, y + 0.14 + gh * t, 0.045, gw + 0.02, 0.035, holz);
      });
    }
  }
  if (!lod) { F.rod([0, 6.62, 1.02], [0, 7.05, 1.06], 0.035, rost, { seg: 5 }); F.rod([0.02, 6.62, 1.04], [0.2, 6.92, 1.12], 0.025, rost, { seg: 5 }); }
}
/** Gesims und Rinne über die ganze Straßenseite, am Erker laufen sie um ihn herum. */
function gesims(b) {
  const { F } = b;
  const { weiss, blech } = FARBE;
  for (const [x0, x1] of [[XL, ERKER - 1.6], [ERKER + 1.6, X1]]) {
    const [m, l] = [(x0 + x1) / 2, x1 - x0];
    F.box(m, 13.22, 0.07, l, 0.2, 0.2, weiss, { skip: 'k', bottom: true });
    F.box(m, 13.4, 0.14, l, 0.32, 0.36, weiss, { skip: 'k', bottom: true });
    F.box(m, 13.69, 0.34, l, 0.15, 0.2, blech, { skip: 'k', bottom: true });
  }
  b.at(ERKER, 0, 0, 0, () => {
    for (const [y0, y1, e, e1, farbe] of [[13.22, 13.42, 0.1, 0.16, weiss], [13.42, 13.71, 0.22, 0.34, weiss], [13.71, 13.84, 0.42, 0.42, blech]]) loft(F, [[erkerring(e), y0], [erkerring(e1), y1]], farbe, { top: false, bottom: true });
  });
}
/** Das Dach: rechts mit gewalmten Enden, links etwas niedriger. Vor der Rinne liegen die Schneefänge. */
function gerichtsdach(b) {
  const { F, lod } = b;
  const { ziegel, first, blech, gericht, kamin } = FARBE;
  const [v, h, m] = [0.36, -TIEF - 0.36, -TIEF / 2];
  const [wl, wr] = [1.9, 2.6];
  const knick = (wl * (LINKS - TRAUFE)) / (FIRST - TRAUFE); // hier läuft der First der linken Hälfte in den Walm
  b.dach(() => {
    F.quad([XM, TRAUFE, v], [X1, TRAUFE, v], [X1 - wr, FIRST, m], [XM + wl, FIRST, m], ziegel);
    F.quad([X1, TRAUFE, h], [XM, TRAUFE, h], [XM + wl, FIRST, m], [X1 - wr, FIRST, m], ziegel);
    F.tri([X1, TRAUFE, v], [X1, TRAUFE, h], [X1 - wr, FIRST, m], ziegel);
    F.tri([XM, TRAUFE, h], [XM, TRAUFE, v], [XM + wl, FIRST, m], ziegel);
    F.quad([XL, TRAUFE, v], [XM, TRAUFE, v], [knick, LINKS, m], [XL, LINKS, m], ziegel);
    F.quad([XM, TRAUFE, h], [XL, TRAUFE, h], [XL, LINKS, m], [knick, LINKS, m], ziegel);
    if (lod) return;
    F.rod([XM + wl - 0.1, FIRST + 0.02, m], [X1 - wr + 0.1, FIRST + 0.02, m], 0.13, first, { seg: 6 });
    F.rod([XL + 0.1, LINKS + 0.02, m], [knick, LINKS + 0.02, m], 0.13, first, { seg: 6 });
    for (const [x, s] of [[XM, wl], [X1, -wr]]) F.rod([x, TRAUFE + 0.02, v], [x + s, FIRST + 0.02, m], 0.11, first, { seg: 6 });
    // die Schneefänge: zwei Reihen auf der rechten Hälfte, eine links
    const reihe = (x0, x1, t, hoch) => { const y = TRAUFE + (hoch - TRAUFE) * t; const z = v + (m - v) * t; for (const q of [0.12, 0.26]) F.rod([x0, y + q, z], [x1, y + q, z], 0.025, blech, { seg: 3 }); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 0.9)) F.rod([x, y - 0.03, z], [x, y + 0.28, z], 0.025, blech, { seg: 3 }); };
    reihe(XL + 0.3, XM - 0.3, 0.09, LINKS);
    reihe(XM + 0.5, ERKER - 1.8, 0.09, FIRST); reihe(ERKER + 1.8, X1 - 0.5, 0.09, FIRST);
    reihe(XM + 1.4, ERKER - 1.6, 0.45, FIRST); reihe(ERKER + 1.6, X1 - 1.7, 0.45, FIRST);
  });
  // links steht das Dach als Giebel über dem Nachbarn; hinten schauen zwei Kamine über den First
  b.at(XL, 0, m, -Math.PI / 2, () => F.extrude([[-TIEF / 2, 0], [TIEF / 2, 0], [TIEF / 2, TRAUFE - 0.02], [0, LINKS - 0.14], [-TIEF / 2, TRAUFE - 0.02]], -0.02, 0, gericht, FLACH));
  for (const s of [-1, 1]) b.at(XL, 0, m, -Math.PI / 2, () => b.dach(() => F.extrude(outward([[0, LINKS + 0.03], [0, LINKS - 0.22], [s * (TIEF / 2 + 0.36), TRAUFE - 0.25], [s * (TIEF / 2 + 0.36), TRAUFE + 0.03]]), -0.05, 0.05, first, { bottom: true })));
  for (const [x, y, w] of [[7.7, 20.9, 0.9], [-4.4, 18.9, 0.6]]) { F.box(x, 17, m - 0.9, w, y - 17, 0.6, kamin, { skip: 'b' }); b.dach(() => F.frust(x, y, m - 0.9, w + 0.16, 0.76, 0.2, 0.2, 0.3, blech, { bottom: true })); }
}
/** Das Türmchen über dem Erker: achteckig, unten die Glocke, darüber die quadratische Uhr, dann der spitze Helm mit Kugel und Wetterfahne. */
function tuermchen(b) {
  const { F, G, lod } = b;
  const { weiss, helm, blech, glocke, tief, holz, gold, rost } = FARBE;
  const M = 1 / Math.cos(Math.PI / 8);
  const achteck = r => ngon(8, r * M, Math.PI / 8);
  const Z = -0.42;
  b.at(ERKER, 0, Z, 0, () => {
    b.dach(() => loft(F, [[outward([[-0.6, 1.62], [0.6, 1.62], [1.72, 0.55], [1.72, -1.3], [0.6, -2], [-0.6, -2], [-1.72, -1.3], [-1.72, 0.55]].reverse()), 13.84], [outward([[-0.56, 1.34], [0.56, 1.34], [1.34, 0.56], [1.34, -0.56], [0.56, -1.34], [-0.56, -1.34], [-1.34, -0.56], [-1.34, 0.56]].reverse()), 14.5]], blech, { top: false }));
    loft(F, [[achteck(1.27), 14.3], [achteck(1.27), 16.62], [achteck(1.36), 16.72], [achteck(1.36), 18.12], [achteck(1.6), 18.36]], weiss, { top: false });
    b.dach(() => {
      loft(F, [[achteck(1.7), 18.36], [achteck(1.3), 18.92], [achteck(0.92), 20.05], [achteck(0.5), 21.35], [achteck(0.1), 22.4]], helm, { top: false, bottom: true });
      F.cyl(0, 22.35, 0, 0.09, 0.05, 1, helm, { seg: lod ? 4 : 6 });
      F.ball(0, 23.3, 0, 0.2, gold, { ws: lod ? 5 : 9, hs: lod ? 4 : 6 });
      F.rod([0, 23.4, 0], [0, 25, 0], 0.035, rost, { seg: 4 });
      if (!lod) for (const a of [0, 1]) b.xf([0, 23.95, 0], [0, a * Math.PI / 2 + 0.4, 0], 1, () => F.rod([-0.42, 0, 0], [0.42, 0, 0], 0.022, rost, { seg: 4 }));
      F.box(0.12, 24.42, 0, 1, 0.26, 0.03, rost, { bottom: true });
    });
    // vorn Glocke und Uhr, in den beiden schrägen Seiten kleine Fenster
    b.at(0, 0, 1.27, 0, () => {
      F.rect(0, 15.2, 0.02, 0.76, 1.12, tief);
      F.box(0, 15.1, 0.08, 0.86, 0.09, 0.2, holz, { skip: 'k', bottom: true });
      F.lathe(0, 15.36, 0.06, [[0.24, 0], [0.19, 0.12], [0.15, 0.36], [0.05, 0.46]], glocke, { seg: lod ? 6 : 10 });
      if (!lod) F.rod([0, 15.8, 0.06], [0, 16.28, 0.04], 0.03, glocke, { seg: 4 });
    });
    b.at(0, 0, 1.36, 0, () => {
      F.box(0, 17.04, 0.02, 0.98, 0.98, 0.06, blech, { skip: 'k', bottom: true });
      F.rect(0, 17.09, 0.06, 0.88, 0.88, holz);
      if (!lod) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.xf([Math.sin(a) * 0.35, 17.53 + Math.cos(a) * 0.35, 0.07], [0, 0, i % 3 ? 0 : 0.0001], 1, () => F.rect(0, -0.05, 0, i % 3 ? 0.035 : 0.06, 0.1, tief)); }
      for (const [a, l] of [[-1.15, 0.2], [0.35, 0.29]]) b.xf([0, 17.53, 0.08], [0, 0, a], 1, () => F.rect(0, -0.04, 0, 0.05, l + 0.04, tief));
    });
    for (const s of [-1, 1]) b.at(s * 1.36 * Math.SQRT1_2, 0, 1.36 * Math.SQRT1_2, s * Math.PI / 4, () => {
      F.rect(0, 17.1, 0.02, 0.62, 0.86, blech);
      F.rect(0, 17.17, 0.032, 0.5, 0.72, tief);
      if (!lod) { F.rect(0, 17.17, 0.042, 0.04, 0.72, blech); F.rect(0, 17.5, 0.042, 0.5, 0.04, blech); }
      F.box(0, 17.01, 0.08, 0.72, 0.09, 0.2, blech, { skip: 'k', bottom: true });
    });
  });
}
/** Der dunkle Adler über dem Portal, flach vor der Wand. */
function adler(b, x, y) {
  const halb = [[0, 0], [0.09, 0.1], [0.07, 0.2], [0.2, 0.06], [0.23, 0.16], [0.29, 0.12], [0.31, 0.26], [0.36, 0.25], [0.33, 0.62], [0.24, 0.74], [0.16, 0.6], [0.07, 0.6], [0.06, 0.7], [0.12, 0.76], [0.05, 0.84], [0, 0.84]];
  const pts = b.lod ? [[-0.3, 0.2], [0, 0], [0.3, 0.2], [0.28, 0.72], [-0.28, 0.72]] : [...halb, ...halb.slice(1, -1).reverse().map(([p, q]) => [-p, q])];
  b.F.extrude(outward(pts.map(([p, q]) => [x + p, y + q])), 0, 0.06, FARBE.schrift, { caps: 'f', bottom: true });
}
/** Das Erdgeschoss: Marmorportal mit der Schrift im Bogen, zwei Durchgänge, links die Tür des Gasthauses. */
function erdgeschoss(b) {
  const { F, G, lod } = b;
  const { marmor, marmorhell, tor, torfuge, tief, glas, blech, schrift, blau, weiss } = FARBE;
  const n = lod ? 6 : 14;
  const [x, w, h] = [2.75, 2.17, 2.42];
  const innen = arch(x, w, 0, h, n);
  F.extrude(arch(x, 2.85, 0, 2.76, n), 0, 0.09, marmorhell, { caps: 'f', holes: [innen.map(([p, q]) => [p, Math.max(q, 0.004)])] });
  F.extrude(innen, 0, 0.02, tor, FLACH);
  F.rect(x, 0, 0.032, w - 0.02, 0.34, blech);
  // im Bogen fünf Scheiben um den oberen Rand der Tür
  const yc = h - w / 2;
  const [r0, r1] = [w / 2 - 0.3, w / 2 - 0.1];
  for (let i = 0; i < 5; i++) {
    const [a, c] = [(i + 0.1) / 5, (i + 0.9) / 5].map(t => t * Math.PI);
    const pt = (r, t) => [x + Math.cos(t) * r, yc + Math.sin(t) * r, 0.034];
    const m = (a + c) / 2;
    G.quad(pt(r0, a), pt(r1, a), pt(r1, m), pt(r0, m), glas, { licht: true }); G.quad(pt(r0, m), pt(r1, m), pt(r1, c), pt(r0, c), glas, { licht: true });
  }
  if (!lod) {
    for (const s of [-0.46, 0.02, 0.46]) F.rect(x + s * 1.36, 0.36, 0.036, 0.03, s === 0.02 ? 1.7 : 1.36, torfuge);
    F.rod([x - 0.12, 0.95, 0.08], [x - 0.12, 1.5, 0.08], 0.02, blech, { seg: 4 });
    // die Schrift läuft im Bogen um das Portal
    const text = [...'BEZIRKSGERICHT RATTENBERG'];
    for (const [i, c] of text.entries()) { const a = 2.74 - (i / (text.length - 1)) * 2.34; zeichen(b, c, x + Math.cos(a) * 1.86, 1.32 + Math.sin(a) * 1.86, a - Math.PI / 2, 0.235, schrift); }
    for (const [i, q] of [[0, '6'], [1, '7']]) { const m = x - 0.17 + i * 0.34; F.box(m, 2.85, 0.01, 0.28, 0.2, 0.03, blau, { skip: 'k', bottom: true }); zeichen(b, '7', m - 0.05, 2.89, 0, 0.11, weiss); zeichen(b, q, m + 0.06, 2.89, 0, 0.11, weiss); }
  }
  adler(b, x, 3.42);
  // zwei Durchgänge mit Gewänden aus Marmor
  for (const m of [6.7, 12.1]) {
    F.extrude([[m - 0.85, 0], [m + 0.85, 0], [m + 0.85, 2.52], [m - 0.85, 2.52]], 0, 0.08, marmor, { caps: 'f', holes: [[[m - 0.62, 0.004], [m + 0.62, 0.004], [m + 0.62, 2.26], [m - 0.62, 2.26]]] });
    F.rect(m, 0, 0.012, 1.26, 2.28, tief);
  }
  // die linke Hälfte: ein Bogen aus Marmor und zwei kleine Fenster
  const links = arch(-5.9, 1.36, 0, 2.2, n);
  F.extrude(arch(-5.9, 1.9, 0, 2.5, n), 0, 0.09, marmor, { caps: 'f', holes: [links.map(([p, q]) => [p, Math.max(q, 0.004)])] });
  F.extrude(links, 0, 0.012, tief, FLACH);
  if (!lod) { G.rect(-5.9, 0.1, 0.022, 1, 1.95, glas, { licht: true }); F.rect(-5.9, 0.1, 0.034, 0.07, 1.98, blech); }
  for (const m of [-1.55, -3.95]) fenster(b, m, 1.02, 1.07, 1.1, { reihen: 2 });
}
function bezirksgericht(b) {
  const { F } = b;
  const { gericht: putz, rost } = FARBE;
  F.rect((XL + XM) / 2, 0, 0, XM - XL, 13.7, putz);
  torwand(b, 1);
  b.at(0, 0, -TIEF, 0, () => b.at((XM + X1), 0, 0, Math.PI, () => torwand(b, -1)));
  b.at((XL + XM) / 2, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, XM - XL, 13.7, putz));
  durchfahrt(b);
  for (const [i, y] of BAENKE.entries()) {
    for (const x of [-10.4, -8.2, -6, -3.8, -1.4, 1.3, 3.87, 6.49, 12.29, 15.14, 17.97]) if (i || x < 13) fenster(b, x, y, 1.2, 1.86);
  }
  gesims(b);
  gerichtsdach(b);
  b.at(ERKER, 0, 0, 0, () => erker(b));
  tuermchen(b);
  erdgeschoss(b);
  fallrohr(b, XM, 13.7, mix(rost, FARBE.marmor, 0.25));
  fallrohr(b, X1 - 0.02, 13.7);
}

// ---- Die drei Bürgerhäuser -----------------------------------------------------------------------------------------------------------------
/** Wände eines Hauses hinter seiner Blendmauer; die Mauer selbst zeichnet jedes Haus selbst. oben: Höhe links und rechts. */
function mauern(b, x0, x1, [yl, yr], putz) {
  const { F } = b;
  const { blech, dach } = FARBE;
  const pts = [[x0, 0], [x1, 0], [x1, yr], [x0, yl]];
  F.poly(pts.map(([x, y]) => [x, y, 0]), putz);
  F.poly([pts[2], pts[1], pts[0], pts[3]].reverse().map(([x, y]) => [x, y, -0.35]).reverse(), putz);
  const m = (x0 + x1) / 2;
  b.at(m, 0, -HAUS, Math.PI, () => F.rect(0, 0, 0, x1 - x0, Math.min(yl, yr) - 1.2, putz));
  // das Grabendach dahinter: zwei flache Flächen, die zur Mitte fallen
  const [r, t] = [Math.min(yl, yr) - 0.45, Math.min(yl, yr) - 1.5];
  b.dach(() => {
    F.quad([x0, r, -0.35], [m, t, -0.35], [m, t, -HAUS], [x0, r, -HAUS], dach);
    F.quad([m, t, -0.35], [x1, r, -0.35], [x1, r, -HAUS], [m, t, -HAUS], dach);
    // die Abdeckung der Blendmauer
    F.extrude([[x0, yl], [x1, yr], [x1, yr + 0.1], [x0, yl + 0.1]], -0.4, 0.3, blech, { bottom: true });
  });
}
/** Gesims unter der schrägen Mauerkrone: h hoch. */
function krone(b, x0, x1, [yl, yr], h, farbe) {
  const { F } = b;
  F.extrude([[x0, yl - h], [x1, yr - h], [x1, yr], [x0, yl]], 0, 0.12, farbe, { caps: 'f', bottom: true });
  F.extrude([[x0, yl - h * 0.45], [x1, yr - h * 0.45], [x1, yr], [x0, yl]], 0.12, 0.24, farbe, { caps: 'f', bottom: true });
}
/** Kasten der Regenrinne vor der Wand, darunter das Rohr mit einem Knick zur Hauskante bei x1. */
function rinnenkasten(b, x, y, x1) {
  const { F, lod } = b;
  const { rohr } = FARBE;
  b.dach(() => F.frust(x, y - 0.05, 0.22, 0.24, 0.24, 0.46, 0.4, 0.42, rohr, { bottom: true }));
  F.rod([x, y, 0.2], [x1, y - 0.95, 0.13], 0.07, rohr, { seg: lod ? 3 : 6 });
  F.rod([x1, y - 0.95, 0.13], [x1, 0.05, 0.13], 0.07, rohr, { seg: lod ? 3 : 6 });
}
/** Weiße Markise mit kurzem Behang, w breit. */
function markise(b, x, w) {
  const { F, lod } = b;
  const { stoff, stoffrand, blech } = FARBE;
  const [y0, y1, vor] = [3.62, 2.86, 1.32];
  b.at(x, 0, 0, Math.PI / 2, () => b.dach(() => F.extrude([[-0.02, y0], [-0.02, y0 - 0.06], [-vor, y1 - 0.06], [-vor, y1]], -w / 2, w / 2, stoff, { bottom: true })));
  F.rect(x, y1 - 0.3, vor + 0.02, w - 0.04, 0.26, stoffrand, { beide: true });
  if (!lod) for (const s of [-1, 1]) F.rod([x + s * (w / 2 - 0.06), y0 - 0.12, 0.05], [x + s * (w / 2 - 0.06), y1 - 0.09, vor - 0.06], 0.035, blech, { seg: 4 });
}
/** Schaufenster mit hellen Pfosten. */
function schaufenster(b, x, w, y0, h, pfosten, licht = true) {
  const { F, G } = b;
  F.box(x, y0, 0.012, w + 0.36, h + 0.1, 0.05, pfosten, { skip: 'k', bottom: true });
  G.rect(x, y0 + 0.02, 0.05, w, h, FARBE.laden, { licht });
}
/** Bienerstraße 78, cremeweiß. */
function creme(b) {
  const { F, lod } = b;
  const { creme: putz, weiss, blech } = FARBE;
  const oben = [15.9, 14.75];
  mauern(b, X1, X2, oben, putz);
  krone(b, X1, X2, oben, 0.5, weiss);
  for (const x of [1.05, 2.85, 4.65]) for (const [y, h] of [[4.7, 1.45], [7.65, 1.4], [10.6, 1.35]]) fenster(b, X1 + x, y, 1.18, h, { reihen: y > 10 ? 2 : 3, bank: false });
  fenster(b, X1 + 1.95, 13.25, 0.98, 0.78, { reihen: 2, bank: false });
  rinnenkasten(b, X1 + 5.35, 12.75, X2 - 0.05);
  schaufenster(b, X1 + 1.5, 2, 0.1, 2.75, weiss); schaufenster(b, X1 + 4.35, 2.1, 0.45, 2.4, weiss);
  if (!lod) F.rect(X1 + 1.35, 0.1, 0.062, 0.06, 2.6, blech);
  markise(b, X1 + 1.5, 2.75); markise(b, X1 + 4.4, 2.8);
}
/** Bienerstraße 79, altrosa mit alten Steingewänden und braunem Gesims. */
function altrosa(b) {
  const { F, G, lod } = b;
  const { rosa, gesimsbraun, altstein, rahmenbraun, ocker, weiss, tief, glas } = FARBE;
  const oben = [14.3, 14.2];
  mauern(b, X2, X3, oben, rosa);
  krone(b, X2, X3, oben, 0.85, gesimsbraun);
  const dunkel = mix(rosa, HOLZ.schwarz, 0.22);
  for (const x of [1.12, 3.02, 4.9]) {
    fenster(b, X2 + x, 4.4, 1.12, 1.45, { rahmen: altstein, sprossen: rahmenbraun, tief, reihen: 1, bank: false, rand: 0.16 });
    fenster(b, X2 + x, 7.35, 1, 1.25, { rahmen: altstein, sprossen: rahmenbraun, tief, reihen: 1, bank: false, rand: 0.16 });
    // oben ohne Gewände, die Fenster sitzen tief in der Wand
    F.rect(X2 + x, 9.85, 0.02, 0.74, 1.02, dunkel);
    F.rect(X2 + x - 0.05, 9.88, 0.032, 0.62, 0.78, rahmenbraun);
    for (const s of lod ? [0] : [-1, 1]) G.rect(X2 + x - 0.05 + s * 0.145, 9.94, 0.044, lod ? 0.5 : 0.22, 0.66, glas, { licht: b.brennt(X2 + x, 10) });
  }
  F.rect(X2 + 3.1, 11.95, 0.02, 0.26, 0.28, tief);
  rinnenkasten(b, X2 + 0.32, 11.5, X2 + 0.16);
  F.rect(X2 + 3.1, 0, 0.012, 5.4, 3.5, ocker);
  b.at(0, 0, 0.012, 0, () => { schaufenster(b, X2 + 1.75, 2, 0.1, 2.75, weiss); schaufenster(b, X2 + 4.45, 1.9, 0.4, 2.45, weiss); });
  markise(b, X2 + 1.75, 2.6); markise(b, X2 + 4.5, 2.6);
}
/** Runde rote Markise wie ein halber Korb: Rippen vom Drehpunkt an der Wand, unten der gezackte Behang. */
function korb(b, x, w) {
  const { F, lod } = b;
  const { rot, rotnaht } = FARBE;
  const [y, r, vor] = [2.78, 1.16, 1.2];
  const n = lod ? 3 : 6;
  const m = lod ? 4 : 8;
  const p = (i, k) => { const [a, t] = [(i / n) * (Math.PI / 2), (k / m) * Math.PI]; const q = Math.sin(t) ** 0.62; return [x - Math.cos(t) * (w / 2), y + Math.sin(a) * r * q, 0.02 + Math.cos(a) * vor * q]; };
  b.dach(() => {
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) F.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), rot, { beide: true });
    if (!lod) for (const i of [0, 2, 4]) for (let k = 0; k < m; k++) F.rod(p(i, k), p(i, k + 1), 0.022, rotnaht, { seg: 3 });
  });
  for (let k = 0; k < m; k++) {
    const [a, c] = [p(0, k), p(0, k + 1)];
    F.poly([[a[0], y - 0.24, a[2]], ...(lod ? [] : [[(a[0] + c[0]) / 2, y - 0.32, (a[2] + c[2]) / 2]]), [c[0], y - 0.24, c[2]], c, a], rot, { beide: true });
  }
}
/** Bienerstraße 80, grün: Geranien vor jedem Fenster, unten roter Marmor und drei runde Markisen. */
function gruen(b) {
  const { F, G, lod } = b;
  const { gruen: putz, weiss, rahmendunkel, tief, sockelrot, laden, geranie, blech } = FARBE;
  const oben = [14.2, 14.1];
  mauern(b, X3, XR, oben, putz);
  krone(b, X3, XR, oben, 0.62, weiss);
  const stelle = (x, y, w, h) => {
    fenster(b, X3 + x, y, w, h, { sprossen: rahmendunkel, tief, reihen: 1, bank: false });
    F.box(X3 + x, y - 0.04, 0.2, w - 0.06, 0.2, 0.28, rahmendunkel, { skip: 'k', bottom: true });
    b.bewuchs(F, X3 + x - w / 2, X3 + x + w / 2, y + 0.15, 0.24, 0.34, [geranie, mix(geranie, LACK.weinrot, 0.4)], { s: lod ? 0.4 : 0.2, rb: lod ? 0.2 : 0.12, seed: 3 + Math.round(x * 7 + y) });
  };
  for (const x of [1.05, 2.95, 4.85]) { stelle(x, 4.55, 1.05, 1.6); stelle(x, 7.35, 0.98, 1.4); }
  for (const x of [1.75, 4.15]) stelle(x, 10.05, 0.92, 1.25);
  b.dach(() => F.frust(X3 + 2.95, 11.7, 0.22, 0.3, 0.44, 0.42, 0.44, 0.24, blech, { bottom: true }));
  F.box((X3 + XR) / 2 + 0.01, 0, 0.012, XR - X3 + 0.02, 2.98, 0.06, sockelrot, { skip: 'k' });
  b.dach(() => F.box(XR - 0.04, 13.52, (-HAUS - 0.35) / 2, 0.12, 0.2, HAUS - 0.4, blech, { bottom: true }));
  for (const [x, w, y0] of [[1.12, 1.5, 0.62], [2.98, 1.3, 0.12], [4.8, 1.3, 0.62]]) {
    F.rect(X3 + x, y0, 0.05, w, 2.7 - y0, rahmendunkel);
    G.rect(X3 + x, y0 + 0.1, 0.062, w - 0.2, 2.5 - y0, laden, { licht: true });
    korb(b, X3 + x, w + 0.42);
  }
  // links am Haus hängt an einem Eisen ein ovales dunkles Schild (ohne Aufschrift)
  if (lod) return;
  F.rod([X3 + 0.24, 4, 0], [X3 + 0.24, 4, 0.92], 0.03, blech, { seg: 4 }); F.rod([X3 + 0.24, 3.55, 0], [X3 + 0.24, 3.98, 0.6], 0.025, blech, { seg: 4 });
  b.at(X3 + 0.24, 3.52, 0.66, Math.PI / 2, () => F.extrude(circle(1, 14).map(([p, q]) => [p * 0.21, q * 0.36]), -0.025, 0.025, blech));
}

export const bezirksgerichtRattenberg = bauwerk(46.8, 10.2, 23.6, b => b.xf([MITTE * S, 0, ZV * S], [0, 0, 0], S, () => {
  const { F } = b;
  bezirksgericht(b);
  creme(b);
  altrosa(b);
  gruen(b);
  // wo ein Haus höher ist als sein Nachbar oder frei steht, sieht man seine glatte Seitenwand
  const seite = (x, s, y0, y1, farbe, z0 = 0, z1 = -HAUS) => b.at(x, 0, (z0 + z1) / 2, (s * Math.PI) / 2, () => F.rect(0, y0, 0, z0 - z1, y1 - y0, farbe));
  seite(XR, 1, 0, 13.6, FARBE.gruen);
  seite(X1, -1, 13, 14.25, FARBE.creme);
  seite(X2, 1, 13.2, 14.25, FARBE.creme);
  seite(X1, 1, 0, 13.7, FARBE.gericht, -HAUS, -TIEF);
  // die Enden der Blendmauern über ihren Nachbarn
  for (const [x, s, y0, y1, farbe] of [[XR, 1, 13.6, 14.1, FARBE.gruen], [X1, -1, 14.25, 15.9, FARBE.creme], [X2, 1, 14.25, 14.75, FARBE.creme]]) seite(x, s, y0, y1, farbe, 0, -0.35);
}));

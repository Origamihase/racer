// Herford, der Neue Markt am Neustädter Brunnen: in der Mitte die Johanniskirche mit Chor und spitzem Turm, rechts das Wulferthaus mit seinem
// Giebel der Weserrenaissance, links die beiden Fachwerkhäuser Neuer Markt 5 und 7.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird je Haus in echten Metern, SH und SK verkleinern am Ende. +z zeigt zum Platz, jedes Haus hat seine Vorderwand bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft, outward } from './wahrzeichen-formen.js';
import { rundum } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach } from './ortsbild-landsberg.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const [SH, SK] = [0.76, 0.62]; // Häuser, Kirche
const PUTZROT = mix(mix(LACK.lachs, FASSADE.ziegel, 0.45), PUTZ.ocker[1], 0.16);
const BALKEN = mix(mix(FASSADE.nussbaum, HOLZ.ochsenblut, 0.22), HOLZ.schwarz, 0.45);
const FARBE = {
  rot: PUTZROT, strebe: mix(PUTZROT, HOLZ.ochsenblut, 0.26), sand: mix(STEIN.gelbsand, FASSADE.muschel, 0.5), sims: mix(mix(STEIN.sandstein, FASSADE.muschel, 0.6), STEIN.bruch, 0.3), hell: mix(STEIN.hellsand, STEIN.gelbsand, 0.4), fuge: mix(STEIN.bruch, FASSADE.schiefer, 0.35),
  laden: mix(DECKE.zinn, FASSADE.anthrazit, 0.5), riegel: mix(DECKE.zinn, P.ink, 0.35), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), blei: mix(FASSADE.zink, FASSADE.blech, 0.5), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4), creme: mix(STEIN.kalk, PUTZ.land[0], 0.3),
  balken: BALKEN, schnitzrot: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.35), blattrot: mix(LACK.weinrot, DECKE.hellrot, 0.3), blattgruen: mix(LACK.tanne, P.ink, 0.35), blattgold: mix(LACK.ocker, FASSADE.lehm, 0.35), gold: P.gold,
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.4), fach: mix(PUTZ.weiss[1], FASSADE.nebel, 0.35), grau: mix(FASSADE.kiesel, STEIN.hellsand, 0.3), gruen: mix(LACK.tanne, P.ink, 0.55), braun: mix(HOLZ.dunkel, HOLZ.schwarz, 0.4), bretter: mix(HOLZ.teer, HOLZ.schwarz, 0.4), ort: mix(HOLZ.grau, HOLZ.teer, 0.55),
  laden7: mix(HOLZ.schwarz, P.ink, 0.35), ziegel: mix(DECKE.hellrot, DECKE.rot, 0.4), first: mix(DECKE.hellrot, DECKE.orange, 0.4), altdach: mix(DECKE.braun, DECKE.dunkelrot, 0.35),
  stein: mix(mix(STEIN.bruch, STEIN.gelbsand, 0.55), HOLZ.honig, 0.16), kante: mix(STEIN.gelbsand, FASSADE.muschel, 0.62), helm: mix(DECKE.schieferhell, STEIN.bruch, 0.45), helmrand: mix(DECKE.schieferhell, FASSADE.schiefer, 0.6), kupfer: mix(STEIN.rotsand, DECKE.schieferhell, 0.45), lamelle: mix(HOLZ.schwarz, FASSADE.schiefer, 0.3),
};
const NUR = { caps: 'f', sides: false };
const eckig = (h, c) => outward([[h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h], [h - c, -h]]);
const oktagon = h => eckig(h, h * 0.586);
const fuerbeide = (fn) => { fn(-1); fn(1); };
/** Punkte links wie rechts: s = −1 spiegelt. */
const spiegel = (s, pts) => outward(pts.map(([x, y]) => [s * x, y]));
/** Band in der Wand von a nach e, w breit, z davor. */
function band(b, [x0, y0], [x1, y1], w, z, farbe) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [dx, dy] = [((y0 - y1) / l) * w * 0.5, ((x1 - x0) / l) * w * 0.5];
  b.F.quad([x0 - dx, y0 - dy, z], [x1 - dx, y1 - dy, z], [x1 + dx, y1 + dy, z], [x0 + dx, y0 + dy, z], farbe);
}
/** Fächer aus n Blättern über y, Halbmesser r; farben wechseln sich ab. */
function faecher(b, x, y, r, n, z, farben) {
  for (let i = 0; i < n; i++) {
    const [a, e] = [(Math.PI * (i + 0.12)) / n, (Math.PI * (i + 0.88)) / n];
    b.F.tri([x + Math.cos(a) * r * 0.12, y + Math.sin(a) * r * 0.12, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(e) * r, y + Math.sin(e) * r, z], farben[i % farben.length]);
  }
}

// ==== Das Wulferthaus ======================================================================================================================
const [WB, WT, WTRAUFE, WFIRST] = [5.5, 17.6, 8.4, 17]; // halbe Breite, Tiefe, Dachkante, First
/** Gesims über die Breite 2·h um x: von y0 bis y1, vorn vor; zahn: darunter kleine Zähne. */
function wsims(b, x, h, y0, y1, vor, zahn) {
  const { F, lod } = b;
  const { sims, sand } = FARBE;
  const t = 0.42;
  const m = y0 + (y1 - y0) * 0.45;
  F.box(x, y0, (vor * 0.5 - t) / 2, 2 * h + vor, m - y0, vor * 0.5 + t, sand, { skip: 't', bottom: true });
  F.box(x, m, (vor - t - 0.04) / 2, 2 * (h + vor), y1 - m, vor + t + 0.04, sims, { bottom: true });
  if (lod || !zahn) return;
  const n = Math.round((2 * h) / 0.42);
  for (let i = 0; i < n; i++) F.box(x - h + ((i + 0.5) * 2 * h) / n, m - 0.13, vor * 0.62, 0.17, 0.13, vor * 0.34, sims, { skip: 'kt', bottom: true });
}
/** Fensterladen: Bretter mit einem schrägen Riegel. */
function laden(b, x, y, w, h, s) {
  const { F, lod } = b;
  F.box(x, y, 0.09, w, h, 0.07, FARBE.laden, { skip: 'k', bottom: true });
  if (lod) return;
  for (const t of [0.07, h - 0.15]) F.rect(x, y + t, 0.135, w - 0.04, 0.08, FARBE.riegel);
  band(b, [x - s * (w / 2 - 0.08), y + 0.16], [x + s * (w / 2 - 0.08), y + h - 0.16], 0.08, 0.135, FARBE.riegel);
}
/** Scheiben in Blei: von x0 bis x1, n Bahnen, dazwischen Pfosten aus Stein; z: Ebene der Scheiben. */
function bleiglas(b, [x0, x1], [y0, y1], n, z, quer) {
  const { F, G, lod } = b;
  const w = (x1 - x0) / n;
  const licht = b.brennt((x0 + x1) / 2, y0);
  if (lod) { G.rect((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, FARBE.glas, { licht }); return; }
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    G.rect(x, y0, z, w - 0.12, y1 - y0, FARBE.glas, { licht });
    for (let k = 1; k <= quer; k++) F.rect(x, y0 + ((y1 - y0) * k) / (quer + 1) - 0.015, z + 0.011, w - 0.12, 0.03, FARBE.blei);
    F.rect(x - 0.012, y0, z + 0.014, 0.03, y1 - y0, FARBE.blei);
  }
}
/** Fenster in den Giebelgeschossen: Kreuz aus Stein, zwei Läden, darüber der kleine Giebel mit der Muschel. */
function giebelfenster(b, x, y, h, hoch) {
  const { F, lod } = b;
  const { sand, sims, hell, fuge } = FARBE;
  F.box(x, y, 0.03, 1.56, h, 0.08, sand, { skip: 'k', bottom: true });
  bleiglas(b, [x - 0.6, x + 0.6], [y + h * 0.58, y + h * 0.88], 2, 0.084, 1);
  bleiglas(b, [x - 0.6, x + 0.6], [y + h * 0.13, y + h * 0.52], 2, 0.084, 0);
  F.box(x, y + h - 0.04, 0.1, 1.86, 0.13, 0.22, sims, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) laden(b, x + s * 0.99, y + h * 0.1, 0.52, h * 0.45, s);
  if (!hoch) return;
  const o = y + h + 0.09;
  F.extrude([[x - 0.68, o], [x + 0.68, o], [x, o + hoch]], 0, 0.09, hell, { caps: 'f' });
  if (lod) return;
  for (let i = -2; i <= 2; i++) band(b, [x + i * 0.05, o + 0.04], [x + i * 0.2, o + hoch * (0.8 - Math.abs(i) * 0.26)], 0.04, 0.102, fuge);
  for (const s of [-0.8, 0.8]) F.ball(x + s, o + 0.09, 0.1, 0.09, sims, { ws: 6, hs: 4 });
}
/** Geputzte Streben zwischen den Fenstern: oben und unten ein Y, in der Mitte eine Raute mit einem Spitzstein. */
function strebenraute(b, x, y0, y1, w) {
  const { strebe, sims, hell } = FARBE;
  const m = (y0 + y1) / 2 + 0.05;
  const [r, d] = [w * 0.42, 0.11];
  for (const s of [-1, 1]) {
    band(b, [x + s * w * 0.62, y1 - 0.02], [x + s * 0.04, m + r + 0.42], d, 0.012, strebe);
    band(b, [x + s * 0.02, m + r - 0.02], [x + s * r, m], d, 0.012, strebe);
    band(b, [x + s * r, m], [x + s * 0.02, m - r + 0.02], d, 0.012, strebe);
    band(b, [x + s * 0.04, m - r - 0.1], [x + s * w * 0.6, y0 + 0.02], d, 0.012, strebe);
  }
  b.F.rect(x, m + r - 0.02, 0.013, d, 0.46, strebe);
  flach(b, [[0.16, 0], [0, 0.17], [-0.16, 0], [0, -0.17]], x, m, 0.05, sims);
  flach(b, [[0.08, 0], [0, 0.09], [-0.08, 0], [0, -0.09]], x, m, 0.065, hell);
}
/** Rolle: eine Scheibe mit einer Rille. */
function rolle(b, x, y, r, z) {
  const { F, lod } = b;
  F.extrude(circle(r, lod ? 6 : 10, x, y), z - 0.36, z, FARBE.sims, { caps: 'fb' });
  if (lod) return;
  F.extrude(circle(r * 0.66, 8, x, y), z, z + 0.012, FARBE.fuge, NUR);
  F.extrude(circle(r * 0.44, 8, x, y), z, z + 0.024, FARBE.sims, NUR);
}
/** Muschel als Scheibe mit Rippen. */
function muschel(b, x, y, r, z) {
  const { F, lod } = b;
  F.extrude(outward([[x - r, y], [x + r, y], ...circle(r, lod ? 8 : 14, x, y).filter(p => p[1] > y + 0.01).sort((p, q) => q[0] - p[0])]), z - 0.05, z, FARBE.hell, { caps: 'f' });
  if (!lod) for (let i = 1; i < 7; i++) { const a = (Math.PI * i) / 7; band(b, [x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2], [x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86], 0.045, z + 0.011, FARBE.fuge); }
}
/** Kleine Büste auf dem Gesims. */
function bueste(b, x, y) {
  const { F, lod } = b;
  if (lod) return;
  F.frust(x, y, -0.16, 0.34, 0.3, 0.24, 0.22, 0.34, FARBE.sims, { skip: 'b' });
  F.ball(x, y + 0.46, -0.16, 0.14, FARBE.sims, { ws: 6, hs: 5 });
}
/** Der Giebel: verputzte Mauer mit Stufen, daneben die Voluten. */
function wulfgiebel(b) {
  const { F, lod } = b;
  const { rot, sand, sims, strebe, hell } = FARBE;
  const halb = [[WB, WTRAUFE], [WB, 11.6], [3.52, 11.6], [3.52, 14.2], [1.6, 14.2], [1.6, 16.3], [1.3, 16.3], [1.26, 16.72], [0.98, 17], [0.62, 17.2], [0.4, 17.55], [0.4, 18]];
  F.extrude(outward([...halb, ...halb.map(([x, y]) => [-x, y]).reverse()]), -0.42, 0, rot, { caps: 'fb' });
  wsims(b, 0, WB, 11.35, 11.8, 0.17, true);
  wsims(b, 0, 3.52, 13.92, 14.4, 0.16, true);
  wsims(b, 0, 1.64, 16.11, 16.53, 0.14, true);
  wsims(b, 0, 0.42, 17.86, 18.2, 0.12, false);
  fuerbeide((s) => {
    // Randstreifen aus Stein in jedem Geschoss
    F.box(s * (WB - 0.19), WTRAUFE, 0.03, 0.34, 2.95, 0.08, sand, { skip: 'kb' });
    F.box(s * 3.34, 11.8, 0.03, 0.32, 2.12, 0.08, sand, { skip: 'kb' });
    F.box(s * 1.45, 14.4, 0.03, 0.26, 1.71, 0.08, sand, { skip: 'kb' });
    // erste Stufe: große Volute mit einer Muschel
    F.extrude(spiegel(s, [[3.5, 11.8], [5.1, 11.8], [5.16, 12.2], [4.98, 12.62], [4.6, 12.94], [4.24, 13.12], [4.02, 13.42], [3.92, 13.9], [3.5, 13.9]]), -0.36, -0.02, sand, { caps: 'fb' });
    muschel(b, s * 4.3, 12.05, 0.55, 0.02);
    rolle(b, s * 4.42, 13.14, 0.2, 0.04);
    rolle(b, s * 3.92, 13.76, 0.17, 0.04);
    F.ball(s * 5.36, 11.96, -0.1, 0.16, sims, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
    // zweite Stufe
    F.extrude(spiegel(s, [[1.58, 14.4], [2.94, 14.4], [2.92, 14.72], [2.66, 15.02], [2.2, 15.2], [2, 15.5], [1.92, 16.09], [1.58, 16.09]]), -0.36, -0.02, sand, { caps: 'fb' });
    rolle(b, s * 2.24, 14.68, 0.24, 0.02);
    rolle(b, s * 2.18, 15.32, 0.2, 0.04);
    rolle(b, s * 1.94, 15.86, 0.17, 0.04);
    bueste(b, s * 3.2, 14.4);
    if (!lod) F.ball(s * 3.54, 14.5, -0.12, 0.11, sims, { ws: 6, hs: 4 });
    // dritte Stufe: der Rand schwingt nach innen
    const rand = [[1.3, 16.53], [1.52, 16.53], [1.42, 16.86], [1.12, 17.14], [0.74, 17.34], [0.56, 17.62], [0.54, 17.86], [0.38, 17.86], [0.4, 17.55], [0.62, 17.2], [0.98, 17], [1.26, 16.72]];
    F.extrude(spiegel(s, rand), -0.38, 0.06, sand, { caps: 'fb' });
    rolle(b, s * 1.14, 17.26, 0.15, 0.08);
    rolle(b, s * 0.68, 17.62, 0.14, 0.08);
    bueste(b, s * 1.5, 16.53);
    if (!lod) flach(b, circle(0.17, 8), s * 0.74, 16.76, 0.014, sand);
  });
  muschel(b, 0, 16.86, 0.42, 0.06);
  // die Spitze: Maske und Knospe
  F.box(0, 18.2, -0.14, 0.72, 0.36, 0.34, sims, { skip: 'b' });
  F.ball(0, 18.44, 0.02, 0.19, hell, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
  F.frust(0, 18.56, -0.14, 0.34, 0.26, 0.42, 0.28, 0.26, sims, { skip: 'b' });
  F.ball(0, 18.94, -0.14, 0.2, sims, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
  for (const x of [-2.76, -0.06, 2.72]) giebelfenster(b, x, 8.5, 1.96, 0.5);
  for (const x of [-1.25, 1.14]) giebelfenster(b, x, 11.84, 1.72, 0.32);
  giebelfenster(b, -0.1, 14.42, 1.5, 0);
  if (lod) return;
  strebenraute(b, -1.44, 8.44, 11.34, 0.86);
  strebenraute(b, 1.3, 8.44, 11.34, 0.86);
  strebenraute(b, -0.06, 11.82, 13.9, 0.62);
  for (const s of [-2.62, 2.5]) strebenraute(b, s, 11.82, 13.9, 0.74);
  for (const s of [-1, 1]) for (const [y0, y1] of [[14.44, 16.06]]) { band(b, [s * 1.3, y1], [s * 0.96, y0 + 0.86], 0.1, 0.012, strebe); band(b, [s * 0.86, y1], [s * 1.2, y0 + 0.86], 0.1, 0.012, strebe); }
  // ganz außen ein Ring aus Putz mit einem Kopf darin
  fuerbeide((s) => {
    const [x, y] = [s * 4.4, 9.92];
    F.extrude(circle(0.5, 12, x, y), 0, 0.012, strebe, { ...NUR, holes: [circle(0.38, 12, x, y)] });
    for (const [dx, dy] of [[-0.66, 1.4], [0.66, 1.4], [-0.72, -1.44], [0.72, -1.44]]) { const l = Math.hypot(dx, dy); band(b, [x + (dx * 0.46) / l, y + (dy * 0.46) / l], [x + dx, y + dy], 0.1, 0.012, strebe); }
    F.box(x, y - 0.15, 0.04, 0.26, 0.3, 0.08, sims, { skip: 'k', bottom: true });
    F.ball(x, y, 0.08, 0.1, hell, { ws: 6, hs: 4 });
  });
}
/** Der Erker aus hellem Stein: unten ein flacher Bogen, fünf hohe Scheiben, obenauf ein eigener kleiner Giebel. */
function utlucht(b) {
  const { F, lod } = b;
  const { hell, sims, sand } = FARBE;
  const [x0, x1, m, v] = [1.63, 5.14, 3.385, 0.58];
  const bogen = flachbogen(m, 2.76, 1.6, 1.66, 0.42, lod ? 4 : 8).filter(p => p[1] > 1.7);
  F.extrude(outward([[x0, 2.62], ...bogen.map(([x, y]) => [x, y]).sort((p, q) => p[0] - q[0]), [x1, 2.62], [x1, 4.42], [x0, 4.42]]), 0, v, hell, { caps: 'f', bottom: true });
  F.box(m, 4.4, v / 2 + 0.05, x1 - x0 + 0.2, 0.16, v + 0.1, sims, { skip: 'k', bottom: true });
  F.box(m, 4.56, v / 2, x1 - x0, 2.14, v, hell, { skip: 'kbt' });
  bleiglas(b, [x0 + 0.28, x1 - 0.28], [4.66, 6.56], 5, v + 0.014, lod ? 0 : 5);
  b.at(x1, 0, v / 2, Math.PI / 2, () => bleiglas(b, [-0.18, 0.18], [4.66, 6.56], 1, 0.014, lod ? 0 : 5));
  F.box(m, 6.7, v / 2 + 0.02, x1 - x0 + 0.06, 0.2, v + 0.04, hell, { skip: 'kb' });
  F.box(m, 6.9, v / 2 + 0.07, x1 - x0 + 0.24, 0.18, v + 0.14, sims, { skip: 'k', bottom: true });
  F.box(m, 7.08, v / 2 - 0.03, 2.2, 0.95, v - 0.06, hell, { skip: 'kb' });
  F.box(m, 8.02, v / 2 + 0.02, 2.46, 0.13, v + 0.04, sims, { skip: 'k', bottom: true });
  F.box(m, 8.15, v / 2 - 0.05, 1.1, 0.72, v - 0.1, hell, { skip: 'kb' });
  F.box(m, 8.86, v / 2, 1.22, 0.1, v, sims, { skip: 'k', bottom: true });
  F.box(m, 8.96, v / 2 - 0.05, 0.5, 0.28, 0.3, hell, { skip: 'b' });
  F.ball(m, 9.34, v / 2 - 0.05, 0.15, sims, { ws: lod ? 5 : 6, hs: lod ? 3 : 5 });
  fuerbeide((s) => {
    F.extrude(outward([[1.08, 7.08], [1.6, 7.08], [1.62, 7.34], [1.4, 7.52], [1.2, 7.66], [1.14, 8], [1.08, 8]].map(([x, y]) => [m + s * x, y])), v - 0.42, v - 0.08, hell, { caps: 'fb' });
    F.extrude(outward([[0.53, 8.15], [0.98, 8.15], [0.96, 8.34], [0.72, 8.5], [0.6, 8.84], [0.53, 8.84]].map(([x, y]) => [m + s * x, y])), v - 0.42, v - 0.12, hell, { caps: 'fb' });
    if (lod) return;
    flach(b, circle(0.2, 8), m + s * 1.36, 7.32, v - 0.05, sand);
    flach(b, circle(0.13, 8), m + s * 0.78, 8.32, v - 0.09, sand);
    F.box(m + s * 1.6, 2.4, v / 2, 0.3, 0.24, v, sims, { skip: 'kt', bottom: true });
  });
  if (!lod) flach(b, [[-0.3, 0], [0.3, 0], [0.3, 0.4], [-0.3, 0.4]], m, 7.36, v - 0.046, FARBE.sims);
}
/** Das Tor mit dem runden Bogen, darin ein Gitter aus Eisen. */
function wulftor(b) {
  const { F, lod } = b;
  const { sand, creme, tief, eisen, sims } = FARBE;
  const x = -0.3;
  const n = lod ? 8 : 14;
  F.extrude(arch(x, 3.24, 0, 4.14, n), 0, 0.1, sand, { caps: 'f', holes: [arch(x, 2.5, 0.02, 3.76, n)] });
  F.extrude(arch(x, 2.5, 0.02, 3.76, n), 0.014, 0.026, tief, NUR);
  F.extrude(arch(x, 2.5, 2.52, 1.26, n), 0.026, 0.04, creme, NUR);
  if (lod) return;
  for (let i = 0; i < 11; i++) F.rect(x - 1.15 + i * 0.23, 0.04, 0.042, 0.045, 2.46, eisen);
  for (const y of [1.18, 1.36, 2.38]) F.rect(x, y, 0.054, 2.46, 0.05, eisen);
  F.box(x, 3.72, 0.1, 0.3, 0.44, 0.2, sims, { skip: 'k', bottom: true });
}
/** Mauer unter dem Giebel: hohes Fenster, Tor, zwei kleine Fenster, im ersten Stock vier Fenster und das runde Schild. */
function wulffront(b) {
  const { F, lod } = b;
  const { sand, weiss, gruen, tief, eisen } = FARBE;
  // Eckquader, abwechselnd breit und schmal
  if (!lod) for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const w = i % 2 ? 0.42 : 0.74; if (s < 0 || i > 8) F.rect(s * (WB - w / 2), 0.1 + i * 0.74, 0.012, w, 0.72, sand); }
  F.box(-3.5, 0.66, 0.03, 2.86, 4.72, 0.08, sand, { skip: 'k', bottom: true });
  bleiglas(b, [-4.76, -2.24], [0.86, 5.2], 4, 0.084, 7);
  F.box(-3.5, 5.36, 0.07, 2.96, 0.08, 0.14, eisen, { skip: 'k', bottom: true });
  wulftor(b);
  for (const [x0, x1] of [[-2.05, -0.62], [-0.14, 1.3]]) {
    F.rect((x0 + x1) / 2, 4.2, 0.03, x1 - x0, 1.02, sand);
    bleiglas(b, [x0 + 0.2, x1 - 0.2], [4.36, 5.02], 2, 0.044, 1);
  }
  F.box(3.4, 0.7, 0.03, 3.56, 2.2, 0.08, sand, { skip: 'k', bottom: true });
  bleiglas(b, [1.86, 4.94], [0.88, 2.7], 5, 0.084, 3);
  // erster Stock
  wsims(b, 0, WB, 5.54, 5.76, 0.13, false);
  for (const [i, x] of [-3.96, -2.43, -0.9, 0.57].entries()) {
    F.rect(x, 5.8, 0.02, 0.98, 1.98, sand);
    if (!lod) for (const [y, w] of [[5.9, 1.14], [6.7, 1.1], [7.4, 1.18]]) F.rect(x, y, 0.012, w, 0.3, sand);
    bleiglas(b, [x - 0.34, x + 0.34], [7, 7.58], 1, 0.034, 3);
    b.G.rect(x, 5.98, 0.034, 0.56, 0.86, FARBE.glas, { licht: b.brennt(x, 6) });
    laden(b, x + (i === 3 ? 0.62 : -0.62), 5.96, 0.52, 0.9, i === 3 ? -1 : 1);
  }
  flach(b, circle(0.26, lod ? 6 : 12), -0.17, 6.31, 0.03, gruen);
  flach(b, circle(0.19, lod ? 6 : 12), -0.17, 6.31, 0.044, weiss);
  if (!lod) { flach(b, [[-0.13, -0.08], [-0.08, -0.08], [-0.06, 0], [0.05, 0], [0.07, -0.08], [0.12, -0.08], [0.13, 0.08], [-0.13, 0.07]], -0.17, 6.31, 0.056, tief); }
  utlucht(b);
  wsims(b, 0, WB, 8.17, 8.42, 0.15, false);
  // Maueranker
  if (!lod) for (const [y, xs] of [[5.76, [-4.95, -1.96, 1.28]], [8.42, [-4.95, -1.42, 1.32, 4.95]], [11.8, [-2.98, -0.1, 2.72]]]) for (const x of xs) { F.box(x, y, 0.11, 0.07, 0.36, 0.06, eisen, { skip: 'kb' }); band(b, [x - 0.17, y + 0.1], [x, y + 0.26], 0.06, 0.148, eisen); band(b, [x, y + 0.26], [x + 0.17, y + 0.1], 0.06, 0.148, eisen); }
}
/** Seitenwand in ihrer Ebene, sieben Achsen lang: schlichte Fenster in Stein. */
function wulfseite(b) {
  const { F, G, lod } = b;
  for (let i = 0; i < 5; i++) for (const [y, h] of [[1.3, 2.2], [5.86, 1.7]]) {
    const x = -6.4 + i * 3.1;
    F.rect(x, y, 0.02, 1.36, h, FARBE.sand);
    G.rect(x, y + 0.16, 0.034, 1.04, h - 0.32, FARBE.glas, { licht: b.brennt(x, y) });
    if (!lod) { F.rect(x, y + 0.16, 0.046, 0.1, h - 0.32, FARBE.sand); F.rect(x, y + h * 0.6, 0.046, 1.04, 0.1, FARBE.sand); }
  }
}
function wulferthaus(b) {
  const { F } = b;
  const { rot, altdach, first, sims } = FARBE;
  F.box(0, 0, -WT / 2, 2 * WB, WTRAUFE, WT, rot, { skip: 'tb' });
  wulffront(b);
  wulfgiebel(b);
  fuerbeide(s => b.at(s * WB, 0, -WT / 2, (s * Math.PI) / 2, () => wulfseite(b)));
  const k = (WFIRST - WTRAUFE) / WB;
  b.at(0, 0, -WT, Math.PI, () => F.extrude([[-WB, WTRAUFE], [WB, WTRAUFE], [0, WFIRST - 0.12]], -0.3, 0, rot, { caps: 'f', sides: false }));
  b.dach(() => fuerbeide((s) => {
    const e = [s * (WB + 0.25), WTRAUFE - 0.25 * k + 0.1];
    const q = [[...e, -0.42], [...e, -WT - 0.2], [0, WFIRST, -WT - 0.2], [0, WFIRST, -0.42]];
    F.quad(...(s > 0 ? q : q.reverse()), altdach);
  }));
  b.dach(() => F.box(0, WFIRST - 0.08, -WT / 2 - 0.3, 0.3, 0.2, WT - 0.3, first, { bottom: true }));
  fuerbeide(s => F.box(s * (WB + 0.12), WTRAUFE - 0.42, -WT / 2 - 0.22, 0.26, 0.2, WT - 0.5, sims, { bottom: true }));
}

// ==== Fachwerk =============================================================================================================================
/** Schneidet ein Rechteck unter der Dachschräge ab: |x| ≤ (spitze − y) / k. */
function unterdach([x0, x1], [y0, y1], spitze, k) {
  let pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const s of [-1, 1]) {
    const innen = ([x, y]) => (spitze - y) / k - s * x;
    const neu = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const [a, e] = [innen(p), innen(q)];
      if (a >= 0) neu.push(p);
      if ((a >= 0) !== (e >= 0)) { const t = a / (a - e); neu.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    pts = neu;
  }
  return pts;
}
/** Felder in einer Reihe: xs = [von, bis], alle von y0 bis y1; dach = [Spitze, Steigung] schneidet sie ab. */
function gefache(b, xs, y, farbe, dach) {
  for (const x of xs) {
    const pts = dach ? unterdach(x, y, ...dach) : [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]];
    if (pts.length > 2) b.F.extrude(outward(pts), 0, 0.014, farbe, NUR);
  }
}
/** Fenster mit vier Flügeln: außen der Rahmen, die Scheiben in Blei. */
function flugelfenster(b, x, y, w, h, aussen, rahmen) {
  const { F, G, lod } = b;
  F.rect(x, y - 0.08, 0.03, w + 0.2, h + 0.16, aussen);
  F.rect(x, y, 0.044, w, h, rahmen);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.07, 0.6], [0.67, 0.93]]) {
    G.rect(x + s * w * 0.235, y + h * y0, 0.058, w * 0.38, h * (y1 - y0), FARBE.glas, { licht });
    if (!lod) for (const t of y0 < 0.5 ? [0.33, 0.66] : [0.5]) F.rect(x + s * w * 0.235, y + h * (y0 + (y1 - y0) * t), 0.07, w * 0.38, 0.025, FARBE.blei);
  }
}
/** Wo ein Stockwerk vorragt: bunte Konsolen, dazwischen das gedrehte Balkenholz. */
function konsolen(b, xs, y, vor) {
  const { F, lod } = b;
  const { balken, schnitzrot, blattgold, blattgruen, blattrot } = FARBE;
  const [a, e] = [xs[0], xs[xs.length - 1]];
  F.box((a + e) / 2, y - 0.26, vor * 0.35, e - a, 0.28, vor * 0.7, schnitzrot, { skip: 'kt', bottom: true });
  for (const x of xs) {
    F.frust(x, y - 0.68, vor * 0.42, 0.2, vor * 0.5, 0.24, vor * 0.92, 0.7, balken, { skip: 'kt', bottom: true });
    if (lod) continue;
    F.box(x, y - 0.08, vor * 0.5, 0.27, 0.07, vor + 0.02, blattgold, { skip: 'k', bottom: true });
    F.box(x, y - 0.34, vor * 0.46, 0.26, 0.06, vor * 0.92, blattrot, { skip: 'k', bottom: true });
    F.box(x, y - 0.56, vor * 0.4, 0.25, 0.05, vor * 0.8, blattgold, { skip: 'k', bottom: true });
  }
  if (lod) return;
  // die Drehung im Holz: schräge Streifen
  const n = Math.round((e - a) / 0.3);
  for (let i = 0; i < n; i++) { const x = a + 0.12 + (i * (e - a - 0.2)) / n; band(b, [x, y - 0.24], [x + 0.14, y - 0.03], 0.07, vor * 0.7 + 0.012, i % 2 ? blattgruen : blattrot); }
}
/** Band mit Fächerrosetten: xs Mitten, y unten, r Halbmesser. */
function rosetten(b, xs, y, r, breite) {
  const { F, lod } = b;
  const { blattrot, blattgruen, blattgold, balken, weiss } = FARBE;
  F.rect(0, y, 0.014, 2 * breite, r + 0.12, blattgruen);
  if (lod) { for (const x of xs) faecher(b, x, y, r, 4, 0.028, [blattrot, blattgold]); return; }
  for (const [i, x] of xs.entries()) {
    F.extrude(arch(x, 2.2 * r, y, 1.1 * r, 8), 0.014, 0.026, balken, NUR);
    faecher(b, x, y + 0.02, r, 7, 0.038, [blattrot, blattgold, blattgruen]);
    if (i) F.ball((x + xs[i - 1]) / 2, y + r * 0.62, 0.03, 0.085, weiss, { ws: 6, hs: 4 });
  }
}
/** Zwei Dachflächen über einem Giebel nach vorn, vorn das Ortbrett. r halbe Breite an der Traufe, von zh bis zv. */
function giebeldach(b, { r, traufe, first, zh, zv, wand }, farbe) {
  const { F } = b;
  const k = (first - traufe) / r;
  b.dach(() => fuerbeide((s) => {
    const q = [[s * r, traufe, zv], [s * r, traufe, zh], [0, first, zh], [0, first, zv]];
    F.quad(...(s > 0 ? q : q.reverse()), farbe);
  }));
  fuerbeide((s) => {
    F.extrude(outward([[s * r, traufe - 0.03], [0, first - 0.03], [0, first - 0.03 - 0.17 * Math.hypot(1, k)], [s * (r - 0.17 / k), traufe - 0.2]]), zv - 0.09, zv - 0.01, FARBE.ort, { caps: 'fb' });
    const p = [[s * r, traufe - 0.07, zv - 0.05], [0, first - 0.07, zv - 0.05], [0, first - 0.07, wand - 0.3], [s * r, traufe - 0.07, wand - 0.3]];
    F.quad(...(s > 0 ? p : p.reverse()), FARBE.tief);
  });
}
/** Goldene Schrift auf einem Balken: von x0 bis x1, zeilen hoch. */
function schrift(b, x0, x1, y, h, zeilen) {
  if (b.lod) return;
  const wort = [0.34, 0.2, 0.42, 0.16, 0.3, 0.24];
  for (let j = 0; j < zeilen; j++) {
    let x = x0;
    for (let i = j; x < x1 - 0.08; i++) { const w = Math.min(wort[i % 6] * (zeilen > 1 ? 0.8 : 1.1), x1 - x); b.F.rect(x + w / 2, y + ((zeilen - 1 - j) * h) / zeilen, 0.014, w, (h / zeilen) * 0.62, FARBE.blattgold); x += w + 0.08; }
  }
}
const kasten = (b, r, y0, y1, z, t, farbe, o) => b.F.box(0, y0, (z - t) / 2, 2 * r, y1 - y0, t + z, farbe, { skip: 't', bottom: true, ...o });

/** Neuer Markt 5: zwei vorragende Stockwerke, der Giebel mit Rosetten und grünen Läden. */
const N5 = { r: 3.5, t: 13, y: [3.05, 5.85, 8.6, 11.35], first: 15.05, k: 1.7 };
function markt5(b) {
  const { F, G, lod } = b;
  const { balken, fach, weiss, gruen, glas, tief, schnitzrot, bretter, altdach } = FARBE;
  const { r, t, y: [Y1, Y2, Y3, Y4], first, k } = N5;
  const Z = [0.24, 0.48, 0.72, 0.92];
  // unten drei Schaufenster und der Eingang
  F.box(0, 0, -t / 2, 2 * r - 0.1, Y1, t - 0.02, balken, { skip: 'tb' });
  for (const [x0, x1] of [[-3.16, -1.94], [-1.48, -0.2], [0.26, 1.56]]) {
    F.rect((x0 + x1) / 2, 0.42, 0.02, x1 - x0 + 0.12, 2.16, weiss);
    G.rect((x0 + x1) / 2, 0.5, 0.034, x1 - x0, 2, glas, { licht: true });
  }
  F.rect(2.56, 0.04, 0.02, 1.5, 2.54, tief);
  F.rect(2.95, 0.06, 0.034, 0.66, 2.3, bretter);
  F.box(0, 2.66, 0.05, 2 * r - 0.04, 0.12, 0.12, schnitzrot, { skip: 'k', bottom: true });
  // erster Stock
  const eins = [-2.4, -0.98, 0.83, 2.33];
  b.at(0, 0, Z[0], 0, () => konsolen(b, [-3.36, -1.76, -0.12, 1.58, 3.36], Y2, Z[1] - Z[0]));
  kasten(b, r, Y1, Y2, Z[0], t, balken, { skip: 'tk' });
  b.at(0, 0, Z[0], 0, () => {
    for (const x of eins) flugelfenster(b, x, 3.76, 1.02, 1.62, gruen, weiss);
    gefache(b, [[-3.2, -3.02], [-1.8, -1.62], [-0.36, -0.2], [0.05, 0.2], [2.95, 3.16]].slice(0, lod ? 0 : 5), [3.62, 5.36], fach);
    gefache(b, [[-3.05, -1.75], [-1.5, -0.35], [0.1, 1.45], [1.7, 2.95]], [3.24, 3.46], fach);
  });
  // die Konsolen gehören vor die Wand des ersten Stocks
  kasten(b, r + 0.04, Y2, Y3, Z[1], t, balken, { skip: 'tk' });
  b.at(0, 0, Z[1], 0, () => {
    for (const x of [-2.75, -1.45, 1.35, 2.77]) { flugelfenster(b, x, 6.94, 0.94, 1.3, gruen, weiss); gefache(b, [[x - 0.54, x + 0.54]], [6.22, 6.72], fach); }
    gefache(b, [[-0.6, 0.52]], [6.22, 7.02], fach);
    gefache(b, [[-0.6, 0.52]], [7.2, 8.3], fach);
    schrift(b, -3.3, -0.4, 5.9, 0.24, 2);
    schrift(b, -0.1, 3.4, 5.92, 0.22, 1);
  });
  // der Giebel: zwei Geschosse, das obere ragt noch einmal vor
  const wand = (y0, y1, z) => F.extrude(outward(unterdach([-4, 4], [y0, y1], first - 0.12, k)), -0.3, z, balken, { caps: 'f', bottom: true });
  wand(Y3, Y4, Z[2]);
  wand(Y4, first, Z[3]);
  b.at(0, 0, Z[2], 0, () => {
    const dach = [first - 0.42, k];
    F.rect(0, Y3 + 0.03, 0.012, 7.1, 0.24, schnitzrot);
    rosetten(b, [-2.94, -1.75, -0.58, 0.6, 1.78, 2.94], Y3 + 0.32, 0.42, 3.42);
    gefache(b, [[-3.2, -1.68], [1.86, 3.2]], [9.48, 11.05], fach, dach);
    for (const x of [-1.12, 0.06, 1.24]) {
      if (!lod) gefache(b, [[x - 0.5, x + 0.5]], [9.48, 9.96], fach);
      F.extrude(arch(x, 0.82, 9.54, 1.44, lod ? 4 : 8), 0.014, 0.028, gruen, NUR);
      if (!lod) { F.extrude(arch(x, 0.7, 10.36, 0.56, 6), 0.028, 0.04, glas, NUR); F.rect(x, 9.6, 0.04, 0.03, 0.74, tief); }
    }
  });
  b.at(0, 0, Z[2], 0, () => konsolen(b, [-1.72, -0.55, 0.65, 1.8], Y4, Z[3] - Z[2]));
  b.at(0, 0, Z[3], 0, () => {
    const dach = [first - 0.42, k];
    F.rect(0, Y4 + 0.03, 0.012, 3.7, 0.18, schnitzrot);
    rosetten(b, [-1.1, 0, 1.1], Y4 + 0.24, 0.34, 1.62);
    gefache(b, [[-1.5, -0.05], [0.09, 1.5]], [12.07, 12.94], fach, dach);
    gefache(b, [[-1, -0.05], [0.09, 1]], [13.1, 14.4], fach, dach);
    for (const s of [-1, 1]) F.rect(0.02 + s * 0.31, 12.18, 0.028, 0.48, 0.5, gruen);
  });
  // die Seiten sind mit Brettern verkleidet
  const kante = 3.55;
  const h = first - kante * k - 0.12;
  fuerbeide(s => b.at(s * (kante - 0.02), 0, -t / 2 + 0.2, (s * Math.PI) / 2, () => F.rect(0, Y2, 0, t - 0.2, h - Y2 + 0.05, bretter)));
  b.at(0, 0, -t, Math.PI, () => { F.rect(0, 0, 0.01, 2 * r - 0.1, Y3, bretter); F.extrude([[-3.5, Y3], [3.5, Y3], [0, first - 0.2]], -0.1, 0.01, bretter, NUR); });
  giebeldach(b, { r: 3.86, traufe: first - 3.86 * k, first, zh: -t - 0.15, zv: Z[3] + 0.34, wand: Z[2] }, altdach);
}
/** Neuer Markt 7: unten Klinker und Laden, darüber glatter Putz, dann der hohe Giebel aus Fachwerk. */
const N7 = { r: 4.65, t: 13, y: [3.05, 6.3], first: 14.3, k: 1.72 };
function markt7(b) {
  const { F, G, lod } = b;
  const { balken, grau, weiss, glas, tief, bretter, laden7, braun, altdach, schnitzrot } = FARBE;
  const { r, t, y: [Y1, Y2], first, k } = N7;
  // vorn dunkler Klinker, an den Seiten ist es bis unten verputzt
  F.box(0, 0, -t / 2, 2 * r, Y1, t, grau, { skip: 'tbf' });
  F.rect(0, 0, 0, 2 * r, Y1, laden7);
  F.rect(-3.3, 0.04, 0.02, 1.16, 2.5, braun);
  F.rect(-3.3, 0.08, 0.034, 0.96, 1.86, tief);
  F.rect(-3.3, 2.02, 0.034, 0.96, 0.44, glas);
  F.rect(0.9, 0.5, 0.02, 5.7, 2.02, braun);
  for (const [x0, x1] of [[-1.88, -0.04], [0.06, 1.74], [1.84, 3.68]]) G.rect((x0 + x1) / 2, 0.58, 0.034, x1 - x0, 1.86, glas, { licht: true });
  F.box(0.98, 2.62, 0.06, 6.1, 0.42, 0.14, weiss, { skip: 'k', bottom: true });
  if (!lod) for (const y of [2.74, 2.86]) F.rect(0.98, y, 0.142, 6.06, 0.02, grau);
  F.box(-3.4, 2.66, 0.05, 2.4, 0.34, 0.12, balken, { skip: 'k', bottom: true });
  F.box(0, Y1, -t / 2, 2 * r - 0.02, Y2 - Y1, t - 0.02, grau, { skip: 'tb' });
  for (const [x, w] of [[-3.28, 1.1], [-1.27, 1], [0.26, 1], [2.25, 1.1]]) {
    F.rect(x, 4, 0.012, w + 0.16, 1.7, weiss);
    F.box(x, 4.06, 0.03, w, 1.58, 0.06, braun, { skip: 'k', bottom: true });
    G.rect(x, 4.18, 0.074, w - 0.24, 1.34, glas, { licht: b.brennt(x, 4) });
    if (!lod) F.box(x, 3.92, 0.08, w + 0.2, 0.08, 0.16, tief, { skip: 'k', bottom: true });
  }
  // der Giebel ragt ein Stück vor, sein Balken reicht links und rechts bis unter das Dach (breiter kam er durch die Ziegel)
  const z = 0.26;
  F.box(0, Y2, (z - 0.4) / 2, (2 * (first - 0.08 - Y2 - 0.44)) / k, 0.44, z + 0.4, balken, { bottom: true });
  F.extrude(outward(unterdach([-r, r], [Y2 + 0.42, first - 0.2], first - 0.14, k)), -0.3, z - 0.02, balken, { caps: 'f' });
  b.at(0, 0, z, 0, () => { schrift(b, -4.3, 4.2, Y2 + 0.05, 0.34, 2); });
  b.at(0, 0, z - 0.02, 0, () => {
    const dach = [first - 0.52, k];
    gefache(b, [[-3.8, -2.6], [-2.4, -1.66], [-1.42, -0.44], [-0.23, 0.74], [0.97, 1.92], [2.14, 2.92], [3.1, 4.05]], [6.84, 7.78], grau, dach);
    gefache(b, [[-3.2, -2.6], [-2.4, -1.66], [-0.27, 0.7], [2.05, 2.78], [2.96, 3.4]], [7.98, 9.2], grau, dach);
    for (const x of [-0.94, 1.42]) {
      F.box(x, 7.94, 0.02, 1, 1.3, 0.1, laden7, { skip: 'k', bottom: true });
      G.rect(x - 0.02, 8.1, 0.084, 0.68, 0.94, glas, { licht: b.brennt(x, 8) });
    }
    if (!lod) F.rect(0, 9.36, 0.012, 4.7, 0.12, schnitzrot);
    schrift(b, -2.05, 2.05, 9.52, 0.12, 1);
    gefache(b, [[-2.2, -0.9], [-0.7, 0], [0.2, 0.92], [1.1, 2.3]], [9.78, 10.98], grau, dach);
    schrift(b, -1.2, 1.3, 11.06, 0.1, 1);
    gefache(b, [[-1.4, -0.92], [-0.72, -0.02], [0.16, 0.86], [1.04, 1.5]], [11.24, 12.44], grau, dach);
    F.extrude(outward(unterdach([-1, 1], [12.62, 13.4], first - 0.5, k)), 0, 0.014, schnitzrot, NUR);
  });
  const h = first - r * k - 0.12;
  b.at(0, 0, -t, Math.PI, () => F.extrude([[-r + 0.1, Y2], [r - 0.1, Y2], [0, first - 0.3]], -0.1, 0.01, bretter, NUR));
  fuerbeide(s => F.box(s * (r - 0.06), Y2, -t / 2 - 0.2, 0.1, Math.max(0.05, h - Y2 + 0.05), t - 0.4, bretter, { skip: 'tb' }));
  giebeldach(b, { r: r + 0.22, traufe: first - (r + 0.22) * k, first, zh: -t - 0.15, zv: z + 0.3, wand: z }, altdach);
}

// ==== Die Johanniskirche ===================================================================================================================
const [KB, CHOR, JOCH, KH, KF] = [12, 10, 7.8, 12.5, 19.7]; // halbe Breite, Länge des Chors, ein Joch, Mauerhöhe, First
const OST = -CHOR;
const WEST = OST - 2 * JOCH;
const [TB, TH, TIP] = [4.75, 34, 66.2]; // Turm: halbe Breite, Mauer, Spitze
const TZ = WEST - TB + 0.7; // 60 cm tiefer im Schiff als in echt, sonst ragt der Turm hinten über den Bauplatz
const chorplan = [[4.3, -CHOR + 0.1], [4.3, -2.52], [1.78, 0], [-1.78, 0], [-4.3, -2.52], [-4.3, -CHOR + 0.1]];
/** Hohes Fenster mit Spitzbogen: Rahmen aus hellem Stein, Bahnen und oben Maßwerk. */
function kirchenfenster(b, x, y, w, h, bahnen = 3) {
  const { F, lod } = b;
  const { kante, tief, blei } = FARBE;
  const n = lod ? 6 : 10;
  const innen = arch(x, w, y, h, n, true);
  F.extrude(arch(x, w + 0.62, y - 0.2, h + 0.62, n, true), 0, 0.1, kante, { caps: 'f', holes: [innen] });
  F.extrude(innen, 0.01, 0.022, tief, NUR);
  if (lod) { if (bahnen > 2) F.rect(x, y, 0.036, 0.16, h * 0.8, kante); return; }
  const l = w / bahnen;
  const oben = y + h - w * 0.92;
  for (let i = 1; i < bahnen; i++) F.rect(x - w / 2 + i * l, y, 0.05, 0.11, oben - y + 0.1, kante);
  for (let i = 0; i < bahnen; i++) F.extrude(arch(x - w / 2 + (i + 0.5) * l, l, oben - 0.1, l * 0.8, 4, true), 0.036, 0.05, kante, { ...NUR, holes: [arch(x - w / 2 + (i + 0.5) * l, l * 0.74, oben - 0.09, l * 0.6, 4, true)] });
  // darüber Ringe wie Blumen
  for (const [dx, dy] of bahnen > 2 ? [[-0.24, 0.42], [0.24, 0.42], [0, 0.72]] : [[0, 0.42]]) {
    const r = bahnen > 2 ? w * 0.19 : w * 0.2;
    F.extrude(circle(r, 8, x + dx * w, oben + dy * w), 0.036, 0.05, kante, { ...NUR, holes: [circle(r * 0.62, 8, x + dx * w, oben + dy * w)] });
  }
  for (let k = 1; k < 5; k++) F.rect(x, y + ((oben - y) * k) / 5, 0.036, w - 0.02, 0.05, blei);
}
/** Strebepfeiler, der nach a schaut: er wird nach oben in drei Stufen schmaler. */
function strebepfeiler(b, x, z, a, h = 11.6) {
  const { F, lod } = b;
  const { kante, fuge } = FARBE;
  b.at(x, 0, z, a - Math.PI / 2, () => {
    F.extrude([[-0.3, 0], [1.3, 0], [1.3, 3.1], [1.02, 3.5], [1.02, h * 0.62], [0.74, h * 0.62 + 0.5], [0.74, h * 0.86], [-0.3, h]], -0.42, 0.42, kante, { caps: 'fb' });
    if (lod) return;
    // die schrägen Abdeckungen sind dunkler
    for (const [x0, y0, x1, y1] of [[1.36, 3.05, 1, 3.56], [1.08, h * 0.62 - 0.05, 0.72, h * 0.62 + 0.56], [0.8, h * 0.86 - 0.06, 0.02, h - 0.22 * h * 0.14]]) F.quad([x0, y0, 0.46], [x0, y0, -0.46], [x1, y1, -0.46], [x1, y1, 0.46], fuge);
  });
}
/** Sockel mit einer Kante aus Sandstein rund um einen Plan. */
function sockel(b, plan, y) {
  const { F } = b;
  loft(F, [[grow(plan, 0.14), 0], [grow(plan, 0.14), y]], FARBE.stein, { top: false });
  loft(F, [[grow(plan, 0.24), y - 0.04], [grow(plan, 0.24), y + 0.1], [grow(plan, -0.02), y + 0.3]], FARBE.kante, { top: false, bottom: true });
}
function chor(b) {
  const { F, lod } = b;
  const { stein, kante, ziegel, first } = FARBE;
  const plan = outward(chorplan);
  loft(F, [[plan, 0], [plan, KH]], stein, { top: false });
  sockel(b, plan, 2.3);
  loft(F, [[grow(plan, 0.02), KH - 0.36], [grow(plan, 0.24), KH - 0.2], [grow(plan, 0.24), KH]], kante, { top: true, bottom: true });
  const mitte = OST - JOCH / 2;
  b.dach(() => {
    const rand = chorplan.map(([x, z]) => (z < -5 ? [Math.sign(x) * 4.72, mitte] : [x * 1.1, z + (z > -1 ? 0.42 : 0.16)]));
    loft(F, [[outward(rand), KH - 0.02], [outward(rand.map(([, z]) => [0, Math.min(z, -4.3)])), KF - 0.04]], ziegel, { top: false, bottom: true });
    if (!lod) for (const [x, z] of rand.filter(p => p[1] > -5)) F.rod([x, KH, z], [0, KF, -4.3], 0.1, first, { seg: 4 });
    F.rod([0, KF, -4.3], [0, KF, mitte], 0.13, first, { seg: lod ? 3 : 5 });
  });
  const mz = -1.26;
  for (const [x, z, a] of [[0, 0, 0], [3.04, mz, Math.PI / 4], [-3.04, mz, -Math.PI / 4], [4.3, -6.3, Math.PI / 2], [-4.3, -6.3, -Math.PI / 2]]) b.at(x, 0, z, a, () => kirchenfenster(b, 0, 2.95, 1.9, 8.5));
  for (const s of [-1, 1]) { strebepfeiler(b, s * 1.74, -0.06, s * Math.PI * 0.125); strebepfeiler(b, s * 4.2, -2.5, s * Math.PI * 0.375); }
}
/** Eine Seite der Halle, in ihrer Ebene: zwei Giebel aus Bruchstein, in jedem ein Fenster. */
function hallenseite(b) {
  const { F, lod } = b;
  const { stein, kante, fuge, tief } = FARBE;
  for (const m of [-JOCH / 2, JOCH / 2]) {
    F.extrude([[m - JOCH / 2, KH - 0.2], [m + JOCH / 2, KH - 0.2], [m, KF + 0.1]], -0.42, 0, stein, { caps: 'fb', sides: false });
    kirchenfenster(b, m, 3.4, 2.5, 7.6);
    F.extrude(arch(m, 0.9, 14.1, 2, lod ? 4 : 8, true), 0, 0.03, kante, { caps: 'f' });
    F.extrude(arch(m, 0.44, 14.3, 1.6, lod ? 4 : 6, true), 0.03, 0.042, tief, NUR);
    const k = (KF - KH) / (JOCH / 2);
    b.dach(() => { for (const s of [-1, 1]) F.extrude(outward([[m + s * (JOCH / 2 - 0.02), KH - 0.1], [m + s * (JOCH / 2 - 0.02), KH + 0.34], [m, KF + 0.5], [m, KF + 0.06]]), -0.5, 0.1, kante, { caps: 'fb' }); });
    // Kreuzblume
    F.box(m, KF + 0.36, -0.2, 0.26, 0.5, 0.26, fuge, { skip: 'b' });
    if (!lod) F.ball(m, KF + 1.02, -0.2, 0.24, fuge, { ws: 6, hs: 5 });
    if (!lod) for (const s of [-1, 1]) F.box(m + s * (JOCH / 2 - 0.3), KH - 0.3, 0.12, 0.6, 0.3, 0.3, fuge, { skip: 'k', bottom: true });
    if (k < 1) return;
  }
}
function halle(b) {
  const { F, lod } = b;
  const { stein, ziegel, first, kante, laden7, braun } = FARBE;
  const mz = (OST + WEST) / 2;
  F.box(0, 0, mz, 2 * KB, KH - 0.1, 2 * JOCH, stein, { skip: 'tb' });
  sockel(b, outward([[KB, WEST], [KB, OST], [-KB, OST], [-KB, WEST]]), 2.1);
  // die Ostwand links und rechts vom Chor, links unten eine Pforte
  b.at(0, 0, OST, 0, () => {
    for (const x of [-8.2, 8.2]) kirchenfenster(b, x, 3, 2.1, 7.7);
    F.rect(-10, 0.05, 0.155, 1.5, 2.3, kante);
    F.rect(-10, 0.05, 0.169, 1.14, 2.08, braun);
    if (!lod) F.rect(-10, 0.05, 0.181, 0.05, 2.08, laden7);
    for (const s of [-1, 1]) F.box(s * 8.1, KH - 0.64, 0.08, 7.7, 0.26, 0.2, kante, { skip: 'k', bottom: true });
  });
  fuerbeide(s => b.at(s * KB, 0, mz, (s * Math.PI) / 2, () => hallenseite(b)));
  // zwei Satteldächer quer, die Rinne liegt dazwischen
  const k = (KF - KH) / (JOCH / 2);
  const w = KB - 0.46;
  b.dach(() => {
    for (const i of [0, 1]) {
      const m = OST - (i + 0.5) * JOCH;
      const [v, h] = [i ? m + JOCH / 2 : m + JOCH / 2 + 0.3, i ? m - JOCH / 2 - 0.2 : m - JOCH / 2];
      F.quad([-w, KF - (v - m) * k, v], [w, KF - (v - m) * k, v], [w, KF, m], [-w, KF, m], ziegel);
      F.quad([w, KF - (m - h) * k, h], [-w, KF - (m - h) * k, h], [-w, KF, m], [w, KF, m], ziegel);
      F.rod([-w, KF, m], [w, KF, m], 0.13, first, { seg: lod ? 3 : 5 });
    }
  });
  // Pfeiler an den Ecken und zwischen den Jochen
  fuerbeide((s) => {
    strebepfeiler(b, s * (KB - 0.45), OST - 0.06, 0, 11.4);
    for (const z of [OST - 0.45, mz, WEST + 0.45]) strebepfeiler(b, s * (KB - 0.06), z, (s * Math.PI) / 2, 11.4);
  });
}
/** Schallfenster: zwei Bahnen mit schrägen Brettern hinter einem tiefen Rahmen. */
function schallfenster(b, x, y) {
  const { F, lod } = b;
  const { kante, tief, lamelle, fuge } = FARBE;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, 1.7, y - 0.2, 3.2, n, true), 0, 0.05, fuge, { caps: 'f' });
  F.extrude(arch(x, 1.16, y, 2.7, n, true), 0.05, 0.07, tief, NUR);
  if (lod) return;
  F.rect(x, y, 0.105, 0.12, 1.9, kante);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) F.rect(x + s * 0.31, y + 0.12 + i * 0.32, 0.088, 0.46, 0.14, lamelle);
  F.extrude(circle(0.26, 8, x, y + 2.06), 0.07, 0.088, kante, { ...NUR, holes: [circle(0.15, 8, x, y + 2.06)] });
}
/** Uhr am Fuß des Helms und darüber die kleine Gaube mit der Schlagglocke; vorn heißt hier nach außen. */
function turmuhr(b) {
  const { F, lod } = b;
  const { gold, helm, helmrand, tief, eisen } = FARBE;
  F.box(0.2, TH - 0.62, -0.5, 2.36, 2.4, 1.3, tief, { bottom: true });
  F.box(0.2, TH + 1.76, -0.7, 2.9, 0.24, 2.1, helmrand, { bottom: true });
  const y = TH + 0.58;
  if (lod) F.extrude(circle(0.98, 8, 0.2, y), 0.15, 0.164, gold, { ...NUR, holes: [circle(0.78, 8, 0.2, y)] });
  else for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; F.rect(0.2 + Math.sin(a) * 0.86, y + Math.cos(a) * 0.86 - 0.13, 0.164, i % 3 ? 0.13 : 0.18, 0.26, gold); }
  band(b, [0.36, y - 0.06], [-0.66, y - 0.22], 0.1, 0.176, gold);
  band(b, [0.28, y - 0.16], [-0.24, y + 0.6], 0.12, 0.19, gold);
  // die Gaube
  b.dach(() => F.extrude([[-0.62, TH + 4.1], [1.02, TH + 4.1], [0.2, TH + 5.5]], -2, -0.42, helm, { caps: 'f', bottom: true }));
  F.box(0.2, TH + 2.9, -1.5, 1.1, 1.3, 1.5, tief, { skip: 'kb' });
  if (!lod) F.lathe(0.2, TH + 3.2, -0.62, [[0.34, 0], [0.24, 0.3], [0.18, 0.55], [0, 0.6]], eisen, { seg: 8 });
}
function kirchturm(b) {
  const { F, lod } = b;
  const { stein, kante, fuge, helm, helmrand, kupfer, gold } = FARBE;
  F.box(0, 0, 0, 2 * TB, TH, 2 * TB, stein, { skip: 'tb' });
  for (const y of [15.6, 20.6, 25.4, 30]) F.box(0, y, 0, 2 * TB + 0.26, 0.2, 2 * TB + 0.26, fuge, { bottom: true });
  F.box(0, TH - 0.24, 0, 2 * TB + 0.36, 0.26, 2 * TB + 0.36, kante, { bottom: true });
  rundum(b, 4, TB, (i) => {
    for (const s of [-1, 1]) F.rect(s * (TB - 0.32), 0, 0.012, 0.64, TH - 0.2, kante);
    for (const x of [-1.5, 1.5]) schallfenster(b, x, 30.5);
    schallfenster(b, 0, 26.2);
    for (const x of [-1.5, 1.5]) schallfenster(b, x, 21.1);
    if (i === 2) { F.extrude(arch(0, 2.6, 0, 4.4, 8, true), 0, 0.12, kante, { caps: 'f' }); F.extrude(arch(0, 1.9, 0.02, 3.8, 8, true), 0.12, 0.134, FARBE.tief, NUR); }
    b.at(0, 0, 0.1, 0, () => turmuhr(b));
  });
  // der Helm: unten viereckig, nach vier Metern achteckig, ganz oben ein Stück Kupfer
  b.dach(() => {
    loft(F, [[eckig(TB + 0.42, 0.06), TH - 0.02], [eckig(TB + 0.3, 0.12), TH + 0.3], [oktagon(3.8), TH + 3.9], [oktagon(0.34), TIP - 3.4]], helm, { bottom: true });
    loft(F, [[oktagon(0.44), TIP - 3.5], [oktagon(0.44), TIP - 3.2], [oktagon(0.1), TIP]], kupfer, { bottom: true });
    if (!lod) for (const [x, z] of oktagon(3.8)) F.rod([x, TH + 3.9, z], [x * 0.09, TIP - 3.4, z * 0.09], 0.08, helmrand, { seg: 3 });
  });
  // Kugel, Kreuz und Hahn in Gold
  F.ball(0, TIP + 0.1, 0, 0.42, gold, { ws: lod ? 6 : 8, hs: lod ? 4 : 6 });
  F.rod([0, TIP + 0.3, 0], [0, TIP + 4.6, 0], 0.09, FARBE.eisen, { seg: 4 });
  F.box(0, TIP + 2.5, 0, 1.9, 0.14, 0.14, FARBE.eisen, { bottom: true });
  if (!lod) for (const s of [-1, 1]) F.ball(s * 1, TIP + 2.57, 0, 0.17, gold, { ws: 6, hs: 4 });
  F.extrude(outward([[-0.62, TIP + 4.6], [0.3, TIP + 4.5], [0.5, TIP + 4.9], [0.72, TIP + 5.3], [0.46, TIP + 5.42], [0.2, TIP + 5], [-0.3, TIP + 5], [-0.7, TIP + 5.4]]), -0.05, 0.05, gold, { caps: 'fb' });
}
function johanniskirche(b) {
  chor(b);
  halle(b);
  b.at(0, 0, TZ, 0, () => kirchturm(b));
}

export const neuerMarktHerford = quader(bruchstein(bauwerk(39.8, 18.6, 44.6, (b) => {
  b.xf([-16.9, 0, 0.5], [0, 0, 0], SH, () => markt5(b));
  b.xf([-10.45, 0, 0.7], [0, 0, 0], SH, () => markt7(b));
  b.xf([1.95, 0, 1.75], [0, 0, 0], SK, () => johanniskirche(b));
  b.xf([15.1, 0, 0.9], [0, 0, 0], SH, () => wulferthaus(b));
}), FARBE.stein), FARBE.kante, FARBE.hell);

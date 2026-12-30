// Freising, der Dom auf dem Domberg vom Domhof aus: zwei schlichte weiße Türme unter grünen Spitzhelmen, dazwischen die Westwand mit dem Portal aus
// rotem Marmor, rechts der weiße Flügel mit der Durchfahrt. Hinter den Türmen steht das Langhaus mit seinen Strebepfeilern.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet ist in Metern, am Schluss kommt der Maßstab dazu. +z zeigt zum Domhof, die Türme stehen mit der Vorderwand bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { brett, strebe } from './ortsbild-fritzlar.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const FARBE = {
  weiss: mix(PUTZ.weiss[0], FASSADE.frost, 0.4), sims: mix(FASSADE.weiss, FASSADE.kiesel, 0.45), laibung: mix(FASSADE.weiss, FASSADE.kiesel, 0.7), kupfer: mix(mix(DECKE.kupfer, LACK.see, 0.35), LACK.graphit, 0.34), falz: mix(DECKE.kupfer, LACK.graphit, 0.66), blech: mix(LACK.graphit, P.ink, 0.35),
  dach: mix(DECKE.rot, FASSADE.ziegelrot, 0.35), alt: mix(FASSADE.ziegelrot, DECKE.braun, 0.55), rinne: mix(DECKE.anthrazit, P.ink, 0.4), pult: mix(DECKE.anthrazit, DECKE.schiefer, 0.5), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), laden: mix(HOLZ.schwarz, LACK.graphit, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.45), blei: mix(FASSADE.stahl, P.ink, 0.5), gitter: mix(FASSADE.stahl, FASSADE.nebel, 0.4), rahmen: FASSADE.weiss,
  blau: mix(LACK.kornblume, HOLZ.blau, 0.6), mitte: mix(HOLZ.blau, P.ink, 0.2), blatt: mix(FASSADE.nebel, FASSADE.weiss, 0.6), ziffer: mix(LACK.graphit, P.ink, 0.6), gold: P.gold, gelb: mix(LACK.ocker, FASSADE.sandstein, 0.5),
  marmor: mix(mix(FASSADE.rosenstein, LACK.weinrot, 0.3), FASSADE.schiefer, 0.2), saeule: mix(mix(FASSADE.rosenstein, LACK.weinrot, 0.16), FASSADE.nebel, 0.22), dunkel: mix(mix(FASSADE.rosenstein, LACK.weinrot, 0.5), FASSADE.schiefer, 0.3), stein: mix(FASSADE.kiesel, FASSADE.kalk, 0.45), tuer: mix(HOLZ.dunkel, HOLZ.schwarz, 0.45), fuellung: mix(HOLZ.dunkel, HOLZ.laerche, 0.4),
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

const S = 0.74;
const [NT, ST] = [-22.4, 5.1]; // Mitte des Nordturms und des Südturms
const [TT, TG, TS] = [36, 40.7, 52.4]; // Fuß der Giebel, ihre Spitzen, Spitze des Helms
const WAND = -0.3; // die Westwand zwischen den Türmen und der Flügel rechts
const WEST = { x0: -17.9, x1: 0.55, traufe: 15.8, first: 23.3, tief: 9.4 };
const PX = -8.5; // Mitte des Portals
const LH = { x: -8.65, r: 6.8, hinten: -26.3, traufe: 15.3, first: 23.15 };
const FL = { x0: 9.65, x1: 27.05, tief: 9, traufe: 12.8, first: 17.4 };

/** Laibung einer Öffnung in einer Wand bei z = 0: Sie geht t tief hinein, am Boden bleibt sie offen. */
function laibung(b, umriss, t, farbe = FARBE.laibung) {
  const p = outward(umriss);
  p.forEach(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    if (y > 0.05 || v > 0.05) b.F.quad([x, y, 0], [u, v, 0], [u, v, -t], [x, y, -t], farbe);
  });
}
/** Schmaler dunkler Lichtschlitz mit rundem Kopf, Fuß bei y. */
function schlitz(b, x, y, w, h) {
  b.F.extrude(arch(x, w, y, h, b.lod ? 2 : 5), 0, 0.014, FARBE.tief, EBEN);
}

// ---- Die Türme -----------------------------------------------------------------------------------------------------------------------------------------
/** Die Uhr des Nordturms: blaues Quadrat, weißer Ring mit römischen Ziffern, goldene Zeiger. */
function uhr(b, y) {
  const { F, lod } = b;
  const { blau, mitte, blatt, ziffer, gold } = FARBE;
  const n = lod ? 10 : 28;
  F.box(0, y - 2.05, 0.02, 4.1, 4.1, 0.08, blau, VORN);
  F.extrude(circle(1.92, n, 0, y), 0.06, 0.075, blatt, { ...EBEN, holes: [circle(1.02, n, 0, y)] });
  F.extrude(circle(0.98, n, 0, y), 0.06, 0.072, mitte, EBEN);
  b.at(0, y, 0.09, 0, () => {
    for (let i = 0; i < 12; i++) if (!lod || i % 3 === 0) b.xf([0, 0, 0], [0, 0, (-i * Math.PI) / 6], 1, () => {
      for (const u of i % 3 === 0 ? [-0.19, 0, 0.19] : [-0.1, 0.1]) F.rect(u, 1.14, 0, 0.1, 0.64, ziffer);
    });
    // halb neun wie auf dem Foto vom November 2025
    strebe(b, 0.55, 0.18, -1.25, -0.4, gold, 0.18);
    b.at(0, 0, 0.02, 0, () => strebe(b, -0.06, -1.6, 0.04, 0.95, gold, 0.13));
  });
}
/** Eine Seite des Glockengeschosses von y0 bis in den Giebel, die Wand bei z = 0: zwei Schallfenster, darüber das kleine Loch. */
function glockenseite(b, r, y0) {
  const { F, lod } = b;
  const { weiss, tief, laden, blech } = FARBE;
  const bogen = [-1.4, 1.4].map(x => arch(x, 1.6, 30.3, 3.75, lod ? 3 : 8));
  F.extrude([[-r, y0], [r, y0], [r, TT], [0, TG], [-r, TT]], -0.5, 0, weiss, { ...EBEN, holes: bogen });
  for (const [i, x] of [-1.4, 1.4].entries()) {
    laibung(b, bogen[i], 0.9);
    F.extrude(bogen[i], -1, -0.9, tief, EBEN);
    // schräges Schallbrett in halber Höhe, unten das dunkle Blech
    const [u, o] = [[31.75, -0.1], [32.5, -0.86]];
    F.quad([x - 0.79, o[0], o[1]], [x + 0.79, o[0], o[1]], [x + 0.79, u[0], u[1]], [x - 0.79, u[0], u[1]], laden);
    b.dach(() => F.quad([x - 0.79, u[0] + 0.05, u[1]], [x + 0.79, u[0] + 0.05, u[1]], [x + 0.79, o[0] + 0.05, o[1]], [x - 0.79, o[0] + 0.05, o[1]], laden));
    F.rect(x, u[0] - 0.02, u[1] + 0.012, 1.58, 0.12, blech);
    F.box(x, 30.14, 0.02, 1.76, 0.14, 0.24, blech, VORN);
  }
  F.rect(0, 38, 0.014, 0.46, 0.5, tief);
  brett(b, [[-r - 0.12, TT + 0.02], [0, TG + 0.14], [r + 0.12, TT + 0.02]], 0.24, 0.02, 0.15, blech);
}
/** Spitzhelm über den vier Giebeln: acht Flächen aus grünem Kupfer, abwechselnd ab einer Ecke und ab einer Giebelspitze. */
function helm(b, r) {
  const { F, lod } = b;
  const { kupfer, falz, gold, blech } = FARBE;
  const R = r + 0.13;
  const fuss = [];
  for (let i = 0; i < 4; i++) { const [c, s] = [Math.round(Math.cos((i * Math.PI) / 2)), Math.round(Math.sin((i * Math.PI) / 2))]; fuss.push([s * R, TG + 0.17, c * R], [(s + c) * R, TT + 0.05, (c - s) * R]); }
  const spitze = [0, TS, 0];
  const auf = (p, q, t) => p.map((k, i) => k + (q[i] - k) * t);
  b.dach(() => { for (let i = 0; i < 8; i++) F.tri(fuss[i], fuss[(i + 1) % 8], spitze, kupfer); });
  if (!lod) b.dach(() => {
    for (let i = 0; i < 8; i++) {
      F.rod(fuss[i], spitze, 0.07, falz, { seg: 3, r1: 0.03 });
      for (const t of [0.25, 0.5, 0.75]) { const p = auf(fuss[i], fuss[(i + 1) % 8], t); F.rod(p, auf(p, spitze, 0.8), 0.04, falz, { seg: 3 }); }
    }
  });
  // an den vier Ecken stehen kurze dunkle Wasserspeier heraus
  for (const [u, v] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) F.rod([u * r, TT - 0.02, v * r], [u * (r + 0.62), TT + 0.04, v * (r + 0.62)], 0.08, blech, { seg: 4, caps: true });
  b.dach(() => F.ball(0, TS + 0.62, 0, 0.5, gold, { ws: lod ? 6 : 12, hs: lod ? 4 : 8 }));
  F.rod([0, TS - 0.5, 0], [0, TS + 0.3, 0], 0.13, falz, { seg: 5 });
  F.box(0, TS + 1, 0, 0.12, 2.6, 0.12, gold, { skip: 'b' });
  F.box(0, TS + 2.6, 0, 1.3, 0.12, 0.1, gold, { bottom: true });
}
/** Der Nordturm springt zweimal leicht zurück, dort liegt ein dunkles Blech. Die Uhr sitzt vorn und links. */
function nordturm(b) {
  const { F } = b;
  const { weiss, blech, tief } = FARBE;
  const r = 4.55;
  F.box(0, 0, 0, 9.5, 20, 9.5, weiss, { skip: 'tb' });
  F.box(0, 19.9, 0, 9.3, 9.8, 9.3, weiss, { skip: 'tb' });
  for (const [y, w] of [[19.92, 9.66], [29.58, 9.46]]) b.dach(() => F.box(0, y, 0, w, 0.2, w, blech, { bottom: true }));
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.at(0, 0, r, 0, () => glockenseite(b, r, 29.7));
    if (i === 0 || i === 3) b.at(0, 0, 4.65, 0, () => { uhr(b, 27.2); schlitz(b, 0, 23, 0.56, 1.35); });
    if (i === 1) b.at(0, 0, 4.65, 0, () => { F.rect(0, 28.1, 0.014, 0.42, 0.46, tief); schlitz(b, 0.3, 23.6, 0.5, 1.3); });
    if (i === 3) b.at(0, 0, 4.75, 0, () => schlitz(b, 0, 14.4, 0.5, 1.3));
  });
  helm(b, r);
}
/** Der Südturm steigt glatt auf, vorn sitzen vier Schlitze übereinander. */
function suedturm(b) {
  const r = 4.65;
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, r, 0, () => {
    glockenseite(b, r, 0);
    if (i === 0) for (const y of [7.9, 11.6, 15.6, 22.1]) schlitz(b, 0, y, 0.36, 1.1);
    if (i === 1) schlitz(b, 0, 24.9, 0.36, 1.1);
  }));
  helm(b, r);
}

// ---- Das Portal ------------------------------------------------------------------------------------------------------------------------------------------
/** Der heilige Korbinian in der Nische: Bischof mit Mitra und goldenem Stab, rechts zu seinen Füßen der Bär. */
function korbinian(b, y) {
  const { F, lod } = b;
  const { stein, gold } = FARBE;
  if (lod) { F.frust(0, y, 0.24, 0.62, 0.3, 0.34, 0.24, 1.75, stein, { skip: 'kb' }); return; }
  F.frust(0, y, 0.26, 0.56, 0.36, 0.42, 0.3, 0.95, stein, { skip: 'b' });
  F.frust(0, y + 0.72, 0.28, 0.72, 0.4, 0.36, 0.26, 0.66, stein, { bottom: true });
  F.ball(0, y + 1.46, 0.3, 0.13, stein, { ws: 7, hs: 5 });
  F.frust(0, y + 1.52, 0.29, 0.24, 0.2, 0.3, 0.16, 0.16, stein, { bottom: true });
  F.frust(0, y + 1.68, 0.29, 0.3, 0.16, 0.04, 0.06, 0.28, stein, { skip: 'b' });
  F.rod([-0.38, y + 0.02, 0.4], [-0.34, y + 1.62, 0.4], 0.028, gold, { seg: 4 });
  F.extrude(circle(0.12, 8, -0.36, y + 1.72), 0.38, 0.42, gold, { holes: [circle(0.06, 8, -0.36, y + 1.72)] });
  F.rod([-0.16, y + 1.16, 0.4], [-0.34, y + 1.02, 0.42], 0.06, stein, { seg: 5, caps: true });
  F.frust(0.36, y, 0.36, 0.3, 0.32, 0.2, 0.2, 0.3, stein, { skip: 'b' });
  F.ball(0.36, y + 0.36, 0.46, 0.13, stein, { ws: 6, hs: 4 });
}
/** Kleiner Engel, der auf dem schrägen Gesims sitzt. s: Seite. */
function engel(b, x, y, z, s) {
  const { F, lod } = b;
  const { stein } = FARBE;
  F.frust(x, y, z, 0.36, 0.34, 0.24, 0.2, 0.5, stein, { bottom: true });
  if (lod) return;
  F.ball(x, y + 0.62, z + 0.02, 0.13, stein, { ws: 7, hs: 5 });
  F.rod([x, y + 0.1, z + 0.12], [x - s * 0.08, y - 0.26, z + 0.24], 0.06, stein, { seg: 5, caps: true });
  F.rod([x - s * 0.1, y + 0.4, z], [x - s * 0.28, y + 0.62, z + 0.06], 0.045, stein, { seg: 4, caps: true });
  F.extrude(outward([[x + s * 0.06, y + 0.24], [x + s * 0.34, y + 0.6], [x + s * 0.12, y + 0.56]]), z - 0.12, z - 0.06, stein);
}
/** Das Portal von 1681 aus rotem Marmor, die Wand bei z = 0: zwei Säulen, gesprengter Giebel, darüber die Nische. */
function portal(b) {
  const { F, lod } = b;
  const { marmor, saeule, dunkel, stein, tuer, fuellung, tief } = FARBE;
  // die Tür tief im Gewände, zwei Flügel mit geschnitzten Feldern
  F.rect(0, 0, -0.45, 2.2, 4.8, tuer);
  F.rect(0, 0, -0.44, 0.06, 4.8, tief);
  if (!lod) for (const s of [-1, 1]) for (const [y, h] of [[0.18, 0.95], [1.35, 1.5], [3.2, 1.4]]) F.box(s * 0.55, y, -0.42, 0.78, h, 0.06, fuellung, VORN);
  for (const s of [-1, 1]) {
    F.box(s * 1.34, 0, 0.2, 0.36, 4.8, 0.42, marmor, { skip: 'ktb' });
    F.box(s * 1.345, 0, 0.23, 0.43, 1.5, 0.52, saeule, { skip: 'kb' });
    F.box(s * 1.86, 0, 0.45, 0.92, 0.95, 0.94, saeule, { skip: 'kb' });
    F.box(s * 1.86, 0.93, 0.43, 0.76, 0.75, 0.86, marmor, { skip: 'kbt' });
    F.box(s * 1.86, 1.66, 0.46, 0.96, 0.2, 0.98, saeule, VORN);
    F.box(s * 1.9, 1.84, 0.1, 0.72, 3.9, 0.22, marmor, { skip: 'kbt' });
    F.cyl(s * 1.86, 1.86, 0.52, 0.25, 0.21, 3.36, saeule, { seg: lod ? 6 : 14 });
    F.frust(s * 1.86, 5.2, 0.52, 0.42, 0.42, 0.68, 0.66, 0.5, stein, { bottom: true });
    // Fruchtgehänge außen
    for (const [y, w, h] of lod ? [[4.3, 0.26, 1.8]] : [[4.15, 0.14, 0.34], [4.45, 0.24, 0.42], [4.83, 0.32, 0.44], [5.23, 0.28, 0.42], [5.61, 0.34, 0.5]]) F.frust(s * 2.44, y, 0.1, w * 0.7, 0.2, w, 0.26, h, stein, { skip: 'k', bottom: true });
  }
  F.box(0, 4.8, 0.2, 2.96, 0.36, 0.42, marmor, VORN);
  F.box(0, 5.14, 0.16, 3.1, 0.58, 0.34, dunkel, { skip: 'kbt' });
  F.box(0, 5.68, 0.23, 4.52, 0.66, 0.48, marmor, VORN);
  F.box(0, 6.3, 0.34, 5, 0.34, 0.7, saeule, VORN);
  for (const s of [-1, 1]) {
    F.box(s * 1.86, 5.69, 0.44, 0.74, 0.63, 0.9, marmor, VORN);
    F.box(s * 1.86, 6.29, 0.54, 1.06, 0.37, 1.1, saeule, VORN);
    if (!lod) F.frust(s * 1.86, 5.76, 0.92, 0.26, 0.1, 0.4, 0.2, 0.48, stein, { skip: 'k', bottom: true });
    // gesprengter Giebel, Kugel und Engel
    F.extrude(outward([[2.52, 6.64], [1, 7.5], [1, 7.2], [1.98, 6.64]].map(([x, y]) => [s * x, y])), -0.02, 0.82, saeule, { bottom: true });
    F.ball(s * 1.9, 7.12, 0.86, 0.17, saeule, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
    engel(b, s * 1.36, 7.42, 0.44, s);
  }
  // Schrifttafel über der Tür und das Wappen im Gesims
  if (!lod) {
    F.extrude(outward([[-0.66, 4.78], [-0.36, 4.72], [0.36, 4.72], [0.66, 4.78], [0.74, 5.05], [0.68, 5.36], [0.4, 5.32], [0.16, 5.44], [-0.16, 5.44], [-0.4, 5.32], [-0.68, 5.36], [-0.74, 5.05]]), 0.4, 0.5, stein, { bottom: true });
    for (const v of [4.88, 5, 5.12]) F.rect(0, v, 0.512, 1, 0.04, mix(stein, dunkel, 0.6));
    F.extrude(outward([[0, 5.78], [0.24, 5.94], [0.3, 6.2], [0.24, 6.42], [0.12, 6.52], [-0.12, 6.52], [-0.24, 6.42], [-0.3, 6.2], [-0.24, 5.94]]), 0.45, 0.78, stein, { bottom: true });
  }
  // die Nische mit dem Bischof
  const n = lod ? 3 : 10;
  F.box(0, 6.62, 0.26, 2.06, 0.26, 0.54, saeule, VORN);
  F.extrude(outward([[-0.96, 6.87], [0.96, 6.87], [0.96, 9.02], [-0.96, 9.02]]), 0, 0.42, marmor, { caps: 'f', holes: [arch(0, 1.14, 6.88, 2.1, n)] });
  F.extrude(arch(0, 1.16, 6.87, 2.12, n), -0.01, 0.03, dunkel, EBEN);
  if (!lod) for (let i = 1; i < 8; i++) { const a = (i * Math.PI) / 8; b.at(0, 8.42, 0.022, 0, () => strebe(b, Math.cos(a) * 0.12, Math.sin(a) * 0.12, Math.cos(a) * 0.5, Math.sin(a) * 0.5, saeule, 0.09)); }
  F.extrude(flachbogen(0, 2.3, 8.98, 0.62, 0.42, n), 0, 0.6, saeule, { bottom: true });
  for (const s of [-1, 1]) F.ball(s * 0.92, 9.42, 0.3, 0.14, saeule, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
  korbinian(b, 6.88);
}

// ---- Westwand und Langhaus ---------------------------------------------------------------------------------------------------------------------------
/** Bogenfenster mit Bleiglas und Eisengitter, tief in der Wand bei z = 0. */
function bogenfenster(b, x, y, w, h, wo) {
  const { F, G, lod } = b;
  const { blei, gitter, blech } = FARBE;
  const p = arch(x, w, y, h, lod ? 4 : 10);
  laibung(b, p, 0.4);
  G.extrude(p, -0.5, -0.38, blei, { ...EBEN, licht: b.brennt(wo + x, y) });
  F.box(x, y - 0.16, 0, w + 0.3, 0.14, 0.24, blech, VORN);
  if (lod) return;
  for (const u of [-0.25, 0, 0.25]) F.rect(x + u * w, y, -0.36, 0.045, h - w * (u ? 0.14 : 0.03), gitter);
  for (let k = 1; k * 0.42 < h - w * 0.36; k++) F.rect(x, y + k * 0.42, -0.365, w - 0.03, 0.04, gitter);
}
function westwand(b) {
  const { F, G, lod } = b;
  const { weiss, dach, rinne, blei, gitter } = FARBE;
  const { x0, x1, traufe, first, tief: t } = WEST;
  const n = lod ? 4 : 10;
  const luecken = [[-2.05, 7.8, 1.75, 3.2], [-2.05, 2.4, 1.75, 3.1]];
  const rund = circle(0.55, lod ? 6 : 14, PX, 10.35);
  b.at(0, 0, WAND, 0, () => {
    F.extrude([[x0, 0], [x1, 0], [x1, traufe], [x0, traufe]], -0.6, 0, weiss, { ...EBEN, holes: [...luecken.map(([x, y, w, h]) => arch(x, w, y, h, n)), rund, [[PX - 1.1, 0], [PX + 1.1, 0], [PX + 1.1, 4.8], [PX - 1.1, 4.8]]] });
    for (const [i, f] of luecken.entries()) bogenfenster(b, ...f, 3 + i * 4);
    laibung(b, rund, 0.4);
    G.extrude(rund, -0.5, -0.38, blei, { ...EBEN, licht: false });
    if (!lod) { F.rect(PX, 9.82, -0.36, 0.05, 1.06, gitter); F.rect(PX, 10.32, -0.36, 1.06, 0.05, gitter); }
    laibung(b, [[PX - 1.1, 0], [PX + 1.1, 0], [PX + 1.1, 4.8], [PX - 1.1, 4.8]], 0.46);
    b.at(PX, 0, 0, 0, () => portal(b));
  });
  // Dach quer zwischen den Türmen
  querdach(b, x0, x1, WAND, t, traufe, first, dach);
  F.box((x0 + x1) / 2, traufe - 0.32, WAND + 0.42, x1 - x0 - 0.4, 0.16, 0.18, rinne, { bottom: true });
}
/** Satteldach mit dem First längs zum Hof über x0 bis x1: Vorderwand bei z = wand, t tief. Unten liegt eine Leiste gegen den Schnee. */
function querdach(b, x0, x1, wand, t, traufe, first, farbe) {
  const { F, lod } = b;
  const k = (first - traufe) / (t / 2);
  const a = 0.36;
  const p = [[-a, traufe - a * k + 0.24], [t / 2, first + 0.24], [t + a, traufe - a * k + 0.24], [t + a, traufe - a * k], [t / 2, first], [-a, traufe - a * k]];
  b.at(0, 0, wand, Math.PI / 2, () => b.dach(() => F.extrude(outward(p), x0, x1, farbe, { bottom: true }), DACH));
  if (!lod) b.dach(() => F.rod([x0 + 0.3, traufe + 0.7 * k + 0.36, wand - 0.7], [x1 - 0.3, traufe + 0.7 * k + 0.36, wand - 0.7], 0.05, FARBE.rinne, { seg: 4 }));
}
/** Ein Joch der Seitenschiffe auf der Seite s: hoher Pfeiler mit Ziegelkappe, davor der niedrige. Mitte bei z. */
function strebepfeiler(b, s, z) {
  const { F } = b;
  const { weiss, dach } = FARBE;
  for (const [i, a, h, kappe] of [[12.9, 15.7, 9.2, 0.75], [15.6, 18.45, 6.4, 0.7]]) {
    const w = i > 13 ? 0.94 : 1.1;
    const prisma = [[s * i, 0.02], [s * a, 0.02], [s * a, h], [s * i, h + kappe]];
    F.extrude(outward(prisma), z - w / 2, z + w / 2, weiss);
    b.dach(() => F.extrude(outward([[s * (i - 0.02), h + kappe + 0.03], [s * (a + 0.24), h - 0.05], [s * (a + 0.24), h + 0.14], [s * (i - 0.02), h + kappe + 0.24]]), z - w / 2 - 0.12, z + w / 2 + 0.12, dach, { bottom: true }), DACH);
  }
}
function langhaus(b) {
  const { F, G, lod } = b;
  const { weiss, sims, alt, rinne, pult, blei, gelb, tief } = FARBE;
  const { x, r, hinten, traufe, first } = LH;
  const vorn = -6;
  b.at(x, 0, 0, 0, () => {
    F.extrude([[-r, 0.02], [r, 0.02], [r, traufe], [0, first - 0.12], [-r, traufe]], hinten, vorn, weiss, { caps: 'b' });
    const k = (first - traufe) / r;
    const a = 0.5;
    b.dach(() => F.extrude(outward([[-r - a, traufe - a * k + 0.12], [0, first + 0.12], [r + a, traufe - a * k + 0.12], [r + a, traufe - a * k - 0.1], [0, first - 0.1], [-r - a, traufe - a * k - 0.1]]), hinten - 0.25, vorn, alt, { bottom: true }), DACH);
    for (const s of [-1, 1]) {
      F.box(s * (r + 0.12), traufe - 0.95, (hinten + vorn) / 2, 0.3, 0.42, vorn - hinten - 0.1, sims, { bottom: true });
      // zwei Geschosse der Seitenschiffe mit flachen Blechdächern
      const [z0, z1] = [hinten + 0.02, -9.2];
      F.extrude(outward([[s * 5, 0.02], [s * 13.1, 0.02], [s * 13.1, 9.3], [s * 5, 11.2]]), z0, z1, weiss, { caps: 'b' });
      F.extrude(outward([[s * 12, 0.02], [s * 17.2, 0.02], [s * 17.2, 5.5], [s * 12, 6.4]]), z0 + 0.02, z1, weiss, { caps: 'b' });
      for (const [i, o, y0, y1] of [[6.7, 13.5, 11.1, 9.4], [13, 17.6, 6.6, 5.55]]) b.dach(() => F.extrude(outward([[s * i, y0], [s * o, y1], [s * o, y1 + 0.2], [s * i, y0 + 0.2]]), z0 - 0.1, z1, pult, { bottom: true }));
      for (let i = 0; i < 4; i++) {
        const z = -11.9 - i * 3.9;
        // Fenster im Hochschiff, Bogenfenster unter dem ersten Dach, unten die dunklen Bögen
        b.at(s * r, 0, z, (s * Math.PI) / 2, () => G.extrude(arch(0, 1.5, 11.5, 2.5, lod ? 3 : 8), 0, 0.02, blei, { ...EBEN, licht: b.brennt(i + 5, 11) }));
        b.at(s * 13.1, 0, z, (s * Math.PI) / 2, () => { if (s > 0) F.extrude(arch(0, 1.7, 7.15, 1.75, lod ? 3 : 8), 0, 0.03, gelb, { caps: 'f' }); G.extrude(arch(0, 1.3, 7.2, 1.5, lod ? 3 : 8), 0, 0.045, blei, { ...EBEN, licht: false }); });
        b.at(s * 17.2, 0, z, (s * Math.PI) / 2, () => { if (s > 0) F.extrude(arch(0, 1.6, 0.9, 3.4, lod ? 3 : 8), 0, 0.03, gelb, { caps: 'f' }); F.extrude(arch(0, 1.24, 0.92, 3.18, lod ? 3 : 8), 0, 0.045, tief, EBEN); });
        if (!lod || i % 2) strebepfeiler(b, s, z - 1.95);
      }
      strebepfeiler(b, s, -9.95);
      F.box(s * (r + 0.56), traufe - 0.72, (hinten + vorn) / 2, 0.16, 0.16, vorn - hinten, rinne, { bottom: true });
    }
  });
}

// ---- Der Flügel rechts -----------------------------------------------------------------------------------------------------------------------------------
/** Zweiflügliges Fenster mit weißem Rahmen und Sprossen, Fuß bei y. */
function fenster(b, x, y, w, h, wo) {
  const { F, G, lod } = b;
  const { rahmen, glas, sims, blech } = FARBE;
  F.box(x, y - 0.06, 0.03, w + 0.12, h + 0.12, 0.08, rahmen, VORN);
  G.rect(x, y + 0.04, 0.078, w - 0.12, h - 0.08, glas, { licht: b.brennt(wo + x, y) });
  F.rect(x, y, 0.088, 0.12, h, rahmen);
  F.rect(x, y + h * 0.62, 0.086, w - 0.02, 0.09, rahmen);
  if (lod) return;
  F.rect(x, y + h * 0.3, 0.084, w - 0.04, 0.045, sims);
  F.box(x, y - 0.17, 0.07, w + 0.24, 0.09, 0.18, blech, VORN);
}
function fluegel(b) {
  const { F, lod } = b;
  const { weiss, sims, dach, rinne, tief, laibung: schatten } = FARBE;
  const { x0, x1, tief: t, traufe, first } = FL;
  const m = (x0 + x1) / 2;
  const v = 1.5; // so dick ist die vordere Wand mit der Durchfahrt
  const k = (first - traufe) / (t / 2);
  const gx = 18.25; // Mitte der Durchfahrt
  const tor = flachbogen(gx, 2.7, 0, 3.2, 0.62, lod ? 4 : 10);
  b.at(0, 0, WAND, 0, () => {
    F.extrude([[x0, 0], [x1, 0], [x1, traufe], [x0, traufe]], -v, 0, weiss, { ...EBEN, holes: [tor] });
    laibung(b, tor, v, schatten);
    F.rect(gx, 0, -v + 0.03, 2.9, 3.3, tief);
    b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[v, 0.02], [t, 0.02], [t, traufe], [t / 2, first - 0.1], [v, traufe + v * k - 0.1]]), x0, x1, weiss));
    F.quad([x1, 0, 0], [x1, 0, -v], [x1, traufe + v * k - 0.1, -v], [x1, traufe, 0], weiss);
    for (const [i, x] of [1.3, 4.3, 8.6, 13.1, 16.2].entries()) for (const [j, y, h] of [[0, 1.05, 1.5], [1, 4.6, 2.15], [2, 9, 2.15]]) if (j || i !== 2) fenster(b, 9.75 + x, y, 1.4, h, i * 5 + j * 11);
    // weißes Traufgesims in zwei Stufen, darüber die Rinne
    F.box(m + 0.1, traufe - 0.86, 0.1, x1 - x0 - 0.3, 0.3, 0.2, sims, VORN);
    F.box(m + 0.1, traufe - 0.58, 0.15, x1 - x0 - 0.3, 0.28, 0.3, weiss, VORN);
    F.box(m + 0.15, traufe - 0.24, 0.42, x1 - x0 - 0.5, 0.15, 0.17, rinne, { bottom: true });
    for (const x of [x0 + 0.42, x1 - 0.3]) F.rod([x, 0.05, 0.1], [x, traufe - 0.2, 0.1], 0.075, rinne, { seg: 5 });
  });
  querdach(b, x0, x1 + 0.12, WAND, t, traufe, first, dach);
  // der weiße Kamin mit der roten Haube
  const [cx, cz] = [23.9, WAND - t / 2];
  F.box(cx, first - 0.6, cz, 1.15, 2.3, 1, weiss, { skip: 'bt' });
  F.box(cx, first + 1.62, cz, 1.4, 0.16, 1.24, sims, { bottom: true });
  b.dach(() => F.frust(cx, first + 1.78, cz, 1.4, 1.24, 0.5, 0.3, 0.45, dach, { skip: 'b' }), DACH);
}

export const domFreising = bauwerk(40.6, 18.6, 41.7, b => {
  platzpflaster(b.F, -20.2, 20.2, 0, -19.4);
  b.xf([0, 0, 0], [0, 0, 0], S, () => {
    langhaus(b);
    westwand(b);
    b.at(NT, 0, -4.65, 0, () => nordturm(b));
    b.at(ST, 0, -4.65, 0, () => suedturm(b));
    fluegel(b);
    for (const x of [0.28, 9.92]) b.F.rod([x, 0.05, 0.1], [x, x < 5 ? WEST.traufe - 0.4 : FL.traufe - 0.4, 0.1], 0.075, FARBE.rinne, { seg: 5 });
  });
});

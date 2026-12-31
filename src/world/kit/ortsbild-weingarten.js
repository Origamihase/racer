// Weingarten, die Basilika St. Martin hinter dem Brunnen: die Westfront aus Sandstein wölbt sich zwischen zwei Türmen mit grünen Hauben nach vorn,
// in der Mitte das Portal, darüber der geschweifte Giebel mit Maria in der Nische, dahinter die grüne Kuppel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, z = 0 ist der vorderste Punkt der gewölbten Front.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, grow, loft, outward, prism } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';

const S = 0.77;
const FARBE = {
  hell: mix(FASSADE.creme, FASSADE.kiesel, 0.55), wand: mix(mix(STEIN.kalk, STEIN.feldstein, 0.2), FASSADE.kiesel, 0.2), turmwand: mix(mix(STEIN.gelbsand, STEIN.kalk, 0.4), STEIN.feldstein, 0.42), pfeiler: mix(mix(STEIN.kalk, STEIN.feldstein, 0.3), FASSADE.kiesel, 0.1), sims: mix(STEIN.granit, STEIN.kalk, 0.28), kapitell: mix(STEIN.feldstein, STEIN.granit, 0.5),
  rahmen: mix(STEIN.gelbsand, STEIN.kalk, 0.5), scheibe: mix(P.ink, STEIN.bruch, 0.26), sprosse: mix(P.ink, HOLZ.schwarz, 0.5), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), lamelle: mix(HOLZ.dunkel, STEIN.feldstein, 0.3), tuer: mix(HOLZ.nussbaum, HOLZ.eiche, 0.85), fuellung: mix(HOLZ.nussbaum, HOLZ.eiche, 0.3),
  gruen: mix(DECKE.kupfer, FASSADE.zink, 0.12), gruentief: mix(DECKE.kupfer, DECKE.blechgruen, 0.6), rippe: mix(DECKE.kupfer, FASSADE.frost, 0.22), figur: mix(STEIN.bruch, STEIN.feldstein, 0.35), gold: P.gold, putz: mix(LACK.ocker, FASSADE.creme, 0.62), ziegel: mix(DECKE.rot, DECKE.terra, 0.45), wappen: mix(LACK.weinrot, STEIN.rotsand, 0.55), nische: mix(STEIN.kalk, STEIN.bruch, 0.45), stufe: mix(STEIN.granit, STEIN.kalk, 0.3), weiss: FASSADE.weiss,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss der Front ---------------------------------------------------------------------------------------------------------------------
// Rechte Hälfte von der Mitte nach außen: Mittelfeld, zwei Pfeiler, schräges Feld mit Fenstern, schmaler Pfeiler, zurückliegendes Feld, Turm.
const HALB = [[1.95, -0.65], [1.95, -0.05], [4.22, -0.42], [6.45, -1.25], [6.22, -1.9], [8.5, -4.15], [8.79, -3.82], [9.5, -4.7], [9.75, -7.9], [13.2, -8.1], [13.2, -6.7], [16.1, -6.7], [16.1, -7.3], [19.2, -7.3], [19.2, -6.7], [22.1, -6.7], [22.1, -10.3], [21.5, -10.3], [21.5, -13.4], [22.1, -13.4], [22.1, -16.7]];
const UMRISS = outward([...HALB.map(([x, z]) => [-x, z]).reverse(), ...HALB]);
const HINTEN = -27.3;
const KUPPEL = -18.1; // Mitte der Kuppel
const SIMS = 24.4; // Oberkante des großen Gesimses
/** fn(Länge) auf dem Feld von p nach q; s = -1 nimmt dasselbe Feld auf der linken Seite. Die Wand steht dort bei z = 0. */
function feld(b, i, s, fn) {
  const [p, q] = s > 0 ? [HALB[i], HALB[i + 1]] : [[-HALB[i + 1][0], HALB[i + 1][1]], [-HALB[i][0], HALB[i][1]]];
  const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
  b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-dz, dx), () => fn(Math.hypot(dx, dz)));
}

// ---- Bauteile ------------------------------------------------------------------------------------------------------------------------------------
const kreis = (x, y, r, n) => circle(r, n).map(([p, q]) => [x + p, y + q]);
/** Streifen zwischen zwei Rundbögen über dem Fuß y: außen w breit und h hoch, innen wi und hi. */
const bogenband = (x, w, y, h, wi, hi, n) => { const [a, i] = [arch(x, w, y, h, n), arch(x, wi, y, hi, n)]; return [...a.slice(1), a[0], i[0], ...i.slice(1).reverse()]; };
/** Fenster mit Rundbogen: Rahmen aus Sandstein, dunkles Glas mit Gitter. y Unterkante, w und h das Glas, brett Höhe des Geländers davor. */
function fenster(b, x, y, w, h, { rand = 0.38, brett = 0 } = {}) {
  const { F, lod } = b;
  const { rahmen, scheibe, sprosse } = FARBE;
  const n = lod ? 5 : 10;
  const innen = arch(x, w, y, h, n);
  F.extrude(arch(x, w + 2 * rand, y - 0.05, h + rand + 0.05, n), 0, lod ? 0.05 : 0.17, rahmen, lod ? FLACH : { caps: 'f', bottom: true, holes: [innen] });
  F.extrude(innen, lod ? 0.055 : 0.03, lod ? 0.07 : 0.045, scheibe, FLACH);
  if (!lod) {
    for (const t of [-0.25, 0, 0.25]) F.rect(x + t * w, y, 0.055, 0.06, h - w * (t ? 0.09 : 0.03), sprosse);
    for (let k = 1; k * 0.85 < h - w * 0.3; k++) F.rect(x, y + k * 0.85, 0.056, w, 0.05, sprosse);
    F.box(x, y - 0.25, 0.14, w + 2 * rand + 0.1, 0.22, 0.32, FARBE.sims, { skip: 'k', bottom: true });
  }
  if (brett) gelaender(b, x, y, 0.3, w + 0.5, brett);
}
/** Steinernes Geländer, x Mitte, bei der Tiefe z, w breit, h hoch. */
function gelaender(b, x, y, z, w, h, farbe = FARBE.sims) {
  const { F, lod } = b;
  F.box(x, y, z, w, h * 0.16, 0.3, farbe, { bottom: true });
  F.box(x, y + h * 0.84, z, w, h * 0.16, 0.34, farbe, { bottom: true });
  const n = Math.max(2, Math.round(w / (lod ? 0.9 : 0.44)));
  for (let i = 0; i < n; i++) {
    const p = x - w / 2 + ((i + 0.5) * w) / n;
    if (lod) F.box(p, y + h * 0.16, z, 0.32, h * 0.68, 0.1, farbe, { skip: 'tblr' });
    else { F.frust(p, y + h * 0.16, z, 0.15, 0.15, 0.27, 0.27, h * 0.3, farbe, { skip: 'tb' }); F.frust(p, y + h * 0.46, z, 0.27, 0.27, 0.13, 0.13, h * 0.38, farbe, { skip: 'tb' }); }
  }
}
/** Flacher Pfeiler mit Fuß und geschmücktem Kopf. */
function pilaster(b, x, w, y0, y1, farbe, kopf = 1.5) {
  const { F, lod } = b;
  const { kapitell, sims } = FARBE;
  F.box(x, y0, 0.08, w, y1 - y0 - kopf, 0.2, farbe, { skip: 'kbt', unten: true });
  F.box(x, y0, 0.12, w + 0.26, 0.42, 0.34, sims, { skip: 'k', bottom: true });
  if (lod) return void F.frust(x, y1 - kopf, 0.14, w, 0.32, w + 0.45, 0.6, kopf, kapitell, { skip: 'kt', bottom: true });
  // zwei Blattreihen, darüber eingerollte Ecken und die Platte
  F.box(x, y1 - kopf - 0.12, 0.13, w + 0.12, 0.14, 0.32, sims, { skip: 'k', bottom: true });
  F.frust(x, y1 - kopf, 0.13, w, 0.32, w + 0.24, 0.5, kopf * 0.42, kapitell, { skip: 'k', bottom: true });
  F.frust(x, y1 - kopf * 0.6, 0.13, w - 0.05, 0.32, w + 0.3, 0.56, kopf * 0.42, kapitell, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.ball(x + s * (w / 2 - 0.02), y1 - 0.42, 0.36, 0.24, kapitell, { ws: 6, hs: 4 });
  F.box(x, y1 - 0.2, 0.16, w + 0.36, 0.2, 0.62, sims, { skip: 'k', bottom: true });
}
/** Sockel unter einem Pfeilerfeld der Breite w. */
function sockel(b, x, w, farbe) {
  const { F } = b;
  F.box(x, -0.5, 0.1, w, 5.45, 0.5, farbe, { skip: 'kbt' });
  F.box(x, 4.85, 0.14, w + 0.16, 0.36, 0.64, FARBE.sims, { skip: 'k', bottom: true });
}
/** Portal: Bogen aus Stein, darin zwei Türflügel aus Holz und oben ein dunkles Bogenfenster. h Scheitel der Öffnung, w ihre Breite. */
function portal(b, w, h) {
  const { F, lod } = b;
  const { hell, scheibe, sprosse, tuer, fuellung, sims } = FARBE;
  const n = lod ? 6 : 12;
  const auf = h - w / 2 - 0.35; // Kämpfer
  F.extrude(lod ? arch(0, w + 0.9, 0, h + 0.45, n) : bogenband(0, w + 0.9, 0, h + 0.45, w, h, n), 0, lod ? 0.06 : 0.36, hell, lod ? FLACH : { caps: 'f' });
  F.extrude(arch(0, w, auf + 0.25, h - auf - 0.25, n), 0.07, 0.085, scheibe, FLACH);
  F.rect(0, 0, 0.09, w, auf, tuer);
  F.box(0, auf, 0.14, w, 0.28, 0.26, lod ? fuellung : tuer, { skip: 'k', bottom: true });
  F.rect(0, 0, 0.1, 0.06, auf, FARBE.tief);
  if (lod) return;
  F.extrude(bogenband(0, w + 1.3, h - w * 0.62, w * 0.62 + 0.72, w + 0.6, w * 0.62 + 0.36, 12), 0, 0.46, sims, { caps: 'f', bottom: true });
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.25, 0.3], [0.34, 0.6], [0.65, 0.95]].map(([p, q]) => [p === 0.25 ? 0.25 : p * auf, q * auf])) F.box(s * w * 0.25, y0, 0.11, w * 0.34, y1 - y0, 0.08, fuellung, { skip: 'k', bottom: true });
  for (const a of [-0.5, 0, 0.5]) b.xf([0, auf + 0.25, 0.095], [0, 0, -a * 1.5], 1, () => F.rect(0, 0, 0, 0.05, w * 0.46, sprosse));
}

// ---- Die gewölbte Front --------------------------------------------------------------------------------------------------------------------------
function front(b) {
  const { F, lod } = b;
  const { wand, turmwand, hell, pfeiler, sims, wappen, weiss, gold } = FARBE;
  // die Wände: ein Körper über dem ganzen Grundriss, die Türme etwas dunkler
  const n = UMRISS.length;
  const mitte = UMRISS.map(([x], i) => Math.abs(x) < 13.1 && Math.abs(UMRISS[(i + 1) % n][0]) < 13.3);
  UMRISS.forEach(([x, z], i) => { const [p, q] = UMRISS[(i + 1) % n]; F.quad([p, -0.5, q], [x, -0.5, z], [x, 23.3, z], [p, 23.3, q], mitte[i] ? wand : turmwand); });
  // das große Gesims folgt jedem Vor- und Rücksprung
  const ring = e => grow(UMRISS, e);
  prism(F, ring(0.14), 20.8, 21.2, sims, { bottom: true, top: false }); if (!lod) prism(F, ring(0.24), 21.15, 21.4, sims, { bottom: true });
  loft(F, lod ? [[ring(0.1), 23.1], [ring(0.85), 23.95], [ring(0.9), SIMS]] : [[ring(0.12), 23.05], [ring(0.3), 23.3], [ring(0.34), 23.5], [ring(0.78), 23.8], [ring(0.88), 24], [ring(0.88), SIMS]], sims, { bottom: true });
  // Mitte: Portal, Wappen, Balkon und zwei große Fenster
  b.at(0, 0, HALB[0][1], 0, () => {
    portal(b, 3.1, 7.2);
    fenster(b, 0, 10.6, 3, 4.5);
    fenster(b, 0, 17, 3, 3.9);
    F.box(0, 9, 0.62, 4.5, 0.32, 1.3, sims, { bottom: true });
    for (const s of [-1, 1]) F.frust(s * 1.75, 8.1, 0.3, 0.3, 0.3, 0.42, 0.9, 0.92, sims, { skip: 'k', bottom: true });
    gelaender(b, 0, 9.32, 1.06, 4.3, 1.35);
    for (const s of [-1, 1]) F.box(s * 2.05, 9.32, 0.55, 0.3, 1.35, 1.1, sims, { skip: 'b' });
    // das Wappen mit der weißen Mitra
    F.extrude([[-0.5, 7.55], [0, 7.2], [0.5, 7.55], [0.92, 8.1], [0.8, 8.6], [0.98, 9.05], [-0.98, 9.05], [-0.8, 8.6], [-0.92, 8.1]].map(([x, y]) => [x, y + 0.1]), 0.3, 0.62, wappen, { caps: 'f', bottom: true });
    F.extrude(circle(1, lod ? 8 : 14).map(([x, y]) => [x * 0.5, 8.32 + y * 0.66]), 0.62, 0.66, pfeiler, { caps: 'f' });
    F.extrude([[-0.3, 9], [0.3, 9], [0.36, 9.3], [0, 9.8], [-0.36, 9.3]], 1.25, 1.4, weiss, { caps: 'fb', bottom: true });
    if (!lod) for (const [x, y] of [[-0.18, 8.55], [0.18, 8.55], [-0.18, 8.1], [0.18, 8.1]]) F.rect(x, y - 0.16, 0.67, 0.26, 0.34, x * (y - 8.3) > 0 ? gold : wappen);
  });
  for (const s of [-1, 1]) {
    // zwei Pfeiler nebeneinander
    feld(b, 1, s, l => { sockel(b, 0, l, wand); pilaster(b, 0, 1.94, 5.2, 20.8, hell, 1.6); }); feld(b, 2, s, l => { sockel(b, 0, l, wand); pilaster(b, 0, 1.94, 5.2, 20.8, hell, 1.6); });
    // schräges Feld
    feld(b, 4, s, () => { b.at(s * -0.1, 0, 0, 0, () => { portal(b, 1.9, 6.6); fenster(b, 0, 9.4, 1.9, 5.2, { rand: 0.3, brett: 1 }); fenster(b, 0, 16.7, 1.9, 4, { rand: 0.3 }); }); });
    feld(b, 6, s, l => { sockel(b, 0, l, wand); pilaster(b, 0, 0.9, 5.2, 20.8, pfeiler, 1.6); });
    // zurückliegendes Feld neben dem Turm
    feld(b, 8, s, () => b.at(s * -0.35, 0, 0, 0, () => { portal(b, 1.75, 5.8); fenster(b, 0, 8.8, 1.8, 5.2, { rand: 0.3, brett: 1 }); fenster(b, 0, 16, 1.8, 3.8, { rand: 0.3 }); }));
  }
}

// ---- Die Türme -----------------------------------------------------------------------------------------------------------------------------------
/** Unterer Teil eines Turms auf einer Seite: zwei Pfeiler, dazwischen zurückgesetzt zwei Fenster. t Abstand der Pfeiler von der Mitte. */
function turmfuss(b, t, zurueck, nische) {
  const { F, lod } = b;
  const { turmwand, pfeiler, nische: grund, rahmen, tief, wand } = FARBE;
  for (const s of [-1, 1]) { sockel(b, s * t, 2.95, turmwand); pilaster(b, s * t, 2, 5.2, 20.8, pfeiler, 1.6); }
  b.at(0, 0, -zurueck, 0, () => {
    fenster(b, 0, 8.8, 1.9, 5.2, { rand: 0.34, brett: 1 });
    fenster(b, 0, 16, 1.9, 3.9, { rand: 0.34 });
    for (const y of [6.7, 14.9]) if (!lod) F.box(0, y, 0.05, 2.9, 0.75, 0.12, wand, { skip: 'k', bottom: true });
    if (!nische) return;
    // eine flache Nische im Sockel, darin eine kleine Tür
    F.extrude(arch(0, 2.6, 0, 5.9, lod ? 5 : 10), 0, 0.1, rahmen, { caps: 'f' });
    F.extrude(arch(0, 2, 0, 5.5, lod ? 5 : 10), 0.1, 0.115, grund, FLACH);
    F.rect(-0.3, 0, 0.13, 0.95, 2.3, tief);
  });
}
/** Glockengeschoss auf einer Seite, h halbe Breite: Uhr, darüber die offene Lamellenöffnung. */
function glocke(b, h, uhr) {
  const { F, lod } = b;
  const { turmwand, pfeiler, sims, tief, lamelle, rahmen, gold } = FARBE;
  const [u, o] = [SIMS, 39.6];
  F.quad([-h, u, 0], [h, u, 0], [h, o, 0], [-h, o, 0], turmwand);
  for (const s of [-1, 1]) {
    F.box(s * (h - 1.35), u, 0.12, 2.5, 5.1, 0.4, turmwand, { skip: 'kbt' });
    pilaster(b, s * (h - 1.3), 1.7, 30, 38.1, pfeiler, 1.45);
    F.box(s * (h - 1.35), 29.4, 0.16, 2.7, 0.55, 0.6, sims, { skip: 'k', bottom: true });
    F.box(s * (h - 1.35), 26.2, 0.14, 2.62, 0.3, 0.5, sims, { skip: 'k', bottom: true });
  }
  // die Öffnung mit schrägen Brettern
  const n = lod ? 5 : 10;
  if (!lod) F.extrude(arch(0, 3.5, 30.1, 6.1, n), 0, 0.3, rahmen, { caps: 'f', bottom: true, holes: [arch(0, 2.8, 30.4, 5.4, n)] });
  F.extrude(arch(0, 2.8, 30.4, 5.4, n), 0.02, 0.035, tief, FLACH);
  for (let i = 0; i < 4; i++) F.quad([-1.4, 30.75 + i, 0.24], [1.4, 30.75 + i, 0.24], [1.4, 31.25 + i, 0.06], [-1.4, 31.25 + i, 0.06], lamelle);
  // darüber eine runde Scheibe mit Zierrat
  F.extrude(kreis(0, 37.1, 0.62, lod ? 6 : 10), 0, 0.24, FARBE.kapitell, { caps: 'f' });
  if (!lod) F.extrude(kreis(0, 37.1, 0.34, 6), 0.24, 0.28, gold, { caps: 'f' });
  if (uhr) {
    const [y, r] = [28.3, 1.65];
    F.extrude(kreis(0, y, r, lod ? 10 : 20), 0, 0.2, FARBE.kapitell, { caps: 'f' });
    if (!lod) F.extrude(bogenband(0, 4.1, 28.2, 2.1, 3.5, 1.8, 12), 0, 0.42, sims, { caps: 'f', bottom: true });
    for (let i = 0; i < 12; i++) if (!lod || i % 3 === 0) b.xf([0, y, 0.21], [0, 0, (i * Math.PI) / 6], 1, () => F.rect(0, r * 0.66, 0, 0.17, r * 0.27, gold));
    for (const [a, l] of [[2.1, 0.75], [-0.3, 1.1]]) b.xf([0, y, 0.23], [0, 0, a], 1, () => F.rect(0, -0.25, 0, 0.15, l + 0.25, gold));
    gelaender(b, 0, 25, 0.28, 2 * h - 5, 1.15);
  }
}
function turm(b, s) {
  const { F, lod } = b;
  const { turmwand: stein, sims, gruen, gruentief } = FARBE;
  const [x, z] = [17.65 * s, -11.7];
  // unten vorn und außen
  b.at(x, 0, -6.7, 0, () => turmfuss(b, 3, 0.6, true));
  b.at(s * 22.1, 0, z, (s * Math.PI) / 2, () => turmfuss(b, 3.4, 0.6, false));
  // oben auf allen vier Seiten
  const [hx, hz] = [4.2, 4.65];
  b.at(x, 0, z, 0, () => {
    b.at(0, 0, hz, 0, () => glocke(b, hx, true));
    b.at(hx, 0, 0, Math.PI / 2, () => glocke(b, hz, s > 0));
    b.at(-hx, 0, 0, -Math.PI / 2, () => glocke(b, hz, s < 0));
    F.quad([hx, SIMS, -hz], [-hx, SIMS, -hz], [-hx, 39.6, -hz], [hx, 39.6, -hz], stein);
    // Gesims, darüber ein niedriges Geschoss mit einem runden Giebel in der Mitte
    const platte = e => chamfer(2 * (hx + e), 2 * (hz + e), 0.5);
    loft(F, [[platte(0.12), 38.1], [platte(0.2), 38.75], [platte(0.75), 39.2], [platte(0.8), 39.6]], sims, { bottom: true });
    prism(F, platte(0), 39.6, 41.1, stein, { top: false });
    b.dach(() => loft(F, [[platte(0.25), 41], [platte(0.25), 41.25]], gruentief, { bottom: true }));
    for (let i = 0; i < 4; i++) b.xf([0, 0, 0], [0, (i * Math.PI) / 2, 0], 1, () => b.at(0, 0, i % 2 ? hx : hz, 0, () => F.extrude([[-1.5, 39.6], [1.5, 39.6], [1.2, 40.5], [0.6, 40.95], [0, 41.1], [-0.6, 40.95], [-1.2, 40.5]], 0, 0.3, sims, { caps: 'f' })));
    // die grüne Haube: unten breit geschwungen, dann ein schmaler Hals, darüber die kleine Haube und die Spitze
    const profil = [[3.95, 41.2], [3.8, 41.7], [3.3, 42.5], [2.4, 43.4], [1.95, 44.1], [1.5, 44.9], [1.3, 46]];
    const tief = hz / hx;
    const vier = (r, c) => chamfer(2 * r, 2 * r * (r > 2 ? 1 + (tief - 1) * ((r - 2) / 1.95) : 1), r * c);
    b.dach(() => {
      loft(F, (lod ? profil.filter((_, i) => i % 2 === 0) : profil).map(([r, y]) => [vier(r, 0.34), y]), gruen, { top: false });
      loft(F, [[vier(1.3, 0.34), 45.9], [vier(1.75, 0.34), 46.15], [vier(1.75, 0.34), 46.4]], gruentief, { bottom: true, top: false });
      loft(F, [[vier(1.75, 0.34), 46.4], [vier(1.55, 0.4), 47.1], [vier(0.95, 0.5), 47.8], [vier(0.5, 0.5), 48.6], [vier(0.34, 0.5), 49.9]], gruen, { top: true });
      if (!lod) F.ball(0, 49.4, 0, 0.55, gruentief, { ws: 7, hs: 4 });
      F.ball(0, 50.4, 0, 0.46, gruentief, { ws: 7, hs: 5 });
      F.cyl(0, 50.6, 0, 0.11, 0.08, 3.2, gruentief, { seg: 4 });
      F.box(0, 52.4, 0, 1.7, 0.16, 0.16, gruentief, { bottom: true });
    });
  });
}

// ---- Der Giebel -----------------------------------------------------------------------------------------------------------------------------------
function giebel(b) {
  const { F, lod } = b;
  const { wand, pfeiler, sims, nische, figur: stein, gold, hell } = FARBE;
  const zm = -2.1; // die Mitte steht hinter der Wölbung
  const [u, o] = [SIMS, 32.5];
  const n = lod ? 6 : 12;
  // Mittelfeld mit der großen Nische
  b.at(0, 0, zm, 0, () => {
    const oben = [[2.35, o], [1.7, 32.8], [0.9, 33.6], [0, 33.9], [-0.9, 33.6], [-1.7, 32.8], [-2.35, o]];
    F.extrude([[-2.35, u], [2.35, u], ...oben], -1.4, 0, wand, { caps: 'fb' });
    F.extrude([...oben.toReversed().map(([x, y]) => [x * 1.06, y]), ...oben.map(([x, y]) => [x * 1.06, y + 0.75])], -1.5, 0.6, sims, { caps: 'fb', bottom: true });
    for (const s of [-1, 1]) F.box(s * 1.85, 27.4, 0.08, 0.85, 4.9, 0.36, pfeiler, { skip: 'kbt' });
    F.box(0, u, 0.12, 4.9, 1.4, 0.5, pfeiler, { skip: 'kbt' });
    F.box(0, 27.1, 0.16, 5, 0.32, 0.7, sims, { skip: 'k', bottom: true });
    F.extrude(arch(0, 2.5, 27.4, 4.7, n), 0, 0.2, hell, lod ? { caps: 'f' } : { caps: 'f', holes: [arch(0, 1.9, 27.4, 4.3, n)] });
    F.extrude(arch(0, 1.9, 27.4, 4.3, n), lod ? 0.21 : 0.02, lod ? 0.22 : 0.035, nische, FLACH);
    F.box(0, 27.4, 0.36, 1.1, 0.4, 0.6, sims, { skip: 'kb' });
    figur(b, 0, 27.8, 0.4, 3.1, stein);
    if (!lod) { F.box(0.42, 29.6, 0.6, 0.4, 0.75, 0.36, stein, { bottom: true }); F.ball(0.42, 30.5, 0.6, 0.18, stein, { ws: 5, hs: 4 }); } // das Kind auf dem Arm
    gelaender(b, 0, u + 0.05, 1.25, 3.4, 1.25);
  });
  for (const s of [-1, 1]) {
    const w = Math.atan2(1.3, 3.95) * s;
    // Seitenfeld: es dreht sich nach hinten und schwingt außen nach unten aus
    b.at(s * 2.35, 0, zm, w, () => {
      const p = pts => outward(pts.map(([x, y]) => [s * x, y]));
      F.extrude(p([[-0.02, u], [6.2, u], [5.75, 25.6], [5.2, 27.2], [4.75, 29], [4.45, 31], [4.3, o], [-0.02, o]]), -1.4, 0, wand, { caps: 'fb' });
      F.box(s * 2.2, o, -0.4, 4.9, 0.35, 1.9, sims, { bottom: true });
      F.box(s * 2.2, o + 0.35, -0.35, 5.3, 0.45, 2.3, sims, { bottom: true });
      F.box(s * 2.3, u, 0.12, 4.6, 1.4, 0.5, pfeiler, { skip: 'kbt' });
      F.box(s * 2.3, 25.8, 0.14, 4.7, 0.25, 0.6, sims, { skip: 'k', bottom: true });
      F.box(s * 3.75, 26.05, 0.06, 0.8, o - 26.05, 0.26, pfeiler, { skip: 'kbt' });
      F.extrude(arch(s * 2.1, 1.7, 26.7, 3.5, n), 0, 0.14, hell, { caps: 'f', bottom: true });
      F.extrude(arch(s * 2.1, 1.2, 26.85, 3.05, n), 0.15, 0.165, nische, FLACH);
      figur(b, s * 2.1, 26.9, 0.36, 2.3, stein);
      F.box(s * 2.1, 26.55, 0.3, 1.3, 0.35, 0.6, sims, { skip: 'k', bottom: true });
      // oben eine Volute, daneben sitzt ein Engel
      F.extrude(p([[0.1, 33.25], [2.3, 33.25], [1.7, 33.6], [1.2, 34.3], [0.95, 34.95], [0.55, 35.2], [0.15, 34.9], [0, 34.3]]), -1, 0.1, sims, { caps: 'fb' });
      if (!lod) F.extrude(kreis(s * 0.55, 34.6, 0.42, 10), 0.1, 0.24, pfeiler, { caps: 'f' });
      figur(b, s * 1.35, 33.9, -0.4, 2.3, stein, true);
    });
    // das Geländer schwingt vom Giebel zurück, an seinem Ende steht ein Bischof
    feld(b, 4, s, l => gelaender(b, 0, u, -0.1, l + 0.5, 1.3));
    feld(b, 8, s, l => gelaender(b, 0, u, 0.1, l - 0.3, 1.2));
    b.at(s * 9.1, 0, -4.7, s * 0.75, () => { F.box(0, u, 0, 1.15, 1.6, 1.15, sims, { skip: 'b' }); figur(b, 0, u + 1.6, 0, 3.1, stein); if (!lod) { F.frust(0, u + 4.55, 0, 0.5, 0.4, 0.12, 0.3, 0.75, stein); F.cyl(s * 0.72, u + 1.6, 0.2, 0.06, 0.06, 3.7, gold, { seg: 4 }); b.xf([s * 0.72, u + 5.5, 0.2], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.22, 0.06, gold, { seg: 8, tube: 4 })); } });
  }
  // ganz oben Wolken, zwei kleine Engel und das goldene Heilig-Blut-Reliquiar
  b.at(0, 0, zm - 0.5, 0, () => {
    F.frust(0, 34.55, 0, 3.5, 1.2, 2.2, 1, 0.7, stein, { skip: 'b' });
    for (const s of [-1, 1]) { F.ball(s * 1.3, 34.9, 0.2, 0.5, stein, { ws: 6, hs: 4 }); figur(b, s * 1.05, 35.1, 0.1, 1.4, stein, !lod); }
    F.box(0, 35.2, 0, 0.9, 0.5, 0.8, stein, { skip: 'b' });
    const kreuz = [[0.2, 0], [0.2, 0.5], [0.75, 0.42], [0.8, 1], [0.24, 0.94], [0.22, 1.3], [0.5, 1.28], [0.5, 1.7], [0.24, 1.7], [0.24, 2.2]];
    F.extrude([...kreuz, ...kreuz.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => [x, 35.7 + y]), -0.12, 0.12, gold, { caps: 'fb', bottom: true });
    if (!lod) F.extrude(kreis(0, 36.4, 0.3, 8), 0.12, 0.2, FARBE.wappen, { caps: 'f' });
  });
}

// ---- Die Kuppel und das Langhaus ------------------------------------------------------------------------------------------------------------------
function kuppel(b) {
  const { F, lod } = b;
  const { putz, sims, gruen, gruentief, rippe, rahmen, scheibe, gold, tief } = FARBE;
  const n = lod ? 16 : 32;
  const dreh = r => circle(r, n);
  b.at(0, 0, KUPPEL, 0, () => {
    prism(F, dreh(8.2), 19, 32.4, putz, { smooth: 0.7, top: false });
    loft(F, [[dreh(8.25), 31.6], [dreh(8.5), 32.2], [dreh(9), 33.1], [dreh(9.1), 33.8]], sims, { smooth: 0.7, bottom: true });
    for (let i = 0; i < 8; i++) b.xf([0, 0, 0], [0, ((i + 0.5) * Math.PI) / 4, 0], 1, () => b.at(0, 0, 8.2, 0, () => {
      F.extrude(arch(0, 2.7, 24.6, 5.6, lod ? 5 : 10), -0.3, 0.12, rahmen, { caps: 'f', bottom: true });
      F.extrude(arch(0, 1.9, 25, 4.8, lod ? 5 : 10), 0.13, 0.145, scheibe, FLACH);
      if (lod) return;
      F.extrude([[-1.9, 30.1], [-1, 30.35], [0, 30.8], [1, 30.35], [1.9, 30.1], [1.9, 30.5], [1, 30.8], [0, 31.3], [-1, 30.8], [-1.9, 30.5]], -0.4, 0.34, sims, { caps: 'f', bottom: true });
      for (const s of [-1, 1]) b.xf([0, 0, -8.2], [0, s * 0.3, 0], 1, () => { F.box(0, 21, 8.2, 0.75, 10.6, 0.3, rahmen, { skip: 'kbt' }); F.box(0, 30.9, 8.25, 1, 0.7, 0.5, sims, { skip: 'k', bottom: true }); });
    }));
    // die grüne Schale mit ihren Rippen
    const m = lod ? 4 : 8;
    const schale = Array.from({ length: m + 1 }, (_, i) => { const a = (i / m) * 1.34; return [8.85 * Math.cos(a), 33.8 + 9 * Math.sin(a)]; });
    b.dach(() => {
      loft(F, schale.map(([r, y]) => [dreh(r), y]), gruen, { smooth: 0.5 });
      if (lod) return;
      for (let i = 0; i < 8; i++) b.xf([0, 0, 0], [0, (i * Math.PI) / 4, 0], 1, () => { for (let k = 0; k < m; k++) { const [[r0, y0], [r1, y1]] = [schale[k], schale[k + 1]]; const w = r => 0.12 + r * 0.055; F.quad([-w(r0), y0, r0 + 0.14], [w(r0), y0, r0 + 0.14], [w(r1), y1 + 0.03, r1 + 0.13], [-w(r1), y1 + 0.03, r1 + 0.13], rippe); for (const s of [-1, 1]) F.quad(...(s > 0 ? [[w(r0), y0, r0 + 0.14], [w(r0), y0, r0 - 0.15], [w(r1), y1 - 0.1, r1 - 0.15], [w(r1), y1 + 0.03, r1 + 0.13]] : [[-w(r0), y0, r0 - 0.15], [-w(r0), y0, r0 + 0.14], [-w(r1), y1 + 0.03, r1 + 0.13], [-w(r1), y1 - 0.1, r1 - 0.15]]), rippe); } });
    });
    // die Laterne
    const k = lod ? 8 : 16;
    prism(F, circle(1.75, k), 42.3, 46.6, putz, { smooth: 0.7, top: false });
    loft(F, [[circle(1.8, k), 46.3], [circle(2.3, k), 46.9], [circle(2.3, k), 47.2]], sims, { smooth: 0.7, bottom: true });
    if (!lod) loft(F, [[circle(2.15, k), 42.4], [circle(2.15, k), 43]], sims, { smooth: 0.7 });
    for (let i = 0; i < 8; i++) b.xf([0, 0, 0], [0, ((i + 0.5) * Math.PI) / 4, 0], 1, () => { F.extrude(arch(0, 0.72, 43.3, 2.7, lod ? 3 : 6), 1.6, 1.79, tief, FLACH); });
    b.dach(() => {
      loft(F, [[circle(2.2, k), 47.2], [circle(1.75, k), 48.2], [circle(1.1, k), 48.7], [circle(0.95, k), 49.4], [circle(0.75, k), 50], [circle(0.2, k), 50.9]], gruentief, { smooth: 0.5 });
      F.ball(0, 51.1, 0, 0.42, gold, { ws: 7, hs: 5 });
    });
    F.cyl(0, 51.2, 0, 0.1, 0.08, 2.5, gold, { seg: 4 });
    for (const [y, w] of [[52.3, 1.4], [53, 0.9]]) F.box(0, y, 0, w, 0.16, 0.16, gold, { bottom: true });
  });
}
function langhaus(b) {
  const { F } = b;
  const { putz, ziegel, sims } = FARBE;
  const [w, v, h, t, f] = [13, -9, HINTEN, 19.4, 24.2];
  F.quad([w, -0.5, v], [w, -0.5, h], [w, t + 0.1, h], [w, t + 0.1, v], putz); F.quad([-w, -0.5, h], [-w, -0.5, v], [-w, t + 0.1, v], [-w, t + 0.1, h], putz);
  F.extrude([[-w, -0.5], [w, -0.5], [w, t], [0, f - 0.15], [-w, t]], h, h + 0.4, putz, { caps: 'b' });
  for (const s of [-1, 1]) F.box(s * (w + 0.12), t - 0.45, (v + h) / 2, 0.4, 0.4, v - h, sims, { bottom: true });
  b.dach(() => { for (const s of [-1, 1]) { const [p, q] = [[s * (w + 0.35), t], [0, f]]; F.quad(...(s > 0 ? [[p[0], p[1], v], [p[0], p[1], h], [q[0], q[1], h], [q[0], q[1], v]] : [[p[0], p[1], h], [p[0], p[1], v], [q[0], q[1], v], [q[0], q[1], h]]), ziegel); } });
}

/** Die ganze Basilika. */
function basilika(b) {
  const { F } = b;
  // zwei breite Stufen in einem Bogen um die Wölbung
  const halb = [[2.2, -0.1], [4.4, -0.45], [6.5, -1.3], [8.3, -3.1], [9.6, -5.2], [10.4, -8.2]];
  const bogen = outward([...halb.map(([x, z]) => [-x, z]).reverse(), ...halb]);
  for (const [e, y] of [[1.65, 0.26], [0.95, 0.5]]) prism(F, grow(bogen, e), 0, y, FARBE.stufe);
  b.at(0, 0.5, 0, 0, () => {
    front(b);
    for (const s of [-1, 1]) turm(b, s);
    giebel(b);
    langhaus(b);
    kuppel(b);
  });
}

export const basilikaWeingarten = quader(bauwerk(36.2, 18.6, 42, b => {
  for (const [l, r] of [[-18, -6], [6, 18]]) platzpflaster(b.F, l, r, 0, -5.2);
  b.xf([0, 0, 1.2], [0, 0, 0], S, () => basilika(b));
}), FARBE.turmwand, FARBE.hell, FARBE.pfeiler, FARBE.wand);

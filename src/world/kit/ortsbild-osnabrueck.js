// Osnabrück, das Rathaus am Markt hinter dem Brunnen: spätgotische Front mit den Figuren der Kaiser, Freitreppe, sechs Türmchen und steilem Walmdach,
// rechts daneben ein schmaler Verbindungsbau und die Stadtwaage mit ihrem Treppengiebel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, z = 0 ist die Front des Rathauses.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, platzpflaster, quader, sockelMitTor } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const S = 0.95;
const FARBE = {
  stein: mix(mix(STEIN.kalk, STEIN.gelbsand, 0.62), STEIN.bruch, 0.22), sims: mix(mix(STEIN.kalk, STEIN.sandstein, 0.3), STEIN.bruch, 0.16), band: mix(STEIN.bruch, HOLZ.schwarz, 0.3), treppe: mix(mix(STEIN.sandstein, FASSADE.lehm, 0.5), STEIN.bruch, 0.2),
  figur: mix(STEIN.bruch, HOLZ.schwarz, 0.4), baldachin: mix(STEIN.bruch, HOLZ.schwarz, 0.72), rahmen: mix(HOLZ.schwarz, HOLZ.teer, 0.35), glas: mix(P.ink, STEIN.schiefer, 0.4), tuer: mix(HOLZ.laerche, LACK.weinrot, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.35),
  schiefer: mix(mix(DECKE.schiefer, LACK.kornblume, 0.1), P.ink, 0.3), gaube: mix(DECKE.schieferhell, P.ink, 0.12), rinne: mix(DECKE.kupfer, DECKE.schiefer, 0.35), kupfer: DECKE.kupfer, kamin: mix(FASSADE.kalk, STEIN.gelbsand, 0.3), eisen: P.darkMetal,
  waage: mix(mix(STEIN.gelbsand, STEIN.sandstein, 0.5), STEIN.bruch, 0.12), kante: mix(STEIN.bruch, HOLZ.schwarz, 0.18), rotbraun: mix(LACK.weinrot, HOLZ.eiche, 0.45), weiss: FASSADE.frost, schwarz: mix(P.ink, HOLZ.schwarz, 0.4), ziegel: mix(DECKE.dunkelrot, DECKE.rot, 0.4),
  tor: mix(FASSADE.schiefer, P.ink, 0.35), leiste: mix(FASSADE.blech, FASSADE.weiss, 0.4), neubau: mix(STEIN.bruch, STEIN.gelbsand, 0.35), dachbraun: mix(DECKE.braun, P.ink, 0.46), wappen: mix(FASSADE.creme, STEIN.kalk, 0.3),
};
const FLACH = { caps: 'f', sides: false };
const [XR, XM, XW] = [-9.3, 8.1, 17.25]; // Mitte von Rathaus, Verbindungsbau und Stadtwaage
const [B, T, TRAUFE, FIRST] = [14.6, -17.2, 14.8, 30.3]; // Rathaus: halbe Breite, Rückwand, Traufe, First
const AXE = 0.65; // Portal, Türmchen und Karl der Große stehen etwas rechts der Mitte
const kreis = (x, y, r, n) => circle(r, n).map(([p, q]) => [x + p, y + q]);

// ---- Kleine Bauteile --------------------------------------------------------------------------------------------------------------------------
/** Fenster im Steingewände mit dunklem Kreuz: x Mitte, y Unterkante, w und h die Öffnung, sp Spalten, rh Reihen. */
function fenster(b, x, y, w, h, { sp = 2, rh = 2, rahmen = FARBE.rahmen, rand = 0.24, stein = FARBE.sims, glas = FARBE.glas, bank = true } = {}) {
  const { F, lod } = b;
  if (lod) { F.rect(x, y - rand, 0.04, w + 2 * rand, h + 2 * rand, stein); F.rect(x, y, 0.08, w, h, rahmen); F.rect(x, y + 0.12, 0.12, w - 0.24, h - 0.24, glas); return; }
  const [a, c] = [w / 2 + rand, w / 2];
  F.extrude([[x - a, y - rand], [x + a, y - rand], [x + a, y + h + rand], [x - a, y + h + rand]], 0, 0.12, stein, { caps: 'f', bottom: true, holes: [[[x - c, y], [x + c, y], [x + c, y + h], [x - c, y + h]]] });
  if (bank) F.box(x, y - rand - 0.05, 0.1, w + 2 * rand, 0.16, 0.24, stein, { skip: 'k', bottom: true });
  F.rect(x, y, 0.03, w, h, rahmen);
  const [q, v] = [w / sp, h / rh];
  for (let i = 0; i < sp; i++) for (let k = 0; k < rh; k++) F.rect(x - c + (i + 0.5) * q, y + k * v + 0.05, 0.05, q - 0.11, v - 0.1, glas);
}
/** Kaiser aus dunklem Stein auf seiner Konsole, darüber der Baldachin mit Zinnen. y Fußpunkt, h Höhe der Figur, luft Abstand bis zum Baldachin, schwert: Er hält ein Schwert. */
function kaiser(b, x, y, h, luft = 0.25, schwert = false) {
  const { F, lod } = b;
  const { figur, baldachin, sims } = FARBE;
  const z = 0.42;
  const k = y + h + luft;
  F.frust(x, y - 0.75, z - 0.12, 0.22, 0.3, 0.84, 0.72, 0.75, lod ? baldachin : sims, { skip: 'k', bottom: true });
  if (lod) { F.frust(x, y, z, h * 0.36, 0.5, h * 0.24, 0.4, h, figur, { skip: 'kb' }); F.box(x, k, z - 0.04, 0.72, 0.8, 0.66, baldachin, { skip: 'k', bottom: true }); return; }
  // Umhang, Gewand, Brust, Kopf mit Krone, die Arme angewinkelt vor dem Leib
  F.frust(x, y, z - 0.16, h * 0.37, 0.24, h * 0.31, 0.24, h * 0.8, figur, { skip: 'kb' });
  F.frust(x, y, z + 0.02, h * 0.27, 0.5, h * 0.19, 0.4, h * 0.54, figur, { skip: 'kb' });
  F.frust(x, y + h * 0.53, z + 0.02, h * 0.18, 0.36, h * 0.27, 0.4, h * 0.25, figur, { skip: 'b', bottom: true });
  F.ball(x, y + h * 0.86, z + 0.05, h * 0.078, figur, { seg: 7 });
  F.frust(x, y + h * 0.9, z + 0.05, h * 0.11, h * 0.11, h * 0.135, h * 0.135, h * 0.085, figur, { skip: 'b', bottom: true });
  for (const s of [-1, 1]) {
    const elle = [x + s * h * 0.18, y + h * 0.57, z + 0.14];
    F.rod([x + s * h * 0.14, y + h * 0.75, z + 0.04], elle, h * 0.043, figur, { seg: 5 });
    F.rod(elle, [x + s * h * 0.05, y + h * (0.55 + s * 0.05), z + 0.36], h * 0.036, figur, { seg: 5 });
  }
  if (schwert) { F.rod([x - h * 0.2, y + h * 0.02, z + 0.24], [x - h * 0.1, y + h * 0.6, z + 0.34], h * 0.018, figur, { seg: 4 }); F.box(x - h * 0.11, y + h * 0.5, z + 0.32, h * 0.12, h * 0.025, 0.07, figur, { bottom: true }); }
  F.frust(x, k, z - 0.04, 0.86, 0.76, 0.6, 0.6, 0.36, baldachin, { skip: 'k', bottom: true });
  F.box(x, k + 0.34, z - 0.06, 0.52, 0.4, 0.56, baldachin, { skip: 'kbt' });
  F.box(x, k + 0.72, z - 0.04, 0.7, 0.24, 0.66, baldachin, { skip: 'k', bottom: true });
}
/** Rundes Türmchen auf einer Konsole, mit Schießscharte und spitzem Schieferhelm. tief: wie weit die Konsole hinabreicht. */
function tuermchen(b, x, z, tief, vorn = true) {
  const { F, lod } = b;
  const { stein, sims, schiefer, kupfer } = FARBE;
  const seg = lod ? 6 : 10;
  F.lathe(x, 14.75 - tief, z, [[0.3, 0], [0.72, tief * 0.86], [0.92, tief * 0.92], [0.92, tief]], sims, { seg, bottom: true });
  F.cyl(x, 14.7, z, 0.76, 0.76, 3.15, stein, { seg });
  F.lathe(x, 17.7, z, [[0.76, 0], [0.92, 0.18], [0.92, 0.32]], sims, { seg, bottom: true });
  b.dach(() => F.lathe(x, 17.95, z, [[1.08, 0], [0.8, 0.5], [0.42, 1.95], [0.06, 3.5]], schiefer, { seg, bottom: true }));
  F.cyl(x, 21.35, z, 0.08, 0.03, 1, kupfer, { seg: 4 });
  if (lod || !vorn) return;
  F.ball(x, 22.2, z, 0.14, kupfer, { seg: 6 });
  F.rect(x, 16.2, z + 0.78, 0.13, 0.75, FARBE.tief); F.rect(x, 16.42, z + 0.79, 0.3, 0.3, FARBE.tief);
}

// ---- Das Rathaus ------------------------------------------------------------------------------------------------------------------------------
const UEBER = 0.4; // Dachüberstand
const STEIL = (FIRST - TRAUFE) / (-T / 2 + UEBER);
const dachZ = y => UEBER - (y - TRAUFE) / STEIL;
/** Dachgaube mit Giebel, y Unterkante, zf die Ebene ihrer Front. */
function gaube(b, x, y, w, h) {
  const { F, lod } = b;
  const { gaube: wand, schiefer, weiss, glas } = FARBE;
  const zf = dachZ(y);
  const [o, g] = [y + h, y + h + w * 0.72];
  F.extrude([[x - w / 2, y], [x + w / 2, y], [x + w / 2, o], [x, g], [x - w / 2, o]], zf - 0.1, zf, wand, FLACH);
  for (const s of [-1, 1]) {
    const p = [[x + (s * w) / 2, y, zf], [x + (s * w) / 2, o, dachZ(o)], [x + (s * w) / 2, o, zf]];
    F.tri(...(s > 0 ? p : p.toReversed()), wand);
    b.dach(() => {
      const q = [[x + s * (w / 2 + 0.09), o - 0.1, zf + 0.06], [x + s * (w / 2 + 0.09), o - 0.1, dachZ(o - 0.1)], [x, g + 0.04, dachZ(g + 0.04)], [x, g + 0.04, zf + 0.06]];
      F.quad(...(s > 0 ? q : q.toReversed()), schiefer);
    });
  }
  F.rect(x, y + 0.12, zf + 0.03, w * 0.68, h - 0.12, lod ? glas : weiss);
  if (!lod) for (const s of [-1, 1]) F.rect(x + s * w * 0.165, y + 0.2, zf + 0.05, w * 0.26, h - 0.28, glas);
}
/** Fenster mit Maßwerk darüber, wie es links und rechts im Erdgeschoss sitzt. */
function masswerk(b, x, bogen) {
  const { F, lod } = b;
  const { sims, tief } = FARBE;
  fenster(b, x, 0.75, 1.55, 1.45, { rh: 1, bank: false });
  F.extrude(bogen ? arch(x, 1.75, 2.5, 1.05, lod ? 4 : 8) : [[x - 0.87, 2.5], [x + 0.87, 2.5], [x + 0.87, 3.45], [x - 0.87, 3.45]], 0, 0.06, sims, { caps: 'f' });
  if (!lod) for (const i of [-1.5, -0.5, 0.5, 1.5]) F.extrude(arch(x + i * 0.4, 0.3, 2.58, Math.abs(i) > 1 ? 0.5 : 0.7, 4), 0.06, 0.075, tief, FLACH);
}
function rathaus(b) {
  const { F, lod } = b;
  const { stein, sims, band, schiefer, rinne, kamin, eisen, kupfer, tief, tuer } = FARBE;
  const mz = T / 2;
  F.box(0, 0, mz, 2 * B, TRAUFE - 0.06, -T, stein, { skip: 'bt' });
  b.at(0, 0, mz, 0, () => sockelMitTor(F, 2 * B, -T, 0.62, 0.15, sims, [[0, 8.4, 0.75]]));
  for (const y of [4.4, 10.05]) F.box(0, y, mz, 2 * B + 0.26, 0.17, -T + 0.26, y < 9 ? band : mix(band, sims, 0.25), { bottom: true });
  F.box(0, 14.15, mz, 2 * B + 0.24, 0.3, -T + 0.24, sims, { bottom: true });
  F.box(0, 14.42, mz, 2 * B + 0.6, 0.3, -T + 0.6, sims, { bottom: true });
  // das steile Walmdach
  const [e, z0, z1, k] = [B + UEBER, UEBER, T - UEBER, 10.2];
  b.dach(() => {
    F.quad([-e, TRAUFE, z0], [e, TRAUFE, z0], [k, FIRST, mz], [-k, FIRST, mz], schiefer);
    F.quad([e, TRAUFE, z1], [-e, TRAUFE, z1], [-k, FIRST, mz], [k, FIRST, mz], schiefer);
    F.tri([e, TRAUFE, z0], [e, TRAUFE, z1], [k, FIRST, mz], schiefer);
    F.tri([-e, TRAUFE, z1], [-e, TRAUFE, z0], [-k, FIRST, mz], schiefer);
    for (const s of [-1, 1]) F.box(0, TRAUFE - 0.13, s > 0 ? z0 + 0.04 : z1 - 0.04, 2 * e + 0.2, 0.17, 0.2, eisen, { bottom: true });
    for (const s of [-1, 1]) F.box(s * (e + 0.04), TRAUFE - 0.125, mz, 0.2, 0.17, z0 - z1 + 0.1, eisen, { bottom: true });
    for (const x of [-10.8, -7.3, -3.65, 4.2, 7.65, 10.6]) gaube(b, x, 15.6, 1.35, 1.5);
    for (const x of [-4.9, 5.5]) gaube(b, x, 21.2, 1.15, 1.1);
  });
  F.box(-0.6, FIRST - 1.6, mz + 0.5, 1.15, 4.3, 0.9, kamin, { skip: 'b' });
  b.dach(() => F.box(-0.6, FIRST + 2.65, mz + 0.5, 1.4, 0.45, 1.1, schiefer, { bottom: true }));
  for (const s of [-1, 1]) {
    F.cyl(s * k, FIRST - 0.2, mz, 0.1, 0.05, 2.6, kupfer, { seg: 4 });
    if (!lod) { F.ball(s * k, FIRST + 0.5, mz, 0.2, kupfer, { seg: 6 }); F.box(s * k + 0.45, FIRST + 1.9, mz, 0.9, 0.32, 0.05, kupfer, { bottom: true }); }
    // die Türmchen an den Ecken und die Fallrohre
    tuermchen(b, s * (B + 0.05), 0.05, 1.3); tuermchen(b, s * (B + 0.05), T - 0.05, 1.3, false);
    if (!lod) F.rod([s * (B - 0.12), 0.4, 0.28], [s * (B - 0.12), 13.9, 0.28], 0.09, rinne, { seg: 4 });
  }
  tuermchen(b, AXE, 0.1, 2.3); tuermchen(b, 0, T - 0.05, 1.3, false);
  // die Fenster: oben sechs, im Hauptgeschoss sechs, dazwischen die Kaiser
  for (const x of [-11.35, -7.5, -3.7, 4.45, 8, 11.35]) { fenster(b, x, 10.75, 1.5, 2.85); fenster(b, x, 4.62, 1.5, 2.95, { bank: false }); }
  for (const x of [-13.55, -9.45, -5.6, -1.9, 3.15, 6.25, 9.7, 13.45]) kaiser(b, x, 5.55, 2.25, 0.25, x < -9);
  kaiser(b, AXE, 8.15, 2.75, 0.3, true);
  if (!lod) F.ball(AXE + 0.32, 9.95, 0.84, 0.13, FARBE.figur, { seg: 6 }); // Karl der Große trägt den Reichsapfel
  // das Portal
  const n = lod ? 4 : 9;
  const y = 2.6;
  F.extrude(arch(AXE, 3.6, y, 4.35, n, true), 0, 0.2, sims, { caps: 'f' });
  if (!lod) { F.extrude(arch(AXE, 3.05, y, 3.95, n, true), 0.2, 0.215, band, FLACH); F.extrude(arch(AXE, 2.75, y, 3.75, n, true), 0.2, 0.23, sims, FLACH); }
  F.extrude(arch(AXE, 2.35, y, 3.45, n, true), 0.2, 0.245, tief, FLACH);
  F.extrude(arch(AXE, 2.05, y, 3.2, n, true), 0.2, 0.26, tuer, FLACH);
  if (!lod) {
    for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) F.rect(AXE + x, y, 0.28, 0.05, 2.1, tief);
    F.rect(AXE, y + 2.05, 0.28, 1.9, 0.08, tief);
    for (const s of [-1, 1]) F.extrude(kreis(AXE + s * 0.36, y + 2.42, 0.2, 6), 0.26, 0.28, tief, FLACH);
    // die Laterne unter Karl dem Großen
    F.box(AXE, 6.75, 0.62, 0.36, 0.5, 0.36, mix(FASSADE.creme, eisen, 0.35), { bottom: true }); F.frust(AXE, 7.25, 0.62, 0.46, 0.46, 0.1, 0.1, 0.3, eisen, { bottom: true });
  }
  // das Erdgeschoss
  masswerk(b, -11.4, true); masswerk(b, 11.6, false);
  F.rect(-6.85, 0.75, 0.03, 3.7, 1.75, tief);
  for (const x of lod ? [-8.75, -4.95] : [-8.75, -7.8, -6.85, -5.9, -4.95]) {
    F.box(x, 0.75, 0.1, 0.18, 1.75, 0.2, sims, { skip: 'kb' });
    if (!lod) F.box(x, 2.85, 0.14, 0.2, 0.34, 0.24, band, { skip: 'k', bottom: true });
  }
  F.box(-6.85, 2.45, 0.1, 4.2, 0.38, 0.26, sims, { skip: 'k', bottom: true });
  F.box(-6.85, 0.6, 0.1, 4.2, 0.17, 0.3, sims, { skip: 'k', bottom: true });
  F.extrude(arch(8.4, 1.5, 0, 2.75, lod ? 3 : 6, true), 0, 0.1, sims, { caps: 'f' });
  F.extrude(arch(8.4, 1.1, 0, 2.45, lod ? 3 : 6, true), 0.1, 0.12, tief, FLACH);
  // die linke Seite
  b.at(-B, 0, 0, -Math.PI / 2, () => {
    for (const x of [3.6, 8.2, 12.8]) { fenster(b, x + T, 10.75, 1.5, 2.85); fenster(b, x + T, 4.62, 1.5, 2.95, { bank: false }); }
    for (const [x, w, h] of [[-4.4, 1.7, 3], [-9, 1.5, 2.9], [-13.4, 1.2, 2.3]]) { F.extrude(arch(x, w + 0.5, 0, h + 0.35, lod ? 3 : 6, true), 0, 0.17, sims, { caps: 'f' }); F.extrude(arch(x, w, 0.1, h - 0.1, lod ? 3 : 6, true), 0.17, 0.19, tief, FLACH); }
  });
}

// ---- Die Freitreppe ---------------------------------------------------------------------------------------------------------------------------
const TIEFE = 2.05; // so weit steht sie vor der Wand
// Unterkante der Brüstung über dem Abstand von der Mitte: Podest, Lauf, kleines Podest, Lauf
const LAUF = [[1.9, 2.55], [4, 1.5], [5.1, 1.5], [6.9, 0.3]];
function freitreppe(b) {
  const { F, lod } = b;
  const { treppe, sims, tief, band } = FARBE;
  const x0 = AXE + 0.1;
  const oben = 1.12;
  // die Wand unter den Läufen und das Podest
  F.extrude([...LAUF.toReversed().map(([u, y]) => [x0 - u, y + 0.02]), ...LAUF.map(([u, y]) => [x0 + u, y + 0.02]), [x0 + 6.9, 0], [x0 - 6.9, 0]].reverse(), 0, TIEFE, treppe, { caps: 'f', sides: false });
  F.box(x0, 2.4, TIEFE / 2, 3.8, 0.2, TIEFE - 0.12, sims, { skip: 'kbf' });
  for (const s of [-1, 1]) {
    // Stufen
    const lauf = (ua, ya, ue, ye, n) => { for (let i = 0; i < n; i++) { const q = (ue - ua) / n; F.box(x0 + s * (ua + (i + 0.5) * q), 0, TIEFE / 2 - 0.05, q, ya - ((i + 1) * (ya - ye)) / (n + 1), TIEFE - 0.16, sims, { skip: 'kb' }); } };
    lauf(1.9, 2.6, 4, 1.55, lod ? 2 : 6); lauf(4, 1.55, 5.1, 1.45, 1); lauf(5.1, 1.55, 6.9, 0, lod ? 3 : 8);
    // die Brüstung mit ihrem Maßwerk
    for (let i = 0; i < LAUF.length - 1; i++) {
      const [[ua, ya], [ue, ye]] = [LAUF[i], LAUF[i + 1]];
      const p = (u, t) => [x0 + s * u, ya + ((ye - ya) * (u - ua)) / (ue - ua) + t];
      F.extrude(outward([p(ua, 0), p(ue, 0), p(ue, oben), p(ua, oben)]), TIEFE - 0.1, TIEFE + 0.1, sims, { caps: 'fb', bottom: true });
      if (lod) continue;
      for (const [t, h] of [[-0.06, 0.2], [oben - 0.06, 0.17]]) F.extrude(outward([p(ua, t), p(ue, t), p(ue, t + h), p(ua, t + h)]), TIEFE - 0.16, TIEFE + 0.18, sims, { caps: 'fb', bottom: true });
      // Fischblasen: Tropfen, die sich um die Mitte jedes Feldes drehen
      const n = Math.max(1, Math.round((ue - ua) / 0.95));
      for (let j = 0; j < n; j++) {
        const m = ua + ((j + 0.5) * (ue - ua)) / n;
        for (let w = 0; w < 3; w++) {
          const a = (w * 2 * Math.PI) / 3 + 0.5 + j * 1.05;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          F.extrude(outward([[0.07, 0.01], [0.16, 0.16], [0.31, 0.22], [0.45, 0.13], [0.46, -0.02], [0.34, 0.03], [0.2, -0.03]].map(([q, r]) => p(m + q * c - r * d, 0.6 + (q * d + r * c) * 0.9))), TIEFE + 0.1, TIEFE + 0.115, tief, FLACH);
        }
      }
    }
    for (const [u, h] of [[1.9, 1.32], [4, 1.32], [5.1, 1.32]]) F.box(x0 + s * u, (LAUF.find(q => q[0] === u)[1]) - 0.08, TIEFE + 0.02, 0.24, h, 0.4, sims, { bottom: true });
    F.box(x0 + s * 7.02, 0, TIEFE, 0.46, 1.62, 0.5, band, { skip: 'b' });
  }
  // die Kanzel in der Mitte auf ihrer Konsole
  const kanzel = r => [[-0.95 * r, TIEFE - 0.02], [-0.95 * r, TIEFE + 0.12 * r], [-0.5 * r, TIEFE + 0.6 * r], [0.5 * r, TIEFE + 0.6 * r], [0.95 * r, TIEFE + 0.12 * r], [0.95 * r, TIEFE - 0.02]];
  b.at(x0, 0, 0, 0, () => {
    for (const s of [-1, 1]) F.box(s * 1.42, 2.5, TIEFE, 0.98, oben + 0.1, 0.2, sims, { bottom: true });
    const ring = (y0, y1, r0, r1, farbe) => { const [a, c] = [kanzel(r0), kanzel(r1)]; for (let i = 0; i < a.length - 1; i++) F.quad([a[i][0], y0, a[i][1]], [a[i + 1][0], y0, a[i + 1][1]], [c[i + 1][0], y1, c[i + 1][1]], [c[i][0], y1, c[i][1]], farbe); };
    ring(0.75, 2.35, 0.16, 0.8, sims); ring(2.35, 2.5, 0.8, 1.06, sims); ring(2.5, 2.7, 1.06, 1.06, sims); ring(2.7, 3.6, 0.98, 0.98, sims); ring(3.6, 3.78, 1.06, 1.06, sims);
    const deckel = (y, r) => { const a = kanzel(r); for (let i = 1; i < a.length - 1; i++) F.tri([a[0][0], y, a[0][1]], [a[i][0], y, a[i][1]], [a[i + 1][0], y, a[i + 1][1]], sims); };
    deckel(3.78, 1.06); deckel(2.7, 1.06);
    if (!lod) for (const x of [-0.24, 0.24]) F.extrude(arch(x, 0.3, 2.85, 0.65, 4, true), TIEFE + 0.59, TIEFE + 0.605, tief, FLACH);
  });
}

// ---- Der Verbindungsbau -----------------------------------------------------------------------------------------------------------------------
const ZURUECK = -1.3; // er steht etwas hinter der Flucht
function verbindung(b) {
  const { F, lod } = b;
  const { neubau, band, dachbraun, weiss, glas, sims, schwarz } = FARBE;
  const [w, y, f, d] = [XW - 6.35 - (XR + B) + 0.3, 9.9, 13.6, -9];
  b.at(XM - 0.02, 0, ZURUECK, 0, () => {
    F.box(0, 0, d / 2, w, y - 0.05, -d, neubau, { skip: 'btlr' });
    for (const h of [3.4, 6.55]) F.box(0, h, 0, w, 0.16, 0.24, band, { skip: 'klr', bottom: true });
    F.box(0, y - 0.3, 0.05, w, 0.28, 0.5, sims, { skip: 'klr', bottom: true });
    b.dach(() => { const m = d / 2; F.quad([-w / 2, y, 0.4], [w / 2, y, 0.4], [w / 2, f, m], [-w / 2, f, m], dachbraun); F.quad([w / 2, y, d - 0.4], [-w / 2, y, d - 0.4], [-w / 2, f, m], [w / 2, f, m], dachbraun); });
    const o = { rahmen: weiss, glas, rand: 0.16, stein: sims, bank: false };
    fenster(b, 0.6, 7.35, 2.5, 1.75, { ...o, sp: 3, rh: lod ? 1 : 2 }); fenster(b, 0.6, 4.05, 2.5, 1.75, { ...o, sp: 3, rh: lod ? 1 : 2 });
    for (const h of [7.35, 4.05]) fenster(b, -2.05, h, 0.6, 1.75, { ...o, sp: 1 });
    const n = lod ? 4 : 8;
    F.extrude(arch(0.2, 2.05, 0.5, 2.3, n), 0, 0.08, sims, { caps: 'f' }); F.extrude(arch(0.2, 1.75, 0.62, 2.03, n), 0.08, 0.1, weiss, FLACH);
    if (lod) F.extrude(arch(0.2, 1.45, 0.75, 1.75, n), 0.1, 0.12, glas, FLACH);
    else { for (const x of [-0.5, 0, 0.5]) F.rect(0.2 + x, 0.74, 0.12, 0.38, 1.05, glas); F.extrude(arch(0.2, 1.42, 1.9, 0.72, n), 0.1, 0.12, glas, FLACH); }
    F.box(2.05, 0.55, 0.04, 1.15, 2, 0.1, schwarz, { skip: 'k', bottom: true });
  });
}

// ---- Die Stadtwaage ---------------------------------------------------------------------------------------------------------------------------
const STUFEN = [[6.35, 9.9], [4.77, 12.7], [3.35, 15.8], [1.94, 19.4]]; // halbe Breite und Oberkante jeder Stufe
function stadtwaage(b) {
  const { F, lod } = b;
  const { waage, kante, rotbraun, weiss, schwarz, ziegel, tor, leiste, sims, glas, wappen, eisen } = FARBE;
  const [w, tief] = [6.35, -16];
  const giebel = [[-w, 0], [w, 0]];
  for (const [i, [h, y]] of STUFEN.entries()) giebel.push([h, i ? STUFEN[i - 1][1] : 0.01], [h, y]);
  for (const [i, [h, y]] of STUFEN.toReversed().entries()) { giebel.push([-h, y]); if (i < 3) giebel.push([-h, STUFEN[2 - i][1]]); }
  F.extrude(giebel.filter((p, i) => i !== 2), -0.7, 0, waage, { caps: 'fb' });
  F.box(0, 0, (tief - 0.6) / 2, 2 * w - 0.06, 6.98, -tief - 0.6, waage, { skip: 'btf' }); // bis unter das Dach
  F.extrude([[-w + 0.03, 6.5], [w - 0.03, 6.5], [0, 18.95]], tief - 0.02, tief + 0.2, waage, { caps: 'b', sides: false });
  for (const s of [-1, 1]) F.box(s * (w + 0.1), 6.3, (tief - 0.6) / 2, 0.36, 0.2, -tief - 0.6, kante, { skip: s > 0 ? 'l' : 'r', bottom: true });
  b.dach(() => { for (const s of [-1, 1]) { const p = [[s * (w + 0.27), 6.45, -0.6], [s * (w + 0.27), 6.45, tief - 0.15], [0, 19.1, tief - 0.15], [0, 19.1, -0.6]]; F.quad(...(s > 0 ? p : p.toReversed()), ziegel); } });
  // die Platten auf den Stufen und die Gesimse
  for (const [i, [h, y]] of STUFEN.entries()) {
    const innen = i < 3 ? STUFEN[i + 1][0] : 0;
    if (i === 3) F.box(0, y - 0.02, -0.33, 2 * h + 0.34, 0.24, 1, kante, { bottom: true });
    else {
      F.box(0, y - 0.1, 0.02, 2 * h + 0.3, 0.2, 0.3, kante, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) F.box(s * ((h + innen) / 2 + 0.07), y - 0.08, -0.42, h - innen + 0.14, 0.22, 0.62, kante, { bottom: true });
    }
  }
  for (const y of [4.6, 7.3]) F.box(0, y - 0.1, 0.02, 2 * w + 0.06, 0.2, 0.3, kante, { skip: 'k', bottom: true });
  // die Fenster mit rotbraunen Rahmen
  const o = { rahmen: rotbraun, stein: sims, rand: 0.17, glas, bank: false };
  for (const x of [-3.55, 3.55]) fenster(b, x, 1.15, 2.3, 2.9, { ...o, sp: lod ? 2 : 4 });
  fenster(b, 0, 3.5, 2.3, 0.55, { ...o, sp: 4, rh: 1, rand: 0.1 });
  for (const x of [-3.55, 0, 3.5]) fenster(b, x, 5.2, 1.1, 1.7, o);
  for (const x of [-3.3, 3.25]) fenster(b, x, 7.9, 1.1, 1.55, o);
  fenster(b, 0, 8.6, 1.1, 0.86, { ...o, rh: 1 });
  for (const x of [-2.12, 0, 2.12]) fenster(b, x, 10.75, 0.52, 1.6, { ...o, sp: 1, rand: 0.12 });
  for (const x of [-1.15, 1.13]) fenster(b, x, 14.45, 0.5, 0.55, { ...o, sp: 1, rh: 1, rand: 0.1 });
  fenster(b, 0, 17.7, 0.32, 0.36, { ...o, sp: 1, rh: 1, rand: 0.06 });
  // die Läden, schwarz und weiß wie eine Sanduhr
  for (const [x, y, br, h] of [[-2.8, 10.75, 0.58, 1.1], [-0.68, 10.75, 0.58, 1.1], [2.8, 10.75, 0.58, 1.1], [-1.15, 13.25, 0.54, 1.1], [1.13, 13.25, 0.54, 1.1], [0, 16.15, 0.54, 1.1]]) {
    F.box(x, y, 0.09, br, h, 0.1, weiss, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.tri(...(s > 0 ? [[x + br / 2, y + 0.04, 0.155], [x + br / 2, y + h - 0.04, 0.155], [x + 0.03, y + h / 2, 0.155]] : [[x - br / 2, y + h - 0.04, 0.155], [x - br / 2, y + 0.04, 0.155], [x - 0.03, y + h / 2, 0.155]]), schwarz);
  }
  // das Wappen der Stadt: das Rad zwischen zwei Löwen
  F.box(0, 7.45, 0.06, 1.5, 0.92, 0.16, rotbraun, { skip: 'k', bottom: true });
  F.rect(0, 7.57, 0.16, 1.24, 0.68, wappen);
  F.extrude(kreis(0, 7.91, 0.27, lod ? 6 : 10), 0.16, 0.19, schwarz, FLACH);
  if (!lod) { F.extrude(kreis(0, 7.91, 0.17, 6), 0.19, 0.205, wappen, FLACH); for (const s of [-1, 1]) F.extrude(outward([[0.34, 7.62], [0.56, 7.62], [0.5, 7.85], [0.56, 8.1], [0.42, 8.2], [0.32, 8.02], [0.4, 7.85]].map(([x, y]) => [s * x, y])), 0.16, 0.2, rotbraun, FLACH); }
  // das Tor mit schrägen Leisten
  const n = lod ? 4 : 8;
  F.extrude(arch(0, 2.75, 0, 3.4, n, true), 0, 0.09, sims, { caps: 'f' });
  F.extrude(arch(0, 2.2, 0, 3.05, n, true), 0.09, 0.11, tor, FLACH);
  if (!lod) {
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const y = 0.1 + i * 0.36; const br = i < 5 ? 1 : 1 - (i - 4) * 0.27; F.extrude(outward([[0.05, y], [br, y + br * 0.8], [br, y + br * 0.8 + 0.13], [0.05, y + 0.13]].map(([x, q]) => [s * x, Math.min(q, 2.6)])), 0.11, 0.13, leiste, FLACH); }
    F.rect(0, 0, 0.14, 0.06, 2.7, eisen);
    // Maueranker und das Kellerfenster
    for (const [x, y] of [[-5.75, 6.7], [-2, 6.7], [1.6, 6.7], [5.75, 6.7], [-2.85, 12.95], [0, 12.95], [2.85, 12.95], [0, 18.6], [-4.2, 10.05], [-2, 10.05], [1.75, 10.05], [4.2, 10.05]]) F.box(x, y, 0.05, 0.1, 0.5, 0.1, eisen, { skip: 'k', bottom: true });
    F.rect(4.45, 0.05, 0.03, 0.75, 0.35, rotbraun);
  }
}

/** Das Rathaus mit der Stadtwaage. */
export const rathausOsnabrueck = quader(bruchstein(bauwerk(46.6, 16.6, 31.4, b => {
  b.xf([0.45, 0, 0.1], [0, 0, 0], S, () => {
    b.at(XR, 0, 0, 0, () => { rathaus(b); freitreppe(b); });
    verbindung(b);
    b.at(XW, 0, 0, 0, () => stadtwaage(b));
  });
  platzpflaster(b.F, 5.4, 10.9, 0, -1.3);
}), FARBE.waage, FARBE.neubau), FARBE.stein, FARBE.treppe);

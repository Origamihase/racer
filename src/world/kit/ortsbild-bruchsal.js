// Bruchsal, das Barockschloss hinter dem Brunnen, von der Stadt aus gesehen: in der Mitte der Hauptbau mit rot-gelb-grau bemalter Front, Säulenvorbau,
// Balkon und Wappengiebel, links und rechts je eine Durchfahrt mit einer goldenen Krone auf der Haube, davor die Beete des Ehrenhofs.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, z = 0 ist die Wand des Hauptbaus.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft, outward, prism } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const S = 0.575;
const FARBE = {
  gelb: mix(LACK.ocker, FASSADE.creme, 0.26), grau: mix(FASSADE.kalk, STEIN.feldstein, 0.4), hell: mix(FASSADE.kalk, FASSADE.weiss, 0.45), rot: mix(mix(LACK.weinrot, LACK.rosa, 0.1), FASSADE.schiefer, 0.12), marmor: mix(FASSADE.zink, STEIN.feldstein, 0.4), fuge: mix(STEIN.feldstein, STEIN.bruch, 0.6),
  scheibe: mix(P.ink, STEIN.schiefer, 0.42), vorhang: mix(FASSADE.nebel, FASSADE.blech, 0.28), sprosse: FASSADE.frost, saeule: mix(FASSADE.kiesel, FASSADE.weiss, 0.35), tuer: FASSADE.weiss, tief: mix(DUNKEL, HOLZ.schwarz, 0.35), holz: HOLZ.dunkel,
  gold: P.gold, relief: FASSADE.weiss, blau: LACK.kornblume, eisen: P.darkMetal, schiefer: mix(mix(DECKE.schiefer, LACK.kornblume, 0.16), P.ink, 0.3), schieferhell: mix(DECKE.schieferhell, DECKE.blech, 0.25), kupfer: DECKE.kupfer, kamin: mix(FASSADE.muschel, STEIN.feldstein, 0.4), stufe: mix(HOLZ.eiche, STEIN.feldstein, 0.55),
  rasen: mix(P.grass[2], DECKE.gras, 0.6), hecke: mix(LACK.tanne, P.ink, 0.3), kies: mix(STEIN.kalk, FASSADE.sandstein, 0.4), wasser: mix(P.glass, P.petrol, 0.25), rand: mix(STEIN.rotsand, STEIN.feldstein, 0.5),
};
const FLACH = { caps: 'f', sides: false };
const [L1, L2, L3] = [0.025, 0.05, 0.075]; // die gemalten Schichten auf der Wand
const kreis = (x, y, rx, ry, n) => circle(1, n).map(([p, q]) => [x + p * rx, y + q * ry]);
const beide = pts => [...pts, ...pts.map(([x, y]) => [-x, y]).reverse()];

// ---- Kleine Bauteile -----------------------------------------------------------------------------------------------------------------------------
/** Fenster mit rotem Gewände, x Mitte, y Unterkante, w und h das Glas. vorhang: hinter der Scheibe hängt es weiß, reihen Zahl der Querhölzer. */
function fenster(b, x, y, w, h, { reihen = 2, vorhang = false } = {}) {
  const { F, lod } = b;
  const { rot, sprosse } = FARBE;
  const glas = vorhang ? FARBE.vorhang : FARBE.scheibe;
  const r = 0.34;
  if (lod) { F.rect(x, y - r, 0.1, w + 2 * r, h + 2 * r, rot); F.rect(x, y, 0.13, w, h, glas); return; }
  const [a, c] = [w / 2 + r, w / 2];
  F.extrude([[x - a, y - r], [x + a, y - r], [x + a, y + h + r], [x - a, y + h + r]], 0, 0.16, rot, { caps: 'f', bottom: true, holes: [[[x - c, y], [x + c, y], [x + c, y + h], [x - c, y + h]]] });
  F.box(x, y + h + r, 0.1, w * 0.62, 0.16, 0.22, rot, { skip: 'kb' }); // das Gewände hat oben ein Ohr
  F.rect(x, y, 0.06, w, h, sprosse);
  const q = (w - 0.3) / 2;
  const v = (h - 0.12) / (reihen + 1);
  for (const s of [-1, 1]) for (let i = 0; i <= reihen; i++) F.rect(x + s * (q / 2 + 0.06), y + 0.09 + i * v, 0.085, q, v - 0.07, glas);
}
/** Dachfläche vom Fuß p zum First q, von der Tiefe v bis h. Sie schaut immer nach oben. */
function schraege(F, p, q, v, h, farbe) {
  const [l, r] = p[0] < q[0] ? [p, q] : [q, p];
  F.quad([...l, v], [...r, v], [...r, h], [...l, h], farbe);
}
/** Hohes Fenster mit Rundbogen: weißer Rahmen, dunkle Scheiben mit Kreuz. h bis zum Scheitel. */
function bogenfenster(b, x, y, w, h, z = 0) {
  const { F, lod } = b;
  const { tuer, tief } = FARBE;
  const n = lod ? 5 : 10;
  F.extrude(arch(x, w, y, h, n), z, z + 0.05, tuer, FLACH);
  const k = y + h - w / 2;
  if (lod) return void F.extrude(arch(x, w - 0.3, y + 0.12, h - 0.27, n), z, z + 0.08, tief, FLACH);
  F.extrude(arch(x, w - 0.3, k + 0.1, w / 2 - 0.25, n), z, z + 0.075, tief, FLACH);
  const m = (k - y - 0.1) * 0.58;
  for (const s of [-1, 1]) for (const [u, o] of [[y + 0.12, y + m], [y + m + 0.12, k - 0.06]]) F.rect(x + s * (w / 4 - 0.04), u, z + 0.075, w / 2 - 0.24, o - u, tief);
}
/** Pilaster aus rotem Sandstein mit eingelegtem Marmor, unten der Sockel, oben die weiße Volute. */
function pilaster(b, x, w = 1.42, t = 0.42) {
  const { F, lod } = b;
  const { rot, marmor, hell } = FARBE;
  F.box(x, 0, 0, w, 17.5, 2 * t, rot, { skip: 'kbt' });
  F.box(x, 5.38, 0, w + 0.36, 0.7, 2 * t + 0.36, rot, { skip: 'k', bottom: true });
  F.box(x, 6.9, 0, w + 0.26, 0.75, 2 * t + 0.26, rot, { skip: 'k', bottom: true });
  F.box(x, 0, 0, w + 0.3, 1.02, 2 * t + 0.3, rot, { skip: 'kb' });
  for (const [u, o] of [[1.35, 5.1], [8.05, 15.1]]) F.rect(x, u, t + L1, w * 0.54, o - u, marmor);
  if (lod) return void F.rect(x, 15.6, t + L1, w * 0.8, 1.05, hell);
  F.rect(x, 6.28, t + L1, w * 0.5, 0.42, marmor);
  F.box(x, 15.3, 0, w + 0.16, 0.2, 2 * t + 0.18, rot, { skip: 'k', bottom: true });
  for (const i of [-1, 0, 1]) F.frust(x + i * w * 0.31, 15.55, t, w * 0.2, 0.12, w * 0.28, 0.5, 1.05, hell, { skip: 'k' });
  F.box(x, 16.68, 0, w + 0.2, 0.2, 2 * t + 0.3, rot, { skip: 'k', bottom: true });
  F.rect(x, 17, t + L1, w * 0.72, 0.36, hell);
}
/** Goldener Drache an der Ecke unter dem Dach, er schaut nach +x. Er sitzt auf einem Arm aus Eisen. */
function drache(b) {
  const { F, lod } = b;
  const { gold, eisen } = FARBE;
  // der Leib mit hochgestelltem Schwanz, der gesenkte Kopf mit offenem Maul
  const leib = lod
    ? [[0.5, 17.1], [1.5, 16.9], [2.6, 16.75], [3.05, 16.95], [2.7, 17.5], [2, 17.6], [0.95, 17.65], [0.8, 18.6], [0.45, 18.6], [0.35, 17.6]]
    : [[0.62, 17], [1.1, 16.8], [1.7, 16.9], [2.15, 17], [2.55, 16.72], [2.95, 16.5], [2.8, 16.8], [3.15, 16.75], [3.12, 17.02], [2.85, 17.22], [2.75, 17.6], [2.55, 17.35], [2.2, 17.45], [1.75, 17.62], [1.2, 17.6], [0.9, 17.8], [0.78, 18.25], [0.85, 18.65], [1.12, 18.95], [1.1, 19.05], [0.72, 18.9], [0.5, 18.5], [0.32, 18.25], [0.3, 17.6]];
  F.extrude(outward(leib), -0.2, 0.2, gold, { caps: 'fb', bottom: true });
  for (const z of lod ? [0] : [-0.32, 0.18]) F.extrude(outward([[1.25, 17.4], [1.15, 18.2], [1.3, 18.75], [1.75, 18.45], [2.05, 18], [1.95, 17.4]]), z, z + 0.14, gold, { caps: 'fb', bottom: true });
  if (!lod) for (const z of [-0.36, 0.2]) F.extrude(outward([[0.8, 16.7], [1.35, 16.68], [1.35, 16.8], [1.15, 16.85], [1.3, 17.35], [0.95, 17.4]]), z, z + 0.16, gold, { caps: 'fb', bottom: true });
  // das Geschlinge aus Eisen
  if (lod) return void F.extrude(outward([[0.1, 13.6], [0.6, 14.4], [1.6, 16.7], [0.9, 16.7], [0.1, 14.6]]), -0.03, 0.03, eisen, { caps: 'fb', bottom: true });
  F.rod([0, 13.5, 0], [0.75, 14.75, 0], 0.045, eisen, { seg: 4 }); F.rod([0.75, 14.75, 0], [1.75, 16.85, 0], 0.045, eisen, { seg: 4 });
  for (const [x, y, r] of [[1.16, 16.4, 0.38], [0.72, 15.62, 0.4], [0.34, 14.82, 0.34]]) F.extrude(kreis(x, y, r, r, 10), -0.035, 0.035, eisen, { caps: 'fb', bottom: true, holes: [kreis(x, y, r - 0.07, r - 0.07, 10)] });
  F.rod([0, 17.2, 0], [0.6, 17.05, 0], 0.05, eisen, { seg: 4 });
}
/** Steinernes Geländer mit vergoldetem Gitter von p nach q, y Unterkante. */
function gitter(b, [x0, z0], [x1, z1], y, posten) {
  const { F, lod } = b;
  const { saeule, gold, hell } = FARBE;
  const l = Math.hypot(x1 - x0, z1 - z0);
  b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => {
    F.box(0, y, 0, l, 0.12, 0.26, saeule, { bottom: true });
    F.box(0, y + 0.8, 0, l + 0.1, 0.15, 0.3, saeule, { bottom: true });
    const n = Math.max(2, Math.round(l / (lod ? 1 : 0.42)));
    for (let i = 0; i < n; i++) F.box(-l / 2 + ((i + 0.5) * l) / n, y + 0.12, 0, lod ? 0.5 : 0.2, 0.68, 0.08, gold, { skip: 'tb' });
    for (const p of posten) { F.box(p, y + 0.12, 0, 0.75, 0.68, 0.2, hell, { skip: 'tb' }); if (!lod) F.rect(p, y + 0.28, 0.12, 0.45, 0.36, gold); }
  });
}

// ---- Der Hauptbau --------------------------------------------------------------------------------------------------------------------------------
const [B, R, RV, T] = [28.85, 7.95, 1, -17]; // halbe Breite, halbe Breite und Vorsprung der Mitte, Rückwand
const TRAUFE = 18.07;
const UMRISS = outward([[-B, 0], [-R, 0], [-R, RV], [R, RV], [R, 0], [B, 0], [B, T], [-B, T]]);
const ACHSEN = [10.13, 13.5, 16.87, 22.05, 25.8];

/** Eine Fensterachse mit ihrer gemalten Rahmung, Unterkante bis Traufe. */
function achse(b, x) {
  const { F, lod } = b;
  const { grau, hell, gelb, rot } = FARBE;
  F.rect(x, 5.95, L1, 2.56, 11.3, grau);
  if (!lod) {
    for (const s of [-1, 1]) F.rect(x + s * 1.22, 5.95, L2, 0.12, 11.3, hell);
    // der gemalte Segmentgiebel über dem großen Fenster und die Ranke darunter
    const bogen = (r, h, y) => Array.from({ length: 7 }, (_, i) => [x + r * (i / 3 - 1), y + h * (1 - (i / 3 - 1) ** 2)]);
    F.extrude([...bogen(1.36, 0.75, 13.35), ...bogen(1.36, 0.6, 13.1).reverse()], 0, L3, hell, FLACH);
    F.rect(x, 12.95, L2, 0.75, 0.75, hell);
    F.extrude([...bogen(1.22, 0.5, 8.55), ...bogen(1.22, 0.42, 8.32).reverse()], 0, L3, hell, FLACH);
    F.rect(x, 14.25, L2, 1.7, 0.1, hell);
    F.box(x, 12.62, 0.12, 0.32, 0.55, 0.3, rot, { skip: 'k', bottom: true });
    F.rect(x, 1.16, L2, 1.7, 0.6, rot);
    F.rect(x, 1.27, L3, 1.35, 0.36, gelb);
  }
  fenster(b, x, 2.1, 1.32, 2.3, { reihen: 3 });
  fenster(b, x, 6.3, 1.32, 1.32, { reihen: 1 });
  fenster(b, x, 9.52, 1.32, 2.62, { vorhang: true });
  fenster(b, x, 15, 1.32, 1.45, { reihen: 1 });
}
function hauptbau(b) {
  const { F, lod } = b;
  const { gelb, grau, rot, fuge, marmor, hell, schiefer, eisen } = FARBE;
  prism(F, UMRISS, 0, 5.5, grau, { top: false });
  prism(F, UMRISS, 5.5, TRAUFE - 0.02, gelb, { top: false });
  prism(F, grow(UMRISS, 0.14), 0, 1.02, rot);
  // das Hauptgesims: der rote Fries und die ausladende Platte
  loft(F, [[grow(UMRISS, 0.1), 17.2], [grow(UMRISS, 0.3), 17.45], [grow(UMRISS, 0.4), 17.6], [grow(UMRISS, 0.95), 17.85], [grow(UMRISS, 1), TRAUFE]], rot, { bottom: true });
  for (const s of [-1, 1]) {
    for (const x of ACHSEN) achse(b, s * x);
    F.box((s * (R + B)) / 2, 5.42, 0, B - R, 0.5, 0.36, rot, { skip: 'klr', bottom: true });
    F.box(s * B, 5.42, T / 2, 0.36, 0.5, -T - 0.1, rot, { skip: s > 0 ? 'l' : 'r', bottom: true });
    for (const x of [19.92, 28.05]) b.at(s * x, 0, 0, 0, () => pilaster(b, 0));
    // zwischen den beiden äußeren Achsen: gemalte Felder und ein Gehänge
    for (const [u, o, w] of [[6.3, 11.9, 0.8], [13, 14.3, 0.75]]) { F.rect(s * 23.93, u, L1, w, o - u, hell); F.rect(s * 23.93, u + 0.12, L2, w - 0.24, o - u - 0.24, marmor); }
    if (!lod) {
      F.extrude(kreis(s * 23.93, 16.55, 0.22, 0.26, 8), 0, L2, rot, FLACH); F.rect(s * 23.93, 15.3, L2, 0.14, 1.1, rot); F.rect(s * 23.93, 15.65, L3, 0.34, 0.24, rot);
      // die Fugen sind auf den Putz gemalt
      for (const y of [1.6, 2.25, 2.9, 3.55, 4.2, 4.85]) F.rect(s * 18.4, y, L1, 20.8, 0.05, fuge);
      F.rod([s * 26.95, 0.3, 0.2], [s * 26.95, 17.3, 0.2], 0.09, eisen, { seg: 4 }); F.rod([s * 8.35, 0.3, 0.2], [s * 8.35, 17.3, 0.2], 0.09, eisen, { seg: 4 });
    }
    // die Seitenwand ragt über die Durchfahrt hinaus
    b.at(s * B, 0, 0, (s * Math.PI) / 2, () => {
      const z = s > 0 ? 1 : -1;
      for (const x of [3.4, 7.2, 11, 14.6]) { F.rect(z * x, 5.95, L1, 2.56, 11.3, grau); fenster(b, z * x, 15, 1.32, 1.45, { reihen: 1 }); if (x > 9) { fenster(b, z * x, 9.52, 1.32, 2.62, { vorhang: true }); fenster(b, z * x, 2.1, 1.32, 2.3, { reihen: 3 }); } }
      F.box(z * 0.85, 13, 0, 1.2, 4.4, 0.7, rot, { skip: 'k', bottom: true }); F.rect(z * 0.85, 13.2, 0.35 + L1, 0.7, 1.9, marmor); F.rect(z * 0.85, 15.6, 0.35 + L1, 1, 1.05, hell);
    });
  }
  // das flache Walmdach
  const [e, z0, z1, f, zf] = [B + 0.95, 0.95, T - 0.95, 21.2, -8.5];
  b.dach(() => {
    const [k0, k1] = [B - 8.4, -(B - 8.4)];
    F.quad([-e, TRAUFE, z0], [e, TRAUFE, z0], [k0, f, zf], [k1, f, zf], schiefer);
    F.quad([e, TRAUFE, z1], [-e, TRAUFE, z1], [k1, f, zf], [k0, f, zf], schiefer);
    F.tri([e, TRAUFE, z0], [e, TRAUFE, z1], [k0, f, zf], schiefer);
    F.tri([-e, TRAUFE, z1], [-e, TRAUFE, z0], [k1, f, zf], schiefer);
    if (!lod) for (const s of [-1, 1]) urne(b, s * (B - 8.4), f - 0.1, zf);
  });
}
/** Grüne Urne aus Kupfer auf dem First. */
function urne(b, x, y, z) {
  const { F } = b;
  F.lathe(x, y, z, [[0.3, 0], [0.16, 0.4], [0.2, 0.7], [0.4, 1.2], [0.42, 1.35], [0.2, 1.5], [0.05, 1.75]], FARBE.kupfer, { seg: 6 });
}

// ---- Die Mitte: Festsaalfenster, Wappengiebel und Mansarddach -----------------------------------------------------------------------------------
function mitte(b) {
  const { F, lod } = b;
  const { rot, grau, hell, gold, relief, tief, tuer, schiefer, schieferhell, kupfer } = FARBE;
  const n = lod ? 5 : 10;
  b.at(0, 0, RV, 0, () => {
    F.rect(0, 7.2, L1, 2 * R - 0.05, 10, grau);
    for (const s of [-1, 1]) {
      // außen der Pilaster mit Marmor, daneben der rote mit goldenem Kapitell
      b.at(s * 7.22, 0, 0, 0, () => pilaster(b, 0, 1.36, 0.3));
      for (const x of [6.0, 2.25]) {
        F.box(s * x, 8.7, 0, 1.05, 5.95, 0.44, rot, { skip: 'kbt' });
        if (lod) F.box(s * x, 14.6, 0, 1.2, 1.25, 0.74, gold, { skip: 'k', bottom: true });
        else {
          F.frust(s * x, 14.5, 0, 0.86, 0.56, 1.12, 0.8, 1.2, gold, { skip: 'k', bottom: true });
          for (const i of [-1, 0, 1]) F.extrude(outward([[s * x + i * 0.3 - 0.15, 14.52], [s * x + i * 0.3 + 0.15, 14.52], [s * x + i * 0.33 + 0.12, 15], [s * x + i * 0.33, 15.18], [s * x + i * 0.33 - 0.12, 15]]), 0.3, 0.46, gold, { caps: 'f', bottom: true });
          for (const i of [-1, 1]) F.extrude(kreis(s * x + i * 0.46, 15.44, 0.22, 0.22, 8), 0.34, 0.54, gold, { caps: 'f' });
          F.box(s * x, 15.64, 0, 1.3, 0.2, 1.02, gold, { skip: 'k', bottom: true });
        }
        F.box(s * x, 15.85, 0, 1.12, 0.2, 0.8, rot, { skip: 'k', bottom: true });
        F.box(s * x, 16.05, 0, 0.9, 1.2, 0.4, rot, { skip: 'kbt' });
        if (!lod) F.extrude(outward([[s * x - 0.36, 16.95], [s * x, 16.4], [s * x + 0.36, 16.95], [s * x + 0.2, 17.15], [s * x - 0.2, 17.15]]), 0.2, 0.34, gold, { caps: 'f', bottom: true });
      }
    }
    for (const x of [-4.13, 0, 4.13]) {
      // Bogenfenster in rotem Gewände, darüber das ovale
      F.extrude(arch(x, 2.6, 8.7, 6.05, n), 0, 0.12, rot, FLACH);
      if (!lod) F.box(x, 13.3, 0.08, 3.1, 0.3, 0.2, rot, { skip: 'k', bottom: true });
      bogenfenster(b, x, 9, 1.85, 5.4, 0.2);
      F.extrude(kreis(x, 16.1, 1.32, 0.95, lod ? 8 : 14), 0, 0.12, rot, { caps: 'f' });
      F.extrude(kreis(x, 16.1, 0.98, 0.66, lod ? 8 : 14), 0.12, 0.15, tuer, FLACH);
      F.extrude(kreis(x, 16.1, 0.86, 0.55, lod ? 8 : 14), 0.12, 0.18, tief, FLACH);
      if (!lod) for (const [y, h] of [[14.4, 0.85], [16.95, 0.42]]) F.extrude(outward([[x - 0.26, y + h * 0.7], [x, y], [x + 0.26, y + h * 0.7], [x + 0.16, y + h], [x - 0.16, y + h]]), 0.12, 0.28, gold, { caps: 'f', bottom: true });
    }
    if (!lod) for (const s of [-1, 1]) for (const [x, w] of [[1.42, 0.42], [2.98, 0.3]]) F.rect(s * x, 9.2, L2, w, 4, hell);
    // unten hinter den Säulen: rote Wand, zwei Fenster und die weiße Tür
    F.rect(0, 1.02, L1, 13.4, 6.18, rot);
    for (const s of [-1, 1]) { bogenfenster(b, s * 4.13, 1.85, 1.95, 3.85, 0.04); F.extrude(outward([[s * 3, 5.6], [s * 3, 6.9], [s * 5.2, 6.9], [s * 5.2, 5.6], [s * 4.13, 6.05]]), 0, L2, grau, FLACH); }
    F.rect(0, 5.75, L2, 3.1, 1.15, grau);
    F.extrude(arch(0, 3, 0.7, 5, n), 0, 0.09, tuer, FLACH);
    F.extrude(arch(0, 2.6, 4.75, 0.8, n), 0, 0.12, tief, FLACH);
    for (const x of [-1.1, -0.42, 0.42, 1.1]) F.rect(x, 2.05, 0.12, 0.5, 2.3, tief);
    if (!lod) for (const x of [-4.13, 0, 4.13]) F.extrude(outward([[x - 0.75, 6.75], [x - 0.35, 6.25], [x, 6.1], [x + 0.35, 6.25], [x + 0.75, 6.75], [x + 0.3, 6.65], [x, 6.95], [x - 0.3, 6.65]]), 0, 0.14, gold, { caps: 'f', bottom: true });
    // der Giebel
    F.extrude([[-7.3, TRAUFE], [7.3, TRAUFE], [0, 21.55]], -2.4, 0.1, grau, { caps: 'f', sides: false });
    for (const s of [-1, 1]) {
      F.extrude(outward([[s * 8.75, TRAUFE - 0.01], [s * 7.3, TRAUFE - 0.01], [0, 21.4], [0, 22.1]]), -1.6, 0.8, rot, { caps: 'fb', bottom: true });
      b.dach(() => schraege(F, [s * 8.95, 18.06], [0, 22.14], 0.82, -2.2, kupfer));
    }
    // das Wappen: zwei ovale Schilde in weißem Rankenwerk, Krone, zwei goldene Löwen
    F.extrude(beide([[2.9, 18.12], [3, 18.7], [2.4, 19.2], [2.6, 19.8], [1.7, 20.1], [1.3, 20.6], [0.5, 20.4]]), 0.1, 0.3, relief, { caps: 'f' });
    for (const s of [-1, 1]) {
      F.extrude(kreis(s * 1.15, 19.15, 0.72, 0.9, lod ? 7 : 12), 0.3, 0.42, mix(relief, grau, 0.4), { caps: 'f' });
      if (s < 0) { F.box(-1.15, 18.6, 0.44, 0.16, 1.15, 0.08, gold, { skip: 'k', bottom: true }); F.box(-1.15, 19.2, 0.45, 0.72, 0.16, 0.08, gold, { skip: 'k', bottom: true }); } else { F.box(1.15, 18.75, 0.44, 0.7, 0.5, 0.08, gold, { skip: 'k', bottom: true }); for (const i of [-1, 1]) F.box(1.15 + i * 0.24, 19.25, 0.44, 0.2, 0.3, 0.08, gold, { skip: 'k' }); }
      F.extrude(outward([[3.05, 18.15], [3.3, 18.15], [3.4, 18.6], [4.3, 18.15], [4.6, 18.15], [4.25, 18.75], [4.6, 18.9], [4.85, 19.35], [4.6, 19.3], [4.4, 19.05], [3.75, 19.1], [3.6, 19.7], [3.2, 19.75], [3, 19.3], [3.15, 18.9]].map(([x, y]) => [s * x, y])), 0.12, 0.34, gold, { caps: 'f' });
      if (!lod) { F.extrude(outward([[1.9, 19.9], [2.2, 20.35], [2.15, 19.95], [2.75, 20.3], [2.45, 19.8], [2.9, 19.7], [2.2, 19.55]].map(([x, y]) => [s * x, y])), 0.3, 0.4, gold, { caps: 'f' }); F.extrude(outward([[5.1, 18.15], [6.2, 18.15], [5.5, 18.5], [5, 18.75]].map(([x, y]) => [s * x, y])), 0.1, 0.24, relief, { caps: 'f' }); }
    }
    F.extrude(beide([[0.36, 20.35], [0.5, 20.8], [0.22, 21.05]]), 0.3, 0.48, gold, { caps: 'f', bottom: true });
    F.box(0, 21.05, 0.38, 0.1, 0.25, 0.1, gold, { skip: 'k' });
  });
  // das Mansarddach dahinter: unten steil und hell, darüber das Walmdach mit Kreuz
  const recht = (w, v, h) => [[-w, v], [-w, h], [w, h], [w, v]];
  b.dach(() => loft(F, [[outward(recht(7.7, 0.6, -14.6)), TRAUFE], [outward(recht(6, -1, -13)), 21.4]], schieferhell, { top: false }));
  b.dach(() => loft(F, [[outward(recht(6, -1, -13)), 21.35], [outward(recht(6.3, -0.7, -13.3)), 21.5], [outward(recht(6.35, -0.65, -13.35)), 21.8]], mix(hell, kupfer, 0.35), { bottom: true, top: false }));
  b.dach(() => {
    const [w, v, h, y, f, k] = [6.4, -0.6, -13.4, 21.8, 24.3, 1.5];
    const m = (v + h) / 2;
    F.quad([-w, y, v], [w, y, v], [k, f, m], [-k, f, m], schiefer); F.quad([w, y, h], [-w, y, h], [-k, f, m], [k, f, m], schiefer);
    F.tri([w, y, v], [w, y, h], [k, f, m], schiefer); F.tri([-w, y, h], [-w, y, v], [-k, f, m], schiefer);
    if (!lod) for (const s of [-1, 1]) urne(b, s * 1.5, f - 0.1, m);
    F.frust(0, f - 0.5, m, 2.2, 2.2, 0.3, 0.3, 1.2, schiefer, { skip: 'b' });
  });
  b.at(0, 0, -7, 0, () => {
    F.lathe(0, 24.8, 0, [[0.5, 0], [0.42, 0.5], [0.18, 0.8], [0.22, 1.2], [0.06, 1.9]], mix(gold, kupfer, 0.35), { seg: lod ? 5 : 8 });
    F.cyl(0, 26.6, 0, 0.09, 0.05, 3, FARBE.eisen, { seg: 4 });
    F.box(0, 28.5, 0, 1.7, 0.1, 0.1, FARBE.eisen, { bottom: true });
  });
}

// ---- Der Säulenvorbau mit dem Balkon -------------------------------------------------------------------------------------------------------------
function vorbau(b) {
  const { F, lod } = b;
  const { saeule, hell, rot, gold, stufe, blau, relief } = FARBE;
  const n = lod ? 2 : 4;
  /** Rechte Hälfte des Grundrisses: vorn gerade, die Ecke rund. a Zuschlag nach außen, x0 innere Kante. */
  const rund = (a, x0) => { const [w, v, r] = [7 + a, 3.4 + a, 1.7 + a]; return [[x0, 0], [x0, v], ...Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * (Math.PI / 2); return [w - r + r * Math.sin(q), v - r + r * Math.cos(q)]; }), [w, 0]]; };
  const ganz = a => { const h = rund(a, 0).slice(2); return outward([...h, ...h.map(([x, z]) => [-x, z]).reverse()]); };
  b.at(0, 0, RV, 0, () => {
    for (const s of [-1, 1]) {
      const p = (a, x0) => outward(rund(a, x0).map(([x, z]) => [s * x, z]));
      prism(F, p(0.08, 1.5), 0, 0.72, rot);
      prism(F, p(0, 1.56), 0.72, 1.75, saeule, { top: false });
      prism(F, p(0.1, 1.48), 1.7, 1.88, saeule, { bottom: true });
      if (!lod) for (const [x, w] of [[4.3, 1.9], [2.42, 1.5]]) { F.rect(s * x, 0.9, 3.4 + L1, w, 0.68, hell); F.rect(s * x, 0.98, 3.4 + L2, w - 0.16, 0.52, saeule); }
      // je vier Säulen, die äußere steht zurück
      for (const [x, z] of [[6.55, 2.05], [5.8, 2.95], [2.92, 3], [1.98, 3]]) {
        const seg = lod ? 5 : 8;
        F.cyl(s * x, 1.88, z, 0.36, 0.31, 0.26, gold, { seg });
        F.cyl(s * x, 2.14, z, 0.28, 0.25, 4.25, saeule, { seg });
        F.frust(s * x, 6.36, z, 0.5, 0.5, 0.78, 0.78, 0.8, gold, { bottom: true });
      }
      gitter(b, [s * 6.7, 0.1], [s * 6.7, 1.7], 8.8, []);
      gitter(b, [s * 6.7, 1.7], [s * 5.3, 3.1], 8.8, []);
      if (!lod) F.extrude(outward([[-0.42, 7.55], [0, 7.1], [0.42, 7.55], [0.34, 8.3], [0, 8.6], [-0.34, 8.3]].map(([x, y]) => [s * 4.2 + x, y])), 3.4, 3.62, gold, { caps: 'f', bottom: true });
    }
    // Gebälk und Balkonplatte
    loft(F, [[ganz(-0.1), 7.12], [ganz(-0.1), 7.3], [ganz(0), 7.35], [ganz(0), 7.5]], saeule, { bottom: true });
    prism(F, ganz(-0.08), 7.5, 8.25, hell, { top: false });
    loft(F, [[ganz(0), 8.2], [ganz(0.3), 8.45], [ganz(0.45), 8.6], [ganz(0.45), 8.8]], saeule, { bottom: true });
    gitter(b, [-5.3, 3.1], [5.3, 3.1], 8.8, [-4.9, -2.4, 2.4, 4.9]);
    // das Wappen am Balkon
    F.extrude(beide([[0.3, 6.95], [0.8, 7.4], [1, 8], [0.75, 8.75], [0.3, 9]]), 3.4, 3.7, gold, { caps: 'f', bottom: true });
    F.rect(-0.28, 8.02, 3.73, 0.46, 0.55, blau); F.rect(0.28, 8.02, 3.73, 0.46, 0.55, relief); F.rect(0, 7.5, 3.73, 0.7, 0.42, relief);
    // vier Stufen zur Tür
    for (let i = 0; i < 4; i++) F.box(0, 0, (4.2 - i * 0.36) / 2, 2.96, 0.18 * (i + 1), 4.2 - i * 0.36, stufe, { skip: 'kb' });
  });
}

// ---- Verbindungsbau und Durchfahrt mit der Krone -------------------------------------------------------------------------------------------------
const [PM, PW, PT] = [35.85, 4.1, 13.2]; // Mitte und halbe Breite der Durchfahrt, Traufe
function durchfahrt(b, s) {
  const { F, lod } = b;
  const { gelb, grau, hell, rot, marmor, gold, schiefer, kamin, holz, tief } = FARBE;
  const zv = -1.3; // Wand des Verbindungsbaus
  const hint = -10;
  const [x0, x1] = [B, PM + PW - 0.25];
  // der Verbindungsbau
  const m = s * (x0 + (PM - PW - x0) / 2);
  const br = x1 - x0;
  const mb = s * (x0 + br / 2);
  F.box(mb, 0, (zv + hint) / 2, br, 5.5, zv - hint, grau, { skip: 'bt' });
  F.box(mb, 5.5, (zv + hint) / 2, br, PT - 5.5, zv - hint, gelb, { skip: 'bt' });
  b.at(m, 0, zv, 0, () => {
    F.rect(0, 5.95, L1, 2.1, 7, grau);
    fenster(b, 0, 2.1, 1.05, 2.3, { reihen: 3 }); fenster(b, 0, 6.3, 1.05, 1.32, { reihen: 1 }); fenster(b, 0, 9.55, 1.05, 2.4);
    F.box(0, 0, 0, PM - PW - x0, 1.02, 0.28, rot, { skip: 'kblr' }); F.box(0, 5.42, 0, PM - PW - x0, 0.5, 0.34, rot, { skip: 'klr', bottom: true });
  });
  F.box(mb, PT - 0.45, (zv + hint) / 2, br + 0.14, 0.45, zv - hint + 1.52, rot, { bottom: true });
  const [d0, d1, f] = [zv + 0.75, hint - 0.75, 15.7];
  b.dach(() => {
    const [l, r] = [Math.min(s * x0, s * (x1 + 0.07)), Math.max(s * x0, s * (x1 + 0.07))];
    F.quad([l, PT, d0], [r, PT, d0], [r, f, (d0 + d1) / 2], [l, f, (d0 + d1) / 2], schiefer); F.quad([r, PT, d1], [l, PT, d1], [l, f, (d0 + d1) / 2], [r, f, (d0 + d1) / 2], schiefer);
  });
  b.at(s * (x1 + 0.02), 0, 0, (s * Math.PI) / 2, () => {
    const g = u => [[-s * d0, PT + u], [(-s * (d0 + d1)) / 2, f + u], [-s * d1, PT + u]];
    F.extrude(outward(g(-0.1)), -0.3, 0, gelb, { caps: 'fb', sides: false });
    b.dach(() => F.extrude(outward([...g(0.04), ...g(-0.22).reverse()]), -0.1, 0.1, schiefer, { caps: 'fb', bottom: true })); // Ortgang
  });
  for (const [x, z] of [[31, -5.4], [39.2, -5.6]]) { F.box(s * x, 14.6, z, 0.85, 2.4, 0.85, kamin, { skip: 'b' }); b.dach(() => F.box(s * x, 17, z, 1.1, 0.22, 1.1, schiefer, { bottom: true })); }
  // der Torbau tritt vor
  b.at(s * PM, 0, 0.2, 0, () => {
    const n = lod ? 5 : 10;
    const tor = arch(0, 3.3, 0, 6.05, n);
    const giebel = [[-PW + 0.5, 0], [PW - 0.5, 0], [PW - 0.5, PT], [2.1, PT], [0, 15.1], [-2.1, PT], [-PW + 0.5, PT]];
    F.extrude(giebel, -1.45, 0, gelb, { caps: 'f', holes: [tor] });
    // die Durchfahrt: helle Wände, hinten eine Holztür
    F.rect(0, 0, -1.25, 3.6, 6.4, hell);
    for (const [x, w] of [[-0.95, 0.9], [0.75, 1.35]]) { F.rect(x, 0, -1.22, w + 0.3, 3.3, tief); F.rect(x, 0, -1.19, w, 3.1, holz); }
    F.extrude(arch(0, 3.3, 4.35, 1.7, n), -0.5, -0.45, grau, { caps: 'f', bottom: true });
    F.box(0, 4.15, -0.4, 3.3, 0.24, 0.5, rot, { skip: 'k', bottom: true });
    F.extrude(outward([[-1.15, 4.6], [1.15, 4.6], [0.7, 5], [0.45, 5.35], [0, 5.45], [-0.45, 5.35], [-0.7, 5]]), -0.45, -0.3, gold, { caps: 'f' });
    // roter Rahmen um das Tor
    const a = [arch(0, 4.5, 0, 6.7, n), arch(0, 3.3, 0, 6.05, n)];
    F.extrude([...a[0].slice(1), a[0][0], a[1][0], ...a[1].slice(1).reverse()], 0, 0.22, rot, { caps: 'f' });
    if (!lod) F.box(0, 6.35, 0.16, 0.6, 0.6, 0.4, rot, { skip: 'k', bottom: true });
    // schräge Ecken mit Pilastern
    for (const k of [-1, 1]) {
      F.box(k * 3.3, 0, 0, 1.15, PT - 0.4, 0.6, rot, { skip: 'kbt' });
      F.box(k * 3.3, 0, 0, 1.4, 1.02, 0.84, rot, { skip: 'kb' }); F.box(k * 3.3, 5.4, 0, 1.4, 0.6, 0.84, rot, { skip: 'k', bottom: true }); F.box(k * 3.3, 6.9, 0, 1.35, 0.6, 0.78, rot, { skip: 'k', bottom: true });
      F.quad(...(k > 0 ? [[PW - 0.28, 0, 0.28], [PW + 0.08, 0, -1.55], [PW + 0.08, PT - 0.4, -1.55], [PW - 0.28, PT - 0.4, 0.28]] : [[-PW - 0.08, 0, -1.55], [-PW + 0.28, 0, 0.28], [-PW + 0.28, PT - 0.4, 0.28], [-PW - 0.08, PT - 0.4, -1.55]]), rot);
      for (const [u, o] of [[1.3, 5.1], [7.8, 12.5]]) F.rect(k * 3.3, u, 0.3 + L1, 0.62, o - u, marmor);
      fenster(b, k * 1.95, 7.05, 0.72, 1.05, { reihen: 1 });
      // die Schräge des Giebels
      F.extrude(outward([[k * 4.45, PT - 0.42], [k * 4.45, PT + 0.02], [k * 2.35, PT + 0.02], [0, 15.75], [0, 15.15], [k * 2.15, PT - 0.42]]), -1.7, 0.75, rot, { caps: 'fb', bottom: true });
      b.dach(() => schraege(F, [k * 2.4, PT + 0.05], [0, 15.8], 0.77, -3, schiefer));
    }
    // das große Fenster im goldenen Rahmen
    if (!lod) F.extrude(outward([[-1.3, 9.1], [-1.25, 11.4], [-1.55, 11.9], [-1.2, 12.9], [-0.5, 13.25], [0, 13.8], [0.5, 13.25], [1.2, 12.9], [1.55, 11.9], [1.25, 11.4], [1.3, 9.1], [0.7, 8.75], [-0.7, 8.75]]), 0, L3, gold, FLACH);
    b.at(0, 0, lod ? 0 : L3, 0, () => fenster(b, 0, 9.6, 1.25, 2.7, { reihen: 3 }));
    if (!lod) { F.extrude(kreis(0, 7.75, 0.34, 0.34, 10), 0, 0.1, rot, { caps: 'f' }); F.extrude(kreis(0, 7.75, 0.17, 0.17, 8), 0.1, 0.13, tief, FLACH); }
    // Haube und Krone
    b.at(0, 0, -4.3, 0, () => {
      const acht = r => circle(r, 8);
      b.dach(() => loft(F, [[acht(3.9), PT], [acht(3.75), 14.4], [acht(3.3), 15.4], [acht(2.4), 16.1], [acht(1.5), 16.8], [acht(1.15), 17.5]], schiefer, { bottom: true }));
      F.cyl(0, 17.45, 0, 1.3, 1.3, 0.28, FARBE.eisen, { seg: 8 });
      for (let i = 0; i < (lod ? 4 : 6); i++) b.xf([0, 0, 0], [0, (i * Math.PI) / (lod ? 2 : 3), 0], 1, () => {
        const [au, inn] = [[[0.85, 17.7], [1.45, 18.1], [1.4, 18.75], [0.75, 19.5], [0.42, 20.1]], [[0.75, 17.8], [1.3, 18.15], [1.25, 18.7], [0.62, 19.45], [0.3, 20.1]]];
        F.extrude(outward([...au, ...inn.reverse()]), -0.07, 0.07, gold, { caps: 'fb', bottom: true });
      });
      F.lathe(0, 20, 0, [[0.4, 0], [0.5, 0.2], [0.8, 0.45], [0.7, 0.8], [0.25, 1]], gold, { seg: lod ? 6 : 8, bottom: true });
      F.box(0, 20.95, 0, 0.14, 0.5, 0.14, gold, { skip: 'b' }); if (!lod) F.box(0, 21.2, 0, 0.42, 0.12, 0.12, gold, { bottom: true });
    });
  });
}

// ---- Der Ehrenhof --------------------------------------------------------------------------------------------------------------------------------
/** Ein Beet: Rasen in vier Feldern mit niedriger Hecke, Kieswege, in der Mitte ein rundes Becken. */
function beet(b, x) {
  const { F, lod } = b;
  const { rasen, hecke, kies, wasser, rand } = FARBE;
  const [w, z0, z1] = [17, 12.6, 6];
  const m = (z0 + z1) / 2;
  F.box(x, 0, m, w, 0.32, z0 - z1, kies, { skip: 'b' });
  const [a, t] = [(w - 2.4) / 2, (z0 - z1 - 1.7) / 2];
  b.organisch(() => {
    for (const i of [-1, 1]) for (const k of [-1, 1]) {
      const [cx, cz] = [x + i * (0.6 + a / 2), m + k * (0.45 + t / 2)];
      F.box(cx, 0.32, cz, a, 0.5, t, hecke, { skip: 'b' });
      F.box(cx, 0.6, cz, a - 0.7, 0.26, t - 0.7, rasen, { skip: 'b' });
    }
  }, true);
  F.cyl(x, 0.2, m, 1.75, 1.7, 0.75, rand, { seg: lod ? 8 : 16 });
  F.disc(x, 0.98, m, 1.4, wasser, { seg: lod ? 8 : 16, up: true });
}

/** Das ganze Schloss. */
export const schlossBruchsal = bauwerk(46.6, 18.6, 17.2, b => {
  b.xf([0, 0, -12.6 * S - 0.1], [0, 0, 0], S, () => {
    hauptbau(b);
    mitte(b);
    vorbau(b);
    for (const s of [-1, 1]) {
      durchfahrt(b, s);
      beet(b, s * 15);
      b.at(s * (B + 0.5), 0, 0.3, s > 0 ? 0 : Math.PI, () => drache(b));
      b.at(s * (R + 0.4), 0, 0.5, s > 0 ? -Math.PI / 4 : (-3 * Math.PI) / 4, () => drache(b));
    }
  });
  platzpflaster(b.F, -23.2, 23.2, 0, -8.2);
});

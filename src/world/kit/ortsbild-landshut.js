// Landshut, die Stadt- und Stiftskirche St. Martin von Süden: links der Turm aus Backstein mit Uhr, Sonnenuhr und den beiden Kronen aus Stein am
// Helm, daneben das Langhaus mit den Kapellen zwischen den Strebepfeilern und den hohen, schmalen Fenstern darüber, rechts der Chor.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet ist in Metern, x läuft wie im Grundriss von West nach Ost, die Wand der Kapellen steht bei z = 0. Am Schluss kommt der Maßstab dazu.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, klinker, platzpflaster, sockelMitTor } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL, strebepfeiler } from './ortsbild-grossstadt.js';
import { strebe } from './ortsbild-fritzlar.js';
import { flach } from './ortsbild-landsberg.js';

const FARBE = {
  ziegel: mix(mix(FASSADE.klinker, DECKE.braun, 0.25), DECKE.tuffplatte, 0.36), blind: mix(mix(FASSADE.klinker, DECKE.braun, 0.5), HOLZ.schwarz, 0.25), rund: mix(mix(FASSADE.klinker, DECKE.braun, 0.3), DECKE.tuffplatte, 0.36), weiss: mix(FASSADE.nebel, FASSADE.creme, 0.4),
  fries: mix(FASSADE.creme, FASSADE.kalk, 0.45), stein: mix(FASSADE.travertin, FASSADE.kiesel, 0.45), sockel: mix(FASSADE.kiesel, STEIN.bruch, 0.4), dach: mix(DECKE.rot, FASSADE.ziegelrot, 0.4), rinne: mix(FASSADE.blech, HOLZ.schwarz, 0.45),
  blei: mix(FASSADE.stahl, P.ink, 0.5), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), helm: mix(mix(DECKE.blechgruen, LACK.graphit, 0.7), P.ink, 0.25), gruen: mix(DECKE.blechgruen, LACK.graphit, 0.45), krone: mix(FASSADE.zink, P.ink, 0.62), gold: P.gold,
  ziffer: mix(LACK.graphit, P.ink, 0.6), blatt: mix(FASSADE.frost, FASSADE.weiss, 0.4), blau: mix(LACK.kornblume, LACK.taube, 0.3), rot: mix(LACK.weinrot, FASSADE.ziegelrot, 0.4), putz: mix(PUTZ.weiss[0], FASSADE.nebel, 0.35), figur: mix(FASSADE.sandstein, LACK.lachs, 0.35), tuer: mix(HOLZ.dunkel, HOLZ.schwarz, 0.4),
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

const S = 0.45;
const T = 29.7; // Traufe
/** Alles über der Traufe ist um knapp ein Viertel gestaucht, sonst wäre der 130 m hohe Turm auch in diesem Maßstab zu hoch für den Platz. */
const STAUCHUNG = 0.767;
const H = y => (y <= T ? y : T + (y - T) * STAUCHUNG);
const JOCH = 5.74;
const jochX = i => -19.8 + i * JOCH; // Mitte der Fenster im Langhaus, i = 0 … 8
const WAND = -2.6; // die hohe Wand des Langhauses, davor die Kapellen
const TRAUFE = 10.45; // der Vorhallen über den beiden Portalen
const LH = { x0: -23.6, x1: 29.9, nord: -25.2, mitte: -13.9, first: H(50.3) };
const CHOR = [[29.6, -6.8], [46.9, -6.8], [50.4, -11.4], [50.4, -16.4], [46.9, -21], [29.6, -21]];
const TURM = { x: -30.3, z: -14.3, r: 6.2 };
const achteck = a => chamfer(2 * a, 2 * a, a * (2 - Math.SQRT2));

/** Gotisches Fenster: weißes Gewände, Bleiglas, Stäbe zwischen den Bahnen, im Bogen Maßwerk. Fuß bei y, r: Breite des Gewändes. */
function masswerk(b, x, y, w, h, bahnen, r = 0.34, wo = 0) {
  const { F, G, lod } = b;
  const { weiss, blei, rinne } = FARBE;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, w + 2 * r, y - 0.04, h + r + 0.04, n, true), 0, 0.1, weiss, { caps: 'f', sides: !lod, holes: [arch(x, w, y, h, n, true)] });
  G.extrude(arch(x, w, y, h, n, true), 0.014, 0.028, blei, { ...EBEN, licht: b.brennt(wo + x, y) });
  F.frust(x, y - 0.3, 0, w + 2 * r + 0.1, 0.4, w + 2 * r, 0.14, 0.28, rinne, VORN);
  if (lod) return;
  const bogen = Math.min(w * 0.95, h * 0.45); // so hoch ist der Teil mit dem Maßwerk
  const k = y + h - bogen;
  const s = w / bahnen;
  for (let i = 1; i < bahnen; i++) F.rect(x - w / 2 + i * s, y, 0.04, 0.09, h - bogen + 0.1, weiss);
  for (let i = 0; i < bahnen; i++) F.extrude(arch(x - w / 2 + (i + 0.5) * s, s * 0.98, k - s * 0.45, s * 0.95, 4, true), 0.03, 0.043, weiss, { ...EBEN, holes: [arch(x - w / 2 + (i + 0.5) * s, s * 0.72, k - s * 0.44, s * 0.76, 4, true)] });
  const ring = (u, v, q) => F.extrude(circle(q, 10, x + u, v), 0.03, 0.046, weiss, { ...EBEN, holes: [circle(q * 0.68, 10, x + u, v)] });
  if (bahnen > 3) { ring(-w * 0.2, k + bogen * 0.34, w * 0.13); ring(w * 0.2, k + bogen * 0.34, w * 0.13); ring(0, k + bogen * 0.6, w * 0.13); }
  else { ring(-w * 0.17, k + bogen * 0.33, w * 0.155); ring(w * 0.17, k + bogen * 0.33, w * 0.155); ring(0, k + bogen * 0.63, w * 0.14); }
  const m = Math.round((h - bogen) / 1.25);
  for (let i = 1; i < m; i++) F.rect(x, y + (i * (h - bogen)) / m, 0.034, w - 0.02, 0.05, rinne);
}
/** Kleines dunkles Fenster mit Spitzbogen und hellem Rand. */
function luke(b, x, y, w, h, r = 0.14, farbe = FARBE.weiss) {
  const { F, lod } = b;
  F.extrude(arch(x, w + 2 * r, y - r, h + 2 * r, lod ? 2 : 5, true), 0, 0.05, farbe, EBEN);
  F.extrude(arch(x, w, y, h, lod ? 2 : 5, true), 0.05, 0.07, FARBE.tief, EBEN);
}
/** Strebepfeiler vor der Wand z = 0, Mitte x, w breit. stufen von unten: [bis zu dieser Höhe, so weit steht er vor]; auf jeder Stufe liegt eine helle Schräge. */
function pfeiler(b, x, w, stufen) {
  const { F, lod } = b;
  const p = [[stufen[0][1], 0]];
  for (const [i, [bis, vor]] of stufen.entries()) {
    const dann = stufen[i + 1]?.[1] ?? 0;
    const h = Math.max(0.2, (vor - dann) * 0.95);
    p.push([vor, bis - h], [dann, bis]);
    if (lod && i < stufen.length - 1 && i % 2) continue;
    const e = 0.04;
    F.quad([x - w / 2 - e, bis - h - 0.12, vor + e], [x + w / 2 + e, bis - h - 0.12, vor + e], [x + w / 2 + e, bis + e, dann + e], [x - w / 2 - e, bis + e, dann + e], FARBE.weiss);
    F.rect(x, bis - h - 0.42, vor + e, w + 2 * e, 0.3, FARBE.weiss);
  }
  b.at(x, 0, 0, 0, () => strebepfeiler(b, p, w, FARBE.ziegel));
}
/** Der Fries unter der Traufe: heller Stein mit dunklem Muster, von x0 bis x1. hell: am Chor ist er heller. */
function fries(b, x0, x1, hell) {
  const { F, lod } = b;
  const { fries: ton, tief, blind, weiss, rinne } = FARBE;
  const w = x1 - x0;
  const m = (x0 + x1) / 2;
  F.box(m, 27.55, 0.03, w, 1.7, 0.08, ton, { skip: 'klrtb' });
  F.box(m, 27.4, 0.08, w, 0.18, 0.18, weiss, { skip: 'klr', bottom: true });
  F.box(m, 29.22, 0.16, w, 0.34, 0.34, weiss, { skip: 'klr', bottom: true });
  b.dach(() => F.box(m, 29.45, 0.56, w, 0.22, 0.24, rinne, { bottom: true })); // (unter dem Dachrand, höher kam sie aus den Ziegeln)
  const n = Math.max(2, Math.round(w / (lod ? 2.9 : 1.05)));
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * s;
    if (hell) { flach(b, [[-s * 0.4, 0], [0, 0.22], [s * 0.4, 0], [0, -0.22]], x, 28.4 + (i % 2 ? 0.3 : -0.3), 0.085, blind); continue; }
    flach(b, [[-s * 0.33, 0], [0, 0.6], [s * 0.33, 0], [0, -0.6]], x, 28.4, 0.085, tief);
    if (!lod) for (const k of [-1, 1]) flach(b, [[-s * 0.3, 0.62 * k], [s * 0.3, 0.62 * k], [0, 0.18 * k]], x + s / 2 - (i === n - 1 ? s : 0) * 0, 28.4, 0.087, i === n - 1 ? ton : tief);
  }
}
/** Schleppgaube, wie sie in den großen Dächern sitzen: dunkle Öffnung unter einem schmalen Dach. y: Höhe, z: dort das Dach, k: seine Neigung. */
function schlepp(b, x, y, z, k, w = 0.7) {
  const { F } = b;
  F.box(x, y - 0.1, z - 0.35, w, 0.62, 0.95, FARBE.dach, { skip: 'kbt' });
  F.rect(x, y + 0.02, z + 0.14, w - 0.16, 0.4, FARBE.tief);
  const [u, o] = [[y + 0.5, z + 0.3], [y + 0.5 + 1.9, z - (2.4 + 0.06) / k]];
  b.dach(() => F.quad([x - w / 2 - 0.12, u[0], u[1]], [x + w / 2 + 0.12, u[0], u[1]], [x + w / 2, o[0], o[1]], [x - w / 2, o[0], o[1]], FARBE.dach));
}

/** Eine Wand von Punkt p nach q (im Grundriss gegen den Uhrzeiger von oben), darin fn mit x von der Mitte. */
function wandstueck(b, [ax, az], [ex, ez], fn) {
  const l = Math.hypot(ex - ax, ez - az);
  b.at((ax + ex) / 2, 0, (az + ez) / 2, Math.atan2(-(ez - az), ex - ax), () => fn(l));
}

// ---- Das Langhaus -----------------------------------------------------------------------------------------------------------------------------------
function kapellen(b) {
  const { F, lod } = b;
  const { ziegel, weiss, sockel, dach, rinne } = FARBE;
  const [x0, x1] = [-27.9, 27.3];
  F.extrude([[x0, 0], [x1, 0], [x1, 9.4], [x0, 9.4]], -0.02, 0, ziegel, { ...EBEN, holes: [[2, 1.83], [6, 2.25]].map(([i, q]) => [[-q, 0.5], [q, 0.5], [q, 8.9], [-q, 8.9]].map(([x, y]) => [x + jochX(i), y])) });
  for (const [s, x] of [[-1, x0], [1, x1]]) b.at(x, 0, 0, (s * Math.PI) / 2, () => F.poly([[s > 0 ? 0 : 2.6 * -1, 0, 0], [s > 0 ? 2.6 : 0, 0, 0], [s > 0 ? 2.6 : 0, s > 0 ? 11.4 : 9.3, 0], [s > 0 ? 0 : -2.6, s > 0 ? 9.3 : 11.4, 0]], ziegel));
  // Sockel, Streifen und Pultdach laufen von einer Ecke zum Portal, zwischen den Portalen und weiter bis zur anderen Ecke
  for (const [l, r] of [[x0 - 0.06, jochX(2) - 3.1], [jochX(2) + 3.1, jochX(6) - 3.1], [jochX(6) + 3.1, x1 + 0.06]]) {
    const [m, w] = [(l + r) / 2, r - l];
    F.box(m, 0, 0.1, w, 0.75, 0.24, sockel, { skip: 'kb' });
    F.box(m, 0.75, 0.06, w - 0.02, 0.6, 0.16, ziegel, { skip: 'kbt' });
    F.box(m, 1.35, 0.1, w, 0.16, 0.24, weiss, VORN);
    F.box(m, 8.1, 0.06, w, 0.14, 0.16, weiss, VORN);
    F.box(m, 9.02, 0.12, w, 0.26, 0.28, weiss, VORN);
    b.dach(() => F.box(m, 9.16, 0.36, w, 0.2, 0.2, rinne, { bottom: true }));
    // das Dach der Kapellen lehnt sich an die hohe Wand
    b.dach(() => F.quad([l - 0.04, 9.32, 0.4], [r + 0.04, 9.32, 0.4], [r + 0.04, 11.6, WAND - 0.02], [l - 0.04, 11.6, WAND - 0.02], dach), DACH);
  }
  for (let i = 0; i < 9; i++) if (i !== 2 && i !== 6) masswerk(b, jochX(i), 3, 3.3, 4.45, 5, 0.32, 40);
  if (!lod) for (let i = 0; i < 9; i++) if (i !== 2 && i !== 6) schlepp(b, jochX(i), 9.75, -0.1, 0.76, 0.8);
}
/**
 * Vorhalle vor einem Seitenportal aus hellem Stein, links und rechts gleich. ecken: die rechte Hälfte des Grundrisses von der Mitte nach außen, bogen:
 * für jede Fläche dazwischen der untere Rand als [Abstand von der Mitte, Höhe]. Auf jeder Fläche ruft es schmuck(s, k, u, l) auf: s Seite, k Nummer der
 * Fläche, u rechnet den Abstand von der Mitte in das x der Fläche um, l ist ihre Länge.
 */
function vorhalle(b, ecken, bogen, schmuck) {
  const { F, lod } = b;
  const { stein, dach, rinne, sockel } = FARBE;
  const [r, zr] = ecken.at(-1);
  for (const s of [-1, 1]) {
    for (let k = 0; k + 1 < ecken.length; k++) {
      const [i, o] = [ecken[k], ecken[k + 1]];
      const [p, q] = s > 0 ? [i, o] : [[-o[0], o[1]], [-i[0], i[1]]];
      wandstueck(b, p, q, l => {
        const u = x => s * (((x - i[0]) / (o[0] - i[0])) * l - l / 2);
        F.extrude(outward([[i[0], TRAUFE], ...bogen[k], ...(o[0] === r ? [[r, 0]] : []), [o[0], TRAUFE]].map(([x, y]) => [u(x), y])), -0.3, 0, stein, { bottom: true });
        F.box(0, TRAUFE - 0.3, 0.05, l, 0.28, 0.16, stein, VORN);
        schmuck(s, k, u, l);
      });
    }
    // Seitenwand, das Dach mit seiner Rinne und das Fallrohr
    b.at(s * r, 0, 0, (s * Math.PI) / 2, () => F.poly((s > 0 ? [[-zr, 0], [-WAND, 0], [-WAND, 11.2], [-zr, TRAUFE]] : [[WAND, 0], [zr, 0], [zr, TRAUFE], [WAND, 11.2]]).map(([x, y]) => [x, y, 0]), stein));
    if (!lod) { F.rod([s * 3.36, 1.6, 0.16], [s * 3.36, 8.7, 0.16], 0.075, rinne, { seg: 4 }); F.frust(s * 3.36, 8.6, 0.16, 0.18, 0.18, 0.4, 0.36, 0.4, FARBE.gruen, { bottom: true }); }
  }
  const e = 0.34;
  const rand = [...ecken.slice(1).reverse().map(([x, z]) => [-x, z]), ...(ecken.length > 2 ? [] : [ecken[0]]), ...ecken.slice(1)].map(([x, z]) => [x + Math.sign(x) * (Math.abs(x) === r ? e : 0.1), z + e]);
  const [hl, hr] = [[-r - e, 11.3, WAND], [r + e, 11.3, WAND]];
  const y = TRAUFE + 0.06;
  F.poly([[-r - e, WAND], ...rand, [r + e, WAND]].map(([x, z]) => [x, TRAUFE - 0.02, z]).reverse(), rinne);
  for (let i = 0; i + 1 < rand.length; i++) wandstueck(b, rand[i], rand[i + 1], l => F.box(0, TRAUFE - 0.06, -0.04, l + 0.1, 0.2, 0.18, rinne, { bottom: true }));
  const R = rand.map(([x, z]) => [x, y, z]);
  const m = R.length >> 1; // die Spitze oder die rechte vordere Ecke
  b.dach(() => {
    if (R.length === 3) { const h = [0, 11.55, WAND]; F.tri(R[0], R[1], h, dach); F.tri(R[1], R[2], h, dach); F.tri(R[0], h, hl, dach); F.tri(R[2], hr, h, dach); } else { F.tri(R[0], R[1], hl, dach); F.quad(R[m - 1], R[m], hr, hl, dach); F.tri(R[m], R[m + 1], hr, dach); }
  }, DACH);
  for (const s of [-1, 1]) { const [v, h, f] = [[s * (r + e), y, zr + e], s > 0 ? hr : hl, [s * (r + e), TRAUFE - 0.02, WAND]]; F.tri(...(s > 0 ? [v, f, h] : [v, h, f]), rinne); }
  F.box(0, 0, 0.98, 4.5, 0.42, 1.1, sockel, { skip: 'kb' });
}
/** Was hinter der Vorhalle liegt: die hellen Seiten, hinten der Bogen mit dem Relief und die Tür. w: halbe Breite, tw: Breite der Tür, th: ihre Höhe. */
function halle(b, w, tw, th, gewoelbe) {
  const { F, lod } = b;
  const { stein, weiss, tuer, sockel, blei } = FARBE;
  const n = lod ? 4 : 9;
  const [schatten, dunkel] = [0.3, 0.55].map(m => mix(stein, FASSADE.schiefer, m)); // unter dem Dach liegt alles im Schatten
  for (const s of [-1, 1]) b.at(s * w, 0, 0, (-s * Math.PI) / 2, () => F.rect(s * -0.65, 0.4, 0, 1.75, 8.6, schatten));
  F.extrude([[-w, 0.4], [w, 0.4], [w, 8.95], [-w, 8.95]], -1.89, -1.5, schatten, { caps: 'f', holes: [arch(0, tw + 0.8, 0.5, th + 3, n, true)] });
  F.extrude(arch(0, tw + 0.82, 0.5, th + 3.02, n, true), -1.9, -1.88, dunkel, EBEN);
  F.extrude(arch(0, tw + 0.1, th + 1, 2, n, true), -1.88, -1.84, blei, EBEN);
  F.box(0, th + 0.6, -1.8, tw + 0.3, 0.36, 0.2, weiss, VORN);
  F.box(0, 0.5, -1.82, tw, th, 0.12, tuer, { skip: 'kb' });
  F.box(0, 0, -0.4, 2 * w, 0.62, 3, sockel, { skip: 'kblr' });
  F.quad([-w, 8.9, -1.5], [w, 8.9, -1.5], [w, 8.9, 0.4], [-w, 8.9, 0.4], gewoelbe);
}
/** Kreuzblume oder Fiale: schmaler Schaft mit Spitze, y0 bis y1. */
const fialchen = (b, x, y0, y1, z = 0.09) => b.F.frust(x, y0, z, 0.42, 0.28, 0.08, 0.06, y1 - y0, FARBE.weiss, { skip: 'k', bottom: true });
/** Das südwestliche Portal: Die Vorhalle springt wie ein Keil vor, unter dem Dach steht auf jeder Seite eine Reihe kleiner Figuren. */
function bauernportal(b) {
  const { F, lod } = b;
  const { stein, weiss, figur } = FARBE;
  const offen = [[0, 7.5], [0.62, 6.85], [1.2, 6.05], [1.6, 5.1], [1.83, 3.9], [1.83, 0]];
  const kiel = [[0, 9.85], [0.45, 8.5], [1.15, 7.5], [1.95, 6.3], [2.3, 5], [2.3, 1.4]];
  halle(b, 1.83, 1.8, 2.75, stein);
  vorhalle(b, [[0, 0.95], [3.1, 0.12]], [offen], (s, _k, u) => {
    F.extrude(outward([...kiel, ...[[1.95, 1.4], [1.95, 4.9], [1.65, 5.9], [0.9, 7], [0, 8.1]]].map(([x, y]) => [u(x), y])), 0, 0.14, weiss, { caps: 'f' });
    F.box(u(2.7), 0, 0.08, 0.8, 1.4, 0.26, stein, { skip: 'kb' });
    F.box(u(2.75), 1.4, 0.05, 0.32, 4, 0.18, weiss, { skip: 'kbt' });
    fialchen(b, u(2.75), 6.5, 9.2);
    if (lod) return;
    F.box(u(2.75), 5.2, 0.16, 0.38, 1.25, 0.26, figur, VORN);
    for (let i = 0; i < 6; i++) { // die Figuren unter ihren Baldachinen, darunter schmale Stäbe
      const x = u(0.55 + i * 0.36);
      F.box(x, 9, 0.09, 0.2, 0.72, 0.18, figur, VORN);
      F.frust(x, 9.76, 0.08, 0.3, 0.26, 0.1, 0.1, 0.34, weiss, VORN);
      if (i > 1) F.box(u(0.73 + i * 0.36), 7.1 - i * 0.12, 0.03, 0.06, 1.7 + i * 0.12, 0.06, weiss, VORN);
    }
  });
  // über der Spitze steht eine Figur unter einem Baldachin
  F.box(0, 9.5, 1.22, 0.46, 1.6, 0.56, stein, { bottom: true });
  F.frust(0, 11.1, 1.22, 0.46, 0.42, 0.14, 0.14, 0.42, stein, { skip: 'b' });
}
/** Das südöstliche Portal: Der Rand springt zweimal vor, an jeder Ecke sitzt die Spitze eines Kielbogens, dazwischen hängt ein Schlussstein. */
function taufportal(b) {
  const { F, lod } = b;
  const { weiss, stein, putz } = FARBE;
  const ocker = mix(FASSADE.lehm, putz, 0.15);
  halle(b, 2.25, 2.3, 3.4, ocker);
  const innen = [[0, 6.3], [0.55, 6.85], [1.05, 7.5], [1.5, 8.2]];
  const aussen = [[1.5, 8.2], [1.82, 7.4], [2.1, 6.4], [2.25, 5.2], [2.25, 0]];
  vorhalle(b, [[0, 0.5], [1.5, 1], [3.1, 0.12]], [innen, aussen], (s, k, u, l) => {
    const band = k ? [[1.5, 9.35], [1.85, 8.3], [2.25, 7.1], [2.62, 5.4], [2.62, 1.4], [2.3, 1.4], ...aussen.slice(0, -1).reverse()] : [[0, 6.75], [0.5, 7.3], [1, 8.05], [1.5, 9.35], ...innen.slice().reverse()];
    F.extrude(outward(band.map(([x, y]) => [u(x), y])), 0, 0.12, weiss, { caps: 'f' });
    F.box(0, 9.38, 0.06, l, 0.16, 0.2, weiss, VORN); // darüber ein Band mit Maßwerk
    if (!lod) for (let i = 0; i < 4; i++) flach(b, [[-0.15, 0], [0, 0.26], [0.15, 0], [0, -0.26]], (i - 1.5) * (l / 4), 9.83, 0.012, mix(stein, FASSADE.schiefer, 0.45));
    if (!k) return;
    F.box(u(2.86), 0, 0.08, 0.5, 1.4, 0.26, stein, { skip: 'kb' });
    F.frust(u(2.86), 4.5, 0.12, 0.16, 0.14, 0.44, 0.34, 0.45, weiss, VORN);
    fialchen(b, u(2.86), 6.3, 8.6);
  });
  F.frust(0, 6.02, 0.5, 0.14, 0.14, 0.42, 0.42, 0.4, weiss, { bottom: true });
}
function langhaus(b) {
  const { F, lod } = b;
  const { ziegel, putz, dach } = FARBE;
  const { x0, x1, nord, mitte, first } = LH;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  kapellen(b);
  b.at(0, 0, WAND, 0, () => {
    F.rect(m, 0, 0, w, T, ziegel);
    for (let i = 0; i < 9; i++) masswerk(b, jochX(i), 13.1, 2.35, 13.6, 3);
    for (let i = 0; i < 10; i++) pfeiler(b, jochX(i) - JOCH / 2, i === 9 ? 1.5 : 1.1, [[16.4, 2.62], [27.5, 2.1]]);
    fries(b, x0, x1, false);
  });
  for (const i of [2, 6]) b.at(jochX(i), 0, 0, 0, () => (i === 2 ? bauernportal : taufportal)(b));
  b.at(m, 0, nord, Math.PI, () => F.rect(0, 0, 0, w, T, ziegel));
  // das hohe Dach und seine Giebelwände, im Osten weiß verputzt
  const r = WAND - mitte + 0.72;
  const [u, k] = [T - 0.12, (first - T + 0.12) / r];
  b.dach(() => { F.quad([x0 - 0.1, u, mitte + r], [x1 - 0.2, u, mitte + r], [x1 - 0.2, first, mitte], [x0 - 0.1, first, mitte], dach); F.quad([x1 - 0.2, u, mitte - r], [x0 - 0.1, u, mitte - r], [x0 - 0.1, first, mitte], [x1 - 0.2, first, mitte], dach); }, DACH);
  b.dach(() => F.box(m, first - 0.05, mitte, w - 0.2, 0.18, 0.3, dach));
  const h = WAND - mitte;
  const giebel = [[-h, T - 0.3], [h, T - 0.3], [0, first - 0.2]];
  b.at(x0, 0, mitte, -Math.PI / 2, () => { F.rect(0, 0, 0, 2 * h, T, ziegel); F.extrude(giebel, -0.1, 0.02, ziegel, { caps: 'f' }); });
  b.at(x1, 0, mitte, Math.PI / 2, () => {
    F.rect(0, 0, 0, 2 * h, T, ziegel);
    F.extrude([[-h - 0.5, T], [h + 0.5, T], [0, first + 0.25]], -0.4, 0.03, putz, { bottom: true });
    // im Osten endet das Seitenschiff mit einem eigenen hohen Fenster
    masswerk(b, 2.1 - h, 14, 2.1, 12.4, 3, 0.32, 17);
    F.rect(2.1 - h, 27.6, 0.04, 4.2, 1.7, FARBE.fries);
    for (const [x, y] of [[-0.9, first - 3.6], [-3.4, first - 6.4]]) b.at(0, 0, 0.03, 0, () => luke(b, x, y, 0.5, 1.6, 0.1, FARBE.fries));
  });
  if (lod) return;
  const z = y => mitte + r - (y - u) / k;
  for (const [x, y] of [[-18.5, 32], [-10, 32], [4.4, 32], [14.6, 32.3], [20.8, 32.3], [-3.8, 38.6], [13.2, 38.6]]) schlepp(b, x, y, z(y), k, 0.95);
}

// ---- Der Chor -----------------------------------------------------------------------------------------------------------------------------------------
/** Offener Bogen in einem weißen Anbau am Chor, unten ein niedriges Gitter aus Eisen. */
function bogengang(b) {
  const { F, lod } = b;
  const { putz, weiss, rinne } = FARBE;
  const n = lod ? 4 : 8;
  F.extrude(arch(0, 3.3, 0.9, 4.9, n), 0, 0.12, weiss, { caps: 'f', sides: !lod, holes: [arch(0, 2.9, 0.9, 4.65, n)] });
  F.extrude(arch(0, 2.92, 0.9, 4.67, n), 0.01, 0.03, mix(putz, FASSADE.schiefer, 0.55), EBEN);
  for (const y of lod ? [2.2] : [1.4, 2.2]) F.box(0, y, 0.1, 2.9, 0.09, 0.08, rinne, VORN);
  if (!lod) for (let i = 0; i < 11; i++) F.rod([-1.3 + i * 0.26, 0.9, 0.1], [-1.3 + i * 0.26, 2.35, 0.1], 0.035, rinne, { seg: 3 });
}
function chor(b) {
  const { F, lod } = b;
  const { ziegel, dach, weiss, putz, rinne, sockel } = FARBE;
  const first = H(43.4);
  const [xs, zs] = [43.4, LH.mitte];
  loft(F, [[CHOR, 0], [CHOR, T]], ziegel, { top: false });
  wandstueck(b, CHOR[0], CHOR[1], l => {
    const x = X => X - CHOR[0][0] - l / 2;
    for (const [X, y] of [[35.8, 16], [40.8, 12.3], [45, 12.3]]) masswerk(b, x(X), y, X > 44 ? 1.9 : 2.2, 26.7 - y, 3, 0.32, 22);
    for (const X of [33.3, 38.4, 43.2]) pfeiler(b, x(X), 1, [[17.5, 1.75], [27.4, 1.4]]);
    fries(b, x(30.2), l / 2, true);
  });
  for (let i = 1; i < 4; i++) wandstueck(b, CHOR[i], CHOR[i + 1], l => { if (i < 3) masswerk(b, 0, 12.3, 2.1, 14.4, 3, 0.32, 30 + i); fries(b, -l / 2, l / 2, true); });
  // an den Ecken stehen die Strebepfeiler schräg
  for (const [i, a] of [[1, 0.42], [2, 1.24], [3, 1.9]]) b.at(CHOR[i][0], 0, CHOR[i][1], a, () => b.at(0, 0, -0.1, 0, () => pfeiler(b, 0, 1, [[17.5, 1.7], [27.4, 1.35]])));
  const e = 0.75;
  const T1 = T - 0.12;
  const rand = [[29.6, -6.8 + e], [47.25, -6.8 + e], [50.4 + e, -11.15], [50.4 + e, -16.65], [47.25, -21 - e], [29.6, -21 - e]].map(([x, z]) => [x, T1, z]);
  const [s, w] = [[xs, first, zs], [29.7, first, zs]];
  F.poly([...rand].reverse().map(([x, y, z]) => [x, y - 0.03, z]), rinne); // die Unterseite der Traufe
  b.dach(() => { F.quad(rand[0], rand[1], s, w, dach); F.tri(rand[1], rand[2], s, dach); F.tri(rand[2], rand[3], s, dach); F.tri(rand[3], rand[4], s, dach); F.quad(rand[4], rand[5], w, s, dach); }, DACH);
  b.dach(() => F.box((xs + 29.8) / 2, first - 0.06, zs, xs - 29.8, 0.16, 0.26, dach));
  if (!lod) { const k = (first - T1) / (7.1 + e); for (const [x, y] of [[36.2, 32], [43, 32]]) schlepp(b, x, y, -6.8 + e - (y - T1) / k, k, 0.9); }
  // die niedrigen Anbauten: erst ein Pultdach am Langhaus, dann drei kleine Zeltdächer
  F.box(34.2, 0, -4, 8.8, 9.2, 5.6, ziegel, { skip: 'kbt' });
  b.dach(() => F.quad([29.7, 9.1, -0.85], [38.8, 9.1, -0.85], [38.8, 15.2, -6.75], [29.7, 15.2, -6.75], dach), DACH);
  for (const s1 of [38.6]) b.at(s1, 0, 0, Math.PI / 2, () => F.poly([[1.2, 9.1, 0], [6.8, 9.1, 0], [6.8, 14.9, 0]], ziegel));
  F.box(34.2, 8.86, -1.06, 9, 0.24, 0.4, weiss, VORN);
  F.box(34.2, 0, -1.16, 8.9, 1, 0.16, sockel, { skip: 'kb' });
  b.at(0, 0, -1.2, 0, () => { for (const x of [32.2, 36.2]) masswerk(b, x, 3, 1.5, 3.7, 3, 0.22, 8); });
  for (const [i, x] of [40.9, 45.3, 49.5].entries()) {
    const [zv, r] = [-3.3 - i * 0.6 - (i === 2 ? 2.2 : 0), 2.02];
    const tiefe = 5;
    F.box(x, 0, zv - tiefe / 2, 2 * r, 6.9, tiefe, putz, { skip: 'kbt' });
    F.box(x, 0, zv - tiefe / 2 + 0.06, 2 * r + 0.12, 1.3, tiefe, sockel, { skip: 'kb' });
    F.box(x, 6.62, zv - tiefe / 2 + 0.16, 2 * r + 0.3, 0.26, tiefe, rinne, VORN);
    const o = [x, 11.6, zv - 2.3];
    const p = [[x - r - 0.3, 6.84, zv + 0.4], [x + r + 0.3, 6.84, zv + 0.4], [x + r + 0.3, 6.84, zv - tiefe], [x - r - 0.3, 6.84, zv - tiefe]];
    F.quad(...[3, 2, 1, 0].map(k => [p[k][0], 6.8, p[k][2]]), rinne);
    b.dach(() => { F.tri(p[0], p[1], o, dach); F.tri(p[1], p[2], o, dach); F.tri(p[2], p[3], o, dach); F.tri(p[3], p[0], o, dach); }, DACH);
    b.at(x, 0, zv, 0, () => (i < 2 ? bogengang(b) : masswerk(b, 0, 2.6, 1.7, 3, 3, 0.2, 9)));
  }
}

// ---- Der Turm ------------------------------------------------------------------------------------------------------------------------------------------
/** Uhr der Südseite: weißer Ring mit schwarzen Ziffern, in der Mitte schaut der Backstein durch, die Zeiger sind vergoldet. */
function uhr(b, y, r) {
  const { F, lod } = b;
  const { ziffer, gold, blind } = FARBE;
  const n = lod ? 10 : 28;
  F.extrude(circle(r * 1.05, n, 0, y), 0.16, 0.2, ziffer, { caps: 'f', holes: [circle(r * 0.52, n, 0, y)] });
  F.extrude(circle(r, n, 0, y), 0.2, 0.22, FARBE.blatt, { ...EBEN, holes: [circle(r * 0.56, n, 0, y)] });
  F.extrude(circle(r * 0.54, n, 0, y), 0.02, 0.03, blind, EBEN);
  b.at(0, y, 0.225, 0, () => {
    for (let i = 0; i < 12; i++) if (!lod || i % 3 === 0) {
      const a = (i * Math.PI) / 6;
      b.xf([0, 0, 0], [0, 0, -a], 1, () => { for (const x of i % 3 === 0 ? [-0.17, 0.17] : [-0.14, 0.14]) F.rect(x, r * 0.62, 0, 0.17, r * 0.32, ziffer); });
    }
    strebe(b, 0, 0, r * 0.3, -r * 0.42, gold, 0.26);
    b.at(0, 0, 0.02, 0, () => strebe(b, -0.3, 0.08, r * 0.86, -0.04, gold, 0.2));
  });
}
/** Die Sonnenuhr am Turm: heller Rahmen, blaues Mittelfeld mit goldener Sonne, rot-weißer Ring für die Stunden. */
function sonnenuhr(b, y) {
  const { F, lod } = b;
  const { fries: ton, weiss, blau, rot, gold } = FARBE;
  F.box(0, y, 0.08, 4, H(47.6) - H(43), 0.2, ton, VORN);
  const h = H(47.6) - H(43) - 0.4;
  F.rect(0, y + 0.2, 0.19, 3.5, h, weiss);
  F.rect(0, y + h * 0.36, 0.2, 2.1, h * 0.62, blau);
  F.rect(0, y + 0.24, 0.2, 3.3, h * 0.2, rot);
  if (lod) return;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.rect(s * 1.4, y + h * 0.32 + i * h * 0.17, 0.2, 0.55, h * 0.08, i % 2 ? rot : FARBE.ziffer);
  F.extrude(circle(0.42, 10, 0, y + h * 0.82), 0.2, 0.215, gold, EBEN);
  F.rod([0, y + h * 0.82, 0.2], [0, y + h * 0.4, 0.75], 0.03, FARBE.ziffer, { seg: 3 });
}
/** Helles Gesims rings um den Turm, bei der Höhe y des Originals. */
const gurt = (b, y, r, h = 0.26, farbe = FARBE.weiss) => b.F.box(0, H(y), 0, 2 * r, h, 2 * r, farbe, { bottom: true });
/** Eine Seite des viereckigen Unterbaus, die Wand bei z = 0. ab: darunter verdecken Kapelle oder Dach die Wand. */
function unterbau(b, ab, mit) {
  const { F, lod } = b;
  const { weiss, blind, fries: ton } = FARBE;
  const feld = (x, w, y0, y1) => F.extrude(arch(x, w, H(y0), H(y1) - H(y0), lod ? 2 : 5, true), 0.004, 0.016, blind, EBEN);
  if (ab < 21) {
    // hohes Blendfenster zwischen schmalen Blenden, darüber ein Bogenfries
    for (const x of lod ? [-3.2, 3.2] : [-3.55, -2.15, 2.15, 3.55]) feld(x, lod ? 2 : 0.95, 21.2, 29.2);
    F.extrude(arch(0, 2.1, 21, 7.4, lod ? 3 : 6, true), 0, 0.1, weiss, { caps: 'f', sides: !lod, holes: [arch(0, 1.5, 21.3, 6.7, lod ? 3 : 6, true)] });
    feld(0, 1.5, 21.3, 28);
    if (!lod) { F.rect(0, 21.3, 0.04, 0.14, 5.6, weiss); for (let i = 0; i < 6; i++) F.extrude(arch(-3.4 + i * 1.36, 1.36, 29.6, 0.9, 4, true), 0.03, 0.06, weiss, { ...EBEN, holes: [arch(-3.4 + i * 1.36, 1.04, 29.6, 0.66, 4, true)] }); }
  }
  if (ab < 40) {
    for (let i = 0; i < 5; i++) { const x = -3.32 + i * 1.66; feld(x, 1.1, 32.2, 40.6); if (!lod && i < 4) F.box(x + 0.83, H(36), 0.12, 0.3, 0.5, 0.24, weiss, VORN); }
    for (const s of [-1, 1]) luke(b, s * 3.32, H(32.3), 0.5, 1.2, 0.14);
    if (!lod) for (const s of [-1, 1]) luke(b, s * 1.66, H(38), 0.42, 1.2, 0.02, blind);
    for (let i = 0; i < 5; i++) { const x = -3.32 + i * 1.66; F.box(x, H(41), 0.05, 1.3, 0.85, 0.12, ton, VORN); if (!lod) flach(b, [[-0.4, 0], [0, 0.26], [0.4, 0], [0, -0.26]], x, H(41) + 0.42, 0.125, blind); }
  }
  if (mit === 'sonne') b.at(0, 0, 0, 0, () => sonnenuhr(b, H(43)));
  if (!lod) for (const s of [-1, 1]) feld(s * 3.2, 1.3, 42.9, 48);
  // Blendarkade unter dem Umgang, in der Mitte zwei kleine Fenster
  for (let i = 0; i < 5; i++) feld(-3.32 + i * 1.66, 1.2, 49.2, 53.5);
  for (const s of [-1, 1]) luke(b, s * 0.8, H(50.4), 0.5, 1.2, 0.06, FARBE.tief);
}
/** Eine der acht Seiten des Achtecks. haupt: die vier breiten Seiten mit Öffnung, Uhr und Fenstern. */
function achteckseite(b, haupt, mitUhr) {
  const { F, lod } = b;
  const { weiss, blind, tief, rund } = FARBE;
  if (haupt) {
    F.extrude(arch(0, 2.3, H(54.6), 2.7, lod ? 3 : 6, true), 0.004, 0.02, tief, EBEN);
    F.box(0, H(54.4), 0.12, 2.7, 0.95, 0.2, weiss, VORN);
    if (!lod) for (let i = 0; i < 5; i++) F.rect(-1 + i * 0.5, H(54.4) + 0.2, 0.224, 0.26, 0.55, blind);
    if (mitUhr) uhr(b, H(64), 2.65);
    const [y, h] = [H(70.4), H(75.7) - H(70.4)];
    F.extrude(arch(0, 2.6, y - 0.5, h + 0.75, lod ? 3 : 7, true), 0, 0.1, weiss, { caps: 'f', sides: !lod, holes: [arch(0, 1.55, y, h - 0.1, lod ? 3 : 7, true)] });
    F.extrude(arch(0, 1.56, y, h - 0.09, lod ? 3 : 7, true), 0.01, 0.03, tief, EBEN);
    if (!lod) { F.rect(0, y, 0.05, 0.13, h * 0.62, weiss); F.extrude(circle(0.4, 10, 0, y + h * 0.66), 0.03, 0.052, weiss, { ...EBEN, holes: [circle(0.24, 10, 0, y + h * 0.66)] }); }
    luke(b, 0, H(79.4), 0.6, 1.1, 0.16);
    const o = H(85.8);
    F.extrude(arch(0, 1.75, o - 0.2, 2.75, lod ? 3 : 6, true), 0, 0.05, rund, { ...EBEN });
    F.extrude(arch(0, 1.3, o, 2.3, lod ? 3 : 6, true), 0.05, 0.07, tief, EBEN);
    F.frust(0, o - 0.75, 0.0, 2, 0.6, 1.5, 0.16, 0.7, weiss, VORN);
  } else {
    luke(b, 0, H(70.6), 0.8, 3.2, 0.42);
    if (!lod) luke(b, 0, H(79.4), 0.45, 0.9, 0.14);
    for (const x of [-1.1, 0, 1.1]) F.extrude(arch(x, 0.75, H(83.4), H(89) - H(83.4), lod ? 2 : 4, true), 0.004, 0.018, blind, EBEN);
  }
  if (!lod) for (const x of haupt ? [0] : [-1.3, 0, 1.3]) F.extrude(arch(x, 0.5, H(90.6), 1.3, 4, true), 0.006, 0.02, tief, EBEN);
}
/** Einer der vier runden Ecktürme am Übergang zum Achteck. bis: Fuß der Spitze, die Spitze ist aus Kupfer oder Backstein. */
function ecktuermchen(b, x, z, bis, spitz, farbe) {
  const { F, lod } = b;
  const { rund, weiss, tief } = FARBE;
  const seg = lod ? 5 : 8;
  b.at(x, 0, z, 0, () => {
    F.lathe(0, 0, 0, [[1.16, H(53.6)], [1.16, H(bis)]], rund, { seg, top: false });
    for (const y of lod ? [bis] : [60, bis].concat(bis > 70 ? [68.4, 76.8] : [])) F.lathe(0, 0, 0, [[1.16, H(y) - 0.2], [1.32, H(y) - 0.05], [1.32, H(y) + 0.06], [1.1, H(y) + 0.1]], weiss, { seg, top: false });
    b.dach(() => F.lathe(0, 0, 0, [[1.28, H(bis) + 0.06], [0.05, H(spitz)]], farbe, { seg, top: false }));
    if (!lod) for (const y of [57, 64]) F.rect(0, H(y), 1.12, 0.28, 0.7, tief);
  });
}
/** Krone aus Stein um den Helm: acht Fialen auf dem Kreis r, von y0 bis y1, dazwischen geschweifte Bögen. */
function krone(b, r, y0, y1, d, farbe, yb) {
  const { F, lod } = b;
  const p = i => { const a = ((i + 0.5) * Math.PI) / 4; return [Math.sin(a) * r, Math.cos(a) * r]; };
  const seg = lod ? 3 : 5;
  for (let i = 0; i < 8; i++) {
    const [x, z] = p(i);
    F.rod([x, H(y0), z], [x, H(y1) - 0.5, z], d, farbe, { seg });
    if (!lod) { F.frust(x, H(yb) - 0.5, z, d * 1.6, d * 1.6, d * 3.4, d * 3.4, 0.5, farbe, { bottom: true }); F.rod([x, H(y1) - 0.6, z], [x, H(y1), z], d * 0.4, FARBE.ziffer, { seg: 3 }); b.dach(() => F.ball(x, H(y1), z, d * 0.95, FARBE.gold, { ws: 5, hs: 3 })); }
    // zwei Bogenstücke zum Nachbarn, in der Mitte oben mit einer Spitze
    const [u, v] = p(i + 1);
    const [mx, mz] = [(x + u) / 2, (z + v) / 2];
    const [h0, h1] = [H(yb) + 0.2, H(yb) + (lod ? 1.2 : 1.35) * (r / 5.3)];
    if (lod) { F.rod([x, h1 - 0.4, z], [u, h1 - 0.4, v], d * 0.6, farbe, { seg: 3 }); continue; }
    for (const [a, e] of [[x, z], [u, v]]) {
      const q = t => [a + (mx - a) * t, 0, e + (mz - e) * t];
      const [q1, q2] = [q(0.45), q(1)];
      F.rod([a, h0, e], [q1[0], h1 - 0.35, q1[2]], d * 0.62, farbe, { seg: 4 });
      F.rod([q1[0], h1 - 0.35, q1[2]], [q2[0], h1 + 0.75 * (r / 5.3), q2[2]], d * 0.55, farbe, { seg: 4 });
      F.rod([q1[0], h1 - 0.35, q1[2]], [q2[0], h0 - 0.1, q2[2]], d * 0.5, farbe, { seg: 4 });
    }
  }
}
function turm(b) {
  const { F, lod } = b;
  const { ziegel, weiss, helm, gruen, rund, gold, blind, ziffer, sockel, tief, tuer, stein } = FARBE;
  const { r } = TURM;
  F.box(0, 0, 0, 2 * r, H(54), 2 * r, ziegel, { skip: 'bt' });
  sockelMitTor(F, 2 * r, 2 * r, 1.6, 0.25, sockel, [[3, 0, 3]]); // (offen vor dem Westportal)
  gurt(b, 31, r + 0.14, 0.3);
  gurt(b, 42.3, r + 0.1, 0.18);
  gurt(b, 48.4, r + 0.12, 0.2);
  gurt(b, 53.9, r + 0.34, 0.34);
  // Süden, Osten, Norden, Westen
  for (const [i, ab, mit] of [[0, 20, 'sonne'], [1, 47, ''], [2, 20, ''], [3, 16, '']]) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, r, 0, () => {
    unterbau(b, ab, mit);
    if (i === 1) return; // hier steht das Langhaus
    const tief1 = i === 3 ? [[14, 3.3], [22, 2.7], [31, 2.1], [41, 1.5], [49, 1]] : [[14, 1.9], [22, 1.7], [31, 1.45], [41, 1.1], [49, 0.75]];
    for (const s of [-1, 1]) pfeiler(b, s * (r - 0.95), 1.9, tief1.map(([y, v]) => [H(y), v]));
  }));
  // das Westportal: ein tiefer Bogen aus hellem Stein
  b.at(-r, 0, 0, -Math.PI / 2, () => {
    const n = lod ? 4 : 8;
    F.extrude([[-4.2, 0], [4.2, 0], [4.2, 13.4], [-4.2, 13.4]], 0, 0.9, stein, { caps: 'f', holes: [arch(0, 6, 0.6, 9.6, n, true)] });
    F.extrude(arch(0, 6.02, 0.6, 9.62, n, true), 0.3, 0.32, stein, { ...EBEN, holes: [arch(0, 4.6, 0.6, 8.2, n, true)] });
    F.extrude(arch(0, 4.62, 0.6, 8.22, n, true), 0.03, 0.05, tief, EBEN);
    F.box(0, 0.6, 0.1, 3.4, 4.6, 0.16, tuer, { skip: 'kb' });
    F.box(0, 0, 0.7, 8.6, 0.68, 1.9, sockel, { skip: 'kb' });
  });
  // das Achteck
  const a = 5.5;
  loft(F, [[achteck(a), H(53.9)], [achteck(a), H(93.2)]], ziegel, { top: false });
  for (const y of [60, 68.5, 76.9, 82.7, 89.6]) { const u = H(y); loft(F, [[achteck(a), u - 0.16], [achteck(a + 0.14), u - 0.04], [achteck(a + 0.14), u + 0.08], [achteck(a), u + 0.14]], weiss, { top: false }); }
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => b.at(0, 0, a, 0, () => achteckseite(b, i % 2 === 0, i === 0 || i === 2)));
  // schmale Lisenen auf den Kanten
  if (!lod) for (const [x, z] of achteck(a + 0.02)) F.rod([x, H(54), z], [x, H(93.2), z], 0.3, rund, { seg: 6 });
  const e = 5.15;
  ecktuermchen(b, e, e, 79, 83.8, rund); // der südöstliche führt weiter hinauf
  for (const [x, z] of [[-e, e], [-e, -e], [e, -e]]) ecktuermchen(b, x, z, 68.4, 73.4, gruen);
  // weißer Bogenfries, Brüstung und die beiden Kronen am Helm
  loft(F, [[achteck(a + 0.05), H(93)], [achteck(a + 0.12), H(94.3)], [achteck(a + 0.5), H(94.8)], [achteck(a + 0.5), H(95)]], weiss, { bottom: true });
  loft(F, [[achteck(a + 0.36), H(95)], [achteck(a + 0.36), H(96.5)], [achteck(a + 0.1), H(96.5)]], weiss, { top: false });
  loft(F, [[achteck(a + 0.1), H(96.5)], [achteck(a + 0.1), H(95)]], weiss, { top: false });
  if (!lod) for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => {
    for (let k = 0; k < 5; k++) flach(b, [[-0.36, 0], [0, 0.36], [0.36, 0], [0, -0.36]], -1.76 + k * 0.88, H(95.75), a + 0.38, blind);
    for (let k = 0; k < 6; k++) F.extrude(arch(-1.9 + k * 0.76, 0.46, H(93.2), 0.72, 4, true), a + 0.1, a + 0.13, blind, EBEN);
  });
  const spitze = [[3.35, 95], [2.7, 101], [1.6, 112], [1, 116.5], [0.1, 124.6]];
  b.dach(() => loft(F, (lod ? [spitze[0], spitze[2], spitze[4]] : spitze).map(([q, y]) => [achteck(q), H(y)]), helm, { top: false }));
  krone(b, 5.2, 95.2, 105.6, 0.27, weiss, 99.6);
  krone(b, 2.4, 111.4, 116.8, 0.15, FARBE.krone, 112);
  // Kragsteine verbinden die obere Krone mit dem Helm, um den sie steht
  if (!lod) for (let i = 0; i < 8; i++) { const [p, q] = [Math.sin(((i + 0.5) * Math.PI) / 4), Math.cos(((i + 0.5) * Math.PI) / 4)]; F.rod([p * 1.65, H(110.8), q * 1.65], [p * 2.4, H(111.8), q * 2.4], 0.13, FARBE.krone, { seg: 4 }); }
  b.dach(() => F.ball(0, H(125), 0, 0.5, gold, { ws: lod ? 5 : 8, hs: lod ? 3 : 5 }));
  F.rod([0, H(125.3), 0], [0, H(130), 0], 0.08, ziffer, { seg: 4 });
  b.dach(() => { F.ball(0, H(127.6), 0, 0.26, gold, { ws: 5, hs: 3 }); F.box(0, H(128.9), 0, 1.3, 0.13, 0.13, gold, { bottom: true }); });
}
/** Die Taufkapelle am Fuß des Turms: zwei Reihen Fenster übereinander, dazwischen ein heller Fries, darüber ein Pultdach. */
function taufkapelle(b) {
  const { F } = b;
  const { ziegel, dach, weiss, sockel, fries: ton, rinne } = FARBE;
  const zw = TURM.z + TURM.r;
  const P1 = [[-37.6, zw + 0.02], [-37.6, -4.4], [-35.2, -1.7], [-27.8, -1.7], [-27.8, zw + 0.02]];
  loft(F, [[P1, 0], [P1, 15.2]], ziegel, { top: false });
  const stueck = (i, fn) => wandstueck(b, P1[i], P1[i + 1], fn);
  for (const i of [0, 1, 2]) stueck(i, l => {
    F.box(0, 0, 0.08, l + 0.1, 1.3, 0.2, sockel, { skip: 'kb' });
    F.box(0, 9.5, 0.05, l, 0.95, 0.12, ton, { skip: 'klr', bottom: true });
    F.box(0, 14.9, 0.12, l + 0.1, 0.3, 0.28, weiss, VORN);
    b.dach(() => F.box(0, 15.1, 0.34, l + 0.2, 0.2, 0.2, rinne, { bottom: true }));
    for (const x of i === 2 ? [-2.35, 0, 2.35] : [0]) { masswerk(b, x, 4.4, 1.25, 3.9, 3, 0.22, 60 + i); masswerk(b, x, 11, 1.2, 2.8, 3, 0.22, 63 + i); }
  });
  const o = 0.42;
  const R = [[-37.6 - o, zw], [-37.6 - o, -4.4 + o * 0.4], [-35.2 - o * 0.4, -1.7 + o], [-27.6, -1.7 + o]].map(([x, z]) => [x, 15.26, z]);
  const [w, e] = [[-35.6, 19.5, zw - 0.02], [-27.6, 19.5, zw - 0.02]];
  b.dach(() => { F.tri(R[0], R[1], w, dach); F.tri(R[1], R[2], w, dach); F.quad(R[2], R[3], e, w, dach); }, DACH);
  b.at(-27.8, 0, 0, Math.PI / 2, () => F.poly([[1.7, 15.1, 0], [-zw, 15.1, 0], [-zw, 19.2, 0]], ziegel));
}

export const martinskircheLandshut = klinker(bauwerk(42, 13.2, 48.1, b => {
  platzpflaster(b.F, -20.9, 20.9, 0, -13);
  b.xf([0, 0, 0], [0, 0, 0], S, () => b.at(-5.4, 0, 0, 0, () => {
    langhaus(b);
    chor(b);
    taufkapelle(b);
    b.at(TURM.x, 0, TURM.z, 0, () => turm(b));
  }));
}), FARBE.ziegel);

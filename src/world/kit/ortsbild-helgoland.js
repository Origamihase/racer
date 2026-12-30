// Helgoland: die Lange Anna vor der Steilküste, davor und dahinter die Nordsee.
// Bis zum 30.12.2026 stand dort ein roter Klotz in einer kleinen Pfütze mitten auf der Wiese (#672). Die Vorbilder stehen in plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { SURF } from './brunnen-formen.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch, findling, zufall } from './ortsbild-fels.js';
import { ufer } from './ortsbild-hafenstadt.js';
import { RINDE } from '../../curve.js';

const { min, max, floor } = Math;
const rot = [mix(BACKSTEINE.backstein[2], STEIN.sandstein, 0.12), mix(BACKSTEINE.backstein[1], STEIN.sandstein, 0.2), mix(BACKSTEINE.gracht[2], BACKSTEINE.backstein[3], 0.5), mix(BACKSTEINE.gracht[0], BACKSTEINE.backstein[3], 0.35)];
const band = mix(BACKSTEINE.backstein[1], P.chalk, 0.42); // die hellen Lagen im Buntsandstein
const guano = mix(P.chalk, STEIN.kalk, 0.4); // oben brüten die Seevögel
const nass = mix(BACKSTEINE.gracht[1], P.darkMetal, 0.35);
const nordsee = mix(LACK.see, P.glassDark, 0.18);
const beton = mix(FASSADE.beton, STEIN.grauwacke, 0.45);
const gischt = mix(SURF, P.chalk, 0.75);
const wiese = P.grass[1];

/**
 * Lagen des Buntsandsteins vom Fuß bis zur Kante: [Anteil der Höhe, Vorsprung in Metern, Ton]. Harte Lagen stehen vor, weiche treten
 * zurück, dünne helle Bänder laufen durch. Die Dicke wechselt, damit keine Leiter daraus wird.
 */
const lagen = (n, saat) => {
  const dick = Array.from({ length: n }, (_, j) => (j % 5 === 3 ? 0.35 : 0.7 + 0.9 * zufall(j, saat)));
  const summe = dick.reduce((s, x) => s + x, 0);
  let t = 0;
  return dick.map((d, j) => {
    t += d / summe;
    return [j === n - 1 ? 1 : t, j === 0 ? 0.45 : j % 5 === 3 ? 0.22 : j % 5 === 4 ? -0.4 : 0.35 * (zufall(j, saat + 2) - 0.5), j === 0 ? nass : j % 5 === 3 ? band : rot[floor(zufall(j, saat + 4) * 3.99)]];
  });
};

const senk = ([x, y, z]) => [x, y - 0.015, z]; // ein Tritt beginnt knapp unter der Kante, damit keine Wand in seiner Fläche endet
/**
 * Fels aus Lagen: umriss ist der Grundriss gegen den Uhrzeigersinn, profil(t) [Vielfaches, Versatz nach rechts] in der Höhe t, kipp die
 * Neigung der Lagen (Meter Höhe je Meter nach rechts), rau wie weit die Lagen vor- und zurücktreten, stufen wie weit die Wand nach oben absatzweise zurückspringt, kopf ab welcher Höhe
 * der Fels weiß vom Vogelmist ist. Ergebnis: die Punkte der oberen Kante.
 */
function schichtfels(b, { umriss, h, profil, kipp, rau, stufen, kopf, kuppe, anzahl, saat }) {
  const { F } = b;
  const n = umriss.length;
  const [mx, mz] = [0, 1].map(k => umriss.reduce((s, p) => s + p[k], 0) / n);
  const nach = umriss.map((_, i) => { // wohin die Wand an dieser Ecke schaut
    const [p, q] = [umriss[(i + n - 1) % n], umriss[(i + 1) % n]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(p[1] - q[1]) / l, (q[0] - p[0]) / l];
  });
  const punkt = (i, t, j, aus) => {
    const k = i % n;
    const [q, dx] = profil(t);
    const vor = (aus + (zufall(k + saat, j) - 0.5) * 0.55) * rau - (t > 0.25 + 0.6 * zufall(k, saat) ? stufen * (0.4 + 0.6 * zufall(k, saat + 1)) : 0) - (t > 0.6 + 0.3 * zufall(k, saat + 5) ? stufen * 0.6 : 0);
    const [x, z] = [mx + dx + (umriss[k][0] - mx) * q + nach[k][0] * vor, mz + (umriss[k][1] - mz) * q + nach[k][1] * vor];
    return [x, z];
  };
  const auf = ([x, z], y, hub) => [x, y ? max(0.2, h * y + (kipp * (x - mx) + hub * 0.5) * min(1, y * 3)) : 0, z];
  let [unten, vor] = [0, null];
  const gras = [];
  for (const [j, [t, aus, ton]] of lagen(anzahl, saat).entries()) {
    const ecke = Array.from({ length: n + 1 }, (_, i) => punkt(i, (t + unten) / 2, j, aus));
    const hub = (m, i) => (m === anzahl ? 0 : zufall((i % n) + saat, m + 40) - 0.5);
    const [fuss, kante] = [[unten, j], [t, j + 1]].map(([y, m]) => ecke.map((p, i) => auf(p, y, hub(m, i))));
    const hell = max(0, min(0.72, (t - kopf) * 2.2)) * (0.55 + 0.45 * zufall(j, saat + 9));
    for (let i = 0; i < n; i++) {
      const c = j && zufall(i + saat, j + 3) > 0.74 ? mix(ton, rot[(i + j) % 4], 0.6) : ton;
      F.quad(fuss[i], fuss[i + 1], kante[i + 1], kante[i], mix(c, guano, hell * (0.7 + 0.6 * zufall(i, j))));
      if (!vor) continue;
      const tritt = [senk(vor[i]), senk(vor[i + 1]), fuss[i + 1], fuss[i]];
      if (kuppe === wiese && t > 0.3 && zufall(i, j + 21) > 0.45 && nach[i][1] > 0.3) gras.push(tritt);
      else F.quad(...tritt, mix(mix(c, guano, 0.15), guano, hell));
    }
    [vor, unten] = [kante, t];
  }
  const mitte = [mx + profil(1)[1], vor.slice(0, n).reduce((s, p) => s + p[1], 0) / n + 0.35, mz];
  const oben = () => { for (let i = 0; i < n; i++) F.tri(senk(vor[i]), senk(vor[i + 1]), mitte, kuppe); };
  if (kuppe === wiese) b.organisch(() => { oben(); for (const q of gras) F.quad(...q, wiese); }, RINDE);
  else oben();
  return vor;
}

/** Brandung: ein heller Saum mit unruhigem Rand auf dem Wasser rund um einen Fels. */
function brandung(b, umriss, breite, y) {
  const n = umriss.length;
  const [mx, mz] = [0, 1].map(k => umriss.reduce((s, p) => s + p[k], 0) / n);
  const ring = f => umriss.map(([x, z], i) => {
    const l = Math.hypot(x - mx, z - mz);
    const q = (l + f * (0.55 + 0.9 * zufall(i, 11))) / l;
    return [mx + (x - mx) * q, y, mz + (z - mz) * q];
  });
  const [innen, aussen] = [ring(-0.8), ring(breite)];
  for (let i = 0; i < n; i++) b.F.quad(innen[i], aussen[i], aussen[(i + 1) % n], innen[(i + 1) % n], gischt);
}

const linie = punkte => t => {
  const i = max(1, punkte.findIndex(p => p[0] >= t));
  const [[a, ...p], [c, ...q]] = [punkte[i - 1], punkte[i]];
  const u = (t - a) / (c - a);
  return p.map((v, k) => v + (q[k] - v) * u);
};
// Der breite Fuß, darüber die Kerbe, dann der schlanke Schaft mit dem helleren Kopf
const ANNA = linie([[0, 1, 0], [0.3, 0.9, 0], [0.36, 0.77, 0.5], [0.58, 0.74, 0.35], [0.76, 0.74, 0.25], [0.86, 0.58, -0.2], [1, 0.44, -0.3]]);
const KLEINE = linie([[0, 1, 0], [0.4, 0.82, 0.1], [0.7, 0.6, 0.3], [0.88, 0.4, 0.5], [1, 0.14, 0.65]]);
const KUESTE = linie([[0, 1, 0], [1, 0.97, -0.3]]);
// Grundrisse: vorn läuft eine scharfe Kante hinauf, links davon liegt die helle, rechts die schattige Seite
const TURM = [[6.9, -9.2], [7.3, -7.6], [8.7, -6.6], [10.6, -5.9], [12.4, -5.2], [13.7, -4.7], [15.4, -5.4], [17.2, -6.3], [18.8, -7.4], [19.5, -9], [18.6, -11], [16, -12.6], [12.6, -13.3], [9, -12.2]];
const NADEL = [[1.5, -9.6], [2.1, -8.2], [3.4, -7.3], [4.7, -7.9], [5.6, -9.4], [5.2, -11], [3.6, -11.9], [2, -11.2]];
// Steilküste von links hinten herum: vorn mit Vorsprüngen und einer Bucht, rechts die Nordspitze, die am höchsten aufragt
const KANTE = [
  [-21, -16.2], [-21.4, -12], [-21.2, -8.6], [-19.8, -7.4], [-18.2, -7.8], [-16.6, -8.8], [-15, -9.2], [-13.2, -8.8], [-11.8, -7.4], [-10.6, -5.6], [-9.2, -5], [-7.8, -5.4],
  [-6.4, -5.2], [-5, -4.6], [-3.2, -4.7], [-1.6, -5.3], [-0.4, -6.6], [0.2, -8.4], [0.1, -10.6], [-0.9, -13], [-2.6, -15.2], [-6, -16.3], [-12, -16.3],
];
/** Grüner Schutthang vor der Bucht: oben an der Wand unruhig, unten flach zum Wasser. */
function schutthang(b) {
  const oben = [[-21.3, 2.2, -8.8], [-19.4, 4.4, -8.4], [-17.2, 6.1, -9.4], [-14.8, 6.8, -9.9], [-12.6, 5.2, -8.9], [-10.4, 2.6, -6.3], [-9.2, 0.7, -5.2]];
  const mitte = [[-21.5, 0.9, -6.2], [-19.2, 1.9, -5.9], [-16.8, 2.9, -6.6], [-14.4, 3.1, -6.8], [-12, 2.2, -6], [-10, 1.1, -5], [-8.9, 0.45, -4.4]];
  const unten = [[-21.5, 0.1, -4.2], [-19, 0.1, -3.4], [-16.6, 0.1, -3.7], [-14, 0.1, -3.2], [-11.6, 0.1, -3.5], [-9.8, 0.1, -3.6], [-8.7, 0.1, -4]];
  b.organisch(() => {
    for (const [r, s] of [[unten, mitte], [mitte, oben]]) for (let i = 0; i + 1 < r.length; i++) {
      b.F.tri(r[i], r[i + 1], s[i + 1], i % 2 ? wiese : P.grass[2]);
      b.F.tri(r[i], s[i + 1], s[i], wiese);
    }
  }, RINDE);
}
const vogel = (b, [x, y, z], i) => {
  const a = zufall(i, 4) * 6;
  b.at(x, y, z, a, () => { b.F.ball(0, 0.2, 0, 0.2, P.chalk, { sy: 0.85, sz: 1.5, ws: 5, hs: 3 }); b.F.ball(0, 0.46, 0.2, 0.11, P.chalk, { ws: 5, hs: 3 }); });
};

export const langeAnna = davorFrei(teil(44, 17.6, 29, b => {
  const { F, lod } = b;
  ufer(b, 44, -17.3, { mauer: beton, kante: mix(beton, P.chalk, 0.25), wasser: nordsee });
  // Die Mole hinter dem Felsen hält die Brandung ab
  F.box(11.4, 0, -16.7, 20.6, 1.9, 0.9, beton);
  F.box(11.4, 1.9, -16.9, 20.8, 0.5, 0.45, mix(beton, P.darkMetal, 0.2));
  const kueste = lod ? KANTE.filter((_, i) => i % 2 === 0) : KANTE;
  const kopf = schichtfels(b, { umriss: TURM, h: 27, profil: ANNA, kipp: 0.13, rau: 0.75, stufen: 0.3, kopf: 0.48, kuppe: guano, anzahl: lod ? 8 : 26, saat: 3 });
  schichtfels(b, { umriss: NADEL, h: 18, profil: KLEINE, kipp: 0.2, rau: 0.45, stufen: 0.1, kopf: 0.85, kuppe: rot[1], anzahl: lod ? 6 : 19, saat: 8 });
  const rand = schichtfels(b, { umriss: kueste, h: 20.5, profil: KUESTE, kipp: 0.23, rau: 1, stufen: 0.9, kopf: 0.86, kuppe: wiese, anzahl: lod ? 7 : 22, saat: 12 });
  schutthang(b);
  brandung(b, TURM, 1.3, 0.33);
  brandung(b, NADEL, 1, 0.33);
  brandung(b, KANTE.slice(9, 21), 1.1, 0.33);
  // Abgebrochene Brocken am Fuß, grüne Hänge zwischen den Vorsprüngen
  [[-20.4, -3, 0.6], [-15.2, -2.7, 0.7], [-8.4, -3.6, 1], [-3, -3.3, 0.8], [1.8, -6.6, 0.7], [6.2, -7.2, 0.8], [20, -7, 0.7]].forEach(([x, z, r], i) => findling(b, [x, 0.25, z], r, i % 3 ? rot[i % 4] : nass, i));
  for (const [x, y, z, r] of [[-20, 2.2, -6.4, 0.9], [-15.6, 4.4, -7.8, 1.1], [-12.6, 2.3, -5.7, 0.8]]) busch(b, x, y, z, r);
  if (lod) return;
  // Basstölpel und Lummen sitzen auf den Köpfen
  [1, 3, 4, 6, 8, 11].forEach((i, k) => vogel(b, kopf[i].map((v, a) => (a === 1 ? v - 0.02 : v + ([12.9, 0, -9][a] - v) * 0.16)), k));
  [8, 10, 12, 13, 14, 16].forEach((i, k) => vogel(b, rand[i].map((v, a) => (a === 2 ? v - 0.5 : v)), k + 9));
}));

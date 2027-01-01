// Lahti, die drei Sprungschanzen am Salpausselkä im Sommer: grüne Matten nebeneinander am bewaldeten Hang, oben die Anlauftürme aus Beton,
// unten im Auslauf der größten Schanze das Freibad. Bis zum 30.12.2026 stand hier ein Turm mit Rampe (#672). Vorbild: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Das Teil steht um x = 0, vorn ist +z.
import { FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { SURF } from './brunnen-formen.js';
import { RINDE } from '../../curve.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { berg, fels, teilung, zufall } from './ortsbild-fels.js';
import { spruce } from './parts.js';

const { floor, hypot } = Math;
const matte = [mix(mix(LACK.tanne, LACK.tuerkis, 0.3), P.gold, 0.12), mix(LACK.tanne, P.gold, 0.12)]; // so grün, dass die Halme darauf passen (rasen-test)
const beton = mix(FASSADE.beton, FASSADE.kiesel, 0.55);
const betondunkel = mix(FASSADE.beton, FASSADE.schiefer, 0.4);
const spur = mix(FASSADE.frost, FASSADE.alu, 0.5);

// Je Schanze: Mitte, halbe Breite unten und oben, ihr Profil [z, y] vom Auslauf bis zum Schanzentisch und wie hoch der Turm darüber reicht
const SCHANZEN = [
  { x: -8.6, breit: [4.9, 3.1], profil: [[-6.2, 0.9], [-7.4, 1.5], [-8.6, 3.2], [-10, 6.4], [-11.6, 11], [-13, 15.2], [-13.8, 16.8]], turm: 32 },
  { x: 2.6, breit: [3.7, 2.4], profil: [[-3.2, 0.7], [-5.4, 1], [-7.2, 2.4], [-9, 5.4], [-11, 10.2], [-12.6, 14], [-13.4, 15.2]], turm: 27.5 },
  { x: 11.4, breit: [2.9, 1.7], profil: [[-3.2, 0.7], [-6.2, 1], [-8.2, 2.4], [-10, 5.2], [-11.6, 8.8], [-12.8, 11.4], [-13.4, 12.2]], turm: 21.5 },
];

/** Der Aufsprunghang: Mattenbahnen quer, an beiden Seiten eine Bande, unten bis in den Hang gemauert. */
function hang(b, { x, breit, profil }) {
  const { F, lod } = b;
  const halb = i => breit[0] + (breit[1] - breit[0]) * i / (profil.length - 1);
  b.organisch(() => {
    for (let i = 0; i + 1 < profil.length; i++) {
      const [[z0, y0], [z1, y1]] = [profil[i], profil[i + 1]];
      const bahnen = lod ? 1 : 2;
      for (let k = 0; k < bahnen; k++) {
        const [s, t] = [k / bahnen, (k + 1) / bahnen];
        const [za, zb, ya, yb, ha, hb] = [z0 + (z1 - z0) * s, z0 + (z1 - z0) * t, y0 + (y1 - y0) * s, y0 + (y1 - y0) * t, halb(i + s), halb(i + t)];
        F.quad([x - ha, ya, za], [x + ha, ya, za], [x + hb, yb, zb], [x - hb, yb, zb], matte[(i * bahnen + k) % 2]);
      }
    }
  }, RINDE);
  for (const s of [-1, 1]) for (let i = 0; i + 1 < profil.length; i++) {
    const [[z0, y0], [z1, y1], a, c] = [profil[i], profil[i + 1], s * halb(i), s * halb(i + 1)];
    const farbe = i > 3 ? LACK.kornblume : i > 1 ? FASSADE.weiss : LACK.lachs; // wie die Streifen neben der Bahn
    const [p, q, r, t] = [[x + a, y0 - 1.6, z0], [x + c, y1 - 1.6, z1], [x + c, y1 + 0.5, z1], [x + a, y0 + 0.5, z0]];
    if (s > 0) F.quad(p, q, r, t, farbe, { beide: true });
    else F.quad(q, p, t, r, farbe, { beide: true });
  }
  if (lod) return;
  for (const i of [2, 3, 4]) for (const u of [0.25, 0.75]) { // helle Weitenlinien
    const [y, z, h] = [0, 1, 2].map(k => { const [m, n] = [[profil[i][1], profil[i][0], halb(i)], [profil[i + 1][1], profil[i + 1][0], halb(i + 1)]]; return m[k] + (n[k] - m[k]) * u; });
    F.rod([x - h * 0.55, y + 0.04, z + 0.03], [x + h * 0.55, y + 0.04, z + 0.03], 0.05, spur, { seg: 4 });
  }
}
/** Anlaufturm: die schmale Spur steigt steil nach oben, auf zwei Pfeilern aus Beton, oben die Kabine. */
function anlauf(b, { x, breit, profil, turm }) {
  const { F, lod } = b;
  const [z0, y0] = profil.at(-1);
  const w = breit[1] * 0.42;
  const punkte = [[z0 - 0.5, y0 + 1], [z0 - 1.6, y0 + 2.3], [z0 - 2.8, y0 + (turm - y0) * 0.5], [z0 - 3.7, turm - 1.6]];
  F.box(x, y0 - 2.6, z0 - 0.4, breit[1] * 1.5, 3.4, 0.9, beton, { skip: 'b' }); // der Schanzentisch
  F.quad([x - w, y0 + 0.7, z0 - 0.5], [x + w, y0 + 0.7, z0 - 0.5], [x + w, y0 + 1, z0 - 0.5], [x - w, y0 + 1, z0 - 0.5], beton); // die Stirn der Spur, sonst sieht man unter ihr den Himmel
  for (let i = 0; i + 1 < punkte.length; i++) {
    const [[za, ya], [zb, yb]] = [punkte[i], punkte[i + 1]];
    F.quad([x - w, ya, za], [x + w, ya, za], [x + w, yb, zb], [x - w, yb, zb], spur);
    F.quad([x + w, ya - 0.7, za - 0.2], [x - w, ya - 0.7, za - 0.2], [x - w, yb - 0.7, zb - 0.2], [x + w, yb - 0.7, zb - 0.2], betondunkel);
    for (const s of [-1, 1]) {
      const [p, q, r, t] = [[x + s * w, ya - 0.7, za - 0.2], [x + s * w, yb - 0.7, zb - 0.2], [x + s * w, yb + 0.7, zb], [x + s * w, ya + 0.7, za]]; // (bis an die Unterseite)
      if (s > 0) F.quad(p, q, r, t, beton, { beide: true });
      else F.quad(q, p, t, r, beton, { beide: true });
    }
  }
  const [zt] = punkte.at(-1);
  for (const s of [-1, 1]) F.frust(x + s * (w + 0.32), 4, zt + 0.1, 0.8, 1.5, 0.55, 1, turm - 3.6, beton);
  for (let y = y0 + 3; y < turm - 3; y += lod ? 6 : 3.2) F.box(x, y, zt - 0.1, 2 * w + 0.4, 0.36, 0.5, beton, { bottom: true });
  F.box(x, turm - 1.4, zt - 0.1, 2 * w + 1.3, 2, 1.5, betondunkel, { bottom: true });
  b.G.box(x, turm - 0.9, zt + 0.66, 2 * w + 0.7, 0.8, 0.06, P.glassDark, { skip: 'k', licht: true });
  b.dach(() => F.box(x, turm + 0.6, zt - 0.1, 2 * w + 1.7, 0.26, 1.9, FASSADE.alu, { bottom: true }));
}
/** Flutlichtmast aus Stahlgitter mit seinen Strahlern. */
function flutlicht(b, x, y, z, h) {
  const { F, G, lod } = b;
  const ecke = (i, t) => { const r = 0.62 - 0.4 * t; return [x + (i % 3 ? r : -r), y + h * t, z + (i > 1 ? -r : r)]; };
  for (let i = 0; i < 4; i++) F.rod(ecke(i, 0), ecke(i, 1), 0.08, P.steel, { seg: 4 });
  const felder = lod ? 0 : 7;
  for (let k = 0; k < felder; k++) for (let i = 0; i < 4; i++) F.rod(ecke(i, k / felder), ecke((i + 1) % 4, (k + 1) / felder), 0.045, P.steel, { seg: 3 });
  F.box(x, y + h, z, 2.2, 1.7, 0.36, P.darkMetal, { bottom: true });
  G.box(x, y + h + 0.16, z + 0.19, 1.9, 1.4, 0.05, FASSADE.licht, { skip: 'k', licht: true });
}

export const sprungschanzen = davorFrei(teil(45, 17.6, 36, b => {
  const { F, W, lod } = b;
  const tief = 17;
  const hoehe = berg(b, {
    w: 45, tief, vorn: -0.3, h: 15, rauh: lod ? 0.3 : 0.6,
    kamm: [[-1, 0], [-0.93, 0.5], [-0.78, 0.94], [-0.5, 1], [0.1, 0.94], [0.45, 0.78], [0.72, 0.86], [0.9, 0.55], [1, 0]],
    hang: [[0, 0], [0.02, 0.025], [0.4, 0.04], [0.5, 0.15], [0.6, 0.38], [0.72, 0.74], [0.8, 0.94], [0.88, 1], [1, 0]],
    us: teilung(lod ? 10 : 18, -1), vs: lod ? [0, 0.02, 0.4, 0.6, 0.8, 1] : [0, 0.02, 0.2, 0.4, 0.5, 0.6, 0.72, 0.8, 0.9, 1],
    farbe: (steil, y, i, j) => (y < 2 ? P.grass[1] : [P.grass[2], fels.moos, P.grass[1]][floor(zufall(i, j) * 2.99)]),
  });
  for (const s of SCHANZEN) { hang(b, s); anlauf(b, s); }
  // Das Freibad im Auslauf: rote Wanne, blaues Wasser, gelbe Leinen
  const [px, pz, pw, pd] = [-8.6, -3.5, 10.6, 4.4];
  F.box(px, 0, pz, pw + 0.9, 0.92, pd + 0.9, STEIN.hellsand, { skip: 'b' });
  for (const [x, z, w, d] of [[px, pz + pd / 2 + 0.16, pw + 0.6, 0.32], [px, pz - pd / 2 - 0.16, pw + 0.6, 0.32], [px - pw / 2 - 0.16, pz, 0.32, pd], [px + pw / 2 + 0.16, pz, 0.32, pd]]) F.box(x, 0.9, z, w, 0.22, d, LACK.geranie, { skip: 'b' });
  W.poolRect(px, 1.02, pz, pw, pd, mix(SURF, LACK.himmel, 0.15), { rings: 0.06 });
  if (!lod) for (let i = 0; i < 5; i++) F.box(px + (i - 2) * 1.8, 1.04, pz, 0.09, 0.05, pd, LACK.sonne, { skip: 'b' });
  // Rechts die Tribüne unter ihrem langen Dach, links die Umkleiden
  for (let i = 0; i < 4; i++) F.box(18.2, 0, -6.4 - i * 1.1, 6.6, 1.4 + i * 0.75, 1.1, i % 2 ? HOLZ.honig : HOLZ.hell, { skip: 'b' });
  F.box(18.2, 0, -11, 6.8, 6.6, 0.9, FASSADE.weiss, { skip: 'b' });
  b.G.box(18.2, 4.7, -10.52, 6.2, 1.1, 0.06, P.glassDark, { skip: 'k', licht: b.brennt(3, 2) });
  b.dach(() => F.quad([14.6, 6.7, -8.6], [21.8, 6.7, -8.6], [21.8, 7.4, -11.7], [14.6, 7.4, -11.7], FASSADE.blech, { beide: true }));
  F.box(-18.6, 0, -4.6, 5.4, 3, 3, FASSADE.weiss, { skip: 'b' });
  b.dach(() => F.box(-18.6, 3, -4.6, 5.9, 0.28, 3.5, FASSADE.blech, { bottom: true }));
  b.at(-18.6, 0, -3.1, 0, () => { for (const x of [-1.7, 0, 1.7]) b.win(x, 1.3, 1.2, 0.9, { frame: FASSADE.kiesel, cross: 0 }); });
  flutlicht(b, -15, 0.4, -7.6, 17);
  flutlicht(b, 15.4, 0.4, -12.4, 18);
  // Fichtenwald links und rechts der Bahnen
  const frei = (x, z) => SCHANZEN.some(s => Math.abs(x - s.x) < s.breit[0] + 1.1) || (x > 14 && z > -13) || hypot(x + 15, z + 7.6) < 1.6;
  const n = lod ? 40 : 90;
  for (let i = 0; i < n; i++) {
    const x = -21.4 + 42.8 * ((i * 0.618) % 1);
    const z = -8.4 - 7.4 * zufall(i, 3);
    if (frei(x, z)) continue;
    spruce(b, x, hoehe(x, z) - 0.3, z, 1.25 + 0.5 * zufall(i, 6), 4.6 + 2.4 * zufall(i, 5));
  }
}));

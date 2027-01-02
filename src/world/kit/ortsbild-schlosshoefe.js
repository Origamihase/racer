// Vier Schlösser nach ihren Fotos (#680, Runde 9): das Vöhlinschloss in Illertissen, das Schloss in Ismaning, Schloss Jettingen und Schloss
// Dyck in Jüchen. Bis zum 2.1.2027 standen dort Palais, Landhaus und Türme aus dem Baukasten. Wappen und Wandbilder fehlen mit Absicht.
// Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, RINDE } from '../../curve.js';
import { BLUMEN, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch, krone } from './ortsbild-fels.js';
import { sprossenfenster, walmdach } from './ortsbild-tuerme.js';
import { acht, bogen, golduhr } from './ortsbild-turmkirchen.js';
import { ballTree } from './parts.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { blueht } from './winterblumen.js';

const { abs, cos, sin, sign, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const laden = mix(HOLZ.dunkel, P.ink, 0.45);

/** Kleine Dachgaube auf einem Dach, das nach vorn fällt: z ist ihre Stirn, y ihr Fuß. */
function gaube(b, x, y, z, w, h, wand, dach, tief = 1.6) {
  const { F } = b;
  F.box(x, y, z - tief / 2, w, h, tief, wand, { skip: 'kb' });
  b.dach(() => F.extrude([[x - w / 2 - 0.14, y + h - 0.04], [x + w / 2 + 0.14, y + h - 0.04], [x, y + h + w * 0.5]], z - tief, z + 0.14, dach));
  F.rect(x, y + 0.12, z + 0.012, w - 0.3, h - 0.24, dunkel);
}
/** Spitze mit Kugel und Wetterfahne. */
function fahne(b, x, y, z, h, farbe = LACK.graphit) {
  const { F } = b;
  F.rod([x, y - 0.3, z], [x, y + h, z], 0.05, farbe, { seg: 4 });
  F.ball(x, y + h * 0.3, z, 0.2, farbe, { ws: 6, hs: 5 });
  F.quad([x, y + h * 0.66, z], [x + 0.5, y + h * 0.7, z], [x + 0.5, y + h * 0.88, z], [x, y + h * 0.94, z], farbe, { beide: true });
}

// ==== Vöhlinschloss, Illertissen ==========================================================================================================
const illerweiss = mix(FASSADE.weiss, P.tuenche[1], 0.35);
const illergrau = mix(FASSADE.zink, FASSADE.beton, 0.3);
const illerbraun = mix(mix(DECKE.braun, DECKE.pech, 0.45), HOLZ.eiche, 0.1);
const illerrahmen = mix(HOLZ.braun, HOLZ.ochsenblut, 0.3);
const illerhaube = mix(mix(DECKE.pech, P.patina, 0.14), P.ink, 0.15);

export const schlossIllertissen = Object.assign(davorFrei(teil(45.6, 18.4, 36, b => {
  const { F, lod } = b;
  // Der bewachsene Schlossberg
  const grund = (rx, rz, y, m) => [Array.from({ length: 20 }, (_, i) => { const a = (i + 0.5) * PI / 10; const [c, s] = [cos(a), sin(a)]; return [sign(c) * abs(c) ** 0.5 * rx, m + sign(s) * abs(s) ** 0.5 * rz]; }), y];
  b.organisch(() => loft(F, [grund(22.4, 8.9, 0, -9.2), grund(22, 8.5, 2.4, -9.5), grund(21.2, 7.5, 5.2, -10.5), grund(20.6, 7.1, 6, -10.9)], mix(P.grass[2], P.earth, 0.3), { smooth: 0.5 }), RINDE);
  const y0 = 5.9;
  const fenster = (x, y, w = 0.95, h = 1.35) => sprossenfenster(b, x, y, w, h, illerrahmen, { quer: [0.64] });
  b.at(0, y0, 0, 0, () => {
    // Links das hohe Haus mit dem geschweiften Giebel, sein First läuft nach hinten
    const [gx, halb, traufe, first, zf, zb] = [-11.6, 6.1, 10.4, 20.6, -6.6, -17.6];
    F.extrude([[gx - halb, 0], [gx + halb, 0], [gx + halb, traufe], [gx, first - 0.5], [gx - halb, traufe]], zb, zf - 0.5, illerweiss);
    const welle = [];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const [u0, v0] = [halb + 0.25 - (halb - 0.55) * i / n, traufe - 0.3 + (first - traufe) * i / n];
      const [u1, v1] = [halb + 0.25 - (halb - 0.55) * (i + 1) / n, traufe - 0.3 + (first - traufe) * (i + 1) / n];
      for (let k = 0, m = lod ? 1 : 4; k < m; k++) { const t = k / m; const q = 1 - t; const [cu, cv] = [u0 + (u1 - u0) * 0.12, v0 + (v1 - v0) * 0.74]; welle.push([q * q * u0 + 2 * q * t * cu + t * t * u1, q * q * v0 + 2 * q * t * cv + t * t * v1]); }
    }
    const rechts = welle.map(([u, v]) => [gx + u, v]);
    const links = welle.map(([u, v]) => [gx - u, v]).reverse();
    F.extrude([[gx - halb, 0], [gx + halb, 0], [gx + halb, traufe - 0.4], ...rechts, [gx + 0.75, first - 0.2], [gx + 0.6, first + 0.5], [gx + 0.6, first + 1.4], [gx - 0.6, first + 1.4], [gx - 0.6, first + 0.5], [gx - 0.75, first - 0.2], ...links, [gx - halb, traufe - 0.4]], zf - 0.5, zf, illerweiss);
    const k = (first - 0.5 - traufe) / halb;
    const lage = (o, t) => [[gx - halb - 0.5, traufe - 0.5 * k + o], [gx - halb - 0.5, traufe - 0.5 * k + o - t], [gx, first - 0.5 + o - t * 1.3], [gx + halb + 0.5, traufe - 0.5 * k + o - t], [gx + halb + 0.5, traufe - 0.5 * k + o], [gx, first - 0.5 + o]];
    b.dach(() => F.extrude(lage(0.28, 0.22), zb - 0.1, zf - 0.52, illerbraun));
    F.box(gx - 2.8, 15.4, -11.4, 0.9, 2.9, 0.9, mix(FASSADE.ziegel, STEIN.bruch, 0.3), { skip: 'b' });
    b.at(gx, 0, zf, 0, () => {
      for (const [x, y, w, h] of [[-2.2, 1, 1, 1.4], [0.9, 1, 1, 1.4], [-1.1, 4.9, 1.05, 1.5], [3.7, 4.4, 1.05, 1.5], [-1.1, 7.7, 1.1, 1.5], [3.7, 7.3, 0.9, 1.3], [-1.1, 10.7, 0.6, 1.05], [1.5, 10.6, 0.6, 1.05], [-0.9, 13.2, 0.55, 0.8], [1, 13.2, 0.55, 0.8], [-0.85, 15.4, 0.55, 0.8], [0.95, 15.3, 0.55, 0.8], [-2.3, 3.3, 0.5, 0.5]]) fenster(x, y, w, h);
    });
    // An der Ecke sitzt ein vieleckiger Erkerturm
    const ecke = (x, z, r, h, dach) => {
      loft(F, [[acht(r, x, z), 0], [acht(r, x, z), h]], illerweiss, { top: false });
      if (!lod) for (const y of [h * 0.36, h * 0.68]) loft(F, [[acht(r + 0.1, x, z), y], [acht(r + 0.1, x, z), y + 0.16]], illergrau, { bottom: true });
      b.dach(() => loft(F, [[acht(r + 0.26, x, z), h - 0.06], [acht(r + 0.26, x, z), h + 0.1], [acht(0.1, x, z), h + dach]], illerbraun, { smooth: 2, bottom: true }));
    };
    ecke(gx - halb - 0.5, zf - 1, 1.75, 11, 1);
    for (const ry of [0, -PI / 4]) b.at(gx - halb - 0.5, 0, zf - 1, ry, () => b.at(0, 0, 1.75, 0, () => { for (const y of [1.2, 5.3, 8.7]) fenster(0, y, 0.7, 1.35); }));
    for (const x of [-9.4]) b.at(gx - halb, 0, x, -PI / 2, () => { for (const u of [-2.4, 1]) for (const y of [1, 4.9, 7.8]) fenster(u, y); });
    // In der Mitte der vorspringende Flügel, rechts daneben der niedrige Gang
    const [mx0, mx1, mz] = [-4.9, 4.4, -5.2];
    F.box(-4.6, 0, -9.4, 2.6, 13.2, 7.4, illerweiss, { skip: 'tb' });
    b.dach(() => F.box(-4.5, 13.1, -9.4, 2.9, 0.22, 7.8, illerbraun, { bottom: true }));
    F.box((mx0 + 1.6 + mx1) / 2, 0, (mz - 14.6) / 2, mx1 - mx0 - 1.6, 12.4, mz + 14.6, illerweiss, { skip: 'tb' });
    for (const [x, s] of [[mx0 + 1.6, -1], [mx1, 1]]) b.at(x, 0, (mz - 14.6) / 2, s * PI / 2, () => F.extrude([[-4.7, 12.3], [4.7, 12.3], [0, 15.2]], -0.3, 0, illerweiss, { caps: 'f' }));
    walmdach(b, [mx0 + 1.5, mx1 + 0.1, -14.6, mz], 12.4, 15.6, illerbraun, { ueber: 0.3, links: -0.3, rechts: -0.3 });
    F.box(mx1 - 0.4, 14, -9.9, 0.8, 2.8, 0.8, illerweiss, { skip: 'b' });
    b.at(-4.95, 0, -5.7, 0, () => { for (const y of [1, 4.1, 7.4]) fenster(-0.1, y, 1.05, 1.6); });
    b.at(0, 0, mz, 0, () => { for (const x of [-1.4, 2.2]) for (const [y, h] of [[1.1, 1.3], [5, 1.35], [8.9, 1.35]]) fenster(x, y, 1, h); F.box(0.4, 2.4, 0.02, 0.45, 0.6, 0.08, illergrau, { skip: 'k', bottom: true }); });
    ecke(mx1, mz - 1, 1.25, 11.6, 0.9);
    b.at(mx1, 0, mz - 1, 0, () => b.at(0, 0, 1.25, 0, () => { for (const y of [5, 8.9]) fenster(0, y, 0.6, 1.3); }));
    F.box(8.6, 0, -9.3, 9, 5.9, 6, illerweiss, { skip: 'tb' });
    walmdach(b, [4.2, 13, -12.3, -6.3], 5.9, 8.2, illerbraun, { ueber: 0.35, links: -0.35, rechts: -0.35 });
    b.at(0, 0, -6.3, 0, () => { for (const x of [7.2, 9.3, 11.2]) fenster(x, 3.1, 0.9, 1.3); for (const x of [7.4, 10.2]) fenster(x, 0.6, 0.7, 0.9); });
    // Rechts das kleinere Giebelhaus, dahinter ragt der Torturm mit der Zwiebelhaube auf
    const [rx, rh, rt, rf, rz] = [15.4, 3.9, 7.4, 12.6, -6.9];
    F.extrude([[rx - rh, 0], [rx + rh, 0], [rx + rh, rt], [rx, rf], [rx - rh, rt]], -16.8, rz, illerweiss);
    const rk = (rf - rt) / rh;
    b.dach(() => F.extrude([[rx - rh - 0.45, rt - 0.45 * rk + 0.26], [rx - rh - 0.45, rt - 0.45 * rk + 0.04], [rx, rf - 0.03], [rx + rh + 0.45, rt - 0.45 * rk + 0.04], [rx + rh + 0.45, rt - 0.45 * rk + 0.26], [rx, rf + 0.3]], -17, rz + 0.3, illerbraun));
    b.at(rx, 0, rz, 0, () => {
      for (const [x, y, w, h] of [[-2, 1.2, 0.95, 1.35], [0.3, 1.2, 0.95, 1.35], [2.4, 1.2, 0.95, 1.35], [-2, 4.4, 0.95, 1.35], [0.3, 4.4, 0.95, 1.35], [2.4, 4.4, 0.95, 1.35], [-0.9, 8, 0.6, 0.85], [0.9, 8, 0.6, 0.85], [0, 10, 0.5, 0.7]]) fenster(x, y, w, h);
      if (!lod) for (const x of [-2, 2.4]) beide(s => F.box(x + s * 0.82, 4.3, 0.02, 0.5, 1.55, 0.06, HOLZ.ochsenblut, { skip: 'k', bottom: true }));
    });
    b.at(rx + rh, 0, -12, PI / 2, () => { for (const u of [-3, 0.4, 3.6]) for (const y of [1.2, 4.4]) fenster(u, y); });
    loft(F, [[acht(1.05, 20, -7.9), 0], [acht(1.05, 20, -7.9), 9.2]], illerweiss, { top: false });
    b.dach(() => loft(F, [[acht(1.35, 20, -7.9), 9.1], [acht(1.3, 20, -7.9), 9.26], [acht(0.05, 20, -7.9), 12.6]], illerbraun, { smooth: 2, bottom: true }));
    b.at(13.2, 0, -14.4, 0, () => {
      F.box(0, 0, 0, 6, 14.6, 6, illerweiss, { skip: 'tb' });
      F.box(0, 14.5, 0, 6.3, 0.3, 6.3, illergrau, { bottom: true });
      loft(F, [[acht(2.9, 0, 0), 14.7], [acht(2.84, 0, 0), 21.4]], illerweiss, { top: false });
      for (const y of [17.9, 21]) loft(F, [[acht(3, 0, 0), y], [acht(3, 0, 0), y + 0.24]], illergrau, { bottom: true });
      for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => b.at(0, 0, 2.86, 0, () => {
        beide(s => F.box(s * 1.08, 14.8, 0.02, 0.2, 6.2, 0.1, illergrau, { skip: 'kb' }));
        if (!lod) for (const y of [16.5, 19.7]) beide(s => F.extrude([...arch(s * 0.44, 0.74, y, 1.1, 6).slice(2), [s * 0.44 - 0.27, y + 0.73], ...arch(s * 0.44, 0.54, y, 1, 6).slice(2).reverse(), [s * 0.44 + 0.27, y + 0.73]], 0, 0.05, illergrau, { caps: 'f' }));
        if (i % 2 === 0) for (const y of [15.4, 18.6]) { F.box(0, y, 0.02, 0.62, 0.9, 0.08, illergrau, { skip: 'k', bottom: true }); F.rect(0, y + 0.1, 0.075, 0.42, 0.7, dunkel); }
      }));
      b.at(0, 0, 3, 0, () => { golduhr(b, 0, 12.2, 1, 0.02); });
      const wulst = [[3.1, 21.2], [3.2, 21.45], [3.75, 22.6], [3.9, 23.9], [3.5, 25.3], [2.5, 26.6], [1.2, 27.5], [0.4, 28.1], [0.1, 29]];
      b.dach(() => F.lathe(0, 0, 0, wulst, illerhaube, { seg: lod ? 10 : 20, bottom: true }));
      if (!lod) for (let i = 0; i < 20; i++) { const a = (i + 0.5) * PI / 10; for (let j = 1; j < 6; j++) { const [p, q] = [wulst[j], wulst[j + 1]]; F.rod([(p[0] + 0.02) * sin(a), p[1], (p[0] + 0.02) * cos(a)], [(q[0] + 0.02) * sin(a), q[1], (q[0] + 0.02) * cos(a)], 0.045, mix(illerhaube, DECKE.zinn, 0.4), { seg: 3 }); } }
      F.ball(0, 29.1, 0, 0.22, P.gold, { ws: 7, hs: 5 });
      F.rod([0, 29, 0], [0, 30, 0], 0.04, P.gold, { seg: 4 });
    });
  });
  // Am Hang wachsen Sträucher und junge Bäume
  const stufen = [[0, 22.4, 8.9, -9.2], [2.4, 22, 8.5, -9.5], [5.2, 21.2, 7.5, -10.5], [6, 20.6, 7.1, -10.9]];
  const hang = (x, y) => { const i = y < 2.4 ? 0 : y < 5.2 ? 1 : 2; const k = (y - stufen[i][0]) / (stufen[i + 1][0] - stufen[i][0]); const [rx, rz, m] = [1, 2, 3].map(n => stufen[i][n] + (stufen[i + 1][n] - stufen[i][n]) * k); return m + rz * (1 - Math.min(1, abs(x / rx)) ** 4) ** 0.25; };
  const strauch = [[-19, 3.2, 1.5], [-16.6, 1.9, 1.3], [-14, 4.2, 1.2], [-11.6, 1.5, 1.4], [-9.2, 3.6, 1.3], [-6.6, 2, 1.2], [-4, 4.2, 1.1], [-1.4, 1.7, 1.4], [1.2, 3.5, 1.2], [3.8, 2, 1.3], [6.4, 4.4, 1.2], [9, 1.9, 1.3], [11.6, 3.8, 1.4], [14.2, 2, 1.3], [16.8, 3.4, 1.4], [19, 3.2, 1.4]];
  for (const [i, [x, y, r]] of strauch.entries()) if (!lod || i % 2 === 0) krone(b, x, y, Math.min(hang(x, y) - 0.3 * r, -0.45 - r), lod ? r * 1.15 : r);
  for (const [x, z] of [[-15.8, -5.2], [-5.8, -4.3], [5.9, -4.6], [11.8, -4.4]]) ballTree(b, x, 5.9, z, 1.3, 4.6);
})), { laub: true });

// ==== Schloss Ismaning ====================================================================================================================
const isargelb = mix(PUTZ.land[1], PUTZ.ocker[0], 0.4);
const isarhell = mix(FASSADE.weiss, PUTZ.hell[1], 0.3);
const isarziegel = mix(DECKE.hellrot, DECKE.rot, 0.6);
const isarglas = mix(LACK.graphit, LACK.taube, 0.35);

export const schlossIsmaning = davorFrei(teil(44, 18, 16.6, b => {
  const { F, G, lod } = b;
  const [xi, xa, zm, zv, zh, traufe, first] = [12.4, 21.4, -10.4, -1.6, -17.8, 10.2, 14.2];
  // Der Mittelbau und zwei Flügel schließen den Hof auf drei Seiten ein
  F.box(0, 0, (zm + zh) / 2, 2 * xi + 0.4, traufe, zm - zh, isargelb, { skip: 'tb' });
  beide(s => F.box(s * (xi + xa) / 2, 0, (zv + zh) / 2, xa - xi, traufe, zv - zh, isargelb, { skip: 'tb' }));
  const gesims = (x, z, w, d) => { F.box(x, traufe - 0.5, z, w + 0.24, 0.24, d + 0.24, isarhell, { bottom: true }); F.box(x, 0, z, w + 0.12, 0.35, d + 0.12, mix(isarhell, FASSADE.kalk, 0.5), { skip: 'b' }); };
  gesims(0, (zm + zh) / 2, 2 * xi - 0.3, zm - zh);
  beide(s => gesims(s * (xi + xa) / 2, (zv + zh) / 2, xa - xi, zv - zh));
  walmdach(b, [-16.4, 16.4, zh + 0.15, zm], traufe, first - 0.15, isarziegel, { ueber: 0.4, links: 0, rechts: 0 });
  beide(s => b.at(s * (xi + xa) / 2, 0, 0, PI / 2, () => walmdach(b, [-zv, -zh, -(xa - xi) / 2, (xa - xi) / 2], traufe, first + 0.2, isarziegel, { ueber: 0.42 })));
  const fenster = (x, y, w, h) => { F.box(x, y - 0.16, 0.02, w + 0.36, h + 0.32, 0.1, isarhell, { skip: 'k', bottom: true }); const an = b.brennt(x, y); (an ? G : F).rect(x, y, 0.085, w, h, isarglas, { licht: an }); if (lod) return; F.box(x, y, 0.09, 0.07, h, 0.05, LACK.taube, { skip: 'kb' }); F.box(x, y + h * 0.62, 0.09, w, 0.07, 0.05, LACK.taube, { skip: 'k', bottom: true }); };
  const reihe = (x, ohne = false) => { if (!ohne) fenster(x, 1.1, 1.05, 1.5); fenster(x, 4.2, 1.2, 1.85); fenster(x, 7.7, 1.05, 1.1); };
  b.at(0, 0, zm, 0, () => {
    for (let i = -4; i <= 4; i++) reihe(i * 2.66, i === 0);
    // Das Portal in der Mitte: Bogentür aus Holz unter einem geraden Gesims
    F.box(0, 0, 0.06, 2.7, 3.55, 0.2, isarhell, { skip: 'kb' });
    F.box(0, 3.5, 0.14, 3.2, 0.24, 0.5, isarhell, { skip: 'k', bottom: true });
    F.extrude(arch(0, 1.9, 0, 3, lod ? 5 : 10), 0.17, 0.18, HOLZ.laerche, EBEN);
    if (!lod) { F.box(0, 0, 0.19, 0.06, 2.9, 0.04, laden, { skip: 'kb' }); for (const s of [-1, 1]) for (const y of [0.3, 1.3]) F.box(s * 0.46, y, 0.19, 0.6, 0.75, 0.03, mix(HOLZ.laerche, P.ink, 0.25), { skip: 'k', bottom: true }); }
    beide(s => { F.box(s * 1.75, 2.3, 0.19, 0.24, 0.5, 0.38, LACK.graphit, { skip: 'k', bottom: true }); G.box(s * 1.75, 2.36, 0.28, 0.17, 0.34, 0.26, P.gold, { skip: 'k', licht: true }); });
    // Blumenkübel und Poller im Hof
    for (const x of [-6.6, -4.9, -3.1, 2.6, 4.4, 6.2]) { F.frust(x, 0, 1.3, 0.55, 0.55, 0.75, 0.75, 0.6, LACK.graphit, { skip: 'b' }); busch(b, x, 0.85, 1.3, 0.5); if (!lod) b.organisch(() => { for (let i = 0; i < 5; i++) F.ball(x + 0.3 * cos(i * 1.3), 1.15 + (i % 2) * 0.1, 1.3 + 0.3 * sin(i * 1.3), 0.09, BLUMEN.weiss, { ws: 4, hs: 3 }); }, true); }
    if (!lod) for (let i = 0; i < 7; i++) { const x = -7.2 + i * 2.4; F.cyl(x, 0, 2.7, 0.09, 0.08, 0.95, LACK.graphit, { seg: 6 }); if (i < 6) F.rod([x, 0.85, 2.7], [x + 2.4, 0.85, 2.7], 0.025, LACK.graphit, { seg: 3 }); }
  });
  // Die Innenseiten der Flügel und ihre Stirnen mit halbrunden Fenstern unter der Traufe
  beide(s => {
    b.at(s * xi, 0, 0, -s * PI / 2, () => { for (const z of [-3.4, -5.7, -8]) reihe(s * z); });
    b.at(s * xa, 0, 0, s * PI / 2, () => { for (let i = 0; i < 6; i++) reihe(s * (3 + i * 2.6)); });
    b.at(s * (xi + xa) / 2, 0, zv, 0, () => beide(t => {
      const x = t * 2.1;
      fenster(x, 1, 1.25, 1.7);
      fenster(x, 3.9, 1.35, 2.6);
      F.extrude(arch(x, 1.9, 7.55, 1.5, lod ? 5 : 10).map(([u, v]) => [u, v < 7.56 ? 7.5 : v]), 0, 0.06, isarhell, { caps: 'f' });
      F.extrude(arch(x, 1.45, 7.75, 1.05, lod ? 5 : 10), 0.07, 0.08, isarglas, EBEN);
    }));
    // Die Laterne an der Ecke
    b.at(s * xi, 0, -2.6, -s * PI / 2, () => { F.box(0, 4.2, 0.35, 0.07, 0.07, 0.7, LACK.graphit, { bottom: true }); F.frust(0, 3.95, 0.72, 0.26, 0.26, 0.42, 0.42, 0.7, LACK.graphit, { bottom: true }); G.box(0, 4.02, 0.72, 0.36, 0.5, 0.36, P.gold, { licht: true }); });
  });
  // Auf dem Dach Gauben und gemauerte Kamine
  for (const x of [-9.6, -7.4, -3.7, -1.5, 5.6, 7.8]) gaube(b, x, 11.15, zm - 0.62, 0.9, 1, isarziegel, isarziegel, 1.5);
  for (const [x, w, h] of [[-7.6, 2, 0.95], [-3.4, 1, 1.2], [5.2, 2.2, 0.95], [10.2, 0.9, 2.2]]) { F.box(x, 13.2, -14.6, w, h + 0.9, 0.9, isarhell, { skip: 'b' }); F.box(x, 14.1 + h, -14.6, w + 0.2, 0.14, 1.1, mix(isarhell, FASSADE.kalk, 0.6), { bottom: true }); }
  for (const x of [-16.9, 16.9]) F.box(x, 13.6, -9, 0.9, 1.7, 1.4, isarhell, { skip: 'b' });
  // Vorn zwei Beete mit niedriger Hecke
  b.organisch(() => beide(s => { F.box(s * 8.2, 0, -2.4, 5.6, 0.7, 1.6, P.crown[2], { skip: 'b' }); }), true);
}));

// ==== Schloss Jettingen ===================================================================================================================
const mindelweiss = mix(FASSADE.weiss, P.tuenche[2], 0.5);
const mindeldach = mix(mix(DECKE.holzschindel, DECKE.anthrazit, 0.45), DECKE.braun, 0.15);
const mindelkegel = mix(DECKE.zinn, LACK.taube, 0.3);
const mindelrahmen = mix(HOLZ.teer, LACK.graphit, 0.4);
const mindelziegel = mix(DECKE.rot, DECKE.dunkelrot, 0.35);

export const schlossJettingen = davorFrei(teil(45, 18.4, 23.2, b => {
  const { F, lod } = b;
  const seg = lod ? 10 : 22;
  const cx = -5.3;
  const [halb, zv, zh, traufe, first] = [13.2, -4.6, -15.4, 12.4, 18.8];
  F.box(cx, 0, (zv + zh) / 2, 2 * halb, traufe, zv - zh, mindelweiss, { skip: 'tb' });
  walmdach(b, [cx - halb, cx + halb, zh, zv], traufe, first, mindeldach, { ueber: 0.3, links: 4.2, rechts: 4.2 });
  F.box(cx, traufe - 0.42, zv + 0.02, 2 * halb, 0.3, 0.3, mix(mindelweiss, FASSADE.zink, 0.35), { skip: 'k', bottom: true });
  const fenster = (x, y, w, h, tiefe) => sprossenfenster(b, x, y, w, h, mindelrahmen, { quer: [0.55], rand: 0.08, tiefe });
  b.at(cx, 0, zv, 0, () => {
    for (const x of [-9.2, -4.6, 0, 4.6, 9.2]) { if (x) fenster(x, 1.7, 0.85, 1.1); fenster(x, x ? 4.7 : 5.5, 1.15, 1.35); fenster(x, 8.5, 1.15, 1.4); }
    F.box(-6.6, 7.3, 0.03, 13.2, 0.16, 0.1, mix(mindelweiss, FASSADE.zink, 0.5), { skip: 'k', bottom: true });
    // Das Tor in einem Bogen aus Quadern, zwei Laternen daneben
    const stein = mix(STEIN.hellsand, FASSADE.kalk, 0.5);
    F.extrude(arch(0, 3.5, 0, 4, lod ? 6 : 12), 0, 0.1, stein, { caps: 'f' });
    if (!lod) for (let i = 0; i < 9; i++) { const a = (i + 0.5) * PI / 9; F.extrude([[1.33 * cos(a - 0.15), 2.25 + 1.33 * sin(a - 0.15)], [1.86 * cos(a - 0.15), 2.25 + 1.86 * sin(a - 0.15)], [1.86 * cos(a + 0.15), 2.25 + 1.86 * sin(a + 0.15)], [1.33 * cos(a + 0.15), 2.25 + 1.33 * sin(a + 0.15)]], 0.1, 0.16, stein, { caps: 'f' }); }
    F.extrude(arch(0, 2.6, 0, 3.55, lod ? 6 : 12), 0.11, 0.12, laden, EBEN);
    beide(s => { F.box(s * 2.5, 2.9, 0.22, 0.3, 0.62, 0.46, LACK.graphit, { skip: 'k', bottom: true }); b.G.box(s * 2.5, 2.98, 0.32, 0.22, 0.4, 0.32, P.gold, { skip: 'k', licht: true }); });
  });
  b.at(cx + halb, 0, (zv + zh) / 2, PI / 2, () => { for (const u of [-2, 1.4]) { for (const [y, h] of [[1.7, 1.1], [4.7, 1.35], [8.5, 1.4]]) fenster(u, y, 1.05, h); } });
  b.at(cx - halb, 0, (zv + zh) / 2, -PI / 2, () => { for (const u of [-1.4, 2]) { for (const [y, h] of [[1.7, 1.1], [4.7, 1.35], [8.5, 1.4]]) fenster(u, y, 1.05, h); } });
  for (const x of [-4.8, 0, 4.8]) { const [y, z] = [13.1, zv - 0.3]; F.box(cx + x, y, z - 0.9, 1.3, 0.95, 1.8, mindeldach, { skip: 'kb' }); b.dach(() => b.at(cx + x, 0, z, PI / 2, () => F.extrude([[-0.15, y + 0.9], [1.9, y + 1.65], [1.9, y + 1.8], [-0.15, y + 1.06]], -0.8, 0.8, mindeldach))); F.rect(cx + x, y + 0.14, z + 0.012, 1, 0.66, dunkel); }
  for (const [x, z] of [[-5.5, -11.4], [-2.2, -8.6], [8.6, -11]]) F.box(cx + x, 15.4, z, 0.75, 3.6, 0.75, mix(FASSADE.ziegel, STEIN.bruch, 0.15), { skip: 'b' });
  // Vier runde Türme stehen an den Ecken, die vorderen treten weit vor die Wand. Die flachen Fensterrahmen reichen tief in die Rundung, sonst
  // sieht man beim Vorbeifahren hinter ihnen hindurch
  for (const [s, z] of [[-1, -4.9], [1, -4.9], [-1, -14.9], [1, -14.9]]) {
    const vorn = z > -9;
    b.at(cx + s * (halb + 0.5), 0, z, 0, () => {
      F.cyl(0, 0, 0, 3.05, 2.95, 15, mindelweiss, { seg, top: false });
      b.dach(() => F.lathe(0, 0, 0, [[3.5, 14.7], [3.46, 14.88], [2.5, 16.3], [0.12, 21.6]], mindelkegel, { seg, bottom: true }));
      F.rod([0, 21.3, 0], [0, 23, 0], 0.05, LACK.graphit, { seg: 4 });
      F.ball(0, 22.1, 0, 0.24, mindelkegel, { ws: 7, hs: 5 });
      for (const a of vorn ? [s * 0.15, s * 1.05, s * 1.95] : [s * 1.5, s * 2.3]) b.at(0, 0, 0, a, () => b.at(0, 0, 2.99, 0, () => { for (const [y, h] of [[1.7, 1.05], [5.1, 1.35], [8.6, 1.4], [11.9, 1.35]]) fenster(0, y, 0.95, h, lod ? 0.34 : 0.24); }));
    });
  }
  // Rechts das Wirtschaftsgebäude: glatter weißer Giebel mit einem runden und einem ovalen Fenster
  const [kx, kh, kt, kf] = [17.3, 4.3, 6.6, 12.4];
  F.extrude([[kx - kh, 0], [kx + kh, 0], [kx + kh, kt], [kx, kf], [kx - kh, kt]], -16.4, -5.2, mindelweiss);
  const kk = (kf - kt) / kh;
  b.dach(() => F.extrude([[kx - kh - 0.3, kt - 0.3 * kk + 0.22], [kx - kh - 0.3, kt - 0.3 * kk + 0.03], [kx, kf - 0.02], [kx + kh + 0.3, kt - 0.3 * kk + 0.03], [kx + kh + 0.3, kt - 0.3 * kk + 0.22], [kx, kf + 0.26]], -16.6, -5.3, mindelziegel));
  b.at(kx, 0, -5.2, 0, () => {
    F.box(0, 6.5, 0.02, 8.7, 0.22, 0.16, mix(mindelweiss, FASSADE.zink, 0.3), { skip: 'k', bottom: true });
    const rund = (x, y, rx, ry) => { const r = ngon(lod ? 10 : 18, 1); F.extrude(r.map(([u, v]) => [x + u * (rx + 0.14), y + v * (ry + 0.14)]), 0, 0.06, mix(mindelweiss, FASSADE.zink, 0.45), { caps: 'f' }); F.extrude(r.map(([u, v]) => [x + u * rx, y + v * ry]), 0.07, 0.08, dunkel, EBEN); };
    rund(0.3, 2.4, 0.85, 0.55);
    rund(0.3, 5.1, 0.42, 0.42);
    F.box(0.3, 8.4, 0.02, 0.4, 1, 0.06, dunkel, { skip: 'k', bottom: true });
  });
  // Vor dem Tor führen Stufen hinab, neben ihnen blühen Rosen
  const stufe = mix(STEIN.kalk, FASSADE.kiesel, 0.5);
  for (let i = 0; i < 3; i++) F.box(cx, 0, -2.7 + i * 0.42, 2.2, 0.48 - i * 0.16, 0.44, stufe, { skip: 'b' });
  beide(s => {
    for (const z of [-2.9, -1.4]) { F.box(cx + s * 1.4, 0, z, 0.5, 1.1, 0.5, stufe, { skip: 'b' }); F.ball(cx + s * 1.4, 1.35, z, 0.27, stufe, { ws: 7, hs: 5 }); }
    b.organisch(() => F.box(cx + s * 4.5, 0, -2.2, 5.4, 0.55, 2, P.crown[2], { skip: 'b' }), true);
    const n = lod ? 4 : 11;
    if (blueht(b)) for (let i = 0; i < n; i++) { const [x, z] = [cx + s * (2.2 + i * 4.6 / (n - 1)), -2.2 + (i % 3 - 1) * 0.55]; b.organisch(() => F.ball(x, 0.72, z, lod ? 0.75 : 0.46, [BLUMEN.rosa, mix(BLUMEN.rosa, BLUMEN.weiss, 0.5), BLUMEN.rosa][i % 3], { ws: 6, hs: 4, sy: 0.75 }), true); }
  });
  for (const [x, z, r] of [[13.6, -3.4, 1.3], [15.4, -3.9, 0.9], [-20.6, -1.4, 0.8]]) busch(b, x, r * 0.55, z, r);
}));

// ==== Schloss Dyck, Jüchen ================================================================================================================
const dyckgelb = mix(PUTZ.ocker[0], PUTZ.bunt[0], 0.45);
const dyckstein = mix(FASSADE.kalk, FASSADE.zink, 0.45);
const dyckschiefer = mix(mix(DECKE.schiefer, DECKE.pech, 0.4), P.ink, 0.06);
const dyckhaube = mix(DECKE.schiefer, DECKE.zinn, 0.35);
const dyckmauer = mix(mix(STEIN.grauwacke, STEIN.bruch, 0.5), FASSADE.kiesel, 0.12);
const dyckwasser = mix(mix(P.water, P.ink, 0.5), P.crown[2], 0.2);

export const schlossDyck = davorFrei(teil(46, 18.2, 24, b => {
  const { F, W, lod } = b;
  const y0 = 2.9;
  // Das Schloss steht im Wasser auf einer Terrasse aus Bruchstein, oben läuft eine steinerne Brüstung
  b.mauerwerk([dyckmauer], () => { F.box(-4.3, 0, -10.9, 36.4, y0, 13.8, dyckmauer, { skip: 'b' }); F.box(18.1, 0, -12.5, 8.6, 1.4, 10.4, dyckmauer, { skip: 'b' }); }, BRUCHSTEIN);
  F.box(-4.3, y0 - 0.02, -10.9, 36.6, 0.16, 14, dyckstein, { bottom: true });
  b.at(0, y0 + 0.14, -4.1, 0, () => {
    const [a, c, n] = [-15.6, 13.7, lod ? 10 : 46];
    F.box((a + c) / 2, 0, 0, c - a, 0.16, 0.34, dyckstein, { skip: 'b' });
    F.box((a + c) / 2, 0.82, 0, c - a, 0.16, 0.38, dyckstein, { bottom: true });
    for (let i = 0; i < n; i++) F.box(a + (i + 0.5) * (c - a) / n, 0.14, 0, lod ? 0.42 : 0.2, 0.7, 0.2, dyckstein, { skip: 'tb' });
    for (const x of [a, -6.5, c]) { F.box(x, 0, 0, 0.9, 1.5, 0.7, dyckstein, { skip: 'b' }); F.ball(x, 1.85, 0, 0.38, dyckstein, { ws: 7, hs: 5, sy: 1.15 }); }
  });
  F.box(-5, 0.35, -3.98, 0.9, 1.5, 0.08, dunkel, { skip: 'kb' });
  const fenster = (x, y, w, h, n = 3) => sprossenfenster(b, x, y, w, h, FASSADE.weiss, { quer: Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), rand: 0.07 });
  const gewaende = (x, y, w, h, n) => { F.box(x, y - 0.24, 0.01, w + 0.44, h + 0.44, 0.06, dyckstein, { skip: 'k', bottom: true }); b.at(0, 0, 0.03, 0, () => fenster(x, y, w, h, n)); };
  /** Eckturm: unten achteckig, darüber die geschweifte Haube mit dem kleinen Aufsatz. */
  const eckturm = (x, z, r, traufe, k = 1) => {
    loft(F, [[acht(r, x, z), 0], [acht(r, x, z), traufe]], dyckgelb, { top: false });
    b.dach(() => loft(F, [[acht(r + 0.5, x, z), traufe - 0.18], [acht(r + 0.46, x, z), traufe + 0.06], [acht(r * 0.84, x, z), traufe + 1.1 * k], [acht(r * 0.6, x, z), traufe + 2.5 * k], [acht(r * 0.55, x, z), traufe + 4 * k], [acht(r * 0.66, x, z), traufe + 4.2 * k], [acht(r * 0.66, x, z), traufe + 4.5 * k], [acht(r * 0.5, x, z), traufe + 5.2 * k], [acht(r * 0.2, x, z), traufe + 6 * k], [acht(0.05, x, z), traufe + 7.2 * k]], dyckhaube, { smooth: 2, bottom: true }));
    fahne(b, x, traufe + 7 * k, z, 1.5);
  };
  b.at(0, y0 + 0.1, 0, 0, () => {
    // Rechts der Hauptbau unter seinem steilen Walmdach
    const [x0, x1, zf, zb, traufe, first] = [-4.4, 12.2, -6.6, -17, 8.8, 16.2];
    F.box((x0 + x1) / 2, 0, (zf + zb) / 2, x1 - x0, traufe, zf - zb, dyckgelb, { skip: 'tb' });
    walmdach(b, [x0, x1, zb, zf], traufe, first, dyckschiefer, { ueber: 0.5, links: 4.2, rechts: 4.2 });
    b.at(0, 0, zf, 0, () => {
      for (let i = 0; i < 6; i++) { const x = -1.2 + i * 2.04; gewaende(x, 1.9, 0.95, 1.9, 4); gewaende(x, 5.5, 0.95, 2.3, 5); if (i % 2) { F.box(x, 0.45, 0.01, 0.8, 0.6, 0.06, dyckstein, { skip: 'k', bottom: true }); F.rect(x, 0.55, 0.05, 0.55, 0.4, dunkel); } }
    });
    for (const x of [0, 3.9, 7.8]) gaube(b, x, 10, zf - 0.55, 1, 1.05, FASSADE.weiss, dyckschiefer, 1.5);
    for (const x of [1.6, 6.2]) gaube(b, x, 12.6, zf - 2.3, 0.6, 0.6, dyckschiefer, dyckschiefer, 1);
    fahne(b, 0.2, first, -11.8, 1.6);
    fahne(b, 7.6, first, -11.8, 1.6);
    eckturm(x0 + 0.1, zf + 0.1, 2.2, traufe);
    eckturm(x1 - 0.1, zf + 0.1, 2.2, traufe);
    for (const x of [x0 + 0.1, x1 - 0.1]) for (const ry of [0, -PI / 4, PI / 4]) b.at(x, 0, zf + 0.1, ry, () => b.at(0, 0, 2.2, 0, () => { gewaende(0, 1.9, 0.62, 1.9, 4); gewaende(0, 5.6, 0.62, 2, 4); }));
    b.at(x1, 0, (zf + zb) / 2, PI / 2, () => { for (const u of [-2.4, 0.2, 2.8]) { gewaende(u, 1.9, 0.95, 1.9, 4); gewaende(u, 5.5, 0.95, 2.3, 5); } });
    // Links der lange Flügel, er steht weiter hinten und hat ein eigenes Dach
    const [a0, a1, af, ab, at, ad] = [-19.4, -6.6, -9.6, -17, 8.2, 13.6];
    F.box((a0 + a1) / 2, 0, (af + ab) / 2, a1 - a0, at, af - ab, dyckgelb, { skip: 'tb' });
    walmdach(b, [a0, a1, ab, af], at, ad, dyckschiefer, { ueber: 0.42, links: 3, rechts: 3.2 });
    b.at(0, 0, af, 0, () => { for (let i = 0; i < 7; i++) { const x = -16.8 + i * 1.62; gewaende(x, 1.7, 0.78, 1.7, 4); gewaende(x, 5, 0.78, 1.9, 4); } });
    for (const x of [-15.2, -12.6, -10]) gaube(b, x, 9.2, af - 0.6, 0.8, 0.7, dyckschiefer, dyckschiefer, 1.2);
    eckturm(a0 + 0.3, af + 0.1, 1.8, at, 0.86);
    b.at(a0 + 0.3, 0, af + 0.1, 0, () => b.at(0, 0, 1.8, 0, () => { gewaende(0, 1.7, 0.62, 1.7, 4); gewaende(0, 5, 0.62, 1.8, 4); }));
    for (const [x, z, h] of [[-14.6, -14.2, 3.2], [-7.4, -12.2, 4.4], [-5.4, -14.4, 4]]) { F.box(x, 9, z, 0.95, h + 2.6, 0.8, mix(FASSADE.ziegel, STEIN.bruch, 0.25), { skip: 'b' }); F.box(x, 11.5 + h, z, 1.15, 0.16, 1, dyckstein, { bottom: true }); }
    // Dazwischen der schmale Verbindungsbau mit der hohen Bogentür und der geschwungenen Treppe
    F.box(-5.9, 0, -12.6, 2.8, 8, 7.4, dyckgelb, { skip: 'tb' });
    walmdach(b, [-7.6, -4, -16.4, -8.9], 8, 11, dyckschiefer, { ueber: 0.2, links: -0.2, rechts: -0.2 });
    b.at(-7.1, 0, -8.9, 0, () => { bogen(b, 0.1, 1.1, 1.3, 2.7, dyckstein, { licht: true }); gewaende(0.1, 5, 0.85, 1.9, 4); });
    for (let i = 0; i < 5; i++) F.box(-7, 0, -8.5 + i * 0.36, 2, 1.1 - i * 0.22, 0.38, dyckstein, { skip: 'b' });
  });
  // Rechts jenseits des Grabens die lange niedrige Vorburg mit hellerem Schieferdach
  b.at(0, 1.3, 0, 0, () => {
    F.box(18.3, 0, -14, 7.8, 4.7, 5.6, dyckgelb, { skip: 'tb' });
    walmdach(b, [14.4, 22.2, -16.8, -11.2], 4.7, 8.4, mix(dyckhaube, DECKE.schieferhell, 0.6), { ueber: 0.35, links: 2, rechts: -0.3 });
    b.at(0, 0, -11.2, 0, () => { for (const x of [15.8, 17.5, 19.2, 20.9]) { fenster(x, 2.6, 0.75, 1.3, 3); if (x !== 17.5) fenster(x, 0.5, 0.6, 0.9, 2); } F.box(17.5, 0, 0.03, 1.2, 2, 0.1, laden, { skip: 'kb' }); });
    for (const x of [16.4, 19, 21]) gaube(b, x, 5.9, -11.75, 0.6, 0.55, dyckschiefer, dyckschiefer, 1);
    b.at(14.4, 0, -14, -PI / 2, () => fenster(0.6, 2.6, 0.75, 1.3, 3));
  });
  // Davor der Wassergraben, rechts reicht das Ufer mit Gras bis an die Mauer
  const rand = mix(dyckmauer, P.grass[2], 0.35);
  F.box(-1.4, 0, -0.55, 43, 0.34, 0.4, rand, { skip: 'b' });
  F.box(-22.7, 0, -2.3, 0.4, 0.34, 3.8, rand, { skip: 'b' });
  F.box(19.9, 0, -2.3, 0.4, 0.34, 3.8, rand, { skip: 'b' });
  F.box(-1.4, 0, -2.38, 42.2, 0.08, 3.24, mix(dyckwasser, P.ink, 0.3), { skip: 'bfklr' });
  W.poolRect(-1.4, 0.25, -2.38, 42.2, 3.24, dyckwasser, { rings: 0.06 });
  b.organisch(() => F.extrude([[14, 0.1], [22.36, 0.1], [22.36, 1.3], [16.2, 1.2]], -7.4, -4.1, P.grass[1]), RINDE);
  for (const [x, z, r] of [[14.9, -5.4, 1.2], [17.2, -5.2, 0.8], [21.3, -6, 1.1]]) busch(b, x, 0.9 + r * 0.5, z, r);
}));

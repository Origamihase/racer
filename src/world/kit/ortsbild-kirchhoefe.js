// Fünf Kirchen nach ihren Fotos (#680, Runde 10): die Wehrkirche in Dorlar (Lahnau), die Jakobuskirche in Langgöns, St. Kilian in
// Lügde, die Abteikirche Königsmünster in Meschede und die evangelische Kirche in Mogendorf. Bis zum 2.1.2027 standen dort Landhäuser, Giebel, ein
// Osterrad und Brennöfen aus dem Baukasten. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes
// Teil steht um x = 0, vorn ist +z.
import { BACKSTEIN, BRUCHSTEIN, RINDE } from '../../curve.js';
import { BACKSTEINE, BLUMEN, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { sprossenfenster, walmdach } from './ortsbild-tuerme.js';
import { acht, bogen, golduhr, seiten, vier } from './ortsbild-turmkirchen.js';
import { ballTree } from './parts.js';
import { loft } from './wahrzeichen-formen.js';
import { blueht, kastenton } from './winterblumen.js';

const { PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const recht = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Kreuz mit Kugel auf einer Turmspitze, auf Wunsch mit Hahn. y: wo die Spitze endet. */
function kreuz(b, x, y, z, h, farbe, { kugel = 0.26, gold = P.gold, hahn = false } = {}) {
  const { F, G, lod } = b;
  F.rod([x, y - 0.3, z], [x, y + h, z], 0.05, farbe, { seg: 4 });
  if (kugel) G.ball(x, y + h * 0.14, z, kugel, gold, { ws: 7, hs: 5 });
  F.rod([x - h * 0.19, y + h * 0.58, z], [x + h * 0.19, y + h * 0.58, z], 0.05, farbe, { seg: lod ? 3 : 4 });
  if (hahn) G.extrude([[x - 0.5, y + h + 0.5], [x - 0.3, y + h + 0.08], [x + 0.18, y + h], [x + 0.4, y + h + 0.42], [x + 0.5, y + h + 0.62], [x + 0.2, y + h + 0.66], [x, y + h + 0.3], [x - 0.28, y + h + 0.62]], z - 0.03, z + 0.03, gold);
}
/** Schallöffnung: roter Rahmen, dahinter schräge Bretter. */
function schallloch(b, x, y, w, h, brett, { rund = true, rahmen } = {}) {
  const { F, lod } = b;
  const form = (d, z0, z1, farbe, o) => F.extrude(rund ? arch(x, w + 2 * d, y - d, h + 2 * d, lod ? 2 : 6) : [[x - w / 2 - d, y - d], [x + w / 2 + d, y - d], [x + w / 2 + d, y + h + d], [x - w / 2 - d, y + h + d]], z0, z1, farbe, o);
  if (rahmen != null) form(0.1, 0, 0.05, rahmen, { caps: 'f' });
  form(0, 0.06, 0.07, mix(brett, P.ink, 0.5), EBEN);
  if (!lod) for (let i = 0; i < 4; i++) F.box(x, y + 0.06 + i * h * 0.22, 0.09, w - 0.06, h * 0.1, 0.08, brett, { skip: 'k', bottom: true });
}

// ==== Wehrkirche Dorlar, Lahnau ===========================================================================================================
const dorlarweiss = mix(FASSADE.weiss, FASSADE.kiesel, 0.18);
const dorlarschiefer = mix(DECKE.schieferhell, DECKE.pech, 0.42);
const dorlarrot = mix(HOLZ.ochsenblut, LACK.weinrot, 0.3);
const dorlarsand = mix(STEIN.tuff, STEIN.rotsand, 0.5);
const dorlarmauer = mix(STEIN.bruch, STEIN.rotsand, 0.35);

export const wehrkircheLahnau = Object.assign(davorFrei(teil(36, 18, 29.4, b => {
  const { F, lod } = b;
  // Der alte Kirchhof liegt höher als die Straße und ist von einer Mauer aus Bruchstein umgeben
  const y0 = 1.2;
  b.organisch(() => F.box(0, 0, -9.3, 35.2, y0, 16.8, P.grass[1], { skip: 'b' }), RINDE);
  b.mauerwerk([dorlarmauer], () => { F.box(0, 0, -0.95, 35.8, 1.75, 0.7, dorlarmauer, { skip: 'b' }); beide(s => F.box(s * 17.55, 0, -9.6, 0.7, 1.75, 16.6, dorlarmauer, { skip: 'bf' })); }, BRUCHSTEIN);
  F.box(0, 1.74, -0.95, 35.9, 0.12, 0.84, mix(dorlarmauer, STEIN.kalk, 0.25), { bottom: true });
  b.at(0, y0 - 0.1, 0, 0, () => {
    const [x0, x1, zf, zb, H, first] = [-10.6, 5.6, -5.8, -15.8, 8.7, 16];
    const [zm, halb] = [(zf + zb) / 2, (zf - zb) / 2];
    // Langhaus mit hohem Schieferdach; die Giebel haben rote Ortgangbretter
    F.box((x0 + x1) / 2, 0, zm, x1 - x0, H, 2 * halb, dorlarweiss, { skip: 'tb' });
    for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, s * PI / 2, () => {
      F.extrude([[-halb, H - 0.1], [halb, H - 0.1], [0, first - 0.12]], -0.4, 0, dorlarweiss, { caps: 'f' });
      if (s < 0) schallloch(b, 0.1, 9.8, 1, 2.05, dorlarrot, { rund: false });
      beide(t => F.extrude([[t * (halb + 0.3), H - 0.62], [t * (halb + 0.3), H - 0.3], [0, first + 0.06], [0, first - 0.28]], 0.2, 0.27, dorlarrot));
    });
    langdach(b, x0 - 0.2, x1 + 0.2, zm, halb, H, first, dorlarschiefer, 0.4);
    F.box((x0 + x1) / 2, H - 0.42, zf + 0.06, x1 - x0, 0.26, 0.12, dorlarrot, { skip: 'k', bottom: true });
    // Strebepfeiler mit schrägen Schieferdächern, dazwischen drei Spitzbogenfenster
    const pfeiler = (x, z, h, w = 1.35, t = 1.5) => {
      F.box(x, 0, z + t / 2, w, h - 1.2, t, dorlarweiss, { skip: 'tbk' });
      b.at(x, 0, z, PI / 2, () => {
        F.extrude([[-t, h - 1.25], [0, h - 1.25], [0, h], [-t, h - 1.1]], -w / 2, w / 2, dorlarweiss);
        b.dach(() => F.extrude([[-t - 0.22, h - 1.3], [-t - 0.22, h - 1.16], [0, h + 0.18], [0, h]], -w / 2 - 0.12, w / 2 + 0.12, dorlarschiefer));
      });
      F.box(x, 1.9, z + t / 2 + 0.02, w + 0.1, 0.24, t + 0.1, dorlarsand, { skip: 'k', bottom: true });
    };
    for (const u of [x0 + 0.7, -5.9, -1, x1 - 0.7]) pfeiler(u, zf, 7.1);
    const spitz = (u, y, w, h) => {
      bogen(b, u, y, w, h, dorlarsand, { spitz: true, rand: 0.14, licht: true });
      if (!lod) { F.box(u, y, 0.1, 0.09, h * 0.82, 0.05, dorlarsand, { skip: 'kb' }); F.rod([u, y + h * 0.5, 0.11], [u - w * 0.36, y + h * 0.72, 0.11], 0.05, dorlarsand, { seg: 4 }); F.rod([u, y + h * 0.5, 0.11], [u + w * 0.36, y + h * 0.72, 0.11], 0.05, dorlarsand, { seg: 4 }); }
    };
    b.at(0, 0, zf, 0, () => { for (const u of [-7.9, -3.5, 2.1]) spitz(u, 1.8, 1.35, 3.6); });
    // Kleine Gaube im Dach
    F.box(-1.9, H + 1.5, zf - 1.35, 0.8, 0.75, 1, dorlarschiefer, { skip: 'kb' });
    b.dach(() => F.extrude([[-2.5, H + 2.16], [-1.3, H + 2.16], [-1.9, H + 2.62]], zf - 2.6, zf - 0.72, dorlarschiefer));
    F.box(-1.9, H + 1.68, zf - 0.82, 0.5, 0.46, 0.05, dorlarrot, { skip: 'k', bottom: true });
    // Der niedrigere Chor endet in drei Seiten
    const chor = (r, y) => [[[x1 - 0.1, zm - 4 - r], [x1 + 6.2 + r * 0.4, zm - 4 - r], [x1 + 9 + r, zm - 1.7 - r * 0.4], [x1 + 9 + r, zm + 1.7 + r * 0.4], [x1 + 6.2 + r * 0.4, zm + 4 + r], [x1 - 0.1, zm + 4 + r]], y];
    loft(F, [chor(0, 0), chor(0, 6.3)], dorlarweiss, { top: false });
    loft(F, [chor(0.1, 0), chor(0.1, 0.5)], dorlarsand);
    b.dach(() => loft(F, [chor(0.4, 6.1), chor(0.4, 6.26), [[[x1 - 0.1, zm - 0.05], [x1 + 5.6, zm - 0.05], [x1 + 5.7, zm - 0.03], [x1 + 5.7, zm + 0.03], [x1 + 5.6, zm + 0.05], [x1 - 0.1, zm + 0.05]], 12]], dorlarschiefer, { smooth: 2, bottom: true }));
    b.at(0, 0, zm + 4, 0, () => {
      F.box(x1 + 2.9, 2.7, 0.03, 0.95, 1.15, 0.06, dorlarsand, { skip: 'k', bottom: true });
      F.rect(x1 + 2.9, 2.88, 0.075, 0.56, 0.78, dunkel);
    });
    pfeiler(x1 + 5.5, zm + 4, 5.5, 0.95, 1);
    b.at(x1 + 7.6, 0, zm + 2.85, Math.atan2(2.8, 2.3), () => spitz(0, 2.1, 1.15, 2.6));
    b.at(x1 + 9, 0, zm, PI / 2, () => spitz(0, 2.1, 1.15, 2.6));
    // Vorhalle auf der linken Seite
    F.box(x0 - 1.8, 0, zm - 1, 3.6, 2.5, 5.4, dorlarweiss, { skip: 'tbr' });
    b.at(x0 - 3.6, 0, zm - 1, -PI / 2, () => { F.extrude([[-2.7, 2.4], [2.7, 2.4], [0, 5.7]], -0.3, 0, dorlarweiss, { caps: 'f' }); });
    langdach(b, x0 - 3.85, x0 + 0.05, zm - 1, 2.7, 2.5, 5.9, dorlarschiefer, 0.35);
    // ---- Dachreiter: achteckig, mit Schiefer verkleidet, zweimal eingezogen
    const tx = x1 - 2.9;
    loft(F, [[acht(2.2, tx, zm), 12.2], [acht(2.12, tx, zm), 17.5]], dorlarschiefer, { top: false });
    loft(F, [[acht(2.36, tx, zm), 17.3], [acht(2.36, tx, zm), 17.56]], dorlarrot, { bottom: true });
    b.dach(() => loft(F, [[acht(2.5, tx, zm), 17.5], [acht(2.42, tx, zm), 17.66], [acht(1.85, tx, zm), 18.9], [acht(1.12, tx, zm), 19.9]], dorlarschiefer, { smooth: 2, bottom: true }));
    loft(F, [[acht(1.02, tx, zm), 19.6], [acht(1, tx, zm), 21.9]], dorlarschiefer, { top: false });
    loft(F, [[acht(1.12, tx, zm), 21.75], [acht(1.12, tx, zm), 21.95]], dorlarrot, { bottom: true });
    b.dach(() => loft(F, [[acht(1.24, tx, zm), 21.9], [acht(1.18, tx, zm), 22.05], [acht(0.98, tx, zm), 23.1], [acht(0.62, tx, zm), 23.8], [acht(0.06, tx, zm), 24.2]], dorlarschiefer, { smooth: 2, bottom: true }));
    for (let i = 0; i < 8; i++) b.at(tx, 0, zm, i * PI / 4, () => {
      b.at(0, 0, 2.14, 0, () => { if (i % 4 === 2) golduhr(b, 0, 15.9, 0.62, 0); else if (!lod || i % 2 === 0) schallloch(b, 0, 15.5, 0.62, 1.3, dorlarrot); });
      if (!lod || i % 2 === 0) b.at(0, 0, 1.01, 0, () => schallloch(b, 0, 20.7, 0.52, 0.85, dorlarrot));
    });
    kreuz(b, tx, 24.1, zm, 3, LACK.graphit, { kugel: 0.3, hahn: true });
  });
  for (const [x, z, r, h] of [[15.5, -3.6, 2.1, 9], [-15.5, -3.6, 1.9, 8.2]]) ballTree(b, x, y0 - 0.05, z, r, h);
  for (const [x, z, r] of [[-12.6, -3.4, 0.9], [12.6, -3, 0.8], [-16.2, -2.6, 0.8]]) busch(b, x, y0 + r * 0.5, z, r);
})), { laub: true });

// ==== Jakobuskirche, Langgöns =============================================================================================================
const goensweiss = mix(FASSADE.weiss, PUTZ.hell[1], 0.3);
const goensschiefer = mix(mix(DECKE.schiefer, DECKE.anthrazit, 0.5), DECKE.pech, 0.2);
const goensdach = mix(goensschiefer, DECKE.zinn, 0.3);
const goensrot = mix(HOLZ.ochsenblut, DECKE.rot, 0.35);

export const kircheLanggoens = Object.assign(davorFrei(teil(38, 18.4, 37.6, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -9.3, 37.4, 0.14, 17.8, P.grass[1], { skip: 'b' }), RINDE);
  // ---- Der moderne Kirchenraum: weiße Wände, ein Fensterband und darüber das hohe Schieferdach
  const [x0, x1, zf, zb] = [-14.6, 2.4, -6.4, -17.4];
  const zm = (zf + zb) / 2;
  F.box((x0 + x1) / 2, 0, zm, x1 - x0, 6.3, zf - zb, goensweiss, { skip: 'tb' });
  F.box((x0 + x1) / 2, 6.1, zm, x1 - x0 + 0.5, 0.85, zf - zb + 0.5, goensschiefer, { skip: 't', bottom: true });
  b.dach(() => loft(F, [[recht(x0 - 0.3, x1 + 0.3, zb - 0.3, zf + 0.3), 6.9], [recht(x0 + 4.1, x1 + 0.3, zm - 1.1, zm + 1.1), 13], [recht(x0 + 4.9, x1 + 0.3, zm - 0.06, zm + 0.06), 13.8]], goensdach, { smooth: 2 }));
  b.at(0, 0, zf, 0, () => { for (let i = 0; i < 4; i++) { F.rect(-6.2 + i * 2.3, 5.05, 0.02, 1.9, 0.98, dunkel); } F.box(-2.6, 4.75, 0.05, 9.6, 0.16, 0.1, FASSADE.weiss, { skip: 'k', bottom: true }); });
  // ---- Davor der niedrige Anbau mit breitem Schieferrand, er knickt zweimal
  const grund = r => [[-17.4 - r, -9.5], [-17.4 - r, -5 + r], [-11.6 - r * 0.4, -3.6 + r], [-3.2 + r * 0.4, -3.6 + r], [-1.2, -5 + r], [6.4, -5 + r], [7.6 - r * 0.3, -3.9 + r], [15.6 + r, -3.9 + r], [15.6 + r, -9.5]];
  loft(F, [[grund(-0.35), 0], [grund(-0.35), 3]], goensweiss, { top: false });
  b.dach(() => loft(F, [[grund(0), 2.9], [grund(0.28), 2.96], [grund(0.05), 4.25], [grund(-1.6), 4.75]], goensschiefer, { smooth: 2, bottom: true }));
  for (const [u, z, w, y, h] of [[-7.4, -3.95, 6.4, 2.2, 0.66], [11.2, -4.25, 6.4, 0.9, 1.95], [3, -5.35, 4.6, 0.14, 2.75]]) {
    F.rect(u, y, z + 0.02, w, h, dunkel);
    if (!lod) for (let i = 1; i < 4; i++) F.box(u - w / 2 + i * w / 4, y, z + 0.05, 0.1, h, 0.06, LACK.graphit, { skip: 'kb' });
  }
  b.at(-14.5, 0, -4.66, -Math.atan2(1.4, 5.8), () => F.rect(0.4, 1, 0.02, 0.5, 1.9, dunkel));
  F.box(3, 0.14, -4.95, 5, 0.12, 1.2, STEIN.granit, { skip: 'b' });
  // ---- Der alte Kirchturm trägt eine dreistufige Haube aus Schiefer
  b.at(6.6, 0, -13, 0, () => {
    F.box(0, 0, 0, 8.4, 15.8, 8.4, goensweiss, { skip: 'tb' });
    for (const y of [10, 15.45]) F.box(0, y, 0, 8.6, 0.26, 8.6, goensrot, { bottom: true });
    seiten(b, 4.2, i => {
      schallloch(b, i ? 0 : 0.9, 12.3, 1, 1.45, goensrot);
      if (i === 0) { beide(s => bogen(b, s * 1.15 + 0.4, 4.9, 1.15, 3, goensrot, { spitz: true, rand: 0.2, licht: true })); F.rect(-2.6, 13.4, 0.02, 0.22, 0.9, dunkel); }
      if (i === 1) for (const y of [11.3, 13.2]) F.rect(-1, y, 0.02, 0.24, 0.8, dunkel);
    });
    const achteck = (r, y) => [acht(r, 0, 0), y];
    b.dach(() => loft(F, [[vier(4.5, 0, 0), 15.7], [vier(4.42, 0, 0), 15.86], achteck(3.9, 17)], goensschiefer, { smooth: 2, bottom: true }));
    const stufe = (r, y, h) => { loft(F, [achteck(r + 0.06, y), achteck(r, y + h)], goensschiefer, { top: false }); };
    const band = (r, y) => loft(F, [achteck(r, y), achteck(r, y + 0.24)], goensrot, { bottom: true });
    stufe(3.8, 16.6, 3.7);
    band(3.98, 20);
    b.dach(() => loft(F, [achteck(4.16, 20.2), achteck(4.08, 20.36), achteck(3.1, 21.5)], goensschiefer, { smooth: 2, bottom: true }));
    stufe(2.95, 21.3, 3.7);
    band(3.06, 22);
    band(3.12, 24.7);
    b.dach(() => loft(F, [achteck(3.3, 24.9), achteck(3.2, 25.06), achteck(2.95, 26.3), achteck(2.4, 27.4), achteck(1.75, 28)], goensschiefer, { smooth: 2, bottom: true }));
    stufe(1.66, 27.8, 2.8);
    band(1.76, 28.3);
    band(1.8, 30.4);
    b.dach(() => loft(F, [achteck(1.98, 30.6), achteck(1.9, 30.76), achteck(1.5, 31.5), achteck(1.36, 32.2), achteck(0.86, 32.9), achteck(0.36, 33.3), achteck(0.14, 34.6), achteck(0.05, 35)], goensschiefer, { smooth: 2, bottom: true }));
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => {
      if (i % 2 === 0) b.at(0, 0, 3.84, 0, () => {
        // Gekuppelte Schallöffnung unter einem kleinen Sims
        for (const s of [-1, 1]) schallloch(b, s * 0.48, 17.5, 0.72, 1.7, mix(goensschiefer, P.ink, 0.35));
        F.box(0, 19.42, 0.12, 2, 0.14, 0.3, goensrot, { skip: 'k', bottom: true });
      });
      b.at(0, 0, 2.94, 0, () => { if (i % 2 === 0) golduhr(b, 0, 23.5, 0.86, 0.05); else if (!lod) schallloch(b, 0, 22.5, 0.8, 1.7, mix(goensschiefer, P.ink, 0.35)); });
      if (!lod || i % 2 === 0) b.at(0, 0, 1.66, 0, () => schallloch(b, 0, 28.8, 0.72, 1.35, mix(goensschiefer, P.ink, 0.35)));
      if (i % 2 === 0 && !lod) b.at(0, 26.1, 3.06, 0, () => { F.box(0, 0, -0.2, 0.42, 0.55, 0.5, goensschiefer, { skip: 'kb' }); F.extrude([[-0.3, 0.52], [0.3, 0.52], [0, 1.15]], -0.5, 0.12, goensschiefer); F.rect(0, 0.1, 0.07, 0.24, 0.36, P.ink); });
    });
    kreuz(b, 0, 34.8, 0, 2.5, LACK.graphit, { kugel: 0.34 });
  });
  // Auf der Wiese alte Linden, am Weg weiße Kugelleuchten
  for (const [x, z, r, h] of [[-15.6, -2.4, 2.1, 10.5], [16.2, -2.4, 2, 9.6]]) ballTree(b, x, 0.08, z, r, h);
  for (const x of [-4.4, 1.2, 6.8, 11]) { F.cyl(x, 0, -2.3, 0.05, 0.05, 2.4, LACK.graphit, { seg: 5 }); b.G.ball(x, 2.6, -2.3, 0.24, FASSADE.weiss, { ws: lod ? 6 : 9, hs: lod ? 4 : 6, licht: true }); }
})), { laub: true });

// ==== St. Kilian, Lügde ===================================================================================================================
const kilianrot = mix(mix(STEIN.rotsand, FASSADE.ziegelrot, 0.42), STEIN.bruch, 0.2);
const kilianbeige = mix(mix(STEIN.sandstein, STEIN.gelbsand, 0.4), STEIN.rotsand, 0.32);
const kiliandach = mix(mix(DECKE.schindel, DECKE.braun, 0.45), DECKE.gras, 0.14);
const kilianmauer = mix(STEIN.grauwacke, STEIN.bruch, 0.4);

export const stKilianLuegde = Object.assign(davorFrei(teil(40, 18.6, 26.6, b => {
  const { F, lod } = b;
  const y0 = 1.3;
  b.organisch(() => F.box(0, 0, -9.7, 39.4, y0, 17.6, P.grass[1], { skip: 'b' }), RINDE);
  const zm = -12.3;
  const [tx0, tx1] = [-17.4, -10.2];
  const [nx1, qx0, qx1] = [5.4, 5.4, 14];
  const [nf, sf, qf] = [zm + 3.6, -5.5, -4.9]; // Front von Langhaus, Seitenschiff und Querhaus
  b.mauerwerk([kilianrot, kilianbeige, kilianmauer], () => {
    // Kirchhofmauer, nach rechts steigt sie leicht an
    F.extrude([[-19.9, 0], [19.9, 0], [19.9, 2.5], [6, 2.15], [-19.9, 1.75]], -1.15, -0.45, kilianmauer);
    for (const [x, h] of [[-19.55, 1.75], [19.55, 2.5]]) F.box(x, 0, -9.73, 0.7, h, 17.16, kilianmauer, { skip: 'bf' });
    b.at(0, y0 - 0.1, 0, 0, () => {
      F.box((tx0 + tx1) / 2, 0, zm, tx1 - tx0, 12.9, 7.2, kilianbeige, { skip: 'tb' });
      F.box((tx0 + tx1) / 2, 12.9, zm, tx1 - tx0, 5.6, 7.2, kilianrot, { skip: 'tb' });
      for (const [x, s] of [[tx0, -1], [tx1, 1]]) b.at(x, 0, zm, s * PI / 2, () => F.extrude([[-3.6, 18.5], [3.6, 18.5], [0, 24]], -0.4, 0.03, kilianrot, { caps: 'f' }));
      F.box((tx1 + nx1) / 2, 0, zm, nx1 - tx1, 7.4, 7.2, kilianrot, { skip: 'tblr' });
      F.box((tx1 + qx0) / 2 + 0.5, 0, (sf + nf) / 2, qx0 - tx1 - 1, 2.6, sf - nf, kilianrot, { skip: 'tb' });
      b.at(tx1 + 1, 0, 0, -PI / 2, () => F.extrude([[sf, 2.5], [nf, 2.5], [nf, 4.9]], 0, 0.4, kilianrot));
      b.at(tx1 + 2, 0, 0, -PI / 2, () => F.extrude([[nf + 1.7, 2.5], [nf + 1.7, 6.35], [nf, 7.45], [nf, 2.5]], -1.3, 1.3, kilianrot));
      F.box((qx0 + qx1) / 2, 0, (qf - 17.9) / 2, qx1 - qx0, 7.4, qf + 17.9, kilianrot, { skip: 'tb' });
      F.extrude([[qx0, 7.3], [qx1, 7.3], [(qx0 + qx1) / 2, 12.5]], qf - 0.4, qf, kilianrot, { caps: 'f' });
    });
  }, BRUCHSTEIN);
  b.at(0, y0 - 0.1, 0, 0, () => {
    // Dächer aus Sandsteinplatten, oben bemoost
    langdach(b, tx0 - 0.25, tx1 + 0.25, zm, 3.6, 18.5, 24.1, kiliandach, 0.3);
    langdach(b, tx1 + 0.02, (qx0 + qx1) / 2, zm, 3.6, 7.4, 11.6, kiliandach, 0.35);
    const qm = (qx0 + qx1) / 2;
    b.at(0, 0.08, 0, 0, () => b.dach(() => F.extrude([[qx0 - 0.35, 6.98], [qm, 12.5], [qx1 + 0.35, 6.98], [qx1 + 0.35, 6.72], [qm, 12.2], [qx0 - 0.35, 6.72]], -18.1, qf + 0.22, kiliandach)));
    b.at(0, 0, 0, PI / 2, () => {
      b.dach(() => F.extrude([[-sf - 0.4, 2.36], [-nf, 4.98], [-nf, 4.72], [-sf - 0.4, 2.1]], tx1 + 0.75, qx0 - 0.02, kiliandach));
      b.dach(() => F.extrude([[-nf - 2.05, 6.28], [-nf + 0.1, 7.66], [-nf + 0.1, 7.4], [-nf - 2.05, 6.02]], tx1 + 0.5, tx1 + 3.5, kiliandach));
    });
    const stein = mix(kilianbeige, STEIN.kalk, 0.3);
    // Eckquader am Turm und am Querhaus, Fallrohr
    if (!lod) {
      for (let i = 0; i < 17; i++) for (const [x, s] of [[tx0, 1], [tx1, -1]]) F.box(x + s * (i % 2 ? 0.32 : 0.22), 0.1 + i * 1.08, nf + 0.01, i % 2 ? 0.68 : 0.48, 0.54, 0.05, stein, { skip: 'k', bottom: true });
      for (let i = 0; i < 7; i++) for (const [x, s] of [[qx0, 1], [qx1, -1]]) F.box(x + s * (i % 2 ? 0.32 : 0.22), 0.1 + i * 1.02, qf + 0.01, i % 2 ? 0.68 : 0.48, 0.5, 0.05, stein, { skip: 'k', bottom: true });
      F.rod([tx0 + 1, 0.1, nf + 0.14], [tx0 + 1, 18.1, nf + 0.14], 0.06, LACK.graphit, { seg: 5 });
      F.rod([tx1 + 1.5, 0.1, sf + 0.12], [tx1 + 1.5, 2.3, sf + 0.12], 0.05, LACK.graphit, { seg: 5 });
    }
    // Klangarkaden: in jedem Bogen steht eine kleine Säule
    b.at((tx0 + tx1) / 2, 0, zm, 0, () => seiten(b, 3.6, i => {
      for (const u of [-1.15, 1.15]) {
        bogen(b, u, 15.5, 0.95, 1.75, mix(kilianrot, stein, i ? 0.7 : 0.25), { rand: 0.2 });
        F.cyl(u, 15.5, 0.12, 0.08, 0.07, 1.05, stein, { seg: 6 });
        F.box(u, 16.5, 0.13, 0.34, 0.2, 0.16, stein, { skip: 'k', bottom: true });
      }
      if (i === 1) return;
      F.box(0.3, 13.7, 0.03, 0.9, 0.5, 0.06, stein, { skip: 'k', bottom: true });
      F.rect(0.3, 13.74, 0.075, 0.12, 0.42, P.ink);
      F.rect(0.25, 9.4, 0.02, 0.14, 0.75, P.ink);
      F.box(1.45, 6.1, 0.03, 0.72, 0.95, 0.06, stein, { skip: 'k', bottom: true });
      F.rect(1.45, 6.2, 0.075, 0.5, 0.75, dunkel);
    }));
    // Rundbogenfenster in Obergaden, Seitenschiff und Querhaus
    b.at(0, 0, nf, 0, () => { for (const u of [-5.2, 0.6]) bogen(b, u, 5, 0.85, 1.85, mix(kilianrot, stein, 0.4), { rand: 0.2, licht: true }); });
    b.at(0, 0, sf, 0, () => { for (const u of [-6.6, -0.2, 2.9]) bogen(b, u, 0.85, 0.7, 1.2, mix(kilianrot, stein, 0.4), { rand: 0.18 }); });
    b.at(tx1 + 2, 0, nf + 1.7, 0, () => F.rect(-0.2, 4.4, 0.02, 0.14, 0.7, P.ink));
    b.at(qm, 0, qf, 0, () => { bogen(b, 0, 3.6, 1, 2.3, stein, { rand: 0.24, licht: true }); F.rect(0, 10.3, 0.02, 0.22, 0.6, P.ink); });
    F.rod([tx0 + 0.3, 24, zm], [tx0 + 0.3, 25.1, zm], 0.04, LACK.graphit, { seg: 4 });
    F.rod([tx0 + 0.02, 24.75, zm], [tx0 + 0.58, 24.75, zm], 0.04, LACK.graphit, { seg: 4 });
  });
  // Ein junger Baum vor dem Querhaus, Efeu und Sträucher an der Mauer
  for (const [x, z, r, h] of [[15.8, -3, 2.1, 8.2], [-17.2, -3, 1.9, 8.6]]) ballTree(b, x, y0 - 0.05, z, r, h);
  for (const [x, z, r] of [[-7.6, -3.4, 0.8], [3.6, -3, 0.7], [18.2, -4, 1]]) busch(b, x, y0 + r * 0.5, z, r);
})), { laub: true });

// ==== Abteikirche Königsmünster, Meschede =================================================================================================
const abteistein = mix(mix(BACKSTEINE.klinker[3], BACKSTEINE.gelbklinker[3], 0.42), FASSADE.muschel, 0.42);
const abteibeton = mix(FASSADE.beton, STEIN.bruch, 0.35);
const abteikupfer = mix(DECKE.kupfer, FASSADE.zink, 0.35);
const abteibronze = mix(LACK.graphit, HOLZ.schwarz, 0.45);

export const abteikircheMeschede = davorFrei(teil(24, 18.6, 21, b => {
  const { F, lod } = b;
  const H = 19.8;
  const spitze = [0, -6.6]; // die Kante des Keils
  const [kx, kz] = [5.7, -12];
  const keil = [[-kx, -18.2], [-kx, kz], spitze, [kx, kz], [kx, -18.2]];
  const flanke = s => [[s * 6.2, -9.6], [s * 6.9, -9.6], [s * 11.2, -18.3], [s * 10.5, -18.3]];
  const block = s => [[s * 3.5, -0.9], [s * 8.2, -0.9], [s * 8.2, -7.6], [s * 1.55, -7.6], [s * 1.55, -6.2]];
  b.mauerwerk([abteistein], () => {
    loft(F, [[keil, 0], [keil, H]], abteistein);
    beide(s => { loft(F, [[flanke(s), 0], [flanke(s), H + 0.4]], abteistein); loft(F, [[block(s), 0], [block(s), 6]], abteistein); });
  }, BACKSTEIN);
  // Kupfer deckt alle Mauerkronen
  const krone = (pts, y, d) => {
    const um = pts.reduce((f, [x, z], i) => f + x * pts[(i + 1) % pts.length][1] - z * pts[(i + 1) % pts.length][0], 0) > 0 ? d : -d;
    const quer = i => { const [[x, z], [u, v]] = [pts.at(i), pts[(i + 1) % pts.length]]; const l = Math.hypot(u - x, v - z); return [(v - z) / l, (x - u) / l]; };
    const weit = pts.map(([x, z], i) => { const [[a, c], [e, g]] = [quer(i - 1), quer(i)]; const k = um / (1 + a * e + c * g); return [x + (a + e) * k, z + (c + g) * k]; });
    b.dach(() => loft(F, [[weit, y], [weit, y + 0.16]], abteikupfer, { bottom: true }));
  };
  krone(keil, H - 0.02, 0.07);
  beide(s => { krone(flanke(s), H + 0.38, 0.07); krone(block(s), 5.98, 0.07); });
  // Zwischen Keil und Flanken hohe Glaswände mit Querriegeln aus Beton
  beide(s => {
    const innen = [[s * 5.6, -12.5], [s * 7.8, -12.5], [s * 10.7, -18.2], [s * 5.6, -18.2]];
    loft(F, [[innen, 0], [innen, H - 1.6]], mix(abteibeton, abteistein, 0.5));
    F.box(s * 6.1, 5.9, -11.6, 1.5, H - 9.2, 0.3, dunkel, { skip: 'kb' });
    F.box(s * 6.1, H - 3.35, -11.5, 1.58, 2.9, 0.55, abteibeton, { skip: 'k', bottom: true });
    for (const y of [8.6, 12.4]) F.box(s * 6.05, y, -11.4, 1.46, 0.2, 0.5, abteibeton, { skip: 'k', bottom: true });
  });
  // Die Kante ist sechsmal aufgeschnitten, daneben schmale und kleine Fenster
  beide(s => b.at(spitze[0], 0, spitze[1], s * (PI / 2 - Math.atan2(kx, spitze[1] - kz)), () => {
    const loch = (u, y, br, h) => { F.rect(s * u, y, 0.02, br, h, dunkel); F.box(s * u, y - 0.09, 0.05, br + 0.14, 0.09, 0.1, abteikupfer, { skip: 'k', bottom: true }); if (!lod && h > 1.2) for (let i = 1; i < 4; i++) F.box(s * u, y + i * h / 4, 0.04, br, 0.05, 0.05, LACK.graphit, { skip: 'k', bottom: true }); };
    for (const [y, h] of [[16.3, 0.5], [15.3, 0.6], [12.5, 2], [11, 0.55], [9.9, 0.6], [8.1, 0.7]]) loch(0.27, y, 0.5, h);
    for (const [u, y, br, h] of s < 0 ? [[2.5, 13.7, 0.44, 2.1], [2.55, 12.2, 0.44, 0.65], [3.75, 11.3, 0.44, 0.65], [3.75, 8.8, 0.44, 2.2], [5.1, 7.9, 0.44, 0.65]] : [[2.5, 13.7, 0.44, 2.1], [2.6, 12.2, 0.44, 0.65], [3.9, 11.3, 0.44, 0.65], [3.4, 8.8, 0.44, 2.2], [5.3, 7.9, 0.44, 0.65]]) loch(u, y, br, h);
    // Die Bronzetür folgt der Kante, jeder Flügel auf seiner Seite
    F.box(s * 0.86, 1.7, 0.07, 1.7, 2.55, 0.14, abteibronze, { skip: 'kb' });
    F.box(s * 0.9, 4.25, 0.08, 1.9, 0.14, 0.2, LACK.graphit, { skip: 'k', bottom: true });
    if (!lod) { F.ball(s * 0.3, 2.8, 0.17, 0.09, mix(abteibronze, FASSADE.kiesel, 0.4), { ws: 6, hs: 4 }); for (const [u, y, r] of [[0.7, 3.4, 0.22], [1.2, 2.9, 0.26], [0.9, 2.2, 0.24], [1.3, 3.8, 0.16]]) F.disc(s * u, y, 0.155, r, mix(abteibronze, FASSADE.beton, 0.25), { seg: 7 }); }
  }));
  // Zehn Stufen führen zwischen den Mauern hinauf
  const n = lod ? 5 : 10;
  for (let i = 0; i < n; i++) {
    const z = -0.95 - i * 5 / n;
    const br = 3.45 - (i / n) * 1.85 - 0.06;
    loft(F, [[[[-br - 0.32 * (i === 0), z], [br + 0.32 * (i === 0), z], [1.5, -7.4], [-1.5, -7.4]], i * 1.7 / n], [[[-br - 0.32 * (i === 0), z], [br + 0.32 * (i === 0), z], [1.5, -7.4], [-1.5, -7.4]], (i + 1) * 1.7 / n]], mix(STEIN.granit, FASSADE.beton, 0.45));
  }
  beide(s => {
    F.box(s * 5.85, 0, -0.86, 4.8, 0.32, 0.14, LACK.graphit, { skip: 'kb' });
    F.rod([s * 3.2, 1.05, -1.1], [s * 1.75, 2.65, -5.6], 0.045, LACK.graphit, { seg: 5 });
    for (const x of [4.1, 7.6]) { F.box(s * x, 0.75, -0.86, 0.4, 0.4, 0.1, LACK.graphit, { skip: 'k', bottom: true }); b.G.rect(s * x, 0.82, -0.79, 0.26, 0.18, FASSADE.licht, { licht: true }); }
  });
}));

// ==== Evangelische Kirche, Mogendorf ======================================================================================================
const mogenputz = mix(mix(PUTZ.land[1], FASSADE.creme, 0.4), BACKSTEINE.gelbklinker[2], 0.3);
const mogensockel = mix(FASSADE.zink, FASSADE.beton, 0.3);
const mogenstein = mix(STEIN.grauwacke, FASSADE.schiefer, 0.35);
const mogenrahmen = mix(FASSADE.nebel, FASSADE.zink, 0.3);
const mogendach = mix(DECKE.anthrazit, DECKE.pech, 0.45);

export const kircheMogendorf = Object.assign(davorFrei(teil(34, 18.6, 24, b => {
  const { F, lod } = b;
  const y0 = 1.4;
  const [x0, x1, zf, zb, H] = [-16, 5, -7.6, -18, 9.9];
  // Saal: glatte Wände, flaches Walmdach, vier hohe Fenster
  F.box((x0 + x1) / 2, 0, (zf + zb) / 2, x1 - x0 + 0.12, y0, zf - zb + 0.12, mogensockel, { skip: 'b' });
  F.box((x0 + x1) / 2, y0, (zf + zb) / 2, x1 - x0, H - y0, zf - zb, mogenputz, { skip: 'tb' });
  F.box((x0 + x1) / 2, H - 0.55, (zf + zb) / 2, x1 - x0 + 0.5, 0.34, zf - zb + 0.5, mogenrahmen, { bottom: true });
  walmdach(b, [x0, x1, zb, zf], H, 12.3, mogendach, { ueber: 0.55 });
  b.at(0, 0, zf, 0, () => {
    F.box(x0 + 0.75, y0, 0.03, 1.5, H - y0 - 0.5, 0.06, mogenputz, { skip: 'kb' });
    for (const u of [-12.2, -8, -3.8, 0.4]) sprossenfenster(b, u, 3.3, 1.35, 4.9, mogenrahmen, { quer: [0.25, 0.5, 0.75], rand: 0.16 });
    // Laterne neben dem Aufgang
    F.box(-1.7, 4.6, 0.25, 0.1, 0.1, 0.5, LACK.graphit, { skip: 'k', bottom: true });
    F.frust(-1.7, 4.5, 0.5, 0.2, 0.2, 0.4, 0.4, 0.5, LACK.graphit, { bottom: true });
  });
  // ---- Turm: oben offen mit weißen Lamellen
  const [tx, tz, r] = [8, -5.6, 2.9];
  b.at(tx, 0, tz, 0, () => {
    F.box(0, y0 - 0.1, 0, 2 * r, 18.4 - y0, 2 * r, mogenputz, { skip: 'tb' });
    F.box(0, 13.7, 0, 2 * r + 0.3, 0.22, 2 * r + 0.3, mogenrahmen, { bottom: true });
    F.box(0, 18.05, 0, 2 * r + 0.36, 0.4, 2 * r + 0.36, mogenrahmen, { bottom: true });
    b.dach(() => loft(F, [[recht(-r - 0.62, r + 0.62, -r - 0.62, r + 0.62), 18.4], [recht(-r - 0.62, r + 0.62, -r - 0.62, r + 0.62), 18.55], [recht(-0.05, 0.05, -0.05, 0.05), 20.9]], mogendach, { smooth: 2, bottom: true }));
    kreuz(b, 0, 20.7, 0, 2.3, P.gold, { kugel: 0 });
    seiten(b, r, i => {
      F.rect(0, 14.1, 0.02, 3.9, 3.85, mix(P.ink, mogenrahmen, 0.25));
      for (const u of [-2.05, -0.68, 0.68, 2.05]) F.box(u, 14.02, 0.07, 0.24, 4, 0.14, mogenrahmen, { skip: 'kb' });
      const k = lod ? 2 : 5;
      for (let f = 0; f < 3; f++) for (let j = 0; j < k; j++) F.box(-1.37 + f * 1.37 + (j - (k - 1) / 2) * 1 / k, 14.1, 0.05, lod ? 0.22 : 0.1, 3.85, 0.05, FASSADE.weiss, { skip: 'kb' });
      if (!lod) for (let f = 0; f < 3; f++) for (const y of [15, 16, 17]) F.box(-1.37 + f * 1.37, y, 0.035, 1.05, 0.08, 0.03, FASSADE.weiss, { skip: 'k', bottom: true });
      if (i === 1) return;
      for (const y of i ? [6.9, 10.7] : [3.7, 7.2, 10.7]) { F.box(0.3, y - 0.1, 0.05, 0.72, 1.2, 0.1, mogenrahmen, { skip: 'k', bottom: true }); F.rect(0.3, y, 0.12, 0.46, 0.95, dunkel); }
    });
    // Das Portal liegt links, vor ihm endet die Treppe
    b.at(-r, 0, 0.4, -PI / 2, () => { F.box(0, y0, 0.06, 2.5, 3.1, 0.12, mogenstein, { skip: 'kb' }); F.rect(0, y0, 0.14, 1.9, 2.75, mix(HOLZ.dunkel, P.ink, 0.4)); for (let i = 0; i < (lod ? 3 : 8); i++) F.box(-0.84 + i * 1.68 / (lod ? 2 : 7), y0, 0.18, 0.05, 2.6, 0.05, FASSADE.weiss, { skip: 'kb' }); });
    b.at(0, 0, r, 0, () => { F.box(1.9, 2.2, 0.06, 0.95, 1.2, 0.12, FASSADE.blech, { skip: 'k', bottom: true }); F.rect(1.9, 2.3, 0.14, 0.78, 1, FASSADE.weiss); });
  });
  // ---- Mauern aus grauem Bruchstein: Beet vor dem Saal, Treppe und Sockel des Turms
  b.mauerwerk([mogenstein], () => {
    // (3 cm höher als Saalsockel und Absatz: Gleich hoch lägen ihre Oberseiten in derselben Ebene)
    F.box(tx + 0.1, 0, tz + 0.1, 2 * r + 0.5, y0 + 0.03, 2 * r + 0.5, mogenstein, { skip: 'b' });
    F.box(-8.5, 0, -2, 11, 1.2, 0.5, mogenstein, { skip: 'b' });
    F.box(-13.8, 0, -4.7, 0.5, 1.2, 5.6, mogenstein, { skip: 'b' });
    F.box(-2.6, 0, -2.3, 1.2, 2.1, 1.1, mogenstein, { skip: 'b' });
    F.box(2.2, 0, -2.3, 1.2, 2.1, 1.1, mogenstein, { skip: 'b' });
    F.box(3.9, 0, -2.4, 2.4, 1.4, 0.7, mogenstein, { skip: 'b' });
  }, BRUCHSTEIN);
  const schale = mix(HOLZ.dunkel, LACK.graphit, 0.4);
  for (const x of [-2.6, 2.2]) { F.lathe(x, 2.1, -2.3, [[0.24, 0], [0.5, 0.25], [0.52, 0.5], [0.42, 0.56]], schale, { seg: lod ? 7 : 12 }); b.organisch(() => F.ball(x, 2.75, -2.3, 0.46, P.crown[1], { sy: 0.55, ws: 7, hs: 4 }), RINDE); if (!lod) for (let i = 0; i < 5; i++) F.ball(x + 0.34 * Math.cos(i * 1.26), 2.92, -2.3 + 0.34 * Math.sin(i * 1.26), 0.1, kastenton(b, BLUMEN.rot, i), { ws: 5, hs: 3 }); }
  // Stufen zwischen den beiden Pfeilern, oben ein breiter Absatz bis zum Turm. Beide enden vorn am Saalsockel (vs).
  const vs = zf + 0.06;
  const n = lod ? 4 : 9;
  for (let i = 0; i < n; i++) F.box(-0.2, 0, (-2.1 - i * 2.6 / n + vs) / 2, 3.58, (i + 1) * y0 / n, -2.1 - i * 2.6 / n - vs, mix(FASSADE.schiefer, STEIN.granit, 0.35), { skip: 'kb' });
  F.box(3.25, 0, (vs - 2.85) / 2, 3.4, y0, -2.85 - vs, mix(FASSADE.schiefer, STEIN.granit, 0.35), { skip: 'kb' });
  b.organisch(() => F.box(-8.5, 0, -4.8, 10.5, 1, 5.5, P.grass[1], { skip: 'b' }), RINDE);
  // Geländer aus weißen Dreiecken auf der Mauer
  F.box(-8.5, 2.1, -2, 10.9, 0.06, 0.07, FASSADE.weiss, { bottom: true });
  F.box(-8.5, 1.22, -2, 10.9, 0.05, 0.07, FASSADE.weiss, { bottom: true });
  const m = lod ? 12 : 24;
  for (let i = 0; i < m; i++) { const u = -13.8 + i * 10.6 / m; const d = 10.6 / m; F.rod([u, 1.24, -2], [u + d / 2, 2.12, -2], 0.028, FASSADE.weiss, { seg: 3 }); F.rod([u + d / 2, 2.12, -2], [u + d, 1.24, -2], 0.028, FASSADE.weiss, { seg: 3 }); }
  // Handlauf links neben den Stufen und oben am Saal entlang
  const lauf = [[1.42, -2.95], [y0 + 0.92, -4.75], [y0 + 0.92, -7.2]];
  for (let i = 1; i < 3; i++) F.rod([-1.86, ...lauf[i - 1]], [-1.86, ...lauf[i]], 0.035, FASSADE.zink, { seg: 4 });
  for (const [y, z] of lauf) F.rod([-1.86, y - 0.96, z], [-1.86, y, z], 0.03, FASSADE.zink, { seg: 4 });
  ballTree(b, -10, 0.95, -4.5, 1.6, 5.8);
  for (const [x, r1, farbe] of [[-6.6, 0.75, BLUMEN.magenta], [-5.2, 0.6, BLUMEN.lila]]) { busch(b, x, 1 + r1 * 0.5, -3.6, r1); if (!lod && blueht(b)) for (let i = 0; i < 7; i++) F.ball(x + r1 * 0.78 * Math.cos(i * 0.9), 1.15 + r1 * 0.5 + 0.22 * Math.sin(i * 2.1), -3.6 + r1 * 0.78 * Math.sin(i * 0.9), 0.17, farbe, { ws: 5, hs: 3 }); }
})), { laub: true });

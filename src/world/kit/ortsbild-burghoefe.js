// Drei Burgen nach ihren Fotos (#680, Runde 10): Schloss Broich in Mülheim an der Ruhr, der Schelmenturm in Monheim und die Burg in
// Neustadt-Glewe. Bis zum 2.1.2027 standen dort Türme, Tor und Giebelhäuser aus dem Baukasten. Wappen und Schilder fehlen mit Absicht.
// Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEIN, BRUCHSTEIN, RINDE } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { krueppelwalm } from './dorfbau.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { sprossenfenster, walmdach } from './ortsbild-tuerme.js';
import { bogen } from './ortsbild-turmkirchen.js';
import { ballTree } from './parts.js';
import { loft } from './wahrzeichen-formen.js';

const { abs, cos, sin, sign, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const ladenrot = mix(LACK.geranie, LACK.weinrot, 0.5);
const quadrat = (r, x = 0, z = 0) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];

/** Offener Fensterladen in den Farben der Burg: zwei rote Dreiecke auf Weiß, Spitze an Spitze. x ist seine Mitte, y sein Fuß. */
function burgladen(b, x, y, w, h) {
  const { F } = b;
  F.box(x, y, 0.04, w, h, 0.08, FASSADE.weiss, { skip: 'k', bottom: true });
  const [r, m] = [w / 2 - 0.03, y + h / 2];
  F.extrude([[x - r, y + 0.03], [x + r, y + 0.03], [x, m]], 0.09, 0.1, ladenrot, EBEN);
  F.extrude([[x - r, y + h - 0.03], [x, m], [x + r, y + h - 0.03]], 0.09, 0.1, ladenrot, EBEN);
}
/** Steile kleine Gaube mit spitzem Dach. y ist ihr Fuß, z ihre Stirn. */
function spitzgaube(b, x, y, z, w, h, wand, dach, fuellung, tief = 1.8) {
  const { F } = b;
  F.box(x, y, z - tief / 2, w, h, tief, wand, { skip: 'kb' });
  b.dach(() => F.extrude([[x - w / 2 - 0.15, y + h - 0.05], [x + w / 2 + 0.15, y + h - 0.05], [x, y + h + w * 0.62]], z - tief, z + 0.16, dach));
  F.rect(x, y + 0.14, z + 0.02, w - 0.34, h - 0.26, fuellung);
}
/** Wetterfahne auf einer Spitze; y: wo das Dach endet. */
function wetterfahne(b, x, y, z, h, farbe = LACK.graphit, kugel = 0) {
  const { F } = b;
  F.cyl(x, y - 0.25, z, 0.16, 0.05, 1.1, farbe, { seg: 6 });
  F.rod([x, y + 0.5, z], [x, y + h, z], 0.045, farbe, { seg: 4 });
  if (kugel) F.ball(x, y + h * 0.55, z, kugel, farbe, { ws: 7, hs: 5 });
  F.quad([x, y + h * 0.8, z], [x + 0.62, y + h * 0.82, z], [x + 0.62, y + h * 0.95, z], [x, y + h * 0.97, z], farbe, { beide: true });
}

// ==== Schelmenturm, Monheim ===============================================================================================================
const monrot = mix(mix(BACKSTEINE.klinker[2], HOLZ.laerche, 0.4), DECKE.pech, 0.55);
const monsand = mix(STEIN.sandstein, STEIN.bruch, 0.35);
const monschiefer = mix(DECKE.schieferhell, DECKE.pech, 0.4);
const monpfanne = mix(DECKE.braun, DECKE.pech, 0.55);
const montor = mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.55);

export const schelmenturmMonheim = davorFrei(teil(18, 12, 28.6, b => {
  const { F, lod } = b;
  const [tx, tz] = [-3.1, -6.3]; // Mitte des Turms
  const [g0, g1, gz0, gz1, traufe] = [tx + 5.1, tx + 11.3, tz - 0.9, tz + 4.9, 9.9]; // der Torbau rechts daneben
  const [a0, aw, ah] = [g0 + 2.55, 4.5, 5.9];
  b.mauerwerk([monrot], () => {
    F.box(tx, 0, tz, 10.2, 15.2, 10.2, monrot, { skip: 'tb' });
    F.box(tx, 15, tz, 10.5, 3.2, 10.5, monrot, { skip: 't', bottom: true });
    const [l, r, ...rund] = arch(a0, aw, 0, ah, lod ? 6 : 12);
    F.extrude([[g0 + 0.02, 0], l, ...rund.reverse(), r, [g1, 0], [g1, traufe], [g0 + 0.02, traufe]], gz0, gz1, monrot);
    F.box(tx + 4.5, 18, tz - 1.6, 0.95, 3.7, 0.95, monrot, { skip: 'tb' });
  }, BACKSTEIN);
  walmdach(b, [g0, g1, gz0, gz1], traufe, 12.5, monpfanne, { ueber: 0.35, links: -0.33, rechts: 2.1 });
  b.at(tx, 0, tz, 0, () => {
    // Das Dach steigt erst flach und dann steil zu einer Spitze an
    F.box(0, 17.72, 0, 10.95, 0.5, 10.95, mix(HOLZ.teer, DECKE.pech, 0.5), { bottom: true });
    b.dach(() => loft(F, [[quadrat(5.72), 18.2], [quadrat(5.66), 18.36], [quadrat(4.5), 19.75], [quadrat(0.05), 25.6]], monschiefer, { smooth: 2, bottom: true }));
    wetterfahne(b, 0, 25.5, 0, 2.9);
    for (const ry of [0, -PI / 2]) b.at(0, 0, 0, ry, () => beide(s => spitzgaube(b, s * 1.95, 19.1, 5.25, 0.95, 0.85, mix(monschiefer, DECKE.pech, 0.3), monschiefer, HOLZ.teer)));
    F.box(4.5, 21.7, -1.6, 1.1, 0.16, 1.1, monsand, { bottom: true });
    F.frust(4.5, 21.86, -1.6, 0.8, 0.8, 0.62, 0.62, 0.55, mix(monrot, P.ink, 0.25), { skip: 'b' });
    // Unter dem oberen Geschoss laufen kleine Konsolen um den Turm
    if (!lod) for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => { for (let i = 0; i < 20; i++) { if (ry > 0 && i < 10) continue; F.box(-4.85 + i * 9.7 / 19, 14.72, 5.16, 0.24, 0.3, 0.14, monrot, { skip: 'kt', bottom: true }); } });
    // Drei Fenster übereinander, jedes mit einem rot-weißen Laden
    b.at(0, 0, 5.1, 0, () => {
      sprossenfenster(b, 0, 11.9, 0.72, 2, monsand, { teile: 1, quer: [0.55], rand: 0.13 });
      burgladen(b, 0.92, 11.95, 0.74, 1.15);
      sprossenfenster(b, 0, 7.15, 0.72, 2, monsand, { teile: 1, quer: [0.55], rand: 0.15 });
      burgladen(b, 0.94, 7.2, 0.74, 1.15);
      // Unten das breite Tor mit flachem Bogen, links der Schaukasten und rechts eine dunkle Tafel
      const flach = (w, h, hoch) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [w / 4, h + hoch * 0.75], [0, h + hoch], [-w / 4, h + hoch * 0.75], [-w / 2, h]];
      F.extrude(flach(2.75, 2.45, 0.5), 0, 0.05, mix(monrot, BACKSTEINE.klinker[3], 0.55), { caps: 'f' });
      F.extrude(flach(2.1, 2.2, 0.38), 0.07, 0.08, montor, EBEN);
      F.box(0, 2.55, 0.05, 0.34, 0.72, 0.16, monsand, { skip: 'k', bottom: true });
      if (!lod) for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) F.box(u, 0, 0.09, 0.03, 2.2, 0.03, P.ink, { skip: 'kb' });
      F.box(-2.3, 1.3, 0.06, 1.15, 0.95, 0.12, LACK.graphit, { skip: 'k', bottom: true });
      F.rect(-2.3, 1.38, 0.14, 1, 0.79, FASSADE.kiesel);
      F.box(2.55, 2.05, 0.04, 0.8, 1, 0.08, mix(LACK.graphit, HOLZ.teer, 0.4), { skip: 'k', bottom: true });
    });
    b.at(0, 0, 5.25, 0, () => {
      bogen(b, 0, 16, 0.64, 1.05, mix(monrot, P.ink, 0.25), { rand: 0.1 });
      burgladen(b, 0.84, 16, 0.72, 1.1);
      beide(s => F.rect(s * 3.15, 16.05, 0.02, 0.13, 0.55, P.ink));
      if (!lod) for (let i = 0; i < 7; i++) F.rect(-4 + i * 8 / 6, 17.15, 0.02, 0.18, 0.2, P.ink);
    });
  });
  // Über dem Torbogen ein vergittertes Fenster mit Laden
  b.at(a0, 0, gz1, 0, () => {
    const ring = (w, h) => arch(0, w, 0, h, lod ? 6 : 12);
    const [aussen, [l, r, ...rund]] = [ring(aw + 0.66, ah + 0.33), ring(aw, ah)];
    F.extrude([aussen[0], l, ...rund.reverse(), r, ...aussen.slice(1)], 0, 0.05, mix(monrot, BACKSTEINE.klinker[3], 0.55), { caps: 'f' });
    sprossenfenster(b, -0.1, 7.55, 0.78, 1.25, monsand, { teile: 3, quer: [0.33, 0.66], rand: 0.16 });
    burgladen(b, 0.86, 7.55, 0.76, 1.3);
  });
}));

// ==== Burg, Neustadt-Glewe ================================================================================================================
const glewerot = mix(mix(BACKSTEINE.backstein[1], FASSADE.ziegel, 0.5), FASSADE.rosenstein, 0.16);
const glewedach = mix(DECKE.hellrot, DECKE.rot, 0.5);
const glewekalk = mix(FASSADE.weiss, FASSADE.frost, 0.35);
const gleweholz = mix(HOLZ.grau, FASSADE.sandstein, 0.45);
const glewefenster = mix(FASSADE.frost, FASSADE.nebel, 0.5);

export const burgNeustadtGlewe = Object.assign(davorFrei(teil(45, 18.6, 30.6, b => {
  const { F, lod } = b;
  // Die Burg steht auf einem flachen Hügel an der Elde
  const y0 = 1.3;
  const grund = (rx, vorn, y) => [Array.from({ length: 16 }, (_, i) => { const a = i * PI / 8; const [c, s] = [cos(a), sin(a)]; return [sign(c) * abs(c) ** 0.35 * rx, -9.6 + sign(s) * abs(s) ** 0.35 * (s > 0 ? vorn : 8.8)]; }), y];
  b.organisch(() => loft(F, [grund(22.4, 9.3, 0), grund(22, 7.6, 0.9), grund(21.6, 6.6, y0)], P.grass[1], { smooth: 0.6 }), RINDE);
  b.at(0, y0 - 0.1, 0, 0, () => {
    // ---- Langes Haus: unten geweißt, oben Fachwerk mit Backstein
    const [x0, x1, zf, zb, H, rh] = [-20.2, 3.8, -5.8, -15.6, 8.8, 6.9];
    const [xm, zm, tief] = [(x0 + x1) / 2, (zf + zb) / 2, zf - zb];
    b.mauerwerk([glewerot], () => {
      F.box(xm, 3.7, zm, x1 - x0, H - 3.7, tief, glewerot, { skip: 'tb' });
      b.at(x1, 0, zm, PI / 2, () => F.extrude([[-tief / 2, 0], [tief / 2, 0], [tief / 2, H - 0.06], [tief * 0.23, H + rh * 0.53], [-tief * 0.23, H + rh * 0.53], [-tief / 2, H - 0.06]], -0.4, 0.05, glewerot));
      b.at(x0, 0, zm, -PI / 2, () => F.extrude([[-tief / 2, H - 0.3], [tief / 2, H - 0.3], [tief * 0.23, H + rh * 0.53], [-tief * 0.23, H + rh * 0.53]], -0.4, 0, glewerot));
      // Wehrmauer mit Zinnen bis zum Turm
      F.box(7.2, 0, -12.4, 6.8, 11.9, 1.1, glewerot, { skip: 'b' });
      for (let i = 0; i < 4; i++) F.box(4.9 + i * 1.5, 11.88, -12.4, 0.85, 0.8, 1.1, glewerot, { skip: 'b' });
      for (const [u, h] of [[2, 1.7], [-3.4, 1.9], [-6.4, 1.5], [-16.4, 1.6]]) F.box(u, H + rh - 0.9, zm + 0.1, 1.2, h, 0.95, glewerot, { skip: 'b' });
    }, BACKSTEIN);
    F.box(xm, 0, zm, x1 - x0, 3.7, tief, glewekalk, { skip: 'tbr' });
    F.box(xm, 3.6, zm + 0.04, x1 - x0 - 0.06, 0.28, tief + 0.08, gleweholz, { skip: 'k', bottom: true });
    b.at(xm, 0, zm, PI / 2, () => krueppelwalm(b, tief, x1 - x0, 0, H, rh, { kw: 0.5, oe: 0.55, og: 0.3, col: glewedach }));
    // Dicke weiße Pfeiler stützen die Ecken
    for (const [u, w] of [[x0 + 0.5, 3.1], [x1 - 0.7, 2.5]]) F.frust(u, 0, zf + 0.1, w, 2.2, w * 0.62, 1.1, 8, glewekalk, { skip: 'b' });
    b.at(0, 0, zf, 0, () => {
      F.box(xm, 8.35, 0.04, x1 - x0, 0.26, 0.08, gleweholz, { skip: 'k', bottom: true });
      if (!lod) {
        for (let u = -17.9; u < 2.2; u += 1.42) F.box(u, 3.86, 0.03, 0.2, 4.5, 0.06, gleweholz, { skip: 'ktb' });
        F.box(xm, 5.95, 0.02, x1 - x0, 0.17, 0.05, gleweholz, { skip: 'k', bottom: true });
      }
      for (const u of [-17.2, -15.6, -11.6, -8.4, -5.2, -2.4, 0.6]) sprossenfenster(b, u, 6.1, 1.15, 1.6, glewefenster, { quer: [0.62] });
      for (const u of [-17.2, -15.4, -12.4, -9.4, -2.6, 0.5]) sprossenfenster(b, u, 1.1, 1.15, 1.75, glewefenster, { quer: [0.62] });
      bogen(b, -6.2, 0, 1.7, 3.1, mix(gleweholz, P.ink, 0.35), { rand: 0.18, farbe: LACK.graphit });
    });
    // Zwei breite Gauben, ihr Dach schleppt vom First herab
    for (const u of [-12, -9.6]) {
      const [y, z] = [H + 2.3, zf - 1.1];
      b.at(u, 0, 0, PI / 2, () => F.extrude([[-z, y - 0.6], [-z, y + 1.25], [-z + 3.3, y + 2.5], [-z + 3.3, y + 1.6]], -0.85, 0.85, mix(glewedach, FASSADE.ziegelrot, 0.5)));
      b.at(u, 0, z, 0, () => sprossenfenster(b, 0, y + 0.1, 0.9, 0.9, glewefenster, { quer: [] }));
    }
    // ---- Der runde Bergfried
    const [tx, tz, r] = [14.9, -12, 5.2];
    const seg = lod ? 14 : 32;
    b.mauerwerk([glewerot], () => {
      F.lathe(tx, 0, tz, [[r + 0.12, 0], [r, 3], [r, 19.5]], glewerot, { seg, top: false });
      b.at(tx, 0, tz, -0.5, () => F.extrude([[-0.75, 13.6], [0.75, 13.6], [0.75, 17.9], [-0.75, 17.9]], r - 0.4, r + 0.42, glewerot));
    }, BACKSTEIN);
    b.at(tx, 0, tz, 0, () => {
      // Unter der Traufe ein Band aus Rauten, in der Mitte ein Fries aus kleinen Bögen
      F.lathe(0, 0, 0, [[r, 18.55], [r + 0.05, 18.57], [r + 0.05, 19.25], [r, 19.27]], mix(FASSADE.creme, glewerot, lod ? 0.5 : 0.08), { seg, top: false });
      F.lathe(0, 0, 0, [[r, 13.9], [r + 0.1, 14.06], [r + 0.1, 14.3], [r, 14.4]], mix(glewerot, DECKE.dunkelrot, 0.3), { seg, top: false, bottom: true });
      if (!lod) {
        const n = 44;
        for (let i = 0; i < n; i++) b.at(0, 0, 0, i * 2 * PI / n, () => F.extrude([[0, 18.6], [0.27, 18.91], [0, 19.22], [-0.27, 18.91]], r + 0.07, r + 0.08, glewerot, EBEN));
        for (let i = 0; i < 40; i++) b.at(0, 0, 0, i * PI / 20, () => F.box(0, 13.62, r + 0.04, 0.3, 0.34, 0.14, glewerot, { skip: 'kt', bottom: true }));
      }
      for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => {
        // Große Fenster mit je drei Lichtern
        if (lod && i > 2 && i < 6) return;
        const flach = (w, y, h) => [[-w / 2, y], [w / 2, y], [w / 2, y + h - 0.34], [w / 4, y + h - 0.08], [0, y + h], [-w / 4, y + h - 0.08], [-w / 2, y + h - 0.34]];
        F.extrude(flach(2, 15.8, 2.5), r - 0.2, r + 0.06, mix(FASSADE.sandstein, FASSADE.kiesel, 0.5), { caps: 'f' });
        for (const u of [-0.58, 0, 0.58]) F.extrude(arch(u, 0.46, 15.92, u ? 2 : 2.2, lod ? 2 : 4), r + 0.08, r + 0.09, dunkel, EBEN);
      });
      for (const [a, y] of [[-0.62, 11.6], [0.08, 11.6], [0.7, 11.4], [-0.3, 7.2], [0.5, 5.4]]) b.at(0, 0, 0, a, () => b.at(0, 0, r - 0.02, 0, () => bogen(b, 0, y, 0.55, 1.15, mix(glewerot, P.ink, 0.3), { rand: 0.1 })));
      b.at(0, 0, 0, 0.72, () => b.at(0, 15.1, r + 0.02, 0, () => F.disc(0, 0, 0.02, 0.44, FASSADE.weiss, { seg: lod ? 8 : 14 })));
      F.lathe(0, 0, 0, [[r + 0.1, 19.25], [r + 0.42, 19.5], [r + 0.46, 19.75]], mix(HOLZ.teer, DECKE.pech, 0.6), { seg, top: false, bottom: true });
      b.dach(() => F.lathe(0, 0, 0, [[r + 0.56, 19.66], [r + 0.5, 19.8], [3.6, 21.5], [1.9, 23.3], [0.1, 25.1]], glewedach, { seg, bottom: true }));
      wetterfahne(b, 0, 25, 0, 4, LACK.graphit, 0.28);
    });
    // Sträucher und junge Bäume auf dem Hügel
    for (const [x, z, s] of [[7.4, -6.6, 1.7], [9.6, -5.4, 1.1], [-20.6, -4.4, 1.1], [20.4, -6.6, 1.3], [5.2, -4.6, 0.8]]) busch(b, x, s * 0.55, z, s);
    for (const [x, z, s, h] of [[-12.9, -4, 1.7, 8.4], [19.8, -4.4, 1.9, 8.8]]) ballTree(b, x, 0.02, z, s, h);
  });
})), { laub: true });

// ==== Schloss Broich, Mülheim an der Ruhr =================================================================================================
const broichstein = mix(mix(STEIN.sandstein, STEIN.bruch, 0.5), HOLZ.braun, 0.12);
const broichschiefer = mix(mix(DECKE.schiefer, DECKE.pech, 0.5), HOLZ.schwarz, 0.12);
const broichrinne = mix(DECKE.blechgruen, DECKE.kupfer, 0.35);
const broichrot = mix(LACK.weinrot, LACK.geranie, 0.4);

export const schlossBroich = Object.assign(davorFrei(teil(46, 18, 17.6, b => {
  const { F, lod } = b;
  const [x0, x1, zf, zb, H, first] = [-9.4, 21.4, -5.6, -15.6, 8.7, 14.4];
  const [zm, halb] = [(zf + zb) / 2, (zf - zb) / 2];
  const [l0, l1, lf, lb, LH] = [-20.6, x0, -4, -15.4, 7.3]; // das Haus links mit dem runden Eckturm
  const [t0, t1, tf] = [12.2, 15.9, zf + 1.5]; // Treppenturm
  b.mauerwerk([broichstein], () => {
    F.box((x0 + x1) / 2, 0, zm, x1 - x0, H, 2 * halb, broichstein, { skip: 'tb' });
    F.box((l0 + l1) / 2, 0, (lf + lb) / 2, l1 - l0, LH, lf - lb, broichstein, { skip: 'tb' });
    F.extrude([[t0, 0], [t1, 0], [t1, 9.1], [(t0 + t1) / 2, 11.5], [t0, 9.1]], zf - 0.5, tf, broichstein);
    F.lathe(l0 + 1.1, 0, lf - 0.9, [[2.75, 0], [2.6, 1.6], [2.55, LH + 0.1]], broichstein, { seg: lod ? 12 : 24, top: false });
    // Der rechte Giebel steigt in Stufen auf, oben wie ein Schornstein
    b.at(x1, 0, zm, PI / 2, () => F.extrude([[-halb - 0.25, 0], [halb + 0.25, 0], [halb + 0.25, 11], [halb - 1.5, 11], [halb - 1.5, 13.7], [1.5, 13.7], [1.5, 16.9], [-1.5, 16.9], [-1.5, 13.7], [1.5 - halb, 13.7], [1.5 - halb, 11], [-halb - 0.25, 11]], -0.3, 0.75, broichstein));
  }, BRUCHSTEIN);
  const abdeckung = mix(broichstein, STEIN.bruch, 0.6);
  b.at(x1, 0, zm, PI / 2, () => { for (const [u, w, y] of [[halb - 0.62, 1.96, 11], [0.62 - halb, 1.96, 11], [0, 3.2, 16.9]]) F.box(u, y - 0.02, 0.225, w, 0.16, 1.25, abdeckung, { bottom: true }); beide(s => F.box(s * (halb + 0) / 2, 13.68, 0.225, halb - 2.9, 0.16, 1.25, abdeckung, { bottom: true })); });
  langdach(b, x0 - 0.2, x1 - 0.1, zm, halb, H, first, broichschiefer, 0.45);
  F.box((x0 + x1) / 2, H - 0.3, zf + 0.5, x1 - x0, 0.15, 0.16, broichrinne, { skip: 'k', bottom: true });
  F.box(4.2, 13.6, zm, 1.5, 1.5, 0.9, broichschiefer, { skip: 'b' });
  F.box(4.2, 15.1, zm, 1.8, 0.16, 1.2, LACK.graphit, { bottom: true });
  // ---- Treppenturm: rote Ortgangbretter, oben ein weißes Gitterfenster
  const tm = (t0 + t1) / 2;
  b.dach(() => F.extrude([[t0 - 0.3, 8.86], [tm, 11.68], [t1 + 0.3, 8.86], [t1 + 0.3, 9.08], [tm, 11.92], [t0 - 0.3, 9.08]], zf - 3.6, tf + 0.18, broichschiefer));
  b.at(tm, 0, tf, 0, () => {
    beide(s => F.extrude([[s * 2.16, 8.84], [s * 2.16, 9.12], [0, 11.96], [0, 11.64]], 0.19, 0.24, broichrot));
    sprossenfenster(b, 0, 7.95, 1.1, 1, FASSADE.weiss, { teile: 3, quer: [0.33, 0.66], rand: 0.14 });
    F.rect(-0.05, 9.85, 0.02, 0.2, 0.62, P.ink);
    F.box(-0.75, 5.1, 0.03, 0.56, 0.56, 0.06, mix(broichstein, STEIN.bruch, 0.5), { skip: 'k', bottom: true });
    F.rect(-0.75, 5.18, 0.075, 0.4, 0.4, dunkel);
    F.rect(0.5, 2.3, 0.02, 0.15, 0.95, P.ink);
  });
  // ---- Front: schmale Fenster mit rot-weißen Läden, unten Schießscharten
  const schmal = (u, s, y = 4.9) => {
    sprossenfenster(b, u, y, 0.62, 1.55, mix(broichstein, STEIN.kalk, 0.35), { teile: 1, quer: [0.5], rand: 0.13 });
    burgladen(b, u + s * 0.82, y + 0.02, 0.62, 0.95);
  };
  b.at(0, 0, zf, 0, () => {
    for (const [u, s] of [[18.2, 1], [10.2, -1], [7.2, -1], [3.2, 1], [1, 1], [-1.2, 1], [-3.2, -1]]) schmal(u, s);
    for (const u of [-5.4, -7.5]) sprossenfenster(b, u, 4.7, 1.05, 1.75, FASSADE.weiss, { teile: 3, quer: [0.25, 0.5, 0.75] });
    for (const u of [19.2, 17, 10.4, 7.4, 2.4, -2.2]) F.rect(u, 1.9, 0.02, 0.14, 1, P.ink);
    if (!lod) { F.rect(19.2, 2.4, 0.03, 0.42, 0.14, P.ink); for (const u of [16.2, 20.6, 4.8, -8.9]) F.rod([u, 0, 0.1], [u, H - 0.3, 0.1], 0.055, broichrinne, { seg: 5 }); }
  });
  // Gauben im Schiefer
  for (const u of [9.4, 6, 2.6, -0.8, -4.2, -7.4]) spitzgaube(b, u, H + 1.05, zf - 0.75, 1, 0.85, mix(broichschiefer, DECKE.zinn, 0.3), broichschiefer, FASSADE.frost, 1.9);
  // ---- Giebel rechts
  b.at(x1 + 0.75, 0, zm, PI / 2, () => {
    for (const [u, s] of [[2.9, 1], [-2.7, 1]]) { sprossenfenster(b, u, 5.1, 0.7, 1.5, mix(broichstein, STEIN.kalk, 0.35), { teile: 1, rand: 0.13 }); burgladen(b, u + s * 0.86, 5.1, 0.64, 0.95); }
    for (const u of [2.1, -1.9]) sprossenfenster(b, u, 8.6, 0.72, 1.05, mix(broichstein, STEIN.kalk, 0.2), { teile: 1, quer: [], rand: 0.1 });
    for (const u of [3.4, -0.2, -3.6]) F.rect(u, 1.9, 0.02, 0.14, 0.9, P.ink);
  });
  // ---- Das linke Haus trägt ein Mansarddach mit runden Gauben, am Eck steht der Rundturm
  const ring = (r, y) => [[[l0 - r, lb - r], [l1 + Math.min(r, 0), lb - r], [l1 + Math.min(r, 0), lf + r], [l0 - r, lf + r]], y];
  b.dach(() => loft(F, [ring(0.35, LH), ring(0.3, LH + 0.14), ring(-0.75, LH + 3)], broichschiefer, { smooth: 2, bottom: true, top: false }));
  F.box((l0 + l1) / 2, LH + 2.96, (lf + lb) / 2, l1 - l0 - 1.1, 0.2, lf - lb - 1.1, broichrot, { bottom: true });
  walmdach(b, [l0 + 0.75, l1 - 0.4, lb + 0.75, lf - 0.75], LH + 3.2, 14.3, broichschiefer, { ueber: 0.3, rechts: 0.2 });
  b.dach(() => F.lathe(l0 + 1.1, 0, lf - 0.9, [[2.85, LH], [2.8, LH + 0.15], [0.9, LH + 3], [0.06, LH + 4.3]], broichschiefer, { seg: lod ? 12 : 24, bottom: true }));
  F.rod([l0 + 1.1, LH + 4.2, lf - 0.9], [l0 + 1.1, LH + 4.9, lf - 0.9], 0.06, LACK.graphit, { seg: 4 });
  b.at(0, 0, lf, 0, () => {
    for (const u of [-16.2, -13.9, -11.6]) {
      sprossenfenster(b, u, 4, 1, 2, FASSADE.weiss, { teile: 3, quer: [0.25, 0.5, 0.75] });
      F.box(u, LH + 0.7, -0.9, 1.3, 1.1, 1.5, broichschiefer, { skip: 'kb' });
      F.extrude(arch(u, 1.5, LH + 0.66, 1.62, lod ? 4 : 8), -1.5, -0.1, broichschiefer);
      F.extrude(arch(u, 1.16, LH + 0.8, 1.3, lod ? 4 : 8), -0.1, -0.06, FASSADE.weiss, { caps: 'f' });
      F.extrude(arch(u, 0.9, LH + 0.92, 1.06, lod ? 4 : 8), -0.04, -0.03, dunkel, EBEN);
      if (!lod) F.box(u, LH + 0.92, -0.02, 0.06, 1, 0.04, FASSADE.weiss, { skip: 'kb' });
    }
    for (const u of [-13.9, -11.6]) sprossenfenster(b, u, 1.4, 0.7, 1, FASSADE.weiss, { quer: [0.5] });
  });
  b.at(l0 + 1.1, 0, lf - 0.9, 0, () => { for (const [a, y] of [[-0.5, 4.5], [-0.5, 1.7]]) b.at(0, 0, 0, a, () => b.at(0, 0, 2.53, 0, () => sprossenfenster(b, 0, y, 0.6, 0.85, FASSADE.weiss, { quer: [0.5], tiefe: 0.16 }))); });
  // Davor Rasen mit zwei Bäumen, am Gehsteig eine Reihe Steinpoller
  b.organisch(() => F.box(-12.6, 0, -2.2, 19.4, 0.12, 2.9, P.grass[1], { skip: 'b' }), RINDE);
  for (const [x, s, h] of [[-18.6, 1.6, 8.4], [-12.6, 1.75, 9.6]]) ballTree(b, x, 0.1, -2.3, s, h);
  if (!lod) for (let i = 0; i < 9; i++) F.cyl(-1.2 + i * 2.7, 0, -1, 0.16, 0.12, 0.62, STEIN.bruch, { seg: 7 });
})), { laub: true });

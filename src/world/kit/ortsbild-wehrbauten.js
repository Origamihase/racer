// Vier Wehrbauten nach ihren Fotos (#680, Runde 6): die Wasserburg in Bad Vilbel, die Ruine der Burg Hayn in Dreieich, der Zentturm in
// Bischofsheim und der Alte Turm in Aldenhoven. Bis zum 1.1.2027 standen dort Türme, Bögen und Häuser aus dem Baukasten.
// Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { RINDE } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { bruchstein, davorFrei, klinker, teil } from './ortsbild-bau.js';
import { busch, zufall } from './ortsbild-fels.js';
import { circle, loft } from './wahrzeichen-formen.js';
import { kastenton } from './winterblumen.js';

const { cos, sin, hypot, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.3);

/** Holz im Fachwerk: von (x0, y0) nach (x1, y1) in der Wandebene, d dick, steht vor der Wand. */
function holz(F, [x0, y0], [x1, y1], d, farbe, vor = 0.07) {
  const l = hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [-(y1 - y0) / l * d / 2, (x1 - x0) / l * d / 2];
  F.extrude([[x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]], 0, vor, farbe, { caps: 'f' });
}
/** Kleines Fenster: Gewände, dunkles Glas, weiße Sprossen. */
function kleinfenster(b, x, y, w, h, gewaende, sprossen = 2) {
  b.F.box(x, y - 0.14, 0.01, w + 0.3, h + 0.28, 0.1, gewaende, { skip: 'k', bottom: true });
  b.G.rect(x, y, 0.065, w, h, dunkel, { licht: b.brennt(x, y) });
  if (b.lod || !sprossen) return;
  b.F.rect(x, y, 0.075, 0.07, h, FASSADE.weiss);
  for (let i = 1; i < sprossen + 1; i++) b.F.rect(x, y + i * h / (sprossen + 1) - 0.03, 0.08, w, 0.06, FASSADE.weiss);
}
/** Satteldach längs der Straße: x0 bis x1, Mitte zm, halbe Tiefe, Traufe, First. */
function langdach(b, x0, x1, zm, halb, traufe, first, farbe, ueber = 0.45) {
  const k = (first - traufe) / halb;
  const u = traufe - ueber * k + 0.08; // 8 cm höher, sonst endeten die Mauern genau in der Dachfläche
  b.at(0, 0, zm, PI / 2, () => b.dach(() => b.F.extrude([[-halb - ueber, u], [0, first + 0.08], [halb + ueber, u], [halb + ueber, u - 0.26], [0, first - 0.22], [-halb - ueber, u - 0.26]], x0, x1, farbe)));
}

// ==== Wasserburg Bad Vilbel ===============================================================================================================
const burgstein = mix(STEIN.gelbsand, STEIN.bruch, 0.55);
const rotbraun = mix(STEIN.rotsand, STEIN.bruch, 0.35);
const hallenstein = mix(burgstein, rotbraun, 0.3);
const basalt = mix(STEIN.bruch, LACK.graphit, 0.5);
const turmstein = mix(STEIN.gelbsand, STEIN.bruch, 0.3);
const fachholz = mix(HOLZ.braun, LACK.ocker, 0.3);
const fachfeld = mix(STEIN.sandstein, LACK.ocker, 0.3);

export const wasserburgVilbel = davorFrei(bruchstein(teil(36, 17, 23, b => {
  const { F, lod } = b;
  const deck = 2.7;
  // Links hinten der lange Bau mit seinem roten Dach
  F.box(-12.2, 0, -9.8, 10.2, 9.7, 6, hallenstein, { skip: 'tb' });
  F.box(-12.2, 7.1, -9.8, 10.3, 0.22, 6.16, burgstein, { bottom: true });
  langdach(b, -17.5, -7.1, -9.8, 3, 9.7, 12.7, DECKE.braun, 0.4);
  b.at(-17.3, 0, -9.8, -PI / 2, () => F.extrude([[-3, 9.6], [3, 9.6], [0, 12.4]], -0.2, 0, hallenstein, { caps: 'f' }));
  // Der Torturm: vier Geschosse aus hellem Bruchstein, die Ecken aus Basalt
  const [x, z, w, d, traufe, first] = [-3.3, -10, 7.8, 7.4, 16.4, 22.2];
  F.box(x, 0, z, w, traufe - 0.1, d, turmstein, { skip: 'tb' });
  const lagen = lod ? 0 : 15;
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1]]) for (let i = 0; i < lagen; i++) F.box(x + sx * (w / 2 - 0.3), deck + 0.3 + i * 0.9, z + sz * (d / 2 - 0.3), i % 2 ? 1.05 : 0.72, 0.62, i % 2 ? 0.72 : 1.05, basalt, { skip: 'b' });
  b.at(x, 0, z + d / 2, 0, () => {
    for (const u of [-2.3, -0.2]) kleinfenster(b, u, 13, 0.7, 1.7, basalt, 2);
    for (const [u, h] of [[-2.1, 2.2], [0.2, 2.4]]) kleinfenster(b, u, 7.4, 0.8, h, mix(STEIN.rotsand, LACK.weinrot, 0.3), 2);
    F.extrude(arch(-0.7, 3.1, deck, 3, lod ? 5 : 9), 0, 0.08, basalt, { caps: 'f', holes: [arch(-0.7, 2.4, deck + 0.01, 2.6, lod ? 5 : 9)] });
  });
  // Der Giebel zur Rechten: Fachwerk mit Ziegeln in den Feldern, oben abgewalmt
  const halb = d / 2;
  const auf = (first - traufe) / halb;
  const knick = traufe + 3.7;
  b.at(x + w / 2, 0, z, PI / 2, () => {
    for (const [u, y, hh] of [[1.2, 13, 1.7], [-1.6, 14.6, 0.9]]) kleinfenster(b, u, y, 0.66, hh, basalt, 1);
    const hk = halb - (knick - traufe) / auf;
    F.extrude([[-halb, traufe - 0.15], [halb, traufe - 0.15], [hk - 0.12, knick + 0.12], [0.12 - hk, knick + 0.12]], -0.3, 0.05, fachfeld, { caps: 'f' });
    b.at(0, 0, 0.05, 0, () => {
      holz(F, [-halb, traufe + 0.05], [halb, traufe + 0.05], 0.34, fachholz);
      holz(F, [-halb + 1.3, traufe + 1.9], [halb - 1.3, traufe + 1.9], 0.24, fachholz);
      for (const u of [-1.9, -0.65, 0.65, 1.9]) holz(F, [u, traufe], [u, traufe + (Math.abs(u) > 1 ? 2.7 : 3.6)], 0.24, fachholz);
      beide(s => { holz(F, [s * (halb - 0.34), traufe + 0.1], [s * (hk - 0.16), knick - 0.12], 0.3, fachholz, 0.1); holz(F, [s * 2.9, traufe + 0.1], [s * 1.9, traufe + 1.8], 0.2, fachholz); });
      kleinfenster(b, 0, traufe + 2.05, 0.66, 1.2, fachholz, 1);
    });
  });
  const [fx, rx] = [x + w / 2 + 0.35, x + w / 2 - 1.9];
  const am = y => z + (first - y) / auf; // vordere Dachfläche in der Höhe y
  const unten = traufe - 0.55 * auf;
  const schiefer = DECKE.schiefer;
  b.dach(() => {
    beide(s => {
      const q = [[x - w / 2 - 0.4, unten, z + s * (am(unten) - z)], [fx, unten, z + s * (am(unten) - z)], [fx, knick, z + s * (am(knick) - z)], [rx, first, z], [x - w / 2 - 0.4, first, z]];
      F.poly(s > 0 ? q : [...q].reverse(), schiefer);
      if (lod) F.poly((s > 0 ? [...q].reverse() : q).map(([u, y, v]) => [u, y - 0.03, v]), schiefer); // Unterseite, nah macht sie b.dach
    });
    F.tri([fx, knick, am(knick)], [fx, knick, 2 * z - am(knick)], [rx, first, z], schiefer, { beide: lod > 0 });
  });
  b.at(x - w / 2, 0, z, -PI / 2, () => F.extrude([[-halb, traufe - 0.05], [halb, traufe - 0.05], [0, first - 0.15]], -0.2, 0, turmstein, { caps: 'f' }));
  F.box(x - 0.4, 18.6, am(18.6) - 0.9, 0.9, 1.1, 1.8, schiefer, { skip: 'b' });
  F.box(x - 0.4, 18.85, am(18.6) + 0.01, 0.56, 0.66, 0.06, dunkel, { skip: 'k', bottom: true });
  b.dach(() => F.extrude([[x - 1.1, 19.6], [x + 0.3, 19.6], [x - 0.4, 20.4]], am(18.6) - 2, am(18.6) + 0.25, schiefer));
  F.cyl(x + w / 2 + 0.1, deck, z + halb + 0.12, 0.08, 0.08, 13.4, FASSADE.zink, { seg: 5 });
  // Die Ringmauer mit dem spitzbogigen Tor. Ihre Krone ist abgebröckelt
  const [wx, mz] = [x + w / 2 - 0.6, -6.2];
  const krone = [[0, 13.2], [2.9, 13.3], [3, 13.9], [5.1, 13.9], [5.3, 14.5], [5.9, 14.3], [6.2, 12.6], [7, 12.2], [7.4, 11.5], [9.6, 11.3], [10.2, 11.8], [13.4, 11.9], [13.7, 11.3], [14.9, 11.1]];
  const n = lod ? 5 : 9;
  F.extrude([[0, 0], ...krone, [14.9, 0]].map(([u, y]) => [wx + u, y]), mz - 1.5, mz, burgstein, { holes: [arch(wx + 2.3, 2.5, deck, 4.3, n, true)] });
  b.at(wx + 2.3, 0, mz, 0, () => F.extrude(arch(0, 3.4, deck, 4.9, n, true), 0, 0.14, basalt, { caps: 'f', holes: [arch(0, 2.5, deck + 0.01, 4.3, n, true)] }));
  F.box(wx + 2.3, deck - 0.1, mz - 2.4, 4, 5.2, 0.3, mix(rotbraun, dunkel, 0.35), { skip: 'kb' });
  F.box(wx + 2.3, 8.5, mz + 0.05, 4.6, 0.24, 0.2, rotbraun, { skip: 'k', bottom: true });
  for (const u of [1.3, 2.1, 2.9]) F.box(wx + u, 11.6, mz + 0.35, 0.5, 1, 0.8, basalt, { skip: 'k', bottom: true });
  // Rechts knickt sie nach hinten ab, an der Ecke sitzt ein Erker auf Kragsteinen
  const ex = wx + 14.9;
  b.at(ex, 0, mz, PI / 2, () => F.extrude([[1.45, 0], [1.45, 11], [3, 10.8], [3.4, 9.6], [5.4, 9.3], [6, 8.2], [9.4, 7.9], [9.4, 0]], -1.3, -0.02, burgstein));
  const ecke = [[ex - 4.2, mz - 0.2], [ex - 3.6, mz + 0.85], [ex - 0.2, mz + 0.85], [ex + 0.75, mz - 0.2], [ex + 0.75, mz - 3]];
  loft(F, [[[...ecke, [ex - 4.2, mz - 3]], 10.1], [[...ecke, [ex - 4.2, mz - 3]], 12]], turmstein, { bottom: true });
  for (let i = 0; i < 4; i++) F.box(ex - 3.4 + i * 0.95, 8.8, mz + 0.35, 0.42, 1.4, 0.8, basalt, { skip: 'k', bottom: true });
  for (let i = 0; i < 2; i++) F.box(ex + 0.3, 8.8, mz - 0.9 - i * 1.2, 0.8, 1.4, 0.42, basalt, { skip: 'l', bottom: true });
  for (let i = 0; i < (lod ? 0 : 3); i++) F.extrude(arch(ex - 2.9 + i * 0.95, 0.5, 10.5, 1, 4), mz + 0.85, mz + 0.9, mix(turmstein, dunkel, 0.45), { caps: 'f' });
  // Davor die Brücke mit ihren zwei Bögen und dem Geländer aus Holz
  const [b0, b1] = [-17.6, wx + 4.6];
  const bogen = [[-9.4, 7.2], [-1.4, 5.2]].map(([m, breit]) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [m + cos(a) * breit / 2, sin(a) * 1.95]; }));
  F.extrude([[b0, 0], ...bogen.flatMap(p => [...p].reverse()), [b1, 0], [b1, deck], [b0, deck]], mz + 0.02, mz + 3.4, mix(burgstein, STEIN.feldstein, 0.45));
  F.box((b0 + b1) / 2, deck - 0.02, mz + 1.7, b1 - b0 + 0.1, 0.16, 3.5, STEIN.feldstein, { bottom: true });
  const felder = lod ? 5 : 9;
  for (let i = 0; i <= felder; i++) F.box(b0 + 0.3 + i * (b1 - b0 - 0.6) / felder, deck + 0.14, mz + 3.15, 0.2, 1.36, 0.2, LACK.graphit, { skip: 'b' });
  for (let i = 0; i < felder; i++) {
    const [u0, u1] = [0, 1].map(k => b0 + 0.3 + (i + k) * (b1 - b0 - 0.6) / felder);
    const latte = (a, c) => F.rod([a[0], a[1], mz + 3.15], [c[0], c[1], mz + 3.15], 0.06, fachholz, { seg: 4 });
    F.box((u0 + u1) / 2, deck + 1.32, mz + 3.15, u1 - u0, 0.12, 0.26, fachholz, { bottom: true });
    if (!lod) { F.box((u0 + u1) / 2, deck + 0.3, mz + 3.15, u1 - u0, 0.12, 0.12, fachholz, { bottom: true }); latte([u0 + 0.1, deck + 0.4], [u1 - 0.1, deck + 1.3]); latte([u0 + 0.1, deck + 1.3], [u1 - 0.1, deck + 0.4]); }
  }
  // Im Graben wächst Gebüsch
  b.organisch(() => { F.box(-4.6, 0, -1.4, 26, 0.25, 2.6, P.grass[2], { skip: 'b' }); F.box(13, 0, -3, 9.6, 0.5, 5.6, P.grass[1], { skip: 'b' }); }, RINDE);
  for (let i = 0; i < (lod ? 5 : 11); i++) { const g = 0.7 + 0.5 * zufall(i, 4); busch(b, -16.4 + i * (lod ? 5 : 2.3), 0.2 + g * 0.4, -1.3 - 0.6 * zufall(i, 6), g); }
}), burgstein, rotbraun, hallenstein, turmstein, mix(burgstein, STEIN.feldstein, 0.45)));

// ==== Burg Hayn in Dreieich ===============================================================================================================
const mauerrot = mix(STEIN.rotsand, STEIN.feldstein, 0.6);
const brocken = mix(STEIN.feldstein, STEIN.tuff, 0.25);

export const burgHayn = davorFrei(bruchstein(teil(35, 17, 21.8, b => {
  const { F, lod } = b;
  // Der Stumpf des runden Bergfrieds: unten glatte Steine, oben ist die Schale abgefallen und das rohe Mauerwerk liegt frei
  const [tx, tz] = [-8.2, -8.4];
  const seg = lod ? 20 : 40;
  const rau = (k, h) => (x, z) => { const a = Math.atan2(z - tz, x - tx); return h + 0.3 * sin(a * 3 + k) + 0.28 * sin(a * 7 + 2 * k) + 0.24 * sin(a * 13 + k); };
  const rand = (x, z) => rau(1, 12.6)(x, z) + (x - tx < -4 && z - tz > 0 ? 1.3 : 0);
  const kreis = r => circle(r, seg, tx, tz);
  loft(F, [[kreis(8.25), 0], [kreis(7.95), rau(2, 7.9)], [kreis(7.62), (x, z) => rau(2, 8.15)(x, z)], [kreis(7.5), rand], [kreis(6.2), (x, z) => rand(x, z) - 0.25], [kreis(6), 9.4], [kreis(0.1), 9.4]],
    [mauerrot, brocken, brocken, mix(brocken, STEIN.bruch, 0.4), brocken, STEIN.bruch], { smooth: 0.8, top: false });
  // Ein Rest der glatten Schale steht noch höher, rechts unten die kleine Tür im Bogen
  b.at(tx, 0, tz, 0.12, () => F.box(0, 8, 7.5, 1.7, 3.6, 0.7, mauerrot));
  b.at(tx, 0, tz, 0.62, () => { F.extrude(arch(0, 1.7, 3, 2.9, lod ? 5 : 8), 7.7, 8.36, mix(STEIN.rotsand, STEIN.tufflicht, 0.4), { caps: 'f' }); F.extrude(arch(0, 1.1, 3.05, 2.5, lod ? 5 : 8), 8.365, 8.37, dunkel, EBEN); });
  // Die Fahnenstange
  F.rod([tx - 0.4, 9.3, tz], [tx - 0.4, 21.7, tz], 0.1, FASSADE.weiss, { seg: 6, caps: true });
  b.at(tx - 0.36, 0, tz, 0.9, () => { F.rect(0.42, 18.4, 0, 0.8, 1.1, P.signYellow, { beide: true }); F.rect(0.42, 19.5, 0, 0.8, 1.1, P.red, { beide: true }); });
  // Daneben ragt das Mauerstück des Palas auf: mit einer spitzbogigen Blende und einer Öffnung, rechts ausgebrochen
  const [px, pz] = [4.1, -6.2];
  const links = [[-3.9, 0], [-3.9, 11.6], [-3.6, 12.4], [-3.7, 14.4], [-2.7, 14.8], [-2.5, 16.8], [-1.5, 17.2], [-1.3, 18.3], [-0.5, 18.5], [-0.3, 19.4], [0.5, 19.2], [0.7, 18]];
  const rechts = [[1.5, 17.4], [1.7, 16.5], [2.7, 15.9], [2.6, 14.2], [3.4, 13.4], [3.2, 11.6], [4, 10.6], [3.9, 8.6], [3.1, 7.4], [3.7, 5.8], [3, 4.4], [3.6, 0]];
  const oeffnung = [[-1.5, 5.6], [0.1, 5.6], [0.1, 10.4], [-0.3, 11], [-1.1, 11], [-1.5, 10.4]];
  F.extrude([...links, ...rechts].map(([u, y]) => [px + u, y]), pz - 2.2, pz, mauerrot, { holes: [oeffnung.map(([u, y]) => [px + u, y])] });
  F.box(px - 0.7, 5, pz - 2.4, 2.6, 7, 0.3, mix(brocken, dunkel, 0.55), { skip: 'kb' });
  b.at(px, 0, pz, 0, () => {
    const k = lod ? 5 : 9;
    F.extrude(arch(-0.7, 3.3, 9.6, 4.6, k, true), 0, 0.12, mix(STEIN.rotsand, STEIN.tufflicht, 0.45), { caps: 'f', holes: [arch(-0.7, 2.3, 9.61, 3.9, k, true)] });
    F.extrude([[-1.85, 9.6], [-1.5, 9.6], [-1.5, 10.4], [-1.1, 11], [-0.3, 11], [0.1, 10.4], [0.1, 9.6], [0.45, 9.6], ...arch(-0.7, 2.3, 9.6, 3.9, k, true).slice(2, -1)], 0.02, 0.05, PUTZ.hell[3], EBEN);
    // Ecksteine aus rotem Sandstein
    for (let i = 0; i < (lod ? 0 : 14); i++) F.box(-3.5, 0.6 + i * 0.95, 0.02, i % 2 ? 1 : 0.6, 0.66, 0.16, mix(STEIN.rotsand, STEIN.tufflicht, 0.3), { skip: 'k', bottom: true });
    F.box(-2.5, 12.3, 0, 0.34, 0.9, 0.06, dunkel, { skip: 'k', bottom: true }); F.box(-1.9, 4.4, 0.02, 0.7, 0.8, 0.08, mix(STEIN.rotsand, dunkel, 0.4), { skip: 'k', bottom: true });
  });
  // Rechts läuft die Mauer niedrig weiter, dahinter leuchtet das rote Dach
  F.extrude([[px + 2.4, 0], [px + 2.4, 6.2], [8, 6.9], [8.3, 5.7], [9.4, 6.1], [10.6, 5.5], [12.9, 5.4], [14.2, 4.9], [15.4, 5.1], [17.2, 4.7], [17.2, 0]], pz - 2, pz - 0.6, mix(mauerrot, STEIN.bruch, 0.35));
  for (let i = 0; i < (lod ? 0 : 7); i++) F.box(9.4 + i, 4.4, pz - 0.58, 0.28, 0.36, 0.04, dunkel, { skip: 'k', bottom: true });
  F.box(12, 0, -12.4, 9.6, 6.6, 5, PUTZ.hell[2], { skip: 'tb' });
  langdach(b, 7, 17, -12.4, 2.5, 6.6, 10.2, DECKE.hellrot, 0.4);
  beide(s => b.at(12 + s * 4.8, 0, -12.4, s * PI / 2, () => F.extrude([[-2.5, 6.5], [2.5, 6.5], [0, 9.9]], -0.2, 0, PUTZ.hell[2], { caps: 'f' })));
  // Davor der Rosengarten hinter seinem Jägerzaun
  b.organisch(() => { F.box(0, 0, -1.2, 34.6, 0.26, 2.2, P.grass[1], { skip: 'b' }); F.box(8.6, 0, -4, 17.6, 0.26, 3.6, P.grass[1], { skip: 'b' }); }, RINDE);
  const straeucher = lod ? 7 : 15;
  for (let i = 0; i < straeucher; i++) {
    const [x, g] = [-16 + i * 32 / (straeucher - 1), 0.95 + 0.75 * zufall(i, 8)];
    const z = x < 0.5 ? -1.9 + Math.abs(x - tx) * 0.02 : -3.4 - 1.2 * zufall(i, 2);
    busch(b, x, 0.25 + g * 0.5, z + 0.35, g);
    // Die Rosen sitzen auf der Kugel des Strauchs
    if (!lod && i % 2) for (let k = 0; k < 4; k++) {
      const [u, v] = [(zufall(i, k) - 0.5) * 1.5, 0.6 * zufall(k, i)];
      F.ball(x + u * g * 0.9, 0.25 + g * (0.5 + v * 0.72), z + 0.35 + Math.sqrt(1 - u * u - v * v) * g * 0.9, 0.1, k % 2 ? P.red : LACK.rosa, { ws: 5, hs: 4, laub: false });
    }
  }
  const zaun = mix(HOLZ.dunkel, HOLZ.grau, 0.3);
  const latten = lod ? 0 : 76;
  for (let i = 0; i < latten; i++) { const x = -16.8 + i * 0.44; beide(s => F.rod([x - s * 0.34, 0.2, -0.34 + s * 0.03], [x + s * 0.34, 1.05, -0.34 + s * 0.03], 0.03, zaun, { seg: 3 })); }
  for (const y of [0.4, 0.86]) F.box(0, y, -0.42, 34, 0.08, 0.06, zaun, { bottom: true });
  for (let i = 0; i < 12; i++) F.box(-16.9 + i * 3.07, 0, -0.44, 0.13, 1.1, 0.13, zaun, { skip: 'b' });
}), mauerrot, brocken, mix(mauerrot, STEIN.bruch, 0.35)));

// ==== Zentturm in Bischofsheim ============================================================================================================
const turmgrau = mix(STEIN.feldstein, STEIN.tufflicht, 0.3);
const ochsenblut = mix(HOLZ.ochsenblut, HOLZ.falun, 0.25);
const altrosa = mix(HOLZ.falun, STEIN.tuff, 0.5);
const gefach = mix(FASSADE.weiss, P.tuenche[2], 0.5);
const helmblau = DECKE.schiefer;

export const zentturm = davorFrei(bruchstein(teil(29, 17, 34, b => {
  const { F, lod } = b;
  // Der Turm: drei Stufen aus grauem und rötlichem Stein, jede endet in einem Fries aus kleinen Bögen
  const [z, k] = [-10.4, lod ? 4 : 7];
  const stufe = (y0, y1, w) => {
    F.box(0, y0, z, w, y1 - y0, w, turmgrau, { skip: 'tb' });
    F.box(0, y1 - 0.34, z, w + 0.5, 0.36, w + 0.5, STEIN.bruch, { bottom: true });
    const n = Math.round(w / 0.98);
    for (let i = 0; i < 4; i++) if (i !== 2) b.at(0, 0, z, i * PI / 2, () => b.at(0, 0, w / 2, 0, () => {
      const pts = [[-w / 2, y1 - 0.3], [-w / 2, y1 - 0.75]];
      for (let j = 0; j < n; j++) { const m = -w / 2 + (j + 0.5) * w / n; for (let q = 0; q <= k; q++) { const a = PI - PI * q / k; pts.push([m + cos(a) * w / n * 0.38, y1 - 0.95 + sin(a) * 0.42]); } }
      F.extrude([...pts, [w / 2, y1 - 0.75], [w / 2, y1 - 0.3]], 0, 0.2, STEIN.bruch, { caps: 'f' });
      if (w < 9) beide(s => F.box(s * (w / 2 - 0.72), y0, 0.04, 1.44, y1 - y0 - 0.9, 0.16, turmgrau, { skip: 'kb' }));
    }));
  };
  stufe(0, 14.5, 9.2); stufe(14.5, 20, 8.8); stufe(20, 24.6, 8.7);
  for (const s of [0, 1, -1]) b.at(0, 0, z, s * PI / 2, () => {
    b.at(0, 0, 4.35, 0, () => { F.extrude(arch(0, 2.5, 20.3, 3.2, k), 0, 0.06, mix(turmgrau, STEIN.gelbsand, 0.4), { caps: 'f' }); b.at(0, 0, 0.06, 0, () => kleinfenster(b, 0, 21.1, 0.78, 1.15, STEIN.gelbsand, 2)); });
    b.at(0, 0, 4.4, 0, () => { kleinfenster(b, 0.1, 18.3, 0.5, 1.05, turmgrau, 2); kleinfenster(b, 0, 14.75, 0.5, 0.72, turmgrau, 1); });
  });
  // Oben die Stube des Türmers aus rotem Fachwerk unter dem flachen Zeltdach
  const [w, y0, y1] = [8.9, 24.6, 28];
  F.box(0, y0, z, w, y1 - y0, w, gefach, { skip: 'tb' });
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(0, 0, z, i * PI / 2, () => b.at(0, 0, w / 2, 0, () => {
    const d = 0.26;
    for (const y of [y0 + 0.16, y0 + 0.5, y1 - 0.2]) holz(F, [-w / 2, y], [w / 2, y], y > 27 ? 0.5 : d, ochsenblut);
    holz(F, [-w / 2, y0 + 1.65], [w / 2, y0 + 1.65], 0.2, ochsenblut, 0.05);
    for (const u of [-4.3, -3.05, -2, -1, 0.4, 1.5, 1.95, 3.1, 4.3]) holz(F, [u, y0], [u, y1], d, ochsenblut);
    for (const [u0, v0, u1, v1] of [[-4.1, 2.3, -3.1, 0.6], [-2.1, 2.3, -2.9, 0.6], [-0.9, 3.1, 0.2, 0.6], [4.1, 3, 3.3, 0.6]]) holz(F, [u0, y0 + v0], [u1, y0 + v1], 0.2, ochsenblut, 0.06);
    b.at(0, 0, 0.07, 0, () => { for (const u of [-2.52, 0.95, 2.52]) kleinfenster(b, u, y0 + 1.8, 0.66, 0.95, ochsenblut, 2); });
  }));
  F.box(0, y1 - 0.1, z, 9.8, 0.24, 9.8, ochsenblut, { bottom: true });
  const v = r => [[-r, z - r], [r, z - r], [r, z + r], [-r, z + r]];
  b.dach(() => loft(F, [[v(5.1), y1 + 0.1], [v(4), y1 + 0.75], [[[-1.7, z - 0.3], [1.7, z - 0.3], [1.7, z + 0.3], [-1.7, z + 0.3]], y1 + 2.9]], helmblau, { bottom: true }));
  if (!lod) for (let i = 0; i < 4; i++) b.at(0, 0, z, i * PI / 2, () => { F.box(0, y1 + 0.5, 4.75, 9.4, 0.06, 0.06, LACK.graphit, { bottom: true }); for (let j = 0; j < 19; j++) F.box(-4.7 + j * 0.52, y1 + 0.1, 4.75, 0.04, 0.44, 0.04, LACK.graphit, { skip: 'b' }); });
  F.box(-0.2, y1 + 0.55, z + 3.5, 1, 0.9, 1.6, ochsenblut, { skip: 'b' }); F.box(-0.2, y1 + 0.75, z + 4.31, 0.55, 0.45, 0.05, FASSADE.weiss, { skip: 'k', bottom: true });
  b.dach(() => F.quad([-0.85, y1 + 1.4, z + 4.5], [0.45, y1 + 1.4, z + 4.5], [0.45, y1 + 1.75, z + 2.5], [-0.85, y1 + 1.75, z + 2.5], helmblau));
  // Die offene Laterne mit ihrer Glocke, links und rechts je eine Kugel auf dem First
  beide(s => { F.rod([s * 1.55, y1 + 2.7, z], [s * 1.55, y1 + 3.7, z], 0.05, LACK.graphit, { seg: 5 }); F.ball(s * 1.55, y1 + 3.35, z, 0.19, LACK.graphit, { ws: 7, hs: 5 }); });
  for (let i = 0; i < 4; i++) b.at(0, 0, z, i * PI / 2 + PI / 4, () => F.box(0, y1 + 2.5, 0.6, 0.13, 1.3, 0.13, FASSADE.blech, { skip: 'b' }));
  F.lathe(0, y1 + 2.75, z, [[0.3, 0], [0.24, 0.2], [0.14, 0.45], [0.05, 0.5]], LACK.graphit, { seg: 8, bottom: true });
  b.dach(() => F.lathe(0, y1 + 3.55, z, [[0.9, 0], [0.98, 0.2], [0.95, 0.6], [0.62, 1], [0.2, 1.3], [0.1, 1.9], [0.04, 2.3]], helmblau, { seg: 8, facet: true, bottom: true }));
  F.ball(0, y1 + 5.1, z, 0.19, LACK.graphit, { ws: 7, hs: 5 });
  F.rod([0, y1 + 5, z], [0, 34, z], 0.035, LACK.graphit, { seg: 4 });
  // Davor das kleine Fachwerkhaus mit dem Giebel zum Platz und Geranien vor jedem Fenster
  const [hw, hz, hd, ht, hf] = [11.2, -0.9, 5.1, 7.9, 13];
  F.box(0, 0, hz - hd / 2, hw, ht, hd, gefach, { skip: 'tbk' });
  F.box(0, 0, hz - hd / 2, hw + 0.12, 0.45, hd + 0.12, STEIN.kalk, { skip: 'bk' });
  F.extrude([[-hw / 2, ht - 0.05], [hw / 2, ht - 0.05], [0, hf - 0.1]], hz - 0.25, hz, gefach, { caps: 'f' });
  const hk = (hf - ht) / (hw / 2);
  const ho = ht - 0.45 * hk + 0.2;
  b.dach(() => F.extrude([[-hw / 2 - 0.45, ho], [0, hf + 0.2], [hw / 2 + 0.45, ho], [hw / 2 + 0.45, ho - 0.26], [0, hf - 0.1], [-hw / 2 - 0.45, ho - 0.26]], hz - hd - 0.2, hz + 0.42, DECKE.schiefer));
  beide(s => F.extrude([[s * (hw / 2 + 0.46), ho - 0.3], [s * (hw / 2 + 0.46), ho + 0.02], [0, hf + 0.24], [0, hf - 0.14]], hz + 0.42, hz + 0.5, LACK.taube, { caps: 'f' }));
  b.at(0, 0, hz, 0, () => {
    const dicke = 0.3;
    const balk = (u0, v0, u1, v1, d = dicke, vor = 0.07) => holz(F, [u0, v0], [u1, v1], d, altrosa, vor);
    for (const [y, d] of [[0.6, 0.34], [4.2, 0.56], [7.8, 0.5]]) balk(-hw / 2, y, hw / 2, y, d, 0.09);
    balk(-hw / 2, 2.3, 3.2, 2.3, 0.2, 0.05); balk(-hw / 2, 6, hw / 2, 6, 0.2, 0.05); balk(-3.5, 9.3, 3.5, 9.3, 0.24, 0.05); balk(-1.6, 11.1, 1.6, 11.1, 0.22, 0.05);
    for (const u of [-5.4, -3.7, -2.15, -1.15, 0.7, 3.3]) balk(u, 0.6, u, 4.2);
    for (const u of [-5.4, -3.7, -2.05, -0.75, 0.8, 1.95, 3.6, 5.4]) balk(u, 4.2, u, 7.8);
    for (const u of [-1.85, -0.72, 0.72, 1.85]) balk(u, 7.8, u, u > -1 && u < 1 ? 11.1 : 10.7, 0.26);
    for (const s of [-1, 1]) { balk(s * 5.1, 7.6, s * 4, 4.5, 0.24, 0.06); balk(s * 3.5, 7.9, s * 2.5, 9.2, 0.22, 0.06); balk(s * 1.2, 11.1, 0, 12.2, 0.22, 0.06); }
    balk(-5.1, 4, -4, 0.8, 0.24, 0.06); balk(3.1, 4, 0.9, 0.8, 0.24, 0.06);
    const kasten = (u, y) => { F.box(u, y - 0.62, 0.22, 1.75, 0.34, 0.52, LACK.salbei, { bottom: true }); for (let i = 0; i < (lod ? 3 : 7); i++) F.ball(u - 0.72 + i * (lod ? 0.72 : 0.24), y - 0.16, 0.34, 0.2, kastenton(b, i % 3 === 1 ? LACK.geranie : P.crown[0], i), { ws: 5, hs: 4, laub: false }); };
    b.at(0, 0, 0.07, 0, () => {
      for (const u of [-2.93, 0, 2.85]) { kleinfenster(b, u, 5.95, 1.05, 1.25, LACK.taube, 2); kasten(u, 5.95); }
      for (const u of [-2.93, -0.2]) { kleinfenster(b, u, 2.3, 1.05, 1.25, LACK.taube, 2); kasten(u, 2.3); }
      kleinfenster(b, 0, 9.5, 0.85, 1.05, LACK.taube, 2); kasten(0, 9.5);
      F.box(4.35, 0.5, 0.02, 1.8, 3.4, 0.12, LACK.taube, { skip: 'k', bottom: true }); F.box(4.35, 0.5, 0.1, 1.35, 2.5, 0.1, HOLZ.laerche, { skip: 'k', bottom: true }); F.box(4.35, 3.1, 0.1, 1.35, 0.6, 0.06, dunkel, { skip: 'k', bottom: true });
      for (let i = 0; i < 3; i++) F.box(4.35, 1.2 + i * 0.5, 0.155, 0.28, 0.28, 0.01, dunkel, { skip: 'k', bottom: true });
    });
    F.box(4.35, 0, 0.5, 2.4, 0.24, 0.8, STEIN.granit, { skip: 'bk' }); F.box(4.35, 0.2, 0.3, 2.4, 0.26, 0.5, STEIN.granit, { skip: 'bk' });
  });
  // Links das helle Amtshaus mit dem langen Schieferdach, rechts die Mauer zur weißen Kirche
  const hof = mix(PUTZ.hell[1], FASSADE.weiss, 0.5);
  F.box(-9.9, 0, -11.6, 9, 11.8, 6, hof, { skip: 'tb' });
  langdach(b, -14.42, -4.6, -11.6, 3, 11.8, 16.2, helmblau, 0.4);
  b.at(-14.38, 0, -11.6, -PI / 2, () => F.extrude([[-3, 11.7], [3, 11.7], [0, 16]], -0.2, 0, hof, { caps: 'f' }));
  b.at(-9.9, 0, -8.6, 0, () => { for (const u of [-3.1, -0.3, 2.9]) for (const y of [3.4, 6.2, 9.2]) kleinfenster(b, u, y, 1, 1.5, STEIN.gelbsand, 2); F.extrude(arch(-1.7, 1.7, 0, 2.9, k), 0, 0.14, STEIN.gelbsand, { caps: 'f' }); F.extrude(arch(-1.7, 1.15, 0.01, 2.5, k), 0.145, 0.15, dunkel, EBEN); });
  F.box(6.2, 0, -10.6, 3.6, 15.2, 5, rotbraun, { skip: 'tb' });
  b.dach(() => F.quad([4.3, 15.2, -7.9], [8.1, 15.2, -7.9], [8.1, 16.7, -11], [4.3, 16.7, -11], helmblau, { beide: true }));
  F.box(11, 0, -10.4, 6.6, 20.6, 8.4, gefach, { skip: 'tb' });
  langdach(b, 7.5, 14.4, -10.4, 4.2, 20.6, 24, helmblau, 0.35);
  beide(s => b.at(11 + s * 3.3, 0, -10.4, s * PI / 2, () => F.extrude([[-4.2, 20.5], [4.2, 20.5], [0, 23.8]], -0.2, 0, gefach, { caps: 'f' })));
  F.box(11.3, 0, -4.6, 6, 11.94, 3.4, gefach, { skip: 'tbk' }); // (bis knapp unter das Pultdach)
  b.dach(() => F.quad([8.1, 11.7, -2.6], [14.5, 11.7, -2.6], [14.5, 15, -6.25], [8.1, 15, -6.25], helmblau));
  beide(s => F.tri(...(s > 0 ? [[14.3, 11.7, -2.9], [14.3, 11.7, -6.25], [14.3, 14.7, -6.25]] : [[8.3, 11.7, -6.25], [8.3, 11.7, -2.9], [8.3, 14.7, -6.25]]), gefach));
  b.at(11.3, 0, -2.9, 0, () => { F.extrude(arch(0.9, 3, 0, 4.3, k), 0, 0.14, FASSADE.zink, { caps: 'f' }); F.extrude(arch(0.9, 2.2, 0.01, 3.7, k), 0.145, 0.15, mix(LACK.tanne, LACK.graphit, 0.6), EBEN); for (let i = 0; i < (lod ? 0 : 9); i++) F.box(-2.68, 0.4 + i * 1.25, 0.02, i % 2 ? 0.95 : 0.6, 0.8, 0.1, FASSADE.zink, { skip: 'k', bottom: true }); });
}), turmgrau, rotbraun));

// ==== Alter Turm in Aldenhoven ============================================================================================================
const turmbraun = mix(BACKSTEINE.klinker[3], STEIN.bruch, 0.62);
const altstein = mix(STEIN.sandstein, STEIN.bruch, 0.55);

export const alterTurm = davorFrei(klinker(teil(26, 15, 20.5, b => {
  const { F, lod } = b;
  // Dick und rund steht er zwischen den Häusern, das Kegeldach ragt kaum über die Mauer hinaus
  const [z, r, h, seg] = [-7.2, 5.6, 12.6, lod ? 16 : 32];
  F.lathe(0, 0, z, [[r + 0.16, 0], [r + 0.06, 1.1], [r, 1.2], [r - 0.06, h]], turmbraun, { seg, top: false, crease: 0.97 });
  F.lathe(0, h - 0.5, z, [[r - 0.05, 0], [r + 0.26, 0.28], [r + 0.26, 0.5]], mix(turmbraun, STEIN.bruch, 0.4), { seg, bottom: true });
  b.dach(() => F.lathe(0, h - 0.05, z, [[r + 0.55, 0], [r * 0.52, 3.3], [0.12, 6.9]], mix(DECKE.schieferhell, DECKE.schindel, 0.45), { seg, bottom: true }));
  F.rod([0, h + 6.6, z], [0, 20.4, z], 0.05, LACK.graphit, { seg: 4 });
  F.ball(0, h + 7.1, z, 0.16, P.gold, { ws: 7, hs: 5 });
  // Vorn die Durchfahrt in ihrem flachen Rahmen, darüber das Wappen und kleine Fenster in hellem Stein
  const n = lod ? 6 : 12;
  b.at(0, 0, z + r - 0.1, 0, () => {
    F.extrude([[-2.5, 0], [2.5, 0], [2.5, 5], [-2.5, 5]], -0.4, 0.95, turmbraun, { holes: [arch(0, 3.3, 0.01, 4.1, n)] });
    F.extrude(arch(0, 3.9, 0, 4.45, n), 0.95, 1.03, altstein, { caps: 'f', holes: [arch(0, 3.3, 0.01, 4.1, n)] });
    F.box(0, 4.95, 0.3, 5.3, 0.2, 1.5, altstein, { bottom: true });
    F.extrude(arch(0, 3.3, 0.01, 4.1, n), 0.1, 0.3, mix(HOLZ.dunkel, P.ink, 0.5), EBEN);
    if (!lod) for (let i = 1; i < 8; i++) F.box(-1.65 + i * 0.41, 0.02, 0.315, 0.05, 3, 0.03, P.ink, { skip: 'kb' });
  });
  const auf = (a, fn) => b.at(0, 0, z, a, () => b.at(0, 0, r - 0.12, 0, fn));
  auf(0, () => { F.box(0, 5.5, 0.05, 1.5, 1, 0.24, LACK.kornblume, { skip: 'k', bottom: true }); F.box(0, 5.65, 0.16, 1.1, 0.7, 0.1, LACK.weinrot, { skip: 'k', bottom: true }); });
  const loch = (a, y, s) => auf(a, () => { F.box(0, y - 0.3, 0.08, s + 0.6, s * 1.3 + 0.6, 0.24, altstein, { skip: 'k', bottom: true }); F.box(0, y, 0.2, s, s * 1.3, 0.03, dunkel, { skip: 'k', bottom: true }); });
  loch(0, 10.1, 0.8); loch(-0.72, 10.3, 0.6); loch(-0.14, 7.5, 0.5); loch(0.85, 10.2, 0.6);
  // Links das weiße Haus mit dunklem Sockel, rechts die Häuser der Straße
  for (const [x, w, d, ht, hf, farbe] of [[-9.3, 6.8, 7, 8.2, 11.6, FASSADE.weiss], [9.2, 6.9, 6.4, 7.4, 10.4, PUTZ.land[0]]]) {
    F.box(x, 0, -8.6, w, ht, d, farbe, { skip: 'tb' });
    F.box(x, 0, -8.6, w + 0.1, 1.1, d + 0.1, x < 0 ? LACK.graphit : STEIN.grauwacke, { skip: 'b' });
    langdach(b, x - w / 2 - 0.25, x + w / 2 + 0.25, -8.6, d / 2, ht, hf, x < 0 ? DECKE.anthrazit : DECKE.braun, 0.4);
    beide(s => b.at(x + s * w / 2, 0, -8.6, s * PI / 2, () => F.extrude([[-d / 2, ht - 0.05], [d / 2, ht - 0.05], [0, hf - 0.3]], -0.2, 0, farbe, { caps: 'f' })));
    b.at(x, 0, -8.6 + d / 2, 0, () => { for (const u of [-2, 0.1, 2.2]) for (const y of [1.9, 5]) b.win(u, y, 1, 1.8, { frame: FASSADE.weiss, cross: 1, fw: 0.1 }); });
  }
  F.box(-7.4, 9.6, -8, 1, 4.4, 1, mix(BACKSTEINE.backstein[2], STEIN.bruch, 0.2), { skip: 'b' });
}), turmbraun));

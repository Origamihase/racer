// Stade, der Alte Hafen am Wasser West: rechts der Schwedenspeicher aus Backstein mit seinem Portal und dem Aufzugserker, links daneben das weiße
// Eckhaus und das Fachwerkhaus Nummer 29, davor der alte Kran. Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet ist in Metern, am Schluss kommt der Maßstab dazu. +z zeigt zum Hafen, der Speicher steht mit der Giebelwand bei z = 0.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, klinker, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { strebe } from './ortsbild-fritzlar.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { leiste } from './ortsbild-landsberg.js';

const TON = mix(mix(BACKSTEINE.backstein[3], BACKSTEINE.klinker[1], 0.4), DECKE.braun, 0.6);
const FARBE = {
  sand: mix(STEIN.hellsand, FASSADE.kiesel, 0.45), gelb: mix(STEIN.gelbsand, FASSADE.kiesel, 0.3), laden: mix(LACK.tuerkis, LACK.taube, 0.3), eisen: mix(LACK.graphit, P.ink, 0.35), ziegel: mix(DECKE.hellrot, DECKE.orange, 0.35), alt: mix(DECKE.rot, DECKE.hellrot, 0.35),
  luecke: mix(DECKE.pech, P.ink, 0.4), kupfer: mix(DECKE.kupfer, LACK.taube, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), schrift: mix(FASSADE.zink, FASSADE.nebel, 0.5), rinne: mix(DECKE.anthrazit, P.ink, 0.4), schatten: mix(TON, P.ink, 0.5),
  kalk: mix(FASSADE.weiss, FASSADE.kiesel, 0.4), weiss: mix(FASSADE.weiss, FASSADE.frost, 0.5), sockel: mix(STEIN.bruch, FASSADE.kiesel, 0.3), putz: mix(FASSADE.lehm, FASSADE.sandstein, 0.3), balken: mix(HOLZ.schwarz, P.ink, 0.45), pech: mix(LACK.graphit, P.ink, 0.5), tuer: mix(HOLZ.gruen, P.ink, 0.25), bretter: mix(HOLZ.schwarz, HOLZ.dunkel, 0.4),
  schlot: mix(BACKSTEINE.backstein[1], DECKE.hellrot, 0.5), grau: mix(FASSADE.zink, LACK.taube, 0.3), holz: mix(HOLZ.schwarz, HOLZ.dunkel, 0.3), stufe: mix(STEIN.granit, STEIN.bruch, 0.4),
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

const S = 1.2;
const SP = { x: 9.2, r: 8.085, t: -16.2 }; // Speicher: Mitte, halbe Breite, Rückwand
const TURM = 8.1; // Mitte des Aufzugserkers, von vorn gemessen
const RAND = [[8.085, 7.4], [6.9, 8.55], [5.4, 10.35], [3.72, 12.5]]; // Kante des Giebels rechts

/** Walmdach über dem Rechteck x0 … x1, z0 … z1 mit der Traufe bei y und dem First von a nach b (Punkte [x, z]) bei yf, unten geschlossen. */
function walm(b, [x0, x1, z0, z1], y, yf, [ax, az], [bx, bz], farbe) {
  const { F } = b;
  const laengs = az === bz; // der First läuft längs zum Hafen, sonst nach hinten
  b.dach(() => {
    if (laengs) {
      F.quad([x0, y, z1], [x1, y, z1], [bx, yf, bz], [ax, yf, az], farbe);
      F.quad([x1, y, z0], [x0, y, z0], [ax, yf, az], [bx, yf, bz], farbe);
      F.tri([x0, y, z0], [x0, y, z1], [ax, yf, az], farbe);
      F.tri([x1, y, z1], [x1, y, z0], [bx, yf, bz], farbe);
    } else {
      F.quad([x1, y, z1], [x1, y, z0], [bx, yf, bz], [ax, yf, az], farbe);
      F.quad([x0, y, z0], [x0, y, z1], [ax, yf, az], [bx, yf, bz], farbe);
      F.tri([x0, y, z1], [x1, y, z1], [ax, yf, az], farbe);
      F.tri([x1, y, z0], [x0, y, z0], [bx, yf, bz], farbe);
    }
  }, DACH);
  F.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], FARBE.rinne);
}
/** Dachfläche entlang der Punkte, um hub über der Kante, d dick; s: welche Seite. */
function lage(b, s, punkte, hub, d, z0, z1, farbe) {
  const p = punkte.map(([x, y]) => [s * (x + 0.77 * hub), y + 0.64 * hub]);
  b.dach(() => b.F.extrude(outward([...p, ...p.map(([x, y]) => [x + s * 0.77 * d, y + 0.64 * d]).reverse()]), z0, z1, farbe, { bottom: true }), DACH);
}

// ---- Der Schwedenspeicher --------------------------------------------------------------------------------------------------------------------------------
/** Kreuzstock aus Sandstein: zwei Flügel, oben ein Sturz. */
function fluegel(b, x, y, w, h, wo) {
  const { F, G, lod } = b;
  const { sand, glas } = FARBE;
  F.box(x, y, 0.02, w, h, 0.08, sand, VORN);
  for (const s of [-1, 1]) G.rect(x + s * (w / 4 - 0.02), y + 0.12, 0.072, w / 2 - 0.16, h - 0.24, glas, { licht: b.brennt(wo, y) });
  if (!lod) leiste(b, x, y + h, w + 0.3, 0.1, 0.12, sand);
}
/** Fenster mit zwei türkisen Läden, Fuß bei y. */
function fenster(b, x, y, wo) {
  fluegel(b, x, y, 1.26, 1.32, wo);
  for (const s of [-1, 1]) b.F.box(x + s * 0.99, y + 0.01, 0.045, 0.64, 1.3, 0.07, FARBE.laden, VORN);
}
/** Ladetür: hoch, mit Geländer davor. */
function ladetuer(b, x, y, h, wo) {
  fluegel(b, x, y, 1.5, h, wo);
  if (b.lod) return;
  for (const v of [0.14, 0.86]) b.F.box(x, y + v, 0.1, 1.3, 0.05, 0.04, FARBE.eisen, { bottom: true });
  for (let i = -3; i <= 3; i++) b.F.box(x + i * 0.18, y + 0.19, 0.1, 0.03, 0.67, 0.03, FARBE.eisen, { skip: 'tb' });
}
const anker = (b, x, y) => { if (!b.lod) b.F.box(x, y, 0.025, 0.07, 0.82, 0.06, FARBE.eisen, VORN); };

/** Hauptportal: Rundbogen zwischen zwei Pfeilern, gesprengter Bogengiebel, in der Mitte Wappen und Krone. */
function portal(b, x) {
  const { F, G, lod } = b;
  const { gelb, sand, tief, glas, stufe, eisen } = FARBE;
  const n = lod ? 4 : 12;
  const u = 0.62; // so hoch liegt die Schwelle
  // vier Stufen
  for (let i = 0; i < 4; i++) F.box(x, i ? 0.155 * i : 0, 0.55 - i * 0.12 + 0.02, 5.1 - i * 0.44, 0.155, 1.5 - i * 0.24, stufe, { skip: 'kb' });
  if (!lod) for (const s of [-1, 1]) { F.rod([x + s * 1.75, u + 0.95, 0.35], [x + s * 2.3, 1, 1.2], 0.03, eisen, { seg: 4 }); for (const [p, q, z] of [[1.75, u + 0.95, 0.35], [2.3, 1, 1.2]]) F.rod([x + s * p, 0.1, z], [x + s * p, q, z], 0.03, eisen, { seg: 4 }); }
  F.extrude([[x - 1.62, u], [x + 1.62, u], [x + 1.62, 4], [x - 1.62, 4]], 0, 0.14, gelb, { bottom: true, holes: [arch(x, 2.04, u + 0.001, 2.45, n)] });
  F.extrude(arch(x, 2.03, u, 2.44, n), 0, 0.012, tief, EBEN);
  for (const s of [-1, 1]) G.rect(x + s * 0.48, u + 0.04, 0.02, 0.86, 1.6, glas, { licht: true });
  for (const s of [-1, 1]) {
    F.box(x + s * 1.44, u, 0.14, 0.5, 2.55, 0.16, gelb, { skip: 'kb' });
    F.box(x + s * 1.44, u, 0.16, 0.6, 0.3, 0.2, sand, { skip: 'kb' });
    leiste(b, x + s * 1.44, 3.08, 0.68, 0.22, 0.32, sand);
    F.box(x + s * 1.44, 3.3, 0.14, 0.52, 0.42, 0.14, gelb, { skip: 'ktb' });
    if (!lod) leiste(b, x + s * 1.02, u + 1.4, 0.24, 0.12, 0.2, sand);
    // die beiden Bogenstücke des Giebels
    const bogen = Array.from({ length: (lod ? 2 : 5) + 1 }, (_, i, a = i / (lod ? 2 : 5)) => [1.86 - 1.28 * a, 4.02 + 0.82 * Math.sin((a * Math.PI) / 2)]);
    F.extrude(outward([...bogen, ...bogen.map(([p, q]) => [p - 0.1, q - 0.2 - 0.02]).reverse()].map(([p, q]) => [x + s * p, Math.max(q, 4)])), 0, 0.36, sand, { bottom: true });
    F.extrude(outward([...bogen.map(([p, q]) => [p - 0.1, Math.max(4, q - 0.16)]), [0.82, 4]].map(([p, q]) => [x + s * p, q])), 0, 0.2, gelb, EBEN);
  }
  leiste(b, x, 3.72, 3.72, 0.3, 0.36, sand);
  // Schlussstein mit Löwenkopf, darüber die Kartusche mit der Königskrone
  F.box(x, 2.95, 0.12, 0.34, 0.5, 0.2, sand, VORN);
  F.box(x, 4, 0.02, 0.72, 0.44, 0.22, sand, { skip: 'kb' });
  F.extrude(outward([[-0.3, 4.44], [0.3, 4.44], [0.38, 4.9], [0.32, 5.36], [-0.32, 5.36], [-0.38, 4.9]].map(([p, q]) => [x + p, q])), 0, 0.2, sand, { caps: 'f', bottom: true });
  if (!lod) F.extrude(circle(1, 10).map(([p, q]) => [x + p * 0.19, 4.92 + q * 0.28]), 0.2, 0.225, gelb, { caps: 'f' });
  F.extrude(outward([[-0.24, 5.36], [0.24, 5.36], [0.36, 5.66], [0.18, 5.8], [0, 5.96], [-0.18, 5.8], [-0.36, 5.66]].map(([p, q]) => [x + p, q])), 0, 0.24, sand, { caps: 'f', bottom: true });
}
/** Der Schriftzug rechts neben dem Portal: einfache Buchstaben aus Blech, jeder w breit. */
function museum(b, x, y) {
  const { F, lod } = b;
  const { schrift } = FARBE;
  if (lod) return F.rect(x + 1.5, y + 0.14, 0.03, 2.9, 0.28, schrift);
  const [w, h, d] = [0.4, 0.56, 0.1];
  const steg = (u, v, p, q) => F.rect(u + p / 2, v, 0.04, p, q, schrift);
  [...'MUSEUM'].forEach((c, i) => {
    const u = x + i * 0.51;
    if (c === 'M' || c === 'U') for (const p of [0, w - d]) steg(u + p, y, d, h);
    if (c === 'M') for (const s of [-1, 1]) F.extrude(outward([[0, 0.12], [0, 0.32], [0.1, h], [0.1, 0.34]].map(([p, q]) => [u + w / 2 + s * p, y + q])), 0.03, 0.041, schrift, EBEN);
    if (c === 'U') steg(u + d, y, w - 2 * d, d);
    if (c === 'S' || c === 'E') for (const v of [0, (h - d) / 2, h - d]) steg(u, y + v, w, d);
    if (c === 'E') for (const v of [d, (h + d) / 2]) steg(u, y + v, d, (h - 3 * d) / 2);
    if (c === 'S') { steg(u + w - d, y + d, d, (h - 3 * d) / 2); steg(u, y + (h + d) / 2, d, (h - 3 * d) / 2); }
  });
}
/** Ladegaube vorn im Walm: Rahmen aus Sandstein, darüber ein kleiner Giebel. */
function gaube(b) {
  const { F, G, lod } = b;
  const { sand, ziegel, glas, kalk, rinne } = FARBE;
  const [y0, y1, yf, z0, r] = [12.72, 14.9, 16.1, 0.16, 0.9];
  F.box(0, y0, (z0 - 1.9) / 2, 2 * r, y1 - y0, z0 + 1.9, TON, { skip: 'ktb' });
  F.box(0, y0 + 0.02, z0 + 0.01, 1.84, y1 - y0 - 0.04, 0.1, sand, VORN);
  G.rect(0, y0 + 0.22, z0 + 0.075, 1.24, 1.68, glas, { licht: false });
  if (!lod) { for (const x of [-0.22, 0.22]) F.rect(x, y0 + 0.22, z0 + 0.09, 0.07, 1.68, sand); F.box(0, y0 + 0.95, z0 + 0.13, 1.3, 0.05, 0.05, FARBE.eisen, { bottom: true }); }
  F.extrude([[-r, y1 - 0.02], [r, y1 - 0.02], [0, yf - 0.16]], -1.9, z0 + 0.02, kalk, EBEN);
  for (const s of [-1, 1]) {
    const p = [[s * (r + 0.34), y1 - 0.42], [0, yf - 0.04]];
    b.dach(() => F.extrude(outward([...p, [0, yf + 0.12], [s * (r + 0.34), y1 - 0.26]]), -2.4, z0 + 0.5, ziegel, { bottom: true }), DACH);
    F.extrude(outward([[s * (r + 0.36), y1 - 0.5], [0, yf - 0.12], [0, yf + 0.06], [s * (r + 0.36), y1 - 0.32]]), z0 + 0.5, z0 + 0.58, kalk, { bottom: true });
  }
  // der Balken mit der Rolle
  F.box(0, yf - 0.44, z0 + 0.42, 0.16, 0.2, 0.8, rinne, { bottom: true });
}
/** Dreieckiges Dachfenster aus Kupfer auf der mittleren Dachfläche, z: Mitte. */
function dachfenster(b, s, z) {
  const [xv, xh, y0, y1, r] = [5.46, 4.5, 11.2, 12.2, 0.72];
  const [l, m, o, h] = [[s * xv, y0, z - r], [s * xv, y0, z + r], [s * xv, y1, z], [s * xh, y1 + 0.04, z]];
  const drei = (p, q, w, farbe, wo = b.F, o2) => (s > 0 ? wo.tri(p, q, w, farbe, o2) : wo.tri(q, p, w, farbe, o2));
  drei(m, l, o, FARBE.kupfer);
  b.dach(() => { drei(o, l, h, FARBE.kupfer); drei(m, o, h, FARBE.kupfer); });
  const e = s * 0.015;
  drei([s * xv + e, y0 + 0.12, z + r * 0.68], [s * xv + e, y0 + 0.12, z - r * 0.68], [s * xv + e, y1 - 0.2, z], FARBE.glas, b.G, { licht: false });
}
/** Der Aufzugserker in der Mitte der langen Seite. */
function aufzug(b, s) {
  const { F, G, lod } = b;
  const { sand, ziegel, tief, glas, kupfer } = FARBE;
  const [x, r, y] = [8.225, 1.72, 11.9];
  F.box((s * (x + 2.6)) / 2, 0, -TURM, x - 2.6, y, 2 * r, TON, { skip: s > 0 ? 'tbl' : 'tbr' });
  F.box((s * (x + 2.7)) / 2 + s * 0.05, y - 0.3, -TURM, x - 2.6, 0.31, 2 * r + 0.16, sand, { bottom: true });
  F.box((s * (x + 6)) / 2 + s * 0.05, 0.5, -TURM, x - 6, 0.14, 2 * r + 0.14, sand, { bottom: true });
  const v = x + 0.4;
  walm(b, s > 0 ? [2.4, v, -TURM - r - 0.4, -TURM + r + 0.4] : [-v, -2.4, -TURM - r - 0.4, -TURM + r + 0.4], y, 14.4, s > 0 ? [2.4, -TURM] : [-v + 2.1, -TURM], s > 0 ? [v - 2.1, -TURM] : [-2.4, -TURM], ziegel);
  // das kleine Fenster zum Hafen
  b.at(s * 7.15, 0, -TURM + r, 0, () => { F.box(0, 9.95, 0.02, 0.66, 0.8, 0.08, sand, VORN); F.rect(0, 10.07, 0.07, 0.42, 0.56, tief); });
  b.at(s * x, 0, -TURM, (s * Math.PI) / 2, () => {
    const n = lod ? 3 : 8;
    F.extrude([[-0.98, 0.64], [0.98, 0.64], [0.98, 3.75], [-0.98, 3.75]], 0, 0.12, sand, { holes: [arch(0, 1.3, 0.641, 2.7, n)] });
    F.extrude(arch(0, 1.29, 0.64, 2.69, n), 0, 0.014, tief, EBEN);
    leiste(b, 0, 3.75, 2.2, 0.16, 0.26, sand);
    F.box(0, 3.91, 0.03, 1.8, 2.3, 0.14, sand, VORN);
    G.rect(0, 4.1, 0.112, 1.1, 1.95, glas, { licht: false });
    leiste(b, 0, 6.21, 1.96, 0.14, 0.24, sand);
    F.extrude(flachbogen(0, 1.96, 6.35, 0.46, 0.44, n), 0, 0.2, sand, { caps: 'f', bottom: false });
    ladetuer(b, 0, 7.3, 1.85, 31);
    ladetuer(b, 0, 9.65, 1.85, 37);
    if (!lod) for (const p of [-1.42, 1.42]) for (const q of [4.7, 7.6, 10]) anker(b, p, q);
    // die Haube über der Seilrolle
    b.dach(() => F.box(0, y - 0.02, 0.5, 0.95, 0.62, 1.05, kupfer, { bottom: true }));
  });
}
function speicher(b) {
  const { F, lod } = b;
  const { sand, ziegel, luecke, rinne } = FARBE;
  const { r, t } = SP;
  // die Wände: ein Stück mit der Form des Giebels, oben bleibt überall Luft bis zu den Ziegeln
  const kante = RAND.map(([x, y]) => [x - 0.05, y - 0.06]);
  kante[0] = [r, 7.32];
  F.extrude([[-r, 0.05], [r, 0.05], ...kante, ...kante.map(([x, y]) => [-x, y]).reverse()], t, 0, TON);
  F.box(0, 0.5, (t + 0.03) / 2, 2 * r + 0.16, 0.14, -t + 0.17, sand, { bottom: true });
  // die drei Lagen des Daches, zwischen ihnen die dunklen Schlitze
  for (const s of [-1, 1]) {
    lage(b, s, [[8.52, 6.98], [6.9, 8.55], [5.2, 10.6]], 0.02, 0.2, t - 0.26, 0.26, ziegel);
    lage(b, s, [[5.66, 10.04], [3.62, 12.62]], 0.46, 0.2, t - 0.26, 0.26, ziegel);
    F.extrude(outward([[5.56, 10.14], [5.94, 10.36], [4.1, 12.7], [3.7, 12.6]].map(([x, y]) => [s * x, y])), t - 0.2, 0.2, luecke, { caps: 'fb', bottom: true });
    F.box(s * 4.2, 12.62, t / 2, 0.5, 0.42, -t + 0.4, luecke, { bottom: true });
    F.box(s * 8.6, 6.9, t / 2, 0.16, 0.16, -t + 0.5, rinne, { bottom: true });
    F.box(s * (r + 0.02), 6.5, t / 2, 0.16, 0.36, -t - 0.02, sand, { bottom: true });
    F.box(s * (r - 0.18), 6.48, 0.03, 0.62, 0.6, 0.12, sand, VORN);
    if (!lod) F.rod([s * (r + 0.1), 0.05, -0.42], [s * (r + 0.1), 6.5, -0.42], 0.07, rinne, { seg: 5 });
    for (const z of [-2.6, -5.2, -11, -13.6]) dachfenster(b, s, z);
    aufzug(b, s);
    b.at(s * r, 0, 0, (s * Math.PI) / 2, () => {
      for (const [i, u] of [2.2, 4.95, 11.25, 14].entries()) { for (const y of [1.75, 4.8]) fenster(b, s * u, y, i * 7 + y * 3 + s); anker(b, s * (u + (i === 1 ? -1.4 : 1.4)), 3.55); }
    });
  }
  walm(b, [-4.62, 4.62, t - 0.36, 0.36], 13.02, 17.6, [0, -2.9], [0, t + 2.9], ziegel);
  F.box(0, 12.62, 0.16, 8, 0.4, 0.24, luecke, { bottom: true });
  F.box(0, 12.36, 0.06, 7.86, 0.3, 0.16, sand, VORN);
  gaube(b);
  // die Giebelwand
  portal(b, -0.1);
  for (const s of [-1, 1]) for (const [x, y] of [[4.42, 1.75], [4.42, 4.8], [4.36, 7.95], [2.55, 10.45]]) fenster(b, s * x, y, s * x * 5 + y * 3);
  ladetuer(b, -0.02, 7.25, 2, 11);
  ladetuer(b, -0.02, 9.95, 2, 17);
  museum(b, 2.45, 3.72);
  for (const [x, y] of [[-2.3, 9.6], [2.25, 9.6], [-2.4, 6.9], [2.25, 6.9], [6.1, 7.3], [-6.1, 7.3], [-3, 3.3], [2.1, 3.1], [6.2, 3.55], [-6.2, 3.55]]) anker(b, x, y);
}

// ---- Links daneben: das weiße Haus und das Fachwerkhaus --------------------------------------------------------------------------------------------------
/** Weißes Sprossenfenster. bogen: oben ein flacher Bogen, quer: Zahl der Sprossen */
function sprossen(b, x, y, w, h, wo, bogen = 0, quer = 2) {
  const { F, G, lod } = b;
  const { weiss, glas } = FARBE;
  const n = lod ? 2 : 6;
  if (bogen) F.extrude(flachbogen(x, w, y, h, bogen, n), 0, 0.07, weiss, { caps: 'f', bottom: true }); else F.box(x, y, 0.02, w, h, 0.1, weiss, VORN);
  for (const s of [-1, 1]) G.rect(x + s * (w / 4 - 0.02), y + 0.1, 0.082, w / 2 - 0.13, h - 0.2 - bogen, glas, { licht: b.brennt(wo, y) });
  if (!lod) for (let i = 1; i <= quer; i++) F.rect(x, y + 0.07 + ((h - 0.2 - bogen) * i) / (quer + 1), 0.094, w - 0.16, 0.05, weiss);
}
const WEISS = { x0: -7.1, x1: -1.05, z: 0.9, t: -7.6, traufe: 6.2 };
function eckhaus(b) {
  const { F, lod } = b;
  const { kalk, sockel, gelb, alt, rinne, weiss } = FARBE;
  const { x0, x1, z, t, traufe } = WEISS;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, 0, (z + t) / 2, w, traufe, z - t, kalk, { skip: 'tb' });
  F.box(m, 0, (z + t) / 2, w + 0.1, 0.42, z - t + 0.1, sockel, { skip: 'b' });
  walm(b, [x0 - 0.12, x1 + 0.34, t - 0.3, z + 0.34], traufe + 0.06, 9.7, [m - 1.2, -3.35], [m + 0.2, -3.35], alt);
  F.box(m + 0.1, traufe - 0.02, z + 0.36, w + 0.4, 0.13, 0.12, rinne, { bottom: true });
  F.box(x1 + 0.36, traufe - 0.02, (z + t) / 2, 0.12, 0.13, z - t + 0.6, rinne, { bottom: true });
  F.box(m - 0.6, 9.1, -3.35, 1.1, 1.3, 0.7, FARBE.pech, { skip: 'b' });
  b.at(m, 0, z, 0, () => {
    for (const y of [3.18, 5.78]) {
      leiste(b, 0, y, w - 0.04, 0.1, 0.08, weiss);
      if (!lod) for (let i = 0; i < 20; i++) F.box((i - 9.5) * 0.3, y - 0.14, 0.02, 0.14, 0.15, 0.07, weiss, VORN);
    }
    for (const x of [-1.75, 0.1, 1.95]) for (const [y, h] of [[0.98, 1.86], [3.72, 1.7]]) { sprossen(b, x, y, 0.96, h, x * 3 + y, 0.18); leiste(b, x, y - 0.13, 1.1, 0.12, 0.14, gelb); }
  });
}
const FH = { m: -11.95, r: 4.75, z: 0.9, t: -7.6, stock: 3.3, traufe: 6.2, first: 10.8 };
function fachwerkhaus(b) {
  const { F, G } = b;
  const { putz, pech, balken, weiss, alt, bretter, glas, tuer, tief, schlot, rinne, schatten, stufe } = FARBE;
  const { m, r, z, t, stock, traufe, first } = FH;
  const zf = (z + t) / 2;
  const k = (first - traufe) / (z + 0.4 - zf); // Neigung des Daches
  const oben = first - k * (z - zf) - 0.12; // hier endet die Wand unter den Ziegeln
  b.at(m, 0, 0, 0, () => {
    F.box(0, 0, zf, 2 * r, stock, z - t, putz, { skip: 'tb' });
    F.box(0, 0, zf, 2 * r + 0.06, 0.56, z - t + 0.06, pech, { skip: 'b' });
    // das Obergeschoss: Wand in der Farbe der Balken, die Felder liegen darauf
    F.box(0, stock, zf, 2 * r, oben - stock, z - t, balken, { skip: 'tb' });
    for (const s of [-1, 1]) b.at(s * r, 0, 0, (s * Math.PI) / 2, () => F.extrude(outward([[-s * z, oben], [-s * t, oben], [-s * zf, first - 0.12]]), -0.02, 0, bretter, EBEN));
    for (const s of [-1, 1]) b.dach(() => F.quad(...(s > 0 ? [[-r - 0.2, traufe, z + 0.4], [r + 0.2, traufe, z + 0.4], [r + 0.2, first, zf], [-r - 0.2, first, zf]] : [[r + 0.2, traufe, t - 0.4], [-r - 0.2, traufe, t - 0.4], [-r - 0.2, first, zf], [r + 0.2, first, zf]]), alt), DACH);
    // unter dem Dach: die Untersicht an Traufe und Giebel, dazu die Windbretter
    for (const [z0, z1] of [[z - 0.03, z + 0.4], [t - 0.4, t + 0.03]]) F.quad([-r - 0.2, traufe - 0.05, z0], [r + 0.2, traufe - 0.05, z0], [r + 0.2, traufe - 0.05, z1], [-r - 0.2, traufe - 0.05, z1], schatten);
    for (const s of [-1, 1]) b.at(s * (r + 0.12), 0, 0, (s * Math.PI) / 2, () => {
      for (const q of [-1, 1]) {
        const [u, v] = [-s * (q > 0 ? z + 0.4 : t - 0.4), -s * zf];
        F.extrude(outward([[u, traufe - 0.24], [v, first - 0.24], [v, first + 0.05], [u, traufe + 0.05]]), -0.14, 0.1, rinne, { bottom: true });
      }
    });
    F.box(0, traufe - 0.06, z + 0.42, 2 * r + 0.3, 0.12, 0.12, rinne, { bottom: true });
    F.box(r - 1.35, first - 0.9, zf - 0.1, 0.95, 1.75, 0.8, schlot, { skip: 'b' });
    b.at(0, 0, z, 0, () => {
      leiste(b, 0, stock - 0.42, 2 * r, 0.24, 0.1, weiss);
      leiste(b, 0, stock - 0.06, 2 * r, 0.2, 0.16, weiss);
      leiste(b, 0, oben - 0.36, 2 * r, 0.2, 0.12, weiss);
      // unten drei Fenster, dazwischen die Haustür mit zwei Stufen
      for (const x of [-3.1, 1.3, 3.35]) sprossen(b, x, 1.02, 1, 1.78, x * 7);
      F.rect(-0.92, 0.34, 0.042, 1.3, 2.5, tief);
      F.rect(-1.02, 0.36, 0.055, 0.86, 2.1, tuer);
      G.rect(-1.02, 1.35, 0.068, 0.46, 0.8, glas, { licht: true });
      F.box(-0.92, 0, 0.3, 1.34, 0.34, 0.5, stufe, { skip: 'kb' });
      F.box(-0.92, 0, 0.66, 1.5, 0.17, 0.46, stufe, { skip: 'kb' });
      // oben vier Fenster und dazwischen die hellbraunen Felder in drei Reihen
      const f = (x0, x1, y0, y1) => F.rect((x0 + x1) / 2, y0, 0.014, x1 - x0, y1 - y0, putz);
      const W = [-3.05, -0.95, 1.15, 3.2];
      for (const [i, x] of W.entries()) {
        sprossen(b, x, 4.02, 1.06, 1.7, x * 5 + 3);
        f(x - 0.53, x + 0.53, 3.44, 3.88);
        const n = W[i + 1];
        if (n) for (const [y0, y1] of [[3.44, 3.88], [4.04, 4.74], [4.9, 5.62]]) f(x + 0.7, n - 0.7, y0, y1);
      }
      for (const s of [-1, 1]) {
        const [a, e] = s < 0 ? [-4.58, -3.75] : [3.9, 4.58];
        for (const [y0, y1] of [[3.44, 3.88], [4.04, 4.74], [4.9, 5.62]]) f(a, e, y0, y1);
        strebe(b, s < 0 ? -4.45 : 4.45, 3.4, s < 0 ? -3.95 : 4.05, 4.86, balken, 0.16);
      }
    });
    // die breite Gaube mit drei Fenstern
    const [g0, g1, y0, y1] = [-1.75, 1.75, 7.05, 8.9];
    const zg = zf + (first - y0) / k; // hier steht ihre Vorderwand auf dem Dach
    const zo = zf + (first - 9.95) / k;
    F.box(0, y0 - 0.1, (zg + zf) / 2, g1 - g0, y1 - y0 + 0.1, zg - zf, bretter, { skip: 'ktb' });
    b.at(0, 0, zg, 0, () => { for (const x of [-1.05, 0, 1.05]) sprossen(b, x, y0 + 0.12, 0.92, 1.5, x * 9 + 40, 0, 0); leiste(b, 0, y1 - 0.2, 3.5, 0.18, 0.1, weiss); });
    b.at(0, 0, 0, -Math.PI / 2, () => b.dach(() => F.extrude(outward([[zg + 0.4, y1 - 0.02], [zo - 0.25, 10], [zo - 0.25, 10.16], [zg + 0.4, y1 + 0.14]]), g0 - 0.2, g1 + 0.2, alt, { bottom: true }), DACH));
  });
}

// ---- Der alte Kran davor: grauer Ständer aus Eisen, Zahnräder und ein Ausleger aus Holz --------------------------------------------------------------------
function kran(b, x) {
  const { F, lod } = b;
  const { grau, holz, eisen } = FARBE;
  const z = 1.35;
  const seg = lod ? 5 : 8;
  F.box(x, 0, z, 1.1, 0.2, 1, grau, { skip: 'b' });
  F.cyl(x, 0.2, z, 0.26, 0.2, 1.5, grau, { seg });
  F.box(x, 1.66, z, 1.5, 0.22, 0.5, grau, { bottom: true });
  for (const s of [-1, 1]) F.box(x + s * 0.66, 0.2, z, 0.14, 1.46, 0.24, grau, { skip: 'tb' });
  // die beiden Räder der Winde
  for (const [u, y, r, v] of [[-0.95, 2.12, 0.62, 0.42], [0.72, 1.3, 0.34, 0.4]]) b.at(x + u, y, z + v, 0, () => {
    F.extrude(circle(r, lod ? 8 : 16), -0.06, 0.06, grau, { holes: lod ? [] : [circle(r * 0.78, 16)], bottom: true });
    if (!lod) { for (let i = 0; i < 3; i++) b.xf([0, 0, 0], [0, 0, (i * Math.PI) / 3], 1, () => F.box(0, -r * 0.8, 0, 0.07, r * 1.6, 0.06, grau, { bottom: true })); F.rod([0, 0, 0.09], [0, 0, 0.06 - v], 0.09, grau, { seg: 6, caps: true }); }
  });
  F.rod([x - 1.05, 2.12, z + 0.1], [x + 0.2, 2.12, z + 0.1], 0.13, grau, { seg: lod ? 4 : 7 });
  if (!lod) for (const u of [-0.6, 0.1]) F.box(x + u, 1.87, z + 0.1, 0.12, 0.3, 0.22, grau, { skip: 'b' }); // Lager der Trommel
  // Ausleger, Seile und Haken
  const [fuss, spitze] = [[x + 0.25, 0.7, z], [x + 4.1, 7.2, z]];
  F.rod(fuss, spitze, 0.17, holz, { seg: lod ? 4 : 7 });
  F.rod([x + 3.75, 6.6, z], [x + 4.3, 7.53, z], 0.23, grau, { seg: lod ? 4 : 7, caps: !lod });
  F.rod([x - 0.75, 2.6, z + 0.1], [x + 4.12, 7.45, z + 0.1], 0.03, eisen, { seg: 3 });
  F.rod([x + 4.36, 7.4, z], [x + 4.36, 4.2, z], 0.03, eisen, { seg: 3 });
  F.box(x + 4.36, 3.8, z, 0.2, 0.42, 0.16, eisen, { bottom: true });
}

export const hafenStade = klinker(bauwerk(43.4, 18.6, 21, b => {
  platzpflaster(b.F, -21.6, 21.6, 0, -19.4);
  b.xf([0, 0, 0], [0, 0, 0], S, () => {
    b.at(SP.x, 0, 0, 0, () => speicher(b));
    eckhaus(b);
    fachwerkhaus(b);
    kran(b, -5.7);
  });
}), TON);

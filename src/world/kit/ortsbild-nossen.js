// Nossen, das Rathaus am Markt, wie man es hinter dem Marktbrunnen sieht: vorn die Seite mit dem Portal und dem Uhrturm, links der abgeknickte Flügel,
// rechts die Straßenseite mit dem runden Giebel, an drei Ecken Erker mit Hauben aus Schiefer. Quellen, Fotos und was vereinfacht ist, stehen in plan/ORTE.md.
// Gerechnet wird in echten Metern, so groß steht es auch im Spiel. +z zeigt zum Platz, x = z = 0 ist die Ecke vorn rechts, das Haus liegt bei x < 0 und z < 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { grow, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { BRUCHSTEIN } from '../../curve.js';

const FARBE = {
  putz: mix(FASSADE.weiss, FASSADE.frost, 0.5), nische: mix(FASSADE.kiesel, FASSADE.zink, 0.4), stein: mix(mix(STEIN.rotsand, HOLZ.laerche, 0.5), LACK.weinrot, 0.12), bruch: mix(mix(STEIN.rotsand, HOLZ.dunkel, 0.45), STEIN.bruch, 0.25),
  zahn: mix(FASSADE.kiesel, FASSADE.muschel, 0.35), schiefer: mix(mix(DECKE.schiefer, P.ink, 0.42), P.marine, 0.2), haube: mix(mix(DECKE.schiefer, P.ink, 0.57), P.marine, 0.18), braun: mix(mix(LACK.weinrot, HOLZ.schwarz, 0.8), P.ink, 0.15),
  holz: HOLZ.weiss, glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), eisen: mix(P.darkMetal, P.ink, 0.6), kugel: mix(DECKE.zinn, DECKE.blech, 0.3), rohr: mix(DECKE.zinn, FASSADE.stahl, 0.4), blatt: mix(FASSADE.nebel, FASSADE.weiss, 0.5),
  apricot: mix(mix(PUTZ.bunt[1], LACK.ocker, 0.22), PUTZ.ocker[1], 0.3), ziegel: mix(DECKE.rot, DECKE.dunkelrot, 0.35), rinne: mix(FASSADE.kalk, FASSADE.kiesel, 0.4), rahmen: mix(FASSADE.schiefer, HOLZ.schwarz, 0.3), tafel: mix(mix(STEIN.rotsand, HOLZ.laerche, 0.4), LACK.weinrot, 0.22),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss, aus der offenen Karte -------------------------------------------------------------------------------------------------------
const K = [0, 0]; // die Ecke vorn rechts mit dem großen Erker
const B = [-18.7, 0]; // hier knickt die Front nach hinten
const W1 = [-31.53, -6.03]; // das Ende des Flügels
const R = [-1.27, -17.3]; // die Ecke hinten rechts, dort sitzt der dritte Erker
const HAUS = [K, B, W1, [-27.7, -15.4], [-24.9, -17.2], [-15.5, -17.45], R];
const [KNICK, STRASSE] = [-0.4394, 1.644]; // so sind der Flügel und die Straßenseite gedreht
const [FLUEGEL, SEITE] = [14.18, 17.35]; // ihre Längen
const [SOCKEL, GURT, TRAUFE, SIMS] = [2.05, 5.5, 8.35, 12.8];

/** Fenster mit rotem Gewände, weißen Sprossen in n Spalten und m Zeilen; w und h messen das Gewände außen. */
function fenster(b, x, y, w, h, n, m, z = 0) {
  const { F, G, lod } = b;
  const { stein, holz, glas } = FARBE;
  const r = 0.15;
  F.box(x, y, z + 0.04, w, h, 0.08, stein, { skip: 'k', bottom: true });
  F.rect(x, y + r, z + 0.09, w - 2 * r, h - 2 * r, holz);
  const [gw, gh, licht] = [w - 2 * r - 0.14, h - 2 * r - 0.14, b.brennt(x, y)];
  if (lod) { for (const s of [-1, 1]) G.rect(x + s * gw * 0.26, y + r + 0.07, z + 0.105, gw * 0.46, gh, glas, { licht }); return; }
  G.rect(x, y + r + 0.07, z + 0.1, gw, gh, glas, { licht });
  for (let i = 1; i < n; i++) F.rect(x + (i / n - 0.5) * gw, y + r + 0.07, z + 0.112, i * 2 === n ? 0.12 : 0.05, gh, holz);
  for (let i = 1; i < m; i++) F.rect(x, y + r + 0.05 + (i / m) * gh, z + 0.114, gw, i === m - 1 ? 0.08 : 0.045, holz);
}
/** Fenster im Erdgeschoss: in einer flachen Nische mit rundem Bogen, davor ein Korb aus Eisen. */
function erdfenster(b, x) {
  const { F, lod } = b;
  const { nische } = FARBE;
  F.extrude(flachbogen(x, 1.96, SOCKEL + 0.1, 2.78, 0.72, lod ? 5 : 10), 0, 0.012, nische, FLACH);
  fenster(b, x, SOCKEL + 0.12, 1.42, 2.05, 3, 4, 0.012);
  if (!lod) korb(b, x, 1.24);
}
/** Gitterkorb vor einem Fenster: unten bauchig. */
function korb(b, x, w) {
  const { F } = b;
  const { eisen } = FARBE;
  const [y0, y1, y2] = [SOCKEL + 0.3, SOCKEL + 0.75, SOCKEL + 1.75];
  for (let i = 0; i < 6; i++) {
    const u = x + (i / 5 - 0.5) * w;
    F.quad([u - 0.02, y0, 0.34], [u + 0.02, y0, 0.34], [u + 0.02, y1, 0.38], [u - 0.02, y1, 0.38], eisen);
    F.quad([u - 0.02, y1, 0.38], [u + 0.02, y1, 0.38], [u + 0.02, y2, 0.2], [u - 0.02, y2, 0.2], eisen);
  }
  for (const [y, z] of [[y0, 0.35], [y1, 0.39], [y2, 0.21]]) {
    F.rect(x, y - 0.02, z, w + 0.04, 0.045, eisen);
    for (const s of [-1, 1]) F.rod([x + s * w / 2, y, 0], [x + s * w / 2, y, z - 0.01], 0.02, eisen, { seg: 3 }); // hält ihn an der Wand
  }
}
/** Blumenkasten mit Geranien vor einem Fenster im ersten Stock. */
const blumen = (b, x, w, saat) => { if (!b.lod) b.flowerBox(x, GURT + 0.42, w, LACK.geranie, saat); };
/** Das rote Band über dem Erdgeschoss mit seinen hellen Zähnen darunter, x0 bis x1. */
function gurt(b, x0, x1) {
  const { F, lod } = b;
  const { stein, zahn } = FARBE;
  F.box((x0 + x1) / 2, GURT, 0.05, x1 - x0, 0.22, 0.26, stein, { skip: 'k', bottom: true });
  if (lod) return;
  const n = Math.round((x1 - x0) / 0.46);
  for (let i = 0; i < n; i++) F.box(x0 + ((i + 0.5) * (x1 - x0)) / n, GURT - 0.16, 0.05, 0.24, 0.16, 0.14, zahn, { skip: 'kt', bottom: true });
}
/** Traufe von x0 bis x1: der braune Kasten, darüber läuft der Schiefer flach aus. */
function traufe(b, x0, x1) {
  const { F } = b;
  const { braun, schiefer, rohr } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, TRAUFE - 0.34, 0.2, l, 0.16, 0.42, braun, { skip: 'kt', bottom: true });
  F.box(m, TRAUFE - 0.18, 0.28, l, 0.17, 0.58, braun, { skip: 'kt', bottom: true });
  F.box(m, TRAUFE - 0.06, 0.62, l + 0.02, 0.1, 0.12, rohr, { skip: 'k', bottom: true });
  b.dach(() => F.quad([x0, TRAUFE, 0.62], [x1, TRAUFE, 0.62], [x1, TRAUFE + 0.5, -0.04], [x0, TRAUFE + 0.5, -0.04], schiefer));
}
/** Gaube auf dem steilen Dach: x Mitte, y Unterkante des Fensters, z Vorderwand. */
function gaube(b, x, y, z, w, h) {
  const { F, G, lod } = b;
  const { haube, braun, holz, glas } = FARBE;
  const t = 0.9 + h * 0.5;
  F.box(x, y - 0.3, z - t / 2, w + 0.44, h + 0.36, t, haube, { skip: 'kbt' });
  F.rect(x, y, z + 0.015, w, h, holz);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.06, z + 0.03, w * 0.38, h - 0.12, glas, { licht: b.brennt(x, y) });
  if (!lod) F.rect(x, y + h * 0.52, z + 0.035, w - 0.08, 0.05, holz);
  F.box(x, y + h + 0.06, z - t / 2 + 0.16, w + 0.8, 0.15, t + 0.32, braun, { skip: 'kt', bottom: true });
  b.dach(() => F.frust(x, y + h + 0.21, z - t / 2 + 0.16, w + 0.94, t + 0.46, w * 0.35, t * 0.7, 0.36, haube, { skip: 'k', bottom: true }));
}
/** Spitze mit zwei Kugeln übereinander. */
function kugeln(b, y, z, h, r) {
  const { F, lod } = b;
  const { kugel } = FARBE;
  F.rod([0, y, z], [0, y + h, z], r * 0.36, kugel, { seg: 5, r1: r * 0.14, caps: 'end' });
  for (const [q, s] of lod ? [[0.62, 1.1]] : [[0.46, 1], [0.8, 0.85]]) F.ball(0, y + h * q, z, r * s, kugel, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
}
/** Schlanke Haube aus Schiefer wie ein Bienenkorb, acht Seiten, Achse bei z, von y0 bis y0 + h, größter Halbmesser r. */
function korbhaube(b, y0, z, h, r) {
  const { F, lod } = b;
  const { haube, kugel } = FARBE;
  const profil = [[0.94, 0], [1, 0.2], [0.98, 0.42], [0.86, 0.64], [0.62, 0.83], [0.36, 0.96], [0.3, 1]].filter((_, i) => !lod || i % 2 === 0);
  b.dach(() => F.lathe(0, y0, z, profil.map(([q, t]) => [q * r, t * h]), haube, { seg: 8, facet: true, a0: Math.PI / 8 }));
  F.cyl(0, y0 + h - 0.02, z, r * 0.4, r * 0.34, 0.16, kugel, { seg: 8, bottom: true });
}
/**
 * Ein Erker über der Ecke bei x = z = 0; +z zeigt von der Ecke weg. ring: sein Grundriss, vorn beginnend; o.fuss: wo die Schräge darunter endet,
 * o.seiten: [von, bis, Breite des Fensters] je Seite mit Fenster (Nummern im Ring), o.achse: Mitte der Haube.
 */
function erker(b, ring, o) {
  const { F } = b;
  const { putz, stein, zahn, braun, schiefer, rohr } = FARBE;
  const { fuss, seiten, achse, kasten = blumen } = o;
  const p = outward(ring);
  loft(F, [[p.map(([x, z]) => [x * fuss[2], fuss[1] + (z - fuss[1]) * fuss[2]]), fuss[0]], [p, GURT - 0.98]], putz, { top: false, bottom: true });
  loft(F, [[p, GURT - 0.98], [p, TRAUFE - 0.1]], putz, { top: false });
  loft(F, [[grow(p, 0.13), GURT], [grow(p, 0.13), GURT + 0.22]], stein, { bottom: true });
  if (!b.lod) loft(F, [[grow(p, 0.06), GURT - 0.14], [grow(p, 0.06), GURT + 0.01]], zahn, { top: false, bottom: true });
  loft(F, [[grow(p, 0.4), TRAUFE - 0.34], [grow(p, 0.4), TRAUFE - 0.17]], braun, { top: false, bottom: true });
  loft(F, [[grow(p, 0.56), TRAUFE - 0.18], [grow(p, 0.56), TRAUFE + 0.02]], braun, { top: false, bottom: true });
  loft(F, [[grow(p, 0.66), TRAUFE - 0.07], [grow(p, 0.66), TRAUFE + 0.05]], rohr, { top: false, bottom: true });
  // das Dach des Erkers schwingt sich zur Haube hinauf
  const klein = p.map(([x, z]) => { const l = Math.max(Math.abs(x), Math.abs(z - achse)); return [(x / l) * 0.52, achse + ((z - achse) / l) * 0.52]; });
  const zwischen = (t, e) => grow(p, e).map(([x, z], i) => { const q = grow(p, 0.66)[i]; return [x + (klein[i][0] - q[0]) * t, z + (klein[i][1] - q[1]) * t]; });
  b.dach(() => loft(F, [[grow(p, 0.7), TRAUFE + 0.04], [zwischen(0.36, 0.66), TRAUFE + 0.42], [zwischen(0.7, 0.66), TRAUFE + 0.92], [klein, TRAUFE + 1.75]], schiefer, { top: false, bottom: true }));
  b.at(0, 0, achse, 0, () => { korbhaube(b, TRAUFE + 1.3, 0, 3.75, 0.8); kugeln(b, TRAUFE + 5.1, 0, 1.3, 0.17); });
  for (const [i, j, w] of seiten) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
    b.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(az - bz, bx - ax), () => { fenster(b, 0, GURT + 0.2, w, 2.12, w > 1.2 ? 4 : 2, 4); if (w > 1.2) kasten(b, 0, w - 0.3, 3); });
  }
}
/** Das Portal: ein breiter runder Bogen aus rotem Sandstein, darin das Gitter, davor drei Stufen. */
function portal(b) {
  const { F, lod } = b;
  const { stein, bruch, eisen, tafel } = FARBE;
  const n = lod ? 7 : 14;
  const [aussen, innen] = [arch(0, 4.1, 0, 4.62, n), arch(0, 2.5, 0, 3.65, n)];
  F.extrude([...aussen.slice(1), aussen[0], innen[0], ...innen.slice(1).reverse()], 0.02, 0.5, stein, { caps: 'f' });
  for (const s of [-1, 1]) F.box(s * 1.72, 1.35, 0.3, 0.98, 1.75, 0.6, stein, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(s * 1.72, 0, 0.27, 0.9, 1.35, 0.5, bruch, { skip: 'kbt' });
  F.extrude(innen, 0.1, 0.14, DUNKEL, FLACH);
  for (let i = 0; i < (lod ? 0 : 9); i++) { const x = (i / 8 - 0.5) * 2.3; F.rect(x, 0.5, 0.2, 0.05, 1.9 + Math.sqrt(1.56 - x * x) * 0.94, eisen); }
  for (const y of [0.62, 1.5, 2.4]) F.rect(0, y, 0.21, 2.46, 0.07, eisen);
  for (const [i, t] of [0.95, 0.62, 0.3].entries()) F.box(0, i * 0.16, 0.14 + t / 2, 2.46 + (2 - i) * 0.1, 0.17, t, i % 2 ? tafel : stein, { skip: 'kb' });
}
/** Der Uhrturm aus Schiefer auf dem Dach. */
function uhrturm(b) {
  const { F, G, lod } = b;
  const { haube, schiefer, braun, holz, glas, blatt, eisen } = FARBE;
  b.at(-8.7, 0, -0.55, 0, () => {
    F.box(0, 8.75, -2.1, 4.1, 2.55, 4.2, haube, { skip: 'kbt' });
    F.box(0, 11.05, -2.05, 3.5, 2.95, 3.9, haube, { skip: 'kbt' });
    // das Fenster mit drei Flügeln unter seinem Gesims
    F.rect(0, 9.05, 0.02, 1.9, 1.2, holz);
    for (const s of [-1, 0, 1]) G.rect(s * 0.6, 9.13, 0.035, 0.46, 1.04, glas, { licht: b.brennt(0, 9) });
    if (!lod) F.rect(0, 9.62, 0.04, 1.8, 0.05, holz);
    F.box(0, 10.33, 0.1, 2.4, 0.2, 0.3, braun, { skip: 'k', bottom: true });
    b.dach(() => F.frust(0, 10.53, 0.1, 2.5, 0.36, 2.1, 0.06, 0.16, haube, { skip: 'k' }));
    // unter der Uhr ist das Gesims offen
    for (const s of [-1, 1]) {
      F.box(s * 1.48, 11.08, -1.4, 1.36, 0.34, 3.3, braun, { skip: 'k', bottom: true });
      b.dach(() => F.frust(s * 1.48, 11.42, -1.4, 1.4, 3.34, 0.5, 2.6, 0.2, haube, { skip: 'k' }));
    }
    // die Uhr: weißes Blatt, schwarze Striche und Zeiger
    const cy = 12.5;
    F.disc(0, cy, -0.08, 0.92, eisen, { seg: lod ? 10 : 24 });
    F.disc(0, cy, -0.065, 0.85, blatt, { seg: lod ? 10 : 24 });
    for (let i = 0; i < (lod ? 0 : 12); i++) b.xf([0, cy, -0.05], [0, 0, (-i * Math.PI) / 6], 1, () => F.rect(0, 0.6, 0, i % 3 ? 0.06 : 0.09, 0.16, eisen));
    for (const [w, l, d] of [[1.02, 0.5, 0.1], [-1.05, 0.66, 0.08]]) b.xf([0, cy, -0.045], [0, 0, w], 1, () => F.rect(0, -0.1, 0, d, l + 0.1, eisen));
    // das ausladende Gesims und das geschwungene Dach mit vier kleinen Spitzen
    b.at(0, 0, -2, 0, () => {
      F.box(0, 13.72, 0, 3.9, 0.2, 4.3, braun, { bottom: true });
      F.frust(0, 13.92, 0, 4.1, 4.5, 4.7, 5.1, 0.34, braun, { skip: 't', bottom: true });
      const q = [[2.42, 14.24], [1.72, 14.56], [1.18, 15.1], [0.62, 15.95]];
      b.dach(() => loft(F, q.map(([s, y]) => [[[-s, -s * 1.04], [s, -s * 1.04], [s, s * 1.04], [-s, s * 1.04]], y]), schiefer, { top: false, bottom: true }));
      for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
        const [x, z] = [sx * 1.72, sz * 1.8];
        b.dach(() => loft(F, [[0.5, 14.3], [0.3, 14.8], [0.05, 15.6]].map(([s, y]) => [[[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s]], y]), haube, { top: false }));
        F.ball(x, 15.68, z, 0.12, FARBE.kugel, { ws: 6, hs: 4 });
      }
      korbhaube(b, 15.1, 0, 3.7, 0.86);
      kugeln(b, 18.85, 0, 1.5, 0.18);
    });
  });
}
/** Alle Wände, der Sockel aus Bruchstein und das steile Dach mit dem flachen darüber. */
function huelle(b) {
  const { F } = b;
  const { putz, bruch, stein, schiefer, braun } = FARBE;
  const wand = [[-1.5, 0], ...HAUS.slice(1), [-0.1, -1.4]]; // vorn rechts ist die Ecke unten abgeschnitten
  loft(F, [[wand, SOCKEL - 0.1], [wand, TRAUFE + 0.3]], putz, { top: false });
  b.mauerwerk([bruch], () => loft(F, [[grow(wand, 0.09), 0], [grow(wand, 0.09), SOCKEL - 0.02]], bruch, { top: false }), BRUCHSTEIN);
  loft(F, [[grow(wand, 0.17), SOCKEL - 0.04], [grow(wand, 0.17), SOCKEL + 0.1]], stein, { bottom: true });
  const e = q => grow(HAUS, q);
  b.dach(() => loft(F, [[e(-0.04), TRAUFE + 0.5], [e(-0.62), TRAUFE + 1.35], [e(-2.2), SIMS]], schiefer, { top: false }));
  loft(F, [[e(-2.24), SIMS - 0.12], [e(-1.94), SIMS + 0.08], [e(-1.84), SIMS + 0.3]], braun, { top: false, bottom: true });
  // das obere Dach: flache Schrägen zu einem First, der am Knick abbiegt
  const o = e(-1.78);
  const y = SIMS + 0.3;
  const [p, q] = [[-9.2, 15.2, -8.8], [-21.6, 14.9, -9.2]];
  const ecke = o.map(([x, z]) => [x, y, z]);
  // welche Ecken zu welcher Schräge gehören, sagt ihr nächster Punkt am First
  const nah = c => (Math.hypot(c[0] - p[0], c[2] - p[2]) < Math.hypot(c[0] - q[0], c[2] - q[2]) ? p : q);
  b.dach(() => {
    for (const [i, a] of ecke.entries()) {
      const c = ecke[(i + 1) % ecke.length];
      const [na, nc] = [nah(a), nah(c)];
      for (const [u, v, w] of na === nc ? [[a, c, na]] : [[a, c, nc], [a, nc, na]]) {
        const oben = (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]);
        F.tri(u, ...(oben > 0 ? [v, w] : [w, v]), schiefer);
      }
    }
  });
}
/** Vorn: Portal, Fenster, Gauben, Schaukästen, Fallrohre. */
function vorn(b) {
  const { F, lod } = b;
  const { rohr, stein, holz, blatt, eisen, tafel } = FARBE;
  gurt(b, B[0] + 1.5, -1.9);
  traufe(b, B[0] + 1.7, -2.1);
  b.at(-15.65, 0, 0, 0, () => portal(b));
  for (const x of [-11.35, -8.8, -6.05, -2.75]) erdfenster(b, x);
  for (const [i, x] of [-14.3, -11.55, -8.8, -6.05, -3.3].entries()) { fenster(b, x, GURT + 0.2, 1.66, 2.12, 4, 4); blumen(b, x, 1.4, 11 + i); }
  for (const x of [-14.2, -11.75, -5.65, -3.2]) gaube(b, x, 9.2, -0.34, 0.84, 1.15);
  for (const x of [-12.6, -4.1]) gaube(b, x, 11.45, -1.3, 0.66, 0.72);
  uhrturm(b);
  // die Schaukästen auf dem Sockel, ohne lesbaren Text
  F.box(-9.05, 0.95, 0.15, 5.7, 1.02, 0.12, rohr, { skip: 'k', bottom: true });
  for (let i = 0; i < 6; i++) F.rect(-9.05 + (i - 2.5) * 0.93, 1.03, 0.22, 0.84, 0.86, i % 2 ? holz : blatt);
  if (!lod) {
    for (const x of [-12.7, -10.1, -7.4, -3.4]) F.extrude(arch(x, 0.95, 0.1, 0.62, 8), 0.1, 0.11, DUNKEL, FLACH);
    for (const x of [-13.05, -4.66]) { F.rod([x, 0.1, 0.24], [x, TRAUFE - 0.75, 0.24], 0.06, rohr, { seg: 5 }); F.rod([x, TRAUFE - 0.75, 0.24], [x, TRAUFE - 0.1, 0.58], 0.06, rohr, { seg: 5 }); }
    for (const x of [-12.5, -5.4]) F.box(x, 3, 0.03, 0.2, 0.2, 0.05, stein, { skip: 'k', bottom: true });
  }
  // an der Ecke der Gedenkstein mit einem Bildnis und einer Tafel aus Bronze
  b.at(-0.8, 0, -0.7, 0.79, () => {
    F.box(0, SOCKEL, 0.12, 1.5, 1.92, 0.34, tafel, { skip: 'kb' });
    F.rect(0, SOCKEL + 0.32, 0.305, 0.86, 0.56, eisen);
    F.disc(0, SOCKEL + 1.36, 0.305, 0.27, eisen, { seg: lod ? 6 : 12 });
  });
}
/** Links der Flügel mit seinen schmalen Fenstern. */
function fluegel(b) {
  const { F, lod } = b;
  b.at(B[0], 0, B[1], KNICK, () => {
    gurt(b, -FLUEGEL - 0.05, -1.4);
    traufe(b, -FLUEGEL - 0.45, -1.6);
    for (const x of [2.75, 4.65, 6.55, 8.45, 10.35, 12.25]) {
      fenster(b, -x, GURT + 0.2, 1.02, 2.12, 2, 4);
      fenster(b, -x, SOCKEL + 0.12, 1, 1.9, 2, 4);
      if (!lod) { korb(b, -x, 0.86); F.rect(-x, 0.5, 0.1, 0.5, 0.7, DUNKEL); }
    }
    for (const x of [3.4, 6.7, 10]) gaube(b, -x, 9.2, -0.34, 0.84, 1.15);
    for (const x of [5, 9.4]) gaube(b, -x, 11.45, -1.3, 0.66, 0.72);
  });
}
/** Rechts die Straßenseite: vier Fenster unten, drei oben, daneben der weiße Giebel mit seinem flachen Bogen. */
function strassenseite(b) {
  const { F, lod } = b;
  const { putz, haube, braun, rohr } = FARBE;
  b.at(K[0], 0, K[1], STRASSE, () => {
    gurt(b, 1.9, SEITE - 1.9);
    traufe(b, 2.1, 10.2);
    for (const x of [3.3, 6.5, 9.7, 12.9]) erdfenster(b, x);
    for (const [i, x] of [3.55, 6.6, 9.65].entries()) { fenster(b, x, GURT + 0.2, 1.7, 2.12, 4, 4); blumen(b, x, 1.4, 21 + i); }
    for (const x of [3.3, 5.75, 8.2]) gaube(b, x, 9.2, -0.34, 0.9, 1.2);
    for (const x of [3.6, 6.2, 8.8, 11.4]) gaube(b, x, 11.45, -1.3, 0.7, 0.75);
    const n = lod ? 7 : 16;
    const bogen = (w, u, h) => flachbogen(12.05, w, u, h, 1.95, n);
    F.extrude(bogen(6, TRAUFE - 0.4, 2.35), -1.6, 0.03, putz, { caps: 'f' });
    const oben = bogen(6, TRAUFE - 0.4, 2.35).slice(1);
    b.dach(() => F.extrude([...oben, ...bogen(6.36, TRAUFE - 0.4, 2.56).slice(1).reverse()], -1.9, 0.2, haube, { bottom: true }));
    F.extrude([...bogen(5.84, TRAUFE - 0.4, 2.25).slice(1), ...oben.slice().reverse()], 0.02, 0.12, braun, { caps: 'f' });
    if (!lod) {
      for (const x of [4.9, 8.1, 11.3]) F.extrude(arch(x, 0.95, 0.1, 0.62, 8), 0.1, 0.11, DUNKEL, FLACH);
      F.rod([8.15, 0.1, 0.24], [8.15, TRAUFE - 0.75, 0.24], 0.06, rohr, { seg: 5 });
      F.rod([8.15, TRAUFE - 0.75, 0.24], [8.15, TRAUFE - 0.1, 0.58], 0.06, rohr, { seg: 5 });
    }
  });
}
/** Hinten: die drei hohen Fenster des Saals neben dem Erker, sonst glatte Wand. */
function hinten(b) {
  const l = 14.23;
  b.at((R[0] - 15.5) / 2, 0, -17.375, Math.PI - 0.0105, () => {
    gurt(b, -l / 2 + 1.9, l / 2);
    traufe(b, -l / 2 + 2.1, l / 2 + 0.6);
    for (const x of [-2.3, 0.4, 3.1]) fenster(b, x, GURT + 0.2, 1.7, 2.45, 3, 5);
    for (const x of [-3.9, -0.9, 2.1, 4.9]) erdfenster(b, x);
    for (const x of [-3.2, 0.3, 3.8]) gaube(b, x, 11.45, -1.3, 0.7, 0.75);
  });
  for (const [a, c] of [[HAUS[2], HAUS[3]], [HAUS[3], HAUS[4]], [HAUS[4], HAUS[5]]]) {
    const w = Math.hypot(a[0] - c[0], a[1] - c[1]);
    b.at((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, Math.atan2(a[1] - c[1], c[0] - a[0]), () => traufe(b, -w / 2 - 0.2, w / 2 + 0.2));
  }
}
/** Das apricotfarbene Haus, das links an den Flügel stößt. */
function nachbar(b) {
  const { F, G, lod } = b;
  const { apricot, ziegel, rinne, rahmen, glas, holz, braun } = FARBE;
  const [w, t, h, f] = [10.6, 7.6, 6.1, 9.4];
  b.at(W1[0], 0, W1[1], KNICK, () => b.at(-w / 2 - 0.02, 0, -0.35, 0, () => {
    F.box(0, 0, -t / 2, w, h, t, apricot, { skip: 'bt' });
    b.at(-w / 2, 0, 0, -Math.PI / 2, () => F.poly([[-t, h, 0.001], [0, h, 0.001], [-t / 2, f - 0.12, 0.001]], apricot));
    const k = (f - h) / (t / 2);
    b.dach(() => {
      F.quad([-w / 2 - 0.2, h - 0.4 * k + 0.1, 0.4], [w / 2, h - 0.4 * k + 0.1, 0.4], [w / 2, f + 0.1, -t / 2], [-w / 2 - 0.2, f + 0.1, -t / 2], ziegel);
      F.quad([w / 2, h - 0.4 * k + 0.1, -t - 0.4], [-w / 2 - 0.2, h - 0.4 * k + 0.1, -t - 0.4], [-w / 2 - 0.2, f + 0.1, -t / 2], [w / 2, f + 0.1, -t / 2], ziegel);
    });
    b.at(-w / 2 - 0.2, 0, 0, -Math.PI / 2, () => F.extrude(outward([[-t - 0.4, h - 0.4 * k - 0.12], [-t / 2, f - 0.12], [0.4, h - 0.4 * k - 0.12], [0.4, h - 0.4 * k + 0.09], [-t / 2, f + 0.09], [-t - 0.4, h - 0.4 * k + 0.09]]), -0.2, 0, rinne, { bottom: true }));
    F.box(0, h - 0.42, 0.18, w, 0.24, 0.4, rinne, { skip: 'kt', bottom: true });
    const loch = (x, y, ww, hh) => {
      F.rect(x, y, 0.012, ww + 0.16, hh + 0.16, rahmen);
      G.rect(x, y + 0.08, 0.024, ww, hh, glas, { licht: b.brennt(x, y) });
      if (!lod) { F.rect(x, y + 0.08, 0.036, 0.06, hh, holz); F.rect(x, y + 0.06 + hh * 0.68, 0.038, ww, 0.05, holz); }
    };
    for (const x of [-4.1, -2.3, -0.5, 1.4, 3.4]) loch(x, 3.6, 0.8, 1.3);
    for (const x of [-4.1, -2.4]) loch(x, 1.1, 0.7, 1.2);
    loch(2.7, 1.05, 1.5, 1.4);
    F.extrude(arch(-0.5, 1.1, 0, 2.55, lod ? 4 : 8), 0.01, 0.05, rinne, { caps: 'f' });
    F.rect(-0.5, 0, 0.06, 0.82, 2, rahmen);
    // drei rote Gauben
    for (const [x, ww] of [[-2.2, 0.8], [0.8, 1.5], [3.6, 0.8]]) {
      F.box(x, h + 0.5, -1.7, ww + 0.36, 1.5, 1.9, braun, { skip: 'kbt' });
      F.rect(x, h + 0.75, -0.735, ww, 1.05, holz);
      for (const s of [-1, 1]) G.rect(x + s * ww * 0.24, h + 0.82, -0.72, ww * 0.4, 0.9, glas, { licht: b.brennt(x, 7) });
      b.dach(() => F.extrude([[x - ww / 2 - 0.36, h + 2], [x + ww / 2 + 0.36, h + 2], [x, h + 2.42]], -2.7, -0.55, ziegel, { bottom: true }));
    }
  }));
}
/** Der Grundriss der beiden Erker, die schräg auf ihrer Ecke sitzen: h halbe Breite, v so weit steht er vor. */
const schraeg = (h, v, t) => [[-h, v], [h, v], [h, v - t], [-h, v - t]];
export const rathausNossen = bauwerk(44.4, 18.4, 20.5, b => b.at(20.5, 0, 0, 0, () => {
  huelle(b);
  vorn(b);
  fluegel(b);
  strassenseite(b);
  hinten(b);
  nachbar(b);
  b.at(K[0], 0, K[1], 0.822, () => erker(b, schraeg(1.35, 0.35, 2.1), { fuss: [3.95, -1, 0.1], seiten: [[0, 1, 1.5], [3, 0, 0.98], [1, 2, 0.98]], achse: -0.72 }));
  b.at(R[0], 0, R[1], 2.386, () => erker(b, schraeg(1.35, 0.35, 2.1), { fuss: [3.6, -0.02, 0.05], seiten: [[0, 1, 1.5], [3, 0, 0.98], [1, 2, 0.98]], achse: -0.72 }));
  b.at(B[0], 0, B[1], KNICK / 2, () => erker(b, [[-1.2, 0.55], [1.2, 0.55], [1.85, -0.35], [1.4, -1.2], [-1.4, -1.2], [-1.85, -0.35]], { fuss: [3.75, -0.12, 0.12], seiten: [[0, 1, 1.5], [5, 0, 0.72]], achse: -0.6 }));
}));

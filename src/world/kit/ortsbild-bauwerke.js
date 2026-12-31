// Echte Bauwerke für Brunnenplätze, die vorher nur Häuserzeilen zeigten (Wunsch des Eigentümers, 22.12.2026: „Jede Stadt
// sollte markante Orte bekommen“). Quellen und Fotos stehen in plan/ORTE.md. Kleine Denkmäler sind größer als in echt,
// damit man sie aus dem Auto erkennt. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die
// Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { ShapeUtils, Vector2 } from 'three';
import { rng } from './citycore.js';
import { PAL as P } from './palette.js';
import { bauwerk } from './ortsbild-bau.js';
import { tube } from './mensch.js';
import { chamfer, loft, prism } from './wahrzeichen-formen.js';
import { NADEL } from '../../curve.js';

const TAU = Math.PI * 2;
const SCHIEFER = 0x44464c; // fast schwarze Ziegel, im Schatten noch als Dach zu lesen

/**
 * Bretterwand als ein Körper aus Streifen, die abwechselnd etwas heller und dunkler sind (keine Leisten davor, die von
 * weitem flimmern würden). umriss(x): Höhe der Oberkante bei x, unten y0. Schaut nach +z.
 */
function bretter(F, x0, x1, y0, umriss, z, n, farbe) {
  for (let i = 0; i < n; i++) {
    const a = x0 + (i * (x1 - x0)) / n;
    const b = x0 + ((i + 1) * (x1 - x0)) / n;
    F.poly([[a, y0, z], [b, y0, z], [b, umriss(b), z], [a, umriss(a), z]], farbe, { k: i % 2 ? 0.92 : 1.03 });
  }
}

/** Helles Brett unter dem Rand eines Satteldachs, Maße wie bei Bau.gable (x Mitte, y Traufe, halb halbe Breite), von z0 bis z1. */
function ortbrett(F, x, y, halb, hoch, oe, breit, z0, z1, farbe) {
  const unten = y - (oe * hoch) / halb - 0.17;
  const oben = y + hoch - 0.19;
  const r = halb + oe;
  const q = r - (breit * halb) / hoch; // unten waagerecht abgeschnitten
  F.extrude([[x - r, unten], [x, oben], [x + r, unten], [x + q, unten], [x, oben - breit], [x - q, unten]], z0, z1, farbe);
}

// Bispingen, das verrückte Haus: Ein ganzes Holzhaus steht auf dem First, um beide Achsen geneigt. Unter der Bodenplatte,
// die jetzt oben liegt, hängen Gartenbank, Schlauch und Palme. Gebaut ist es aufrecht und dann umgedreht.
export const verruecktesHaus = bauwerk(20, 14, 14.1, b => {
  const { F, G, lod } = b;
  const laerche = 0xc88b55;
  const brett = 0xd6a06a;
  const w = 14.6;
  const d = 9.4;
  const wand = 4.5; // Erdgeschoss
  const knie = wand + 1.5; // Traufe
  const first = 5.6;
  const spitze = knie + first;
  const steil = first / (d / 2);
  b.xf([1.3, 12.55, -6.6], [-0.05, 0, Math.PI - 0.07], 1, () => {
    // Bodenplatte mit weißer Blende und dunkler Unterseite
    F.box(0, -0.62, 0, w + 2, 0.17, d + 2, P.darkMetal);
    F.box(0, -0.45, 0, w + 2.2, 0.5, d + 2.2, P.chalk);
    // Erdgeschoss aus liegenden Brettern, darüber der Kniestock
    const lagen = lod ? 1 : 8;
    for (let i = 0; i < lagen; i++) F.box(0, (i * wand) / lagen, 0, w, wand / lagen, d, laerche, { k: i % 2 ? 0.93 : 1.03, skip: i ? 'tb' : 't' });
    F.box(0, wand, 0, w + 0.24, knie - wand, d + 0.24, laerche);
    b.gable(0, knie, 0, w + 0.24, d + 0.24, first, SCHIEFER, { axis: 'x', og: 0.55, giebel: laerche });
    for (const s of [-1, 1]) b.at(0, 0, 0, s * Math.PI / 2, () => ortbrett(F, 0, knie, d / 2 + 0.12, first, 0.4, 0.75, w / 2 + 0.5, w / 2 + 0.76, brett));
    // Zwerchhaus, dessen Giebel bis zum Boden reicht
    const zx = -2.6;
    const zw = 5.4;
    const vorn = d / 2 + 1.35;
    const traufe = spitze - (zw / 2) * steil;
    F.box(zx, 0, vorn / 2, zw, traufe, vorn, laerche, { skip: 'f' });
    b.gable(zx, traufe, vorn / 2 - 0.1, zw, vorn - 0.2, spitze - traufe, SCHIEFER, { axis: 'z', og: 0.5 });
    ortbrett(F, zx, traufe, zw / 2, spitze - traufe, 0.4, 0.7, vorn + 0.12, vorn + 0.4, brett);
    bretter(F, zx - zw / 2, zx + zw / 2, 0, x => traufe + (zw / 2 - Math.abs(x - zx)) * steil, vorn, lod ? 2 : 12, laerche);
    b.at(0, 0, vorn, 0, () => {
      b.win(zx, 0.7, 2.5, 3.3, { cross: 1 });
      b.win(zx, 5.5, 1.9, 1.9, { cross: 1 });
    });
    // Gauben
    for (const [x, gw] of [[2.7, 2.1], [-6.1, 1.5]]) {
      const gz = d / 2 - 0.5;
      F.box(x, knie + 0.2, gz / 2 + 0.6, gw, 1.7, gz - 1.2, laerche);
      b.gable(x, knie + 1.9, gz / 2 + 0.6, gw, gz - 1.2, gw * 0.62, SCHIEFER, { axis: 'z', og: 0.24, oe: 0.3, giebel: laerche });
      ortbrett(F, x, knie + 1.9, gw / 2, gw * 0.62, 0.3, 0.3, gz + 0.1, gz + 0.3, brett);
      b.at(0, 0, gz, 0, () => b.win(x, knie + 0.88, gw * 0.46, 0.88, { cross: 0 })); // (die Bank über den Schindeln)
    }
    b.at(0, 0, d / 2, 0, () => {
      for (const x of [1.4, 4.4]) b.win(x, 1.2, 1.25, 1.9, { cross: 1 });
      b.win(-6.3, 1.2, 0.95, 1.9, { cross: 0 });
    });
    for (const s of [-1, 1]) b.at(s * w / 2, 0, 0, s * Math.PI / 2, () => {
      for (const x of [-2.4, 1.9]) b.win(x, 1.1, 1.2, 2, { cross: 1 });
    });
    if (lod) return;
    // Was im Garten steht, hängt jetzt kopfüber: Bank mit Tisch, Schlauch und Palme im Kübel
    b.at(4.6, 0.05, d / 2 + 0.55, 0.05, () => {
      F.box(0, 0.86, 0, 2.1, 0.09, 0.62, P.wood);
      for (const z of [-0.62, 0.62]) F.box(0, 0.5, z, 2.1, 0.08, 0.28, P.wood);
      for (const x of [-0.75, 0.75]) {
        F.box(x, 0, 0, 0.12, 0.88, 0.12, P.timber);
        F.box(x, 0.4, 0, 0.12, 0.1, 1.5, P.timber);
      }
    });
    b.organisch(() => b.xf([0, 2.9, d / 2 + 0.13], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.36, 0.11, P.crown[2], { seg: 12, tube: 5 })), true);
    b.at(-6.3, 0.05, d / 2 + 0.6, 0, () => {
      F.cyl(0, 0, 0, 0.26, 0.36, 0.55, P.roof[0], { seg: 10 });
      F.cyl(0, 0.55, 0, 0.09, 0.07, 1.1, P.trunk, { seg: 6 });
      for (let i = 0; i < 7; i++) b.at(0, 1.6, 0, (i * TAU) / 7, () => {
        b.organisch(() => F.extrude([[0, -0.05], [0.5, 0.22], [1.05, -0.35], [0.52, 0.38], [0, 0.1]], -0.07, 0.07, P.crown[i % 2]), NADEL);
      });
    });
  });
  // Bühne mit Treppe vor der Haustür, die steht richtig herum
  G.box(-6.95, 3.9, -6.5, 0.1, 2.2, 1.15, P.glassDark);
  F.box(-8.2, 3.6, -6.2, 2.7, 0.22, 3.4, P.steel);
  for (const x of [-9.4, -7]) for (const z of [-7.7, -4.7]) F.box(x, 0, z, 0.16, 3.6, 0.16, P.steel);
  F.box(-9.5, 3.82, -6.2, 0.08, 1, 3.4, P.chalk);
  F.box(-8.2, 3.82, -7.86, 2.6, 1, 0.08, P.chalk);
  const stufen = lod ? 4 : 11;
  for (let i = 0; i < stufen; i++) F.box(-8.2, 3.6 * (1 - (i + 1) / (stufen + 1)), -4.5 + (i + 0.5) * 3.9 / stufen, 1.6, 0.14, 3.9 / stufen + 0.06, P.steel);
  for (const s of [-1, 1]) {
    F.rod([-8.2 + s * 0.8, 3.6, -4.5], [-8.2 + s * 0.8, 0, -0.5], 0.11, P.steel, { caps: true });
    F.rod([-8.2 + s * 0.8, 4.6, -4.5], [-8.2 + s * 0.8, 1, -0.6], 0.06, P.steel, { caps: true });
    F.box(-8.2 + s * 0.8, 0, -0.6, 0.12, 1, 0.12, P.steel);
    F.box(-8.2 + s * 0.8, 3.7, -4.55, 0.12, 1, 0.12, P.steel);
  }
  // helles Kiesbett
  F.box(1.6, 0, -6.4, 15.2, 0.16, 9, P.chalk);
});

// Stavanger, Sverd i fjell: drei Wikingerschwerter aus Bronze, tief in den glatten Fels gestoßen. Das größte steht für Harald
// Schönhaar, die beiden kleineren für die besiegten Könige. Jeder Griff ist einem anderen Fund nachgebildet.
const FELS = 0xaaa59a;
const BRONZE = 0x694c2a; // in der Sonne braun bis goldbraun, im Gegenlicht fast schwarz
const BRONZE_HELL = 0x8a693a;

/** Schwert, Spitze unten im Fels: h über dem Boden, Breite der Klinge, Art des Knaufs (Zahl der Lappen, 0: Dreieck). */
function schwert(b, h, breit, lappen) {
  const { F, lod } = b;
  const u = h / 14;
  const parier = h * 0.68;
  const r = breit / 2;
  const t = breit * 0.17;
  // Klinge mit Hohlkehle: zwischen den beiden Schneiden liegt die Kehle tiefer. Nach unten wird sie schmaler
  const kehle = lod ? [[-r * 0.4, t], [r * 0.4, t]] : [[-r * 0.5, t], [-r * 0.32, t], [-r * 0.24, t * 0.4], [r * 0.24, t * 0.4], [r * 0.32, t], [r * 0.5, t]];
  const quer = k => [[-r * k, 0], ...kehle.map(([x, z]) => [x * k, z]), [r * k, 0], ...kehle.map(([x, z]) => [-x * k, -z])];
  loft(F, [[quer(0.72), -0.6], [quer(1), parier]], BRONZE, { bottom: true, g: [0.86, 1.1] });
  // Parierstange, gewickelter Griff, obere Stange und Knauf
  F.rbox(0, parier, 0, breit * 2.6, 0.56 * u, breit * 0.62, 0.28 * u, BRONZE_HELL, { bottom: true });
  const g0 = parier + 0.55 * u;
  const g1 = h - 1.75 * u;
  F.lathe(0, g0, 0, [[r * 0.5, 0], [r * 0.6, (g1 - g0) / 2], [r * 0.48, g1 - g0]], BRONZE, { sz: 0.7, seg: lod ? 6 : 10 });
  if (!lod) for (let i = 1; i < 6; i++) F.lathe(0, g0 + (i * (g1 - g0)) / 6 - 0.07 * u, 0, [[r * 0.58, 0], [r * 0.68, 0.07 * u], [r * 0.58, 0.14 * u]], BRONZE_HELL, { sz: 0.74, seg: 10, bottom: true });
  F.rbox(0, g1, 0, breit * 2, 0.45 * u, breit * 0.6, 0.22 * u, BRONZE_HELL, { bottom: true });
  const y = g1 + 0.44 * u;
  if (!lappen) F.extrude([[-r * 1.8, y], [r * 1.8, y], [r * 1.6, y + 0.35 * u], [0, h], [-r * 1.6, y + 0.35 * u]], -breit * 0.26, breit * 0.26, BRONZE);
  else for (let i = 0; i < lappen; i++) {
    const v = i - (lappen - 1) / 2;
    const viele = lappen > 3;
    const hoch = (h - y) * (1 - Math.abs(v) * (viele ? 0.19 : 0.3));
    F.ball(v * breit * (viele ? 0.36 : 0.56), y, 0, hoch, BRONZE, { sx: (breit * (viele ? 0.25 : 0.38)) / hoch, sz: (breit * 0.3) / hoch, lat: [0, Math.PI / 2], ws: lod ? 6 : 10, hs: lod ? 3 : 5 });
  }
}

export const schwerterImFels = bauwerk(18, 13, 15.2, b => {
  const { F, lod } = b;
  // rund geschliffener Fels am Fjord, aus flachen Kuppen
  for (const [x, z, r, h, k] of [[0.6, -6.6, 6.2, 2.5, 1], [-5, -6.2, 4, 1.7, 0.93], [5.4, -6.4, 3.6, 1.5, 0.96], [-1.6, -3.6, 3.3, 1.1, 1.05], [3.2, -3.4, 2.8, 0.8, 0.9]]) {
    F.ball(x, 0, z, r, FELS, { sy: h / r, sz: 0.96, lat: [0, Math.PI / 2], ws: lod ? 8 : 13, hs: lod ? 2 : 4, facet: true, a0: x, k });
  }
  b.at(3.4, 1.4, -6.6, -0.12, () => schwert(b, 13.7, 2, 3));
  b.at(-1.7, 1.7, -7.4, 0.1, () => schwert(b, 10.6, 1.6, 5));
  b.at(-6, 1, -6, 0.22, () => schwert(b, 9.8, 1.55, 0));
});

// Słubice, Wikipedia-Denkmal: Vier Figuren stehen im Kreis, blicken nach oben und halten die Weltkugel aus Puzzleteilen hoch.
// Oben fehlen ein paar Teile, denn die Enzyklopädie wird nie fertig. Der Sockel in Kreuzform sieht aus wie Stapel aus Papier.
// In echt ist es 2,5 m hoch, hier rund viermal so groß.
const MESSING = 0x8c6a3c;
const MESSING_DUNKEL = 0x4f3b26;

/** Figur auf (0, 0, 0), Blick nach +z und nach oben, die Hände über dem Kopf nach vorn gestreckt. h: Höhe bis zum Scheitel. */
function traeger(b, h, frau) {
  const { F, lod } = b;
  const haut = 0x71532f;
  const p = pts => pts.map(q => q.map(v => v * h));
  const r = list => list.map(q => (typeof q === 'number' ? q * h : q.map(v => v * h)));
  const o = { seg: lod ? 5 : 8 };
  b.organisch(() => {
    for (const s of [-1, 1]) {
      tube(F, p([[s * 0.13, 0, 0], [s * 0.12, 0.13, -0.01], [s * 0.11, 0.27, 0.025], [s * 0.078, 0.47, 0], [s * 0.05, 0.58, 0]]), r([0.042, 0.056, 0.055, 0.082, 0.05]), haut, o);
      F.ball(s * 0.14 * h, 0.02 * h, 0.045 * h, 0.055 * h, haut, { sy: 0.7, sz: 1.6, ws: 6, hs: 4 });
      tube(F, p([[s * 0.145, 0.8, 0], [s * 0.215, 0.95, 0.06], [s * 0.15, 1.14, 0.15]]), r([0.062, 0.048, 0.036]), haut, { ...o, capA: true, capB: true });
    }
    tube(F, p([[0, 0.43, 0], [0, 0.5, 0], [0, 0.64, 0.012], [0, 0.77, 0.01], [0, 0.85, 0]]), r([[0.11, 0.08], [frau ? 0.165 : 0.15, 0.1], [frau ? 0.11 : 0.125, 0.08], [0.165, 0.098], [0.07, 0.06]]), haut, { ...o, side: [1, 0, 0], capA: 'flach' });
    tube(F, p([[0, 0.83, 0], [0, 0.9, -0.005]]), r([0.052, 0.046]), haut, o);
    // Kopf im Nacken, das Haar fällt nach hinten
    F.ball(0, 0.945 * h, -0.005 * h, 0.07 * h, haut, { sy: 1.15, ws: lod ? 7 : 10, hs: lod ? 5 : 7 });
    F.ball(0, (frau ? 0.925 : 0.95) * h, -0.045 * h, (frau ? 0.074 : 0.066) * h, MESSING_DUNKEL, { sy: frau ? 1.35 : 1.05, ws: 8, hs: 5 });
  });
}

/** Weltkugel aus Puzzleteilen um (0, 0, 0): dunkle Fugen mit runden Nasen, oben fehlen drei Teile. */
function puzzlekugel(b, r) {
  const { F, lod } = b;
  const reihen = [-1.12, -0.6, -0.08, 0.42, 0.88, 1.24]; // Breitengrade der Fugen (rad)
  const voll = reihen[4];
  const n = 8;
  F.ball(0, 0, 0, r, MESSING, { lat: [-Math.PI / 2, voll], ws: lod ? 16 : 24, hs: lod ? 7 : 11, top: false });
  // Blick in die Kugel: ein dunkler Boden knapp unter dem Rand
  F.disc(0, r * Math.sin(voll) - 0.12, 0, r * Math.cos(voll) + 0.04, MESSING_DUNKEL, { up: true, seg: lod ? 16 : 24 });
  const auf = (la, lo, k = 1) => [Math.cos(la) * Math.sin(lo) * r * k, Math.sin(la) * r * k, Math.cos(la) * Math.cos(lo) * r * k];
  // die oberste Reihe: fünf von acht Teilen, von außen und von innen zu sehen
  const rand = [voll, (voll + reihen[5]) / 2, reihen[5]].map(la => [Math.cos(la) * r, Math.sin(la) * r]);
  for (const [von, bis] of [[0, 3], [5, 7]]) {
    const [a0, a1] = [(von * TAU) / n, (bis * TAU) / n];
    const seg = (bis - von) * (lod ? 1 : 3);
    F.lathe(0, 0, 0, rand, MESSING, { a0, a1, seg, top: false });
    F.lathe(0, 0, 0, rand.map(([x, y]) => [x * 0.94, y * 0.985]), MESSING_DUNKEL, { a0: a1, a1: a0, seg, top: false, facet: true });
  }
  if (lod) return;
  const fuge = (von, bis, teile) => {
    for (let i = 0; i < teile; i++) {
      const [p, q] = [i, i + 1].map(k => auf(...von.map((v, j) => v + ((bis[j] - v) * k) / teile)));
      F.rod(p, q, 0.032, MESSING_DUNKEL, { seg: 4 });
    }
  };
  // Nase eines Puzzleteils: runder Knopf mit dunklem Rand, bündig auf der Kugel
  const nase = (la, lo) => {
    F.rod(auf(la, lo, 0.95), auf(la, lo, 1.006), r * 0.125, MESSING_DUNKEL, { seg: 9, caps: 'end' });
    F.rod(auf(la, lo, 0.95), auf(la, lo, 1.02), r * 0.098, MESSING, { seg: 9, caps: 'end' });
  };
  reihen.slice(0, 5).forEach((la, j) => {
    if (j < 4) fuge([la, 0], [la, TAU], 24);
    if (j > 3) return;
    for (let i = 0; i < n; i++) {
      const lo = ((i + (j % 2) / 2) * TAU) / n;
      fuge([la, lo], [reihen[j + 1], lo], 3);
      nase((la + reihen[j + 1]) / 2, lo + (i % 2 ? 0.13 : -0.13) / Math.cos((la + reihen[j + 1]) / 2));
      if (j) nase(la + ((i + j) % 2 ? 0.12 : -0.12), lo + (0.5 * TAU) / n);
    }
  });
  // das W auf dem Teil, das zur Straße schaut
  const w = [[-0.27, 0.3], [-0.15, 0.03], [0, 0.24], [0.15, 0.03], [0.27, 0.3]].map(([x, y]) => auf(y, x + TAU / n / 2, 1.004));
  for (let i = 0; i < 4; i++) F.rod(w[i], w[i + 1], 0.06, MESSING_DUNKEL, { seg: 5, caps: true });
}

export const wikipediaDenkmal = bauwerk(10, 11, 10.4, b => {
  const { F, lod } = b;
  // über Eck gestellt: So sieht man von der Straße zwischen den Figuren hindurch
  b.at(0, 0, -5.4, Math.PI / 4, () => {
    F.box(0, 0, 0, 6.6, 0.25, 6.6, P.concrete);
    // zwei Stufen in Kreuzform aus gewellten Papierseiten
    const kreuz = (lang, breit) => [[1, 1], [1, 3], [-1, 3], [-1, 1], [-3, 1], [-3, -1], [-1, -1], [-1, -3], [1, -3], [1, -1], [3, -1], [3, 1]].map(q => q.map(v => Math.sign(v) * (Math.abs(v) > 1 ? lang : breit) / 2));
    for (const [y, h, lang, breit] of [[0.25, 1.2, 5.8, 2.5], [1.45, 1.1, 4.3, 1.9]]) {
      const n = lod ? 2 : 8;
      for (let i = 0; i < n; i++) {
        const welle = 1 + 0.025 * Math.sin(i * 2.3 + y);
        const seite = kreuz(lang * welle, breit * welle).map(([x, z]) => [x + 0.05 * Math.sin(z * 1.3 + i), z + 0.05 * Math.sin(x * 1.3 + i)]);
        prism(F, seite, y + (i * h) / n, y + ((i + 1) * h) / n, i % 2 ? 0x5a4227 : 0x86663a, { bottom: true });
      }
    }
    for (let i = 0; i < 4; i++) b.at(0, 2.55, 0, i * Math.PI / 2, () => b.at(0, 0, 1.45, Math.PI, () => traeger(b, 4, i % 2)));
    b.at(0, 8.25, 0, -TAU / 16 - Math.PI / 4, () => puzzlekugel(b, 2.1));
  });
});

// Eschborn: der größte Stuhl Deutschlands, 25 m hoch, aus Holz und leuchtend rot gestrichen. Er steht seit 2005 dort. Lehne mit
// breitem Kopfbrett, darunter ein großes X und ein schmaler Riegel.
export const riesenstuhl = bauwerk(15, 14, 25.2, b => {
  const { F, lod } = b;
  const rot = P.red;
  const sitz = 11.8;
  const kante = (x, y, z, w, h, d) => (lod ? F.box(x, y, z, w, h, d, rot) : F.rbox(x, y, z, w, h, d, 0.16, rot, { seg: 2, bottom: true }));
  b.at(0, 0, -7, 0, () => {
    for (const s of [-1, 1]) {
      // Beine werden zum Fuß hin schmaler, die hinteren gehen oben schräg in die Lehne über
      F.frust(s * 6, 0, 5.2, 1.05, 1.05, 1.4, 1.4, sitz, rot);
      F.frust(s * 6, 0, -5.2, 1.05, 1.05, 1.4, 1.4, sitz, rot);
      b.xf([s * 6, sitz - 0.2, -5.2], [-0.07, 0, 0], 1, () => F.frust(0, 0, 0, 1.4, 1.4, 1.15, 0.95, 13.5, rot));
      // Streben ein Drittel unter dem Sitz, darüber die Zarge
      kante(s * 6, 7.2, 0, 0.6, 0.9, 9.6);
      kante(s * 6, sitz - 1.3, 0, 0.7, 1.3, 9.6);
    }
    for (const z of [-5.2, 5.2]) {
      kante(0, 7.2, z, 11.2, 0.9, 0.6);
      kante(0, sitz - 1.3, z, 11, 1.3, 0.7);
    }
    kante(0, sitz, 0.35, 14.4, 0.85, 12.6);
    b.xf([0, sitz - 0.2, -5.2], [-0.07, 0, 0], 1, () => {
      kante(0, 10.4, 0, 11.2, 2.9, 0.6);
      kante(0, 2.4, 0, 11.2, 0.75, 0.55);
      for (const s of [-1, 1]) b.xf([0, 6.75, s * 0.12], [0, 0, s * 0.57], 1, () => kante(0, -0.45, 0, 12.4, 0.9, 0.5));
    });
  });
});

// Kissimmee, Monument of States: eine schmale Stufenpyramide aus 21 ungleichen Lagen, bunt gestrichener Beton mit Steinen
// aus allen Bundesstaaten. Oben sitzt ein Weißkopfseeadler auf einer blauen Kugel, darüber weht die Flagge. Höhe wie in echt.
const LAGEN = [0xb95f50, 0x73b9b4, P.wall[5], 0xe3c364, P.chalk];
const STEINE = [P.granite, P.stone, P.earth, P.chalk, P.darkMetal, P.hay];

/** Adler mit ausgebreiteten Flügeln, Füße auf (0, 0, 0), Blick nach +z, u: halbe Spannweite. */
function adler(b, u) {
  const { F, lod } = b;
  const braun = P.walnut;
  b.organisch(() => {
    F.ball(0, u * 0.42, 0, u * 0.2, braun, { sy: 1.6, sz: 0.9, ws: lod ? 7 : 12, hs: lod ? 5 : 8 });
    F.ball(0, u * 0.82, u * 0.06, u * 0.125, P.frame, { sy: 1.1, ws: lod ? 6 : 10, hs: lod ? 4 : 6 });
  });
  F.rod([0, u * 0.82, u * 0.14], [0, u * 0.76, u * 0.31], u * 0.05, P.gold, { r1: 0.01, seg: 5 });
  for (const s of [-1, 1]) {
    F.rod([s * u * 0.07, 0, 0.02], [s * u * 0.08, u * 0.2, 0], u * 0.045, P.gold, { seg: 5 });
    b.at(s * u * 0.1, 0, -0.02, -s * 0.32, () => {
      const f = [[0, 0.3], [0.34, 0.24], [0.62, 0.4], [0.86, 0.66], [1, 0.98], [0.72, 0.96], [0.4, 0.8], [0, 0.62]];
      F.extrude(f.map(([x, y]) => [s * x * u, y * u]), -0.05, 0.05, braun);
    });
  }
  F.extrude([[-0.12, 0.2], [0.12, 0.2], [0.2, -0.14], [-0.2, -0.14]].map(([x, y]) => [x * u, y * u]), -0.2 * u, -0.14 * u, P.frame);
}

/** Flagge der USA am Mast: Fuß (x, y, z), Mast h, Tuch w breit, im Wind leicht gewellt. */
function sternenbanner(b, x, y, z, h, w) {
  const { F, lod } = b;
  F.cyl(x, y, z, 0.06, 0.05, h, P.steel, { seg: 6 });
  F.ball(x, y + h, z, 0.11, P.gold, { ws: 6, hs: 4 });
  const [nx, ny] = [lod ? 5 : 10, 7];
  const hoch = w * 0.58;
  const punkt = (i, j) => {
    const u = i / nx;
    return [x + 0.05 + u * w, y + h - 0.12 - (j / ny) * hoch - u * 0.12 * w, z + Math.sin(u * 5) * 0.09 * w * u];
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const farbe = i < nx * 0.4 && j < 4 ? P.marine : j % 2 ? P.frame : P.red;
    const ecken = [punkt(i, j + 1), punkt(i + 1, j + 1), punkt(i + 1, j), punkt(i, j)];
    F.quad(...ecken, farbe);
    F.quad(ecken[1], ecken[0], ecken[3], ecken[2], farbe, { k: 0.88 });
  }
}

export const staatenDenkmal = bauwerk(11, 11, 20, b => {
  const { F, lod } = b;
  b.at(0, 0, -5.4, 0, () => {
    F.box(0, 0, 0, 8.6, 0.3, 8.6, P.concrete);
    F.box(0, 0.3, 0, 7.2, 0.4, 7.2, P.chalk);
    const h = 0.62;
    for (let i = 0; i < 21; i++) {
      // jede dritte Lage steht etwas vor, jede vierte zurück, die Seiten sind ungleich lang
      const w = 6 - i * 0.215 + (i % 3 === 1 ? 0.3 : 0) - (i % 4 === 2 ? 0.26 : 0);
      const d = w * (1 + 0.05 * Math.sin(i * 1.7));
      const y = 0.7 + i * h;
      F.box(0, y, 0, w, h, d, LAGEN[(i * 3) % LAGEN.length], { k: i % 2 ? 0.96 : 1.03 });
      if (lod) continue;
      const n = w > 4 ? 3 : w > 2.4 ? 2 : 1;
      b.at(0, 0, d / 2, 0, () => b.sides(w, d, (lang, seite) => {
        for (let k = 0; k < n; k++) {
          const feld = lang / n;
          const breit = feld * (0.42 + 0.12 * ((i + k) % 3));
          F.box((k + 0.5) * feld - lang / 2, y + 0.1, 0.02, breit, h - 0.2, 0.08, STEINE[(i * 2 + k + (seite === 'r' ? 1 : seite === 'l' ? 3 : 0)) % STEINE.length], { skip: 'k' });
        }
      }, 'frl'));
    }
    const oben = 0.7 + 21 * h;
    F.ball(0, oben + 0.82, 0, 0.92, P.signBlue, { ws: lod ? 10 : 18, hs: lod ? 6 : 10 });
    b.at(0, oben + 1.68, 0.1, 0, () => adler(b, 1.75));
    sternenbanner(b, 0.45, oben + 1.4, -0.5, 4.6, 2.5);
  });
  // Grünanlage: niedrige Büsche an den Ecken
  for (const [x, z, r] of [[-4.6, -1.3, 0.75], [4.5, -1.5, 0.85], [-4.4, -9.4, 0.9], [4.6, -9.2, 0.8]]) F.ball(x, 0.3, z, r, P.crown[z < -5 ? 2 : 0], { sy: 0.8, ws: 8, hs: 5 });
});

// Schrift aus geraden Strichen: Buchstabe als Linienzüge in einem Feld der Höhe 1. Nur was hier gebraucht wird.
const RUND = [[0.14, 0], [0, 0.16], [0, 0.84], [0.14, 1], [0.46, 1], [0.6, 0.84], [0.6, 0.16], [0.46, 0], [0.14, 0]];
const BAUCH = [[0, 0], [0, 1], [0.4, 1], [0.54, 0.86], [0.54, 0.6], [0.4, 0.46], [0, 0.46]];
const BUCHSTABEN = {
  A: [[[0, 0], [0.32, 1], [0.64, 0]], [[0.12, 0.36], [0.52, 0.36]]],
  B: [[[0, 0.52], [0, 1], [0.4, 1], [0.52, 0.88], [0.52, 0.64], [0.4, 0.52], [0, 0.52], [0, 0], [0.42, 0], [0.56, 0.12], [0.56, 0.4], [0.4, 0.52]]],
  C: [[[0.56, 0.84], [0.42, 1], [0.14, 1], [0, 0.84], [0, 0.16], [0.14, 0], [0.42, 0], [0.56, 0.16]]],
  D: [[[0, 0], [0, 1], [0.38, 1], [0.56, 0.82], [0.56, 0.18], [0.38, 0], [0, 0]]],
  E: [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.42, 0.52]]],
  F: [[[0.5, 1], [0, 1], [0, 0]], [[0, 0.5], [0.4, 0.5]]],
  G: [[[0.56, 0.84], [0.42, 1], [0.14, 1], [0, 0.84], [0, 0.16], [0.14, 0], [0.42, 0], [0.56, 0.16], [0.56, 0.46], [0.34, 0.46]]],
  H: [[[0, 0], [0, 1]], [[0.56, 0], [0.56, 1]], [[0, 0.5], [0.56, 0.5]]],
  I: [[[0, 0], [0, 1]]],
  K: [[[0, 0], [0, 1]], [[0.54, 1], [0, 0.4], [0.56, 0]]],
  L: [[[0, 1], [0, 0], [0.46, 0]]],
  M: [[[0, 0], [0, 1], [0.36, 0.35], [0.72, 1], [0.72, 0]]],
  N: [[[0, 0], [0, 1], [0.56, 0], [0.56, 1]]],
  O: [RUND],
  P: [BAUCH],
  R: [BAUCH, [[0.26, 0.46], [0.56, 0]]],
  S: [[[0.54, 0.86], [0.4, 1], [0.14, 1], [0, 0.86], [0, 0.64], [0.14, 0.52], [0.42, 0.48], [0.56, 0.36], [0.56, 0.14], [0.42, 0], [0.14, 0], [0, 0.14]]],
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  U: [[[0, 1], [0, 0.16], [0.14, 0], [0.44, 0], [0.58, 0.16], [0.58, 1]]],
  V: [[[0, 1], [0.3, 0], [0.6, 1]]],
  X: [[[0, 0], [0.56, 1]], [[0, 1], [0.56, 0]]],
  W: [[[0, 1], [0.2, 0], [0.42, 0.7], [0.64, 0], [0.84, 1]]],
  Y: [[[0, 1], [0.3, 0.48], [0.6, 1]], [[0.3, 0.48], [0.3, 0]]],
  Z: [[[0, 1], [0.54, 1], [0, 0], [0.54, 0]]],
  // tschechische Buchstaben mit Strich und Häkchen
  Á: [[[0, 0], [0.32, 1], [0.64, 0]], [[0.12, 0.36], [0.52, 0.36]], [[0.3, 1.16], [0.44, 1.34]]],
  É: [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.42, 0.52]], [[0.2, 1.16], [0.34, 1.34]]],
  Ě: [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.42, 0.52]], [[0.1, 1.36], [0.25, 1.18], [0.4, 1.36]]],
  Í: [[[0, 0], [0, 1]], [[0, 1.16], [0.14, 1.34]]],
  Ř: [BAUCH, [[0.26, 0.46], [0.56, 0]], [[0.1, 1.36], [0.25, 1.18], [0.4, 1.36]]],
  0: [RUND],
  9: [[[0.52, 0.56], [0.38, 0.46], [0.12, 0.46], [0, 0.6], [0, 0.86], [0.12, 1], [0.4, 1], [0.52, 0.86], [0.52, 0.36], [0.3, 0]]],
  // gebrochene Kleinbuchstaben für „Backes“
  a: [[[0, 0.52], [0.18, 0.66], [0.38, 0.54], [0.38, 0.08], [0.48, 0]], [[0.38, 0.38], [0.1, 0.3], [0, 0.2], [0, 0.08], [0.12, 0], [0.38, 0.14]]],
  c: [[[0.38, 0.54], [0.22, 0.66], [0, 0.52], [0, 0.12], [0.16, 0], [0.38, 0.12]]],
  e: [[[0, 0.32], [0.36, 0.44], [0.36, 0.54], [0.2, 0.66], [0, 0.52], [0, 0.12], [0.16, 0], [0.38, 0.12]]],
  k: [[[0, 0], [0, 1]], [[0, 0.44], [0.2, 0.64], [0.38, 0.52], [0.3, 0.38], [0, 0.34]], [[0.16, 0.34], [0.42, 0]]],
  s: [[[0.36, 0.54], [0.18, 0.66], [0, 0.54], [0.04, 0.4], [0.32, 0.26], [0.36, 0.12], [0.16, 0], [0, 0.1]]],
  '.': [[[0, 0], [0, 0.14]]],
  ',': [[[0.08, 0.12], [0, -0.14]]],
  ' ': [[[0, 0], [0.2, 0]]],
};

/** Schrift, Mitte bei u = 0, Höhe 1: auf(u, v) setzt einen Punkt der Schrift auf die Fläche. s: Strichstärke. */
export function schrift(F, text, auf, farbe, s = 0.17) {
  const breite = c => Math.max(...BUCHSTABEN[c].flat().map(p => p[0]));
  const luft = 0.24;
  let x = -[...text].reduce((sum, c) => sum + breite(c) + luft, -luft) / 2;
  for (const c of text) {
    if (c !== ' ') for (const zug of BUCHSTABEN[c]) for (let i = 0; i + 1 < zug.length; i++) {
      const [[ax, ay], [bx, by]] = [zug[i], zug[i + 1]];
      const l = Math.hypot(bx - ax, by - ay);
      const [ex, ey] = [((bx - ax) / l) * s / 2, ((by - ay) / l) * s / 2]; // Strich an beiden Enden etwas länger
      const ecken = [[ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex], [ax - ex - ey, ay - ey + ex]];
      F.quad(...ecken.map(([u, v]) => auf(x + u, v)), farbe);
    }
    x += breite(c) + luft;
  }
}

/** Schrift rund um die Senkrechte, Mitte nach +z: Fuß y, Höhe h, Radius r(y). */
const rundschrift = (F, text, y, h, r, farbe) => schrift(F, text, (u, v) => {
  const yy = y + v * h;
  const w = (u * h) / r(yy);
  return [Math.sin(w) * (r(yy) + 0.05), yy, Math.cos(w) * (r(yy) + 0.05)];
}, farbe);

// Key West, Southernmost Point Buoy: die bunt gestrichene Betonboje an der Kaimauer, in echt 3,7 m hoch und 2,1 m breit, hier
// gut zweieinhalbmal so groß. Daneben die Kabelhütte, in der das Telefonkabel nach Havanna ins Meer ging.
export const suedlichsteBoje = bauwerk(13, 11, 10.2, b => {
  const { F, G, lod } = b;
  F.box(0, 0, -5.5, 12.6, 0.55, 9.6, P.concrete);
  F.box(0, 0.55, -10, 12.6, 1, 0.5, P.chalk);
  b.at(1.4, 0.55, -5.2, -0.1, () => {
    const R = 2.7;
    const kegel = 6.1;
    const spitze = 8.7;
    const r = y => (y < kegel ? R : R - ((R - 1.1) * (y - kegel)) / (spitze - kegel));
    const o = { seg: lod ? 14 : 28, top: false };
    // Streifen von unten nach oben, dazwischen schmale weiße Linien
    const streifen = [[P.ink, 2.7], [P.frame, 2.8], [P.red, 4.1], [P.frame, 4.2], [0xe0ac3a, 4.95], [P.frame, 5.05], [P.ink, 6.6], [P.frame, 6.7], [P.red, spitze]];
    const prof = [[R + 0.12, 0], [R + 0.12, 0.35], [R, 0.5]];
    const farben = [P.ink, P.ink];
    for (const [farbe, bis] of streifen) {
      if (prof[prof.length - 1][1] < kegel && bis > kegel) {
        prof.push([R, kegel]);
        farben.push(farbe);
      }
      prof.push([r(bis), bis]);
      farben.push(farbe);
    }
    F.lathe(0, 0, 0, prof, farben, o);
    F.lathe(0, spitze, 0, [[1.1, 0], [1.05, 0.25], [0.7, 0.5], [0, 0.58]], P.red, o);
    if (lod) return;
    for (const [text, y, h, farbe] of [['HOME OF THE SUNSET', 0.72, 0.36, P.gold], ['KEY WEST, FL', 1.5, 0.66, P.frame], ['U.S.A.', 2.95, 0.4, P.frame], ['CONTINENTAL', 3.5, 0.44, P.frame],
      ['POINT', 4.32, 0.5, P.ink], ['SOUTHERNMOST', 5.17, 0.44, P.frame], ['CUBA', 5.7, 0.36, P.gold], ['90 MILES TO', 6.16, 0.3, P.gold], ['THE CONCH REPUBLIC', 6.84, 0.21, P.frame]]) rundschrift(F, text, y, h, r, farbe);
    // Dreieck mit der Muschel, dem Zeichen der „Conch Republic“
    const auf = (x, y) => {
      const q = r(y) + 0.05;
      return [Math.sin(x / q) * q, y, Math.cos(x / q) * q];
    };
    const [a, c, e] = [[-0.72, 7.2], [0.72, 7.2], [0, 8.35]];
    for (const [von, bis] of [[a, c], [c, e], [e, a]]) F.rod(auf(...von), auf(...bis), 0.045, P.gold, { seg: 4, caps: true });
    const m = auf(0, 7.55);
    b.organisch(() => F.ball(m[0], m[1], m[2], 0.2, P.wall[5], { sz: 0.5, sy: 1.25, ws: 8, hs: 5 }));
  });
  b.at(-4.3, 0.55, -6.2, 0, () => {
    F.box(0, 0, 0, 2.7, 2.3, 2.5, P.chalk);
    F.box(0, 2.3, 0, 3, 0.22, 2.8, P.concrete);
    b.at(0, 0, 1.25, 0, () => G.box(0, 0, 0.02, 0.95, 1.7, 0.08, P.door[2]));
  });
});

// Santo Domingo Este, Faro a Colón: ein liegendes Kreuz aus Beton, in echt 210 m lang. Zur Straße zeigt die Westfront mit der breiten
// Treppe und dem Schlitz, der durch den ganzen Bau läuft, daneben je sieben helle Tafeln. Die Querarme steigen in sieben Ebenen
// an, außen stehen Namen von Ländern Amerikas. Nachts leuchten Strahler auf den Kanten, von oben zeichnen sie das Kreuz nach.
export const faroAColon = bauwerk(26, 16, 13, b => {
  const { F, G, L, lod } = b;
  const beton = 0xadb1b3;
  const stufe = 1.6;
  const lampe = (x, y, z) => L.box(x, y, z, 0.3, 0.22, 0.3, P.sidewalk, { skip: 'b' });
  /** Lage aus Beton, unten w × d, nach oben etwas schmaler, darüber eine Schattenfuge. */
  const lage = (x, y, z, w, d, h, k) => {
    F.frust(x, y, z, w, d, w - 0.12, d - 0.3, h - 0.13, beton, { k, skip: 'b' });
    F.box(x, y + h - 0.13, z, w - 0.5, 0.13, d - 0.7, beton, { k: 0.62, skip: 'tb' });
  };
  const zm = -8.7;
  // Querarme in sieben Ebenen, jede schmaler als die darunter
  const breit = [25.2, 22.4, 19.6, 16.8, 14, 11.2, 8.4];
  const tief = i => 6.6 - i * 0.3;
  for (const [i, w] of breit.entries()) {
    lage(0, i * stufe, zm, w, tief(i), stufe, i % 2 ? 0.97 : 1.03);
    for (const s of [-1, 1]) for (const v of lod ? [1] : [-1, 1]) lampe(s * (w / 2 - 0.45), (i + 1) * stufe - 0.02, zm + v * (tief(i) / 2 - 0.6));
  }
  F.box(0, 7 * stufe - 0.15, zm, 8.1, 0.15, 4.3, beton);
  // langer Arm nach Osten, hier stark verkürzt
  for (const [z, w, n] of [[-12.6, 7.4, 6], [-14.6, 7, 4]]) for (let i = 0; i < n; i++) lage(0, i * stufe, z, w - i * 0.25, 2.2, stufe, i % 2 ? 0.96 : 1.02);
  for (const s of [-1, 1]) {
    // Westfront: ein Pfeiler auf jeder Seite des Schlitzes, darauf die Tafeln
    const x = s * 2.45;
    F.frust(x, 0, -4, 3.7, 4.2, 3.4, 4, 9.8, beton, { skip: 'b', g: [0.94, 1.04] });
    for (const z of [-2.5, -5.4]) lampe(x + s * 1.3, 9.8, z);
    for (let i = 0; i < 7; i++) {
      const y = 1.45 + i * 1.17;
      const vorn = -1.9 - (y + 0.5) * 0.01;
      F.box(x - s * 0.15, y, vorn, 2.5, 1, 0.12, P.chalk, { skip: 'k' });
      if (!lod) for (let k = 0; k < 3; k++) F.box(x - s * 0.15 - 0.1 * (k % 2), y + 0.72 - k * 0.24, vorn + 0.065, 1.9 - 0.3 * ((i + k) % 3), 0.07, 0.02, P.granite, { skip: 'k' });
    }
  }
  if (!lod) for (const [i, links, rechts] of [[1, 'COLOMBIA', 'ECUADOR'], [2, 'BOLIVIA', 'URUGUAY'], [3, 'BRASIL', 'CHILE'], [4, 'PERU', 'CUBA']]) {
    for (const [s, name] of [[-1, links], [1, rechts]]) {
      const x = s * (4.5 + breit[i] / 2) / 2;
      schrift(F, name, (u, v) => [x + u * 0.62, i * stufe + 0.42 + v * 0.62, zm + tief(i) / 2 + 0.05 - ((0.42 + v * 0.62) / (stufe - 0.13)) * 0.15], P.darkMetal, 0.15);
    }
  }
  F.box(0, 0.9, -3.4, 1.3, 8.6, 0.2, 0x353c44, { skip: 'bk', g: [0.75, 1.1] });
  const stufen = lod ? 2 : 4;
  for (let i = 0; i < stufen; i++) F.box(0, (i * 1.1) / stufen, -1.7 - (i * 0.8) / stufen, 9.4 - (i * 1.2) / stufen, 1.1 / stufen, 3.2 - (i * 1.6) / stufen, P.chalk, { skip: 'b' });
  // Krone aus Beton auf der Vierung
  F.lathe(0, 7 * stufe, zm, [[1.5, 0], [1.8, 1.4], [1.5, 1.4], [1.2, 0]], beton, { seg: 8, facet: true, top: false });
  G.ball(0, 7 * stufe, zm, 1, P.glass, { lat: [0, Math.PI / 2], ws: 8, hs: 3 });
});

/** Goldene Bügelkrone mit Kugel und Kreuz, Fuß auf Höhe y, Radius r. */
function krone(b, y, r) {
  const { G, lod } = b;
  const o = { seg: lod ? 8 : 16 };
  G.lathe(0, y, 0, [[r * 0.94, 0], [r, r * 0.12], [r, r * 0.4], [r * 1.1, r * 0.52], [r * 0.8, r * 0.52]], P.gold, { ...o, top: false });
  G.ball(0, y + r * 0.45, 0, r * 0.8, P.brass, { lat: [0, Math.PI / 2], ws: lod ? 6 : 12, hs: lod ? 2 : 4 });
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const bogen = [[1.02, 0.45], [1.24, 0.95], [1.02, 1.4], [0.5, 1.56], [0, 1.5]].map(([q, h]) => [Math.sin(a) * q * r, y + h * r, Math.cos(a) * q * r]);
    for (let k = 0; k + 1 < bogen.length; k++) G.rod(bogen[k], bogen[k + 1], r * 0.075, P.gold, { seg: lod ? 3 : 5 });
  }
  G.ball(0, y + r * 1.66, 0, r * 0.2, P.gold, { ws: 8, hs: 5 });
  G.box(0, y + r * 1.8, 0, r * 0.12, r * 0.55, r * 0.12, P.gold);
  G.box(0, y + r * 2.05, 0, r * 0.42, r * 0.12, r * 0.12, P.gold);
}

// Zgorzelec, Dom Kultury (1902 als Oberlausitzer Gedenkhalle gebaut): schwerer Bau auf einem Sockel mit Freitreppe, vor der Tür
// vier ionische Säulen mit Giebel und einer geflügelten Viktoria, darüber die grüne, zum großen Teil verglaste Kuppel mit Krone.
export const domKultury = bauwerk(23, 15, 23.9, b => {
  const { F, G, lod } = b;
  const sand = 0xd9c9a4;
  const hell = P.chalk;
  const sockel = 1.5;
  const wand = -4.9; // Vorderkante der Hauptwand
  const tief = 9.8;
  F.box(0, 0, -8.7, 22, sockel - 0.1, 12.4, P.granite, { skip: 'tb' });
  F.box(0, sockel - 0.25, -8.7, 22.3, 0.25, 12.7, P.stone, { skip: 'b' });
  const stufen = lod ? 3 : 6;
  for (let i = 0; i < stufen; i++) F.box(0, 0, -2.5 + ((stufen - i) * 2.3) / stufen / 2, 9.6, (sockel * (i + 1)) / (stufen + 1), ((stufen - i) * 2.3) / stufen, P.stone, { skip: 'bk' });
  for (const s of [-1, 1]) F.box(s * 5.2, 0, -1.4, 0.9, sockel + 0.35, 2.4, P.stone, { skip: 'b' });
  // Hauptbau, an den vorderen Ecken Vorsprünge mit großem Bogenfenster
  const y0 = sockel;
  const trauf = 10.4;
  F.box(0, y0, wand - tief / 2, 20.4, trauf - y0, tief, sand, { skip: 'b', g: [0.88, 1.04] });
  F.box(0, trauf, wand - tief / 2, 21, 0.5, tief + 0.6, hell);
  F.box(0, trauf + 0.5, wand - tief / 2, 20, 0.9, tief - 0.4, sand, { skip: 'b' });
  for (const s of [-1, 1]) {
    F.box(s * 7.9, y0, wand + 0.25, 4.9, trauf - y0, 0.9, sand, { skip: 'bk', g: [0.88, 1.04] });
    F.box(s * 7.9, trauf, wand + 0.3, 5.3, 0.5, 1.4, hell);
    F.box(s * 7.9, trauf + 0.5, wand + 0.1, 4.7, 1.5, 1, sand, { skip: 'b' });
    F.box(s * 7.9, trauf + 2, wand + 0.1, 5, 0.25, 1.3, hell);
    F.ball(s * 7.9, trauf + 2.75, wand + 0.1, 0.62, P.stone, { ws: 8, hs: 5 });
    b.at(s * 7.9, 0, wand + 0.7, 0, () => {
      b.win(0, y0 + 1.7, 2.2, 4.6, { arch: true, cross: 1, frame: hell });
      if (!lod) F.box(0, trauf - 1.5, 0.05, 3.4, 0.95, 0.14, hell, { skip: 'k' });
    });
  }
  for (const s of [-1, 1]) b.at(s * 10.2, 0, wand - tief / 2, s * Math.PI / 2, () => {
    for (const x of [-3.1, 0, 3.1]) b.win(x, y0 + 1.7, 1.7, 4.4, { arch: true, cross: 1, frame: hell });
  });
  // Säulenhalle: Tür, vier ionische Säulen, Gebälk, Giebel
  const vorn = -2.75;
  b.at(0, 0, wand, 0, () => {
    G.box(0, y0, 0.02, 2.4, 4.2, 0.12, P.walnut);
    for (const x of [-3, 3]) b.win(x, y0 + 1.2, 1.3, 3.2, { cross: 1, frame: hell });
  });
  for (const x of [-3.9, -1.35, 1.35, 3.9]) b.at(x, y0, vorn, 0, () => {
    F.box(0, 0, 0, 1.15, 0.3, 1.15, hell, { skip: 'b' });
    F.lathe(0, 0.3, 0, [[0.55, 0], [0.5, 0.2], [0.46, 0.3], [0.4, 6]], hell, { seg: lod ? 7 : 12, top: false });
    F.box(0, 6.3, 0, 1.05, 0.22, 0.95, hell);
    if (!lod) for (const s of [-1, 1]) F.rod([s * 0.46, 6.2, -0.46], [s * 0.46, 6.2, 0.46], 0.2, hell, { seg: 9, caps: true });
  });
  const kopf = y0 + 6.52;
  F.box(0, kopf, (vorn + wand) / 2 + 0.3, 9.6, 1.3, wand * -1 + vorn + 0.9, sand);
  F.box(0, kopf + 1.3, (vorn + wand) / 2 + 0.3, 10.1, 0.3, wand * -1 + vorn + 1.3, hell);
  const gy = kopf + 1.6;
  F.extrude([[-4.8, gy], [4.8, gy], [0, gy + 2.3]], wand - 0.1, vorn + 0.55, sand);
  F.extrude([[-5.1, gy], [0, gy + 2.6], [5.1, gy], [4.3, gy], [0, gy + 2.2], [-4.3, gy]], wand - 0.2, vorn + 0.9, hell);
  // Figuren im Giebelfeld, zur Mitte hin größer
  if (!lod) for (const [x, h] of [[0, 1.6], [-0.95, 1.15], [0.95, 1.15], [-1.8, 0.85], [1.8, 0.85], [-2.6, 0.58], [2.6, 0.58]]) b.organisch(() => {
    F.frust(x, gy, vorn + 0.6, h * 0.5, h * 0.3, h * 0.28, h * 0.2, h * 0.6, hell, { skip: 'bt' });
    F.ball(x, gy + h * 0.6, vorn + 0.6, h * 0.21, hell, { sy: 0.75, sz: 0.65, ws: 8, hs: 5 });
    F.ball(x, gy + h * 0.86, vorn + 0.64, h * 0.14, hell, { ws: 7, hs: 5 });
  });
  // Viktoria aus Bronze auf der Giebelspitze
  b.at(0, gy + 2.55, vorn + 0.2, 0, () => {
    F.lathe(0, 0, 0, [[0.42, 0], [0.3, 0.5], [0.2, 1], [0.26, 1.35], [0.1, 1.6]], BRONZE, { seg: lod ? 6 : 10 });
    F.ball(0, 1.78, 0.02, 0.19, BRONZE, { ws: 8, hs: 5 });
    for (const s of [-1, 1]) {
      F.extrude([[s * 0.1, 1.1], [s * 0.5, 1.3], [s * 1.05, 2.15], [s * 0.7, 2.1], [s * 0.3, 1.75], [s * 0.1, 1.5]], -0.2, -0.08, BRONZE);
      F.rod([s * 0.2, 1.4, 0], [s * 0.42, s > 0 ? 2.2 : 1.1, 0.3], 0.07, BRONZE, { seg: 5, caps: true });
    }
  });
  // Tambour mit großen Halbrundfenstern, darüber die vierseitige Kuppel
  const zk = wand - tief / 2 - 0.2;
  const u0 = trauf + 1.4;
  F.box(0, u0 - 0.6, zk, 10.8, 3, 9.2, sand, { skip: 'b' });
  F.box(0, u0 + 2.4, zk, 11.4, 0.4, 9.8, hell);
  b.at(0, 0, zk, 0, () => b.at(0, 0, 4.6, 0, () => b.sides(10.8, 9.2, () => b.win(0, u0 + 0.35, 3.6, 1.8, { arch: true, cross: 1, frame: hell }))));
  const k0 = u0 + 2.8;
  const form = [[1, 0], [0.985, 0.16], [0.91, 0.42], [0.76, 0.66], [0.55, 0.84], [0.28, 0.97]];
  const kuppel = form.map(([f, h]) => ({ w: 10.2 * f, d: 8.6 * f, y: k0 + h * 5.4 }));
  b.at(0, 0, zk, 0, () => {
    loft(F, kuppel.map(({ w, d, y }) => [chamfer(w, d, 0.5), y]), P.patina, { g: [0.94, 1.12] });
    // auf jeder Seite dunkle Glasfelder zwischen grünen Rippen, die längs nach oben laufen
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      const [breit, vor] = i % 2 ? ['d', 'w'] : ['w', 'd'];
      const auf = (t, k) => [t * kuppel[k][breit] * 0.38, kuppel[k].y, kuppel[k][vor] / 2 + 0.05];
      for (let k = 0; k < 4; k++) F.quad(auf(-1, k), auf(1, k), auf(1, k + 1), auf(-1, k + 1), 0x3d5468, { g: [0.85, 1.2] });
      if (lod) return;
      for (const t of [-1, -0.6, -0.2, 0.2, 0.6, 1]) for (let k = 0; k < 4; k++) F.rod(auf(t, k), auf(t, k + 1), 0.13, P.patina, { seg: 5 });
    });
    b.at(0, k0 + 5.2, 0, 0, () => {
      F.box(0, 0, 0, 3.1, 0.3, 2.7, hell);
      F.box(0, 0.3, 0, 2.2, 1.2, 1.9, P.patina, { skip: 'b' });
      F.box(0, 1.5, 0, 2.6, 0.22, 2.3, hell);
      krone(b, 1.72, 0.95);
    });
  });
});

// Königsbrunn, Mercateum: ein begehbarer Globus, 10 m hoch, bespannt mit der Weltkarte, die Diego Ribero 1529 zeichnete. Er sitzt
// tief auf einer Plattform in einem Wasserbecken, zwei Stege führen zu den Türen. Höhe wie in echt.
// Umrisse in Grad [Länge, Breite], stark vereinfacht. Australien und die Westküste Nordamerikas kannte die Karte noch nicht.
const LAENDER = [
  // Amerika, im Westen offen gelassen
  [[-56, 52], [-61, 47], [-66, 44], [-71, 42], [-75, 37], [-81, 31], [-80, 25], [-84, 30], [-91, 30], [-97, 27], [-97, 20], [-91, 19], [-87, 21], [-88, 15], [-83, 14], [-82, 9], [-77, 8],
    [-73, 12], [-62, 10], [-51, 4], [-44, -2], [-35, -6], [-39, -15], [-42, -23], [-49, -28], [-57, -36], [-64, -42], [-68, -52], [-74, -52], [-74, -40], [-71, -30], [-71, -18], [-80, -6], [-79, 2],
    [-83, 7], [-93, 14], [-105, 19], [-110, 27], [-108, 38], [-98, 48], [-80, 54], [-66, 56]],
  // Afrika
  [[-6, 35], [10, 37], [12, 33], [20, 31], [32, 31], [37, 20], [43, 12], [51, 12], [46, 3], [40, -5], [40, -16], [35, -22], [31, -29], [26, -34], [18, -34], [14, -22], [12, -14], [13, -5], [9, 4], [-1, 5], [-8, 4], [-14, 9], [-17, 15], [-16, 22], [-10, 30]],
  // Europa und Asien
  [[-9, 37], [-9, 43], [-2, 44], [-4, 48], [3, 51], [9, 55], [6, 61], [14, 68], [28, 71], [42, 67], [58, 69], [80, 72], [104, 74], [122, 66], [134, 54], [128, 42], [121, 38], [121, 29], [113, 22], [107, 19], [108, 11], [103, 9], [104, 1], [98, 9], [94, 17], [88, 21], [80, 14], [77, 8], [73, 17], [66, 25], [57, 26],
    [49, 30], [57, 23], [52, 16], [43, 13], [35, 28], [35, 36], [27, 37], [24, 40], [22, 37], [19, 41], [13, 45], [18, 40], [15, 38], [9, 44], [3, 42], [-2, 37]],
];

/** Land auf der Kugel um (0, 0, 0) mit Radius r: Umriss in Grad, gedreht um mitte. Große Dreiecke werden geteilt, damit sie nicht in die Kugel sinken. */
function land(F, umriss, r, mitte, farbe, fein) {
  const ecken = [];
  const richtung = [];
  const punkt = ([lo, la]) => {
    const [a, c] = [((lo - mitte) * Math.PI) / 180, (la * Math.PI) / 180];
    const n = [Math.sin(a) * Math.cos(c), Math.sin(c), Math.cos(a) * Math.cos(c)];
    richtung.push(...n);
    ecken.push(...n.map(v => v * r));
  };
  const teilen = (p, q, s) => {
    const seiten = [[p, q, s], [q, s, p], [s, p, q]].map(([u, v, w]) => ({ l: Math.hypot(u[0] - v[0], u[1] - v[1]), u, v, w }));
    const { l, u, v, w } = seiten.reduce((x, y) => (y.l > x.l ? y : x));
    if (l < fein) return void [p, q, s].forEach(punkt);
    const m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    teilen(u, m, w);
    teilen(m, v, w);
  };
  for (const drei of ShapeUtils.triangulateShape(umriss.map(q => new Vector2(...q)), [])) {
    const [p, q, s] = drei.map(i => umriss[i]);
    if ((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0) teilen(p, q, s);
    else teilen(p, s, q);
  }
  F.mesh(ecken, richtung, Array.from({ length: ecken.length / 3 }, (_, i) => i), farbe);
}

/** Küste als schmales Band auf der Kugel, entlang des Umrisses in Grad. */
function kueste(F, umriss, r, mitte, farbe) {
  const auf = ([lo, la]) => {
    const [a, c] = [((lo - mitte) * Math.PI) / 180, (la * Math.PI) / 180];
    return [Math.sin(a) * Math.cos(c) * r, Math.sin(c) * r, Math.cos(a) * Math.cos(c) * r];
  };
  umriss.forEach((p, i) => {
    const q = umriss[(i + 1) % umriss.length];
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 9);
    for (let k = 0; k < n; k++) {
      const [u, v] = [k / n, (k + 1) / n].map(m => auf([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]));
      F.rod(u, v, 0.045, farbe, { seg: 4 });
    }
  });
}

export const mercateum = bauwerk(16, 16, 10.8, b => {
  const { F, G, lod } = b;
  const r = 5.7;
  const boden = 0.55; // Plattform und Stege
  const schnitt = -0.82; // hier sitzt die Kugel breit auf der Plattform (Breitengrad in rad)
  const mitte = boden - r * Math.sin(schnitt);
  const pergament = 0xeee3c8;
  // rundes Becken mit Rand, darin die Plattform
  b.at(0, 0, -8, 0, () => {
    const o = { seg: lod ? 16 : 28 };
    F.lathe(0, 0, 0, [[7.8, 0], [7.8, 0.42], [7.3, 0.42], [7.3, 0.1]], P.concrete, { ...o, top: false });
    G.disc(0, 0.24, 0, 7.35, P.water, { up: true, seg: o.seg });
    F.cyl(0, 0.05, 0, 4.7, 4.7, boden - 0.05, P.concrete, o);
    for (const a of [0.62, -2.2]) b.at(0, 0, 0, a, () => {
      F.box(0, 0.3, 6.1, 2, boden - 0.28, 4.2, P.wood);
      for (const s of [-1, 1]) {
        F.box(s * 0.95, boden + 0.85, 6.4, 0.08, 0.08, 3.6, P.steel);
        for (const z of lod ? [4.7, 8.1] : [4.7, 5.8, 6.9, 8.1]) F.box(s * 0.95, boden, z, 0.07, 0.85, 0.07, P.steel);
      }
    });
    // Eingang: brauner Vorbau mit schmalem hellem Vordach
    b.at(0, 0, 0, 0.62, () => {
      F.box(0, boden, 4.2, 1.9, 2.5, 1.7, P.walnut, { skip: 'b' });
      G.box(0, boden, 5.07, 1.1, 2.1, 0.06, P.glassDark);
      F.box(0, boden + 2.5, 4.9, 2.6, 0.16, 2.6, P.chalk);
    });
    // Globus: Meer und Land in Pergament, die Küsten als braune Linien, unten ein grünlicher Schimmer
    b.at(0, mitte, 0, 0, () => {
      const kugel = { ws: lod ? 20 : 36, hs: lod ? 9 : 16 };
      F.ball(0, 0, 0, r, 0xd3dcc0, { ...kugel, hs: 3, lat: [schnitt, -0.5], top: false });
      F.ball(0, 0, 0, r, pergament, { ...kugel, lat: [-0.5, Math.PI / 2] });
      for (const umriss of LAENDER) {
        land(F, umriss, r * (lod ? 1.012 : 1.005), -12, 0xd9c493, lod ? 24 : 12);
        if (!lod) kueste(F, umriss, r * 1.007, -12, 0x8f6b45);
      }
    });
  });
});

/** Fachwerk in der Wandebene: weißes Feld von (−w/2, 0) bis (w/2, h), dunkle Balken, in jedem Fach ein Andreaskreuz oder (wo) ein Fenster. */
function fachwerk(b, w, h, n, wo = () => false) {
  const { F, lod } = b;
  const holz = 0x3f322b;
  const balken = (p, q, r = 0.11) => F.rod([...p, 0.05], [...q, 0.05], r, holz, { seg: 4 });
  for (const y of [0.01, h - 0.25]) F.box(0, y, 0.05, w, 0.24, 0.14, holz);
  for (let i = 0; i <= n; i++) F.box((i / n - 0.5) * (w - 0.2), 0.24, 0.05, 0.2, h - 0.48, 0.14, holz);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * (w - 0.2);
    const f = (w - 0.2) / n / 2 - 0.1;
    if (wo(i)) b.win(x, h * 0.36, Math.min(1, f * 1.3), h * 0.42, { cross: 1, frame: P.frame });
    else if (!lod || n < 5) {
      balken([x - f, 0.24], [x + f, h - 0.24]);
      balken([x + f, 0.24], [x - f, h - 0.24]);
    }
  }
}

/** Natursteinverband auf einer geneigten Wand. Alle vier Seiten des Turms teilen dieselben
 * Lagenhöhen, die Steinbreiten und Farben wechseln von Seite zu Seite. */
function burgmauer(b, breite, hoehe, front, keim, oben = breite) {
  const { F, lod } = b;
  const wurf = rng(keim);
  const lage = rng(73);
  const moertel = 0x81796c;
  const farben = [0xaaa594, 0x96928a, 0xb5ac9f, 0x9c998e, 0xa39b91, 0xaaa59f, 0x928e87];
  const ecke = (x, y, tiefe = 0) => [x * (1 + (oben / breite - 1) * y / hoehe), y, front(y) - tiefe];
  // Mörtelbett hinter den versetzten Stoßfugen. An den T-Stößen kann beim Rastern sonst ein Pixel Himmel durchscheinen.
  const r = breite / 2;
  F.quad(ecke(-r, 0, 0.1), ecke(r, 0, 0.1), ecke(r, hoehe, 0.1), ecke(-r, hoehe, 0.1), moertel);
  const lagen = Math.round(hoehe / (lod ? 1.1 : 0.6));
  let y = 0;
  for (let i = 0; i < lagen; i++) {
    const bis = i + 1 === lagen ? hoehe : (i + 0.8 + lage() * 0.4) * hoehe / lagen;
    const rand = Math.min(breite / 3, (i % 2 ? 0.72 : 1.2) + wurf() * 0.18);
    const n = Math.max(1, Math.round((breite - 2 * rand) / (lod ? 1.9 : 1.12)));
    let x = -r;
    for (let j = 0; j <= n + 1; j++) {
      const aussen = j === 0 || j === n + 1;
      const versatz = j > 0 && j < n ? wurf() * 0.48 - 0.24 : 0;
      const ende = j === n + 1 ? r : (breite - 2 * rand) * ((j + versatz) / n - 0.5);
      const farbe = aussen ? 0xb9ae9d : farben[Math.floor(wurf() * farben.length)];
      const k = 0.79 + 0.2 * y / hoehe + wurf() * 0.1;
      const a = ecke(x, y), c = ecke(ende, bis), d = ecke(x, bis);
      if (lod) F.quad(a, ecke(ende, y), c, d, farbe, { k });
      else {
        // Die schmalen Mörtelfugen sind ungleich breit, jeder Stein unten etwas dunkler.
        const u = ecke(ende - 0.03 - 0.04 * wurf(), y);
        const v = ecke(ende - 0.03 - 0.04 * wurf(), bis - 0.03 - 0.045 * wurf());
        const w = ecke(x, bis - 0.03 - 0.045 * wurf());
        F.quad(a, u, v, w, farbe, { k, g: [0.83, 1.1] });
        F.quad(u, ecke(ende, y), c, v, moertel, { k });
        F.quad(w, v, c, d, moertel, { k });
      }
      x = ende;
    }
    y = bis;
  }
}

// Wüstenrot, Burg Maienfels über dem Brettachtal: Hinter der langen grauen Mauer steht links das große Fachwerkhaus mit Walmdach,
// davor ein Flügel mit langem Ziegeldach. Rechts ragt der kleine Eckturm auf, mit weißem Fachwerk, schwarzen Kreuzen und rotem
// Zeltdach. Darin hingen lange die Glocken der Kirche unterhalb.
export const burgMaienfels = bauwerk(29, 15, 18, b => {
  const { F, G, lod } = b;
  const mauer = 0xb1a996;
  const quader = 0xa0988a;
  const ziegel = 0xa24a35;
  // Die Scharten folgen der Neigung der Mauer, mit 1,5 cm Abstand gegen Flimmern.
  const scharte = (x, y, w, h, front) => {
    const ecke = (s, v) => [x + s * w / 2, v, front(v) + 0.015];
    G.quad(ecke(-1, y), ecke(1, y), ecke(1, y + h), ecke(-1, y + h), P.ink);
  };
  // Naturstein und Rundbogen nach https://commons.wikimedia.org/wiki/File:BurgMaienfelsEingang.jpg
  const ring = v => -3.6 - 0.3 * v / 7;
  const turm = v => 2.8 - 0.2 * v / 9.6;
  // Fels und Ringmauer
  for (const [x, z, r, h] of [[-9.4, -4.6, 6, 2], [-1.8, -4.3, 5.2, 2.5], [9.8, -5, 5.4, 2.8]]) F.ball(x, 0, z, r, 0x8f8471, { sy: h / r, sz: 0.72, lat: [0, Math.PI / 2], ws: lod ? 8 : 11, hs: lod ? 2 : 3, facet: true, a0: x });
  F.frust(3.4, 0, -4.6, 17.4, 2, 17.4, 1.4, 7, mauer, { skip: 'bf', g: [0.82, 1.04] });
  b.at(3.4, 0, 0, 0, () => burgmauer(b, 17.4, 7, ring, 13));
  F.box(3.4, 7, -4.6, 17.4, 0.35, 1.7, P.stone, { skip: 'f' });
  for (let i = 0; i < 12; i++) F.rect(3.4 + (i - 5.5) * 1.45, 7, -3.75, 1.45, 0.35, P.stone, { k: i % 2 ? 0.9 : 1.06 });
  F.box(2.2, 0, -10, 20.6, 6.6, 9.4, quader, { skip: 'brl' }); // Burghof dahinter, bis unter die Mauerkrone gefüllt
  for (const s of [-1, 1]) b.at(2.2 + s * 10.3, 0, -10, s * Math.PI / 2, () => burgmauer(b, 9.4, 6.6, () => 0, 45));
  // Bewuchs auf der niedrigeren Außenmauer wie auf der Gesamtansicht (plan/ORTE.md).
  if (!lod) {
    const gruen = rng(418);
    for (const [z, laenge] of [[-9.4, 3], [-9.9, 5], [-10.4, 2], [-10.9, 3], [-11.4, 1], [-13.7, 2], [-14.1, 3]]) {
      for (let i = 0; i < laenge; i++) {
        const r = 0.44 + gruen() * 0.15 - i * 0.056;
        F.ball(12.51, 6.53 - i * 0.42, z + gruen() * 0.2, r, i % 2 ? 0x506334 : 0x607a41,
          { sx: 0.65, sy: 1.09, ws: 5, hs: 4, facet: true, a0: gruen() * TAU });
      }
    }
  }
  if (!lod) for (const [x, y] of [[-3.6, 5.4], [0.3, 5.6], [6.2, 5.2]]) scharte(x, y, 0.3, 1.1, ring);
  // Pforte zur Kirche, darüber der Abwurferker an der Ringmauer
  b.at(3.4, 0, -3.72, 0, () => {
    // Dunkle Holzpforte im Rundbogen, die Keilsteine laufen strahlenförmig auf den Schlussstein zu.
    const bogen = (i, r) => [r * Math.cos(i * Math.PI / 11), 2.8 + r * Math.sin(i * Math.PI / 11)];
    const rund = Array.from({ length: 12 }, (_, i) => bogen(i, 1.1));
    F.extrude([[-1.1, 0.9], [1.1, 0.9], ...rund], -0.25, 0.16, P.walnut);
    for (let i = 0; i < 11; i++) {
      const r = i === 5 ? 1.5 : 1.4;
      F.extrude([rund[i], bogen(i, r), bogen(i + 1, r), rund[i + 1]], -0.22, i === 5 ? 0.43 : 0.34, P.stone, { k: i % 2 ? 1.08 : 0.88 });
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) F.box(s * 1.25, 0.9 + i * 0.475, 0.06, 0.3, 0.475, 0.56, P.stone, { k: i % 2 ? 0.86 : 1.02, skip: 'tb' });
      if (!lod) {
        for (const y of [1.35, 2.5]) F.box(s * 0.65, y, 0.21, 0.9, 0.1, 0.07, P.ink, { skip: 'k' });
        G.ball(s * 0.16, 1.94, 0.19, 0.075, 0xb18a54, { ws: 6, hs: 3 });
      }
    }
    if (!lod) {
      for (let i = 0; i < 10; i++) F.rect((i - 4.5) * 0.22, 0.9, 0.18, 0.204, 1.9, P.walnut, { k: i % 2 ? 1.51 : 1.22 });
      for (let i = 0; i < 11; i++) F.tri([0, 2.8, 0.18], [...rund[i], 0.18], [...rund[i + 1], 0.18], P.walnut, { k: i % 2 ? 1.48 : 1.18 });
    }
    for (let i = 0; i < 3; i++) F.box(0, 0, 0.5 + i * 0.5, 2.8 + i * 0.3, 0.9 - i * 0.3, 1, P.stone, { skip: 'b' });
    F.box(0, 5.2, 0.45, 1.7, 2.1, 1.2, quader, { skip: 'f' });
    b.at(0, 5.2, 1.05, 0, () => burgmauer(b, 1.7, 2.1, () => 0, 48));
    F.box(0, 5.08, 0.45, 1.88, 0.16, 1.26, P.stone);
    F.frust(0, 7.3, 0.45, 2.1, 1.6, 1.5, 0.2, 0.9, ziegel);
    for (const s of [-1, 1]) F.frust(s * 0.6, 4.6, 0.2, 0.3, 0.3, 0.3, 0.9, 0.6, quader);
  });
  // Flügel links mit langem Dach
  F.box(-9.6, 0, -5.4, 9, 5.4, 5.4, mauer, { skip: 'tbf', g: [0.84, 1.04] });
  b.at(-9.6, 0, -2.7, 0, () => burgmauer(b, 9, 5.4, () => 0, 75));
  b.gable(-9.6, 5.4, -5.4, 9, 5.4, 3.6, ziegel, { axis: 'x', giebel: mauer, og: 0.3 });
  b.at(-9.6, 0, -2.7, 0, () => { for (const x of [-2.8, 0, 2.8]) b.win(x, 2.6, 0.9, 1.5, { cross: 1, frame: P.frame }); });
  // großes Haus dahinter: unten Mauerwerk, darüber zwei Geschosse Fachwerk
  b.at(-6.4, 0, -10.8, 0, () => {
    F.box(0, 0, 0, 12, 7.4, 7, mauer, { skip: 'b' });
    F.box(0, 7.4, 0, 12.3, 5, 7.3, P.wall[6], { skip: 'b' });
    b.at(0, 7.4, 3.65, 0, () => b.sides(12.3, 7.3, (breite, seite) => {
      const n = seite === 'f' ? 7 : 4;
      fachwerk(b, breite - 0.1, 2.5, n, i => i % 2 === 1);
      b.at(0, 2.5, 0, 0, () => fachwerk(b, breite - 0.1, 2.5, n, i => i % 2 === 1));
    }, 'frl'));
    b.hip(0, 12.4, 0, 12.3, 7.3, 4.9, ziegel, { oe: 0.5 });
    for (const x of [-2.6, 3]) b.chimney(x, 15.6, -0.6, 1.9, P.brick);
  });
  // Eckturm rechts
  b.at(10.2, 0, -5.6, 0, () => {
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * Math.PI / 2, () => burgmauer(b, 5.6, 9.6, turm, 27 + i, 5.2));
    for (const y of [3.4, 6.6]) scharte(0, y, 0.34, 1.3, turm);
    b.at(0, 0, 0, Math.PI / 2, () => scharte(0, 5.4, 1.35, 0.36, turm));
    F.box(0, 9.35, 0, 5.52, 0.25, 5.52, P.stone, { skip: 't' });
    F.box(0, 9.6, 0, 5.7, 3.1, 5.7, P.wall[6]);
    b.at(0, 9.6, 2.85, 0, () => b.sides(5.7, 5.7, breite => fachwerk(b, breite - 0.08, 3.1, 3, i => i === 1), 'frlk'));
    b.hip(0, 12.7, 0, 5.7, 5.7, 4.6, P.roof[1], { oe: 0.45 });
    G.ball(0, 17.4, 0, 0.2, P.gold, { ws: 8, hs: 5 });
  });
});

// Malente, Holzbergturm (2020): offenes Gerüst aus verzinktem Stahl mit Kreuzstreben, innen laufen die Treppen im Zickzack nach oben.
// Die Plattform liegt unter einem flachen, überstehenden Zeltdach. Höhe wie in echt, 30 m.
export const holzbergturm = bauwerk(12, 12, 30, b => {
  const { F, lod } = b;
  const stahl = 0xa9b0b5;
  const dunkel = 0x7b838a;
  b.at(0, 0, -5.9, 0, () => {
    F.box(0, 0, 0, 8.4, 0.3, 8.4, P.concrete, { skip: 'b' });
    const n = 6;
    const h = 4.2; // Geschoss
    const y0 = 0.3;
    const oben = y0 + n * h; // Plattform
    const r = y => 3.3 - (y / oben) * 0.55; // halbe Breite, nach oben etwas schmaler
    const ecke = (i, y) => [[-1, 1], [1, 1], [1, -1], [-1, -1]][i % 4].map(s => s * r(y));
    const stab = ([x0, z0], ya, [x1, z1], yb, d, farbe = stahl, o = {}) => F.rod([x0, ya, z0], [x1, yb, z1], d, farbe, { seg: 4, ...o });
    for (let i = 0; i < 4; i++) {
      stab(ecke(i, 0), y0, ecke(i, oben + 3.2), oben + 3.2, 0.2);
      for (let k = 0; k < n; k++) {
        const [ya, yb] = [y0 + k * h, y0 + (k + 1) * h];
        stab(ecke(i, yb), yb, ecke(i + 1, yb), yb, 0.13);
        stab(ecke(i, ya), ya, ecke(i + 1, yb), yb, 0.075);
        stab(ecke(i + 1, ya), ya, ecke(i, yb), yb, 0.075);
      }
    }
    // Treppen: je Geschoss zwei Läufe mit Podest
    for (let k = 0; k < n; k++) {
      const y = y0 + k * h;
      for (const s of [-1, 1]) {
        const [ya, yb] = s < 0 ? [y, y + h / 2] : [y + h / 2, y + h];
        const zz = s * 0.85;
        const x = [-1.7 * -s, 1.7 * -s];
        F.extrude([[x[0], ya], [x[1], yb], [x[1], yb - 0.3], [x[0], ya - 0.3]], zz - 0.6, zz + 0.6, dunkel);
        if (!lod) for (const q of [-0.55, 0.55]) {
          F.rod([x[0], ya + 1, zz + q], [x[1], yb + 1, zz + q], 0.045, stahl, { seg: 4 });
          for (const t of [0.04, 0.5, 0.96]) F.box(x[0] + (x[1] - x[0]) * t, ya + (yb - ya) * t - 0.1, zz + q, 0.06, 1.1, 0.06, stahl, { skip: 'tb' });
        }
      }
      F.box(2.05, y + h / 2 - 0.12, 0, 0.8, 0.12, 2.9, dunkel);
      if (k) F.box(-2.05, y - 0.12, 0, 0.8, 0.12, 2.9, dunkel);
    }
    // Plattform mit Geländer und Dach
    F.box(0, oben - 0.1, 0, 6.6, 0.25, 6.6, dunkel);
    b.at(0, oben + 0.15, 3.25, 0, () => b.sides(6.5, 6.5, () => {
      F.box(0, 1.05, -0.03, 6.5, 0.1, 0.1, stahl);
      for (let i = 0; i <= (lod ? 4 : 16); i++) F.box((i / (lod ? 4 : 16) - 0.5) * 6.4, 0, -0.03, 0.06, 1.05, 0.06, stahl);
    }));
    F.box(0, oben + 3.1, 0, 7.6, 0.25, 7.6, stahl);
    F.frust(0, oben + 3.35, 0, 8, 8, 0.3, 0.3, 1.25, dunkel, { skip: 't' });
  });
});

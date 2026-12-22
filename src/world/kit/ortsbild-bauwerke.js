// Echte Bauwerke für Brunnenplätze, die vorher nur Häuserzeilen zeigten (Wunsch des Eigentümers, 22.12.2026: „Jede Stadt
// sollte markante Orte bekommen“). Quellen und Fotos stehen in plan/ORTE.md. Kleine Denkmäler sind größer als in echt,
// damit man sie aus dem Auto erkennt. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die
// Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { PAL as P } from './palette.js';
import { teil } from './ortsbild-bau.js';
import { tube } from './mensch.js';
import { loft } from './wahrzeichen-formen.js';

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
export const verruecktesHaus = teil(20, 14, 14.1, b => {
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
      b.at(0, 0, gz, 0, () => b.win(x, knie + 0.5, gw * 0.46, 1.1, { cross: 0 }));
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
    b.xf([0, 2.9, d / 2 + 0.13], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.36, 0.11, P.crown[2], { seg: 12, tube: 5 }));
    b.at(-6.3, 0.05, d / 2 + 0.6, 0, () => {
      F.cyl(0, 0, 0, 0.26, 0.36, 0.55, P.roof[0], { seg: 10 });
      F.cyl(0, 0.55, 0, 0.09, 0.07, 1.1, P.trunk, { seg: 6 });
      for (let i = 0; i < 7; i++) b.at(0, 1.6, 0, (i * TAU) / 7, () => {
        F.extrude([[0, -0.05], [0.5, 0.22], [1.05, -0.35], [0.52, 0.38], [0, 0.1]], -0.07, 0.07, P.crown[i % 2]);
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
const BRONZE = 0x5f5e45;
const BRONZE_HELL = 0x8f8a63;

/** Schwert, Spitze unten im Fels: h über dem Boden, Breite der Klinge, Art des Knaufs (Zahl der Lappen, 0: Dreieck). */
function schwert(b, h, breit, lappen) {
  const { G, lod } = b;
  const u = h / 14;
  const parier = h * 0.68;
  const r = breit / 2;
  const t = breit * 0.17;
  // Klinge mit Hohlkehle: zwischen den beiden Schneiden liegt die Kehle tiefer. Nach unten wird sie schmaler
  const kehle = lod ? [[-r * 0.4, t], [r * 0.4, t]] : [[-r * 0.5, t], [-r * 0.32, t], [-r * 0.24, t * 0.4], [r * 0.24, t * 0.4], [r * 0.32, t], [r * 0.5, t]];
  const quer = k => [[-r * k, 0], ...kehle.map(([x, z]) => [x * k, z]), [r * k, 0], ...kehle.map(([x, z]) => [-x * k, -z])];
  loft(G, [[quer(0.72), -0.6], [quer(1), parier]], BRONZE, { bottom: true, g: [0.86, 1.1] });
  // Parierstange, gewickelter Griff, obere Stange und Knauf
  G.rbox(0, parier, 0, breit * 2.6, 0.56 * u, breit * 0.62, 0.28 * u, BRONZE_HELL, { bottom: true });
  const g0 = parier + 0.55 * u;
  const g1 = h - 1.75 * u;
  G.lathe(0, g0, 0, [[r * 0.5, 0], [r * 0.6, (g1 - g0) / 2], [r * 0.48, g1 - g0]], BRONZE, { sz: 0.7, seg: lod ? 6 : 10 });
  if (!lod) for (let i = 1; i < 6; i++) G.lathe(0, g0 + (i * (g1 - g0)) / 6 - 0.07 * u, 0, [[r * 0.58, 0], [r * 0.68, 0.07 * u], [r * 0.58, 0.14 * u]], BRONZE_HELL, { sz: 0.74, seg: 10, bottom: true });
  G.rbox(0, g1, 0, breit * 2, 0.45 * u, breit * 0.6, 0.22 * u, BRONZE_HELL, { bottom: true });
  const y = g1 + 0.44 * u;
  if (!lappen) G.extrude([[-r * 1.8, y], [r * 1.8, y], [r * 1.6, y + 0.35 * u], [0, h], [-r * 1.6, y + 0.35 * u]], -breit * 0.26, breit * 0.26, BRONZE);
  else for (let i = 0; i < lappen; i++) {
    const v = i - (lappen - 1) / 2;
    const viele = lappen > 3;
    const hoch = (h - y) * (1 - Math.abs(v) * (viele ? 0.19 : 0.3));
    G.ball(v * breit * (viele ? 0.36 : 0.56), y, 0, hoch, BRONZE, { sx: (breit * (viele ? 0.25 : 0.38)) / hoch, sz: (breit * 0.3) / hoch, lat: [0, Math.PI / 2], ws: lod ? 6 : 10, hs: lod ? 3 : 5 });
  }
}

export const schwerterImFels = teil(18, 13, 15.2, b => {
  const { F, lod } = b;
  // rund geschliffener Fels am Fjord, aus flachen Kuppen
  for (const [x, z, r, h, k] of [[0.6, -6.6, 6.2, 2.5, 1], [-5, -6.2, 4, 1.7, 0.93], [5.4, -6.4, 3.6, 1.5, 0.96], [-1.6, -3.6, 3.3, 1.1, 1.05], [3.2, -3.4, 2.8, 0.8, 0.9]]) {
    F.ball(x, 0, z, r, FELS, { sy: h / r, sz: 0.96, lat: [0, Math.PI / 2], ws: lod ? 8 : 13, hs: lod ? 2 : 4, facet: true, a0: x, k });
  }
  b.at(3.4, 1.4, -6.6, -0.12, () => schwert(b, 13.7, 2, 3));
  b.at(-1.7, 1.7, -7.4, 0.1, () => schwert(b, 10.6, 1.6, 5));
  b.at(-6, 1, -6, 0.22, () => schwert(b, 9.8, 1.55, 0));
});

// Słubice, Wikipedia-Denkmal: Vier Figuren stehen im Kreis und halten die Weltkugel aus Puzzleteilen hoch. Oben fehlen ein
// paar Teile, denn die Enzyklopädie wird nie fertig. In echt ist es 2,5 m hoch, hier gut dreimal so groß.
const MESSING = 0xb08c4c;
const MESSING_DUNKEL = 0x7d6238;

/** Figur auf (0, 0, 0), Blick nach +z, die Arme tragen etwas über dem Kopf. h: Höhe bis zum Scheitel. */
function traeger(b, h, frau) {
  const { F, lod } = b;
  const p = pts => pts.map(q => q.map(v => v * h));
  const r = list => list.map(q => (typeof q === 'number' ? q * h : q.map(v => v * h)));
  const o = { seg: lod ? 5 : 8 };
  b.organisch(() => {
    for (const s of [-1, 1]) {
      tube(F, p([[s * 0.13, 0, 0], [s * 0.12, 0.13, -0.01], [s * 0.115, 0.27, 0.025], [s * 0.085, 0.5, 0]]), r([0.042, 0.056, 0.055, 0.095]), MESSING, o);
      F.ball(s * 0.14 * h, 0.02 * h, 0.045 * h, 0.055 * h, MESSING, { sy: 0.7, sz: 1.6, ws: 6, hs: 4 });
      tube(F, p([[s * 0.145, 0.8, 0], [s * 0.225, 0.94, 0.03], [s * 0.17, 1.15, 0.05]]), r([0.062, 0.048, 0.036]), MESSING, { ...o, capB: true });
    }
    tube(F, p([[0, 0.44, 0], [0, 0.53, 0], [0, 0.64, 0.012], [0, 0.77, 0.01], [0, 0.85, 0]]), r([[0.12, 0.085], [frau ? 0.145 : 0.13, 0.095], [frau ? 0.105 : 0.12, 0.078], [0.165, 0.098], [0.07, 0.06]]), MESSING, { ...o, side: [1, 0, 0], capA: 'flach' });
    tube(F, p([[0, 0.83, 0], [0, 0.9, 0.01]]), r([0.052, 0.046]), MESSING, o);
    F.ball(0, 0.945 * h, 0.02 * h, 0.07 * h, MESSING, { sy: 1.2, ws: lod ? 7 : 10, hs: lod ? 5 : 7 });
    if (frau) F.ball(0, 0.955 * h, -0.025 * h, 0.078 * h, MESSING_DUNKEL, { sy: 1.25, ws: 8, hs: 5 });
    else F.ball(0, 0.985 * h, 0, 0.069 * h, MESSING_DUNKEL, { sy: 0.8, ws: 8, hs: 5 });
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
    F.rod(auf(la, lo, 0.95), auf(la, lo, 1.006), r * 0.125, MESSING_DUNKEL, { seg: 12, caps: 'end' });
    F.rod(auf(la, lo, 0.95), auf(la, lo, 1.02), r * 0.098, MESSING, { seg: 12, caps: 'end' });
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

export const wikipediaDenkmal = teil(11, 11, 10.4, b => {
  const { F, G, lod } = b;
  b.at(0, 0, -5.4, 0, () => {
    F.box(0, 0, 0, 7.4, 0.3, 7.4, P.concrete);
    F.box(0, 0.3, 0, 5.4, 0.3, 5.4, P.stone);
    F.box(0, 0.6, 0, 4.2, 1.7, 4.2, P.granite);
    F.box(0, 2.3, 0, 4.5, 0.25, 4.5, P.stone);
    // Tafeln mit der Widmung an alle, die freiwillig mitschreiben
    b.at(0, 0, 2.1, 0, () => b.sides(4.2, 4.2, () => {
      G.box(0, 0.85, 0.03, 2.6, 1.2, 0.08, P.brass);
      if (!lod) for (let i = 0; i < 5; i++) G.box(0, 1.8 - i * 0.2, 0.075, i % 2 ? 1.7 : 2.1, 0.07, 0.02, MESSING_DUNKEL);
    }));
    for (let i = 0; i < 4; i++) b.at(0, 2.55, 0, i * Math.PI / 2 + Math.PI / 4, () => b.at(0, 0, 1.2, 0, () => traeger(b, 4, i % 2)));
    b.at(0, 8.25, 0, -TAU / 16, () => puzzlekugel(b, 2.1));
  });
});

// Eschborn: der größte Stuhl Deutschlands, 25 m hoch, aus Holz und leuchtend rot gestrichen. Er steht seit 2005 dort.
export const riesenstuhl = teil(15, 14, 25.2, b => {
  const { F, lod } = b;
  const rot = P.red;
  const r = 0.16;
  const sitz = 11.8;
  const kante = (x, y, z, w, h, d) => (lod ? F.box(x, y, z, w, h, d, rot) : F.rbox(x, y, z, w, h, d, r, rot, { seg: 2, bottom: true }));
  b.at(0, 0, -7, 0, () => {
    for (const s of [-1, 1]) {
      // Vorderbeine werden zum Fuß hin schmaler, die Hinterbeine gehen oben schräg in die Lehne über
      F.frust(s * 6, 0, 5.2, 1.05, 1.05, 1.4, 1.4, sitz, rot);
      F.frust(s * 6, 0, -5.2, 1.05, 1.05, 1.4, 1.4, sitz, rot);
      b.xf([s * 6, sitz - 0.2, -5.2], [-0.07, 0, 0], 1, () => F.frust(0, 0, 0, 1.4, 1.4, 1.15, 0.95, 13.5, rot));
      kante(s * 6, 4.1, 0, 0.6, 0.95, 9.6);
      kante(s * 6, sitz - 1.7, 0, 0.7, 1.7, 9.6);
    }
    for (const z of [-5.2, 5.2]) kante(0, sitz - 1.7, z, 11, 1.7, 0.7);
    kante(0, 5.6, 5.2, 11.2, 0.95, 0.6);
    kante(0, 5.6, -5.2, 11.2, 0.95, 0.6);
    kante(0, sitz, 0.35, 14.4, 0.85, 12.6);
    // Lehne: drei breite Querbretter
    b.xf([0, sitz - 0.2, -5.2], [-0.07, 0, 0], 1, () => {
      for (const [y, h] of [[3.2, 1.7], [6.8, 1.7], [10.3, 2.6]]) kante(0, y, 0, 11.2, h, 0.55);
    });
  });
});

// Warschau, der Altstadtmarkt, wie man ihn hinter der Syrenka sieht: die acht bunten Bürgerhäuser der Südseite mit ihren gemalten
// Bändern, rechts das gelbe Haus mit dem Löwen an der Ecke, dahinter der rosa Kirchturm mit der grünen Haube.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird gleich im Maßstab des Spiels, etwa 0,7 der echten Größe. +z zeigt zum Platz, die Häuser stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { fenster, gaube, haus } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const ziegel = (rot, dunkel) => mix(mix(mix(DECKE.rot, DECKE.dunkelrot, rot), HOLZ.laerche, 0.42), P.ink, dunkel);
const FARBE = {
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.3), creme: mix(FASSADE.weiss, FASSADE.creme, 0.5), braunholz: mix(HOLZ.dunkel, P.ink, 0.5), sims: mix(STEIN.bruch, HOLZ.eiche, 0.4), rinne: mix(FASSADE.stahl, HOLZ.schwarz, 0.4),
  olive: mix(DECKE.gras, HOLZ.eiche, 0.62), pfeiler: mix(STEIN.hellsand, LACK.lachs, 0.2), grau: mix(FASSADE.kalk, FASSADE.zink, 0.35), gelb: mix(LACK.sonne, STEIN.hellsand, 0.5), apricot: mix(PUTZ.ocker[1], LACK.lachs, 0.2), fries: mix(LACK.lachs, DECKE.rot, 0.2),
  feld: mix(LACK.ocker, LACK.sonne, 0.4), orange: mix(LACK.lachs, LACK.ocker, 0.3), dunkel: mix(HOLZ.dunkel, P.ink, 0.45), ranke: mix(STEIN.bruch, FASSADE.kiesel, 0.35), taube: mix(LACK.himmel, LACK.taube, 0.35), nachtblau: mix(LACK.taube, P.ink, 0.45), blau: mix(LACK.kornblume, FASSADE.zink, 0.5),
  braun: mix(HOLZ.eiche, FASSADE.muschel, 0.25), mokka: mix(HOLZ.eiche, HOLZ.teer, 0.35), zierrat: mix(STEIN.hellsand, LACK.sonne, 0.2), holztor: mix(HOLZ.ochsenblut, HOLZ.dunkel, 0.45), rosa: mix(mix(LACK.rosa, FASSADE.weiss, 0.52), PUTZ.ocker[1], 0.25), gruen: mix(LACK.tanne, LACK.salbei, 0.5), malbraun: mix(HOLZ.laerche, LACK.weinrot, 0.25),
  stahlgrau: mix(mix(FASSADE.zink, FASSADE.beton, 0.5), FASSADE.rosenstein, 0.15), loewe: mix(LACK.sonne, STEIN.hellsand, 0.42), fuge: mix(mix(LACK.sonne, STEIN.hellsand, 0.42), LACK.lachs, 0.4), pfirsich: mix(PUTZ.land[2], LACK.lachs, 0.12), tuch: mix(LACK.weinrot, LACK.geranie, 0.3), kleid: mix(FASSADE.weiss, FASSADE.frost, 0.6), haut: mix(STEIN.tufflicht, HOLZ.honig, 0.25),
  stein: mix(STEIN.kalk, STEIN.granit, 0.3), sockel: mix(STEIN.granit, STEIN.bruch, 0.5), brand: mix(FASSADE.weiss, FASSADE.creme, 0.7), blech: mix(DECKE.kupfer, DECKE.schiefer, 0.6), schiefer: mix(DECKE.zinn, P.ink, 0.1), gaube: mix(DECKE.schiefer, P.ink, 0.45), backstein: mix(LACK.lachs, LACK.rosa, 0.4), haube: mix(DECKE.kupfer, DECKE.schiefer, 0.15),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(P.glassDark, P.ink, 0.45), licht: FASSADE.licht, eisen: mix(P.darkMetal, P.ink, 0.4), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss: wo jedes Haus beginnt und endet -----------------------------------------------------------------------------
const X = [-23.2, -16.66, -10.16, -5.04, 0.79, 5.83, 11.27, 17.37, 23.2];
const TIEF = 10.6;
const reihe = (nr, h, vorn) => b => haus(b, { x0: X[nr], x1: X[nr + 1], tief: TIEF, sims: FARBE.sims, rinne: FARBE.rinne, ...h }, (r, y) => vorn(b, r, y));

/** Gitter aus Fenstern: spalten = Mitten, zeilen = [y, h, o?]. */
function gitter(b, spalten, zeilen, w, o) {
  for (const [y, h, eigen] of zeilen) for (const x of spalten) fenster(b, x, y, w, h, { ...o, ...eigen });
}
/** Waagerechte Leiste vor der Wand, Unterkante bei y. */
const leiste = (b, x, y, w, h, vor, farbe) => b.F.box(x, y, vor / 2 - 0.005, w, h, vor + 0.01, farbe, { skip: 'k', bottom: true });
/** Flache gemalte Form auf der Wand; Schicht 1, 2, 3 … liegt jeweils etwas weiter vorn. */
const mal = (b, x, y, punkte, schicht, farbe) => b.F.extrude(outward(punkte.map(([px, py]) => [x + px, y + py])), 0, 0.004 + schicht * 0.012, farbe, FLACH);
const feld = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
const rund = (rx, ry, n = 10, dy = 0) => circle(1, n).map(([px, py]) => [px * rx, py * ry + dy]);
/** Bogentür oder Bogenfenster mit steinernem Rand. o: { rand, farbe, tor, licht, unten } */
function bogen(b, x, w, y, h, o) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 8;
  const { rand = 0.2, farbe = FARBE.stein, tor = FARBE.tief } = o;
  F.extrude(arch(x, w + 2 * rand, y ? y - 0.1 : 0, h + rand + (y ? 0.1 : 0), n), 0, 0.07, farbe, { caps: 'f', bottom: !!y });
  F.extrude(arch(x, w, y + 0.02, h - 0.02, n), 0.07, 0.082, tor, FLACH);
  if (o.licht) G.extrude(arch(x, w - 0.22, y + 0.14, h - 0.26, n), 0.082, 0.095, FARBE.glas, { ...FLACH, licht: true });
  else if (!lod) F.box(x, y + 0.02, 0.09, 0.05, h - w / 2, 0.03, FARBE.eisen, { skip: 'kb' });
}
/** Kamin auf der Brandmauer zwischen zwei Dächern. */
function kamin(b, x, w, y0, y1, zv, zh = -7) {
  const { F } = b;
  F.box(x, y0, (zv + zh) / 2, w, y1 - y0, zv - zh, FARBE.brand, { skip: 'b' });
  b.dach(() => F.box(x, y1, (zv + zh) / 2, w + 0.16, 0.14, zv - zh + 0.16, FARBE.blech, { bottom: true }));
}
/** Dachluke mit Blechdeckel. */
function luke(b, x, y, z) {
  const { F } = b;
  b.at(x, 0, z, 0, () => {
    F.box(0, y - 0.3, -0.4, 0.86, 0.85, 0.8, FARBE.gaube, { skip: 'kbt' });
    b.G.rect(0, y + 0.12, 0.012, 0.6, 0.3, FARBE.glas, { licht: true });
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.12, y + 0.5], [-0.12, y + 0.6], [1.15, y + 1.5], [1.15, y + 1.38]]), -0.52, 0.52, FARBE.schiefer, { bottom: true })));
  });
}

// ---- Olivgrün: Lisenen und Gurte aus hellem Putz, links ums Eck geht es weiter -------------------------------------------------------
const olivesHaus = reihe(0, { traufe: 12, first: 15.6, wand: FARBE.olive, dach: ziegel(0.35, 0.06), walm: 3.6 }, (b, r) => {
  const { F, lod } = b;
  const { pfeiler, weiss, sims, stein, dunkel, brand } = FARBE;
  const lisenen = l => { for (const [x, w] of l) F.box(x, 0.3, 0.03, w, 11.3, 0.09, pfeiler, { skip: 'kb' }); };
  const gurte = w => { for (const y of [3.72, 7.05, 9.66]) leiste(b, 0, y, w, 0.2, 0.11, pfeiler); };
  lisenen([[-r + 0.26, 0.52], [-0.97, 0.58], [1, 0.56], [r - 0.14, 0.28]]);
  gurte(2 * r - 0.02);
  gitter(b, [-2, 0.02], [[1.37, 1.57], [4.48, 1.56], [7.62, 1.46], [10.2, 1.12, { quer: 2 }]], 0.78, { holz: weiss, quer: 3 });
  fenster(b, 2.06, 4.48, 0.8, 1.56, { holz: weiss, quer: 3 });
  fenster(b, 2.06, 7.62, 0.8, 1, { holz: weiss, quer: 2 });
  fenster(b, 2.06, 10.3, 0.76, 0.76, { holz: weiss, quer: 1 });
  for (const y of [4.28, 7.42, 10.12]) leiste(b, 2.06, y, 1.4, 0.12, 0.14, sims);
  // das Portal: zwei Säulen, Gebälk und die Bogentür
  F.box(2.06, 0, 0.08, 1.86, 2.9, 0.18, stein, { skip: 'kb' });
  for (const s of [-1, 1]) F.box(2.06 + s * 0.76, 0.02, 0.2, 0.24, 2.6, 0.14, stein, { skip: 'kb' });
  leiste(b, 2.06, 2.78, 2.02, 0.26, 0.34, sims);
  F.extrude(arch(2.06, 0.92, 0.02, 2.4, lod ? 4 : 8), 0.17, 0.182, dunkel, FLACH);
  leiste(b, 0, 0, 2 * r - 0.02, 0.32, 0.13, FARBE.sockel);
  // die linke Seite, wie vorn gegliedert
  b.at(-r, 0, -TIEF / 2, -Math.PI / 2, () => {
    lisenen([[-5.02, 0.52], [-1.7, 0.56], [1.7, 0.56], [5.02, 0.52]]);
    gurte(TIEF - 0.02);
    gitter(b, [-3.36, 0, 3.36], [[1.37, 1.57], [4.48, 1.56], [7.62, 1.46], [10.2, 1.12, { quer: 2 }]], 0.78, { holz: weiss, quer: 3 });
    leiste(b, 0, 0, TIEF - 0.02, 0.32, 0.13, FARBE.sockel);
  });
  // hinten auf dem Dach der kleine Aufbau mit eigenem Dach
  b.at(r - 1.3, 0, 0, 0, () => {
    F.box(0, 13.4, -5.6, 2.58, 2.6, 4.4, brand, { skip: 'btr' });
    F.rect(0.3, 14.95, -3.385, 0.44, 0.5, dunkel);
    const kante = (v, y) => [[[-1.29 - v, -7.8 - v], [1.29, -7.8 - v], [1.29, -3.4 + v], [-1.29 - v, -3.4 + v]], y];
    b.dach(() => loft(F, [kante(0.3, 15.86), kante(0.3, 15.98), [[[0.6, -6.2], [1.29, -6.2], [1.29, -5], [0.6, -5]], 17.6]], ziegel(0.35, 0.06), { bottom: true }));
  });
  luke(b, 1.7, 13.2, -1.7);
});

// ---- Grau mit gelben Ecken: der Fries mit den Schiffen und oben der Aufbau mit drei Fenstern ----------------------------------------------
const schiffhaus = reihe(1, { traufe: 14.5, first: 17.9, wand: FARBE.grau, dach: ziegel(0.5, 0.08), sims: FARBE.sims }, (b, r) => {
  const { F, G, lod } = b;
  const { gelb, apricot, fries, dunkel, sims, creme, glas, brand, eisen, weiss, tief } = FARBE;
  const spalten = [-1.9, -0.06, 1.76];
  F.rect(0, 0, 0.012, 2 * r - 0.02, 3.44, apricot);
  leiste(b, 0, 3.44, 2 * r - 0.02, 0.1, 0.08, dunkel);
  // Ecksteine: abwechselnd lang und kurz
  for (const s of [-1, 1]) {
    F.box(s * (r - 0.24), 3.56, 0.02, 0.46, 8.94, 0.06, gelb, { skip: 'kb' });
    if (!lod) for (let i = 0; i < 11; i++) F.box(s * (r - 0.55), 3.6 + i * 0.82, 0.02, 0.18, 0.4, 0.06, gelb, { skip: 'k', bottom: true });
  }
  gitter(b, spalten, [[4.13, 1.72], [7.4, 1.48], [10.3, 1.4]], 0.92, { rahmen: gelb, rand: 0.2, holz: dunkel, quer: 3 });
  for (const x of spalten) {
    for (const y of [6.42, 9.36, 12.16]) leiste(b, x, y, 1.62, 0.11, 0.13, sims);
    for (const y of [3.84, 7.12, 10.02]) leiste(b, x, y, 1.36, 0.09, 0.11, sims);
  }
  // der Fries: helle Zeichnung auf rotem Grund, zwei Sterne und zwei Segelschiffe
  F.rect(0, 12.5, 0.02, 2 * r - 0.04, 1.6, fries);
  leiste(b, 0, 12.4, 2 * r - 0.02, 0.12, 0.07, gelb);
  gitter(b, spalten, [[12.86, 0.8, { quer: 1 }]], 0.86, { rahmen: gelb, rand: 0.13, holz: dunkel });
  for (const x of [-2.86, 2.76]) {
    mal(b, x, 13.3, rund(0.3, 0.3, lod ? 6 : 12), 2, creme);
    if (!lod) { mal(b, x, 13.3, rund(0.22, 0.22, 10), 3, fries); mal(b, x, 13.3, [[0, -0.27], [0.06, -0.06], [0.27, 0], [0.06, 0.06], [0, 0.27], [-0.06, 0.06], [-0.27, 0], [-0.06, -0.06]], 4, creme); }
  }
  for (const x of [-0.98, 0.86]) {
    mal(b, x, 12.86, [[-0.2, 0], [0.22, 0], [0.3, 0.2], [-0.28, 0.16]], 2, creme);
    mal(b, x, 12.86, [[-0.18, 0.24], [0.2, 0.24], [0.13, 0.5], [0.18, 0.78], [-0.12, 0.78], [-0.08, 0.5]], 2, creme);
    if (!lod) mal(b, x, 12.86, feld(0.035, 1.05), 3, fries);
  }
  // unten das Bogenfenster, die Tür mit dem Steinrand, ein kleines Gitterfenster
  bogen(b, -0.96, 1.26, 0.75, 1.75, { rand: 0.1, farbe: dunkel, tor: tief, licht: true });
  bogen(b, 1.16, 0.88, 0, 2.3, { rand: 0.27 });
  F.box(2.52, 1.7, 0.02, 0.56, 0.62, 0.06, FARBE.stein, { skip: 'k', bottom: true });
  F.rect(2.52, 1.8, 0.055, 0.36, 0.42, tief);
  // die Brandmauer rechts steht hell über den Nachbarn
  b.at(r, 0, 0, Math.PI / 2, () => F.extrude(outward([[0.02, 10.5], [TIEF - 0.02, 10.5], [TIEF - 0.02, 14.5], [TIEF / 2, 17.74], [0.02, 14.6]]), 0.005, 0.03, brand, FLACH));
  // der Aufbau: Wände, drei Fenster, das eigene Dach zwischen zwei Kaminen
  b.at(0.48, 0, 0, 0, () => {
    const [h, zv, zh] = [2.76, -3.9, -6.9];
    F.box(0, 16.6, (zv + zh) / 2, 2 * h, 2.98, zv - zh, brand, { skip: 'bt' });
    b.at(0, 0, zv, 0, () => {
      for (const x of [-1.62, 0, 1.62]) fenster(b, x, 17.62, 0.94, 1.56, { holz: dunkel, quer: 3 });
      leiste(b, 0, 19.34, 2 * h + 0.1, 0.16, 0.2, eisen);
    });
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-zv - 0.28, 19.42], [(-zv - zh) / 2, 20.72], [-zh + 0.28, 19.42], [-zh + 0.28, 19.56], [(-zv - zh) / 2, 20.88], [-zv - 0.28, 19.56]]), -h + 0.02, h - 0.02, ziegel(0.5, 0.08), { bottom: true })));
    for (const s of [-1, 1]) kamin(b, s * (h - 0.3), 0.62, 19.3, 21.2, -4.6, -6.2);
    if (!lod) {
      // die Wetterfahne auf dem rechten Kamin
      F.rod([h - 0.3, 21.3, -4.8], [h - 0.3, 23.1, -4.8], 0.04, eisen, { seg: 5, caps: true });
      F.rod([h - 0.85, 22.3, -4.8], [h + 0.25, 22.3, -4.8], 0.03, eisen, { seg: 4, caps: true });
      F.extrude(outward([[h - 0.8, 22.68], [h + 0.2, 22.68], [h + 0.2, 22.96], [h - 0.55, 22.96]]), -4.83, -4.77, eisen);
    }
  });
  luke(b, -0.1, 15.85, -2.2);
  if (!lod) G.rect(2.52, 1.84, 0.066, 0.3, 0.34, glas, { licht: true });
  leiste(b, 0, 0, 2 * r - 0.02, 0.22, 0.1, weiss);
});

// ---- Creme mit gemalten Bändern ---------------------------------------------------------------------------------------------------------
const bandhaus = reihe(2, { traufe: 11.4, first: 16.9, wand: FARBE.creme, dach: ziegel(0.6, 0.1), sims: FARBE.sims }, (b, r) => {
  const { F, G, lod } = b;
  const { feld: ocker, orange, dunkel, ranke, taube, nachtblau, haut, tuch, blau, sims, stein, glas, tief } = FARBE;
  const spalten = [-1.68, -0.18, 1.32];
  gitter(b, spalten, [[3.86, 1.36], [6.8, 1.34], [9.36, 1.24]], 0.8, { rahmen: dunkel, rand: 0.13, holz: dunkel, quer: 3 });
  const zwischen = [-2.4, -0.93, 0.57, 2.12];
  // die drei Bänder: ockerfarbene Felder unter den Fenstern, dazwischen kleine orange; im mittleren sitzen Bildnisse
  for (const [k, [y, h]] of [[3, 0.6], [5.76, 0.78], [8.6, 0.5]].entries()) {
    F.rect(0, y - 0.07, 0.012, 2 * r - 0.04, h + 0.14, sims);
    F.rect(0, y - 0.03, 0.02, 2 * r - 0.04, h + 0.06, FARBE.creme);
    for (const x of spalten) {
      F.rect(x, y + 0.03, 0.03, 1.06, h - 0.06, ocker);
      if (k === 1) {
        mal(b, x, y + h / 2, rund(0.32, 0.32, lod ? 6 : 12), 3, nachtblau);
        if (!lod) { mal(b, x, y + h / 2, [[-0.22, -0.26], [0.22, -0.26], [0.14, 0.02], [-0.14, 0.02]], 4, x < 0 ? blau : tuch); mal(b, x, y + h / 2, rund(0.1, 0.12, 8, 0.1), 5, haut); }
      } else if (k === 2) mal(b, x, y + h / 2, rund(0.36, 0.17, lod ? 6 : 10), 3, nachtblau);
    }
    for (const x of zwischen) F.rect(x, y + 0.05, 0.03, 0.24, h - 0.1, orange);
  }
  // Ranken zwischen den Fenstern
  for (const x of zwischen) for (const [y, h] of [[3.74, 1.86], [6.68, 1.76]]) {
    F.rect(x, y, 0.02, 0.27, h, ranke);
    if (!lod) for (let i = 0; i < 4; i++) mal(b, x, y + 0.24 + i * (h / 4), rund(0.09, 0.15, 6), 2.4, i % 2 ? FARBE.creme : nachtblau);
  }
  // unten blaugrau: kleine Tür, Bogenfenster, Bogentür
  F.rect(0, 0, 0.012, 2 * r - 0.02, 2.88, taube);
  F.box(-2.02, 0, 0.02, 0.98, 1.6, 0.06, stein, { skip: 'kb' });
  F.rect(-2.02, 0.02, 0.055, 0.8, 1.48, tief);
  bogen(b, -0.46, 1.36, 0.7, 1.5, { rand: 0.17, licht: true });
  bogen(b, 1.42, 0.92, 0, 2.26, { rand: 0.24, tor: nachtblau });
  if (!lod) G.rect(1.42, 1.86, 0.1, 0.5, 0.22, glas, { licht: true });
  luke(b, 0.2, 13.1, -1.4);
});

// ---- Blau mit braunen Rahmen -------------------------------------------------------------------------------------------------------------
const blauesHaus = reihe(3, { traufe: 11.6, first: 16.7, wand: FARBE.blau, dach: ziegel(0.45, 0.08), sims: FARBE.braun }, (b, r, y) => {
  const { F, G, lod } = b;
  const { braun, weiss, stein, zierrat, feld: ocker, gold, glas, tief, gaube: schwarz, schiefer, eisen, sims } = FARBE;
  const spalten = [-1.88, -0.12, 1.6];
  for (const x of spalten) {
    F.box(x, 3.6, 0.015, 1.26, 2.02, 0.05, braun, { skip: 'k', bottom: true });
    F.box(x, 6.2, 0.015, 1.26, 2.14, 0.05, braun, { skip: 'k', bottom: true });
    F.box(x, 8.76, 0.015, 1.26, 1.78, 0.05, braun, { skip: 'k', bottom: true });
    F.box(x, 10.8, 0.015, 1.16, 0.62, 0.05, braun, { skip: 'k', bottom: true });
    leiste(b, x, 8.32, 1.6, 0.13, 0.17, sims);
    if (x !== spalten[1]) leiste(b, x, 5.6, 1.6, 0.13, 0.17, sims);
    fenster(b, x, 3.7, 0.98, 1.44, { holz: weiss, quer: 3 });
    fenster(b, x, 6.42, 0.9, 1.44, { holz: weiss, quer: 3 });
    fenster(b, x, 8.98, 0.9, 1.3, { holz: weiss, quer: 2 });
    F.rect(x, 10.94, 0.055, 0.94, 0.34, weiss);
    G.rect(x, 11, 0.07, 0.82, 0.22, glas, { licht: b.brennt(x, 11) });
  }
  for (const q of [6.16, 8.72]) leiste(b, 0, q, 2 * r - 0.7, 0.12, 0.1, braun);
  // der gelbe Giebel über dem mittleren Fenster
  F.extrude([[-0.92, 5.58], [0.68, 5.58], [-0.12, 6.12]], 0, 0.16, ocker, { caps: 'f', bottom: true });
  mal(b, -0.12, 5.76, rund(0.13, 0.13, 8), 14, gold);
  // Ecksteine und das braune Band über dem Erdgeschoss
  for (const s of [-1, 1]) {
    F.box(s * (r - 0.13), 3.56, 0.02, 0.24, 7.6, 0.07, braun, { skip: 'kb' });
    if (!lod) for (let i = 0; i < 10; i++) F.box(s * (r - 0.34), 3.6 + i * 0.76, 0.02, 0.18, 0.38, 0.07, braun, { skip: 'k', bottom: true });
  }
  F.box(0, 2.94, 0.01, 2 * r - 0.02, 0.62, 0.05, braun, { skip: 'k', bottom: true });
  leiste(b, 0, 2.82, 2 * r - 0.02, 0.13, 0.12, weiss);
  // unten vier Pfeiler aus hellen und gelben Quadern, zwei Bogentüren und das vergitterte Fenster
  for (const [x, w] of [[-2.56, 0.6], [-1.17, 0.48], [0.9, 0.46], [2.6, 0.58]]) {
    F.box(x, 0, 0.03, w, 2.82, 0.1, stein, { skip: 'kb' });
    if (!lod) for (let i = 0; i < 6; i++) F.box(x, 0.1 + i * 0.46, 0.08, w - 0.04, 0.36, 0.08, i % 2 ? zierrat : stein, { skip: 'k', bottom: true });
  }
  for (const x of [-1.86, 1.68]) bogen(b, x, 0.78, 0, 2.1, { rand: 0.03, farbe: tief, tor: FARBE.dunkel });
  F.rect(-0.14, 0.84, 0.02, 0.94, 1.4, tief);
  G.rect(-0.14, 0.94, 0.035, 0.76, 1.2, glas, { licht: true });
  if (!lod) for (let i = 0; i < 5; i++) F.box(-0.56 + i * 0.21, 0.78, 0.1, 0.035, 1.5, 0.035, eisen, { bottom: true });
  // unten am Dach ein Streifen aus Blech mit drei Gauben
  b.dach(() => F.poly([[-r + 0.06, y(0.36) + 0.05, 0.36], [r - 0.06, y(0.36) + 0.05, 0.36], [r - 0.06, y(-1.75) + 0.05, -1.75], [-r + 0.06, y(-1.75) + 0.05, -1.75]], schiefer));
  for (const x of [-1.86, -0.1, 1.62]) gaube(b, x, y(-0.35) + 0.04, -0.35, 1.02, 1.1, { wand: schwarz, dach: schwarz, giebel: 0.42, holz: weiss });
  kamin(b, -r, 0.98, 15, 18.1, -3.9);
});

// ---- Braun mit hellen, gemusterten Rahmen -------------------------------------------------------------------------------------------------
const braunesHaus = reihe(4, { traufe: 11.4, first: 16.6, wand: FARBE.mokka, dach: ziegel(0.75, 0.14), sims: FARBE.sims }, (b, r, y) => {
  const { F, lod } = b;
  const { zierrat, dunkel, holztor, creme, sims, gaube: schwarz, blech, braunholz } = FARBE;
  const spalten = [-1.7, -0.1, 1.54];
  const rahmen = { rahmen: zierrat, rand: 0.18, holz: dunkel, quer: 3 };
  gitter(b, spalten, [[3.92, 1.42], [6.78, 1.36], [9.54, 1.16]], 0.86, rahmen);
  for (const x of spalten) {
    // über den unteren beiden Reihen ein geriffeltes Feld und ein Gesims, darunter die Bank
    for (const [q, h, oben] of [[3.92, 1.42, 0.36], [6.78, 1.36, 0.52]]) {
      F.box(x, q + h + 0.16, 0.02, 1.22, oben, 0.08, zierrat, { skip: 'k', bottom: true });
      leiste(b, x, q + h + 0.16 + oben, 1.42, 0.1, 0.2, sims);
      leiste(b, x, q - 0.3, 1.38, 0.13, 0.13, creme);
      if (!lod) for (let i = 0; i < 7; i++) F.rect(x - 0.48 + i * 0.16, q + h + 0.24, 0.066, 0.06, oben - 0.16, sims);
    }
  }
  // unten das Bogenfenster und das breite Tor aus gelbem Stein
  bogen(b, -1.08, 1.16, 0.4, 1.76, { rand: 0.16, farbe: creme, licht: true });
  const n = lod ? 4 : 8;
  F.extrude(arch(1.1, 2.04, 0, 2.62, n), 0, 0.14, zierrat, { caps: 'f' });
  F.extrude(arch(1.1, 1.2, 0.02, 2.2, n), 0.14, 0.152, holztor, FLACH);
  if (!lod) {
    // die Fugen zwischen den Quadern
    for (const s of [-1, 1]) for (const q of [0.34, 0.68, 1.02, 1.36]) F.rect(1.1 + s * 0.81, q, 0.146, 0.42, 0.045, sims);
    for (const a of [0.3, 0.75, 1.2, 1.94, 2.39, 2.84]) F.extrude(outward([[-0.022, 0.6], [0.022, 0.6], [0.022, 1.02], [-0.022, 1.02]].map(([u, v]) => [1.1 + u * Math.sin(a) + v * Math.cos(a), 1.6 - u * Math.cos(a) + v * Math.sin(a)])), 0.14, 0.15, sims, FLACH);
    F.rect(1.1, 0.02, 0.158, 0.05, 1.6, braunholz);
    F.rect(1.1, 1.6, 0.158, 1.16, 0.07, braunholz);
  }
  b.dach(() => F.poly([[-r + 0.06, y(0.36) + 0.05, 0.36], [r - 0.06, y(0.36) + 0.05, 0.36], [r - 0.06, y(-0.55) + 0.05, -0.55], [-r + 0.06, y(-0.55) + 0.05, -0.55]], blech));
  for (const x of [-1.24, 0.72]) gaube(b, x, y(-0.45) + 0.04, -0.45, 1.24, 1.3, { wand: schwarz, dach: schwarz, giebel: 0.5, holz: holztor });
  kamin(b, -r, 0.72, 15, 18.1, -3.9);
});

// ---- Rosa mit gemalten Tieren und Girlanden ------------------------------------------------------------------------------------------------
const rosaHaus = reihe(5, { traufe: 11.4, first: 17.6, wand: FARBE.rosa, dach: ziegel(0.3, 0.04), sims: FARBE.gruen }, (b, r, y) => {
  const { F, G, lod } = b;
  const { gruen, weiss, dunkel, malbraun, creme, ranke, stein, zierrat, braunholz, glas, gaube: schwarz, nachtblau, haut } = FARBE;
  const spalten = [-1.52, 0.02, 1.6];
  const zwischen = [-0.75, 0.81];
  gitter(b, spalten, [[4.17, 1.48], [7, 1.38], [9.56, 1.24]], 0.84, { rahmen: weiss, rand: 0.09, holz: dunkel, quer: 3 });
  for (const [i, x] of spalten.entries()) {
    for (const q of [5.98, 8.72]) leiste(b, x, q, 1.26, 0.13, 0.17, gruen);
    for (const q of [3.96, 6.8, 9.36]) leiste(b, x, q, 1.2, 0.09, 0.12, weiss);
    // unter der obersten Reihe grüne Felder mit Tieren, darunter dunkle Bildnisse in grünen Tafeln
    F.rect(x, 8.92, 0.02, 1.02, 0.38, gruen);
    mal(b, x, 9.1, rund(0.3, 0.09, lod ? 5 : 8), 2.4, ranke);
    mal(b, x, 6.46, [[-0.62, -0.18], [-0.46, -0.28], [0.46, -0.28], [0.62, -0.18], [0.62, 0.18], [0.46, 0.28], [-0.46, 0.28], [-0.62, 0.18]], 1.4, gruen);
    mal(b, x, 6.46, rund(0.3, 0.22, lod ? 6 : 10), 2.6, malbraun);
    if (lod) continue;
    mal(b, x - 0.28, 9.16, rund(0.09, 0.08, 6), 3.4, ranke);
    mal(b, x + 0.03, 6.46, rund(0.15, 0.13, 8), 3.8, i === 1 ? braunholz : i ? haut : ranke);
  }
  for (const x of zwischen) {
    F.rect(x, 6.43, 0.014, 0.4, 0.07, gruen);
    // oben ein Bündel Waffen, unten eine Vase mit Vogel
    mal(b, x, 10.02, [[-0.16, 0.1], [0, -0.32], [0.16, 0.1], [0.07, 0.56], [-0.07, 0.56]], 2, malbraun);
    if (!lod) mal(b, x, 10.1, rund(0.17, 0.12, 8), 3, creme);
  }
  for (const x of [-2.28, ...zwischen, 2.34]) {
    mal(b, x, 4.12, [[-0.12, 0], [0.12, 0], [0.15, 0.44], [-0.15, 0.44]], 2, gruen);
    if (lod) continue;
    mal(b, x, 4.56, [[-0.1, 0], [0.1, 0], [0.13, 0.22], [0.02, 0.36], [-0.12, 0.2]], 2, malbraun);
    mal(b, x, 3.72, [[-0.05, 0.36], [-0.09, 0], [0.09, 0], [0.05, 0.36]], 2, malbraun);
  }
  // die Girlanden von Vase zu Vase
  for (const [xa, xe] of [[-2.28, -0.75], [-0.75, 0.81], [0.81, 2.34]]) {
    const n = lod ? 3 : 7;
    const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const hang = 4 * t * (1 - t); return [xa + (xe - xa) * t, 4.06 - 0.36 * hang, 0.03 + 0.09 * hang]; });
    for (let i = 0; i < n; i++) F.quad([p[i][0], p[i][1] - p[i][2], 0.018], [p[i + 1][0], p[i + 1][1] - p[i + 1][2], 0.018], [p[i + 1][0], p[i + 1][1] + p[i + 1][2], 0.018], [p[i][0], p[i][1] + p[i][2], 0.018], gruen);
  }
  // unten der Laden aus Holz in weißem Rahmen, rechts die Bogentür
  F.box(-1.07, 0, 0.02, 2.16, 2.52, 0.06, weiss, { skip: 'kb' });
  F.rect(-1.07, 0.02, 0.055, 1.86, 2.34, braunholz);
  G.rect(-1.44, 0.55, 0.07, 0.94, 1.1, glas, { licht: true });
  G.rect(-0.46, 0.3, 0.07, 0.46, 1.36, glas, { licht: true });
  G.rect(-1.07, 1.84, 0.07, 1.7, 0.34, glas, { licht: true });
  bogen(b, 1.56, 0.8, 0, 2.02, { rand: 0.24, farbe: mix(stein, zierrat, 0.4), tor: nachtblau });
  leiste(b, 1.56, 2.22, 0.24, 0.28, 0.12, zierrat);
  for (const x of [-0.98, 0.92]) gaube(b, x, y(-0.75) + 0.04, -0.75, 1.3, 1.4, { wand: schwarz, dach: schwarz, giebel: 0.36, holz: weiss });
  kamin(b, -r, 0.72, 15.3, 18.3, -4);
});

// ---- Grau mit goldenen Girlanden ---------------------------------------------------------------------------------------------------------
const grauesHaus = reihe(6, { traufe: 12.1, first: 18, wand: FARBE.stahlgrau, dach: ziegel(0.2, 0.03), sims: FARBE.grau }, (b, r, y) => {
  const { F, G, lod } = b;
  const { weiss, sims, gold, stein, glas, gaube: schwarz, malbraun, brand, tief, holztor, licht, grau } = FARBE;
  const spalten = [-1.98, -0.14, 1.6];
  gitter(b, spalten, [[4.6, 1.6], [7.4, 1.26], [9.94, 1.12, { quer: 2 }]], 0.88, { rahmen: weiss, rand: 0.16, holz: weiss, quer: 3 });
  for (const x of spalten) {
    leiste(b, x, 6.96, 1.14, 0.26, 0.05, weiss);
    F.box(x, 8.8, 0.02, 1.16, 0.2, 0.09, weiss, { skip: 'k', bottom: true });
    if (x !== spalten[1]) { leiste(b, x, 6.44, 1.36, 0.12, 0.18, sims); mal(b, x, 9.04, [[-0.3, 0], [0.3, 0], [0.14, 0.16], [-0.14, 0.16]], 2, gold); }
  }
  // der Giebel über dem mittleren Fenster, darunter eine goldene Girlande
  F.extrude([[-0.78, 6.44], [0.5, 6.44], [-0.14, 6.88]], 0, 0.17, grau, { caps: 'f', bottom: true });
  mal(b, -0.14, 6.36, [[-0.6, -0.04], [-0.3, -0.12], [0, 0], [0.3, -0.12], [0.6, -0.04], [0.6, 0.06], [-0.6, 0.06]], 4.4, gold);
  leiste(b, 0, 9.18, 2 * r - 0.02, 0.17, 0.14, weiss);
  leiste(b, 0, 9.74 - 0.18, 2 * r - 0.02, 0.09, 0.1, sims);
  leiste(b, 0, 4.36, 2 * r - 0.02, 0.1, 0.11, sims);
  leiste(b, 0, 3.8, 2 * r - 0.02, 0.17, 0.14, weiss);
  // oben die große goldene Girlande mit zwei Quasten
  mal(b, -0.14, 11.46, [[-0.78, 0.02], [-0.4, -0.12], [-0.12, 0.06], [0.12, 0.06], [0.4, -0.12], [0.78, 0.02], [0.78, 0.12], [0.4, 0.02], [0.16, 0.2], [-0.16, 0.2], [-0.4, 0.02], [-0.78, 0.12]], 2, gold);
  for (const s of [-1, 1]) mal(b, -0.14 + s * 0.76, 10.96, [[-0.05, 0.56], [-0.11, 0.24], [0, 0], [0.11, 0.24], [0.05, 0.56]], 2, gold);
  // das Erdgeschoss mit Fugen, zwei helle Schaufenster unter flachen Bögen, in der Mitte die Tür mit drei Stufen
  if (!lod) for (let i = 0; i < 8; i++) for (const [x, w] of [[-2.86, 0.36], [-0.99, 0.56], [0.68, 0.5], [2.7, 0.66]]) F.rect(x, 0.5 + i * 0.4, 0.012, w, 0.045, tief);
  for (const x of [-1.98, 1.66]) {
    F.extrude(flachbogen(x, 1.56, 0.36, 2.96, 0.24, lod ? 3 : 7), 0, 0.07, weiss, { caps: 'f', bottom: true });
    F.extrude(flachbogen(x, 1.22, 0.62, 2.56, 0.2, lod ? 3 : 7), 0.07, 0.082, tief, FLACH);
    G.extrude(flachbogen(x, 1.06, 0.72, 2.36, 0.16, lod ? 3 : 7), 0.082, 0.095, mix(glas, licht, 0.35), { ...FLACH, licht: true });
    if (!lod) for (const q of [1.3, 1.86, 2.4]) F.rect(x, q, 0.105, 1.06, 0.05, malbraun);
  }
  F.box(-0.14, 0.42, 0.02, 1, 2.1, 0.06, weiss, { skip: 'k', bottom: true });
  F.rect(-0.14, 0.44, 0.055, 0.74, 1.92, holztor);
  G.rect(-0.14, 0.9, 0.07, 0.52, 1.3, glas, { licht: true });
  for (let i = 0; i < 3; i++) F.box(-0.14, 0, 0.2 + i * 0.12, 1.5 + i * 0.24, 0.42 - i * 0.14, 0.4 + i * 0.24, stein, { skip: 'kb' });
  F.box(0, 0, 0.02, 2 * r - 0.02, 0.36, 0.12, stein, { skip: 'kb' });
  // die runde Gaube, die Kamine und die Brandmauer über dem Eckhaus
  gaube(b, -0.2, y(-0.7) + 0.04, -0.7, 1.3, 1.36, { wand: schwarz, dach: schwarz, giebel: 0.24, holz: weiss });
  kamin(b, -r, 0.8, 14, 18.6, -2.4);
  kamin(b, r - 0.2, 0.86, 13.9, 18.7, -2.6);
  b.at(r, 0, 0, Math.PI / 2, () => F.extrude(outward([[0.02, 9.4], [TIEF - 0.02, 9.4], [TIEF - 0.02, 12.1], [TIEF / 2, 17.84], [0.02, 12.4]]), 0.005, 0.03, brand, FLACH));
});

// ---- Das gelbe Eckhaus mit dem Löwen -------------------------------------------------------------------------------------------------------
/** Tanzende Frau auf gelbem Grund: Tuch, Kleid, Rock, Kopf. */
function taenzerin(b, x, y, rock) {
  const { lod } = b;
  const { feld: ocker, tuch, kleid, haut, braunholz, gruen, weiss } = FARBE;
  mal(b, x, y, feld(1.02, 1.62), 1, ocker);
  mal(b, x, y, [[-0.4, 0.5], [-0.22, 0.44], [-0.1, 1.1], [0.3, 1.22], [0.42, 0.9], [0.46, 1.3], [0.1, 1.5], [-0.3, 1.34]], 2, tuch);
  mal(b, x, y, [[-0.16, 0.66], [0.16, 0.62], [0.2, 1.06], [0.02, 1.2], [-0.16, 1.08]], 2.6, kleid);
  mal(b, x, y, [[-0.36, 0.14], [0.08, 0.1], [0.36, 0.24], [0.17, 0.7], [-0.17, 0.72]], 3.2, rock);
  mal(b, x + 0.05, y + 1.3, rund(0.1, 0.12, lod ? 5 : 8), 4, haut);
  if (lod) return;
  mal(b, x + 0.03, y + 1.38, rund(0.12, 0.08, 8), 3.5, braunholz);
  mal(b, x, y, [[0.14, 1], [0.38, 0.74], [0.42, 0.8], [0.2, 1.1]], 4.6, haut);
  mal(b, x, y, [[-0.3, 0.06], [-0.1, 0.06], [-0.12, 0.16], [-0.26, 0.18]], 4, haut);
  mal(b, x, y, [[-0.08, 0.16], [0, 0.14], [0.04, 0.66], [-0.02, 0.68]], 3.8, rock === gruen ? weiss : ocker);
}
/** Der Löwe: der Kopf mit dem Schild steht genau an der Hausecke, nach beiden Seiten läuft ein Körper, darunter Schnörkel. */
function loewe(b, r, y) {
  const { F, lod } = b;
  const { weiss, gold, pfirsich } = FARBE;
  const koerper = [[0.1, 0.62], [0.42, 0.98], [0.86, 0.94], [1.12, 0.78], [1.2, 0.4], [1.06, 0.4], [1, 0.62], [0.74, 0.6], [0.5, 0.44], [0.1, 0.3]];
  const schnoerkel = [[0.02, -0.18], [0.36, -0.12], [0.5, 0.06], [0.86, -0.02], [1.28, 0.06], [1.34, 0.26], [1, 0.36], [0.5, 0.4], [0.02, 0.34]];
  const schweif = [[1.12, 0.74], [1.34, 0.52], [1.47, 0.62], [1.44, 0.94], [1.5, 0.98], [1.49, 1.06], [1.36, 1.02], [1.37, 0.68], [1.34, 0.64], [1.17, 0.84]];
  const seite = s => {
    F.extrude(outward(koerper.map(([px, py]) => [s * px, y + py])), 0, 0.16, weiss, { caps: 'f', bottom: true });
    F.extrude(outward(schnoerkel.map(([px, py]) => [s * px, y + py])), 0, 0.12, weiss, { caps: 'f', bottom: true });
    if (lod) return;
    F.extrude(outward(schweif.map(([px, py]) => [s * px, y + py])), 0, 0.08, weiss, { caps: 'f', bottom: true });
    for (const [px, py] of [[0.36, 0.06], [0.62, 0.2], [0.94, 0.12], [1.22, 0.16]]) F.extrude(circle(0.07, 6).map(([qx, qy]) => [s * px + qx, y + py + qy]), 0.12, 0.135, gold, FLACH);
  };
  b.at(r, 0, 0, 0, () => seite(-1));
  b.at(r, 0, 0, Math.PI / 2, () => seite(1));
  b.at(r + 0.02, 0, 0.02, Math.PI / 4, () => {
    // der Schild mit goldenem Rand, darüber Mähne und Kopf mit offenem Maul, zwei Pranken halten den Schild
    const n = lod ? 6 : 10;
    const oval = (rx, ry) => circle(1, n).map(([px, py]) => [px * rx, y + 0.6 + py * ry]);
    F.extrude(oval(0.29, 0.38), -0.1, 0.24, gold, { caps: 'f', bottom: true });
    F.extrude(oval(0.23, 0.32), 0.24, 0.26, pfirsich, FLACH);
    const maehne = [[0.2, 0.84], [0.31, 1.02], [0.3, 1.22], [0.17, 1.38]];
    loft(F, maehne.map(([q, h]) => [ngon(lod ? 5 : 8, q, Math.PI / 8, 0, 0, 0, 0.12), y + h]), weiss, { bottom: true, smooth: 0.7 });
    F.box(0, y + 1.04, 0.42, 0.22, 0.2, 0.2, weiss, { skip: 'k', bottom: true });
    if (!lod) {
      F.box(0, y + 1.06, 0.52, 0.14, 0.06, 0.02, FARBE.sims, { skip: 'kb' });
      for (const s of [-1, 1]) {
        F.box(s * 0.15, y + 1.3, 0.14, 0.1, 0.12, 0.08, weiss, { skip: 'b' });
        F.box(s * 0.28, y + 0.78, 0.2, 0.13, 0.13, 0.14, weiss, { skip: 'k', bottom: true });
        F.box(s * 0.24, y + 0.96, 0.24, 0.05, 0.2, 0.14, gold, { skip: 'k', bottom: true });
      }
    }
    F.extrude(outward([[-0.24, y + 0.3], [-0.12, y - 0.12], [0, y - 0.34], [0.12, y - 0.12], [0.24, y + 0.3]]), -0.1, 0.2, weiss, { caps: 'f', bottom: true });
  });
}
function loewenhaus(b) {
  const { F, G, lod } = b;
  const { loewe: gelb, fuge, pfirsich, sims, stein, tief, glas, dunkel, tuch, gruen, orange, gaube: schwarz, rinne, brand } = FARBE;
  const r = (X[8] - X[7]) / 2;
  const [H, U, OBEN] = [8.75, 3.05, 12.7]; // Gesims, Band über dem Erdgeschoss, höchste Stelle des Dachs am Nachbarn
  const k = (OBEN - 9.3) / (2 * r + 0.35);
  b.at((X[7] + X[8]) / 2, 0, 0, 0, () => {
    const wand = lang => {
      F.rect(0, 0, 0, lang, U, pfirsich);
      F.rect(0, U, 0, lang, H - U, gelb);
      leiste(b, 0, U - 0.04, lang, 0.12, 0.1, sims);
      leiste(b, 0, H - 0.02, lang, 0.2, 0.12, pfirsich);
      F.box(0, 0, 0.02, lang, 0.26, 0.08, stein, { skip: 'kb' });
      if (lod) return;
      // die gemalten Quader: Lagen und versetzte Stoßfugen
      for (let i = 1; i < 12; i++) {
        F.rect(0, U + 0.1 + i * 0.46, 0.008, lang - 0.04, 0.04, fuge);
        for (let j = 0; j < Math.floor(lang / 0.92); j++) F.rect(-lang / 2 + 0.36 + j * 0.92 + (i % 2) * 0.42, U + 0.14 + i * 0.46, 0.008, 0.04, 0.42, fuge);
      }
    };
    wand(2 * r);
    b.at(0, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, 2 * r, 9.1, gelb));
    const paar = (x, y, h) => {
      fenster(b, x, y, 0.88, h, { rahmen: pfirsich, rand: 0.17, holz: dunkel, quer: 2 });
      leiste(b, x, y - 0.24, 1.4, 0.11, 0.14, sims);
    };
    for (const x of [-1.64, 0.8]) { paar(x, 3.9, 1.44); paar(x, 6.84, 1.42); }
    taenzerin(b, -0.42, 3.78, tuch);
    taenzerin(b, -0.42, 6.74, gruen);
    // unten die Bogentür in grobem Stein und das breite Schaufenster
    bogen(b, -2, 0.82, 0, 2.2, { rand: 0.36 });
    if (!lod) for (const s of [-1, 1]) for (const q of [0.4, 0.8, 1.2, 1.6]) F.rect(-2 + s * 0.59, q, 0.076, 0.36, 0.05, sims);
    F.box(0.42, 0.52, 0.02, 2.02, 1.8, 0.07, stein, { skip: 'k', bottom: true });
    F.rect(0.42, 0.7, 0.06, 1.7, 1.46, dunkel);
    for (const s of [-1, 1]) G.rect(0.42 + s * 0.41, 0.8, 0.075, 0.72, 1.26, glas, { licht: true });

    // die Seite zur Gasse: a = Abstand von der Ecke
    b.at(r, 0, -TIEF / 2, Math.PI / 2, () => {
      wand(TIEF);
      const m = a => a - TIEF / 2;
      for (const a of [2.15, 4.7, 6.3, 8.2, 9.7]) { paar(m(a), 3.9, 1.4); paar(m(a), 6.84, 1.4); }
      // die gemalte Sonnenuhr
      mal(b, m(3.45), 6.8, feld(1.1, 1.5), 1, fuge);
      mal(b, m(3.45), 7.55, rund(0.36, 0.54, lod ? 6 : 12), 2, orange);
      if (!lod) F.rod([m(3.45), 7.9, 0.04], [m(3.3), 7.45, 0.3], 0.018, FARBE.gold, { seg: 4, caps: true });
      // unten ein Schaufenster, zwei kleine Fenster und zwei Türen
      for (const [a, w, y, h] of [[1.7, 0.8, 0.8, 1.2], [3.1, 0.42, 1.2, 0.8], [4.2, 0.46, 1.2, 0.8], [9.2, 1.4, 0.7, 1.4]]) {
        F.box(m(a), y - 0.12, 0.02, w + 0.28, h + 0.24, 0.06, stein, { skip: 'k', bottom: true });
        F.rect(m(a), y, 0.055, w, h, dunkel);
        G.rect(m(a), y + 0.08, 0.07, w - 0.16, h - 0.16, glas, { licht: w > 0.7 });
      }
      F.box(m(5.7), 0, 0.02, 0.96, 1.96, 0.06, stein, { skip: 'kb' });
      F.rect(m(5.7), 0.02, 0.055, 0.7, 1.8, tief);
      bogen(b, m(7.5), 0.74, 0, 1.98, { rand: 0.2 });
      if (!lod) F.box(m(6.75), 0.26, 0.09, 0.12, H - 0.3, 0.12, rinne, { skip: 'k', bottom: true });
    });
    loewe(b, r, 4.1);

    // das Gesims mit den Ziegeln, darüber der geschweifte halbe Giebel
    F.box(0, H + 0.16, 0.08, 2 * r + 0.02, 0.2, 0.26, pfirsich, { skip: 'k', bottom: true });
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.44, 9.06], [-0.44, 9.18], [0.02, 9.52], [0.02, 9.06]]), -r - 0.02, r + 0.3, ziegel(0.6, 0.12), { bottom: true })));
    const n = lod ? 3 : 7;
    const kehle = (x0, y0, x1, y1) => Array.from({ length: n + 1 }, (_, i) => { const t = ((i / n) * Math.PI) / 2; return [x0 + (x1 - x0) * (1 - Math.cos(t)), y0 + (y1 - y0) * Math.sin(t)]; });
    const rand = [[-r + 0.02, 9.3], [r - 0.1, 9.3], [r - 0.06, 9.72], ...circle(0.2, lod ? 5 : 8).filter(([, q]) => q > 0.05).map(([p, q]) => [r - 0.3 + p, 9.72 + q]), ...kehle(r - 0.52, 9.76, 1.42, 11.36), [1.42, 11.62], [0.94, 11.62], ...kehle(0.72, 11.66, 0.12, 12.5), [0.12, 12.66], [-r + 0.02, 12.66]];
    F.extrude(rand, -0.32, -0.02, pfirsich, { bottom: false });
    leiste(b, 0.42, 11.44, 2.3, 0.12, 0.12, pfirsich);
    // oben das kleine offene Giebeldreieck
    F.extrude([[-2.42, 12.6], [0.22, 12.6], [0.22, 12.74], [-1.1, 13.5], [-2.42, 12.74]], -0.36, 0.12, pfirsich, { bottom: true });
    F.extrude([[-1.9, 12.8], [-0.3, 12.8], [-1.1, 13.24]], 0.12, 0.13, sims, FLACH);
    F.rod([1.16, 11.6, -0.17], [1.16, 11.9, -0.17], 0.09, rinne, { seg: 6, caps: true });
    F.box(1.16, 11.86, -0.17, 0.26, 0.26, 0.26, rinne, { bottom: true });
    b.at(0, 0, -0.07, 0, () => { for (const x of [-1.86, -0.56]) fenster(b, x, 9.86, 0.74, 1, { holz: dunkel, quer: 1 }); }); // (der Giebel steht etwas zurück)
    // das Dach fällt vom Nachbarn zur Gasse hin, drei Gauben schauen hinaus
    const dach = x => OBEN - k * (x + r);
    F.poly([[-r + 0.02, 9, -TIEF], [-r + 0.02, dach(-r) - 0.05, -TIEF], [r, dach(r) - 0.05, -TIEF], [r, 9, -TIEF]], brand);
    b.dach(() => F.extrude(outward([[-r + 0.02, dach(-r)], [r + 0.35, dach(r + 0.35)], [r + 0.35, dach(r + 0.35) + 0.14], [-r + 0.02, dach(-r) + 0.14]]), -TIEF - 0.2, -0.3, ziegel(0.2, 0.05), { bottom: true }));
    F.box(r + 0.4, dach(r + 0.35) - 0.02, -TIEF / 2 - 0.25, 0.14, 0.13, TIEF - 0.1, rinne, { bottom: true });
    F.box(r + 0.15, 8.94, -TIEF / 2 - 0.12, 0.32, 0.34, TIEF - 0.36, pfirsich, { skip: 'l', bottom: true });
    b.at(r, 0, 0, Math.PI / 2, () => { for (const a of [3, 5.6, 8.4]) gaube(b, a, dach(r - 0.55) + 0.06, -0.55, 0.94, 1.02, { wand: schwarz, dach: schwarz, giebel: 0.4, holz: FARBE.weiss }); });
  });
}

// ---- Der Kirchturm hinter den Dächern ------------------------------------------------------------------------------------------------------
function kirchturm(b, cx, cz) {
  const { F, lod } = b;
  const { backstein, creme, haube, gold, tief, zierrat } = FARBE;
  const ring = (rad, y, n = 8) => [ngon(n, rad, Math.PI / 8, 0, 0, cx, cz), y];
  const R = 1.95;
  const o = { bottom: true };
  loft(F, [ring(R + 0.12, 0), ring(R + 0.12, 17.6)], backstein, {});
  loft(F, [ring(R + 0.3, 17.6), ring(R + 0.3, 17.96)], creme, o);
  loft(F, [ring(R, 17.96), ring(R, 23)], backstein, {});
  // rundum acht Schallöffnungen, an den Kanten helle Pfeiler
  const seite = R * Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    b.at(cx + Math.sin(a) * seite, 0, cz + Math.cos(a) * seite, a, () => {
      F.extrude(arch(0, 0.74, 18.3, 2.9, lod ? 4 : 8), 0, 0.05, creme, { caps: 'f', bottom: true });
      F.extrude(arch(0, 0.52, 18.4, 2.68, lod ? 4 : 8), 0.05, 0.062, tief, FLACH);
      F.box(0, 21.75, 0.02, 1.3, 0.12, 0.09, creme, { skip: 'k', bottom: true });
    });
    const e = a + Math.PI / 8;
    b.at(cx + Math.sin(e) * (R + 0.02), 0, cz + Math.cos(e) * (R + 0.02), e, () => F.box(0, 17.96, 0, 0.42, 4.5, 0.2, creme, { skip: 'tb' }));
  }
  loft(F, [ring(R + 0.12, 22.4), ring(R + 0.5, 22.86), ring(R + 0.5, 23.1)], creme, o);
  // die Haube: Glocke mit goldenen Quasten, offene Laterne, Zwiebel, goldene Kugel und Spitze
  b.dach(() => loft(F, [ring(R + 0.62, 23.1), ring(R + 0.1, 23.75), ring(R - 0.2, 24.5), ring(R - 0.55, 25.2)], haube, { bottom: true }));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    b.at(cx + Math.sin(a) * (R - 0.1) * 0.94, 0, cz + Math.cos(a) * (R - 0.1) * 0.94, a, () => { for (const s of lod ? [0] : [-0.26, 0, 0.26]) F.box(s, 23.94, 0.08, lod ? 0.6 : 0.15, 0.5, 0.18, gold, { skip: 'k', bottom: true }); });
  }
  b.dach(() => loft(F, [ring(R - 0.35, 25.15), ring(R - 0.35, 25.5)], haube, o));
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8; F.box(cx + Math.sin(a) * 1.22, 25.48, cz + Math.cos(a) * 1.22, 0.34, 1.7, 0.34, haube, { skip: 'tb' }); }
  loft(F, [ring(0.62, 25.48), ring(0.62, 27.2)], tief, {});
  b.dach(() => {
    loft(F, [ring(R - 0.4, 27.14), ring(R - 0.1, 27.42), ring(R - 0.1, 27.62)], haube, o);
    loft(F, [ring(1, 27.6), ring(0.9, 28)], haube, {});
  });
  if (!lod) for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8; loft(F, [[0.05, 27.6], [0.16, 27.95], [0.05, 28.2], [0.09, 28.35], [0.01, 28.75]].map(([q, y]) => [ngon(5, q, 0, 0, 0, cx + Math.sin(a) * 1.55, cz + Math.cos(a) * 1.55), y]), haube, {}); }
  b.dach(() => loft(F, [ring(0.42, 28), ring(0.72, 28.5), ring(0.7, 28.85), ring(0.3, 29.4), ring(0.12, 29.75)], haube, { bottom: true, smooth: 0.7 }));
  loft(F, [ring(0.06, 29.7), ring(0.24, 29.95), ring(0.24, 30.1), ring(0.05, 30.35)], gold, { bottom: true, smooth: 0.7 });
  F.rod([cx, 30.3, cz], [cx, 31.9, cz], 0.045, zierrat, { seg: 5, caps: true });
}

/** Schwarze Laterne mit zwei Armen, wie sie vor den Häusern steht. */
function laterne(b, x, z) {
  const { F, G, lod } = b;
  const { eisen, licht } = FARBE;
  b.at(x, 0, z, 0, () => {
    F.cyl(0, 0, 0, 0.14, 0.1, 0.6, eisen, { seg: 6 });
    F.cyl(0, 0.58, 0, 0.06, 0.05, 2.96, eisen, { seg: 6 });
    F.box(0, 3.5, 0, 0.12, 0.3, 0.12, eisen, { bottom: true });
    for (const s of [-1, 1]) {
      F.rod([0, 3.1, 0], [s * 0.3, 3.42, 0], 0.03, eisen, { seg: 4, caps: true });
      F.rod([s * 0.3, 3.42, 0], [s * 0.62, 3.36, 0], 0.03, eisen, { seg: 4, caps: true });
      F.frust(s * 0.62, 3.2, 0, 0.36, 0.36, 0.1, 0.1, 0.24, eisen, { bottom: true });
      G.frust(s * 0.62, 2.78, 0, 0.18, 0.18, 0.3, 0.3, 0.42, licht, { licht: true });
      F.box(s * 0.62, 2.7, 0, 0.16, 0.09, 0.16, eisen, { bottom: true });
      if (!lod) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.rod([s * 0.62 + u * 0.09, 2.78, v * 0.09], [s * 0.62 + u * 0.155, 3.2, v * 0.155], 0.016, eisen, { seg: 4 });
    }
  });
}

export const altstadtmarktWarschau = bauwerk(46.8, 16, 32.2, b => {
  olivesHaus(b);
  schiffhaus(b);
  bandhaus(b);
  blauesHaus(b);
  braunesHaus(b);
  rosaHaus(b);
  grauesHaus(b);
  loewenhaus(b);
  kirchturm(b, 1.6, -13);
  for (const x of [-10.5, 12.6]) laterne(b, x, 1.6);
});

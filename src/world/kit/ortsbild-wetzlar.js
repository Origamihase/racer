// Wetzlar, der Eisenmarkt, wie man ihn hinter der Barbara auf ihrem Brunnen sieht: links die Schieferhäuser mit dem roten Fachwerk, in der Mitte
// das Haus Eisenmarkt 7 auf seiner Terrasse, dann die Gasse und rechts die Alte Münz mit den Bögen aus rotem Sandstein und dem roten Haus daneben.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster } from './ortsbild-goerlitz.js';
import { brett, pfosten, riegel, strebe } from './ortsbild-fritzlar.js';

const FARBE = {
  weiss: FASSADE.weiss, creme: mix(FASSADE.weiss, PUTZ.land[5], 0.45), balken: mix(FASSADE.schiefer, STEIN.schiefer, 0.25), braun: mix(HOLZ.schwarz, P.ink, 0.3), holz: mix(FASSADE.weiss, FASSADE.frost, 0.5),
  sandrot: mix(mix(LACK.weinrot, STEIN.bruch, 0.62), HOLZ.schwarz, 0.14), kaempfer: mix(LACK.weinrot, HOLZ.schwarz, 0.35), basalt: mix(HOLZ.grau, HOLZ.schwarz, 0.5), rot: mix(mix(LACK.weinrot, LACK.geranie, 0.2), HOLZ.schwarz, 0.28), gelb: mix(mix(LACK.ocker, LACK.sonne, 0.2), HOLZ.schwarz, 0.22), gruen: mix(LACK.tanne, HOLZ.schwarz, 0.45),
  schindel: mix(DECKE.schindel, DECKE.pech, 0.55), schiefer: mix(DECKE.schiefer, P.ink, 0.12), wandschiefer: mix(DECKE.schiefer, FASSADE.blech, 0.12), kante: mix(DECKE.pech, P.ink, 0.45), blei: mix(DECKE.zinn, DECKE.blech, 0.3),
  fachrot: mix(LACK.weinrot, HOLZ.ochsenblut, 0.6), rahmengruen: mix(LACK.salbei, LACK.tanne, 0.35), tuerkis: mix(P.petrol, LACK.tanne, 0.4), butzen: mix(LACK.ocker, LACK.tanne, 0.42), brettgrau: mix(FASSADE.kiesel, STEIN.bruch, 0.35), putzrot: mix(LACK.weinrot, LACK.geranie, 0.4), feuer: mix(LACK.lachs, LACK.geranie, 0.55),
  hausgelb: mix(PUTZ.bunt[0], PUTZ.land[1], 0.35), hausgrau: mix(FASSADE.nebel, FASSADE.kiesel, 0.4), orange: mix(LACK.lachs, PUTZ.ocker[4], 0.4), laden: mix(FASSADE.anthrazit, LACK.taube, 0.35), gewaende: mix(FASSADE.beton, FASSADE.kiesel, 0.45), stufe: mix(STEIN.granit, STEIN.schiefer, 0.5), mauer: mix(STEIN.bruch, HOLZ.schwarz, 0.18),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), eisen: mix(P.darkMetal, P.ink, 0.5), ziegel: DECKE.hellrot,
};
const S = 1.02;
const FLACH = { caps: 'f', sides: false };

// ---- Gemeinsames ------------------------------------------------------------------------------------------------------------------------
/** Gebogener Balken von (x0, y0) nach (x1, y1), in der Mitte um bauch nach links ausgebogen, flach auf der Wand. */
function bogen(b, [x0, y0, x1, y1], bauch, farbe, w = 0.24) {
  const n = b.lod ? 2 : 5;
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
  const rand = s => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const v = 4 * t * (1 - t) * bauch + (s * w) / 2; return [x0 + (x1 - x0) * t + nx * v, y0 + (y1 - y0) * t + ny * v]; });
  b.F.extrude(outward([...rand(1), ...rand(-1).reverse()]), 0, 0.028, farbe, FLACH);
}
/** Halbkreis um (x, y) von rechts nach links. */
const halbkreis = (x, y, r, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** Das Vieleck pts behält nur, was auf der Seite p·n ≥ d liegt. */
function kappe(pts, [a, c], d) {
  const h = p => p[0] * a + p[2] * c - d;
  return pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const [u, v] = [h(p), h(q)];
    const schnitt = u * v < 0 ? [p.map((x, k) => x + ((q[k] - x) * u) / (u - v))] : [];
    return [...(u >= 0 ? [p] : []), ...schnitt];
  });
}
/** Dach und Verdachung über einem Giebel: profil läuft von rechts unten über den First nach links unten, von z0 bis z1. */
function giebeldach(b, profil, [z0, z1], dick, dach, unten) {
  const { F } = b;
  const innen = profil.map(([x, y]) => [x, y - dick]);
  b.dach(() => { for (let i = 1; i < profil.length; i++) { const [p, q] = [profil[i - 1], profil[i]]; F.quad([p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], dach); } });
  F.extrude(outward([...profil.map(([x, y]) => [x, y - 0.03]), ...innen.reverse()]), -0.02, z1 - 0.004, unten, { caps: 'f', bottom: true });
}
/** Schlichtes Giebelhaus der Gasse. h: { r, traufe, first, tief, wand, laden } */
function giebelhaus(b, h, vorn) {
  const { F } = b;
  const { r, traufe: t, first, tief, wand } = h;
  const k = (first - t) / r;
  const form = [[-r, 0], [r, 0], [r, t], [0, first - 0.06], [-r, t]];
  F.extrude(form, -tief, 0, wand);
  giebeldach(b, [[r + 0.15, t - 0.15 * k], [0, first], [-r - 0.15, t - 0.15 * k]].map(([x, y]) => [x, y + 0.12]), [-tief - 0.1, 0.4], 0.24, FARBE.schiefer, h.kante ?? FARBE.kante);
  vorn();
}

// ---- Rechts: die Alte Münz ----------------------------------------------------------------------------------------------------------------
// Die lange Seite schaut zum Platz und nach rechts, die Giebelseite nach links in die Gasse. x läuft an der langen Seite von der Ecke weg.
const MUENZ = { x: 5.55, z: -0.75, dreh: 0.48, lang: 12.4, tief: 8.4 };
const VOR = 0.62; // so weit stehen die oberen Stockwerke vor den Wänden des Erdgeschosses
const [SOCKEL, BANK, KAEMPFER, OBEN] = [1.3, 2.2, 3.85, 5.45];
/** Eine Seite des Erdgeschosses, w breit. boegen: [Mitte, Breite, tür?]; dazwischen stehen die Pfeiler. */
function bogenseite(b, w, boegen, schau) {
  const { F, G, lod } = b;
  const { weiss, sandrot, kaempfer, basalt, gelb, gruen, holz, glas, tief, rot } = FARBE;
  const n = lod ? 6 : 12;
  F.box(0, 0, 0.18, w, SOCKEL, 0.36, basalt, { skip: 'kbl' }); // (rechts zu: Neben dem roten Haus sieht man schräg auf dieses Ende)
  // die weiße Wand über den Bögen
  F.extrude(outward([[-w / 2, KAEMPFER], ...boegen.flatMap(([x, br]) => halbkreis(x, KAEMPFER, br / 2 + 0.2, n).reverse()), [w / 2, KAEMPFER], [w / 2, OBEN], [-w / 2, OBEN]]), 0, 0.24, weiss, FLACH);
  F.box(w / 2 - 0.05, KAEMPFER, 0.115, 0.1, OBEN - KAEMPFER, 0.23, weiss, { skip: 'kltb' });
  let links = -w / 2;
  for (const [i, [x, br]] of [...boegen, [w / 2 + 5, 10]].entries()) {
    const rechts = x - br / 2;
    const m = (links + rechts) / 2;
    F.box(m, SOCKEL, 0.15, rechts - links, KAEMPFER - SOCKEL, 0.3, sandrot, { skip: 'kbt' });
    F.box(m, KAEMPFER - 0.16, 0.2, rechts - links + 0.12, 0.26, 0.4, kaempfer, { skip: 'k', bottom: true });
    // auf jedem Pfeiler ein schmaler grüner Stab mit gelbem Fuß
    if (!lod && i && i < boegen.length) { F.box(m, 2.35, 0.33, 0.13, 1.2, 0.08, gruen, { skip: 'k', bottom: true }); F.box(m, 2.02, 0.33, 0.13, 0.33, 0.08, gelb, { skip: 'k', bottom: true }); }
    links = x + br / 2;
  }
  for (const [x, br, tuer] of boegen) {
    const r = br / 2;
    const fuss = tuer ? SOCKEL : schau ? 1.75 : BANK;
    if (!tuer) F.box(x, SOCKEL, 0.11, br, fuss - SOCKEL - (schau ? 0 : 0.05), 0.22, sandrot, { skip: 'klrb' });
    if (!tuer && !lod && !schau) F.box(x, BANK - 0.16, 0.16, br, 0.16, 0.32, kaempfer, { skip: 'klr', bottom: true });
    // Bogensteine: der Ring, außen drei längere Steine, innen die rote Perlschnur und eine gelbe Linie
    const ring = (r0, r1, z0, z1, farbe, o) => F.extrude(outward([...halbkreis(x, KAEMPFER + 0.02, r1, n), ...halbkreis(x, KAEMPFER + 0.02, r0, n).reverse()]), z0, z1, farbe, o);
    ring(r, r + 0.36, 0, 0.3, sandrot, { caps: 'f' });
    if (!lod) { ring(r + 0.03, r + 0.1, 0.3, 0.315, rot, FLACH); ring(r + 0.22, r + 0.25, 0.3, 0.312, gelb, FLACH); }
    for (const grad of tuer ? [90] : [40, 90, 140]) b.xf([x, KAEMPFER, 0], [0, 0, ((grad - 90) * Math.PI) / 180], 1, () => F.box(0, r + 0.3, 0.14, grad === 90 ? 0.42 : 0.48, grad === 90 ? 0.4 : 0.34, 0.28, sandrot, { skip: 'k', bottom: true }));
    // das Fenster: unten drei hohe Scheiben, oben im Bogen die kleinen Sprossen
    const licht = true;
    F.extrude(outward([[x - r, fuss], ...halbkreis(x, KAEMPFER, r, n).reverse(), [x + r, fuss]]), 0, 0.02, tuer ? tief : holz, FLACH);
    if (tuer) { F.rect(x + 0.08, SOCKEL, 0.04, r * 1.2, 2.2, holz); continue; }
    const drei = schau ? [[0, br - 0.24]] : [-1, 0, 1].map(s => [(s * (br - 0.1)) / 3, (br - 0.1) / 3 - 0.14]);
    for (const [q, ww] of drei) G.rect(x + q, fuss + 0.12, 0.035, ww, KAEMPFER - fuss - 0.26, schau ? mix(glas, tief, 0.6) : glas, { licht });
    G.extrude(outward([[x - r + 0.12, KAEMPFER + 0.08], ...halbkreis(x, KAEMPFER, r - 0.12, n).filter(p => p[1] > KAEMPFER + 0.09).reverse(), [x + r - 0.12, KAEMPFER + 0.08]]), 0.02, 0.035, glas, { ...FLACH, licht });
    if (lod) continue;
    for (const s of [-1, 1]) F.rect(x + (s * (br - 0.1)) / 6, KAEMPFER, 0.05, 0.09, r * 0.93, holz);
    for (const q of [-0.68, -0.52, -0.1, 0.1, 0.52, 0.68]) F.rect(x + q * r, KAEMPFER, 0.045, 0.035, r * Math.sqrt(1 - q * q) - 0.06, holz);
    for (const q of [0.3, 0.6]) F.rect(x, KAEMPFER + q * r, 0.045, 2 * r * Math.sqrt(1 - q * q) - 0.12, 0.035, holz);
  }
}
/** Bunt geschnitztes Gesims rund um die beiden sichtbaren Seiten: [Höhe, Vorsprung, Farbe] von unten nach oben ab y. */
function schnitzgesims(b, y, vor, lagen) {
  const { F, lod } = b;
  const { lang: L, tief: T } = MUENZ;
  let h0 = y;
  // (jede Lage steht weiter vor als die darunter, frei liegt nur die oberste)
  for (const [i, [h, v, farbe, zahn]] of lagen.entries()) {
    const o = vor + v;
    F.box((L - o) / 2 + 0.01, h0, (o - T - VOR - 0.02) / 2, L + o + 0.02, h, T + VOR + 0.02 + o, farbe, { skip: i < lagen.length - 1 ? 'kt' : 'k', bottom: true });
    if (zahn && !lod) {
      const reihe = (von, bis) => { const n = Math.round((bis - von) / 0.4); for (let j = 0; j < n; j++) F.rect(von + ((j + 0.5) * (bis - von)) / n, h0 + 0.02, 0.012, 0.2, h - 0.04, zahn); };
      b.at(0, 0, o, 0, () => reihe(-o + 0.1, L - 0.1));
      b.at(-o, 0, 0, -Math.PI / 2, () => reihe(-T - VOR + 0.1, o - 0.1));
    }
    h0 += h;
  }
}
const muenzfenster = (b, x, y, h) => { b.F.box(x, y - 0.12, 0.05, 1.08, 0.1, 0.16, FARBE.kante, { skip: 'k', bottom: true }); fenster(b, x, y, 0.8, h, { rahmen: FARBE.kante, rand: 0.09, holz: FARBE.holz, quer: 0 }); if (!b.lod) { b.F.rect(x, y + h * 0.66, 0.095, 0.76, 0.07, FARBE.holz); b.F.rect(x, y + h * 0.83, 0.095, 0.76, 0.04, FARBE.holz); for (const s of [-1, 1]) b.F.rect(x + s * 0.19, y + h * 0.67, 0.097, 0.04, h * 0.3, FARBE.holz); } };
/** Ein Stockwerk Fachwerk. o: { von, bis (x), y0, y1, bruest (Oberkante des Brustriegels), fenster (x), fh, posten, streben, boegen, mitte ([x0, x1] mit Riegel auf halber Höhe) } */
function gefach(b, o) {
  const { balken } = FARBE;
  const { von, bis, y0, y1, bruest } = o;
  riegel(b, von, bis, y0, 0.24, balken);
  riegel(b, von, bis, y1 - 0.16, 0.16, balken);
  riegel(b, von, bis, bruest - 0.18, 0.17, balken);
  for (const x of o.posten) pfosten(b, x, y0 + 0.2, y1 - 0.12, balken, 0.22);
  for (const [x0, x1] of o.mitte ?? []) riegel(b, x0, x1, bruest + 0.72, 0.17, balken);
  for (const [x0, yy0, x1, yy1] of o.streben ?? []) strebe(b, x0, y0 + yy0, x1, y0 + yy1, balken, 0.2);
  for (const [x0, yy0, x1, yy1, bauch] of o.boegen ?? []) bogen(b, [x0, y0 + yy0, x1, y0 + yy1], bauch, balken, b.lod ? 0.26 : 0.2);
  for (const x of o.fenster) muenzfenster(b, x, bruest + 0.06, o.fh);
}
/** Der bunte Eckständer: gelber Rand, darin rot und grün geschnitzte Schuppen. */
function eckstaender(b, x, y0, y1) {
  const { F, lod } = b;
  const { gelb, rot, gruen } = FARBE;
  F.box(x, y0, 0.05, 0.44, y1 - y0, 0.11, gelb, { skip: 'ktb' });
  const h = y1 - y0 - 0.24;
  for (const [a, e, farbe] of lod ? [[0, 1, rot]] : [[0, 0.24, rot], [0.24, 0.34, mix(rot, FARBE.kante, 0.35)], [0.34, 0.68, gruen], [0.68, 0.78, mix(rot, FARBE.kante, 0.35)], [0.78, 1, rot]]) F.rect(x, y0 + 0.12 + a * h, 0.12, 0.25, (e - a) * h, farbe);
}
function muenz(b) {
  const { F, G, lod } = b;
  const { lang: L, tief: T } = MUENZ;
  const { weiss, sandrot, kaempfer, basalt, balken, rot, gelb, gruen, schindel, kante, blei, ziegel, tief, glas } = FARBE;
  // unten: die Bögen aus rotem Sandstein, an der Ecke ein breiter Pfeiler
  const seite = [[2.35, 1.95], [5.2, 1.95], [8.05, 1.95], [10.9, 1.95]];
  b.at(L / 2, 0, 0, 0, () => {
    bogenseite(b, L, seite.map(([x, w]) => [x - L / 2, w]), false);
    for (const [x] of seite) F.rect(x - L / 2 + 0.1, 0.42, 0.375, 0.75, 0.6, tief);
  });
  b.at(0, 0, -T / 2, -Math.PI / 2, () => bogenseite(b, T, [[-2.75, 1.7], [-0.75, 0.95, true], [1.45, 2.05]], true));
  F.box(0.4, 0, -0.5, 1.5, SOCKEL + 0.02, 1.72, basalt, { skip: 'krb' });
  F.box(0.39, SOCKEL, -0.4, 1.42, OBEN - SOCKEL, 1.42, sandrot, { skip: 'krb' });
  F.box(0.4, KAEMPFER - 0.17, -0.4, 1.64, 0.28, 1.64, kaempfer, { skip: 'kr', bottom: true });
  F.box(L / 2 + 0.02, 0, -T / 2 - 0.02, L - 0.05, OBEN, T - 0.05, weiss, { skip: 'flbt' });
  // drei Stufen neben der Ecke in der Gasse
  if (!lod) for (let i = 0; i < 3; i++) F.box(-0.75 - 0.14 * (2 - i), 0, -1.9, 0.8 + 0.28 * (2 - i), 0.18 * (i + 1), 1.8, FARBE.stufe, { skip: 'rb' });
  // die Gesimse und dazwischen die beiden weißen Stockwerke
  const Y = [[6.3, 9], [9.62, 12.3]];
  const bunt = (y, unten) => schnitzgesims(b, y, VOR, [[0.17, unten, kante, 0], [0.16, -0.06, rot, gelb], [0.14, 0.02, rot], [0.12, 0.05, gelb], [0.13, 0.09, gruen], [0.08, 0.13, gelb]]);
  bunt(OBEN - 0.02, -0.2);
  bunt(9 - 0.08, -0.02);
  for (const [y0, y1] of Y) F.box((L - VOR) / 2, y0 - 0.1, (VOR - T - VOR) / 2, L + VOR, y1 - y0 + 0.16, T + 2 * VOR, weiss, { skip: 'tb' });
  schnitzgesims(b, 12.3, VOR, lod ? [[0.6, 0.05, rot]] : [[0.16, -0.02, rot, gelb], [0.16, 0.05, rot], [0.12, 0.1, gelb], [0.18, 0.16, kante]]);
  // die lange Seite
  b.at(0, 0, VOR, 0, () => {
    gefach(b, {
      von: -VOR + 0.44, bis: L - 0.02, y0: Y[0][0], y1: Y[0][1], bruest: 7.35, fenster: [2.3, 4.25, 7.75, 10.05], fh: 1.42,
      posten: [0.25, 1.72, 2.88, 3.67, 4.83, 5.65, 6.75, 7.17, 8.33, 9.47, 10.63, 11.5, L - 0.13], mitte: [[-0.1, 1.72], [2.88, 3.67], [4.83, 7.17], [8.33, 9.47], [10.63, L - 0.1]],
      boegen: [[0.12, 2.5, 1.62, 0.2, -0.2], [6.9, 2.5, 5.85, 0.2, -0.16], [3.5, 0.95, 3.05, 0.22, 0.12], [5.05, 0.95, 5.45, 0.22, -0.12], [8.5, 0.95, 9.2, 0.22, -0.1], [10.45, 0.95, 9.8, 0.22, -0.1], [10.85, 0.95, 11.3, 0.22, -0.12]],
    });
    gefach(b, {
      von: -VOR + 0.44, bis: L - 0.02, y0: Y[1][0], y1: Y[1][1], bruest: 10.68, fenster: [1.75, 2.88, 5.4, 6.5, 9.6], fh: 1.36,
      posten: [0.45, 1.18, 2.32, 3.46, 4.83, 5.95, 7.08, 8.3, 9.03, 10.17, 11.2, L - 0.13],
      streben: [[0.05, 2.5, 1.02, 0.2], [3.7, 0.2, 4.3, 2.5], [4.75, 2.5, 4.35, 0.2], [5.1, 1, 5.75, 0.2], [7.25, 0.2, 8.15, 2.5], [8.95, 2.5, 8.45, 0.2], [10.3, 0.2, 10.95, 2.5]],
    });
    for (const [y0, y1] of Y) eckstaender(b, -VOR + 0.24, y0 - 0.02, y1);
  });
  // die Giebelseite, x = 0 in der Mitte, rechts die Ecke zum Platz
  b.at(-VOR, 0, -T / 2, -Math.PI / 2, () => {
    const R = T / 2 + VOR;
    const beide = { von: -R + 0.02, bis: R - 0.44, fenster: [-3.1, -2.05, 0.95, 2.1] };
    const posten = [-4.68, -3.64, -2.58, -1.5, -0.45, 0.41, 1.52, 2.66, 3.95];
    gefach(b, {
      ...beide, y0: Y[0][0], y1: Y[0][1], bruest: 7.35, fh: 1.42, posten, mitte: [[-1.5, 0.41], [2.66, R - 0.44]],
      boegen: [[-0.62, 2.1, -1.4, 0.2, -0.16], [-0.28, 2.1, 1.35, 0.2, 0.2], [4.3, 2.5, 2.85, 0.2, 0.2], [-4.5, 0.95, -3.8, 0.2, 0.08], [-2.4, 0.95, -1.75, 0.2, -0.08], [2.45, 0.95, 1.7, 0.2, 0.1], [-3.5, 0.2, -2.75, 0.95, 0.1]],
    });
    gefach(b, {
      ...beide, y0: Y[1][0], y1: Y[1][1], bruest: 10.68, fh: 1.36, posten, mitte: [[2.66, R - 0.44]],
      boegen: [[-0.62, 2.3, -1.4, 0.2, -0.16], [-0.28, 2.3, 1.35, 0.2, 0.2], [4.2, 2.5, 2.85, 0.2, 0.1], [-4.5, 0.95, -3.8, 0.2, 0.1], [1.75, 0.95, 2.4, 0.2, 0.12], [2.4, 0.95, 1.75, 0.2, 0.12], [-1.05, 0.95, -0.7, 0.2, 0.14]],
    });
    for (const [y0, y1] of Y) eckstaender(b, R - 0.24, y0 - 0.02, y1);
    // der Giebel über dem Gesims: zwei Fenster, darüber die vier gemalten Wappen
    const [Y3, Y4, Y5, FIRST] = [12.92, 16, 18.2, 20.3];
    const profil = [[5.42, 12.8], [3.9, 14.42], [0, FIRST], [-3.9, 14.42], [-5.42, 12.8]];
    const halb = y => (y < 14.35 ? 5.4 - ((y - 12.75) * 1.5) / 1.6 : ((FIRST - y) * 3.9) / (FIRST - 14.35)) - 0.14;
    F.poly([[-R, Y3 - 0.1, 0], [R, Y3 - 0.1, 0], [R, 13.3, 0], [3.9, 14.3, 0], [0, FIRST - 0.14, 0], [-3.9, 14.3, 0], [-R, 13.3, 0]], weiss);
    b.at(0, 0, -L - VOR + 0.02, Math.PI, () => F.poly([...profil, [-5.42, 12.6]].map(([x, y]) => [x, y - 0.03, 0]).concat([[5.42, 12.57, 0]]), weiss));
    riegel(b, -halb(Y3) + 0.1, halb(Y3) - 0.1, Y3, 0.22, balken);
    const RY = 14.05;
    riegel(b, -halb(RY), halb(RY), RY - 0.18, 0.17, balken);
    for (const x of [-1.55, 1]) muenzfenster(b, x, RY + 0.06, 1.3);
    for (const x of [-3.1, -2.1, -1, -0.25, 0.45, 1.55, 2.2, 3.1]) pfosten(b, x, Y3 + 0.2, Math.min(Y4, 14.35 + ((3.9 - Math.abs(x)) * (FIRST - 14.35)) / 3.9 - 0.4), balken, 0.2);
    for (const [x0, y0, x1, y1, v] of [[-0.4, 15.4, -0.95, Y3 + 0.2, -0.1], [-0.1, 15.4, 0.4, Y3 + 0.2, 0.1], [2.15, 15.6, 1.65, Y3 + 0.2, 0.06], [3.95, 13.9, 3.2, Y3 + 0.2, 0.05], [-3.95, 13.9, -3.2, Y3 + 0.2, -0.05]]) bogen(b, [x0, y0, x1, y1], v, balken, 0.2);
    const band = (y, vor) => { F.box(0, y, vor / 2, 2 * halb(y + 0.3), 0.14, vor, rot, { skip: 'k', bottom: true }); F.box(0, y + 0.14, vor / 2 + 0.02, 2 * halb(y + 0.3), 0.12, vor + 0.04, gelb, { skip: 'k', bottom: true }); if (!lod) F.box(0, y + 0.26, vor / 2 + 0.03, 2 * halb(y + 0.4), 0.1, vor + 0.06, gruen, { skip: 'k', bottom: true }); };
    band(Y4, 0.14);
    band(Y5, 0.12);
    const wappen = [[-1.5, rot], [-0.52, gelb], [0.48, rot], [1.45, rot]];
    for (const [i, [x, farbe]] of wappen.entries()) { F.rect(x, Y4 + 0.46, 0.05, 0.42, 0.62, farbe); if (!lod) F.extrude(outward([[-0.13, 0.5], [0.13, 0.5], [0.13, 0.28], [0, 0.1], [-0.13, 0.28]].map(([p, q]) => [x + p, Y4 + 0.46 + q])), 0, 0.062, i % 2 ? kante : gelb, FLACH); }
    riegel(b, -halb(Y4 + 1.2), halb(Y4 + 1.2), Y4 + 1.12, 0.14, balken);
    for (const x of [-2, -1, 0, 0.98, 1.95]) pfosten(b, x, Y4 + 0.34, Math.min(Y5, FIRST - 0.35 - (Math.abs(x) + 0.12) * 1.53), balken, 0.17);
    // das Dach mit dem Knick über der Traufe
    giebeldach(b, profil, [-L - VOR, 0.75], 0.26, schindel, kante);
    F.box(5.45, 12.62, (0.75 - L - VOR) / 2, 0.16, 0.16, L + VOR + 0.7, blei, { bottom: true });
    // auf der Seite zum Platz: Dachfenster, eine kleine Gaube und der Schornstein aus Backstein
    const dachy = x => FIRST - (x * (FIRST - 14.42)) / 3.9;
    b.dach(() => F.box(1.05, dachy(1.05) - 0.7, -9.1, 0.95, 1.75, 0.8, ziegel, { skip: 'b' }));
    F.box(1.05, dachy(1.05) + 1.05, -9.1, 1.05, 0.1, 0.9, kante, { bottom: true });
    if (lod) return;
    // über dem Gesims reicht die Wand bis unter das Dach
    for (const s of [-1, 1]) b.at(s * (R - 0.1), 0, (-L - VOR) / 2, (s * Math.PI) / 2, () => F.rect(0, 12.8, 0, L + VOR, 0.72, weiss));
    const luke = (x, z, w, h) => { const q = x - h / Math.hypot(1, 1.51); G.quad([x, dachy(x) + 0.09, z + w / 2], [x, dachy(x) + 0.09, z - w / 2], [q, dachy(q) + 0.09, z - w / 2], [q, dachy(q) + 0.09, z + w / 2], glas); };
    luke(2.35, -5, 0.6, 0.8);
    luke(3.6, -8.4, 0.75, 0.9);
    luke(3.6, -11.2, 0.75, 0.9);
    b.at(3.55, 0, -4.9, Math.PI / 2, () => {
      const y = dachy(3.55);
      F.extrude([[-0.42, y - 0.2], [0.42, y - 0.2], [0.42, y + 0.6], [0, y + 0.95], [-0.42, y + 0.6]], -0.75, 0.02, kante, { caps: 'f' });
      G.rect(0, y + 0.12, 0.035, 0.6, 0.45, glas);
    });
  });
  // der Ausleger an der Ecke: schwarzes Eisen mit einem goldenen Schild
  if (!lod) b.at(-0.35, 0, 0.35, -Math.PI / 4, () => {
    F.box(0, 4.1, 0.05, 0.06, 1.5, 0.06, FARBE.eisen, { bottom: true });
    F.box(0, 5.2, 0.5, 0.05, 0.06, 0.95, FARBE.eisen, { bottom: true });
    b.at(0, 0, 0.6, Math.PI / 2, () => F.extrude([[-0.02, 4.67], [0.17, 4.92], [-0.02, 5.22], [-0.2, 4.92]], -0.03, 0.03, gelb));
  });
}

// ---- Ganz rechts: das rote Haus mit seiner Gaube --------------------------------------------------------------------------------------------
const ROTHAUS = { w: 6.3, traufe: 11.85, first: 16.4, tief: 8.2 };
function roteshaus(b) {
  const { F, G, lod } = b;
  const { feuer, gewaende, brettgrau, schiefer, wandschiefer, kante, blei, glas, tief, holz, weiss } = FARBE;
  const { w, traufe: t, first, tief: T } = ROTHAUS;
  const r = w / 2;
  const [vor, zf] = [0.55, -T / 2];
  const k = (first - t) / (vor - zf);
  b.at(r, 0, 0, 0, () => {
    F.rect(0, 0, 0, w, t, feuer);
    b.at(0, 0, -T, Math.PI, () => F.rect(0, 0, 0, w, t, feuer));
    for (const s of [-1, 1]) { const p = [[0, 0], [t + (vor * k) - 0.08, 0], [first - 0.08, zf], [t + (vor * k) - 0.08, -T], [0, -T]].map(([y, z]) => [s * r, y, z]); F.poly(s > 0 ? p.reverse() : p, feuer); }
    b.dach(() => { F.quad([-r, t, vor], [r + 0.12, t, vor], [r + 0.12, first, zf], [-r, first, zf], schiefer); F.quad([r + 0.12, t + vor * k, -T], [-r, t + vor * k, -T], [-r, first, zf], [r + 0.12, first, zf], schiefer); });
    b.at(r, 0, 0, Math.PI / 2, () => { brett(b, [[-vor, t - 0.03], [-zf, first - 0.03]], 0.22, -0.02, 0.1, kante); brett(b, [[-zf, first - 0.03], [T, t + vor * k - 0.03]], 0.22, -0.02, 0.1, kante); });
    F.box(0, t - 0.24, vor / 2, w - 0.04, 0.22, vor + 0.04, gewaende, { skip: 'k', bottom: true });
    F.box(0.04, t - 0.08, vor + 0.06, w + 0.06, 0.15, 0.15, blei, { bottom: true });
    // drei Reihen hoher Fenster, dazwischen graue Bänder
    for (const [y, h] of [[4.75, 1.65], [7.45, 1.55], [9.95, 1.35]]) for (let i = -2; i <= 2; i++) fenster(b, i * 1.18, y, 0.62, h, { rahmen: gewaende, rand: 0.11, holz, quer: 2 });
    for (const y of [6.8, 9.4]) F.box(0, y, 0.05, w - 0.03, 0.22, 0.12, gewaende, { skip: 'k', bottom: true });
    // unten das Café unter seinem grauen Feld
    F.box(0, 3.05, 0.1, w - 0.03, 1.15, 0.22, brettgrau, { skip: 'k', bottom: true });
    F.rect(0, 0, 0.02, w - 0.05, 3.05, tief);
    for (const x of [-3, -0.9, 1.1, 3]) F.box(x, 0, 0.08, 0.26, 3.05, 0.16, weiss, { skip: 'kbt' });
    for (const x of [-1.95, 2.05]) G.rect(x, 0.6, 0.04, 1.6, 2.2, glas, { licht: true });
    // die Gaube mit Giebel, rundum verschiefert
    const [gx, gz] = [-0.1, -0.5];
    const y0 = t + (vor - gz) * k;
    b.at(gx, 0, gz, 0, () => {
      const lang = 3;
      F.extrude([[-1.25, y0 - 0.5], [1.25, y0 - 0.5], [1.25, y0 + 1.75], [0, y0 + 2.95], [-1.25, y0 + 1.75]], -lang, 0, wandschiefer, { caps: 'f' });
      for (const s of [-1, 1]) fenster(b, s * 0.62, y0 + 0.2, 0.55, 1.3, { rahmen: weiss, rand: 0.08, holz, quer: 1 });
      giebeldach(b, [[1.5, y0 + 1.63], [0, y0 + 3.07], [-1.5, y0 + 1.63]], [-lang, 0.35], 0.16, schiefer, kante);
    });
    if (!lod) F.box(-r + 0.16, 0, 0.14, 0.12, t - 0.3, 0.12, blei, { skip: 'kbt' });
  });
}

// ---- In der Mitte: Eisenmarkt 7 auf seiner Terrasse ------------------------------------------------------------------------------------------
const SIEBEN = { x: -7.1, z: -5.4, r: 4.3, tief: 8.2, fuss: 1.72 };
function sieben(b) {
  const { F, G, lod } = b;
  const { creme, weiss, braun, tuerkis, butzen, schiefer, wandschiefer, kante, tief, sandrot, holz, eisen, mauer } = FARBE;
  const { r, tief: T, fuss: B } = SIEBEN;
  const [Y1, Y2, Y3, YW, FIRST] = [B + 3.4, B + 6.85, B + 10.15, B + 12.95, B + 17.1];
  const VORN = [0.12, 0.3]; // die beiden Stockwerke stehen vor
  // das Erdgeschoss: Tür und drei Bogenfenster mit gelbgrünen Butzenscheiben in braunem Holz
  F.box(0, 0, -T / 2, 2 * r, Y1, T, weiss, { skip: 'tb' });
  F.box(-r + 0.42, B, 0.03, 0.9, 0.55, 0.08, sandrot, { skip: 'k' });
  const n = lod ? 5 : 10;
  const boegen = [[-2.85, 1.55, 0], [-1.05, 1.45, 0.85], [0.78, 1.45, 0.85], [2.62, 1.5, 0.85]];
  for (const [i, [x, w, y]] of boegen.entries()) {
    F.extrude(arch(x, w + 0.36, B + (i ? y - 0.14 : 0), (i ? 2.92 - y : 2.78) + 0.16, n), 0, 0.12, braun, { caps: 'f' });
    const loch = arch(x, w, B + (i ? y : 0.02), (i ? 2.76 - y : 2.74), n);
    if (i) G.extrude(loch, 0.12, 0.135, butzen, { ...FLACH, licht: true });
    else F.extrude(loch, 0.12, 0.135, tief, FLACH);
    if (i && !lod) for (let q = -3; q <= 3; q++) F.rect(x + q * 0.2, B + y + 0.02, 0.145, 0.025, 2.72 - y - (w / 2) * (1 - Math.sqrt(Math.max(0, 1 - ((q * 0.2) / (w / 2)) ** 2))) - 0.06, kante);
    if (i && !lod) for (let q = 1; q < 6; q++) F.rect(x, B + y + q * 0.22, 0.148, w - 0.04, 0.025, kante);
  }
  for (const x of [-r + 0.52, r - 0.75]) F.box(x, B, 0.05, 0.16, 3.3, 0.1, braun, { skip: 'kbt' });
  F.box(-0.1, B + 3.12, 0.05, 2 * r - 1.3, 0.14, 0.1, braun, { skip: 'k', bottom: true });
  // die beiden Fachwerkgeschosse
  const X = [-2.85, -1.02, 1.02, 2.85];
  for (const [i, y0] of [Y1, Y2].entries()) {
    const [z, zu] = [VORN[i], i ? VORN[0] : 0];
    const y1 = i ? Y3 : Y2;
    const rr = r + VORN[i];
    F.box(0, y0 - 0.02, z - (T + z) / 2, 2 * rr, y1 - y0, T + z, creme, { skip: 't', bottom: true });
    F.box(0, y0 - 0.16, (z + 0.06 + zu - 0.1) / 2, 2 * rr + 0.04, 0.3, z + 0.16 - zu, braun, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) b.at(s * rr, 0, -T / 2 + z / 2, (s * Math.PI) / 2, () => {
      const h = (T + z) / 2;
      riegel(b, -h + 0.02, h - 0.02, y0 - 0.14, 0.28, braun, 0.06);
      F.box(s * (-h + 0.16), y0 + 0.14, 0.035, 0.3, y1 - y0 - 0.16, 0.07, braun, { skip: 'ktb' });
      for (const q of [-1.7, 0.9, 3]) fenster(b, s * -q, y0 + 1.15, 0.8, 1.5, { rahmen: tuerkis, rand: 0.12, holz, quer: 1 });
    });
    b.at(0, 0, z, 0, () => {
      const oben = y1 - 0.16;
      const bruest = y0 + 1.22;
      for (const s of [-1, 1]) pfosten(b, s * (rr - 0.17), y0 + 0.1, oben, braun, 0.32);
      riegel(b, -rr + 0.05, rr - 0.05, bruest - 0.2, 0.17, braun);
      riegel(b, -rr + 0.05, rr - 0.05, oben - 0.14, 0.18, braun);
      if (!i) riegel(b, -rr + 0.05, rr - 0.05, y0 + 0.3, 0.2, braun);
      for (const x of X) {
        for (const s of [-1, 1]) pfosten(b, x + s * 0.69, y0 + 0.1, oben, braun, 0.2);
        F.box(x, bruest - 0.02, 0.04, 1.18, 1.86, 0.1, tuerkis, { skip: 'k', bottom: true });
        b.at(0, 0, 0.06, 0, () => fenster(b, x, bruest + 0.12, 0.94, 1.6, { holz, quer: 0 }));
        if (!lod) F.rect(x, bruest + 1.2, 0.157, 0.9, 0.08, holz);
      }
      // zwischen den Fenstern kurze Riegel
      for (const x of [-1.93, 0, 1.93]) for (const q of i ? [0.95] : [0.62, 1.25]) riegel(b, x - 0.16, x + 0.16, bruest + q, 0.13, braun);
      if (!i) {
        // unter den Fenstern abwechselnd schräge Hölzer, außen gebogene
        for (const [nr, x] of X.entries()) strebe(b, x - (nr % 2 ? 0.5 : -0.5), y0 + 0.5, x + (nr % 2 ? 0.5 : -0.5), bruest - 0.18, braun, 0.17);
        for (const s of [-1, 1]) bogen(b, [s * (rr - 0.32), bruest - 0.1, s * (rr - 0.72), y0 + 0.5], s * 0.16, braun, 0.17);
      } else {
        // die Reihe aus gekreuzten Fußbögen und an den Ecken lange Streben
        for (const x of X) for (const s of [-1, 1]) bogen(b, [x + s * 0.88, y0 + 0.14, x + s * 0.04, bruest - 0.16], s * 0.14, braun, 0.17);
        for (const s of [-1, 1]) { strebe(b, s * (rr - 0.3), oben - 0.1, s * (rr - 0.98), y0 + 0.16, braun, 0.19); bogen(b, [s * (rr - 0.36), y0 + 0.14, s * (rr - 0.98), bruest - 0.16], s * 0.12, braun, 0.17); }
        for (const s of [-1, 1]) riegel(b, s * rr - (s > 0 ? 0.92 : -0.3), s * rr - (s > 0 ? 0.3 : -0.92), bruest + 1.05, 0.14, braun);
      }
    });
  }
  // das Dach: der verschieferte Giebel mit ausgestelltem Fuß, darüber der Walm mit seiner Spitze
  const zg = VORN[1] + 0.12;
  const profil = [[5.3, Y3 - 0.12], [4.55, Y3 + 0.75], [3.78, Y3 + 1.9], [3.2, YW + 0.05]];
  const zw = zg + 0.42;
  const zspitz = zg - 2.35;
  const hinten = -T - 0.35;
  b.dach(() => {
    F.extrude(outward([[-4.72, Y3 + 0.1], [4.72, Y3 + 0.1], [4.35, Y3 + 0.85], [3.6, Y3 + 1.98], [3.12, YW], [-3.12, YW], [-3.6, Y3 + 1.98], [-4.35, Y3 + 0.85]]), zg - 0.1, zg, wandschiefer, { caps: 'f' });
    F.quad([-4.95, Y3 - 0.06, zg + 0.3], [4.95, Y3 - 0.06, zg + 0.3], [4.5, Y3 + 0.62, zg + 0.012], [-4.5, Y3 + 0.62, zg + 0.012], wandschiefer);
    for (const s of [-1, 1]) {
      const flaeche = p => F.poly(s > 0 ? p : p.reverse(), schiefer);
      for (let i = 1; i < 4; i++) { const [p, q] = [profil[i - 1], profil[i]]; flaeche([[s * p[0], p[1], zg + 0.42], [s * p[0], p[1], hinten], [s * q[0], q[1], hinten], [s * q[0], q[1], zg + 0.42]]); }
      flaeche([[s * 3.2, YW + 0.05, zw], [s * 3.2, YW + 0.05, hinten], [0, FIRST, hinten], [0, FIRST, zspitz]]);
    }
    F.tri([-3.2, YW + 0.05, zw], [3.2, YW + 0.05, zw], [0, FIRST, zspitz], schiefer);
  });
  F.box(0, YW - 0.12, zg + 0.18, 6.5, 0.15, 0.5, kante, { skip: 'k', bottom: true });
  F.box(0, Y3 - 0.16, zg + 0.04, 2 * r + 0.7, 0.13, 0.55, kante, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) {
    F.extrude(outward([...profil.map(([x, y]) => [s * x, y - 0.03]), ...profil.map(([x, y]) => [s * (x - 0.1), y - 0.3]).reverse()]), zg - 0.02, zg + 0.416, kante, { caps: 'f', bottom: true });
    F.box(s * 4.98, Y3 - 0.24, (zg + hinten) / 2 + 0.2, 0.68, 0.12, zg - hinten - 0.05, kante, { bottom: true });
  }
  b.at(0, 0, hinten + 0.02, Math.PI, () => F.extrude(outward([[4.9, Y3 - 0.2], ...profil.map(([x, y]) => [x, y - 0.02]), [0, FIRST - 0.02], ...profil.map(([x, y]) => [-x, y - 0.02]).reverse(), [-4.9, Y3 - 0.2]]), -0.3, 0, schiefer, { caps: 'f', bottom: true }));
  for (const x of [-2.35, -1.45, 1.35, 2.3]) b.at(0, 0, zg, 0, () => fenster(b, x, Y3 + 1.12, 0.56, 1.25, { rahmen: holz, rand: 0.07, holz, quer: 1 }));
  F.rod([0, FIRST - 0.15, zspitz], [0, FIRST + 0.75, zspitz], 0.05, kante, { seg: 5, caps: true });
  F.ball(0, FIRST + 0.22, zspitz, 0.15, kante, { ws: lod ? 5 : 8, hs: lod ? 3 : 5 });
  if (!lod) { const y = YW + 1.55; const z = zw - ((zw - zspitz) * (y - YW - 0.05)) / (FIRST - YW - 0.05); G.quad([-0.35, y, z + 0.08], [0.35, y, z + 0.08], [0.35, y + 0.65, z + 0.08 - 0.65 * ((zw - zspitz) / (FIRST - YW))], [-0.35, y + 0.65, z + 0.08 - 0.65 * ((zw - zspitz) / (FIRST - YW))], holz); }
  // zwei schmiedeeiserne Wirtshausschilder an den Ecken
  for (const s of [-1, 1]) b.at(s * (r + 0.16), 0, -0.2, 0, () => {
    F.box(s * 0.62, Y1 + 0.6, 0, 1.15, 0.05, 0.05, eisen, { bottom: true });
    F.box(s * 0.68, Y1 + 0.72, 0, 0.62, 0.66, 0.07, eisen, { bottom: true });
    F.box(s * 0.66, Y1 + 0.12, 0, 1.12, 0.34, 0.06, eisen, { bottom: true });
    if (!lod) F.rect(s * 0.68, Y1 + 0.88, 0.05, 0.3, 0.32, sandrot);
  });
  // die Terrasse mit ihrer Mauer aus Bruchstein und dem Geländer
  const [x0, x1, zt] = [-1.95, r + 0.35, 2.3];
  F.box((x0 + x1) / 2, 0, zt / 2, x1 - x0, B - 0.04, zt, mauer, { skip: 'kb' });
  F.box((x0 + x1) / 2, B - 0.04, zt / 2 + 0.03, x1 - x0 + 0.12, 0.1, zt + 0.06, FARBE.stufe, { skip: 'k', bottom: true });
  for (const [xx, ww, zz, dd] of [[(x0 + x1) / 2, x1 - x0, zt - 0.08, 0.05], [x1 - 0.06, 0.05, zt / 2, zt - 0.15], [x0 + 0.06, 0.05, zt / 2, zt - 0.15]]) for (const y of [B + 0.18, B + 1.02]) F.box(xx, y, zz, ww, 0.05, dd, eisen, { bottom: true });
  const stab = lod ? 5 : 26;
  for (let i = 0; i <= stab; i++) F.box(x0 + 0.06 + (i * (x1 - x0 - 0.12)) / stab, B + 0.06, zt - 0.08, i % 13 ? 0.028 : 0.06, 0.97, 0.03, eisen, { skip: 'kbt' });
  for (let i = 1; i < (lod ? 2 : 9); i++) F.box(x1 - 0.06, B + 0.06, (i * zt) / 9, 0.03, 0.97, 0.028, eisen, { skip: 'bt' });
  // links die Stufen zur Haustür
  for (let i = 0; i < 5; i++) F.box(-3.05, 0, 0.35 + (4 - i) * 0.16, 2.1 + (4 - i) * 0.05, B - 0.1 - (4 - i) * 0.17, 0.7 + (4 - i) * 0.32, i > 2 ? sandrot : FARBE.stufe, { skip: 'kb' });
}
/** Die runden Stufen vor der Terrasse; oben steht in Wirklichkeit der Brunnen. */
function treppe(b) {
  const n = b.lod ? 10 : 24;
  for (let i = 0; i < 5; i++) {
    const r = 5.35 - i * 0.36;
    const pts = [[-5.6 + i * 0.3, -2.6], ...Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI - (k / n) * Math.PI; return [Math.cos(a) * r * (a > Math.PI / 2 ? 1.06 : 0.93), Math.sin(a) * r * 0.92]; }), [r * 0.93, -2.6]];
    loft(b.F, [[pts, i ? i * 0.165 : 0.01], [pts, (i + 1) * 0.165]], i % 2 ? FARBE.stufe : mix(FARBE.stufe, FASSADE.kiesel, 0.12));
  }
}

// ---- Dahinter: die Häuser der Gasse ----------------------------------------------------------------------------------------------------------
function gasse(b) {
  const { hausgelb, hausgrau, orange, gewaende, laden, kaempfer, glas, creme, tief, holz } = FARBE;
  const { F, G } = b;
  const reihe = (yy, xs, w, h, o) => { for (const y of yy) for (const x of xs) fenster(b, x, y, w, h, { rand: 0.08, holz, quer: 1, ...o }); };
  b.at(MUENZ.x, 0, MUENZ.z, MUENZ.dreh, () => b.at(0, 0, -MUENZ.tief - VOR, -Math.PI / 2, () => {
    // gelb mit grauem Laden, daneben das hellgraue mit weinroten Rahmen
    b.at(-1.95, 0, 0, 0, () => giebelhaus(b, { r: 1.93, traufe: 11.7, first: 16, tief: 6, wand: hausgelb, kante: creme }, () => {
      reihe([4.6, 7.1, 9.5], [-1.15, 0, 1.15], 0.62, 1.4, { rahmen: gewaende });
      fenster(b, 0, 12.4, 0.55, 1.1, { rahmen: gewaende, rand: 0.08, holz, quer: 1 });
      F.box(0, 0, 0.06, 3.7, 3.7, 0.12, laden, { skip: 'kb' });
      for (const s of [-1, 1]) G.rect(s * 0.85, 0.7, 0.13, 1.4, 2.2, glas, { licht: true });
    }));
    b.at(-5.55, 0, -0.06, 0, () => giebelhaus(b, { r: 1.65, traufe: 10.4, first: 13.8, tief: 5, wand: hausgrau }, () => {
      reihe([4.4, 6.9, 9.1], [-0.85, 0.35, 1.1], 0.5, 1.25, { rahmen: kaempfer });
      F.box(0, 0, 0.06, 3.1, 3.4, 0.12, mix(laden, tief, 0.3), { skip: 'kb' });
    }));
  }));
  // am Ende der Gasse das orangefarbene Haus
  b.at(-3.9, 0, -14.9, -0.28, () => giebelhaus(b, { r: 2.6, traufe: 8.8, first: 13.4, tief: 2.6, wand: orange, kante: mix(FARBE.gelb, HOLZ.honig, 0.4) }, () => {
    reihe([4.3, 6.8], [-1.75, -0.6, 0.6, 1.75], 0.62, 1.3, { rahmen: creme });
    reihe([9.3], [-0.45, 0.45], 0.5, 1.2, { rahmen: creme });
    F.box(0, 3.3, 0.08, 5.1, 0.2, 0.2, creme, { skip: 'k', bottom: true });
    F.rect(0, 0, 0.02, 4.6, 3, tief);
  }));
}

// ---- Links: die Schieferhäuser mit dem roten Fachwerk --------------------------------------------------------------------------------------------
// x läuft an der Vorderwand von links nach rechts: Schiefer, rotes Fachwerk unter dem großen Giebel, rotes Fachwerk unter dem kleinen.
const LINKS = { x: -22.3, z: -0.2, dreh: 0.56, w: 11.2, schiefer: 3.3, knick: 6.9, tief: 3.4 };
function linkeshaus(b) {
  const { F, G, lod } = b;
  const { weiss, fachrot, rot, wandschiefer, schiefer, rahmengruen, brettgrau, glas, tief, holz, kaempfer, kante } = FARBE;
  const { w: W, schiefer: A, knick: B, tief: T, dreh } = LINKS;
  const [Y1, Y2, Y3] = [4, 6.95, 9.75];
  const first = [15.1, 13.3];
  // unten die Läden hinter hellen Brettern
  F.rect(W / 2, 0, 0, W, Y1, brettgrau);
  if (!lod) for (let i = 0; i < 12; i++) F.rect(W / 2, 0.4 + i * 0.28, 0.01, W - 0.02, 0.03, mix(brettgrau, HOLZ.schwarz, 0.3));
  for (const [x, w] of [[1.75, 2.9], [8.6, 2.2], [10.4, 0.9]]) { F.box(x, 0.35, 0.04, w, 2.5, 0.12, x > 10 ? tief : holz, { skip: 'k', bottom: true }); G.rect(x, 0.5, 0.115, w - 0.2, 2.2, glas, { licht: true }); }
  F.box(5.2, 0.05, 0.04, 2.9, 2.75, 0.1, tief, { skip: 'k', bottom: true });
  G.rect(4.6, 0.6, 0.1, 1.3, 1.9, glas, { licht: true });
  F.box(5.2, 2.85, 0.07, 3, 0.75, 0.16, kaempfer, { skip: 'k', bottom: true });
  // das rote Gesims über den Läden
  F.box(W / 2, Y1 - 0.3, 0.13, W, 0.34, 0.28, fachrot, { skip: 'k', bottom: true });
  F.box(W / 2, Y1 + 0.04, 0.17, W, 0.14, 0.36, mix(fachrot, rot, 0.6), { skip: 'k', bottom: true });
  // links die verschieferte Wand mit je vier schmalen Fenstern
  b.dach(() => F.box(A / 2 + 0.01, Y1 + 0.1, 0.04, A - 0.02, Y3 - Y1 - 0.05, 0.12, wandschiefer, { skip: 'kb' }));
  for (const y of [Y1 + 1.15, Y2 + 1.1]) for (let i = 0; i < 4; i++) b.at(0, 0, 0.1, 0, () => fenster(b, 0.62 + i * 0.74, y, 0.44, 1.15, { rahmen: holz, rand: 0.06, holz, quer: 2 }));
  for (const y of [Y2 - 0.16, Y3 - 0.16]) F.box(A / 2, y, 0.08, A - 0.02, 0.22, 0.2, fachrot, { skip: 'k', bottom: true });
  // rechts das rote Fachwerk mit weißen Feldern
  F.rect((A + W) / 2, Y1, 0.02, W - A, Y3 - Y1, weiss);
  F.box((A + W) / 2, Y2, 0.09, W - A - 0.002, Y3 - Y2, 0.18, weiss, { skip: 'k', bottom: true });
  for (const [y0, y1, z] of [[Y1 + 0.18, Y2, 0.02], [Y2, Y3, 0.18]]) b.at(0, 0, z, 0, () => {
    for (const [y, h] of [[y0, 0.24], [y0 + 0.93, 0.18], [y1 - 0.22, 0.22]]) riegel(b, A + 0.012, W - 0.012, y, h, fachrot);
    for (const x of [A + 0.14, 4.42, B - 0.02, B + 0.22, 9.2, W - 0.14]) pfosten(b, x, y0 + 0.2, y1 - 0.2, fachrot, 0.26);
    for (const x of [3.9, 5.25, 6.02, 7.95, 8.72, 10.35]) {
      F.box(x, y0 + 1.06, 0.045, 0.76, 1.42, 0.11, rahmengruen, { skip: 'k', bottom: true });
      b.at(0, 0, 0.07, 0, () => fenster(b, x, y0 + 1.16, 0.56, 1.22, { holz, quer: 2 }));
    }
    for (const x of [5.63, 8.33]) pfosten(b, x, y0 + 0.2, y0 + 1, fachrot, 0.2);
    // schräge Hölzer: neben den Fenstern über die ganze Höhe, darunter kurze
    for (const [x0, x1] of [[6.38, 6.82], [9.35, 9.9]]) strebe(b, x0, y0 + 1.05, x1, y1 - 0.2, fachrot, 0.18);
    for (const [x0, x1] of [[4.62, 4.84], [7.3, 7.52]]) strebe(b, x1, y0 + 1.05, x0, y1 - 0.2, fachrot, 0.18);
    for (const [x0, x1] of [[4.7, 5.4], [6.6, 5.85], [7.35, 8.05], [9.05, 8.6], [10.9, 10.2]]) strebe(b, x0, y0 + 0.95, x1, y0 + 0.22, fachrot, 0.18);
  });
  if (!lod) for (let i = 0; i < 9; i++) F.box(A + 0.35 + i * 0.93, Y2 - 0.24, 0.12, 0.2, 0.24, 0.22, fachrot, { skip: 'kt', bottom: true });
  // die beiden Giebel aus Schiefer mit roten Kanten
  const giebel = [[-0.15, B, first[0]], [B, W + 0.15, first[1]]];
  const zg = 0.24;
  const klar = p => kappe(p, [Math.cos(dreh), Math.sin(dreh)], 0.03);
  for (const [i, [x0, x1, f]] of giebel.entries()) {
    const m = (x0 + x1) / 2;
    b.dach(() => {
      F.extrude([[x0 + 0.17, Y3], [x1 - 0.02, Y3], [x1 - 0.02, Y3 + 0.1], [m, f - 0.12], [x0 + 0.17, Y3 + 0.1]], 0.02, zg - i * 0.03, wandschiefer, { caps: 'f', bottom: true });
      F.poly(klar([[x0, Y3 - 0.02, zg + 0.3], [m, f, zg + 0.3], [m, f, -T], [x0, Y3 - 0.02, -T]]), schiefer);
      F.poly([[x1, Y3 - 0.02, zg + 0.3], [x1, Y3 - 0.02, -T], [m, f, -T], [m, f, zg + 0.3]], schiefer);
    });
    if (!i) { const [q, hoch] = [(0.03 + T * Math.sin(dreh)) / Math.cos(dreh), x => Y3 - 0.04 + ((x - x0) * (f - Y3)) / (m - x0)]; F.poly([[q, Y3 - 0.1, -T], [-0.12, Y3 - 0.1, 0.24], [-0.12, hoch(-0.12), 0.24], [q, hoch(q), -T]], wandschiefer); }
    brett(b, [[x0, Y3 - 0.08], [m, f - 0.07]], 0.24, zg - 0.05, zg + 0.296, fachrot);
    brett(b, [[m, f - 0.07], [x1, Y3 - 0.08]], 0.24, zg - 0.05, zg + 0.296, fachrot);
    const licht = i ? [[8.7, 0.7], [9.42, 0.7]] : [[2, 0.75], [4.4, 0.75], [5.5, 0.75]];
    for (const [x, y] of licht) b.at(0, 0, zg - i * 0.03, 0, () => fenster(b, x, Y3 + y, 0.5, 0.95, { rahmen: holz, rand: 0.05, holz, quer: 2 }));
  }
  // die rechte Seite und die Rückwand
  b.at(W, 0, -T / 2, Math.PI / 2, () => F.rect(0, 0, 0, T, Y3, wandschiefer));
  b.at(0, 0, -T, Math.PI, () => F.extrude(outward([[-2.2, 0], [-W, 0], [-W, Y3], [-9.05, first[1] - 0.05], [-B, Y3], [-3.4, first[0] - 0.05], [-2.2, Y3 + 1.6]]), -0.02, 0, wandschiefer, FLACH));
  // das rote Fallrohr an der rechten Ecke
  F.box(W - 0.02, 0.2, 0.34, 0.13, Y3 - 0.4, 0.13, fachrot, { skip: 'bt' });
  F.box(W - 0.02, Y3 - 0.35, 0.34, 0.34, 0.34, 0.3, mix(fachrot, kante, 0.2), { bottom: true });
}
/** Um die Ecke zur Krämerstraße: das rot verputzte Haus mit grünen Rahmen und Schiefergiebel. x läuft nach vorn zur Ecke. */
function krameck(b) {
  const { F, G, lod } = b;
  const { putzrot, rahmengruen, laden, wandschiefer, schiefer, holz, glas } = FARBE;
  const [R, T, Y, first] = [3.8, 4, 9.5, 13.6];
  const gruen = mix(rahmengruen, LACK.taube, 0.35);
  F.rect(0, 0, 0, 2 * R, Y, putzrot);
  F.quad([R, 0, 0], [R + 0.05, 0, -0.16], [R + 0.05, Y + 0.2, -0.16], [R, Y, 0], putzrot); // um die Ecke bis in das Schieferhaus, sonst bleibt dort ein Spalt
  F.box(0, 0, 0.03, 2 * R - 0.02, 3.7, 0.08, laden, { skip: 'kb' });
  F.box(-0.2, 0.3, 0.09, 5.4, 2.9, 0.08, holz, { skip: 'k', bottom: true });
  for (const [x, w] of [[-2.2, 1.1], [-0.2, 2.6], [1.85, 1.1]]) G.rect(x, 0.45, 0.14, w, 2.6, glas, { licht: true });
  for (const y of [4.75, 7.5]) for (const x of [-1.95, -0.85, 0.35, 1.45]) fenster(b, x, y, 0.72, 1.3, { rahmen: gruen, rand: 0.13, holz, quer: 2 });
  for (const y of [6.55, 9.2]) F.box(0, y, 0.06, 2 * R - 0.02, 0.2, 0.14, gruen, { skip: 'k', bottom: true });
  // drei spitze Zacken über dem Laden
  if (!lod) for (const x of [-1.7, 0.1, 1.9]) F.extrude([[x - 0.4, 3.66], [x + 0.4, 3.66], [x, 4.4]], 0, 0.09, laden, { caps: 'f' });
  b.dach(() => F.extrude([[-R, Y - 0.02], [R, Y - 0.02], [R, Y + 0.05], [0, first - 0.12], [-R, Y + 0.05]], -0.1, 0.02, wandschiefer, { caps: 'f' }));
  brett(b, [[-R, Y - 0.03], [0, first - 0.03]], 0.22, 0, 0.376, gruen);
  brett(b, [[0, first - 0.03], [R, Y - 0.03]], 0.22, 0, 0.376, gruen);
  for (const s of [-1, 1]) fenster(b, s * 0.45, Y + 1.1, 0.5, 0.95, { rahmen: gruen, rand: 0.1, holz, quer: 1 });
  b.dach(() => {
    F.quad([-R, Y, -T], [-R, Y, 0.38], [0, first, 0.38], [0, first, -T], schiefer);
    // vorn schneidet die Vorderwand des Schieferhauses das Dach ab
    const [s, c] = [Math.sin(LINKS.dreh), Math.cos(LINKS.dreh)];
    F.poly(kappe([[R, Y, 0.38], [R, Y, -T], [0, first, -T], [0, first, 0.38]], [-c, s], -c * R - 0.02), schiefer);
  });
  b.at(-R, 0, -T / 2, -Math.PI / 2, () => F.rect(0, 0, 0, T, Y, putzrot));
  b.at(0, 0, -T, Math.PI, () => F.poly([[-0.3, 0, 0], [R, 0, 0], [R, Y, 0], [0, first - 0.06, 0], [-0.3, first - 0.4, 0]], putzrot));
}
/** Das weiße Haus an der Gasse hinter dem roten Fachwerk, mit zwei Gauben. */
function weisseshaus(b) {
  const { F, lod } = b;
  const { hausgrau, gewaende, schiefer, wandschiefer, kante, laden, holz } = FARBE;
  const [w, t, T, first] = [6.4, 10.2, 3, 13];
  const [vor, zf] = [0.45, -T];
  const k = (first - t) / (vor - zf);
  b.at(w / 2, 0, 0, 0, () => {
    F.box(0, 0, -T / 2, w, t, T, hausgrau, { skip: 'tb' });
    for (const s of [-1, 1]) { const p = [[s * w / 2, t, 0], [s * w / 2, t, -T], [s * w / 2, first - 0.02, -T], [s * w / 2, t + vor * k - 0.02, 0]]; F.poly(s > 0 ? p : p.reverse(), wandschiefer); } // (das Dach steht seitlich nicht über: bis knapp darunter)
    b.at(0, 0, -T, Math.PI, () => F.rect(0, t, 0, w, first - t - 0.08, wandschiefer));
    b.dach(() => F.quad([-w / 2, t, vor], [w / 2, t, vor], [w / 2, first, zf], [-w / 2, first, zf], schiefer));
    F.box(0, t - 0.2, vor / 2, w - 0.02, 0.2, vor + 0.06, gewaende, { skip: 'k', bottom: true });
    F.box(0, 0, 0.05, w - 0.03, 3.3, 0.1, laden, { skip: 'kb' });
    for (const y of [4.3, 7.1]) for (const x of [-2.2, -0.75, 0.75, 2.2]) fenster(b, x, y, 0.75, 1.5, { rahmen: gewaende, rand: 0.09, holz, quer: 2 });
    for (const x of [-1.5, 1.4]) b.at(x, 0, -0.3, 0, () => {
      const y = t + (vor + 0.3) * k;
      F.extrude([[-0.6, y - 0.3], [0.6, y - 0.3], [0.6, y + 1.2], [0, y + 1.75], [-0.6, y + 1.2]], -2, 0, wandschiefer, { caps: 'f' });
      fenster(b, 0, y + 0.12, 0.62, 1.05, { rahmen: holz, rand: 0.08, holz, quer: 1 });
      if (!lod) giebeldach(b, [[0.78, y + 1.1], [0, y + 1.85], [-0.78, y + 1.1]], [-2, 0.25], 0.12, schiefer, kante);
    });
  });
}

// Bruchstein: die Mauer der Terrasse, die dunklen Sockel; Sandstein in Lagen: die Pfeiler der Alten Münz
export const eisenmarktWetzlar = quader(bruchstein(bauwerk(46.6, 18.6, 21.6, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(MUENZ.x, 0, MUENZ.z, MUENZ.dreh, () => {
    muenz(b);
    b.at(MUENZ.lang - 0.04, 0, -0.1, -0.13, () => roteshaus(b));
  });
  gasse(b);
  b.at(SIEBEN.x, 0, SIEBEN.z, 0, () => sieben(b));
  b.at(SIEBEN.x - 0.7, 0, -2.75, 0, () => treppe(b));
  b.at(LINKS.x, 0, LINKS.z, LINKS.dreh, () => linkeshaus(b));
  b.at(-22.34, 0, LINKS.z - 3.75, -Math.PI / 2, () => krameck(b));
  b.at(-12.85, 0, -6.35, 1, () => weisseshaus(b));
})), FARBE.mauer, FARBE.basalt), FARBE.sandrot);

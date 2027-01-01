// Bad Mergentheim, der Marktplatz am Milchlingsbrunnen: links das Alte Rathaus mit seinem Staffelgiebel aus rotem Stein, daneben das weiße
// Haus mit dem geschweiften Giebel und rechts zwei Fachwerkhäuser, das schwarz-gelbe und das rot-weiße. Dahinter steht das Münster St. Johannes.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Vorderwände stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { FLACH as EBEN, achteck, rundum } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { brett, pfosten, riegel, strebe } from './ortsbild-fritzlar.js';
import { beidseits, flach, raute } from './ortsbild-landsberg.js';

const FARBE = {
  putz: mix(FASSADE.nebel, FASSADE.kiesel, 0.35), rot: mix(mix(STEIN.rotsand, LACK.lachs, 0.4), HOLZ.ochsenblut, 0.16), rotdunkel: mix(STEIN.rotsand, FASSADE.dunkelrot, 0.55), rothell: mix(STEIN.tuff, LACK.lachs, 0.35),
  winkel: mix(LACK.weinrot, HOLZ.ochsenblut, 0.3), creme: PUTZ.land[0], blei: mix(P.glassDark, FASSADE.anthrazit, 0.4), steg: mix(FASSADE.anthrazit, P.ink, 0.4), tuer: mix(mix(HOLZ.ochsenblut, HOLZ.dunkel, 0.6), P.ink, 0.4),
  weiss: mix(PUTZ.hell[2], FASSADE.creme, 0.5), grau: mix(FASSADE.muschel, FASSADE.zink, 0.5), graudunkel: mix(FASSADE.beton, FASSADE.muschel, 0.35), rahmen: mix(mix(HOLZ.dunkel, HOLZ.ochsenblut, 0.45), P.ink, 0.45),
  gelb: mix(PUTZ.land[0], PUTZ.bunt[0], 0.32), balken: mix(HOLZ.schwarz, P.ink, 0.45), salbei: mix(FASSADE.beton, LACK.oliv, 0.45), stein: mix(FASSADE.travertin, FASSADE.sandstein, 0.45),
  holzrot: mix(mix(LACK.weinrot, HOLZ.ochsenblut, 0.4), P.ink, 0.14), kalk: mix(FASSADE.weiss, FASSADE.creme, 0.25), laden: mix(mix(P.petrol, LACK.tanne, 0.35), P.ink, 0.3), ladendunkel: mix(P.petrol, P.ink, 0.7), blass: mix(FASSADE.zink, LACK.salbei, 0.2),
  ziegel: mix(DECKE.braun, DECKE.rot, 0.35), ziegelbraun: mix(DECKE.braun, DECKE.pech, 0.4), haube: mix(DECKE.rot, DECKE.dunkelrot, 0.4), holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4),
  tief: mix(DUNKEL, HOLZ.schwarz, 0.3), eisen: mix(P.darkMetal, P.ink, 0.5), gold: P.gold, wappen: LACK.sonne, sockel: mix(FASSADE.kiesel, FASSADE.beton, 0.3), untersicht: mix(HOLZ.schwarz, P.ink, 0.3),
  ocker: mix(PUTZ.ocker[0], LACK.sonne, 0.35), hausstein: mix(FASSADE.travertin, FASSADE.zink, 0.4), dachrot: mix(DECKE.rot, DECKE.dunkelrot, 0.35), haubenblech: mix(P.ink, LACK.graphit, 0.45), kupfer: DECKE.kupfer,
};
const FLACH = { caps: 'f', sides: false };
const TIEF = 13; // Tiefe der Häuser
const MITTE = { rathaus: -15.55, weiss: -1.9, gelb: 9.44, rot: 19.12 };

// ---- Gemeinsames --------------------------------------------------------------------------------------------------------------------
/** Dach mit dem First nach hinten: Traufen bei [x, y] links und rechts, First bei x = 0. o: { z0 (vorn), farbe, dick } */
function satteldach(b, li, re, first, o) {
  const { F, lod } = b;
  const { z0, farbe, dick = 0.14 } = o;
  b.dach(() => {
    F.quad([li[0], li[1], -TIEF], [li[0], li[1], z0], [0, first, z0], [0, first, -TIEF], farbe);
    F.quad([re[0], re[1], z0], [re[0], re[1], -TIEF], [0, first, -TIEF], [0, first, z0], farbe);
    if (!lod) F.box(0, first - 0.06, (z0 - TIEF) / 2, 0.26, 0.13, TIEF + z0 - 0.04, mix(farbe, FARBE.haube, 0.35), { skip: 'b' });
  });
  for (const [x, y] of [li, re]) F.box(x, y - dick, (z0 - TIEF) / 2, 0.14, dick, TIEF + z0 - 0.1, FARBE.eisen, { bottom: true });
}
/** Seiten und Rückwand eines Hauses, halbe Breite r, Traufe t. */
function mauern(b, r, t, first, [links, rechts], hinten) {
  const { F } = b;
  for (const [s, farbe] of [[-1, links], [1, rechts]]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, t, farbe));
  b.at(0, 0, -TIEF, Math.PI, () => F.extrude([[-r, 0], [r, 0], [r, t], [0, first], [-r, t]], -0.02, 0, hinten, FLACH));
}
/** Fenster: Rahmen ringsum, helle oder dunkle Flügel. o: { rahmen, rand, vor, holz, spalten, reihen (Anteile von unten), quer, laengs } */
function licht(b, x, y, w, h, o) {
  const { F, G, lod } = b;
  const { rahmen, rand = 0.16, vor = 0.07, holz = FARBE.holz, spalten = 2, reihen = [0.64, 0.36], quer = 0, laengs = 0, glas = FARBE.glas } = o;
  F.box(x, y - rand, vor / 2 - 0.01, w + 2 * rand, h + 2 * rand, vor + 0.02, rahmen, { skip: 'k', bottom: true });
  F.rect(x, y, vor + 0.013, w, h, holz);
  const an = b.brennt(x, y);
  const q = w / spalten;
  if (lod) { for (let i = 0; i < spalten; i++) G.rect(x - w / 2 + (i + 0.5) * q, y + 0.06, vor + 0.03, q - 0.13, h - 0.12, glas, { licht: an }); return; }
  let u = y;
  for (const teil of reihen) {
    const hoch = h * teil;
    for (let i = 0; i < spalten; i++) {
      const m = x - w / 2 + (i + 0.5) * q;
      const [bw, bh, y0] = [q - 0.11, hoch - 0.1, u + 0.05];
      G.rect(m, y0, vor + 0.027, bw, bh, glas, { licht: an });
      for (let k = 1; k <= quer; k++) F.rect(m, y0 + (bh * k) / (quer + 1) - 0.018, vor + 0.041, bw, 0.036, holz);
      for (let k = 1; k <= laengs; k++) F.rect(m - bw / 2 + (bw * k) / (laengs + 1), y0, vor + 0.041, 0.034, bh, holz);
    }
    u += hoch;
  }
}
/** Bogen als Gewände: außen w breit, unten bei y0, h hoch, dick stark, er steht um vor vor der Wand; innen bleibt offen. */
function gewaende(b, x, w, y0, h, dick, vor, farbe, zu) {
  const { F, lod } = b;
  const n = lod ? 6 : 12;
  F.extrude(arch(x, w, y0, h, n), 0, vor, farbe, { caps: 'f', holes: [arch(x, w - 2 * dick, y0 + 0.01, h - dick, n)] });
  F.extrude(arch(x, w - 2 * dick, y0 + 0.01, h - dick, n), 0.01, 0.024, zu, FLACH);
}
/** Wetterfahne auf einer Kugel. */
function fahne(b, y, z, kugel, hoch, r = 0.22) {
  const { F, lod } = b;
  F.ball(0, y + r, z, r, kugel, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.box(0, y + 2 * r - 0.04, z, 0.07, hoch, 0.07, FARBE.eisen, { skip: 'b' });
  F.extrude(outward([[-0.55, 0], [-0.1, 0.02], [0.3, -0.04], [0.42, 0.14], [0.3, 0.3], [-0.1, 0.26], [-0.55, 0.4], [-0.38, 0.2]].map(([p, q]) => [p, y + 2 * r + hoch * 0.62 + q])), z - 0.025, z + 0.025, FARBE.eisen, { bottom: true });
}

// ---- Das Alte Rathaus von 1564 --------------------------------------------------------------------------------------------------------
const RATHAUS = { r: 7.64, traufe: 11.7, first: 20.5 };
// Oberkanten der Staffeln von außen nach innen
const STAFFEL = [13, 13.67, 14.34, 15.04, 15.73, 16.41, 17.06, 17.73, 18.43, 19.1, 19.73, 20.4, 21];
const BLOCK = 0.93; // so hoch ist ein Stein auf der Staffel
const kante = i => RATHAUS.r - 0.575 * i; // äußere Kante der Staffel i
/** Fenster mit Steinkreuz und Bleiglas. */
function kreuzfenster(b, x, y, w, h) {
  const { F, G, lod } = b;
  const { rot, rothell, blei, steg } = FARBE;
  F.box(x, y, 0.05, w, h, 0.12, rot, { skip: 'k', bottom: true });
  F.box(x, y - 0.14, 0.09, w + 0.16, 0.16, 0.2, rothell, { skip: 'k', bottom: true });
  const [iw, unten] = [(w - 0.62) / 2, h * 0.6];
  const an = b.brennt(x, y);
  for (const s of [-1, 1]) for (const [y0, hh] of lod ? [[y + 0.2, h - 0.42]] : [[y + 0.2, unten], [y + 0.36 + unten, h - unten - 0.58]]) {
    const m = x + s * (iw / 2 + 0.1);
    G.rect(m, y0, 0.124, iw, hh, blei, { licht: an });
    if (lod) continue;
    for (const t of [-0.17, 0.17]) F.rect(m + t * iw, y0, 0.137, 0.035, hh, steg);
    const n = Math.round(hh / 0.32);
    for (let k = 1; k < n; k++) F.rect(m, y0 + (hh * k) / n - 0.017, 0.137, iw, 0.035, steg);
  }
}
/** Schneidet ein Vieleck waagerecht ab: s = 1 behält, was über y liegt, s = −1, was darunter liegt. */
const schnitt = (pts, y, s) => pts.flatMap(([x0, y0], i) => {
  const [x1, y1] = pts[(i + 1) % pts.length];
  const [a, c] = [s * (y0 - y), s * (y1 - y)];
  return [...(a >= 0 ? [[x0, y0]] : []), ...(a * c < 0 ? [[x0 + ((x1 - x0) * a) / (a - c), y]] : [])];
});
/** Zwei geschlossene Läden mit roten Winkeln und zwei Löchern, tief in ihrem roten Rahmen. bogen: oben rund */
function winkelladen(b, x, y, w, h, bogen) {
  const { F, lod } = b;
  const { rot, rothell, creme, winkel, tief } = FARBE;
  const [iw, ih, y0] = [w - 0.42, h - 0.42, y + 0.22];
  const n = lod ? 5 : 10;
  const ring = bogen ? [arch(x, w, y, h, n), arch(x, iw, y0, ih, n)] : [[w, y, h], [iw, y0, ih]].map(([q, u, v]) => [[x - q / 2, u], [x + q / 2, u], [x + q / 2, u + v], [x - q / 2, u + v]]);
  F.extrude(ring[0], 0, 0.13, rot, { caps: 'f', bottom: true, holes: [ring[1]] });
  F.rect(x, y0 - 0.02, 0.03, iw + 0.04, ih + 0.04, creme);
  F.box(x, y - 0.1, 0.09, w + 0.14, 0.12, 0.2, rothell, { skip: 'k', bottom: true });
  const [r, p] = [iw / 2, 0.6];
  const oben = y0 + ih - (bogen ? 0.02 : 0);
  for (let i = 0; i < (bogen ? 4 : 3); i++) {
    const a = y0 + 0.2 + i * p;
    let band = [[0, a - p / 2], [r, a - p / 2 - r * 0.92], [r, a - r * 0.92], [0, a]];
    band = schnitt(schnitt(band, y0, 1), oben, -1);
    if (band.length > 2) for (const s of [-1, 1]) F.extrude(outward(band.map(([q, v]) => [x + s * q, v])), 0.032, 0.044, winkel, FLACH);
  }
  if (lod) return;
  F.rect(x, y0, 0.056, 0.03, ih, rot);
  for (const s of [-1, 1]) flach(b, circle(0.09, 7), x + s * r * 0.5, y0 + ih * (bogen ? 0.6 : 0.64), 0.068, tief);
}
/** Die Quader an der Kante x: ein glatter Streifen, davor abwechselnd lange und kurze Steine. s zeigt in die Wand. */
function quadern(b, x, s, y0, y1, farbe, [kurz, lang], vor) {
  const { F, lod } = b;
  F.box(x + (s * kurz) / 2, y0, vor / 2 - 0.01, kurz, y1 - y0, vor + 0.02, farbe, { skip: 'k' });
  if (lod) return;
  const n = Math.round((y1 - y0) / 0.84);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) F.box(x + s * (lang / 2 + 0.005), y0 + i * h + 0.05, vor / 2, lang - 0.01, h * 0.5, vor + 0.024, farbe, { skip: 'k', bottom: true });
}
/** Das Wappen: ein weißer Schild mit dem schwarzen Kreuz, Sternen, Rosen und dem Adler in der Mitte. */
function wappen(b, x, y) {
  const { F, lod } = b;
  const { holz, grau, wappen: gelb, winkel, balken } = FARBE;
  const schild = q => beidseits([[0, -q], [0.34 + q * 0.6, 0.08 - q * 0.8], [0.66 + q, 0.42], [0.77 + q, 0.9], [0.77 + q, 1.74 + q]]);
  F.extrude(outward(schild(0.05).slice(1).map(([p, q]) => [x + p, y + q])), 0, 0.05, grau, { caps: 'f', bottom: true });
  flach(b, schild(0).slice(1), x, y, 0.062, holz);
  for (const [w, farbe, z] of [[0.3, balken, 0.075], [0.12, gelb, 0.088]]) { F.rect(x, y + 0.06, z, w, 1.66, farbe); F.rect(x, y + 1.02 - w / 2, z + 0.004, 1.5, w, farbe); }
  flach(b, raute(0.62, 0.7), x, y + 1.02, 0.104, gelb);
  flach(b, [[0, -0.26], [0.1, -0.08], [0.24, 0.08], [0.1, 0.12], [0.05, 0.26], [-0.05, 0.26], [-0.1, 0.12], [-0.24, 0.08], [-0.1, -0.08]], x, y + 1.02, 0.117, balken);
  if (lod) return;
  for (const s of [-1, 1]) {
    flach(b, circle(0.17, 8), x + s * 0.46, y + 1.45, 0.076, winkel);
    flach(b, circle(0.07, 6), x + s * 0.46, y + 1.45, 0.089, gelb);
    flach(b, circle(0.15, 6), x + s * 0.42, y + 0.58, 0.076, winkel);
    flach(b, circle(0.06, 6), x + s * 0.42, y + 0.58, 0.089, gelb);
  }
}
/** Der Altan vor dem Portal: zwei rote Pfeiler, der Bogen von 1564, darüber die Brüstung mit ihren Docken. */
function altan(b) {
  const { F, G, lod } = b;
  const { putz, rot, rothell, rotdunkel, blei, steg, wappen: gelb, eisen, holz, tief } = FARBE;
  const [X0, X1, V] = [-3.2, 4.3, 1.3];
  const m = (X0 + X1) / 2;
  const n = lod ? 7 : 14;
  // Vorderwand mit dem offenen Bogen, dahinter die Glastüren
  F.extrude([[X0 + 0.3, 0], [X1 - 0.3, 0], [X1 - 0.3, 3.95], [X0 + 0.3, 3.95]], V - 0.4, V - 0.06, putz, { caps: 'f', sides: false, holes: [arch(m, 3.3, 0.01, 3.6, n)] });
  F.extrude(arch(m, 3.56, 0, 3.8, n), V - 0.5, V, rot, { caps: 'fb', holes: [arch(m, 2.46, 0.01, 3.29, n)] });
  if (!lod) F.extrude(arch(m, 3.0, 0, 3.52, n), V, V + 0.05, rothell, { caps: 'f', holes: [arch(m, 2.76, 0.005, 3.4, n)] });
  F.box(m, 3.24, V + 0.03, 0.5, 0.68, 0.2, rothell, { skip: 'k', bottom: true });
  F.rect(m, 0.02, 0.03, 3.1, 3.7, tief);
  for (const s of [-1, 1]) G.rect(m + s * 0.63, 0.12, 0.05, 1.12, 2.3, blei, { licht: true });
  G.rect(m, 2.55, 0.05, 2.4, 0.95, blei, { licht: true });
  if (!lod) { for (const x of [-1.24, 0, 1.24]) F.rect(m + x, 0.05, 0.064, 0.09, 3.3, steg); F.rect(m, 2.42, 0.077, 2.5, 0.12, steg); }
  // drinnen im Bogen: Wände und Decke
  for (const s of [-1, 1]) b.at(m + s * 1.7, 0, (V - 0.4) / 2 + 0.01, (-s * Math.PI) / 2, () => F.rect(0, 0, 0, V - 0.4, 3.94, putz));
  F.quad([m - 1.7, 3.9, 0], [m + 1.7, 3.9, 0], [m + 1.7, 3.9, V - 0.4], [m - 1.7, 3.9, V - 0.4], putz);
  for (const [x, s] of [[X0, -1], [X1, 1]]) {
    b.at(x - s * 0.05, 0, V / 2 - 0.2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, V - 0.4, 3.95, putz));
    const p = x - s * 0.365;
    F.box(p, 0, V - 0.3, 0.73, 3.94, 0.68, rot, { skip: 'b' });
    F.box(p, 0, V - 0.3, 0.87, 0.42, 0.82, rotdunkel, { skip: 'b' });
    F.box(p, 3.5, V - 0.3, 0.86, 0.2, 0.8, rothell, { bottom: true });
    if (!lod) F.rect(p, 0.7, V + 0.055, 0.42, 2.5, rothell);
    F.box(p, 4.26, V - 0.32, 0.62, 0.84, 0.56, rot, { skip: 'b' });
    // auf den Ecken der Brüstung die Laternen
    F.box(p, 5.24, V - 0.32, 0.1, 0.36, 0.1, eisen, { skip: 'b' });
    G.frust(p, 5.58, V - 0.32, 0.2, 0.2, 0.4, 0.4, 0.58, gelb, { licht: true, bottom: true });
    F.frust(p, 6.16, V - 0.32, 0.5, 0.5, 0.12, 0.12, 0.22, eisen, { bottom: true });
  }
  F.box(m, 3.94, V / 2 + 0.05, X1 - X0 + 0.16, 0.32, V + 0.12, rot, { skip: 'k', bottom: true });
  // die Brüstung: vorn und an beiden Seiten
  const docke = (x, z) => { F.frust(x, 4.4, z, 0.12, 0.12, 0.2, 0.2, 0.26, rothell, { skip: 'tb' }); F.frust(x, 4.66, z, 0.2, 0.2, 0.1, 0.1, 0.38, rothell, { skip: 'tb' }); };
  const zv = V - 0.32;
  F.box(m, 4.26, zv, X1 - X0 - 1.3, 0.15, 0.32, rot, { skip: 'b' });
  F.box(m, 5.03, zv, X1 - X0 + 0.02, 0.2, 0.42, rot, { bottom: true });
  for (const x of [X0 + 0.32, X1 - 0.32]) F.box(x, 5.03, zv / 2 - 0.1, 0.36, 0.19, zv - 0.2, rot, { skip: 'fk', bottom: true });
  if (lod) F.rect(m, 4.4, zv, X1 - X0 - 1.4, 0.64, mix(rothell, putz, 0.35));
  else for (let i = 0; i < 22; i++) docke(X0 + 0.98 + (i * (X1 - X0 - 1.96)) / 21, zv);
  // rechts vom Bogen die Tafel mit dem Namen, ohne Schrift
  F.box(X1 - 1.35, 2.35, V - 0.05, 0.62, 0.36, 0.06, holz, { skip: 'k', bottom: true });
}
function rathaus(b) {
  const { F, G, lod } = b;
  const { putz, rot, rothell, ziegel, blei, steg, tuer, tief, sockel, eisen } = FARBE;
  const { r, traufe, first } = RATHAUS;
  const boden = i => STAFFEL[i] - BLOCK;
  // die Giebelwand steigt in Staffeln, jede trägt ihren roten Stein mit der Muschel
  const rechts = [[r, 0]];
  for (let i = 0; i < STAFFEL.length; i++) rechts.push([kante(i), i ? boden(i - 1) : 0], [kante(i), boden(i)]);
  const umriss = [...rechts.slice(2), [kante(12) - 0.575, boden(12)]];
  F.extrude([[-r, 0], [r, 0], ...umriss, ...umriss.map(([x, y]) => [-x, y]).reverse()], -0.5, 0, putz, { caps: 'fb' });
  const m = lod ? 1 : 4;
  for (let i = 0; i < STAFFEL.length; i++) for (const s of [-1, 1]) {
    const x = s * (kante(i) - 0.29);
    const rund = Array.from({ length: m + 1 }, (_, j) => { const a = (j / m) * (Math.PI / 2); return [x + s * (Math.cos(a) * 0.32 - 0.035), boden(i) + BLOCK - 0.32 + Math.sin(a) * 0.32]; });
    F.extrude(outward([[x - s * 0.285, boden(i)], [x + s * 0.285, boden(i)], ...rund, [x - s * 0.285, boden(i) + BLOCK]]), -0.52, 0.07, rot, { caps: 'fb', bottom: true });
    if (lod) continue;
    F.box(x, boden(i) - 0.03, 0.03, 0.61, 0.06, 0.12, eisen, { skip: 'k', bottom: true });
    for (const a of [-1.25, -0.62, 0, 0.62, 1.25]) F.extrude(outward([[x, boden(i) + 0.58], [x + Math.sin(a - 0.2) * 0.22, boden(i) + 0.58 + Math.cos(a - 0.2) * 0.22], [x + Math.sin(a + 0.2) * 0.22, boden(i) + 0.58 + Math.cos(a + 0.2) * 0.22]]), 0.07, 0.084, rothell, FLACH);
  }
  // die Spitze mit der Kugel und der Wetterfahne
  F.box(0, boden(12), -0.22, 0.62, 1.52, 0.64, rot, { skip: 'b', bottom: true });
  F.box(0, boden(12) + 0.31, 0.108, 0.36, 0.4, 0.03, FARBE.tief, { skip: 'k' });
  fahne(b, boden(12) + 1.5, -0.22, rot, 1.05, 0.3);
  satteldach(b, [-r - 0.35, traufe - 0.4], [r + 0.35, traufe - 0.4], first, { z0: -0.5, farbe: ziegel });
  mauern(b, r, traufe - 0.01, first - 0.06, [putz, putz], putz);
  for (const s of [-1, 1]) {
    quadern(b, s * r, -s, 0.35, 12.02, rot, [0.52, 0.76], 0.05);
    b.at(s * r, 0, -0.25, (s * Math.PI) / 2, () => F.box(-s * 0.02, 0.35, 0.015, 0.54, 11.66, 0.05, rot, { skip: 'k' }));
  }
  F.box(0, 0, 0.03, 2 * r, 0.36, 0.1, sockel, { skip: 'kb' });
  // die Läden im Giebel
  for (const [x, y, w, h, bogen] of [[-2.95, 12.56, 1.28, 1.74], [3.1, 12.56, 1.28, 1.74], [0.05, 11.85, 1.42, 2.55, true], [-1.92, 14.98, 1.26, 1.7], [1.98, 14.98, 1.26, 1.7], [0, 17.24, 1.24, 1.66]]) winkelladen(b, x, y, w, h, bogen);
  F.box(0, 19.55, 0.04, 0.6, 0.72, 0.1, rot, { skip: 'k', bottom: true });
  F.rect(0, 19.67, 0.102, 0.3, 0.46, tief);
  for (const x of [-5.02, -1.18, 1.5, 5.1]) kreuzfenster(b, x, 8.75, 2.05, 2.24);
  for (const x of [-5, 5.22]) kreuzfenster(b, x, 4.68, 1.98, 2.42);
  wappen(b, 0.22, 6.92);
  // die beiden Türen auf den Altan
  for (const x of [-0.98, 1.6]) {
    gewaende(b, x, 1.62, 4.2, 2.86, 0.18, 0.12, rot, tuer);
    if (!lod) for (const s of [-1, 1]) G.extrude(arch(x + s * 0.29, 0.38, 5.15, 1.3, 6), 0.026, 0.038, blei, FLACH);
    if (!lod) F.rect(x, 4.3, 0.04, 0.06, 2.4, tief);
  }
  // unten zwei flache Bogenfenster, in der Mitte der Altan
  for (const x of [-4.98, 5.4]) {
    gewaende(b, x, 2.2, 0.86, 2.02, 0.3, 0.12, rot, blei);
    F.box(x, 0.74, 0.08, 2.3, 0.14, 0.2, rothell, { skip: 'k', bottom: true });
    if (!lod) { for (const t of [-0.36, 0, 0.36]) F.rect(x + t, 0.88, 0.038, 0.04, 1.62, steg); for (const t of [0.4, 0.8, 1.2]) F.rect(x, 0.88 + t, 0.05, t > 1 ? 1.2 : 1.58, 0.04, steg); }
  }
  altan(b);
  // an den Längsseiten die gleichen Fenster in zwei Reihen
  for (const s of [-1, 1]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => { for (const x of [-3.9, 0, 3.9]) { kreuzfenster(b, x, 8.75, 1.95, 2.1); kreuzfenster(b, x, 4.68, 1.95, 2.3); } F.box(0, 0, 0.03, TIEF, 0.36, 0.1, sockel, { skip: 'kb' }); });
}

// ---- Das weiße Haus mit dem geschweiften Giebel ---------------------------------------------------------------------------------------------
const WEISS = { r: 4.55, traufe: 9.75, first: 15.2 };
/** Umriss des Giebels rechts der Mitte, von unten nach oben: zwei Schwünge, dazwischen Absätze. */
const schwung = n => {
  const bogen = (x0, y0, x1, y1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const s = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; return [x0 + (x1 - x0) * Math.sin((t * Math.PI) / 2) ** 0.9, y0 + (y1 - y0) * (0.35 * t + 0.65 * s)]; });
  return [[4.5, 9.95], ...bogen(4.42, 10.15, 3.02, 12.02), [3.1, 12.1], [3.1, 12.32], ...bogen(2.72, 12.4, 1.3, 14.1), [1.38, 14.18], [1.38, 14.36], ...bogen(1.08, 14.42, 0.6, 15.4), [0.66, 15.5]];
};
function weisseshaus(b) {
  const { F, G, lod } = b;
  const { weiss, grau, graudunkel, rahmen, ziegelbraun, glas, sockel, tuer, tief, eisen } = FARBE;
  const { r, traufe, first } = WEISS;
  F.rect(0, 0, 0, 2 * r, 9.95, weiss);
  mauern(b, r, traufe + 0.05, first - 0.6, [weiss, weiss], weiss);
  satteldach(b, [-r - 0.3, traufe - 0.25], [r + 0.3, traufe - 0.25], first - 0.55, { z0: -0.4, farbe: ziegelbraun });
  // der Giebel: die Mauer und an ihren Kanten das graue Band aus Stein
  const kontur = schwung(lod ? 3 : 7);
  F.extrude(beidseits(kontur), -0.42, 0, weiss, { caps: 'fb' });
  const innen = kontur.map(([x, y]) => [Math.max(0.2, x - 0.3), y - 0.02]);
  for (const s of [-1, 1]) F.extrude(outward([...kontur, ...innen.reverse()].map(([x, y]) => [s * x, y])), 0, 0.09, grau, { caps: 'f' });
  // die Gesimse mit den Kugeln an den Enden
  for (const [y, w, h] of [[9.72, 9.5, 0.26], [12.06, 6.5, 0.22], [14.14, 3.1, 0.2], [15.44, 1.62, 0.16]]) {
    F.box(0, y, -0.12, w, h, 0.72, grau, { bottom: true });
    if (!lod) F.box(0, y - 0.12, 0.07, w - 0.2, 0.13, 0.18, graudunkel, { skip: 'k', bottom: true });
    if (y > 10 && y < 15) for (const s of [-1, 1]) F.ball(s * (w / 2 - 0.2), y + h + 0.14, -0.1, 0.17, graudunkel, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
  }
  // die Muschel auf der Spitze und die Wetterfahne
  F.extrude(circle(0.58, lod ? 8 : 16).filter(([, q]) => q > -0.05).map(([p, q]) => [p, 15.6 + q]), -0.3, 0.06, grau, { caps: 'fb' });
  if (!lod) for (const a of [-1.1, -0.66, -0.22, 0.22, 0.66, 1.1]) F.extrude(outward([[0, 15.62], [Math.sin(a - 0.12) * 0.52, 15.62 + Math.cos(a - 0.12) * 0.52], [Math.sin(a + 0.12) * 0.52, 15.62 + Math.cos(a + 0.12) * 0.52]]), 0.06, 0.075, weiss, FLACH);
  F.box(0, 16.1, -0.12, 0.05, 0.9, 0.05, eisen, { skip: 'b' });
  F.extrude(outward([[0, 16.62], [0.2, 16.7], [0.16, 16.92], [-0.06, 16.98]]), -0.14, -0.1, eisen, { bottom: true });
  // das runde Loch oben und die kleinen Fenster
  F.extrude(circle(0.34, lod ? 8 : 14).map(([p, q]) => [p, 14.9 + q]), 0, 0.08, grau, { caps: 'f' });
  flach(b, circle(0.2, lod ? 7 : 12), 0, 14.9, 0.094, tief);
  const klein = { rahmen: grau, rand: 0.2, holz: rahmen, reihen: [1], spalten: 1, quer: 1, laengs: 1 };
  for (const x of [-0.78, 0.78]) licht(b, x, 12.7, 0.68, 0.84, klein);
  for (const x of [-2.02, 0.12, 2.26]) licht(b, x, 10.4, 0.8, 1.12, klein);
  // zwei Stockwerke mit Doppelfenstern
  for (const y of [7.4, 4.35]) for (const x of [-2.72, 0.12, 2.76]) {
    F.box(x, y - 0.2, 0.03, 1.9, 1.78, 0.08, grau, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) licht(b, x + s * 0.44, y, 0.74, 1.36, { rahmen, rand: 0.055, vor: 0.1, spalten: 1, holz: rahmen, reihen: [0.6, 0.4], laengs: 1, quer: 0 });
  }
  // unten links die Tür in ihrer tiefen Nische, daneben zwei große Fenster
  F.extrude(arch(-2.72, 2.4, 0.12, 3.62, lod ? 6 : 12), 0, 0.07, grau, { caps: 'f' });
  F.extrude(arch(-2.72, 1.86, 0.14, 3.32, lod ? 6 : 12), 0.07, 0.084, graudunkel, FLACH);
  F.extrude(arch(-2.72, 1.3, 0.15, 3, lod ? 6 : 12), 0.084, 0.098, tuer, FLACH);
  G.extrude(arch(-2.72, 1.12, 2.44, 0.6, lod ? 5 : 10), 0.098, 0.11, glas, { ...FLACH, licht: true });
  if (!lod) for (const s of [-1, 1]) { F.rect(-2.72 + s * 0.31, 0.4, 0.112, 0.44, 0.8, rahmen); F.rect(-2.72 + s * 0.31, 1.36, 0.112, 0.44, 0.9, rahmen); }
  F.box(-2.72, 0, 0.22, 2.3, 0.14, 0.5, sockel, { skip: 'kb' });
  F.box(1.5, 0, 0.04, 5.9, 0.74, 0.1, grau, { skip: 'kb' });
  for (const x of [0.42, 2.72]) licht(b, x, 1.05, 1.42, 2.1, { rahmen: grau, rand: 0.2, vor: 0.08, holz: rahmen, reihen: [0.52, 0.48], laengs: 1 });
  // die Eckquader
  for (const s of [-1, 1]) {
    quadern(b, s * r, -s, 0.05, 9.7, grau, [0.36, 0.56], 0.06);
    b.at(s * r, 0, -0.2, (s * Math.PI) / 2, () => F.box(-s * 0.02, 0.05, 0.02, 0.44, 9.64, 0.06, grau, { skip: 'k' }));
    b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => { for (const y of [7.4, 4.35, 1.2]) for (const x of [-3.6, 0.2, 3.6]) licht(b, x, y, 0.9, 1.4, { rahmen: grau, rand: 0.18, holz: rahmen, laengs: 1 }); });
  }
}

// ---- Fachwerk ----------------------------------------------------------------------------------------------------------------------------
/** Füllungen in einem Feld um x, Unterkante y, w breit, h hoch. */
const FUELLUNG = {
  kreuz: (b, x, y, w, h, f) => { strebe(b, x - w / 2, y, x + w / 2, y + h, f, 0.1); strebe(b, x + w / 2, y, x - w / 2, y + h, f, 0.1); },
  gitter: (b, x, y, w, h, f) => { for (const [p, q] of [[-0.5, 0.14], [-0.14, 0.5]]) for (const s of [-1, 1]) strebe(b, x + s * p * w, y, x + s * q * w, y + h, f, 0.085); FUELLUNG.kreuz(b, x, y, w, h, f); },
  raute: (b, x, y, w, h, f) => { const [p, q] = [[w * 0.42, h * 0.5], [w * 0.24, h * 0.28]]; b.F.extrude(outward(raute(2 * p[0], 2 * p[1]).map(([u, v]) => [x + u, y + h / 2 + v])), 0, 0.034, f, { ...FLACH, holes: [raute(2 * q[0], 2 * q[1]).map(([u, v]) => [x + u, y + h / 2 + v])] }); },
  kelch: (b, x, y, w, h, f) => { b.F.rect(x, y, 0.034, 0.12, h * 0.45, f); for (const s of [-1, 1]) { strebe(b, x, y + h * 0.36, x + s * w * 0.36, y + h * 0.6, f, 0.12); strebe(b, x + s * w * 0.35, y + h * 0.54, x + s * w * 0.42, y + h, f, 0.12); } },
};
/** Ein Balken, der unter einem Stockwerk vorsteht: oben die Schwelle, darunter die runde Leiste. */
function schwelle(b, m, w, y, h, farbe, unten, vor = 0.18) {
  const { F, lod } = b;
  F.box(m, y, vor / 2 - 0.02, w, h, vor + 0.04, farbe, { skip: 'k', bottom: true });
  if (!lod) { F.box(m, y - 0.16, vor * 0.3, w - 0.04, 0.17, vor * 0.6 + 0.02, unten, { skip: 'k', bottom: true }); F.rect(m, y + h * 0.42, vor + 0.034, w - 0.02, 0.05, unten); }
}

// ---- Das schwarz-gelbe Haus ------------------------------------------------------------------------------------------------------------------
const GELB = { r: 5.6, boden: [4.45, 7.9], traufe: 11.7, first: 20.35 };
function gelbeshaus(b) {
  const { F, G, lod } = b;
  const { gelb, balken, salbei, stein, ziegelbraun, haube, glas, tief, gold, eisen, untersicht, creme, sockel } = FARBE;
  const { r, boden: Y, traufe: T, first } = GELB;
  const k = (first - T + 0.35) / (r + 0.42); // Steigung des Dachs
  const halb = y => (first - y) / k; // so breit ist der Giebel auf der Höhe y
  // unten glatter Putz und drei Bögen aus Stein
  F.rect(0, 0, 0, 2 * r, Y[0], creme);
  F.rect(0, Y[0], 0, 2 * r, T - Y[0], gelb);
  mauern(b, r, T + 0.25, first - 0.4, [gelb, gelb], gelb); // bis unter das Dach
  F.box(0, 0, 0.03, 2 * r - 0.02, 0.4, 0.08, sockel, { skip: 'kb' });
  for (const x of [-3.75, -1.2, 1.35, 3.9]) {
    gewaende(b, x, 2.02, 0.06, 3.3, 0.28, 0.1, stein, tief);
    G.extrude(arch(x, 1.3, 0.5, 2.5, lod ? 6 : 12), 0.024, 0.038, glas, { ...FLACH, licht: true });
    if (!lod) { F.rect(x, 0.5, 0.052, 0.07, 2.46, tief); F.rect(x, 2.2, 0.052, 1.3, 0.07, tief); }
  }
  // zwei Stockwerke mit je sechs Fenstern
  const ACHSEN = [-4.55, -2.73, -0.91, 0.91, 2.73, 4.55];
  const MUSTER = [['gitter', 'gitter', 'gitter', 'raute', 'kreuz', 'kreuz'], ['gitter', 'gitter', 'kreuz', 'kreuz', 'gitter', 'gitter']];
  const rand = { rahmen: salbei, rand: 0.16, vor: 0.1, reihen: [0.66, 0.34], quer: 1 };
  for (const [i, y] of Y.entries()) {
    const oben = i ? T : Y[1];
    schwelle(b, 0, 2 * r - 0.02, y, 0.34, salbei, balken);
    const [f0, bank, sturz] = [y + 0.34, y + 1.12, oben - 0.46];
    riegel(b, -r + 0.02, r - 0.02, bank - 0.04, 0.15, balken);
    riegel(b, -r + 0.02, r - 0.02, sturz, 0.16, balken);
    for (const s of [-1, 1]) pfosten(b, s * (r - 0.15), f0, oben - 0.17, balken, 0.28);
    for (const [j, x] of ACHSEN.entries()) {
      for (const s of [-1, 1]) if (Math.abs(x + s * 0.68) < 5.3) pfosten(b, x + s * 0.68, f0, oben - 0.17, balken, 0.17);
      if (j) riegel(b, x - 1.06, x - 0.76, y + 2, 0.13, balken);
      if (!lod) FUELLUNG[MUSTER[i][j]](b, x, f0, 1.16, bank - f0 - 0.04, balken);
      licht(b, x, bank + 0.24, 0.8, sturz - bank - 0.42, rand);
      if (!lod) F.box(x, sturz - 0.12, 0.07, 1.26, 0.12, 0.16, salbei, { skip: 'k', bottom: true });
    }
  }
  // der Giebel in drei Stufen
  F.extrude([[-halb(T), T], [halb(T), T], [0, first - 0.1]].map(([x, y]) => [Math.max(-r, Math.min(r, x)), y]), -0.3, 0, gelb, FLACH);
  const [G1, G2] = [15.1, 17.8];
  for (const [y, w] of [[T, 2 * r - 0.02], [G1, 2 * halb(G1) - 0.3], [G2, 2 * halb(G2) - 0.3]]) schwelle(b, 0, w, y, 0.32, salbei, balken, y === T ? 0.2 : 0.16);
  const stufe = (y, oben, xs, muster) => {
    const [f0, bank, sturz] = [y + 0.32, y + 1.02, y + 2.62];
    const w = q => halb(q) - 0.42;
    riegel(b, -w(bank), w(bank), bank - 0.04, 0.13, balken);
    if (sturz < oben - 0.5) riegel(b, -w(sturz + 0.14), w(sturz + 0.14), sturz, 0.14, balken);
    for (const [j, x] of xs.entries()) {
      for (const s of [-1, 1]) pfosten(b, x + s * 0.62, f0, Math.min(oben - 0.17, first - 0.55 - k * (Math.abs(x + s * 0.62) + 0.1)), balken, 0.15);
      if (!lod) FUELLUNG[muster[j]](b, x, f0, 1.06, bank - f0 - 0.04, balken);
      licht(b, x, bank + 0.22, 0.74, sturz - bank - 0.4, rand);
      if (!lod) F.box(x, sturz - 0.1, 0.07, 1.16, 0.12, 0.15, salbei, { skip: 'k', bottom: true });
    }
    // außen zwei schräge Streben und der Riegel auf halber Höhe
    const a = xs.at(-1) + 0.72;
    for (const s of [-1, 1]) {
      const m = w(y + 1.9);
      if (m > a + 0.2) riegel(b, Math.min(s * a, s * m), Math.max(s * a, s * m), y + 1.85, 0.12, balken);
      strebe(b, s * (w(f0) - 0.5), f0, s * (a + 0.12), Math.min(y + 2.5, first - 0.9 - k * a), balken, 0.15);
      if (w(f0) > a + 2) { const p = a + 0.8; pfosten(b, s * p, f0, Math.min(sturz, first - 0.6 - k * (p + 0.1)), balken, 0.14); }
    }
  };
  stufe(T, G1, [-2.72, -0.91, 0.91, 2.72], ['kelch', 'raute', 'raute', 'kelch']);
  stufe(G1, G2, [-0.91, 0.91], ['kelch', 'kelch']);
  // das Kreuz des Ordens zwischen den beiden oberen Fenstern
  F.rect(0, G1 + 0.42, 0.05, 0.1, 0.66, tief); F.rect(0, G1 + 0.7, 0.056, 0.62, 0.1, tief);
  // ganz oben zwei dunkle Luken, davor der geschnitzte Träger und die rote Haube
  for (const s of [-1, 1]) { F.extrude(outward([[s * 0.2, 18.75], [s * 0.72, 18.75], [s * 0.5, 19.3], [s * 0.2, 19.55]]), 0, 0.03, tief, FLACH); if (!lod) FUELLUNG.kreuz(b, s * 0.56, G2 + 0.34, 0.66, 0.5, balken); }
  riegel(b, -halb(18.75) + 0.4, halb(18.75) - 0.4, 18.6, 0.13, balken);
  F.frust(0, 18.2, 0.2, 0.16, 0.14, 0.5, 0.62, 1.3, untersicht, { skip: 'k', bottom: true });
  b.dach(() => F.frust(0, first - 0.86, 0.12, 1.75, 1.5, 0.24, 0.3, 1.12, haube, { bottom: true }));
  fahne(b, first + 0.24, 0.05, gold, 0.95, 0.24);
  // Dach und Windbretter, links steht es weiter über als rechts am Nachbarn
  const [xl, xr] = [r + 0.42, r - 0.02];
  const aus = 0.42;
  const yl = first - k * xl;
  const yr = first - k * xr;
  satteldach(b, [-xl, yl + 0.14], [xr, yr + 0.14], first + 0.14, { z0: aus, farbe: ziegelbraun, dick: 0.12 });
  brett(b, [[-xl, yl + 0.1], [0, first + 0.1]], 0.42, aus - 0.12, aus + 0.02, untersicht);
  brett(b, [[0, first + 0.1], [xr, yr + 0.1]], 0.42, aus - 0.12, aus + 0.02, untersicht);
  F.quad([-xl, yl - 0.02, aus - 0.1], [-xl, yl - 0.02, -TIEF], [-r + 0.02, first - k * (r - 0.02) - 0.02, -TIEF], [-r + 0.02, first - k * (r - 0.02) - 0.02, aus - 0.1], untersicht);
  for (const s of [-1, 1]) { const q = [[s * xr, yr - 0.02, aus - 0.1], [0, first - 0.02, aus - 0.1], [0, first - 0.02, -0.05], [s * xr, yr - 0.02, -0.05]]; F.quad(...(s > 0 ? q : q.reverse()), untersicht); }
  // links zur Gasse hin geht das Fachwerk weiter
  b.at(-r, 0, -TIEF / 2, -Math.PI / 2, () => {
    F.rect(0, 0, 0.012, TIEF - 0.02, Y[0], creme);
    for (const y of [...Y, T - 0.4]) riegel(b, -TIEF / 2 + 0.05, TIEF / 2 - 0.05, y, 0.3, balken, 0.1);
    for (const y of Y) for (const x of [-5.1, -2.55, 0, 2.55, 5.1]) {
      pfosten(b, x - 0.62, y + 0.3, y + 3.05, balken, 0.16); pfosten(b, x + 0.62, y + 0.3, y + 3.05, balken, 0.16);
      licht(b, x, y + 1.3, 0.8, 1.5, rand);
      if (!lod) FUELLUNG.kreuz(b, x, y + 0.32, 1.06, 0.7, balken);
    }
  });
  // der Ausleger aus Schmiedeeisen zwischen dem dritten und vierten Fenster
  if (!lod) { F.box(-1.82, 7.2, 0.85, 0.05, 0.05, 1.6, eisen, { bottom: true }); F.box(-1.82, 7.02, 1.38, 0.03, 0.2, 0.03, eisen, { skip: 'b' }); F.extrude(circle(0.3, 9).map(([p, q]) => [p - 1.82, 6.75 + q]), 1.36, 1.4, gold); for (const y of [6.3, 7]) F.rod([-1.82, y, 0.1], [-1.82, 7.2, 0.9], 0.03, eisen, { seg: 4 }); }
}

// ---- Das rot-weiße Haus -------------------------------------------------------------------------------------------------------------------------
const ROT = { r: 4.05, boden: [4.3, 7.65], traufe: 11, first: 16.8 };
/** Grüner Laden mit seinen Brettchen. */
function laden(b, x, y, w, h) {
  const { F, lod } = b;
  F.box(x, y, 0.1, w, h, 0.07, FARBE.laden, { skip: 'k', bottom: true });
  if (!lod) for (let i = 0; i < 5; i++) F.rect(x, y + 0.12 + (i * (h - 0.16)) / 5, 0.148, w - 0.14, 0.09, FARBE.ladendunkel);
}
/** Weißes Rankenmuster im roten Feld. */
function rankenfeld(b, x, y, w, h) {
  const { F, lod } = b;
  const { holzrot, kalk } = FARBE;
  F.box(x, y, 0.02, w, h, 0.05, holzrot, { skip: 'k', bottom: true });
  if (lod) return;
  const o = [x, y + h / 2];
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.extrude(outward([[0.06, 0.04], [0.16, 0.02], [w * 0.4, h * 0.3], [w * 0.4, h * 0.4], [w * 0.28, h * 0.38]].map(([p, q]) => [o[0] + s * p, o[1] + t * q])), 0.045, 0.058, kalk, FLACH);
  for (const s of [-1, 1]) flach(b, raute(0.16, h * 0.42), o[0] + s * w * 0.33, o[1], 0.058, kalk);
}
function roteshaus(b) {
  const { F, G, lod } = b;
  const { kalk, holzrot, rotdunkel, blass, stein, ziegelbraun, glas, tief, gold, eisen, tuer, putz } = FARBE;
  const { r, boden: Y, traufe: T, first } = ROT;
  const k = (first - T) / r;
  const halb = y => (first - y) / k;
  F.rect(0, 0, 0, 2 * r, Y[0], stein);
  F.rect(0, Y[0], 0, 2 * r, T - Y[0], kalk);
  mauern(b, r, T + 0.1, first - 0.3, [putz, kalk], kalk);
  // unten drei Öffnungen im Stein: Fenster, Tür und Laden unter flachen Bögen
  for (const [x, w, art] of [[-2.55, 2.1, 0], [0.1, 1.9, 1], [2.65, 2, 0]]) {
    gewaende(b, x, w, 0.04, 3.45, 0.22, 0.09, mix(stein, FARBE.graudunkel, 0.3), art ? tuer : tief);
    G.extrude(arch(x, w - 0.66, art ? 2.4 : 0.6, art ? 0.72 : 2.52, lod ? 6 : 12), 0.024, 0.038, glas, { ...FLACH, licht: true });
    if (!lod) { F.rect(x, 0.1, 0.052, 0.07, 2.9, tief); F.rect(x, 2.3, 0.052, w - 0.6, 0.08, tief); }
  }
  // zwei Stockwerke: dicke rote Balken, darüber die Felder mit den Ranken, dann Fenster und Läden
  for (const [i, y] of Y.entries()) {
    const oben = i ? T : Y[1];
    schwelle(b, 0, 2 * r - 0.02, y, 0.56, holzrot, rotdunkel, 0.2);
    for (const s of [-1, 1]) pfosten(b, s * (r - 0.12), y + 0.56, oben - 0.17, holzrot, 0.22);
    for (const x of [-3.02, -1.51, 0, 1.51, 3.02]) rankenfeld(b, x, y + 0.62, 1.24, 0.62);
    riegel(b, -r + 0.02, r - 0.02, y + 1.27, 0.1, i ? kalk : holzrot, 0.06);
    for (const x of [-3.02, -1.51, 0, 1.51, 3.02]) {
      if (i && x > 3) { for (const s of [-1, 1]) laden(b, x + s * 0.22, y + 1.4, 0.42, 1.52); continue; }
      licht(b, x, y + 1.46, 0.78, 1.42, { rahmen: blass, rand: 0.09, vor: 0.06, reihen: [0.66, 0.34], quer: 1 });
    }
    for (const x of [-3.72, -2.265, -0.755, 0.755, 2.265, ...(i ? [] : [3.72])]) laden(b, x, y + 1.4, 0.44, 1.52);
  }
  // der Giebel
  F.extrude([[-r, T], [r, T], [0, first - 0.05]], -0.3, 0, kalk, FLACH);
  schwelle(b, 0, 2 * r - 0.02, T - 0.02, 0.56, holzrot, rotdunkel, 0.22);
  const Z = 13.95;
  schwelle(b, 0, 2 * halb(Z) - 0.5, Z, 0.32, holzrot, rotdunkel, 0.14);
  // unten das Doppelfenster zwischen zwei Läden
  const o = { rahmen: blass, rand: 0.1, vor: 0.09, reihen: [1], quer: 1 };
  for (const s of [-1, 1]) { licht(b, s * 0.36, T + 1.52, 0.5, 0.92, { ...o, spalten: 1 }); laden(b, s * 0.96, T + 1.5, 0.52, 0.98); }
  const w = y => halb(y) - 0.34;
  riegel(b, -w(T + 1.4), w(T + 1.4), T + 1.26, 0.14, holzrot);
  riegel(b, -w(T + 2.2), -1.28, T + 2.04, 0.13, holzrot); riegel(b, 1.28, w(T + 2.2), T + 2.04, 0.13, holzrot);
  for (const s of [-1, 1]) {
    pfosten(b, s * 0.3, T + 0.54, T + 1.26, holzrot, 0.13);
    pfosten(b, s * 1.32, T + 0.54, Z - 0.16, holzrot, 0.16);
    strebe(b, s * 2.05, T + 0.56, s * 1.46, T + 2.04, holzrot, 0.15);
    pfosten(b, s * 2.2, T + 0.54, first - 0.6 - k * 2.3, holzrot, 0.15);
    strebe(b, s * 3.05, T + 0.56, s * 2.36, T + 1.26, holzrot, 0.14);
    if (!lod) FUELLUNG.kelch(b, s * 0.81, T + 0.56, 0.78, 0.7, holzrot);
    // oben das Ladenpaar, darunter das Andreaskreuz
    laden(b, s * 0.27, Z + 1.06, 0.46, 0.86);
    pfosten(b, s * 0.62, Z + 0.32, Z + 1.98 - 0.3, holzrot, 0.13);
    strebe(b, s * 1.42, Z + 0.33, s * 0.74, Z + 1.2, holzrot, 0.13);
    strebe(b, s * 0.52, Z + 0.33, s * -0.52, Z + 0.96, holzrot, 0.1);
  }
  F.rect(0, Z + 1.0, 0.03, 1.16, 0.98, blass);
  riegel(b, -w(Z + 0.98), w(Z + 0.98), Z + 0.9, 0.12, holzrot);
  riegel(b, -w(Z + 2.1), w(Z + 2.1), Z + 1.98, 0.13, holzrot);
  if (!lod) { pfosten(b, 0, Z + 2.1, first - 0.45, holzrot, 0.12); for (const s of [-1, 1]) strebe(b, s * 0.26, Z + 2.12, s * 0.07, first - 0.55, holzrot, 0.08); }
  // Dach mit den hellgrauen Windbrettern, auf der Spitze die goldene Kugel mit ihrem Dorn
  const [xr, aus] = [r + 0.05, 0.4];
  const yr = first - k * xr;
  satteldach(b, [-r + 0.02, first - k * (r - 0.02) + 0.14], [xr, yr + 0.14], first + 0.14, { z0: aus, farbe: ziegelbraun, dick: 0.12 });
  for (const s of [-1, 1]) {
    brett(b, [[s * xr, yr + 0.11], [0, first + 0.11]].sort((p, q) => p[0] - q[0]), 0.36, aus - 0.1, aus + 0.03, blass);
    const q = [[s * r, T - 0.02, aus - 0.08], [0, first - 0.02, aus - 0.08], [0, first - 0.02, -0.05], [s * r, T - 0.02, -0.05]];
    F.quad(...(s > 0 ? q : q.reverse()), rotdunkel);
  }
  F.ball(0, first + 0.42, 0.3, 0.2, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.frust(0, first + 0.56, 0.3, 0.14, 0.14, 0.03, 0.03, 0.9, eisen, { skip: 'b' });
  F.rod([r - 0.02, 0.1, 0.16], [r - 0.02, T - 0.1, 0.16], 0.06, FARBE.graudunkel, { seg: lod ? 4 : 6 });
  // rechts ist das Haus frei: hier wiederholt das Fachwerk die Felder von vorn
  b.at(r, 0, -TIEF / 2, Math.PI / 2, () => {
    for (const y of Y) {
      riegel(b, -TIEF / 2 + 0.05, TIEF / 2 - 0.05, y, 0.5, holzrot, 0.1);
      for (const x of [-5, -2.5, 0, 2.5, 5]) { rankenfeld(b, x, y + 0.62, 1.24, 0.62); licht(b, x, y + 1.46, 0.78, 1.42, { rahmen: blass, rand: 0.09, vor: 0.06, quer: 1 }); for (const s of [-1, 1]) laden(b, x + s * 0.74, y + 1.4, 0.46, 1.52); }
    }
    F.rect(0, 0, 0.012, TIEF - 0.02, Y[0], stein);
    for (const x of [-4, 0, 4]) { gewaende(b, x, 1.8, 0.8, 2.4, 0.2, 0.09, mix(stein, FARBE.graudunkel, 0.3), tief); G.extrude(arch(x, 1.24, 0.92, 2.05, lod ? 6 : 12), 0.024, 0.038, glas, FLACH); if (!lod) F.rect(x, 0.9, 0.052, 0.08, 2.05, tief); }
  });
}

export const marktMergentheim = bauwerk(46.7, 14.4, 23.4, b => {
  b.at(MITTE.rathaus, 0, 0, 0, () => rathaus(b));
  b.at(MITTE.weiss, 0, 0, 0, () => weisseshaus(b));
  b.at(MITTE.gelb, 0, 0, 0, () => gelbeshaus(b));
  b.at(MITTE.rot, 0, 0, 0, () => roteshaus(b));
});

// ---- Das Münster St. Johannes steht hinter den Häusern: der gelbe Turm mit seiner dunklen Haube, links das Langhaus -------------------------------------
const TURM = { r: 2.9, band: [11.6, 17.3, 23, 28.7], galerie: 34.4, traufe: 39 };
/** Eine Seite des Turms: gelber Putz, graue Ecken und Bänder, Fenster je Stockwerk. */
function turmseite(b, i) {
  const { F, lod } = b;
  const { ocker, hausstein, graudunkel, tief, holz, eisen } = FARBE;
  const { r, band, galerie } = TURM;
  F.rect(0, 0, 0, 2 * r, galerie, ocker);
  for (const s of [-1, 1]) quadern(b, s * r, -s, 0.05, galerie - 0.5, hausstein, [0.4, 0.62], 0.05);
  for (const y of band) { F.box(0, y, 0.09, 2 * r + 0.2, 0.26, 0.22, hausstein, { skip: 'k', bottom: true }); if (!lod) F.box(0, y - 0.14, 0.05, 2 * r + 0.06, 0.15, 0.12, graudunkel, { skip: 'k', bottom: true }); }
  if (i === 2) return;
  // oben die Schallöffnung mit der Uhr, darunter das hohe Spitzbogenfenster und ein Schlitz
  F.box(0, 29.9, 0.03, 1.7, 2.6, 0.08, hausstein, { skip: 'k', bottom: true });
  F.rect(0, 30.05, 0.085, 1.4, 2.3, tief);
  const n = lod ? 8 : 18;
  F.extrude(circle(0.95, n).map(([p, q]) => [p, 33 + q]), 0, 0.12, hausstein, { caps: 'f' });
  flach(b, circle(0.82, n), 0, 33, 0.135, holz);
  if (!lod) { F.extrude([[-0.05, 33.7], [-0.05, 32.8], [0.05, 32.8], [0.05, 33.7]].reverse(), 0.135, 0.15, eisen, FLACH); F.rect(0.2, 32.95, 0.15, 0.5, 0.1, eisen); for (let k = 0; k < 12; k += 1) flach(b, circle(0.05, 4), Math.sin((k * Math.PI) / 6) * 0.7, 33 + Math.cos((k * Math.PI) / 6) * 0.7, 0.15, eisen); }
  F.extrude(arch(0, 1.6, 24.2, 3.8, lod ? 4 : 10, true), 0, 0.07, hausstein, { caps: 'f', bottom: true });
  for (const s of [-1, 1]) F.extrude(arch(s * 0.3, 0.5, 24.4, 3.1, lod ? 3 : 7, true), 0.07, 0.084, tief, FLACH);
  F.extrude(arch(0, 0.8, 20.2, 1.8, lod ? 4 : 8), 0, 0.07, hausstein, { caps: 'f', bottom: true });
  F.extrude(arch(0, 0.4, 20.4, 1.4, lod ? 3 : 7), 0.07, 0.084, tief, FLACH);
}
function turm(b) {
  const { F, lod } = b;
  const { ocker, hausstein, haubenblech, tief, wappen: gelb, winkel, holz, gold } = FARBE;
  const { r, galerie: G, traufe: T } = TURM;
  rundum(b, 4, r, i => turmseite(b, i));
  // die Galerie: ein Gesims, vier Eckpfeiler, dazwischen das Geländer aus Stein
  F.box(0, G - 0.5, 0, 2 * r + 0.3, 0.3, 2 * r + 0.3, hausstein, { skip: 't', bottom: true });
  F.box(0, G - 0.2, 0, 2 * r + 0.6, 0.28, 2 * r + 0.6, hausstein, { bottom: true });
  rundum(b, 4, r + 0.12, () => {
    for (const x of lod ? [r] : [-1, 1, r]) F.box(x, G + 0.08, 0, 0.36, 1.12, 0.34, hausstein, { skip: 'b' });
    F.box(0, G + 0.98, 0, 2 * r - 0.1, 0.16, 0.26, hausstein, { bottom: true });
    if (lod) F.box(0, G + 0.08, 0, 2 * r - 0.2, 0.9, 0.08, hausstein, { skip: 'tb' });
    else for (let k = 0; k < 13; k++) F.box(-2.4 + k * 0.4, G + 0.08, 0, 0.14, 0.9, 0.12, hausstein, { skip: 'tb' });
  });
  // das achteckige Obergeschoss mit seinen grauen Kanten
  const R = 2.5;
  loft(F, [[achteck(R), G + 0.05], [achteck(R), T]], ocker);
  rundum(b, 8, R * EBEN, i => {
    const halb = R * Math.sin(Math.PI / 8);
    for (const s of [-1, 1]) F.rect(s * (halb - 0.2), G + 0.08, 0.02, 0.4, T - G - 0.1, hausstein);
    if (i % 2 === 0) F.rect(0, G + 1.3, 0.024, 0.66, 1, tief);
    else if (!lod) F.extrude(arch(0, 0.7, G + 0.1, 1.9, 7), 0.01, 0.024, tief, FLACH);
    if (i) return;
    // vorn das Wappen über zwei kleinen Schilden
    F.box(0, 37.7, 0.05, 0.86, 1.05, 0.1, hausstein, { skip: 'k', bottom: true });
    F.rect(0, 37.8, 0.112, 0.6, 0.8, gelb);
    for (const s of [-1, 1]) { F.box(s * 0.5, 36.95, 0.04, 0.66, 0.62, 0.08, holz, { skip: 'k', bottom: true }); flach(b, circle(0.18, 6), s * 0.5, 37.26, 0.094, s < 0 ? winkel : tief); }
  });
  // die Haube
  const stufen = [[2.4, T - 0.06], [2.86, T - 0.12], [2.8, T + 0.1], [2.28, T + 0.45], [2.18, T + 0.85], [2.36, T + 1.5], [2.38, T + 2.1], [2.1, T + 2.8], [1.5, T + 3.4], [0.75, T + 3.95], [0.32, T + 4.45], [0.1, T + 5.1]];
  b.dach(() => loft(F, (lod ? stufen.filter((_, i) => ![2, 5, 10].includes(i)) : stufen).map(([q, y]) => [achteck(q), y]), haubenblech));
  F.ball(0, T + 5.25, 0, 0.26, gold, { ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
  F.box(0, T + 5.45, 0, 0.09, 1.3, 0.09, gold, { skip: 'b' });
  F.box(0, T + 6.1, 0, 0.75, 0.09, 0.09, gold, { bottom: true });
}
/** Ein Schiff mit seinem Satteldach längs zum Platz: von x0 bis x1, vorn bei z0, hinten bei z1. */
function schiff(b, [x0, x1], [z0, z1], traufe, first) {
  const { F } = b;
  const { ocker, hausstein, dachrot } = FARBE;
  const [m, l, zm] = [(x0 + x1) / 2, x1 - x0, (z0 + z1) / 2];
  const oben = traufe - 0.06; // die Mauern enden unter der Dachhaut
  F.box(m, 0, zm, l, oben, z0 - z1, ocker, { skip: 'tb' });
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, (s * Math.PI) / 2, () => F.extrude([[-(z0 - z1) / 2, oben], [(z0 - z1) / 2, oben], [0, first - 0.08]], -0.3, 0, ocker, FLACH));
  const k = (first - traufe) / ((z0 - z1) / 2);
  F.box(m, traufe - 0.33 - 0.2 * k, zm, l + 0.1, 0.3, z0 - z1 + 0.4, hausstein, { bottom: true }); // (20 cm vor der Wand, dort ist das Dach schon tiefer)
  const [a, y] = [0.45, traufe - 0.45 * k];
  b.dach(() => {
    F.quad([x0 - 0.2, y, z0 + a], [x1 + 0.2, y, z0 + a], [x1 + 0.2, first, zm], [x0 - 0.2, first, zm], dachrot);
    F.quad([x1 + 0.2, y, z1 - a], [x0 - 0.2, y, z1 - a], [x0 - 0.2, first, zm], [x1 + 0.2, first, zm], dachrot);
  });
}
export const muensterMergentheim = bauwerk(34.6, 15, 45.7, b => b.at(4, 0, 0, 0, () => {
  const { F, lod } = b;
  const { ocker, hausstein, dachrot, tief, kupfer } = FARBE;
  b.at(0, 0, -2.9, 0, () => turm(b));
  schiff(b, [-21, -0.5], [-3.6, -14.4], 16.7, 23.4);
  schiff(b, [0.5, 12.8], [-4.4, -13.6], 14.2, 19.8);
  // das Seitenschiff vor dem Langhaus mit seinem Pultdach
  F.box(-11.95, 0, -2, 18.1, 10.4, 3.4, ocker, { skip: 'tbk' });
  b.dach(() => F.quad([-21.2, 10.3, 0.1], [-2.85, 10.3, 0.1], [-2.85, 14.4, -3.62], [-21.2, 14.4, -3.62], dachrot));
  F.tri([-21, 10.4, -0.3], [-21, 14.1, -3.6], [-21, 10.4, -3.6], ocker);
  F.box(-11.95, 10, -0.12, 18.2, 0.32, 0.36, hausstein, { skip: 'kt', bottom: true });
  const fenster = (x, z, w, y, h) => b.at(0, 0, z, 0, () => { F.extrude(arch(x, w + 0.4, y - 0.2, h + 0.4, lod ? 4 : 8), 0, 0.07, hausstein, { caps: 'f', bottom: true }); F.extrude(arch(x, w, y, h, lod ? 4 : 8), 0.07, 0.084, tief, FLACH); });
  for (const x of [-18.2, -12, -5.8]) {
    fenster(x, -3.6, 0.8, 14.75, 1.4);
    fenster(x, -0.3, 1.5, 3.4, 5.4);
    // die kleinen Gauben im großen Dach
    F.box(x + 0.6, 18.2, -5.5, 0.8, 1.05, 1.5, dachrot, { skip: 'kb' });
    F.rect(x + 0.6, 18.35, -4.735, 0.5, 0.7, tief);
    b.dach(() => F.extrude([[x + 0.05, 19.2], [x + 1.15, 19.2], [x + 0.6, 19.75]], -6.6, -4.62, dachrot, { bottom: true }));
  }
  for (const x of [6, 9.6]) fenster(x, -4.4, 1.4, 5, 7);
  // die Kante des Giebels ganz links ist mit Kupfer gedeckt
  for (const [z0, z1] of [[-2.95, -9], [-15.05, -9]]) b.at(-21.2, 0, 0, -Math.PI / 2, () => b.dach(() => F.extrude(outward([[z0, 15.95], [z1, 23.35], [z1, 23.75], [z0, 16.35]]), -0.1, 0.3, kupfer, { bottom: true })));
}));

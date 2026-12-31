// Bensheim, der Marktplatz, wie man ihn hinter dem Georgsbrunnen sieht: links oben auf ihrer Terrasse die Kirche St. Georg mit den beiden
// Türmen und der großen Fensterrose, rechts davor die drei Fachwerkhäuser Marktplatz 16 bis 18 von 1682.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Häuser stehen vorn bei z = 0, die Kirche etwas dahinter.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { circle, grow, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { brett, strebe } from './ortsbild-fritzlar.js';
import { flach } from './ortsbild-landsberg.js';

const DUNKELROT = mix(FASSADE.dunkelrot, BACKSTEINE.klinker[1], 0.4);
const FARBE = {
  stein: mix(mix(STEIN.sandstein, STEIN.hellsand, 0.22), STEIN.rotsand, 0.3), turm: mix(STEIN.rotsand, DUNKELROT, 0.42), rot: mix(DUNKELROT, STEIN.rotsand, 0.3), ocker: mix(STEIN.gelbsand, STEIN.bruch, 0.35), hell: mix(STEIN.hellsand, FASSADE.creme, 0.4), keil: mix(mix(STEIN.gelbsand, STEIN.bruch, 0.35), STEIN.hellsand, 0.4),
  saeule: mix(PUTZ.nord[3], STEIN.rotsand, 0.35), mauer: mix(STEIN.rotsand, STEIN.bruch, 0.5), stufe: mix(STEIN.bruch, STEIN.rotsand, 0.25), kupfer: mix(DECKE.kupfer, PUTZ.kraeftig[2], 0.35), schiefer: mix(DECKE.schiefer, LACK.graphit, 0.5),
  schiff: PUTZ.weiss[0], orange: mix(LACK.lachs, PUTZ.nord[3], 0.6), portal: mix(LACK.graphit, P.ink, 0.35), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), blei: mix(FASSADE.blech, FASSADE.zink, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4), bronze: mix(STEIN.bruch, HOLZ.teer, 0.4), gold: P.gold,
  weinrot: mix(mix(LACK.weinrot, LACK.geranie, 0.2), P.ink, 0.42), braun: mix(HOLZ.schwarz, STEIN.bruch, 0.2), gruen: mix(mix(DECKE.gras, STEIN.hellsand, 0.45), STEIN.bruch, 0.2), lachs: LACK.lachs, oliv: mix(mix(STEIN.gelbsand, LACK.ocker, 0.4), mix(DECKE.gras, STEIN.bruch, 0.5), 0.35),
  rand: FASSADE.creme, holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), dach: mix(DECKE.braun, DECKE.schindel, 0.5), verwittert: mix(HOLZ.grau, HOLZ.teer, 0.5),
  grau: FASSADE.beton, salbei: mix(LACK.salbei, FASSADE.zink, 0.6), blass: mix(FASSADE.weiss, LACK.salbei, 0.14), violett: mix(FASSADE.schiefer, FASSADE.blech, 0.35), putz: mix(STEIN.bruch, HOLZ.eiche, 0.35), band: mix(STEIN.schiefer, STEIN.bruch, 0.5),
  tuer: mix(LACK.tanne, P.ink, 0.45), laden: LACK.tanne, keller: mix(LACK.tuerkis, P.ink, 0.25), fliese: mix(HOLZ.honig, STEIN.sandstein, 0.35), fenster: mix(HOLZ.schwarz, LACK.weinrot, 0.3),
};
const FLACH = { caps: 'f', sides: false };

// ==== Die Kirche St. Georg =================================================================================================================
const KIRCHE = -11; // Mitte
const T = 2.4; // so hoch liegt der Platz vor den Portalen
const [WX, TW] = [11.9, 6.75]; // halbe Breite, Seitenlänge eines Turms
const [ZV, ZT] = [-2, -3]; // Vorderseite der Mitte und der Türme
const VX = 6.85; // halbe Breite der Mitte
const [TRAUFE, FIRST, KRANZ] = [T + 17.4, T + 22.5, T + 29.2]; // Dachkante und First der Mitte, Dachkante der Türme
const GLOCKEN = T + 22.6; // hier fangen die Öffnungen an
const TX = WX - TW / 2;
const TZ = ZT - TW / 2;

/** Ecksteine: abwechselnd lange und kurze rote Blöcke von y0 bis y1, sie liegen links (s = 1) oder rechts (s = −1) an der Kante x. */
function ecke(b, x, s, y0, y1) {
  const { F, lod } = b;
  if (lod) return void F.rect(x + s * 0.36, y0, 0.02, 0.72, y1 - y0, FARBE.rot);
  const n = Math.round((y1 - y0) / 0.72);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const w = i % 2 ? 0.5 : 0.92; F.rect(x + (s * w) / 2, y0 + i * h + 0.02, 0.014, w, h - 0.04, FARBE.rot); }
}
/** Einzelne Steine in anderen Tönen, verstreut über eine Wand von x0 bis x1 und y0 bis y1. frei(x, y): Dort liegt keiner. */
function steine(b, x0, x1, y0, y1, frei) {
  if (b.lod) return;
  const rot = mix(FARBE.rot, FARBE.stein, 0.3);
  const toene = [rot, FARBE.ocker, FARBE.turm, FARBE.hell, rot, FARBE.turm, FARBE.saeule];
  const spalten = Math.floor((x1 - x0) / 0.92);
  for (let j = 0; j * 0.3 < y1 - y0 - 0.6; j++) for (let i = 0; i < spalten; i++) {
    const q = (i * 0.7548777 + j * 0.5698403 + ((i * j) % 7) * 0.13) % 1; // streut, bleibt aber bei jedem Bau gleich
    if (q > 0.62) continue;
    const w = 0.4 + ((q * 97) % 1) * 0.42;
    const [x, y] = [x0 + 0.46 + i * 0.92 + ((j % 2) - 0.5) * 0.09, y0 + 0.2 + j * 0.3];
    if (!frei?.(x, y)) b.F.rect(x, y, 0.012, w, 0.26, toene[Math.floor(q * 113) % 7]);
  }
}
/** Schmale Schlitze nebeneinander in ihrem roten Rahmen. */
function schlitze(b, x, y, n) {
  const { F, G, lod } = b;
  const w = n * 0.42 + 0.12;
  F.rect(x, y - 0.1, 0.026, w, 1.1, FARBE.rot);
  if (lod) return void G.rect(x, y, 0.04, w - 0.3, 0.9, FARBE.glas);
  for (let i = 0; i < n; i++) G.rect(x + (i - (n - 1) / 2) * 0.42, y, 0.04, 0.2, 0.9, FARBE.glas);
}
/** Reihe kleiner quadratischer Löcher unter dem Dach. */
const loecher = (b, y, n, weit) => { for (let i = 0; i < n; i++) b.F.rect((i - (n - 1) / 2) * weit, y, 0.026, 0.26, 0.3, FARBE.tief); };

/** Turm um seine Mittelachse, s: −1 links, 1 rechts. Oben ist er offen, man sieht durch die Glockenstube hindurch. */
function turm(b, s) {
  const { F, lod } = b;
  const { stein, turm: dunkel, saeule, kupfer, tief, eisen, bronze, gold } = FARBE;
  const r = TW / 2;
  F.box(0, 0, 0, TW, GLOCKEN - 0.5, TW, stein, { skip: 'tb' });
  F.box(0, GLOCKEN - 0.5, 0, TW, 0.5, TW, dunkel, { skip: 'b' });
  const OEFFNUNG = [-2.24, -1.02, 1.02, 2.24];
  const n = lod ? 2 : 6;
  /** Eine Seite des Turms: a dreht sie, fn malt noch etwas darauf. */
  const seite = (a, fn) => b.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, fn);
  for (const i of [0, 1, 2, 3]) {
    const a = (i * Math.PI) / 2;
    const innen = i === 1 ? s < 0 : i === 3 && s > 0; // zur Mitte hin sieht man nur das Stück über dem Dach
    seite(a, () => {
      // die Wand der Glockenstube mit ihren vier Bögen, zwischen je zweien steht eine Säule
      const breit = i % 2 ? r - 0.6 : r;
      F.extrude([[-breit, GLOCKEN], [breit, GLOCKEN], [breit, KRANZ], [-breit, KRANZ]], -0.6, 0, dunkel, { caps: 'fb', holes: OEFFNUNG.map(x => flachbogen(x, 0.92, GLOCKEN + 0.001, 4.9, 0.46, n)) });
      if (i % 2) for (const q of [-1, 1]) F.rect(q * (r - 0.3), GLOCKEN, 0, 0.6, KRANZ - GLOCKEN, dunkel);
      for (const x of [-1.63, 1.63]) F.box(x, GLOCKEN, 0.02, 0.32, 4.45, 0.1, saeule, { skip: 'kb' });
      if (!lod) for (const x of OEFFNUNG) {
        F.box(x, GLOCKEN + 0.92, -0.12, 0.92, 0.05, 0.05, eisen, { bottom: true });
        for (const p of [-0.3, -0.1, 0.1, 0.3]) F.box(x + p, GLOCKEN, -0.12, 0.03, 0.92, 0.03, eisen, { skip: 'tb' });
      }
      b.at(0, 0, 0, 0, () => loecher(b, KRANZ - 0.72, lod ? 4 : 8, lod ? 1.5 : 0.74));
      if (i === 2) return;
      const ab = innen ? FIRST - 3 : i ? 0.2 : T;
      for (const q of [-1, 1]) if (!(i === 0 && q === -s)) ecke(b, q * r, -q, innen ? TRAUFE : ab, GLOCKEN - 0.3);
      if (i === 0) ecke(b, -s * r, s, FIRST - 3, GLOCKEN - 0.3);
      if (!innen) steine(b, -r + 0.8, r - 0.8, T + 0.5, GLOCKEN - 0.6, (x, y) => (Math.abs(x) < 1 && [4.4, 9.4, 14, 18.2].some(h => y > T + h - 0.6 && y < T + h + 1.1)) || (i === 0 && y < TRAUFE + 0.5 && -s * x > r - 2.2));
      if (!innen) for (const [h, k] of [[4.4, 3], [9.4, 2], [14, 2], [18.2, 2]]) schlitze(b, i ? 0 : s * 0.3, T + h, k);
    });
  }
  // drinnen der Boden, der Glockenstuhl und zwei Glocken
  F.box(0, KRANZ - 0.5, 0, TW - 0.2, 0.5, TW - 0.2, tief, { skip: 'tfklr', bottom: true });
  for (const z of [-1.5, 1.5]) F.box(0, GLOCKEN + 2.9, z, TW - 1.2, 0.2, 0.2, eisen, { bottom: true });
  for (const [x, d] of [[-1.3, 1.1], [1.2, 1.4]]) {
    if (lod) F.frust(x, GLOCKEN + 1.4, 0, d, d, d * 0.5, d * 0.5, d, bronze, { bottom: true });
    else F.lathe(x, GLOCKEN + 1.5, 0, [[0, 0], [d * 0.5, 0], [d * 0.37, d * 0.24], [d * 0.27, d * 0.66], [d * 0.12, d * 0.86], [0, d * 0.88]], bronze, { seg: 10 });
    F.box(x, GLOCKEN + 2.95, 0, 0.16, 0.22, 3.2, eisen, { bottom: true });
    if (!lod) F.box(x, GLOCKEN + 1.45 + d * 0.8, 0, 0.1, 1.6 - d * 0.8, 0.1, eisen, { skip: 'tb' });
  }
  // das flache Zeltdach aus Kupfer mit Kugel und Kreuz
  F.box(0, KRANZ, 0, TW + 0.9, 0.16, TW + 0.9, FARBE.fenster, { skip: 't', bottom: true });
  b.dach(() => F.frust(0, KRANZ + 0.16, 0, TW + 1, TW + 1, 0.5, 0.5, 3.5, kupfer, { skip: 'b' }));
  b.dach(() => F.frust(0, KRANZ + 3.6, 0, 0.48, 0.48, 0.14, 0.14, 1.35, kupfer, { skip: 'b' }));
  const y = KRANZ + 5.2;
  F.ball(0, y, 0, 0.34, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.box(0, y + 0.25, 0, 0.1, 2.5, 0.1, eisen, { skip: 'b' });
  F.box(0, y + 1.35, 0, 1.5, 0.1, 0.1, eisen, { bottom: true });
  if (!lod) for (const q of [-1, 1]) F.box(q * 0.72, y + 1.27, 0, 0.1, 0.26, 0.1, eisen, { bottom: true });
  F.extrude(outward([[-0.3, 0], [0.12, 0], [0.34, 0.3], [0.1, 0.24], [-0.1, 0.42], [-0.16, 0.2], [-0.36, 0.3]].map(([p, q]) => [p, y + 2.7 + q])), -0.04, 0.04, gold);
}

/** Die Fensterrose: ein heller Ring, davor zwanzig lange und zwanzig kurze rote Strahlen, in der Mitte die runde Scheibe. */
function rose(b, y) {
  const { F, G, lod } = b;
  const { hell, ocker, keil, rot, glas, blei, saeule } = FARBE;
  const strahl = (a, r0, r1, z, w, farbe) => {
    const [c, s] = [Math.sin(a), Math.cos(a)];
    F.extrude(outward([[c * r0 - (s * w) / 2, s * r0 + (c * w) / 2], [c * r0 + (s * w) / 2, s * r0 - (c * w) / 2], [c * r1 + (s * w) / 2, s * r1 - (c * w) / 2], [c * r1 - (s * w) / 2, s * r1 + (c * w) / 2]].map(([p, q]) => [p, y + q])), z - 0.1, z, farbe, { caps: 'f' });
  };
  const kreis = (r, n) => circle(r, n).map(([p, q]) => [p, y + q]);
  const n = lod ? 14 : 40;
  // in der Mauer rundum die gelben Keilsteine, verschieden lang
  if (lod) F.extrude(kreis(3.65, n), 0, 0.014, keil, FLACH);
  else for (let i = 0; i < 40; i++) {
    const [a0, a1] = [((i + 0.06) / 40) * 2 * Math.PI, ((i + 0.94) / 40) * 2 * Math.PI];
    const aus = 3.45 + ((i * 3) % 5) * 0.13;
    F.quad(...outward([[a0, 2.7], [a1, 2.7], [a1, aus], [a0, aus]].map(([a, r]) => [Math.sin(a) * r, y + Math.cos(a) * r])).map(([p, q]) => [p, q, 0.022]), i % 3 ? keil : ocker);
  }
  F.extrude(kreis(2.8, n), 0, 0.06, hell, { caps: 'f' });
  G.extrude(kreis(2.32, n), 0.06, 0.075, glas, { ...FLACH, licht: true });
  for (let i = 0; i < (lod ? 16 : 40); i++) { const lang = lod || i % 2 === 0; strahl((i / (lod ? 16 : 40)) * 2 * Math.PI, 1.15, lang ? 2.92 : 2.36, lang ? 0.24 : 0.17, lod ? 0.2 : 0.13, saeule); }
  F.extrude(kreis(1.3, lod ? 12 : 28), 0.06, 0.28, rot, { caps: 'f', holes: [kreis(1.02, lod ? 12 : 28)] });
  G.extrude(kreis(1.04, lod ? 12 : 28), 0.08, 0.13, glas, { ...FLACH, licht: true });
  if (lod) return;
  for (let i = 0; i < 20; i++) strahl((i / 20) * 2 * Math.PI, 0.38, 1.04, 0.15, 0.035, blei);
  F.extrude(kreis(0.4, 16), 0.1, 0.16, blei, { ...FLACH, holes: [kreis(0.34, 16)] });
}

/** Der vorspringende Teil zwischen den Türmen: drei Portale, die Rose und das Schieferdach. */
function mitte(b) {
  const { F, lod } = b;
  const { stein, rot, portal, schiefer, tief, fenster: balken } = FARBE;
  const n = lod ? 4 : 10;
  const BOGEN = [-3.35, 0, 3.35];
  const tor = (x, d) => flachbogen(x, 2.55 + 2 * d, T + 0.001, 4.1 + d, 1.27 + d, n);
  b.at(0, 0, ZV, 0, () => {
    F.extrude([[-VX, T], [VX, T], [VX, TRAUFE], [-VX, TRAUFE]], ZT - ZV, 0, stein, { caps: 'f', holes: BOGEN.map(x => tor(x, 0)) });
    for (const x of BOGEN) {
      F.extrude(outward([...tor(x, 0.5), ...tor(x, 0.02).reverse()]), 0, 0.05, rot, { caps: 'f' });
      F.rect(x, T, -0.62, 2.7, 4.2, portal);
      if (lod) continue;
      F.rect(x, T + 0.04, -0.6, 0.05, 4, tief);
      for (const q of [-1, 1]) for (const [y, h] of [[0.5, 0.75], [1.5, 0.75]]) F.box(x + q * 0.42, T + y, -0.59, 0.3, h, 0.06, FARBE.eisen, { skip: 'kb' });
    }
    for (const s of [-1, 1]) ecke(b, s * VX, -s, T, TRAUFE - 0.3);
    steine(b, -VX + 0.8, VX - 0.8, T + 4.9, TRAUFE - 1.2, (x, y) => Math.hypot(x, y - T - 11.2) < 4.3 || (Math.abs(Math.abs(x) - 3.4) < 0.8 && [7.4, 14].some(h => Math.abs(y - T - h) < 0.9)));
    rose(b, T + 11.1);
    // die vier Tiere rund um die Rose und der Stein über dem mittleren Portal
    for (const s of [-1, 1]) for (const h of [7.3, 13.9]) {
      F.box(s * 3.4, T + h, 0.24, 0.52, 0.4, 0.5, rot, { skip: 'k', bottom: true });
      if (!lod) { F.ball(s * 3.4, T + h + 0.52, 0.34, 0.24, rot, { ws: 7, hs: 5 }); F.box(s * 3.4, T + h + 0.36, 0.14, 0.4, 0.4, 0.3, rot, { skip: 'kb' }); }
    }
    F.frust(0, T + 5.1, 0.12, 0.2, 0.2, 0.36, 0.3, 0.6, rot, { skip: 'k', bottom: true });
    b.at(0, 0, 0, 0, () => loecher(b, TRAUFE - 0.9, lod ? 7 : 14, lod ? 1.75 : 0.88));
    // die beiden Köpfe der Balken unter der Dachkante
    for (const s of [-1, 1]) F.box(s * (VX - 0.9), TRAUFE - 0.75, 0.3, 0.42, 0.42, 0.66, balken, { skip: 'k', bottom: true });
    F.box(0, TRAUFE - 0.1, 0.05, 2 * VX + 0.5, 0.26, 1, balken, { skip: 'k', bottom: true });
  });
  // das Dach quer zwischen den Türmen
  const [zf, zh, k] = [ZV + 0.6, -8.4, VX + 0.3];
  b.dach(() => {
    F.quad([-k, TRAUFE + 0.14, zf], [k, TRAUFE + 0.14, zf], [k, TRAUFE + 1.32, ZT + 0.012], [-k, TRAUFE + 1.32, ZT + 0.012], schiefer);
    const g = WX - TW + 0.02;
    F.quad([-g, TRAUFE + 1.32, ZT + 0.012], [g, TRAUFE + 1.32, ZT + 0.012], [g, FIRST, zh], [-g, FIRST, zh], schiefer);
  });
  for (const s of [-1, 1]) F.tri(...(s > 0 ? [[k, TRAUFE + 0.14, zf], [k, TRAUFE + 0.14, ZT], [k, TRAUFE + 1.32, ZT]] : [[-k, TRAUFE + 0.14, ZT], [-k, TRAUFE + 0.14, zf], [-k, TRAUFE + 1.32, ZT]]), schiefer);
}

/** Dahinter das weiße Kirchenschiff mit seinen hohen roten Fensterbögen. */
function schiff(b) {
  const { F, G, lod } = b;
  const { schiff: weiss, orange, glas, schiefer, mauer } = FARBE;
  const [z0, z1, y1] = [ZT - TW + 0.02, -18.2, T + 13.2];
  const r = WX - 0.3;
  const m = (z0 + z1) / 2;
  F.box(0, 0, m, 2 * r + 0.12, T, z0 - z1, mauer, { skip: 'ftb' });
  F.box(0, T, m, 2 * r, y1 - T, z0 - z1, weiss, { skip: 'ftb' });
  F.extrude([[-r, y1], [r, y1], [0, FIRST - 0.3]], z1, z1 + 0.02, weiss, { caps: 'b', sides: false });
  b.at(0, 0, 0, 0, () => F.extrude([[-WX + TW, y1], [WX - TW, y1], [WX - TW, FIRST - 4.2], [0, FIRST - 0.3], [-WX + TW, FIRST - 4.2]], -8.42, -8.4, weiss, FLACH));
  b.dach(() => {
    const t = y1 + 0.02;
    for (const s of [-1, 1]) {
      const p = [[s * (r + 0.4), t, z0], [s * (r + 0.4), t, z1 - 0.3], [0, FIRST - 0.14, z1 - 0.3], [0, FIRST - 0.14, z0]];
      F.quad(...(s > 0 ? p : p.reverse()), schiefer);
    }
    for (const s of [-1, 1]) {
      const g = WX - TW;
      const yg = t + ((FIRST - 0.14 - t) * (r + 0.4 - g)) / (r + 0.4);
      const p = [[s * g, yg, -8.4], [s * g, yg, z0 - 0.001], [0, FIRST - 0.14, z0 - 0.001], [0, FIRST - 0.14, -8.4]];
      F.quad(...(s > 0 ? p : p.reverse()), schiefer);
    }
  });
  const n = lod ? 2 : 8;
  for (const s of [-1, 1]) b.at(s * r, 0, m, (s * Math.PI) / 2, () => {
    F.box(0, y1 - 0.5, 0.1, z0 - z1, 0.5, 0.24, orange, { skip: 'k', bottom: true });
    F.box(0.14, y1 - 0.12, 0.3, z0 - z1 + 0.28, 0.13, 0.26, schiefer, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 12; i++) F.box((i - 5.5) * 0.68, y1 - 0.86, 0.07, 0.3, 0.36, 0.16, orange, { skip: 'k', bottom: true });
    for (const x of [-2.1, 2.1]) {
      F.extrude(flachbogen(x, 2.3, T + 2, 8.2, 1.15, n), 0, 0.07, orange, { caps: 'f', bottom: true });
      G.extrude(flachbogen(x, 1.6, T + 2.4, 7.45, 0.8, n), 0.07, 0.085, glas, { ...FLACH, licht: true });
    }
  });
}

/** Die Terrasse mit der Treppe, die vom Markt zu den Portalen hinaufführt. */
function terrasse(b) {
  const { F, lod } = b;
  const { mauer, stufe, band, eisen } = FARBE;
  const [x0, x1, halb] = [-WX - 0.1, WX + 0.7, 4.7];
  const [zo, zm] = [-0.9, 0.7]; // oberste Stufe, Vorderseite der Mauern
  for (const [a, e] of [[x0, -halb], [halb, x1]]) {
    F.box((a + e) / 2, 0, (zm + ZT) / 2, e - a, T, zm - ZT, mauer, { skip: 'kb' });
    F.box((a + e) / 2, T, zm - 0.2, e - a + 0.04, 0.72, 0.4, mauer, { skip: 'b' });
    F.box((a + e) / 2, T + 0.72, zm - 0.2, e - a + 0.12, 0.13, 0.54, band, { bottom: true });
  }
  F.box(0, T - 0.2, (zo + ZV - 0.7) / 2, 2 * halb, 0.2, zo - ZV + 0.7, stufe, { skip: 'kbl' });
  const n = lod ? 4 : 12;
  for (let i = 0; i < n; i++) { const t = (3.3 / n) * (n - i); F.box(0, (T / n) * i, zo + t / 2, 2 * halb - 0.02, T / n - (i === n - 1 ? 0.012 : 0), t, stufe, { skip: 'kb' }); }
  // die Wangen neben den untersten Stufen, darauf die Geländer
  for (const s of [-1, 1]) {
    b.at(s * halb, 0, 0, -Math.PI / 2, () => F.extrude(outward([[zm - 0.01, 0], [2.5, 0], [2.5, 0.75], [zm - 0.01, 2.05]]), s > 0 ? -0.36 : 0, s > 0 ? 0 : 0.36, mauer));
    if (!lod) {
      const x = s * 1.7;
      F.rod([x, T + 0.95, zo - 0.1], [x, 1.05, 2.3], 0.035, eisen, { seg: 5, caps: true });
      for (const [y, z, h] of [[T, zo - 0.1, 0.95], [1.12, 0.86, 1], [0.1, 2.28, 0.96]]) F.rod([x, y, z], [x, y + h, z], 0.03, eisen, { seg: 5 });
    }
  }
  // die beiden Laternen auf der Terrasse
  for (const x of [-VX - 1.4, VX + 1.2]) {
    F.rod([x, T, -0.9], [x, T + 3.1, -0.9], 0.07, eisen, { seg: lod ? 4 : 6, r1: 0.05 });
    F.frust(x, T + 3.1, -0.9, 0.26, 0.26, 0.5, 0.5, 0.55, FASSADE.licht, { skip: 't', bottom: true });
    F.frust(x, T + 3.65, -0.9, 0.6, 0.6, 0.1, 0.1, 0.32, eisen, { bottom: true });
  }
}

// ==== Die drei Fachwerkhäuser ==============================================================================================================
const TIEFE = 10.5;
const FUSS = 4.5; // hier fängt das Fachwerk an
const STOCK = [4.86, 8.56]; // Unterkante der Felder in den beiden Stockwerken
const HOCH = [3.02, 2.84]; // so hoch reichen sie
const GIEBEL = 11.85;
const VOR = 0.22; // Überstand des oberen Stockwerks

/**
 * Die Felder zwischen den Balken sind von den Fotos abgelesen. In einem Eckfeld läuft der erste Wert von 0 (am Fenster) bis 100 (an der
 * Hausecke), der zweite von 0 (unten) bis 100 (oben). Rechts und links steht dasselbe gespiegelt.
 */
const ECKFELD = {
  unten: [[[2, 100], [75, 100], [88, 93], [98, 90], [97, 86.5], [2, 86.5]], [[2, 78.8], [22, 78.8], [37, 67], [48, 53], [66, 41], [1, 41.4]], [[41, 79], [99, 79.7], [72, 48], [59, 59], [54.5, 68]], [[100, 60], [100, 42], [86, 42]], [[0, 33], [59, 33], [30, 0], [-2, 0]], [[78, 33.7], [100, 33.7], [98, 0], [48, 0]]],
  kreuz: [[[0, 100], [11, 100], [22.5, 82.7], [0, 82]], [[21, 100], [52, 100], [42, 83.4], [32, 83]], [[62, 100], [88, 100], [100, 88], [100, 84.3], [52, 84]], [[0, 75], [29, 76], [32, 68], [15, 44.4], [0, 44]], [[43, 75.3], [98, 75.7], [84, 46.2], [61, 45.7], [42.5, 68]], [[37.6, 64.6], [51.8, 45.3], [24.7, 45]],
    [[7.6, 37.2], [78, 39.5], [57.6, 2.7], [44, 1.8], [36, 15.5], [21.5, 25.6]], [[0, 34.5], [5, 22.2], [21.5, 12], [36, 1.3], [0, 0]], [[89, 39.5], [100, 40], [99, 1.3], [68.5, 1.8]]],
  schraeg: [[[1, 100], [68, 100], [60, 82.7], [1, 81.5]], [[82, 100], [100, 100], [100, 84], [74, 83.6]], [[0, 73.7], [56, 75.5], [41.5, 43], [0, 43]], [[68, 76.4], [100, 77], [100, 45.3], [55, 43.7]], [[0, 33.7], [37, 35], [22.5, 0], [0, 0]], [[49, 35.4], [100, 36.3], [99, 2.6], [34, 1]]],
};
/** Der Giebel: Abstand von der Mitte in Hundertsteln der halben Hausbreite und Höhe in Hundertsteln der ganzen Giebelhöhe. */
const GIEBELFELD = {
  gitter: [[[6.2, 87.2], [18.8, 75.4], [5.8, 75.2]], [[4.9, 70.5], [24.3, 71.4], [20.8, 65.8], [13.6, 57.4], [3.9, 57]], [[26.2, 68.5], [36.9, 58], [16.5, 57.4]], [[20.5, 48.6], [26.2, 49.1], [31.7, 45], [31.7, 43], [20.6, 42.4]], [[40.8, 49.7], [45.6, 49.1], [51.1, 43.5], [39.8, 43.2]], [[20.6, 39.5], [33, 40], [31.3, 25], [20.6, 24.7]],
    [[39.4, 40], [53.8, 39.7], [46.6, 32.2], [41.7, 25.8], [37.5, 25.8]], [[56.3, 37.3], [68.2, 25.8], [45.6, 25.5]], [[36.9, 22], [40.8, 22], [49.1, 11.8], [38.6, 0.7], [34.4, 0.7]], [[47.6, 21.7], [59.6, 22.1], [53.4, 15.8]], [[72.4, 22.1], [91.5, 1.1], [64.1, 1.3], [56.3, 12.1]], [[52.4, 8.3], [58.3, 1.1], [44.7, 0.5]]],
  streben: [[[3.4, 83.1], [7.1, 81], [15.9, 72.8], [3.4, 71.9]], [[3.4, 68.8], [19.7, 69.1], [12.8, 62.1], [9, 55.1], [3.4, 54.8]], [[21.8, 67.1], [33.8, 56.7], [13.1, 55.6]], [[17.4, 47.8], [33, 48.3], [33, 42.4], [17.4, 42.1]], [[38.1, 48.7], [43.2, 48.7], [48.8, 43.5], [38.5, 42.7]], [[17.4, 38.5], [33.4, 39.3], [34.3, 26.7], [17.8, 25.8]],
    [[39, 39.6], [51.8, 40.3], [61.9, 31.7], [39.6, 29.8]], [[4.7, 20.4], [21.8, 21.3], [14.3, 0.6], [6.8, 0.6]], [[27.8, 22.1], [34.9, 22.3], [36, 1], [19.9, 0.6]], [[39.6, 26.1], [50.7, 15.4], [43.2, 1.3], [40.9, 1.3]], [[46.2, 27.2], [59.3, 27.9], [53.7, 18.8]], [[66.2, 27.7], [90.4, 3.8], [70, 2.8], [57.8, 14.3]], [[55, 9.8], [63, 2.4], [50.3, 1.7]]],
};
/** Kleine Rauten und Dreiecke zwischen gekreuzten Latten, in einem Feld von 100 mal 100. */
const GITTER = [...[[50, 76], [25, 50], [75, 50], [50, 25]].map(([x, y]) => [[x - 14, y], [x, y - 14], [x + 14, y], [x, y + 14]]),
  [[12, 98], [40, 98], [26, 85]], [[60, 98], [88, 98], [74, 85]], [[12, 2], [40, 2], [26, 15]], [[60, 2], [88, 2], [74, 15]], [[2, 88], [2, 62], [15, 75]], [[2, 38], [2, 12], [15, 25]], [[98, 88], [98, 62], [85, 75]], [[98, 38], [98, 12], [85, 25]]];

/** Ein Feld im Fachwerk: weißer Rand, darin die Farbe des Hauses. */
function feld(b, pts, farbe) {
  const p = outward(pts);
  b.F.extrude(p, 0, 0.014, b.lod ? farbe : FARBE.rand, FLACH);
  if (!b.lod) b.F.extrude(grow(p, -0.055), 0.014, 0.028, farbe, FLACH);
}
const kasten = (b, x0, x1, y0, y1, farbe) => feld(b, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], farbe);
/** Dasselbe Feld links und rechts der Mitte. */
const paar = (b, x0, x1, y0, y1, farbe) => { kasten(b, x0, x1, y0, y1, farbe); kasten(b, -x1, -x0, y0, y1, farbe); };
/** Felder nach einer Liste, p → Punkt auf der Wand. */
const felder = (b, liste, punkt, farbe) => { for (const pts of liste) feld(b, pts.map(punkt), farbe); };
/** Die Eckfelder eines Stockwerks von x0 bis x1, rechts und gespiegelt links. */
const ecken = (b, art, i, x0, x1, farbe) => { for (const s of [-1, 1]) felder(b, ECKFELD[art], ([p, q]) => [s * (x0 + (p / 100) * (x1 - x0)), STOCK[i] + (q / 100) * HOCH[i]], farbe); };
const gitter = (b, x0, x1, y0, y1, farbe) => (b.lod ? kasten(b, x0, x1, y0, y1, farbe) : felder(b, GITTER, ([p, q]) => [x0 + (p / 100) * (x1 - x0), y0 + (q / 100) * (y1 - y0)], farbe));

/** Weißes Fenster in einem breiten Rahmen: oben die kleinen Scheiben, unten zwei Flügel. o: { rahmen, rand, quer: Sprossen unten } */
function licht(b, x, y, w, h, { rahmen, rand, quer = 0 }) {
  const { F, G, lod } = b;
  if (rand) { F.box(x, y - rand, 0.03, w + 2 * rand, h + 2 * rand, 0.09, rahmen, { skip: 'k', bottom: true }); if (!lod) F.box(x, y - rand - 0.05, 0.07, w + 2 * rand + 0.12, 0.08, 0.14, rahmen, { skip: 'k', bottom: true }); }
  F.rect(x, y, 0.09, w, h, FARBE.holz);
  const an = b.brennt(x, y);
  const [k, q] = [y + h * 0.7, w / 2 - 0.13];
  for (const s of [-1, 1]) {
    const m = x + s * (q / 2 + 0.04);
    if (lod) { G.rect(m, y + 0.08, 0.104, q, h - 0.16, FARBE.glas, { licht: an }); continue; }
    G.rect(m, y + 0.08, 0.104, q, k - y - 0.13, FARBE.glas, { licht: an });
    G.rect(m, k + 0.05, 0.104, q, y + h - k - 0.12, FARBE.glas, { licht: an });
    for (let i = 1; i <= quer; i++) F.rect(m, y + 0.06 + ((k - y - 0.1) * i) / (quer + 1), 0.116, q, 0.045, FARBE.holz);
  }
}
/** Zwei Fenster in einem Rahmen, wie sie im oberen Stockwerk sitzen. */
function doppelt(b, y, rahmen, quer) {
  b.F.box(0, y, 0.03, 2.44, 1.84, 0.09, rahmen, { skip: 'k', bottom: true });
  if (!b.lod) b.F.box(0, y - 0.05, 0.08, 2.54, 0.1, 0.18, rahmen, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) licht(b, s * 0.6, y + 0.17, 0.88, 1.52, { rahmen, rand: 0, quer });
}

/**
 * Was alle drei Häuser gemeinsam haben: Wände, Balkenköpfe, Giebel und Dach.
 * o: { r: halbe Breite, first, balken, farbe, rahmen, verge: Farbe der Bretter am Giebel, giebel: Art der Felder, links, rechts: Dort steht kein Haus daneben }
 */
function fachwerkhaus(b, o) {
  const { F, lod } = b;
  const { r, first, balken, farbe, rahmen, links, rechts } = o;
  const seiten = 'ktb' + (links ? '' : 'l') + (rechts ? '' : 'r');
  const m = -TIEFE / 2;
  F.box(0, FUSS, m, 2 * r, 8.04 - FUSS, TIEFE, balken, { skip: seiten });
  F.box(0, 8.04, m + 0.05, 2 * r, 0.36, TIEFE + 0.1, balken, { skip: seiten });
  F.box(0, 8.4, m + VOR / 2, 2 * r, GIEBEL - 8.4, TIEFE + VOR, balken, { skip: seiten.replace('b', ''), bottom: true });
  F.box(0, FUSS, 0.05, 2 * r - 0.01, 0.26, 0.12, balken, { skip: 'k', bottom: true });
  // die Köpfe der Deckenbalken, dazwischen flache Felder, darüber die Schwelle
  F.box(0, 8.38, VOR + 0.02, 2 * r - 0.01, 0.12, 0.12, balken, { skip: 'k', bottom: true });
  const n = 8;
  const w = (2 * r) / n;
  for (let i = 0; i <= n; i++) if (!lod || i % 2 === 0) F.box(Math.max(-r + 0.09, Math.min(r - 0.09, -r + i * w)), 8.06, 0.14, 0.18, 0.33, 0.16, balken, { skip: 'k', bottom: true });
  b.at(0, 0, 0.1, 0, () => { for (let i = 0; i < n; i++) kasten(b, -r + i * w + 0.13, -r + (i + 1) * w - 0.13, 8.1, 8.35, farbe); });
  // der Giebel
  const H = first - GIEBEL;
  const R = r * 1.08;
  F.extrude([[-r, GIEBEL], [r, GIEBEL], [r, GIEBEL + H * (1 - r / R) - 0.02], [0, first - 0.02], [-r, GIEBEL + H * (1 - r / R) - 0.02]], -TIEFE, VOR, balken, { caps: 'fb', sides: false });
  // an der freien Seite reicht auch die Seitenwand bis unter das Dach
  for (const s of [links ? -1 : 0, rechts ? 1 : 0]) if (s) b.at(s * r, 0, (VOR - TIEFE) / 2, (s * Math.PI) / 2, () => F.rect(0, GIEBEL - 0.02, 0, TIEFE + VOR, H * (1 - r / R), balken));
  F.box(0, GIEBEL - 0.34, VOR + 0.03, 2 * r - 0.01, 0.2, 0.1, balken, { skip: 'k', bottom: true });
  b.at(0, 0, VOR, 0, () => {
    for (const s of [-1, 1]) felder(b, GIEBELFELD[o.giebel], ([p, q]) => [(s * p * r) / 100, GIEBEL + (q * H) / 100], farbe);
    if (o.giebel === 'gitter') for (const s of [-1, 1]) gitter(b, s > 0 ? 0.08 : -1.06, s > 0 ? 1.06 : -0.08, GIEBEL + 0.04, GIEBEL + 0.22 * H, farbe);
    const y = GIEBEL + (o.giebel === 'gitter' ? 0.262 : 0.235) * H;
    licht(b, 0, y + 0.1, 0.76, 0.78, { rahmen, rand: 0.18, quer: 0 });
  });
  // das Dach steht vorn über, an der freien Seite auch über die Traufe
  const aus = 0.42;
  const kante = frei => { const x = frei ? R + 0.3 : r; return [x, first - (H * x) / R]; };
  const [[xl, yl], [xr, yr]] = [kante(links), kante(rechts)];
  const zv = VOR + aus;
  b.dach(() => {
    F.quad([-xl, yl + 0.16, -TIEFE - 0.2], [-xl, yl + 0.16, zv], [0, first + 0.16, zv], [0, first + 0.16, -TIEFE - 0.2], FARBE.dach);
    F.quad([xr, yr + 0.16, zv], [xr, yr + 0.16, -TIEFE - 0.2], [0, first + 0.16, -TIEFE - 0.2], [0, first + 0.16, zv], FARBE.dach);
  });
  for (const [x, y] of [[-xl, yl], [xr, yr]]) brett(b, [[x, y + 0.13], [0, first + 0.13]], 0.34, zv - 0.09, zv + 0.03, o.verge);
  // die Untersicht neben und vor der Wand, an der freien Traufe die Rinne
  const u = r - 0.02;
  const yu = first - (H * u) / R;
  if (links) F.quad([-xl, yl, zv - 0.09], [-xl, yl, -TIEFE - 0.2], [-u, yu, -TIEFE - 0.2], [-u, yu, zv - 0.09], FARBE.tief);
  if (rechts) F.quad([xr, yr, -TIEFE - 0.2], [xr, yr, zv - 0.09], [u, yu, zv - 0.09], [u, yu, -TIEFE - 0.2], FARBE.tief);
  for (const [x, y] of [...(links ? [[-xl - 0.02, yl]] : []), ...(rechts ? [[xr + 0.02, yr]] : [])]) F.box(x, y - 0.02, (zv - 0.1 - TIEFE - 0.2) / 2, 0.16, 0.17, zv - 0.1 + TIEFE + 0.2, FARBE.saeule, { bottom: true });
  F.quad([-xl, yl, zv - 0.09], [-xl, yl, VOR - 0.3], [0, first, VOR - 0.3], [0, first, zv - 0.09], FARBE.tief);
  F.quad([xr, yr, VOR - 0.3], [xr, yr, zv - 0.09], [0, first, zv - 0.09], [0, first, VOR - 0.3], FARBE.tief);
}
/** Fachwerk an der freien Seite eines Hauses: Felder in drei Reihen, je Stockwerk zwei Fenster wie vorn. o: { farbe, balken, rahmen, quer } */
function seitenfelder(b, { farbe, balken, rahmen, quer }) {
  for (const [i, h] of STOCK.entries()) {
    const reihen = i ? [[0, 0.32], [0.39, 0.72], [0.79, 1]] : [[0, 0.32], [0.39, 0.74], [0.81, 1]];
    for (const x of [-4.55, -3.25, -1.95, -0.65, 0.65, 1.95, 3.25, 4.55]) for (const [k, [p, q]] of reihen.entries()) {
      if (k && Math.abs(x) === 1.95) continue; // hier sitzt ein Fenster
      kasten(b, x - 0.53, x + 0.53, h + p * HOCH[i], h + q * HOCH[i], farbe);
    }
    for (const s of [-1, 1]) {
      licht(b, s * 1.95, h + 1.22, 0.84, 1.42, { rahmen, rand: 0.14, quer });
      b.at(0, 0, 0.028, 0, () => strebe(b, s * 4.96, h, s * 4.2, h + HOCH[i], balken, 0.17));
    }
  }
}
/** Regenrohr zwischen zwei Häusern. */
const rohr = (b, x, farbe) => { b.F.rod([x, FUSS + 0.2, 0.17], [x, 8.1, 0.17], 0.07, farbe, { seg: b.lod ? 4 : 6 }); b.F.rod([x, 8.05, 0.17], [x, 8.6, VOR + 0.13], 0.07, farbe, { seg: b.lod ? 4 : 6 }); b.F.rod([x, 8.55, VOR + 0.13], [x, 12, VOR + 0.13], 0.07, farbe, { seg: b.lod ? 4 : 6, caps: true }); };
/** Die Inschrift des Bauherrn im Feld: von hier aus nur vier helle Zeilen. */
const inschrift = (b, x, y) => { if (!b.lod) for (const [i, w] of [0.52, 0.66, 0.42, 0.28].entries()) b.F.rect(x, y - i * 0.16, 0.042, w, 0.06, FARBE.rand); };

// ---- Nummer 16, grün mit weinrotem Holz -----------------------------------------------------------------------------------------------------
const H16 = { mitte: 5.35, r: 3.35 };
function haus16(b) {
  const { F, G, lod } = b;
  const { gruen, weinrot, grau, violett, rot, tuer, glas, holz, tief, hell } = FARBE;
  const { r } = H16;
  fachwerkhaus(b, { r, first: 16.65, balken: weinrot, farbe: gruen, rahmen: grau, verge: grau, giebel: 'gitter', links: true });
  // erstes Stockwerk
  const zeile = (p, q) => [STOCK[0] + p * HOCH[0], STOCK[0] + q * HOCH[0]];
  for (const s of [-1, 1]) licht(b, s * 0.86, STOCK[0] + 1.1, 0.92, 1.72, { rahmen: grau, rand: 0.16 });
  for (const [p, q] of [[0, 0.3], [0.37, 0.64], [0.7, 0.98]]) {
    const [y0, y1] = zeile(p, q);
    kasten(b, -0.17, 0.17, y0, y1, gruen);
    if (p) paar(b, 1.6, 1.94, y0, y1, gruen);
  }
  const [u0, u1] = zeile(0, 0.29);
  for (const [x0, x1] of [[0.33, 0.76], [0.95, 1.38], [1.58, 1.92]]) paar(b, x0, x1, u0, u1, gruen);
  ecken(b, 'unten', 0, 2.06, 3.24, gruen);
  inschrift(b, 2.4, STOCK[0] + 0.86);
  // zweites Stockwerk
  b.at(0, 0, VOR, 0, () => {
    doppelt(b, STOCK[1] + 1.02, grau, 0);
    paar(b, 0.1, 1.1, STOCK[1], STOCK[1] + 0.9, gruen);
    ecken(b, 'kreuz', 1, 1.29, 3.24, gruen);
  });
  // unten der alte Laden in Grauviolett, zu ihm und zur nächsten Tür führen Stufen hinauf
  const y0 = 1.1;
  F.rect(0, 0, 0, 2 * r, FUSS, violett);
  F.box(-0.96, 4.12, 0.16, 4.7, 0.36, 0.44, violett, { skip: 'k', bottom: true });
  F.box(-0.96, 4.4, 0.2, 4.86, 0.1, 0.6, violett, { skip: 'k', bottom: true });
  F.box(-1.5, y0 - 0.02, 0.1, 3.66, 0.78, 0.3, rot, { skip: 'kb' });
  F.box(-1.06, y0 + 0.76, 0.06, 2.6, 2.2, 0.16, holz, { skip: 'k', bottom: true });
  for (const x of [-1.7, -0.42]) G.rect(x, y0 + 0.84, 0.152, 1.2, 2.02, glas, { licht: true });
  for (const [y, h] of [[y0 + 0.95, 0.86], [y0 + 1.95, 0.84]]) { F.rect(-2.84, y, 0.014, 0.66, h, rot); if (!lod) F.rect(-2.84, y + 0.06, 0.028, 0.54, h - 0.12, violett); }
  const kleineTuer = (x, w, h) => { F.rect(x, y0, 0.014, w + 0.16, h + 0.66, tief); F.rect(x, y0, 0.03, w, h, tuer); G.rect(x, y0 + h + 0.12, 0.03, w - 0.06, 0.42, glas, { licht: true }); };
  kleineTuer(1.06, 1.06, 2.5);
  kleineTuer(2.62, 1.04, 2.36);
  G.rect(2.62, y0 + 1.25, 0.044, 0.72, 0.94, glas, { licht: true });
  if (!lod) {
    flach(b, [[-0.34, 0], [0, -0.4], [0.34, 0], [0, 0.4]], 2.62, y0 + 0.58, 0.046, violett);
    for (const s of [-1, 1]) F.rect(1.06 + s * 0.25, y0 + 0.16, 0.044, 0.36, 0.98, violett);
    for (const s of [-1, 1]) F.rect(1.06 + s * 0.25, y0 + 0.2, 0.056, 0.3, 0.9, tuer);
    F.rect(2.62, y0 + 1.68, 0.058, 0.72, 0.05, tuer);
    F.rect(2.62, y0 + 1.25, 0.058, 0.05, 0.94, tuer);
    F.box(-1.5, 4.18, 0.4, 0.3, 0.22, 0.03, rot, { skip: 'k', bottom: true });
    F.rect(-1.5, 4.22, 0.43, 0.16, 0.14, hell);
  }
  b.at(-r, 0, -TIEFE / 2, -Math.PI / 2, () => { F.rect(0, 0, 0, TIEFE, FUSS, violett); seitenfelder(b, { farbe: gruen, balken: weinrot, rahmen: grau, quer: 0 }); });
}

// ---- Nummer 17, lachsfarben mit dunklem Holz ---------------------------------------------------------------------------------------------------
const H17 = { mitte: 12.2, r: 3.5 };
function haus17(b) {
  const { F, G, lod } = b;
  const { lachs, braun, salbei, putz, rot, tuer, laden, keller, glas, band, eisen, stufe } = FARBE;
  const { r } = H17;
  fachwerkhaus(b, { r, first: 16.75, balken: braun, farbe: lachs, rahmen: salbei, verge: FARBE.verwittert, giebel: 'gitter' });
  for (const s of [-1, 1]) licht(b, s * 1.29, STOCK[0] + 1.1, 1.16, 1.68, { rahmen: salbei, rand: 0.17 });
  for (const [p, q] of [[0, 0.33], [0.38, 0.66], [0.71, 0.98]]) kasten(b, -0.42, 0.42, STOCK[0] + p * HOCH[0], STOCK[0] + q * HOCH[0], lachs);
  for (const [x0, x1] of [[0.6, 1.16], [1.4, 1.92]]) paar(b, x0, x1, STOCK[0], STOCK[0] + 0.86, lachs);
  ecken(b, 'unten', 0, 2.08, 3.38, lachs);
  inschrift(b, 0, STOCK[0] + 0.68);
  b.at(0, 0, VOR, 0, () => {
    doppelt(b, STOCK[1] + 1.02, salbei, 2);
    paar(b, 0.1, 1.06, STOCK[1], STOCK[1] + 0.9, lachs);
    ecken(b, 'schraeg', 1, 1.31, 3.38, lachs);
  });
  // unten verputzt: die grüne Tür, zwei Fenster mit Läden und das Tor zum Keller
  F.rect(0, 0, 0, 2 * r, FUSS, putz);
  F.box(0, FUSS - 0.28, 0.05, 2 * r - 0.01, 0.27, 0.16, band, { skip: 'k', bottom: true });
  const y0 = 1.1;
  F.rect(-2.86, y0, 0.014, 1.2, 3, FARBE.tief);
  F.rect(-2.86, y0, 0.03, 1.06, 2.5, tuer);
  for (const s of [-1, 1]) G.rect(-2.86 + s * 0.24, y0 + 1.42, 0.044, 0.36, 0.86, glas, { licht: true });
  for (const x of [-0.96, 1.02]) {
    licht(b, x, 2.5, 1.22, 1.5, { rahmen: putz, rand: 0, quer: 1 });
    for (const s of [-1, 1]) F.box(x + s * 0.94, 2.44, 0.05, 0.6, 1.62, 0.08, laden, { skip: 'k', bottom: true });
  }
  F.box(1.2, 0, 0.04, 2.3, 2.1, 0.12, rot, { skip: 'kb' });
  F.box(1.2, 2.1, 0.1, 2.5, 0.16, 0.34, band, { skip: 'k', bottom: true });
  F.rect(1.2, 0.04, 0.112, 1.84, 1.86, keller);
  // das Tor aus schrägen Brettern
  if (!lod) b.at(0, 0, 0.1, 0, () => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) strebe(b, 1.2 + s * 0.04, 0.18 + i * 0.27, 1.2 + s * 0.88, 0.42 + i * 0.27, tuer, 0.04); });
  if (!lod) F.rect(1.2, 0.04, 0.136, 0.05, 1.86, tuer);
  // das Ende der Stufen mit seinem Geländer
  const x = -1.9;
  F.box(x + 0.16, 0, 0.72, 0.3, 1.02, 1.3, rot, { skip: 'kb' });
  if (!lod) {
    F.rod([x + 0.16, 2.02, 0.2], [x + 0.16, 1.5, 1.3], 0.03, eisen, { seg: 5, caps: true });
    for (const [y, z] of [[1.98, 0.24], [1.76, 0.72], [1.54, 1.22]]) F.rod([x + 0.16, 1, z], [x + 0.16, y, z], 0.022, eisen, { seg: 4 });
  }
  F.rect(-2.86, y0 - 0.02, 0.05, 1.3, 0.06, stufe);
}

// ---- Nummer 18, ocker mit weinrotem Holz, an der Ecke ----------------------------------------------------------------------------------------------
const H18 = { mitte: 19.25, r: 3.55 };
function haus18(b) {
  const { F, G, lod } = b;
  const { oliv, weinrot, blass, putz, mauer, band, glas, tief, fenster: dunkel, fliese, stufe, eisen, hell } = FARBE;
  const { r } = H18;
  fachwerkhaus(b, { r, first: 16.95, balken: weinrot, farbe: oliv, rahmen: blass, verge: FARBE.verwittert, giebel: 'streben', rechts: true });
  const zeile = [[0, 0.34], [0.41, 0.76], [0.83, 0.95]];
  for (const s of [-1, 1]) licht(b, s * 1.31, STOCK[0] + 1.08, 1.14, 1.7, { rahmen: blass, rand: 0.17, quer: 1 });
  for (const [p, q] of zeile) paar(b, 0.05, 0.38, STOCK[0] + p * HOCH[0], STOCK[0] + q * HOCH[0], oliv);
  paar(b, 0.62, 1.94, STOCK[0], STOCK[0] + 0.84, oliv);
  ecken(b, 'unten', 0, 2.08, 3.36, oliv);
  inschrift(b, -1.28, STOCK[0] + 0.62);
  b.at(0, 0, VOR, 0, () => {
    doppelt(b, STOCK[1] + 1.02, blass, 1);
    for (const s of [-1, 1]) gitter(b, s > 0 ? 0.1 : -0.98, s > 0 ? 0.98 : -0.1, STOCK[1], STOCK[1] + 0.9, oliv);
    ecken(b, 'kreuz', 1, 1.31, 3.36, oliv);
  });
  // unten die Wirtschaft: über eine Treppe zur Tür, daneben drei dunkle Fenster, darunter der kleine Laden
  F.rect(0, 0, 0, 2 * r, FUSS, putz);
  F.box(0, FUSS - 0.28, 0.05, 2 * r - 0.01, 0.27, 0.16, band, { skip: 'k', bottom: true });
  const y0 = 1.3;
  F.rect(-2.7, y0, 0.014, 1.4, 2.6, hell);
  F.rect(-2.7, y0, 0.03, 1.2, 2.5, dunkel);
  for (const s of [-1, 1]) G.rect(-2.7 + s * 0.28, y0 + 0.9, 0.044, 0.4, 1.36, glas, { licht: true });
  const wirtsfenster = x => {
    F.rect(x, 2.62, 0.014, 1.36, 1.5, hell);
    F.rect(x, 2.62, 0.03, 1.2, 1.4, dunkel);
    for (const s of [-1, 1]) for (const [y, h] of lod ? [[2.7, 1.24]] : [[2.7, 0.7], [3.46, 0.48]]) G.rect(x + s * 0.27, y, 0.044, 0.46, h, glas, { licht: true });
  };
  for (const x of [-0.75, 0.85, 2.45]) wirtsfenster(x);
  // die Treppe: eine rote Mauer, oben der Absatz, nach rechts die Stufen
  F.box(-2.44, 0, 0.75, 2.1, y0 - 0.14, 1.5, mauer, { skip: 'kb' });
  F.box(-2.44, y0 - 0.14, 0.77, 2.2, 0.14, 1.54, band, { skip: 'k', bottom: true });
  const n = lod ? 3 : 6;
  for (let i = 0; i < n; i++) { const w = (1.75 / n) * (n - i); F.box(-1.39 + w / 2, (y0 / (n + 1)) * i, 0.7, w, y0 / (n + 1), 1.36, stufe, { skip: 'kbl' }); }
  if (!lod) {
    F.rod([-3.46, y0 + 0.92, 1.42], [-1.36, y0 + 0.92, 1.42], 0.03, eisen, { seg: 5, caps: true });
    F.rod([-1.36, y0 + 0.92, 1.42], [0.34, 0.98, 1.42], 0.03, eisen, { seg: 5, caps: true });
    for (let i = 0; i < 8; i++) F.rod([-3.44 + i * 0.297, y0, 1.42], [-3.44 + i * 0.297, y0 + 0.92, 1.42], 0.02, eisen, { seg: 4 });
    for (const [x, u, o] of [[-0.8, 0.92, 1.8], [-0.24, 0.55, 1.4], [0.3, 0.1, 1.02]]) F.rod([x, u, 1.36], [x, o, 1.42], 0.02, eisen, { seg: 4 });
  }
  // der Laden steht vor und ragt um die Ecke, seine Pfeiler sind braun gekachelt
  F.box(2.14, 0, 0.4, 3.1, 2.24, 0.8, fliese, { skip: 'kb' });
  F.box(2.14, 2.24, 0.44, 3.36, 0.18, 1, band, { skip: 'k', bottom: true });
  F.rect(1.86, 0.52, 0.814, 2.24, 1.66, FARBE.holz);
  G.rect(1.86, 0.6, 0.828, 2.1, 1.5, glas, { licht: true });
  if (!lod) {
    F.rect(1.86, 0.6, 0.842, 0.06, 1.5, FARBE.holz);
    F.rect(1.86, 1.62, 0.842, 2.1, 0.05, FARBE.holz);
    for (let i = 0; i < 6; i++) F.rect(3.36, 0.2 + i * 0.34, 0.814, 0.6, 0.025, dunkel);
  }
  // das Schild der Wirtschaft: ein weißer Regenschirm auf Dunkel, an seinem eisernen Arm
  b.at(r - 0.4, 0, 0, Math.PI / 2, () => {
    F.box(-0.75, 7, -0.02, 1.3, 0.05, 0.05, eisen, { bottom: true });
    F.extrude(circle(0.42, lod ? 8 : 14).map(([p, q]) => [p - 0.94, 6.34 + q * 1.1]), -0.04, 0.04, tief);
    for (const x of [-1.16, -0.72]) F.box(x, 6.6, -0.02, 0.03, 0.42, 0.03, eisen, { skip: 'tb' });
    if (lod) return;
    F.extrude(outward([[-0.5, 6.95], [-0.42, 6.95], [-0.05, 6.3], [-0.1, 6.24]]), -0.03, 0.03, eisen);
    for (const s of [-1, 1]) b.at(-0.94, 6.34, 0, s > 0 ? 0 : Math.PI, () => { F.extrude(flachbogen(0, 0.56, 0, 0.26, 0.26, 6), 0.04, 0.052, hell, FLACH); F.rect(0, -0.28, 0.052, 0.035, 0.3, hell); });
  });
  // rechts um die Ecke geht das Fachwerk weiter, unten stehen dieselben dunklen Fenster
  b.at(r, 0, -TIEFE / 2, Math.PI / 2, () => {
    F.rect(0, 0, 0, TIEFE, FUSS, putz);
    F.box(0, FUSS - 0.28, 0.05, TIEFE - 0.02, 0.27, 0.16, band, { skip: 'k', bottom: true });
    for (const x of [-2.6, 0, 2.6]) wirtsfenster(x);
    seitenfelder(b, { farbe: oliv, balken: weinrot, rahmen: blass, quer: 1 });
  });
  // die gedrehte Säule an der Ecke
  const dreh = lod ? 1 : 12;
  for (const [y, h, z] of [[STOCK[0], 2.9, 0.02], [STOCK[1], 2.7, VOR]]) loft(F, Array.from({ length: dreh + 1 }, (_, i) => [ngon(4, 0.15, (i * Math.PI) / 7).map(([p, q]) => [r + p, z + q]), y + (h * i) / dreh]), blass, { bottom: true });
}

export const marktBensheim = quader(bauwerk(46.7, 18.2, 39.9, b => {
  const { F, lod } = b;
  b.at(KIRCHE, 0, 0, 0, () => {
    terrasse(b);
    for (const s of [-1, 1]) b.at(s * TX, 0, TZ, 0, () => turm(b, s));
    mitte(b);
    schiff(b);
  });
  b.at(H16.mitte, 0, 0, 0, () => haus16(b));
  b.at(H17.mitte, 0, 0, 0, () => haus17(b));
  b.at(H18.mitte, 0, 0, 0, () => haus18(b));
  rohr(b, H16.mitte + H16.r, FARBE.weinrot);
  rohr(b, H17.mitte + H17.r, FARBE.saeule);
  // die Stufen vor Nummer 16 und vor der Tür von Nummer 17
  const [x0, x1] = [H16.mitte - H16.r, H17.mitte - 1.9];
  const n = lod ? 2 : 4;
  for (let i = 0; i < n; i++) { const t = 0.25 + (1.05 / n) * (n - i); F.box((x0 + x1) / 2, (1.08 / n) * i, t / 2, x1 - x0, 1.08 / n, t, FARBE.stufe, { skip: 'kb' }); }
}), FARBE.stein, FARBE.turm, FARBE.mauer);

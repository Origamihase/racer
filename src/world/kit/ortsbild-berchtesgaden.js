// Berchtesgaden, der Marktplatz, wie man ihn hinter dem Marktbrunnen sieht: das Hirschenhaus mit seiner bemalten Front und dem runden
// Eckturm, rechts daneben das grüne Haus mit der dunklen Laube und das fliederfarbene mit dem türkisen Balkon.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Häuser stehen bei z = 0. Der Platz ist im Spiel eben.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { fenster } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const FARBE = {
  creme: mix(FASSADE.creme, STEIN.kalk, 0.3), gelb: mix(FASSADE.creme, LACK.sonne, 0.22), weiss: mix(FASSADE.weiss, FASSADE.creme, 0.35), taupe: mix(FASSADE.muschel, HOLZ.laerche, 0.28),
  gruen: mix(FASSADE.kiesel, DECKE.gras, 0.46), hellgruen: mix(FASSADE.kiesel, DECKE.gras, 0.16), flieder: mix(mix(LACK.kornblume, LACK.rosa, 0.3), FASSADE.frost, 0.2), hellflieder: mix(FASSADE.nebel, FASSADE.weiss, 0.5), minze: mix(FASSADE.frost, DECKE.kupfer, 0.5), tuerkis: mix(mix(LACK.see, DECKE.kupfer, 0.4), FASSADE.frost, 0.32),
  dach: mix(DECKE.schindel, P.ink, 0.5), balken: mix(HOLZ.teer, P.ink, 0.58), laube: mix(HOLZ.teer, P.ink, 0.4), brett: mix(HOLZ.teer, HOLZ.eiche, 0.4), turmdach: mix(DECKE.schiefer, P.ink, 0.2),
  sockel: mix(STEIN.bruch, STEIN.rotsand, 0.35), rotstein: mix(STEIN.rotsand, HOLZ.laerche, 0.25), quader: mix(STEIN.tuff, STEIN.granit, 0.4), nagelfluh: mix(STEIN.bruch, STEIN.gelbsand, 0.35),
  malbraun: mix(HOLZ.eiche, HOLZ.teer, 0.35), schaft: mix(HOLZ.honig, LACK.weinrot, 0.45), maldunkel: mix(HOLZ.teer, P.ink, 0.2), malgold: mix(HOLZ.honig, HOLZ.eiche, 0.35), mallicht: mix(STEIN.gelbsand, LACK.sonne, 0.25), malrot: mix(LACK.weinrot, HOLZ.dunkel, 0.35), malgrau: mix(STEIN.kalk, STEIN.bruch, 0.35),
  berg: mix(LACK.taube, FASSADE.zink, 0.4), putzrosa: mix(STEIN.kalk, STEIN.tufflicht, 0.4), schnitz: mix(FASSADE.zink, HOLZ.grau, 0.4), purpur: mix(LACK.weinrot, LACK.kornblume, 0.28), haut: mix(STEIN.tufflicht, HOLZ.honig, 0.38), tief: mix(P.glassDark, P.ink, 0.35), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4), holz: mix(HOLZ.dunkel, P.ink, 0.3), olive: mix(LACK.oliv, HOLZ.eiche, 0.4),
};
const FLACH = { caps: 'f', sides: false };
const RUND = 0.7; // Nachbarflächen des Turms weich schattiert, so wirkt er rund

// ---- Der Grundriss: wo jedes Haus beginnt und endet -----------------------------------------------------------------------------
const [WEST, H0, H1, G1, L1] = [-18.6, -13.6, -1.2, 9.3, 19];
const TIEF = 13.3;
const TURM = { x: -16.4, z: -1.3, r: 3.2 };
/** Die Dächer: First bei x = m, unten an der Wand gemessen, k = Steigung, von xl bis xr, vorn bis v. */
const HIRSCH = { m: (H0 + H1) / 2, first: 14.4, k: 0.39, xl: H0 - 1.6, xr: H1 + 0.5, v: 1.7 };
const GRUEN = { m: (H1 + G1) / 2, first: 14, k: 0.39, xl: H1 - 0.4, xr: G1 + 0.4, v: 1.55 };
const LILA = { m: (G1 + L1) / 2, first: 13.8, k: 0.39, xl: G1 - 0.45, xr: L1 + 1.3, v: 1.85 };
const unter = (d, x) => d.first - d.k * Math.abs(x - d.m);

/** Flaches Satteldach mit weitem Überstand: oben die Deckung, darunter die Bretter, vorn die Pfetten mit ihren Streben. */
function dach(b, d, tief, pfetten, bretter = FARBE.balken) {
  const { F, lod } = b;
  const winkel = (t0, t1, e) => {
    const p = [[d.xl - e, unter(d, d.xl - e)], [d.m, d.first], [d.xr + e, unter(d, d.xr + e)]];
    return outward([...p.map(([x, y]) => [x, y + t0]), ...p.reverse().map(([x, y]) => [x, y + t1])]);
  };
  F.extrude(winkel(0, 0.13, 0), -tief - 0.5, d.v, bretter, {});
  b.dach(() => F.extrude(winkel(0.11, 0.3, 0.07), -tief - 0.56, d.v + 0.08, FARBE.dach, {}));
  for (const x of pfetten) {
    F.box(x, unter(d, x) - 0.3, d.v / 2 - 0.04, 0.24, 0.34, d.v - 0.08, FARBE.balken, { skip: 'kt', bottom: true });
    if (!lod) F.rod([x, unter(d, x) - 1.25, 0.04], [x, unter(d, x) - 0.26, d.v * 0.62], 0.08, FARBE.balken, { seg: 4 });
  }
}
/** Die Wände unter einem solchen Dach: hinten, links und rechts. */
function rumpf(b, d, x0, x1, wand) {
  const { F } = b;
  const giebel = [[x0, 0], [x1, 0], [x1, unter(d, x1)], [d.m, d.first], [x0, unter(d, x0)]];
  F.poly(giebel.map(([x, y]) => [x, y, -TIEF]).reverse(), wand);
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, unter(d, x) + 0.02, wand));
}
/** Das Giebelfeld in der Wandebene z, von y = u bis unter das Dach. */
const giebelfeld = (b, d, x0, x1, u, farbe, z = 0) => b.F.poly([[x0, u], [x1, u], [x1, unter(d, x1) + 0.02], [d.m, d.first + 0.02], [x0, unter(d, x0) + 0.02]].map(([x, y]) => [x, y, z]), farbe);
/** Eine flache Form auf der Wand: Punkte um (x, y), Schicht 1, 2, 3 … liegt jeweils etwas weiter vorn. */
const bild = (b, x, y, punkte, schicht, farbe) => b.F.extrude(outward(punkte.map(([px, py]) => [x + px, y + py])), 0, 0.006 + schicht * 0.013, farbe, FLACH);
const kasten = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
const beidseits = halb => [...halb, ...halb.filter(([x]) => x > 0).reverse().map(([x, y]) => [-x, y])];

// ---- Das Hirschenhaus: die bemalte Front ------------------------------------------------------------------------------------------
/** Umriss eines gemalten Fensterrahmens um die Fenstermitte: oben eine Krone, unten ein Gehänge, an den Ecken Voluten. */
const RAHMEN = beidseits([[0, 1.45], [0.2, 1.28], [0.36, 1.12], [0.66, 1.12], [0.92, 1.22], [1.02, 1.02], [0.84, 0.8], [0.92, 0.4], [0.82, 0], [0.92, -0.42], [0.84, -0.72], [1.02, -0.98], [0.86, -1.14], [0.56, -1.08], [0.38, -1.26], [0.18, -1.32], [0, -1.5]]);
const RAHMEN_FERN = beidseits([[0, 1.42], [0.36, 1.12], [0.96, 1.15], [0.84, 0], [0.98, -1.05], [0.4, -1.2], [0, -1.48]]);

function malfenster(b, x, y) {
  const { lod } = b;
  const { malgold, maldunkel, mallicht, malrot } = FARBE;
  bild(b, x, y + 0.65, lod ? RAHMEN_FERN : RAHMEN, 1, malgold);
  bild(b, x, y - 0.24, kasten(1.42, 1.78), 2, malrot);
  bild(b, x, y - 0.14, kasten(1.22, 1.56), 3, maldunkel);
  if (!lod) {
    for (const s of [-1, 1]) {
      for (const [px, py] of [[0.86, 1.72], [0.86, -0.4], [0.78, 0.66]]) bild(b, x + s * px, y + py, circle(0.09, 6), 2, mallicht);
      bild(b, x + s * 0.42, y - 0.5, circle(0.08, 6), 2, mallicht);
      bild(b, x + s * 0.3, y + 1.78, circle(0.08, 6), 2, mallicht);
    }
    bild(b, x, y + 1.9, circle(0.12, 7), 2, mallicht);
    bild(b, x, y - 0.62, circle(0.1, 7), 2, mallicht);
  }
  b.at(0, 0, 0.05, 0, () => fenster(b, x, y, 0.98, 1.3, { holz: FARBE.olive }));
}
/** Der König links: Krone, weiter Mantel über dem purpurnen Gewand. Er steht auf einem gemalten Sockel. */
function koenig(b, x, y) {
  const { creme, purpur, mallicht, haut, malgold, weiss } = FARBE;
  bild(b, x, y, [[-0.52, 0], [0.4, 0], [0.42, 0.7], [0.2, 1.4], [-0.3, 1.4]], 1, purpur);
  bild(b, x, y, [[-0.12, 0.06], [0.12, 0.06], [0.2, 0.9], [-0.18, 0.9]], 2, creme);
  bild(b, x, y, [[-0.5, 0.85], [-0.1, 0.72], [0.18, 1], [0.44, 0.5], [0.62, 0.62], [0.6, 1.4], [0.3, 1.86], [-0.22, 1.86], [-0.44, 1.5]], 3, mallicht);
  bild(b, x + 0.04, y + 2, circle(0.17, 8), 4, haut);
  bild(b, x + 0.04, y + 1.72, [[-0.14, 0.22], [0.14, 0.22], [0, 0]], 5, weiss);
  bild(b, x + 0.04, y + 2.1, [[-0.18, 0], [0.18, 0], [0.24, 0.24], [0.1, 0.13], [0, 0.28], [-0.1, 0.13], [-0.24, 0.24]], 5, malgold);
}
/** Der Edelmann rechts: goldenes Wams, weite Hose, breiter Hut. */
function edelmann(b, x, y) {
  const { malgold, mallicht, haut, olive, tuerkis, maldunkel } = FARBE;
  for (const [px, neig] of [[-0.26, -0.08], [0.26, 0.1]]) {
    bild(b, x + px, y, [[neig - 0.09, 0.08], [neig + 0.09, 0.08], [0.11, 0.62], [-0.11, 0.62]], 1, tuerkis);
    bild(b, x + px + neig, y, [[-0.12, 0], [0.16, 0], [0.1, 0.12], [-0.1, 0.12]], 2, maldunkel);
  }
  bild(b, x, y, [[-0.44, 0.52], [-0.04, 0.5], [0, 0.66], [0.06, 0.5], [0.44, 0.54], [0.36, 1], [-0.36, 1]], 2, olive);
  bild(b, x, y, [[-0.4, 0.86], [0.56, 0.7], [0.62, 1.4], [0.3, 1.82], [-0.24, 1.82], [-0.5, 1.5], [-0.72, 1.72], [-0.8, 1.6], [-0.52, 1.24]], 3, mallicht);
  bild(b, x, y, [[-0.08, 0.92], [0.1, 0.92], [0.1, 1.74], [-0.08, 1.74]], 4, malgold);
  bild(b, x, y + 1.98, circle(0.17, 8), 4, haut);
  bild(b, x, y + 2.06, [[-0.36, 0], [0.38, 0.04], [0.2, 0.12], [0.16, 0.28], [-0.14, 0.28], [-0.18, 0.12]], 5, malgold);
}
/** Eine gemalte Nische im Giebel mit einer kleinen Figur darin; ohne Gewand sieht man hinaus auf Burg und Berge. */
function nische(b, x, y, gewand, mantel) {
  const { lod } = b;
  bild(b, x, y, arch(0, 0.84, 0, 1.6, lod ? 4 : 8), 1, FARBE.putzrosa);
  if (!gewand) {
    bild(b, x, y, [[-0.42, 0.5], [0.42, 0.5], [0.42, 0.95], [0.2, 1.25], [0.05, 1.06], [-0.14, 1.36], [-0.42, 0.9]], 2, FARBE.berg);
    bild(b, x, y, [[-0.42, 0], [0.42, 0], [0.42, 0.62], [0.1, 0.5], [-0.12, 0.74], [-0.42, 0.6]], 3, FARBE.olive);
    if (!lod) bild(b, x - 0.14, y + 0.72, [[-0.12, 0], [0.12, 0], [0.12, 0.12], [0, 0.22], [-0.12, 0.12]], 4, FARBE.mallicht);
    return;
  }
  bild(b, x, y, [[-0.24, 0.1], [0.24, 0.1], [0.2, 1.1], [0.12, 1.36], [-0.12, 1.36], [-0.2, 1.1]], 2, gewand);
  if (lod) return;
  bild(b, x, y, [[-0.26, 0.5], [0.02, 0.4], [0.14, 1.3], [-0.12, 1.34], [-0.24, 1.1]], 3, mantel);
  bild(b, x, y + 1.46, circle(0.11, 7), 3, FARBE.haut);
}

function hirschenhaus(b) {
  const { F, G, lod } = b;
  const { creme, taupe, malbraun, schaft, maldunkel, malgold, mallicht, malrot, malgrau, nagelfluh, tief, holz, glas, purpur, olive, weiss } = FARBE;
  rumpf(b, HIRSCH, H0, H1, taupe);
  dach(b, HIRSCH, TIEF, [H0 - 0.5, -10.9, HIRSCH.m, -3.9, H1 - 0.15]);
  b.at(HIRSCH.m, 0, 0, 0, () => {
    const r = (H1 - H0) / 2;
    F.rect(0, 0, 0, 2 * r, 4, taupe);
    F.rect(0, 4, 0, 2 * r, 6.4, creme);
    giebelfeld(b, { ...HIRSCH, m: 0 }, -r, r, 10.4, malbraun);
    // unten drei Tore unter runden Bögen aus grobem Stein, dazwischen ein Sockel
    for (const [x0, x1] of [[-4.95, -4.4], [-2.1, -1.75], [0.65, 2.75], [5.05, 5.2]]) F.box((x0 + x1) / 2, 0, 0.02, x1 - x0, 0.42, 0.1, nagelfluh, { skip: 'kb' });
    for (const [x, tor] of [[-3.25, 0], [-0.55, 1], [3.9, 1]]) {
      F.extrude(arch(x, 2.3, 0, 2.95, lod ? 5 : 10), 0, 0.09, nagelfluh, { caps: 'f' });
      F.extrude(arch(x, 1.74, 0.02, 2.65, lod ? 5 : 10), 0.09, 0.1, tor ? holz : tief, FLACH);
      G.extrude(arch(x, 1.5, tor ? 0.2 : 0.42, tor ? 2.34 : 2.1, lod ? 5 : 10), 0.1, 0.112, glas, { ...FLACH, licht: true });
      if (!lod) { F.rect(x, 0.05, 0.125, 0.09, 2.45, holz); F.rect(x, 1.72, 0.13, 1.6, 0.08, holz); }
    }
    // das gemalte Band über dem Erdgeschoss und das Gesims unter dem Giebel
    F.box(0, 3.88, 0.02, 2 * r - 0.02, 0.3, 0.06, malbraun, { skip: 'k', bottom: true });
    F.box(0, 10.34, 0.05, 2 * r - 0.02, 0.17, 0.16, maldunkel, { skip: 'k', bottom: true });
    F.box(0, 10.51, 0.04, 2 * r - 0.02, 0.26, 0.12, malbraun, { skip: 'k' });
    if (!lod) for (let i = 0; i < 16; i++) F.rect(-4.7 + i * 0.627, 3.95, 0.06, 0.4, 0.13, malgold);
    // links und rechts die gemalten Säulen: unten Ranken auf Rot, darüber Rillen, oben ein goldenes Kapitell
    for (const s of [-1, 1]) {
      const x = s * (r - 0.62);
      bild(b, x, 0, kasten(1.18, 10.34), 1, maldunkel);
      bild(b, x, 0.4, kasten(1, 1.5), 2, malbraun);
      bild(b, x, 0.7, kasten(0.68, 0.9), 3, malrot);
      bild(b, x, 1.98, kasten(0.8, 1.85), 2, malrot);
      bild(b, x, 4.2, kasten(0.8, 5.3), 2, schaft);
      bild(b, x, 9.52, [[-0.4, 0], [0.4, 0], [0.54, 0.62], [0.44, 0.8], [-0.44, 0.8], [-0.54, 0.62]], 3, malgold);
      if (lod) continue;
      for (const dx of [-0.26, 0, 0.26]) bild(b, x + dx, 4.4, kasten(0.1, 5), 3, mallicht);
      for (const y of [1.9, 3.8, 4.12]) bild(b, x, y, kasten(0.96, 0.12), 4, mallicht);
      bild(b, x, 2.9, circle(0.24, 10), 3, malgold);
      bild(b, x, 2.9, circle(0.13, 8), 4, mallicht);
      for (const y of [2.32, 3.44]) for (const t of [-1, 1]) bild(b, x + t * 0.18, y, circle(0.11, 6), 3, malgold);
    }
    // die sechs Fenster in ihren gemalten Rahmen, dazwischen König und Edelmann, oben zwei Konsolen
    for (const x of [-3.95, -0.05, 3.9]) for (const y of [4.95, 8.1]) malfenster(b, x, y);
    const maennerfeld = (x, wer) => {
      bild(b, x, 4.2, kasten(1.4, 0.16), 1, malbraun);
      bild(b, x, 4.36, kasten(1.18, 0.5), 1, malgold);
      bild(b, x, 4.86, kasten(1.32, 0.12), 1, malbraun);
      if (!lod) bild(b, x, 4.46, kasten(0.86, 0.28), 2, mallicht);
      wer(b, x, 4.98);
      bild(b, x, 9.5, [[-0.14, 0], [0.14, 0], [0.24, 0.4], [0.36, 0.84], [-0.36, 0.84], [-0.24, 0.4]], 1, malgold);
      if (!lod) bild(b, x, 9.92, circle(0.13, 7), 2, mallicht);
    };
    maennerfeld(-2, koenig);
    maennerfeld(1.98, edelmann);
    // im Giebel vier Nischen mit Figuren, zwei kleine Fenster und in der Mitte die Bogentür mit dem Balkon
    for (const [x, gewand, mantel] of [[-2.5, mallicht, olive], [-1.6], [1.62, weiss, malrot], [2.56, malgrau, purpur]]) nische(b, x, 11.02, gewand, mantel);
    for (const s of [-1, 1]) {
      bild(b, s * 3.95, 11.3, kasten(1.4, 1.06), 1, maldunkel);
      bild(b, s * 3.95, 11.38, kasten(1.24, 0.9), 2, malgold);
      b.at(0, 0, 0.03, 0, () => fenster(b, s * 3.95, 11.5, 1, 0.68, { holz: maldunkel }));
      bild(b, s * (r - 0.66), 10.86, kasten(0.8, 0.6), 1, malgold);
      bild(b, s * (r - 0.66), 10.98, kasten(0.42, 0.36), 2, maldunkel);
    }
    F.extrude(arch(0, 1.9, 10.77, 2.72, lod ? 5 : 10), 0, 0.02, malgold, { caps: 'f' });
    F.extrude(arch(0, 1.46, 10.77, 2.2, lod ? 5 : 10), 0.02, 0.09, malgrau, { caps: 'f' });
    F.extrude(arch(0, 1.12, 10.95, 1.84, lod ? 5 : 10), 0.09, 0.1, weiss, FLACH);
    for (const s of [-1, 1]) G.extrude(outward([[0.05, 11.1], [0.46, 11.1], [0.46, 12.2], [0.32, 12.5], [0.05, 12.66]].map(([px, py]) => [s * px, py])), 0.1, 0.112, glas, { ...FLACH, licht: b.brennt(0, 11) });
    F.box(0, 10.72, 0.5, 2.05, 0.2, 1, maldunkel, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.frust(s * 0.8, 10.3, 0.4, 0.2, 0.3, 0.24, 0.84, 0.42, maldunkel, { skip: 'k', bottom: true });
    for (const h of [10.96, 11.74]) F.box(0, h, 0.93, 2, 0.08, 0.1, malrot, { bottom: true });
    for (const s of [-1, 1]) F.box(s * 0.96, 11.74, 0.46, 0.08, 0.08, 0.9, malrot, { bottom: true });
    for (let i = 0; i < (lod ? 4 : 11); i++) F.box(-0.95 + i * (lod ? 0.633 : 0.19), 11, 0.93, 0.07, 0.78, 0.07, malrot, { skip: 'tb' });
    if (!lod) for (const s of [-1, 1]) for (const z of [0.25, 0.55]) F.box(s * 0.96, 10.9, z, 0.06, 0.86, 0.06, malrot, { skip: 'tb' });
  });
}

// ---- Der runde Eckturm ----------------------------------------------------------------------------------------------------------------
/** Der Hirsch auf der Wetterfahne, im Sprung nach rechts; darunter der Pfeil mit der Kugel. */
function wetterfahne(b, x, y, z) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  F.ball(x, y, z, 0.32, eisen, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.rod([x, y, z], [x, y + 2.3, z], 0.05, eisen, { seg: 4, caps: true });
  F.rod([x - 0.95, y + 0.82, z], [x + 0.75, y + 0.82, z], 0.04, eisen, { seg: 4, caps: true });
  F.ball(x - 0.95, y + 0.82, z, 0.12, eisen, { ws: 6, hs: 4 });
  const st = (p, q, r) => F.rod([x + p[0], y + p[1], z], [x + q[0], y + q[1], z], r, eisen, { seg: 4, caps: true });
  st([0.12, 1.2], [0.72, 1.44], 0.13); // Rumpf
  st([0.68, 1.44], [0.88, 1.78], 0.08); // Hals
  if (lod) return;
  st([0.84, 1.78], [1.08, 1.72], 0.06); // Kopf
  st([0.86, 1.82], [0.7, 2.2], 0.03); // Geweih
  st([0.9, 1.82], [0.98, 2.2], 0.03);
  st([0.16, 1.16], [-0.08, 0.92], 0.045); // Hinterläufe
  st([0.22, 1.16], [0.08, 0.9], 0.045);
  st([0.68, 1.38], [0.98, 1.22], 0.04); // Vorderläufe
  st([0.98, 1.22], [0.86, 1.04], 0.04);
}
function turm(b) {
  const { F, lod } = b;
  const { gelb, quader, rotstein, turmdach, maldunkel, malrot, malgold, mallicht, holz, balken, malgrau } = FARBE;
  const { x: cx, z: cz, r } = TURM;
  const n = lod ? 8 : 16;
  // die Mitte jeder Fläche liegt auf dem Halbmesser; Fenster sitzen bei 22,5°, 67,5° …, die Wappen dazwischen
  const ring = rr => ngon(n, rr / Math.cos(Math.PI / n), lod ? 0 : Math.PI / 16, 0, 0, cx, cz);
  loft(F, [[ring(r + 0.1), 0], [ring(r + 0.06), 2.9]], quader, { top: false, smooth: RUND });
  loft(F, [[ring(r), 2.9], [ring(r), 15.4]], gelb, { top: false, smooth: RUND });
  for (const [y, h, d, farbe] of [[2.86, 0.2, 0.16, rotstein], [6.5, 0.18, 0.1, rotstein], [9.15, 0.26, 0.13, gelb], [9.85, 0.16, 0.08, gelb], [12.55, 0.26, 0.13, gelb]]) loft(F, [[ring(r + d * 0.6), y], [ring(r + d), y + h * 0.45], [ring(r + d), y + h]], farbe, { bottom: true, smooth: RUND });
  const an = (winkel, fn) => b.at(cx, 0, cz, (winkel * Math.PI) / 180, () => b.at(0, 0, r, 0, fn));
  const rahmen = (y, w, h, rand) => F.box(0, y - rand, -0.1, w + 2 * rand, h + 2 * rand, 0.3, rotstein, { skip: 'k', bottom: true });
  for (const winkel of [-112.5, -67.5, -22.5, 22.5]) an(winkel, () => {
    // unten breite Kreuzfenster mit einem Gesims, darüber zwei Reihen in rotem Stein, oben kleine Fenster
    rahmen(3.25, 1.5, 1.95, 0.17);
    F.box(0, 5.36, -0.06, 2.1, 0.16, 0.46, rotstein, { skip: 'k', bottom: true });
    b.at(0, 0, 0.1, 0, () => {
      for (const s of [-1, 1]) for (const [y, h] of [[3.25, 1.15], [4.5, 0.7]]) fenster(b, s * 0.4, y, 0.7, h, { holz: maldunkel, quer: 0 });
      F.rect(0, 3.2, 0.07, 0.12, 2, rotstein);
      F.rect(0, 4.38, 0.075, 1.5, 0.12, rotstein);
      for (const y of [6.85, 10.2]) fenster(b, 0, y, 0.86, 1.5, { holz });
      fenster(b, 0, 13.35, 0.72, 1.05, { holz });
    });
    for (const y of [6.85, 10.2]) rahmen(y, 0.86, 1.5, 0.17);
    F.box(0, 13.23, -0.1, 0.96, 1.29, 0.3, malgrau, { skip: 'k', bottom: true });
  });
  // die gemalten Wappen unter dem Dach; aus der Ferne sitzen sie auf einer Kante des Achtecks und müssen davor liegen
  for (const winkel of [-90, -45, 0, 45]) an(winkel, () => {
    const oval = (w, h, k) => circle(1, k).map(([px, py], i) => [px * w * (i % 4 === 2 ? 1.1 : 1), 13.85 + py * h * (i % 4 === 2 ? 1.1 : 1)]);
    F.extrude(oval(0.56, 0.74, lod ? 8 : 16), lod ? -0.2 : 0, lod ? 0.3 : 0.02, malrot, { caps: 'f' });
    F.extrude(oval(0.36, 0.5, lod ? 6 : 12), 0, lod ? 0.315 : 0.034, malgold, FLACH);
    if (lod) return;
    F.rect(0, 13.45, 0.048, 0.09, 0.8, mallicht);
    F.rect(0, 13.8, 0.052, 0.56, 0.09, mallicht);
  });
  // die Laterne an der Ecke
  if (!lod) an(0, () => { F.rod([0, 5.1, 0], [0, 5.1, 0.72], 0.035, FARBE.eisen, { seg: 4, caps: true }); F.rod([0, 4.7, 0], [0, 5.1, 0.5], 0.025, FARBE.eisen, { seg: 4 }); F.frust(0, 4.42, 0.62, 0.2, 0.2, 0.36, 0.36, 0.46, P.brass, { bottom: true }); F.frust(0, 4.88, 0.62, 0.46, 0.46, 0.1, 0.1, 0.2, FARBE.eisen, { bottom: true }); });
  // das spitze Dach mit dem flachen, weiten Rand
  loft(F, [[ring(r + 0.02), 15.05], [ring(3.84), 15.16], [ring(3.88), 15.34]], balken, { bottom: true, top: false, smooth: RUND });
  b.dach(() => loft(F, [[ring(3.94), 15.3], [ring(3.9), 15.42], [ring(2.85), 16.42], [ring(1.55), 18.3], [ring(0.1), 20.5]], turmdach, { bottom: true, smooth: RUND }));
  wetterfahne(b, cx, 20.75, cz);
}

// ---- Die Seite zur Metzgergasse --------------------------------------------------------------------------------------------------------
/** Balkon über die ganze Breite: Boden auf Kragbalken, davor stehende Bretter und der Handlauf. */
function holzbalkon(b, w, y, vor, farbe, bretter) {
  const { F, lod } = b;
  F.box(0, y - 0.18, vor / 2, w, 0.18, vor, farbe, { skip: 'k', bottom: true });
  F.box(0, y, vor - 0.12, w - 0.04, 0.96, 0.08, farbe, { bottom: true });
  for (const s of [-1, 1]) F.box(s * (w / 2 - 0.06), y, vor / 2, 0.08, 0.96, vor - 0.1, farbe, { bottom: true });
  F.box(0, y + 0.96, vor - 0.1, w + 0.06, 0.12, 0.22, farbe, { bottom: true });
  if (!lod) for (let i = 0, n = Math.round(w / 0.3); i < n; i++) F.box(-w / 2 + ((i + 0.5) * w) / n, y + 0.08, vor - 0.05, 0.17, 0.8, 0.05, bretter, { skip: 'k', bottom: true });
  for (let i = 0; i < 5; i++) F.box((i - 2) * (w / 4.3), y - 0.5, vor * 0.42, 0.2, 0.34, vor * 0.84, farbe, { skip: 'k', bottom: true });
}
function westseite(b) {
  const { F, G, lod } = b;
  const { gelb, weiss, quader, rotstein, holz, tief, glas, laube, brett, sockel } = FARBE;
  const [z0, z1] = [-TIEF - 0.1, -3.3];
  const w = z1 - z0;
  const d = { m: 0, first: 12.5, k: 0.42, xl: -w / 2 - 1, xr: w / 2 + 1, v: 1.6 };
  // im eigenen Maß: x läuft von links nach rechts auf den Turm zu, vorn ist die Gasse
  b.at(WEST, 0, (z0 + z1) / 2, -Math.PI / 2, () => {
    const lang = H0 - WEST;
    F.rect(0, 0, 0, w, 2.95, quader);
    F.rect(0, 2.95, 0, w, 3.45, weiss);
    giebelfeld(b, d, -w / 2, w / 2, 6.4, gelb);
    for (const s of [-1, 1]) b.at((s * w) / 2, 0, -lang / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, lang, unter(d, w / 2) + 0.02, gelb));
    dach(b, d, lang + 1.7, [-w / 2, -2.6, 0, 2.6, w / 2]);
    for (const [y, h, vor] of [[2.86, 0.2, 0.14], [3.68, 0.12, 0.08], [6.32, 0.17, 0.1]]) F.box(0, y, vor / 2, w, h, vor, rotstein, { skip: 'k', bottom: true });
    for (const x of [-3, 0.1, 3.05]) {
      F.extrude(flachbogen(x, 1.95, 0.02, 2.5, 0.75, lod ? 4 : 9), 0, 0.02, tief, FLACH);
      G.extrude(flachbogen(x, 1.6, 0.3, 2.05, 0.6, lod ? 4 : 9), 0.02, 0.034, glas, { ...FLACH, licht: true });
      F.extrude([[x - 1.05, 2.3], [x + 1.05, 2.3], [x + 1.05, 2.42], [x - 1.05, 2.42]], 0.02, 0.9, weiss, { caps: 'f', bottom: true });
      if (!lod) F.rect(x, 0.05, 0.05, 0.09, 2.3, holz);
      for (const y of [3.95, 6.72]) {
        F.box(x, y - 0.16, 0.03, 1.62, 1.8, 0.1, rotstein, { skip: 'k', bottom: true });
        b.at(0, 0, 0.03, 0, () => { for (const s of [-1, 1]) fenster(b, x + s * 0.34, y, 0.56, 1.48, { holz, quer: 1 }); });
      }
    }
    // Ecksteine links und am Turm
    if (lod) F.box(-w / 2 + 0.32, 3.1, 0.02, 0.6, 5, 0.06, sockel, { skip: 'k' });
    else for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const breit = i % 2 ? 0.45 : 0.8; F.box(s * (w / 2 - breit / 2), 3.12 + i * 0.44, 0.02, breit, 0.36, 0.06, sockel, { skip: 'k', bottom: true }); }
    // oben der Balkon, dahinter die Bogentür mit ihren Läden und das runde Fenster
    holzbalkon(b, w + 0.5, 9, 1.3, laube, brett);
    F.extrude(arch(0.1, 1.1, 9, 2.1, lod ? 4 : 8), 0, 0.04, holz, { caps: 'f' });
    G.extrude(arch(0.1, 0.84, 9.1, 1.86, lod ? 4 : 8), 0.04, 0.052, glas, { ...FLACH, licht: b.brennt(0, 9) });
    for (const s of [-1, 1]) F.box(0.1 + s * 0.84, 9, 0.03, 0.5, 1.75, 0.07, laube, { skip: 'kb' });
    F.extrude(circle(0.24, lod ? 6 : 10).map(([px, py]) => [0.1 + px, 11.62 + py * 1.3]), 0, 0.03, tief, { caps: 'f' });
  });
}

// ---- Das grüne Haus mit der Laube -------------------------------------------------------------------------------------------------------
function gruenesHaus(b) {
  const { F, G, lod } = b;
  const { gruen, hellgruen, weiss, nagelfluh, tief, holz, glas, balken, laube, brett, rotstein, malrot } = FARBE;
  rumpf(b, GRUEN, H1, G1, gruen);
  dach(b, GRUEN, TIEF, [H1 + 0.6, 1.4, GRUEN.m, 6.7, G1 - 0.6]);
  b.at(GRUEN.m, 0, 0, 0, () => {
    const r = (G1 - H1) / 2;
    F.rect(0, 0, 0, 2 * r, 4.05, hellgruen);
    F.rect(0, 4.05, 0, 2 * r, 5.55, gruen);
    for (const x of [-3.7, -1.25, 1.2, 3.65]) {
      for (const y of [4.75, 7.55]) {
        F.box(x, y - 0.12, 0.02, 1.42, 1.72, 0.07, weiss, { skip: 'k', bottom: true });
        fenster(b, x, y, 0.94, 1.36, { holz: weiss });
      }
      // die untere Reihe hat ein Gesims und ein Feld unter der Bank
      F.box(x, 6.42, 0.07, 1.74, 0.2, 0.22, weiss, { skip: 'k', bottom: true });
      F.box(x, 4.18, 0.02, 1.52, 0.42, 0.07, weiss, { skip: 'k', bottom: true });
    }
    // unten links zwei Tore in grobem Stein, rechts die Schaufenster unter einem weißen Dach aus Stoff
    for (const [x, w, h] of [[-3.55, 2.3, 2.85], [-1.1, 1.3, 2.5]]) {
      F.extrude(arch(x, w + 0.5, 0, h + 0.25, lod ? 5 : 10), 0, 0.08, nagelfluh, { caps: 'f' });
      F.extrude(arch(x, w, 0.02, h, lod ? 5 : 10), 0.08, 0.09, tief, FLACH);
      G.extrude(arch(x, w - 0.3, 0.3, h - 0.45, lod ? 5 : 10), 0.09, 0.102, glas, { ...FLACH, licht: true });
      if (!lod) F.rect(x, 0.05, 0.115, 0.08, h - 0.5, holz);
    }
    F.box(2.55, 0, 0.02, 4.7, 2.75, 0.06, weiss, { skip: 'kb' });
    for (const x of [1.05, 2.55, 4.05]) { F.rect(x, 0.05, 0.055, 1.3, 2.5, holz); G.rect(x, 0.45, 0.07, 1.12, 2, glas, { licht: true }); }
    b.at(0.15, 0, 0, Math.PI / 2, () => F.extrude(outward([[0, 3.2], [0, 3.32], [-1.5, 2.86], [-1.5, 2.74]]), 0, 4.8, weiss));
    // das kleine Wappen aus rotem Stein
    F.box(-3.55, 3.5, 0.02, 0.5, 0.56, 0.08, rotstein, { skip: 'k', bottom: true });
    if (!lod) F.box(-3.55, 3.6, 0.07, 0.24, 0.34, 0.05, malrot, { skip: 'k', bottom: true });
    // die Laube: offen unter dem Dach, dahinter dunkles Holz, davor Pfosten und Bretter
    F.box(0, 9.6, -0.8, 2 * r - 0.02, 0.2, 1.8, balken, { skip: 'k', bottom: true });
    giebelfeld(b, { ...GRUEN, m: 0 }, -r, r, 9.8, laube, -1.62);
    for (const s of [-1, 1]) F.box(s * (r - 0.12), 9.8, -0.8, 0.2, unter(GRUEN, G1) - 9.75, 1.6, laube, { skip: 'b' });
    for (const x of [-3.1, -1.05, 1.05, 3.1]) F.box(x, 9.8, -0.06, 0.2, unter(GRUEN, GRUEN.m + x) - 9.8, 0.2, balken, { skip: 'tb' });
    F.box(0, 10.72, 0, 2 * r - 0.24, 0.13, 0.24, balken, { bottom: true });
    F.box(0, 9.86, 0, 2 * r - 0.3, 0.8, 0.06, laube, { bottom: true });
    if (!lod) for (let i = 0; i < 28; i++) F.box(-r + 0.36 + i * 0.363, 9.9, 0.05, 0.2, 0.74, 0.05, brett, { skip: 'k', bottom: true });
    if (!lod) for (const x of [-2.1, 2.1]) fenster(b, x, 10.2, 1, 1.2, { holz: balken });
  });
}

// ---- Das fliederfarbene Haus mit dem türkisen Balkon ------------------------------------------------------------------------------------
/** Das Bild der Muttergottes: goldener Grund mit Strahlen, blauer Mantel, rotes Kleid, das Kind auf dem Arm. */
function madonna(b, x, y) {
  const { F, lod } = b;
  const { malgold, mallicht, malrot, haut, holz } = FARBE;
  const tafel = (w, h, s) => outward([[x + w / 2, y], [x + w / 2, y + h], [x + w * 0.34, y + h + s * 0.6], [x + w * 0.16, y + h + s], [x - w * 0.16, y + h + s], [x - w * 0.34, y + h + s * 0.6], [x - w / 2, y + h], [x - w / 2, y]]);
  F.extrude(tafel(1.32, 1.42, 0.28), 0, 0.09, holz, { caps: 'f', bottom: true });
  F.extrude(tafel(1.14, 1.32, 0.24).map(([px, py]) => [px, py + 0.08]), 0.09, 0.1, malgold, FLACH);
  b.at(0, 0, 0.096, 0, () => {
    bild(b, x, y + 0.86, circle(0.46, lod ? 7 : 12), 1, mallicht);
    bild(b, x, y + 0.16, [[-0.26, 0], [0.24, 0], [0.3, 0.72], [0.14, 1.06], [-0.14, 1.06], [-0.28, 0.7]], 2, LACK.kornblume);
    bild(b, x, y + 0.2, [[-0.08, 0.02], [0.14, 0.02], [0.1, 0.8], [-0.08, 0.8]], 3, malrot);
    bild(b, x, y + 1.24, circle(0.11, 7), 3, haut);
    if (!lod) { bild(b, x + 0.2, y + 0.86, circle(0.12, 6), 4, mallicht); bild(b, x + 0.2, y + 1.02, circle(0.08, 6), 4, haut); }
  });
}
function fliederhaus(b) {
  const { F, G, lod } = b;
  const { flieder, hellflieder, minze, tuerkis, weiss, tief, holz, glas, maldunkel } = FARBE;
  rumpf(b, LILA, G1, L1, flieder);
  dach(b, LILA, TIEF, [G1 + 0.3, 11.7, LILA.m, 16.6, L1 - 0.05], mix(tuerkis, P.ink, 0.35));
  b.at(LILA.m, 0, 0, 0, () => {
    const r = (L1 - G1) / 2;
    F.rect(0, 0, 0, 2 * r, 9, flieder);
    giebelfeld(b, { ...LILA, m: 0 }, -r, r, 9, hellflieder);
    // sechs Fenster in mintfarbenen Rahmen, neben den unteren das Marienbild; dieselben sitzen auch an der Seite
    const reihen = orte => {
      for (const x of orte) for (const y of [4.15, 7.15]) {
        F.box(x, y - 0.2, 0.02, 1.5, 1.72, 0.08, minze, { skip: 'k', bottom: true });
        for (const [q, w] of [[y - 0.3, 1.64], [y + 1.5, 1.66]]) F.box(x, q, 0.05, w, 0.12, 0.15, minze, { skip: 'k', bottom: true });
        fenster(b, x, y, 1.02, 1.32, { rahmen: weiss, rand: 0.09, holz: weiss });
      }
    };
    reihen([-2.85, -0.45, 3.1]);
    b.at(r, 0, -TIEF / 2, Math.PI / 2, () => reihen([-4.3, 0, 4.3]));
    madonna(b, 1.35, 4.05);
    // das Erdgeschoss: ein breiter und ein schmaler Bogen, rechts ein kleines Schaufenster
    F.box(0, 3.1, 0.05, 2 * r - 0.04, 0.12, 0.14, weiss, { skip: 'k', bottom: true });
    for (const [x, w, y, h, stich] of [[-2.3, 3.1, 0, 2.5, 0.24], [1.05, 1.7, 0, 2.5, 0.26], [3.35, 1.7, 0.75, 1.75, 0.24]]) {
      F.extrude(flachbogen(x, w + 0.24, y, h + 0.12, stich + 0.02, lod ? 4 : 8), 0, 0.05, y ? holz : weiss, { caps: 'f', bottom: true });
      F.extrude(flachbogen(x, w, y + (y ? 0.12 : 0.02), h - (y ? 0.12 : 0.02), stich, lod ? 4 : 8), 0.05, 0.062, tief, FLACH);
      G.extrude(flachbogen(x + (y ? 0 : w * 0.12), w * (y ? 0.86 : 0.62), y + 0.22, h - 0.46, stich * 0.6, lod ? 4 : 8), 0.062, 0.075, glas, { ...FLACH, licht: true });
    }
    // der Balkon: weiße, schräge Unterseite, die Brüstung neigt sich nach vorn; in der Mitte ein Feld mit dunklen Stäben
    const platte = (h, vor) => [[-h, 0], [h, 0], [h, vor], [-h, vor]];
    loft(F, [[platte(r - 0.5, 0.1), 8.75], [platte(r - 0.16, 1.05), 9.2]], hellflieder, { bottom: true, top: false });
    loft(F, [[platte(r - 0.14, 1.1), 9.2], [platte(r + 0.02, 1.34), 10.42]], tuerkis, { bottom: true });
    F.box(0, 10.42, 0.69, 2 * r + 0.12, 0.11, 1.38, maldunkel, { skip: 'k', bottom: true });
    loft(F, [[platte(2.05, 1.24), 9.14], [platte(2.1, 1.5), 10.42]], tuerkis, { bottom: true });
    F.box(0, 10.42, 0.79, 4.36, 0.13, 1.56, maldunkel, { skip: 'k', bottom: true });
    if (!lod) {
      const vorn = y => 1.24 + ((y - 9.14) / 1.28) * 0.26;
      for (let i = 0; i < 17; i++) { const x = -1.94 + i * 0.2425; F.box(x, 9.62, vorn(9.95) - 0.02, i % 16 ? 0.09 : 0.16, 0.74, 0.17, maldunkel, { skip: 'kt', bottom: true }); }
      for (let i = 0; i < 14; i++) F.extrude(circle(0.075, 6).map(([px, py]) => [-1.82 + i * 0.28 + px, 9.36 + py]), 1.2, 1.32, maldunkel, { caps: 'f' });
      // die ausgesägten Blüten links und rechts
      for (const s of [-1, 1]) for (const [px, py] of [[0, 0.24], [0, -0.24], [0.28, 0], [-0.28, 0], [0, 0]]) F.extrude(circle(px || py ? 0.11 : 0.07, 6).map(([qx, qy]) => [s * 3.45 + px + qx, 9.86 + py + qy]), 1.1, 1.29, maldunkel, { caps: 'f' });
    }
    // im Giebel eine Tür und zwei kleine Fenster
    fenster(b, 0, 10.5, 1.3, 1.35, { rahmen: weiss, rand: 0.14, holz: maldunkel });
    for (const x of [-2.55, 2.75]) fenster(b, x, 10.5, 1, 0.85, { rahmen: weiss, rand: 0.1, holz: maldunkel });
    // geschnitzte Bretter vor den Enden der Pfetten
    if (!lod) for (const x of [-4.4, -2.45, 0, 2.45, 4.75]) bild(b, x, unter(LILA, LILA.m + x) - 0.72, [[0, 0], [0.1, 0.16], [0.17, 0.72], [-0.17, 0.72], [-0.1, 0.16]], (LILA.v - 0.01) / 0.013, FARBE.schnitz);
  });
}

export const hirschenhausBerchtesgaden = bauwerk(41.6, 14.8, 23.2, b => b.xf([-0.2, 0, -0.4], [0, 0, 0], 1, () => {
  westseite(b);
  turm(b);
  hirschenhaus(b);
  gruenesHaus(b);
  fliederhaus(b);
}));

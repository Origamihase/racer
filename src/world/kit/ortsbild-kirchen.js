// Echte Kirchen für Brunnenplätze, die vorher nur Häuserzeilen zeigten (siehe ortsbild-bauwerke.js). Quellen und Fotos stehen
// in plan/ORTE.md. Türme haben 0,4- bis 0,5-fache Höhe wie die übrigen Wahrzeichen, die Kirchenschiffe sind kürzer als in echt.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { PAL as P } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader, sockelMitTor } from './ortsbild-bau.js';
import { arch, archWin } from './haus-bau.js';
import { loft, ngon, spire } from './wahrzeichen-formen.js';

const TAU = Math.PI * 2;
export const achteck = r => ngon(8, r, TAU / 16); // flache Seiten zeigen nach vorn, hinten und zur Seite
export const FLACH = Math.cos(TAU / 16); // Abstand dieser Seiten von der Mitte, Umkreis 1

/** n-mal um die Senkrechte, r vor der Mitte: fn(i) baut in der Wandebene, +z zeigt nach außen. */
export const rundum = (b, n, r, fn, a0 = 0) => {
  for (let i = 0; i < n; i++) b.at(0, 0, 0, a0 + (i * TAU) / n, () => b.at(0, 0, r, 0, () => fn(i)));
};

/** Strebepfeiler vor der Wandebene: Umriss [Abstand von der Wand, Höhe], breit in Wandrichtung. */
export const strebepfeiler = (b, umriss, breit, farbe) => b.at(0, 0, 0, -Math.PI / 2, () => b.F.extrude([[0, 0], ...umriss], -breit / 2, breit / 2, farbe));
/** Der schlichte: unten 75, oben 45 cm tief, bei x an der Wand, h hoch. */
const strebe = (b, x, h, breit, farbe) => b.at(x, 0, 0, 0, () => strebepfeiler(b, [[0.75, 0], [0.45, h], [0, h]], breit, farbe));

/** Spitzbogige Blende in der Wandebene: ein mattes Feld mit einem Rand aus dunklen Steinen. */
function blende(b, x, y, w, h, feld, rand) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  const innen = arch(x, w, y, h, n, true);
  F.extrude(innen, 0.014, 0.015, feld, { caps: 'f', sides: false });
  F.extrude(arch(x, w + 0.24, y - 0.12, h + 0.24, n, true), 0, lod ? 0.02 : 0.07, rand, { caps: 'f', holes: [innen], sides: !lod });
}

/**
 * Basilika mit First entlang x von x0 bis x1, Mitte bei z. Mittelschiff: Breite mb, Traufe mh, First mf. Seitenschiffe: Breite sb,
 * Traufe sh, Pultdach bis sf. joche: Fensterachsen der Seitenschiffe, zur Straße mit Strebepfeilern, oben: Achsen im Obergaden.
 */
function basilika(b, { x0, x1, z, mb, mh, mf, sb, sh, sf, joche, oben = joche, wand, dach, seitendach = dach }) {
  const { F, lod } = b;
  const l = x1 - x0;
  const xm = (x0 + x1) / 2;
  const zug = { g: [0.88, 1.05] };
  F.box(xm, 0, z, l, mh, mb, wand, { ...zug, skip: 'tb' });
  b.gable(xm, mh, z, l, mb, mf - mh, dach, { axis: 'x', og: 0.05, oe: 0.35, giebel: wand });
  for (const s of [-1, 1]) {
    F.box(xm, 0, z + (s * (mb + sb)) / 2, l, sh, sb, wand, { ...zug, skip: 'b' });
    // Pultdach an der Wand des Mittelschiffs, mit etwas Überstand an der Traufe
    b.at(0, 0, z, -Math.PI / 2, () => {
      const [innen, aussen] = [mb / 2, mb / 2 + sb + 0.35];
      b.dach(() => F.extrude([[s * innen, sh], [s * aussen, sh - 0.12], [s * aussen, sh + 0.12], [s * innen, sf]], -x1 - 0.05, -x0 + 0.05, seitendach));
    });
  }
  const dx = l / joche;
  const vorn = z + mb / 2 + sb;
  for (let i = 0; i < joche; i++) {
    const x = x0 + (i + 0.5) * dx;
    b.at(x, 0, vorn, 0, () => archWin(b, 0, 1.4, dx * 0.42, sh - 2.1, { pointed: true, frame: P.stone, pane: P.petrol }));
  }
  for (let i = 0; i < oben; i++) b.at(x0 + ((i + 0.5) * l) / oben, 0, z + mb / 2, 0, () => {
    archWin(b, 0, sf + 0.35, Math.min(1, (l / oben) * 0.5), mh - sf - 0.75, { pointed: true, frame: P.stone, pane: P.petrol, cross: 0 });
  });
  if (!lod) for (let i = 0; i <= joche; i++) b.at(x0 + 0.25 + (i * (l - 0.5)) / joche, 0, vorn, 0, () => strebe(b, 0, sh - 0.5, 0.5, wand));
}

/** Turmuhr mit schwarzem Zifferblatt, goldenem Rand und goldenen Zeigern in der Wandebene. */
function schwarzeUhr(b, x, y, r) {
  const { G, lod } = b;
  G.disc(x, y, 0.05, r, P.gold, { seg: lod ? 10 : 20 });
  G.disc(x, y, 0.07, r * 0.88, P.ink, { seg: lod ? 10 : 20 });
  if (lod) return;
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    G.disc(x + Math.sin(a) * r * 0.72, y + Math.cos(a) * r * 0.72, 0.085, r * (i % 3 ? 0.05 : 0.09), P.gold, { seg: 6 });
  }
  for (const [a, l] of [[-TAU / 6, 0.42], [TAU / 6, 0.62]]) {
    const [s, c, d] = [Math.sin(a), Math.cos(a), r * 0.05];
    G.quad([x - c * d, y + s * d, 0.09], [x + c * d, y - s * d, 0.09], [x + s * l * r + c * d, y + c * l * r - s * d, 0.09], [x + s * l * r - c * d, y + c * l * r + s * d, 0.09], P.gold);
  }
}

/** Turmknauf mit Kreuz auf Höhe y. */
function kreuz(b, y, h = 1.5) {
  const { G } = b;
  G.ball(0, y, 0, h * 0.16, P.gold, { ws: 8, hs: 5 });
  G.box(0, y, 0, h * 0.07, h, h * 0.07, P.gold);
  G.box(0, y + h * 0.62, 0, h * 0.46, h * 0.07, h * 0.07, P.gold);
}

// Greifswald, Dom St. Nikolai, der „Lange Nikolaus“: Auf dem breiten Unterbau stehen vier runde Ecktürme mit kleinen Hauben, dazwischen
// steigt das Achteck mit weißen Blenden auf. Darüber die Haube von 1652 mit zwei offenen Laternen und grüner Spitze. Das
// Hauptdach ist grünlich, die Dächer der Seitenschiffe sind ziegelrot.
const GREIFSWALD = [0xa8563f, 0x94493a];
export const domGreifswald = klinker(bauwerk(28, 14, 43.4, b => {
  const { F, G, lod } = b;
  const [stein, nische] = GREIFSWALD;
  const dunkel = 0x7d3b2d; // glasierte Steine
  const haube = 0x3c4a46;
  const z = -6.6;
  basilika(b, { x0: -12.9, x1: 4.6, z, mb: 5.6, mh: 10.8, mf: 15.2, sb: 2.9, sh: 5.8, sf: 7.8, joche: 5, wand: stein, dach: 0x8fae9b, seitendach: P.roof[1] });
  // Ostgiebel: eine Schauwand über alle drei Schiffe mit weißen Blenden, vier Türmchen und einem Dachreiter
  b.at(-12.9, 0, z, -Math.PI / 2, () => {
    F.extrude([[-5.9, 0], [5.9, 0], [5.9, 6.6], [2.9, 11.2], [0, 16.2], [-2.9, 11.2], [-5.9, 6.6]], 0, 0.5, stein);
    b.at(0, 0, 0.5, 0, () => {
      archWin(b, 0, 2.6, 1.5, 7, { pointed: true, frame: P.chalk, pane: P.petrol });
      for (const s of [-1, 1]) {
        archWin(b, s * 2.2, 2.6, 1.1, 4.6, { pointed: true, frame: P.chalk, pane: P.petrol });
        blende(b, s * 1.5, 10.6, 0.6, 1.9, P.chalk, dunkel);
      }
      G.rect(0, 12.4, 0.03, 0.95, 0.95, P.chalk);
    });
    for (const [x, y, h] of [[-3.1, 10.8, 1.9], [3.1, 10.8, 1.9], [-1.5, 13.5, 1.7], [1.5, 13.5, 1.7]]) b.at(x, y, 0.25, 0, () => {
      F.box(0, -0.6, 0, 0.5, h, 0.56, stein, { skip: 'b' });
      spire(F, ngon(4, 0.5, TAU / 8), h - 0.6, h + 0.7, haube);
    });
    b.at(0, 16, 0.1, 0, () => {
      loft(F, [[achteck(0.5), -0.8], [achteck(0.5), 1.4]], P.patina); // greift um die Spitze des Giebels, statt auf ihr zu balancieren
      spire(F, achteck(0.62), 1.4, 3.6, P.patina, { bottom: true });
    });
  });
  // Turm: Unterbau in drei Geschossen
  b.at(8.7, 0, z + 0.2, 0, () => {
    const w = 8.6;
    const h0 = 17.6;
    F.box(0, 0, 0, w, h0, w, stein, { skip: 'b', g: [0.84, 1.05] });
    sockelMitTor(F, w, w, 0.9, 0.2, P.granite, [[1, 0, 1.59]]);
    for (const y of [6.6, 12.2, h0]) F.box(0, y - 0.2, 0, w + 0.3, 0.32, w + 0.3, dunkel);
    rundum(b, 4, w / 2, i => {
      if (i === 1) archWin(b, 0, 0, 2.5, 5.5, { tor: true, pointed: true, frame: dunkel, pane: P.walnut, fw: 0.35, cross: 0 }); // Westportal
      else if (!i) for (const x of [-2, 2]) blende(b, x, 1.6, 1.3, 4.2, nische, dunkel);
      for (const x of [-2.7, 2.7]) blende(b, x, 7.3, 1.3, 4.1, nische, dunkel);
      archWin(b, 0, 7.3, 1.3, 4.1, { pointed: true, frame: dunkel, pane: P.petrol });
      for (const x of [-1.6, 0, 1.6]) blende(b, x, 13, 0.95, 3.6, x ? P.chalk : P.ink, dunkel);
    });
    // runde Ecktürme am Übergang
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at(sx * 3.55, 0, sz * 3.55, 0, () => {
      F.lathe(0, 14.6, 0, [[0.5, 0], [1.2, 1], [1.2, 5.6]], stein, { seg: lod ? 8 : 12, top: false });
      F.kuppel(0, 20.1, 0, [[1.42, 0], [1.42, 0.25], [1.05, 0.8], [0.8, 1.5], [0.3, 2.3], [0.08, 3.4]], haube, { seg: lod ? 8 : 12, bottom: true });
    });
    // Achteck in zwei Geschossen, jede Seite mit zwei hohen Blenden
    const r = 4.05;
    loft(F, [[achteck(r), h0], [achteck(r), 27.4]], stein, { top: false, g: [0.94, 1.05] });
    for (const y of [22.4, 27.2]) loft(F, [[achteck(r + 0.22), y], [achteck(r + 0.22), y + 0.34]], dunkel, { bottom: true });
    rundum(b, 8, r * FLACH, i => {
      for (const x of [-0.68, 0.68]) {
        blende(b, x, 18.3, 0.85, 3.7, P.chalk, dunkel);
        blende(b, x, 23.2, 0.85, 3.6, i % 2 ? P.chalk : P.ink, dunkel);
      }
    });
    // Haube, Laterne, Haube, Laterne, Spitze
    const kante = { seg: 8, facet: true, a0: TAU / 16, bottom: true };
    F.kuppel(0, 27.54, 0, [[4.75, 0], [4.8, 0.3], [4.45, 0.75], [3.6, 1.5], [3.3, 2.2], [3.05, 3], [2.3, 3.7], [1.9, 4.1]], haube, kante);
    const laterne = (y, h, q, dick) => {
      for (let i = 0; i < 8; i++) {
        const a = TAU / 16 + (i * TAU) / 8;
        F.rod([Math.sin(a) * q, y - 0.05, Math.cos(a) * q], [Math.sin(a) * q, y + h + 0.05, Math.cos(a) * q], dick, haube, { seg: 4 });
      }
    };
    laterne(31.6, 2.3, 1.5, 0.17);
    F.kuppel(0, 33.9, 0, [[2, 0], [2.05, 0.25], [1.65, 0.6], [1.75, 1.15], [1.4, 1.8], [0.85, 2.3], [0.7, 2.6]], haube, kante);
    laterne(36.5, 1.5, 0.52, 0.1);
    F.kuppel(0, 38, 0, [[0.95, 0], [0.92, 0.2], [0.55, 0.55], [0.6, 0.9], [0.3, 1.3], [0.12, 2.8], [0.05, 4]], P.patina, kante);
    b.at(0, 42, 0, 0, () => kreuz(b, 0, 1.4));
  });
}), ...GREIFSWALD);

// Buxtehude, St. Petri: Backsteinbasilika mit fünfseitigem Chor und dem Turm, dessen Schaft und langer graugrüner Helm achteckig
// sind. Am Fuß des Helms steht ein Kranz aus Spitzgiebeln, dazwischen kleine Spitzen aus Metall, ganz oben über dem Kreuz ein Drache.
const BUXTEHUDE = [0xb9674a, 0xa65a42];
export const petriBuxtehude = klinker(bauwerk(24, 13, 43.6, b => {
  const { F, G, lod } = b;
  const [stein, nische] = BUXTEHUDE;
  const dunkel = 0x8f4a35;
  const gruen = 0x4d7265; // Kupfer mit dunkler Patina
  const z = -6;
  const dach = P.roof[0];
  const x0 = -8.4;
  const m = { mb: 5.4, mh: 10.2, mf: 14 };
  basilika(b, { x0, x1: 4, z, ...m, sb: 2.7, sh: 5.6, sf: 7.4, joche: 4, oben: 8, wand: stein, dach });
  // Chor mit fünfseitigem Schluss
  const halb = m.mb / 2;
  const schluss = [[x0 + 0.2, halb], [x0 - 1.4, halb], [x0 - 3, halb * 0.42], [x0 - 3, -halb * 0.42], [x0 - 1.4, -halb], [x0 + 0.2, -halb]].map(([x, dz]) => [x, z + dz]);
  loft(F, [[schluss, 0], [schluss, m.mh]], stein, { top: false, g: [0.88, 1.05] });
  const traufe = schluss.map(([x, zz], i) => [i % 5 ? x - 0.3 : x, z + (zz - z) * 1.12]);
  loft(F, [[traufe, m.mh - 0.15], [schluss.map(([, zz]) => [x0 + 0.2, z + (zz - z) * 0.01]), m.mf]], dach, { bottom: true, top: false });
  for (const [x, zz, ry] of [[x0 - 0.65, z + halb, 0], [x0 - 2.2, z + halb * 0.71, -0.79], [x0 - 3, z, -Math.PI / 2]]) b.at(x, 0, zz, ry, () => {
    archWin(b, 0, 1.6, 0.75, 6.4, { pointed: true, frame: P.stone, pane: P.petrol });
  });
  // Westturm
  b.at(7.6, 0, z, 0, () => {
    const w = 7.2;
    const h0 = 14.6;
    F.box(0, 0, 0, w, h0, w, stein, { skip: 'b', g: [0.84, 1.05] });
    sockelMitTor(F, w, w, 0.8, 0.18, P.granite, [[1, 0, 1.49]]);
    for (const y of [7, h0]) F.box(0, y - 0.2, 0, w + 0.3, 0.32, w + 0.3, dunkel);
    rundum(b, 4, w / 2, i => {
      if (i === 1) archWin(b, 0, 0, 2.3, 5.4, { tor: true, pointed: true, frame: dunkel, pane: P.walnut, fw: 0.35, cross: 0 }); // Westportal
      else for (const x of [-1.7, 1.7]) blende(b, x, 1.6, 1.3, 4.6, nische, dunkel);
      for (const x of [-2.2, 2.2]) blende(b, x, 7.8, 1.2, 5.4, nische, dunkel);
      archWin(b, 0, 7.8, 1.2, 5.4, { pointed: true, frame: dunkel, pane: P.petrol });
    });
    // Übergang vom Viereck ins Achteck, dann der Schaft mit den Schallfenstern
    const r = 3.35;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) spire(F, [[sx * 3.4, sz * 3.4], [sx * 1.2, sz * 3.4], [sx * 3.4, sz * 1.2]], h0, h0 + 2.4, dach, { ax: sx * 2.2, az: sz * 2.2 });
    const seite = r * Math.sin(TAU / 16);
    loft(F, [[achteck(r), h0], [achteck(r), 22.6]], stein, { top: false, g: [0.94, 1.05] });
    rundum(b, 8, r * FLACH, i => {
      archWin(b, 0, 16.4, 1.15, 5, { pointed: true, frame: dunkel, pane: P.ink, cross: 1 });
      // Giebel vor dem Helm: im Wechsel eine Uhr mit schwarzem Blatt und eine runde Öffnung mit hellem Rand
      F.extrude([[-seite, 22.4], [seite, 22.4], [0, 26]], -0.7, 0.12, stein);
      b.at(0, 0, 0.12, 0, () => {
        if (i % 2) {
          G.disc(0, 23.2, 0.03, 0.5, P.stone, { seg: lod ? 8 : 14 });
          G.disc(0, 23.2, 0.05, 0.34, P.ink, { seg: lod ? 8 : 14 });
        } else schwarzeUhr(b, 0, 23.2, 0.66);
      });
    });
    for (let i = 0; i < 8; i++) {
      const [x, zz] = achteck(r)[i];
      F.cyl(x, 22, zz, 0.16, 0.02, 3.4, gruen, { seg: 5 });
    }
    loft(F, [[achteck(r + 0.12), 22.1], [achteck(r + 0.12), 22.4]], dunkel, { bottom: true });
    // der lange, schlanke Helm
    spire(F, achteck(r - 0.15), 22.4, 41.2, gruen, { g: [0.9, 1.14] });
    b.at(0, 41, 0, 0, () => {
      kreuz(b, 0, 1.6);
      const drache = [[-0.75, 0.2], [-0.45, 0.05], [0.25, 0.02], [0.5, 0.2], [0.78, 0.22], [0.6, 0.42], [0.36, 0.38], [0.15, 0.3], [-0.05, 0.72], [-0.3, 0.32], [-0.6, 0.38]];
      G.extrude(drache.map(([x, y]) => [x, y + 1.6]), -0.04, 0.04, P.gold);
    });
  });
}), ...BUXTEHUDE);

// Lampertheim, die Domkirche („Dom des Rieds“, 1863 bis 1868): roter Stein, vorn der hohe Hauptturm. Unter dem langen Schallfenster
// sitzt die schwarze Uhr, oben läuft eine Brüstung zwischen vier Ecktürmchen, dahinter steht der spitze Helm mit kleinen Giebeln.
// Am Chor stehen zwei niedrigere Türme.
export const domLampertheim = bauwerk(18, 16, 32.4, b => {
  const { F, lod } = b;
  const stein = 0xb4705c;
  const hell = 0xcf9a80;
  const helm = 0x9a5846;
  const zt = -4;
  // Hallenkirche hinter dem Turm, First zur Straße
  const breit = 11.4;
  const [z0, z1] = [-14.6, -5];
  const lang = z1 - z0;
  const zm = (z0 + z1) / 2;
  F.box(0, 0, zm, breit, 10, lang, stein, { skip: 'tb', g: [0.86, 1.05] });
  b.gable(0, 10, zm, breit, lang, 5.2, P.roof[3], { axis: 'z', giebel: stein, og: 0.1, oe: 0.35 });
  F.box(0, 0, zm, breit + 0.4, 0.8, lang + 0.4, P.granite, { skip: 'b' });
  for (const s of [-1, 1]) {
    b.at((s * breit) / 2, 0, zm, (s * Math.PI) / 2, () => {
      for (const x of [-3, 0, 3]) archWin(b, x, 2, 1.35, 6.6, { pointed: true, frame: hell, pane: P.petrol });
      if (!lod) for (const x of [-4.55, -1.5, 1.5, 4.55]) strebe(b, x, 8.6, 0.6, stein);
    });
    b.at(s * 4.25, 0, z1, 0, () => {
      archWin(b, 0, 2.4, 1.15, 5.4, { pointed: true, frame: hell, pane: P.petrol });
      F.box(s * 1.2, 0, 0.1, 0.7, 11, 0.7, stein, { skip: 'b' });
      spire(F, ngon(4, 0.62, TAU / 8, 0, 0, s * 1.2, 0.1), 11, 13, helm, { ax: s * 1.2, az: 0.1, bottom: true });
    });
  }
  // zwei Türme am Chor
  for (const s of [-1, 1]) b.at(s * 6.7, 0, -13.6, 0, () => {
    F.box(0, 0, 0, 3, 12.4, 3, stein, { skip: 'b', g: [0.86, 1.05] });
    F.box(0, 12.2, 0, 3.3, 0.3, 3.3, hell);
    rundum(b, 4, 1.5, () => archWin(b, 0, 8, 0.95, 3.4, { pointed: true, frame: hell, pane: P.ink, cross: 0 }));
    spire(F, achteck(1.75), 12.5, 18.6, helm, { bottom: true, g: [0.9, 1.1] });
  });
  // Hauptturm
  b.at(0, 0, zt, 0, () => {
    const w = 5.8;
    const h0 = 18.4;
    F.box(0, 0, 0, w, h0, w, stein, { skip: 'b', g: [0.84, 1.05] });
    F.box(0, 0, 0, w + 0.5, 0.8, w + 0.5, P.granite, { skip: 'b' });
    for (const y of [6.6, 11.6, h0]) F.box(0, y - 0.2, 0, w + 0.36, 0.34, w + 0.36, hell);
    // Strebepfeiler an den Ecken, oben je eine kleine Spitze
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      F.box(sx * 2.85, 0, sz * 2.85, 1.05, 11.4, 1.05, stein, { skip: 'b' });
      F.box(sx * 2.7, 11.39, sz * 2.7, 0.9, 8.21, 0.9, stein, { skip: 'b' });
      spire(F, ngon(4, 0.8, TAU / 8, 0, 0, sx * 2.7, sz * 2.7), 19.6, 22.6, helm, { ax: sx * 2.7, az: sz * 2.7, bottom: true });
    }
    b.at(0, 0, w / 2, 0, () => {
      F.extrude([[-1.75, 0], [1.75, 0], [1.75, 4], [0, 6.3], [-1.75, 4]], 0, 0.6, stein);
      b.at(0, 0, 0.6, 0, () => archWin(b, 0, 0, 1.9, 4.5, { tor: true, pointed: true, frame: hell, pane: P.walnut, fw: 0.28, cross: 0 }));
    });
    rundum(b, 4, w / 2, i => {
      if (i !== 2) for (const x of [-0.75, 0.75]) archWin(b, x, 7.3, 0.85, 2.3, { pointed: true, frame: hell, pane: P.petrol, cross: 0 });
      schwarzeUhr(b, 0, 10.55, 0.78);
      archWin(b, 0, 12.3, 1.9, 5.5, { pointed: true, frame: hell, pane: P.ink });
      F.box(0, h0, -0.2, w - 0.4, 1.15, 0.4, stein, { skip: 'b' });
      F.box(0, h0 + 1.15, -0.2, w - 0.4, 0.16, 0.56, hell);
    });
    spire(F, achteck(2.75), h0 + 0.1, 30.6, helm, { g: [0.9, 1.1] });
    rundum(b, 4, 1.3, () => {
      F.extrude([[-0.62, 20.2], [0.62, 20.2], [0.62, 21.7], [0, 23.3], [-0.62, 21.7]], -0.9, 0.75, helm);
      b.at(0, 0, 0.75, 0, () => archWin(b, 0, 20.6, 0.55, 1.5, { pointed: true, frame: hell, pane: P.ink, cross: 0 }));
    });
    b.at(0, 30.6, 0, 0, () => kreuz(b, 0, 1.7));
  });
});

/** Rundbogenfenster als Paar unter einem gemeinsamen hellen Rahmen, unten bei y, h hoch. */
function fensterpaar(b, x, y, h, rahmen) {
  for (const s of [-1, 1]) archWin(b, x + s * 0.42, y, 0.62, h, { frame: rahmen, pane: P.petrol, cross: 0, fw: 0.14 });
}

// Dassow, St. Nikolai: Chor aus Backstein, dahinter das höhere Schiff aus Granitquadern und der Turm. Alle drei tragen steile Giebel
// aus Backstein, einer hinter dem anderen. Im vorderen stehen drei lange weiße Blenden über dem Spitzbogenfenster.
const DASSOW = 0xa55f49;
export const nikolaiDassow = klinker(bauwerk(16, 16, 22, b => {
  const { F, lod } = b;
  const ziegel = DASSOW;
  const dunkel = 0x7f4434;
  const feld = 0x9c8f80;
  const dach = P.roof[0];
  /** Bauteil mit Giebel zur Straße: Breite, Traufe, First, von z0 (hinten) bis z1 (vorn). */
  const giebelbau = (w, h, first, z0, z1, wand) => {
    const zm = (z0 + z1) / 2;
    F.box(0, 0, zm, w, h, z1 - z0, wand, { skip: 'tb', g: [0.88, 1.05] });
    F.box(0, 0, zm, w + 0.3, 0.6, z1 - z0 + 0.3, P.granite, { skip: 'b' });
    b.gable(0, h, zm, w, z1 - z0, first - h, dach, { axis: 'z', giebel: ziegel, og: -0.12, oe: 0.35 });
    // Der Giebel steht als Wand vor dem Dach und ein Stück darüber
    F.extrude([[-w / 2 - 0.12, h - 0.3], [w / 2 + 0.12, h - 0.3], [w / 2 + 0.12, h + 0.3], [0, first + 0.55], [-w / 2 - 0.12, h + 0.3]], z1 - 0.4, z1 + 0.06, ziegel);
  };
  giebelbau(7.6, 5.6, 12.4, -5.6, -0.9, ziegel);
  giebelbau(10.6, 6.8, 15.8, -11.4, -5.6, feld);
  giebelbau(7.4, 12, 18.4, -15.4, -11.4, ziegel);
  // Chorgiebel zur Straße
  b.at(0, 0, -0.9, 0, () => {
    archWin(b, 0, 1.6, 1.9, 4.4, { pointed: true, frame: dunkel, pane: P.petrol, fw: 0.3 });
    F.box(0, 6.35, 0.08, 7.5, 0.26, 0.12, dunkel);
    b.at(0, 0, 0.06, 0, () => {
      for (const [x, h] of [[-1.35, 3], [0, 4.5], [1.35, 3]]) blende(b, x, 6.9, 0.85, h, P.chalk, dunkel);
    });
  });
  // Blenden an den Giebeln von Schiff und Turm, soweit sie über den Dächern davor zu sehen sind
  b.at(0, 0, -5.54, 0, () => { for (const x of [-3.7, 3.7]) blende(b, x, 7, 0.8, 1.9, P.chalk, dunkel); });
  b.at(0, 0, -11.34, 0, () => { for (const x of [-2.5, 2.5]) blende(b, x, 12.2, 0.7, 2.2, P.chalk, dunkel); });
  for (const s of [-1, 1]) {
    b.at(s * 3.8, 0, -3.2, (s * Math.PI) / 2, () => { for (const z of [-1, 1.1]) archWin(b, z, 1.8, 0.75, 3, { pointed: true, frame: dunkel, pane: P.petrol, cross: 0 }); });
    b.at(s * 5.3, 0, -8.5, (s * Math.PI) / 2, () => {
      for (const z of [-1.5, 1.5]) archWin(b, z, 2, 1.1, 3.9, { pointed: true, frame: dunkel, pane: P.petrol });
      if (!lod) for (const z of [-2.65, 0, 2.65]) strebe(b, z, 5.6, 0.6, feld);
    });
    b.at(s * 3.7, 0, -13.4, (s * Math.PI) / 2, () => { for (const y of [4, 8.4]) archWin(b, 0, y, 0.9, 2.4, { pointed: true, frame: dunkel, pane: P.ink, cross: 0 }); });
  }
  // kleiner dunkler Dachreiter
  b.at(0, 18, -13.4, 0, () => {
    loft(F, [[achteck(0.65), 0], [achteck(0.65), 1.5]], P.darkMetal);
    spire(F, achteck(0.85), 1.5, 3.7, P.darkMetal, { bottom: true });
  });
}), DASSOW);

// Birx, Martin-Luther-Kirche von 1870: kleine neuromanische Kirche aus Buntsandstein. Drei Paare heller Rundbogenfenster unter dem
// roten Dach, am Ende der gedrungene Turm mit einem Aufsatz aus Schiefer, sechseckiger Spitze, Knauf, Kreuz und Hahn.
export const lutherBirx = bauwerk(17, 11, 16.6, b => {
  const { F, G, lod } = b;
  const stein = 0xb9a08e;
  const hell = 0xd8c7b2;
  const schiefer = 0x4b4f57;
  const z = -5.4;
  const [x0, x1] = [-7.6, 3.2];
  const l = x1 - x0;
  const xm = (x0 + x1) / 2;
  F.box(xm, 0, z, l, 5.6, 7.4, stein, { skip: 'tb', g: [0.88, 1.05] });
  F.box(xm, 0, z, l + 0.3, 0.7, 7.7, P.granite, { skip: 'b' });
  F.box(xm, 5.14, z, l + 0.2, 0.32, 7.6, hell);
  b.gable(xm, 5.6, z, l, 7.4, 4.4, 0xa8513a, { axis: 'x', giebel: stein, og: 0.2, oe: 0.4 });
  b.at(xm, 0, z + 3.7, 0, () => {
    for (const x of [-3.5, 0, 3.5]) fensterpaar(b, x, 1.7, 2.9, hell);
    if (!lod) for (const x of [-1.75, 1.75]) F.box(x, 0, 0.1, 0.5, 5.3, 0.22, hell, { skip: 'bk' });
  });
  b.at(x0, 0, z, -Math.PI / 2, () => fensterpaar(b, 0, 1.9, 2.8, hell));
  // Turm am Ende
  b.at(5.5, 0, z, 0, () => {
    F.box(0, 0, 0, 5, 8.8, 5, stein, { skip: 'b', g: [0.86, 1.05] });
    sockelMitTor(F, 5, 5, 0.7, 0.15, P.granite, [[0, 0, 0.98]]);
    for (const s of [-1, 1]) for (const v of [-1, 1]) F.box(s * 2.35, 0.7, v * 2.35, 0.7, 8.1, 0.7, hell, { skip: 'b' });
    F.box(0, 8.6, 0, 5.4, 0.35, 5.4, hell);
    rundum(b, 4, 2.5, i => {
      if (!i) archWin(b, 0, 0, 1.5, 3.5, { tor: true, frame: hell, pane: P.walnut, fw: 0.24, cross: 0 });
      if (i !== 3) fensterpaar(b, 0, 5.6, 2, hell);
    });
    // Aufsatz aus Schiefer, darüber die sechseckige Spitze
    F.frust(0, 8.95, 0, 5.2, 5.2, 4.4, 4.4, 0.7, schiefer);
    F.box(0, 9.65, 0, 3.9, 1.5, 3.9, schiefer, { skip: 'b' });
    rundum(b, 4, 1.95, () => G.rect(0, 9.95, 0.03, 0.9, 0.85, P.ink));
    const sechs = r => ngon(6, r, TAU / 12);
    loft(F, [[sechs(2.6), 11.15], [sechs(1.5), 12], [sechs(0.05), 14.9]], schiefer, { bottom: true, top: false });
    b.at(0, 14.9, 0, 0, () => {
      kreuz(b, 0, 1);
      const hahn = [[-0.3, 0.12], [-0.2, 0], [0.12, -0.02], [0.24, 0.1], [0.28, 0.3], [0.36, 0.3], [0.26, 0.42], [0.16, 0.36], [0.1, 0.18], [-0.08, 0.14], [-0.28, 0.38]];
      G.extrude(hahn.map(([x, y]) => [x, y + 1]), -0.03, 0.03, P.gold);
    });
  });
});

// Speyer, der Kaiserdom, von Norden: links der Chor mit der runden Apsis, rechts der gelb und rot gebänderte Westbau, durch den man
// hineingeht. Vier Türme mit grünen Falthelmen und zwei Kuppeln, die achteckige aus Kupfer über der Vierung und eine aus Stein über
// dem Westbau. Unter allen Traufen läuft die Zwerggalerie um. Die Höhen sind 0,44-fach, das Langhaus ist auf ein Viertel gekürzt.
const SPEYER = [0xab7763, 0xd0ac88, 0xbd8a72];
export const domSpeyer = quader(bauwerk(44, 17, 32.4, b => {
  const { F, G, lod } = b;
  const [rot, gelb, band] = SPEYER;
  const sims = 0xcfab92;
  const glas = 0x2b363d;
  const loch = 0x3b2a27;
  const kupfer = 0x7fb8a2;
  const stein = 0xb09a80; // die Kuppel über dem Westbau
  const z = -8.5;
  const zug = { g: [0.88, 1.05] };
  const fenster = (x, y, w, h, fw = 0.12) => archWin(b, x, y, w, h, { frame: sims, pane: glas, cross: 0, fw });
  /** Offene Bögen nebeneinander in der Wandebene: n Stück, zusammen w breit, je h hoch. */
  const boegen = (x, y, n, w, h) => {
    if (lod && n > 3) return F.rect(x, y, 0.02, w, h * 0.92, mix(loch, rot, 0.3));
    for (let i = 0; i < n; i++) F.extrude(arch(x + ((i + 0.5) / n - 0.5) * w, (w / n) * 0.74, y, h, lod ? 3 : 5), 0.014, 0.02, loch, { caps: 'f', sides: false });
  };
  /** Zwerggalerie unter der Traufe auf einer Wand der Breite w: Bögen auf kleinen Säulen über einem hellen Sims. */
  const galerie = (w, y) => {
    F.box(0, y - 0.2, 0.07, w, 0.2, 0.14, sims);
    boegen(0, y, Math.round((w - 0.5) / 0.52), w - 0.5, 1.25);
  };
  /** Giebelfeld mit Blenden, die zur Mitte hin höher werden. */
  const blenden = (y, w, h) => {
    if (!lod) for (const [k, f] of [[-2, 0.3], [-1, 0.55], [0, 0.8], [1, 0.55], [2, 0.3]]) F.extrude(arch(k * w * 0.13, w * 0.1, y, h * f, 5), 0.014, 0.02, mix(rot, loch, 0.45), { caps: 'f', sides: false });
  };
  // (sie beginnen genau auf der Wand: An den Ecken läge ihre Seite sonst in der Ebene der Seitenwand)
  const lisenen = (h, ...xs) => { for (const x of xs) F.box(x, 0, 0.06, 0.5, h, 0.12, band, { skip: 'bk' }); };

  // Langhaus: zwölf Fenster oben, zwölf unten
  const [x0, x1] = [-5, 14.6];
  const xl = (x0 + 11.3) / 2;
  const lang = 11.3 - x0;
  F.box((x0 + x1) / 2, 0, z, x1 - x0, 12.4, 6, rot, { ...zug, skip: 'tb' });
  b.gable((x0 + x1) / 2, 12.4, z, x1 - x0, 6, 3.5, kupfer, { axis: 'x', og: 0, oe: 0.3 });
  for (const s of [-1, 1]) {
    F.box(xl, 0, z + s * 4.6, lang, 5.4, 3.2, rot, { ...zug, skip: 'b' });
    b.at(0, 0, z, -Math.PI / 2, () => b.dach(() => F.extrude([[s * 3, 5.4], [s * 6.5, 5.3], [s * 6.5, 5.5], [s * 3, 6.8]], -11.35, -x0, kupfer)));
  }
  b.at(xl, 0, z + 3, 0, () => {
    galerie(lang, 10.95);
    for (let i = 0; i < 12; i++) fenster((i - 5.5) * (lang / 12), 7.4, 0.62, 2.3, 0.09);
  });
  b.at(xl, 0, z + 6.2, 0, () => {
    F.box(0, 0, 0.06, lang, 0.6, 0.12, band, { skip: 'bk' });
    F.box(0, 4.95, 0.06, lang, 0.2, 0.12, sims);
    for (let i = 0; i < 12; i++) fenster((i - 5.5) * (lang / 12), 2.1, 0.58, 1.9, 0.09);
  });

  // Querhaus mit dem Giebel zur Straße, darauf das Achteck der Vierung mit seiner Kuppel
  const xq = -8.85;
  F.box(xq, 0, z, 7.7, 12.4, 16.4, rot, { ...zug, skip: 'tb' });
  b.gable(xq, 12.4, z, 7.7, 16.4, 3.6, kupfer, { axis: 'z', giebel: rot, og: 0.12, oe: 0.3 });
  b.at(xq, 0, z + 8.2, 0, () => {
    F.box(0, 0, 0.08, 7.8, 0.7, 0.16, band, { skip: 'bk' });
    lisenen(10.75, -3.6, 0, 3.6);
    galerie(7.7, 10.95);
    for (const x of [-1.8, 1.8]) for (const y of [3, 7]) fenster(x, y, 0.95, 2.3, 0.24);
    F.box(0, 12.35, 0.07, 7.7, 0.2, 0.14, sims);
    blenden(12.75, 7.7, 3.2);
  });
  for (const s of [-1, 1]) b.at(xq + s * 3.85, 0, z + 5.6, (s * Math.PI) / 2, () => { if (s > 0) { galerie(4.6, 10.95); fenster(0, 7, 0.95, 2.3, 0.24); } });
  b.at(xq, 0, z, 0, () => {
    const r = 3.2;
    loft(F, [[achteck(r), 13], [achteck(r), 19]], rot, { top: false, g: [0.94, 1.05] });
    for (const y of [17.1, 18.85]) loft(F, [[achteck(r + 0.14), y], [achteck(r + 0.14), y + 0.2]], sims, { bottom: true });
    rundum(b, 8, r * FLACH, () => boegen(0, 17.45, 4, 2.1, 1.2));
    F.kuppel(0, 19.05, 0, [[3.4, 0], [3.38, 0.55], [3.15, 1.6], [2.65, 2.65], [1.85, 3.55], [0.95, 4.1], [0.25, 4.35]], kupfer, { seg: 8, facet: true, a0: TAU / 16, bottom: true });
    kreuz(b, 23.4, 1.3);
  });

  // Chor und Apsis
  F.box(-15.65, 0, z, 5.9, 12.4, 6.6, rot, { ...zug, skip: 'tb' });
  b.gable(-15.65, 12.4, z, 5.9, 6.6, 3.4, kupfer, { axis: 'x', rueckgiebel: rot, og: 0.1, oe: 0.2 });
  // Neun ebene Seiten: in der Mitte jeder Seite zwei Bögen der Galerie, auf jeder dritten ein Fenster. (Bei zehn Seiten saßen
  // sie genau auf den Ecken, und die Mauer stach mitten durch die Scheiben – Code-Audit 11)
  const rund = r => Array.from({ length: 10 }, (_, i) => [-18.6 - Math.sin((i * Math.PI) / 9) * r, z - Math.cos((i * Math.PI) / 9) * r]);
  loft(F, [[rund(2.95), 0], [rund(2.95), 9.4]], rot, { top: false, g: [0.88, 1.05] });
  loft(F, [[rund(3.05), 0], [rund(3.05), 0.7]], band);
  b.dach(() => loft(F, [[rund(3.15), 9.3], [rund(3.15), 9.5], [rund(0.02), 12.7]], kupfer, { bottom: true, top: false }));
  for (let i = 0; i < 9; i++) b.at(-18.6, 0, z, -((i + 0.5) * Math.PI) / 9, () => b.at(0, 0, 2.95 * Math.cos(Math.PI / 18), 0, () => {
    boegen(0, 7.95, 2, 0.94, 1.15);
    if (i % 3 === 1) fenster(0, 3.3, 0.6, 2.4, 0.16);
  }));

  // Westbau aus gelbem Sandstein mit roten Lagen
  const xw = 18.1;
  if (lod) F.box(xw, 0, z, 7, 12.4, 15.2, mix(gelb, band, 0.3), { ...zug, skip: 'tb' });
  else for (let i = 0; i < 24; i++) {
    const [y0, y1] = [Math.floor(i / 2) * 1.033 + (i % 2 ? 0.7 : 0), Math.floor(i / 2) * 1.033 + (i % 2 ? 1.033 : 0.7)];
    F.box(xw, y0, z, 7, y1 - y0, 15.2, i % 2 ? band : gelb, { skip: 'tb' });
  }
  b.gable(xw, 12.4, z, 7, 15.2, 3.4, kupfer, { axis: 'z', giebel: gelb, og: 0.12, oe: 0.25 });
  for (const s of [-1, 1]) b.at(xw, 0, z + s * 7.6, s > 0 ? 0 : Math.PI, () => {
    if (s < 0) return;
    F.box(0, 0, 0.08, 7.1, 0.7, 0.16, gelb, { skip: 'bk' });
    F.box(0, 6.4, 0.07, 7, 0.26, 0.14, sims);
    for (const x of [-3.25, 3.25]) F.box(x, 0, 0.06, 0.5, 10.75, 0.12, gelb, { skip: 'bk' });
    galerie(7, 10.95);
    fenster(0, 7.4, 0.9, 2.2, 0.26);
    boegen(0, 13, 3, 1.5, 1);
  });
  b.at(xw + 3.5, 0, z, Math.PI / 2, () => {
    // der Sockel, offen vor den drei Portalen
    for (const s of [-1, 1]) for (const [von, bis] of [[1.6, 4.36], [6.24, 7.65]]) F.box((s * (von + bis)) / 2, 0, 0.08, bis - von, 0.7, 0.16, gelb, { skip: 'bk' });
    F.box(0, 6.4, 0.07, 15.2, 0.26, 0.14, sims);
    for (const x of [-7.35, -3.3, 3.3, 7.35]) F.box(x, 0, 0.1, 0.5, 10.75, 0.2, gelb, { skip: 'bk' });
    galerie(15.2, 10.95);
    // Giebel in der Mitte mit seinem Dach bis zum First
    b.gable(0, 12.4, -1.7, 6.8, 3.4, 4.4, kupfer, { axis: 'z', vordergiebel: gelb, og: 0.1, oe: 0.2 });
    boegen(0, 13.2, 1, 0.9, 1);
    // das Portal in seinem Rahmen, darüber die Nischen der Heiligen und die Rose
    const tor = (w, h) => arch(0, w, 0, h, lod ? 6 : 10);
    for (const [w, h, dick, farbe] of [[3.5, 4.7, 0.3, gelb], [2.9, 4.4, 0.2, sims]]) {
      const [l, r, ...bogen] = tor(w - 0.6, h - 0.3);
      F.extrude([...tor(w, h), l, ...bogen.reverse(), r], 0, dick, farbe, { caps: 'f' });
    }
    F.extrude(tor(2.3, 4.1), 0.02, 0.03, loch, { caps: 'f', sides: false });
    boegen(0, 4.95, 5, 3, 1.15);
    for (const s of [-1, 1]) {
      archWin(b, s * 5.3, 0, 1.3, 2.7, { tor: true, frame: sims, pane: loch, cross: 0, fw: 0.3 });
      fenster(s * 5.3, 7.4, 0.85, 2, 0.26);
    }
    const ecken = lod ? 10 : 18;
    const kreis = ngon(ecken, 1.15).map(([x, y]) => [x, 8.75 + y]);
    F.extrude([[-1.45, 7.3], [1.45, 7.3], [1.45, 10.2], [-1.45, 10.2]], 0, 0.1, sims, { caps: 'f', holes: [kreis] });
    G.disc(0, 8.75, 0.02, 1.16, glas, { seg: ecken });
    if (!lod) {
      for (let i = 0; i < 6; i++) F.rod([Math.cos((i * TAU) / 12) * 1.15, 8.75 + Math.sin((i * TAU) / 12) * 1.15, 0.05], [-Math.cos((i * TAU) / 12) * 1.15, 8.75 - Math.sin((i * TAU) / 12) * 1.15, 0.05], 0.045, sims, { seg: 4 });
      F.disc(0, 8.75, 0.1, 0.3, sims, { seg: 12 });
    }
  });
  // seine Kuppel aus Stein: ein Achteck, über jeder Seite ein kleiner Giebel
  b.at(xw, 0, z, 0, () => {
    const r = 2.9;
    loft(F, [[achteck(r), 13.4], [achteck(r), 19]], gelb, { top: false, g: [0.94, 1.05] });
    for (const y of [16.9, 18.8]) loft(F, [[achteck(r + 0.12), y], [achteck(r + 0.12), y + 0.2]], sims, { bottom: true });
    const seite = r * Math.sin(TAU / 16);
    rundum(b, 8, r * FLACH, () => {
      boegen(0, 17.3, 3, 1.7, 1.25);
      F.extrude([[-seite, 19], [seite, 19], [0, 20]], -1.1, 0.06, stein, { caps: 'f' });
    });
    spire(F, achteck(r), 19, 21.6, stein, { g: [0.9, 1.1] });
    G.ball(0, 21.6, 0, 0.22, P.gold, { ws: 8, hs: 5 });
  });

  /**
   * Turm bei x, dz neben der Mitte, w breit: bis h0 der Schaft, darüber auf jeder Seite ein Giebel bis h1 und der Falthelm bis hs.
   * stock: Fußhöhen der Geschosse mit offenen Bögen, je n nebeneinander.
   */
  const turm = (x, dz, w, h0, h1, hs, stock, n) => b.at(x, 0, z + dz, 0, () => {
    const r = w / 2;
    F.box(0, 0, 0, w, h0, w, rot, { skip: 'tb', g: [0.86, 1.05] });
    for (const y of [...stock, h0]) F.box(0, y - 0.24, 0, w + 0.2, 0.2, w + 0.2, sims);
    rundum(b, 4, r, i => {
      F.extrude([[-r, h0], [r, h0], [0, h1]], -0.4, 0, rot, { caps: 'f' });
      if (i === 2) return;
      for (const y of stock) boegen(0, y + 0.45, n, n * 0.56, h0 > 23 ? 1.75 : 1.5);
      boegen(0, h0 + 0.25, 3, 1.35, 0.95);
      if (!lod) for (const s of [-1, 1]) F.rod([s * r, h0, 0.02], [0, h1, 0.02], 0.08, kupfer, { seg: 4 });
    });
    const e = r - 0.02;
    b.dach(() => rundum(b, 4, 0, () => {
      F.tri([-e, h0, e], [0, h1, e], [0, hs, 0], kupfer, { g: [0.94, 1.08] });
      F.tri([0, h1, e], [e, h0, e], [0, hs, 0], kupfer, { g: [0.94, 1.08] });
    }));
    kreuz(b, hs - 0.1, 1.2);
  });
  for (const s of [-1, 1]) {
    turm(-14.6, s * 5.35, 3.7, 23.8, 27, 31.2, [13.2, 15.85, 18.5, 21.15], 3);
    turm(12.95, s * 4.9, 3.3, 22.4, 25.2, 28.9, [13, 15.35, 17.7, 20.05], 2);
  }
}), ...SPEYER);

// Stadt-Baukasten, Teil Wahrzeichen: Konstanz (Hafen), Kiel (Fähre), Sylt (Leuchtturm), Wacken (Bühne), Helgoland (Lange Anna), die
// Alpen (Gipfelkreuz) und die Sammelsätze (Kirmes, Zeche, Flughafen; die Burgen auf dem Berg stehen in burgen.js).
// Aus landmarks.js gelöst; dieselben Regeln wie dort (Kopf von landmarks.js), angemeldet mit landmark()
// (wahrzeichen-liste.js) in der Reihenfolge, in der landmarks.js die Teile lädt.
import { HECKE } from '../../curve.js';
import { CITY, PAL, mix } from './citycore.js';
import { arch } from './town.js';
import { TAU, ngon, grow, scaleP, loft } from './wahrzeichen-formen.js';
import { landmark } from './wahrzeichen-liste.js';
import { alpenberg, gelaende, linien, rausch } from './berge.js';
import { burgen } from './burgen.js';

// =============================================================================================================
// Konstanz: Hafen am Bodensee – Konzilgebäude, Mole mit Leuchtturm und, angedeutet, die drehende Figur
// =============================================================================================================
const KN = { quay: 0xcbbfa9, quayDark: 0xa99c86, wall: 0xe4d7bd, roof: 0x9d4c3a, pane: 0x4b5664, water: 0x7cbfd8, robe: 0xece4d6, robe2: 0x8fb3c9, boat: 0xf4f1ea, sail: 0xf7f4ec, wood: 0x8a6448 };

/** Stehende Figur im langen Gewand mit Krone, die Arme leicht geöffnet (Andeutung, keine Nachbildung), Höhe h. */
export function robedFigure(b, h) {
  const { F } = b;
  const k = h / 9;
  const seg = b.lod ? 6 : 10;
  b.xf([0, 0, 0], [0, 0, 0], k, () => {
    F.lathe(0, 0, 0, [[2.0, 0], [1.9, 1.2], [1.5, 3.4], [1.05, 5.4], [0.85, 6.3], [1.0, 6.9], [0.8, 7.3], [0.3, 7.5]], [KN.robe2, KN.robe, KN.robe, KN.robe, KN.robe, KN.robe, KN.robe], { seg, g: [0.9, 1.06] });
    F.ball(0, 8.0, 0.05, 0.55, KN.robe, { ws: seg, hs: 5 });
    F.lathe(0, 8.35, 0, [[0.5, 0], [0.62, 0.45], [0.5, 0.5]], CITY.gold, { seg: 8, top: false });
    for (const s of [-1, 1]) F.rod([s * 0.85, 6.9, 0], [s * 2.0, 6.0, 0.4], 0.2, KN.robe, { seg: 5 });
  });
}

landmark('konstanzHafen', {
  places: ['Konstanz'], slot: 'skyline', title: 'Hafen',
  spins: [{ at: [26, 3.4, -50], axis: 'y', speed: TAU / 240, make: (b) => robedFigure(b, 13) }],
}, (b) => {
  const { F, G, W } = b;
  const near = !b.lod;
  const C = KN;
  // Uferkai vorn, See dahinter, rechts die Mole mit Leuchtturm und Figur, links das Konzilgebäude
  F.box(0, 0, -3, 120, 0.9, 6, C.quay, { g: [0.9, 1.02] });
  W.poolRect(10, 0.2, -36, 100, 60, C.water, { rings: 0.06 });
  F.box(10, -1, -36, 100.4, 1.0, 60.4, 0x6f9fb8);
  F.box(-55, 0, -30, 30, 0.9, 48, C.quay, { g: [0.9, 1.02] });
  // Konzilgebäude: Steinsockel, riesiges Walmdach mit kleinen Gauben
  F.box(-52, 0.9, -26, 22, 11, 36, C.wall, { g: [0.86, 1.03] });
  b.hip(-52, 11.9, -26, 22, 36, 13, C.roof, { oe: 0.5 });
  b.at(-41, 0, -26, Math.PI / 2, () => {
    for (let i = 0; i < 6; i++) for (const y of [3, 7]) G.rect(-14 + i * 5.6, y, 0.03, 1.4, 2.2, C.pane, { licht: b.brennt(i, y) });
  });
  b.at(-52, 0, -8, 0, () => {
    for (let i = 0; i < 4; i++) for (const y of [3, 7]) G.rect(-7.5 + i * 5, y, 0.03, 1.4, 2.2, C.pane, { licht: b.brennt(i, y) });
    G.extrude(arch(0, 2.6, 0.9, 3.6, near ? 8 : 5), 0.02, 0.03, 0x5a4a3c, { caps: 'f', sides: false });
  });
  if (near) for (let i = 0; i < 3; i++) {
    F.box(-52 + (i - 1) * 7, 17, -14.6, 1.6, 1.6, 2.4, C.roof);
    G.rect(-52 + (i - 1) * 7, 17.3, -13.38, 0.9, 0.9, C.pane);
  }
  // Mole: vom rechten Ufer hinaus und nach links gebogen, am Kopf die Figur, daneben der kleine Leuchtturm
  F.box(44, 0, -24, 8, 2.2, 42, C.quay, { g: [0.88, 1.02] });
  F.box(33, 0, -48, 30, 2.2, 8, C.quay, { g: [0.88, 1.02] });
  F.cyl(26, 0, -50, 4.2, 4.2, 3.4, C.quayDark, { seg: near ? 16 : 10 });
  F.cyl(40, 2.2, -50, 1.6, 1.4, 11, 0xf3efe6, { seg: 10, top: false });
  F.cyl(40, 13.2, -50, 2.0, 2.0, 0.5, 0x5f7d6a, { seg: 10 });
  G.lathe(40, 13.7, -50, [[1.1, 0], [1.1, 1.6]], 0xfff1b8, { seg: 8, top: false, k: 1.1, licht: true });
  b.dach(() => F.lathe(40, 15.3, -50, [[1.5, 0], [0.2, 1.8]], 0x5f7d6a, { seg: 8 }));
  // Boote: ein weißes Fahrgastschiff am Kai, zwei Segelboote
  b.at(4, 0.2, -12, 0, () => {
    F.lathe(0, 0, 0, [[1.6, -0.6], [3.4, 0.6], [3.6, 2.2]], C.boat, { seg: 12, sx: 7, sz: 1, bottom: true });
    F.box(-2, 2.2, 0, 26, 2.6, 5.4, C.boat);
    F.box(-3, 4.8, 0, 16, 2.2, 4.6, C.boat);
    if (near) b.at(0, 0, 2.72, 0, () => { G.rect(-2, 2.9, 0.03, 23, 1.0, C.pane); G.rect(-3, 5.4, -0.38, 14, 0.9, C.pane); });
    F.cyl(3, 7, 0, 0.7, 0.6, 2.2, 0xd8b04e, { seg: 8 });
  });
  for (const [x, z, r] of [[-12, -40, 0.3], [16, -58, -0.5]]) {
    b.at(x, 0.2, z, r, () => {
      F.lathe(0, 0, 0, [[0.6, -0.3], [1.3, 0.5]], C.boat, { seg: 10, sx: 3.2, sz: 1, bottom: true });
      F.cyl(0, 0.5, 0, 0.08, 0.06, 9, C.wood, { seg: 5 });
      G.tri([0.1, 1.4, 0], [0.1, 9.2, 0], [3.6, 1.4, 0], C.sail);
      G.tri([0.1, 1.4, 0], [3.6, 1.4, 0], [0.1, 9.2, 0], C.sail);
    });
  }
  return { w: 140, d: 66.2, h: 28 };
});

// =============================================================================================================
// Kiel: Fähre am Terminal – eine große weiße Skandinavienfähre an der Förde (ohne Reederei-Farben)
// =============================================================================================================
const KI = { hull: 0xf4f2ec, band: 0x2f4f7a, deck: 0xeceae3, win: 0x3f4e60, funnel: 0xf2f0ea, funnelBand: 0x7fb6d8, boat: 0xf08a3c, quay: 0xc6bba7, water: 0x6fb2cf, glass: 0x8fb5cc, steel: 0x9aa1a8 };

landmark('kielFaehre', { places: ['Kiel'], slot: 'skyline', far: true, title: 'Fähre' }, (b) => {
  const { F, G, W } = b;
  const near = !b.lod;
  const C = KI;
  b.xf([0, 0, 0], [0, 0, 0], 0.68, () => {
    // Kai vorn mit Terminal, Förde dahinter
    F.box(0, 0, -6, 200, 1.2, 12, C.quay, { g: [0.9, 1.02] });
    W.poolRect(0, 0.1, -55, 200, 86, C.water, { rings: 0.05 });
    F.box(0, -1.2, -55, 200.4, 1.2, 86.4, 0x5f97b1);
    F.box(-78, 1.2, -6, 34, 9, 10, C.glass, { g: [0.86, 1.05] });
    F.box(-78, 10.2, -6, 35, 0.8, 11, 0xe9e6de);
    if (near) b.at(-78, 0, -1, 0, () => { for (let i = 0; i < 8; i++) G.rect(-15 + i * 4.3, 1.4, 0.03, 0.15, 8.6, 0xe9e6de); });
    F.box(-62.1, 7.9, -15, 3, 3, 16, C.glass);
    // Schiff: Rumpf mit Bug und Heck, Band an der Wasserlinie, Decks, zwei Schornsteine, Rettungsboote
    const L = 170;
    const zs = -30;
    const n = near ? 10 : 6;
    const plan = [];
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI;
      plan.push([L / 2 - 24 + Math.cos(a) * 24, Math.sin(a) * 13 + zs]);
    }
    plan.push([-L / 2 + 2, zs + 13], [-L / 2, zs + 11], [-L / 2, zs - 11], [-L / 2 + 2, zs - 13]);
    loft(F, [[scaleP(plan.map(([x, z]) => [x, z - zs]), 0.93, 0.8).map(([x, z]) => [x, z + zs]), -2], [plan, 4], [plan, 15]], [C.band, C.hull], { g: [0.86, 1.04], smooth: 0.5 });
    F.box(-6, 15, zs, L - 40, 6, 24, C.deck, { g: [0.92, 1.03] });
    F.box(-12, 21, zs, L - 60, 6, 22, C.deck, { g: [0.92, 1.03] });
    F.box(-18, 27, zs, L - 84, 5, 20, C.deck);
    F.box(48, 27, zs, 14, 6, 21, C.deck);
    // Fensterbänder an der Wand ihres Decks (jedes Deck ist je Seite 1 m schmaler als das darunter)
    for (const [x, y, w, z] of [[-8, 8, L - 34, 13], [-8, 16.8, L - 44, 12], [-12, 22.8, L - 64, 11], [-18, 28.6, L - 88, 10]]) b.glasband(x, y, zs + z + 0.05, w, 1.6, C.win, 24);
    b.at(0, 0, zs + 13.02, 0, () => {
      if (near) for (let i = 0; i < 9; i++) F.box(-60 + i * 12, 19.2, -0.2, 7, 1.6, 1.6, C.boat);
    });
    G.rect(48, 30, zs + 10.52, 14, 1.8, C.win);
    for (const x of [-30, -12]) {
      F.rbox(x, 32, zs, 7, 9, 5, 1.6, C.funnel, { seg: 3 });
      F.box(x, 37.5, zs, 7.1, 1.6, 5.1, C.funnelBand);
    }
    F.cyl(48, 33, zs, 0.25, 0.18, 9, C.steel, { seg: 5 }); // Mast auf der Brücke
  });
  return { w: 136, d: 66.6, h: 28 };
});

// =============================================================================================================
// Bodensee: Autofähre vor dem Anleger, sie fährt mit beiden Enden voraus (Fotos in plan/ORTE.md)
// =============================================================================================================
const BO = { rumpf: PAL.marine, weiss: mix(PAL.chalk, 0xffffff, 0.4), deck: 0x9aa39f, scheibe: mix(PAL.glassDark, PAL.ink, 0.4), kai: 0xc6bba7, wasser: 0x79b6c4, grund: 0x5f97a1, putz: 0xe6d3a4, holz: 0x7a5a44, dach: 0x6f5647, stahl: PAL.steel };

/** Fähre um x = 0: Autodeck, darüber der Salon, ganz oben an jedem Ende eine Brücke. */
function autofaehre(b) {
  const { F, G } = b;
  const near = !b.lod;
  const C = BO;
  const beide = (fn) => { fn(-1); fn(1); };
  const plan = [[29, 3.4], [24, 6], [-24, 6], [-29, 3.4], [-29, -3.4], [-24, -6], [24, -6], [29, -3.4]];
  loft(F, [[scaleP(plan, 0.9, 0.86), -0.4], [scaleP(plan, 0.98, 0.98), 1.3], [plan, 2.4]], C.rumpf, { capCol: C.deck });
  F.box(0, 2.4, 0, 46, 3.3, 11.4, C.weiss, { skip: 'b' });
  F.frust(0, 5.7, 0, 41, 10.6, 36, 10, 2.7, C.weiss, { skip: 'b' });
  F.box(0, 5.5, 0, 47.4, 0.24, 11.9, C.weiss, { bottom: true });
  F.box(0, 8.3, 0, 38.4, 0.22, 10.8, C.weiss, { bottom: true });
  beide((s) => {
    // Vorn und hinten: die Klappe steht hoch, dahinter sieht man ins Autodeck
    b.xf([s * 28.4, 2.3, 0], [0, 0, -s * 0.45], 1, () => F.box(0, 0, 0, 0.35, 2.7, 6.2, C.weiss, { bottom: true }));
    b.at(s * 23, 0, 0, s * Math.PI / 2, () => G.rect(0, 2.5, 0.03, 7.6, 2.7, C.scheibe));
    b.at(0, 0, s * 5.7, s > 0 ? 0 : Math.PI, () => { for (let i = 0; i < 7; i++) G.rect((i - 3) * 6.3, 3.3, 0.03, 4.9, 1.4, C.scheibe, { licht: b.brennt(i, 3) }); });
    b.at(0, 0, s * 5.16, s > 0 ? 0 : Math.PI, () => {
      for (let i = 0; i < 10; i++) if (i !== 4 && i !== 5) b.xf([(i - 4.5) * 3.5, 6.3, 0.03], [-0.11, 0, 0], 1, () => G.rect(0, 0, 0, 2.7, 1.2, C.scheibe, { licht: b.brennt(i, 6) }));
      // In der Mitte das rote Wappen mit dem weißen Kreuz
      F.box(0, 6.2, 0.05, 1.5, 1.6, 0.1, 0xd23b34, { skip: 'k', bottom: true });
      F.box(0, 6.88, 0.12, 1, 0.26, 0.08, C.weiss, { skip: 'k', bottom: true });
      F.box(0, 6.5, 0.12, 0.26, 1, 0.08, C.weiss, { skip: 'k', bottom: true });
    });
    // Die Brücke: Fenster rundum unter einem flachen Dach, darauf der Mast
    F.frust(s * 13.6, 8.5, 0, 7.4, 8.6, 5.8, 7.6, 2.7, C.weiss, { skip: 'b' });
    F.box(s * 13.6, 9.6, 0, 6.76, 1.1, 8.24, C.scheibe, { skip: 'tb' });
    F.box(s * 13.6, 11.2, 0, 7, 0.26, 8.6, C.weiss, { bottom: true });
    F.rod([s * 13.6, 11.4, 0], [s * 13, 16.4, 0], 0.16, C.stahl, { seg: 5 });
    F.box(s * 13.2, 14.4, 0, 0.14, 0.14, 3.2, C.stahl, { bottom: true });
    if (near) F.box(s * 13.4 + s * 0.3, 13.2, 0, 0.3, 0.24, 1.9, C.weiss, { bottom: true });
    // Geländer am Sonnendeck
    for (const h of near ? [9.0, 9.45] : [9.45]) F.box(0, h, s * 5.1, 19.4, 0.07, 0.07, C.stahl, { bottom: true });
    if (near) for (let i = 0; i < 11; i++) F.box((i - 5) * 1.92, 8.5, s * 5.1, 0.07, 1, 0.07, C.stahl, { skip: 'b' });
  });
  F.box(0, 10.5, 0, 13, 0.16, 7, 0xd9e2e4, { bottom: true });
  for (const x of [-6, 6]) beide((s) => F.cyl(x, 8.5, s * 3.2, 0.08, 0.08, 2, C.stahl, { seg: 5 }));
}

landmark('bodenseeFaehre', { places: ['Romanshorn', 'Friedrichshafen'], slot: 'skyline', far: true, title: 'Bodenseefähre' }, (b) => {
  const { F, W } = b;
  const near = !b.lod;
  const C = BO;
  // Kai mit dem langen Schuppen, davor das Wasser zwischen niedrigen Ufermauern
  F.box(0, 0, -5, 104, 1.2, 10, C.kai, { g: [0.9, 1.02] });
  F.box(0, -1.2, -34, 104.4, 1.2, 48.4, C.grund);
  W.poolRect(0, 0.1, -34, 104, 48, C.wasser, { rings: 0.05 });
  for (const s of [-1, 1]) F.box(s * 52.4, 0, -34, 0.8, 0.6, 48, C.kai, { skip: 'b' });
  F.box(0, 0, -58.4, 105.6, 0.6, 0.8, C.kai, { skip: 'b' });
  F.box(-30, 1.2, -5.2, 36, 3.8, 6.8, C.putz, { skip: 'b' });
  b.gable(-30, 4.95, -5.2, 36, 6.8, 2.6, C.dach, { oe: 1.1, og: 0.8, giebel: C.putz });
  b.at(-30, 0, -1.8, 0, () => {
    for (let i = 0; i <= 12; i++) F.box((i - 6) * 2.96, 1.2, 0.06, 0.26, 3.8, 0.14, C.holz, { skip: 'kbt' });
    for (const y of [1.3, 3.2, 4.7]) F.box(0, y, 0.05, 35.8, 0.2, 0.12, C.holz, { bottom: true });
    for (let i = 0; i < 12; i++) if (i % 3 !== 1) b.win((i - 5.5) * 2.96, 3.5, 1.9, 1, { frame: C.holz, cross: 2, sill: false });
    for (const i of [1, 4, 7, 10]) F.rect((i - 5.5) * 2.96, 1.25, 0.05, 2.5, 3.3, C.holz);
  });
  // Rechts der Anleger: zwei Türme, dazwischen die Brücke hinab aufs Schiff
  for (const s of [-1, 1]) {
    F.box(38 + s * 3.4, 0, -11.4, 0.9, 7, 0.9, C.stahl, { skip: 'b' });
    F.cyl(38 + s * 5.4, -0.4, -16, 0.4, 0.4, 3.6, C.holz, { seg: 7 });
    if (near) F.rod([38 + s * 3.4, 6.8, -11.4], [38 + s * 2.8, 1.1, -17.6], 0.06, C.stahl, { seg: 4 });
  }
  F.box(38, 7, -11.4, 8, 0.7, 1.1, C.stahl, { bottom: true });
  b.xf([38, 1.05, -10], [-0.06, 0, 0], 1, () => F.box(0, -0.1, -4, 5.8, 0.3, 8, C.stahl, { bottom: true }));
  b.at(4, 0.1, -32, 0, () => autofaehre(b));
  return { w: 105.6, d: 58.8, h: 17 };
});

// =============================================================================================================
// Sylt: rot-weißer Leuchtturm auf der Düne, Strandkörbe (nach research/landmarks/stil-backstein), die Nordsee dahinter
// =============================================================================================================
const SY = { sand: 0xe8d9b5, dune: 0xdcc89d, duneGrass: 0xc4c48c, grass: 0x9fb26a, red: 0xc9473a, white: 0xf4f1ea, black: 0x3c3f45, lantern: 0xfff0b0, sea: 0x6fb6d0, wood: 0xb08a5c, woodDark: 0x8b6b4e };
const WICKER = [0xd2b27a, 0xede3cf, 0xf2d98e, 0xb9c9d2, 0xb9cba3, 0xe5b4a6];
const LINING = [0x5e8fb0, 0xc8694a, 0x6e9a4c];

/** Strandkorb (Ostseeform) nach Spec: Ursprung Mitte des Sockels, offene Seite nach +z. */
export function strandkorb(b, x, z, ry, wick, lining) {
  const { F, G } = b;
  const near = !b.lod;
  b.at(x, 0, z, ry, () => {
    F.box(0, 0, -0.03, 1.2, 0.42, 1.05, SY.wood, { g: [0.86, 1] });
    if (near) for (const s of [-1, 1]) F.box(s * 0.27, 0.3, 0.72, 0.5, 0.14, 0.45, SY.woodDark);
    // Haube: Rücken, nach vorn gerundetes Dach, als Profil quer über die Breite
    const prof = [[-0.55, 0.42], [-0.45, 0.9], [-0.32, 1.3], [-0.08, 1.55], [0.25, 1.62], [0.52, 1.56], [0.52, 1.46], [0.24, 1.5], [-0.04, 1.44], [-0.24, 1.22], [-0.35, 0.86], [-0.43, 0.42]];
    b.at(0, 0, 0, Math.PI / 2, () => F.extrude(prof.map(([zz, y]) => [-zz, y]), -0.6, 0.6, wick, { crease: 0.6 }));
    // Wangen
    for (const s of [-1, 1]) {
      b.at(s * 0.54, 0, 0, Math.PI / 2, () => F.extrude([[0.55, 0.42], [-0.5, 0.42], [-0.5, 1.0], [-0.1, 1.3], [0.25, 1.45], [0.5, 1.45]].map(([zz, y]) => [-zz, y]), -0.06, 0.06, wick));
    }
    if (near) {
      G.rect(0, 0.5, -0.36, 1.0, 0.9, lining);
      F.box(0, 0.42, 0.05, 1.0, 0.12, 0.7, SY.white);
    }
  });
}

landmark('syltLeuchtturm', { places: ['Sylt'], slot: 'skyline', title: 'Leuchtturm' }, function* (b) {
  const { F, G, W } = b;
  const near = !b.lod;
  const C = SY;
  // Düne: sanfter Hügel aus Sand mit Strandhafer, dahinter der Strand und die See
  const ss = (a, b2, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b2 - a)));
    return t * t * (3 - 2 * t);
  };
  const hf = (x, z) => 0.05 + (9 + 1.5 * Math.sin(x * 0.2)) * ss(0, 16, -z) * (1 - ss(30, 46, -z)) * (1 - ss(26, 44, Math.abs(x - 6)));
  const cf = (x, z, y) => {
    const h = y + 4 * (rausch(x / 7, z / 7) - 0.5);
    return h > 6.6 ? C.grass : h > 3.6 ? C.duneGrass : C.dune;
  };
  const netz = yield* gelaende(b, linien([-50, 50, 4]), linien([0, -56, 4]), hf, cf, (x, z) => 0.95 + 0.12 * rausch(x / 8, z / 8 + 4));
  yield;
  // Strandhafer: kleine Büschel auf der Düne
  if (near) for (let i = 0; i < 26; i++) {
    const x = -40 + ((i * 37) % 80) + Math.sin(i * 1.7) * 2;
    const z = -6 - ((i * 23) % 34);
    const y = netz.hoehe(x, z);
    if (y < 2.4 || Math.hypot(x - 8, z + 22) < 6 || Math.hypot(x + 6, z + 18) < 6) continue;
    b.organisch(() => F.cyl(x, y - 0.1, z, 0.55, 0.05, 1.0, i % 3 ? C.grass : C.duneGrass, { seg: 5 }), HECKE);
  }
  F.box(0, 0, -64, 100, 0.12, 16, C.sand, { skip: 'b' });
  W.poolRect(0, 0.08, -90, 120, 36, C.sea, { rings: 0.05 });
  // Leuchtturm: rot-weiße Ringe, Galerie, Laterne, dunkle Haube
  const lx = 8;
  const lz = -22;
  const ly = netz.hoehe(lx, lz) - 0.3;
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const y0 = ly + (i * 26) / bands;
    const r0 = 3.4 - (i * 1.1) / bands;
    F.lathe(lx, y0, lz, [[r0, 0], [r0 - 1.1 / bands, 26 / bands]], i % 2 ? C.white : C.red, { seg: near ? 14 : 8, top: false, g: [0.92, 1.04] });
  }
  F.cyl(lx, ly + 26, lz, 3.4, 3.4, 0.5, C.black, { seg: near ? 14 : 8, bottom: true });
  if (near) F.torus(lx, ly + 27.4, lz, 3.25, 0.06, C.black, { seg: 14, tube: 3 });
  G.lathe(lx, ly + 26.5, lz, [[1.8, 0], [1.8, 2.8]], C.lantern, { seg: near ? 12 : 8, top: false, k: 1.15, licht: true });
  F.kuppel(lx, ly + 29.3, lz, [[2.2, 0], [1.8, 1.0], [0.6, 2.4], [0.3, 3.2]], C.black, { seg: near ? 12 : 8, bottom: true });
  F.ball(lx, ly + 32.7, lz, 0.4, C.black, { ws: 6, hs: 3 });
  b.at(lx, 0, lz + 3.2, 0, () => { G.rect(0, ly + 0.3, 0.03, 1.2, 2.2, 0x5a3a2a); G.rect(0, ly + 9, 0.03, 0.7, 1.0, 0x5e7a8c); });
  // Wärterhäuschen
  const hx = -6;
  const hz = -18;
  const hy = netz.hoehe(hx, hz) - 0.4;
  F.box(hx, hy, hz, 7, 3.2, 6, C.white, { g: [0.9, 1.02] });
  b.gable(hx, hy + 3.2, hz, 7, 6, 3.2, C.red, { axis: 'x', oe: 0.3, og: 0.3, ridge: near });
  for (const s of [-1, 1]) b.at(hx + s * 3.5, 0, hz, (s * Math.PI) / 2, () => F.extrude([[-3, hy + 3.2], [3, hy + 3.2], [0, hy + 6.4]], -0.2, 0, C.white));
  // Strandkörbe in einer Reihe am Strand, Blick zur See
  for (let i = 0; i < (near ? 9 : 6); i++) {
    const x = -34 + i * (near ? 4.2 : 6.3);
    strandkorb(b, x, -62, Math.PI + (i % 3 - 1) * 0.05, WICKER[i % WICKER.length], LINING[i % LINING.length]);
  }
  // (der Turm steht vorn, dorthin zeigt die Sichtlücke)
  return { w: 120, d: 108, h: 43.4, mitte: 22 };
});

// =============================================================================================================
// Wacken: freundliche große Festivalbühne auf dem Acker (Traversen, Boxentürme, Licht), kein Totenkopf, kein Logo
// =============================================================================================================
const WA = { truss: 0x4a4d55, stage: 0x2f3138, black: 0x26282e, field: 0x93ad62, mud: 0x8d7a5a, tent: 0xf3efe6, barrier: 0xb9bec4, screen: 0x34405a, warm: 0xffc46b, heart: 0xe86a5a };

landmark('wackenBuehne', { places: ['Wacken'], slot: 'skyline', far: true, title: 'Festivalbühne' }, (b) => {
  const { F, G, L } = b;
  const near = !b.lod;
  const C = WA;
  // Acker mit Wegen, Bühne mit Dach aus Traversen, Boxentürme, Leinwand mit großem Herz, Zelte, Absperrung
  F.box(0, 0, -36, 110, 0.08, 72, C.field, { skip: 'b' });
  F.box(0, 0.08, -24, 70, 0.06, 18, C.mud);
  const zs = -50;
  F.box(0, 0, zs, 44, 2.2, 18, C.stage);
  F.box(0, 2.2, zs - 7, 44, 18, 4, C.black, { g: [0.9, 1.05] });
  b.at(0, 0, zs - 4.95, 0, () => {
    G.rect(0, 6, 0.03, 20, 11, C.screen);
    // großes Herz auf der Leinwand
    const hp = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * TAU;
      hp.push([Math.pow(Math.sin(t), 3) * 4.2, 11.6 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.27]);
    }
    G.extrude(hp, 0.04, 0.05, C.heart, { caps: 'f', sides: false });
  });
  // Dachtraversen: vier Stützen, Rahmen oben, Querträger
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) F.box(sx * 21, 0, zs + sz * 8.5, 1.2, 24, 1.2, C.truss);
  }
  F.box(0, 24, zs + 8.5, 43.4, 1.2, 1.2, C.truss);
  F.box(0, 24, zs - 8.5, 43.4, 1.2, 1.2, C.truss);
  for (const sx of [-1, 1]) F.box(sx * 21, 24, zs, 1.2, 1.2, 18.2, C.truss);
  F.box(0, 25.2, zs, 44, 1.6, 18.4, C.black);
  if (near) for (let i = -3; i <= 3; i++) F.box(i * 6, 23, zs + 8.5, 0.3, 1.0, 0.3, C.truss);
  // Scheinwerfer (leuchten warm) an der vorderen Traverse
  for (let i = -4; i <= 4; i++) L.ball(i * 4.8, 23.4, zs + 8.2, 0.55, i % 2 ? C.warm : 0xff8fa8, { ws: 6, hs: 4 });
  // Boxentürme neben der Bühne und gehängte Lautsprecher
  for (const s of [-1, 1]) {
    F.box(s * 27, 0, zs + 4, 6, 14, 6, C.black, { g: [0.9, 1.05] });
    F.box(s * 23.5, 12, zs + 8, 2.4, 9, 2.4, C.black);
    if (near) b.at(s * 27, 0, zs + 7.02, 0, () => { for (let k = 0; k < 3; k++) G.disc(0, 3 + k * 4, 0.03, 1.4, 0x4b4f58, { seg: 12 }); });
  }
  // Absperrung vor der Bühne, Zelte am Rand
  F.box(0, 0, zs + 14, 46, 1.2, 0.4, C.barrier);
  for (const [x, z] of [[-44, -18], [-44, -36], [44, -22]]) {
    F.box(x, 0, z, 10, 2.6, 8, C.tent);
    b.gable(x, 2.6, z, 10, 8, 2.4, C.tent, { axis: 'x', oe: 0.2, og: 0.2, ridge: false });
  }
  return { w: 110, d: 72, h: 26.8 };
});

// =============================================================================================================
// Helgoland: Lange Anna – roter Felsturm vor dem Klippenrand, Brandung, die Nordsee ringsum
// =============================================================================================================
const HE = { rock: 0xb4583f, rock2: 0xc86a4c, rockDark: 0x8f4433, grass: 0x8fb46a, sea: 0x5fa8c8, foam: 0xf3f6f7, bird: 0xf6f4ee };

landmark('langeAnna', { places: ['Helgoland'], slot: 'skyline', far: true, title: 'Lange Anna' }, (b) => {
  const { F, G, W } = b;
  const near = !b.lod;
  const C = HE;
  W.poolRect(0, 0.1, -50, 130, 100, C.sea, { rings: 0.05 });
  F.box(0, -1.2, -50, 130.4, 1.2, 100.4, 0x4f8fae);
  // Klippe rechts: Schichten nach oben schmaler, grüne Hochfläche
  const cliff = [[2, -30], [60, -26], [64, -96], [10, -98], [-6, -72], [-4, -44]];
  // jede Kante bekommt zwei Zwischenpunkte, quer versetzt; jede Schicht anders (Abbrüche, Rinnen)
  const jag = (pts, amp, seed) => pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = (q[1] - p[1]) / l;
    const nz = -(q[0] - p[0]) / l;
    const out = [p];
    for (const t of [0.34, 0.68]) {
      const o = amp * Math.sin(seed + i * 2.7 + t * 9.1);
      out.push([p[0] + (q[0] - p[0]) * t + nx * o, p[1] + (q[1] - p[1]) * t + nz * o]);
    }
    return out;
  });
  const lay = (k) => jag(cliff.map(([x, z]) => [x + (x < 20 ? k * 0.6 : -k * 0.2), z]), 2.2, k * 0.8);
  loft(F, [[lay(0), 0], [lay(2), 12], [lay(3), 24], [lay(5), 38], [lay(6), 46]], [C.rockDark, C.rock, C.rock2, C.rock], { g: [0.8, 1.04], capCol: C.grass });
  if (near) for (const y of [12, 24, 38]) loft(F, [[grow(lay(y / 8), 0.3), y - 0.4], [grow(lay(y / 8), 0.3), y]], C.rock2, { top: false });
  // Lange Anna: freistehender Felsturm, unten breiter, oben gekappt, mit grüner Kappe
  const sx = -26;
  const sz = -46;
  const stack = (k, rx, rz) => ngon(9, 1, 0.4, 0, 0, 0, 0).map(([x, z], i) => [sx + x * rx * k * (1 + 0.1 * Math.sin(i * 2.3 + rx)), sz + z * rz * k * (1 + 0.1 * Math.cos(i * 1.9 + rz))]);
  loft(F, [[stack(1, 9, 7), 0], [stack(1, 8, 6.4), 14], [stack(1, 7, 5.6), 30], [stack(1, 6.2, 4.6), 42], [stack(1, 5.4, 4.0), 47]], [C.rockDark, C.rock, C.rock2, C.rock], { g: [0.8, 1.06], capCol: C.grass });
  // Brandung um den Fuß von Turm und Klippe
  W.pool(sx, 0.18, sz, 11, C.foam, { r0: 8.5, rings: 0.4, seg: near ? 20 : 10 });
  if (near) for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    G.disc(sx + Math.cos(a) * (6 + (i % 3)), 20 + (i * 7) % 24, sz + 5.6 + 0.2 * (i % 2), 0.35, C.bird, { seg: 6 });
  }
  return { w: 130, d: 100, h: 47 };
});

// =============================================================================================================
// Alpen: Gipfel mit Gipfelkreuz (Fels, Schnee, Almwiese; schlichtes Holzkreuz)
// =============================================================================================================
landmark('alpenGipfel', { places: ['Schwangau'], slot: 'skyline', far: true, title: 'Gipfelkreuz' }, alpenberg);

// =============================================================================================================
// Sammelsätze: Kirmes (Riesenrad, Karussell, Achterbahn), Zeche, Flughafen, Burg auf dem Berg
// =============================================================================================================
const FAIR = { steel: 0xe9e4da, steelDark: 0x9aa1a8, red: 0xe5483a, yellow: 0xf2c94a, blue: 0x5a9bd8, mint: 0x7cc9b4, pink: 0xf29ab4, wood: 0xb98a5a, ground: 0xd9c9a6, lamp: 0xfff1b8 };
const GONDOLA = [FAIR.red, FAIR.yellow, FAIR.blue, FAIR.mint, FAIR.pink, 0xf08a2c];

/** Lampe auf dem Rummel: ein kleiner Oktaeder, nah und fern gleich groß, damit beim Heranfahren nichts springt. */
const birne = (b, x, y, z, r, col = FAIR.lamp) => b.L.ball(x, y, z, r, col, { ws: 4, hs: 2, flat: true });

/**
 * Riesenrad (dreht sich um z): zwei Kränze, Speichen, n Gondeln als Trommeln längs der Achse (sehen in jeder Lage gleich
 * aus), auf Kranz und Speichen vorn bunte Lämpchen.
 */
export function wheelRotor(b, R, n, o = {}) {
  const { F } = b;
  const near = !b.lod;
  const col = o.col ?? FAIR.steel;
  const hw = o.hw ?? 1.3;
  for (const z of [-hw, hw]) {
    b.xf([0, 0, z], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, R, near ? 0.32 : 0.45, col, { seg: near ? 32 : 18, tube: near ? 4 : 3 }));
    const sp = near ? n : n / 2;
    for (let i = 0; i < sp; i++) {
      const a = (i / sp) * TAU;
      F.rod([0, 0, z], [Math.cos(a) * R, Math.sin(a) * R, z], near ? 0.1 : 0.16, col, { seg: 4 });
    }
  }
  b.xf([0, 0, -hw - 0.4], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 1.0, 1.0, 2 * hw + 0.8, FAIR.steelDark, { seg: 10 }));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.PI / n;
    const x = Math.cos(a) * (R + 1.1);
    const y = Math.sin(a) * (R + 1.1);
    b.xf([x, y, -hw + 0.1], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 1.25, 1.25, 2 * hw - 0.2, GONDOLA[i % GONDOLA.length], { seg: near ? 12 : 8 }));
    if (near) b.G.disc(x, y, hw - 0.08, 0.75, 0x6f8fa8, { seg: 10 });
    const c = (i / n) * TAU;
    for (let k = 1; k < 5; k++) birne(b, (Math.cos(c) * R * k) / 5, (Math.sin(c) * R * k) / 5, hw + 0.35, 0.36, GONDOLA[(k + i) % GONDOLA.length]);
  }
  for (let i = 0; i < 3 * n; i++) birne(b, Math.cos((i / (3 * n)) * TAU) * R, Math.sin((i / (3 * n)) * TAU) * R, hw + 0.5, 0.4);
}

/** Gestell des Riesenrads: zwei A-Böcke bis zur Nabe in Höhe hy, Kasse unten. */
export function wheelStand(b, x, z, hy, hw, col) {
  const { F } = b;
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) F.rod([x + k * hy * 0.42, 0, z + s * (hw + 1.4)], [x, hy, z + s * (hw + 0.4)], 0.45, col, { seg: 6 });
    F.rod([x - hy * 0.3, hy * 0.28, z + s * (hw + 1.2)], [x + hy * 0.3, hy * 0.28, z + s * (hw + 1.2)], 0.25, col, { seg: 4 });
  }
}

landmark('kirmes', {
  places: ['Herne'], slot: 'skyline', far: true, title: 'Rummel',
  spins: [
    { at: [-30, 24.5, -40], axis: 'z', speed: TAU / 70, make: (b) => wheelRotor(b, 20, 16) },
    { at: [16, 0, -22], axis: 'y', speed: TAU / 14, make: (b) => carousel(b) },
  ],
}, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  // Platz aus festem Sand, Riesenrad-Gestell, Achterbahn hinten rechts, Buden vorn
  F.box(0, 0, -36, 120, 0.1, 72, FAIR.ground, { skip: 'b' });
  wheelStand(b, -30, -40, 24.5, 1.3, FAIR.steel);
  F.box(-30, 0, -32, 6, 2.6, 3, FAIR.red);
  b.gable(-30, 2.6, -32, 6, 3, 1.2, FAIR.yellow, { axis: 'x', oe: 0.3, og: 0.3, ridge: false, giebel: FAIR.red });
  // Achterbahn: ein Rundkurs mit zwei Hügeln, Schienen als Rohre, Stützen
  const N = near ? 40 : 20;
  const bahn = (t) => [34 + Math.cos(t) * 20, 3 + 13 * Math.max(0, Math.sin(t * 2 + 0.6)) ** 1.5 + 5 * Math.max(0, -Math.cos(t)), -48 + Math.sin(t) * 12];
  const path = Array.from({ length: N }, (_, i) => bahn((i / N) * TAU));
  for (let i = 0; i < 40; i++) {
    const [x, y, z] = bahn((i / 40) * TAU);
    birne(b, x, y + 0.55, z, 0.3, GONDOLA[i % GONDOLA.length]);
  }
  for (let i = 0; i < N; i++) {
    const p = path[i];
    const q = path[(i + 1) % N];
    for (const s of [-0.6, 0.6]) {
      const dx = q[0] - p[0];
      const dz = q[2] - p[2];
      const l = Math.hypot(dx, dz) || 1;
      const ox = (-dz / l) * s;
      const oz = (dx / l) * s;
      F.rod([p[0] + ox, p[1], p[2] + oz], [q[0] + ox, q[1], q[2] + oz], 0.16, FAIR.red, { seg: 4 });
    }
    if (i % (near ? 3 : 4) === 0) F.rod([p[0], 0, p[2]], [p[0], p[1] - 0.2, p[2]], 0.18, FAIR.steelDark, { seg: 4 });
  }
  // Wagenzug auf dem höchsten Punkt
  const top = path.reduce((a, q) => (q[1] > a[1] ? q : a), path[0]);
  for (let k = 0; k < 3; k++) F.rbox(top[0] - 1.2 + k * 1.3, top[1] + 0.2, top[2], 1.2, 0.9, 1.6, 0.3, GONDOLA[k], { bottom: true });
  // Buden mit gestreiften Dächern, Lichterketten
  for (let i = 0; i < 5; i++) {
    const x = -46 + i * 12.5;
    const z = -8 - (i % 2) * 3;
    F.box(x, 0, z, 7.9, 2.6, 4, i % 2 ? 0xf4efe4 : 0xfff3d6);
    const n = near ? 8 : 4;
    for (let k = 0; k < n; k++) {
      b.at(x - 4 + (k + 0.5) * (8 / n), 0, z, 0, () => b.gable(0, 2.6, 0, 8 / n, 4.6, 1.2, k % 2 ? 0xffffff : GONDOLA[i % GONDOLA.length], { glatt: true, axis: 'z', oe: 0, og: 0.3, ridge: false, t: 0.1 }));
    }
    G.rect(x, 0.9, z + 2.02, 7, 1.0, 0x5e4a3c, { licht: true });
    for (let k = 0; k < 6; k++) birne(b, x - 3.5 + k * 1.4, 2.5, z + 2.3, 0.18);
  }
  return { w: 120, d: 72, h: 46 };
});

/** Karussell (dreht um y): Plattform, Mittelsäule, gestreiftes Zeltdach, Pferdchen an Stangen. */
function carousel(b) {
  const { F } = b;
  const near = !b.lod;
  const R = 8;
  F.cyl(0, 0, 0, R, R, 0.6, 0xf4efe4, { seg: near ? 24 : 12 });
  F.cyl(0, 0.6, 0, 1.4, 1.4, 5.2, FAIR.yellow, { seg: 10, top: false });
  const n = near ? 12 : 8;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU;
    const a1 = ((i + 1) / n) * TAU;
    // Zeltdach mit Untersicht, Volant außen und innen: Man schaut von der Straße zu ihm hinauf (Code-Audit 6)
    F.lathe(0, 5.6, 0, [[R + 0.6, 0], [R * 0.5, 2.0], [0.4, 3.4]], i % 2 ? 0xffffff : FAIR.red, { seg: 3, a0, a1, top: false, bottom: true });
    F.lathe(0, 5.0, 0, [[R + 0.6, 0], [R + 0.6, 0.6]], i % 2 ? FAIR.red : 0xffffff, { seg: 3, a0, a1, top: false });
    F.lathe(0, 5.0, 0, [[R + 0.58, 0.6], [R + 0.58, 0]], i % 2 ? FAIR.red : 0xffffff, { seg: 3, a0, a1, top: false, k: 0.8 });
  }
  F.ball(0, 9.0, 0, 0.5, FAIR.yellow, { ws: 6, hs: 4 });
  const m = near ? 10 : 6;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * TAU;
    const x = Math.cos(a) * (R - 1.6);
    const z = Math.sin(a) * (R - 1.6);
    F.cyl(x, 0.6, z, 0.07, 0.07, 4.4, 0xe0b552, { seg: 4, top: false });
    const y = 1.6 + (i % 2) * 0.5;
    b.at(x, y, z, -a, () => {
      F.ball(0, 0, 0, 0.5, GONDOLA[i % GONDOLA.length], { ws: 6, hs: 4, sx: 0.6, sz: 1.5 });
      F.ball(0, 0.45, 0.65, 0.28, GONDOLA[i % GONDOLA.length], { ws: 6, hs: 3 });
    });
  }
  for (let i = 0; i < 16; i++) birne(b, Math.cos((i / 16) * TAU) * (R + 0.7), 5.1, Math.sin((i / 16) * TAU) * (R + 0.7), 0.22);
}

// --- Zeche: Doppelbock-Förderturm (rot), Maschinenhalle aus Backstein mit Stahlfachwerk, Schornstein, Kühlturm
const ZE = { red: 0xa8432f, redDark: 0x86372a, brick: 0xa5553f, frame: 0x5e3a30, glass: 0x6f8496, concrete: 0xcfc9bc, chimney: 0x9e5a44, ground: 0xb7b1a5, wheel: 0x5a5f66 };

/** Seilscheibe (dreht um x) mit Kranz, Speichen, Nabe. */
function sheave(b, r) {
  const { F } = b;
  const near = !b.lod;
  b.xf([0, 0, 0], [0, 0, Math.PI / 2], 1, () => F.torus(0, 0, 0, r, 0.22, ZE.wheel, { seg: near ? 20 : 12, tube: 3 }));
  for (let i = 0; i < (near ? 6 : 3); i++) {
    const a = (i / (near ? 6 : 3)) * Math.PI;
    F.rod([0, Math.cos(a) * r, Math.sin(a) * r], [0, -Math.cos(a) * r, -Math.sin(a) * r], 0.08, ZE.wheel, { seg: 3 });
  }
}

landmark('zeche', {
  places: ['Essen', 'Gelsenkirchen', 'Bottrop', 'Bochum', 'Herne', 'Duisburg', 'Recklinghausen', 'Gladbeck', 'Oberhausen'], slot: 'skyline', far: true, title: 'Zeche', strahler: 0, backstein: [ZE.brick],
  spins: [
    { at: [-4, 52, -26], axis: 'x', speed: 0.5, make: (b) => ((b.licht = -52), sheave(b, 3.4)) },
    { at: [4, 52, -26], axis: 'x', speed: -0.5, make: (b) => ((b.licht = -52), sheave(b, 3.4)) },
  ],
}, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const C = ZE;
  F.box(0, 0, -38, 150, 0.1, 76, C.ground, { skip: 'b' });
  // Förderturm: vier Stiele, Riegel, Kopf mit den Scheiben, schräger Bock nach hinten
  const tz = -26;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(sx * 6, 0, tz + sz * 4, 1.2, 50, 1.2, C.red, { g: [0.86, 1.04] });
  for (let y = 8; y < 50; y += 8) {
    for (const sz of [-1, 1]) F.box(0, y, tz + sz * 4, 13, 0.7, 0.7, C.redDark);
    for (const sx of [-1, 1]) F.box(sx * 6, y, tz, 0.7, 0.7, 8.6, C.redDark);
  }
  F.box(0, 49, tz, 14, 2.4, 10, C.red, { g: [0.9, 1.05] });
  for (const sx of [-1, 1]) F.rod([sx * 6, 0, tz - 34], [sx * 5, 50, tz - 3], 0.9, C.red, { seg: 4 });
  F.rod([-6, 0, tz - 34], [6, 0, tz - 34], 0.5, C.redDark, { seg: 4 });
  for (const y of [14, 30]) {
    const k = 1 - y / 50;
    F.rod([-6 + (1 - k) * 1, y, tz - 3 - 31 * k], [6 - (1 - k) * 1, y, tz - 3 - 31 * k], 0.35, C.redDark, { seg: 4 });
  }
  // Maschinenhalle vorn: Backstein in Stahlrahmen (Kubus mit Raster), Fensterbänder
  const hall = (x, z, w, h, d) => {
    F.box(x, 0, z, w, h, d, C.brick, { g: [0.84, 1.02] });
    F.box(x, h, z, w + 0.4, 0.6, d + 0.4, C.frame);
    b.at(x, 0, z + d / 2, 0, () => {
      const n = Math.round(w / 4);
      for (let i = 0; i <= n; i++) G.rect(-w / 2 + (i * w) / n, 0, 0.02, 0.35, h, C.frame);
      for (const y of [h * 0.33, h * 0.66]) G.rect(0, y, 0.02, w, 0.3, C.frame);
      for (let i = 0; i < n; i++) G.rect(-w / 2 + ((i + 0.5) * w) / n, h * 0.4, 0.03, w / n - 1.4, h * 0.22, C.glass, { licht: b.brennt(i, 0) });
    });
  };
  hall(-30, -18, 34, 14, 16);
  hall(30, -14, 26, 10, 12);
  hall(0, -6, 18, 7, 6);
  // Schornstein und Kühlturm
  F.cyl(50, 0, -44, 3.2, 2.2, 58, C.chimney, { seg: near ? 12 : 8, g: [0.86, 1.05] });
  if (near) for (const y of [20, 40, 56]) F.cyl(50, y, -44, 3.2 - (y / 58) * 1.0 + 0.15, 3.2 - (y / 58) * 1.0 + 0.15, 0.6, C.redDark, { seg: 12 });
  F.lathe(-46, 0, -50, [[15, 0], [12.5, 12], [10.8, 26], [11.4, 34], [12.2, 38]], C.concrete, { seg: near ? 24 : 12, top: false, g: [0.84, 1.05] });
  F.lathe(-46, 0.5, -50, [[11.6, 37.4], [10.6, 26.5], [11.9, 12.4], [14.4, 0.5]].map(([r, y]) => [r, y]), mix(C.concrete, 0x000000, 0.25), { seg: near ? 24 : 12, top: false });
  return { w: 150, d: 76, h: 58 };
});

// --- Flughafen: Terminal mit Glasfront und geschwungenem Dach, Tower, ein knuffiges Frachtflugzeug auf dem Vorfeld
const AIR = { glass: 0x8fb5cc, glassDark: 0x5f7f99, roof: 0xe9e6de, concrete: 0xd4d0c6, apron: 0xb9b6ae, mark: 0xf2d24a, white: 0xf6f4ee, tail: 0x5a9bd8, belly: 0xc9ced3, prop: 0x4a4f57 };

/** Knuffiges Frachtflugzeug: dicker Rumpf (Nase nach +x), Schulterdecker, zwei Propellertriebwerke, hohes Leitwerk. */
export function cargoPlane(b, x, z, ry) {
  const { F, G } = b;
  const near = !b.lod;
  b.at(x, 0, z, ry, () => {
    b.xf([0, 3.4, 0], [0, 0, -Math.PI / 2], 1, () => F.lathe(0, -15, 0, [[0.6, 0], [2.6, 2.2], [3.0, 6], [3.0, 20], [2.4, 25], [1.0, 29], [0.3, 30]], [AIR.white, AIR.white, AIR.white, AIR.white, AIR.white, AIR.white], { seg: near ? 14 : 8, bottom: true, g: [0.92, 1.04] }));
    F.box(4, 5.6, 0, 6, 0.5, 34, AIR.white, { g: [0.9, 1.03] });
    for (const s of [-1, 1]) {
      b.xf([5.2, 5.0, s * 7.5], [0, 0, -Math.PI / 2], 1, () => F.lathe(0, -2.5, 0, [[0.4, 0], [1.1, 0.8], [1.1, 4.2], [0.6, 5.2]], AIR.belly, { seg: near ? 10 : 6, bottom: true }));
      if (near) {
        F.box(8.0, 4.0, s * 7.5, 0.12, 2.6, 0.35, AIR.prop);
        F.box(8.0, 5.0, s * 7.5, 0.12, 0.35, 2.6, AIR.prop);
      }
      F.box(1, 0, s * 2.2, 0.5, 1.5, 0.5, AIR.prop);
      F.cyl(1, 0.6, s * 2.2, 0.6, 0.6, 0.5, 0x3a3f47, { seg: 8 });
    }
    F.box(-13, 4.5, 0, 4, 7.5, 0.5, AIR.tail, { g: [0.9, 1.05] });
    F.box(-13.4, 11.4, 0, 3.6, 0.4, 10, AIR.white);
    F.box(-13, 3.6, 0, 2, 1.2, 0.5, AIR.white);
    b.at(13.2, 0, 0, Math.PI / 2, () => G.rect(0, 4.1, 0.02, 1.7, 0.5, AIR.glassDark));
    for (const s of [-1, 1]) b.at(11, 0, s * 2.12, s > 0 ? 0 : Math.PI, () => G.rect(0, 4.0, 0.02, 1.4, 0.55, AIR.glassDark));
    if (near) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.at(6 - i * 3, 0, s * 3.0, s > 0 ? 0 : Math.PI, () => G.disc(0, 3.6, 0.02, 0.32, AIR.glassDark, { seg: 8 }));
    F.box(9, 0, 0, 0.4, 1.4, 0.4, AIR.prop);
    F.cyl(9, 0.5, 0, 0.5, 0.5, 0.4, 0x3a3f47, { seg: 8 });
  });
}

landmark('flughafen', { places: ['Weeze', 'Hahn', 'Memmingen', 'Lahr'], slot: 'skyline', far: true, title: 'Flughafen' }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const C = AIR;
  F.box(0, 0, -45, 170, 0.1, 90, C.apron, { skip: 'b' });
  if (near) for (let i = 0; i < 6; i++) G.rect(-60 + i * 24, 0.11, -62, 0.4, 0.01, C.mark);
  // Terminal: Glasfront, weißes geschwungenes Dach (Wellenprofil quer)
  const tz = -14;
  F.box(-20, 0, tz, 90, 11, 20, C.glass, { g: [0.88, 1.06], skip: 'f' });
  b.at(-20, 0, tz + 10, 0, () => {
    // (nachts brennt in manchen Feldern der Halle Licht)
    for (const [y, h] of [[0, 5.5], [5.5, 5.5]]) b.glasband(0, y, 0, 90, h, C.glass, 18);
  });
  b.at(-20, 0, tz + 10.02, 0, () => {
    for (let i = 0; i <= 18; i++) G.rect(-45 + i * 5, 0, 0.02, 0.3, 11, C.roof);
    G.rect(0, 5.4, 0.03, 90, 0.4, C.roof);
  });
  b.at(-20, 0, tz, Math.PI / 2, () => b.dach(() => F.extrude([[-12, 11], [-8, 13.4], [0, 14.6], [8, 13.4], [12, 11], [12, 10.4], [-12, 10.4]], -46, 46, C.roof, { g: [0.88, 1.04], crease: 0.6 })));
  // Fluggastbrücken
  for (const x of [-48, -20, 8]) F.box(x, 4, tz - 16, 3, 2.8, 12, C.concrete);
  // Tower: Schaft, Kanzel aus Glas, Dach mit Antenne
  F.cyl(45, 0, -22, 2.6, 2.3, 30, C.concrete, { seg: near ? 12 : 8, g: [0.86, 1.04] });
  F.lathe(45, 30, -22, [[2.4, 0], [5.2, 1.6], [5.2, 2.2]], C.concrete, { seg: 10, top: false });
  b.G.lathe(45, 32.2, -22, [[5.2, 0], [5.6, 3.2]], C.glassDark, { seg: 10, top: false, licht: true });
  b.dach(() => F.lathe(45, 35.4, -22, [[6.0, 0], [5.6, 0.6], [1.0, 1.2]], C.white, { seg: 10, bottom: true }));
  F.cyl(45, 36.6, -22, 0.12, 0.08, 6, C.prop, { seg: 4 });
  // Flugzeug auf dem Vorfeld
  cargoPlane(b, 20, -56, 0.35);
  // Gepäckwagen und kleiner Schlepper
  if (near) for (let i = 0; i < 3; i++) F.box(2 + i * 3, 0, -40, 2.4, 1.3, 1.6, i ? 0xf4efe4 : C.mark);
  return { w: 170, d: 90, h: 43 };
});

burgen();

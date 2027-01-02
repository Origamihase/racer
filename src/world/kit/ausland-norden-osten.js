// Stadt-Baukasten, Teil Wahrzeichen im Ausland: Kopenhagen, der Norden (Stockholm, Oslo, Helsinki, Polarkreis), Valletta, Dublin, Krakau, Prag, Brüssel,
// Amman/Petra, Jerewan, Teneriffa und Kapstadt.
// Aus abroad.js gelöst; dieselben Regeln wie dort. abroad.js ruft die Teile der Reihe nach auf und reicht die Werkzeuge
// von landmarks.js (T) und die Helfer der Teile davor herein.
import { PAL, CITY, mix, textPanel, fitFont } from './citycore.js';
import { wort } from '../../aufschriften/sprachen.js';
import { ALP, bewalde, gelaende, linien, rausch } from './berge.js';
import { arch } from './town.js';
import { DECKE } from './palette.js';
import { ballTree } from './parts.js';
import { frei } from './stil.js';
import { RENTIER, tierNetz } from './tiere.js';
import { TAU, ss, around } from './wahrzeichen-formen.js';

/** Meldet die Stücke dieses Teils an (T: Werkzeuge und Helfer), gibt die Helfer zurück, die spätere Teile brauchen. */
export function registerNordenOsten(T) {
  const { landmark, loft, spire, chamfer, ngon, dial, gothicSpire, pinnacle, lancet, palm, houseRow, waterFront, darkArch } = T;
  // Kopenhagen: bunte Hafenhäuser am Kanal mit alten Holzschiffen
  // ===========================================================================================================
  const NYH = { water: 0x6fa9c2, bed: 0x4f8aa8, quay: 0xc2b8a8, wood: 0x9a7350, deck: 0xc49a6c, mast: 0xb08a5c, sail: 0xf2ece0, trim: 0xf4efe4, hulls: [0x3f6fa8, 0xb5443a, 0x3f7a5a, 0x4c5058] };
  const NYH_ROW = [[7, 13, 0xf2c94a, 'x'], [6, 15.5, 0xe9894a, 'z'], [8, 12.5, 0x6f9fd0, 'x'], [5.5, 14, 0xd8574a, 'z'], [7.5, 16, 0xf6e7c8, 'x'], [6, 13.5, 0xf2b8a0, 'z'], [7, 15, 0x7fbfa0, 'x'], [6.5, 12, 0xf2c94a, 'z'], [8, 14.5, 0xb0b8c8, 'x']];
  /** Altes Holzschiff längs x um (x, z), Wasserlinie bei y: runder Rumpf, Deck, ein oder zwei Masten mit gerefften Segeln. */
  function woodBoat(b, x, y, z, len, hull, masts = 1) {
    const { F } = b;
    const near = !b.lod;
    const C = NYH;
    const sx = len / 2.6;
    F.lathe(x, y - 0.5, z, [[0.25, 0], [1.0, 0.5], [1.3, 1.35], [1.14, 1.45], [1.1, 1.25]], [hull, hull, C.trim, C.wood, C.deck], { seg: near ? 14 : 8, sx });
    if (near) F.box(x - len * 0.18, y + 0.75, z, len * 0.22, 0.7, 1.2, C.wood);
    for (let m = 0; m < masts; m++) {
      const mx = x + (masts === 1 ? 0.1 : (m - 0.5) * len * 0.38);
      const mh = 8.5 - m * 1.5;
      F.cyl(mx, y + 0.75, z, 0.13, 0.07, mh, C.mast, { seg: 5 });
      F.rod([mx, y + 2.4, z], [mx + len * 0.3, y + 2.0, z], 0.07, C.mast, { seg: 4, caps: near });
      F.rod([mx, y + 2.6, z], [mx + len * 0.28, y + 2.25, z], 0.18, C.sail, { seg: 5, caps: near });
      if (near) F.rod([mx, y + 0.75 + mh, z], [x + len * 0.48, y + 1.0, z], 0.035, C.mast, { seg: 3 });
    }
  }
  const nyhavn = (b) => {
    const { F } = b;
    const C = NYH;
    waterFront(b, 64, -20, C);
    F.box(0, -1.2, -27, 64, 2.4, 14, C.quay, { skip: 'b' });
    houseRow(b, -30.75, -24, NYH_ROW, { y: 1.2, d: 10, fh: 3.1 });
    woodBoat(b, -18, 0.3, -9, 11, C.hulls[0], 2);
    woodBoat(b, 2, 0.3, -15.5, 9, C.hulls[1], 1);
    woodBoat(b, 19, 0.3, -9.5, 10, C.hulls[2], 1);
    return { w: 64, d: 34, h: 23 };
  };
  // (in Kopenhagen steht am Platz die Kirche neben dem Gefionbrunnen, ortsbild-alban.js, der Hafen liegt dort dahinter)
  landmark('nyhavn', { places: [], slot: 'square', title: 'Bunte Hafenhäuser' }, nyhavn);
  landmark('nyhavnHinten', { places: ['Kopenhagen'], slot: 'skyline', title: 'Bunte Hafenhäuser', strahler: 0 }, nyhavn);
  // ===========================================================================================================
  // Norden: Stockholm (Rathaus mit drei Kronen), Oslo (Oper), Helsinki (weiße Kathedrale), Polarkreis
  // ===========================================================================================================
  const STO = { brick: 0xb05a40, brickDark: 0x93492f, brickLight: 0xc77a5c, copper: 0x7fb39c, copperDark: 0x5f9a86, gold: 0xe6c25a, water: 0x6fa9c2, bed: 0x4f8aa8, quay: 0xc9bfae, pane: 0x4c5562, dark: 0x5a4038, lawn: 0x8fbf63 };
  /** Krone aus Gold (Reif mit fünf Zacken) um (x, y, z), Radius r. */
  function crown(b, x, y, z, r) {
    const { G } = b;
    G.lathe(x, y, z, [[r, 0], [r * 1.12, r * 0.55]], STO.gold, { seg: 8, top: false, bottom: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      G.cyl(x + Math.sin(a) * r * 1.05, y + r * 0.5, z + Math.cos(a) * r * 1.05, r * 0.16, 0.02, r * 0.55, STO.gold, { seg: 4 });
    }
  }
  landmark('stadshuset', { places: ['Stockholm'], slot: 'skyline', title: 'Rathaus mit drei Kronen', strahler: 0, backstein: [STO.brick] }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = STO;
    waterFront(b, 100, -24, C);
    F.box(0, -1.2, -55, 100, 2.6, 62, C.quay, { skip: 'b' });
    const y0 = 1.4;
    // langer Ziegelbau mit Kupferdach, unten zum Wasser eine Bogenhalle
    F.box(-10, y0, -52, 60, 20, 34, C.brick, { g: [0.86, 1.04], skip: 'tb' });
    b.hip(-10, y0 + 20, -52, 60, 34, 7, C.copper, { oe: 0.5 });
    b.at(-10, 0, -35, 0, () => {
      for (let i = 0; i < 9; i++) darkArch(b, -26 + i * 6.5, y0, 3.4, 5.2, C.dark);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) {
        const x = -27.3 + i * 4.2;
        if (near) G.rect(x, y0 + 8.2 + r * 5.6, 0.02, 1.5, 3.3, C.brickLight);
        darkArch(b, x, y0 + 8.4 + r * 5.6, 1.1, 2.9, C.pane);
      }
    });
    // Turm an der Ecke: Ziegelschaft, Glockenstube, Kupferhaube, Spitze mit drei goldenen Kronen
    const tx = 28;
    const tz = -42;
    loft(F, [[chamfer(13, 13, 0, tx, tz), y0], [chamfer(12, 12, 0, tx, tz), y0 + 62]], C.brick, { g: [0.84, 1.04], top: false });
    F.box(tx, y0 + 62, tz, 13, 1.2, 13, C.brickLight);
    F.box(tx, y0 + 63.2, tz, 11, 7, 11, C.brick, { skip: 'b' });
    around(b, tx, tz, 11, 11, () => {
      for (const x of [-3, 0, 3]) darkArch(b, x, y0 + 63.6, 1.8, 5.6, C.dark);
    });
    F.box(tx, y0 + 70.2, tz, 12.4, 0.8, 12.4, C.copperDark);
    F.kuppel(tx, y0 + 71, tz, [[5.8, 0], [5.0, 2.4], [3.0, 4.4], [1.6, 5.4], [1.0, 6.4], [0.5, 9.8]], C.copper, { seg: near ? 12 : 8, g: [0.88, 1.06] });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4;
      F.rod([tx, y0 + 80.4, tz], [tx + Math.sin(a) * 1.0, y0 + 81.4, tz + Math.cos(a) * 1.0], 0.12, C.gold, { seg: 4 });
      crown(b, tx + Math.sin(a) * 1.0, y0 + 81.4, tz + Math.cos(a) * 1.0, 0.75);
    }
    // Schaft verjüngt sich von 6,5 auf 6 m halbe Breite: Fenster und Uhr folgen der Wand
    const face = (y) => tz + 6.5 - (0.5 * (y - y0)) / 62;
    b.at(tx, 0, face(y0 + 56), 0, () => dial(b, 0, y0 + 56, 2.0));
    for (let k = 0; k < 6; k++) b.at(tx, 0, face(y0 + 9.7 + k * 7.6), 0, () => G.rect(0, y0 + 8 + k * 7.6, 0.03, 1.2, 3.4, C.pane));
    // Garten mit Bäumchen zwischen Bau und Wasser
    F.box(-10, y0, -30, 60, 0.08, 9, C.lawn, { skip: 'b' });
    if (near) for (let i = 0; i < 6; i++) ballTree(b, -36 + i * 10, y0 + 0.08, -29.5, 1.6, 4.6, PAL.crown[i % 2]);
    return { w: 100, d: 86, h: 84 };
  });

  const OSL = { marble: 0xf2f1ec, marbleDark: 0xdcdad3, glass: 0x8fb0c4, alu: 0xe0e2e2, aluDark: 0xc4c8cb, water: 0x6fa9c2, bed: 0x4f8aa8, quay: 0xd6d3cb, coat: [0xd2453a, 0xf2c94a, 0x3f7ab8, 0x3f8f5a, 0xf08a3a] };
  landmark('operaOslo', { places: ['Oslo'], slot: 'skyline', title: 'Weißes Opernhaus' }, (b) => {
    const { F, G, W } = b;
    const near = !b.lod;
    const C = OSL;
    // Fjord vorn; das weiße Dach steigt aus dem Wasser bis 16 m, links fällt es seitlich ab, rechts das Glasfoyer
    F.box(0, -1.2, -13, 120, 0.8, 26, C.bed, { skip: 'b' });
    W.poolRect(0, 0.3, -13, 120, 26, C.water, { rings: 0.03 });
    F.box(0, -1.2, -56, 120, 1.6, 60, C.quay, { skip: 'b' });
    b.at(-10, 0, 0, Math.PI / 2, () => F.extrude([[10, 0], [42, 16], [70, 16], [70, 0]], -30, 30, C.marble, { g: [0.94, 1.04] }));
    F.extrude([[-58, 0.1], [-40, 0.1], [-40, 16]], -70, -42, C.marbleDark, { g: [0.94, 1.04] });
    F.box(30, 15.4, -48, 20, 0.6, 44, C.marble);
    F.box(30, 0.4, -50, 20, 15, 40, C.marbleDark, { skip: 'fbt' });
    b.at(30, 0, -30, 0, () => {
      G.rect(0, 0.4, 0, 20, 15, C.glass, { g: [1.12, 0.78], licht: true }); // (das Foyer leuchtet abends)
      if (near) for (let i = 1; i < 8; i++) G.rect(-10 + i * 2.5, 0.4, 0.02, 0.16, 15, C.aluDark);
    });
    // Bühnenturm mit senkrechten Lamellen
    F.box(0, 16, -58, 24, 16, 18, C.alu, { g: [0.9, 1.04], skip: 'b' });
    b.at(0, 0, -49, 0, () => { for (let i = 0; i < 11; i++) G.rect(-10 + i * 2, 17, 0.02, 0.5, 14, C.aluDark); });
    // Leute auf dem Dach (Spaziergänger in bunten Jacken)
    if (near) for (let i = 0; i < 9; i++) {
      const x = -34 + i * 6.4 + (i % 2) * 1.5;
      const z = -16 - ((i * 7) % 24);
      const y = Math.min(16, (-z - 10) * 0.5);
      F.cyl(x, y, z, 0.28, 0.24, 1.2, C.coat[i % C.coat.length], { seg: 6 });
      F.ball(x, y + 1.45, z, 0.24, 0xf0c8a8, { ws: 6, hs: 4 });
    }
    return { w: 120, d: 86, h: 32 };
  });

  const HEL = { white: 0xffffff, whiteDark: 0xefede8, kapitell: 0xd9d5cb, lamelle: 0xdcdedd, statue: 0xe9e1cf, green: 0x6f9f8c, dach: 0x7ba394, gold: 0xe6c25a, step: 0xc2ad9c, plaza: 0xcfc6b6, pane: 0x5c6a78, tuer: 0x916945, rand: 0x343e45, blatt: 0xa2c2bf, hals: 0x4f6a62 };
  // Maße in Metern wie am Bau: Grundriss aus OpenStreetMap, Höhen aus dem Foto vom Senatsplatz (plan/ORTE.md). Alles zusammen steht 0,837-mal so groß
  // im Spiel, damit der Dom mit 51 statt 61 m Breite und 57 statt 68 m Höhe auf seine Terrasse passt, ohne gestaucht zu sein (#680).
  const HEL_M = 0.837;
  const HEL_MITTE = [0, 6.45, -51.5]; // die Terrasse unter der Kuppel
  /** Fenster mit Sprossen vor einer Wand (Ebene z = 0). Die Lagen liegen auch von weitem auseinander. */
  function domfenster(b, x, y, w, h, n = 3) {
    b.G.rect(x, y, 0.1, w, h, HEL.pane);
    if (b.lod) return;
    b.F.rect(x, y, 0.16, 0.12, h, HEL.white);
    for (let k = 1; k < n; k++) b.F.rect(x, y + h * k / n, 0.19, w, 0.1, HEL.white);
  }
  /** Einer der vier gleichen Arme des Kreuzes, nach +z: Mauer, Vorhalle mit sechs Säulen und Giebel, Dächer und drei Apostel. */
  function domarm(b) {
    const { F } = b;
    const near = !b.lod;
    const C = HEL;
    for (const i of [0, 1, 2]) F.box(0, 0, 25.9 - i * 0.25, 26.2 - i, 0.25 * (i + 1), 9.2 - i * 0.5, C.step, { skip: 'b' });
    F.box(0, 0, 17.4, 20.6, 12.2, 15, C.white, { g: [0.97, 1.05], skip: 'bk' });
    F.box(0, 0, 17.5, 21.1, 1.5, 15.3, C.whiteDark, { skip: 'bk' });
    // Säulen: in der Mitte ist der Abstand größer
    for (const x of [-10.2, -6.3, -2.4, 2.4, 6.3, 10.2]) {
      F.cyl(x, 0.75, 28.2, 0.6, 0.5, near ? 10.2 : 11.4, C.white, { seg: near ? 12 : 6, top: false });
      if (near) F.lathe(x, 10.9, 28.2, [[0.5, 0], [0.64, 0.4], [0.86, 1.25]], C.kapitell, { seg: 8, top: false });
    }
    // Gebälk und Giebel
    F.box(0, 12.1, 20, 21.9, 2.3, 17.9, C.white, { bottom: true, skip: 'k' });
    F.box(0, 14.3, 20, 23.5, 0.6, 19, C.whiteDark, { bottom: true, skip: 'k' });
    const dreieck = e => [[-11.7 + e * 6.16, 14.8 + e], [11.7 - e * 6.16, 14.8 + e], [0, 18.7 - e * 1.05]];
    F.extrude(dreieck(0), 21.5, 28.5, C.white, { g: [0.95, 1.05] });
    F.extrude(dreieck(0.02), 28.5, 29.45, C.whiteDark, { holes: [dreieck(0.55)] });
    const first = [[-12, 14.85], [0, 18.82], [12, 14.85]];
    b.dach(() => F.extrude([...first, ...first.map(([x, y]) => [x, y + 0.2]).reverse()], 21.5, 29.8, C.dach));
    // Dahinter der Aufsatz mit seinem Walmdach, daneben die schmalen Dächer über dem Gesims
    b.dach(() => F.box(0, 14.9, 16.5, 23.3, 0.12, 11, C.dach, { skip: 'bk' }));
    F.box(0, 14.9, 18.1, 19.2, 2.8, 13.2, C.white, { skip: 'bk' });
    b.dach(() => loft(F, [[[[-9.9, 25], [9.9, 25], [9.9, 11.3], [-9.9, 11.3]], 17.65], [[[-0.2, 18], [0.2, 18], [0.2, 11.3], [-0.2, 11.3]], 20.7]], C.dach, { bottom: true }));
    // Oben am Mittelbau ein halbrundes Fensterhäuschen
    F.cyl(0, 17.8, 11.6, 3.3, 3.3, 3.3, C.white, { seg: near ? 14 : 8, top: false });
    b.G.cyl(0, 21.05, 11.6, 3.2, 3.2, 1.35, C.pane, { seg: near ? 14 : 8, top: false });
    b.dach(() => F.lathe(0, 22.35, 11.6, [[3.6, 0], [3.5, 0.2], [0.3, 1.1]], C.dach, { seg: near ? 14 : 8, bottom: true }));
    // Die Wand hinter den Säulen: Tür, Oberlicht, heller Rahmen, darüber ein Bildfeld
    b.at(0, 0, 24.9, 0, () => {
      for (const s of [-1, 1]) F.box(s * 1.55, 0.75, 0.1, 0.5, 5.6, 0.44, C.whiteDark, { skip: 'bk' });
      F.box(0, 6.2, 0.15, 4.1, 0.55, 0.7, C.whiteDark, { bottom: true, skip: 'k' });
      F.rect(0, 0.75, 0.1, 2.6, 3.1, C.tuer);
      F.box(0, 3.8, 0.1, 2.6, 0.22, 0.34, C.whiteDark, { bottom: true, skip: 'k' });
      domfenster(b, 0, 4, 2.6, 2.1, 2);
      if (!near) return;
      F.rect(0, 0.75, 0.16, 0.12, 3.1, 0x654730);
      F.box(0, 8.7, 0.02, 4.4, 1.4, 0.16, C.whiteDark, { bottom: true, skip: 'k' });
      for (const s of [-1, 1]) {
        F.box(s * 5, 8.7, 0.02, 2, 1.4, 0.16, C.whiteDark, { bottom: true, skip: 'k' });
        for (const x of [3.3, 6.7, 10]) F.box(s * x, 0.75, 0, 0.9, 11.4, 0.36, C.white, { skip: 'btk' });
      }
    });
    // An beiden Seiten: eine Achse mit zwei Fenstern, dann zwei Pfeiler
    for (const s of [-1, 1]) b.at(s * 10.3, 0, 0, s * Math.PI / 2, () => {
      const u = z => -s * z;
      domfenster(b, u(18.5), 2, 1.6, 3.7, 4);
      domfenster(b, u(18.5), 8.5, 1.6, 1.6, 2);
      F.box(u(18.5), 5.95, 0.1, 2.3, 0.3, 0.75, C.whiteDark, { bottom: true, skip: 'k' });
      if (near) F.box(u(18.5), 8, 0.05, 2.1, 0.25, 0.34, C.whiteDark, { bottom: true, skip: 'k' });
      for (const z of [20.9, 24.25]) {
        F.box(u(z), 1.5, 0, 1.25, 10.6, 0.5, C.white, { skip: 'btk' });
        if (near) F.box(u(z), 10.9, 0.05, 1.45, 1.2, 0.64, C.kapitell, { bottom: true, skip: 'tk' });
      }
    });
    // Zinkfiguren der Apostel auf dem First und an beiden Ecken des Giebels
    for (const [x, y] of [[0, 19.05], [-10.9, 15.25], [10.9, 15.25]]) {
      F.box(x, y - 0.35, 28.9, 1.15, 0.75, 1.15, C.dach, { skip: 'b' });
      b.organisch(() => {
        F.lathe(x, y + 0.35, 28.9, [[0.52, 0], [0.5, 0.35], [0.4, 1.3], [0.55, 1.75], [0.5, 1.98], [0.17, 2.14]], C.statue, { seg: near ? 8 : 4, sz: 0.72 });
        if (near) for (const s of [-1, 1]) F.rod([x + s * 0.5, y + 2.15, 28.9], [x + s * 0.18, y + 1.75, 29.38], 0.13, C.statue, { seg: 5, caps: true });
        F.ball(x, y + 2.72, 28.93, 0.25, C.statue, { ws: near ? 7 : 4, hs: near ? 5 : 2 });
      });
    }
  }
  /** Eines der vier Ecktürmchen: Schaft mit Bogennische und Giebel an jeder Seite, Aufsatz, grüne Kuppel mit goldenen Sternen. */
  function domturm(b) {
    const { F } = b;
    const near = !b.lod;
    const C = HEL;
    F.box(0, 14.9, 0, 6.7, 2.5, 6.7, C.white, { skip: 'b' });
    F.box(0, 17.3, 0, 6, 7, 6, C.white, { skip: 'b' });
    F.box(0, 24.2, 0, 6.9, 0.7, 6.9, C.whiteDark, { bottom: true });
    for (const k of [0, 1, 2, 3]) b.at(0, 0, 0, k * Math.PI / 2, () => {
      for (const s of [-1, 1]) F.box(s * 2.6, 17.35, 3, 0.85, 5.7, 0.4, C.white, { skip: 'btk' });
      if (near) for (const s of [-1, 1]) F.box(s * 2.6, 23, 3.05, 1, 0.9, 0.5, C.kapitell, { bottom: true, skip: 'k' });
      F.extrude(arch(0, 2.9, 17.8, 4.9, near ? 8 : 5), 2.9, 3.12, C.whiteDark, { caps: 'f' });
      F.extrude(arch(0, 2.1, 17.8, 4.4, near ? 8 : 5), 3.12, 3.2, C.lamelle, { caps: 'f', sides: false });
      F.extrude([[-3.45, 24.9], [3.45, 24.9], [0, 26.2]], 2.6, k % 2 ? 3.45 : 3.42, C.whiteDark, { caps: 'f' });
    });
    F.box(0, 24.9, 0, 5.5, 3.5, 5.5, C.white, { skip: 'b' });
    F.box(0, 28.35, 0, 5.8, 0.2, 5.8, C.whiteDark, { bottom: true });
    F.cyl(0, 28.5, 0, 2.62, 2.62, 0.55, C.white, { seg: near ? 16 : 10, top: false });
    F.kuppel(0, 29, 0, [[2.7, 0], [2.62, 0.9], [2.25, 2.1], [1.5, 3.15], [0.55, 3.75], [0.3, 3.95]], C.green, { seg: near ? 16 : 10, bottom: true });
    F.ball(0, 33.3, 0, 0.45, C.gold, { ws: 8, hs: 6 });
    F.box(0, 33.6, 0, 0.18, 2.4, 0.18, C.gold, { skip: 'b' });
    F.box(0, 34.9, 0, 0.95, 0.18, 0.16, C.gold, { bottom: true });
    if (near) for (let k = 0; k < 12; k++) {
      const a = (k + 0.5) * TAU / 12;
      const [r, h] = k % 2 ? [2.6, 1.1] : [2.2, 2.25];
      F.ball(Math.sin(a) * r, 29 + h, Math.cos(a) * r, 0.17, C.gold, { ws: 4, hs: 2 });
    }
  }
  landmark('helsinkiDom', { places: ['Helsinki'], slot: 'skyline', far: true, title: 'Weiße Kathedrale', strahler: 0 }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = HEL;
    F.box(0, 0, -45, 80, 0.12, 90, C.plaza, { skip: 'b' });
    // breite Freitreppe hinauf zur Terrasse
    const hoch = HEL_MITTE[1] / 14;
    for (let i = 0; i < 14; i++) F.box(0, 0, -4 - i * 1.2 - 0.6, 52, (i + 1) * hoch, 1.2, C.step, { skip: 'b' });
    // (mit Vorderseite: Die Treppe ist schmaler als die Terrasse, links und rechts davon sah man sonst in sie hinein)
    F.box(0, 0, -50.4, 70, HEL_MITTE[1], 59.2, C.step, { skip: 'b' });
    b.xf(HEL_MITTE, [0, 0, 0], HEL_M, () => {
      for (const k of [0, 1, 2, 3]) b.at(0, 0, 0, k * Math.PI / 2, () => domarm(b));
      // Zwischen den Armen stehen vier Eckbauten mit breiten Pfeilern, darauf die Türmchen
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const ecke = (y, h, e, farbe, o) => F.box(sx * (9 + e) / 2, y, sz * (9 + e) / 2, e - 9, h, e - 9, farbe, o);
        ecke(0, 12.2, 16, C.white, { g: [0.97, 1.05], skip: 'b' });
        ecke(0, 1.5, 16.28, C.whiteDark, { skip: 'b' });
        F.box(sx * 15.4, 1.4, sz * 15.4, 1.5, 10.8, 1.5, C.white, { skip: 'tb' });
        if (near) F.box(sx * 15.4, 10.9, sz * 15.4, 1.72, 1.2, 1.72, C.kapitell, { bottom: true, skip: 't' });
        ecke(12.1, 2.3, 16.4, C.white);
        ecke(14.3, 0.6, 17.1, C.whiteDark);
        b.dach(() => ecke(14.9, 0.12, 17, C.dach, { skip: 'b' }));
        b.at(sx * 13.05, 0, sz * 13.05, 0, () => domturm(b));
      }
      // Der Mittelbau mit seiner Brüstung zwischen den Türmchen
      F.box(0, 12, 0, 23, 13.3, 23, C.white, { skip: 'tb' });
      F.box(0, 25.2, 0, 23.6, 0.5, 23.6, C.whiteDark, { bottom: true });
      b.dach(() => loft(F, [[[[-11.2, 11.2], [11.2, 11.2], [11.2, -11.2], [-11.2, -11.2]], 25.68], [[[-7, 7], [7, 7], [7, -7], [-7, -7]], 27.3]], C.dach, { bottom: true }));
      for (const k of [0, 1, 2, 3]) b.at(0, 0, 0, k * Math.PI / 2, () => {
        F.box(0, 25.7, 11.45, 19.9, 0.25, 0.5, C.whiteDark, { skip: 'b' });
        F.box(0, 26.75, 11.45, 19.9, 0.25, 0.5, C.whiteDark, { bottom: true });
        for (const u of [-5.4, 0, 5.4]) F.box(u, 25.9, 11.45, 1, 0.9, 0.42, C.white, { skip: 'tb' });
        if (near) for (let i = 0; i < 26; i++) { const u = -9.375 + i * 0.75; if (i % 7 > 0 && i % 7 < 7) F.box(u, 25.9, 11.45, 0.28, 0.9, 0.28, C.white, { skip: 'tbk' }); }
      });
      // Runder Sockel, darauf der Tambour mit zwölf Säulen. Genau über jeder Tür sitzt eine Uhr zwischen zwei Säulen
      const seg = near ? 32 : 20;
      F.lathe(0, 25.4, 0, [[8, 0], [8, 0.5], [7.75, 0.7], [7.75, 5.4], [7.95, 5.6], [7.95, 6.1]], C.white, { seg, g: [0.98, 1.05] });
      F.cyl(0, 31.4, 0, 6.75, 6.75, 9.3, C.white, { seg: 12, a0: -TAU / 24, top: false, facet: true, g: [0.98, 1.05] });
      const rm = 6.75 * Math.cos(Math.PI / 12);
      for (let i = 0; i < 12; i++) {
        const am = i / 12 * TAU;
        const a = am + TAU / 24;
        F.cyl(Math.sin(a) * 7.05, 31.45, Math.cos(a) * 7.05, 0.5, 0.43, near ? 8 : 9.2, C.white, { seg: near ? 8 : 5, top: false });
        if (near) F.lathe(Math.sin(a) * 7.05, 39.4, Math.cos(a) * 7.05, [[0.43, 0], [0.54, 0.4], [0.7, 1.2]], C.kapitell, { seg: 7, top: false });
        b.at(Math.sin(am) * rm, 0, Math.cos(am) * rm, am, () => {
          domfenster(b, 0, 32.4, 1.7, 3.3, 4);
          F.box(0, 36, 0.06, 2.1, 0.3, 0.4, C.whiteDark, { bottom: true, skip: 'k' });
          if (i % 3) { domfenster(b, 0, 36.9, 1.3, 1.4, 2); return; }
          F.disc(0, 38.1, 0.1, 1.12, C.rand, { seg: near ? 20 : 10 });
          F.disc(0, 38.1, 0.16, 0.97, C.blatt, { seg: near ? 20 : 10 });
          F.rect(0, 38.03, 0.22, 0.14, 0.78, C.rand);
          F.rect(-0.38, 38.03, 0.25, 0.72, 0.14, C.rand);
        });
      }
      F.lathe(0, 40.6, 0, [[7.55, 0], [7.55, 1.1], [7.8, 1.3], [8.3, 1.9], [8.3, 2.5]], [C.white, C.white, C.whiteDark, C.whiteDark], { seg, bottom: true });
      F.lathe(0, 43, 0, [[7.5, 0], [7.3, 0.5], [7.3, 2.3], [7.05, 2.5]], C.white, { seg });
      // Die Kuppel, darauf ohne Laterne ein dunkler Hals mit goldener Kugel und Kreuz
      F.kuppel(0, 45.4, 0, [[6.9, 0], [6.75, 1.5], [6.15, 3.2], [5.1, 4.9], [3.6, 6.4], [1.9, 7.35], [1.2, 7.6]], C.green, { seg, g: [0.9, 1.06], bottom: true });
      F.lathe(0, 52.9, 0, [[1.25, 0], [0.9, 0.7], [0.85, 1.7], [1.15, 1.95], [1.1, 2.2], [0.3, 2.9]], C.hals, { seg: 10, bottom: true });
      F.ball(0, 56.5, 0, 0.85, C.gold, { ws: 10, hs: 8 });
      F.box(0, 57.2, 0, 0.3, 3.2, 0.3, C.gold, { skip: 'b' });
      F.box(0, 59, 0, 1.5, 0.3, 0.28, C.gold, { bottom: true });
    });
    return { w: 80, d: 90, h: 57 };
  });

  const ARC = { snow: 0xeef3f7, snowShade: 0xdfe7ee, line: 0x3f6fa8, log: 0xb5443a, logDark: 0x93382f, white: 0xf6f2ea, roof: 0x5a4a44, pine: 0x3f6f4f, pine2: 0x4f7f5a, fur: 0x8a6448, post: 0x8a6448, lamp: 0xffd98a, boards: [0xd2453a, 0xf2c94a, 0x3f7ab8, 0x3f8f5a] };
  /** Fichte mit Schnee: drei Kegel, jeder mit weißer Kappe. */
  function snowSpruce(b, x, z, h) {
    const { F } = b;
    const seg = b.lod ? 6 : 9;
    F.cyl(x, 0.1, z, 0.22, 0.18, h * 0.2, ARC.fur, { seg: 5, top: false });
    for (let i = 0; i < 3; i++) {
      const y = h * (0.15 + i * 0.25);
      const r = h * (0.3 - i * 0.075);
      F.lathe(x, y, z, [[r, 0], [r * 0.45, h * 0.24], [0.05, h * 0.36]], [i % 2 ? ARC.pine : ARC.pine2, ARC.snow], { seg, bottom: true });
    }
  }
  landmark('polarkreis', {
    places: ['Rovaniemi'], slot: 'square', title: 'Polarkreis',
    extras: (kit) => {
      const m = textPanel(kit.core, 'sign:polarkreis', 3.6, 1.2, 512, (ctx, cw, ch) => {
        ctx.fillStyle = '#fdfbf5';
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#2f5f9e';
        ctx.fillRect(8, 8, cw - 16, ch - 16);
        ctx.fillStyle = '#fdfbf5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fitFont(ctx, wort('Polarkreis'), Math.round(ch * 0.4), cw - 60);
        ctx.fillText(wort('Polarkreis'), cw / 2, ch * 0.38);
        fitFont(ctx, '66° 33′ N', Math.round(ch * 0.26), cw - 60);
        ctx.fillText('66° 33′ N', cw / 2, ch * 0.74);
      });
      m.position.set(-9, 3.05, -5.9);
      // zwei Rentiere im Schnee neben der Hütte (tiere.js), ein Netz aus Plüsch
      return [m, tierNetz(kit.core, [[-3.5, -14, 0.3], [-1, -19.5, 2.6]].map(([x, z, ry]) => ({ name: 'rentier', x, y: 0.15, z, ry: ry + Math.PI / 2, farben: RENTIER })))];
    },
  }, (b) => {
    const { F, G, L } = b;
    const near = !b.lod;
    const C = ARC;
    F.box(0, 0, -12, 40, 0.15, 24, C.snow, { skip: 'b', g: [0.96, 1.02] });
    // die Linie quer über den Platz, darüber das Schild auf zwei Pfosten
    F.box(0, 0.15, -6, 40, 0.03, 0.5, C.line, { skip: 'b' });
    for (const x of [-10.9, -7.1]) F.cyl(x, 0.15, -6.25, 0.13, 0.12, 3.5, C.post, { seg: 6 });
    F.box(-9, 2.32, -6, 3.9, 1.46, 0.16, C.white);
    F.box(-9, 3.78, -6, 4.2, 0.12, 0.4, C.snow);
    // rote Blockhütte mit Schneedach, warmen Fenstern, Kranz und Laternen
    const hx = 7;
    const hz = -16;
    F.box(hx, 0.15, hz, 10, 3.6, 7, C.log, { g: [0.86, 1.04], skip: 'tb' });
    b.at(hx, 0, hz, Math.PI / 2, () => F.extrude([[-3.5, 3.75], [3.5, 3.75], [0, 6.3]], -5, 5, C.log));
    b.gable(hx, 3.75, hz, 10, 7, 2.55, C.snow, { axis: 'x', oe: 0.5, og: 0.4, t: 0.4, ridge: false, soffit: C.roof });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(hx + sx * 4.92, 0.15, hz + sz * 3.42, 0.3, 3.6, 0.3, C.white);
    F.box(hx + 2.6, 5.2, hz - 1, 0.8, 1.8, 0.8, C.logDark);
    F.box(hx + 2.6, 7.0, hz - 1, 1.0, 0.25, 1.0, C.snow);
    b.at(hx, 0, hz + 3.5, 0, () => {
      if (near) for (let i = 1; i < 9; i++) G.rect(0, 0.15 + i * 0.42, 0.015, 9.6, 0.05, C.logDark);
      G.rect(0, 0.15, 0.03, 1.3, 2.3, C.white);
      G.rect(0, 0.15, 0.05, 1.05, 2.15, C.roof);
      for (const x of [-3, 3]) {
        G.rect(x, 1.35, 0.03, 1.5, 1.3, C.white);
        (L ?? G).rect(x, 1.45, 0.05, 1.3, 1.1, C.lamp);
      }
      if (near) {
        b.xf([0, 2.0, 0.12], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.32, 0.09, C.pine, { seg: 10, tube: 4 }));
        F.ball(0, 1.72, 0.2, 0.08, C.log, { ws: 5, hs: 3 });
        for (const x of [-1.0, 1.0]) (L ?? F).ball(x, 2.4, 0.13, 0.14, C.lamp, { ws: 6, hs: 4 });
      }
    });
    for (const [x, z, h] of [[-17, -19, 7], [-14, -21.2, 8.5], [15, -21, 7.5], [17.5, -17, 6], [-18, -11, 5.5], [1.5, -21.8, 6.5]]) snowSpruce(b, x, z, h);
    // Wegweiser mit bunten Pfeilen (ohne Schrift)
    F.cyl(-15, 0.15, -6.5, 0.12, 0.1, 3.2, C.post, { seg: 6 });
    if (near) C.boards.forEach((c, i) => b.at(-15, 0, -6.5, i * 1.3 + 0.4, () => F.extrude([[0, 0], [1.3, 0], [1.6, 0.18], [1.3, 0.36], [0, 0.36]].map(([px, py]) => [px, 1.6 + i * 0.42 + py]), -0.04, 0.04, c)));
    return { w: 40, d: 24, h: 9 };
  });

  // ===========================================================================================================
  // Valletta (Bastionen am Hafen), Dublin (bunte Türen), Krakau, Prag, Brüssel (Atomium)
  // ===========================================================================================================
  const MAL = { stone: 0xe2c992, stoneDark: 0xc9ac72, stoneLight: 0xf0deb2, dome: 0xa7b0b3, water: 0x5fa8c8, bed: 0x3f88a8, quay: 0xd9c49a, pane: 0x5a5f66, dark: 0x6a5a48, balcony: [0x3f7a5a, 0x2f5f8a, 0xb5443a, 0x4c8f8a, 0xe2a63a], luzzu: [0x3f6fa8, 0xf2c94a, 0xd2453a, 0x5f9a5a] };
  landmark('valletta', { places: ['Valletta'], slot: 'skyline', far: true, title: 'Bastionen am Hafen', strahler: 0, quader: [MAL.stone, MAL.stoneDark, MAL.stoneLight], nah: true }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = MAL;
    waterFront(b, 130, -28, C);
    // geböschte Mauer aus dem Hafen bis 22 m, zwei spitze Bastionen mit Wachhäuschen, oben die Stadt
    F.frust(0, -1.2, -36, 130, 16, 130, 10, 23.2, C.stone, { g: [0.84, 1.04], skip: 'b' });
    F.box(0, -1.2, -66, 129.8, 23.2, 50, C.stoneDark, { skip: 'bf' });
    const top = 22;
    for (const bx of [-38, 30]) {
      const ring = (k) => [[bx - 12 + k, -36], [bx + 12 - k, -36], [bx + 12 - k, -26 - k * 0.6], [bx, -18 - k * 1.4], [bx - 12 + k, -26 - k * 0.6]];
      loft(F, [[ring(0), -1.2], [ring(2.2), top + 0.6]], C.stone, { g: [0.84, 1.04], capCol: C.stoneLight });
      const tipZ = -18 - 2.2 * 1.4 - 0.9;
      F.cyl(bx, top + 0.6, tipZ, 1.1, 1.1, 2.6, C.stoneLight, { seg: near ? 10 : 6, top: false });
      F.lathe(bx, top + 3.2, tipZ, [[1.3, 0], [1.0, 0.8], [0.2, 1.4]], C.stone, { seg: near ? 10 : 6, bottom: true });
      if (near) b.at(bx, 0, tipZ + 1.1, 0, () => G.rect(0, top + 1.6, 0.02, 0.4, 0.8, C.dark));
    }
    // Häuserzeile oben mit bunten geschlossenen Holzbalkonen
    const list = [];
    for (let i = 0, w = 0; w < 104; i++) {
      const hw = 6 + ((i * 5) % 3) * 1.5;
      list.push([hw, 9 + ((i * 7) % 4) * 1.6, mix(C.stoneLight, 0xffffff, ((i * 3) % 4) * 0.08), 'flat']);
      w += hw;
    }
    const total = list.reduce((a, l) => a + l[0], 0);
    let x = -total / 2;
    houseRow(b, x, -33, list, { y: top, d: 10, trim: C.stoneLight, pane: C.pane, door: C.balcony[1] });
    let nb = 0;
    for (const [w] of list) {
      const n = w >= 7.5 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const bx = x + (w / (n + 1)) * (k + 1);
        const col = C.balcony[(nb++ * 3) % C.balcony.length];
        F.box(bx, top + 3.6, -32.4, 2.2, 2.6, 1.2, col, { g: [0.86, 1.05] });
        G.rect(bx, top + 4.4, -31.78, 1.7, 1.3, C.pane, { g: [1.1, 0.8], licht: b.brennt(bx, top) });
      }
      x += w;
    }
    // Kuppelkirche links, schlanker Turm rechts
    F.box(-14, top, -64, 18, 14, 24, C.stone, { g: [0.86, 1.04], skip: 'b' });
    F.cyl(-14, top + 14, -62, 6.4, 6.4, 6, C.stoneLight, { seg: near ? 16 : 10, top: false });
    F.kuppel(-14, top + 20, -62, [[7.0, 0], [6.6, 2.6], [5.0, 5.6], [2.6, 7.6], [1.0, 8.2]], C.dome, { seg: near ? 16 : 10, g: [0.86, 1.08], bottom: true });
    F.cyl(-14, top + 28.2, -62, 1.0, 0.9, 2.4, C.stoneLight, { seg: 8 });
    F.kuppel(-14, top + 30.6, -62, [[1.2, 0], [0.2, 1.6]], C.dome, { seg: 8, bottom: true });
    F.box(16, top, -58, 5, 22, 5, C.stoneLight, { g: [0.88, 1.04], skip: 'b' });
    spire(F, ngon(8, 2.9, Math.PI / 8, 0, 0, 16, -58), top + 22, top + 40, C.stoneLight, { ax: 16, az: -58, bottom: true });
    // zwei bunte Fischerboote
    for (const [bx, bz, k] of [[-10, -12, 0], [14, -18, 1]]) {
      woodBoat(b, bx, 0.3, bz, 7.5, C.luzzu[k * 2], 0);
      if (near) for (const s of [-1, 1]) F.box(bx + s * 3.6, 0.9, bz, 0.25, 1.4, 0.25, C.luzzu[k * 2 + 1]);
    }
    return { w: 130, d: 91, h: 63 };
  });

  const DUB = { brick: 0xa85a44, white: 0xf4efe6, rail: 0x45494f, stone: 0xd6cdbd, step: 0xc9bfae, fan: 0xf3e6b8, pane: 0x4c5562, doors: [0xd2453a, 0xf2c94a, 0x3f7ab8, 0x3f8f5a, 0x8a5aa8, 0xf08a3a] };
  // sechs Reihenhäuser aus Ziegel, jedes etwas heller oder dunkler
  const DUB_HAUS = [0, 1, 2, 3, 4, 5].map((i) => mix(DUB.brick, i % 2 ? 0xffffff : 0x000000, 0.06 + (i % 3) * 0.03));
  landmark('georgianDoors', { places: ['Dublin'], slot: 'square', title: 'Bunte Haustüren', backstein: DUB_HAUS }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = DUB;
    F.box(0, 0, -7, 46, 0.12, 14, C.stone, { skip: 'b' });
    // jedes Haus mit anders gestrichener Tür unter einem Fächerfenster
    const hw = 7.4;
    const fz = -3.2;
    for (let i = 0; i < 6; i++) {
      const x = -hw * 2.5 + i * hw;
      const brick = DUB_HAUS[i];
      F.box(x, 0, fz - 5, hw, 13.4, 10, brick, { g: [0.86, 1.04], skip: 'b' });
      F.box(x, 12.4, fz + 0.1, hw, 0.35, 0.3, C.white);
      if (i > 0) {
        F.box(x - hw / 2, 13.4, fz - 3, 1.2, 2.2, 1.6, brick);
        if (near) for (const dx of [-0.3, 0.3]) F.cyl(x - hw / 2 + dx, 15.6, fz - 3, 0.18, 0.16, 0.6, 0xc8664a, { seg: 6 });
      }
      b.at(x, 0, fz, 0, () => {
        // Tür mit Stufen, Säulchen und Fächerfenster
        const dx = i % 2 ? 1.9 : -1.9;
        G.rect(dx, 1.0, 0.03, 1.9, 3.5, C.white);
        G.rect(dx, 1.0, 0.05, 1.3, 2.5, C.doors[i]);
        G.extrude(arch(dx, 1.3, 3.5, 0.9, near ? 8 : 4), 0.04, 0.05, C.fan, { caps: 'f', sides: false });
        if (near) {
          for (let k = 0; k < 4; k++) G.rect(dx - 0.42 + k * 0.28, 3.5, 0.06, 0.04, 0.5, C.white);
          G.disc(dx + 0.4, 2.15, 0.07, 0.07, CITY.gold, { seg: 6 });
          for (const s of [-1, 1]) F.box(dx + s * 0.92, 1.0, 0.15, 0.22, 2.6, 0.2, C.white);
        }
        for (let k = 0; k < 3; k++) F.box(dx, 0.12, (3 - k) * 0.175, 2.2, (k + 1) * 0.293, (3 - k) * 0.35, C.step, { skip: 'bk' });
        // Fenster: Hochparterre, Beletage (hoch), zweiter Stock, Mansarde
        const wx = i % 2 ? [-2.1, 0] : [0, 2.1];
        for (const x0 of wx) {
          G.rect(x0, 1.5, 0.03, 1.2, 2.0, C.white);
          G.rect(x0, 1.6, 0.05, 1.0, 1.8, C.pane, { g: [1.1, 0.75], licht: b.brennt(x0, 1.6) });
        }
        for (const [y, h] of [[4.8, 3.0], [8.5, 2.2], [11.2, 0.9]]) {
          for (const x0 of [-2.4, 0, 2.4]) {
            if (near) G.rect(x0, y - 0.1, 0.03, 1.32, h + 0.2, C.white);
            G.rect(x0, y, 0.05, 1.12, h, C.pane, { g: [1.1, 0.75], licht: b.brennt(x0, y) });
            if (near && h > 2.5) G.rect(x0, y + h * 0.5, 0.06, 1.12, 0.06, C.white);
          }
        }
      });
    }
    // dunkle Gitter vor den Kellerschächten, mit Lücken an den Treppen
    const doors = [...Array(6).keys()].map((i) => -hw * 2.5 + i * hw + (i % 2 ? 1.9 : -1.9));
    const cuts = [-23, ...doors.flatMap((d) => [d - 1.25, d + 1.25]), 23].filter((v, i, a) => i === 0 || i === a.length - 1 || Math.abs(v) < 23);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [x0, x1] = [Math.max(-22.9, cuts[i]), Math.min(22.9, cuts[i + 1])];
      if (x1 - x0 < 0.5) continue;
      F.rod([x0, 1.15, -1.9], [x1, 1.15, -1.9], 0.045, C.rail, { seg: 4 });
      if (near) for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 0.5))) F.rod([x, 0.12, -1.9], [x, 1.2, -1.9], 0.03, C.rail, { seg: 3 });
    }
    return { w: 46, d: 14, h: 16.2 };
  });

  const KRK = { brick: 0xb0563e, brickDark: 0x8f4532, brickLight: 0xc66e52, copper: 0x7fae98, gold: 0xe6c25a, attic: 0xf1e6cf, atticDark: 0xd9cbb0, roof: 0xb5503c, pane: 0x4c5562, plaza: 0xd9cdb6, dark: 0x4f3e36 };
  landmark('marienkirche', { places: ['Krakau'], slot: 'square', title: 'Marienkirche und Tuchhallen', strahler: 0, backstein: [KRK.brick] }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = KRK;
    F.box(0, 0, -20, 70, 0.1, 40, C.plaza, { skip: 'b' });
    // Kirche links: zwei ungleiche Türme, dazwischen der Giebel, dahinter das hohe Schiff
    const cx = -14;
    const helm = mix(C.copper, DECKE.schiefer, 0.55); // beide Helme sind auf dem Foto dunkel, nicht hellgrün
    F.box(cx, 0, -24, 14, 24, 32, C.brick, { g: [0.86, 1.04], skip: 'tbf' });
    b.at(cx, 0, -40, 0, () => F.extrude([[-7, 24], [7, 24], [0, 34]], 0, 0.4, C.brick));
    // (Front und Giebel in einem Stück, sonst liefe zwischen beiden eine helle Naht quer über die Kirche)
    b.at(cx, 0, -8, 0, () => {
      F.extrude([[-7, 0], [7, 0], [7, 24], [0, 33.92], [-7, 24]], -0.4, 0, C.brick, { g: [0.9, 1.05] });
      for (const y of [8.4, 22.6]) F.box(0, y, 0.08, 14, 0.4, 0.24, C.brickDark, { skip: 'k', bottom: true });
      for (const [x, y, h] of [[-2.6, 23.6, 3.4], [0, 23.6, 6.4], [2.6, 23.6, 3.4]]) F.extrude(arch(x, 1.3, y, h, near ? 8 : 4, true), 0, 0.05, C.brickDark, { caps: 'f' });
      F.extrude(arch(0, 4.5, 9.6, 11, near ? 10 : 5, true), 0, 0.012, C.brickLight, { caps: 'f' });
    });
    b.gable(cx, 24, -24, 14, 32, 10, C.roof, { axis: 'z', oe: 0.4, og: 0.4, ridge: near });
    b.at(cx, 0, -8, 0, () => {
      darkArch(b, 0, 0, 3.2, 6, C.dark, true);
      lancet(b, 0, 10, 3.6, 10, C.pane);
    });
    for (const [s, h] of [[-1, 46], [1, 38]]) {
      const tx = cx + s * 10;
      F.box(tx, 0, -12, 8, h, 8, C.brick, { g: [0.84, 1.04], skip: 'b' });
      for (let y = 9; y < h; y += 9.2) F.box(tx, y, -12, 8.5, 0.45, 8.5, C.brickDark, { bottom: true });
      b.at(tx, 0, -8, 0, () => { for (let k = 0; k < (h > 40 ? 5 : 4); k++) for (const u of k ? [-1.7, 1.7] : [0]) { F.extrude(arch(u, 1.9, 2.6 + k * 9.2, 5.2, near ? 6 : 4, true), 0, 0.012, C.brickLight, { caps: 'f' }); lancet(b, u, 2.9 + k * 9.2, 1.2, 4.6, C.dark); } });
      if (s < 0) {
        // hoher Turm: Spitzhelm mit acht Ecktürmchen, auf halber Höhe eine goldene Krone
        F.box(tx, h, -12, 8.6, 0.6, 8.6, C.brickLight);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU + Math.PI / 8;
          b.dach(() => pinnacle(b, tx + Math.sin(a) * 4.2, -12 + Math.cos(a) * 4.2, h + 0.6, h + 3, 0.7, 3.4, helm));
        }
        b.dach(() => spire(F, ngon(8, 3.8, Math.PI / 8, 0, 0, tx, -12), h + 0.6, h + 18, helm, { ax: tx, az: -12, g: [0.86, 1.08], bottom: true }));
        b.xf([tx, h + 9.5, -12], [0, 0, 0], 1, () => {
          G.lathe(0, 0, 0, [[1.95, 0], [2.1, 0.5]], C.gold, { seg: 10, top: false, bottom: true });
          if (near) for (let i = 0; i < 6; i++) G.cyl(Math.sin((i / 6) * TAU) * 2.0, 0.45, Math.cos((i / 6) * TAU) * 2.0, 0.22, 0.02, 0.6, C.gold, { seg: 4 });
        });
        F.ball(tx, h + 18.3, -12, 0.35, C.gold, { ws: 6, hs: 4 });
      } else {
        // niedriger Turm: Renaissancehaube mit Laterne
        F.box(tx, h, -12, 8.6, 0.6, 8.6, C.brickLight);
        F.kuppel(tx, h + 0.6, -12, [[4.6, 0], [4.2, 2.2], [2.4, 4.0], [1.2, 4.6], [1.2, 6.4], [1.8, 7.0], [0.9, 8.4], [0.15, 10]], helm, { seg: near ? 12 : 8, g: [0.88, 1.06], bottom: true });
        F.ball(tx, h + 10.3, -12, 0.3, C.gold, { ws: 6, hs: 3 });
      }
    }
    // Tuchhallen rechts: vorn die Bögen der Laube mit ihrer Brüstung, dahinter roter Backstein, oben die helle Attika mit ihren Köpfen
    const hx = 19;
    const seg = near ? 8 : 4;
    const [laube, hinten, innen] = [-5, -19, -8.6];
    F.box(hx, 0, (innen + hinten) / 2, 29.6, 9.4, innen - hinten, C.brick, { skip: 'tb' });
    b.at(hx, 0, innen, 0, () => {
      F.rect(0, 0, 0.02, 29, 5.7, C.atticDark);
      for (let k = 0; k < 7; k++) G.rect(-10.8 + k * 3.6, 0.5, 0.05, 2.3, 2.9, C.pane, { licht: k % 2 === 0 });
      for (let k = 0; k < 8; k++) {
        const x = -9.8 + k * 2.8;
        F.box(x, 6.7, 0.03, 1.5, 2.3, 0.14, C.attic, { skip: 'k', bottom: true });
        G.rect(x, 6.9, 0.11, 1, 1.85, C.pane, { licht: b.brennt(k, 2) });
        if (near) F.box(x, 7.8, 0.12, 1, 0.12, 0.06, C.attic, { skip: 'k', bottom: true });
      }
    });
    // Sieben offene Bögen auf Säulen, darüber die Terrasse
    const bogen = Array.from({ length: 7 }, (_, k) => arch(-10.8 + k * 3.6, 2.7, 0.01, 4.5, seg));
    b.at(hx, 0, laube, 0, () => {
      F.extrude([[-12.7, 0], [12.7, 0], [12.7, 5.7], [-12.7, 5.7]], -0.7, 0, C.attic, { holes: bogen });
      for (let k = 0; k < 8; k++) {
        const x = -12.6 + k * 3.6;
        if (near) F.cyl(x, 0, 0.12, 0.34, 0.3, 2.8, C.atticDark, { seg: 8 });
        F.box(x, 2.8, 0.05, 1, 0.3, 0.5, C.atticDark, { skip: 'k', bottom: true });
      }
      F.box(0, 5.55, 0.08, 25.4, 0.34, 0.4, C.atticDark, { skip: 'k', bottom: true });
      F.box(0, 6.6, -0.16, 25.4, 0.22, 0.34, C.attic, { bottom: true });
      for (let k = 0; k < (near ? 36 : 12); k++) F.box(-12.4 + k * (near ? 0.709 : 2.255), 5.86, -0.16, 0.2, 0.76, 0.2, C.attic, { skip: 'b' });
    });
    F.box(hx, 5.62, -7.15, 25.4, 0.24, 2.9, C.plaza, { bottom: true });
    // Die Attika: Pilaster, darüber geschwungene Zinnen und auf jeder zweiten ein Kopf
    b.at(hx, 0, innen, 0, () => {
      F.box(0, 9.2, -0.1, 29.8, 0.4, 0.6, C.atticDark, { bottom: true });
      const crest = [[-14.8, 9.5], [14.8, 9.5], [14.8, 13]];
      for (let k = 0; k < 11; k++) {
        const x = 14.8 - k * 2.69;
        crest.push([x - 0.4, 13.1], [x - 0.75, 13.9], [x - 1.34, 14.3], [x - 1.94, 13.9], [x - 2.29, 13.1], [x - 2.69, 13]);
      }
      F.extrude(crest.slice(0, -1).concat([[-14.8, 13]]), -0.7, 0, C.attic, { g: [0.95, 1.05] });
      for (let k = 0; k < 11; k++) {
        const x = 13.46 - k * 2.69;
        F.extrude(arch(x, 1.6, 10, 2.6, seg), 0, 0.03, C.atticDark, { caps: 'f' });
        if (near) F.box(x + 1.34, 9.6, 0.04, 0.4, 3.3, 0.16, C.attic, { skip: 'kb' });
        F.lathe(x, 14.2, -0.35, [[0.2, 0], [0.14, 0.3], [0.34, 0.6], [0.36, 0.95], [0.1, 1.3]], C.attic, { seg: near ? 8 : 5 });
      }
    });
    // An beiden Enden ein Vorbau mit hohem Bogen, seine Ecken tragen schwarze Hauben
    for (const s of [-1, 1]) {
      const x = hx + s * 13.4;
      F.box(x, 0, (laube + hinten) / 2 + 0.3, 3.9, 11.6, laube - hinten + 0.6, C.attic, { g: [0.88, 1.04], skip: 'tb' });
      F.box(x, 11.4, (laube + hinten) / 2 + 0.3, 4.4, 0.42, laube - hinten + 1.1, C.atticDark, { bottom: true });
      b.at(x, 0, laube + 0.6, 0, () => {
        darkArch(b, 0, 0, 2.2, 4.4, C.dark);
        G.rect(0, 6.7, 0.03, 1.2, 2.3, C.pane, { licht: b.brennt(3, s) });
        F.extrude([[-1.95, 11.8], [1.95, 11.8], [1.95, 12.8], [1.2, 13], [0.8, 14.4], [0, 15.1], [-0.8, 14.4], [-1.2, 13], [-1.95, 12.8]], -0.6, 0, C.attic);
        for (const u of [-1.7, 0, 1.7]) F.lathe(u, u ? 12.7 : 15, -0.3, [[0.2, 0], [0.14, 0.4], [0.32, 0.7], [0.05, 1.5]], C.attic, { seg: 6 });
      });
      b.at(x + s * 1.95, 0, (laube + hinten) / 2, (s * Math.PI) / 2, () => {
        for (const u of [-4.6, 0, 4.6]) { darkArch(b, u, 0, 2.4, 4.6, C.dark); G.rect(u, 6.7, 0.03, 1.2, 2.3, C.pane, { licht: b.brennt(u, s) }); }
        for (const u of near ? [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6] : [-4.4, 0, 4.4]) F.lathe(u, 11.7, -0.4, [[0.3, 0], [0.18, 0.5], [0.4, 0.9], [0.05, 1.9]], C.attic, { seg: 6 });
      });
      F.cyl(x, 11.7, -7.4, 1.15, 1.15, 2.2, C.attic, { seg: near ? 10 : 7 });
      F.kuppel(x, 13.9, -7.4, [[1.4, 0], [1.3, 0.6], [0.7, 1.3], [0.35, 1.6], [0.5, 2], [0.05, 3.2]], C.dark, { seg: near ? 10 : 7, bottom: true });
    }
    b.gable(hx, 9.4, -13.9, 26, 9.6, 3.4, C.roof, { axis: 'x', oe: 0.1, og: 0, ridge: false });
    return { w: 70, d: 40, h: 65 };
  });

  const PRG = { wall: 0xf1ead8, wallDark: 0xdcd2bc, roofG: 0x6fa58c, roofR: 0xb5503c, stone: 0x9e978c, stoneDark: 0x857e74, spire: 0x5f6a66, forest: 0x47763f, lawn: 0x8fbf63, gold: 0xe6c25a, pane: 0x5a6068, dark: 0x4f4a46 };
  landmark('pragerBurg', { places: ['Prag'], slot: 'skyline', far: true, title: 'Burg über der Moldau', strahler: 32 }, function* (b) {
    const { F, G } = b;
    const near = !b.lod;
    const C = PRG;
    // Burgberg mit Wald, oben die lange Schlossfront, dahinter der Dom mit Hauptturm und zwei Westspitzen
    const hf = (x, z) => 0.05 + 32 * ss(-12, -56, z) * (1 - ss(95, 125, Math.abs(x))) * (1 + 0.12 * (rausch(x / 17, z / 17) - 0.5) * ss(-14, -30, z) * (1 - ss(-46, -56, z)));
    const cf = (x, z, y) => (y > 31 && z < -50 ? C.wallDark : y > 1.5 + 3 * rausch(x / 20, z / 20) ? C.forest : C.lawn);
    const netz = yield* gelaende(b, linien([-125, -95, 7.5], [-95, 95, 10], [95, 125, 7.5]), linien([0, -12, 12], [-12, -56, 6.3], [-56, -130, 18]), hf, cf, (x, z) => 0.95 + 0.14 * rausch(x / 18, z / 18 + 4));
    yield;
    // (direkt unter der Mauer steht nichts, sonst verdeckte es die unteren Fenster)
    yield* bewalde(b, netz, [-124, 124, -129, -4], 6.4, C.forest, { platz: (x, z) => z < -47 && Math.abs(x) < 94 });
    yield;
    const y0 = 32;
    const front = (x0, x1, h, rc) => {
      const w = x1 - x0;
      const cx = (x0 + x1) / 2;
      F.box(cx, y0, -66, w, h, 16, C.wall, { g: [0.88, 1.04], skip: 'tb' });
      b.at(cx, 0, -66, Math.PI / 2, () => F.extrude([[-8, y0 + h], [8, y0 + h], [0, y0 + h + 5]], -w / 2, w / 2, C.wall));
      b.gable(cx, y0 + h, -66, w, 16, 5, rc, { axis: 'x', oe: 0.4, og: 0.3, ridge: near });
      b.at(cx, 0, -58, 0, () => {
        const n = Math.floor(w / 3.2);
        for (let r = 0; r < Math.floor((h - 1) / 3.4); r++) for (let i = 0; i < n; i++) G.rect(-w / 2 + (i + 0.5) * (w / n), y0 + 1.4 + r * 3.4, 0.03, 1.1, 1.9, C.pane, { licht: b.brennt(i, r) });
      });
    };
    front(-90, -40, 14, C.roofG);
    front(-40, 10, 17, C.roofG);
    front(10, 44, 15, C.roofR);
    // Dom: hohes Schiff mit Strebepfeilern, Hauptturm mit grüner Haube, zwei schlanke Westspitzen
    F.box(-2, y0, -92, 60, 30, 18, C.stone, { g: [0.84, 1.04], skip: 'tb' });
    b.at(-2, 0, -92, Math.PI / 2, () => F.extrude([[-9, y0 + 30], [9, y0 + 30], [0, y0 + 42]], -30, 30, C.stone));
    b.gable(-2, y0 + 30, -92, 60, 18, 12, C.spire, { axis: 'x', oe: 0.4, og: 0.4, ridge: near });
    for (let k = 0; k < 7; k++) pinnacle(b, -29 + k * 9, -82, y0, y0 + 32, 1.8, 4, C.stoneDark);
    const tx = -8;
    const tz = -80;
    F.box(tx, y0, tz, 12, 52, 12, C.stone, { g: [0.84, 1.04], skip: 'b' });
    b.at(tx, 0, tz + 6, 0, () => {
      dial(b, 0, y0 + 40, 2.2);
      lancet(b, 0, y0 + 24, 2.4, 9, C.dark);
    });
    F.kuppel(tx, y0 + 52, tz, [[7.0, 0], [6.4, 3], [4.0, 6], [2.4, 7.4], [2.4, 9.4], [3.0, 10.4], [1.6, 13], [0.3, 17]], C.roofG, { seg: near ? 12 : 8, g: [0.88, 1.08], bottom: true });
    F.ball(tx, y0 + 17.3 + 52, tz, 0.6, C.gold, { ws: 6, hs: 4 });
    for (const sz of [-86, -98]) {
      F.box(31, y0, sz, 6, 30, 6, C.stone, { g: [0.84, 1.04], skip: 'b' });
      gothicSpire(b, 31, sz, 6, y0 + 30, 24, C.spire);
    }
    return { w: 250, d: 130, h: 102 };
  });

  const ATO = { steel: 0xd6dce2, steelDark: 0xaab3bc, pane: 0x4f6a86, lawn: 0x8fbf63, path: 0xe2dccd, pavilion: 0xf2efe8 };
  landmark('atomium', { places: ['Brüssel'], slot: 'skyline', far: true, title: 'Atomium' }, (b) => {
    const { F, G, L } = b;
    const near = !b.lod;
    const C = ATO;
    F.box(0, 0, -40, 90, 0.1, 80, C.lawn, { skip: 'b' });
    F.box(0, 0.1, -20, 8, 0.05, 40, C.path, { skip: 'b' });
    // Würfel auf der Spitze: Raumdiagonale senkrecht (Drehung um (−1, 0, 1)/√2 um arccos(1/√3))
    const a = 37.6;
    const r = 7.2;
    const cy = r + 2.4 + (a * Math.sqrt(3)) / 2;
    const cz = -42;
    const ct = 1 / Math.sqrt(3);
    const st = Math.sqrt(2 / 3);
    const k = [-Math.SQRT1_2, 0, Math.SQRT1_2];
    const rot = ([x, y, z]) => {
      const kv = [k[1] * z - k[2] * y, k[2] * x - k[0] * z, k[0] * y - k[1] * x];
      const kd = k[0] * x + k[1] * y + k[2] * z;
      return [0, 1, 2].map((i) => [x, y, z][i] * ct + kv[i] * st + k[i] * kd * (1 - ct));
    };
    const pts = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const p = rot([(sx * a) / 2, (sy * a) / 2, (sz * a) / 2]);
      pts.push([p[0], p[1] + cy, p[2] + cz]);
    }
    const mid = [0, cy, cz];
    const ws = near ? 18 : 10;
    const hs = near ? 12 : 6;
    for (const p of [...pts, mid]) G.ball(p[0], p[1], p[2], r, C.steel, { ws, hs, g: [0.86, 1.06] });
    // Auf den Meridianen jeder Kugel sitzen Leuchtdioden (Wikipedia, „Atomium“: neues Außenlicht seit 2005)
    for (const p of [...pts, mid]) for (let i = 0; i < 8; i++) for (const h of [-1, -0.5, 0, 0.5, 1]) {
      const [w, c] = [(i / 8) * TAU, Math.cos(h) * (r + 0.1)];
      L.ball(p[0] + Math.sin(w) * c, p[1] + Math.sin(h) * (r + 0.1), p[2] + Math.cos(w) * c, 0.2, 0xeef4ff, { ws: 4, hs: 2, flat: true });
    }
    // Röhren: zwölf Kanten und acht Speichen zur Mitte
    for (let i = 0; i < 8; i++) {
      for (let j = i + 1; j < 8; j++) if ([1, 2, 4].includes(i ^ j)) F.rod(pts[i], pts[j], 1.4, C.steelDark, { seg: near ? 8 : 5 });
      F.rod(pts[i], mid, 1.4, C.steelDark, { seg: near ? 8 : 5 });
    }
    // oberste Kugel mit Fensterband, Stützen: Mittelrohr und drei Doppelbeine zu den unteren Kugeln
    const topP = pts.reduce((p, q) => (q[1] > p[1] ? q : p));
    const lowP = pts.reduce((p, q) => (q[1] < p[1] ? q : p));
    G.lathe(topP[0], topP[1] - 0.6, topP[2], [[r + 0.04, 0], [r - 0.15, 1.6]], C.pane, { seg: ws, top: false, licht: true });
    F.cyl(lowP[0], 0.1, lowP[2], 1.8, 1.8, lowP[1] - r * 0.8, C.steelDark, { seg: near ? 10 : 6 });
    const lower = pts.filter((p) => p !== lowP && p[1] < cy - 1).sort((p, q) => p[1] - q[1]).slice(0, 3);
    for (const p of lower) {
      const d = Math.hypot(p[0], p[2] - cz) || 1;
      const ox = (p[0] / d) * 26;
      const oz = ((p[2] - cz) / d) * 26;
      for (const s of [-1, 1]) F.rod([ox + (s * oz) / 8, -0.5, cz + oz - (s * ox) / 8], [p[0], p[1] - r * 0.7, p[2]], 0.9, C.steelDark, { seg: near ? 6 : 4 }); // (schräg: Das Ende steckt ganz im Boden)
    }
    F.box(26, 0.1, -10, 14, 4, 8, C.pavilion, { skip: 'b' });
    return { w: 90, d: 80, h: Math.round(topP[1] + r + 1) };
  });

  // ===========================================================================================================
  // Amman/Petra (Säulen auf dem Burgberg), Jerewan und Teneriffa (Vulkane), Kapstadt (Tafelberg)
  // ===========================================================================================================
  const AMM = { lime: 0xe8dcc0, limeDark: 0xcfc0a0, rock: 0xd6b88e, rock2: 0xbf9c70, scrub: 0xa0a566, olive: 0x8c9a5a, dome: 0xd9cdb6, white: 0xf3efe6, pane: 0x6a6258, tank: 0xe6e8ea };
  landmark('zitadelle', { places: ['Amman'], slot: 'skyline', far: true, title: 'Säulen auf dem Burgberg', strahler: 28 }, function* (b) {
    const { F, G } = b;
    const near = !b.lod;
    const C = AMM;
    // Kalksteinhügel mit Stufen und Büschen; oben eben für den Tempel
    const hf = (x, z) => 0.05 + 28 * ss(-14, -58, z) * (1 - ss(48, 100, Math.abs(x) + 9 * (rausch(z / 22, 4) - 0.5) * ss(-10, -30, z))) * (1 - 0.25 * ss(-118, -140, z));
    const cf = (x, z, y, steil) => {
      const n = rausch(x / 21 + 2, z / 15) * 0.7 + rausch(x / 8, z / 8 + 5) * 0.3;
      if (y > 26.5) return C.rock;
      return steil > 0.5 && Math.sin(y * 1.15 + 5 * n) > 0.45 ? C.rock2 : n > 0.5 ? C.scrub : C.rock;
    };
    const netz = yield* gelaende(b, linien([-110, 110, 7.6]), linien([0, -58, 5.8], [-58, -140, 13.7]), hf, cf, (x, z) => 0.95 + 0.12 * rausch(x / 15, z / 15 + 4), { kantig: new Set([C.rock2]) });
    yield;
    // weiße Würfelhäuser am Hang (mit Wassertanks auf dem Dach)
    const lots = [];
    for (let i = 0; i < 46; i++) {
      const x = -96 + ((i * 53) % 192);
      const z = -6 - ((i * 29) % 46);
      if (Math.abs(x) < 34 && z < -30) continue;
      const w = 5 + (i % 3);
      const h = 4 + (i % 4) * 1.4;
      const y = Math.min(netz.hoehe(x - w / 2, z - w / 2), netz.hoehe(x + w / 2, z + w / 2), netz.hoehe(x, z)) - 0.3;
      lots.push([x, z, w]);
      F.box(x, y, z, w, h + 0.3, w, i % 4 ? C.white : C.lime, { g: [0.86, 1.04], skip: 'b' });
      // Fenster vorn und links: Von dort kommt man
      for (const ry of [0, -Math.PI / 2]) b.at(ry ? x - w / 2 : x, 0, ry ? z : z + w / 2, ry, () => {
        for (const s of [-1, 1]) G.rect(s * w * 0.22, y + h * 0.5, 0.03, 0.9, 1.3, C.pane, { licht: b.brennt(x + s, z + ry) });
      });
      if (near && i % 3 === 0) F.cyl(x + 1, y + h + 0.3, z - 1, 0.5, 0.5, 0.9, C.tank, { seg: 6 });
    }
    yield;
    yield* bewalde(b, netz, [-106, 106, -112, -0.5], 5.2, C.scrub, { nadel: 0, platz: (x, z) => z < -50 || lots.some(([a, c, w]) => Math.abs(a - x) < w / 2 + 3.4 && Math.abs(c - z) < w / 2 + 3.4) });
    // Tempelpodium mit drei hohen Säulen und Gebälk, zwei Stümpfe, liegende Trommeln
    const y0 = 28;
    F.box(0, y0 - 0.5, -76, 30, 2.1, 26, C.limeDark, { g: [0.9, 1.04], skip: 'b' });
    const col = (x, z, h) => {
      F.cyl(x, y0 + 1.6, z, 1.15, 1.0, h, C.lime, { seg: near ? 12 : 7, g: [0.88, 1.04] });
      if (h > 10) F.lathe(x, y0 + 1.6 + h, z, [[1.0, 0], [1.5, 1.2], [1.7, 1.6]], C.limeDark, { seg: near ? 10 : 6 });
    };
    for (const x of [-9, -3.2, 2.6]) col(x, -66, 14);
    F.box(-3.2, y0 + 17.2, -66, 15.6, 1.6, 3.2, C.limeDark);
    col(8.4, -66, 5.2);
    col(13.6, -70, 2.8);
    if (near) for (const [x, z, ry] of [[6, -74, 0.4], [-12, -78, 1.2]]) b.xf([x, y0 + 2.6, z], [0, ry, Math.PI / 2], 1, () => F.cyl(0, -1.4, 0, 1.0, 1.0, 2.8, C.lime, { seg: 10, bottom: true }));
    // Kuppelbau des Palastes
    F.box(-34, y0, -96, 12, 9, 12, C.lime, { g: [0.88, 1.04], skip: 'b' });
    F.ball(-34, y0 + 9, -96, 5.8, C.dome, { ws: near ? 14 : 8, hs: near ? 7 : 4, lat: [0, Math.PI / 2] });
    b.at(-34, 0, -90, 0, () => darkArch(b, 0, y0, 3, 5, C.pane));
    if (near) for (const [x, z] of [[20, -88], [26, -96], [-20, -64], [-46, -84]]) ballTree(b, x, netz.hoehe(x, z), z, 2.0, 5.2, C.olive);
    return { w: 220, d: 140, h: 48 };
  });

  /**
   * Vulkankegel: peaks = [[x, z, Höhe, Radius], …]. Rinnen laufen vom Gipfel herab und werden nach unten breiter.
   * cf(x, z, y, steil, n, rinne) färbt, n = Flecken um 0, rinne = 1 am Grund einer Rinne; kantig = Farben des Gesteins.
   */
  function* volcanoes(b, peaks, cf, w, d, kantig) {
    const rinne = (x, z, px, pz) => 1 - Math.abs(Math.sin(4.5 * Math.atan2((z - pz) * 1.1, x - px) + 2.4 * rausch(x / 48 + 3, z / 48)));
    const hf = (x, z) => {
      let y = 0;
      for (const [px, pz, h, r] of peaks) {
        const t = Math.hypot(x - px, (z - pz) * 1.1) / r;
        if (t < 1) y = Math.max(y, h * (1 - t) ** 1.25 * (1 - 0.2 * rinne(x, z, px, pz) * ss(0.02, 0.4, t)));
      }
      return 0.05 + y * (1 - ss(w / 2 - 40, w / 2, Math.abs(x)));
    };
    const farbe = (x, z, y, steil) => cf(x, z, y, steil, rausch(x / 30, z / 30) * 0.6 + rausch(x / 12 + 3, z / 12) * 0.4 - 0.5, rinne(x, z, peaks[0][0], peaks[0][1]));
    // (die Gipfel liegen auf Gitterlinien, sonst träfe das Netz die Spitze nicht)
    const [px, pz] = peaks[0];
    const netz = yield* gelaende(b, linien([-w / 2, px, 9.5], [px, w / 2, 9.5]), linien([-30, pz, 9.5], [pz, -d, 20]), hf, farbe, (x, z, y) => (0.95 + 0.13 * rausch(x / 24, z / 24 + 4)) * (1 + 0.16 * ss(86, 112, y)), { kantig: new Set(kantig) });
    yield;
    return netz;
  }
  const VUL = { steppe: 0xb9b07a, steppe2: 0x9fa463, rock: 0x978b80, rock2: 0x7d7470, snow: ALP.schnee, tuff: 0xe3a58f, tuff2: 0xd99a85, tuff3: 0xeab8a0, lava: 0x9a6a50, ash: 0xb08a6a, pine: 0x5f8a50, white: 0xf6f2ea, lawn: 0x9cc46c, ground: 0xd8ccb2 };
  landmark('ararat', { places: ['Jerewan'], slot: 'skyline', far: true, title: 'Doppelgipfel' }, function* (b) {
    const { F } = b;
    const near = !b.lod;
    const C = VUL;
    F.box(0, 0, -15, 360, 0.08, 30, C.ground, { skip: 'b' });
    // (von Jerewan aus steht der Kleine Ararat links vom Großen: Er liegt südöstlich von ihm, und man schaut nach Süden)
    yield* volcanoes(b, [[34, -250, 146, 180], [-108, -225, 92, 95]], (x, z, y, steil, n) => {
      if (y > 92 + 56 * n) return C.snow;
      if (y > 50 + 60 * n || steil > 1.35) return Math.sin((y + 0.2 * x + 12 * n) / 6) > 0.25 ? C.rock2 : C.rock;
      return n > 0.05 ? C.steppe2 : C.steppe;
    }, 360, 330, [C.rock, C.rock2]);
    // Stadt aus rosa Tuffstein vorn
    houseRow(b, -63, -12, [[8, 10, C.tuff, 'flat'], [7, 13, C.tuff3, 'flat'], [9, 11.5, C.tuff2, 'flat'], [8, 14, C.tuff, 'flat'], [7, 10.5, C.tuff3, 'flat'], [9, 12.5, C.tuff2, 'flat'], [8, 11, C.tuff, 'flat'], [7, 13.5, C.tuff3, 'flat'], [8, 10, C.tuff2, 'flat'], [8, 12, C.tuff, 'flat'], [8, 11, C.tuff3, 'flat'], [7, 13, C.tuff2, 'flat'], [8, 10.5, C.tuff, 'flat'], [7, 12, C.tuff3, 'flat'], [8, 11.5, C.tuff2, 'flat'], [7, 10, C.tuff, 'flat']], { d: 12, trim: 0xf3e3d6 });
    if (near) for (let i = 0; i < 8; i++) ballTree(b, -80 + i * 22 + (i % 2) * 6, 0.08, -4, 1.8, 4.4, i % 3 ? PAL.crown[0] : 0x9cb85a);
    return { w: 360, d: 330, h: 146 };
  });
  landmark('teide', { places: ['Adeje', 'Arona'], slot: 'skyline', far: true, title: 'Vulkan' }, function* (b) {
    const C = VUL;
    const near = !b.lod;
    b.F.box(0, 0, -15, 360, 0.08, 30, C.ground, { skip: 'b' });
    // oben Lavaströme und Asche, um den Fuß ein Gürtel aus Kiefern
    const netz = yield* volcanoes(b, [[-10, -235, 135, 128], [0, -230, 62, 210]], (x, z, y, steil, n, rinne) => {
      if (y > 122 + 26 * n) return C.snow;
      if (y > 34 + 34 * n) return rinne > 0.62 - n ? C.lava : C.ash;
      return n > 0.16 ? C.ash : C.pine;
    }, 360, 330, [C.lava, C.ash]);
    yield* bewalde(b, netz, [-179, 179, -240, -27], 9.5, C.pine, { nadel: 0.9 });
    // weiße Häuser mit Palmen vorn
    houseRow(b, -56, -12, [[8, 7, C.white, 'flat'], [7, 9.5, 0xf6e7c8, 'flat'], [9, 8, C.white, 'flat'], [8, 10, 0xf2d6c8, 'flat'], [7, 7.5, C.white, 'flat'], [9, 9, 0xf6e7c8, 'flat'], [8, 8, C.white, 'flat'], [7, 10.5, 0xdfeaf0, 'flat'], [9, 7, C.white, 'flat'], [8, 9, 0xf6e7c8, 'flat'], [8, 8.5, C.white, 'flat'], [8, 10, 0xf2d6c8, 'flat'], [8, 7.5, C.white, 'flat'], [8, 9.5, 0xdfeaf0, 'flat']], { d: 11 });
    for (let i = 0; i < 7; i++) palm(b, -66 + i * 22, 0.08, -5, 8 + (i % 3), 0.5, i);
    if (near) b.F.box(0, 0.08, -2, 360, 0.04, 4, 0xe9dcc0, { skip: 'b' });
    return { w: 360, d: 330, h: 135 };
  });

  const KAP = { rock: 0x928a80, rock2: 0xb0a696, fynbos: 0x6f8f52, fynbos2: 0x8fa866, top: 0xa8a493, cloud: frei(0xf4f8ff), ground: 0xd8ccb2, cols: [0xf28fb0, 0xc6e05a, 0x5ec8c0, 0xf6d04a, 0xa98ad8, 0xf6a04a, 0x6aa8f0, 0xf06a5a] };
  landmark('tafelberg', { places: ['Kapstadt'], slot: 'skyline', far: true, title: 'Tafelberg' }, function* (b) {
    const { F } = b;
    const near = !b.lod;
    const C = KAP;
    F.box(0, 0, -16, 380, 0.08, 32, C.ground, { skip: 'b' });
    // Tafelberg mit steilen Wänden und flacher Kuppe, links Devil's Peak, rechts der Löwenkopf
    const cone = (x, z, px, pz, h, r) => h * Math.max(0, 1 - Math.hypot(x - px, z - pz) / r) ** 1.2;
    const hf = (x, z) => {
      // Pfeiler und Rinnen in der Wand: Sie steht mal weiter vorn, mal weiter hinten
      const wand = (v) => 13 * Math.sqrt(Math.abs(Math.sin(v * 0.085 + 2.2 * rausch(v / 42, 7))));
      const d = ((Math.abs(x + 10) + wand(z)) / 124) ** 6 + ((Math.abs(z + 210) + wand(x)) / 64) ** 6;
      const table = 128 * (1 - ss(0.75, 1.5, d ** (1 / 6))) + 34 * Math.max(0, 1 - Math.hypot(x / 170, (z + 190) / 120));
      const y = Math.max(table, cone(x, z, -160, -205, 108, 70), cone(x, z, 165, -175, 86, 58), 0.05);
      return 0.05 + (y - 0.05) * (1 - ss(150, 190, Math.abs(x)));
    };
    const cf = (x, z, y, steil) => {
      const n = rausch(x / 26, z / 26) * 0.6 + rausch(x / 10 + 3, z / 10) * 0.4 - 0.5;
      if (y > 122 && steil < 1) return C.top;
      if (y > 50 + 30 * n || steil > 2.2) return Math.sin((y + 5 * n) / 3.4) > 0.1 ? C.rock2 : C.rock;
      return n > 0.02 ? C.fynbos : C.fynbos2;
    };
    const netz = yield* gelaende(b, linien([-190, 190, 9.5]), linien([-32, -120, 9.8], [-120, -170, 6.2], [-170, -265, 24], [-265, -300, 17]), hf, cf, (x, z) => 0.95 + 0.13 * rausch(x / 20, z / 20 + 4), { kantig: new Set([C.rock, C.rock2]) });
    yield;
    yield* bewalde(b, netz, [-188, 188, -170, -30], 9.5, C.fynbos, { nadel: 0.06 });
    yield;
    // Tischtuch: Wolken, die auf der Kante der Kuppe liegen und über sie hängen, vorn und links (von dort kommt man)
    const rand = [];
    for (let i = 0; i < 6; i++) rand.push([-105, -240 + i * 14]);
    for (let i = 0; i < 12; i++) rand.push([-98 + i * 16.5, -163 + 3 * (i % 2)]);
    rand.forEach(([x, z], i) => {
      F.ball(x, 128 + 2 * Math.sin(i * 1.7), z, 16 + 3 * Math.sin(i * 2.9), C.cloud, { ws: 12, hs: 8, sy: 0.58, k: 1.12 });
      if (i % 2) F.ball(x + (i < 6 ? -7 : 5), 119 - 3 * Math.sin(i * 1.3), z + (i < 6 ? 3 : 7), 10.5 + 1.5 * Math.sin(i), C.cloud, { ws: 10, hs: 7, sy: 0.7, k: 1.12 });
    });
    // bunte Häuser vorn (zwei Reihen)
    const row = (x0, z, n, seed) => houseRow(b, x0, z, Array.from({ length: n }, (_, i) => [6 + ((i + seed) % 3), 6 + ((i * 3 + seed) % 4) * 0.8, C.cols[(i * 3 + seed) % C.cols.length], 'flat']), { d: 9, fh: 3.0 });
    row(-70, -12, 20, 1);
    if (near) row(-60, -24, 17, 2);
    return { w: 380, d: 300, h: 162 };
  });

  // ===========================================================================================================
  return { woodBoat };
}

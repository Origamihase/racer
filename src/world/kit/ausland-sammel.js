// Stadt-Baukasten, Teil Wahrzeichen im Ausland: die Sammelstücke für Länder ohne eigenes Wahrzeichen (Bryggen, Dorf am Mittelmeer, Sauna am See …) und die
// Sammelsätze (Schloss mit Garten, Stadion, Autozug, Grenzposten, Passhütte, Zoo-Eingang).
// Aus abroad.js gelöst; dieselben Regeln wie dort. abroad.js ruft die Teile der Reihe nach auf und reicht die Werkzeuge
// von landmarks.js (T) und die Helfer der Teile davor herein.
import { HECKE } from '../../curve.js';
import { PAL, mix, textPanel, fitFont } from './citycore.js';
import { bewalde, gelaende, linien, rausch } from './berge.js';
import { ELEFANT, GIRAFFE, tierNetz } from './tiere.js';
import { TAU, ss, around } from './wahrzeichen-formen.js';
import { wort } from '../../aufschriften/sprachen.js';

/** Meldet die Stücke dieses Teils an (T: Werkzeuge und Helfer). */
export function registerAuslandSammel(T) {
  const { landmark, loft, spire, chamfer, rrect, circle, palm, houseRow, waterFront, darkArch, pond, woodBoat, goldDial } = T;
  // Sammelstücke für Länder ohne eigenes Wahrzeichen: Bryggen (Norwegen), Dorf am Mittelmeer, Sauna am See (Finnland)
  // ===========================================================================================================
  const BRY = { water: 0x5f9fba, bed: 0x3f7f9a, quay: 0x8a7a68, plank: 0xb08a62, pile: 0x6b5442, white: 0xf4efe4, pane: 0x4c5562, roofDark: 0x5a4a44, roofRed: 0xa8473a };
  const BRY_ROW = [[7, 9, 0xb5443a, 'z', BRY.roofDark], [6.5, 10.5, 0xe9c46a, 'z', BRY.roofRed], [7.5, 9.5, 0xf4efe4, 'z', BRY.roofDark], [6, 11, 0xc96a3a, 'z', BRY.roofRed], [7, 10, 0x9a3a32, 'z', BRY.roofDark], [6.5, 9, 0xe9c46a, 'z', BRY.roofRed], [7, 10.8, 0xf4efe4, 'z', BRY.roofDark], [6.5, 9.6, 0xb5443a, 'z', BRY.roofRed]];
  landmark('bryggen', { places: [], slot: 'square', title: 'Holzhäuser am Kai' }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = BRY;
    waterFront(b, 60, -16, C);
    // Kai mit Holzdeck auf Pfählen, dahinter die Giebelzeile mit Windenbalken unter dem First
    F.box(0, -1.2, -24, 60, 2.4, 16, C.quay, { skip: 'b' });
    F.box(0, 1.2, -17.25, 60, 0.15, 3.5, C.plank, { skip: 'b' });
    if (near) for (let x = -28; x <= 28; x += 4) F.cyl(x, -0.6, -15.8, 0.22, 0.22, 1.8, C.pile, { seg: 6 });
    houseRow(b, -27, -19, BRY_ROW, { y: 1.35, d: 12, fh: 2.9, trim: C.white, pane: C.pane });
    if (near) {
      let x = -27;
      for (const [w, h] of BRY_ROW) {
        F.box(x + w / 2, 1.35 + h + Math.min(w * 0.6, 4.6) * 0.62, -18.5, 0.25, 0.25, 1.0, C.pile);
        x += w;
      }
    }
    woodBoat(b, -12, 0.3, -9, 8, 0x3f6fa8, 1);
    return { w: 60, d: 32, h: 17.5 };
  });

  const MED = { grass: 0xb9b47c, grass2: 0x8c9a5a, white: 0xf7f3ea, cream: 0xf3e6c8, ochre: 0xecd3a2, roof: 0xc8664a, shutter: [0x3f7ab8, 0x3f8f6a, 0x5aa8b0], cypress: 0x3f6f4a, dark: 0x6a5a4c };
  /** Zypresse: schlanker dunkler Kegel. */
  function cypress(b, x, y, z, h) {
    b.organisch(() => b.F.lathe(x, y, z, [[0.5, 0], [0.9, h * 0.2], [0.75, h * 0.6], [0.1, h]], MED.cypress, { seg: b.lod ? 5 : 8, bottom: true, g: [0.85, 1.08] }), HECKE);
  }
  landmark('mittelmeerDorf', { places: ['Monaco', 'Èze', 'Céret', 'Calella', 'Caldes de Malavella', 'Celrà', 'Borrassà'], slot: 'skyline', far: true, title: 'Weißes Dorf am Hang' }, function* (b) {
    const { F, G } = b;
    const near = !b.lod;
    const C = MED;
    // Hügel, vorn, hinten und seitlich auf null; oben eine ebene Terrasse für Kirche und Turm (P)
    const P = 33;
    const KX = [-6, 10.5];
    const KZ = [-91, -73];
    const hill = (x, z) => 34 * Math.exp(-((x / 70) ** 2) - (((z + 82) / 46) ** 2)) * (1 - ss(60, 80, Math.abs(x))) * ss(2, 26, -z) * (1 - ss(100, 128, -z));
    const hf = (x, z) => {
      const out = Math.hypot(Math.max(KX[0] - x, 0, x - KX[1]), Math.max(KZ[0] - z, 0, z - KZ[1]));
      const m = 1 - ss(0, 5, out);
      return 0.05 + hill(x, z) * (1 - m) + P * m;
    };
    // (die Kanten der Terrasse liegen auf Gitterlinien) trockene Wiese, dazwischen Buschwald
    const netz = yield* gelaende(b, linien([-80, KX[0] - 5, 7.4], [KX[0] - 5, KX[0], 5], [KX[0], KX[1], 8.3], [KX[1], KX[1] + 5, 5], [KX[1] + 5, 80, 7.4]), linien([0, KZ[1] + 5, 7], [KZ[1] + 5, KZ[1], 5], [KZ[1], KZ[0], 9], [KZ[0], KZ[0] - 5, 5], [KZ[0] - 5, -130, 11]), hf, (x, z, y) => (y > 1 && rausch(x / 19 + 4, z / 19) * 0.7 + rausch(x / 7, z / 7 + 2) * 0.3 > 0.47 ? C.grass2 : C.grass), (x, z) => 0.95 + 0.13 * rausch(x / 14, z / 14 + 4));
    yield;
    // Häuser am Hang: weiße Würfel mit flachen Ziegeldächern und bunten Läden
    const lots = [];
    let n = 0;
    for (let i = 0; i < 44; i++) {
      const x = -58 + ((i * 41) % 116);
      const z = -14 - ((i * 23) % 92);
      const w = 6 + (i % 3);
      const d = 6 + ((i + 1) % 3);
      if (x + w / 2 > KX[0] - 7 && x - w / 2 < KX[1] + 7 && z + d / 2 > KZ[0] - 7 && z - d / 2 < KZ[1] + 7) continue;
      if (lots.some((l) => Math.abs(l[0] - x) < (l[2] + w) / 2 + 0.6 && Math.abs(l[1] - z) < (l[3] + d) / 2 + 0.6)) continue;
      lots.push([x, z, w, d]);
      const corners = [netz.hoehe(x - w / 2, z - d / 2), netz.hoehe(x + w / 2, z - d / 2), netz.hoehe(x - w / 2, z + d / 2), netz.hoehe(x + w / 2, z + d / 2)];
      const y = Math.min(...corners) - 0.4;
      const top = Math.max(...corners, netz.hoehe(x, z)) + 4.2 + (i % 2) * 2.4;
      const col = [C.white, C.cream, C.white, C.ochre][i % 4];
      F.box(x, y, z, w, top - y, d, col, { g: [0.84, 1.04], skip: 'tb' });
      b.gable(x, top, z, w, d, 1.5, C.roof, { axis: i % 2 ? 'x' : 'z', oe: 0.35, og: 0.3, ridge: false });
      if (i % 2) b.at(x, 0, z, Math.PI / 2, () => F.extrude([[-d / 2, top], [d / 2, top], [0, top + 1.5]], -w / 2, w / 2, col));
      else F.extrude([[-w / 2 + x, top], [w / 2 + x, top], [x, top + 1.5]], z - d / 2, z + d / 2, col);
      // Fenster mit Läden oben links, Tür unten rechts (nur wo das Gelände sie frei lässt)
      const sc = C.shutter[n++ % C.shutter.length];
      const gl = netz.hoehe(x - w / 4, z + d / 2);
      const gr = netz.hoehe(x + w / 4, z + d / 2);
      b.at(x, 0, z + d / 2, 0, () => {
        if (gl < top - 3.0) {
          G.rect(-w / 4, top - 2.6, 0.03, 1.0, 1.4, C.dark, { licht: b.brennt(i, top) });
          if (near) for (const s of [-1, 1]) G.rect(-w / 4 + s * 0.8, top - 2.7, 0.04, 0.5, 1.6, sc);
        }
        if (gr + 2.6 < top - 0.4) G.rect(w / 4, gr + 0.02, 0.03, 1.1, 2.2, sc);
      });
    }
    // Kirche mit Glockenturm auf der Terrasse, nachts angestrahlt
    b.licht = P;
    F.box(0, P, -82, 10, 9, 16, C.white, { g: [0.86, 1.04], skip: 'tb' });
    F.extrude([[-5, P + 9], [5, P + 9], [0, P + 11.4]], -90, -74, C.white);
    b.gable(0, P + 9, -82, 10, 16, 2.4, C.roof, { axis: 'z', oe: 0.3, og: 0.3, ridge: near });
    b.at(0, 0, -74, 0, () => {
      darkArch(b, 0, P, 2, 3.2, C.dark);
      darkArch(b, 0, P + 5, 1.1, 2.2, C.dark);
    });
    const tx = 7.2;
    const tz = -77.5;
    F.box(tx, P, tz, 4.4, 17, 4.4, C.white, { g: [0.86, 1.04], skip: 'b' });
    around(b, tx, tz, 4.4, 4.4, () => darkArch(b, 0, P + 13, 1.8, 2.8, C.dark));
    F.box(tx, P + 17, tz, 5, 0.5, 5, C.cream);
    spire(F, chamfer(4.6, 4.6, 0, tx, tz), P + 17.5, P + 20.5, C.roof, { ax: tx, az: tz, bottom: true });
    b.licht = null;
    // Zypressen und Ölbäume zwischen den Häusern, Palmen an der Straße
    const free = (x, z, r) => !lots.some((l) => Math.abs(l[0] - x) < l[2] / 2 + r && Math.abs(l[1] - z) < l[3] / 2 + r);
    for (const [x, z, h] of [[-30, -40, 9], [-24, -44, 11], [28, -30, 10], [34, -36, 8], [-14, -100, 10], [24, -98, 9], [-18, -62, 9], [40, -64, 10]]) if (free(x, z, 1.2)) cypress(b, x, netz.hoehe(x, z) - 0.2, z, h);
    yield;
    yield* bewalde(b, netz, [-79, 79, -126, -3], 4.6, C.grass2, { nadel: 0, platz: (x, z) => !free(x, z, 3.2) || Math.hypot(x - 2, z + 82) < 15 });
    for (const x of [-60, -36, 30, 58]) palm(b, x, netz.hoehe(x, -5), -5, 8 + (Math.abs(x) % 3), 0.5, x);
    return { w: 160, d: 130, h: 54 };
  });

  const FIN = { grass: 0x8fbf63, shore: 0xd9c9a0, water: 0x6aa9c8, bed: 0x4a89a8, plank: 0xb08a62, red: 0xb5443a, white: 0xf4efe4, roof: 0x4f5458, birch: 0xf2efe8, birchMark: 0x6a6660, leaf: 0xa8cf6a, leaf2: 0x8fbf5a, spruce: 0x3f6f4f, spruce2: 0x4f7f5a, boat: 0xd2453a };
  /** Birke: weißer Stamm mit dunklen Strichen, lockere hellgrüne Krone. */
  function birch(b, x, y, z, h) {
    const { F, G } = b;
    const near = !b.lod;
    F.cyl(x, y, z, 0.2, 0.13, h * 0.75, FIN.birch, { seg: 6, top: false });
    if (near) for (let i = 0; i < 4; i++) {
      const yy = 0.6 + i * h * 0.15;
      b.at(x, 0, z + 0.2 - (0.07 * yy) / (h * 0.75) + 0.01, 0, () => G.rect((i % 2) * 0.06 - 0.03, y + yy, 0, 0.14, 0.07, FIN.birchMark));
    }
    b.organisch(() => F.ball(x, y + h * 0.72, z, h * 0.22, FIN.leaf, { ws: near ? 8 : 6, hs: near ? 5 : 3, sy: 1.25, g: [0.85, 1.1] }), HECKE);
    if (near) b.organisch(() => F.ball(x + h * 0.12, y + h * 0.62, z + 0.3, h * 0.15, FIN.leaf2, { ws: 6, hs: 4 }), HECKE);
  }
  landmark('saunaSee', { places: ['Jämsä', 'Kajaani', 'Kuopio', 'Lahti', 'Suonenjoki', 'Turku'], slot: 'skyline', title: 'Sauna am See' }, (b) => {
    const { F, G, L } = b;
    const near = !b.lod;
    const C = FIN;
    // Sandufer vorn, See, flaches Ufer, Wiese mit Sauna, Birken, Fichtenwald
    waterFront(b, 80, -26, { quay: C.shore, bed: C.bed, water: C.water }, { top: 0.4 });
    F.box(0, -1.2, -27, 80, 1.65, 2, C.shore, { skip: 'b' });
    F.box(0, -1.2, -41, 80, 1.8, 26, C.grass, { skip: 'b' });
    F.box(-6, 0.5, -17.5, 2.4, 0.15, 19, C.plank, { skip: 'b' });
    if (near) for (let z = -10; z >= -24; z -= 3.5) for (const s of [-1, 1]) F.cyl(-6 + s * 1.0, -0.5, z, 0.12, 0.12, 1.05, C.plank, { seg: 5 });
    const sx = -6;
    const sz = -32;
    F.box(sx, 0.6, sz, 6, 2.8, 5, C.red, { g: [0.86, 1.04], skip: 'tb' });
    F.extrude([[sx - 3, 3.4], [sx + 3, 3.4], [sx, 5.0]], sz - 2.5, sz + 2.5, C.red);
    b.gable(sx, 3.4, sz, 6, 5, 1.6, C.roof, { axis: 'z', oe: 0.3, og: 0.9, ridge: near });
    for (const s of [-1, 1]) for (const t of [-1, 1]) F.box(sx + s * 2.92, 0.6, sz + t * 2.42, 0.22, 2.8, 0.22, C.white);
    F.box(sx + 1.6, 4.0, sz - 1.4, 0.6, 2.0, 0.6, 0x7a7470);
    b.at(sx, 0, sz + 2.5, 0, () => {
      G.rect(-1.2, 0.8, 0.03, 1.0, 2.0, C.white);
      G.rect(-1.2, 0.85, 0.05, 0.8, 1.9, 0x8a5a3c);
      G.rect(1.2, 1.7, 0.03, 1.1, 0.9, C.white);
      (L ?? G).rect(1.2, 1.78, 0.05, 0.92, 0.74, 0xffd98a);
    });
    F.box(sx, 0.6, sz + 3.15, 6, 0.2, 1.3, C.plank);
    woodBoat(b, 6, 0.25, -12, 4.2, C.boat, 0);
    for (const [x, z, h] of [[-16, -30, 9], [-20, -33, 10.5], [4, -31, 8.5], [10, -34, 10], [22, -30, 9], [-30, -31, 8]]) birch(b, x, 0.6, z, h);
    for (let i = 0; i < (near ? 16 : 8); i++) {
      const x = -36 + ((i * 29) % 72);
      const z = -41 - ((i * 13) % 11);
      const h = 9 + (i % 4) * 1.8;
      for (let k = 0; k < 3; k++) b.organisch(() => F.lathe(x, 0.6 + h * k * 0.24, z, [[h * (0.3 - k * 0.07), 0], [0.1, h * 0.42]], k % 2 ? C.spruce : C.spruce2, { seg: near ? 8 : 5, bottom: true }), HECKE);
    }
    return { w: 80, d: 54, h: 15 };
  });

  // ===========================================================================================================
  // Sammelsätze: Schloss mit Garten, Stadion, Autozug-Verladung, Grenzposten, Passhütte, Zoo-Eingang
  // ===========================================================================================================
  const SCH = { wall: 0xf0dfc7, stein: 0xc98e77, white: 0xf6f2e8, roof: 0x6f7c8a, roofDark: 0x5c6876, hedge: 0x5f9a4a, hedge2: 0x6faa56, gravel: 0xe6dcc4, lawn: 0x92c066, water: 0x7cc8ec, pane: 0x56677a, gold: 0xe6c25a, dark: 0x5a5048 };
  // Wand, Einfassungen und Dach nach den Ansichten in plan/ORTE.md.
  // Hanau, Darmstadt und Mannheim teilen sich den hellen Putz mit rotem Stein.
  const schlossfarben = new Map();
  function fassung(orte, wall, stein, roof = SCH.roof) {
    const farben = { ...SCH, wall, stein, roof, roofDark: mix(roof, 0x000000, 0.16) };
    for (const ort of orte) schlossfarben.set(ort, farben);
  }
  fassung(['Karlsruhe', 'Bonn'], 0xf3cb73, 0xfff1d6, 0x494b51);
  fassung(['Osnabrück'], 0xf4c654, 0xfff1d6, 0xab5e44);
  fassung(['Potsdam'], 0xf4da91, 0xfff1d6, 0x638d82);
  fassung(['Ludwigsburg'], 0xf4dc9e, 0xfff2db, 0x99564a);
  fassung(['Celle'], 0xf9f6ec, 0xddd8c9, 0xb35e47);
  fassung(['Saarbrücken', 'Wolfsburg'], 0xf9f6ec, 0xd8d2c7, 0x4b505b);
  fassung(['Braunschweig', 'Erlangen', 'Bayreuth'], 0xd9c7aa, 0xb7a58d, 0x535863);
  fassung(['Münster'], 0xae5341, 0xf3e2be, 0x48484e);
  fassung(['Schwetzingen'], 0xeeb2a4, 0xf7e4c9, 0x616268);
  fassung(['Weimar'], 0xf4ead8, 0xcbbcaa, 0xb26449);
  fassung(['Prien am Chiemsee'], 0xe2dbcc, 0xc1b59e, 0x535a5f);

  /** Mansarddach über w × d um (x, z) ab y: steiler unterer Teil, flacher oberer. */
  function mansard(b, x, y, z, w, d, col) {
    b.dach(() => loft(b.F, [[chamfer(w + 0.6, d + 0.6, 0, x, z), y], [chamfer(w - 2.4, d - 2.4, 0, x, z), y + 3.2], [chamfer(w - 6, d - 6, 0, x, z), y + 4.4]], [col, mix(col, 0x000000, 0.12)], { g: [0.9, 1.06], bottom: true }));
  }
  landmark('schloss', { places: ['Mannheim', 'Hanau', 'Darmstadt'], slot: 'skyline', far: true, title: 'Schloss mit Garten', strahler: 0 }, (b) => {
    const { F, G, W } = b;
    const near = !b.lod;
    const ort = b.ort ?? 'Mannheim';
    const C = schlossfarben.get(ort) ?? SCH;
    F.box(0, 0, -36, 130, 0.1, 72, C.gravel, { skip: 'b' });
    // Garten: Rasenparterre mit Hecken und Kugelbäumchen, Wasserbecken mit Fontäne in der Mitte
    for (const s of [-1, 1]) {
      F.box(s * 24, 0.1, -12, 34, 0.06, 16, C.lawn, { skip: 'b' });
      if (near) b.organisch(() => {
        for (const [dx, dz, w, d] of [[0, -7.6, 34, 0.8], [0, 7.6, 34, 0.8], [-16.6, 0, 0.8, 14.4], [16.6, 0, 0.8, 14.4]]) F.rbox(s * 24 + dx, 0.16, -12 + dz, w, 0.9, d, 0.3, C.hedge, { seg: 2 });
      }, true);
      for (const dx of [-10, 0, 10]) b.organisch(() => F.ball(s * 24 + dx, 1.3, -12, 1.2, C.hedge2, { ws: 8, hs: 5, sy: 1.1 }), HECKE);
    }
    pond(b, 0, -12, 8, 8, 0.1, C.water, C.white);
    W.jet([0, 0.3, -12], [0, 7, 0], 0.32, 0.14, 0xe2f3ff, { apex: true, n: near ? 8 : 3, seg: near ? 7 : 4, r1: 0.17, ph: 1.3, pulse: 0.35 });
    // Mittelbau mit Uhr und drei Eingängen, zwei lange Flügel, vortretende Eckpavillons
    const fz = -26;
    const secs = [[-15, 15, 18, 18, 0, C.wall, C.roof], [15, 49, 14, 14, 0, C.wall, C.roof], [-49, -15, 14, 14, 0, C.wall, C.roof], [49, 59, 16, 16, 0.6, C.wall, C.roofDark], [-59, -49, 16, 16, 0.6, C.wall, C.roofDark]];
    for (const [x0, x1, h, d, dz, wall, roof] of secs) {
      const w = x1 - x0;
      const cx = (x0 + x1) / 2;
      const cz = fz + dz - d / 2;
      F.box(cx, 0, cz, w, h, d, wall, { g: [0.86, 1.04], skip: 'tb' });
      mansard(b, cx, h, cz, w, d, roof);
      F.box(cx, h - 0.5, cz, w + 0.4, 0.5, d + 0.4, C.stein);
      // Fensterachsen, auf dem Dach Gauben über jeder Achse
      // Am Mittelbau sitzen drei Achsen auf dem Vorbau und je zwei daneben.
      // Bei sechs statt sieben Achsen schneidet er in die ersten Scheiben.
      const nw = cx === 0 ? 7 : Math.round(w / 4.9);
      const reihen = cx === 0 ? [1.4, 6.8, 12.4] : [1.4, 5.6, 9.8];
      const seite = (breite, n, vorn) => {
        // Das Sandsteinband trennt das Erdgeschoss vom Hauptgeschoss.
        if (near) F.box(0, 4.65, 0.12, breite, 0.52, 0.24, C.stein, { skip: 'k' });
        else G.rect(0, 4.65, 0.13, breite, 0.52, C.stein);
        for (const x of [-(breite / 2 - 0.54), breite / 2 - 0.54]) {
          if (near) F.box(x, 0, 0.17, 0.78, h - 0.54, 0.34, C.stein, { skip: 'kb' });
          else G.rect(x, 0, 0.28, 0.78, h - 0.54, C.stein);
        }
        for (let i = 0; i < n; i++) {
          const x = -breite / 2 + (breite * (i + 0.5)) / n;
          if (vorn && cx === 0 && Math.abs(x) < 7.3) continue;
          for (const y of reihen) {
            if (near) G.rect(x, y - 0.12, 0.02, 1.64, 2.84, C.stein);
            G.rect(x, y, 0.04, 1.4, 2.6, C.pane, { g: [1.12, 0.72], licht: b.brennt(cx + x, y) });
          }
          if (near && vorn) {
            F.box(x, h + 0.5, -0.7, 1.3, 1.7, 1.5, C.stein);
            b.dach(() => F.box(x, h + 2.2, -0.75, 1.7, 0.25, 1.7, roof));
            G.rect(x, h + 0.75, 0.07, 0.9, 1.2, C.pane);
          }
        }
      };
      b.at(cx, 0, fz + dz, 0, () => seite(w, nw, true));
      // Nur an den Eckpavillons liegt die ganze Schmalseite im Freien.
      if (Math.abs(cx) === 54) {
        const s = Math.sign(cx);
        b.at(cx + s * w / 2, 0, cz, s * Math.PI / 2, () => seite(d, 3, false));
      }
    }
    // Das Motiv für die gemeinsame Mitte ist die Front zum Ehrenhof in Mannheim.
    // Flacher Abschluss, die mittlere Tür etwas höher.
    F.box(0, 0.1, fz + 0.6, 14.6, 17.9, 1.2, C.wall, { skip: 'kb' });
    F.box(0, 18, fz - 1.45, 14.6, 0.45, 5.3, C.stein);
    b.at(0, 0, fz + 1.2, 0, () => {
      for (const x of [-4, 0, 4]) {
        darkArch(b, x, 0.12, x ? 2.25 : 2.8, x ? 4.1 : 4.8, C.dark);
        for (const y of [6.3, 11.9]) {
          if (near) G.rect(x, y - 0.12, 0.02, 2.4, 3.84, C.stein);
          G.rect(x, y, 0.04, 2.16, 3.6, C.pane, { licht: b.brennt(x, y) });
        }
      }
      for (const x of [-6.6, -2, 2, 6.6]) G.rect(x, 5.4, 0.03, 0.55, 11.9, C.stein);
      for (const y of [5, 17.4]) F.box(0, y, 0.11, 14.6, 0.4, 0.22, C.stein, { skip: 'k' });
    });
    // Das Mansarddach läuft auch hinter dem Mannheimer Aufsatz durch.
    if (ort === 'Mannheim') {
      F.box(0, 18.45, fz - 2, 13.2, 5.3, 5.4, C.wall, { skip: 'b' });
      F.box(0, 23.75, fz - 2, 13.6, 0.44, 5.8, C.stein);
      b.at(0, 0, fz + 0.7, 0, () => {
        for (const x of [-5, -2.7, 2.7, 5]) G.rect(x, 19.2, 0.03, 1.37, 3.6, C.pane);
        goldDial(b, 0, 21.1, 1.85, C.dark, C.gold);
      });
    }
    return { w: 130, d: 72, h: 27 };
  });

  const STA = { glas: mix(PAL.glassDark, PAL.steel, 0.25), shell: 0xf2f1ec, shellDark: 0xc9cbce, rib: 0xdcdee2, roof: 0xe6e8ea, roofEdge: 0xb9bec4, under: 0x9aa0a8, seatA: 0xd2453a, seatB: 0x3f7ab8, walk: 0xe9e6de, wall: 0x6a7078, pitch: 0x6fb04f, pitch2: 0x7fbf5a, apron: 0x5f9a4a, line: 0xf6f6f2, mast: 0xb9bec4, lamp: 0xfff1c8, ground: 0xc9c2b4, dark: 0x4a4f58, flag: [0xd2453a, 0xf2c94a, 0x3f7ab8, 0x3f8f5a] };
  /** Fußball als runde Tafel (Halbmesser 4,2 m) um die Höhe y, z vor der Wand. */
  function fussball(b, y, z, near) {
    const { F, G } = b;
    const p = (r, a) => [r * Math.sin(a), y + r * Math.cos(a)];
    F.extrude(circle(4.2, near ? 28 : 14).map(([x, v]) => [x, v + y]), z - 1.6, z, STA.line, { caps: 'fb' });
    const flach = (pts) => G.extrude(pts.reverse(), z, z + 0.03, STA.dark, { caps: 'f', sides: false });
    flach(Array.from({ length: 5 }, (_, i) => p(1.45, (i * TAU) / 5)));
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      flach([p(2.75, a), p(3.35, a + 0.3), p(4.05, a + 0.24), p(4.05, a - 0.24), p(3.35, a - 0.3)]);
      if (near) flach([p(1.4, a + 0.05), p(2.8, a + 0.025), p(2.8, a - 0.025), p(1.4, a - 0.05)]);
    }
  }
  // Über den Eingängen steht, was in den Stadien vor der Kamera gesagt wurde (Quellen: plan/AUFSCHRIFTEN.md), in der Landessprache
  const TAFELN = [['1. Liga,|SkylineTV!', '#2f5f9e', [0, 9.5, -8.72], 0], ['Adamkurve', '#2f7a3a', [-78.28, 9.5, -70], -Math.PI / 2]];
  const stadiontafeln = (kit) => TAFELN.map(([text, grund, ort, dreh]) => {
    const m = textPanel(kit.core, 'sign:stadion-' + text, 14, 2, 1024, (ctx, cw, ch) => {
      ctx.fillStyle = grund;
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#fdfbf5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const zeile = wort(text).replace('|', ' ');
      fitFont(ctx, zeile, Math.round(ch * 0.72), cw - 60);
      ctx.fillText(zeile, cw / 2, ch * 0.54);
    });
    m.position.set(...ort);
    m.rotation.y = dreh;
    return m;
  });
  landmark('stadion', { places: [], slot: 'skyline', far: true, title: 'Stadion', extras: stadiontafeln }, (b) => {
    const { F, G, L } = b;
    const near = !b.lod;
    const C = STA;
    const cz = -70;
    const k = near ? 8 : 4;
    const R = (w, d, r) => rrect(w, d, r, k, 0, cz);
    F.box(0, 0, cz, 190, 0.1, 140, C.ground, { skip: 'b' });
    // Außenhaut mit Sockel (Normalen nach außen); Dach als Keil: oben, Innenkante, Unterseite; Ränge mit Rückwand.
    // Ränge und Innenkante laufen von oben nach unten, damit ihre Normalen nach innen zeigen.
    const ring = [[R(150, 116, 36), 0], [R(150, 116, 36), 4.4], [R(148, 114, 35), 21], [R(146, 112, 34), 25]];
    const top = ring[3][0];
    loft(F, ring, [C.shellDark, C.shell, C.shell], { top: false, smooth: 0.9, g: [0.86, 1.04] });
    b.dach(() => loft(F, [[top, 25], [R(110, 76, 18), 27.4], [R(110, 76, 18), 26.7], [top, 25]], [C.roof, C.roofEdge, C.under], { top: false, smooth: 0.9 }));
    loft(F, [[top, 25], [top, 20], [R(126, 94, 26), 11], [R(123, 91, 25), 10.4], [R(102, 72, 14), 1.6], [R(102, 72, 14), 0.1]], [C.under, C.seatA, C.walk, C.seatB, C.wall], { top: false, smooth: 0.9 });
    // Spielfeld in Streifen, Linien, Tore
    F.box(0, 0.1, cz, 101, 0.04, 71, C.apron, { skip: 'b' });
    for (let i = 0; i < 8; i++) F.box(-42 + i * 12, 0.14, cz, 12, 0.04, 66, i % 2 ? C.pitch2 : C.pitch, { skip: 'b' });
    if (near) {
      b.xf([0, 0.185, cz], [-Math.PI / 2, 0, 0], 1, () => {
        for (const y of [-33.15, 32.85]) G.rect(0, y, 0, 96.3, 0.3, C.line);
        for (const x of [-48, 0, 48]) G.rect(x, -33, 0, 0.3, 66, C.line);
        for (const s of [-1, 1]) {
          G.rect(s * 31.5, -20, 0, 0.3, 40, C.line);
          for (const y of [-20.15, 19.85]) G.rect(s * 39.75, y, 0, 16.5, 0.3, C.line);
        }
        G.extrude(circle(9.3, 40), 0, 0.01, C.line, { caps: 'f', sides: false, holes: [circle(9.0, 40)] });
      });
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) F.box(s * 48, 0.18, cz + t * 3.65, 0.15, 2.4, 0.15, C.line);
        F.box(s * 48, 2.58, cz, 0.15, 0.15, 7.45, C.line);
      }
    }
    // Rippen auf der Außenhaut, gleich weit voneinander. Dazwischen unten Glas und Tore, darüber Fensterbänder und Fahnenbahnen in den
    // Farben der Ränge, unter dem Dach der offene Umlauf. Bis zum 30.12.2026 war hier nur glatter Beton (#672)
    const saeulen = top.flatMap((_, i) => {
      const [p, q] = [0, 1].map((o) => ring.map(([pts]) => pts[(i + o) % pts.length]));
      const l = Math.hypot(q[0][0] - p[0][0], q[0][1] - p[0][1]);
      const n = l < 20 ? 1 : Math.round(l / (near ? 7.6 : 15));
      return Array.from({ length: n }, (__, f) => p.map(([x, z], j) => [x + ((q[j][0] - x) * f) / n, z + ((q[j][1] - z) * f) / n]));
    });
    for (const p of saeulen) for (let j = 1; j < 3; j++) F.rod([p[j][0], ring[j][1], p[j][1]], [p[j + 1][0], ring[j + 1][1], p[j + 1][1]], 0.45, C.rib, { seg: 4 });
    saeulen.forEach((p, i) => {
      const q = saeulen[(i + 1) % saeulen.length];
      const l = Math.hypot(q[0][0] - p[0][0], q[0][1] - p[0][1]);
      const [nx, nz] = [(q[0][1] - p[0][1]) / l, (p[0][0] - q[0][0]) / l];
      const punkt = (f, y, vor = 0.14) => {
        const j = y < 4.4 ? 0 : y < 21 ? 1 : 2;
        const u = (y - ring[j][1]) / (ring[j + 1][1] - ring[j][1]);
        const [x, z] = [0, 1].map((o) => (p[j][o] + (p[j + 1][o] - p[j][o]) * u) * (1 - f) + (q[j][o] + (q[j + 1][o] - q[j][o]) * u) * f);
        return [x + nx * vor, y, z + nz * vor];
      };
      const feld = (f0, f1, y0, y1, col, o) => G.quad(punkt(f1, y0), punkt(f0, y0), punkt(f0, y1), punkt(f1, y1), col, o);
      const an = b.brennt(i, 0);
      feld(0.08, 0.92, 0.5, 4.1, C.glas, { licht: an });
      if (i % 3 === 1) feld(0.24, 0.76, 7, 18.4, C.flag[i % 4]);
      else for (const y of near ? [7.2, 11.2, 15.2] : [7.2, 13]) feld(0.12, 0.88, y, y + (near ? 2.3 : 3.6), C.glas, { licht: b.brennt(i, y) });
      feld(0.07, 0.93, 21.4, 23.9, C.dark);
      // Die Sprossen stehen 2 cm vor dem Glas, in seiner Ebene flimmerten sie
      if (near) for (const f of [0.35, 0.65]) G.quad(...[[0.012, 0.5], [-0.012, 0.5], [-0.012, 4.1], [0.012, 4.1]].map(([u, y]) => punkt(f + u, y, 0.16)), C.rib);
    });
    // Vordach rundum in der Vereinsfarbe, darunter die Kassen
    loft(F, [[R(149, 115, 35.5), 4.55], [R(153.4, 119.4, 37.7), 4.7], [R(153.4, 119.4, 37.7), 5.3], [R(149, 115, 35.5), 5.5]], [C.under, C.seatA, C.seatA], { top: false, smooth: 0.9 });
    // Haupteingang zur Straße und einer an der Stirn, darüber ein großer Fußball
    for (const [x, z, a] of [[0, cz + 58, 0], [-75, cz, -Math.PI / 2]]) b.at(x, 0, z, a, () => {
      F.box(0, 0.1, 1.2, 15.6, 7.4, 3.6, C.shell, { skip: 'b' });
      F.box(0, 7.5, 1.4, 16.8, 0.6, 5, C.seatA, { bottom: true });
      for (const u of [-5, 0, 5]) {
        G.rect(u, 0.3, 3.03, 4, 4.6, C.glas, { licht: true });
        if (near) for (const v of [-1, 0, 1]) G.rect(u + v, 0.3, 3.05, 0.12, 4.6, C.rib);
        G.rect(u, 5.4, 3.03, 4, 1.3, C.seatB);
      }
      F.box(0, 8.1, 2.9, 14.6, 2.8, 0.7, C.seatB, { bottom: true });
      fussball(b, 15.6, 1.3, near);
    });
    if (near) {
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
        const x = -36 + i * 12;
        const z = cz + s * 56;
        F.cyl(x, 25, z, 0.12, 0.1, 5, C.mast, { seg: 4 });
        F.box(x + 0.9, 28.6, z, 1.8, 1.2, 0.06, C.flag[(i + (s > 0 ? 0 : 2)) % 4]);
      }
    }
    // vier Flutlichtmasten an den Ecken, Lampen zur Mitte
    for (const [x, z] of [[-72, cz + 56], [72, cz + 56], [-72, cz - 56], [72, cz - 56]]) {
      F.cyl(x, 0.1, z, 0.9, 0.6, 40, C.mast, { seg: 8 });
      b.at(x, 0, z, Math.atan2(-x, cz - z), () => {
        F.box(0, 39, 0, 7, 4, 0.6, C.mast);
        (L ?? G).rect(0, 39.4, 0.32, 6.4, 3.2, C.lamp);
      });
    }
    return { w: 190, d: 140, h: 43 };
  });

  const AZ = { concrete: 0xcfcac0, concreteDark: 0xb3ada2, rail: 0x8a8f96, sleeper: 0x7a6a5a, wagon: 0x3f6fa8, wagonDark: 0x2f5a8e, white: 0xf4f1ea, deck: 0x9aa1a8, red: 0xd2453a, yellow: 0xf2c94a, pane: 0x56677a, gravel: 0xb9b2a6, tyre: 0x55585e };
  /** Autotransportwagen (Länge 26 m) längs x um (x, z): zwei Ebenen, offene Seiten mit Streben. */
  function carWagon(b, x, z) {
    const { F } = b;
    const near = !b.lod;
    const C = AZ;
    for (const dx of [-9, 9]) for (const s of [-1, 1]) b.xf([x + dx, 0.71, z + s * 0.75], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.08, 0, 0.45, 0.45, 0.16, C.tyre, { seg: 8, bottom: true }));
    F.box(x, 1.0, z, 26, 0.35, 3.0, C.wagonDark);
    F.box(x, 3.7, z, 26, 0.3, 2.9, C.deck);
    F.box(x, 6.2, z, 26, 0.35, 3.1, C.wagon);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) F.box(x - 12.8 + i * 3.2, 1.35, z + s * 1.42, 0.22, 4.85, 0.16, C.wagon);
    if (near) for (const s of [-1, 1]) F.box(x, 2.6, z + s * 1.45, 26, 0.12, 0.08, C.white);
  }
  /** Spielzeugauto (Länge 4 m) mit der Mitte auf (x, y, z), längs x. */
  function toyCar(b, x, y, z, col) {
    b.F.rbox(x, y, z, 4.0, 0.9, 1.8, 0.4, col, { seg: 2 });
    b.F.rbox(x - 0.3, y + 0.9, z, 2.2, 0.7, 1.6, 0.35, mix(col, 0xffffff, 0.2), { seg: 2 });
  }
  landmark('autozug', { places: [], slot: 'open', title: 'Autozug-Verladung' }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = AZ;
    F.box(0, 0, -8, 80, 0.1, 16, C.gravel, { skip: 'b' });
    // Auffahrrampe von links, Bühne, Gleis mit zwei Autotransportwagen, Wärterhäuschen mit Schranke
    F.extrude([[-40, 0.1], [-30, 1.35], [-27, 1.35], [-27, 0.1]], -11.6, -8.4, C.concreteDark, { g: [0.88, 1.04] });
    for (const s of [-1, 1]) F.box(6.5, 0.1, -10 + s * 0.75, 67, 0.16, 0.12, C.rail, { skip: 'b' });
    if (near) for (let x = -26.4; x <= 39.6; x += 1.2) F.box(x, 0.1, -10, 0.3, 0.08, 2.6, C.sleeper, { skip: 'b' });
    F.box(39.6, 0.1, -10, 0.6, 1.2, 2.4, C.red);
    carWagon(b, -14, -10);
    carWagon(b, 13, -10);
    const tints = [C.red, C.yellow, 0x5ec8c0, 0xf4f1ea, 0x8a5aa8, 0xf08a3a, 0x7fbf5a];
    for (let i = 0; i < 4; i++) toyCar(b, -23 + i * 5.2, 1.35, -10, tints[i]);
    for (let i = 0; i < 3; i++) toyCar(b, 5 + i * 5.4, 4.0, -10, tints[4 + i]);
    b.xf([-34, 0.1 + 1.25 * 0.6, -10], [0, 0, Math.atan2(1.25, 10)], 1, () => toyCar(b, 0, 0, 0, 0x3f7ab8));
    F.box(30, 0.1, -3, 3.4, 2.8, 3.0, C.white, { g: [0.88, 1.04], skip: 'b' });
    F.box(30, 2.9, -3, 4.0, 0.3, 3.6, C.red);
    b.at(30, 0, -1.5, 0, () => G.rect(0, 1.2, 0.03, 2.2, 1.0, C.pane, { licht: true }));
    F.cyl(26, 0.1, -2.5, 0.2, 0.2, 1.0, C.white, { seg: 6 });
    for (let i = 0; i < 6; i++) F.box(26 - 0.6 - i * 0.9, 0.95, -2.5, 0.9, 0.16, 0.16, i % 2 ? C.white : C.red);
    return { w: 80, d: 16, h: 6.6 };
  });

  const GP = { white: 0xf6f2e8, roof: 0x5c6876, red: 0xd2453a, pole: 0xb9bec4, glass: 0x8fb0c4, flower: 0xe5483a, kerb: 0xd6d0c4, green: 0x8fbf63 };
  landmark('grenzposten', {
    places: [], slot: 'open', title: 'Grenzposten',
    extras: (kit) => {
      const m = textPanel(kit.core, 'sign:grenze', 4.0, 1.0, 512, (ctx, cw, ch) => {
        ctx.fillStyle = '#2f5f9e';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = '#fdfbf5';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, cw - 20, ch - 20);
        ctx.fillStyle = '#fdfbf5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fitFont(ctx, 'Gute Fahrt!', Math.round(ch * 0.5), cw - 60);
        ctx.fillText('Gute Fahrt!', cw / 2, ch * 0.54);
      });
      m.position.set(0, 6.3, -1.66);
      return [m];
    },
  }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = GP;
    F.box(0, 0, -6, 22, 0.15, 12, C.kerb, { skip: 'b' });
    // Dach auf vier Stützen, darunter das Häuschen mit Fenstern rundum, Schranke, Blumenkübel
    for (const x of [-9, 9]) for (const z of [-1.5, -10.5]) F.cyl(x, 0.15, z, 0.25, 0.25, 4.6, C.pole, { seg: 8 });
    F.rbox(0, 4.75, -6, 20, 0.9, 10, 0.4, C.white, { seg: 2 });
    F.box(0, 4.7, -6, 20.2, 0.12, 10.2, C.roof);
    F.box(0, 5.65, -1.85, 4.4, 1.3, 0.3, C.white);
    F.box(0, 0.15, -6, 4, 3, 3.4, C.white, { g: [0.88, 1.04], skip: 'b' });
    around(b, 0, -6, 4, 3.4, (w) => G.rect(0, 1.2, 0.03, w - 1.0, 1.3, C.glass, { g: [1.12, 0.78], licht: true }));
    F.cyl(3.4, 0.15, -1.2, 0.25, 0.25, 1.1, C.white, { seg: 8 });
    for (let i = 0; i < 7; i++) F.box(3.4 + 0.4 + i * 0.8, 1.0, -1.2, 0.8, 0.18, 0.16, i % 2 ? C.white : C.red);
    if (near) for (const x of [-6, 6]) {
      F.cyl(x, 0.15, -11, 0.6, 0.5, 0.7, C.kerb, { seg: 8 });
      F.ball(x, 0.95, -11, 0.55, C.green, { ws: 8, hs: 5 });
      for (let i = 0; i < 5; i++) F.ball(x + Math.sin(i * 1.3) * 0.4, 1.2, -11 + Math.cos(i * 1.3) * 0.4, 0.12, C.flower, { ws: 4, hs: 2 });
    }
    return { w: 22, d: 12, h: 7 };
  });

  const PH = { stone: 0xb8b0a2, stoneDark: 0x9c9486, wood: 0x9a6a44, woodDark: 0x7a5236, roof: 0x7a7470, shutterR: 0xd2453a, white: 0xf4efe4, meadow: 0x8fbf63, rock: 0xa49d92, red: 0xd2453a, pane: 0x4c5562 };
  landmark('passhuette', {
    places: [], slot: 'skyline', title: 'Passhütte',
    extras: (kit) => {
      const m = textPanel(kit.core, 'sign:passhoehe', 3.2, 0.8, 512, (ctx, cw, ch) => {
        ctx.fillStyle = '#8a5a3c';
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#fdf3dc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fitFont(ctx, 'Passhöhe', Math.round(ch * 0.55), cw - 50);
        ctx.fillText('Passhöhe', cw / 2, ch * 0.55);
      });
      m.position.set(-9, 2.3, -3.37);
      return [m];
    },
  }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = PH;
    // Almwiese mit Felsen, Hütte: Steinsockel, Holz darüber, flaches Dach mit Steinen, Läden, Blumen
    F.box(0, 0, -11, 34, 0.1, 22, C.meadow, { skip: 'b' });
    const hx = 4;
    const hz = -12;
    F.box(hx, 0.1, hz, 12, 3.2, 9, C.stone, { g: [0.86, 1.02], skip: 'b' });
    F.box(hx, 3.3, hz, 12, 3.0, 9, C.wood, { g: [0.88, 1.04], skip: 'tb' });
    b.at(hx, 0, hz, Math.PI / 2, () => F.extrude([[-4.5, 6.3], [4.5, 6.3], [0, 8.5]], -6, 6, C.wood));
    b.gable(hx, 6.3, hz, 12, 9, 2.2, C.roof, { axis: 'x', oe: 1.0, og: 0.9, ridge: near });
    if (near) for (const dz of [1.3, 3.0]) for (let i = 0; i < 6; i++) {
      const x = hx - 4.6 + i * 1.84 + (dz > 2 ? 0.5 : 0);
      F.ball(x, 6.3 + 2.2 * (1 - dz / 4.5) + 0.17, hz + dz, 0.35, C.stoneDark, { ws: 5, hs: 3, sy: 0.6 });
    }
    b.at(hx, 0, hz + 4.5, 0, () => {
      G.rect(0, 0.1, 0.03, 1.4, 2.4, C.woodDark);
      for (const [x, y] of [[-4, 1.0], [4, 1.0], [-3, 4.0], [0, 4.0], [3, 4.0]]) {
        G.rect(x, y, 0.03, 1.1, 1.2, C.pane, { licht: b.brennt(x, y) });
        if (near) for (const s of [-1, 1]) {
          G.rect(x + s * 0.9, y - 0.05, 0.05, 0.55, 1.3, C.shutterR);
          G.rect(x + s * 0.9, y + 0.5, 0.06, 0.18, 0.18, C.white);
        }
        if (near && y > 3) b.flowerBox(x, y - 0.1, 1.3, C.red, Math.round(x * 3 + 9));
      }
    });
    F.box(hx, 0.1, hz + 5.0, 3, 0.3, 1.0, C.woodDark);
    // Felsen, Bank, Wegweiser
    for (const [x, z, r] of [[-12, -18, 2.4], [-14, -14, 1.6], [14, -19, 2.0], [-4, -19.5, 1.4]]) F.ball(x, 0.1, z, r, C.rock, { ws: 7, hs: 4, sy: 0.7, g: [0.85, 1.06] });
    F.box(-3, 0.1, -6, 2.6, 0.45, 0.6, C.woodDark);
    F.box(-3, 0.55, -6.2, 2.6, 0.12, 0.25, C.wood);
    F.cyl(-10.5, 0.1, -3.6, 0.12, 0.1, 2.8, C.woodDark, { seg: 6 });
    F.cyl(-7.5, 0.1, -3.6, 0.12, 0.1, 2.8, C.woodDark, { seg: 6 });
    F.box(-9, 1.85, -3.5, 3.4, 0.9, 0.12, C.woodDark);
    return { w: 34, d: 22, h: 9 };
  });

  const ZOO = { wood: 0xb98a5a, woodDark: 0x8a6448, green: 0x6faa56, white: 0xf6f2e8, red: 0xd2453a, pane: 0x56677a, path: 0xe2d4b4, pennant: [0xd2453a, 0xf2c94a, 0x3f7ab8, 0x3f8f5a, 0xf08a3a] };
  landmark('zooEingang', {
    places: [], slot: 'square', title: 'Zoo-Eingang',
    extras: (kit) => {
      const m = textPanel(kit.core, 'sign:tierpark', 9.0, 1.8, 1024, (ctx, cw, ch) => {
        ctx.fillStyle = '#f2c25a';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = '#8a5a3c';
        ctx.lineWidth = 12;
        ctx.strokeRect(12, 12, cw - 24, ch - 24);
        ctx.fillStyle = '#6b3f2a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fitFont(ctx, 'Tierpark', Math.round(ch * 0.62), cw - 120);
        ctx.fillText('Tierpark', cw / 2, ch * 0.55);
      });
      m.position.set(0, 7.9, -2.66);
      // die Giraffe schaut über den Zaun, der Elefant steht hinter dem Tor (tiere.js), ein Netz aus Plüsch
      return [m, tierNetz(kit.core, [{ name: 'giraffe', x: 9.5, y: 0.1, z: -8.5, ry: -0.55, farben: GIRAFFE }, { name: 'elefant', x: 0.8, y: 0.1, z: -10.2, ry: 0.4, farben: ELEFANT }])];
    },
  }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = ZOO;
    F.box(0, 0, -7, 32, 0.1, 14, C.path, { skip: 'b' });
    // Tor: zwei Pfeiler aus Stämmen, Querbalken mit Schild, Wimpelkette, Kassenhäuschen, Zaun mit Hecke
    for (const s of [-1, 1]) {
      F.cyl(s * 5.5, 0.1, -3, 0.6, 0.5, 9.2, C.wood, { seg: 10 });
      F.ball(s * 5.5, 9.4, -3, 0.7, C.green, { ws: 8, hs: 5 });
    }
    F.box(0, 6.8, -3, 12.4, 2.2, 0.6, C.woodDark);
    if (near) {
      const tips = Array.from({ length: 9 }, (_, i) => [-4.8 + i * 1.2, 6.4 - 0.5 * Math.sin((i / 8) * Math.PI)]);
      tips.forEach(([x, y], i) => b.at(x, 0, -2.5, 0, () => F.extrude([[-0.4, y], [0.4, y], [0, y - 0.9]], -0.03, 0.03, C.pennant[i % C.pennant.length])));
      const line = [[-4.95, 6.6], ...tips, [4.95, 6.6]];
      for (let i = 0; i + 1 < line.length; i++) F.rod([line[i][0], line[i][1], -2.5], [line[i + 1][0], line[i + 1][1], -2.5], 0.025, C.white, { seg: 3 });
    }
    for (const s of [-1, 1]) {
      F.box(s * 11.5, 0.1, -3, 8, 1.6, 0.4, C.woodDark);
      F.rbox(s * 11.5, 1.7, -3.5, 8, 1.4, 1.2, 0.5, C.green, { seg: 2 });
    }
    F.box(-11, 0.1, -9, 5, 3, 4, C.white, { g: [0.88, 1.04], skip: 'b' });
    F.box(-11, 3.1, -9, 5.6, 0.4, 4.6, C.red);
    b.at(-11, 0, -7, 0, () => G.rect(0, 1.2, 0.03, 3, 1.1, C.pane));
    return { w: 32, d: 14, h: 10 };
  });
}

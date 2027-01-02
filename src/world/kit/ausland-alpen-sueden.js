// Stadt-Baukasten, Teil Wahrzeichen im Ausland: bunte Häuserzeilen (houseRow), Innsbruck, die Schweiz (Bern, Zürich, Basel) und Spanien und Portugal (Palma,
// Barcelona, Lissabon/Funchal).
// Aus abroad.js gelöst; dieselben Regeln wie dort. abroad.js ruft die Teile der Reihe nach auf und reicht die Werkzeuge
// von landmarks.js (T) und die Helfer der Teile davor herein.
import { PAL, CITY, mix } from './citycore.js';
import { BLUMEN, FASSADE, LACK, STEIN } from './palette.js';
import { ALP, fichten, gelaende, grate, linien, rausch, streu } from './berge.js';
import { arch } from './town.js';
import { ballTree } from './parts.js';
import { TAU, ss } from './wahrzeichen-formen.js';

/** Meldet die Stücke dieses Teils an (T: Werkzeuge und Helfer), gibt die Helfer zurück, die spätere Teile brauchen. */
export function registerAlpenSueden(T) {
  const { landmark, prism, spire, chamfer, ngon, dial, pinnacle, lancet, merlons, chevronRoof, palm, legFrameAt } = T;
  // Bunte Häuserzeilen (Innsbruck, Zürich, Nyhavn, Lissabon …) teilen sich houseRow
  // ===========================================================================================================
  const ROW = { trim: 0xfbf6ec, pane: 0x4f6272, door: 0x6b4a36, roof: 0xb8573f };

  /**
   * Häuserzeile ab x0 nach rechts, Front bei z (schaut nach +z), Fuß bei o.y: list = [[Breite, Traufhöhe, Farbe, Dach,
   * Dachfarbe], …] mit Dach 'x' (First längs der Zeile), 'z' (Giebel nach vorn) oder 'flat' (Gesims). o.d Tiefe,
   * o.fh Geschosshöhe, o.trim / o.pane / o.door Farben, o.roof Dachfarbe. Gibt das rechte Ende zurück.
   */
  function houseRow(b, x0, z, list, o = {}) {
    const { F, G } = b;
    const near = !b.lod;
    const d = o.d ?? 10;
    const fh = o.fh ?? 3.2;
    const trim = o.trim ?? ROW.trim;
    const pane = o.pane ?? ROW.pane;
    let x = x0;
    for (const [w, h, col, roof = 'x', rc = o.roof ?? ROW.roof] of list) {
      b.at(x + w / 2, o.y ?? 0, z, 0, () => {
        F.box(0, 0, -d / 2, w, h, d, col, { g: [0.84, 1.04], skip: roof === 'flat' ? 'b' : 'tb' });
        if (roof === 'flat') F.box(0, h, -d / 2, w, 0.5, d + 0.3, trim, { g: [0.95, 1.04] });
        else {
          // Dachraum als Prisma (schließt die Giebel), darüber die Dachplatten
          const rh = roof === 'z' ? Math.min(w * 0.6, 4.6) : Math.min(d * 0.32, 3.4);
          if (roof === 'z') F.extrude([[-w / 2, h], [w / 2, h], [0, h + rh]], -d, 0, col, { g: [0.96, 1.06] });
          else b.at(0, 0, -d / 2, Math.PI / 2, () => F.extrude([[-d / 2, h], [d / 2, h], [0, h + rh]], -w / 2, w / 2, col, { g: [0.96, 1.06] }));
          b.gable(0, h, -d / 2, w, d, rh, rc, { axis: roof, oe: 0.3, og: roof === 'z' ? 0.35 : 0.1, ridge: near });
          if (roof === 'z' && rh > 2.6) {
            if (near) G.rect(0, h + 0.55, 0.02, 1.12, 1.44, trim);
            G.rect(0, h + 0.67, 0.04, 0.88, 1.2, pane, { licht: b.brennt(0, h) });
          }
        }
        // Fensterraster, unten die Tür
        const rows = Math.max(1, Math.floor((h - 0.6) / fh));
        const n = w >= 7.5 ? 3 : w >= 4.6 ? 2 : 1;
        const dc = n === 3 ? 1 : 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < n; c++) {
            const wx = -w / 2 + (w / n) * (c + 0.5);
            if (r === 0 && c === dc) {
              G.rect(wx, 0, 0.02, 1.5, 2.62, trim);
              G.rect(wx, 0, 0.04, 1.2, 2.45, o.door ?? ROW.door);
              continue;
            }
            const wy = r * fh + (r === 0 ? 1.0 : 0.9);
            if (near) G.rect(wx, wy - 0.12, 0.02, 1.34, 1.94, trim);
            G.rect(wx, wy, 0.04, 1.1, 1.7, pane, { g: [1.12, 0.7], licht: b.brennt(wx, wy) });
          }
        }
      });
      x += w;
    }
    return x;
  }

  /**
   * Fluss oder Hafenbecken quer über die ganze Breite w: Ufer vorn (z 0 … −4, Oberkante o.top, Standard 1 m), Wasser
   * bis zEnd in 0,3 m Höhe, Bett darunter.
   */
  function waterFront(b, w, zEnd, C, o = {}) {
    const { F, W } = b;
    const d = -zEnd - 4;
    F.box(0, -1.2, -2, w, (o.top ?? 1.0) + 1.2, 4, C.quay, { skip: 'b' });
    F.box(0, -1.2, -4 - d / 2, w, 0.8, d, C.bed, { skip: 'b' });
    W.poolRect(0, 0.3, -4 - d / 2, w, d, C.water, { rings: o.rings ?? 0.03 });
  }

  /** Dunkler Bogen (Tor, Loggia, Schallöffnung) in der Wandebene z = 0: Mitte x, Fuß y, Breite w, Höhe h. */
  function darkArch(b, x, y, w, h, col = 0x5a5048, pointed = false) {
    b.G.extrude(arch(x, w, y, h, b.lod ? 4 : 8, pointed), 0, 0.03, col, { caps: 'f', sides: false });
  }

  /** Teich w × d um (x, z) auf Bodenhöhe y: Rand aus vier Steinbalken, Wasser 13 cm unter der Kante. */
  function pond(b, x, z, w, d, y, water, rim) {
    const { F, W } = b;
    const t = 0.35;
    for (const s of [-1, 1]) {
      F.box(x, y, z + s * (d / 2 + t / 2), w + 2 * t, 0.35, t, rim, { skip: 'b' });
      F.box(x + s * (w / 2 + t / 2), y, z, t, 0.35, d, rim, { skip: 'b' });
    }
    W.poolRect(x, y + 0.22, z, w, d, water, { rings: 0.04 });
  }

  // ===========================================================================================================
  // Innsbruck: bunte Häuser am Inn vor der Nordkette, Goldenes Dachl
  // ===========================================================================================================
  const INN = { water: 0x79bdb0, bed: 0x5d9c94, quay: 0xcfc4b0, meadow: 0x93bf66, gold: 0xe8bf4a, goldDark: 0xd2a63a, cream: 0xf3e6c8, ochre: 0xe9c98c, stone: 0xd8ccb4, copper: 0x7fae98, plaza: 0xd9cfbe, relief: 0xe9dcc0, red: 0xc8473a, blue: 0x5b7fb0, dark: 0x5a4e44 };
  const INN_ROW = [
    [7, 14, 0xf2d27a, 'x'], [6, 16.5, 0xf1b3a6, 'z'], [8, 13, 0xa8d8c0, 'x'], [6.5, 17, 0x9cc4e4, 'z'], [7.5, 15, 0xf0b070, 'x'],
    [6, 18, 0xf4ead2, 'z'], [8, 14.5, 0xd8766a, 'x'], [6.5, 16, 0xb8d890, 'z'], [7, 13.5, 0xc8b4e0, 'x'], [6, 15.5, 0xf2d27a, 'z'],
    [7.5, 17.5, 0xf1b3a6, 'x'], [6.5, 14, 0x9cc4e4, 'z'],
  ];
  // Grate der Nordkette: der Kamm quer, von ihm laufen Rippen nach vorn hinab, dazwischen liegen Rinnen
  const KAMM = [[-126, 34], [-104, 92], [-78, 118], [-56, 104], [-30, 131], [-6, 112], [18, 127], [44, 106], [70, 121], [98, 90], [124, 36]];
  const NORDKETTE = [
    KAMM.map(([x, h]) => [x, -232, h]),
    ...KAMM.filter((_, i) => i % 2 === 0 || i === 5).map(([x, h], i) => [[x, -232, h], [x + 6 - 5 * (i % 3), -178, h * 0.72], [x - 4 + 7 * (i % 2), -128, h * 0.42], [x + 3, -84, h * 0.17]]),
  ];
  landmark('innsbruck', { places: ['Innsbruck'], slot: 'skyline', far: true, title: 'Häuser am Inn und Nordkette' }, function* (b) {
    const { F } = b;
    const near = !b.lod;
    const C = INN;
    // vorn der Uferweg, dann der grüne Inn, drüben auf der Kaimauer die bunte Häuserzeile, dahinter die Nordkette
    waterFront(b, 260, -24, C);
    F.box(0, -1.2, -27, 260, 2.6, 6, C.quay, { skip: 'b' });
    houseRow(b, -41.25, -30, INN_ROW, { y: 1.4, d: 11 });
    yield;
    const kern = grate(NORDKETTE, 0.8);
    const hf = (x, z) => 0.05 + (1.35 + kern(x, z) * (1 + 0.2 * (rausch(x / 13, z / 13) - 0.5)) * ss(-46, -90, z)) * (1 - ss(116, 130, Math.abs(x)));
    const cf = (x, z, y, s) => {
      const v = y + 34 * (rausch(x / 24, z / 24) - 0.5);
      if (v > 98 + 8 * (s - 1.4)) return ALP.schnee;
      if (v > 56 || (y > 20 && s > 2.1)) return Math.sin((y + 0.3 * x) / 5) > 0.3 ? ALP.fels2 : ALP.fels;
      return v > 5 ? ALP.wald : ALP.wiese;
    };
    // der vordere Rand (Höhe 1,4 m) liegt auf der Oberkante der Kaimauer
    const netz = yield* gelaende(b, linien([-130, 130, 8]), linien([-30, -46, 8], [-46, -238, 8], [-238, -300, 21]), hf, cf, (x, z, y) => (0.95 + 0.14 * rausch(x / 22, z / 22 + 4)) * (1 + 0.16 * ss(76, 116, y)), { closed: ['front'], kantig: new Set([ALP.fels, ALP.fels2]) });
    yield;
    const baeume = [];
    for (const [x, z, w] of streu(-116, 116, -200, -50, 6.2)) if (netz.farbe(x, z) === ALP.wald) baeume.push([x, z, 8 + 6 * w]);
    fichten(b, netz, baeume);
    yield;
    if (near) for (const x of [-96, -80, -62, -50, 50, 64, 82, 100]) ballTree(b, x, 1.4, -38 - (Math.abs(x) % 5), 2.4, 7, PAL.crown[(x > 0) | 0]);
    return { w: 260, d: 300, h: 136 };
  });

  /** Dachfläche aus Schindelbändern (abwechselnd hell und dunkel): Traufe a–b, First d–c, n Bänder. */
  function shingles(part, a, bq, c, d, n, cols) {
    const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      part.quad(lerp(a, d, t0), lerp(bq, c, t0), lerp(bq, c, t1), lerp(a, d, t1), cols[i % cols.length]);
    }
  }
  landmark('goldenesDachl', { places: ['Innsbruck'], slot: 'square', title: 'Goldenes Dachl', strahler: 0 }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = INN;
    F.box(0, 0, -8, 33.9, 0.1, 16, C.plaza, { skip: 'b' });
    // Neuhof: breites weißes Altstadthaus (Front bei z = −2,8), unten Lauben, in der Mitte der zweigeschossige Prunkerker
    const fz = -2.8;
    const hh = 17;
    const [weiss, laden, brekzie] = [FASSADE.weiss, mix(LACK.graphit, PAL.walnut, 0.45), mix(STEIN.tuff, STEIN.bruch, 0.45)];
    const breschell = mix(brekzie, STEIN.tufflicht, 0.55);
    F.box(0, 0, fz - 6, 16, hh, 12, weiss, { g: [0.88, 1.04], skip: 'tb' });
    b.at(0, 0, fz - 6, Math.PI / 2, () => F.extrude([[-6, hh], [6, hh], [0, hh + 4.4]], -8, 8, weiss));
    b.gable(0, hh, fz - 6, 16, 12, 4.4, ROW.roof, { axis: 'x', oe: 0.4, og: 0.3, ridge: near });
    b.at(0, 0, fz, 0, () => {
      F.box(0, 0, 0.03, 15.9, 4.3, 0.06, C.stone, { skip: 'kb' });
      for (const [x, w, h] of [[-5.8, 2.7, 3.1], [0, 4.2, 3.9], [5.8, 2.7, 3.1]]) b.at(0, 0, 0.06, 0, () => darkArch(b, x, 0, w, h, C.dark));
      for (let r = 0; r < 4; r++) for (const x of [-6.5, -4.3, 4.3, 6.5]) {
        const y = 5 + r * 3;
        if (near) for (const s of [-1, 1]) F.box(x + s * 0.72, y - 0.05, 0.05, 0.46, 1.7, 0.08, laden, { bottom: true });
        G.rect(x, y, 0.04, 0.96, 1.6, ROW.pane, { g: [1.12, 0.7] });
      }
    });
    // Unten am Erker: zwei Pfeiler mit einem flachen Bogen, die Wappen aus Stein, das breite Fenster zwischen zwei gemalten Feldern
    const [bw, vorn] = [6.2, -0.45];
    const tiefe = vorn - fz;
    const mz = (vorn + fz) / 2;
    for (const s of [-1, 1]) F.box(s * (bw / 2 - 0.32), 0, vorn - 0.4, 0.64, 4.3, 0.8, brekzie, { skip: 'b' });
    F.extrude([[-bw / 2, 5.3], [-bw / 2, 4.2], [-bw / 2 + 0.64, 4.2], [-1.5, 4.72], [0, 4.86], [1.5, 4.72], [bw / 2 - 0.64, 4.2], [bw / 2, 4.2], [bw / 2, 5.3]], vorn - 0.8, vorn, brekzie);
    F.box(0, 4.9, mz - 0.4, bw, 0.4, tiefe - 0.8, brekzie, { skip: 'k', bottom: true });
    F.box(0, 5.3, mz, bw, 4.1, tiefe, breschell, { skip: 'kb' });
    F.box(0, 6.72, mz, bw + 0.24, 0.16, tiefe + 0.24, brekzie, { bottom: true });
    const wappen = [mix(brekzie, STEIN.schiefer, 0.6), mix(brekzie, STEIN.schiefer, 0.45)];
    const felder = (y, h, tone, dz) => {
      for (let i = 0; i < 6; i++) F.box(-2.52 + i * 1.008, y, vorn + dz, 0.8, h, 0.08, tone[i % tone.length], { skip: 'k', bottom: true });
      for (const s of [-1, 1]) b.at(s * bw / 2, 0, mz, s * Math.PI / 2, () => { for (const x of [-0.6, 0.6]) F.box(x, y, dz, 0.86, h, 0.08, tone[x > 0 ? 0 : tone.length - 1], { skip: 'k', bottom: true }); });
    };
    felder(5.6, 0.92, wappen, 0.03);
    for (const x of [-1.05, 0, 1.05]) for (const y of [7.05, 8.2]) G.rect(x, y, vorn + 0.03, 0.88, 1, mix(PAL.petrol, PAL.ink, 0.3));
    for (const s of [-1, 1]) {
      F.box(s * 2.38, 7.05, vorn + 0.02, 1.1, 2.15, 0.05, mix(breschell, STEIN.rotsand, 0.45), { skip: 'k', bottom: true });
      b.at(s * bw / 2, 0, mz, s * Math.PI / 2, () => G.rect(0, 7.05, 0.03, 1.1, 2.15, mix(PAL.petrol, PAL.ink, 0.3)));
    }
    // Oben: Konsolen, die Brüstung mit den Reliefs, darüber die offene Loggia mit ihren Säulen
    const [lw, ly] = [bw + 0.5, 9.75];
    F.frust(0, 9.35, mz, bw, tiefe, lw + 0.1, tiefe + 0.6, 0.4, brekzie, { bottom: true });
    F.box(0, ly, vorn + 0.1, lw, 1.25, 0.3, breschell);
    for (const s of [-1, 1]) F.box(s * (lw / 2 - 0.15), ly, mz - 0.1, 0.3, 1.25, tiefe - 0.1, breschell);
    F.box(0, ly - 0.02, mz, lw - 0.5, 0.2, tiefe, brekzie, { skip: 'kb' });
    felder(ly + 0.16, 0.92, [mix(brekzie, STEIN.schiefer, 0.45)], 0.26);
    G.rect(0, ly + 0.1, fz + 0.03, lw - 0.4, 3.1, LACK.graphit);
    for (const x of [-lw / 2 + 0.17, -lw / 6, lw / 6, lw / 2 - 0.17]) F.box(x, ly + 1.25, vorn + 0.1, 0.22, 1.6, 0.22, brekzie, { skip: 'tb' });
    // unter dem Dach der dunkle Fries aus geschnitztem Maßwerk
    F.box(0, ly + 2.45, mz + 0.05, lw, 0.76, tiefe + 0.4, mix(brekzie, LACK.graphit, 0.55), { bottom: true });
    // Das goldene Dach: vergoldete Schindeln, vorn und an beiden Seiten abgewalmt, oben an der Wand
    const [ye, yr] = [ly + 3.21, 16.2];
    const [FL, FR, BL, BR] = [[-3.75, ye, 0.25], [3.75, ye, 0.25], [-3.75, ye, fz], [3.75, ye, fz]];
    const [R0, R1] = [[-2.45, yr, fz + 0.12], [2.45, yr, fz + 0.12]];
    const gold = [mix(BLUMEN.gold, PAL.gold, 0.5), BLUMEN.gold];
    const n = near ? 8 : 2;
    b.dach(() => {
      shingles(G, FL, FR, R1, R0, n, gold);
      shingles(G, BL, FL, R0, R0, n, gold);
      shingles(G, FR, BR, R1, R1, n, gold);
    });
    F.quad(FL, BL, BR, FR, brekzie);
    // Stadtturm links: Steinschaft, Uhr, Galerie, grüner Zwiebelhelm
    const tx = -14;
    const tz = fz - 3;
    F.box(tx, 0, tz, 6, 26, 6, C.stone, { g: [0.86, 1.04], skip: 'b' });
    b.at(tx, 0, tz + 3, 0, () => {
      dial(b, 0, 21, 1.5);
      for (const y of [4, 9, 14]) G.rect(0, y, 0.03, 0.9, 1.6, ROW.pane);
    });
    F.box(tx, 26, tz, 7.2, 0.6, 7.2, C.cream);
    F.box(tx, 26.6, tz, 5.4, 4, 5.4, C.stone);
    if (near) for (let k = 0; k < 4; k++) b.at(tx, 0, tz, (k * Math.PI) / 2, () => G.extrude(arch(0, 1.4, 27.2, 2.6, 6), 2.7, 2.73, C.dark, { caps: 'f', sides: false }));
    F.kuppel(tx, 30.6, tz, [[3.3, 0], [3.5, 1.0], [2.9, 2.6], [1.2, 4.4], [0.8, 5.6], [1.3, 6.4], [0.7, 8.0], [0.12, 9.6]], C.copper, { seg: near ? 12 : 8, g: [0.88, 1.08], bottom: true });
    F.ball(tx, 40.4, tz, 0.4, C.gold, { ws: 6, hs: 4 });
    // schmale Nachbarhäuser
    houseRow(b, -11, fz, [[3, 13, C.ochre, 'x']], { d: 12 });
    houseRow(b, 8, fz, [[9, 14, 0xf6e1dc, 'z']], { d: 12 });
    return { w: 34, d: 16, h: 41 };
  });

  // ===========================================================================================================
  // Schweiz: Zeitglockenturm (Bern), Münster mit zwei Türmen (Zürich, Basel)
  // ===========================================================================================================
  const BERN = { sand: 0xd2c19a, sandDark: 0xb7a47c, sandLight: 0xe3d5b4, roof: 0x9a5c44, roofDark: 0x7b4836, dial: 0x2f3d4f, red: 0xd2453a, arcade: 0x6d6150, dark: 0x564b40, plaza: 0xd9d0bf };
  /** Laubenhaus: Erdgeschoss als Bogengang (zurückgesetzt), oben Fenster mit Geranien, großes Satteldach. */
  function laubenHaus(b, x0, x1, z, h, col) {
    const { F, G } = b;
    const near = !b.lod;
    const C = BERN;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const d = 12;
    F.box(cx, 3.4, z - d / 2, w, h - 3.4, d, col, { g: [0.88, 1.04], skip: 't' });
    F.box(cx, 0, z - d / 2 - 1.25, w, 3.4, d - 2.5, C.arcade, { skip: 'tb' });
    b.at(cx, 0, z - d / 2, Math.PI / 2, () => F.extrude([[-d / 2, h], [d / 2, h], [0, h + 4.6]], -w / 2, w / 2, col));
    b.gable(cx, h, z - d / 2, w, d, 4.6, C.roof, { axis: 'x', oe: 0.6, og: 0.1, ridge: near });
    // Pfeiler bündig mit den Hauskanten, dazwischen flache Bögen
    const n = Math.round(w / 3.8);
    const bw = (w - 0.9) / n;
    b.at(cx, 0, z, 0, () => {
      for (let i = 0; i <= n; i++) F.box(-w / 2 + 0.45 + i * bw, 0, -0.45, 0.9, 3.4, 0.9, C.sandLight, { skip: 'tb' });
      if (near) {
        for (let i = 0; i < n; i++) {
          const xa = -w / 2 + 0.9 + i * bw;
          const xb = xa + bw - 0.9;
          const pts = [[xa, 2.0]];
          for (let k = 1; k < 8; k++) {
            const t = k / 8;
            pts.push([xa + (xb - xa) * t, 2.0 + 1.1 * Math.sin(t * Math.PI)]);
          }
          pts.push([xb, 2.0], [xb, 3.4], [xa, 3.4]);
          F.extrude(pts, -0.3, 0, C.sandLight, { caps: 'f' });
        }
      }
      const rows = Math.floor((h - 3.6) / 3.2);
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + 0.45 + (i + 0.5) * bw;
          const y = 4.3 + r * 3.2;
          if (near) G.rect(x, y - 0.12, 0.02, 1.34, 2.04, ROW.trim);
          G.rect(x, y, 0.04, 1.1, 1.8, ROW.pane, { g: [1.12, 0.7] });
          if (near) b.flowerBox(x, y - 0.12, 1.3, C.red, i * 7 + r);
        }
      }
    });
  }
  landmark('zytglogge', { places: ['Bern'], slot: 'square', title: 'Zeitglockenturm', strahler: 0 }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = BERN;
    F.box(0, 0, -8.05, 43.9, 0.1, 16, C.plaza, { skip: 'b' });
    // Turm über dem Stadttor: Tordurchgang, großes Zifferblatt, steiles Zeltdach mit Dachreiter
    const s = 10;
    const tz = -s / 2;
    F.box(0, 0, tz, s, 24, s, C.sand, { g: [0.86, 1.04], skip: 'b' });
    b.at(0, 0, 0, 0, () => {
      darkArch(b, 0, 0, 4.4, 6.4, C.dark);
      dial(b, 0, 15.2, 2.9, C.dial);
      if (near) for (const x of [-3, 3]) G.rect(x, 9.2, 0.03, 0.9, 1.6, ROW.pane);
    });
    F.box(0, 23.6, tz, s + 0.6, 0.6, s + 0.6, C.sandLight);
    F.box(0, 24.2, tz, s - 0.4, 4, s - 0.4, C.sand, { skip: 'b' });
    if (near) for (let k = 0; k < 4; k++) b.at(0, 0, tz, (k * Math.PI) / 2, () => { for (const x of [-2.4, 0, 2.4]) G.rect(x, 25.2, s / 2 - 0.17, 0.9, 1.5, ROW.pane); });
    F.box(0, 28.0, tz, s + 0.6, 0.25, s + 0.6, C.sandLight);
    spire(F, chamfer(s + 0.6, s + 0.6, 0, 0, tz), 28.25, 37, C.roof, { ax: 0, az: tz, g: [0.86, 1.06] });
    F.box(0, 35.4, tz, 1.8, 3.4, 1.8, C.sandLight);
    if (near) for (let k = 0; k < 4; k++) b.at(0, 0, tz, (k * Math.PI) / 2, () => G.extrude(arch(0, 0.9, 37.0, 1.4, 5), 0.9, 0.93, C.dark, { caps: 'f', sides: false }));
    spire(F, chamfer(2.2, 2.2, 0, 0, tz), 38.8, 42.5, C.roofDark, { ax: 0, az: tz, bottom: true });
    F.ball(0, 42.8, tz, 0.35, CITY.gold, { ws: 6, hs: 4 });
    // Laubenhäuser links und rechts (Front 1,5 m hinter dem Turm)
    laubenHaus(b, -22, -5, -1.5, 13.4, C.sand);
    laubenHaus(b, 5, 22, -1.5, 12.6, mix(C.sand, 0xffffff, 0.12));
    return { w: 44, d: 16, h: 43 };
  });

  const ZH = { wall: 0xeee3cc, wallDark: 0xd8cbb0, cap: 0xc3c6c8, roof: 0x9a5a44, dark: 0x5a5048, water: 0x6fb0c4, bed: 0x4f8fa8, quay: 0xcdc2ae, gold: 0xe6c25a, rot: 0xa3303a, holz: 0x8f8a78 };
  const BS = { wall: 0xc06a54, wallDark: 0xa2533f, cap: 0x8c4636, roof: 0x9a5a44, dark: 0x4f3a34, water: 0x6fb0c4, bed: 0x4f8fa8, quay: 0xcdbfa8, gold: 0xe6c25a, tiles: [0x5f9a6a, 0xe8c04a, 0xb5503c, 0x4c5058] };
  /** Münster mit zwei Westtürmen über dem Fluss: o.helm 'dome' (Zürich) oder 'spire' (Basel), o.tiles buntes Dach. */
  function muenster(b, C, o) {
    const { F, G } = b;
    const near = !b.lod;
    waterFront(b, 100, -26, C);
    F.box(0, -1.2, -58, 100, 3.0, 64, C.quay, { skip: 'b' });
    const y0 = 1.8;
    // Häuser am Ufer links und rechts der Kirche
    houseRow(b, -49, -28, [[7, 12, 0xf1e3c4, 'x'], [6, 14.5, 0xe9c9a0, 'z'], [8, 13, 0xf6efe0, 'x'], [7, 15, 0xd9b8a0, 'z'], [7, 12.5, 0xe8dcc0, 'x']], { y: y0, d: 11 });
    houseRow(b, 14, -28, [[7, 13.5, 0xf6efe0, 'x'], [7, 15.5, 0xe9c9a0, 'z'], [8, 12, 0xf1e3c4, 'x'], [6, 14, 0xd9b8a0, 'z'], [7, 13, 0xe8dcc0, 'x']], { y: y0, d: 11 });
    // Westbau, Langhaus, Dach
    F.box(0, y0, -43, 22, 22, 10, C.wall, { g: [0.86, 1.04], skip: 'b' });
    F.box(0, y0, -66, 20, 18, 36, C.wall, { g: [0.86, 1.04], skip: 'tb' });
    const ye = y0 + 18;
    const yr = ye + 9;
    if (o.tiles) {
      F.extrude([[-10, ye], [10, ye], [0, yr]], -84, -48, C.wallDark, { sides: false });
      chevronRoof(b, [-10.6, ye - 0.3, -84.3], [-10.6, ye - 0.3, -47.8], [0, yr + 0.1, -47.8], [0, yr + 0.1, -84.3], near ? 12 : 4, near ? 8 : 3, o.tiles, { teeth: 4, bands: 4 });
      chevronRoof(b, [10.6, ye - 0.3, -47.8], [10.6, ye - 0.3, -84.3], [0, yr + 0.1, -84.3], [0, yr + 0.1, -47.8], near ? 12 : 4, near ? 8 : 3, o.tiles, { teeth: 4, bands: 4 });
      F.quad([-10.6, ye - 0.3, -47.8], [-10.6, ye - 0.3, -84.3], [10.6, ye - 0.3, -84.3], [10.6, ye - 0.3, -47.8], C.wallDark);
    } else {
      b.at(0, 0, -66, 0, () => F.extrude([[-10, ye], [10, ye], [0, yr]], -18, 18, C.wall));
      b.gable(0, ye, -66, 20, 36, 9, C.roof, { axis: 'z', oe: 0.5, og: 0.4, ridge: near });
      // Über dem Chor der schlanke rote Dachreiter mit goldenen Knäufen (#680)
      const [dy, dz] = [yr - 1, -77];
      F.box(0, dy, dz, 2.1, 3.1, 2.1, C.holz, { skip: 'b' });
      for (const ry of [0, Math.PI / 2]) b.at(0, 0, dz, ry, () => F.box(0, dy + 1.5, 0, 1.3, 1.25, 2.16, C.dark, { skip: 'tb' }));
      F.box(0, dy + 3, dz, 2.6, 0.3, 2.6, C.gold, { bottom: true });
      if (near) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        F.cyl(x * 1.15, dy + 3.2, dz + z * 1.15, 0.12, 0.08, 1.3, C.rot, { seg: 5 });
        F.ball(x * 1.15, dy + 4.6, dz + z * 1.15, 0.2, C.gold, { ws: 5, hs: 4 });
      }
      spire(F, ngon(8, 1.15, Math.PI / 8, 0, 0, 0, dz), dy + 3.3, dy + 16.5, C.rot, { ax: 0, az: dz });
      F.ball(0, dy + 16.6, dz, 0.26, C.gold, { ws: 6, hs: 4 });
    }
    b.at(0, 0, -38, 0, () => {
      if (o.helm === 'dome') {
        // Zur Limmat hat die Kirche keinen Eingang. Zwei kleine Fenster unten,
        // darüber der große Rundbogen mit den schräg gekreuzten Stegen.
        const fenster = (x, y, w, h) => {
          F.extrude(arch(x, w, y0 + y, h, near ? 8 : 4), 0, 0.06, C.dark, { caps: 'f', sides: false });
          if (near) F.rect(x, y0 + y - 0.2, 0.08, w + 0.44, 0.23, C.wallDark);
        };
        for (const x of [-1.9, 1.9]) fenster(x, 3.5, 1.18, 3.7);
        fenster(0, 12.1, 3.8, 8.2);
        if (near) {
          F.box(0, y0 + 7.55, 0, 21.95, 0.26, 0.48, C.wallDark);
          for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
            const y = y0 + 12.1 + i * 1.84;
            const z = s === 1 ? 0.11 : 0.15;
            const punkt = (x, dy) => [x, y + s * x + dy, z];
            const links = i === (s === 1 ? 0 : 4) ? 0 : -1.84;
            const rechts = i === (s === 1 ? 4 : 0) ? 0 : 1.84;
            F.quad(punkt(links, -0.11), punkt(rechts, -0.11), punkt(rechts, 0.11), punkt(links, 0.11), C.wallDark);
          }
        }
      } else {
        darkArch(b, 0, y0, 4.2, 7, C.dark);
      }
      if (near) for (const x of [-6.5, 6.5]) darkArch(b, x, y0 + 9, 1.6, 3.6, C.dark, o.helm === 'spire');
    });
    for (const s of [-1, 1]) {
      b.at(s * 10, 0, -66, (s * Math.PI) / 2, () => {
        for (let i = 0; i < 5; i++) darkArch(b, -14 + i * 7, y0 + 8, 2.2, 6, C.dark, o.helm === 'spire');
      });
    }
    // Türme
    for (const s of [-1, 1]) {
      const tx = s * 6.5;
      const tz = -43;
      F.box(tx, y0 + 22, tz, 9, 12, 9, C.wall, { g: [0.9, 1.04] });
      F.box(tx, y0 + 33.8, tz, 9.6, 0.5, 9.6, C.wallDark);
      if (o.helm === 'dome') {
        // Grossmünster von der Limmat und der Kirchgasse aus. Die untere
        // Öffnung ist größer. Gesimse trennen die beiden Glockengeschosse.
        for (const y of [22.2, 27.8]) F.box(tx, y0 + y, tz, 9.55, 0.42, 9.55, C.wallDark);
        const fenster = () => {
          for (const [y, w, h] of [[22.95, 2.85, 4.4], [28.6, 2.25, 4.05]]) {
            darkArch(b, 0, y0 + y, w, h, C.dark, true);
            if (near) {
              F.rect(0, y0 + y, 0.07, 0.19, h - 0.65, C.wallDark);
              F.rect(0, y0 + y - 0.22, 0.09, w + 0.5, 0.24, C.wallDark);
            }
          }
        };
        b.at(tx, 0, tz + 4.5, 0, fenster);
        b.at(tx + s * 4.5, 0, tz, s * Math.PI / 2, fenster);
      } else {
        b.at(tx, 0, tz + 4.5, 0, () => {
          dial(b, 0, y0 + 30.5, 1.6);
          if (near) darkArch(b, 0, y0 + 24, 1.4, 3.2, C.dark, true);
        });
      }
      if (o.helm === 'spire') {
        const oct = ngon(8, 4.7, Math.PI / 8, 0, 0, tx, tz);
        prism(F, oct, y0 + 34.3, y0 + 42, C.wall, { g: [0.92, 1.04] });
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU;
          b.at(tx + Math.sin(a) * 4.32, 0, tz + Math.cos(a) * 4.32, a, () => G.extrude(arch(0, 1.3, y0 + 35.6, 4.0, near ? 6 : 3, true), 0.02, 0.05, C.dark, { caps: 'f', sides: false }));
        }
        spire(F, ngon(8, 5.0, Math.PI / 8, 0, 0, tx, tz), y0 + 42, y0 + 62, C.cap, { ax: tx, az: tz, g: [0.86, 1.08], bottom: true });
        F.ball(tx, y0 + 62.3, tz, 0.4, C.gold, { ws: 6, hs: 4 });
        if (near) for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU + Math.PI / 4;
          pinnacle(b, tx + Math.sin(a) * 5.3, tz + Math.cos(a) * 5.3, y0 + 34.2, y0 + 43, 0.8, 2.6, C.wallDark); // stehen auf den Ecken des Vierecks
        }
      } else {
        // Schlankes Achteck mit hellen Blendbögen und achtseitiger Haube.
        const r = 3.35;
        prism(F, ngon(8, r, Math.PI / 8, 0, 0, tx, tz), y0 + 34.3, y0 + 42, C.cap, { g: [0.88, 1.06] });
        if (near) for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU;
          const d = r * Math.cos(Math.PI / 8);
          b.at(tx + Math.sin(a) * d, y0 + 34.3, tz + Math.cos(a) * d, a, () => {
            F.extrude(arch(0, 2.22, 0.25, 6.6, 6, true), 0, 0.04, 0x90949a, { caps: 'f', sides: false });
            F.extrude(arch(0, 1.85, 0.25, 6.2, 6, true), 0, 0.08, C.cap, { caps: 'f', sides: false });
          });
        }
        F.kuppel(tx, y0 + 42, tz, [[3.35, 0], [3.35, 0.45], [3.05, 0.5], [2.91, 2.5], [2.35, 4.5], [1.3, 6], [0.3, 6.7]], C.cap, { seg: 8, facet: true, a0: Math.PI / 8, g: [0.86, 1.08], bottom: true });
        F.ball(tx, y0 + 48.9, tz, 0.5, C.gold, { ws: 6, hs: 4 });
      }
    }
    return { w: 100, d: 90, h: o.helm === 'spire' ? 65 : 51 };
  }
  landmark('grossmuenster', { places: ['Zürich'], slot: 'skyline', title: 'Münster mit Doppelturm', strahler: 0 }, (b) => muenster(b, ZH, { helm: 'dome' }));
  landmark('baslerMuenster', { places: ['Basel'], slot: 'skyline', title: 'Münster am Rhein', strahler: 0 }, (b) => muenster(b, BS, { helm: 'spire', tiles: BS.tiles }));

  // ===========================================================================================================
  // Spanien und Portugal: Palma (Kathedrale am Meer), Barcelona (Basilika mit Turmspitzen), Lissabon/Funchal (Tram)
  // ===========================================================================================================
  const PALMA = { stone: 0xe3c896, stoneDark: 0xc9ab78, stoneLight: 0xf0dcb0, roof: 0xc7a777, water: 0x6fb6d0, bed: 0x4f97b3, wall: 0xd9bd8a, quay: 0xeadcc0, lawn: 0x9cc46c, dark: 0x6a5a48 };
  landmark('laSeu', { places: ['Palma'], slot: 'skyline', far: true, title: 'Kathedrale am Meer', strahler: 0 }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = PALMA;
    // vorn der Teich des Parks am Meer mit Palmenweg, dahinter die geböschte Stadtmauer, oben die Kathedrale
    waterFront(b, 140, -26, C);
    F.frust(0, -1.2, -31, 140, 10, 140, 8, 10.2, C.wall, { g: [0.88, 1.04], skip: 'b' });
    F.box(0, -1.2, -62.5, 139.8, 10.2, 55, C.quay, { skip: 'bf' }); // (seitlich 10 cm hinter der Mauer davor, sonst flimmern beide)
    if (near) merlons(b, -69, 69, 9, -27.4, 0.8, C.wall);
    for (let x = -60; x <= 60; x += 15) palm(b, x, 1.0, -2.2, 8.5, 0.5, x);
    const y0 = 9;
    // Kapellenkranz vorn (niedrig), Hochschiff dahinter, flaches Dach
    F.box(0, y0, -44, 90, 17, 8, C.stone, { g: [0.86, 1.04], skip: 'b' });
    F.box(0, y0, -59, 90, 34, 22, C.stone, { g: [0.86, 1.04], skip: 'tb' });
    b.at(0, 0, -59, Math.PI / 2, () => F.extrude([[-11, y0 + 34], [11, y0 + 34], [0, y0 + 38]], -45, 45, C.stoneDark));
    b.gable(0, y0 + 34, -59, 90, 22, 4, C.roof, { axis: 'x', oe: 0.4, og: 0.4, ridge: near });
    // Strebepfeiler mit Fialen, Strebebögen zum Hochschiff, hohe Spitzbogenfenster
    for (let k = 0; k <= 9; k++) {
      const x = -45 + k * 10;
      pinnacle(b, x, -39.2, y0, y0 + 38, 2.2, 5, C.stoneLight);
      F.rod([x, y0 + 30, -39.2], [x, y0 + 33, -48], 0.6, C.stoneDark, { seg: 5 });
      if (near && k > 0 && k < 9) F.rod([x, y0 + 17, -40.3], [x, y0 + 21, -48], 0.5, C.stoneDark, { seg: 5 });
    }
    b.at(0, 0, -48, 0, () => {
      for (let k = 0; k < 9; k++) lancet(b, -40 + k * 10, y0 + 19.5, 3.0, 11, C.dark);
    });
    b.at(0, 0, -40, 0, () => {
      for (let k = 0; k < 9; k++) lancet(b, -40 + k * 10, y0 + 5, 2.4, 8, C.dark);
    });
    // Ostseite (links) mit Fensterrose, Westseite (rechts) mit zwei Ecktürmchen
    b.at(-45, 0, -59, -Math.PI / 2, () => {
      G.disc(0, y0 + 25, 0.05, 4.2, C.stoneLight, { seg: near ? 20 : 10 });
      G.disc(0, y0 + 25, near ? 0.08 : 0.31, 3.4, 0x5c6a86, { seg: near ? 20 : 10 });
    });
    for (const z of [-48.5, -69.5]) pinnacle(b, 45.5, z, y0, y0 + 44, 3.0, 6, C.stoneLight);
    // Glockenturm hinten rechts
    F.box(36, y0, -78, 9, 40, 9, C.stone, { g: [0.86, 1.04], skip: 'b' });
    F.box(36, y0 + 40, -78, 10, 1, 10, C.stoneLight);
    if (near) {
      merlons(b, 31.6, 40.4, y0 + 41, -73.2, 0.6, C.stoneLight);
      b.at(36, 0, -73.5, 0, () => darkArch(b, 0, y0 + 33, 2.2, 4.2, C.dark));
    }
    return { w: 140, d: 90, h: 58 };
  });

  const SAG = { stone: 0xd9bf94, stoneDark: 0xbfa274, stoneLight: 0xe8d4ae, red: 0xd2453a, yellow: 0xf2c94a, white: 0xf6f2e8, green: 0x6aa35a, crane: 0xf0c03a, craneDark: 0xb98f2a, plaza: 0xd9cdb6, lawn: 0x9cc46c, water: 0x7cc0d8, dark: 0x5f5244 };
  /** Schlanker Turm im Bienenkorb-Profil (Radius r, Höhe h) mit Schallschlitzen vorn und bunter Spitze (cols). */
  function gaudiTower(b, x, z, r, h, cols, o = {}) {
    const { F, G } = b;
    const near = !b.lod;
    const seg = near ? 12 : 7;
    const prof = o.prof ?? [[r, 0], [r * 0.97, h * 0.3], [r * 0.88, h * 0.55], [r * 0.7, h * 0.75], [r * 0.45, h * 0.88], [r * 0.2, h * 0.95]];
    F.lathe(x, 0, z, prof, SAG.stone, { seg, g: [0.86, 1.06], top: false });
    // Spitze: weißer Hals aus der Öffnung, bunte Kugel mit Kranz (vereinfachte Mosaikspitze)
    const [rt, yt] = prof[prof.length - 1];
    const yb = yt + 0.04 * h + rt * 1.2;
    F.cyl(x, yt - 0.2, z, rt, rt * 1.5, 0.04 * h + 0.2, SAG.white, { seg: 6 });
    F.ball(x, yb, z, rt * 1.8, cols[0], { ws: near ? 10 : 6, hs: near ? 6 : 4 });
    if (near) for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      F.ball(x + Math.sin(a) * rt * 1.8, yb, z + Math.cos(a) * rt * 1.8, rt * 0.65, cols[1], { ws: 5, hs: 3 });
    }
    if (!near) return;
    // Schallschlitze auf den Flächenmitten der Vorderseite, versetzt wie eine Spirale
    const rAt = (y) => {
      for (let i = 0; i + 1 < prof.length; i++) {
        if (y <= prof[i + 1][1]) return prof[i][0] + ((prof[i + 1][0] - prof[i][0]) * (y - prof[i][1])) / (prof[i + 1][1] - prof[i][1]);
      }
      return prof[prof.length - 1][0];
    };
    for (let y = h * 0.18, i = 0; y < h * 0.72; y += h * 0.06, i++) {
      const a = ((i % 4) - 1.5) * (TAU / seg);
      const rr = rAt(y + 1) * Math.cos(Math.PI / seg) + 0.04;
      b.at(x + Math.sin(a) * rr, 0, z + Math.cos(a) * rr, a, () => G.rect(0, y, 0, r * 0.22, 2.0, SAG.dark));
    }
  }
  /** Turmdrehkran (gelb): Gittermast bis h, Ausleger nach ry, Gegengewicht. */
  function towerCrane(b, x, z, h, ry, len) {
    const { F } = b;
    const near = !b.lod;
    b.at(x, 0, z, ry, () => {
      for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) F.box(sx * 0.8, 0, sz * 0.8, 0.28, h, 0.28, SAG.crane);
      if (near) for (let y = 3; y < h - 2; y += 3) legFrameAt(b, 0, 0, y, 0.8, 0.08, SAG.craneDark);
      F.box(0, h, 0, 2.2, 2.2, 2.2, SAG.crane);
      F.box(len / 2 - 2, h + 1.2, 0, len, 1.0, 1.0, SAG.crane);
      F.box(-6, h + 1.2, 0, 12, 1.0, 1.4, SAG.crane);
      F.box(-10, h - 0.6, 0, 3, 2.2, 2.2, SAG.stoneDark);
      F.box(0, h + 2.2, 0, 1.0, 4, 1.0, SAG.crane);
      F.rod([0, h + 6.2, 0], [len * 0.8, h + 1.7, 0], 0.07, SAG.craneDark, { seg: 3 });
      F.rod([0, h + 6.2, 0], [-10, h + 1.7, 0], 0.07, SAG.craneDark, { seg: 3 });
      F.box(1.6, h - 1.6, 0.9, 1.4, 1.6, 1.4, 0xf6f2e8);
      F.rod([len * 0.6, h + 1.25, 0], [len * 0.6, h * 0.55, 0], 0.05, SAG.dark, { seg: 3 });
      F.box(len * 0.6, h * 0.55 - 0.6, 0, 0.6, 0.6, 0.6, SAG.red);
    });
  }
  landmark('sagrada', { places: ['Barcelona'], slot: 'skyline', far: true, title: 'Basilika mit Turmspitzen', strahler: 0 }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = SAG;
    F.box(0, 0, -40, 100, 0.12, 80, C.plaza, { skip: 'b' });
    // Teich mit Rasen vorn links (spiegelt die Geburtsfassade), Bäume
    F.box(-30, 0.12, -7, 30, 0.08, 12, C.lawn, { skip: 'b' });
    pond(b, -30, -7, 22, 7, 0.2, C.water, C.stoneLight);
    if (near) for (const [x, z] of [[-44, -3], [-16, -3], [-44, -11], [30, -4], [42, -6]]) ballTree(b, x, 0.12, z, 2.2, 6.2, PAL.crown[(x > 0) | 0]);
    // Kirchenschiff und Querhaus, Dach mit Laternen
    F.box(0, 0, -40, 32, 34, 50, C.stone, { g: [0.84, 1.04], skip: 'tb' });
    b.at(0, 0, -40, 0, () => F.extrude([[-16, 34], [16, 34], [0, 44]], -25, 25, C.stoneDark));
    b.gable(0, 34, -40, 32, 50, 10, C.stoneLight, { axis: 'z', oe: 0.4, og: 0.4, ridge: near });
    F.box(0, 0, -40, 66, 28, 16, C.stone, { g: [0.84, 1.04], skip: 'b' });
    b.at(0, 0, -15, 0, () => {
      for (let k = 0; k < 3; k++) darkArch(b, -8 + k * 8, 0.12, 4.2, 9, C.dark, true);
      if (near) for (let k = 0; k < 7; k++) lancet(b, -12 + k * 4, 16, 1.4, 6, C.dark);
    });
    // Zypresse auf der Fassade mit weißen Tauben
    F.lathe(0, 34, -14.6, [[2.6, 0], [2.4, 3], [1.4, 7], [0.2, 10]], C.green, { seg: near ? 10 : 6, g: [0.9, 1.1] });
    if (near) for (const [a, h, r] of [[-0.9, 1.5, 2.5], [-0.35, 1.5, 2.5], [0, 3.7, 2.2], [0.6, 3.7, 2.2], [0.8, 5.9, 1.7], [-0.6, 5.9, 1.7]]) F.ball(Math.sin(a) * r, 34 + h, -14.6 + Math.cos(a) * r, 0.3, C.white, { ws: 5, hs: 3 });
    // vier Türme vorn, vier hinten, vier Evangelistentürme, Mittelturm und Marienturm
    for (const [x, h] of [[-13.5, 74], [-4.5, 84], [4.5, 84], [13.5, 74]]) gaudiTower(b, x, -16, 3.6, h, [C.red, C.yellow]);
    for (const [x, h] of [[-13.5, 70], [-4.5, 80], [4.5, 80], [13.5, 70]]) gaudiTower(b, x, -64, 3.3, h, [C.yellow, C.white]);
    for (const [x, z] of [[-10, -30], [10, -30], [-10, -50], [10, -50]]) gaudiTower(b, x, z, 4.4, 102, [C.white, C.yellow]);
    gaudiTower(b, 0, -55, 5.0, 104, [C.white, C.white]);
    gaudiTower(b, 0, -40, 7.4, 128, [C.white, C.white], { prof: [[7.4, 0], [7.2, 50], [6.6, 85], [5.0, 108], [2.6, 120], [1.2, 125]] });
    towerCrane(b, 34, -60, 88, 2.6, 42);
    towerCrane(b, -36, -24, 70, -0.4, 34);
    return { w: 100, d: 80, h: 134 };
  });

  const LIS = { tram: 0xf2c43a, roofW: 0xf3efe4, rail: 0x8a8f96, chassis: 0x55585e, cobble: 0xdcd4c6, wall: 0xf1e8d6, roof: 0xc8664a, church: 0xf6f2ea, green: 0x7fb069, pane: 0x4f5a66, pole: 0x6d7278 };
  const LIS_COLS = [0xf6d27a, 0xf2a7a0, 0x9fc8e8, 0xf6efe2, 0xb9dcb0, 0xf3b97c, 0xe9b8d8, 0xf9e7b0];
  /** Gelbe Straßenbahn (Länge 8,4 m) längs x um (x, z): runde Ecken, Fensterband, Stromabnehmer. */
  function tramCar(b, x, z) {
    const { F, G } = b;
    const near = !b.lod;
    const C = LIS;
    F.box(x, 0.15, z, 6.4, 0.45, 2.0, C.chassis, { skip: 'b' });
    if (near) for (const dx of [-2.2, 2.2]) for (const s of [-1, 1]) b.xf([x + dx, 0.55, z + s * 0.95], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.12, 0, 0.42, 0.42, 0.24, C.chassis, { seg: 8, bottom: true }));
    F.rbox(x, 0.6, z, 8.4, 1.45, 2.5, 0.45, C.tram, { seg: near ? 3 : 1, prof: [[0.05, 0], [0, 0.25], [0, 1.45]] });
    F.rbox(x, 2.05, z, 8.3, 1.15, 2.42, 0.42, C.tram, { seg: near ? 3 : 1 });
    F.rbox(x, 3.2, z, 8.4, 0.35, 2.5, 0.45, C.roofW, { seg: near ? 3 : 1, prof: [[0, 0], [0.25, 0.35]] });
    // Fensterband auf dem Oberteil (halbe Tiefe 1,21), heller Streifen und Lampen auf dem Unterteil (1,25)
    for (const s of [-1, 1]) b.at(x, 0, z, s > 0 ? 0 : Math.PI, () => {
      for (let i = 0; i < 6; i++) G.rect(-3.0 + i * 1.2, 2.12, 1.23, 0.96, 0.92, C.pane, { g: [1.12, 0.75] });
      if (near) G.rect(0, 1.2, 1.27, 7.4, 0.12, C.roofW);
    });
    for (const s of [-1, 1]) b.at(x, 0, z, (s * Math.PI) / 2, () => {
      G.rect(0, 2.12, 4.17, 1.4, 0.92, C.pane, { g: [1.12, 0.75] });
      if (near) G.disc(0, 1.2, 4.22, 0.16, 0xfff1b8, { seg: 8 });
    });
    F.rod([x - 1.4, 3.5, z], [x + 2.2, 6.15, z], 0.05, C.pole, { seg: 4 });
  }
  /** Bunte Häuser für eine Zeile, bis sie so breit ist wie gewünscht: [Liste, Breite]. */
  const zeile = (k, breit, mehr = 0) => {
    const list = [];
    let w = 0;
    for (let i = 0; w < breit; i++) {
      const hw = 6 + ((i * 7 + k * 3) % 4);
      list.push([hw, 9 + mehr + ((i * 5 + k * 2) % 4) * 1.3, LIS_COLS[(i + k * 3) % LIS_COLS.length], (i + k) % 3 === 0 ? 'z' : 'x']);
      w += hw;
    }
    return [list, w];
  };
  landmark('tramHuegel', { places: ['Lissabon'], slot: 'skyline', title: 'Gelbe Tram am Hang' }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = LIS;
    // Kopfsteinpflaster mit Gleisen, darauf die Tram; dahinter vier Häuserreihen, jede 6,5 m höher; oben die Kirche
    F.box(0, 0, -6, 100, 0.12, 12, C.cobble, { skip: 'b' });
    for (const dz of [-0.72, 0.72]) F.box(0, 0.12, -6 + dz, 100, 0.04, 0.14, C.rail, { skip: 'b' });
    tramCar(b, 6, -6);
    F.rod([-50, 6.2, -6], [50, 6.2, -6], 0.04, C.pole, { seg: 3 });
    for (const x of [-30, 30]) {
      F.cyl(x, 0.12, -11.2, 0.16, 0.12, 7.0, C.pole, { seg: 6 });
      F.rod([x, 6.6, -11.2], [x, 6.6, -6], 0.06, C.pole, { seg: 3 });
      F.rod([x, 6.6, -6], [x, 6.2, -6], 0.04, C.pole, { seg: 3 });
    }
    for (let k = 0; k < 4; k++) {
      const y = k * 6.5;
      const z = -12 - k * 11;
      // Terrasse: Stützmauer (hell), oben ein Pflasterweg vor der Zeile. Links beginnt sie erst hinter den Häusern der Treppengasse
      const links = k > 2 ? -41 : -49;
      if (k > 0) {
        F.box((links + 50) / 2, 0, z - 4.5, 50 - links, y, 13, C.wall, { skip: 'tb' });
        F.quad([links, y, z + 2], [50, y, z + 2], [50, y, z - 11], [links, y, z - 11], C.cobble);
      }
      const [list, w] = zeile(k, k ? 47 - links - 8 : 92);
      houseRow(b, k ? 47 - w : -w / 2, z, list, { y, d: 9, fh: 3.0 });
    }
    // Das linke Ende sieht man von der Straße aus zuerst: Dort steigt eine Häuserzeile den Hang hinauf, darüber auf halber Höhe die zweite
    F.box(-45, 0, -66.5, 8, 13, 43, C.wall, { skip: 'tbr' });
    F.quad([-49, 13, -45], [-41, 13, -45], [-41, 13, -88], [-49, 13, -88], C.cobble);
    b.at(-50, 0, 0, -Math.PI / 2, () => houseRow(b, -88, 0, zeile(5, 60)[0], { d: 8, fh: 3.0 }));
    b.at(-42, 0, 0, -Math.PI / 2, () => houseRow(b, -88, 0, zeile(6, 38, 1.6)[0], { y: 13, d: 8, fh: 3.0 }));
    // oben: helle Kirche mit zwei Glockentürmen, Hang mit Bäumen
    const cy = 26;
    const cz = -56;
    F.box(4.5, 0, cz - 15, 91, cy, 34, C.wall, { skip: 'tb' });
    F.quad([-41, cy, cz + 2], [50, cy, cz + 2], [50, cy, cz - 32], [-41, cy, cz - 32], C.green);
    F.box(10, cy, cz - 9, 18, 13, 18, C.church, { g: [0.88, 1.04], skip: 'tb' });
    b.at(10, 0, cz - 9, 0, () => F.extrude([[-9, cy + 13], [9, cy + 13], [0, cy + 17.5]], -9, 9, C.church));
    b.gable(10, cy + 13, cz - 9, 18, 18, 4.5, C.roof, { axis: 'z', oe: 0.4, og: 0.4, ridge: near });
    for (const s of [-1, 1]) {
      F.box(10 + s * 11.5, cy, cz - 2.5, 5, 21, 5, C.church, { g: [0.88, 1.04], skip: 'b' });
      F.kuppel(10 + s * 11.5, cy + 21, cz - 2.5, [[3.0, 0], [2.6, 1.6], [1.4, 3.2], [0.15, 4.0]], C.roof, { seg: near ? 10 : 6, bottom: true });
      b.at(10 + s * 11.5, 0, cz, 0, () => darkArch(b, 0, cy + 15, 1.6, 3.0));
    }
    b.at(10, 0, cz, 0, () => darkArch(b, 0, cy, 2.6, 4.4));
    if (near) for (const [x, z] of [[-28, -60], [-20, -66], [-26, -74], [36, -64], [44, -72], [-8, -76]]) ballTree(b, x, cy, z, 2.4, 6.8, PAL.crown[(x > 0) | 0]);
    return { w: 100, d: 90, h: 52 };
  });

  // ===========================================================================================================
  return { houseRow, waterFront, darkArch, pond };
}

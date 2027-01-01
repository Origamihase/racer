// Stadt-Baukasten, Teil Wahrzeichen im Ausland: Gittertürme (Eiffelturm, Tokio-Turm), London (Uhrturm, Telefonzelle, Doppeldecker) und Amsterdam (Gracht, Holländermühle).
// Aus abroad.js gelöst; dieselben Regeln wie dort. abroad.js ruft die Teile der Reihe nach auf und reicht die Werkzeuge
// von landmarks.js (T) und die Helfer der Teile davor herein.
import { PAL, mix } from './citycore.js';
import { arch } from './town.js';
import { ballTree } from './parts.js';

/** Meldet die Stücke dieses Teils an (T: Werkzeuge und Helfer). */
export function registerTuermeLondonAmsterdam(T) {
  const { landmark, loft, spire, chamfer, dial, galleryMill, millSails, pinnacle, lancet, antenna } = T;
  // ===========================================================================================================
  // Gittertürme: Eiffelturm und Tokio-Turm teilen sich die Beine
  // ===========================================================================================================
  /**
   * Vier Beine, die nach der Kurve hw(y) (halbe Außenbreite) zusammenlaufen, Beinstärke sw(y), Ringe bei ys.
   * col: Farbe oder Funktion (y0, y1) → Farbe je Band. o.braces: Andreaskreuze vor den Außenseiten (Farbe), o.top:
   * Beine oben schließen.
   */
  function latticeLegs(b, ys, hw, sw, col, o = {}) {
    const { F } = b;
    const near = !b.lod;
    const cols = ys.slice(1).map((y, i) => (typeof col === 'function' ? col(ys[i], y) : col));
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const rings = ys.map((y) => {
        const h = hw(y);
        const s = sw(y);
        return [[[sx * h, sz * h], [sx * (h - s), sz * h], [sx * (h - s), sz * (h - s)], [sx * h, sz * (h - s)]], y];
      });
      loft(F, rings, cols, { smooth: 0.95, top: o.top !== false });
      if (!near || !o.braces) continue;
      // Andreaskreuze auf beiden Außenseiten: lesen sich als Gitterwerk, ohne es Stab für Stab zu bauen
      const e = o.braceOut ?? 0.22;
      for (let i = 0; i + 1 < ys.length; i++) {
        const y0 = ys[i];
        const y1 = ys[i + 1];
        if (o.braceFrom !== undefined && y0 < o.braceFrom) continue;
        if (o.braceTo !== undefined && y1 > o.braceTo + 1e-6) continue;
        const h0 = hw(y0);
        const h1 = hw(y1);
        const s0 = sw(y0);
        const s1 = sw(y1);
        const r = Math.max(0.16, Math.min(0.45, (s0 + s1) * 0.035));
        F.rod([sx * (h0 + e), y0, sz * (h0 - s0)], [sx * (h1 + e), y1, sz * h1], r, o.braces, { seg: 4, caps: true });
        F.rod([sx * (h0 + e), y0, sz * h0], [sx * (h1 + e), y1, sz * (h1 - s1)], r, o.braces, { seg: 4, caps: true });
        F.rod([sx * (h0 - s0), y0, sz * (h0 + e)], [sx * h1, y1, sz * (h1 + e)], r, o.braces, { seg: 4, caps: true });
        F.rod([sx * h0, y0, sz * (h0 + e)], [sx * (h1 - s1), y1, sz * (h1 + e)], r, o.braces, { seg: 4, caps: true });
      }
    }
  }

  /** Waagrechter Rahmen aus vier Stäben zwischen den Beinen in Höhe y (Gitterturm). */
  function legFrame(b, y, h, r, col) {
    const c = [[h, h], [-h, h], [-h, -h], [h, -h]];
    for (let i = 0; i < 4; i++) {
      const [x0, z0] = c[i];
      const [x1, z1] = c[(i + 1) % 4];
      b.F.rod([x0, y, z0], [x1, y, z1], r, col, { seg: 4 });
    }
  }

  // --- Paris: Eiffelturm (324 m) im Maßstab 0,8, Marsfeld davor ---------------------------------------------------
  const EIF = { iron: 0x93715a, rib: 0xb08d70, deck: 0x7d604c, glass: 0x9bb8c8, sand: 0xdccaa6, lawn: 0x92c066, path: 0xe9dcbe, gold: 0xe6c25a };
  landmark('eiffelturm', { places: ['Paris'], slot: 'skyline', far: true, title: 'Eiffelturm', strahler: 0 }, (b) => {
    const { F, G, L } = b;
    const near = !b.lod;
    const C = EIF;
    const cz = -72;
    // Platz unter dem Turm, Marsfeld mit Wegen nach vorn
    F.box(0, 0, cz, 118, 0.1, 118, C.sand, { skip: 'b' });
    for (const s of [-1, 1]) F.box(s * 30, 0, -6.5, 52, 0.12, 13, C.lawn, { skip: 'b' });
    F.box(0, 0, -6.5, 8, 0.11, 13, C.path, { skip: 'b' });
    if (near) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ballTree(b, s * (8 + i * 14), 0.1, -1.2, 1.6, 5.2, PAL.crown[i % 2]);
    b.at(0, 0, cz, 0, () => {
      const hw = (y) => 3.5 + 46.5 * Math.exp(-y / 70);
      const swLow = (y) => 4 + 16 * Math.exp(-y / 45);
      const s2 = swLow(92.6);
      const sw = (y) => (y <= 92.6 ? swLow(y) : s2 * Math.pow(hw(y) / hw(92.6), 0.8));
      const low = near ? [0, 9, 18, 27, 36, 46, 58, 70, 81, 92.6] : [0, 23, 46, 70, 92.6];
      const up = near ? [92.6, 112, 132, 152, 172, 196, 221] : [92.6, 132, 172, 221];
      latticeLegs(b, low, hw, sw, (y0) => mix(C.iron, C.rib, y0 / 300), { braces: C.rib, braceTo: 92.6 });
      latticeLegs(b, up, hw, sw, (y0) => mix(C.iron, C.rib, y0 / 300), { braces: C.rib, braceOut: 0.14 });
      if (near) for (const y of [132, 172, 196]) legFrame(b, y, hw(y) - sw(y) / 2, 0.35, C.rib);
      // Bögen zwischen den Beinen unter der ersten Etage: Doppelbogen mit Streben, folgt der Neigung der Seite
      for (let k = 0; k < 4; k++) {
        b.at(0, 0, 0, (k * Math.PI) / 2, () => {
          const n = near ? 18 : 10;
          const xs = hw(8) - swLow(8) * 0.75;
          let p0 = null;
          let q0 = null;
          for (let i = 0; i <= n; i++) {
            const a = (i / n) * Math.PI;
            const y = 8 + Math.sin(a) * 34;
            const x = -Math.cos(a) * xs * (1 - 0.18 * Math.sin(a));
            const z = hw(y) - swLow(y) * 0.45;
            const p = [x, y, z];
            const yi = 8 + Math.sin(a) * 30.5;
            const q = [x * 0.93, yi, hw(yi) - swLow(yi) * 0.45];
            if (p0) F.rod(p0, p, near ? 0.75 : 1.0, C.rib, { seg: near ? 5 : 4 });
            if (near && q0) F.rod(q0, q, 0.45, C.rib, { seg: 4 });
            if (near && i % 3 === 0 && i > 0 && i < n) F.rod(p, q, 0.3, C.rib, { seg: 4 });
            p0 = p;
            q0 = q;
          }
        });
      }
      // Erste Etage: Rahmen um den offenen Schacht (vorn/hinten ganz, Seiten dazwischen), Brüstung, Glaspavillons
      const f1 = 30;
      const in1 = 17;
      for (const s of [-1, 1]) {
        F.box(0, 42.5, s * (f1 + in1) / 2, 2 * f1, 4.5, f1 - in1, C.deck, { g: [0.85, 1] });
        F.box(s * (f1 + in1) / 2, 42.5, 0, f1 - in1, 4.5, 2 * in1, C.deck, { g: [0.85, 1] });
      }
      for (let k = 0; k < 4; k++) {
        b.at(0, 0, 0, (k * Math.PI) / 2, () => {
          if (near) F.box(0, 47, f1 - 0.2, 2 * f1 - 0.9, 1.0, 0.4, C.rib);
          for (let i = 0; i < 4; i++) G.box(-15 + i * 10, 47, f1 - 6, 6, 2.6, 4, C.glass, { skip: 'b', licht: true });
        });
      }
      // Zweite Etage: geschlossene Plattform mit Brüstung und Pavillon
      F.box(0, 89.5, 0, 36, 3.6, 36, C.deck, { g: [0.85, 1] });
      if (near) for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * Math.PI) / 2, () => F.box(0, 93.1, 17.8, 35.1, 0.9, 0.4, C.rib));
      G.box(0, 93.1, 0, 14, 3.2, 14, C.glass, { licht: true });
      F.box(0, 96.3, 0, 15, 0.5, 15, C.deck);
      // Dritte Etage mit Fensterband, darüber Laterne, Kuppel und Mast
      F.box(0, 218, 0, 14, 1.2, 14, C.deck);
      G.box(0, 219.2, 0, 11.6, 3.6, 11.6, C.glass, { licht: true });
      F.box(0, 222.8, 0, 13, 1.0, 13, C.deck);
      F.box(0, 223.8, 0, 7, 7, 7, C.iron, { g: [0.9, 1.05] });
      F.lathe(0, 230.8, 0, [[4.4, 0], [3.6, 2.2], [1.6, 4.4], [0.9, 5.4]], C.deck, { seg: near ? 12 : 8 });
      F.cyl(0, 236.2, 0, 0.8, 0.45, 20, C.rib, { seg: 6 });
      if (L) L.ball(0, 256.6, 0, 0.7, 0xff6a50, { ws: 6, hs: 3 });
    });
    return { w: 118, d: 132, h: 257 };
  });

  // --- Tokio: rot-weißer Gitterturm (333 m, Maßstab 0,72) und eine Pagode mit fünf Dächern ---------------------------
  const TOK = { orange: 0xe2582e, white: 0xf2efe9, base: 0xeee9df, glass: 0x8fb2c6, roof: 0x575f63, wood: 0xc6533b, stone: 0xcfc6b6, bronze: 0xb48a4a, lawn: 0x9cc46c, plaza: 0xd8d2c6 };
  /** Pagode (fünf Geschosse) um (x, z): schlichte Holzgeschosse mit weiten, an den Ecken leicht gehobenen Dächern. */
  function pagoda(b, x, z, s = 1) {
    const { F, G } = b;
    const near = !b.lod;
    const C = TOK;
    b.xf([x, 0, z], [0, 0, 0], s, () => {
      F.box(0, 0, 0, 13, 1.2, 13, C.stone, { g: [0.85, 1] });
      let y = 1.2;
      for (let i = 0; i < 5; i++) {
        const w = 8.4 - i * 0.9;
        F.box(0, y, 0, w, 3.0, w, C.wood, { g: [0.86, 1.02] });
        if (near) for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * Math.PI) / 2, () => G.rect(0, y + 0.5, w / 2 + 0.02, w * 0.36, 2.0, 0x6a3b2c));
        y += 3.0;
        // Dach: weite flache Pyramide mit dicker Traufe, Ecken etwas gehoben; Untersicht folgt der Traufe
        const e = w / 2 + 2.4;
        const t = 0.35;
        const lift = near ? 0.55 : 0.35;
        const ye = y + 0.3;
        const yt = y + 1.6;
        const r1 = w / 2 - 0.6;
        const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
        const eave = cs.map(([px, pz]) => [px * e, ye + lift, pz * e]);
        const ridge = cs.map(([px, pz]) => [px * r1, yt, pz * r1]);
        const low = (p) => [p[0], p[1] - t, p[2]];
        const under = mix(0xe8dccb, C.wood, 0.2);
        for (let k = 0; k < 4; k++) {
          const a = eave[k];
          const c2 = eave[(k + 1) % 4];
          const mid = [(a[0] + c2[0]) / 2, ye, (a[2] + c2[2]) / 2];
          const h2 = ridge[k];
          const d2 = ridge[(k + 1) % 4];
          const hm = [(h2[0] + d2[0]) / 2, yt, (h2[2] + d2[2]) / 2];
          b.dach(() => F.quad(mid, a, h2, hm, C.roof, { g: [0.85, 1.05] }));
          b.dach(() => F.quad(c2, mid, hm, d2, C.roof, { g: [0.85, 1.05] }));
          F.quad(low(mid), low(a), a, mid, mix(C.roof, 0x000000, 0.15));
          F.quad(low(c2), low(mid), mid, c2, mix(C.roof, 0x000000, 0.15));
          // Untersicht: von der Wandkrone zur Unterkante der Traufe, schaut nach unten
          const wc = [0, y, 0];
          F.tri(wc, low(a), low(mid), under);
          F.tri(wc, low(mid), low(c2), under);
        }
        y = yt;
      }
      F.box(0, y - 0.05, 0, 4.0, 0.8, 4.0, C.roof);
      F.cyl(0, y + 0.7, 0, 0.32, 0.22, 9, C.bronze, { seg: 6 });
      if (near) for (let i = 0; i < 9; i++) F.cyl(0, y + 1.8 + i * 0.75, 0, 0.75 - i * 0.03, 0.75 - i * 0.03, 0.18, C.bronze, { seg: 8, bottom: true });
      F.ball(0, y + 9.9, 0, 0.45, C.bronze, { ws: 6, hs: 4 });
    });
  }
  landmark('tokioTurm', { places: ['Tokio'], slot: 'skyline', far: true, title: 'Tokio-Turm', strahler: 0 }, (b) => {
    const { F, G, L } = b;
    const near = !b.lod;
    const C = TOK;
    const cz = -48;
    F.box(0, 0, cz, 96, 0.1, 96, C.plaza, { skip: 'b' });
    F.box(-30, 0, -12, 35.8, 0.12, 23.8, C.lawn, { skip: 'b' });
    pagoda(b, -30, -12, 0.95);
    if (near) for (const [x, z] of [[-44, -4], [-16, -4], [-44, -20]]) ballTree(b, x, 0.12, z, 2.0, 5.6, PAL.crown[(x * z) & 1 ? 0 : 2]);
    b.at(0, 0, cz, 0, () => {
      const hw = (y) => 2.4 + 26.6 * Math.exp(-y / 68);
      const sw = (y) => 1.9 + 9.5 * Math.exp(-y / 38);
      // rot-weiß: unten Rot, über der Hauptplattform abwechselnd, die Spitze wieder rot
      const band = (y0) => (y0 < 100 ? (y0 >= 60 && y0 < 76 ? C.white : C.orange) : Math.floor((y0 - 100) / 13) % 2 ? C.white : C.orange);
      const ys = near ? [0, 10, 20, 30, 40, 50, 60, 76, 88, 100, 113, 126, 139, 152, 165, 178] : [0, 20, 40, 60, 76, 100, 126, 152, 178];
      latticeLegs(b, ys, hw, sw, band, { braces: C.white, braceOut: 0.16 });
      if (near) for (const y of [30, 50, 88, 139, 165]) legFrame(b, y, hw(y) - sw(y) / 2, 0.3, C.white);
      // Fuß: flaches Gebäude unter den Beinen
      F.box(0, 0, 0, 36, 12, 30, C.base, { g: [0.86, 1.02] });
      if (near) for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * Math.PI) / 2, () => { for (let r = 0; r < 3; r++) b.glasband(0, 1.4 + r * 3.6, k % 2 ? 18.03 : 15.03, k % 2 ? 26 : 32, 1.4, C.glass, 8); });
      // Hauptplattform (zwei Geschosse) und obere Plattform, Antenne
      F.box(0, 104, 0, 19, 2, 19, C.white);
      G.box(0, 106, 0, 18, 3.2, 18, C.glass, { licht: true });
      F.box(0, 109.2, 0, 19, 1.4, 19, C.white);
      G.box(0, 110.6, 0, 16, 2.8, 16, C.glass, { licht: true });
      F.box(0, 113.4, 0, 17, 1.2, 17, C.white);
      F.box(0, 176, 0, 9, 1.2, 9, C.white);
      G.box(0, 177.2, 0, 8, 3.0, 8, C.glass, { licht: true });
      F.box(0, 180.2, 0, 9, 1.0, 9, C.white);
      antenna(b, 181.2, 238, 1.4, 0.4, 6, [C.orange, C.white]);
      if (L) L.ball(0, 114.8, 0, 0.5, 0xffe2a0, { ws: 5, hs: 3 });
    });
    return { w: 96, d: 96, h: 239 };
  });

  // ===========================================================================================================
  // London: Uhrturm am Parlament, rote Telefonzelle, roter Doppeldecker
  // ===========================================================================================================
  const LON = { stone: 0xdcc69a, stoneDark: 0xc2aa7c, stoneLight: 0xeadbb8, slate: 0x5f6a7d, gold: 0xe2b84e, pane: 0x4b5767, dial: 0xf6f1e2, ink: 0x2f3338, red: 0xd2382e, redDark: 0xa82c25, asphalt: 0x7c8086, tyre: 0x34363b, glass: 0x8fb0c4 };
  /** Roter Doppeldecker, Mitte (x, z), Längsachse x, Front nach +x. */
  function busDD(b, x, z) {
    const { F, G } = b;
    const near = !b.lod;
    const C = LON;
    b.at(x, 0, z, Math.PI / 2, () => {
      F.rbox(0, 0.55, 0, 2.5, 4.0, 10.6, 0.45, C.red, { prof: [[0.08, 0], [0, 0.2], [0, 3.7], [0.12, 4.0]], ks: [0.8, 0.9, 1, 1.05], seg: 3 });
      for (const s of [-1, 1]) {
        b.at(s * 1.26, 0, 0, (s * Math.PI) / 2, () => {
          G.rect(0.6, 1.75, 0.02, 8.4, 0.95, C.glass);
          G.rect(0, 3.15, 0.02, 9.6, 0.95, C.glass);
          G.rect(0, 2.95, 0.02, 10.2, 0.08, C.stoneLight);
        });
      }
      b.at(0, 0, 5.3, 0, () => { G.rect(0, 1.7, 0.02, 2.0, 1.1, C.glass); G.rect(0, 3.15, 0.02, 2.0, 0.95, C.glass); G.rect(0, 1.0, 0.03, 1.2, 0.25, C.ink); });
      if (near) {
        for (const zz of [3.6, -3.4]) for (const s of [-1, 1]) {
          b.xf([s * 1.18, 0.55, zz], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.15, 0, 0.55, 0.55, 0.3, C.tyre, { seg: 10 }));
        }
        for (const s of [-1, 1]) F.ball(s * 0.85, 1.05, 5.33, 0.17, 0xfff2c4, { ws: 6, hs: 3 });
      }
    });
  }
  /** Rote Telefonzelle mit Kuppeldach, Fuß bei (x, z). */
  function phoneBoxUK(b, x, z, ry = 0) {
    const { F, G } = b;
    const C = LON;
    b.at(x, 0, z, ry, () => {
      F.box(0, 0, 0, 1.1, 0.2, 1.1, C.redDark);
      F.box(0, 0.2, 0, 0.98, 2.3, 0.98, C.red, { g: [0.9, 1.05] });
      F.box(0, 2.5, 0, 1.06, 0.26, 1.06, C.red);
      F.ball(0, 2.76, 0, 0.53, C.red, { lat: [0, Math.PI / 2], sy: 0.45, ws: 8, hs: 3 });
      if (b.lod) return;
      for (let k = 0; k < 4; k++) {
        b.at(0, 0, 0, (k * Math.PI) / 2, () => {
          for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) G.rect(-0.18 + c * 0.36, 0.75 + r * 0.38, 0.5, 0.3, 0.32, C.glass);
          G.rect(0, 2.52, 0.54, 0.7, 0.16, 0xf4f0e6);
        });
      }
    });
  }
  landmark('bigBen', { places: ['London'], slot: 'skyline', title: 'Uhrturm', strahler: 0 }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = LON;
    // Straße vor dem Parlament mit dem Doppeldecker, Gehweg, dann Parlamentsflügel und Turm
    F.box(0, 0, -2.3, 50, 0.1, 4.6, C.asphalt, { skip: 'b' });
    F.box(0, 0, -6.3, 50, 0.14, 3.4, 0xd9d4c8, { skip: 'b' });
    busDD(b, -6, -2.3);
    phoneBoxUK(b, -21.5, -6.4, 0);
    // Parlamentsflügel: lange gotische Front mit Strebepfeilern, Spitzbogenfenstern, Brüstung mit Fialen
    const wx0 = -24;
    const wx1 = 10.5;
    const wz = -8;
    const wd = 15;
    const wh = 17;
    F.box((wx0 + wx1) / 2, 0, wz - wd / 2, wx1 - wx0, wh, wd, C.stone, { g: [0.86, 1.03] });
    F.box((wx0 + wx1) / 2, wh, wz - wd / 2 - 1.5, wx1 - wx0 - 2, 3.2, wd - 4, C.slate);
    b.at((wx0 + wx1) / 2, 0, wz, 0, () => {
      const n = 9;
      const step = (wx1 - wx0) / n;
      for (let i = 0; i <= n; i++) {
        const x = -(wx1 - wx0) / 2 + i * step;
        F.box(x, 0, 0.25, 0.9, wh + 0.4, 0.5, C.stoneLight, { skip: i === 0 || i === n ? '' : 'k' }); // (die Eckpfeiler stehen halb über die Ecke)
        if (near) pinnacle(b, x, 0.25, wh + 0.4, wh + 1.6, 0.8, 1.6, C.stoneLight);
      }
      for (let i = 0; i < n; i++) {
        const x = -(wx1 - wx0) / 2 + (i + 0.5) * step;
        for (const y of [2.2, 7.4, 12.4]) lancet(b, x, y, 1.5, 3.4, C.pane);
      }
      F.box(0, wh - 0.2, 0.12, wx1 - wx0, 0.8, 0.3, C.stoneLight);
    });
    // Uhrturm (96 m, Maßstab 0,85): Schaft mit Lisenen, Uhrgeschoss mit vier Zifferblättern, Glockenstube, Helm
    const tx = 15;
    const tz = -15;
    const s = 10;
    F.box(tx, 0, tz, s + 1.2, 2.6, s + 1.2, C.stoneDark);
    F.box(tx, 2.6, tz, s, 44, s, C.stone, { g: [0.86, 1.04] });
    F.box(tx, 46.6, tz, s + 1.4, 1.0, s + 1.4, C.stoneLight);
    F.box(tx, 47.6, tz, s + 1.0, 9.6, s + 1.0, C.stone, { g: [0.95, 1.05] });
    F.box(tx, 57.2, tz, s + 1.4, 0.9, s + 1.4, C.stoneLight);
    F.box(tx, 58.1, tz, s, 6.4, s, C.stone);
    F.box(tx, 64.5, tz, s + 0.8, 0.8, s + 0.8, C.gold);
    for (let k = 0; k < 4; k++) {
      b.at(tx, 0, tz, (k * Math.PI) / 2, () => {
        // Lisenen und schmale Fensterbahnen am Schaft
        for (const x of [-s / 2 + 0.45, -s / 6, s / 6, s / 2 - 0.45]) F.box(x, 2.6, s / 2 + 0.15, 0.7, 44, 0.3, C.stoneLight, { skip: 'kb' });
        for (const x of [-s / 3, 0, s / 3]) {
          G.rect(x, 5, s / 2 + 0.02, 1.0, 39, C.stoneDark);
          if (near) for (let y = 8; y < 44; y += 5.5) G.rect(x, y, s / 2 + 0.04, 0.8, 2.6, C.pane, { licht: b.brennt(x, y) });
        }
        // Zifferblatt mit goldenem Rahmen
        b.at(0, 0, s / 2 + 0.5, 0, () => {
          G.rect(0, 47.9, 0.05, s, 9.0, C.gold);
          G.rect(0, 48.2, 0.08, s - 0.6, 8.4, C.stoneLight);
          dial(b, 0, 52.4, 3.6, C.dial);
        });
        // Glockenstube: drei Spitzbogenöffnungen
        b.at(0, 0, s / 2, 0, () => { for (const x of [-3, 0, 3]) lancet(b, x, 58.8, 2.1, 4.8, C.ink); });
        // Helm: steile Pyramide mit Gauben und vier Ecktürmchen
        if (near) pinnacle(b, s / 2 - 0.5, s / 2 - 0.5, 65.3, 67.4, 1.0, 3.6, C.gold);
      });
    }
    spire(F, chamfer(s + 0.2, s + 0.2, 1.2, tx, tz), 65.3, 79.5, C.slate, { ax: tx, az: tz, g: [0.88, 1.1] });
    F.cyl(tx, 79.3, tz, 0.35, 0.12, 3.6, C.gold, { seg: 6 });
    F.ball(tx, 83, tz, 0.4, C.gold, { ws: 6, hs: 4 });
    return { w: 50, d: 24, h: 83.5 };
  });

  // ===========================================================================================================
  // Amsterdam: Gracht mit Giebelhäusern, Brücke und Hausboot · Holländermühle für die Niederlande
  // ===========================================================================================================
  const AMS = { water: 0x6fa9c2, quay: 0x8e8478, cobble: 0xb7a996, street: 0xa29a90, bridge: 0x9b5b47, white: 0xf5f1e8, pane: 0x47525e, boat: 0x3f6b55, boatTop: 0xe9e2d2 };
  const GRACHT = [
    { w: 6.0, h: 16, col: 0x7c3d2f, gable: 'bell', backstein: true },
    { w: 5.2, h: 18, col: 0x3b3937, gable: 'step' },
    { w: 6.6, h: 15, col: 0xece6da, gable: 'neck' },
    { w: 5.4, h: 17.5, col: 0xa4462f, gable: 'step', backstein: true },
    { w: 6.2, h: 16.5, col: 0x2f4b40, gable: 'bell' },
    { w: 5.6, h: 15.5, col: 0x6e7f8f, gable: 'spout' },
    { w: 6.4, h: 17, col: 0x8a4a36, gable: 'neck', backstein: true },
  ];
  /** Giebelumriss (Breite w, Fuß y0, Höhe gh) nach Art: Glocke, Treppe, Hals, Tüte. */
  function gableOutline(kind, w, y0, gh) {
    const r = w / 2;
    if (kind === 'step') {
      const pts = [[-r, y0]];
      const n = 4;
      for (let i = 0; i < n; i++) {
        const x = -r + (i * r * 0.78) / n;
        pts.push([x, y0 + (i * gh) / n], [x, y0 + ((i + 1) * gh) / n]);
      }
      pts.push([-r * 0.22, y0 + gh], [r * 0.22, y0 + gh]);
      for (let i = n - 1; i >= 0; i--) {
        const x = r - (i * r * 0.78) / n;
        pts.push([x, y0 + ((i + 1) * gh) / n], [x, y0 + (i * gh) / n]);
      }
      pts.push([r, y0]);
      return pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
    }
    if (kind === 'bell' || kind === 'neck') {
      const pts = [[-r, y0]];
      const n = 7;
      const neck = kind === 'neck' ? 0.36 : 0.42;
      // Schultern: geschwungen (Glocke) bzw. Viertelkreis mit geradem Hals
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const q = (t * Math.PI) / 2;
        const x = -r + (r - r * neck) * (kind === 'bell' ? 1 - Math.cos(q) : Math.sin(q));
        const y = y0 + gh * 0.55 * (kind === 'bell' ? Math.sin(q) : 1 - Math.cos(q));
        pts.push([x, y]);
      }
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI - (i / 6) * Math.PI;
        pts.push([Math.cos(a) * r * neck, y0 + gh * 0.84 + Math.sin(a) * gh * 0.16]);
      }
      for (let i = n; i >= 1; i--) {
        const p = pts[i];
        pts.push([-p[0], p[1]]);
      }
      pts.push([r, y0]);
      return pts;
    }
    // Tütengiebel: einfache Spitze mit kleinem Knick
    return [[-r, y0], [-r * 0.72, y0 + gh * 0.4], [0, y0 + gh], [r * 0.72, y0 + gh * 0.4], [r, y0]];
  }
  /** Grachtenhaus: Front bei z = 0 (um x), schmal und hoch, Giebel, Fensterraster in Weiß, Hissbalken. */
  function canalHouse(b, x, z, o, y0 = 0) {
    const { F, G } = b;
    const near = !b.lod;
    const C = AMS;
    const { w, h, col, gable } = o;
    const d = 11;
    const gh = Math.min(5.2, w * 0.85);
    b.at(x, y0, z, 0, () => {
      F.box(0, 0, -d / 2, w, h, d, col, { g: [0.82, 1.04] });
      F.extrude(gableOutline(gable, w, h, gh), -2.4, 0, col, { g: [0.95, 1.06] });
      b.gable(0, h, -d / 2 - 1.2, w - 0.4, d - 2.4, gh * 0.75, 0x5c5652, { axis: 'z', oe: 0.1, og: 0.1, ridge: false, rueckgiebel: col });
      // weiße Gesimsleisten unter dem Giebel und am Giebelrand
      F.box(0, h - 0.25, 0.08, w + 0.2, 0.32, 0.25, C.white);
      const storeys = Math.floor((h - 1.0) / 3.4);
      const cols = w > 5.8 ? 3 : 2;
      for (let r = 0; r < storeys; r++) {
        const y = 1.0 + r * 3.4 + (r === 0 ? 0.2 : 0.6);
        for (let c = 0; c < cols; c++) {
          const wx = -w / 2 + (w / cols) * (c + 0.5);
          if (r === 0 && c === Math.floor(cols / 2)) {
            G.rect(wx, 0.6, 0.03, 1.1, 2.4, 0x3d4a3f);
            G.rect(wx, 3.05, 0.03, 1.1, 0.5, C.pane);
            if (near) F.box(wx, 0, 0.5, 1.6, 0.6, 1.0, C.cobble);
            continue;
          }
          G.rect(wx, y - 0.1, 0.02, 1.25, 2.3, C.white);
          G.rect(wx, y, 0.04, 1.05, 2.1, C.pane, { licht: b.brennt(wx, y) });
          if (near) G.rect(wx, y + 1.25, 0.05, 1.05, 0.08, C.white);
        }
      }
      // Fenster im Giebel und Hissbalken
      G.rect(0, h + gh * 0.28, 0.03, 0.9, 1.4, C.white);
      G.rect(0, h + gh * 0.28 + 0.1, 0.05, 0.7, 1.2, C.pane);
      if (near) F.box(0, h + gh * 0.62, 0.45, 0.22, 0.22, 0.9, 0x4a3a30);
    });
  }
  landmark('grachten', { places: ['Amsterdam'], slot: 'square', title: 'Grachten', backstein: [AMS.bridge, ...GRACHT.filter((h) => h.backstein).map((h) => h.col)] }, (b) => {
    const { F, G, W } = b;
    const near = !b.lod;
    const C = AMS;
    // Kai vorn (mit Bäumen und Fahrrädern), Gracht, Grachtstraße hinten mit der Häuserzeile; Wasser 0,6 m unter dem Kai
    const QY = 0.75;
    const WY = 0.15;
    const z1 = -3.4;
    const z2 = -9.0;
    F.box(0, 0, z1 / 2, 46, QY, -z1, C.cobble, { g: [0.85, 1] });
    F.box(0, 0, (z2 - 12.6) / 2, 46, QY, 12.6 + z2, C.street, { g: [0.85, 1] });
    W.poolRect(0, WY, (z1 + z2) / 2, 46, z1 - z2, C.water, { rings: 0.08 });
    for (const zq of [z1 + 0.2, z2 - 0.2]) F.box(0, QY, zq, 46, 0.18, 0.4, C.quay);
    // Bogenbrücke aus Backstein über die Gracht, weiße Geländer
    b.at(-12, 0, (z1 + z2) / 2, Math.PI / 2, () => {
      const hl = (z1 - z2) / 2 + 1.4;
      F.extrude([[-hl, 0], [hl, 0], [hl, QY + 0.2], [2, QY + 0.75], [-2, QY + 0.75], [-hl, QY + 0.2]], -2.4, 2.4, C.bridge, { g: [0.85, 1] });
      F.extrude(arch(0, 3.4, 0, QY - 0.05, near ? 8 : 5), -2.43, 2.43, mix(C.bridge, 0x000000, 0.4), { caps: 'fb', sides: false });
      if (near) {
        for (const sz of [-1, 1]) {
          const rail = [[-hl + 0.3, QY + 0.95, QY + 0.22], [-2, QY + 1.5, QY + 0.75], [2, QY + 1.5, QY + 0.75], [hl - 0.3, QY + 0.95, QY + 0.22]];
          for (let i = 0; i + 1 < rail.length; i++) F.rod([rail[i][0], rail[i][1], sz * 2.25], [rail[i + 1][0], rail[i + 1][1], sz * 2.25], 0.07, C.white, { seg: 4 });
          for (const [px, py, pd] of rail) F.rod([px, pd, sz * 2.25], [px, py, sz * 2.25], 0.07, C.white, { seg: 4 });
        }
      }
    });
    // Hausboot auf der Gracht
    b.at(9, 0, (z1 + z2) / 2 - 0.2, 0, () => {
      F.rbox(0, WY - 0.3, 0, 10, 0.9, 3.0, 0.6, C.boat, { seg: 2 });
      F.box(-0.6, WY + 0.6, 0, 6.5, 1.8, 2.4, C.boatTop, { g: [0.9, 1.05] });
      F.box(-0.6, WY + 2.4, 0, 7.0, 0.22, 2.8, C.boat);
      if (near) for (let i = 0; i < 4; i++) G.rect(-3.3 + i * 1.8, WY + 1.1, 1.22, 1.0, 0.75, C.pane);
      if (near) for (let i = 0; i < 3; i++) F.ball(-2.5 + i * 1.9, WY + 2.85, 1.15, 0.28, [PAL.red, PAL.signYellow, 0xf4a6c0][i], { ws: 6, hs: 3 });
    });
    // Häuserzeile auf der Grachtstraße
    let x = -23;
    for (const o of GRACHT) {
      canalHouse(b, x + o.w / 2, -12.6, o, QY);
      x += o.w + 0.02;
    }
    // Bäume am Kai, Fahrräder davor
    if (near) {
      for (const tx of [-19, 2, 19]) ballTree(b, tx, QY, -1.9, 1.7, 6.2, PAL.crown[1]);
      [0x3a5f8f, 0x8f3a3a, 0x3a3a3a, 0xe0c060].forEach((c2, i) => {
        b.at(-6 + i * 1.1, QY, -2.6, 0.25, () => {
          for (const sx of [-0.5, 0.5]) b.xf([sx, 0.34, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.32, 0.035, 0x2f3236, { seg: 10, tube: 3 }));
          F.rod([-0.5, 0.34, 0], [0.05, 0.75, 0], 0.03, c2, { seg: 4 });
          F.rod([0.5, 0.34, 0], [0.05, 0.75, 0], 0.03, c2, { seg: 4 });
          F.rod([0.05, 0.75, 0], [0.45, 0.95, 0], 0.03, c2, { seg: 4 });
        });
      });
    }
    return { w: 46, d: 23.6, h: 23.5 };
  });

  landmark('hollaenderMuehle', {
    places: ['Dinxperlo'], slot: 'skyline', title: 'Windmühle',
    spins: [{ at: [0, 15.9, -16 + 3.4], speed: 0.3, make: (b) => millSails(b, 10) }],
  }, (b) => {
    const { F, W } = b;
    const near = !b.lod;
    // Deich mit Wiese, Graben mit Wasser davor, Mühle obenauf, Kopfweiden
    F.box(0, 0, -16, 40, 0.1, 32, mix(PAL.grass[0], PAL.grass[1], 0.4), { skip: 'b' });
    W.poolRect(0, 0.14, -4, 40, 3.2, 0x7cb6cf, { rings: 0.1 });
    F.box(0, 0, -2.25, 39.9, 0.18, 0.3, 0x8a9a6a);
    F.box(0, 0, -5.75, 39.9, 0.18, 0.3, 0x8a9a6a);
    galleryMill(b, 0, -16);
    if (near) for (const [x, z] of [[-14, -10], [-9, -24], [13, -12], [16, -24]]) ballTree(b, x, 0.1, z, 1.7, 4.8, PAL.crown[(x > 0) | 0]);
    return { w: 40, d: 32, h: 26 };
  });

  // ===========================================================================================================
}

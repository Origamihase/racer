// Stadt-Baukasten, Teil Wahrzeichen im Ausland: Wien (Riesenrad, Stephansdom), Rom und Vatikan (Kolosseum, Kuppel, Campanile) und Amerika (New York, San Francisco,
// Los Angeles, Chicago, Miami/Key West, Texas).
// Aus abroad.js gelöst; dieselben Regeln wie dort. abroad.js ruft die Teile der Reihe nach auf und reicht die Werkzeuge
// von landmarks.js (T) und die Helfer der Teile davor herein.
import { PAL, mix } from './citycore.js';
import { bewalde, gelaende, linien, rausch } from './berge.js';
import { arch } from './town.js';
import { ballTree } from './parts.js';
import { TAU, ss, querschnitt } from './wahrzeichen-formen.js';
import { NADEL, HANG, HECKE } from '../../curve.js';

/** Meldet die Stücke dieses Teils an (T: Werkzeuge und Helfer), gibt die Helfer zurück, die spätere Teile brauchen. */
export function registerWienRomAmerika(T) {
  const { landmark, loft, prism, spire, bands, slots, chamfer, ngon, pinnacle, lancet } = T;
  // Wien: Riesenrad im Prater, Stephansdom mit dem Zickzack-Dach
  // ===========================================================================================================
  const WIEN = { steel: 0x9aa0a6, steelDark: 0x6e747b, red: 0xc8392e, redDark: 0xa02e26, cream: 0xf3ebdc, ground: 0xcfc6b2, green: 0x8fbf63, stone: 0xbfb2a0, stoneDark: 0x9c8f7e, roofY: 0xe8c04a, roofG: 0x5f9a6a, roofK: 0x3c3f45, roofW: 0xf1ede2, pane: 0x4c5562, copper: 0x7fae98, gold: 0xe2b84e };
  landmark('riesenradWien', {
    places: ['Wien'], slot: 'skyline', far: true, title: 'Riesenrad',
    spins: [{
      at: [0, 33, -18], speed: TAU / 120, make: (b) => {
        const { F, G, L } = b;
        const near = !b.lod;
        const C = WIEN;
        const R = 28;
        const hw = 1.6;
        for (const z of [-hw, hw]) {
          b.xf([0, 0, z], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, R, near ? 0.35 : 0.55, C.steel, { seg: near ? 40 : 20, tube: near ? 4 : 3 }));
          b.xf([0, 0, z], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, R - 2.2, near ? 0.22 : 0.4, C.steel, { seg: near ? 40 : 20, tube: 3 }));
          const sp = near ? 30 : 15;
          for (let i = 0; i < sp; i++) {
            const a = (i / sp) * TAU;
            const a2 = a + (TAU / sp) * 3;
            F.rod([Math.cos(a) * 1.6, Math.sin(a) * 1.6, z], [Math.cos(a2) * (R - 2.2), Math.sin(a2) * (R - 2.2), z], near ? 0.08 : 0.15, C.steelDark, { seg: 3 });
          }
        }
        b.xf([0, 0, -3.6], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 1.4, 1.4, 7.2, C.steelDark, { seg: 10, bottom: true }));
        // 15 rote Waggons (Kastenform), hängen an der Felge
        const n = 15;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          const x = Math.cos(a) * (R + 1.9);
          const y = Math.sin(a) * (R + 1.9);
          // Waggon als rote Trommel zwischen den Kränzen: sieht in jeder Lage des Rads gleich aus
          b.xf([x, y, -1.35], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 1.45, 1.45, 2.7, C.red, { seg: near ? 12 : 8, bottom: true, g: [0.9, 1.05] }));
          if (near) for (const s of [-1, 1]) F.rod([Math.cos(a) * R, Math.sin(a) * R, s * hw], [Math.cos(a) * (R + 0.9), Math.sin(a) * (R + 0.9), s * 1.1], 0.14, C.steelDark, { seg: 4 });
          // Fenster auf beiden Stirnseiten, abends ist jeder Waggon hell
          for (const s of [-1, 1]) b.xf([x, y, s * 1.37], [0, s > 0 ? 0 : Math.PI, 0], 1, () => G.disc(0, 0, 0, 1.0, C.cream, { seg: near ? 10 : 6, licht: true }));
        }
        // Lämpchen auf dem äußeren Kranz
        for (let i = 0; i < 60; i++) L.ball(Math.cos((i / 60) * TAU) * R, Math.sin((i / 60) * TAU) * R, hw + 0.65, 0.36, 0xfff1b8, { ws: 4, hs: 2, flat: true });
      },
    }],
  }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = WIEN;
    F.box(0, 0, -18, 80, 0.1, 40, C.ground, { skip: 'b' });
    F.box(-26, 0, -6, 24, 0.12, 10, C.green, { skip: 'b' });
    // Gestell: zwei hohe Böcke aus Stahl bis zur Achse (33 m), Querverbände
    for (const s of [-1, 1]) {
      const z = -18 + s * 3.4;
      for (const k of [-1, 1]) F.rod([k * 15, 0, z + s * 1.2], [0, 33, z], 0.55, C.steel, { seg: 6 });
      if (near) for (const y of [8, 17, 25]) F.rod([-15 * (1 - y / 33), y, z + s * 1.2 * (1 - y / 33)], [15 * (1 - y / 33), y, z + s * 1.2 * (1 - y / 33)], 0.22, C.steelDark, { seg: 4 });
    }
    // Kassenhäuschen am Fuß
    F.box(0, 0, -8, 9, 3.2, 4, C.cream, { g: [0.88, 1.03] });
    b.gable(0, 3.2, -8, 9, 4, 1.4, C.red, { axis: 'x', oe: 0.3, og: 0.3, ridge: near, giebel: C.cream });
    if (near) for (const [x, z] of [[-34, -32], [30, -30], [-20, -34]]) ballTree(b, x, 0.1, z, 2.6, 7.4, PAL.crown[(x > 0) | 0]);
    return { w: 80, d: 40, h: 64 };
  });

  /** Dachfläche mit Zickzackband (Stephansdom): Trapez a–b–c–d (a, b Traufe; d, c First) in nu × nv Feldern. */
  function chevronRoof(b, a, bq, c, d, nu, nv, cols, o = {}) {
    const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    b.dach(() => {
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const u0 = i / nu;
          const u1 = (i + 1) / nu;
          const v0 = j / nv;
          const v1 = (j + 1) / nv;
          const p = (u, v) => lerp(lerp(a, bq, u), lerp(d, c, u), v);
          // Zickzack: Band nach der Höhe, quer verschoben um den Abstand zur nächsten Zacke
          const um = (u0 + u1) / 2;
          const zig = Math.abs(((um * (o.teeth ?? 6)) % 1) - 0.5) * 2;
          const band = Math.floor(((v0 + v1) / 2) * (o.bands ?? 5) + zig * 0.9);
          b.F.quad(p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1), cols[((band % cols.length) + cols.length) % cols.length], { g: [0.9, 1.04] });
        }
      }
    });
  }
  landmark('stephansdom', { places: ['Wien'], slot: 'skyline', title: 'Stephansdom', strahler: 0 }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = WIEN;
    b.xf([0, 0, 0], [0, 0, 0], 0.62, () => {
      F.box(0, 0, -40, 120, 0.12, 80, 0xd4ccbe, { skip: 'b' });
      // Langhaus (quer zur Straße gesehen als lange Seite): Wände mit Strebepfeilern und Maßwerkfenstern
      const L0 = -48;
      const L1 = 40;
      const zc = -40;
      const wd = 34;
      const eh = 24;
      F.box((L0 + L1) / 2, 0, zc, L1 - L0, eh, wd, C.stone, { g: [0.82, 1.03] });
      for (const s of [-1, 1]) {
        b.at((L0 + L1) / 2, 0, zc + (s * wd) / 2, s > 0 ? 0 : Math.PI, () => {
          const n = 8;
          for (let i = 0; i <= n; i++) {
            const x = -(L1 - L0) / 2 + 2 + (i * (L1 - L0 - 4)) / n;
            F.box(x, 0, 0.8, 1.6, eh + 1.5, 1.6, C.stoneDark, { skip: 'k' });
            if (near) pinnacle(b, x, 0.8, eh + 1.5, eh + 3.5, 1.2, 3.2, C.stoneDark);
          }
          for (let i = 0; i < n; i++) lancet(b, -(L1 - L0) / 2 + 2 + ((i + 0.5) * (L1 - L0 - 4)) / n, 4, 3.4, 15, C.pane);
        });
      }
      // Traufgesims unter dem Dachüberstand (das Dach selbst hat keine Unterseite). Im Westen steht es 20 cm vor der Wand, nicht in ihrer Ebene.
      F.box((L0 + L1) / 2 - 0.1, eh - 0.4, zc, L1 - L0 + 0.2, 0.4, wd + 1.2, C.stone);
      // das steile Dach mit dem Zickzackband auf beiden Seiten
      const rh = 34;
      const cols = [C.roofY, C.roofG, C.roofK, C.roofW, C.roofG];
      const nu = near ? 22 : 11;
      const nv = near ? 10 : 5;
      // Im Osten reicht der Giebel 40 cm unter das Dach. Im Westen ist der
      // First zurückgesetzt. Alle drei Dachflächen treffen sich an den Graten.
      const halb = wd / 2 + 0.6;
      const ost = L1 - 0.4;
      const first = L0 + 4.4;
      chevronRoof(b, [L0, eh, zc + halb], [ost, eh, zc + halb], [ost, eh + rh, zc], [first, eh + rh, zc], nu, nv, cols);
      chevronRoof(b, [ost, eh, zc - halb], [L0, eh, zc - halb], [first, eh + rh, zc], [ost, eh + rh, zc], nu, nv, cols);
      b.at(L1, 0, zc, Math.PI / 2, () => b.dach(() => F.extrude([[-halb, eh], [halb, eh], [0, eh + rh]], -0.4, 0, C.stone)));
      b.dach(() => {
        // Von der Traufe bis zur Spitze eine Raute weniger je Reihe. Immer
        // zwei Dreiecke mit gemeinsamer waagrechter Kante bilden eine Raute.
        const n = 2 * nv;
        const punkt = (i, j) => [L0 + (first - L0) * j / n, eh + rh * j / n, zc + halb * i / n];
        // Helles und dunkles Grau, nach dem Foto: Schwarz auf Weiß war zu hart (#680)
        const farben = [mix(C.roofW, C.stone, 0.45), mix(C.roofK, C.roofW, 0.22)];
        for (let j = 0; j < n; j++) for (let i = j - n; i < n - j; i += 2) {
          const links = punkt(i, j);
          const rechts = punkt(i + 2, j);
          F.tri(links, rechts, punkt(i + 1, j + 1), farben[j % 2]);
          if (j) F.tri(rechts, links, punkt(i + 1, j - 1), farben[j % 2]);
        }
      });
      // Südturm (136 m): quadratisch, verjüngt sich in Stufen, schlanke Spitze mit Fialen
      const tx = -8;
      const tz = zc + wd / 2 + 6.5;
      prism(F, chamfer(16, 16, 1.2, tx, tz), 0, 46, C.stone, { g: [0.85, 1.02] });
      prism(F, chamfer(13, 13, 1.5, tx, tz), 46, 74, C.stone, { g: [0.95, 1.04] });
      prism(F, ngon(8, 6.6, Math.PI / 8, 0, 0, tx, tz), 74, 92, C.stone, { g: [1, 1.05] });
      spire(F, ngon(8, 6.6, Math.PI / 8, 0, 0, tx, tz), 92, 137, C.stone, { ax: tx, az: tz, g: [0.98, 1.08] });
      if (near) {
        for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          pinnacle(b, tx + px * 7.2, tz + pz * 7.2, 46, 50, 1.4, 5, C.stoneDark);
          pinnacle(b, tx + px * 5.8, tz + pz * 5.8, 74, 78, 1.2, 6, C.stoneDark);
        }
        for (let k = 0; k < 4; k++) b.at(tx, 0, tz, (k * Math.PI) / 2, () => {
          b.at(0, 0, 8, 0, () => lancet(b, 0, 26, 3.2, 14, C.pane));
          b.at(0, 0, 6.5, 0, () => lancet(b, 0, 56, 2.6, 13, C.pane));
        });
      }
      F.ball(tx, 137.6, tz, 0.9, C.gold, { ws: 6, hs: 4 });
      // Nordturm, unvollendet, mit kleiner Kupferhaube
      const nx = -8;
      const nz = zc - wd / 2 - 5.5;
      prism(F, chamfer(14, 14, 1.2, nx, nz), 0, 60, C.stone, { g: [0.85, 1.02] });
      F.kuppel(nx, 60, nz, [[6.5, 0], [6.5, 2], [4.2, 6], [1.2, 9], [0.2, 11]], C.copper, { seg: near ? 12 : 8 });
      // Westfront mit Riesentor und zwei Heidentürmchen
      b.at(L0, 0, zc, -Math.PI / 2, () => {
        F.box(0, 0, 1.5, 21.4, 30, 3, C.stone, { g: [0.85, 1.02] });
        // Westseite vom Stephansplatz (#532). Das zurückgesetzte Rundtor liegt
        // im spitzen Gewände, darüber das hohe, vierteilige Maßwerkfenster.
        const hell = mix(C.stone, C.cream, 0.6);
        const bogen = (x, y, z, w, h, farbe, spitz = false) => G.extrude(arch(x, w, y, h, near ? 8 : 4, spitz),
          z - 0.02, z, farbe, { caps: 'f', sides: false });
        // Vom Wagen aus steht der Dom 330 bis 560 m entfernt, eine Tiefenstufe ist dort bis zu 4 cm groß. Lagen mit 2 cm Abstand flimmerten (#680).
        // Darum liegt ein Rahmen als Ring um seine Scheibe statt als Platte dahinter, und jede Lage steht weit genug vor der nächsten.
        const fensterring = (aussen, innen, z, farbe) => F.extrude(aussen, z - 0.3, z, farbe, { caps: 'f', holes: [innen] });
        const rund = (x, y, r, seg) => Array.from({ length: seg }, (_, i) => [x + r * Math.cos(i * TAU / seg), y + r * Math.sin(i * TAU / seg)]);
        F.box(0, 0, 3.5, 9.4, 9.3, 1.4, C.stoneDark, { skip: 'bk' });
        F.box(0, 9.2, 3.6, 10, 0.42, 1.8, C.pane);
        bogen(0, 0.08, 4.34, 4.9, 8.1, 0x514840, true);
        bogen(0, 0.08, 4.54, 4.4, 7.1, 0x29272b);
        F.box(0, 3.9, 4.6, 4.5, 0.24, 0.7, C.stoneDark, { skip: 'k', bottom: true });
        const n = near ? 8 : 4;
        fensterring(arch(0, 5.5, 10, 16.8, n, true), arch(0, 4.7, 10.4, 15.7, n, true), 3.3, C.stoneDark);
        bogen(0, 10.4, 3.14, 4.7, 15.7, C.pane, true);
        if (near) {
          for (const x of [-1.17, 0, 1.17]) F.rect(x, 10.4, 3.46, 0.18, 12, hell);
          fensterring(rund(0, 23.7, 1.2, 12), rund(0, 23.7, 0.95, 12), 3.46, hell);
          for (const x of [-3.9, 3.9]) for (const y of [16, 23]) G.rect(x, y, 3.14, 0.35, 1.2, C.pane);
        }
        F.box(0, 28.7, 3.05, 11, 0.5, 0.6, hell);
        // Die Brüstung vor dem Rautendach und die äußeren Fensterpaare.
        F.box(0, 29.84, 2.79, 11.5, 1.24, 0.68, C.stoneDark);
        F.box(0, 31.08, 2.79, 11.5, 0.24, 0.94, hell);
        if (near) for (let i = -6; i <= 6; i++) F.rect(i * 0.87, 30, 3.27, 0.65, 0.94, C.stone);
        for (const x of [-13.5, 13.5]) {
          const seg = near ? 20 : 10;
          fensterring(rund(x, 9.5, 2.05, seg), rund(x, 9.5, 1.72, seg), 0.3, C.stoneDark);
          F.disc(x, 9.5, 0.2, 1.72, C.pane, { seg });
          F.extrude(arch(x, 1.9, 15.6, 5.55, near ? 8 : 4, true), 0, 0.15, C.pane, { caps: 'f', sides: false });
          if (near) {
            for (let i = 0; i < 10; i++) {
              b.xf([x, 9.5, 0.35], [0, 0, i * TAU / 10], 1, () => F.rect(0, 0.3, 0, 0.13, 1.4, C.stone));
            }
            F.disc(x, 9.5, 0.5, 0.36, hell, { seg: 10 });
            F.rect(x, 15.6, 0.3, 0.15, 4.6, hell);
          }
        }
        for (const s of [-1, 1]) {
          const x = s * 7.5;
          // Rundfenster und Giebel vor den beiden Türmen.
          fensterring(rund(x, 11.6, 1.55, near ? 16 : 8), rund(x, 11.6, 1.16, near ? 16 : 8), 3.3, hell);
          G.disc(x, 11.6, 3.14, 1.16, C.pane, { seg: near ? 16 : 8 });
          for (const y of [7.4, 14.8]) F.box(x, y, 3.05, 4.82, 0.35, 0.55, hell);
          bogen(x, 15.5, 3.14, 1.4, 3.3, C.pane);
          F.extrude([[x - 2.5, 19.1], [x + 2.5, 19.1], [x, 22.1]], 2.95, 3.32, C.stoneDark);
          if (near) F.extrude([[x - 2.1, 19], [x + 2.1, 19], [x, 21.5]], 3.3, 3.53, C.stone);
          for (const y of [23, 26.5]) bogen(x, y, 3.14, 1.1, 2.3, C.pane);
          // Die Heidentürme überragen den First (58): sechs Geschosse, ein steinerner Helm mit Giebeln, oben ein Kranz mit kleiner Spitze (#680).
          const r = 3.35;
          const mz = 0.06;
          const ring = (q) => ngon(8, q, Math.PI / 8, 0, 0, x, mz);
          prism(F, ring(r), 29.9, 51.2, C.stone);
          // Je eine Öffnung in den zum Platz gewandten Flächen des Achtecks.
          const apothem = r * Math.cos(Math.PI / 8);
          const seiten = (fn) => { for (const a of [-Math.PI / 2, -Math.PI / 4, 0, Math.PI / 4, Math.PI / 2]) b.at(x + Math.sin(a) * apothem, 0, mz + Math.cos(a) * apothem, a, fn); };
          for (let i = 0; i < 6; i++) {
            const y = 30 + 3.5 * i;
            if (near || !i) prism(F, ring(r + 0.17), y - (i ? 0.12 : 0.3), y + 0.2, hell);
            seiten(() => bogen(0, y + 0.65, 0.14, 1.15, 2.3, C.pane));
          }
          prism(F, ring(r + 0.22), 51, 51.5, hell, { bottom: true });
          loft(F, [[ring(r - 0.05), 51.4], [ring(1.7), 60.4]], C.stone, { smooth: 2, top: false });
          seiten(() => {
            F.extrude([[-1.28, 51.4], [1.28, 51.4], [0, 55.6]], -1.4, 0.06, C.stone);
            if (near) F.extrude([[-0.42, 52], [0.42, 52], [0, 53.4]], 0.06, 0.21, C.pane, { caps: 'f', sides: false });
          });
          prism(F, ring(1.9), 60.1, 60.9, C.stoneDark, { bottom: true });
          prism(F, ring(2.2), 60.8, 62.3, C.stone, { bottom: true });
          if (near) for (let k = 0; k < 8; k++) {
            const a = (k + 0.5) * TAU / 8;
            pinnacle(b, x + Math.sin(a) * 2.1, mz + Math.cos(a) * 2.1, 61.4, 62.9, 0.42, 1.7, C.stone);
          }
          spire(F, ring(1.25), 62.2, 69, C.stone, { ax: x, az: mz });
        }
      });
    });
    return { w: 75, d: 50, h: 86 };
  });

  // ===========================================================================================================
  // Rom: Kolosseum · Vatikan: Kuppel mit Säulenfront · Italien: Campanile
  // ===========================================================================================================
  const ROM = { trav: 0xe3cfa6, travDark: 0xc4ab82, travLight: 0xf0e2c2, hole: 0x6d5a48, sand: 0xe6d3a6, grass: 0x9cc46c, plaza: 0xd9cdb6, dome: 0x9aa6ad, domeDark: 0x7d8a92, pane: 0x4f5864, brick: 0xb8644a, brickDark: 0x9a5240, white: 0xf3eee3, green: 0x6fa58c, gold: 0xe3bb52, pine: 0x4f8a50 };
  /** Arkade: Bogenöffnungen gleichmäßig auf dem Ring pts (Seiten), Fuß y, Öffnungshöhe h, Breite w (G, dunkel). */
  function arcadeRing(b, pts, y, w, h, col, keep = () => true) {
    const n = pts.length;
    const cx = pts.reduce((v, p) => v + p[0], 0) / n;
    const cz = pts.reduce((v, p) => v + p[1], 0) / n;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const q = pts[(i + 1) % n];
      const mx = (a[0] + q[0]) / 2;
      const mz = (a[1] + q[1]) / 2;
      if (!keep(mx, mz, y)) continue;
      // Normale der Seite, nach außen (weg von der Mitte des Rings)
      let nx = q[1] - a[1];
      let nz = -(q[0] - a[0]);
      if (nx * (mx - cx) + nz * (mz - cz) < 0) {
        nx = -nx;
        nz = -nz;
      }
      b.at(mx, 0, mz, Math.atan2(nx, nz), () => b.G.extrude(arch(0, w, y, h, b.lod ? 4 : 6), 0.06, 0.08, col, { caps: 'f', sides: false }));
    }
  }
  landmark('kolosseum', { places: ['Rom'], slot: 'skyline', far: true, title: 'Kolosseum', strahler: 0 }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = ROM;
    const cz = -50;
    const n = near ? 40 : 24;
    const ell = (rx, rz) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      return [Math.cos(a) * rx, cz + Math.sin(a) * rz];
    });
    const RX = 56;
    const RZ = 46;
    F.box(0, 0, cz - 4, 132, 0.1, 108, C.plaza, { skip: 'b' });
    // Die äußere Mauer ist auf der Nordseite (hinten links) voll erhalten, vorn rechts auf die zweite Arkade abgebrochen
    const intact = (x, z) => ss(-0.2, 0.45, (-(z - cz) / RZ) * 0.8 - (x / RX) * 0.6);
    const top = (x, z) => 22 + 10 * intact(x, z);
    const out = ell(RX, RZ);
    loft(F, [[out, 0], [out, 7.4], [out, 14.6], [out, 22], [out, top]], [C.trav, C.travLight, C.trav, C.travLight], { smooth: 0.9, top: false, g: [0.86, 1.04] });
    // Gesimse zwischen den Geschossen
    for (const y of [7.4, 14.6, 22]) loft(F, [[ell(RX + 0.6, RZ + 0.6), y - 0.45], [ell(RX + 0.6, RZ + 0.6), y + 0.15]], C.travDark, { smooth: 0.9, top: false, bottom: true });
    // Mauerkrone (schräg, wo sie abgebrochen ist) und Innenseite der Außenmauer
    const inner = ell(RX - 3, RZ - 3);
    loft(F, [[inner, top], [inner, 0]], C.travDark, { smooth: 0.9, top: false });
    for (let i = 0; i < n; i++) {
      const a = out[i];
      const q = out[(i + 1) % n];
      const ai = inner[i];
      const qi = inner[(i + 1) % n];
      F.quad([a[0], top(a[0], a[1]), a[1]], [ai[0], top(ai[0], ai[1]), ai[1]], [qi[0], top(qi[0], qi[1]), qi[1]], [q[0], top(q[0], q[1]), q[1]], C.travLight);
    }
    // drei Arkadengeschosse, darüber das Attikageschoss mit kleinen Fenstern (nur, wo die Mauer noch steht)
    for (const [y, h] of [[0.1, 6.1], [8.0, 5.6], [15.2, 5.6]]) arcadeRing(b, out, y, 3.4, h, C.hole);
    arcadeRing(b, out, 25.5, 1.4, 2.2, C.hole, (x, z) => top(x, z) > 30);
    // Zuschauerränge innen (Stufen als Kegelringe), Arena aus Sand mit freigelegten Gängen
    const tiers = [[RX - 3, RZ - 3, 20], [RX - 12, RZ - 12, 13], [RX - 20, RZ - 20, 7], [RX - 26, RZ - 26, 3.4]];
    for (let i = 0; i + 1 < tiers.length; i++) {
      const [ax, az, ay] = tiers[i];
      const [bx2, bz2, by] = tiers[i + 1];
      loft(F, [[ell(ax, az), ay], [ell(bx2, bz2), by]], i % 2 ? C.trav : C.travDark, { smooth: 0.9, top: false });
    }
    loft(F, [[ell(RX - 26, RZ - 26), 3.4], [ell(RX - 26, RZ - 26), 1.2]], C.travDark, { smooth: 0.9, top: false });
    loft(F, [[ell(RX - 26, RZ - 26), 1.2]], C.sand, { top: true });
    if (near) for (let i = -2; i <= 2; i++) F.box(i * 5, 1.2, cz, 1.4, 0.06, 2 * (RZ - 30), C.travDark, { skip: 'b' });
    // Pinien und Rasen vorn
    if (near) for (const [x, z] of [[-58, -4], [-46, -6], [52, -5], [60, -10]]) {
      F.cyl(x, 0, z, 0.35, 0.25, 7, PAL.trunk, { seg: 5, top: false });
      b.organisch(() => F.ball(x, 7.8, z, 3.4, C.pine, { sy: 0.45, ws: 9, hs: 4 }), HECKE);
    }
    return { w: 132, d: 108, h: 33 };
  });

  landmark('petersdom', { places: ['Vatikanstadt'], slot: 'skyline', far: true, title: 'Kuppel', strahler: 0 }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = ROM;
    b.xf([0, 0, 0], [0, 0, 0], 0.7, () => {
      // Platz mit den zwei geschwungenen Säulenarmen (je zwei Reihen), Obelisk in der Mitte
      F.box(0, 0, -80, 150, 0.12, 160, C.plaza, { skip: 'b' });
      const cx = 0;
      const pz = -40;
      const N = near ? 12 : 6;
      for (const s of [-1, 1]) {
        const ang = (i) => (s > 0 ? 0 : Math.PI) - 1.0 + (i / N) * 2.0;
        for (const k of [1, 0.9]) {
          for (let i = 0; i <= N; i++) F.cyl(cx + Math.cos(ang(i)) * 38 * k, 0, pz + Math.sin(ang(i)) * 27 * k, 0.9, 0.8, 10, C.white, { seg: near ? 8 : 5, top: false });
        }
        for (let i = 0; i < N; i++) {
          const x0 = cx + Math.cos(ang(i)) * 36.1;
          const z0 = pz + Math.sin(ang(i)) * 25.6;
          const x1 = cx + Math.cos(ang(i + 1)) * 36.1;
          const z1 = pz + Math.sin(ang(i + 1)) * 25.6;
          const l = Math.hypot(x1 - x0, z1 - z0);
          b.at((x0 + x1) / 2, 10, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), () => F.box(0, 0, 0, 5.4, 2.0, l + 0.35, C.travLight));
        }
      }
      F.box(cx, 0, pz, 2.4, 1.6, 2.4, C.trav);
      spire(F, chamfer(1.6, 1.6, 0, cx, pz), 1.6, 22, C.travLight, { ax: cx, az: pz });
      // Fassade mit Säulen und Attika, dahinter Trommel, Kuppel mit Rippen, Laterne
      const fz = -76;
      F.box(cx, 0, fz - 9, 84, 30, 18, C.trav, { g: [0.86, 1.03] });
      F.box(cx, 30, fz - 9, 86, 2.2, 19, C.travLight);
      F.box(cx, 32.2, fz - 9, 84, 4.6, 18, C.trav);
      b.at(cx, 0, fz, 0, () => {
        for (let i = 0; i < 8; i++) {
          const x = -24 + i * (48 / 7);
          F.cyl(x, 0, 1.2, 1.3, 1.15, 30, C.travLight, { seg: near ? 10 : 6, top: false });
        }
        F.extrude([[-28, 30], [28, 30], [0, 37]], 0, 1.8, C.travLight);
        for (let i = 0; i < 5; i++) G.extrude(arch(-20 + i * 10, 3.4, 4, 8, near ? 6 : 4), 0.02, 0.05, C.pane, { caps: 'f', sides: false });
      });
      const dz = fz - 52;
      // Langhaus und Querschiff zwischen Fassade und Kuppel: darauf steht die Trommel
      F.box(cx, 0, (fz - 18 + dz - 30) / 2, 56, 34, fz - 18 - (dz - 30), C.trav, { g: [0.86, 1.03] });
      F.box(cx, 0, dz, 96, 32, 40, C.trav, { g: [0.86, 1.03] });
      F.box(cx, 32, dz, 97, 1.6, 41, C.travLight);
      F.box(cx, 34, (fz - 18 + dz - 30) / 2, 57, 1.6, fz - 18 - (dz - 30) + 1, C.travLight);
      F.cyl(cx, 30, dz, 23, 23, 16, C.trav, { seg: near ? 28 : 14, top: false, g: [0.9, 1.04] });
      if (near) {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          F.box(cx + Math.sin(a) * 23.6, 30, dz + Math.cos(a) * 23.6, 2.2, 16, 2.2, C.travLight);
        }
      }
      F.cyl(cx, 46, dz, 24, 24, 2, C.travLight, { seg: near ? 28 : 14, bottom: true });
      F.kuppel(cx, 48, dz, [[23, 0], [22.6, 6], [20.5, 14], [16.5, 22], [10.5, 28.5], [5, 31.5]], C.dome, { seg: near ? 28 : 14, g: [0.92, 1.1] });
      if (near) for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const rib = [[23, 0], [22.6, 6], [20.5, 14], [16.5, 22], [10.5, 28.5], [5, 31.5]];
        for (let k = 0; k + 1 < rib.length; k++) {
          const [r0, y0] = rib[k];
          const [r1, y1] = rib[k + 1];
          F.rod([cx + Math.sin(a) * (r0 + 0.25), 48 + y0, dz + Math.cos(a) * (r0 + 0.25)], [cx + Math.sin(a) * (r1 + 0.25), 48 + y1, dz + Math.cos(a) * (r1 + 0.25)], 0.35, C.travLight, { seg: 4 });
        }
      }
      F.cyl(cx, 79.5, dz, 4.2, 4.2, 7, C.travLight, { seg: near ? 12 : 8, top: false });
      F.kuppel(cx, 86.5, dz, [[4.6, 0], [3.6, 2.2], [1.2, 4.6], [0.4, 6.4]], C.dome, { seg: near ? 12 : 8, bottom: true });
      F.ball(cx, 93.2, dz, 0.9, C.gold, { ws: 8, hs: 4 });
      // seitliche kleine Kuppeln
      for (const s of [-1, 1]) {
        F.cyl(cx + s * 34, 33.6, dz + 12, 6, 6, 5, C.trav, { seg: 10, top: false });
        F.kuppel(cx + s * 34, 38.6, dz + 12, [[6.4, 0], [5.4, 3], [2.4, 6], [0.4, 7.4]], C.dome, { seg: 10 });
      }
    });
    return { w: 105, d: 112, h: 66 };
  });

  // ===========================================================================================================
  // Amerika: New York, San Francisco, Los Angeles, Chicago, Miami/Key West, Texas
  // ===========================================================================================================
  const USA = { lime: 0xdcd4c2, limeDark: 0xc4bba7, steel: 0xc9cfd6, steelDark: 0x9aa3ad, glass: 0x8fb4cf, glassDark: 0x5f7f99, band: 0x56687a, copper: 0x7fb8a4, copperDark: 0x5f9a86, granite: 0xcbbfa9, lawn: 0x8fbf63, water: 0x6fb2cf, orange: 0xcf4f36, orangeDark: 0xa83f2c, hill: 0xc9b47a, scrub: 0x869a58, strand: 0xd8c9a0, gold: 0xe9c25a, black: 0x3d4148, feuer: 0xe8402f, lampe: 0xffd79a };

  /** Hochhaus aus Stufen: steps = [[w, d, bis y], …] um (x, z), Fensterbänder (G) alle step Meter. */
  function setbacks(b, x, z, steps, col, band, o = {}) {
    let y = o.y0 ?? 0;
    for (const [w, d, y1] of steps) {
      const pts = chamfer(w, d, o.c ?? 0, x, z);
      prism(b.F, pts, y, y1, col, { g: [0.88, 1.04] });
      if (o.slots) slots(b, pts, y + 1.5, y1 - 1.5, b.lod ? 6 : 3, b.lod ? 2 : 1.1, band, { margin: 1.6, min: 6 });
      else bands(b, pts, y + 2, y1 - 1, b.lod ? 8 : 4, b.lod ? 2.4 : 1.5, band);
      y = y1;
    }
    return y;
  }

  /** Freiheitsstatue als freundliche Spielzeugfigur (Höhe h, Fuß bei y): Gewand, erhobene Fackel, Tafel, Strahlenkrone. */
  function libertyFigure(b, x, y, z, h) {
    const { F, L } = b;
    const k = h / 10;
    const C = USA;
    const seg = b.lod ? 7 : 12;
    b.xf([x, y, z], [0, 0, 0], k, () => {
      F.lathe(0, 0, 0, [[1.9, 0], [1.75, 1.0], [1.45, 3.6], [1.2, 5.6], [1.05, 6.6], [0.75, 7.1], [0.5, 7.25]], C.copper, { seg, g: [0.86, 1.06] });
      F.ball(0, 7.75, 0.05, 0.6, C.copper, { ws: seg, hs: 6 });
      // Strahlenkrone: sieben Zacken nach oben und zur Seite
      F.lathe(0, 8.05, 0, [[0.62, 0], [0.66, 0.22], [0.6, 0.3]], C.copperDark, { seg, top: false });
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + ((i - 3) / 6) * 2.1;
        F.rod([Math.cos(a) * 0.55, 8.25, Math.sin(-a) * 0.0 + 0.1], [Math.cos(a) * 1.35, 8.25 + Math.sin(-a) * 0.5 + 0.55, 0.1 + Math.abs(Math.cos(a)) * 0.1], 0.08, C.copper, { seg: 4, r1: 0.02 });
      }
      // erhobener rechter Arm mit Fackel, linker Arm hält die Tafel vor der Brust
      F.rod([0.85, 6.6, 0], [1.15, 9.6, 0.1], 0.32, C.copper, { seg: 6, r1: 0.26 });
      F.lathe(1.15, 9.58, 0.1, [[0.27, 0], [0.42, 0.57], [0.46, 0.77]], C.copperDark, { seg: 8 });
      if (L) L.ball(1.17, 10.55, 0.1, 0.32, 0xffcf5a, { ws: 6, hs: 4, sy: 1.4 });
      else F.ball(1.17, 10.55, 0.1, 0.32, C.gold, { ws: 6, hs: 4, sy: 1.4 });
      F.rod([-0.9, 6.4, 0], [-0.75, 5.2, 0.9], 0.28, C.copper, { seg: 6 });
      b.xf([-0.65, 5.0, 0.95], [0.2, 0, 0.35], 1, () => F.box(0, 0, 0, 0.7, 1.5, 0.22, C.copperDark));
    });
  }

  landmark('nycSkyline', { places: ['New York City'], slot: 'skyline', far: true, title: 'Skyline mit Freiheitsstatue' }, (b) => {
    const { F, G, W } = b;
    const near = !b.lod;
    const C = USA;
    // Hafen vorn, Insel mit Sternfort, Sockel und Statue; dahinter die Türme von Manhattan auf einem Kai
    W.poolRect(0, 0.12, -45, 300, 90, C.water, { rings: 0.06 });
    F.box(0, 0, -150, 300, 1.2, 120, C.granite, { g: [0.85, 1] });
    const ix = -90;
    const iz = -38;
    // Nur die Böschung ist glatt. Auf dem Plateau bleiben die Grashalme.
    const seg = near ? 24 : 12;
    b.organisch(() => F.lathe(ix, 0, iz, [[22, 0], [21, 1.4], [19, 1.8]], C.lawn, { seg, top: false }), HANG);
    F.lathe(ix, 0, iz, [[19, 1.8]], C.lawn, { seg });
    const star = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      const r = i % 2 ? 9.5 : 13;
      star.push([ix + Math.cos(a) * r, iz + Math.sin(a) * r]);
    }
    b.licht = 1.6; // die Statue steht nachts im Flutlicht (nps.gov, „New LED Lighting System“, 2015)
    prism(F, star, 1.6, 5.0, C.granite, { g: [0.85, 1] });
    prism(F, chamfer(10, 10, 1.2, ix, iz), 5.0, 9.5, C.granite);
    prism(F, chamfer(8.4, 8.4, 0.8, ix, iz), 9.5, 24, mix(C.granite, 0xffffff, 0.1), { g: [0.9, 1.04] });
    prism(F, chamfer(9.2, 9.2, 0.8, ix, iz), 24, 25.4, C.granite);
    if (near) for (let k = 0; k < 4; k++) b.at(ix, 0, iz, (k * Math.PI) / 2, () => G.rect(0, 13, 4.22, 2.4, 6, mix(C.granite, 0x000000, 0.2)));
    b.licht = 25.4; // (die Figur hat eigene Strahler, sonst wäre sie oben halb so hell wie der Sockel)
    libertyFigure(b, ix, 25.4, iz, 32);
    b.licht = null;
    // Manhattan: Turm mit Stufen und Mast, Turm mit Bogenkrone, schlanker Glasturm, dazu Füller
    setbacks(b, 0, -140, [[34, 26, 30], [28, 20, 95], [22, 16, 150], [14, 14, 178]], C.lime, C.band, { slots: true, y0: 1.2 });
    F.cyl(0, 178, -140, 4, 3.2, 14, C.lime, { seg: 10 });
    F.cyl(0, 192, -140, 1.2, 0.3, 22, C.steel, { seg: 6 });
    const cx2 = 50;
    const cz2 = -128;
    setbacks(b, cx2, cz2, [[22, 22, 20], [17, 17, 128]], C.steelDark, C.band, { slots: true, y0: 1.2 });
    // Bogenkrone: sieben Stufen aus Bögen, silbern, mit dreieckigen Fenstern
    for (let i = 0; i < 6; i++) {
      const w = 15 - i * 2.2;
      const y0 = 128 + i * 4.2;
      F.box(cx2, y0, cz2, w, 4.2, w, C.steel, { g: [0.95, 1.08] });
      for (let k = 0; k < 4; k++) {
        b.at(cx2, 0, cz2, (k * Math.PI) / 2, () => {
          F.extrude(arch(0, w, y0 + 4.2 - w / 2, w / 2 + 1.4, near ? 8 : 5).map(([px, py]) => [px, Math.max(py, y0 + 4.2)]), w / 2 - 0.3, w / 2, C.steel);
          if (near) for (let j = -1; j <= 1; j++) G.tri([j * w * 0.28 - 0.5, y0 + 4.4, w / 2 + 0.02], [j * w * 0.28 + 0.5, y0 + 4.4, w / 2 + 0.02], [j * w * 0.28, y0 + 5.6, w / 2 + 0.02], C.glassDark, { licht: true });
        });
      }
    }
    F.cyl(cx2, 153, cz2, 1.0, 0.1, 26, C.steel, { seg: 6 });
    // schlanker Glasturm mit abgeschrägten Kanten und Spitze
    const cx3 = -40;
    const cz3 = -150;
    const ring = (s, a) => ngon(4, s, a, 0, 0, cx3, cz3);
    const glas = [[ring(20, 0), 1.2], [ring(20, 0), 40], [ring(15, Math.PI / 4), 140], [ring(10, 0), 210]];
    loft(F, glas, C.glass, { smooth: 0.9, g: [0.85, 1.1] });
    bands(b, ring(20, 0), 6, 38, near ? 4 : 8, near ? 1.5 : 2.4, C.glassDark);
    bands(b, (y) => querschnitt(glas, y), 46, 208, near ? 4 : 8, near ? 1.5 : 2.4, C.glassDark, { e: near ? 0.1 : 0.12 });
    F.cyl(cx3, 210, cz3, 1.4, 0.3, 50, C.steel, { seg: 6 });
    // Füller in zwei Reihen
    const fill = [[-110, -118, 18, 16, 70], [-70, -112, 16, 18, 95], [-15, -110, 18, 14, 60], [25, -100, 14, 14, 85], [85, -112, 20, 16, 110], [118, -120, 16, 16, 75],
      [-125, -165, 20, 18, 120], [-85, -170, 18, 18, 140], [20, -175, 16, 16, 115], [80, -165, 22, 18, 150], [125, -168, 18, 18, 100], [-5, -185, 18, 16, 90]];
    fill.forEach(([x, z, w, d, h], i) => setbacks(b, x, z, [[w, d, h]], [C.lime, C.steel, C.glass, C.limeDark][i % 4], [C.band, C.steelDark, C.glassDark, C.band][i % 4], { y0: 1.2 }));
    return { w: 300, d: 210, h: 260 };
  });

  /** Kabelkurve: Punkte von (x0, y0) nach (x1, y1) mit Durchhang sag in der Mitte, bei z. */
  function cable(b, x0, y0, x1, y1, sag, z, r, col, n) {
    let prev = null;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z];
      if (prev) b.F.rod(prev, p, r, col, { seg: 5 });
      pts.push(p);
      prev = p;
    }
    return pts;
  }
  // Nachts leuchten Strahler auf Höhe der Gehwege die Pylone an, oben schwächer als unten, die Fahrbahn hat 128 Masten mit
  // warmem Licht, und auf jeder Spitze steht ein rotes Feuer (goldengate.org, „Color & Art Deco Styling“, 23.12.2026)
  landmark('goldenGate', { places: ['San Francisco'], slot: 'skyline', far: true, title: 'Rote Hängebrücke' }, function* (b) {
    const { F, G, W, L } = b;
    const near = !b.lod;
    const C = USA;
    const zc = -70;
    const half = 205;
    const tx = 125;
    const deck = 24;
    const top = 82;
    // Meerenge mit Hügeln an beiden Enden
    W.poolRect(0, 0.12, zc, 2 * half - 40, 120, C.water, { rings: 0.05 });
    // Hügel als Rücken quer zur Bucht, die zu allen Rändern hin auslaufen (keine offenen Schnittkanten)
    const hf = (x, z) => 0.05 + 46 * ss(160, 240, Math.abs(x)) * (1 - ss(222, 260, Math.abs(x))) * ss(0, 45, -z) * ss(0, 45, 140 + z) * (0.7 + 0.45 * rausch(x / 34, z / 34));
    const cf = (x, z, y) => {
      const n = rausch(x / 22, z / 22) - 0.5;
      return y < 2.5 + 2 * n ? C.strand : n + 0.4 * (rausch(x / 8, z / 8) - 0.5) > 0.04 ? C.scrub : C.hill;
    };
    for (const s of [-1, 1]) {
      const xs = s < 0 ? linien([-260, -160, 8]) : linien([160, 260, 8]);
      const netz = yield* gelaende(b, xs, linien([0, -140, 8]), hf, cf, (x, z) => 0.95 + 0.13 * rausch(x / 18, z / 18 + 4));
      yield;
      yield* bewalde(b, netz, [xs[0], xs[xs.length - 1], -139, -1], 5.4, C.scrub, { nadel: 0.1 });
      yield;
    }
    // Fahrbahn mit Fachwerkträger an den Seiten
    F.box(0, deck, zc, 2 * half, 1.6, 15, C.orangeDark, { g: [0.85, 1] });
    for (const s of [-1, 1]) F.box(0, deck + 1.6, zc + s * 7.3, 2 * half, 1.4, 0.5, C.orange);
    if (near) for (const s of [-1, 1]) F.box(0, deck - 2.4, zc + s * 7.53, 2 * half, 2.4, 0.08, mix(C.orangeDark, 0x000000, 0.25));
    F.box(0, deck - 2.4, zc, 2 * half, 2.4, 13.5, C.orangeDark);
    // Pylone: zwei Beine mit Stufen, Querriegel, Sockel im Wasser
    b.licht = deck;
    for (const sx of [-1, 1]) {
      const x = sx * tx;
      F.box(x, 0, zc, 18, 6, 30, C.granite, { g: [0.85, 1] });
      for (const s of [-1, 1]) {
        const z = zc + s * 8.5;
        prism(F, chamfer(6, 7, 0.6, x, z), 6, 40, C.orange, { g: [0.85, 1.02] });
        prism(F, chamfer(5.2, 6.2, 0.6, x, z), 40, 64, C.orange, { g: [0.95, 1.04] });
        prism(F, chamfer(4.4, 5.4, 0.5, x, z), 64, top, C.orange, { g: [1, 1.06] });
        if (near) for (const [yy, tief] of [[20, 3.5], [50, 3.1], [72, 2.7]]) b.at(x, 0, z, Math.PI / 2 * (s > 0 ? 0 : 2), () => G.rect(0, yy, tief + 0.02, 1.4, 6, C.orangeDark));
      }
      for (const [y0, h] of [[deck + 2, 3], [44, 3], [62, 2.6], [top - 3, 3]]) F.box(x, y0, zc, 4.4, h, 13, C.orange);
      L.ball(x, top + 0.6, zc, 0.8, C.feuer, { ws: 6, hs: 4 });
    }
    b.licht = null;
    for (let i = 0; i < 26; i++) for (const s of [-1, 1]) {
      const [x, z] = [(i - 12.5) * 15.4, zc + s * 6.6];
      if (near) F.rod([x, deck + 1.6, z], [x, deck + 6.6, z], 0.1, C.orangeDark, { seg: 3 });
      L.ball(x, deck + 6.6, z, 0.5, C.lampe, { ws: 4, hs: 2, flat: true });
    }
    // Tragseile: von den Ankern auf die Pylone und in der Mitte durchhängend, Hänger zur Fahrbahn
    for (const s of [-1, 1]) {
      const z = zc + s * 8.0;
      const n = near ? 24 : 10;
      const mid = cable(b, -tx, top, tx, top, top - deck - 4, z, 0.7, C.orange, n);
      cable(b, -half, deck + 2, -tx, top, -6, z, 0.7, C.orange, near ? 8 : 4);
      cable(b, tx, top, half, deck + 2, -6, z, 0.7, C.orange, near ? 8 : 4);
      if (near) for (const p of mid.slice(1, -1)) F.rod([p[0], deck + 3, z], [p[0], p[1], z], 0.12, C.orangeDark, { seg: 3 });
    }
    return { w: 520, d: 140, h: top + 2 };
  });

  // Buchstaben aus einem Stück (Umriss in Einheiten: Höhe 7, Strich 1,4), damit sich nichts überlagert
  const LETTERS = {
    S: [[0, 0], [5, 0], [5, 4.2], [1.4, 4.2], [1.4, 5.6], [5, 5.6], [5, 7], [0, 7], [0, 2.8], [3.6, 2.8], [3.6, 1.4], [0, 1.4]],
    K: [[0, 0], [1.4, 0], [1.4, 2.6], [2.2, 3.4], [3.6, 0], [5.1, 0], [3.1, 4.4], [5, 7], [3.4, 7], [1.4, 4.4], [1.4, 7], [0, 7]],
    Y: [[1.8, 0], [3.2, 0], [3.2, 3.2], [5.2, 7], [3.6, 7], [2.5, 4.6], [1.4, 7], [-0.2, 7], [1.8, 3.2]],
    L: [[0, 0], [5, 0], [5, 1.4], [1.4, 1.4], [1.4, 7], [0, 7]],
    I: [[0, 0], [1.6, 0], [1.6, 7], [0, 7]],
    N: [[0, 0], [1.4, 0], [1.4, 4.6], [3.6, 0], [5, 0], [5, 7], [3.6, 7], [3.6, 2.4], [1.4, 7], [0, 7]],
    E: [[0, 0], [5, 0], [5, 1.4], [1.4, 1.4], [1.4, 2.8], [4, 2.8], [4, 4.2], [1.4, 4.2], [1.4, 5.6], [5, 5.6], [5, 7], [0, 7]],
  };
  /** Liegt der Punkt (x, y) im Vieleck? */
  const imVieleck = (ecken, x, y) => ecken.reduce((drin, [x0, y0], i) => {
    const [x1, y1] = ecken[(i + 1) % ecken.length];
    return (y0 > y) !== (y1 > y) && x < x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) ? !drin : drin;
  }, false);
  /** Palme: leicht gebogener Stamm, Wedel als flache, hängende Blätter, ein paar Nüsse. */
  function palm(b, x, y, z, h, lean = 0.3, ry = 0) {
    const { F } = b;
    const near = !b.lod;
    b.at(x, y, z, ry, () => {
      const pts = [[0, 0], [lean * 0.35, h * 0.5], [lean, h]];
      for (let i = 0; i + 1 < pts.length; i++) F.rod([pts[i][0], pts[i][1], 0], [pts[i + 1][0], pts[i + 1][1], 0], 0.28 - i * 0.06, 0xa08362, { seg: 6, r1: 0.22 - i * 0.05 });
      const n = near ? 8 : 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.3;
        b.xf([lean, h, 0], [0, a, 0], 1, () => b.xf([0, 0, 0], [-0.35 - (i % 2) * 0.25, 0, 0], 1, () => b.organisch(() => {
          F.quad([-0.05, 0, 0], [0.05, 0, 0], [0.55, -0.35, 2.0], [-0.55, -0.35, 2.0], 0x5f9a4a, { flat: false });
          F.quad([-0.55, -0.35, 2.0], [0.55, -0.35, 2.0], [0.05, 0, 0], [-0.05, 0, 0], 0x4f8a3e);
          F.quad([-0.55, -0.35, 2.0], [0.55, -0.35, 2.0], [0.12, -1.2, 3.4], [-0.12, -1.2, 3.4], 0x5f9a4a);
          F.quad([0.12, -1.2, 3.4], [0.55, -0.35, 2.0], [-0.55, -0.35, 2.0], [-0.12, -1.2, 3.4], 0x4f8a3e);
        }, NADEL)));
      }
      if (near) for (let i = 0; i < 3; i++) F.ball(lean + Math.cos(i * 2.1) * 0.3, h - 0.35, Math.sin(i * 2.1) * 0.3, 0.2, 0x7a5a3a, { ws: 6, hs: 3 });
    });
  }
  landmark('skylineLetters', { places: ['Los Angeles'], slot: 'skyline', far: true, title: 'Hügel mit Buchstaben' }, function* (b) {
    const { F } = b;
    const near = !b.lod;
    const C = USA;
    const hf = (x, z) => 0.05 + (82 * Math.exp(-((x / 125) ** 2) - (((z + 135) / 78) ** 2)) + 26 * Math.exp(-(((x + 95) / 60) ** 2) - (((z + 120) / 50) ** 2)) * ss(-170, -20, -x)) * ss(0, 40, -z) * ss(0, 50, 230 + z) * (1 - ss(165, 200, Math.abs(x)));
    // trockenes Gras, in den Mulden dichter Buschwald, am Weg der Buchstaben frei
    const frei = (x, z) => Math.abs(z + 72) < 13 && Math.abs(x) < 74;
    const cf = (x, z, y) => (y > 1.5 && !frei(x, z) && rausch(x / 30 + 6, z / 30) * 0.65 + rausch(x / 11, z / 11 + 3) * 0.35 > 0.61 ? C.scrub : C.hill);
    const netz = yield* gelaende(b, linien([-200, 200, 10]), linien([0, -230, 10]), (x, z) => hf(x, z) * (1 + 0.14 * (rausch(x / 24, z / 24) - 0.5) * ss(14, 40, Math.abs(z + 72))), cf, (x, z) => 0.94 + 0.14 * rausch(x / 22, z / 22 + 4));
    yield;
    yield* bewalde(b, netz, [-196, 196, -205, -2], 6.4, C.scrub, { nadel: 0 });
    yield;
    // SKYLINE am Hang, jeder Buchstabe 12 m hoch, auf Stelzen
    const word = 'SKYLINE';
    const u = 12 / 7;
    const widths = [...word].map((c) => Math.max(...LETTERS[c].map((p) => p[0])) - Math.min(...LETTERS[c].map((p) => p[0])));
    const total = widths.reduce((a, w) => a + w * u, 0) + (word.length - 1) * 2.6;
    let x = -total / 2;
    const zl = -72;
    [...word].forEach((c, i) => {
      const w = widths[i] * u;
      const xm = x + w / 2;
      const yb = Math.max(netz.hoehe(x, zl), netz.hoehe(x + w, zl), netz.hoehe(xm, zl - 3)) + 0.6;
      const minX = Math.min(...LETTERS[c].map((p) => p[0]));
      b.at(x, yb, zl, 0, () => F.extrude(LETTERS[c].map(([px, py]) => [(px - minX) * u, py * u]), -0.7, 0, 0xf6f4ee, { crease: 0.3 }));
      // Jede Stelze stützt den Buchstaben dort, wo er Fläche hat. In halber Höhe endete sie bei Y, L und K daneben in der Luft (Code-Audit 11)
      for (const fx of [0.2, 0.8]) {
        const hoch = [6, 10.5, 1].find((y) => [-0.1, 0.1].every((d) => imVieleck(LETTERS[c], minX + (w * fx) / u + d, y / u)));
        F.rod([x + w * fx, netz.hoehe(x + w * fx, zl - 2.4) - 0.5, zl - 2.4], [x + w * fx, yb + hoch, zl - 0.7], 0.22, 0x9aa1a8, { seg: 4 });
      }
      F.rod([x + w * 0.2, yb + 0.4, zl - 0.75], [x + w * 0.8, yb + 0.4, zl - 0.75], 0.16, 0x9aa1a8, { seg: 4 });
      x += w + 2.6;
    });
    if (near) for (let i = 0; i < 7; i++) palm(b, -66 + i * 22, netz.hoehe(-66 + i * 22, -8 - (i % 2) * 5), -8 - (i % 2) * 5, 13 + (i % 3) * 2, 0.4 + (i % 2) * 0.3, i * 0.9);
    return { w: 400, d: 230, h: 94, mitte: 72 };
  });

  landmark('chicagoSkyline', { places: ['Chicago'], slot: 'skyline', far: true, title: 'Skyline' }, (b) => {
    const { F, W } = b;
    const near = !b.lod;
    const C = USA;
    W.poolRect(0, 0.12, -22, 260, 44, C.water, { rings: 0.05 });
    F.box(0, 0, -105, 260, 1.0, 122, C.granite, { g: [0.85, 1] });
    // Bündelturm: neun schwarze Röhren, die unterschiedlich hoch enden, zwei Antennen
    const bx = 0;
    const bz = -110;
    const tube = 9;
    const hs = [[150, 200, 150], [200, 260, 200], [110, 200, 150]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = bx + (i - 1) * tube;
      const z = bz + (j - 1) * tube;
      prism(F, chamfer(tube, tube, 0, x, z), 1, hs[i][j], C.black, { g: [0.85, 1.12] });
      bands(b, chamfer(tube, tube, 0, x, z), 4, hs[i][j] - 3, near ? 4 : 8, near ? 1.2 : 2.2, 0x5f6670);
    }
    for (const s of [-1, 1]) F.cyl(bx + s * 4, 260, bz, 0.9, 0.25, 30, 0xe9e9e9, { seg: 6 });
    // spitz zulaufender schwarzer Turm mit X-Streben, runde Maistürme, weißer Pfeiler, Füller
    const hx = 70;
    const hz = -95;
    loft(F, [[chamfer(26, 20, 0, hx, hz), 1], [chamfer(16, 12, 0, hx, hz), 215]], C.black, { smooth: 0.9, g: [0.85, 1.12] });
    // Fensterreihen, und unter dem Dach der Lichtkranz des 99. Stocks (buildings.com, „Crown of dynamic LED lighting“)
    const schlank = (y) => chamfer(26 - (10 * (y - 1)) / 214, 20 - (8 * (y - 1)) / 214, 0, hx, hz);
    bands(b, schlank, 5, 200, near ? 4 : 8, near ? 1.4 : 2.4, 0x5f6670, { e: 0.12 });
    bands(b, schlank, 205, 210, 8, 4, 0xe9e9e9, { e: 0.12, licht: true });
    if (near) for (let k = 0; k < 5; k++) {
      const y0 = 1 + k * 42.8;
      const y1 = y0 + 42.8;
      const w0 = 26 - (10 * (y0 - 1)) / 214;
      const w1 = 26 - (10 * (y1 - 1)) / 214;
      const d0 = 20 - (8 * (y0 - 1)) / 214;
      F.rod([hx - w0 / 2, y0, hz + d0 / 2 + 0.3], [hx + w1 / 2, y1, hz + d0 / 2 + 0.3 - 0.8], 0.45, 0x8a9099, { seg: 4 });
      F.rod([hx + w0 / 2, y0, hz + d0 / 2 + 0.3], [hx - w1 / 2, y1, hz + d0 / 2 + 0.3 - 0.8], 0.45, 0x8a9099, { seg: 4 });
    }
    for (const s of [-1, 1]) F.cyl(hx + s * 4, 215, hz, 0.7, 0.2, 28, 0xe9e9e9, { seg: 6 });
    for (const x of [-72, -56]) {
      const n = near ? 16 : 10;
      F.cyl(x, 1, -60, 7, 7, 60, 0xe9e6de, { seg: n, g: [0.88, 1.04] });
      bands(b, ngon(n, 7, Math.PI / 2, 0, 0, x, -60), 4.6, 60, near ? 3 : 6, near ? 2 : 3.6, 0x6b7480); // zwischen den Balkonringen
      if (near) for (let y = 4; y < 60; y += 3) F.cyl(x, y, -60, 7.6, 7.6, 0.4, 0xf4f1ea, { seg: n, bottom: true });
    }
    setbacks(b, -30, -140, [[24, 24, 230]], 0xf2f0ea, 0xb9bfc7, { slots: true, y0: 1 });
    const fill = [[-110, -100, 18, 16, 90], [-95, -150, 22, 18, 140], [-50, -100, 16, 16, 70], [30, -150, 20, 18, 160], [100, -140, 22, 18, 120], [115, -95, 16, 16, 80], [35, -82, 16, 14, 60]];
    fill.forEach(([x, z, w, d, h], i) => setbacks(b, x, z, [[w, d, h]], [C.lime, C.glass, C.steelDark, 0xb7a58f][i % 4], [C.band, C.glassDark, 0x5f6670, 0x6b5a4a][i % 4], { y0: 1 }));
    return { w: 260, d: 170, h: 290 };
  });

  const MIA = { mint: 0xa8e0cf, pink: 0xf6b8c4, lemon: 0xf6e3a0, lilac: 0xcdb8e6, white: 0xfbf8f1, aqua: 0x66c1c9, sand: 0xf0dfb4, pane: 0x5c8aa3, red: 0xd2453a, black: 0x3d4148, yellow: 0xf2c94a };
  /** Art-déco-Hotel: Front w breit, n Geschosse, runde Ecke rechts, Augenbrauen über den Fenstern, Mittelfinne. */
  function decoHotel(b, x, w, n, col, trim) {
    const { F, G } = b;
    const near = !b.lod;
    const d = 12;
    const h = 1.2 + n * 3.4;
    b.at(x, 0, 0, 0, () => {
      F.rbox(0, 0, -d / 2, w, h, d, 2.2, col, { prof: [[0, 0], [0, h]], seg: 4, g: [0.88, 1.04] });
      F.box(0, h, -d / 2, w - 0.6, 0.6, d - 0.6, trim);
      for (let r = 0; r < n; r++) {
        const y = 1.6 + r * 3.4;
        const m = Math.max(2, Math.floor((w - 4) / 2.6));
        for (let i = 0; i < m; i++) {
          const wx = -w / 2 + 2 + ((w - 4) / m) * (i + 0.5);
          G.rect(wx, y, 0.03, 1.5, 1.7, MIA.pane, { licht: b.brennt(wx, y) });
          if (near) F.box(wx, y + 1.85, 0.25, 1.9, 0.12, 0.5, trim);
        }
      }
      // Mittelfinne über das Dach hinaus, quergestreift
      F.box(0, 1.2, 0.35, 1.6, h + 4.5, 0.7, trim);
      if (near) for (let i = 0; i < 5; i++) G.rect(0, h + 0.3 + i * 0.85, 0.71, 1.62, 0.32, i % 2 ? MIA.aqua : col);
      // Eingang mit Vordach
      G.rect(-w / 4, 0.12, 0.03, 2.2, 2.4, MIA.pane);
      F.box(-w / 4, 2.7, 0.9, 3.6, 0.22, 1.8, trim);
    });
  }
  landmark('miamiDeco', { places: ['Miami'], slot: 'square', title: 'Art-déco-Hotels' }, (b) => {
    const { F } = b;
    const near = !b.lod;
    const C = MIA;
    F.box(0, 0, -2.4, 52, 0.12, 4.8, C.sand, { skip: 'b' });
    b.at(0, 0, -5, 0, () => {
      decoHotel(b, -17, 16, 3, C.mint, C.white);
      decoHotel(b, 0, 16, 4, C.pink, C.white);
      decoHotel(b, 17, 16, 3, C.lemon, C.white);
    });
    for (const [x, z, h] of [[-24, -1.6, 12], [-9, -2.2, 14], [8.5, -1.4, 13], [24, -2.4, 11.5]]) palm(b, x, 0.12, z, h, 0.5, x * 0.3);
    // Boje am Südzipfel: dicker Betonkegel, rot-schwarz-gelb geringelt (ohne Schrift)
    if (near) F.lathe(-20, 0.12, -3.6, [[1.3, 0], [1.25, 1.2], [1.1, 2.4], [0.8, 3.0], [0.3, 3.3]], [C.red, C.black, C.yellow, C.red], { seg: 12 });
    return { w: 52, d: 17, h: 22 };
  });

  const TEX = { steel: 0xd9dde2, steelDark: 0x9aa1a8, red: 0xb3463a, barn: 0xb5443a, white: 0xf4f1ea, field: 0xd6c48a, grass: 0xa9b86e, wood: 0x8a6448, cactus: 0x5f9a5a, hay: 0xe6c768, blue: 0x3f6fa8 };
  /** Windrad einer Farmpumpe: viele schmale Blätter auf einem Ring (Nabe im Ursprung, Ebene z = 0). */
  function pumpWheel(b) {
    const { F } = b;
    const n = b.lod ? 10 : 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      b.xf([0, 0, 0], [0, 0, a], 1, () => b.xf([0, 1.7, 0], [0, 0.45, 0], 1, () => F.box(0, 0, 0, 0.55, 1.5, 0.05, TEX.steel)));
    }
    b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 2.5, 0.06, TEX.steelDark, { seg: 18, tube: 3 }));
    F.ball(0, 0, 0, 0.3, TEX.steelDark, { ws: 6, hs: 3 });
  }
  landmark('texasFarm', {
    places: ['Branham', 'Fort Worth', 'Fredericksburg (Texas)', 'Volente (Texas)'], slot: 'skyline', title: 'Wasserturm und Windpumpe',
    spins: [{ at: [14, 13.4, -18 + 1.2], speed: 1.6, make: (b) => pumpWheel(b) }],
  }, (b) => {
    const { F, G } = b;
    const near = !b.lod;
    const C = TEX;
    F.box(0, 0, -20, 64, 0.08, 40, C.grass, { skip: 'b' });
    // Wasserturm: Kugeltank auf sechs Beinen mit Laufgang
    const wx = -12;
    const wz = -22;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      F.rod([wx + Math.cos(a) * 6.5, 0, wz + Math.sin(a) * 6.5], [wx + Math.cos(a) * 4.8, 22, wz + Math.sin(a) * 4.8], 0.35, C.steelDark, { seg: 5 });
    }
    if (near) for (const y of [8, 15]) {
      const r = 6.5 - (1.7 * y) / 22;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const a2 = ((i + 1) / 6) * TAU;
        F.rod([wx + Math.cos(a) * r, y, wz + Math.sin(a) * r], [wx + Math.cos(a2) * r, y, wz + Math.sin(a2) * r], 0.14, C.steelDark, { seg: 3 });
      }
    }
    F.cyl(wx, 0, wz, 0.6, 0.6, 22, C.steelDark, { seg: 6, top: false });
    F.lathe(wx, 21.5, wz, [[0.6, 0], [4.6, 0.6], [6.8, 2.8], [7.2, 5.2], [6.8, 7.4], [4.2, 9.6], [0.4, 10.6]], C.steel, { seg: near ? 20 : 12, g: [0.86, 1.06] });
    F.torus(wx, 26.7, wz, 7.35, 0.18, C.steelDark, { seg: near ? 20 : 12, tube: 3 });
    G.lathe(wx, 25.05, wz, [[6.9, 0], [6.99, 0.05], [7.23, 1.45]], C.blue, { seg: near ? 20 : 12, top: false }); // (folgt dem Tank, sonst steht das Band unten ab)
    b.L.ball(wx, 32.3, wz, 0.5, USA.feuer, { ws: 6, hs: 3 }); // Warnlicht
    // Windpumpe: Gittermast mit Plattform und Windfahne, das Rad dreht sich
    const px = 14;
    const pz = -18;
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) F.rod([px + sx * 2.4, 0, pz + sz * 2.4], [px + sx * 0.5, 12.6, pz + sz * 0.5], 0.13, C.steelDark, { seg: 4 });
    if (near) for (const y of [3, 6.5, 10]) legFrameAt(b, px, pz, y, 2.4 - (1.9 * y) / 12.6, 0.07, C.steelDark);
    F.box(px, 12.6, pz, 1.8, 0.2, 1.8, C.wood);
    F.rod([px, 13.4, pz + 1.0], [px, 13.4, pz - 3.6], 0.12, C.steelDark, { seg: 4 });
    b.xf([px, 13.4, pz - 3.6], [0, 0, 0], 1, () => F.box(0, -0.9, 0, 0.06, 1.8, 2.4, C.red));
    F.rod([px, 13.4, pz], [px, 0.2, pz], 0.06, C.steelDark, { seg: 3 });
    // rote Scheune, Zaun, Heuballen, zwei Kakteen
    F.box(-2, 0, -36, 12, 6, 8, C.barn, { g: [0.85, 1.03] });
    b.gable(-2, 6, -36, 12, 8, 3.4, mix(C.barn, 0x000000, 0.25), { axis: 'z', oe: 0.3, og: 0.3, ridge: near });
    for (const s of [-1, 1]) b.at(-2, 0, -36 + (s * 8) / 2, s > 0 ? 0 : Math.PI, () => {
      F.extrude([[-6, 6], [6, 6], [0, 9.4]], -0.3, 0, C.barn);
      if (s > 0) { G.rect(0, 0.1, 0.03, 4, 4.4, C.white); G.rect(0, 0.3, 0.05, 3.4, 4.0, mix(C.barn, 0x000000, 0.15)); }
    });
    if (near) {
      for (let i = 0; i < 16; i++) F.box(-30 + i * 4, 0, -2, 0.2, 1.2, 0.2, C.wood);
      for (const y of [0.45, 0.95]) F.box(0, y, -2, 60, 0.12, 0.08, C.wood);
      for (const [x, z] of [[20, -32], [23, -30], [6, -34]]) b.xf([x, 0.6, z], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.7, 0, 0.6, 0.6, 1.4, C.hay, { seg: 10, bottom: true }));
      for (const [x, z, h] of [[26, -10, 4.2], [-26, -12, 3.6]]) {
        F.cyl(x, 0, z, 0.45, 0.4, h, C.cactus, { seg: 8 });
        F.ball(x, h, z, 0.4, C.cactus, { ws: 8, hs: 4 });
        for (const s of [-1, 1]) {
          F.rod([x, h * 0.45, z], [x + s * 0.9, h * 0.45, z], 0.26, C.cactus, { seg: 6 });
          F.cyl(x + s * 0.9, h * 0.45, z, 0.26, 0.24, h * 0.3, C.cactus, { seg: 6 });
          F.ball(x + s * 0.9, h * 0.45, z, 0.26, C.cactus, { ws: 6, hs: 4 });
          F.ball(x + s * 0.9, h * 0.75, z, 0.24, C.cactus, { ws: 6, hs: 3 });
        }
      }
    }
    return { w: 64, d: 40, h: 33 };
  });
  /** Waagrechter Rahmen eines vierbeinigen Mastes um (x, z) in Höhe y, halbe Breite h. */
  function legFrameAt(b, x, z, y, h, r, col) {
    const c = [[h, h], [-h, h], [-h, -h], [h, -h]];
    for (let i = 0; i < 4; i++) b.F.rod([x + c[i][0], y, z + c[i][1]], [x + c[(i + 1) % 4][0], y, z + c[(i + 1) % 4][1]], r, col, { seg: 3 });
  }


  // ===========================================================================================================
  return { chevronRoof, palm, legFrameAt };
}

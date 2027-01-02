// Stadt-Baukasten, Teil Wahrzeichen: Kassel (Herkules), Dresden (Frauenkirche), Nürnberg (Kaiserburg), Bremen (Rathaus und Roland),
// Dortmund (U), Erfurt (Domberg), Würzburg (Festung Marienberg), Heidelberg (Schloss), Mainz (Dom) und Wiesbaden (Kurhaus).
// Aus landmarks.js gelöst; dieselben Regeln wie dort (Kopf von landmarks.js), angemeldet mit landmark()
// (wahrzeichen-liste.js) in der Reihenfolge, in der landmarks.js die Teile lädt.
import { CITY, atlasUV, mix } from './citycore.js';
import { BACKSTEINE, DECKE, FASSADE } from './palette.js';
import { bewalde, gelaende, linien, rausch, reben, schlossfelsen, verkleinert } from './berge.js';
import { arch, archWin } from './town.js';
import { TAU, chamfer, ngon, halfDisc, grow, loft, prism, spire } from './wahrzeichen-formen.js';
import { landmark } from './wahrzeichen-liste.js';
import { domberg, domstein } from './wahrzeichen-erfurt.js';
import { OCT, flatArch, goldDial } from './wahrzeichen-berlin-bis-hannover.js';

// =============================================================================================================
// Kassel: Herkules auf dem Oktogon mit Pyramide, die Kaskaden den Berg hinab (Bergpark Wilhelmshöhe)
// =============================================================================================================
const HERK = { tuff: 0x9e9584, tuffDark: 0x7f776a, copper: 0x7fae96, lawn: 0x8fbf6a, forest: 0x47763f, cascade: 0xb4ab98, water: 0x8cc8e0, foam: 0xf2f6f8 };

/** Spielzeugfigur nach Art des Farnesischen Herkules: steht, stützt sich links auf die Keule (h = Gesamthöhe). */
function heraclesFigure(b, x, y, z, h, col) {
  const { F } = b;
  const k = h / 8.3;
  const near = !b.lod;
  const seg = near ? 8 : 5;
  b.xf([x, y, z], [0, 0, 0], k, () => {
    // Beine leicht gegrätscht, Rumpf, Kopf, Arme; Keule unter der linken Achsel mit dem Fell darüber
    F.cyl(-0.55, 0, 0, 0.42, 0.55, 3.6, col, { seg });
    F.cyl(0.6, 0, 0.1, 0.42, 0.55, 3.6, col, { seg });
    F.lathe(0, 3.4, 0, [[0.9, 0], [1.15, 1.0], [1.35, 2.4], [1.1, 3.2], [0.5, 3.5]], col, { seg, g: [0.9, 1.08] });
    F.ball(0, 7.25, 0.05, 0.55, col, { ws: seg, hs: near ? 5 : 3 });
    F.cyl(0, 6.7, 0, 0.32, 0.3, 0.3, col, { seg: 5 });
    F.rod([1.3, 6.3, 0], [1.25, 4.2, -0.6], 0.3, col, { seg: 5 });
    F.rod([-1.3, 6.3, 0], [-1.9, 5.3, 0.1], 0.3, col, { seg: 5 });
    F.rod([-2.2, 0, 0.3], [-1.95, 5.4, 0.1], 0.32, col, { seg: 5, r1: 0.5 });
    F.box(-2.0, 4.6, 0.1, 0.9, 1.3, 0.8, col);
  });
}

landmark('herkules', { places: ['Kassel'], slot: 'skyline', far: true, title: 'Herkules', strahler: 33 }, function* (b) {
  const { F, G, W } = b;
  const near = !b.lod;
  const K = HERK;
  // Berg: steigt von vorn (Neptunbecken) 200 m nach hinten um 60 m, oben das Plateau, dahinter und seitlich fällt er
  // sanft ab; Mischwald, Rasenschneise entlang der Kaskaden
  const top = 60;
  const ss = (a, b2, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b2 - a)));
    return t * t * (3 - 2 * t);
  };
  const hf = (x, z) => 0.05 + top * (0.15 * ss(15, 215, -z) + 0.85 * ss(15, 215, -z) ** 1.3) * (1 - ss(305, 345, -z)) * (1 - ss(70, 125, Math.abs(x)));
  const cf = (x, z) => (Math.abs(x) < 14 && -z < 222 ? K.lawn : K.forest);
  const netz = yield* verkleinert(b, 0.55, gelaende(b, linien([-125, -14, 14], [-14, 14, 7], [14, 125, 14]), linien([0, -222, 14], [-222, -345, 20]), hf, cf, (x, z) => 0.95 + 0.14 * rausch(x / 30, z / 30)));
  yield;
  // (um das Bauwerk bleibt Platz, und niedriger Wald davor lässt die Arkaden frei)
  yield* verkleinert(b, 0.55, bewalde(b, netz, [-122, 122, -308, -1], 11.5, K.forest, { platz: (x, z) => Math.abs(x) < 20 || Math.hypot(x, z + 262) < 58 }));
  yield;
  b.xf([0, 0, 0], [0, 0, 0], 0.55, () => {
    // Kaskaden: Becken um Becken den Hang hinauf, das Wasser fällt über jede Stufe; unten das Neptunbecken
    const steps = near ? 22 : 11;
    let prev = 0.35;
    for (let i = 0; i < steps; i++) {
      const za = -22 - (i * 192) / steps;
      const zb = -22 - ((i + 1) * 192) / steps;
      const ya = hf(0, za);
      const yt = hf(0, zb) + 0.3;
      F.box(0, ya - 1.5, (za + zb) / 2, 12, yt - ya + 1.5, za - zb, K.cascade, { g: [0.85, 1.02] });
      W.poolRect(0, yt + 0.12, (za + zb) / 2, 5.5, za - zb - 0.8, K.water, { rings: 0.15 });
      G.quad([-2.75, prev, za + 0.06], [2.75, prev, za + 0.06], [2.75, yt + 0.14, za + 0.06], [-2.75, yt + 0.14, za + 0.06], K.foam, { g: [0.9, 1.05] });
      prev = yt + 0.12;
    }
    W.pool(0, 0.18, -11, 11, K.water, { rings: 0.4 });
    F.lathe(0, 0, -11, [[10.9, 0], [11.8, 0], [11.8, 0.6], [10.9, 0.6], [10.9, 0.1]], K.cascade, { seg: near ? 20 : 12, crease: 0.3, top: false });
    // Oktogon (offenes Achteck, 70 m, 33 m hoch, Arkaden in drei Geschossen), Pyramide (26 m) an der Talseite,
    // obenauf die Figur – das Bauwerk um 1,3 größer als der Berg, damit es von unten so mächtig wirkt wie echt
    const oz = -262;
    b.xf([0, hf(0, oz) - 0.6, oz], [0, 0, 0], 1.3, () => {
      const R = 37.9;
      F.lathe(0, 0, 0, [[R, 0], [R, 33], [R - 4, 33]], K.tuff, { seg: 8, a0: Math.PI / 8, crease: 0.5, g: [0.82, 1.02] });
      F.lathe(0, 32, 0, [[R + 0.8, 0], [R + 0.8, 1.6]], K.tuffDark, { seg: 8, a0: Math.PI / 8, top: false });
      const ap = R * OCT;
      const side = 2 * R * Math.sin(Math.PI / 8);
      for (let f = 0; f < 8; f++) {
        const a = (f / 8) * TAU;
        b.at(Math.sin(a) * ap, 0, Math.cos(a) * ap, a, () => {
          const n = near ? 5 : 3;
          for (const [y, h] of [[2, 8], [12.5, 7.5], [23, 7]]) {
            for (let k = 0; k < n; k++) {
              const x = -side / 2 + (side / n) * (k + 0.5);
              G.extrude(arch(x, (side / n) * 0.55, y, h, near ? 6 : 4), 0.02, 0.04, 0x4d463d, { caps: 'f', sides: false });
            }
          }
        });
      }
      const pz = 22;
      F.box(0, 33, pz, 13, 4, 13, K.tuff, { g: [0.86, 1] });
      F.lathe(0, 37, pz, [[7.4, 0], [1.6, 22]], K.tuff, { seg: 4, a0: Math.PI / 4, g: [0.84, 1.04] });
      F.box(0, 59, pz, 2.6, 3, 2.6, K.tuffDark);
      heraclesFigure(b, 0, 62, pz, 8.3, K.copper);
    });
  });
  return { w: 137.5, d: 190, h: 86 };
});

// =============================================================================================================
// Dresden: Frauenkirche (Bähr, 1726–1743, wiederaufgebaut 1994–2005) – die „Steinerne Glocke“
// =============================================================================================================
const FKD = { sand: 0xe0cda4, light: 0xeee3cc, dark: 0x6f6556, mid: 0xa79a83, pane: 0x56606e, door: 0x5a4636, gold: 0xe4bb52 };

landmark('frauenkircheDresden', { places: ['Dresden'], slot: 'square', title: 'Frauenkirche', strahler: 0 }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const D = FKD;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Alte, dunkle Quader zwischen den hellen neuen: einzelne Steine im Verband, verstreut über das Wandfeld um die Mitte x. Das Fenster
  // von fy bis fo bleibt mit seinem Gewände frei.
  const alteSteine = (x, y0, y1, fy, fo) => {
    const [lang, hoch] = [7 / 6, 0.66];
    for (let r = 0; y0 + (r + 1) * hoch < y1; r++) for (let k = -3; k <= 2; k++) {
      const wurf = rnd();
      const u = (k + (r % 2 ? 0.5 : 0)) * lang;
      const y = y0 + r * hoch;
      if (wurf > 0.24 || u < -3.51 || u + lang > 3.51 || (y + hoch > fy - 0.4 && y < fo + 0.9 && u + lang > -2.2 && u < 2.2)) continue;
      G.rect(x + u + lang / 2, y, 0.03, lang - 0.06, hoch - 0.06, wurf < 0.1 ? D.dark : D.mid);
    }
  };
  const H0 = 23; // Hauptgesims
  const blei = mix(D.pane, D.dark, 0.5);
  b.xf([0, 0, 0], [0, 0, 0], 0.8, () => {
    const zc = -24;
    // Unterbau: Quadrat mit abgeschrägten Ecken, ringsum Sockelgeschoss, zwei Reihen hoher Fenster und das Hauptgesims
    const grund = chamfer(42, 42, 9, 0, zc);
    prism(F, grund, 0, H0, D.sand, { g: [0.86, 1.02] });
    prism(F, grow(grund, 0.35), 6.2, 6.8, D.light, { bottom: true });
    prism(F, grow(grund, 0.6), H0 - 0.6, H0 + 0.6, D.light, { bottom: true });
    for (let s = 0; s < 4; s++) {
      b.at(0, 0, zc, (s * Math.PI) / 2, () => b.at(0, 0, 21, 0, () => {
        for (let k = -1; k <= 1; k++) {
          const x = k * 8;
          if (near) {
            alteSteine(x, 0.8, 6.1, 1.6, k || s ? 4.6 : 5.6);
            alteSteine(x, 6.9, H0 - 0.8, 7.6, 20);
          }
          if (k || s) flatArch(b, x, 1.8, 1.9, 2.8, D.light, D.pane);
          flatArch(b, x, 7.8, 2.8, 4.4, D.light, D.pane);
          flatArch(b, x, 13, 2.8, 7, D.light, D.pane);
        }
        for (const x of [-11.5, -4, 4, 11.5]) F.box(x, 0, 0.15, 0.9, H0 - 0.6, 0.3, D.light, { skip: 'b' });
        if (s === 0) G.extrude(arch(0, 2.8, 0.2, 5, near ? 8 : 5), 0.05, 0.09, D.door, { caps: 'f', sides: false });
        // Über der Mitte jeder Seite ein Dreiecksgiebel mit rundem Fenster, dahinter die große Gaube im steinernen Dach
        F.extrude([[-6.4, H0 + 0.55], [6.4, H0 + 0.55], [0, H0 + 5]], -1.6, 0.4, D.light, { caps: 'fb' });
        G.disc(0, H0 + 2.2, 0.44, 1.15, D.pane, { seg: near ? 14 : 8 });
        F.box(0, H0 + 0.6, -5.2, 5, 9.4, 4.4, D.sand, { skip: 'b' });
        b.at(0, 0, -3, 0, () => flatArch(b, 0, H0 + 5.2, 2.5, 4, D.light, D.pane));
        b.dach(() => F.extrude([[-2.8, H0 + 9.9], [2.8, H0 + 9.9], [1.6, H0 + 11], [0, H0 + 11.4], [-1.6, H0 + 11]], -9, -2.7, blei));
      }));
    }
    // An den vier abgeschrägten Ecken: Portal, hohes Fenster, runder Giebel, und erst über dem Gesims der schlanke Treppenturm.
    // Bis zum 31.12.2026 standen dort runde Säulen vom Boden an
    for (let s = 0; s < 4; s++) b.at(0, 0, zc, Math.PI / 4 + (s * Math.PI) / 2, () => b.at(0, 0, 33 * Math.SQRT1_2, 0, () => {
      if (near) alteSteine(0, 6.9, H0 - 0.8, 7.6, 20);
      G.extrude(arch(0, 2.4, 0.2, 4.6, near ? 8 : 5), 0.05, 0.09, D.door, { caps: 'f', sides: false });
      flatArch(b, 0, 7.8, 3, 4.4, D.light, D.pane);
      flatArch(b, 0, 13, 3, 7.2, D.light, D.pane);
      for (const x of [-5.4, -3, 3, 5.4]) F.box(x, 0, 0.15, 0.9, H0 - 0.6, 0.3, D.light, { skip: 'b' });
      const n = near ? 10 : 6;
      const bogen = Array.from({ length: n + 1 }, (_, i) => { const w = Math.PI * i / n; return [Math.cos(w) * 6.2, H0 + 0.55 + Math.sin(w) * 4.6]; });
      F.extrude(bogen, -1.4, 0.4, D.light, { caps: 'fb' });
      G.disc(0, H0 + 2.4, 0.44, 1.6, D.pane, { seg: near ? 16 : 8 });
      // Der Turm: offenes Glockengeschoss, darüber die Uhr unter einem runden Giebel, oben ein kleiner Aufsatz mit Spitze
      const tz = -5.4;
      F.box(0, H0 + 0.6, tz, 5.2, 10, 5.2, D.sand, { skip: 'b' });
      F.box(0, H0 + 10.4, tz, 5.9, 0.6, 5.9, D.light, { bottom: true });
      F.box(0, H0 + 11, tz, 4.4, 4, 4.4, D.sand, { skip: 'b' });
      for (let i = 0; i < 4; i++) b.at(0, 0, tz, i * Math.PI / 2, () => {
        b.at(0, 0, 2.6, 0, () => { G.extrude(arch(0, 1.8, H0 + 5.2, 4.2, near ? 8 : 4), 0.02, 0.04, D.dark, { caps: 'f', sides: false }); });
        F.extrude([[-2.5, H0 + 15], [2.5, H0 + 15], [1.4, H0 + 16.6], [0, H0 + 17.1], [-1.4, H0 + 16.6]], 1.5, 2.45, D.light, { caps: 'fb' });
        G.disc(0, H0 + 13.3, 2.24, 1.15, i ? D.pane : D.light, { seg: near ? 14 : 8 });
        // seitlich schwingt der Stein zum Gesims aus, unter der Öffnung des Glockengeschosses
        if (i % 2 === 0) F.extrude([[2.6, H0 + 0.6], [5, H0 + 0.6], [3.7, H0 + 2], [2.9, H0 + 4.1], [2.6, H0 + 5]], -0.5, 0.5, D.sand, { caps: 'fb' });
      });
      F.lathe(0, H0 + 15, tz, [[1.7, 0], [1.6, 3.6], [2, 3.8], [2, 4.2], [1.1, 4.9], [0.6, 5.6], [0.95, 6.2], [0.35, 7.2], [0.6, 7.9], [0.05, 10]], D.sand, { seg: near ? 8 : 5 });
    }));
    // Aus dem Unterbau schwingt das steinerne Dach hohl nach innen und trägt die Glocke: unten fast senkrecht, oben gewölbt
    const ds = near ? 32 : 16;
    F.kuppel(0, H0 + 0.6, zc, [[20.6, 0], [17.6, 2], [15.2, 4.6], [13.7, 7.8], [12.9, 11.4], [12.8, 14.6]], D.sand, { seg: ds, top: false });
    F.lathe(0, 38, zc, [[12.8, 0], [13.3, 0.3], [13.3, 0.9], [12.3, 1.3]], D.light, { seg: ds, bottom: true });
    F.kuppel(0, 39.2, zc, [[12.2, 0], [12.35, 2.4], [12.25, 6], [11.8, 9.6], [10.8, 13.2], [9.2, 16.6], [7.2, 19.4], [5.1, 21.6], [4.7, 22.6]], D.sand, { seg: ds, g: [0.94, 1.05], top: false });
    for (const [y, r] of [[41.3, 12.32], [44, 12.28]]) F.lathe(0, y, zc, [[r, 0], [r + 0.22, 0.12], [r + 0.22, 0.42], [r, 0.55]], D.light, { seg: ds, top: false, bottom: true });
    for (let k = 0; k < 8; k++) b.at(0, 0, zc, k * Math.PI / 4, () => {
      // Fenster in der Glocke, weiter oben kleine Luken
      for (const [y, r, w, h] of [[45.6, 12.2, 2.2, 4.4], [56, 9.3, 1.4, 1.8]]) {
        F.box(0, y, r - 0.7, w, h, 1.5, D.light, { bottom: true, skip: 'k' });
        F.extrude([[-w / 2 - 0.25, y + h], [w / 2 + 0.25, y + h], [0, y + h + w * 0.5]], r - 1.6, r + 0.2, D.light, { caps: 'fb' });
        b.at(0, 0, r + 0.05, 0, () => G.rect(0, y + 0.5, 0.02, w * 0.6, h - 0.9, D.pane));
      }
    });
    // Die Laterne ist offen: acht Pfeiler mit Bögen, darüber die dunkle Haube, die goldene Kugel und das Kreuz
    F.lathe(0, 61.7, zc, [[5, 0], [5, 0.5], [4.5, 0.7], [4.5, 3.2], [5, 3.5], [5, 4.3], [4.6, 4.3]], D.light, { seg: near ? 16 : 8, bottom: true });
    const [r, y0] = [3.9, 66];
    const halb = r * Math.tan(Math.PI / 8);
    for (let k = 0; k < 8; k++) b.at(0, 0, zc, k * Math.PI / 4, () => F.extrude([[-halb, y0], [halb, y0], [halb, y0 + 8.4], [-halb, y0 + 8.4]], r - 0.7, r, D.sand, { caps: 'fb', holes: [arch(0, halb * 1.1, y0 + 0.9, 6.3, near ? 8 : 4)] }));
    F.lathe(0, y0 + 8.3, zc, [[4.3, 0], [4.8, 0.4], [4.8, 1], [4.2, 1.1]], D.light, { seg: 8, a0: Math.PI / 8, bottom: true });
    F.kuppel(0, y0 + 9.3, zc, [[4.1, 0], [4.3, 0.8], [3.8, 2.1], [2.5, 3.2], [1.4, 4], [1.1, 4.9], [0.6, 5.9], [0.3, 7.2]], blei, { seg: near ? 16 : 8, bottom: true });
    F.ball(0, y0 + 16.9, zc, 0.7, D.gold, { ws: 8, hs: 5 });
    F.box(0, y0 + 17.4, zc, 0.24, 1.4, 0.24, D.gold);
    F.box(0, y0 + 18, zc, 0.9, 0.22, 0.24, D.gold);
  });
  return { w: 36, d: 37, h: 68 };
});

// =============================================================================================================
// Nürnberg: Kaiserburg auf dem Sandsteinfelsen über der Altstadt (von Süden gesehen, Westen links)
// =============================================================================================================
export const NBG = { sand: 0xc98f74, sandLight: 0xdcae92, rock: 0xb58d72, rockDark: 0x9b7661, roof: 0xb8553c, roofDark: 0x95432f, pane: 0x4c4f5a, plaster: 0xeee3cf, beam: 0x6b4433 };

/** Steildach-Haus auf der Burg: Kasten w × d um (x, z) ab y, Traufe eh, Satteldach rh längs x, Fenster nach vorn. */
export function castleHouse(b, x, y, z, w, d, eh, rh, o = {}) {
  const { F, G } = b;
  const near = !b.lod;
  F.box(x, y, z, w, eh, d, o.wall ?? NBG.sand, { g: [0.84, 1.03] });
  b.gable(x, y + eh, z, w, d, rh, o.roof ?? NBG.roof, { axis: 'x', oe: 0.4, og: 0.3, ridge: near });
  for (const s of [-1, 1]) b.at(x + s * (w / 2), 0, z, (s * Math.PI) / 2, () => F.extrude([[-d / 2, y + eh], [d / 2, y + eh], [0, y + eh + rh]], -0.3, 0, o.wall ?? NBG.sand));
  b.at(x, 0, z + d / 2, 0, () => {
    const n = Math.max(1, Math.floor(w / (o.step ?? 4.5)));
    for (let r = 0; r < (o.rows ?? 2); r++) {
      for (let i = 0; i < n; i++) G.rect(-w / 2 + (w / n) * (i + 0.5), y + 2.4 + r * 4.2, 0.03, 1.3, 2.0, NBG.pane);
    }
    // Dachgauben in Reihe
    if (near && o.dormers) {
      for (let i = 0; i < o.dormers; i++) {
        const dx = -w / 2 + (w / o.dormers) * (i + 0.5);
        const dy = y + eh + rh * 0.28;
        const dz = -(d / 2) * 0.28 + 0.6;
        F.box(dx, dy, dz - 0.6, 1.8, 1.6, 2.2, o.roof ?? NBG.roof);
        G.rect(dx, dy + 0.3, dz + 0.52, 1.0, 1.0, NBG.pane);
      }
    }
  });
}

/** Zinnen auf einer Mauerkrone von (x0, z) bis (x1, z) in Höhe y. */
export function merlons(b, x0, x1, y, z, t, col) {
  for (let x = x0 + 0.8; x < x1 - 0.4; x += 2.2) b.F.box(x, y, z, 1.1, 1.1, t, col);
}

landmark('kaiserburg', { places: ['Nürnberg'], slot: 'skyline', far: true, title: 'Kaiserburg', strahler: 13.7, quader: [NBG.sand, NBG.sandLight] }, function* (b) {
  const { F, G } = b;
  const near = !b.lod;
  const C = NBG;
  // Burgfelsen aus Sandstein, unten Büsche
  yield* verkleinert(b, 0.72, schlossfelsen(b, { top: 19, x0: -98.5, x1: 97.5, z0: -12.4, z1: -46, halb: 108, tief: 64, wand: [0.62, 1], fels: [C.rock, C.rockDark], weite: 3.4, nadel: 0 }));
  yield;
  b.xf([0, 0, 0], [0, 0, 0], 0.72, () => {
    // Mauer an der Südkante mit Zinnen (nah)
    const wz = -33 + (-6 + 33) * 0.74;
    F.box(-10, 19, wz - 0.6, 180, 3.2, 1.2, C.sand, { g: [0.9, 1.02] });
    if (near) merlons(b, -100, 80, 22.2, wz - 0.6, 1.2, C.sand);
    // Westen: Palas mit hohem Dach, Heidenturm, Sinwellturm (rund, spitzer Helm)
    castleHouse(b, -80, 19, -30, 34, 14, 13, 13, { dormers: 5, rows: 2 });
    F.box(-56, 19, -26, 9, 22, 9, C.sand, { g: [0.86, 1.03] });
    b.hip(-56, 41, -26, 9, 9, 8, C.roof, { oe: 0.4 });
    b.at(-56, 0, -21.5, 0, () => { G.rect(0, 30, 0.03, 1.4, 2.6, C.pane); G.rect(0, 36, 0.03, 1.4, 2.4, C.pane); });
    F.cyl(-36, 19, -34, 7.2, 6.6, 26, C.sandLight, { seg: near ? 14 : 8, top: false, g: [0.86, 1.04] });
    F.cyl(-36, 45, -34, 7.4, 7.4, 1.0, C.sand, { seg: near ? 14 : 8, bottom: true });
    b.dach(() => F.lathe(-36, 46, -34, [[7.0, 0], [5.2, 6], [2.2, 13], [0.3, 18]], C.roof, { seg: near ? 14 : 8, g: [0.86, 1.06] }));
    F.ball(-36, 64.4, -34, 0.6, CITY.gold, { ws: 6, hs: 3 });
    if (near) for (const k of [1, 5, 9, 13]) {
      const a = ((k + 0.5) / 16) * TAU; // Mitte einer Turmseite (aus Naturstein hat er 16), dort liegt die Scheibe auf der Wand
      b.at(-36 + Math.sin(a) * 6.64, 0, -34 + Math.cos(a) * 6.64, a, () => G.rect(0, 38, 0.03, 1.0, 2.2, C.pane));
    }
    // Mitte: Burgamtmannshaus und kleinere Häuser
    castleHouse(b, -12, 19, -28, 20, 12, 10, 9, { dormers: 3, rows: 2 });
    castleHouse(b, 8, 19, -24, 12, 10, 8, 7, { rows: 1, wall: C.plaster });
    // Fünfeckturm (fünfeckig, flaches Zeltdach)
    const five = ngon(5, 6.2, Math.PI / 2, 0, 0, 24, -30);
    prism(F, five, 19, 44, C.sand, { g: [0.86, 1.03] });
    spire(F, grow(five, 0.5), 44, 50, C.roof, { ax: 24, az: -30, bottom: true });
    // Osten: Kaiserstallung (lang, sehr steiles Dach mit zwei Gaubenreihen) und Luginsland
    castleHouse(b, 58, 19, -27, 46, 14, 12, 17, { dormers: 7, rows: 2, step: 4 });
    if (near) b.at(58, 0, -20, 0, () => {
      for (let i = 0; i < 6; i++) {
        const dx = -18 + i * 7.2;
        F.box(dx, 19 + 12 + 17 * 0.6, -3.6, 1.4, 1.3, 1.8, C.roof);
        G.rect(dx, 19 + 12 + 17 * 0.6 + 0.25, -2.68, 0.8, 0.8, C.pane);
      }
    });
    F.box(90, 19, -30, 10, 26, 10, C.sand, { g: [0.86, 1.03] });
    F.box(90, 45, -30, 11.2, 1, 11.2, C.sandLight);
    b.hip(90, 46, -30, 10, 10, 9, C.roof, { oe: 0.5 });
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      F.cyl(90 + sx * 5.2, 42, -30 + sz * 5.2, 1.1, 1.1, 4, C.sandLight, { seg: 6 });
      b.dach(() => F.lathe(90 + sx * 5.2, 46, -30 + sz * 5.2, [[1.3, 0], [0.1, 3.5]], C.roof, { seg: 6 }));
    }
    b.at(90, 0, -25, 0, () => { G.rect(0, 30, 0.03, 1.4, 2.4, C.pane); G.rect(0, 37, 0.03, 1.4, 2.4, C.pane); });
  });
  return { w: 155.5, d: 46, h: 46.6 };
});

// =============================================================================================================
// Bremen: Rathaus mit Renaissance-Schauseite, davor der Roland; die Stadtmusikanten nur angedeutet (Tierstapel)
// =============================================================================================================
const BRE = { stone: 0xd7cab2, relief: 0xb29b7e, dach: 0x684f49, light: 0xebe1cc, brick: 0x9c5a46, copper: 0x7da994, pane: 0x4d5a68, gold: 0xd9b257, roland: 0xcfc8b8, shield: 0x6c7480, bronze: 0x8a7350 };

/** Volutengiebel in der Wandebene: Breite w, Fuß y0, Höhe h, k Stufen mit Schnecken, Fenster darin. */
export function voluteGable(b, w, y0, h, k, col, seg = 6) {
  const { F } = b;
  const pts = [[-w / 2, y0]];
  for (let i = 0; i < k; i++) {
    const t0 = i / k;
    const t1 = (i + 1) / k;
    const x0 = (w / 2) * (1 - t0 * 0.82);
    const x1 = (w / 2) * (1 - t1 * 0.82);
    pts.push([-x0, y0 + h * t0 + h / k * 0.55], [-x1, y0 + h * t1]);
  }
  pts.push([0, y0 + h + 1.2]);
  for (let i = pts.length - 2; i >= 1; i--) pts.push([-pts[i][0], pts[i][1]]);
  pts.push([w / 2, y0]);
  F.extrude(pts, -0.5, 0, col, { crease: 2 });
  for (let i = 0; i < k; i++) {
    const t = (i + 0.5) / k;
    const x = (w / 2) * (1 - t * 0.82);
    if (!b.lod) for (const s of [-1, 1]) F.ball(s * x * 0.98, y0 + h * ((i + 1) / k) - 0.3, 0.05, 0.42, col, { ws: seg, hs: 3 });
  }
  return pts;
}

/** Stehende Figur mit Schild und erhobenem Schwert (Roland), Höhe h, Fuß bei (x, y, z), Blick nach +z. */
function rolandFigure(b, x, y, z, h, col, shield) {
  const { F } = b;
  const k = h / 5.5;
  const seg = b.lod ? 5 : 8;
  b.xf([x, y, z], [0, 0, 0], k, () => {
    F.cyl(0, 0, 0, 0.75, 0.6, 2.5, col, { seg });
    F.lathe(0, 2.4, 0, [[0.62, 0], [0.8, 1.1], [0.72, 2.0], [0.35, 2.3]], col, { seg });
    F.ball(0, 4.95, 0.05, 0.42, col, { ws: seg, hs: 4 });
    F.box(-0.55, 2.0, 0.55, 1.1, 1.9, 0.2, shield);
    F.box(0.75, 1.0, 0.35, 0.1, 3.6, 0.1, 0x9aa1aa);
    F.box(0.75, 3.7, 0.35, 0.6, 0.12, 0.12, 0x9aa1aa);
  });
}

/** Altes Rathaus, vom Domshof und vom Liebfrauenkirchhof gesehen.
 * Über dem Portal sitzt das größere der drei Spitzbogenfenster. */
function bremerSeite(b) {
  const { F, G } = b;
  const C = BRE;
  const band = (x, y, w, h, tiefe) => {
    if (b.lod) G.rect(x, y, 0.075, w, h, C.stone);
    else F.box(x, y, tiefe / 2, w, h, tiefe, C.stone, { skip: y ? 'k' : 'kb' });
  };
  band(0, 6.08, 12.4, 0.26, 0.33);
  band(0, 14.28, 17.12, 0.35, 0.4);
  for (const x of [-5, 5]) {
    band(x, 0, 7, 0.38, 0.28);
    band(x, 1.59, 2.85, 0.24, 0.32);
    G.rect(x, 1.83, 0.03, 2.28, 3.2, C.pane, { licht: b.brennt(x, 1.83) });
    G.extrude([[x - 1.32, 5.03], [x + 1.32, 5.03], [x, 5.64]], 0.02, 0.1, C.stone, { caps: 'f', sides: false });
    if (!b.lod) for (const i of [-1, 1]) G.rect(x + i * 0.39, 1.83, 0.06, 0.09, 3.2, C.stone);
  }
  archWin(b, 0, 0.28, 3.42, 5.32, { pointed: true, fw: 0.28, frame: C.stone, pane: 0x44332e, cross: 0 });
  for (const x of [-5, 0, 5]) {
    const w = x ? 2.16 : 3.04, h = x ? 5.86 : 6.72;
    archWin(b, x, 6.7, w, h, { pointed: true, fw: 0.15, frame: C.stone, pane: C.pane, licht: b.brennt(x, 6.7), cross: 0 });
    if (!b.lod) {
      for (const i of x ? [0] : [-0.5, 0.5]) G.rect(x + i, 6.7, 0.042, 0.11, h - 1.3, C.stone);
      for (const y of [8.44, 10.36]) G.rect(x, y, 0.058, w, 0.09, C.stone);
    }
  }
}

/** Marktseite nach der Frontalansicht in plan/ORTE.md. Zwischen den hohen
 * Fenstern stehen acht Figuren, über den Fenstern wechseln Bögen und Spitzen. */
function bremerSaal(b) {
  const { F, G } = b;
  const C = BRE;
  for (const seite of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = seite * (7.06 + i * 3.78);
    G.rect(x, 7.7, 0.02, 2.8, 6.3, C.light);
    G.rect(x, 8, 0.04, 2.2, 5.6, C.pane, { licht: b.brennt(x, 8) });
    if (b.lod) continue;
    for (const d of [-0.38, 0.38]) G.rect(x + d, 8, 0.065, 0.09, 5.6, C.light);
    G.rect(x, 9.56, 0.085, 2.2, 0.14, C.light);
    if (i % 2) F.tri([x - 1.4, 14, 0.02], [x + 1.4, 14, 0.02], [x, 14.76, 0.02], C.stone);
    else F.poly([[-1.4, 0], [1.4, 0], [0.8, 0.52], [0, 0.7], [-0.8, 0.52]].map(([u, v]) => [x + u, 14 + v, 0.02]), C.stone);
    // Gewand, Schultern und Kopf aus einem Stück. Der Fuß steht auf der Laube.
    b.organisch(() => F.lathe(x + seite * 1.89, 6.8, 0.43,
      [[0.45, 0], [0.33, 1.63], [0.44, 2.53], [0.17, 2.84], [0.29, 3.36]], C.stone, { seg: 4, g: [0.76, 1.12] }));
  }
}

landmark('bremerRathaus', { places: ['Bremen'], slot: 'square', title: 'Rathaus und Roland', strahler: 0, backstein: [BRE.brick] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const C = BRE;
  const zf = -12; // Schauseite des Rathauses; davor Roland und Tierstapel
  // Halle: Backstein, steiles Kupferdach längs x
  F.box(0, 0, zf - 8.5, 41.5, 15, 17, C.brick, { g: [0.84, 1.02] });
  // Marktseite im Februar 2026. Nur der First hat noch einen grünen Saum.
  b.hip(0, 15, zf - 8.5, 41.5, 17, 10, C.dach, { oe: 0.3, glatt: true });
  if (near) {
    F.box(0, 24.86, zf - 8.5, 24.58, 0.34, 0.42, C.copper);
    // Vor den drei Giebeln verläuft eine steinerne Brüstung.
    F.box(0, 14.86, zf + 0.57, 41.6, 0.28, 1.38, C.stone);
    F.box(0, 16.1, zf + 1.03, 41.6, 0.28, 0.47, C.stone);
    for (let i = -11; i <= 11; i++) {
      if (Math.abs(i) === 11 || i % 4 === 0) F.box(i * 1.86, 15.14, zf + 1.03, 0.32, 0.96, 0.38, C.stone, { skip: 'tb' });
      else F.rect(i * 1.86, 15.14, zf + 1.16, 0.21, 0.96, C.stone, { beide: true });
    }
  }
  for (const s of [-1, 1]) b.at(s * 20.75, 0, zf - 8.5, s * Math.PI / 2, () => bremerSeite(b));
  // Renaissance-Schauseite: Laube mit elf Bögen, hohe Fenster, drei Giebel
  b.at(0, 0, zf, 0, () => {
    F.box(0, 0, 1.5, 41.5, 6.2, 3.0, C.stone, { g: [0.88, 1.02] });
    for (let i = 0; i < 11; i++) {
      const x = -18.9 + i * 3.78;
      G.extrude(arch(x, 2.6, 0, 5.0, near ? 8 : 5), 3.0, 3.02, 0x5b5248, { caps: 'f', sides: false });
    }
    F.box(0, 6.2, 1.6, 41.9, 0.6, 3.2, C.light);
    if (near) {
      // Das Reliefband der Marktseite auf den Wechsel von hellen Stegen und
      // dunkleren Steinplatten reduzieren. Schilde vor den vier mittleren Pfeilern.
      F.box(0, 5.14, 3.04, 41.5, 0.92, 0.08, C.stone, { skip: 'k' });
      for (let i = -5; i <= 5; i++) F.rect(i * 3.78, 5.26, 3.12, 3.38, 0.68, C.relief);
      for (let i = -1.5; i <= 1.5; i++) {
        const x = i * 3.78;
        F.poly([[x, 4.12, 3.14], [x + 0.35, 4.5, 3.14], [x + 0.35, 5.14, 3.14],
          [x - 0.35, 5.14, 3.14], [x - 0.35, 4.5, 3.14]], C.relief);
      }
    }
    bremerSaal(b);
    // Mittelrisalit mit großem Erkerfenster und hohem Volutengiebel
    F.box(0, 6.8, 0.4, 10, 8.2, 0.8, C.stone);
    G.rect(0, 7.6, 0.85, 7.6, 6.4, C.pane);
    if (near) {
      for (let i = -4; i <= 4; i++) G.rect(i * 0.82, 7.6, 0.87, Math.abs(i) === 2 ? 0.25 : 0.1, 6.4, C.light);
      for (const y of [8.6, 10.64, 12.02]) G.rect(0, y, 0.9, 7.6, y === 10.64 ? 0.35 : 0.1, C.light);
    }
    b.at(0, 0, 0.8, 0, () => voluteGable(b, 10, 15, 10, 4, C.stone, 4));
    G.rect(0, 16.5, 0.84, 3.2, 3.6, C.pane);
    F.ball(0, 26.6, 0.3, 0.45, C.gold, { ws: 6, hs: 4 });
    for (const s of [-1, 1]) {
      b.at(s * 13.5, 0, 0.3, 0, () => {
        F.box(0, 14.9, -0.25, 7.2, 0.6, 0.7, C.light);
        voluteGable(b, 7, 15, 6.8, 3, C.stone, 4);
        G.rect(0, 16.2, 0.04, 2.0, 2.6, C.pane);
      });
    }
  });
  // Roland auf dem Platz (links vorn): Stufen, Sockel, Figur, Baldachin
  const rx = -15;
  const rz = -5;
  F.lathe(rx, 0, rz, [[2.2, 0], [2.2, 0.3], [1.7, 0.3], [1.7, 0.6], [1.25, 0.6], [1.25, 1.6]], C.roland, { seg: 8, a0: Math.PI / 8, crease: 0.3 });
  F.box(rx, 1.6, rz - 0.9, 1.2, 9.2, 0.7, C.roland, { g: [0.9, 1.05] });
  rolandFigure(b, rx, 1.6, rz - 0.2, 5.5, C.roland, C.shield);
  F.box(rx, 7.4, rz - 0.4, 1.9, 0.3, 1.6, C.roland);
  b.dach(() => F.lathe(rx, 7.7, rz - 0.4, [[1.1, 0], [0.7, 1.4], [0.15, 2.5]], C.copper, { seg: 4, a0: Math.PI / 4 }));
  // Tierstapel (Andeutung, keine Nachbildung): Esel, Hund, Katze, Hahn übereinander, warme Bronze
  const mx = 17;
  const mz = -5;
  F.box(mx, 0, mz, 1.4, 0.5, 2.2, C.stone);
  b.at(mx, 0.5, mz, 0, () => {
    F.rbox(0, 0.9, 0, 0.8, 0.9, 1.8, 0.3, C.bronze, { seg: 2 });
    for (const [x, z] of [[-0.25, 0.65], [0.25, 0.65], [-0.25, -0.65], [0.25, -0.65]]) F.cyl(x, 0, z, 0.1, 0.09, 0.95, C.bronze, { seg: 5 });
    F.rod([0, 1.6, 0.8], [0, 2.3, 1.25], 0.2, C.bronze, { seg: 5 });
    F.rbox(0, 2.15, 1.3, 0.34, 0.4, 0.7, 0.14, C.bronze, { seg: 2 });
    for (const s of [-1, 1]) F.rod([s * 0.1, 2.5, 1.1], [s * 0.18, 3.0, 1.05], 0.05, C.bronze, { seg: 4 });
    F.rbox(0, 1.8, -0.1, 0.55, 0.55, 1.0, 0.22, C.bronze, { seg: 2 });
    F.ball(0, 2.5, 0.45, 0.25, C.bronze, { ws: 6, hs: 4 });
    F.rbox(0, 2.35, -0.15, 0.4, 0.45, 0.6, 0.18, C.bronze, { seg: 2 });
    F.ball(0, 2.95, 0.05, 0.2, C.bronze, { ws: 6, hs: 4 });
    F.ball(0, 3.15, -0.15, 0.22, C.bronze, { ws: 6, hs: 4 });
    F.cyl(0, 3.3, 0.0, 0.03, 0.14, 0.32, 0xb0503a, { seg: 5 });
  });
  return { w: 42, d: 29, h: 26.6 };
});

// =============================================================================================================
// Dortmund: Dortmunder U (früheres Kellerhochhaus der Union-Brauerei), so wie man es vom Turm der Reinoldikirche sieht
// =============================================================================================================
// Gemessen am Foto vom Turm der Reinoldikirche (plan/ORTE.md), 70 m hoch, das U darauf gut 10 m.
const DOU = {
  wall: mix(BACKSTEINE.klinker[0], DECKE.braun, 0.4), putz: mix(FASSADE.ziegelrot, DECKE.braun, 0.3), beton: mix(FASSADE.beton, FASSADE.muschel, 0.6),
  platte: mix(FASSADE.kalk, FASSADE.muschel, 0.25), blech: mix(DECKE.braun, DECKE.pech, 0.55), dunkel: DECKE.pech, pane: 0x4c5868,
  himmel: 0x5b98dc, wiese: 0x5f9447, feld: 0xd9dce0, gold: 0xf0c247,
};

const { cos, sin, PI } = Math;
/** Ein U, Breite w, Höhe h, Strich t, Dicke d (Blick nach +z): rundum vergoldet, vorn helle Felder, die nachts leuchten. */
function letterU(b, w, h, t, d) {
  const n = b.lod ? 4 : 8;
  const bogen = (r) => Array.from({ length: n + 1 }, (_, i) => [cos(PI + (i / n) * PI) * r, w / 2 + sin(PI + (i / n) * PI) * r]);
  const form = (rand) => [[-w / 2 + rand, h - rand], [-w / 2 + t - rand, h - rand], ...bogen(w / 2 - t + rand), [w / 2 - t + rand, h - rand], [w / 2 - rand, h - rand], ...bogen(w / 2 - rand).reverse()];
  b.G.extrude(form(0), -d, 0, DOU.gold, { crease: 2 });
  // (in der Ferne weiter vor dem Gold, sonst tauschen die beiden die Plätze)
  b.G.extrude(form(0.14), 0, b.lod ? 0.26 : 0.05, DOU.feld, { caps: 'f', sides: false, licht: true });
}

landmark('dortmunderU', { places: ['Dortmund'], slot: 'skyline', far: true, title: 'Dortmunder U', backstein: [DOU.wall] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const C = DOU;
  // Links der Turm, rechts der lange Flügel mit dem Treppenhaus davor. Unten roter Putz, darüber Backstein
  const [tx, tz, tw] = [-15.4, -18.65, 29.3];
  const [fuss, traufe] = [18.7, 36];
  const mauer = (x, z, w, d, h) => {
    F.box(x, 0, z, w, fuss, d, C.putz, { skip: 'tb' });
    F.box(x, fuss, z, w, h - fuss, d, C.wall, { skip: 'tb' });
    F.box(x, fuss - 0.3, z, w + 0.36, 0.6, d + 0.36, C.beton, { bottom: true });
  };
  mauer(tx, tz, tw, tw, traufe);
  // im Putz sitzen die Fenster tief in dunklen Leibungen
  const tief = (x, y) => { G.rect(x, y, 0.03, 2, 2, C.dunkel); G.rect(x + 0.12, y + 0.12, near ? 0.05 : 0.29, 1.6, 1.65, C.pane, { licht: b.brennt(x, y) }); };
  const fenster = (x, y, w, h, z = 0.04) => G.rect(x, y, z, w, h, C.pane, { licht: b.brennt(x, y) });
  // Zur Stadt hin je drei Fenster in einer hellen Platte, drei Platten nebeneinander
  b.at(tx, 0, tz + tw / 2, 0, () => {
    for (const y of [31.8, 25.65, 19.4]) for (const u of [-8, 0, 7.95]) {
      F.box(u, y, 0.05, 6.15, 2.2, 0.14, C.platte, { skip: 'k', bottom: true });
      for (const v of near ? [-2.15, 0, 2.15] : [-1.1, 1.1]) fenster(u + v, y + 0.4, near ? 0.95 : 1.4, 1.4, 0.14);
    }
  });
  // Nach Süden einzelne Fenster in hellen Rahmen, oben zwei Reihen, darunter eine
  b.at(tx - tw / 2, 0, tz, -PI / 2, () => {
    for (const y of [32.4, 29, 22.5]) for (let i = 0; i < 5; i++) {
      const u = -1.1 + (i - 2) * 3.77;
      F.box(u, y - 0.35, 0.05, 1.9, 2.1, 0.12, C.platte, { skip: 'k', bottom: true });
      fenster(u, y, 1.2, 1.4, 0.13);
    }
    for (const u of [-9, -3, 3, 9]) tief(u, 11.6);
  });

  // Krone in Stufen: Rahmen aus Beton um jedes Fenster. In den Fenstern laufen Filme, hier steht ein Bild davon: Himmel über einer Wiese
  const stufe = (w, y, h, n, zeilen, [fu, fo], feld) => {
    F.box(tx, y, tz, w - 0.7, h, w - 0.7, C.beton, { skip: 'tb' });
    b.at(tx, 0, tz + w / 2, 0, () => b.sides(w, w, () => {
      const b0 = (w - 0.9) / n;
      for (let i = 0; i <= n; i++) F.box((i - n / 2) * b0, y, -0.16, b0 - feld, h, 0.42, C.beton, { skip: 'tbk' });
      const zh = h / zeilen;
      for (let r = 0; r <= zeilen; r++) {
        const [u, o] = [r ? y + r * zh - fo : y, r < zeilen ? y + r * zh + fu : y + h];
        F.box(0, u, -0.13, w - 0.3, o - u, 0.36, C.beton, { bottom: true, skip: 'k' });
      }
      for (let r = 0; r < zeilen; r++) for (let i = 0; i < n; i++) {
        const [u, z0, z1] = [(i + 0.5 - n / 2) * b0, y + r * zh + fu, y + (r + 1) * zh - fo];
        const gras = zeilen > 1 ? 0 : 0.24 * (z1 - z0);
        G.rect(u, z0 + gras, -0.3, feld, z1 - z0 - gras, C.himmel, { g: [1.12, 0.86], licht: true });
        if (gras) G.rect(u, z0, -0.3, feld, gras, C.wiese, { g: [0.8, 1.1], licht: true });
      }
      if (near) for (let i = 0; i <= n; i++) F.box((i - n / 2) * b0, y + 0.1, 0.09, 0.26, h - 0.2, 0.16, C.platte, { skip: 'tbk' });
    }, 'frkl'));
    F.box(tx, y + h - 0.04, tz, w + 0.4, 0.42, w + 0.4, C.beton, { bottom: true });
  };
  F.box(tx, traufe, tz, tw + 0.7, 0.5, tw + 0.7, C.beton, { bottom: true });
  stufe(tw, traufe + 0.5, 9.8, 8, 1, [1.3, 1.1], 2.4);
  b.dach(() => F.frust(tx, 46.6, tz, 19.6, 19.6, 14.7, 14.7, 2.2, C.blech, { skip: 'tb' }));
  stufe(14.6, 48.7, 6.9, 4, 2, [0.55, 0.65], 2.3);
  // Sockel mit zwei schmalen Fenstern, darauf der dunkle Schaft und das U nach allen vier Seiten
  F.box(tx, 55.9, tz, 7.5, 2.5, 7.5, C.beton, { skip: 'tb' });
  for (const [y, w] of [[57.6, 8], [58.3, 7.8]]) F.box(tx, y, tz, w, 0.5, w, C.beton, { bottom: true });
  if (near) b.at(tx, 0, tz + 3.75, 0, () => b.sides(7.5, 7.5, () => { for (const u of [-1.65, 1.65]) fenster(u, 56.15, 2.2, 0.75); }));
  F.cyl(tx, 58.7, tz, 1.3, 1.3, 4.6, C.dunkel, { seg: near ? 10 : 6 });
  // Träger vom Schaft zu den vier Zeichen
  for (const [w, d] of [[5.8, 0.5], [0.48, 5.8]]) F.box(tx, w > d ? 61.5 : 61.52, tz, w, 0.5, d, C.dunkel, { bottom: true });
  for (let s = 0; s < 4; s++) b.at(tx, 60.7, tz, s * PI / 2, () => b.at(0, 0, 3.68, 0, () => letterU(b, 5.66, 10.9, 1.9, 0.85)));

  // Der Flügel: zwei helle Gesimse, vier helle Streifen mit Fenstern, oben die Oberlichter als Zacken
  const [fx, fz, fw, fd] = [14.45, -17.5, 30.4, 24];
  const vorn = fz + fd / 2;
  mauer(fx, fz, fw, fd, 39.8);
  const treppe = [4, vorn, 8.7];
  F.box(treppe[0], 0, vorn, treppe[2], fuss, 1.2, C.putz, { skip: 'tbk' });
  F.box(treppe[0], fuss, vorn - 3, treppe[2], 42.6 - fuss, 7.2, C.wall, { skip: 'b' });
  F.box(treppe[0], fuss - 0.32, vorn, treppe[2] + 0.36, 0.64, 1.56, C.beton, { bottom: true, skip: 'k' });
  for (const [y, h] of [[36.8, 0.5], [39.05, 0.8]]) {
    F.box(fx, y, fz, fw + 0.4, h, fd + 0.4, C.platte, { bottom: true });
    F.box(treppe[0], y - 0.01, vorn, treppe[2] + 0.4, h + 0.02, 1.6, C.platte, { bottom: true, skip: 'k' });
  }
  b.at(0, 0, vorn, 0, () => {
    for (const y of [14.6, 10.6, 6.6]) for (const x of [11.2, 15.4]) tief(x, y);
    for (const x of [11.2, 16.05, 20.8, 25.6]) {
      F.box(x, fuss + 0.2, 0.02, 1.7, 15.3, 0.1, C.platte, { skip: 'k', bottom: true });
      for (const y of [32.3, 28.6, 23.2]) fenster(x, y, 1, 1.4, 0.09);
      if (near && x < 25) fenster(x + 1.2, 37.9, 0.7, 0.75, 0.03);
    }
  });
  b.at(treppe[0], 0, vorn + 0.6, 0, () => {
    // die Fenster des Treppenhauses in einer Spalte, links und rechts davon Rippen aus Backstein
    for (const y of [32.4, 29.2, 26.2, 23.2]) fenster(0.1, y, 1.6, y > 32 ? 3.4 : 1.7);
    if (near) for (const u of [-1.6, 1.75]) for (let y = 21.4; y < 36; y += 0.9) F.box(u, y, 0.06, 1.3, 0.5, 0.16, C.wall, { skip: 'k', bottom: true });
  });
  // Terrasse mit Brüstung aus Glas auf dem Treppenhaus
  b.at(treppe[0], 42.6, vorn + 0.5, 0, () => b.sides(8.5, 7, (w) => G.rect(0, 0, 0, w, 2.3, mix(C.pane, FASSADE.frost, 0.45), { beide: true }), 'frl'));
  // Zacken: links senkrecht aus Blech, rechts schräg aus Glas
  const [z0, z1] = [fz - fd / 2 + 1.5, vorn - 1];
  const breit = 20.4 / 7;
  for (let i = 0; i < 7; i++) {
    const x = 9 + i * breit;
    b.dach(() => F.extrude([[x, 39.8], [x + breit - 0.05, 39.8], [x + breit * 0.68, 42.9], [x + 0.1, 42.9]], z0, z1, C.blech, { caps: 'fb' }));
    b.at(x + breit * 0.84 - 0.02, 0, (z0 + z1) / 2, 0, () => G.quad([0.44, 39.95, 0.5 * (z1 - z0) - 0.6], [0.44, 39.95, -0.5 * (z1 - z0) + 0.6], [-0.36, 42.75, -0.5 * (z1 - z0) + 0.6], [-0.36, 42.75, 0.5 * (z1 - z0) - 0.6], mix(C.pane, FASSADE.frost, 0.6)));
  }
  return { w: 62, d: 38, h: 71.6 };
});

// =============================================================================================================
// Erfurt: Domberg – Dom St. Marien und Severikirche nebeneinander über den breiten Domstufen
// =============================================================================================================
/** Gotischer Spitzhelm über quadratischem Turm (Mitte x, z, Seite s) ab y, Helmhöhe h, mit vier Ecktürmchen. */
export function gothicSpire(b, x, z, s, y, h, col, o = {}) {
  const { F } = b;
  const oct = ngon(8, s * 0.62, Math.PI / 8, 0, 0, x, z);
  spire(F, oct, y, y + h, col, { ax: x, az: z, g: [0.9, 1.08], bottom: true });
  if (!b.lod && o.pinnacles !== false) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = x + sx * s * 0.42;
      const pz = z + sz * s * 0.42;
      spire(F, chamfer(1.2, 1.2, 0, px, pz), y - 0.2, y + h * 0.22, col, { ax: px, az: pz });
    }
  }
  F.ball(x, y + h + 0.3, z, 0.35, CITY.gold, { ws: 6, hs: 3 });
}

landmark('erfurterDomberg', {
  places: ['Erfurt'], slot: 'skyline', title: 'Dom und Severi', strahler: 12.8, quader: domstein,
}, (b) => domberg(b, gothicSpire));

// =============================================================================================================
// Würzburg: Festung Marienberg über dem Main, Weinberge am Hang
// =============================================================================================================
const WUE = { wall: 0xeee2c8, stone: 0xc9bb9e, roof: 0xb4553b, vine: 0x7aa54c, soil: 0x9a9560, forest: 0x47763f, copper: 0x7da48e, pane: 0x4f5866 };

landmark('festungMarienberg', { places: ['Würzburg'], slot: 'skyline', far: true, title: 'Festung Marienberg', strahler: 35, bruchstein: [WUE.stone] }, function* (b) {
  const { F, G } = b;
  const near = !b.lod;
  const C = WUE;
  // Berg mit Weinbergen (Zeilen quer zum Hang), Wald an den Seiten und hinter der Festung, wo er wieder abfällt
  const top = 62;
  const ss = (a, b2, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b2 - a)));
    return t * t * (3 - 2 * t);
  };
  const hf = (x, z) => 0.05 + top * ss(6, 126, -z) * (1 - ss(232, 290, -z)) * (1 - ss(95, 150, Math.abs(x)));
  const cf = (x, z) => (Math.abs(x) > 80 + 8 * Math.sin(z / 17) || -z > 124 ? C.forest : C.soil);
  const netz = yield* verkleinert(b, 0.62, gelaende(b, linien([-150, -88, 12], [-88, 88, 16], [88, 150, 12]), linien([0, -126, 10.5], [-126, -290, 16]), hf, cf, (x, z) => 0.95 + 0.14 * rausch(x / 26, z / 26)));
  yield;
  yield* verkleinert(b, 0.62, bewalde(b, netz, [-147, 147, -258, -1], 11, C.forest, { platz: (x, z) => Math.abs(x) < 74 && z < -112 && z > -238 }));
  yield;
  b.xf([0, 0, 0], [0, 0, 0], 0.62, () => {
    reben(b, netz, -72, 72, -12, -112, near ? 6.2 : 9.3, C.vine);
    const y0 = top - 0.5;
    const zc = -175;
    // Äußerer Ring: Bastionen und Mauern
    loft(F, [[chamfer(132, 92, 14, 0, zc), y0 - 6], [chamfer(128, 88, 13, 0, zc), y0 + 6]], C.stone, { g: [0.8, 1.02] });
    // Innere Burg: vier Flügel um den Hof, helle Wände, rote Dächer
    const wing = (x, z, w, d, ax) => {
      F.box(x, y0 + 6, z, w, 14, d, C.wall, { g: [0.86, 1.03] });
      b.gable(x, y0 + 20, z, w, d, 7, C.roof, { axis: ax, oe: 0.3, og: 0.2, ridge: near, giebel: C.wall });
    };
    wing(0, zc + 30, 90, 12, 'x');
    wing(0, zc - 30, 90, 12, 'x');
    wing(-39, zc, 12, 48, 'z');
    wing(39, zc, 12, 48, 'z');
    b.at(0, 0, zc + 36, 0, () => {
      for (let i = 0; i < 16; i++) for (const y of [y0 + 9, y0 + 14.5]) G.rect(-40 + i * 5.33, y, 0.03, 1.5, 2.6, C.pane);
    });
    // Bergfried (rund, mit Haube) und die Marienkirche (Rundbau mit Kuppel) im Hof
    F.cyl(-12, y0 + 6, zc + 4, 6.5, 6.2, 34, C.wall, { seg: near ? 14 : 8, top: false, g: [0.86, 1.04] });
    F.cyl(-12, y0 + 40, zc + 4, 7.0, 7.0, 1.0, C.stone, { seg: near ? 14 : 8, bottom: true });
    F.kuppel(-12, y0 + 41, zc + 4, [[6.4, 0], [6.2, 2.2], [4.6, 4.6], [2.0, 6.6], [0.9, 7.4], [0.9, 9.4], [0.2, 11.4]], C.copper, { seg: near ? 14 : 8, g: [0.88, 1.08] });
    F.cyl(14, y0 + 6, zc - 2, 9, 9, 18, C.wall, { seg: near ? 16 : 10, top: false, g: [0.86, 1.04] });
    F.kuppel(14, y0 + 24, zc - 2, [[9.4, 0], [8.6, 3], [6.4, 6], [3.2, 8.2], [1.4, 9]], C.copper, { seg: near ? 16 : 10, g: [0.88, 1.08] });
    F.cyl(14, y0 + 33, zc - 2, 1.4, 1.3, 3, C.wall, { seg: 6 });
    b.dach(() => F.lathe(14, y0 + 36, zc - 2, [[1.7, 0], [0.2, 3.5]], C.copper, { seg: 6 }));
  });
  return { w: 186, d: 180, h: 70 };
});

// =============================================================================================================
// Heidelberg: Schlossruine aus rotem Sandstein am Waldhang über der Altstadt
// =============================================================================================================
const HDB = { red: 0xb9644e, redDark: 0x94503f, redLight: 0xcd7c62, roof: 0x55545a, forest: 0x47763f, lawn: 0x8ab565, hole: 0x5a3a33, pane: 0x4c5462 };

/** Turmruine: runder Turm ohne Dach (Mauerring mit Innenseite) von y bis y + h, Radius r, Wand t. */
function ruinTower(b, x, y, z, r, h, t, col, a0 = 0, a1 = TAU) {
  const { F } = b;
  const part = a1 - a0 < TAU - 1e-6;
  // (auch der halbe Turm hat eine Ecke genau rechts, dort kehren die Reihen seiner Steine um: lathe, citycore.js)
  const seg = b.lod && !part ? 8 : Math.round((16 * (a1 - a0)) / TAU);
  F.lathe(x, y, z, [[r, 0], [r, h]], col, { seg, a0, a1, top: false, g: [0.84, 1.03] });
  F.lathe(x, y, z, [[r - t, h], [r - t, 0]], HDB.redDark, { seg, a0, a1, top: false });
  F.lathe(x, y + h, z, [[r, 0], [r - t, 0]], HDB.redLight, { seg, a0, a1, top: false });
  if (part) {
    for (const a of [a0, a1]) {
      const s = Math.sin(a);
      const c = Math.cos(a);
      const schnitt = [[x + s * (r - t), y, z + c * (r - t)], [x + s * r, y, z + c * r], [x + s * r, y + h, z + c * r], [x + s * (r - t), y + h, z + c * (r - t)]];
      F.quad(...(a === a0 ? schnitt : schnitt.reverse()), HDB.redDark); // beide Schnittflächen schauen aus der Mauer heraus
    }
  }
}

landmark('heidelbergerSchloss', { places: ['Heidelberg'], slot: 'skyline', far: true, title: 'Schloss', strahler: 25, bruchstein: [HDB.red, HDB.redDark, HDB.redLight], nah: true }, function* (b) {
  const { F, G } = b;
  const near = !b.lod;
  const C = HDB;
  // Waldhang (Königstuhl): steigt zur Schlossterrasse (44 m), hinter dem Schloss weiter zum Kamm und fällt dahinter ab
  const ss = (a, b2, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b2 - a)));
    return t * t * (3 - 2 * t);
  };
  const seite = (von, x) => 1 - ss(von, 160, Math.abs(x));
  // eben auf 44 m zwischen 40 und 132 m Tiefe (die Terrasse), dahinter weiter hinauf zur runden Kuppe bei 108 m
  const hf = (x, z) => 0.05 + (44 * ss(4, 40, -z) * seite(110, x) + 64 * ss(128, 236, -z) * seite(8, x) * (0.9 + 0.2 * rausch(x / 45, z / 45))) * (1 - ss(262, 320, -z));
  const cf = (x, z) => (Math.abs(x) < 88 && -z > 38 && -z < 132 ? C.lawn : C.forest);
  const netz = yield* verkleinert(b, 0.62, gelaende(b, linien([-160, -88, 12], [-88, 88, 22], [88, 160, 12]), linien([0, -38, 7.6], [-38, -132, 24], [-132, -262, 13], [-262, -320, 20]), hf, cf, (x, z) => 0.95 + 0.14 * rausch(x / 26, z / 26)));
  yield;
  // (am oberen Rand der Böschung bleiben die Kronen weg, sonst stünden sie vor den Fassaden)
  yield* verkleinert(b, 0.62, bewalde(b, netz, [-158, 158, -270, -1], 11.5, C.forest, { platz: (x, z) => (Math.abs(x) < 94 && z < -28 && z > -140) }));
  yield;
  b.xf([0, 0, 0], [0, 0, 0], 0.62, () => {
    const y0 = 44;
    // Mauer der Terrasse
    F.box(0, y0 - 18, -44, 150, 18, 2.4, C.redDark, { g: [0.8, 1] });
    // Friedrichsbau: Schaufassade mit zwei Zwerchgiebeln und Dach
    F.box(-30, y0, -62, 34, 22, 16, C.red, { g: [0.84, 1.03] });
    b.gable(-30, y0 + 22, -62, 34, 16, 11, C.roof, { axis: 'x', oe: 0.3, og: 0.3, ridge: near });
    for (const s of [-1, 1]) b.at(-30 + s * 17, 0, -62, (s * Math.PI) / 2, () => F.extrude([[-8, y0 + 22], [8, y0 + 22], [0, y0 + 33]], -0.3, 0, C.red));
    b.at(-30, 0, -54, 0, () => {
      for (const x of [-8.5, 8.5]) b.at(x, 0, 0, 0, () => voluteGable(b, 9, y0 + 22, 9, 3, C.red));
      for (let i = 0; i < 6; i++) for (const y of [y0 + 3, y0 + 9.5, y0 + 16]) G.rect(-14 + i * 5.6, y, 0.03, 2.2, 4.2, C.pane);
    });
    // Ottheinrichsbau: Fassade ohne Dach, Fensterlöcher, dahinter Himmel
    b.at(6, 0, -60, 0, () => {
      const holes = [];
      for (let i = 0; i < 5; i++) for (const y of [y0 + 4, y0 + 11, y0 + 18]) holes.push(arch(-11 + i * 5.5, 2.4, y, 4.6, near ? 6 : 4));
      F.extrude([[-14, y0], [14, y0], [14, y0 + 25], [-14, y0 + 25]], -1.4, 0, C.redLight, { holes, g: [0.86, 1.04] });
    });
    for (const s of [-1, 1]) F.box(6 + s * 13.3, y0, -68.45, 1.4, 21, 14.1, C.red, { g: [0.84, 1.02] });
    // Glockenturm: unten viereckig, oben achteckig mit dunklem Helm
    F.box(-56, y0, -66, 11, 30, 11, C.red, { g: [0.84, 1.03] });
    prism(F, ngon(8, 5.4, Math.PI / 8, 0, 0, -56, -66), y0 + 30, y0 + 40, C.redLight);
    F.kuppel(-56, y0 + 40, -66, [[5.6, 0], [4.0, 3], [1.4, 6], [1.0, 8], [0.2, 11]], C.roof, { seg: 8, a0: Math.PI / 8, bottom: true });
    // Gesprengter Turm: halber Rundturm, das abgesprengte Stück liegt im Graben
    ruinTower(b, 48, y0 - 16, -60, 10, 34, 3.2, C.red, -0.375 * Math.PI, 0.875 * Math.PI);
    b.xf([56, y0 - 18, -46], [0.5, 0.3, 0.9], 1, () => F.box(0, 0, 0, 9, 7, 5, C.redDark, { g: [0.8, 1] }));
    // Dicker Turm (ohne Dach) und Englischer Bau als Ruine
    ruinTower(b, -74, y0 - 4, -52, 9, 26, 3.4, C.red);
    b.at(28, 0, -66, 0, () => {
      const holes = [];
      for (let i = 0; i < 3; i++) for (const y of [y0 + 3, y0 + 10]) holes.push(arch(-6 + i * 6, 2.6, y, 4.8, near ? 6 : 4));
      F.extrude([[-9, y0], [9, y0], [9, y0 + 17], [-9, y0 + 17]], -1.2, 0, C.red, { holes, g: [0.86, 1.04] });
    });
  });
  return { w: 198, d: 198, h: 78, mitte: 40 };
});

// =============================================================================================================
// Mainz: Dom St. Martin – roter Sandstein, sechs Türme, der große Westturm mit gestufter Barockhaube
// =============================================================================================================
const MZ = { red: 0xb7644f, redLight: 0xc97a62, redDark: 0x985140, copper: 0x86a598, roof: 0x4b4c53, roofDark: 0x373944, pane: 0x4d5462, gold: 0xe0b552 };

/** Romanischer Rundturm (Treppenturm) mit Kegeldach: Mitte (x, z), Radius r, Schaft bis y1, Kegel ch hoch. */
function stairTower(b, x, z, r, y1, ch, col, roof) {
  const { F } = b;
  const seg = b.lod ? 8 : 12;
  F.cyl(x, 0, z, r, r * 0.96, y1, col, { seg, top: false, g: [0.86, 1.03] });
  F.cyl(x, y1, z, r + 0.35, r + 0.35, 0.6, MZ.redLight, { seg, bottom: true });
  b.dach(() => F.lathe(x, y1 + 0.6, z, [[r + 0.25, 0], [0.12, ch]], roof, { seg }));
}

landmark('mainzerDom', { places: ['Mainz'], slot: 'skyline', title: 'Dom St. Martin', strahler: 0, quader: [MZ.red, MZ.redLight] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const C = MZ;
  b.xf([0, 0, 0], [0, 0, 0], 0.8, () => {
    const zc = -25.5;
    // Die helle Laibung sitzt als einfache Steinfläche hinter der Scheibe.
    // So bleibt auch mit der Galerie Platz für alle Fenster in beiden Modellen.
    const fenster = (x, y, w, h, rand = 0, n = near ? 6 : 4) => {
      const flach = { caps: 'f', sides: false };
      if (rand) F.extrude(arch(x, w + 2 * rand, y - rand, h + 2 * rand, n), 0.005, 0.015, C.redLight, flach);
      G.extrude(arch(x, w, y, h, n), 0.02, 0.04, C.pane, { ...flach, g: [1.1, 0.75] });
    };
    // Langhaus längs x: Seitenschiffe, Obergaden mit Satteldach, Rundbogenfenster
    // Das westliche Querhaus beginnt bei x = −32. Bis dort müssen Wände und Dach durchlaufen.
    F.box(-0.5, 0, zc, 63, 16, 40, C.red, { g: [0.84, 1.02] });
    F.box(-0.5, 15.4, zc, 63.6, 0.8, 40.8, C.redLight);
    b.gable(-0.5, 16, zc, 63, 40, 4, C.copper, { axis: 'x', oe: 0.3, og: 0.1, ridge: false });
    F.box(-0.5, 16, zc, 63, 14, 16, C.red, { g: [0.88, 1.03] });
    b.gable(-0.5, 30, zc, 63, 16, 9, C.roof, { axis: 'x', oe: 0.3, og: 0.1, ridge: near, giebel: C.red });
    // Die Straße führt an einer Langseite entlang. Fenster und Wandstreifen
    // sitzen auf dieser Seite und an den beiden sichtbaren Stirnseiten.
    const streifen = (x, y, w, h, tiefe) => {
      if (near) F.box(x, y, tiefe / 2, w, h, tiefe, C.redLight, { skip: y ? 'k' : 'kb' });
      else G.rect(x, y, tiefe * 0.6, w, h, C.redLight);
    };
    b.at(0, 0, zc + 20, 0, () => {
      for (let x = -24.5; x <= 24.5; x += 7) streifen(x, 0, 1, 15.35, 0.38);
      for (let x = -21; x <= 28; x += 7) {
        fenster(x, 3.8, 3.5, 9.5, 0.35);
        if (near) G.rect(x, 3.8, 0.07, 0.22, 9, C.redLight);
      }
      streifen(0, 2.6, 55, 0.6, 0.24);
    });
    b.at(0, 0, zc + 8, 0, () => {
      for (let i = 0; i < 9; i++) fenster(-28 + i * 7, 20, 2.0, 5.5, 0.25);
      streifen(0, 27, 60, 0.55, 0.28);
      for (let x = -17.5; x <= 17.5; x += 7) streifen(x, 18.6, 0.7, 8.4, 0.21);
    });
    // Westen (links): Querhaus, Kleeblattchor, großer Vierungsturm mit gestufter Haube
    const wx = -40;
    F.box(wx, 0, zc, 16, 30, 50, C.red, { g: [0.84, 1.03] });
    b.gable(wx, 30, zc, 16, 50, 8, C.roof, { axis: 'z', oe: 0.3, og: 0.3, ridge: near });
    for (const s of [-1, 1]) b.at(wx, 0, zc + s * 25, s > 0 ? 0 : Math.PI, () => {
      F.extrude([[-8, 30], [8, 30], [0, 38]], -0.3, 0, C.red);
      if (s < 0) return; // Auch der rückwärtige Giebel schließt das Dach.
      fenster(0, 12, 4, 11, 0.35);
      for (const x of [-6.6, 6.6]) streifen(x, 0, 1.12, 29.8, 0.38);
      for (const y of [9.5, 25.8]) streifen(0, y, 12, 0.7, 0.25);
      if (near) G.rect(0, 12, 0.08, 0.25, 10.6, C.redLight);
      // Zum Leichhof drei kleine Fenster im Giebel, das mittlere höher.
      for (const x of [-2.4, 0, 2.4]) fenster(x, 30.7, 1.3, x ? 2.4 : 4);
    });
    // Von der Straße aus sieht man sechs der acht Seiten des Westchors.
    // Wand und Dach erhalten jeweils einen eigenen Umriss mit derselben Teilung.
    const rundung = () => halfDisc(9, 8, 0, 0, 1).map(([x, z]) => [wx - 8 - z, zc + x]);
    prism(F, rundung(), 0, 26, C.red, { g: [0.84, 1.02] });
    const westchor = rundung();
    for (let i = 1; i <= 6; i++) {
      const [x, z] = westchor[i - 1];
      const [x2, z2] = westchor[i];
      b.at((x + x2) / 2, 0, (z + z2) / 2, Math.atan2(z2 - z, x - x2), () => {
        for (const u of [-0.87, 0.87]) fenster(u, 21.8, 1.16, 2.85, near ? 0.14 : 0, near ? 4 : 3);
        for (const y of [21.15, 25.25]) streifen(0, y, 3.55, 0.42, 0.17);
      });
    }
    b.dach(() => spire(F, westchor, 25.96, 29.6, C.roof, { ax: wx - 8, az: zc, bottom: false }));
    // Über dem Chordach sitzt das Radfenster. Der Giebel schließt hinten
    // an den Vierungsturm an, die drei Fenster am Querhaus bleiben frei.
    b.at(wx - 10, 0, zc, -Math.PI / 2, () => {
      F.box(0, 25.7, -3.2, 13.5, 3.8, 6.4, C.red, { skip: 't' });
      b.gable(0, 29.5, -3.2, 13.5, 6.4, 6.8, C.roof, { axis: 'z', oe: 0.32, og: 0.35, ridge: false, giebel: C.red });
      const seg = near ? 24 : 12;
      F.disc(0, 32.4, 0.04, 2.15, C.redLight, { seg });
      G.disc(0, 32.4, 0.08, 1.88, C.pane, { seg });
      if (near) {
        for (let i = 0; i < 12; i++) {
          const a = (i + 0.5) * TAU / 12;
          b.xf([0, 32.4, 0.12], [0, 0, a], 1, () => F.rect(0, 0.38, 0, 0.16, 1.52, C.redLight));
        }
        F.disc(0, 32.4, 0.16, 0.45, C.redLight, { seg: 12 });
      }
    });
    b.at(wx - 8, 0, zc, -Math.PI / 2, () => {
      for (const side of [-1, 1]) {
        for (const x of [13, 21]) streifen(side * x, 0, 1.1, 29, 0.37);
        const seg = near ? 18 : 10;
        F.disc(side * 17, 19, 0.015, 2.98, C.redLight, { seg });
        F.disc(side * 17, 19, 0.04, 2.45, C.pane, { seg });
        for (const y of [10, 25.8]) streifen(side * 17, y, 13.8, 0.7, 0.24);
      }
    });
    // Westturm vom Leichhof. Das Achteck beginnt im Dach des Querhauses.
    // Über dem breiten Glockengeschoss wird der steinerne Helm zweimal schmaler.
    const eck = { seg: 8, a0: Math.PI / 8, facet: true, bottom: true };
    const schaft = [[9.5, 0], [9.5, 10.2], [9.9, 10.9], [9.5, 11.6], [9.5, 15.8], [9.9, 16.5], [9.5, 17.2], [9.5, 26], [10, 26.6]];
    const helm = [[6.2, 28.5], [6.2, 35.6], [3.1, 37.5], [3.1, 42.8], [1.2, 44.6], [0.22, 50]];
    F.lathe(wx, 30, zc, [...schaft, ...helm], [C.red, C.redLight, C.redLight, C.red, C.redLight, C.redLight, C.red, C.redLight, C.redDark, C.red, C.redDark, C.red, C.redDark, C.red], eck);
    const seiten = near ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
    const bogen = (x, y, w, h) => G.extrude(arch(x, w, y, h, 4), 0.02, 0.03, C.pane, { caps: 'f', sides: false });
    for (const i of seiten) {
      const a = i * Math.PI / 4;
      const wand = (r, fn) => {
        const d = r * Math.cos(Math.PI / 8);
        b.at(wx + Math.sin(a) * d, 0, zc + Math.cos(a) * d, a, fn);
      };
      wand(9.5, () => {
        for (const x of [-1.6, 1.6]) fenster(x, 48, 2.35, 6.6);
        if (near) for (const x of [-2, 0, 2]) {
          bogen(x, 42, 1.25, 3);
          bogen(x, 37, 1.45, 2.7);
        }
        if (near && i === -1) goldDial(b, 0, 55.1, 0.94, C.gold, C.pane);
      });
      if (near) {
        wand(6.2, () => fenster(0, 59, 2.3, 5.9));
        wand(3.1, () => bogen(0, 68, 1.15, 4.1));
      }
    }
    F.ball(wx, 80.4, zc, 0.6, C.gold, { ws: 5, hs: 3 });
    // Die beiden schlanken Achtecke flankieren die Galerie am Westchor.
    // Über den zwei Fensterreihen sitzt ein schmaler Aufsatz mit Kupferhaube.
    const r = 2.3;
    const profil = [[r, 0], [r, 42], [1.4, 43.1], [1.4, 47.6], [0.42, 48.5], [0.19, 49.5]];
    const farben = [C.red, C.redDark, C.red, C.copper, C.redDark];
    for (const s of [-1, 1]) {
      const x = wx - 9.95, z = zc + s * 10.72;
      F.lathe(x, 0, z, profil, farben, { ...eck, bottom: false });
      for (const i of near ? [-2, -1, 0] : [-2, 0]) {
        const a = i * Math.PI / 4;
        b.at(x, 0, z, a, () => {
          const d = r * Math.cos(Math.PI / 8);
          const oben = 1.4 * Math.cos(Math.PI / 8);
          const flach = { caps: 'f', sides: false };
          F.extrude(arch(0, 0.62, 44.1, 2.45, 3), oben, oben + 0.03, C.pane, flach);
          if (near) for (const y of [32, 37]) F.rect(0, y, d + 0.025, 1.76, 0.4, C.redLight);
          for (const y of [33.45, 38.45]) {
            F.extrude(arch(0, 1.16, y, 2.4, near ? 4 : 3), d, d + 0.03, C.pane, flach);
            if (near) F.rect(0, y, d + 0.052, 0.15, 2.25, C.redLight);
          }
        });
      }
    }
    // Osten (rechts): Apsis, achteckiger Vierungsturm mit Spitzhelm
    const ex = 36;
    F.box(ex, 0, zc, 12, 30, 34, C.red, { g: [0.84, 1.03] });
    b.gable(ex, 30, zc, 12, 34, 7, C.roof, { axis: 'z', oe: 0.3, og: 0.3, ridge: near, giebel: C.red });
    prism(F, ngon(8, 8.2, Math.PI / 8, 0, 0, ex, zc), 30, 46, C.red, { g: [0.88, 1.04], bottom: true });
    if (near) for (const i of [0, 1, 2, 3, 5, 6, 7]) {
      const a = (i / 8) * TAU;
      b.at(ex + Math.sin(a) * 7.55, 0, zc + Math.cos(a) * 7.55, a, () => fenster(0, 38, 1.6, 4.4, 0.2));
    }
    spire(F, ngon(8, 8.6, Math.PI / 8, 0, 0, ex, zc), 46, 62, C.roof, { ax: ex, az: zc, g: [0.88, 1.08], bottom: true });
    F.ball(ex, 62.4, zc, 0.5, C.gold, { ws: 6, hs: 3 });
    // Die Vorlagen und Rundbogenfenster am Ostchor sitzen auf den gleichen
    // Flächen wie die Apsis. Die Teilung bleibt auch im Fernmodell erhalten.
    const chor = halfDisc(8, 8, ex + 6, zc, 1).map(([x, z]) => [ex + 6 + (z - zc), -(x - (ex + 6)) + zc]);
    prism(F, chor, 0, 24, C.red, { g: [0.84, 1.02] });
    for (let i = 0; i < chor.length - 1; i++) {
      const [x, z] = chor[i];
      const [x2, z2] = chor[i + 1];
      b.at((x + x2) / 2, 0, (z + z2) / 2, Math.atan2(z2 - z, x - x2), () => {
        if (i > 0 && i < 7) fenster(0, 7, 1.38, 9.5, 0.18);
        for (const y of [5, 18.5, 22.4]) streifen(0, y, 3.08, 0.52, 0.22);
        if (near) G.rect(0, 19.5, 0.04, 0.84, 2.48, C.pane);
      });
    }
    // Die beiden runden Treppentürme bleiben am Ostchor.
    for (const s of [-1, 1]) {
      stairTower(b, ex + 6.5, zc + s * 14, 3.0, 36, 8, C.redLight, C.roof);
    }
  });
  return { w: 92, d: 42, h: 65 };
});

// =============================================================================================================
// Wiesbaden: Kurhaus – Säulenportikus mit Giebel, flache Kuppel, Rundbogen über dem Eingang
// =============================================================================================================
const WI = { stone: 0xeee5d2, shade: 0xd9cdb5, column: 0xf6f1e6, copper: 0x7aa892, pane: 0x4d5868, door: 0x5a4a3c, gold: 0xdcb354 };

/** Kurhaus nach der Platzansicht in plan/ORTE.md. Unter dem einzigen großen Bogen
 * liegen drei Türen, seitlich hohe gerade Fenster mit Sturz und Fensterbank. */
function kurhausFront(b, zf) {
  const { F, G } = b;
  const band = (x, y, w, h, tiefe, farbe) => {
    if (b.lod) G.rect(x, y, 0.075, w, h, farbe);
    else F.box(x, y, tiefe / 2, w, h, tiefe, farbe, { skip: y === 0 ? 'kb' : 'k' });
  };
  const fenster = (x, y, w, h, licht, rahmen = false) => {
    G.rect(x, y, 0.035, w, h, WI.pane, { licht });
    band(x, y + h, w + 0.8, 0.28, 0.35, WI.shade);
    if (!b.lod) {
      band(x, y - 0.26, w + 0.56, 0.26, 0.25, WI.shade);
      // An der Platzseite schließen flache Steinrahmen an Sturz und Fensterbank an.
      if (rahmen) for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.13), y, 0.11, 0.26, h, 0.22, WI.shade, { skip: 'bkt' });
      G.rect(x, y, 0.07, 0.13, h, WI.door);
      if (h > 4) G.rect(x, y + h * 0.62, 0.09, w, 0.16, WI.door);
    }
  };
  b.at(0, 0, zf, 0, () => {
    for (const x of [-10.8, 10.8]) fenster(x, 3.2, 2.45, 4.55, false);
    for (const x of [-5.4, 0, 5.4]) {
      G.rect(x, 2.35, 0.035, 3.28, 5.6, WI.door);
      if (!b.lod) for (const s of [-1, 1]) G.rect(x + s * 0.75, 2.65, 0.064, 1.28, 4.45, WI.pane, { licht: true });
    }
    band(0, 8.25, 16, 0.56, 0.48, WI.shade);
    G.extrude(halfDisc(6.6, b.lod ? 8 : 16, 0, 10, 1), 0.01, 0.035, WI.pane, { caps: 'f', sides: false, licht: true });
    if (!b.lod) {
      for (let i = -4; i <= 4; i++) G.rect(i * 1.35, 10, 0.062, 0.14, Math.sqrt(6.6 ** 2 - (i * 1.35) ** 2), WI.door);
      for (const y of [2, 4]) G.rect(0, 10 + y, 0.082, 2 * Math.sqrt(6.6 ** 2 - y ** 2), 0.14, WI.door);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = s * (19.2 + i * 5.6);
        fenster(x, 1.4, 2.7, 6.25, true, true);
        // Oben schmale, flache Rahmen. Von den Reliefs dazwischen nur die runden Umrisse.
        if (b.lod) fenster(x, 10, 2.22, 3.22, b.brennt(x, 10));
        else {
          F.rect(x, 9.7, 0.025, 2.8, 3.82, WI.shade);
          G.rect(x, 10, 0.05, 2.22, 3.22, WI.pane, { licht: b.brennt(x, 10) });
          G.rect(x, 10, 0.08, 0.13, 3.22, WI.door);
          if (i > 0 && i < 6) {
            F.disc(x + s * 2.8, 12, 0.12, 1.14, WI.shade, { seg: 8 });
            F.disc(x + s * 2.8, 12, 0.16, 0.93, WI.column, { seg: 8 });
          }
        }
      }
      band(s * 38.25, 0, 43.5, 0.82, 0.42, WI.shade);
      band(s * 38.25, 14.8, 43.5, 0.36, 0.33, WI.column);
    }
  });
  for (const s of [-1, 1]) b.at(s * 60, 0, zf - 13, s * Math.PI / 2, () => {
    band(0, 0, 26, 0.82, 0.42, WI.shade);
    band(0, 14.8, 26, 0.36, 0.33, WI.column);
    // Von der Seite sind die schmalen Eckfenster und über dem niedrigeren Dach
    // das Fensterband des Saals zu sehen (Luftbild vom Bowling Green).
    fenster(-9.25 * s, 2.8, 2.04, 5.2, false);
    fenster(-9.25 * s, 10.1, 1.94, 2.2, b.brennt(0, 10));
    band(0, 17.72, 26, 0.46, 0.32, WI.shade);
    for (const x of [-4.6, 0, 4.6]) {
      fenster(x, 2.1, 3.42, 8.44, b.brennt(x, 2.1));
      for (const i of [-1, 0, 1]) G.rect(x + i * 1.2, 15.74, 0.04, 0.88, 1.42, WI.pane);
    }
  });
  // Der obere Sims ragt seitlich über die verdeckte Parkfront hinaus.
  if (!b.lod) b.at(0, 0, zf - 32, Math.PI, () => band(0, 21.8, 44, 0.5, 0.38, WI.shade));
}

landmark('kurhaus', { places: ['Wiesbaden'], slot: 'square', title: 'Kurhaus', strahler: 0, quader: [WI.stone] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const C = WI;
  b.xf([0, 0, 0], [0, 0, 0], 0.62, () => {
    const zf = -10;
    // Freitreppe, Portikus mit sechs Säulen und Giebel
    // Fünf Stufen vor dem Podest. Die oberste Kante lag früher über der zweiten Stufe.
    const podest = zf + 7.8, tritt = 0.42;
    for (let i = 0; i < 5; i++) {
      F.box(0, 0, podest + (4.5 - i) * tritt, 34 - i * 0.4, 2.35 * (i + 1) / 6, tritt + 0.012, C.shade, { skip: 'b' });
    }
    F.box(0, 0, zf + 3.9, 32, 2.35, 7.8, C.shade, { skip: 'b' });
    for (let i = 0; i < 6; i++) {
      const x = -13.5 + i * 5.4;
      F.cyl(x, 2.35, zf + 6.4, 1.15, 1.0, 15.2, C.column, { seg: near ? 12 : 6, top: false, g: [0.9, 1.04] });
      F.box(x, 17.4, zf + 6.4, 2.8, 0.9, 2.8, C.column);
      if (near) {
        F.box(x, 2.35, zf + 6.4, 2.66, 0.76, 2.66, C.column, { skip: 'b' });
        for (const s of [-1, 1]) G.disc(x + s * 1.1, 17.57, zf + 7.83, 0.42, C.shade, { seg: 8 });
      }
    }
    F.box(0, 18.3, zf + 3.6, 33, 2.4, 7.8, C.stone);
    b.dach(() => F.extrude([[-16.5, 20.7], [16.5, 20.7], [0, 27.4]], zf - 0.4, zf + 7.5, C.stone, { crease: 2 }));
    if (near) {
      for (const y of [18.3, 20.44]) F.box(0, y, zf + 7.69, 33, 0.26, 0.38, C.column, { skip: 'k' });
      // Die ganze Stirn des Frieses spiegelt gleich. Die Schrift nutzt die volle Auflösung
      // ihres Atlasfelds, die beiden Seiten setzen denselben Stein bis zur Kante fort.
      const fries = mix(C.shade, C.door, 0.26);
      G.rect(0, 18.53, zf + 7.54, 19, 1.95, fries, { uv: atlasUV('s:kurhaus') });
      for (const s of [-1, 1]) G.rect(s * 13, 18.53, zf + 7.54, 7, 1.95, fries);
      // Kartusche mit geschwungenem Rand. Kleine Voluten statt der einzelnen Gravuren.
      b.xf([0, 23.29, zf + 7.52], [0, 0, 0], [0.82, 1, 1], () => {
        F.disc(0, 0, 0, 2.34, C.shade, { seg: 16 });
        for (const s of [-1, 1]) for (const y of [-1.25, 0, 1.25]) {
          F.disc(s * (y ? 2 : 2.36), y, 0.03, 0.66, C.shade, { seg: 6 });
        }
        F.disc(0, 0, 0.09, 1.82, C.column, { seg: 14 });
      });
    }
    // Haupthaus hinter dem Portikus, Kuppel mit Laterne
    F.box(0, 0, zf - 16, 44, 24, 32, C.stone, { g: [0.86, 1.02] });
    F.box(0, 23.4, zf - 16, 44.8, 1.0, 32.8, C.shade);
    kurhausFront(b, zf);
    F.cyl(0, 24.4, zf - 18, 11, 11, 4, C.stone, { seg: near ? 20 : 10, top: false });
    F.kuppel(0, 28.4, zf - 18, [[11.6, 0], [11.0, 2.2], [9.2, 4.6], [6.2, 6.8], [3.0, 8.0], [2.0, 8.3]], C.copper, { seg: near ? 20 : 10, g: [0.88, 1.08], bottom: true });
    F.cyl(0, 36.7, zf - 18, 1.8, 1.7, 2.4, C.column, { seg: 8 });
    F.kuppel(0, 39.1, zf - 18, [[2.2, 0], [1.4, 1.2], [0.2, 2.6]], C.copper, { seg: 8, bottom: true });
    F.ball(0, 41.9, zf - 18, 0.4, C.gold, { ws: 6, hs: 3 });
    // Die Flügel enden bei ±50 direkt an den Eckpavillons.
    for (const s of [-1, 1]) {
      F.box(s * 36, 0, zf - 12, 28, 16, 24, C.stone, { g: [0.86, 1.02] });
      F.box(s * 36, 15.5, zf - 12, 28.6, 0.9, 24.6, C.shade);
      if (near) {
        for (let x = -13; x <= 13; x += 2.2) F.cyl(s * 36 + x, 16.4, zf + 0.1, 0.25, 0.22, 1.1, C.column, { seg: 4, top: false });
        F.box(s * 36, 17.5, zf + 0.1, 28, 0.3, 0.5, C.column);
      } else F.box(s * 36, 16.4, zf + 0.1, 28, 1.4, 0.5, C.column, { skip: 'b' });
      F.box(s * 55, 0, zf - 13, 10, 19, 26, C.stone, { g: [0.86, 1.02] });
      b.hip(s * 55, 19, zf - 13, 10, 26, 4, C.copper, { oe: 0.4 });
    }
  });
  return { w: 74.4, d: 26, h: 26 };
});

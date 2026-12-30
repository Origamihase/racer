// Caorle, wie man es vom Domplatz aus sieht: links der schlichte Dom mit drei Eingängen, rechts davor der runde Campanile mit
// seinem Kegeldach. Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, klinker } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon } from './wahrzeichen-formen.js';
import { rundum } from './ortsbild-kirchen.js';

const GRAD = Math.PI / 180;
const TURM = mix(mix(STEIN.sandstein, STEIN.bruch, 0.24), FASSADE.ziegel, 0.3);
const DOM = mix(mix(mix(STEIN.sandstein, STEIN.bruch, 0.2), STEIN.kalk, 0.38), FASSADE.ziegel, 0.12);
const KALK = mix(STEIN.kalk, STEIN.bruch, 0.12); // die groben Blöcke aus Istrien am Fuß des Turms
const PLATTEN = mix(STEIN.grauwacke, FASSADE.kiesel, 0.9);
const FARBE = {
  zier: mix(TURM, FASSADE.ziegelrot, 0.35), hell: mix(STEIN.kalk, FASSADE.weiss, 0.3), loch: mix(STEIN.bruch, P.ink, 0.8), kegel: mix(FASSADE.ziegelrot, DECKE.braun, 0.6),
  dach: mix(mix(DECKE.moench, DECKE.braun, 0.55), DECKE.dunkelrot, 0.2), traufe: mix(DECKE.braun, FASSADE.ziegelrot, 0.4), gruen: mix(mix(P.patina, STEIN.bruch, 0.45), P.ink, 0.4), platte: mix(DECKE.kupfer, STEIN.kalk, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4),
};

const TZ = -4.7; // die Mitte des Turms
const FZ = -7.4; // die Front des Doms

/** Der Campanile: 28 m runder Schaft, 1,5 m Sockel, 10 m Kegel, dazu Kreuz und Fahne (Maße aus der italienischen Wikipedia). */
function campanile(b) {
  const { F, lod } = b;
  const { zier, hell, loch, kegel, eisen } = FARBE;
  const N = lod ? 16 : 24;
  const halb = Math.PI / N;
  const R = y => 3.45 - (y / 28) * 0.2;
  const flaeche = r => r * Math.cos(halb); // Abstand der Mitte einer Fläche von der Achse
  // gedreht: Kanten bei 0°, 15° … Dann liegen die Paare aus zwei Bögen auf zwei Flächen
  // (genau vorn und hinten liegt immer eine Ecke, dort kehrt der Verband der Backsteine um)
  const kranz = (r, gedreht = false) => {
    const pts = ngon(N, r, Math.PI / 2 + (gedreht ? 0 : halb));
    return gedreht ? pts : [...pts.slice(0, N / 2), [0, -flaeche(r)], ...pts.slice(N / 2), [0, flaeche(r)]];
  };
  const smooth = 0.8;
  const zone = (y0, y1, gedreht) => loft(F, [[kranz(R(y0), gedreht), y0], [kranz(R(y1), gedreht), y1]], TURM, { top: false, smooth, g: [0.95, 1.04] });
  const paar = !lod;
  zone(0, 9.66, false);
  zone(9.66, 12.4, paar);
  zone(12.4, 16.3, false);
  zone(18.5, 23.4, false);
  zone(23.4, 28, paar);

  /** Umlaufender Streifen, der vorsteht. */
  const band = (y, h, vor, farbe) => loft(F, [[kranz(R(y) + vor), y], [kranz(R(y) + vor), y + h]], farbe, { bottom: true, smooth });
  /** Schräg gestellte Ziegel unter einem Streifen. */
  const zahnreihe = (y, vor) => { if (!lod) rundum(b, 48, R(y) + vor, () => F.tri([-0.17, 0.2 + y, 0], [0, y, 0], [0.17, 0.2 + y, 0], zier), 0.03); };
  const auf = (grad, r, fn) => b.at(0, 0, 0, grad * GRAD, () => b.at(0, 0, r, 0, fn));
  const bogen = (y, w, h, farbe = loch, z = 0.02) => F.extrude(arch(0, w, y, h, lod ? 3 : 6), z, z + 0.006, farbe, { caps: 'f', sides: false });

  // Der Fuß aus hellen Blöcken: rechts herum, nach vorn läuft er in Stufen aus
  for (let i = 0; i < N; i++) {
    const g = i * (360 / N);
    const h = g < 10 || g > 215 ? 0 : g < 25 ? 2.3 : g < 40 ? 3.4 : 4;
    if (h) auf(g, 0, () => {
      const r = R(0) + 0.05;
      const w = r * Math.sin(halb);
      const z = r * Math.cos(halb);
      F.quad([-w, 0, z], [w, 0, z], [w * 0.995, h, z - 0.01], [-w * 0.995, h, z - 0.01], KALK);
      if (!lod) F.quad([-w, h, z - 0.01], [w, h, z - 0.01], [w, h, z - 0.12], [-w, h, z - 0.12], KALK);
    });
  }
  auf(105, flaeche(R(2.2)), () => bogen(2, 0.75, 1.2, loch, 0.08));
  auf(90, flaeche(R(7.2)), () => bogen(6.8, 0.55, 1.2));

  // Viertes Geschoss: vier Fensterpaare, darüber acht einzelne Fenster
  const doppel = (y, h, w) => {
    for (const g of [0, 90, 180, 270]) {
      if (lod) { auf(g, flaeche(R(y)), () => bogen(y, w * 1.9, h)); continue; }
      for (const s of [-1, 1]) auf(g + s * 7.5, flaeche(R(y)), () => bogen(y, w, h, loch, 0.014));
      auf(g, R(y), () => {
        F.cyl(0, y, 0.02, 0.085, 0.075, h - 0.55, hell, { seg: 6, top: false });
        F.box(0, y + h - 0.6, 0.02, 0.26, 0.2, 0.24, hell, { bottom: true });
        F.box(0, y - 0.14, -0.02, 2 * w + 0.35, 0.14, 0.2, hell, { skip: 'k', bottom: true });
      });
    }
  };
  zahnreihe(9.5, 0.09);
  band(9.7, 0.14, 0.12, zier);
  doppel(10.05, 1.5, 0.66);
  for (let i = 0; i < 8; i++) auf(i * 45, flaeche(R(13.8)), () => bogen(13.1, 0.6, 1.45));

  // Die Loggia: 24 Bögen auf hellen Säulen, je zwei offen, einer zugemauert
  zahnreihe(16.0, 0.12);
  band(16.2, 0.26, 0.2, hell);
  const innen = R(17) - (lod ? 0.12 : 0.42);
  loft(F, [[kranz(innen, true), 16.46], [kranz(innen, true), 18.6]], TURM, { top: false, smooth });
  rundum(b, 24, 0, i => {
    const offen = i % 3 !== 1;
    const r = R(17.4) * Math.cos(Math.PI / 24);
    const w = 2 * R(17.4) * Math.sin(Math.PI / 24);
    if (offen) F.rect(0, 16.46, (lod ? r + 0.02 : innen * Math.cos(Math.PI / 24) + 0.02), lod ? w * 0.7 : w * 0.86, 1.8, loch);
    if (lod) return;
    const a = w * 0.37;
    const zwickel = [[-w / 2, 17.62], [-a, 17.62], ...Array.from({ length: 7 }, (_, k) => [-Math.cos((k * Math.PI) / 6) * a, 17.95 + Math.sin((k * Math.PI) / 6) * a]), [a, 17.62], [w / 2, 17.62], [w / 2, 18.55], [-w / 2, 18.55]];
    F.extrude(zwickel, r - 0.42, r, TURM, { caps: 'f' });
    b.at(-w / 2, 0, r - 0.12, 0, () => {
      F.cyl(0, 16.46, 0, 0.085, 0.075, 0.98, hell, { seg: 5, top: false });
      F.box(0, 17.42, 0, 0.24, 0.22, 0.3, hell, { bottom: true });
    });
  }, 7.5 * GRAD);
  for (let i = 0; i < 8; i++) auf(i * 45, flaeche(R(21)), () => bogen(20.4, 0.6, 1.5));

  // Der Zickzackstreifen unter der Glockenstube
  band(23.5, 0.12, 0.08, zier);
  if (!lod) rundum(b, 48, R(23.2) + 0.03, () => F.tri([-0.2, 23.42, 0], [0, 22.98, 0], [0.2, 23.42, 0], zier));
  band(22.86, 0.1, 0.07, zier);
  doppel(24.5, 2.5, 0.72);

  // Gesims, Sockel und Kegel mit heller Spitze
  zahnreihe(27.55, 0.12);
  band(27.75, 0.32, 0.24, hell);
  loft(F, [[circle(2.86, N), 28], [circle(2.8, N), 29.5]], TURM, { top: false, smooth });
  auf(-25, 2.84 * Math.cos(halb), () => F.rect(0, 28.55, 0.03, 0.42, 0.42, loch));
  loft(F, [[circle(3.02, N), 29.4], [circle(3.02, N), 29.62]], hell, { bottom: true, smooth });
  b.dach(() => loft(F, [[circle(2.84, N), 29.6], [circle(1.5, N), 34.5], [circle(0.42, N), 38.6]], kegel, { top: false, smooth, g: [0.92, 1.06] }));
  F.lathe(0, 38.5, 0, [[0.47, 0], [0.47, 0.25], [0.36, 0.6], [0.08, 1.05], [0, 1.1]], hell, { seg: lod ? 6 : 10 });
  F.cyl(0, 39.5, 0, 0.06, 0.035, 2.45, eisen, { seg: 4 });
  F.rod([-0.62, 40.3, 0], [0.62, 40.3, 0], 0.05, eisen, { seg: 4, caps: true });
  if (!lod) {
    F.box(-0.24, 40.75, 0, 0.42, 0.34, 0.03, eisen, { bottom: true });
    for (const x of [-0.4, 0.4]) F.box(x, 40.2, 0, 0.07, 0.24, 0.07, eisen, { bottom: true });
  }
}

/** Der Dom Santo Stefano: Mittelschiff mit zwei Strebepfeilern, Seitenschiffe mit Pultdach (13,66 m und 6,66 m hoch, 20,66 m breit). */
function dom(b) {
  const { F, G, lod } = b;
  const { hell, loch, dach, traufe, gruen, platte, eisen } = FARBE;
  const M = 5.05; // halbe Breite des Mittelschiffs
  const S = 10.33; // halbe Breite im Ganzen
  const T = 10.9; // so tief steht der Dom hier, in echt sind es 40 m
  const flach = { caps: 'f', sides: false };
  // Wände: vorn und hinten geschlossen
  F.extrude([[-M, 0], [M, 0], [M, 11.3], [0, 13.42], [-M, 11.3]], -T, 0, DOM);
  for (const s of [-1, 1]) F.extrude([[s * M, 0], [s * S, 0], [s * S, 6.5], [s * M, 8.35]], -T, 0, DOM);
  // Dächer aus Mönch und Nonne, vorn als schmale Kante zu sehen
  b.dach(() => {
    F.extrude([[-M - 0.4, 11.13], [0, 13.42], [M + 0.4, 11.13], [M + 0.4, 11.33], [0, 13.66], [-M - 0.4, 11.33]], -T - 0.25, 0.14, dach);
    for (const s of [-1, 1]) F.extrude([[s * M, 8.35], [s * (S + 0.4), 6.36], [s * (S + 0.4), 6.56], [s * M, 8.58]], -T - 0.25, 0.14, dach);
  });
  // Die beiden Strebepfeiler trennen die Schiffe, oben mit kleiner Ziegelhaube
  for (const s of [-1, 1]) {
    F.box(s * (M + 0.05), 0, 0.2, 0.95, 11.45, 1.2, DOM, { skip: 'b' });
    b.dach(() => F.frust(s * (M + 0.05), 11.45, 0.2, 1.1, 1.36, 0.95, 0.2, 0.3, traufe, { bottom: true }));
  }

  /** Rundes Fenster mit hellem Steinring und Gitter. */
  const rund = (x, y, r, rand, farbe) => {
    const kreis = (rr, n) => circle(rr, n).map(([px, pz]) => [x + px, y + pz]);
    const n = lod ? 8 : 18;
    F.extrude(kreis(r, n), 0.014, 0.02, farbe, flach);
    F.extrude(kreis(r + rand, n), 0, lod ? 0.03 : 0.12, hell, { caps: 'f', holes: [kreis(r, n)], sides: !lod });
    if (!lod) for (let i = -2; i <= 2; i++) {
      const l = Math.sqrt(1 - (i / 3) ** 2) * r;
      F.box(x + (i * r) / 3, y - l, 0.03, 0.045, 2 * l, 0.03, eisen, { skip: 'ktb' });
      F.box(x, y + (i * r) / 3 - 0.02, 0.028, 2 * l, 0.045, 0.03, eisen, { skip: 'klr' });
    }
  };
  rund(0, 9.25, 0.92, 0.26, gruen);
  rund(0, 12.1, 0.27, 0.1, loch);
  for (const s of [-1, 1]) rund(s * 7.55, 5.05, 0.5, 0.2, loch);

  /** Eingang mit hellen Pfosten und Sturz. */
  const eingang = (x, w, h, farbe) => {
    F.box(x, 0, 0.03, w, h, 0.03, farbe, { skip: 'kbt' });
    for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.13), 0, 0.07, 0.26, h, 0.14, hell, { skip: 'kbt' });
    F.box(x, h, 0.08, w + 0.62, 0.34, 0.17, hell, { skip: 'k', bottom: true });
  };
  eingang(0, 1.7, 3.15, gruen);
  F.box(0, 3.49, 0.16, 2.6, 0.13, 0.34, hell, { skip: 'k', bottom: true });
  if (!lod) {
    F.box(0, 0, 0.055, 0.05, 3.1, 0.03, eisen, { skip: 'kbt' });
    F.disc(0, 4.35, 0.03, 0.3, hell, { seg: 12 });
    F.disc(0, 4.35, 0.04, 0.2, platte, { seg: 10 });
  }
  eingang(-7.7, 1.55, 2.75, loch);
  eingang(7.7, 1.55, 2.75, loch);
  // Neben dem Portal die beiden Reliefs hinter grünlichem Glas
  for (const s of [-1, 1]) {
    F.box(s * 1.85, 0.75, 0.04, 0.8, 1.72, 0.08, hell, { skip: 'k', bottom: true });
    G.rect(s * 1.85, 0.84, 0.09, 0.64, 1.54, platte);
  }
  // Acht Konsolen aus hellem Stein
  if (!lod) for (const [x, y] of [[-3.75, 4], [-2.3, 4], [2.3, 4], [3.75, 4], [-6.5, 3.85], [-8.9, 3.85], [6.5, 3.85], [8.9, 3.85]]) F.box(x, y, 0.16, 0.2, 0.24, 0.32, hell, { skip: 'k', bottom: true });
  // Steinknauf und Kreuz auf dem Giebel
  F.box(0, 13.5, -0.05, 0.36, 0.42, 0.36, hell, { bottom: true });
  F.box(0, 13.9, -0.05, 0.06, 1.05, 0.06, eisen);
  F.box(0, 14.5, -0.05, 0.6, 0.06, 0.06, eisen, { bottom: true });
  // Links ist die Seite zu sehen: vier Strebepfeiler hat sie in echt, hier so viele, wie auf das kurze Stück passen
  b.at(-S, 0, 0, -Math.PI / 2, () => {
    for (const x of [-9.2, -4.6]) {
      F.box(x, 0, 0.35, 0.95, 4.4, 0.7, DOM, { skip: 'kbt' });
      F.quad([x - 0.475, 4.4, 0.7], [x + 0.475, 4.4, 0.7], [x + 0.475, 5.1, 0], [x - 0.475, 5.1, 0], traufe);
      for (const s of [-1, 1]) F.tri([x + s * 0.475, 4.4, s > 0 ? 0.7 : 0], [x + s * 0.475, 4.4, s > 0 ? 0 : 0.7], [x + s * 0.475, 5.1, 0], DOM);
    }
    if (!lod) for (const x of [-7, -2.2]) F.extrude(arch(x, 0.5, 3.3, 1.3, 6), 0.014, 0.02, loch, flach);
  });
}

export const domplatzCaorle = klinker(bruchstein(bauwerk(32, 18.6, 42, b => {
  const { F, lod } = b;
  // Der Domplatz: graue Platten, zwischen Portal und Turm der helle Rahmen im Boden
  F.box(0, 0, FZ / 2, 32, 0.12, -FZ, PLATTEN, { skip: 'bk' });
  if (!lod) {
    for (const z of [-6.6, -1.1]) F.box(1.6, 0.12, z, 9.4, 0.035, 0.34, FARBE.hell, { skip: 'b' });
    for (const x of [-2.93, 6.13]) F.box(x, 0.12, -3.85, 0.34, 0.035, 5.16, FARBE.hell, { skip: 'bfk' });
  }
  b.at(-5.4, 0, FZ, 0, () => dom(b));
  b.at(11.1, 0, TZ, 0, () => {
    // Der runde Tritt um den Turm
    F.cyl(0, 0, 0, 4.5, 4.5, 0.16, KALK, { seg: lod ? 12 : 28 });
    campanile(b);
  });
}), KALK), TURM, DOM);

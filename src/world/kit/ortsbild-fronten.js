// Rathausfronten, vor denen in echt der Brunnen steht, den das Spiel schon hat: das Rathaus von Helsinki am Marktplatz.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { kreuzfenster } from './ortsbild-schauseiten.js';

/** Rechteck im Grundriss für loft, w und t sind halbe Maße. */
const rechteck = (w, t) => [[-w, t], [w, t], [w, -t], [-w, -t]];

// Helsinki, das Rathaus am Marktplatz, von Süden über Havis Amanda gesehen: die lange graublaue Front mit weißen Pilastern, in der Mitte
// der Giebel mit dem Stadtwappen und davor die Halle mit sechs Pfeilern. Maßstab etwa zwei Drittel, zwischen Mitte und Ecke je fünf statt
// sieben Fensterachsen. Die sechs Fahnenmasten davor und die Blumen auf der Halle fehlen.
const HELSINKI = { blau: mix(FASSADE.zink, P.signBlue, 0.2), weiss: FASSADE.weiss, granit: mix(FASSADE.lehm, STEIN.bruch, 0.55), pfeiler: STEIN.feldstein, rahmen: mix(FASSADE.stahl, FASSADE.blech, 0.35), dach: mix(DECKE.blech, DECKE.schieferhell, 0.4), tuer: mix(FASSADE.nussbaum, FASSADE.lehm, 0.25), wappen: P.signBlue };
export const rathausHelsinki = quader(bauwerk(42, 16.4, 17.6, b => {
  const { F, G, lod } = b;
  const { blau, weiss, granit, pfeiler, rahmen, dach, tuer, wappen } = HELSINKI;
  const zug = { g: [0.92, 1.04] };
  const z = -3.5; // Wandebene
  const hinten = -15.6;
  const halb = 20.35;
  const [mitte, ecke] = [6.05, 16.5]; // bis dahin reicht der Mittelbau, ab dort steht der Eckbau vor
  const vor = 0.32;
  const trauf = 10.65;

  /** Je Wandstück [x0, x1, Ebene]. */
  const wand = [[-halb, -ecke, vor], [-ecke, -mitte, 0], [-mitte, mitte, vor], [mitte, ecke, 0], [ecke, halb, vor]];
  for (const [x0, x1, v] of wand) {
    const [m, w] = [(x0 + x1) / 2, x1 - x0];
    const skip = Math.abs(m) > ecke ? '' : 'k'; // an den Ecken sieht man die Bänder von der Seite
    F.box(m, 0.9, (z + v + hinten) / 2, w, trauf - 0.9, z + v - hinten, blau, { ...zug, skip: 'tb' });
    b.at(0, 0, z + v, 0, () => {
      F.box(m, 0, -0.4, w + (v ? 0.16 : 0), 0.92, 1, granit, { skip: 'b' });
      // weiße Bänder: unter den Fenstern im Erdgeschoss, über ihm und unter dem Gesims
      for (const [y, h, d] of [[1.45, 0.3, 0.08], [3.86, 0.62, 0.1], [4.44, 0.14, 0.22], [9.66, 0.46, 0.12], [10.08, 0.1, 0.2]]) F.box(m, y, d / 2 - 0.02, w + (v ? 2 * d - 0.05 : 0), h, d, weiss, { skip });
      // Gesims mit Zahnschnitt
      F.box(m, trauf, -0.1, w + (v ? 0.9 : 0), 0.28, 1.2, weiss);
      F.box(m, trauf + 0.24, 0, w + (v ? 1.3 : 0), 0.3, 1.5, weiss);
      if (!lod) for (let i = 0, n = Math.round(w / 0.55); i < n; i++) F.box(x0 + ((i + 0.5) * w) / n, trauf - 0.2, 0.28, 0.22, 0.2, 0.36, weiss, { skip: 'kt' });
    });
  }

  /** Fensterachse über drei Geschosse, unten auf Wunsch keins (hinter der Halle sind Türen). */
  const achse = (x, j, unten = true) => {
    const an = i => b.brennt(j, i);
    if (unten) kreuzfenster(b, x, 1.95, 0.92, 1.6, 2, [1.1], rahmen, { rand: 0.07, licht: an(0) });
    kreuzfenster(b, x, 4.95, 0.92, 1.85, 2, [1.25], rahmen, { rand: 0.07, licht: an(1) });
    kreuzfenster(b, x, 7.95, 0.92, 1.25, 2, [], rahmen, { rand: 0.07, licht: an(2) });
  };
  /** Kannelierter Pilaster mit Blattkapitell über beide Obergeschosse. */
  const pilaster = x => {
    F.box(x, 4.56, 0.1, 0.76, 0.2, 0.3, weiss, { skip: 'k' });
    F.box(x, 4.74, 0.08, 0.58, 4.26, 0.2, weiss, { skip: 'kb' });
    F.frust(x, 8.98, 0.1, 0.6, 0.24, 0.84, 0.42, 0.56, weiss, { skip: 'b' });
    F.box(x, 9.54, 0.12, 0.88, 0.13, 0.4, weiss, { skip: 'k' });
    if (lod) return;
    for (const i of [-1, 0, 1]) G.rect(x + i * 0.15, 4.95, 0.185, 0.05, 3.95, FASSADE.kiesel);
    for (const y of [9.1, 9.3]) F.box(x, y, 0.24, 0.62 + (y - 9.1) * 0.5, 0.07, 0.14, FASSADE.kiesel, { skip: 'k' });
  };
  /** Fenster im Erdgeschoss mit schrägen weißen Gewänden und einem Gesims auf Konsolen. */
  const portal = x => {
    for (const s of [-1, 1]) {
      const g = [[x + s * 1.02, 0.6], [x + s * 0.56, 0.6], [x + s * 0.52, 3.72], [x + s * 0.84, 3.72]];
      F.extrude(s > 0 ? g.reverse() : g, 0, 0.2, weiss);
      if (!lod) F.box(x + s * 0.92, 3.5, 0.2, 0.2, 0.5, 0.3, weiss, { skip: 'k' });
    }
    F.box(x, 3.6, 0.1, 1.5, 0.34, 0.2, weiss, { skip: 'k' });
    F.box(x, 3.93, 0.22, 2.3, 0.16, 0.5, weiss, { skip: 'k' });
    F.box(x, 0, 0.2, 2.2, 0.62, 0.36, granit, { skip: 'kb' });
  };

  b.at(0, 0, z, 0, () => {
    const seiten = [7.25, 9.3, 11.35, 13.4, 15.45];
    for (const s of [-1, 1]) for (const [i, x] of seiten.entries()) achse(s * x, s * (i + 4));
    for (const s of [-1, 1]) portal(s * 11.35);
  });
  b.at(0, 0, z + vor, 0, () => {
    for (let i = -2; i <= 2; i++) achse(i * 2.14, i, false);
    for (let i = 0; i < 6; i++) pilaster((i - 2.5) * 2.14);
    for (const s of [-1, 1]) {
      achse(s * 18.43, s * 9);
      for (const x of [16.92, 17.66, 19.2, 19.94]) pilaster(s * x);
      portal(s * 18.43);
    }
    // Giebel mit dem Stadtwappen: goldenes Boot auf Blau, darüber die Krone, darunter zwei graue Zweige
    const g = [mitte + 0.65, trauf + 0.54, 13.15];
    F.extrude([[-g[0] + 0.7, g[1]], [g[0] - 0.7, g[1]], [0, g[2] - 0.35]], -0.6, 0.02, weiss, { caps: 'f' });
    for (const s of [-1, 1]) F.extrude(s > 0 ? [[0, g[2]], [0, g[2] - 0.4], [g[0], g[1] - 0.02], [g[0], g[1] + 0.3]] : [[0, g[2]], [-g[0], g[1] + 0.3], [-g[0], g[1] - 0.02], [0, g[2] - 0.4]], -0.6, 0.75, weiss);
    F.extrude([[-0.42, 12.3], [-0.42, 11.62], [-0.28, 11.42], [0, 11.34], [0.28, 11.42], [0.42, 11.62], [0.42, 12.3]], 0.02, 0.14, wappen, { caps: 'f' });
    F.extrude([[-0.3, 11.92], [-0.2, 11.72], [0.2, 11.72], [0.3, 11.92]], 0.14, 0.18, P.gold, { caps: 'f' });
    F.extrude([[-0.36, 12.34], [0.36, 12.34], [0.42, 12.66], [0.2, 12.5], [0, 12.72], [-0.2, 12.5], [-0.42, 12.66]], 0.04, 0.16, P.gold, { caps: 'f' });
    if (!lod) {
      F.box(0, 12.02, 0.14, 0.3, 0.12, 0.05, P.gold, { skip: 'k' });
      for (const y of [11.5, 11.6]) F.box(0, y, 0.14, 0.44, 0.04, 0.03, weiss, { skip: 'k' });
      for (const s of [-1, 1]) for (const [x, y, w] of [[0.75, 11.42, 0.4], [1.15, 11.38, 0.45], [1.6, 11.34, 0.4]]) F.box(s * x, y, 0.06, w, 0.17, 0.12, STEIN.granit, { skip: 'k' });
    }
  });

  // Halle vor dem Eingang: sechs weiße Pfeiler auf Granit, darüber das Gebälk mit dem Mäanderband und die Terrasse mit vier Steinvasen
  const vorn = -0.55;
  F.box(0, 0, (z + vorn) / 2 + 0.2, 15.2, 0.22, vorn - z + 0.5, STEIN.granit, { skip: 'b' });
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 2.68;
    for (const [pz, nur] of [[vorn - 0.45, false], [z + vor + 0.2, true]]) {
      if (nur && lod) continue;
      F.box(x, 0.2, pz, 1.02, 0.86, nur ? 0.5 : 0.96, pfeiler, { skip: 'b' });
      F.box(x, 1.05, pz, 0.86, 0.16, nur ? 0.42 : 0.82, weiss, { skip: 'b' });
      F.frust(x, 1.2, pz, 0.74, nur ? 0.36 : 0.72, 0.64, nur ? 0.32 : 0.62, 2.95, weiss, { skip: 'b' });
      F.box(x, 4.12, pz, 0.84, 0.13, nur ? 0.42 : 0.8, weiss);
      F.box(x, 4.27, pz, 0.92, 0.14, nur ? 0.46 : 0.88, weiss);
    }
  }
  const tief = vorn - z - 0.28;
  const hz = vorn - tief / 2 + 0.1;
  F.box(0, 4.4, hz, 14.5, 0.42, tief, weiss);
  F.box(0, 4.82, hz, 14.36, 0.5, tief - 0.1, FASSADE.kiesel, { skip: 'b' });
  F.box(0, 5.28, hz, 14.9, 0.3, tief + 0.3, weiss);
  b.at(0, 0, vorn + 0.06, 0, () => {
    // der Mäander als Reihe kleiner Haken
    if (!lod) for (let i = 0; i < 30; i++) {
      const x = (i - 14.5) * 0.47;
      F.box(x, 4.9, 0, 0.36, 0.05, 0.03, weiss, { skip: 'k' });
      F.box(x - 0.16, 4.9, 0, 0.05, 0.34, 0.03, weiss, { skip: 'k' });
      F.box(x, 5.18, 0, 0.36, 0.05, 0.03, weiss, { skip: 'k' });
      F.box(x + 0.04, 5.03, 0, 0.05, 0.15, 0.03, weiss, { skip: 'k' });
    }
    // Terrasse: dunkle Kästen zwischen Sockeln, darauf die Vasen, an den Ecken weiße Kugellampen
    for (let i = 0; i < 5; i++) F.box((i - 2) * 2.68, 5.56, -0.36, 1.95, 0.34, 0.3, rahmen, { skip: 'b' });
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 2.68;
      F.box(x, 5.56, -0.36, 0.66, 0.4, 0.5, pfeiler, { skip: 'b' });
      if (i % 5) {
        F.cyl(x, 5.96, -0.36, 0.12, 0.1, 0.16, pfeiler, { seg: 6 });
        F.cyl(x, 6.1, -0.36, 0.16, 0.42, 0.36, pfeiler, { seg: lod ? 6 : 10, bottom: true });
      } else {
        F.cyl(x, 5.96, -0.36, 0.09, 0.06, 1.35, rahmen, { seg: 6 });
        G.ball(x, 7.45, -0.36, 0.23, weiss, { ws: 8, hs: 5, licht: 1 });
      }
    }
  });
  // drei Türen mit Oberlicht, daneben Fenster
  b.at(0, 0, z + vor, 0, () => {
    F.box(0, 0.22, 0.03, 13, 0.7, 0.06, granit, { skip: 'k' });
    for (let i = -1; i <= 1; i++) {
      const x = i * 2.14;
      F.box(x, 0.22, 0.05, 1.34, 3.36, 0.12, DUNKEL, { skip: 'k' });
      F.box(x, 0.24, 0.1, 1.14, 1.8, 0.08, tuer, { skip: 'k' });
      G.rect(x, 2.12, 0.12, 1.14, 1.34, P.glassDark, { licht: 1 });
      if (!lod) G.rect(x, 0.95, 0.145, 0.5, 0.9, mix(tuer, P.glassDark, 0.6));
    }
    for (const s of [-1, 1]) kreuzfenster(b, s * 4.6, 1.95, 0.92, 1.6, 2, [1.1], rahmen, { rand: 0.07, licht: b.brennt(s, 7) });
  });

  // Seitenwände: drei Reihen Fenster, die Bänder laufen herum
  for (const s of [-1, 1]) b.at(s * halb, 0, (z + hinten) / 2, (s * Math.PI) / 2, () => {
    const w = z - hinten;
    F.box(0, 0, -0.4, w, 0.92, 0.9, granit, { skip: 'b' });
    for (const [y, h] of [[1.45, 0.3], [3.86, 0.62], [9.66, 0.46]]) F.box(0, y, 0.02, w, h, 0.1, weiss, { skip: 'k' });
    F.box(0, trauf + 0.02, 0.1, w, 0.5, 0.9, weiss, { skip: 'k' });
    for (let i = 0; i < 4; i++) achse((i - 1.5) * 2.75, s * (12 + i));
  });
  F.box(0, trauf, hinten + 0.2, 2 * halb, 0.5, 0.8, weiss);

  // flaches Walmdach aus Blech, das Giebeldach läuft hinein, auf dem First der Mast mit der Landesfahne
  const [dw, dt] = [halb + 0.5, (z - hinten) / 2 + 0.55];
  b.dach(() => {
    b.at(0, 0, (z + hinten) / 2, 0, () => loft(F, [[rechteck(dw, dt), trauf + 0.5], [rechteck(dw - 5.5, 0.35), 12.9]], dach, { bottom: true }));
    F.extrude([[-mitte - 0.5, trauf + 0.5], [mitte + 0.5, trauf + 0.5], [0, 13.12]], z - 5.4, z - 0.25, dach);
  });
  F.cyl(0, 12.8, z - 3.2, 0.09, 0.05, 4.7, weiss, { seg: 6 });
  F.box(0.98, 16, z - 3.2, 1.8, 1.12, 0.04, weiss);
  F.box(0.98, 16.4, z - 3.2, 1.82, 0.3, 0.07, wappen);
  F.box(0.68, 15.99, z - 3.2, 0.3, 1.14, 0.08, wappen);
}), HELSINKI.blau);

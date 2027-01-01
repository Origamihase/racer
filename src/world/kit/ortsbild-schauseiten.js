// Drei Schauseiten, vor denen in echt der Brunnen steht, den das Spiel schon hat: das Nationaltheater am Rossio in Lissabon, das Rathaus
// Elberfeld in Wuppertal und das Museumsgebäude am Platz der Republik in Jerewan.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch, archWin } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { DUNKEL, loch } from './ortsbild-grossstadt.js';
import { bogenrand } from './ortsbild-plaetze.js';

const TAU = Math.PI * 2;

/** Fenster mit steinernem Kreuz: heller Rahmen, dunkle Scheibe, bahnen nebeneinander, quer sind die Höhen der Querstäbe über der Bank. */
export function kreuzfenster(b, x, y, w, h, bahnen, quer, rahmen, { rand = 0.16, licht } = {}) {
  const { F, G, lod } = b;
  F.box(x, y - rand, 0.04, w + 2 * rand, h + 2 * rand, 0.08, rahmen, { skip: 'k' });
  G.rect(x, y, 0.1, w, h, P.glassDark, { licht });
  if (lod) return;
  for (let i = 1; i < bahnen; i++) G.rect(x - w / 2 + (i * w) / bahnen, y, 0.12, 0.1, h, rahmen);
  for (const q of quer) G.rect(x, y + q, 0.125, w, 0.09, rahmen);
}

/** Stehende Figur aus Stein, h hoch: Gewand, Schultern, Kopf und ein Arm. */
function standbild(b, x, y, z, h, farbe, arm = 1) {
  const { F, lod } = b;
  F.frust(x, y, z, h * 0.32, h * 0.26, h * 0.2, h * 0.17, h * 0.55, farbe, { skip: 'b' });
  F.frust(x, y + h * 0.54, z, h * 0.23, h * 0.18, h * 0.3, h * 0.17, h * 0.29, farbe, { skip: 'b' });
  F.ball(x, y + h * 0.91, z, h * 0.085, farbe, { ws: 6, hs: 4 });
  if (!lod) F.rod([x + arm * h * 0.14, y + h * 0.78, z], [x + arm * h * 0.19, y + h * 0.5, z + h * 0.12], h * 0.07, farbe, { seg: 5, caps: 'end' });
}

// Lissabon, das Nationaltheater D. Maria II am Rossio, von Süden über den Brunnen gesehen: der Tempel mit sechs ionischen Säulen und
// den Figuren auf dem Giebel, zu beiden Seiten je sechs Achsen mit Bogenfenstern, oben die halbrunden Fenster und das Dach aus roten
// Ziegeln. Maßstab etwa zwei Drittel. Die Fahnen und Plakate wechseln und fehlen.
const LISSABON = { stein: mix(FASSADE.creme, STEIN.tufflicht, 0.28), hell: FASSADE.weiss, tief: mix(FASSADE.rosenstein, STEIN.bruch, 0.3), dach: DECKE.rot, tuer: P.walnut };
export const theaterLissabon = bauwerk(41, 16, 15.1, b => {
  const { F, G, lod } = b;
  const { stein, hell, tief, dach, tuer } = LISSABON;
  const z = -4; // Wand, die Flügel an den Enden stehen etwas davor
  const zug = { g: [0.92, 1.03] };
  const n = lod ? 5 : 10;
  const [w, traufe, tiefe] = [40, 11.9, 11.6];

  F.box(0, 0, z - tiefe / 2, w - 0.5, traufe, tiefe, stein, { ...zug, skip: 'tb' });
  for (const s of [-1, 1]) F.box(s * 15.85, 0, z - tiefe / 2 + 0.2, 8.3, traufe - 0.04, tiefe + 0.38, stein, { ...zug, skip: 'tb' });
  b.dach(() => F.frust(0, traufe + 0.1, z - tiefe / 2 + 0.2, w + 0.7, tiefe + 1, 18, 0.3, 3, dach, { g: [0.85, 1.08], skip: 'b' }));
  F.box(0, traufe - 0.24, z - tiefe / 2 + 0.2, w + 0.5, 0.36, tiefe + 0.86, hell);

  // Gesimse: über dem Erdgeschoss, unter und über dem Gebälk, je für die Mitte und die beiden Flügel
  for (const [y, h, vor, farbe] of [[3.5, 0.24, 0.1, hell], [7.35, 0.14, 0.08, hell], [8.3, 0.42, 0.42, hell]]) {
    F.box(0, y, z + vor / 2 - 0.1, 23.4, h, vor + 0.2, farbe, { skip: 'k' });
    for (const s of [-1, 1]) F.box(s * 15.85, y + 0.01, z + 0.39 + vor / 2 - 0.1, 8.3 + 2 * vor, h, vor + 0.2, farbe, { skip: 'k' });
  }

  /** Eine Achse in der Wandebene: Bogenfenster unten, Bogenfenster mit Gitter oben, Reliefplatte, dazu das halbrunde Fenster unter dem Dach. */
  const achse = (x, tor, oben) => {
    if (tor) { F.extrude(arch(x, 1.3, 0, 2.95, n), 0, 0.06, hell, { caps: 'f' }); b.at(0, 0, 0.06, 0, () => loch(b, x, 0, 1, 2.75, false, tuer)); } else archWin(b, x, 1.05, 0.78, 1.85, { frame: hell, pane: P.glassDark, fw: 0.14, licht: b.brennt(x, 0) });
    archWin(b, x, 4.05, 0.76, 1.95, { frame: hell, pane: P.glassDark, fw: 0.14, licht: b.brennt(x, 1) });
    if (!lod) {
      // Fugen des Quaderwerks im Erdgeschoss, Gitter vor den Fenstern im Obergeschoss
      for (let j = 0; j < 6; j++) for (const s of [-1, 1]) F.rect(x + s * 0.88, 0.5 + j * 0.46, 0.012, 0.56, 0.05, tief);
      G.rect(x, 4.05, 0.09, 0.8, 0.05, DUNKEL); G.rect(x, 4.62, 0.09, 0.8, 0.05, DUNKEL);
      for (let j = 0; j < 5; j++) G.rect(x + (j - 2) * 0.17, 4.1, 0.085, 0.035, 0.52, DUNKEL);
      F.box(x, 6.62, 0.02, 0.92, 0.5, 0.05, tief, { skip: 'k' });
      F.box(x, 6.76, 0.05, 0.6, 0.2, 0.06, hell, { skip: 'k' });
    }
    if (oben === 'halbrund') {
      F.extrude(arch(x, 1.5, 9.65, 0.75, n), 0, 0.06, hell, { caps: 'f' });
      b.at(0, 0, 0.055, 0, () => G.extrude(arch(x, 1.2, 9.72, 0.6, n), 0.014, 0.02, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x, 2) }));
      if (!lod) for (const a of [-0.6, 0, 0.6]) b.xf([x, 9.74, 0.085], [0, 0, a], 1, () => G.rect(0, 0, 0, 0.05, 0.54, hell));
    } else {
      F.box(x, 9.5, 0.03, 1.5, 0.95, 0.06, hell, { skip: 'k' });
      F.box(x, 9.62, 0.055, 1.26, 0.7, 0.05, tief, { skip: 'k' });
      if (!lod) for (const [dx, dy, r] of [[-0.35, 9.82, 0.14], [0.02, 9.95, 0.17], [0.36, 9.8, 0.13], [0.16, 9.74, 0.12]]) F.ball(x + dx, dy, 0.07, r, hell, { ws: 6, hs: 4 });
    }
  };
  for (const s of [-1, 1]) {
    b.at(0, 0, z, 0, () => { for (const x of [6.95, 9.05, 11.15]) if (x > 6.95 || !lod) achse(s * (x === 6.95 ? 7.05 : x), false, 'halbrund'); });
    b.at(0, 0, z + 0.39, 0, () => {
      for (const [i, x] of [13.4, 15.85, 18.3].entries()) achse(s * x, i === 1, i === 1 ? 'halbrund' : 'relief');
      // vier flache Pfeiler mit Basis und Kapitell
      for (const x of [12.18, 14.62, 17.08, 19.52]) {
        F.box(s * x, 3.74, 0.06, 0.62, 3.5, 0.12, hell, { skip: 'kb' });
        F.box(s * x, 7.02, 0.09, 0.86, 0.3, 0.2, hell, { skip: 'k' });
        if (!lod) F.box(s * x, 3.74, 0.08, 0.76, 0.24, 0.18, hell, { skip: 'kb' });
      }
    });
  }

  // die beiden Seiten: unten Bögen mit Glas, darüber der Balkon vor den Bogenfenstern, oben halbrunde Fenster. In echt sind es fünf Bögen, hier drei
  for (const s of [-1, 1]) b.at(s * 20, 0, z - tiefe / 2 + 0.2, (s * Math.PI) / 2, () => {
    for (const x of [-4.75, 4.75]) achse(x, false, 'halbrund');
    for (const x of [-2.4, 0, 2.4]) {
      F.extrude(arch(x, 2.1, 0, 3.05, n), 0, 0.06, hell, { caps: 'f' });
      b.at(0, 0, 0.055, 0, () => G.extrude(arch(x, 1.7, 0, 2.85, n), 0.014, 0.02, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x, 0) }));
      if (!lod) { G.rect(x, 1.95, 0.085, 1.7, 0.08, P.darkMetal); for (const d of [-0.3, 0.3]) G.rect(x + d, 0, 0.09, 0.06, 1.95, P.darkMetal); }
      F.extrude(arch(x, 1.8, 4.05, 2.7, n), 0, 0.06, hell, { caps: 'f' });
      b.at(0, 0, 0.055, 0, () => { F.extrude(arch(x, 1.45, 4.05, 2.5, n), 0, 0.014, stein, { caps: 'f', sides: false }); });
      b.at(0, 0, 0.07, 0, () => archWin(b, x, 4.05, 0.76, 1.95, { frame: hell, pane: P.glassDark, fw: 0.12, licht: b.brennt(x, 1) }));
      F.extrude(arch(x, 1.5, 9.65, 0.75, n), 0, 0.06, hell, { caps: 'f' });
      b.at(0, 0, 0.055, 0, () => G.extrude(arch(x, 1.2, 9.72, 0.6, n), 0.014, 0.02, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x, 2) }));
    }
    F.box(0, 3.52, 0.28, 7.6, 0.26, 0.64, hell, { skip: 'k' });
    F.box(0, 3.78, 0.5, 7.6, lod ? 0.6 : 0.1, 0.12, hell, { skip: 'b' });
    if (!lod) { F.box(0, 4.3, 0.5, 7.6, 0.1, 0.16, hell); for (let i = 0; i < 22; i++) F.box((i - 10.5) * 0.345, 3.88, 0.5, 0.14, 0.42, 0.1, hell, { skip: 'tb' }); }
    F.box(0, 8.31, 0.2, 12.2, 0.42, 0.5, hell, { skip: 'k' });
    F.box(0, 3.51, 0.03, 12, 0.24, 0.12, hell, { skip: 'k' });
  });

  // Der Tempel: Stufen, sechs Säulen, dahinter fünf Türen und fünf Fenster im Schatten
  const [zs, boden, oben] = [-1.05, 0.72, 7.7];
  for (let i = 0; i < (lod ? 1 : 4); i++) F.box(0, 0, z / 2 + 0.1 - i * 0.12, 13.4 - i * 0.24, lod ? boden : (boden * (i + 1)) / 4, -z - i * 0.24, tief, { skip: 'b' });
  b.at(0, 0, z, 0, () => {
    F.rect(0, boden, 0.03, 12, oben - boden, mix(stein, tief, 0.45));
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.2;
      b.at(0, boden, 0.04, 0, () => { F.extrude(arch(x, 1.5, 0, 2.85, n), 0, 0.05, stein, { caps: 'f' }); b.at(0, 0, 0.05, 0, () => loch(b, x, 0, 1.12, 2.62, false, DUNKEL)); });
      b.at(0, 0, 0.04, 0, () => archWin(b, x, 4.45, 0.8, 2, { frame: stein, pane: P.glassDark, fw: 0.14, licht: b.brennt(x, 1) }));
      if (!lod) { for (const y of [4.45, 5.05]) G.rect(x, y, 0.13, 0.9, 0.05, DUNKEL); for (let j = 0; j < 6; j++) G.rect(x + (j - 2.5) * 0.16, 4.48, 0.125, 0.035, 0.58, DUNKEL); }
    }
  });
  for (const x of [-5.5, -3.3, -1.1, 1.1, 3.3, 5.5]) {
    F.box(x, boden, zs, 1.06, 0.62, 1.06, hell, { skip: 'b' });
    F.cyl(x, boden + 0.6, zs, 0.43, 0.36, oben - boden - 0.95, hell, { seg: lod ? 7 : 14, top: false });
    if (lod) { F.box(x, oben - 0.38, zs, 0.98, 0.38, 0.86, hell, { skip: 't' }); continue; }
    F.cyl(x, boden + 0.6, zs, 0.53, 0.46, 0.2, hell, { seg: 14, top: false });
    // Kapitell mit den beiden Schnecken
    F.box(x, oben - 0.2, zs, 1.02, 0.2, 0.92, hell, { skip: 't' });
    for (const s of [-1, 1]) b.at(x + s * 0.42, oben - 0.33, zs, 0, () => b.xf([0, 0, -0.4], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.17, 0.17, 0.82, hell, { seg: 8, bottom: true })));
  }
  // Gebälk mit Rundschilden, Giebel mit Relief, darauf Gil Vicente zwischen den beiden Musen
  const tief2 = -z - 0.45;
  F.box(0, oben, z + tief2 / 2, 12.1, 0.55, tief2, hell);
  F.box(0, oben + 0.53, z + tief2 / 2 - 0.05, 12.02, 0.95, tief2 - 0.1, stein, { skip: 'tb' });
  F.box(0, oben + 1.46, z + tief2 / 2 + 0.15, 12.9, 0.3, tief2 + 0.35, hell);
  const [yg, hg] = [oben + 1.76, 2.5];
  b.at(0, 0, z + tief2 + 0.02, 0, () => {
    if (!lod) {
      for (let i = -2; i <= 2; i++) { G.disc(i * 2.2, oben + 1, -0.1, 0.32, hell, { seg: 12 }); G.disc(i * 2.2, oben + 1, -0.08, 0.18, tief, { seg: 10 }); }
      for (let i = 0; i < 4; i++) F.box((i - 1.5) * 2.2, oben + 0.9, -0.07, 1.2, 0.2, 0.1, hell, { skip: 'k' });
    }
    F.extrude([[-6.2, yg], [6.2, yg], [0, yg + hg]], -tief2, -0.12, stein, { caps: 'f' });
    // schräge Gesimse
    b.dach(() => { for (const s of [-1, 1]) F.extrude(s > 0 ? [[6.5, yg], [6.5, yg + 0.26], [0, yg + hg + 0.3], [0, yg + hg - 0.02]] : [[-6.5, yg], [0, yg + hg - 0.02], [0, yg + hg + 0.3], [-6.5, yg + 0.26]], -tief2, 0.32, hell); });
    if (!lod) for (let i = -4; i <= 4; i++) {
      const h = 1.5 - Math.abs(i) * 0.24;
      F.frust(i * 0.78, yg + 0.12, -0.05, 0.6, 0.26, 0.34, 0.2, h * 0.75, hell, { skip: 'bk' });
      F.ball(i * 0.78 + (i % 2) * 0.05, yg + 0.12 + h * 0.86, 0.02, 0.13, hell, { ws: 6, hs: 4 });
    }
  });
  for (const [x, y, h] of [[0, yg + hg + 0.1, 1.9], [-5.6, yg + 0.35, 1.65], [5.6, yg + 0.35, 1.65]]) {
    F.box(x, y, z + tief2 - 0.55, 0.95, 0.5, 0.8, hell, { skip: 'b' });
    standbild(b, x, y + 0.5, z + tief2 - 0.55, h, hell, x < 0 ? -1 : 1);
  }
  // die beiden Laternen auf ihren Sockeln neben der Treppe
  for (const x of [-7.35, 7.35]) {
    F.box(x, 0, -2.1, 0.9, 0.95, 3.4, stein, { skip: 'b' });
    F.cyl(x, 0.95, -0.95, 0.2, 0.08, 1.7, P.darkMetal, { seg: 6 });
    F.frust(x, 2.65, -0.95, 0.26, 0.26, 0.42, 0.42, 0.5, P.haze);
    F.frust(x, 3.15, -0.95, 0.5, 0.5, 0.06, 0.06, 0.26, P.darkMetal);
  }
});

// Wuppertal, das Rathaus Elberfeld am Neumarkt, von Norden über den Jubiläumsbrunnen gesehen: dunkler Stein mit hellen Gewänden, links
// der geschweifte Giebel mit dem Erker, in der Mitte der Saal mit den drei hohen Fenstern, rechts der 79 m hohe Turm mit dem Portal.
// Etwa halb so groß wie in echt. Der lange Flügel nach hinten ist gekürzt, vom Bauschmuck sind Wappen, Reliefs und Fialen angedeutet.
const ELBERFELD = { stein: mix(P.darkMetal, STEIN.bruch, 0.5), hell: mix(FASSADE.sandstein, STEIN.gelbsand, 0.3), dach: mix(DECKE.pech, FASSADE.nussbaum, 0.6), helm: mix(DECKE.braun, P.walnut, 0.35), gruen: DECKE.kupfer, spitze: DECKE.blechgruen };
export const rathausElberfeld = quader(bauwerk(31, 14.4, 42, b => {
  const { F, G, lod } = b;
  const { stein, hell, dach, helm, gruen, spitze } = ELBERFELD;
  const zug = { g: [0.86, 1.06] };
  const hinten = -13.4;
  const n = lod ? 5 : 10;
  const kreuz = (x, y, w, h, bahnen, quer, j) => kreuzfenster(b, x, y, w, h, bahnen, quer, hell, { licht: b.brennt(x, j) });
  /** Zwillingsfenster unter einem hellen Bogen. */
  const zwilling = (x, y, w, h) => {
    F.extrude(arch(x, w + 0.55, y - 0.12, h + 0.42, n), 0, 0.07, hell, { caps: 'f' });
    b.at(0, 0, 0.065, 0, () => {
      if (lod) { loch(b, x, y, w, h, false, P.glassDark); return; }
      for (const s of [-1, 1]) G.extrude(arch(x + s * w * 0.26, w * 0.44, y, h * 0.86, 6), 0.014, 0.02, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x + s, 0) });
      F.box(x, y + h * 0.9, 0.02, 0.3, 0.22, 0.1, stein, { skip: 'k' });
    });
  };
  /** Heller Pfeiler, oben mit Fiale. */
  const lisene = (x, y0, y1, w = 0.26, spitz = 0) => {
    F.box(x, y0, 0.05, w, y1 - y0, 0.14, hell, { skip: 'kb' });
    if (spitz) { F.box(x, y1, 0, w * 1.3, spitz * 0.55, w * 1.3, hell, { skip: 'b' }); F.frust(x, y1 + spitz * 0.55, 0, w * 1.5, w * 1.5, 0.05, 0.05, spitz * 0.5, hell); }
  };
  /** Geschweifter Giebel in der Wandebene: rand ist die rechte Hälfte des Umrisses von unten nach oben, dick liegt dahinter. */
  const schweif = (x, rand, dick, f = 0.86) => {
    const y0 = rand[0][1];
    const um = k => [...rand.map(([px, y]) => [x + px * k, y0 + (y - y0) * k]), ...rand.filter(([px]) => px > 0).map(([px, y]) => [x - px * k, y0 + (y - y0) * k]).reverse()];
    F.extrude(um(1), -dick, 0, hell);
    F.extrude(um(f), -0.05, 0.05, stein, { caps: 'f' });
  };

  // Mittelbau mit dem Saal: Erdgeschoss, Obergeschoss, darüber drei hohe Fenster mit gestuftem Kopf
  const zm = -1.7;
  F.box(-1.2, 0, (zm + hinten) / 2, 24, 11.9, zm - hinten, stein, { ...zug, skip: 'tb' });
  b.gable(-0.1, 11.95, (zm + hinten) / 2, 21.8, zm - hinten, 5.5, dach, { axis: 'x', og: 0, oe: 0.35, giebel: stein });
  b.at(0, 0, zm, 0, () => {
    F.box(-2.2, 11.15, 0.1, 9.7, 0.34, 0.36, hell, { skip: 'k', bottom: true }); // (unter der Traufe, höher läge es auf dem Dach)
    F.box(-2.2, 3.9, 0.12, 9.7, 0.38, 0.32, hell, { skip: 'k' });
    if (!lod) for (let i = 0; i < 24; i++) F.box(-2.2 + (i - 11.5) * 0.4, 3.97, 0.29, 0.22, 0.22, 0.06, stein, { skip: 'k' });
    for (const x of [-5.44, -2.2, 1.04]) {
      zwilling(x, 1.6, 1.5, 1.75);
      kreuz(x, 4.5, 1.4, 1.6, 2, [0.95], 1);
      if (!lod) F.box(x, 6.36, 0.05, 0.9, 0.22, 0.12, hell, { skip: 'k' });
      kreuz(x, 7.15, 2.25, 2.95, 3, [0.85, 1.95], 2);
      F.box(x, 10.2, 0.04, 1.2, 0.95, 0.09, hell, { skip: 'k' });
      G.rect(x, 10.05, 0.105, 0.72, 0.85, P.glassDark, { licht: b.brennt(x, 3) });
    }
    for (const x of [-3.82, -0.58]) lisene(x, 6.9, 11.7, 0.34);
    // Gauben mit steilem Dach
    for (const x of [-5.3, -2.1, 1.1]) {
      F.box(x, 12.1, -1.15, 1.35, 1.15, 1.3, hell, { skip: 'b' });
      G.rect(x, 12.32, -0.48, 1.05, 0.78, P.glassDark, { licht: b.brennt(x, 4) });
      if (!lod) G.rect(x, 12.32, -0.465, 0.09, 0.78, hell);
      b.dach(() => F.frust(x, 13.22, -1.35, 1.75, 2.1, 0.75, 0.5, 1.25, dach));
    }
  });

  // Linker Flügel mit dem großen Giebel: große Bögen im Sockel, Erker, hohes Fenster, darüber die geschweiften Stufen
  const [xl, zl] = [-11.05, -1.15];
  F.box(xl, 0, (zl + hinten) / 2, 7.9, 12, zl - hinten, stein, { ...zug, skip: 'tb' });
  F.box(xl, 12, (zl + hinten) / 2, 7.7, 0.2, zl - hinten, stein, { skip: 'b' }); // (vorn und hinten bis zum Giebel, an den Seiten endet die Wand in der Dachplatte)
  b.gable(xl, 12.2, (zl + hinten) / 2 - 0.2, 7.7, zl - hinten - 0.5, 5.9, dach, { axis: 'z', og: 0, oe: 0.2, giebel: stein });
  b.at(xl, 0, zl, 0, () => {
    for (const s of [-1, 1]) {
      b.at(s * 1.85, 0, 0, 0, () => F.extrude(bogenrand(2.5, 0.05, 0.28, n), 0, 0.05, hell, { caps: 'f' }));
      zwilling(s * 1.85, 1.75, 1.45, 1.75);
    }
    kreuz(0, 4.5, 3.9, 1.6, 6, [], 1);
    // Erker auf einer Konsole
    F.extrude([[-1.05, 4.2], [-0.4, 3], [0.4, 3], [1.05, 4.2]], 0, 0.62, stein, { caps: 'f' });
    loft(F, [[[[-1.15, 0], [-0.62, 0.95], [0.62, 0.95], [1.15, 0]], 4.18], [[[-1.15, 0], [-0.62, 0.95], [0.62, 0.95], [1.15, 0]], 7.05]], hell, { bottom: true });
    for (const [x, zf, ry] of [[0, 0.96, 0], [-0.9, 0.49, -1.06], [0.9, 0.49, 1.06]]) b.at(x, 0, zf, ry, () => G.extrude(arch(0, ry ? 0.6 : 0.72, 4.65, 1.4, 6), 0, 0.02, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x, 1) }));
    kreuz(0, 7.3, 2.75, 3.1, 4, [1.05, 2.05], 2);
    F.box(0, 10.5, 0.04, 1.5, 0.75, 0.09, hell, { skip: 'k' });
    G.rect(0, 10.45, 0.105, 1.1, 0.6, P.glassDark);
    for (const s of [-1, 1]) lisene(s * 1.95, 7.2, 12.1, 0.22);
    for (const y of [3.95, 10.6]) F.box(0, y, 0.05, 7.9, 0.14, 0.14, hell, { skip: 'k' });
    F.box(0, 12.1, 0.08, 8.2, 0.3, 0.34, hell, { skip: 'k' });
    b.at(0, 0, 0, 0, () => schweif(0, [[3.95, 12.35], [3.6, 12.9], [2.85, 13.8], [2.42, 14.75], [2.2, 15.8], [1.75, 16.3], [1.4, 17.1], [1.12, 18.1], [0, 20]], 0.7));
    kreuz(0, 12.75, 1.3, 1.65, 2, [0.85], 4);
    for (const s of [-1, 1]) {
      kreuz(s * 1.75, 12.75, 0.42, 0.85, 1, [], 4);
      kreuz(s * 0.46, 15.9, 0.42, 0.95, 1, [], 5);
      lisene(s * 1.2, 12.4, 17.6, 0.18);
      lisene(s * 2.35, 12.4, 14.6, 0.18);
      lisene(s * 4, 11.2, 12.7, 0.3, 1.1);
      if (!lod) lisene(s * 2.35, 14.6, 15.2, 0.2, 0.8);
    }
    for (const [y, w] of [[14.6, 4.9], [15.55, 4.4], [17.6, 2.5]]) F.box(0, y, 0.06, w, 0.16, 0.16, hell, { skip: 'k' });
    fialchen(b, 0, 19.7, -0.35, 0.3, 1.5, hell);
  });

  // grüner Dachreiter über dem linken Flügel
  b.at(-10.4, 0, -6.6, 0, () => {
    const ring = (r, y) => [achteck(r), y];
    F.box(0, 17, 0, 1.7, 1.4, 1.7, dach, { skip: 'b' });
    loft(F, [ring(1.05, 18.3), ring(1.22, 18.7), ring(1.22, 19.1)], spitze, { bottom: true });
    loft(F, [ring(0.55, 19), ring(0.55, 20.6)], DUNKEL, { top: false });
    if (!lod) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + TAU / 16; F.box(Math.sin(a) * 0.78, 19.05, Math.cos(a) * 0.78, 0.16, 1.55, 0.16, gruen, { skip: 'tb' }); }
    b.dach(() => loft(F, [ring(1.12, 20.55), ring(0.95, 20.9), ring(0.72, 21.8), ring(0.4, 22.5), ring(0.36, 23.3), ring(0.5, 23.45), ring(0.2, 24.2), ring(0.04, 26.2)], gruen, { bottom: true }));
  });

  // schmale Achse neben dem Turm mit eigenem Giebel
  const [xs, zs] = [4.33, -1.45];
  F.box(xs, 0, zs - 1.5, 3.4, 12.2, 3, stein, { ...zug, skip: 'tb' });
  b.at(xs, 0, zs, 0, () => {
    zwilling(0, 1.6, 1.5, 1.75);
    kreuz(0, 4.5, 1.35, 1.7, 2, [0.95], 1);
    F.extrude(arch(0, 2.2, 7.15, 2.75, n), 0, 0.07, hell, { caps: 'f' });
    b.at(0, 0, 0.065, 0, () => { for (const [x, h] of [[-0.66, 1.6], [0, 2.15], [0.66, 1.6]]) G.extrude(arch(x, 0.5, 7.3, h, 6), 0.014, 0.02, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x, 2) }); });
    kreuz(0, 10.35, 1, 0.85, 2, [], 3);
    F.box(0, 3.95, 0.05, 3.4, 0.14, 0.14, hell, { skip: 'k' });
    F.box(0, 12.05, 0.08, 3.5, 0.28, 0.3, hell, { skip: 'k' });
    schweif(0, [[1.6, 12.3], [1.4, 12.9], [0.95, 13.6], [0.85, 14.4], [0, 16.4]], 0.5, 0.8);
    b.dach(() => F.extrude([[-1.5, 12.2], [1.5, 12.2], [0, 15.6]], -4, -0.4, dach));
    kreuz(0, 12.65, 0.45, 0.85, 1, [], 4);
    for (const s of [-1, 1]) lisene(s * 1.62, 10, 12.3, 0.24, 1.3);
    if (!lod) fialchen(b, 0, 16.2, -0.25, 0.22, 1, hell);
  });

  // rechte Ecke: abgeschrägt, mit Zeltdach und Gauben, nach rechts ein kleiner Giebel
  const eck = f => [[8, -1.75 + f], [13.6 + f * 0.4, -1.75 + f], [14.95 + f, -3.1 - f * 0.4 + f * 0.8], [14.95 + f, hinten - f], [8, hinten - f]];
  loft(F, [[eck(0), 0], [eck(0), 11.9]], stein, { top: false, ...zug });
  loft(F, [[eck(0.18), 11.7], [eck(0.18), 11.98]], hell, { bottom: true });
  loft(F, [[eck(0.09), 3.95], [eck(0.09), 4.1]], hell, { bottom: true });
  b.dach(() => loft(F, [[eck(0.3), 11.96], [[[8, -7], [10.6, -7], [10.9, -7.3], [10.9, -8.2], [8, -8.2]], 17.6]], dach));
  b.at(0, 0, -1.75, 0, () => {
    b.at(13, 0, 0, 0, () => { archWin(b, 0, 1.5, 0.75, 1.75, { frame: hell, pane: P.glassDark, fw: 0.2 }); kreuz(0, 4.5, 0.6, 1.7, 1, [0.95], 1); archWin(b, 0, 7.3, 0.6, 1.6, { frame: hell, pane: P.glassDark, fw: 0.16, licht: b.brennt(13, 2) }); kreuz(0, 9.85, 0.6, 1.4, 1, [0.75], 3); });
  });
  // die Schräge mit dem Steinbild auf seiner Konsole
  b.at(14.275, 0, -2.425, Math.PI / 4, () => {
    F.box(0, 5, 0.12, 0.95, 0.5, 0.5, hell, { skip: 'k' });
    if (!lod) { standbild(b, 0, 5.5, 0.16, 1.35, mix(stein, DUNKEL, 0.4)); F.box(0, 6.95, 0.14, 1, 0.8, 0.4, hell, { skip: 'k' }); }
    kreuz(0, 9.85, 0.7, 1.4, 1, [0.75], 3);
  });
  b.at(14.95, 0, -7.6, Math.PI / 2, () => {
    for (const x of [-3.2, -1.1, 1.1, 3.2]) { zwilling(x, 1.6, 1, 1.6); kreuz(x, 4.5, 1, 1.6, 2, [0.95], 1); kreuz(x, 7.2, 1, 1.7, 2, [1], 2); kreuz(x, 9.85, 1, 1.4, 2, [], 3); }
    schweif(0, [[2.3, 11.98], [2, 12.8], [1.35, 13.7], [1.15, 14.7], [0, 17]], 0.6, 0.82);
    kreuz(0, 12.6, 0.9, 1.2, 2, [], 4);
    fialchen(b, 0, 16.7, -0.3, 0.26, 1.3, hell);
  });
  if (!lod) for (const [x, zg, ry] of [[12.9, -2.6, 0], [13.9, -3.4, Math.PI / 4]]) b.at(x, 0, zg, ry, () => {
    F.box(0, 12.2, 0, 0.8, 1.05, 0.9, hell, { skip: 'b' });
    G.rect(0, 12.4, 0.46, 0.55, 0.7, P.glassDark);
    b.dach(() => F.frust(0, 13.25, -0.05, 1.1, 1.3, 0.1, 0.1, 1.1, dach));
  });

  // Der Turm
  const [xt, vt, bt] = [9.1, -0.75, 5.8];
  F.box(xt, 0, vt - 3.05, 6.2, 12.5, 6.1, stein, { ...zug, skip: 'tb' });
  F.box(xt, 12.4, vt - 3.05, bt, 11.3, bt, stein, { ...zug, skip: 'tb' });
  b.at(xt, 0, vt, 0, () => {
    // Portal mit Balkon darüber
    F.extrude(arch(0, 3.5, 0, 3.85, n), 0, 0.12, hell, { caps: 'f' });
    F.extrude(bogenrand(2.3, 2.05, 0.3, n), 0.12, 0.24, hell, { caps: 'f' });
    b.at(0, 0, 0.115, 0, () => loch(b, 0, 0, 2.2, 3.2));
    if (!lod) { for (const s of [-1, 1]) F.box(s * 1.2, 0, 0.16, 0.3, 1.9, 0.34, hell, { skip: 'kb' }); for (let i = 0; i < 5; i++) G.rect((i - 2) * 0.36, 0.05, 0.16, 0.05, 2.7 - Math.abs(i - 2) * 0.25, P.darkMetal); }
    F.box(0, 4, 0.32, 4.4, 0.16, 0.7, hell, { skip: 'k' });
    F.box(0, 4.16, 0.58, 4.4, 0.48, 0.14, hell, { skip: 'b' });
    for (const s of [-1, 1]) F.box(s * 2.35, 3.2, 0.3, 0.62, 2.3, 0.62, hell);
    kreuz(0, 4.85, 2.3, 1.75, 3, [0.95], 1);
    // das große Bogenfenster
    F.extrude(arch(0, 3.7, 7.25, 4.25, n), 0, 0.07, hell, { caps: 'f' });
    b.at(0, 0, 0.05, 0, () => kreuz(0, 7.45, 2.85, 2.45, 4, [0.85], 2));
    b.at(0, 0, 0.09, 0, () => { F.box(0, 9.9, 0.03, 1.55, 0.75, 0.08, hell, { skip: 'k' }); G.rect(0, 9.8, 0.08, 1.35, 0.7, P.glassDark); });
    for (const s of [-1, 1]) lisene(s * 2.15, 9.2, 12.2, 0.24);
    // Balkon mit durchbrochener Brüstung rund um den Turm
    F.box(0, 12.2, -2.9, 6.9, 0.26, 6.9, hell);
    for (const s of [-1, 1]) F.box(s * 1.75, 12.46, 0.38, 0.4, 0.95, 0.4, hell, { skip: 'b' });
    F.box(0, 12.46, 0.4, 6.7, lod ? 0.55 : 0.1, 0.14, hell, { skip: 'b' });
    if (!lod) { F.box(0, 12.92, 0.4, 6.7, 0.1, 0.16, hell); for (let i = 0; i < 16; i++) F.box((i - 7.5) * 0.42, 12.55, 0.4, 0.12, 0.38, 0.1, hell, { skip: 'tb' }); }
  });
  b.at(xt, 0, vt - 3.05 + bt / 2, 0, () => {
    F.extrude(arch(0, 3.4, 12.6, 2.9, n), 0, 0.07, hell, { caps: 'f' });
    b.at(0, 0, 0.06, 0, () => { F.extrude(arch(0, 2.8, 12.6, 2.55, n), 0, 0.02, mix(hell, stein, 0.35), { caps: 'f', sides: false }); kreuz(0, 12.75, 1.4, 0.95, 2, [], 4); });
    if (!lod) for (const [x, y] of [[-0.75, 14.15], [-0.3, 14.45], [0.3, 14.45], [0.75, 14.15], [0, 14.2]]) F.ball(x, y, 0.09, 0.2, hell, { ws: 6, hs: 4 });
    // Wappentafel
    F.box(0, 17.3, 0.04, 1.6, 2.1, 0.1, hell, { skip: 'k' });
    if (!lod) { F.box(0, 17.55, 0.1, 1, 1.4, 0.1, mix(hell, stein, 0.3), { skip: 'k' }); F.box(0, 19.4, 0.08, 1.9, 0.22, 0.2, hell, { skip: 'k' }); F.ball(0, 18.3, 0.14, 0.3, hell, { ws: 6, hs: 4 }); }
  });
  b.at(xt, 0, vt - 3.05, 0, () => {
    // Umgang, darüber auf jeder Seite das Zifferblatt zwischen geschweiften Mauern, an den Ecken Pfosten
    F.box(0, 23.5, 0, bt + 0.5, 0.24, bt + 0.5, hell);
    F.box(0, 23.74, 0, 4.7, 3.9, 4.7, stein, { skip: 'tb' });
    rundum(b, 4, bt / 2 + 0.1, i => {
      F.box(0, 23.74, 0, bt + 0.2, lod ? 0.75 : 0.1, 0.14, hell, { skip: 'b' });
      if (!lod) { F.box(0, 24.4, 0, bt + 0.2, 0.12, 0.18, hell); for (let j = 0; j < 9; j++) F.box((j - 4) * 0.62, 23.82, 0, 0.2, 0.6, 0.12, hell, { skip: 'tb' }); }
      F.extrude([[-0.62, 24.5], [-0.62, 23.4], [0, 22.7], [0.62, 23.4], [0.62, 24.5]], -0.1, 0.42, hell);
      b.at(0, 0, -0.62, 0, () => {
        F.box(0, 24.5, 0.03, 2.5, 3.3, 0.3, hell, { skip: 'k' });
        b.at(0, 0, 0.19, 0, () => {
          G.disc(0, 26.55, 0.0, 1, FASSADE.kiesel, { seg: lod ? 10 : 20 });
          if (!lod) for (let k = 0; k < 12; k++) b.xf([0, 26.55, 0.015], [0, 0, (k * TAU) / 12], 1, () => G.rect(0, 0.66, 0, 0.07, 0.22, DUNKEL));
          if (!lod) for (const [a, l] of [[-0.8, 0.78], [0.35, 0.5]]) b.xf([0, 26.55, 0.03], [0, 0, a], 1, () => G.rect(0, -0.1, 0, 0.09, l, DUNKEL));
        });
      });
      // die geschwungene Eckmauer
      b.at(0, 0, -0.35, 0, () => { for (const s of [-1, 1]) F.extrude(s > 0 ? [[1.25, 24], [2.75, 24], [2.75, 25.7], [2.2, 25.9], [1.9, 26.6], [1.75, 27.4], [1.25, 27.7]] : [[-1.25, 24], [-1.25, 27.7], [-1.75, 27.4], [-1.9, 26.6], [-2.2, 25.9], [-2.75, 25.7], [-2.75, 24]], -0.3, 0.05, i % 2 ? stein : mix(stein, hell, 0.12)); });
    });
    for (const x of [-2.75, 2.75]) for (const z of [-2.75, 2.75]) {
      F.box(x, 23.7, z, 0.55, 2.4, 0.55, hell, { skip: 'b' });
      F.frust(x, 26.1, z, 0.75, 0.75, 0.1, 0.1, 1.1, hell);
      // Ecktürmchen am Fuß des Helms
      const [ex, ez] = [Math.sign(x) * 1.75, Math.sign(z) * 1.75];
      const e = (r, y) => [achteck(r).map(([px, pz]) => [px + ex, pz + ez]), y];
      loft(F, [e(0.5, 27.4), e(0.5, 28.7)], helm, { top: false });
      loft(F, [e(0.66, 28.65), e(0.36, 29.3), e(0.03, 31)], helm, { bottom: true });
      if (!lod) F.box(ex, 27.95, ez, 1, 0.5, 0.5, DUNKEL);
    }
    F.box(0, 27.6, 0, 4.9, 0.16, 4.9, hell);
    const r = (radius, y) => [achteck(radius / FLACH), y];
    b.dach(() => loft(F, [r(2.45, 27.75), r(2.05, 28.7), r(1.7, 30), r(1.45, 31.7)], helm, { bottom: true, top: false }));
    // Galerie, offene Laterne, Haube, zweite Laterne und Nadel
    loft(F, [r(1.75, 31.65), r(1.75, 31.85)], helm, { bottom: true });
    loft(F, [r(1.62, 31.8), r(1.62, 32.4)], helm, { top: false });
    loft(F, [r(0.85, 31.8), r(0.85, 34)], DUNKEL, { top: false });
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + TAU / 16; F.box(Math.sin(a) * 1.2, 31.9, Math.cos(a) * 1.2, 0.26, 2.05, 0.26, helm, { skip: 'tb' }); }
    b.dach(() => loft(F, [r(1.5, 33.9), r(1.55, 34.1), r(1.25, 34.35), r(1.08, 35), r(0.62, 35.75)], mix(helm, DECKE.zinn, 0.35), { bottom: true }));
    loft(F, [r(0.6, 35.7), r(0.56, 37)], helm, { top: false });
    if (!lod) rundum(b, 8, 0.58, () => loch(b, 0, 35.9, 0.22, 0.8));
    b.dach(() => loft(F, [r(0.8, 36.95), r(0.82, 37.1), r(0.4, 37.5), r(0.2, 39), r(0.05, 40.7)], mix(spitze, DECKE.zinn, 0.4), { bottom: true }));
    if (!lod) rundum(b, 4, 1.62, () => { F.box(0, 30.1, 0.05, 0.45, 0.75, 0.5, helm); F.rect(0, 30.2, 0.31, 0.24, 0.5, DUNKEL); });
    F.box(0, 40.6, 0, 0.07, 1.4, 0.07, P.gold);
    F.box(0.12, 41.3, 0, 0.6, 0.4, 0.05, P.gold);
  });
}), ELBERFELD.stein);

/** Kleine Fiale: Schaft, vorspringender Kragen und Spitze. */
function fialchen(b, x, y, z, w, h, farbe) {
  b.F.box(x, y, z, w, h * 0.5, w, farbe, { skip: 'b' });
  b.F.frust(x, y + h * 0.5, z, w * 1.7, w * 1.7, 0.04, 0.04, h * 0.5, farbe);
}

// Jerewan, das Museumsgebäude am Platz der Republik, von Süden über die singenden Fontänen gesehen: eine offene Halle aus gelblichem
// Tuff mit elf Bögen, der mittlere groß und mehrfach gestuft unter dem geknickten Gesims, dahinter der hohe Saalbau mit abgeschrägten
// Ecken. Maßstab etwa 0,4. Die niedrigen Seitenflügel, die Antennen und die Plakate in den Bögen fehlen.
const JEREWAN = { tuff: mix(FASSADE.muschel, STEIN.kalk, 0.4), hell: mix(FASSADE.muschel, STEIN.hellsand, 0.65), rand: mix(FASSADE.lehm, STEIN.bruch, 0.45), basalt: DECKE.zinn, tief: mix(P.walnut, STEIN.bruch, 0.3) };
export const museumJerewan = quader(bauwerk(42, 16.6, 20.4, b => {
  const { F, G, lod } = b;
  const { tuff, hell, rand, basalt, tief } = JEREWAN;
  const zug = { g: [0.9, 1.05] };
  const n = lod ? 6 : 12;
  const z = -2.2; // Wandebene
  const boden = 0.75;
  const halb = 21;

  // Stufen über die ganze Breite
  for (let i = 0; i < (lod ? 1 : 4); i++) F.box(0, 0, z / 2 - 0.2 - i * 0.24, 2 * halb - 0.3 - i * 0.1, lod ? boden : (boden * (i + 1)) / 4, -z - 0.4 - i * 0.4 + 2, basalt, { skip: 'b' });

  /** Mauer mit offenen Bögen von x0 bis x1: oben gibt den Umriss über den Bögen, boegen je [Mitte, Breite, Höhe]. */
  const mauer = (x0, x1, boegen, oben, dick, vor) => {
    const unten = boegen.flatMap(([x, w, h]) => { const a = arch(x, w, boden, h, n); return [a[0], ...a.slice(2).reverse(), a[1]]; });
    F.extrude([[x0, boden], ...unten, [x1, boden], ...oben], z - dick + vor, z + vor, tuff, zug);
  };
  const seiten = [10.05, 12.9, 15.75, 18.6];
  for (const s of [-1, 1]) {
    const xs = seiten.map(x => s * x).sort((p, q) => p - q);
    const [x0, x1] = s > 0 ? [8.9, halb - 0.4] : [-halb + 0.4, -8.9];
    mauer(x0, x1, xs.map(x => [x, 1.55, 4.9]), [[x1, 10.2], [x0, 10.2]], 1, 0);
    b.at(0, 0, z, 0, () => {
      const m = (x0 + x1) / 2;
      for (const x of xs) {
        // zweimal gestufter Bogen über Pfeilern
        b.at(x, 0, 0, 0, () => {
          F.extrude(bogenrand(2.05, 4.9, 0.34, n), 0, 0.12, hell);
          if (!lod) F.extrude(bogenrand(1.55, 4.88, 0.2, n), -0.02, 0.06, rand, { caps: 'f' });
        });
      }
      for (const x of [x0 + (s > 0 ? 0.3 : 0.45), ...[11.48, 14.33, 17.18].map(v => s * v), x1 - (s > 0 ? 0.45 : 0.3)]) {
        F.box(x, boden, 0.06, 0.75, 0.95, 0.24, basalt, { skip: 'kb' });
        F.box(x, boden + 0.95, 0.05, 0.62, 3, 0.14, tuff, { skip: 'k' });
        F.box(x, boden + 3.95, 0.08, 0.86, 0.22, 0.24, hell, { skip: 'k' });
      }
      // vertieftes Band mit drei kleinen Blendbögen
      for (const y of [7.55, 8.55]) F.box(m, y, 0.03, 10.4, 0.1, 0.08, hell, { skip: 'k' });
      if (!lod) for (const x of [11.48, 14.33, 17.18]) F.extrude(arch(s * x, 0.62, 7.6, 1.35, 8), 0, 0.09, hell, { caps: 'f' });
    });
    gesims(b, x0 - (s > 0 ? 0 : 0.3), x1 + (s > 0 ? 0.3 : 0), 10.2, z, hell, rand);
  }
  // Mittelbau: ein großer und zwei schmale Bögen, darüber das Gesims, das zur Mitte ansteigt
  const knick = [[8.95, 10.25], [5.2, 10.45], [0, 12.1], [-5.2, 10.45], [-8.95, 10.25]];
  mauer(-8.95, 8.95, [[-6, 1.6, 5.05], [0, 4.2, 6.6], [6, 1.6, 5.05]], knick, 1.5, 0.35);
  b.at(0, 0, z + 0.35, 0, () => {
    for (const [i, [w, dick]] of [[4.2, 0.42], [5.05, 0.4], [5.85, 0.42], [6.7, 0.36]].entries()) F.extrude(bogenrand(w, 5.25, dick, n + 4), 0, 0.08 + i * 0.05, i % 2 ? tuff : hell);
    for (const s of [-1, 1]) {
      for (const [i, [w, dick]] of [[1.6, 0.36], [2.35, 0.36]].entries()) b.at(s * 6, 0, 0, 0, () => F.extrude(bogenrand(w, 5, dick, n), 0, 0.08 + i * 0.05, i ? hell : rand));
      // Bündel aus schmalen Säulen an den Leibungen
      for (const [x, w] of [[2.35, 0.36], [2.78, 0.34], [3.2, 0.34], [4.55, 0.3], [4.95, 0.26], [7.05, 0.26], [7.45, 0.3], [8.55, 0.5]]) {
        F.box(s * x, boden + 0.9, 0.07, w, 3.5, 0.2, x < 3.4 ? hell : tuff, { skip: 'kb' });
      }
      for (const [x, w] of [[2.8, 1.35], [4.75, 0.85], [7.3, 0.85], [8.55, 0.7]]) { F.box(s * x, boden, 0.1, w, 0.92, 0.32, basalt, { skip: 'kb' }); F.box(s * x, 5.1, 0.12, w + 0.08, 0.2, 0.34, hell, { skip: 'k' }); }
      // achteckiges Fenster
      loft8(b, s * 6.1, 8.05, 0.72, 0.1, hell); loft8(b, s * 6.1, 8.05, 0.5, 0.13, DUNKEL);
      if (!lod) for (const a of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2]) b.xf([s * 6.1, 8.05, 0.145], [0, 0, a], 1, () => G.rect(0, -0.46, 0, 0.05, 0.92, hell));
    }
  });
  // das geknickte Gesims mit Zahnschnitt und die Brüstung dahinter
  const kante = knick.map(([x, y], i) => [i % 4 ? x : x * 1.015, y]); // das Gesims steht seitlich etwas über
  for (let i = 0; i < 4; i++) {
    const [[xb, yb], [xa, ya]] = [kante[i], kante[i + 1]];
    F.extrude([[xa, ya - 0.05], [xb, yb - 0.05], [xb, yb + 0.32], [xa, ya + 0.32]], z - 0.6, z + 0.86, hell);
    F.extrude([[xa, ya - 0.72], [xb, yb - 0.72], [xb, yb - 0.04], [xa, ya - 0.04]], z + 0.36, z + 0.47, mix(tuff, rand, 0.4), { caps: 'f' });
    if (!lod) for (let j = 0; j < 14; j++) { const t = (j + 0.5) / 14; F.box(xa + (xb - xa) * t, ya + (yb - ya) * t - 0.24, z + 0.62, 0.17, 0.2, 0.26, hell, { skip: 'kt' }); }
  }
  F.box(0, 10.3, z - 2.4, 18.3, 1.05, 3.6, rand, { skip: 'b' });
  F.box(0, 11.2, z - 2.2, 10.2, 1.75, 3.2, rand, { skip: 'b' });

  // Halle dahinter: Rückwand mit Türen, Decke und die seitlichen Wände
  F.box(0, 0, -9.6, 2 * halb - 1.2, 10.3, 10, tuff, { ...zug, skip: 'b' });
  F.rect(0, boden, -4.58, 2 * halb - 1.4, 9, tief);
  F.box(0, 9.7, -3.95, 2 * halb - 1.1, 0.4, 2.5, tief, { skip: 't' });
  for (const s of [-1, 1]) F.box(s * (halb - 0.75), 0, -3.6, 0.7, 10.25, 2.9, tuff, { ...zug, skip: 'tb' });
  b.at(0, boden, -4.56, 0, () => {
    archWin(b, 0, 0, 2.6, 4.9, { frame: rand, pane: P.petrol, fw: 0.2, licht: b.brennt(0, 0) });
    if (!lod) for (const x of seiten) for (const s of [-1, 1]) archWin(b, s * x, 0, 1, 2.6, { frame: rand, pane: P.petrol, fw: 0.12 });
  });
  // die Seiten des Baus: Bogenfenster über Rechteckfenstern, wie auf dem Foto von der Ecke
  for (const s of [-1, 1]) b.at(s * (halb - 0.6), 0, -9.6, (s * Math.PI) / 2, () => { for (const x of [-3, 0, 3]) { archWin(b, x, 5.8, 1, 2.2, { frame: hell, pane: P.glassDark, fw: 0.14, licht: b.brennt(x, 1) }); b.win(x, 2.6, 0.95, 1.6, { frame: hell, cross: 1, sill: false }); } });

  // Der Saalbau: Sockel, Block mit abgeschrägten Ecken und Nischen, zwei Reihen Fenster, Gesims und das zurückgesetzte Oberteil
  const achtkant = (w, t, k) => [[-w + k, t], [w - k, t], [w, t - k], [w, -t + k], [w - k, -t], [-w + k, -t], [-w, -t + k], [-w, t - k]];
  b.at(0, 0, -10, 0, () => {
    F.box(0, 10.2, 0, 17.4, 1.9, 12.2, tuff, { skip: 'b' });
    F.box(0, 12.05, 0, 17.7, 0.24, 12.5, hell);
    loft(F, [[achtkant(7.9, 5.6, 1.7), 12.2], [achtkant(7.9, 5.6, 1.7), 17.4]], tuff, { top: false });
    loft(F, [[achtkant(8, 5.7, 1.7), 17.35], [achtkant(8.35, 6.05, 1.8), 17.75], [achtkant(8.35, 6.05, 1.8), 17.95]], hell, { bottom: true });
    loft(F, [[achtkant(6.4, 4.4, 1.5), 17.9], [achtkant(6.4, 4.4, 1.5), 19.6]], tuff, { top: false });
    b.dach(() => loft(F, [[achtkant(6.65, 4.65, 1.6), 19.55], [achtkant(6.65, 4.65, 1.6), 19.8], [achtkant(3, 1.4, 0.8), 20.35]], hell, { bottom: true }));
    b.at(0, 0, 5.6, 0, () => {
      for (let i = -3; i <= 3; i++) { kreuzfenster(b, i * 1.42, 12.75, 0.9, 1.15, 1, [], hell, { rand: 0.08, licht: b.brennt(i, 3) }); kreuzfenster(b, i * 1.42, 14.75, 0.9, 1.55, 1, [], hell, { rand: 0.08, licht: b.brennt(i, 4) }); }
    });
    // von Weitem sieht man die Seiten nur flach
    if (!lod) for (const s of [-1, 1]) {
      b.at(s * 7.9, 0, 0, (s * Math.PI) / 2, () => { for (let i = -2; i <= 2; i++) { kreuzfenster(b, i * 1.42, 12.75, 0.9, 1.15, 1, [], hell, { rand: 0.08 }); kreuzfenster(b, i * 1.42, 14.75, 0.9, 1.55, 1, [], hell, { rand: 0.08 }); } });
      b.at(s * 7.05, 0, 4.75, (s * Math.PI) / 4, () => { F.extrude(arch(0, 1.3, 12.6, 3.9, 8), 0, 0.07, hell, { caps: 'f' }); b.at(0, 0, 0.07, 0, () => loch(b, 0, 12.7, 1.02, 3.65, false, mix(tuff, tief, 0.5))); });
    }
    if (!lod) b.at(0, 0, 4.4, 0, () => { for (let i = -2; i <= 2; i++) loch(b, i * 0.75, 18.35, 0.44, 0.62, false, tief); });
  });
}), JEREWAN.tuff);

/** Achteckige Scheibe in der Wandebene, eine flache Seite unten. */
function loft8(b, x, y, r, vor, farbe) {
  b.F.extrude(achteck(r).map(([px, py]) => [x + px, y + py]), 0, vor, farbe, { caps: 'f' });
}

/** Gerades Gesims mit Zahnschnitt vor der Wand bei z, darüber die niedrige Brüstung. */
function gesims(b, x0, x1, y, z, hell, rand) {
  const { F, lod } = b;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y - 0.06, z - 0.2, w, 0.34, 1.3, hell);
  F.box(m, y + 0.26, z - 0.45, w - 0.3, 0.62, 0.8, rand, { skip: 'b' });
  if (lod) return;
  const n = Math.round(w / 0.36);
  for (let i = 0; i < n; i++) F.box(x0 + ((i + 0.5) * w) / n, y - 0.25, z + 0.24, 0.17, 0.2, 0.26, hell, { skip: 'kt' });
}

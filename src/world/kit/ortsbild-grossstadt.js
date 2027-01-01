// Drei Bauwerke, die in echt genau hinter dem Brunnen stehen, den das Spiel schon hat: das Neue Rathaus in München, die Frauenkirche
// in Nürnberg und das Gewandhaus in Leipzig. Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { PAL as P } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader } from './ortsbild-bau.js';
import { arch, archWin } from './haus-bau.js';
import { loft, ngon, spire } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum, strebepfeiler } from './ortsbild-kirchen.js';

const TAU = Math.PI * 2;
export const DUNKEL = 0x2b2a2c; // tiefe Öffnungen und Bleiglas
const rund = (r, n) => ngon(n, r);

/** Dunkle Öffnung mit Spitz- oder Rundbogen in der Wandebene. */
export const loch = (b, x, y, w, h, spitz = false, farbe = DUNKEL) => b.F.extrude(arch(x, w, y, h, b.lod ? 4 : 8, spitz), 0.014, 0.02, farbe, { caps: 'f', sides: false });

/** Bogenlauf: der Streifen zwischen zwei Bögen, unten offen, damit am Boden keine Kante doppelt liegt. */
export function bogenlauf(x, w, h, wi, hi, n) {
  const [a, i] = [arch(x, w, 0, h, n, true), arch(x, wi, 0, hi, n, true)];
  return [...a.slice(1), a[0], i[0], ...i.slice(1).reverse()];
}

export { strebepfeiler };

/** Fiale: ein schlanker Pfeiler mit Spitze, Fuß bei y, oben bei y + h. */
export function fiale(b, x, y, z, w, h, farbe) {
  const { F } = b;
  const schaft = h * 0.74;
  F.box(x, y, z, w, schaft, w, farbe, { skip: 'b' });
  if (!b.lod) F.box(x, y + schaft - 0.05, z, w * 1.4, 0.12, w * 1.4, farbe);
  F.frust(x, y + schaft, z, w * 0.96, w * 0.96, 0.03, 0.03, h - schaft, farbe, { skip: 'b' });
}

/** Maßwerkfenster: dunkle Scheibe mit Rahmen, senkrechten Stäben und einem Ring im Bogen. */
export function masswerk(b, x, y, w, h, bahnen, rahmen, fw = 0.18, scheibe = P.petrol) {
  const { G, lod } = b;
  archWin(b, x, y, w, h, { frame: rahmen, pane: scheibe, cross: 0, fw, pointed: true });
  if (lod) return;
  for (let i = 1; i < bahnen; i++) G.rect(x - w / 2 + (i * w) / bahnen, y, 0.03, 0.07, h - w * 0.75, rahmen);
  G.rect(x, y + h * 0.42, 0.035, w, 0.07, rahmen);
  b.xf([x, y + h - w * 0.62, 0.035], [0, 0, 0], 1, () => G.extrude(rund(w * 0.24, 10), 0, 0.02, rahmen, { caps: 'f', holes: [rund(w * 0.17, 10)], sides: false }));
}

/** Turm- oder Erkerspitze über einem Achteck, oben mit goldener Kugel. */
function spitzhelm(b, y0, y1, r, farbe) {
  b.dach(() => spire(b.F, achteck(r), y0, y1, farbe));
  if (!b.lod) b.G.ball(0, y1 + 0.05, 0, 0.13, P.gold, { ws: 6, hs: 4 });
}

/** Runde Turmuhr mit blauem Blatt, Ring mit zwölf Strichen und goldenen Zeigern. rand: Farbe eines schmalen Rands ganz außen. */
function blaueUhr(b, x, y, r, { blatt, ring = 0xe9e2cf, strich = blatt, rand }) {
  const { G } = b;
  if (rand) G.disc(x, y, 0.03, r * 1.09, rand, { seg: b.lod ? 10 : 20 });
  G.disc(x, y, 0.05, r, ring, { seg: b.lod ? 10 : 20 });
  G.disc(x, y, 0.07, r * 0.66, blatt, { seg: b.lod ? 10 : 20 });
  if (b.lod) return;
  for (let i = 0; i < 12; i++) b.xf([x, y, 0.08], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, r * 0.72, 0, r * 0.08, r * 0.2, strich));
  for (const [a, l] of [[-0.95, 0.42], [1.05, 0.62]]) b.xf([x, y, 0.09], [0, 0, -a], 1, () => G.rect(0, 0, 0, r * 0.08, r * l, P.gold));
}

// München, das Neue Rathaus am Marienplatz, von Süden, wie man es am Fischbrunnen sieht: links der 85 m hohe Turm mit dem Glockenspiel
// aus grünem Kupfer, die Wände links aus grauem Stein, rechts aus Backstein, alles mit hellen Pfeilern und Fialen. Rechts der große
// Schaugiebel zwischen zwei Türmchen. Alles im Maßstab 0,46, die Rückseite mit ihren Höfen fehlt.
const MUENCHEN = { stein: 0xddd3bf, grau: 0x95877a, rot: 0xad7154, bogen: 0xdccba6, dach: 0x483a37, helm: 0x3d3d44, kupfer: 0x44705f };
export const rathausMuenchen = klinker(quader(bauwerk(47.4, 13.4, 39.4, b => {
  const { F, G, lod } = b;
  const { stein, grau, rot, bogen, dach, helm, kupfer } = MUENCHEN;
  const z = -1.7; // Wandebene
  const tief = 11.4;
  const traufe = 9.7;
  const xt = -10.75; // Mitte des Turms
  const zug = { g: [0.9, 1.04] };

  // Baukörper: links grauer Stein, rechts vom Erker Backstein, unten überall heller Kalkstein, darüber ein Dach mit einem First
  F.box(-11.6, 3.1, z - tief / 2, 22.8, traufe - 3.1, tief, grau, { ...zug, skip: 'b' });
  F.box(11.6, 3.1, z - tief / 2, 23.6, traufe - 3.1, tief, rot, { ...zug, skip: 'b' });
  F.box(0.2, 0, z - tief / 2, 46.5, 3.18, tief + 0.1, bogen, { ...zug, skip: 'b' });
  b.gable(0.1, traufe + 0.3, z - tief / 2, 46, tief - 1, 4.3, dach, { axis: 'x', giebel: rot, og: 0, oe: 0.05, ridge: false });
  // zwei Gauben im rechten Dach
  if (!lod) for (const x of [17.6, 20.4]) F.extrude([[x - 0.42, 10.9], [x + 0.42, 10.9], [x, 11.55]], z - 2.4, z - 1.1, helm);
  // Stufengiebel an beiden Enden des Dachs, links aus hellem Stein, rechts aus Backstein
  for (const [x, farbe] of [[-22.8, stein], [23.2, rot]]) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const t = (i + 0.5) / 6;
    F.box(x, traufe + 0.2, z - tief / 2 + s * (tief / 2) * (1 - t), 0.5, 4.5 * t + 0.75, tief / 12 + 0.04, farbe, { skip: 'b' });
  }

  /** Eine Achse der Wand: Bogen im Erdgeschoss, darüber drei Geschosse mit Zwillingsfenstern. */
  const achse = (x, w, wand, laden) => {
    b.at(x, 0, z + 0.05, 0, () => {
      loch(b, 0, 0, w * 0.82, 2.65);
      if (laden) {
        if (lod) F.rect(0, 1.62, 0.05, w * 0.7, 0.4, laden);
        else b.xf([0, 1.95, 0.05], [0.72, 0, 0], 1, () => F.box(0, 0, 0.32, w * 0.7, 0.05, 0.62, laden));
      } else if (!lod) G.rect(0, 0.15, 0.025, w * 0.6, 1.5, P.glassDark, { licht: b.brennt(x, 0) });
    });
    b.at(x, 0, z, 0, () => {
      for (const [y, h, spitz] of [[3.75, 1.2], [5.6, 1.3], [7.6, 1.55, wand === rot]]) {
        if (lod) { F.rect(0, y, 0.03, w * 0.56, h, mix(DUNKEL, stein, 0.12)); continue; }
        for (const s of [-1, 1]) {
          if (spitz) archWin(b, s * w * 0.16, y, w * 0.24, h, { frame: stein, pane: P.glassDark, cross: 0, fw: 0.09, licht: b.brennt(x + s, y) });
          else b.win(s * w * 0.16, y, w * 0.25, h, { frame: stein, cross: 1, sill: false });
        }
      }
    });
  };
  /** Pfeiler zwischen zwei Achsen, oben mit Fiale. */
  const pfeiler = (x, hoch = 11.9) => {
    F.box(x, 0, z + 0.12, 0.34, 3.1, 0.34, bogen, { skip: 'b' });
    F.box(x, 3.1, z + 0.12, 0.3, 6.7, 0.3, stein, { skip: 'b' });
    fiale(b, x, 9.8, z + 0.12, 0.3, hoch - 9.8, stein);
    if (!lod) {
      // Figur unter einem Baldachin
      F.box(x, 5.1, z + 0.33, 0.22, 0.85, 0.2, mix(stein, DUNKEL, 0.35));
      F.frust(x, 6.05, z + 0.33, 0.34, 0.3, 0.03, 0.03, 0.7, stein);
    }
  };
  /** Gesims mit durchbrochener Brüstung: von x0 bis x1, Fuß y. */
  const bruestung = (x0, x1, y, h, farbe, zinnen = 0) => {
    const [m, w] = [(x0 + x1) / 2, x1 - x0];
    F.box(m, y - 0.18, z + 0.16, w, 0.18, 0.44, farbe);
    F.box(m, y, z + 0.3, w, lod ? h : 0.1, 0.1, farbe, { skip: 'b' });
    if (!lod) {
      const n = Math.round(w / 0.42);
      F.box(m, y + h - 0.1, z + 0.3, w, 0.1, 0.12, farbe);
      for (let i = 0; i < n; i++) F.rect(x0 + ((i + 0.5) * w) / n, y + 0.1, z + 0.3, 0.13, h - 0.2, farbe);
    }
    for (let i = 0; i < zinnen; i++) F.box(x0 + ((i + 0.5) * w) / zinnen, y + h, z + 0.3, (w / zinnen) * 0.55, 0.3, 0.12, farbe, { skip: 'b' });
  };

  const reihe = (x0, x1, n, wand, laeden = []) => {
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      achse(x0 + (i + 0.5) * w, w, wand, laeden[i]);
      if (i) pfeiler(x0 + i * w);
    }
    bruestung(x0, x1, 3.2, 0.45, stein);
    for (const y of [5.22, 7.18]) F.box((x0 + x1) / 2, y, z + 0.05, x1 - x0, 0.14, 0.1, stein, { skip: 'k' });
    const ziegel = wand === rot && x0 > 15;
    bruestung(x0, x1, 9.85, 0.6, ziegel ? rot : stein, lod ? 0 : ziegel ? n * 3 : n * 2);
  };
  reihe(-21.4, -13.4, 4, grau);
  reihe(-8.1, -0.8, 3, grau);
  reihe(0.4, 7, 3, rot);
  reihe(16.2, 22.8, 3, rot, [0x3f74c4, 0x3f74c4, 0x3f74c4]);
  // Die beiden Schmalseiten zur Weinstraße und zur Dienerstraße gehen genauso weiter
  for (const [s, x, wand] of [[-1, -23.05, grau], [1, 23.45, rot]]) b.at(x, 0, z - tief / 2, (s * Math.PI) / 2, () => b.at(0, 0, -z, 0, () => reihe(-4.6, 4.6, 3, wand)));

  // Erker und Türmchen vor der Wand: achteckig, mit heller oder dunkler Spitze
  const tuermchen = (x, r, y0, y1, y2, spitze, farbe = stein) => b.at(x, 0, z + 0.05, 0, () => {
    loft(F, [...(y0 ? [[achteck(r * 0.55), y0 - 0.5]] : []), [achteck(r), y0], [achteck(r), y1]], farbe, { top: false });
    loft(F, [[achteck(r * 1.18), y1 - 0.16], [achteck(r * 1.18), y1 + 0.08]], farbe, { bottom: true });
    spitzhelm(b, y1 + 0.08, y2, r * 0.98, spitze);
    if (!lod) rundum(b, 8, r * FLACH, i => { if (i !== 4) for (const y of [y1 - 1.6, 7.7, 5.6]) if (y > y0 + 0.2) loch(b, 0, y, r * 0.42, 1.1, true); });
  });
  tuermchen(-0.2, 0.66, 3.2, 11.9, 16.1, stein);
  tuermchen(7.35, 0.58, 0, 12.3, 18, helm);
  tuermchen(15.75, 0.58, 0, 12.3, 18, helm);
  tuermchen(23.05, 0.52, 0, 11.3, 15.6, helm);
  // Der Eckturm links hat über dem Dach zwei Geschosse mit einem Umgang
  tuermchen(-22.1, 1.12, 3.4, 15.2, 17.8, stein);
  b.at(-22.1, 0, z + 0.05, 0, () => loft(F, [[achteck(1.2), 12.6], [achteck(1.46), 12.8], [achteck(1.46), 13.4]], stein, { bottom: true }));
  b.at(-22.1, 0, z + 0.05, 0, () => spitzhelm(b, 17, 19.8, 0.3, stein)); // (mit der goldenen Kugel, die der untere Helm verschluckt)

  // Schaugiebel: unten drei große Bögen, darüber die offene Laube, der Saal mit seinen Maßwerkfenstern und der Giebel mit den Fialen
  const xg = 11.55;
  b.at(xg, 0, z + 0.25, 0, () => {
    F.box(0, 0, -0.15, 7.6, 3.2, 0.3, bogen, { skip: 'bk' });
    F.box(0, 3.2, -0.15, 7.6, 7, 0.3, stein, { skip: 'bk' });
    for (const x of [-1.75, 0, 1.75]) {
      loch(b, x, 0, 1.42, 2.6);
      if (lod) F.rect(x, 3.8, 0.02, 1.35, 1.05, DUNKEL);
      else b.win(x, 3.8, 1.35, 1.05, { frame: stein, cross: 1, sill: false });
      loch(b, x, 5.35, 1.4, 2.05, true);
      // Wimperg über der Laube, dahinter das Fenster des Saals
      const [l, r] = [x - 0.86, x + 0.86];
      if (!lod) for (const [a, c] of [[l, x], [r, x]]) F.rod([a, 7.1, 0.16], [c, 8.5, 0.16], 0.07, stein, { seg: 4 });
      archWin(b, x, 8.05, 1.3, 1.75, { frame: stein, pane: P.glassDark, cross: 0, fw: 0.1, pointed: false, licht: b.brennt(x, 8) });
      if (!lod) for (const s of [-0.22, 0.22]) G.rect(x + s, 8.05, 0.03, 0.06, 1.25, stein);
    }
    for (const s of [-1, 1]) {
      loch(b, s * 3.15, 0.7, 0.62, 1.5);
      for (const y of [3.8, 5.7, 8]) loch(b, s * 3.15, y, 0.6, 1.35, true);
    }
    for (const x of [-2.63, -0.875, 0.875, 2.63]) F.box(x, 3.2, 0.08, 0.26, 7, 0.24, stein, { skip: 'bk' });
    F.box(0, 5.0, 0.2, 5.6, 0.12, 0.5, stein);
    F.box(0, 5.12, 0.4, 5.6, lod ? 0.42 : 0.12, 0.1, stein);
    if (!lod) {
      for (let i = 0; i < 14; i++) F.rect(-2.6 + i * 0.4, 5.2, 0.4, 0.12, 0.3, stein);
      F.box(0, 5.46, 0.4, 5.6, 0.1, 0.12, stein);
    }
    F.box(0, 3.1, 0.1, 7.7, 0.18, 0.4, stein);
    F.box(0, 10.1, 0.1, 7.7, 0.2, 0.4, stein);
    // Giebelfeld aus Backstein mit hellen Pfeilern, die über den Rand hinausragen
    const giebel = x => 10.2 + 5.9 * (1 - Math.abs(x) / 3.75);
    F.extrude([[-3.75, 10.2], [3.75, 10.2], [0, 16.1]], -1.1, 0, mix(rot, stein, 0.45));
    for (const s of [-1, 1]) F.rod([s * 3.8, 10.2, 0.02], [0, 16.2, 0.02], 0.15, stein, { seg: 4 });
    const stufen = [[0.95, 18.8], [2, 15.4], [2.9, 16], [3.7, 0]];
    fiale(b, 0, 14.9, 0.06, 0.24, 3.1, stein);
    for (const s of [-1, 1]) for (const [i, [x, h]] of stufen.entries()) {
      if (x < 3) fiale(b, s * x, giebel(x) - 2.2, 0.06, 0.3, h - giebel(x) + 2.2, stein);
      if (!i) continue;
      // die durchbrochene Stufe zwischen zwei Pfeilern
      const [xi, y] = [stufen[i - 1][0], giebel(x) + 1.35];
      F.box((s * (x + xi)) / 2, y, 0.06, x - xi, 0.14, 0.14, stein);
      if (!lod) for (const t of [0.33, 0.67]) { const q = xi + (x - xi) * t; F.rect(s * q, giebel(q) - 0.1, 0.06, 0.1, Math.max(0.1, y - giebel(q) + 0.12), stein); }
    }
    for (const x of [-2.4, -1.3, -0.36, 0.36, 1.3, 2.4]) loch(b, x, 10.55, 0.5, 1.15, true);
    if (!lod) {
      for (const s of [-1, 1]) for (const [x, y, h] of [[1.3, 12.2, 1.1], [0.36, 12.2, 1]]) loch(b, s * x, y, 0.46, h, true, mix(rot, DUNKEL, 0.35));
      // das Wappen im Giebel und die Figur auf der Spitze
      F.box(0, 13.4, 0.1, 0.85, 1.05, 0.2, stein);
      F.ball(0, 14.75, 0.12, 0.26, stein, { ws: 6, hs: 4 });
      F.box(0, 18, 0.06, 0.2, 0.7, 0.16, kupfer, { skip: 'b' });
    }
  });

  // Der Turm
  b.at(xt, 0, -2.6, 0, () => {
    const h1 = 19;
    F.box(0, 0, 0, 4.7, h1, 4.7, stein, { ...zug, skip: 'tb' });
    F.box(0, 11.9, 2.28, 3, 5.2, 0.2, grau, { skip: 'bk' });
    for (const [x, zz] of [[-2.25, 2.25], [2.25, 2.25], [-2.25, -2.25], [2.25, -2.25]]) b.at(x, 0, zz, 0, () => {
      loft(F, [[achteck(0.52), 0], [achteck(0.52), h1 - 2], [achteck(0.72), h1 - 1.7], [achteck(0.72), h1 + 0.7]], stein, { capCol: stein });
      if (!lod && zz > 0) for (const [y, r] of [[h1 - 4.4, 0.52], [h1 - 1.2, 0.72]]) rundum(b, 8, r * FLACH, i => { if (i < 3 || i > 5) loch(b, 0, y, 0.24, 1.3, true); });
      if (!lod) for (let i = 0; i < 4; i++) F.box(Math.cos(i * TAU / 4) * 0.58, h1 + 0.7, Math.sin(i * TAU / 4) * 0.58, 0.36, 0.3, 0.36, stein, { skip: 'b' });
    });
    b.at(0, 0, 2.35, 0, () => b.sides(4.7, 4.7, (w, seite) => {
        // Kranz mit Fenstern unter der Brüstung
        F.box(0, 17.05, 0.14, 3.6, 0.2, 0.36, stein);
        for (let i = 0; i < 5; i++) loch(b, (i - 2) * 0.66, 17.5, 0.36, 0.75);
        F.box(0, h1 - 0.35, 0.18, 3.6, 0.25, 0.5, stein);
        F.box(0, h1 - 0.1, 0.36, 3.6, 0.6, 0.12, stein);
      if (!lod) for (let i = 0; i < 6; i++) F.rect((i - 2.5) * 0.56, h1 + 0.02, 0.43, 0.3, 0.32, mix(stein, DUNKEL, 0.55));
      if (!lod) for (let i = 0; i < 6; i++) loch(b, (i - 2.5) * 0.58, 16.35, 0.4, 0.62, true, stein);
        if (seite !== 'f') for (const y of [5, 8.6, 12.4]) loch(b, 0, y, 0.7, 2, true);
    }, 'frl'));
    b.at(0, 0, 2.35, 0, () => {
      // Portal und drei Lauben übereinander, die oberste unter einem Wimperg
      F.extrude(arch(0, 2.75, 0, 3.75, lod ? 4 : 8, true), 0, 0.12, bogen, { caps: 'f' });
      loch(b, 0, 0, 2, 3.2, true);
      b.at(0, 0, 0.12, 0, () => loch(b, 0, 0, 2.05, 3.25, true));
      for (const y of [4.2, 6.5, 8.9]) {
        loch(b, 0, y, 1.6, 1.95, y > 8);
        F.box(0, y - 0.12, 0.3, 2.3, 0.14, 0.6, stein);
        F.box(0, y + 0.02, 0.54, 2.3, 0.42, 0.1, stein, { skip: 'b' });
        for (const s of [-1, 1]) F.box(s * 1.18, y - 1.1, 0.16, 0.26, 3, 0.3, stein, { skip: 'k' });
      }
      for (const s of [-1, 1]) {
        F.rod([s * 1.25, 10.7, 0.2], [0, 12.5, 0.2], 0.1, stein, { seg: 4 });
        fiale(b, s * 1.3, 10.4, 0.2, 0.26, 2.2, stein);
      }
      // Glockenspiel: ein Gehäuse aus Kupfer mit zwei Bühnen übereinander, darauf die Figuren
      F.box(0, 12.5, 0.34, 2.3, 0.3, 0.8, kupfer);
      F.rect(0, 12.5, 0.1, 2.32, 3.8, kupfer);
      for (const [y, h] of [[12.8, 1.35], [14.5, 1.35]]) {
        F.rect(0, y, 0.12, 2, h, DUNKEL);
        for (const s of [-1, 1]) F.box(s * 1.06, y, 0.4, 0.2, h, 0.24, kupfer, { skip: 'b' });
        if (!lod) F.box(0, y, 0.66, 2.1, 0.26, 0.06, kupfer);
        F.box(0, y + h, 0.34, 2.4, y < 14 ? 0.36 : 0.2, 0.7, kupfer); // (auf der unteren Decke stehen die oberen Figuren)
        if (!lod) for (const [i, c] of [0xc9423a, P.gold, 0x4a78b8, 0xe8dcc0, 0xc9423a].entries()) {
          F.box((i - 2) * 0.36, y, 0.36, 0.2, 0.55, 0.2, c, { skip: 'b' });
          F.ball((i - 2) * 0.36, y + 0.66, 0.36, 0.1, 0xe2b48c, { ws: 5, hs: 3 });
        } else F.rect(0, y + 0.05, 0.2, 1.7, 0.5, mix(0xc9423a, P.gold, 0.5));
      }
      F.extrude([[-1.15, 16.05], [1.15, 16.05], [0.5, 16.7], [0, 17.5], [-0.5, 16.7]], 0.1, 0.5, kupfer);
      for (const s of [-1, 1]) F.frust(s * 1.05, 16.05, 0.34, 0.26, 0.26, 0.03, 0.03, 0.95, kupfer);
    });

    // oberes Geviert mit der Uhr auf jeder Seite
    const h2 = 25.4;
    F.box(0, h1, 0, 4, h2 - h1, 4, stein, { g: [0.95, 1.04], skip: 'b' });
    b.at(0, 0, 2, 0, () => b.sides(4, 4, () => {
      F.box(0, h1 + 0.5, 0.03, 3, 5.9, 0.06, mix(stein, grau, 0.55), { skip: 'bk' });
      for (const s of [-1, 1]) {
        b.at(0, 0, 0.06, 0, () => archWin(b, s * 0.68, h1 + 1, 0.7, 2.2, { frame: stein, pane: DUNKEL, cross: 0, fw: 0.14, pointed: true }));
        F.box(s * 1.82, h1, 0.07, 0.42, h2 - h1, 0.16, stein, { skip: 'bk' });
      }
      b.at(0, 0, 0.04, 0, () => blaueUhr(b, 0, h2 - 1.3, 0.98, { blatt: 0x31507c }));
      F.box(0, h2 - 0.12, 0.14, 4.3, 0.24, 0.4, stein);
      // Umgang mit vier kleinen Giebeln
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.76;
        F.extrude([...arch(x, 0.66, h2 + 0.1, 1.15, lod ? 2 : 4, true)], 0.02, 0.14, stein, { caps: 'fb' });
        if (!lod) b.at(0, 0, 0.13, 0, () => loch(b, x, h2 + 0.5, 0.4, 0.62, true));
      }
    }, 'frkl'));
    for (const x of [-1.85, 1.85]) for (const zz of [-1.85, 1.85]) fiale(b, x, h2, zz, 0.55, 3.2, stein);

    // zwei Achtecke und der durchbrochene Helm, darauf das Münchner Kindl
    const eck = (r, y0, y1, fy, fh, zahl) => {
      loft(F, [[achteck(r), y0], [achteck(r), y1]], stein, { top: false });
      loft(F, [[achteck(r + 0.22), y1 - 0.1], [achteck(r + 0.22), y1 + 0.42]], stein, { bottom: true });
      rundum(b, 8, r * FLACH, i => {
        if (lod && i % 2) return;
        loch(b, 0, fy, r * 0.44, fh, true);
      });
      for (let i = 0; i < 8; i++) {
        if (lod && i % 2) continue;
        const a = ((i + 0.5) * TAU) / 8;
        fiale(b, Math.sin(a) * (r + zahl), y0, Math.cos(a) * (r + zahl), 0.26, (y1 - y0) * 1.12, stein);
      }
    };
    eck(1.55, h2, 30, 26.7, 2.4, 0.12);
    eck(1.15, 30, 33.8, 30.8, 2.2, 0.1);
    F.frust(0, 33.8, 0, 0.01, 0.01, 0.01, 0.01, 0.01, stein);
    spire(F, achteck(0.95), 33.8, 38.5, stein);
    if (!lod) for (let i = 0; i < 5; i++) rundum(b, 4, 0.95 * FLACH * (1 - (i + 0.5) / 5.4), () => F.box(0, 34.1 + i * 0.85, 0.04, 0.16, 0.2, 0.16, stein));
    G.box(0, 38.4, 0, 0.26, 0.75, 0.22, P.gold, { skip: 'b' });
    G.ball(0, 39.25, 0, 0.14, P.gold, { ws: 6, hs: 4 });
  });
}), MUENCHEN.grau), MUENCHEN.rot);

// Nürnberg, die Frauenkirche am Hauptmarkt, von Westen, wie man sie am Schönen Brunnen sieht: vor der breiten Wand mit dem gestaffelten
// Giebel die Vorhalle mit dem großen Portal, darüber der rötliche Michaelschor mit der Uhr und den Figuren des Männleinlaufens. Aus dem
// Giebel wächst das schlanke Treppentürmchen mit der grünen Haube. Langhaus und Chor dahinter sind kürzer als in echt.
const NUERNBERG = { wand: 0xbda28b, chor: 0xb07161, blende: 0x9c6f5e, dunkel: 0x877362, dach: 0x9a4a35, haube: 0x74a894 };
export const frauenkircheNuernberg = quader(bauwerk(27.4, 14.6, 40, b => {
  const { F, G, lod } = b;
  const { wand, chor, blende, dunkel, dach, haube } = NUERNBERG;
  const zug = { g: [0.88, 1.05] };
  const zw = -5; // Ebene der Westwand
  const n = lod ? 4 : 12;
  const zier = mix(wand, P.stone, 0.55); // der hellere, feiner behauene Stein am Portal
  const fenster = (...maße) => masswerk(b, ...maße);

  const strebe = (umriss, breit, farbe) => strebepfeiler(b, umriss, breit, farbe);

  // Langhaus: Wand mit Strebepfeilern, darüber das steile rote Dach
  F.box(0, 0, zw - 4.7, 23.2, 16.8, 9.4, wand, { ...zug, skip: 'b' });
  b.gable(0, 16.8, zw - 4.9, 23.2, 9, 10.4, dach, { axis: 'z', og: 0, oe: 0.5, giebel: wand, ridge: false });
  for (const s of [-1, 1]) {
    b.at(s * 11.6, 0, zw - 4.7, (s * Math.PI) / 2, () => {
      for (const x of [-1.6, 1.6]) fenster(x, 4.2, 1.7, 10, 3, dunkel);
      for (const x of [-3.2, 0, 3.2]) b.at(x, 0, 0, 0, () => strebe([[1.2, 0], [1.2, 9.8], [0.7, 11.2], [0.7, 14], [0, 15.4]], 0.9, wand));
    });
    // die schrägen Eckpfeiler der Westwand mit ihren Fialen
    b.at(s * 11.3, 0, zw - 0.3, (s * Math.PI) / 4, () => {
      strebe([[2, 0], [2, 11.4], [0.8, 13.6], [0.8, 15.4], [0, 16.4]], 1.25, wand);
      if (!lod) strebe([[2.2, 0], [2.2, 0.9], [2, 1.1], [0, 1.1]], 1.45, dunkel);
    });
    fiale(b, s * 11.35, 15.6, zw - 0.05, 0.62, 5, dunkel);
    b.at(s * 8.5, 0, zw, 0, () => fenster(0, 3.9, 2, 10.6, 4, dunkel));
    F.box(s * 8.6, 3.2, zw + 0.06, 6, 0.24, 0.16, dunkel, { skip: 'k' });
    F.box(s * 8.6, 0, zw + 0.08, 6, 0.9, 0.18, dunkel, { skip: 'bk' });
  }

  // Der Staffelgiebel: neun Stufen auf jeder Seite, vier Reihen Blendbögen, auf jeder Stufe eine Fiale
  const [stufe, x0, oben, unten] = [1.07, 1.97, 26.6, 16.8];
  const rechts = [];
  for (let i = 8; i >= 0; i--) rechts.push([x0 + (i + 1) * stufe, i === 8 ? unten : oben - (i + 1) * stufe], [x0 + (i + 1) * stufe, oben - i * stufe]);
  F.extrude([...rechts, ...rechts.map(([x, y]) => [-x, y]).reverse()], zw - 0.55, zw + 0.14, wand, { g: [0.95, 1.05] });
  for (let k = 0; k < 4; k++) {
    const y = unten + k * 2.25;
    const breit = x0 + stufe * (Math.floor((oben - y - 0.2) / stufe) + 1);
    F.box(0, y - 0.12, zw + 0.2, 2 * Math.min(breit, 11.6) + 0.1, 0.24, 0.3, dunkel, { skip: 'k' });
    for (let i = 0; i < 9; i++) {
      if (oben - i * stufe < y + 2.4 && k) continue;
      const h = Math.min(1.75, oben - i * stufe - y - 0.85);
      if (h < 0.5) continue;
      for (const s of [-1, 1]) b.at(s * (x0 + (i + 0.5) * stufe), 0, zw + 0.14, 0, () => {
        if (lod) F.rect(0, y + 0.25, 0.02, 0.66, h, blende);
        else loch(b, 0, y + 0.25, 0.68, h, h > 1.2, blende);
      });
    }
  }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    // die durchbrochene Brüstung jeder Stufe, angedeutet durch zwei dunkle Felder
    if (!lod) for (const q of [0.3, 0.7]) F.rect(s * (x0 + (i + q) * stufe), oben - i * stufe - 0.46, zw + 0.16, 0.28, 0.3, dunkel);
    if (lod && i % 2) continue;
    fiale(b, s * (x0 + (i + 1) * stufe - 0.18), oben - i * stufe - 0.2, zw - 0.02, 0.26, 2.1, dunkel);
  }
  for (const s of [-1, 1]) {
    // die beiden Dienste mit den Figuren, die durch den ganzen Giebel laufen
    F.box(s * 4.5, 15.4, zw + 0.32, 0.5, 8.6, 0.5, wand, { skip: 'k' });
    fiale(b, s * 4.5, 24, zw + 0.32, 0.42, 2.7, dunkel);
    if (!lod) for (const y of [17.6, 20.4, 22.8]) F.box(s * 4.5, y, zw + 0.64, 0.26, 1.1, 0.22, dunkel);
  }

  // Treppentürmchen über dem Giebel
  b.at(0, 0, zw - 0.2, 0, () => {
    const ring = (y, r, h) => loft(F, [[achteck(r - 0.12), y - 0.14], [achteck(r), y], [achteck(r), y + h]], dunkel, { bottom: true });
    loft(F, [[achteck(1.92), 16], [achteck(1.88), 29.3], [achteck(1.72), 29.5], [achteck(1.72), 33.2]], wand, { top: false });
    ring(29.3, 2.02, 0.2);
    ring(33.1, 1.98, 0.75);
    loft(F, [[achteck(1.55), 33.6], [achteck(1.55), 36.5]], wand, { top: false });
    ring(36.35, 1.75, 0.2);
    b.dach(() => loft(F, [[achteck(1.78), 36.55], [achteck(1.5), 37.15], [achteck(0.9), 37.55], [achteck(0.1), 37.75]], haube));
    rundum(b, 8, 1, i => {
      if (i > 2 && i < 6) return;
      const vor = r => r * FLACH - 1;
      b.at(0, 0, vor(1.55), 0, () => loch(b, 0, 34.05, 0.74, 2.15, true));
      for (const s of lod ? [0] : [-1, 1]) {
        b.at(0, 0, vor(1.72), 0, () => loch(b, s * 0.3, 29.9, 0.34, 2.9, true));
        b.at(0, 0, vor(1.89), 0, () => loch(b, s * 0.34, 26.4, 0.4, 2.5, true, blende));
      }
      if (!lod) for (let j = 0; j < 4; j++) b.at(0, 0, vor(1.98), 0, () => F.rect((j - 1.5) * 0.36, 33.3, 0.01, 0.2, 0.42, DUNKEL));
    });
    if (!lod) for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * TAU) / 8;
      F.box(Math.sin(a) * 1.8, 16.8, Math.cos(a) * 1.8, 0.2, 16.2, 0.2, wand, { skip: 'tb' });
      F.box(Math.sin(a) * 1.58, 33.8, Math.cos(a) * 1.58, 0.2, 2.6, 0.2, dunkel, { skip: 'tb' });
    }
    G.box(0, 37.7, 0, 0.08, 2.1, 0.08, P.gold);
    G.ball(0, 38.5, 0, 0.26, P.gold, { ws: 8, hs: 6 });
    G.box(0, 39.3, 0, 0.62, 0.5, 0.05, P.gold);
  });

  // Vorhalle mit dem Hauptportal, oben die Brüstung mit den Wappen
  const zv = -0.55;
  F.box(0, 0, (zw + zv) / 2, 9.8, 10.1, zv - zw, wand, { ...zug, skip: 'bk' });
  F.box(0, 10, (zw + zv) / 2 + 0.05, 10.5, 1.15, zv - zw + 0.35, wand, { skip: 'k' });
  F.box(0, 9.85, (zw + zv) / 2 + 0.05, 10.7, 0.22, zv - zw + 0.55, dunkel, { skip: 'k' });
  F.box(0, 11.05, (zw + zv) / 2 + 0.05, 10.7, 0.2, zv - zw + 0.55, dunkel, { skip: 'k' });
  if (!lod) {
    for (let i = 0; i < 11; i++) b.xf([(i - 5) * 0.92, 10.55, zv + 0.26], [0, 0, Math.PI / 4], 1, () => F.box(0, -0.27, 0, 0.54, 0.54, 0.08, i % 2 ? dunkel : P.stone, { skip: 'k' }));
  }
  b.at(0, 0, zv, 0, () => {
    // Bogenläufe von außen nach innen, darin die beiden Türen mit dem Maßwerk darüber
    const bogen = (w, h, w2, h2, z, farbe) => F.extrude(bogenlauf(0, w, h, w2, h2, n), 0, z, farbe, { caps: 'f' });
    F.extrude(arch(0, 5.8, 0, 7.3, n, true), 0.014, 0.03, dunkel, { caps: 'f', sides: false });
    bogen(7.7, 8.9, 6.7, 8.1, 0.34, mix(wand, dunkel, 0.5));
    bogen(6.72, 8.12, 5.75, 7.25, 0.18, zier);
    for (const s of [-1, 1]) {
      F.extrude(bogenlauf(s * 1.4, 2.5, 5, 2, 4.65, n), 0.03, 0.1, zier, { caps: 'f' });
      b.at(0, 0, 0.03, 0, () => loch(b, s * 1.4, 0, 2.02, 4.65, true));
      if (!lod) for (let i = 0; i < 3; i++) F.rect(s * 1.4 + (i - 1) * 0.5, 3.1, 0.06, 0.09, 1.1, zier);
      // Pfeiler der Vorhalle mit Figuren unter Baldachinen
      F.box(s * 4.5, 0, 0.16, 0.95, 9.9, 0.5, wand, { skip: 'bk' });
      if (!lod) for (const y of [3.4, 6.7]) {
        F.box(s * 4.5, y - 0.2, 0.52, 0.5, 0.2, 0.3, dunkel);
        F.box(s * 4.5, y, 0.52, 0.32, 1.25, 0.24, zier, { skip: 'b' });
        F.frust(s * 4.5, y + 1.5, 0.52, 0.5, 0.36, 0.05, 0.05, 0.9, dunkel);
      }
    }
    F.box(0, 0, 0.12, 0.42, 4.2, 0.2, zier, { skip: 'bk' });
    if (!lod) {
      F.box(0, 1.9, 0.3, 0.3, 1.2, 0.2, 0x7a9bb8);
      F.extrude(rund(0.95, 14).map(([x, y]) => [x, y + 5.75]), 0.03, 0.1, zier, { caps: 'f', holes: [rund(0.72, 14).map(([x, y]) => [x, y + 5.75])] });
      for (let i = 0; i < 3; i++) b.xf([0, 5.75, 0.06], [0, 0, (i * Math.PI) / 3], 1, () => F.rect(0, -0.74, 0, 0.09, 1.48, zier));
    }
  });
  for (const s of [-1, 1]) {
    // seitliche Bögen der Vorhalle und die Treppentürmchen mit ihren roten Kegeln
    b.at(s * 4.9, 0, (zw + zv) / 2 + 0.5, (s * Math.PI) / 2, () => {
      loch(b, 0, 0, 2.3, 7, true);
      F.extrude(bogenlauf(0, 2.9, 7.6, 2.3, 7, n), 0, 0.14, zier, { caps: 'f' });
    });
    b.at(s * 6.35, 0, zw + 0.9, 0, () => {
      loft(F, [[achteck(1.08), 0], [achteck(1.08), 10.1]], wand, { top: false });
      loft(F, [[achteck(1.1), 9.8], [achteck(1.3), 10.1], [achteck(1.3), 10.35]], dunkel, { bottom: true });
      if (!lod) loft(F, [[achteck(1.16), 6.6], [achteck(1.16), 6.8]], dunkel, { bottom: true });
      b.dach(() => spire(F, achteck(1.32), 10.35, 13.6, dach));
      F.ball(0, 13.6, 0, 0.14, dunkel, { ws: 6, hs: 4 });
      rundum(b, 8, 1.08 * FLACH, i => { if (i === 0 || i === (s > 0 ? 1 : 7)) for (const y of lod ? [4.6] : [1.9, 4.6, 8]) loch(b, 0, y, 0.24, 0.95); });
    });
  }

  // Der Michaelschor über der Vorhalle: fünf Seiten, drei Maßwerkfenster, davor der steile Giebel mit der Uhr
  b.at(0, 0, zw, 0, () => {
    const eck = f => [[-4.15 * f, 0], [-4.15 * f, 1.8 * f], [-2.35 * f, 3.9 * f], [2.35 * f, 3.9 * f], [4.15 * f, 1.8 * f], [4.15 * f, 0]];
    loft(F, [[eck(1), 11], [eck(1), 18.3]], chor, { top: false });
    if (!lod) loft(F, [[eck(1.03), 11.2], [eck(1.03), 11.5]], mix(chor, P.stone, 0.3));
    const schraeg = Math.atan2(2.1, 1.8);
    b.at(0, 0, 3.9, 0, () => fenster(0, 12, 3, 5.7, 4, mix(chor, P.stone, 0.35)));
    for (const s of [-1, 1]) b.at(s * 3.25, 0, 2.85, s * schraeg, () => fenster(0, 12, 1.75, 5.5, 3, mix(chor, P.stone, 0.35)));
    if (!lod) for (const [x, z] of [[-4.15, 1.8], [-2.35, 3.9], [2.35, 3.9], [4.15, 1.8]]) F.box(x, 11.2, z, 0.34, 7.1, 0.34, chor, { skip: 'tb' });
    F.box(0, 18.2, 2, 8.7, 0.4, 4.15, mix(chor, P.stone, 0.25), { skip: 'k' });
    b.gable(0, 18.6, 1.7, 8.3, 3.4, 7.2, dach, { axis: 'z', og: 0, oe: 0.12, giebel: chor, ridge: false });
    F.extrude([[-4.25, 18.6], [4.25, 18.6], [0.25, 26.1], [-0.25, 26.1]], 3.3, 3.95, chor);
    b.at(0, 0, 3.95, 0, () => {
      const hell = mix(chor, P.stone, 0.35);
      for (const s of [-1, 1]) {
        F.rod([s * 4.3, 18.65, -0.05], [s * 0.2, 26.2, -0.05], 0.16, hell, { seg: 4 });
        if (!lod) for (const [x, y, h] of [[2.45, 18.95, 1.7], [3.1, 18.95, 0.9]]) loch(b, s * x, y, 0.4, h, true);
      }
      blaueUhr(b, 0, 22.75, 1.24, { blatt: 0x6f9db0, ring: 0x93b4b8, strich: P.gold, rand: P.gold });
      G.disc(0, 22.75, 0.11, 0.32, P.gold, { seg: 10 });
      if (!lod) for (let i = 0; i < 8; i++) b.xf([0, 22.75, 0.1], [0, 0, (i * TAU) / 8 + 0.2], 1, () => G.rect(0, 0.3, 0, 0.07, 0.28, P.gold));
      G.ball(0, 24.6, 0.12, 0.3, 0x3f78b0, { ws: 8, hs: 6 });
      G.ball(0.09, 24.6, 0.17, 0.27, P.gold, { ws: 8, hs: 6 });
      // Männleinlaufen: der Kaiser in seiner Nische, darunter die schwarze Tafel, daneben Herolde und Pfeifer
      F.rect(0, 18.95, 0.03, 2.5, 2.05, DUNKEL);
      F.box(0, 18.45, 0.4, 2.4, 0.42, 0.8, P.ink);
      F.frust(0, 17.75, 0.3, 0.7, 0.3, 2.2, 0.7, 0.7, P.ink);
      const figur = (x, y, h, farbe, z = 0.4) => {
        F.box(x, y, z, h * 0.34, h * 0.72, h * 0.28, farbe);
        if (!lod) F.ball(x, y + h * 0.84, z, h * 0.15, 0xe2b48c, { ws: 6, hs: 4 });
      };
      G.box(0, 18.87, 0.35, 0.95, 0.8, 0.6, P.gold);
      figur(0, 19.3, 1.35, P.gold);
      for (const s of [-1, 1]) {
        figur(s * 1.75, 18.75, 1.5, s > 0 ? 0xb5433a : 0x5f86ad);
        F.box(s * 1.75, 18.6, 0.35, 0.7, 0.15, 0.6, hell);
        if (!lod) { figur(s * 1.35, 21, 0.85, s > 0 ? 0x5f86ad : 0xb5433a, 0.3); F.box(s * 1.35, 20.86, 0.22, 0.42, 0.15, 0.48, hell, { skip: 'k', bottom: true }); }
      }
    });
    // Glockenstuhl mit den beiden kupfernen Hämmerern
    b.at(0, 0, 3.6, 0, () => {
      F.box(0, 25.9, 0, 0.95, 0.5, 0.8, chor);
      for (const x of [-0.34, 0.34]) for (const z of lod ? [0] : [-0.28, 0.28]) F.box(x, 26.4, z, 0.1, 1.5, 0.1, dunkel);
      F.frust(0, 26.7, 0, 0.5, 0.5, 0.26, 0.26, 0.6, DUNKEL);
      F.box(0, 27.8, 0, 0.9, 0.14, 0.8, dunkel);
      F.frust(0, 27.94, 0, 0.6, 0.5, 0.05, 0.05, 1, P.gold);
      G.ball(0, 29, 0, 0.13, P.gold, { ws: 6, hs: 4 });
      if (!lod) for (const s of [-1, 1]) {
        F.box(s * 0.59, 26.1, 0.25, 0.24, 0.72, 0.24, 0xb87a4a);
        F.ball(s * 0.59, 26.95, 0.25, 0.12, 0xb87a4a, { ws: 6, hs: 4 });
      }
    });
  });
}), NUERNBERG.wand);

// Leipzig, das Neue Gewandhaus am Augustusplatz, von Norden über den Mendebrunnen gesehen: ein weit auskragender Block aus Platten von
// Cottaer Sandstein, darunter die geneigte helle Untersicht, dann die hohe Glaswand des Foyers in braunen Rahmen. Hinter dem Glas die
// weißen Treppen und das große Deckenbild. Links und rechts die niedrigen Anbauten mit ihren gestapelten Kästen.
const LEIPZIG = { platte: [0xb39a6c, 0xa99167, 0xc2aa7e, 0x9d8b67, 0xb9966a, 0xb09c78], creme: 0xdccb9f, fuge: 0xdcd9cd, rahmen: 0x584636, weiss: 0xe6e2d6, kasten: 0xb9a881, glas: 0x37474a };
export const gewandhausLeipzig = bauwerk(47.8, 12.4, 19.4, b => {
  const { F, G, lod } = b;
  const { platte, creme, fuge, rahmen, weiss, kasten, glas } = LEIPZIG;
  const [oben, unten, sims] = [19.1, 13.7, 11.8]; // Oberkante, Unterkante der Platten, Oberkante der Glaswand
  const zg = -2.4; // Ebene der Glaswand
  const feld = 4.92; // Abstand der Fugen und Pfosten
  const zufall = (i, j) => { const q = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return q - Math.floor(q); };

  // Der Block von vorn: oben fast senkrecht, darunter die Untersicht, die bis über die Glaswand zurückläuft
  const [ex, kante, hx] = [17.2, 9.9, 16.4]; // halbe Breite vorn, Unterkante an den Seiten, halbe Breite über dem Glas
  const neigung = Math.atan(0.4 / (oben - unten));
  const lang = Math.hypot(0.4, oben - unten);
  const dach = 0x8d8778;
  F.quad([-ex, unten, 0], [ex, unten, 0], [ex + 0.07, oben, -0.4], [-ex - 0.07, oben, -0.4], platte[0]);
  for (let i = 0; i < 7; i++) for (const h of lod ? [0] : [-1, 0, 1]) {
    // Streifen der Untersicht, abwechselnd eine Spur heller
    const n = lod ? 7 : 21;
    const j = lod ? i : i * 3 + h + 1;
    const [u, v] = [(2 * j) / n - 1, (2 * (j + 1)) / n - 1];
    F.quad([u * hx, sims, zg], [v * hx, sims, zg], [v * ex, unten, 0], [u * ex, unten, 0], j % 2 ? creme : mix(creme, kasten, 0.25));
  }
  // Die Seiten laufen nach hinten auseinander und reichen tiefer hinab, dahinter knicken sie wieder ein
  const [zk, zh] = [-5.6, -11.6];
  const xk = ex + 1;
  for (const s of [-1, 1]) {
    const flaeche = (pts, farbe) => F.poly((s > 0 ? pts : [...pts].reverse()).map(([x, y, z]) => [s * x, y, z]), farbe);
    const xm = ex + (3.9 / 5.6);
    flaeche([[ex, unten, 0], [xm, kante, -3.9], [xk, kante, zk], [xk, oben - 0.4, zk], [ex + 0.07, oben, -0.4]], platte[1]);
    flaeche([[xk, kante, zk], [16.6, kante, zh], [16.6, oben - 1, zh], [xk, oben - 0.4, zk]], platte[3]);
    flaeche([[hx - 0.6, sims, zg - 0.05], [hx - 0.6, kante, -3.9], [xm, kante, -3.9], [ex, unten, 0], [hx, sims, zg]], creme); // (innen bis hinter den Rand der Glaswand)
    flaeche([[0, kante, -3.9], [0, kante, zh], [16.6, kante, zh], [xk, kante, zk], [xm, kante, -3.9]], creme);
    flaeche([[0, oben, -0.4], [ex + 0.07, oben, -0.4], [xk, oben - 0.4, zk], [16.6, oben - 1, zh], [0, oben - 1, zh]], dach);
    // Platten auf den Seiten: Wandebene mit +x nach hinten (rechts) oder nach vorn (links)
    const wand = (x0, z0, x1, z1, sp, tief) => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      b.at(s * x0, 0, z0, s * Math.atan2(z0 - z1, x1 - x0), () => {
        for (let u = 0; u < sp; u++) for (let v = 0; v < 13; v++) {
          const y = kante + v * 0.68;
          // Die vordere Kante neigt sich mit den Platten der Front nach hinten
          const q0 = Math.max((u * l) / sp, tief ? (0.42 * (y + 0.68 - unten)) / (oben - unten) : 0);
          const [q, br] = [(q0 + ((u + 1) * l) / sp) / 2, ((u + 1) * l) / sp - q0];
          if (y + 0.68 > oben - 0.45 - (tief ? 0 : 0.5) || (tief && y < unten - (q - 0.5) * 0.975)) continue;
          F.rect(s * q, y, 0.015, br, 0.68, platte[Math.floor(zufall(u + 40 + s * 9, v + sp) * 6)]);
        }
        F.box(s * (tief ? l * 0.62 : l * 0.5), tief ? 10.3 : kante, 0.03, 0.2, oben - 0.5 - (tief ? 10.3 : kante + 0.3), 0.1, fuge, { skip: 'k' });
      });
    };
    if (!lod) { wand(ex, 0, xk, zk, 7, true); wand(xk, zk, 16.6, zh, 7, false); }
  }
  F.quad([16.6, 0, zh], [-16.6, 0, zh], [-16.6, oben - 1, zh], [16.6, oben - 1, zh], platte[3]);

  // Platten aus Sandstein in sieben Feldern, dazwischen sechs helle Fugen
  b.xf([0, unten, 0], [-neigung, 0, 0], 1, () => {
    for (let i = 0; i < 7; i++) {
      const x0 = i ? (i - 3.5) * feld + 0.17 : -ex;
      const x1 = i < 6 ? (i - 2.5) * feld - 0.17 : ex;
      const [sp, re] = lod ? [1, 1] : [8, 8];
      for (let u = 0; u < sp; u++) for (let v = 0; v < re; v++) {
        const [w, h] = [(x1 - x0) / sp, lang / re];
        F.rect(x0 + (u + 0.5) * w, v * h, 0.015, w, h, lod ? platte[i % 2] : platte[Math.floor(zufall(i * 8 + u, v) * 6)]);
      }
      if (i) F.box((i - 3.5) * feld, -0.12, 0.06, 0.26, lang + 0.2, 0.2, fuge, { skip: 'k' });
    }
    F.box(0, lang - 0.02, -0.1, 2 * ex + 0.2, 0.14, 0.36, fuge);
  });

  // Foyer: die Glaswand mit schräg gestellten Seiten, oben 16,1 m, unten 15 m neben der Mitte
  const seite = y => 15 + (1.1 * (y - 2.2)) / (sims - 2.2);
  const [ga, gb] = [2.2, sims + 0.02];
  F.quad([-seite(ga), ga, zg - 0.02], [seite(ga), ga, zg - 0.02], [seite(gb), gb, zg - 0.02], [-seite(gb), gb, zg - 0.02], rahmen);
  for (const s of [-1, 1]) {
    const e = [[s * seite(ga), ga, zg - 0.02], [s * (seite(ga) + 0.5), ga, zg - 1.6], [s * (seite(gb) + 0.5), gb, zg - 1.6], [s * seite(gb), gb, zg - 0.02]];
    G.quad(...(s > 0 ? e : [e[1], e[0], e[3], e[2]]), glas);
  }
  const reihen = [[3.3, 5.05], [6.05, 7.75], [7.87, 9.75], [9.87, sims]];
  for (let i = 0; i < 7; i++) for (const [j, [y0, y1]] of reihen.entries()) for (const h of lod ? [0] : [-1, 1]) {
    // jedes Feld hat zwei Scheiben, die äußeren enden an der schrägen Kante
    const mitte = (i - 3) * feld;
    let [x0, x1] = lod ? [mitte - 2.2, mitte + 2.2] : [mitte + (h < 0 ? -2.24 : 0.06), mitte + (h < 0 ? -0.06 : 2.24)];
    const rand = seite(y0) - 0.15;
    if (x1 < -rand || x0 > rand) continue;
    [x0, x1] = [Math.max(x0, -rand), Math.min(x1, rand)];
    // In den oberen Scheiben schimmert das große Deckenbild durch
    const bild = j && i > 0 && i < 6 ? [0x8a5a48, 0x5b6f94, 0x9b7b45, 0x4f7f86, 0xb9b3a2][Math.floor(zufall(i * 2 + h, j) * 5)] : 0x8fa9ad;
    G.rect((x0 + x1) / 2, y0, zg + 0.02, x1 - x0, y1 - y0, mix(glas, bild, j ? 0.28 : 0.1), { licht: true });
  }
  // dahinter die weißen Treppen und die Leuchten im Foyer
  if (!lod) for (const s of [-1, 1]) {
    for (const [y0, y1] of [[7.6, 6.2], [4.95, 3.6]]) {
      const [xa, xm, xb] = [14.6, 13.3, 10.3].map(x => s * x);
      const zt = zg + 0.04;
      for (const e of [[[xa, y0 - 0.75, zt], [xm, y0 - 0.75, zt], [xm, y0, zt], [xa, y0, zt]], [[xm, y0 - 0.75, zt], [xb, y1 - 0.1, zt], [xb, y1 + 0.15, zt], [xm, y0, zt]]]) F.quad(...(s < 0 ? e : [e[1], e[0], e[3], e[2]]), weiss);
    }
    for (const [x, y] of [[11.2, 9], [6.4, 6.6], [11.2, 4.3], [6.4, 4.2], [1.6, 4.2]]) G.rect(s * x, y, zg + 0.035, 0.62, 0.3, 0xf3d28c, { licht: true });
  }
  // Rahmen: sechs kräftige Pfosten, zwei breite Bänder
  for (let i = 0; i < 6; i++) F.box((i - 2.5) * feld, 2.28, zg + 0.22, 0.24, sims - 1.78, 0.46, rahmen, { skip: 'k' });
  for (const [y, h] of [[5.1, 0.85], [2.2, 1]]) F.box(0, y, zg + 0.1, 2 * seite(y), h, 0.36, mix(rahmen, 0x80684e, 0.4), { skip: 'k' });
  if (!lod) for (const s of [-1, 1]) F.rod([s * seite(2.2), 2.2, zg + 0.02], [s * seite(sims), sims, zg + 0.02], 0.12, rahmen, { seg: 4 });

  // Erdgeschoss zurückgesetzt, mit Türen
  F.box(0, 0, -8, 30.6, 2.3, 7, rahmen, { skip: 'bt' });
  F.box(0, 2.12, -4, 30.2, 0.1, 3.2, creme, { skip: 'k' });
  for (let i = 0; i < 12; i++) G.rect((i - 5.5) * 2.45, 0.12, -4.48, 2.2, 1.95, 0x4a6c69, { licht: true });
  if (!lod) for (const x of [-6.1, 1.2, 6.1]) for (const s of [-1, 1]) F.box(x + s * 0.55, 0, -4.4, 0.08, 1.9, 0.1, rahmen);
  // je zwei weiße Stützen neben dem Foyer, unten breiter, an der vorderen das rote Plakat
  for (const s of [-1, 1]) {
    const stuetze = [[15.15, 0], [17.1, 0], [17.1, kante + 0.1], [16.3, kante + 0.1]].map(([x, y]) => [s * x, y]);
    for (const z of lod ? [-3.05] : [-3.05, -6.8]) F.extrude(stuetze, z - 1.3, z, weiss, { caps: 'fb' });
    F.box(s * 16, 0, (zh - 4.4) / 2, 1.6, kante, -4.4 - zh, mix(rahmen, DUNKEL, 0.4), { skip: 'bt' }); // (bis an die Rückwand, sonst sieht man dahinter durch)
    F.rect(s * 16.1, 0.45, -3.02, 1.5, 1.5, 0xb3262b);
    if (!lod) { F.rect(s * 16.1, 1.35, -3, 1.2, 0.16, weiss); F.rect(s * 15.9, 1.05, -3, 0.8, 0.14, weiss); F.rect(s * 16.1, 0.45, -3, 1.5, 0.4, 0x2f4f86); }
  }

  const platteAchteck = h => [[-1.1, 0.1], [-0.85, -0.12], [0.85, -0.12], [1.1, 0.1], [1.1, h - 0.08], [0.85, h + 0.1], [-0.85, h + 0.1], [-1.1, h - 0.08]];
  // Anbauten: gestapelte Kästen aus Stein, dazwischen Fensterbänder, unten Säulen vor dem Glas
  for (const s of [-1, 1]) {
    const x = s * 20.55;
    const mauer = mix(kasten, weiss, 0.3);
    F.box(x, 0, -8, 6.2, 6.1, 6.4, mauer, { skip: 'bk' });
    F.box(x - s * 0.8, 6, -8.2, 4.4, 2.1, 5.6, mauer, { skip: 'bk' });
    for (const [mx, y, h, w, z] of [[x, 2.2, 1.35, 6.5, -3.9], [x - s * 0.5, 4.8, 1.35, 5.6, -4.2], [x - s * 0.9, 7.1, 1.1, 4.4, -4.9]]) {
      F.box(mx, y, z - 3.5, w, h, 7, kasten, { g: [0.95, 1.05], skip: 'k' });
      if (!lod) {
        // vorgezogene Platte mit abgeschrägten Ecken, oben und unten etwas höher als der Kasten
        F.extrude(platteAchteck(h).map(([a, c]) => [mx + a, y + c]), z, z + 0.3, mix(kasten, 0x8f7a4e, 0.4), { caps: 'f' });
        for (const q of [-0.33, 0.33]) F.rect(mx + q * w * 1.15, y + 0.05, z + 0.012, 0.05, h - 0.1, mix(kasten, DUNKEL, 0.35));
      }
    }
    for (const [mx, y, w, z] of [[x, 3.55, 6, -4.78], [x - s * 0.7, 6.15, 4.2, -5.38]]) {
      const teile = lod ? 1 : 5;
      for (let i = 0; i < teile; i++) G.rect(mx + (i - (teile - 1) / 2) * (w / teile), y, z, w / teile - 0.12, y > 5 ? 0.95 : 1.25, P.glassDark, { licht: b.brennt(mx + i, y) });
    }
    G.rect(x, 0.1, -4.78, 6, 2.05, P.glassDark, { licht: b.brennt(x, 0) });
    for (const q of [-2.8, 0, 2.8]) F.cyl(x + q, 0, -4.3, 0.24, 0.24, 2.2, kasten, { seg: lod ? 5 : 8 });
    // zur Seite hin geht es genauso weiter
    b.at(s * 23.65, 0, -8, (s * Math.PI) / 2, () => {
      for (const [y, h] of [[0.1, 2.05], [3.55, 1.25]]) for (let i = 0; i < (lod ? 1 : 4); i++) {
        const w = lod ? 6 : 1.5;
        G.rect(lod ? 0 : (i - 1.5) * w, y, 0.02, w - 0.12, h, P.glassDark, { licht: b.brennt(i, y) });
      }
      if (!lod) F.extrude(platteAchteck(1.35).map(([a, c]) => [a + s * 0.4, 2.2 + c]), 0.15, 0.42, mix(kasten, 0x8f7a4e, 0.4), { caps: 'f' });
    });
  }
});

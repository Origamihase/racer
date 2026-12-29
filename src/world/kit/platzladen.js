// Bausteine der Läden an der Parklücke hinter dem Brunnenplatz (der Besitzer am 24.12.2026: „Das ganze Jahr über für
// Geschäfte (aus dem Wissensarchiv). Dort können Mitleidskäufe gemacht werden.“): dreizehn kleine Läden mit einem Tresen
// zum Platz, jeder in der Bauweise des Orts, und das Parkschild vor der Lücke. Welcher Laden wo steht, sagt ladenwahl.js, wo
// genau, plant platzladen-plan.js, und was es dort gibt, steht in data-platzladen.js. weihnachtsmarkt.js meldet sie mit
// platzladen(prop) im Baukasten der Straße an: Sie stehen am Platz der ersten Hütte und haben deren Maße, denn die Szene am
// Tresen (scenes/marktkauf.js) gilt für beide.
//
// Ein Laden besteht aus dem Rumpf (hohl, innen Licht, Tresen, Regale), der Bauweise (Ecken, Wände, Dach), der Markise mit
// dem Ladenschild, den Waren und einem großen Zeichen am Giebel oder auf dem Dach (platzladen-waren.js).
import { PAL, CITY, mix } from './citycore.js';
import { BACKSTEIN } from '../../curve.js';
import { LETTERN } from './ladenlettern.js';
import { LICHT, leuchtschrift } from './leuchtschrift.js';
import { ladenBaustein } from './platzladen-plan.js';
import { edDebevics } from './eddebevics.js';
import { massageZeichen, wassermassage } from './wassermassage.js';
import { kasse2, kasseZeichen } from './kasse.js';
import { baellebad, badZeichen } from './baellebad.js';
import { katzencafe, katzenZeichen } from './katzencafe.js';
import { bullenZeichen, bullenring } from './bullenring.js';
import { ballonZeichen, ballonwiese } from './ballon.js';
import { keksZeichen, keksstand } from './kekse.js';
import { ARTEN, LADEN, REGAL, REGAL_Z, TAFEL, rund } from './platzladen-waren.js';

const TAU = Math.PI * 2;
const WEISS = PAL.frame;
const X = LADEN.w / 2;

// --- Rumpf -----------------------------------------------------------------------------------------------------------
/**
 * Der hohle Laden: Ursprung vorn in der Mitte am Boden, die Front schaut nach +z. Wände in der Instanzfarbe, innen Licht,
 * hinten zwei Regale. innen: Farbe der Wände innen, wand(fn): womit die Bauweise ihre Wände baut (Backstein), holz: Farbe des
 * Tresens.
 */
function rumpf(b, innen, { wand = (fn) => fn(), holz = CITY.wood, sockel = PAL.stone } = {}) {
  const { T, F, G } = b;
  const { w, t, h, tresen, sturz } = LADEN;
  if (b.lod) {
    wand(() => T.box(0, 0, -t / 2, w, h, t, 0xffffff, { skip: 'tb' }));
    G.rect(0, tresen, 0.03, w - 0.4, sturz - tresen, innen, { licht: true });
    F.box(0, tresen - 0.1, 0.2, w, 0.1, 0.44, holz, { skip: 'k' });
    return;
  }
  F.box(0, 0, -t / 2, w + 0.12, 0.14, t + 0.12, sockel, { skip: 'b' });
  wand(() => {
    T.box(0, 0.14, 0.05 - t, w, h - 0.14, 0.1, 0xffffff, { skip: 'tb' });
    for (const s of [-1, 1]) T.box(s * (X - 0.05), 0.14, -t / 2, 0.1, h - 0.14, t - 0.2, 0xffffff, { skip: 'tb', k: 0.97 });
    T.box(0, 0.14, -0.05, w, tresen - 0.2, 0.1, 0xffffff, { skip: 'tb' });
    T.box(0, sturz, -0.05, w, h - sturz, 0.1, 0xffffff, { skip: 't' });
  });
  // innen: helle Wände, darüber die Decke, eine Lampe an ihrem Kabel
  G.rect(0, 0.9, 0.115 - t, w - 0.2, h - 0.9, innen, { licht: true });
  for (const s of [-1, 1]) b.at(s * (X - 0.115), 0, -t / 2, (-s * Math.PI) / 2, () => G.rect(0, 0.9, 0, t - 0.2, h - 0.9, innen, { licht: true, k: 0.94 }));
  F.quad([-X, h - 0.01, -t], [X, h - 0.01, -t], [X, h - 0.01, 0], [-X, h - 0.01, 0], WEISS, { k: 0.86 });
  b.L.ball(0, 2.42, -t / 2, 0.1, LICHT.warm, { ws: 8, hs: 4, flat: true });
  F.lathe(0, 2.44, -t / 2, [[0.2, 0], [0.05, 0.13], [0.02, 0.15], [0.012, h - 2.46]], PAL.darkMetal, { seg: 8, top: false });
  for (const y of REGAL) F.box(0, y - 0.04, REGAL_Z, w - 0.4, 0.04, 0.26, holz, { skip: 'k' });
  F.rbox(0, tresen - 0.08, 0.12, w + 0.04, 0.08, 0.64, 0.05, holz, { seg: 2, bottom: true });
}

/** Fenster auf beiden Seiten (Wandebene z = 0): die linke sieht man beim Vorbeifahren. */
const seiten = (b, fn) => b.sides(LADEN.w, LADEN.t, fn, 'lr');
/** Eckpfosten: Breite br, vor der Wand vor. hinten: auch dort (von Weitem nur vorn). */
function pfosten(b, col, br = 0.2, vor = 0.035, von = 0.14) {
  const { t, h } = LADEN;
  for (const s of [-1, 1]) {
    for (const z of b.lod ? [vor - br / 2] : [vor - br / 2, br / 2 - vor - t]) b.F.box(s * (X + vor - br / 2), b.lod ? 0 : von, z, br, h - (b.lod ? 0 : von), br, col, { skip: 'tb' });
  }
}
/** Blumenkasten unter einem Fenster: Man geht dicht daran vorbei, darum mehr und kleinere Blüten als an den Häusern. */
function kasten(b, x, y, w, col) {
  b.G.frust(x, y - 0.17, 0.14, w - 0.05, 0.14, w, 0.19, 0.17, CITY.woodDark, { skip: 't', g: [0.8, 1.1] });
  b.bewuchs(b.G, x - w / 2 + 0.01, x + w / 2 - 0.01, y, 0.14, 0.2, [col, WEISS, mix(col, WEISS, 0.45)], { s: 0.1, rb: 0.062, seed: 5 });
}
/** Hintertür mit Griff. */
const hintertuer = (b, col, frame) => b.lod || b.sides(LADEN.w, LADEN.t, () => b.at(0, 0.14, 0, 0, () => b.door(0, 0.86, 1.95, col, { frame, panels: 2 })), 'k');

// --- Bauweisen -------------------------------------------------------------------------------------------------------
// Jede baut Rumpf, Ecken und Dach und gibt den Platz des großen Zeichens zurück: { y: sein Fuß, z, first: Oberkante des
// Dachs }. Dächer im Eimer R (ihre Farbe kommt vom Ort), Überstand höchstens bis 0,73 m vor die Front und 1,95 m zur Seite.
const DACHTEIL = { t: 0.12 };
const BAUWEISE = {
  /** Verputzt, weiße Ecken und Gesims, Walmdach. */
  putz(b, { farben: [akzent], innen }) {
    const { F } = b;
    const { w, t, h, tresen } = LADEN;
    rumpf(b, innen);
    pfosten(b, WEISS);
    F.box(0, h - 0.12, -t / 2, w + 0.16, 0.13, t + 0.16, WEISS, { skip: 'tb' });
    b.hip(0, h, -t / 2, w, t, 0.86, 0xffffff, { ...DACHTEIL, oe: 0.32, part: b.R });
    if (!b.lod) {
      const feld = (br, hh) => [[-br / 2, -hh / 2], [br / 2, -hh / 2], [br / 2, hh / 2], [-br / 2, hh / 2]];
      for (const s of [-1, 1]) b.at(s * 0.71, 0.14 + (tresen - 0.22) / 2, 0, 0, () => F.extrude(feld(1.2, 0.62), 0, 0.03, WEISS, { caps: 'f', holes: [feld(1.1, 0.52)] }));
      seiten(b, () => {
        b.win(0, 1.16, 0.74, 1.02, { cross: 2, shutter: akzent, shutterW: 0.32 });
        kasten(b, 0, 1.04, 0.92, PAL.red);
      });
    }
    hintertuer(b, akzent, WEISS);
    return { y: h + 0.9, z: -t / 2, first: h + 0.86 };
  },
  /** Fachwerk: verputzte Gefache, dunkle Balken, steiler Giebel zum Platz. */
  fachwerk(b, { farben: [akzent], innen }) {
    const { T, F } = b;
    const { w, t, h, tresen, sturz } = LADEN;
    const rh = 1.32;
    const holz = PAL.timber;
    rumpf(b, innen, { holz: CITY.woodDark });
    pfosten(b, holz, 0.18);
    b.at(0, 0, -t / 2, 0, () => T.extrude([[-X, h], [X, h], [0, h + rh]], -t / 2, t / 2, 0xffffff, { sides: false }));
    // (hinten steht es nur 10 cm über: Dort ragt das Fachwerkhaus nebenan mit seinem Obergeschoss bis auf den Platz)
    b.gable(0, h, 0.1 - t / 2, w, t, rh, 0xffffff, { ...DACHTEIL, axis: 'z', oe: 0.3, og: 0.2, part: b.R });
    // Balken mit zwei Enden in der Ebene der Front, d vor der Wand
    const balken = (x0, y0, x1, y1, br = 0.13, d = 0.03) => {
      const l = Math.hypot(x1 - x0, y1 - y0);
      b.xf([(x0 + x1) / 2, (y0 + y1) / 2, d / 2], [0, 0, Math.atan2(y1 - y0, x1 - x0)], 1, () => F.box(0, -br / 2, 0, l, br, d, holz, { skip: 'k' }));
    };
    F.box(0, h - 0.1, 0.01, w, 0.18, 0.07, holz, { skip: 'k' });
    balken(0, h + 0.08, 0, h + rh - 0.06, 0.14);
    for (const s of [-1, 1]) balken(s * 1.02, h + 0.06, s * 0.36, h + rh * 0.74, 0.12);
    if (!b.lod) {
      balken(-X + 0.1, sturz + 0.07, X - 0.1, sturz + 0.07, 0.15, 0.036);
      balken(-X + 0.1, 0.22, X - 0.1, 0.22, 0.16, 0.036);
      balken(0, 0.3, 0, tresen - 0.08, 0.14, 0.036);
      for (const s of [-1, 1]) {
        balken(s * 0.12, 0.3, s * 1.36, tresen - 0.1, 0.1, 0.026);
        balken(s * 1.36, 0.3, s * 0.12, tresen - 0.1, 0.1, 0.03);
      }
      seiten(b, (br) => {
        for (const y of [0.22, 1.02, h - 0.08]) balken(-br / 2 + 0.1, y, br / 2 - 0.1, y, 0.14, 0.036);
        for (const s of [-1, 1]) {
          balken(s * 0.5, 0.29, s * 0.5, h - 0.1, 0.12, 0.03);
          balken(s * 0.94, 0.3, s * 0.56, 0.94, 0.1, 0.026);
        }
        b.win(0, 1.3, 0.62, 0.92, { cross: 2 });
        kasten(b, 0, 1.18, 0.84, PAL.red);
      });
    }
    hintertuer(b, akzent, holz);
    return { y: h + 0.1, z: 0.46, first: h + rh + 0.1, vorn: true };
  },
  /** Holzhaus der Berge: Bretter, flacher weiter Giebel mit Pfetten. weiss: gestrichen mit weißen Ecken, wie im Norden. */
  holz(b, { farben: [akzent], innen }, weiss = false) {
    const { T, F } = b;
    const { w, t, h, tresen } = LADEN;
    const rh = weiss ? 1.12 : 0.86;
    const rahmen = weiss ? WEISS : CITY.woodDark;
    rumpf(b, innen, { holz: weiss ? CITY.wood : CITY.woodDark });
    pfosten(b, rahmen, weiss ? 0.18 : 0.2);
    b.at(0, 0, -t / 2, 0, () => T.extrude([[-X, h], [X, h], [0, h + rh]], -t / 2, t / 2, 0xffffff, { sides: false, k: 0.96 }));
    b.gable(0, h, -t / 2, w, t, rh, 0xffffff, { ...DACHTEIL, axis: 'z', oe: 0.32, og: weiss ? 0.28 : 0.5, part: b.R });
    if (!b.lod) {
      // Fugen zwischen den Brettern, in der Wandfarbe
      const fuge = (x, y, hoch) => T.rect(x, y, 0.004, 0.022, hoch, 0xffffff, { k: 0.66 });
      for (let i = -6; i <= 6; i++) fuge(i * 0.21, 0.14, tresen - 0.2);
      for (let i = -6; i <= 6; i++) fuge(i * 0.21, h, rh * (1 - Math.abs(i * 0.21) / X) - 0.02);
      seiten(b, () => {
        for (let i = -4; i <= 4; i++) fuge(i * 0.21, 0.14, h - 0.14);
        b.win(0, 1.2, 0.72, 0.94, { cross: 2, frame: weiss ? WEISS : CITY.wood, shutter: weiss ? undefined : akzent, shutterW: 0.3 });
        kasten(b, 0, 1.08, 0.92, weiss ? 0xf4a6c0 : PAL.red);
      });
      // Pfetten und Windbretter
      const steil = Math.atan2(rh, X);
      const og = weiss ? 0.28 : 0.5;
      if (!weiss) for (const [x, y] of [[0, h + rh - 0.17], [-1.36, h - 0.06], [1.36, h - 0.06]]) F.box(x, y - 0.08, og / 2, 0.15, 0.16, og - 0.02, CITY.woodDark, { skip: 'k' });
      for (const s of [-1, 1]) b.xf([s * 0.96, h + rh * 0.4 - 0.1, og + 0.012], [0, 0, -s * steil], 1, () => F.box(0, -0.09, 0, 2.12, 0.18, 0.035, weiss ? WEISS : CITY.wood));
    }
    hintertuer(b, akzent, rahmen);
    return { y: h + rh + 0.14, z: -0.5, first: h + rh + 0.1 };
  },
  nordisch: (b, art) => BAUWEISE.holz(b, art, true),
  /** Backstein mit Treppengiebel und hellen Gesimsen. */
  backstein(b, { farben: [akzent], innen }) {
    const { T, F } = b;
    const { w, t, h, sturz } = LADEN;
    const rh = 1.06;
    const mauer = (fn) => b.mauerwerk([0xffffff], fn, BACKSTEIN);
    rumpf(b, innen, { wand: mauer });
    // Treppengiebel: Stufen [halbe Breite, Höhe über der Traufe]
    const stufen = [[X, 0.34], [1.14, 0.72], [0.68, 1.1], [0.24, 1.38]];
    const rand = [];
    for (const [x, y] of stufen) rand.push([x, rand.length ? rand[rand.length - 1][1] : h], [x, h + y]);
    const umriss = [...rand, ...rand.map(([x, y]) => [-x, y]).reverse()];
    mauer(() => {
      T.extrude(umriss, -0.14, 0.02, 0xffffff, { sides: !b.lod });
      b.at(0, 0, -t, 0, () => T.extrude([[-X, h], [X, h], [0, h + rh]], 0, 0.06, 0xffffff, { sides: false, caps: 'b' }));
    });
    for (let i = 0; i < stufen.length; i++) {
      const [x, y] = stufen[i];
      const naechste = stufen[i + 1]?.[0] ?? -x;
      const m = (x + naechste) / 2;
      const br = Math.abs(x - naechste) + 0.07;
      if (i === stufen.length - 1) F.box(0, h + y, -0.06, 2 * x + 0.1, 0.06, 0.24, WEISS, { skip: b.lod ? 'kb' : '' });
      else for (const s of [-1, 1]) F.box(s * (m + 0.02), h + y, -0.06, br, 0.06, 0.24, WEISS, { skip: b.lod ? 'kb' : '' });
    }
    b.gable(0, h, -t / 2 - 0.1, w, t - 0.1, rh, 0xffffff, { ...DACHTEIL, axis: 'z', oe: 0.24, og: 0.08, part: b.R });
    F.box(0, h - 0.06, 0.02, w + 0.06, 0.12, 0.1, WEISS, { skip: 'k' });
    if (!b.lod) {
      F.box(0, sturz - 0.02, 0.012, w - 0.2, 0.12, 0.05, WEISS, { skip: 'k' });
      F.box(0, 0.14, 0.012, w + 0.02, 0.16, 0.05, PAL.stone, { skip: 'kb' });
      seiten(b, () => {
        b.win(0, 1.1, 0.72, 1.2, { arch: true, cross: 1 });
        F.box(0, 0.98, 0.05, 0.98, 0.08, 0.12, WEISS, { skip: 'k' });
      });
    }
    hintertuer(b, akzent, WEISS);
    return { y: h + 0.1, z: 0.42, first: h + 1.44, vorn: true };
  },
  /** Flachdach mit runder Dachkante und gekachelter Brüstung. */
  flach(b, { farben: [akzent, zweite], innen }) {
    const { F, G } = b;
    const { w, t, h, tresen } = LADEN;
    rumpf(b, innen, { holz: WEISS });
    F.rbox(0, h, -t / 2 + 0.06, w + 0.62, 0.2, t + 0.86, 0.22, WEISS, { seg: rund(b, 1, 3), prof: [[0.03, 0], [0, 0.04], [0, 0.17], [0.05, 0.2]], bottom: true, ks: [0.8, 0.95, 1, 1.03] });
    F.rbox(0, h + 0.2, -t / 2, w + 0.1, 0.05, t + 0.1, 0.14, akzent, { seg: rund(b, 1, 2) });
    if (!b.lod) {
      // Kacheln in zwei Farben
      const [nx, ny] = [14, 4];
      const [bw, bh] = [(w - 0.02) / nx, (tresen - 0.24) / ny];
      for (let i = 0; i < nx * ny; i++) {
        const [q, r] = [i % nx, Math.floor(i / nx)];
        G.rect(-X + 0.01 + (q + 0.5) * bw, 0.145 + r * bh, 0.012, bw - 0.014, bh - 0.014, (q + r) % 2 ? zweite : akzent, { k: 0.97 + 0.05 * ((q * 5 + r * 3) % 3) });
      }
      seiten(b, (br) => {
        b.win(0, 1.3, br - 0.7, 0.8, { cross: 1, frame: WEISS });
        F.box(0, 0.14, 0.012, br + 0.02, 0.22, 0.04, akzent, { skip: 'kb' });
      });
    }
    hintertuer(b, akzent, WEISS);
    return { y: h + 0.24, z: -0.62, first: h + 0.25, flach: true };
  },
};

// --- Laden -----------------------------------------------------------------------------------------------------------
function laden(b, bau, art, lettern) {
  const { F } = b;
  const { w, h, t } = LADEN;
  const platz = BAUWEISE[bau](b, art);
  const [a, c] = art.farben;
  const ausladung = 0.66;
  b.awning(0, 2.47, w - 0.12, ausladung, 0.2, a, c);
  if (art.schild) b.board(0, 2.54, art.schild[1], art.schild[0]);
  else {
    const [text, hoch] = lettern;
    const [tafel, schrift] = art.lettern;
    F.rbox(0, 2.54, 0.05, TAFEL.w, 0.42, 0.09, 0.02, tafel, { seg: 1, bottom: true });
    leuchtschrift(b, text, 0, 2.54 + (0.42 - hoch) / 2 - (text.includes('Ü') ? 0.02 : 0), 0.103, hoch, schrift, { teil: F, dick: TAFEL.dick });
  }
  if (!b.lod) art.waren(b);
  // das große Zeichen: vor dem Giebel auf einem Brett, sonst auf dem Dach (auf dem First steht es auf einem Sockel)
  const holz = { fachwerk: PAL.timber, holz: CITY.woodDark }[bau] ?? WEISS;
  if (platz.vorn && !b.lod) F.box(0, platz.y - 0.05, platz.z - 0.16, 0.86, 0.06, 0.52, holz);
  if (!platz.vorn && !platz.flach) F.box(0, platz.y - 0.2, platz.z, 0.72, 0.2, 0.5, holz, { skip: 'b' });
  b.at(0, platz.y, platz.z, 0, () => art.zeichen(b));
  // Beim Einkauf reicht die Markise über den Tresen (gleicher Ursprung wie nach shift).
  const regendach = { halb: w / 2, hinten: -t / 2 - 0.1, vorn: (t - 0.2) / 2 + ausladung, h };
  return { regendach, w: w + 0.7, d: t + 1.26, zeichenZ: platz.z + (t - 0.2) / 2, h: Math.max(platz.first, platz.y + 1.45, h), fleck: [w + 0.5, t + 0.7] };
}

/**
 * Parkschild vor der Lücke (wie das vom Weihnachtsmarkt, ohne Tannengrün): das blaue P, darunter eine Einkaufstasche mit
 * Herz. Die Unterkante liegt über den Köpfen. Schauseite +z, zum heranfahrenden Wagen; Ursprung in der Mitte am Boden.
 */
const PARKEN = { y: 2.86, s: 0.84, tafel: 2.36, mast: 0.055 };
function parkschild(b, zeichen = tasche) {
  const { F, G } = b;
  const near = b.lod === 0;
  const { y, s, tafel, mast } = PARKEN;
  const hoch = y + s + 0.05;
  F.lathe(0, 0, -0.1, [[mast * 2, 0], [mast * 2, 0.06], [mast * 1.2, 0.16], [mast, 0.3], [mast, hoch]], 0x2f4a3c, { seg: near ? 9 : 4, ks: [0.75, 0.82, 0.9, 0.95, 1] });
  F.rbox(0, y - 0.05, 0, s + 0.1, s + 0.1, 0.09, 0.03, WEISS, { bottom: true, seg: near ? 2 : 1 });
  G.sign(0, y, 0.05, s, 'y:park');
  F.rbox(0, tafel, 0, s + 0.1, 0.42, 0.09, 0.03, WEISS, { bottom: true, seg: near ? 2 : 1 });
  zeichen(b, tafel);
  return { w: s + 0.14, d: 0.42, h: hoch };
}
function tasche(b, tafel) {
  const { F } = b;
  F.extrude([[-0.15, tafel + 0.05], [0.15, tafel + 0.05], [0.18, tafel + 0.27], [-0.18, tafel + 0.27]], 0.045, 0.062, PAL.signBlue, { caps: 'f' });
  if (!b.lod) {
    // Henkel und Herz
    b.xf([0, tafel + 0.27, 0.053], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.075, 0.013, PAL.signBlue, { seg: 10, tube: 4, a0: Math.PI / 2, a1: Math.PI * 1.5 }));
    const herz = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * TAU;
      return [0.0052 * 16 * Math.sin(a) ** 3, 0.0052 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
    });
    b.at(0, tafel + 0.165, 0, 0, () => F.extrude(herz, 0.062, 0.07, WEISS, { caps: 'f', sides: false }));
  }
}

/** Die Bauweisen, in denen es jeden Laden gibt (ladenwahl.js), und die Arten (platzladen-plan.js ladenBaustein). */
export const BAUWEISEN = Object.keys(BAUWEISE);
export const PLATZLADEN = Object.keys(ARTEN);

/** Meldet die Bausteine mit prop(name, kind, make, o) im Baukasten der Straße an (weihnachtsmarkt.js, street.js). */
export function platzladen(prop) {
  // Mitte der Grundfläche im Ursprung, wie bei der Hütte (weihnachtsmarkt.js)
  const shift = (LADEN.t - 0.2) / 2;
  for (const [name, art] of Object.entries(ARTEN)) {
    // (steht der Name aus Buchstaben da, gibt es den Laden je Sprache: ladenlettern.js)
    for (const bau of BAUWEISEN) {
      for (const [lang, lettern] of Object.entries(LETTERN[name.toLowerCase()] ?? { de: null })) {
        prop(ladenBaustein(name, bau, lang), 'market', (b) => laden(b, bau, art, lettern), { tints: PAL.wall, shift });
      }
    }
  }
  prop('platzParken', 'market', (b) => parkschild(b));
  prop('platzParkenMassage', 'market', (b) => parkschild(b, massageZeichen));
  prop('platzParkenKasse', 'market', (b) => parkschild(b, kasseZeichen));
  prop('platzParkenBad', 'market', (b) => parkschild(b, badZeichen));
  prop('platzParkenKatze', 'market', (b) => parkschild(b, katzenZeichen));
  prop('platzParkenBulle', 'market', (b) => parkschild(b, bullenZeichen));
  prop('platzParkenBallon', 'market', (b) => parkschild(b, ballonZeichen));
  prop('platzParkenKeks', 'market', (b) => parkschild(b, keksZeichen));
  edDebevics(prop);
  wassermassage(prop);
  kasse2(prop);
  baellebad(prop);
  katzencafe(prop);
  bullenring(prop);
  ballonwiese(prop);
  keksstand(prop);
}

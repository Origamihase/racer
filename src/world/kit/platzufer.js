// Die Gegenüber von fünf weiteren Plätzen am Wasser (platzseite.js): zwei Grachten, Bodensee, Binnenhafen, Museumshafen.
// Eigentümer, 30.12.2026: „Geh bitte nochmal jede Stadt durch.“ Dort war vom Wasser, das den Ort ausmacht, nichts zu sehen.
// Vorlagen sind die Fotos in plan/ORTE.md, Abschnitt „Wasser am Platz“. x längs der Promenade, z < 0 hinaus.
import { HAFEN, PLATZUFER as U, UFER } from './palette.js';
import { mix } from './citycore.js';
import { uferbaum } from './uferrand.js';

const { weiss: WEISS, blau: GLAS, eisen: EISEN, planken: PLANKEN } = HAFEN;
const { holz: HOLZ, bruchstein: BRUCH } = U;
const GRAS = UFER.gras;

function gelaender(F, punkte, hoch, farbe, felder = 1) {
  for (let i = 0; i < punkte.length; i++) {
    const [x, y, z] = punkte[i];
    if (i % felder === 0) F.rod([x, y, z], [x, y + hoch, z], 0.035, farbe, { seg: 4 });
    if (i) for (const h of [hoch, hoch * 0.52]) {
      const [a, c, e] = punkte[i - 1];
      F.rod([a, c + h, e], [x, y + h, z], 0.03, farbe, { seg: 4 });
    }
  }
}

/** Steinbrücke mit einem Bogen, von diesem Ufer (z0, y0) zum anderen (z1, y1). */
function bogenbruecke(F, x, z0, y0, z1, y1, breit, wand = BRUCH, saum = 0) {
  const n = 14;
  const oben = (t) => y0 + (y1 - y0) * t + 1.55 * Math.sin(Math.PI * t);
  const unten = (t) => { const q = (t - 0.47) / 0.27; return Math.abs(q) < 1 ? 1.75 * Math.sqrt(1 - q * q) : -0.1; };
  const z = (t) => z0 + (z1 - z0) * t;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    const l = x - breit / 2, r = x + breit / 2;
    F.quad([l, oben(a), z(a)], [r, oben(a), z(a)], [r, oben(b), z(b)], [l, oben(b), z(b)], U.weg);
    F.quad([l, unten(b), z(b)], [l, unten(a), z(a)], [l, oben(a), z(a)], [l, oben(b), z(b)], wand);
    F.quad([r, unten(a), z(a)], [r, unten(b), z(b)], [r, oben(b), z(b)], [r, oben(a), z(a)], wand);
    // heller Steinbogen über der Öffnung, zur Seite der Anfahrt
    if (saum && unten(a) + unten(b) > 0.2) F.quad([l - 0.05, unten(b), z(b)], [l - 0.05, unten(a), z(a)], [l - 0.05, unten(a) + 0.34, z(a)], [l - 0.05, unten(b) + 0.34, z(b)], saum);
    if (unten(a) > 0 || unten(b) > 0) F.quad([l, unten(b), z(b)], [r, unten(b), z(b)], [r, unten(a), z(a)], [l, unten(a), z(a)], U.gewoelbe);
  }
  for (const s of [-1, 1]) {
    const px = x + s * (breit / 2 - 0.12);
    gelaender(F, Array.from({ length: 8 }, (_, i) => [px, oben(i / 7), z(i / 7)]), 1, EISEN);
  }
}

/** Haus an der Gracht. stufen: Treppengiebel, sonst steht die Traufe zur Straße. */
function grachthaus(b, x, y, z, w, ton, dach, stufen) {
  const { F, G } = b;
  const h = 5.5;
  const m = w - 0.14;
  F.box(x, y, z - 4, m, h, 8, ton, { g: [0.82, 1.05] });
  if (stufen) {
    const hoch = w * 0.64;
    b.gable(x, y + h, z - 4.2, m - 0.3, 7.6, hoch - 0.6, dach, { axis: 'z', giebel: ton, oe: 0.02, og: 0.02 });
    for (let k = 0; k < stufen; k++) {
      const breit = m * (1 - k / (stufen + 0.4));
      F.box(x, y + h + k * hoch / stufen, z - 0.17, breit, hoch / stufen, 0.42, ton);
      F.box(x, y + h + (k + 1) * hoch / stufen - 0.02, z - 0.17, breit + 0.08, 0.1, 0.5, WEISS);
    }
    G.rect(x, y + h + 0.75, z + 0.12, 1.05, 1.55, GLAS, { licht: b.brennt(x, 3) });
  } else b.gable(x, y + h, z - 4, m, 8, 3.6, dach, { axis: 'x', giebel: ton, oe: 0.3, og: 0.02 });
  for (let i = -1; i <= 1; i++) for (let k = 0; k < 2; k++) {
    const px = x + i * m * 0.31;
    const tuer = i === 0 && k === 0;
    const py = tuer ? y : y + 0.75 + k * 2.6;
    const [br, ho] = tuer ? [1.3, 2.35] : [1.12, 1.6];
    G.rect(px, py - (tuer ? 0 : 0.11), z + 0.05, br + 0.26, ho + (tuer ? 0.14 : 0.24), WEISS);
    G.rect(px, py, z + 0.14, br, ho, tuer ? U.tuer : GLAS, { licht: !tuer && b.brennt(px, k) });
  }
}

function linde(b, x, y, z, r, i, gruen = UFER.laub) {
  const { F } = b;
  uferbaum(b, x, y, z, r, 2.3 + r * 1.9, ({ ton, form }) => {
    F.cyl(x, y, z, 0.2, 0.14, 2.7, UFER.stamm, { seg: 5 });
    F.ball(x, y + 2.3 + r * 0.8, z, r, ton ?? gruen, { laub: true, ws: 7, hs: 5, sy: 1.12, form });
    F.ball(x + 0.5 * r * (i % 2 ? 1 : -1), y + 2.2 + r * 0.45, z + 0.3, r * 0.68, ton ?? UFER.busch[1], { laub: true, ws: 6, hs: 4, form });
  });
}

/** Friedrichstadt, Mittelburggraben: Rasen bis an die Holzkante, Linden, niedrige Giebelhäuser, eine Steinbrücke. */
export function* gracht(b) {
  const { F } = b;
  const B = 26;
  F.box(0, -0.02, -21.2, 2 * B, 0.4, 0.42, HOLZ);
  for (let x = -25; x <= 25; x += 5) F.cyl(x, -0.02, -20.86, 0.13, 0.12, 0.62, HOLZ, { seg: 5 });
  F.quad([-B, 0.36, -21.4], [B, 0.36, -21.4], [B, 1.3, -28], [-B, 1.3, -28], GRAS);
  F.box(0, -0.02, -36, 2 * B, 1.33, 16, HAFEN.pflaster, { skip: 'b' });
  for (const s of [-1, 1]) F.tri([s * B, -0.02, -21.4], [s * B, 0.36, -21.4], [s * B, 1.3, -28], GRAS, { beide: true });
  yield;
  bogenbruecke(F, 17, -1.7, 0.13, -28.4, 1.31, 4.4);
  yield;
  const reihe = [
    [8.4, U.kalkweiss, U.pfanne, 6], [9.4, U.ziegelrot, U.pfanneRot, 0], [7.7, U.ziegelhell, U.pfanne, 5],
    [8.6, U.creme, U.pfanneBraun, 6], [9.6, U.kalkhell, U.pfanne, 0], [8.3, U.ziegeltief, U.schiefer, 6],
  ];
  let x = -B;
  for (const [w, ton, dach, stufen] of reihe) {
    grachthaus(b, x + w / 2, 1.31, -35.9, w, ton, dach, stufen);
    x += w;
    yield;
  }
  for (const [i, px] of [-22.5, -15.5, -8, -1, 6, 24].entries()) linde(b, px, 1.05, -26.6 - (i % 2) * 0.7, 1.75 + 0.2 * (i % 3), i);
  // Die Weide lässt ihre Zweige bis über das Wasser hängen, im Winter nur die gelblichen Ruten.
  const ruten = (unten, oben, farbe) => {
    for (let i = 0; i < 9; i++) {
      const w = i * Math.PI * 2 / 9;
      F.cyl(10.4 + 2.1 * Math.cos(w), 1.5 + 0.4 * (i % 3), -23.1 + 2 * Math.sin(w), unten, oben, 3.3 - 0.4 * (i % 3), farbe(i), { seg: 5, top: false });
    }
  };
  uferbaum(b, 10.4, 0.5, -23.1, 2.5, 6.1, ({ ton, form }) => {
    F.cyl(10.4, 0.5, -23.1, 0.3, 0.2, 3, UFER.stamm, { seg: 6 });
    F.ball(10.4, 4.6, -23.1, 2.5, ton ?? U.weide, { laub: true, ws: 8, hs: 5, sy: 0.8, form });
    ruten(0.3, 0.72, (i) => ton ?? (i % 2 ? U.weideTief : U.weideHell));
  });
  if (b.ortslaub?.buche < 0.5) ruten(0.03, 0.06, () => mix(U.weideTief, UFER.stamm, 0.45));
}

/** Umriss eines Amsterdamer Giebels über der Traufe, Breite w, Höhe h: Treppe, Hals, Glocke, Tüte oder gerades Gesims. */
function giebelform(art, w, h) {
  const r = w / 2;
  const halb = {
    treppe: [[r, 0.16 * h], [0.74 * r, 0.16 * h], [0.74 * r, 0.42 * h], [0.5 * r, 0.42 * h], [0.5 * r, 0.7 * h], [0.26 * r, 0.7 * h], [0.26 * r, h]],
    hals: [[r, 0.1 * h], [0.84 * r, 0.3 * h], [0.56 * r, 0.42 * h], [0.44 * r, 0.5 * h], [0.44 * r, 0.84 * h], [0.3 * r, 0.93 * h], [0.1 * r, h]],
    glocke: [[r, 0.08 * h], [0.92 * r, 0.3 * h], [0.66 * r, 0.52 * h], [0.5 * r, 0.76 * h], [0.4 * r, 0.93 * h], [0.18 * r, h]],
    tuete: [[r, 0.05 * h], [0.24 * r, 0.84 * h], [0.24 * r, h]],
    gesims: [[r, 0.3 * h]],
  }[art];
  return [[-r, -0.02], [r, -0.02], ...halb, ...[...halb].reverse().map(([x, y]) => [-x, y])];
}

function kaufmannshaus(b, x, y, z, w, h, ton, art) {
  const { F, G } = b;
  const m = w - 0.08;
  const gh = art === 'gesims' ? 2.2 : w * 0.62;
  F.box(x, y, z - 4.5, m, h, 9, ton, { g: [0.84, 1.05] });
  b.at(x, y + h, z, 0, () => F.extrude(giebelform(art, m, gh), -0.36, 0.03, ton));
  if (art !== 'gesims') b.gable(x, y + h, z - 4.8, m - 0.2, 8.4, gh * 0.8, U.schieferdach, { axis: 'z', giebel: ton, oe: 0.02, og: 0.02 });
  else F.box(x, y + h + 0.52, z - 0.05, m + 0.1, 0.24, 0.5, WEISS);
  // Aus jedem Giebel ragt ein Balken für den Flaschenzug.
  F.box(x, y + h + gh * (art === 'gesims' ? 0.05 : 0.74), z + 0.5, 0.17, 0.2, 1, art === 'gesims' ? ton : WEISS);
  if (art !== 'gesims') {
    G.rect(x, y + h + gh * 0.18, z + 0.06, 1.05, gh * 0.4, WEISS);
    G.rect(x, y + h + gh * 0.21, z + 0.12, 0.8, gh * 0.33, GLAS, { licht: b.brennt(x, 5) });
  }
  const n = Math.round(h / 3);
  const hoch = h / n;
  for (let k = 0; k < n; k++) for (let i = -1; i <= 1; i++) {
    const tuer = k === 0 && i === (x > 0 ? 1 : -1);
    const px = x + i * m * 0.315;
    const ho = tuer ? 2.5 : hoch * (0.66 - 0.05 * k);
    const py = y + k * hoch + (tuer ? 0 : 0.62);
    G.rect(px, py - (tuer ? 0 : 0.1), z + 0.05, 1.28, ho + 0.2, WEISS);
    G.rect(px, py, z + 0.12, 1.02, ho, tuer ? U.tuerGrachten : GLAS, { licht: !tuer && b.brennt(px, k) });
    if (!tuer) G.rect(px, py + ho * 0.55, z + 0.15, 1.02, 0.09, WEISS);
  }
}

function fahrrad(F, x, y, z, ry, farbe) {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  const p = (a, h) => [x + a * c, y + h, z - a * s];
  for (const a of [-0.52, 0.52]) {
    const r = Array.from({ length: 8 }, (_, i) => p(a + 0.33 * Math.cos(i * Math.PI / 4), 0.34 + 0.33 * Math.sin(i * Math.PI / 4)));
    for (let i = 0; i < 8; i++) F.rod(r[i], r[(i + 1) % 8], 0.028, EISEN, { seg: 3 });
  }
  for (const [q, t] of [[[-0.52, 0.34], [-0.2, 0.86]], [[-0.2, 0.86], [0.4, 0.8]], [[-0.05, 0.36], [0.4, 0.8]], [[-0.52, 0.34], [-0.05, 0.36]], [[0.52, 0.34], [0.36, 1.05]]]) F.rod(p(...q), p(...t), 0.03, farbe, { seg: 4 });
  F.rod(p(-0.32, 0.93), p(-0.08, 0.93), 0.06, EISEN, { seg: 4 });
  const [lx, ly, lz] = p(0.36, 1.05);
  F.rod([lx - 0.26 * s, ly, lz - 0.26 * c], [lx + 0.26 * s, ly, lz + 0.26 * c], 0.026, EISEN, { seg: 4 });
}

/** Amsterdam, Grachtengürtel: Kaimauer aus Backstein, Ulmen, schmale hohe Häuser, eine Bogenbrücke mit Lichterkette. */
export function* grachtenguertel(b) {
  const { F, G } = b;
  const B = 26;
  const KLINKER = U.kaimauer;
  F.box(0, -0.05, -34.75, 2 * B, 1.17, 17.5, KLINKER);
  F.box(0, 1.1, -26.25, 2 * B, 0.16, 0.7, HAFEN.kante);
  F.box(0, 1.12, -35.05, 2 * B, 0.1, 16.9, U.klinkerweg);
  yield;
  bogenbruecke(F, 18.4, -1.7, 0.13, -26.2, 1.24, 5.6, KLINKER, HAFEN.kante);
  // Nachts zeichnen Glühbirnen den Bogen nach.
  for (let i = -5; i <= 5; i++) {
    const q = i / 5.2;
    G.cyl(15.5, 0.36 + 1.75 * Math.sqrt(1 - q * q), -1.7 - 24.5 * (0.47 + 0.27 * q), 0.07, 0.07, 0.14, HAFEN.feuer, { seg: 5, licht: true });
  }
  yield;
  const reihe = [
    [6.2, 11.6, U.ochsenblut, 'glocke'], [5.6, 13.2, U.teer, 'treppe'], [7, 11.2, U.sandstein, 'hals'], [6.8, 12.6, U.backstein, 'gesims'],
    [5.5, 13.6, U.braun, 'tuete'], [6.6, 11.8, U.backsteinHell, 'hals'], [7.6, 12.8, U.russ, 'gesims'], [6.5, 11.4, U.backsteinTief, 'treppe'],
  ];
  let x = -25.9;
  for (const [w, h, ton, art] of reihe) {
    kaufmannshaus(b, x + w / 2, 1.22, -34.4, w, h, ton, art);
    x += w;
    yield;
  }
  for (const [i, px] of [-21.5, -13, -4, 5, 12.4, 24.4].entries()) linde(b, px, 1.2, -28.2, 1.95 + 0.2 * (i % 3), i, i % 2 ? U.ulme : UFER.laub);
  yield;
  for (const [i, px] of [-17.6, -16.6, -9, -8.1, 0.6].entries()) fahrrad(F, px, 0.12, -1.0, 1.2 + 0.25 * (i % 2), [U.radBlau, U.radRot, U.radSchwarz, U.radGruen, U.radGelb][i]);
}

/** Friedrichshafen: Moleturm mit seinen offenen Treppen, der See bis zum Schweizer Ufer, dahinter die Alpen. */
export function* bodensee(b) {
  const { F } = b;
  // Hafenmole aus dunklem Stein mit Holzpfählen davor
  F.box(15.5, -0.05, -46, 21, 1.65, 4.6, U.mole);
  F.box(15.5, 1.6, -46, 21.2, 0.16, 4.8, HAFEN.mole);
  for (let i = 0; i < 11; i++) F.cyl(5.6 + i * 1.98, -0.05, -43.5, 0.17, 0.15, 1.95, HOLZ, { seg: 5 });
  gelaender(F, Array.from({ length: 6 }, (_, i) => [13.2 + i * 2.5, 1.76, -44]), 1, EISEN);
  yield;
  const X = 8.8, Z = -46, S = 1.9, OBEN = 22;
  for (const i of [-1, 1]) for (const j of [-1, 1]) F.box(X + i * S, 1.7, Z + j * S, 0.26, OBEN - 0.5, 0.26, EISEN);
  for (let k = 1; k <= 8; k++) {
    const y = 1.7 + k * (OBEN - 1.4) / 8;
    const letzte = k === 8;
    F.box(X, y, Z, letzte ? 5.5 : 4.5, 0.17, letzte ? 5.5 : 4.5, EISEN);
    const s = letzte ? 2.65 : 2.15;
    for (const h of [0.55, 1.05]) for (const q of [-1, 1]) {
      F.box(X, y + h, Z + q * s, 2 * s, 0.05, 0.05, EISEN);
      F.box(X + q * s, y + h, Z, 0.05, 0.05, 2 * s, EISEN);
    }
    for (const i of [-s, s]) for (const j of [-s, s]) F.rod([X + i, y + 0.14, Z + j], [X + i, y + 1.08, Z + j], 0.045, EISEN, { seg: 4 });
    // Der Treppenlauf wechselt von Geschoss zu Geschoss die Richtung.
    const d = k % 2 ? 1 : -1;
    const tief = (OBEN - 1.4) / 8;
    F.quad([X - d * 1.6, y - tief + 0.1, Z + 0.5], [X + d * 1.6, y, Z + 0.5], [X + d * 1.6, y + 0.24, Z + 0.5], [X - d * 1.6, y - tief + 0.34, Z + 0.5], U.treppe, { beide: true });
  }
  F.cyl(5.7, 1.7, -46, 0.09, 0.05, 11, EISEN, { seg: 5 });
  yield;
  // Schweizer Ufer: erst die bewaldeten Höhen, dahinter blass das Gebirge.
  const kette = (z, n, hoehe, ton, spitze) => {
    let vor;
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * 330;
      const h = i === 0 || i === n ? 0.4 : hoehe(x, i);
      const p = [[x, -0.1, z], [x, h * 0.62, z - 2], [x, h, z - 4]];
      if (vor) for (let k = 0; k < 2; k++) F.quad(vor[k], p[k], p[k + 1], vor[k + 1], k ? spitze : ton);
      vor = p;
    }
  };
  kette(-352, 22, (x, i) => 8 + 2.2 * Math.sin(i * 0.9) + 1.6 * Math.cos(i * 2.1), U.huegel, U.huegelHell);
  yield;
  kette(-360, 44, (x, i) => 11 + 9 * Math.exp(-(((x - 42) / 40) ** 2)) + 5 * Math.exp(-(((x + 88) / 45) ** 2)) + 1.9 * Math.sin(i * 2.4) + 1.3 * Math.cos(i * 4.3), U.alpen, U.alpenHell);
}

/** Eckernförde: über den Binnenhafen die Holzbrücke auf Pfählen, drüben die rote Werfthalle und Ziegeldächer unter Bäumen. */
export function* binnenhafen(b) {
  const { F, G } = b;
  F.box(0, -0.02, -61.5, 54, 1.02, 14, HAFEN.sockel);
  F.box(0, 1, -61.5, 54.2, 0.18, 14.2, HAFEN.mauer);
  const ROT = U.werft;
  // Werfthalle: breiter roter Bretterbau mit flachem Giebel, weißen Kanten und hohem Tor zum Wasser
  const halle = (x, z, w, h, hoch, gross) => {
    F.box(x, 1.17, z - 5, w, h, 10, ROT);
    b.gable(x, 1.17 + h, z - 5, w, 10, hoch, U.werftdach, { axis: 'z', giebel: ROT, oe: 0.25, og: 0.22 });
    for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.1), 1.17, z + 0.05, 0.24, h, 0.12, WEISS);
    for (let i = 1; i < w / 1.15; i++) G.rect(x - w / 2 + i * 1.15, 1.2, z + 0.035, 0.06, h - 0.1, U.fuge);
    if (gross) {
      G.rect(x - 0.8, 1.6, z + 0.07, 4.5, 4.7, WEISS);
      G.rect(x - 0.8, 1.7, z + 0.16, 4.1, 4.4, GLAS, { licht: true });
      for (const y of [3.7, 5]) G.rect(x - 0.8, y, z + 0.2, 4.1, 0.13, WEISS);
      G.rect(x - 0.8, 6.6, z + 0.07, 4.6, 0.95, WEISS);
      for (const px of [4.9, 6.4]) { G.rect(x + px, 4.4, z + 0.07, 1.3, 1.5, WEISS); G.rect(x + px, 4.5, z + 0.16, 1.08, 1.28, GLAS, { licht: b.brennt(px, 1) }); }
      // Terrasse auf Pfählen über dem Wasser
      F.box(x, 0.9, z + 1.9, w + 1, 0.22, 3.4, PLANKEN);
      for (let i = 0; i <= 6; i++) F.cyl(x - w / 2 + i * w / 6, -0.05, z + 3.3, 0.14, 0.13, 1, HOLZ, { seg: 5 });
      gelaender(F, Array.from({ length: 7 }, (_, i) => [x - w / 2 + i * w / 6, 1.12, z + 3.45]), 0.95, HOLZ);
    } else for (const px of [-w / 4, w / 4]) { G.rect(x + px, 1.9, z + 0.07, 1.5, 1.7, WEISS); G.rect(x + px, 2, z + 0.16, 1.26, 1.48, GLAS, { licht: b.brennt(px, 0) }); }
  };
  halle(-5, -56.5, 17, 5.9, 2.3, true);
  yield;
  halle(16.1, -57, 7, 3.3, 1.7, false);
  yield;
  // Wohnhäuser aus rotem Backstein mit orangen Ziegeln, Zwerchgiebel zur Hafenseite
  for (const [x, z, w, h] of [[-20.5, -58, 11.5, 5.4], [8, -61, 8.4, 6], [23.3, -60.4, 6.6, 5.6]]) {
    F.box(x, 1.17, z - 3.5, w, h, 7, U.hafenhaus, { g: [0.82, 1.05] });
    b.gable(x, 1.17 + h, z - 3.5, w, 7, 3.5, U.pfanneOrange, { axis: 'x', giebel: U.hafenhaus, oe: 0.3, og: 0.12 });
    b.gable(x, 1.17 + h, z - 1.4, w * 0.42, 3.2, 2.5, U.pfanneOrange, { axis: 'z', giebel: WEISS, oe: 0.15, og: 0.1 });
    G.rect(x, 1.17 + h + 0.35, z + 0.22, 0.95, 1.1, GLAS, { licht: b.brennt(x, 2) });
    const n = Math.floor(w / 2.4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const px = x + w * ((i + 0.5) / n - 0.5), py = 1.95 + k * 2.55;
      G.rect(px, py - 0.1, z + 0.04, 1.3, 1.62, WEISS);
      G.rect(px, py, z + 0.13, 1.06, 1.4, GLAS, { licht: b.brennt(px, k) });
    }
    yield;
  }
  // Holzbrücke: flach auf Böcken, in der Mitte steigt sie an.
  const y = (x) => 1.75 + 1.25 * Math.max(0, Math.min(1, (11 - Math.abs(x + 4)) / 7));
  const Z = -29;
  for (let x = -26; x < 26; x += 4) {
    F.quad([x, y(x), Z + 1.2], [x + 4, y(x + 4), Z + 1.2], [x + 4, y(x + 4), Z - 1.2], [x, y(x), Z - 1.2], PLANKEN);
    for (const s of [-1, 1]) F.quad([x + (s < 0 ? 4 : 0), y(x + (s < 0 ? 4 : 0)) - 0.36, Z + s * 1.2], [x + (s < 0 ? 0 : 4), y(x + (s < 0 ? 0 : 4)) - 0.36, Z + s * 1.2], [x + (s < 0 ? 0 : 4), y(x + (s < 0 ? 0 : 4)), Z + s * 1.2], [x + (s < 0 ? 4 : 0), y(x + (s < 0 ? 4 : 0)), Z + s * 1.2], HOLZ);
    F.quad([x, y(x) - 0.36, Z - 1.2], [x + 4, y(x + 4) - 0.36, Z - 1.2], [x + 4, y(x + 4) - 0.36, Z + 1.2], [x, y(x) - 0.36, Z + 1.2], HOLZ);
    // Das Brett liegt gerade zwischen seinen Enden, der Pfahl endet in der Mitte seiner Dicke.
    const mitte = (y(x) + y(x + 4)) / 2 - 0.18;
    for (const s of [-1, 1]) F.rod([x + 2, -0.1, Z + s * 1.75], [x + 2, mitte, Z + s * 0.95], 0.17, HOLZ, { seg: 5 });
    if (Math.abs(x + 4) > 5 && x + 6 <= 26) F.rod([x + 2, 0.35, Z + 1.55], [x + 5.9, y(x + 5.9) - 0.5, Z + 1.15], 0.08, HOLZ, { seg: 4 });
  }
  for (const s of [-1, 1]) gelaender(F, Array.from({ length: 14 }, (_, i) => [-26 + i * 4, y(-26 + i * 4), Z + s * 1.12]), 1.05, HOLZ);
  yield;
  // Das weiße Häuschen steht breit auf einem schmalen Pfahl neben der Brücke.
  F.cyl(9.4, -0.1, Z + 2.2, 0.32, 0.28, 3.1, U.eisenpfahl, { seg: 7 });
  F.cyl(9.4, 3, Z + 2.2, 0.95, 1.5, 2.3, U.haeuschen, { seg: 4, facet: true });
  F.cyl(9.4, 5.3, Z + 2.2, 1.62, 1.5, 0.16, U.deckel, { seg: 4, facet: true });
  // Die Fischer stellen ihre Bojen mit den orangen Fähnchen auf den Kai.
  for (let i = 0; i < 9; i++) {
    const w = i * 2.4;
    const [px, pz] = [10.5 + 0.34 * Math.cos(w), -1.15 + 0.3 * Math.sin(w)];
    const kopf = [px + 0.34 * Math.cos(w), 2.75 + 0.14 * (i % 4), pz + 0.12 * Math.sin(w)];
    F.rod([px, 0.12, pz], kopf, 0.035, WEISS, { seg: 4 });
    F.tri([kopf[0], kopf[1], kopf[2]], [kopf[0] - 0.62, kopf[1] - 0.26, kopf[2] + 0.05], [kopf[0], kopf[1] - 0.52, kopf[2]], U.faehnchen, { beide: true });
  }
}

/** Büsum: Blick durch den Museumshafen aufs Meer. Links weiße Häuser mit Markisen, rechts der Bau aus braunem Klinker. */
export function* museumshafen(b) {
  const { F, G } = b;
  for (const s of [-1, 1]) {
    F.box(s * 20.4, -0.02, -35, 11.2, 0.72, 58, UFER.kai);
    F.box(s * 20.4, 0.7, -35, 11.3, 0.14, 58.2, HAFEN.kante);
    // Dalben mit weißen Köpfen, dazwischen schwarze Laternen
    for (let i = 0; i < 7; i++) {
      const z = -9 - i * 8.6;
      F.cyl(s * 13.9, -0.05, z, 0.27, 0.25, 1.75, HOLZ, { seg: 6 });
      F.cyl(s * 13.9, 1.7, z, 0.27, 0.25, 0.42, WEISS, { seg: 6 });
      if (i % 2 === 0) {
        F.cyl(s * 15.6, 0.84, z - 3, 0.09, 0.06, 2.7, EISEN, { seg: 5 });
        G.cyl(s * 15.6, 3.5, z - 3, 0.18, 0.24, 0.46, HAFEN.feuer, { licht: true });
        F.cyl(s * 15.6, 3.96, z - 3, 0.31, 0.03, 0.26, EISEN, { seg: 6 });
      }
    }
  }
  yield;
  // Häuserreihe links, Fassade zum Becken (+x)
  for (const [i, [z, w, h, dach]] of [[-17, 11, 6.4, U.pfanneHafen], [-28.4, 11.4, 8.4, U.schieferHafen], [-40, 11.4, 7.2, U.pfanneHafen], [-51.4, 11, 6.2, U.schieferHafen]].entries()) {
    F.box(-22, 0.84, z, 7, h, w - 0.3, i % 2 ? U.putz : U.putzHell, { g: [0.85, 1.05] });
    if (i % 2) b.hip(-22, 0.84 + h, z, 7, w - 0.3, 1.9, dach, { oe: 0.25 });
    else b.gable(-22, 0.84 + h, z, 7, w - 0.3, 2.7, dach, { axis: 'z', giebel: WEISS, oe: 0.25, og: 0.1 });
    b.at(-18.5, 0.84, z, Math.PI / 2, () => {
      const n = 4;
      for (let k = 0; k < Math.floor(h / 2.9); k++) for (let j = 0; j < n; j++) {
        const px = (w - 0.8) * ((j + 0.5) / n - 0.5);
        G.rect(px, k ? 0.7 + k * 2.75 : 0.1, 0.05, k ? 1.35 : 2.1, k ? 1.5 : 2.25, k ? GLAS : U.schaufenster, { licht: b.brennt(px + i, k) });
      }
      // Markisen im Wechsel rot und blau über der Ladenzeile
      const farbe = i % 2 ? U.markiseBlau : U.markiseRot;
      F.quad([-w / 2 + 0.4, 2.5, 1.5], [w / 2 - 0.4, 2.5, 1.5], [w / 2 - 0.4, 3.1, 0.03], [-w / 2 + 0.4, 3.1, 0.03], farbe, { beide: true });
      F.box(0, 2.28, 1.5, w - 0.8, 0.24, 0.05, WEISS);
    });
    yield;
  }
  // Der erste Giebel schaut zum Platz: Ladenzeile, zwei Fensterreihen, eins im Giebel.
  b.at(-22, 0.84, -11.65, 0, () => {
    for (const j of [-1, 0, 1]) {
      G.rect(j * 2.15, 0.1, 0.05, 1.75, 2.3, WEISS);
      G.rect(j * 2.15, 0.1, 0.14, j ? 1.5 : 1.2, 2.15, j ? U.schaufenster : U.tuer, { licht: !!j && b.brennt(j, 0) });
      G.rect(j * 2.15, 3.55, 0.05, 1.45, 1.75, U.rahmen);
      G.rect(j * 2.15, 3.67, 0.14, 1.2, 1.5, GLAS, { licht: b.brennt(j, 1) });
    }
    G.rect(0, 6.55, 0.05, 1.15, 1.3, U.rahmen);
    G.rect(0, 6.65, 0.14, 0.92, 1.08, GLAS, { licht: b.brennt(0, 2) });
    F.quad([-3.3, 2.6, 1.3], [3.3, 2.6, 1.3], [3.3, 3.2, 0.03], [-3.3, 3.2, 0.03], U.markiseRot, { beide: true });
    F.box(0, 2.38, 1.3, 6.6, 0.24, 0.05, WEISS);
  });
  yield;
  // Rechts der Klinkerbau mit dem gläsernen Kopf, davor ein niedriger Schuppen mit Ziegeldach
  F.box(22, 0.84, -45, 7, 10.6, 21, U.klinkerbraun, { g: [0.85, 1.05] });
  F.box(21.6, 11.4, -47, 5, 2, 12, U.dachaufbau);
  F.box(20.6, 0.84, -33.6, 9.8, 8.9, 2.2, U.glasbau);
  b.at(18.5, 0.84, -46, -Math.PI / 2, () => {
    for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) G.rect((j - 2) * 3.7, 0.8 + k * 3.3, 0.05, 2.3, 1.9, GLAS, { licht: b.brennt(j, k) });
  });
  b.at(20.6, 0.84, -32.5, 0, () => { for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) G.rect((j - 1.5) * 2.4, 0.25 + k * 2.9, 0.05, 2.15, 2.6, U.glas, { licht: b.brennt(j + 5, k) }); });
  yield;
  F.box(22, 0.84, -18, 6.4, 3, 16, U.schuppen);
  b.gable(22, 3.84, -18, 6.4, 16, 2.9, U.pfanneHafen, { axis: 'z', giebel: U.schuppen, oe: 0.35, og: 0.15 });
  b.at(18.8, 0.84, -18, -Math.PI / 2, () => {
    for (const j of [-5.4, 0, 5.4]) { G.rect(j, 0.1, 0.05, 2.3, 2.35, WEISS); G.rect(j, 0.1, 0.14, 1.95, 2.2, U.tuer); }
  });
}

// Heidelberg, Heiliggeistkirche am Herkulesbrunnen. Der Chor zeigt zum Markt (+z), der Westturm
// steht hinter dem verkürzten Schiff. Fotos und die weggelassenen Fensterachsen in plan/ORTE.md.
import { PAL as P, FASSADE, STEIN, HOLZ, DECKE } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster, quader, teil } from './ortsbild-bau.js';
import { arch, archWin } from './haus-bau.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { loft } from './wahrzeichen-formen.js';

const stein = mix(STEIN.rotsand, FASSADE.dunkelrot, 0.63);
const kante = mix(stein, STEIN.rotsand, 0.49);
const fugen = mix(stein, HOLZ.dunkel, 0.58);
const dach = DECKE.schieferhell;
const glas = mix(P.glassDark, P.ink, 0.6);
const dunkel = mix(HOLZ.schwarz, P.ink, 0.6);
const stoff = FASSADE.weiss;
const TRAUFE = 14.2, FIRST = 20.8, MITTE = -8.65, ENDE = -16.3;
const HALB = 6.4, ECKE = Math.tan(Math.PI / 8);
const FLACH_VORN = { caps: 'f', sides: false };

// Drei Bahnen unter dem Spitzbogen. Im Maßwerk sitzen drei kleine Ringe im Dreieck.
function chorfenster(b, x, breit) {
  const { F, lod } = b;
  const w = breit * 0.42, y = 3.18, h = 8.94;
  // Die dunklen Scheiben im hohen Chor spiegeln keinen blauen Himmel über dem Markt.
  archWin({ G: F, lod }, x, y, w, h, { pointed: true, pane: P.ink, frame: fugen, fw: 0.09, cross: 0 });
  if (lod) return;
  const oben = y + h - w * 0.97;
  for (const s of [-1, 1]) F.rect(x + s * w / 6, y, 0.045, 0.05, oben - y + w * 0.17, kante);
  for (let i = 1; i < 8; i++) F.rect(x, y + (oben - y) * i / 8, 0.034, w, 0.036, dunkel);
  for (const [dx, dy] of [[-0.21, 0.34], [0.21, 0.34], [0, 0.66]]) {
    F.disc(x + dx * w, oben + dy * w, 0.06, 0.204 * w, kante, { seg: 10 });
    F.disc(x + dx * w, oben + dy * w, 0.07, 0.165 * w, P.ink, { seg: 10 });
  }
  for (const s of [-1, 0, 1]) {
    const m = x + s * w / 3;
    F.extrude(arch(m, w / 3, oben - 0.06, w * 0.24, 4, true), 0.034, 0.05, kante, FLACH_VORN);
    F.extrude(arch(m, w / 3 - 0.075, oben - 0.08, w * 0.2, 4, true), 0.051, 0.055, P.ink, FLACH_VORN);
  }
}

// Der Fuß der Strebepfeiler sitzt unter dem durchgehenden Schieferdach der Läden.
function pfeiler(b) {
  const { F, lod } = b;
  F.frust(0, 0, 0.35, 0.61, 1.02, 0.45, 0.83, 12.22, kante, { skip: 'kb' });
  if (!lod) for (const y of [6.45, 9.34]) F.frust(0, y, 0.42, 0.66, 0.96, 0.5, 0.8, 0.17, stein, { bottom: true });
  b.at(0, 0, 0, -Math.PI / 2, () => {
    F.extrude([[-0.06, 12.18], [0.79, 12.18], [-0.06, 13.05]], -0.224, 0.224, kante);
    b.dach(() => F.extrude([[-0.02, 12.92], [0.88, 12.05], [0.88, 12.18], [-0.02, 13.05]], -0.285, 0.285, dach));
  });
}

// Hinter der hellen Markise das dunkle Schaufenster, davor Postkarten und farbige Auslagen.
function laden(b, x, w, i) {
  const { F, G, lod } = b;
  const breite = w - 0.59;
  F.box(x, 0, 0.43, breite, 2.64, 0.9, HOLZ.dunkel, { skip: 'ktb' });
  G.rect(x, 0.19, 0.902, breite - 0.15, 2.1, dunkel);
  const a = w / 2 - 0.12;
  const z = i % 3 ? 2.11 : 1.82;
  // Stoff und Volant bilden ein Profil. Die Unterseite ist auch vom Fuß des Chors zu sehen.
  const tuch = [[1.05, 2.64], [z - 0.045, 2.36], [z - 0.045, 2.25], [z, 2.25], [z, 2.4], [1.05, 2.68]];
  b.at(x, 0, 0, -Math.PI / 2, () => b.dach(() => F.extrude(tuch, -a, a, stoff)));
  if (lod) return;
  const farben = [P.gold, P.marine, P.rust, P.patina, FASSADE.creme];
  for (const s of [-1, 1]) {
    const u = x + s * (a - 0.11);
    F.box(u, 0, z - 0.05, 0.038, 2.395, 0.038, DECKE.zinn, { skip: 'bt' });
  }
  const rack = x + (i % 2 ? 0.22 : -0.22) * breite;
  F.box(rack, 0, 1.36, breite * 0.42, 1.29, 0.39, HOLZ.dunkel, { skip: 'b' });
  for (let q = 0; q < 3; q++) for (let j = -1; j <= 1; j++) {
    F.rect(rack + j * breite * 0.12, 0.34 + q * 0.31, 1.57, breite * 0.1, 0.22, farben[(i + q + j + 1) % farben.length]);
    F.rect(x + j * breite * 0.26, 1.54 + q * 0.19, 0.913, breite * 0.22, 0.15, farben[(2 * i + q + 2 - j) % farben.length]);
  }
}

// Ein Giebelchen vor dem Schieferdach, die Rückseite verschwindet in der Dachschräge.
function gaube(b, x, y, z) {
  const { F } = b;
  F.extrude([[x - 0.34, y], [x + 0.34, y], [x + 0.34, y + 0.44], [x, y + 0.71], [x - 0.34, y + 0.44]], z - 1.25, z, DECKE.schiefer, { caps: 'f' });
  F.rect(x, y + 0.04, z + 0.014, 0.43, 0.39, P.ink);
}

// Eine halbe Achteckseite je Chorfenster, dahinter die parallelen Schiffswände.
function schiff(b) {
  const { F, lod } = b;
  const ring = (r, hinten = ENDE) => [[-r, hinten], [-r, MITTE + ECKE * r], [-r * ECKE, MITTE + r],
    [r * ECKE, MITTE + r], [r, MITTE + ECKE * r], [r, hinten]];
  const grund = ring(HALB);
  loft(F, [[grund, 0], [grund, TRAUFE]], stein, { top: false, g: [0.83, 1.04] });
  const profil = (r, y, d, col) => loft(F, [[ring(r, ENDE - 0.12), y], [ring(r, ENDE - 0.12), y + d]], col, { bottom: true });
  profil(HALB + 0.18, TRAUFE - 0.23, 0.27, kante);
  // Knick im Dach. Der schmale Absatz verbindet die beiden Schrägen.
  b.dach(() => {
    loft(F, [[ring(7.85, ENDE - 0.29), 2.64], [ring(7.85, ENDE - 0.29), 2.75], [ring(6.31, ENDE + 0.04), 3.19]], dach, { top: false, bottom: true });
    loft(F, [
      [ring(6.73, ENDE - 0.23), TRAUFE], [ring(6.73, ENDE - 0.23), 14.33], [ring(4.64), 18.52],
      [ring(4.82, ENDE - 0.14), 18.52], [ring(4.82, ENDE - 0.14), 18.66], [ring(0.06), FIRST],
    ], dach, { bottom: true });
  });
  const schritt = Math.PI / 4;
  for (const i of [-1, 0, 1]) b.at(0, 0, MITTE, i * schritt, () => {
    const halb = ECKE * HALB;
    b.at(0, 0, HALB, 0, () => {
      for (const s of [-1, 1]) {
        chorfenster(b, s * halb / 2, halb);
        laden(b, s * halb / 2, halb, 2 * i + (s === 1 ? 3 : 2));
      }
      pfeiler(b);
    });
    if (!lod) gaube(b, 0, 15.11, 6.43);
  });
  if (!lod) gaube(b, 0, 19.17, MITTE + 3.79);
  for (const s of [-1, 1]) {
    // Wo zwei Seiten sich treffen, weist der Pfeiler in die Winkelhalbierende.
    for (const a of [0.5, 1.5]) b.at(0, 0, MITTE, s * a * schritt, () => {
      b.at(0, 0, HALB / FLACH - 0.09, 0, () => pfeiler(b));
    });
    const lang = MITTE + ECKE * HALB - ENDE;
    const abstand = lang / 4;
    b.at(s * HALB, 0, ENDE, s * Math.PI / 2, () => {
      for (let j = 0; j < 4; j++) {
        const x = -s * (j + 0.5) * abstand;
        chorfenster(b, x, abstand);
        laden(b, x, abstand, j + 6);
        b.at(-s * (j === 0 ? 0.32 : j * abstand), 0, 0, 0, () => pfeiler(b));
        if (!lod && j) gaube(b, x, 15.11, 0.03);
      }
    });
  }
}

function spitze(b, y, h) {
  const { F, G, lod } = b;
  G.box(0, y, 0, 0.065 * h, h, 0.065 * h, P.ink);
  if (!lod) G.ball(0, y + h * 0.17, 0, 0.103 * h, P.gold, { ws: 7, hs: 4 });
  F.box(0, y + h * 0.68, 0, h * 0.52, h * 0.052, h * 0.052, P.ink);
}

function uhr(b) {
  const { G, lod } = b;
  const seg = lod ? 12 : 28;
  G.disc(0, 25.22, 0.067, 0.77, P.gold, { seg });
  G.disc(0, 25.22, 0.085, 0.705, FASSADE.dunkelrot, { seg });
  if (!lod) for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    G.disc(0.59 * Math.sin(a), 25.22 + 0.59 * Math.cos(a), 0.105, 0.045, P.gold, { seg: 5 });
  }
  for (const [dx, dy, z] of [[-0.37, 0.25, 0.12], [0.45, 0.32, 0.13]]) {
    const x = dy * 0.1, y = dx * 0.1;
    G.quad([-x, 25.22 + y, z], [x, 25.22 - y, z], [dx + x, 25.22 + dy - y, z], [dx - x, 25.22 + dy + y, z], P.gold);
  }
}

// Vom quadratischen Unterbau zum Achteck mit Uhren, darüber die breite Haube, die offene Laterne und der Helm.
function westturm(b) {
  const { F, lod } = b;
  F.box(0, 13.95, 0, 5.3, 7.61, 5.3, stein, { skip: 'b' });
  F.box(0, 21.49, 0, 5.58, 0.21, 5.58, kante, { bottom: true });
  for (const s of [-1, 1]) b.at(s * 2.65, 0, 0, s * Math.PI / 2, () => {
    archWin(b, 0, 17.1, 1.41, 3.93, { pointed: true, pane: dunkel, frame: kante });
  });
  const achsen = achteck(2.51);
  loft(F, [[achsen, 21.65], [achsen, 26.31]], stein);
  rundum(b, 8, 2.51 * FLACH, i => {
    archWin(b, 0, 22.27, 0.79, 2.04, { pointed: true, pane: dunkel, frame: kante });
    if (i % 2 === 0) uhr(b);
    if (!lod) F.box(-0.88, 21.72, 0.035, 0.17, 4.5, 0.17, kante, { skip: 'kb' });
  });
  for (const s of [-1, 1]) b.at(s * 2.38, 0, 2.37, 0, () => {
    F.cyl(0, 21.66, 0, 0.42, 0.42, 1.84, kante, { seg: 8, top: false });
    F.cyl(0, 23.5, 0, 0.51, 0.12, 0.71, dach, { seg: 8 });
  });
  const haube = folge => b.dach(() => loft(F, folge.map(([r, y]) => [achteck(r), y]), dach, { bottom: true }));
  haube([[2.81, 26.15], [2.26, 26.99], [2.24, 27.77], [2.47, 28.95], [2.31, 29.74], [1.75, 30.41], [1.08, 30.76], [1.08, 31.24]]);
  rundum(b, 8, 0.89, () => F.box(0, 31.2, 0, 0.19, 1.32, 0.19, kante));
  haube([[1.21, 32.44], [1.24, 32.96], [1.1, 33.44], [0.58, 34.03], [0.24, 34.68], [0.09, 35.49]]);
  spitze(b, 35.45, 1.73);
}

export const heiliggeist = quader(bauwerk(17.2, 17, 37.18, b => {
  // Die Kirche steht als zweites Teil vier Zentimeter hinter der Platzkante.
  platzpflaster(b.F, -8.6, 8.6, 0.04, ENDE);
  schiff(b);
  b.at(0, 0, -13.94, 0, () => westturm(b));
  // Dachreiter auf dem First
  b.at(0, 0, -9.21, 0, () => {
    b.F.cyl(0, FIRST - 0.38, 0, 0.32, 0.32, 1.12, dunkel, { seg: 8, top: false });
    b.F.cyl(0, FIRST + 0.74, 0, 0.46, 0.04, 1.32, dach, { seg: 8 });
    spitze(b, FIRST + 2.04, 0.74);
  });
}), stein, kante);

// Das helle Haus am Ende der Gasse links vom Chor. Drei Bögen, darüber vier Fensterachsen.
export const hausAmMarkt = teil(12, 16, 13.74, b => {
  const { F, G, lod } = b;
  const rahmen = mix(STEIN.sandstein, STEIN.hellsand, 0.54);
  const w = 9.6, d = 7.42;
  platzpflaster(F, -6, 6, 0, -8.15);
  platzpflaster(F, 4.3, 6, -8.15, -15.55);
  b.at(-0.48, 0, -8.13, 0, () => {
    F.box(0, 0, -d / 2, w, 11.28, d, FASSADE.creme, { skip: 'bt' });
    b.hip(0, 11.28, -d / 2, w, d, 2.46, DECKE.rot, { oe: 0.25 });
    for (const s of [-1, 0, 1]) {
      const n = s ? 3 : 4;
      const breit = s ? d : w;
      b.at(s * w / 2, 0, s ? -d / 2 : 0, s * Math.PI / 2, () => {
        for (let j = 0; j < n; j++) for (let etage = 0; etage < 3; etage++) {
          const y = 3.81 + 2.44 * etage, x = breit * ((j + 0.5) / n - 0.5);
          const licht = b.brennt(x, y);
          F.rect(x, y - 0.09, 0.015, 1.27, 1.72, rahmen);
          G.rect(x, y, 0.03, 1.06, 1.51, P.glassDark, { licht });
          if (!lod) {
            F.rect(x, y - 0.01, 0.048, 0.07, 1.53, stoff, { schein: licht });
            F.rect(x, y + 0.88, 0.053, 1.07, 0.07, stoff, { schein: licht });
          }
        }
        for (const j of [-1, 0, 1]) archWin(b, j * breit / 3, 0.13, breit * 0.224, 2.98, { frame: rahmen, pane: glas });
        F.rect(0, 3.3, 0.027, breit, 0.14, rahmen);
        if (!lod && !s) for (const x of [-2.46, 0, 2.46]) {
          F.box(x, 11.64, -1.02, 0.98, 1, 1.39, FASSADE.creme);
          F.rect(x, 11.78, -0.307, 0.63, 0.66, glas);
          F.box(x, 12.6, -1.04, 1.15, 0.12, 1.64, DECKE.schiefer);
        }
      });
    }
  });
});

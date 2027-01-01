// Drei Türme an ihrem Platz, die bis zum 30.12.2026 aus dem Baukasten kamen (#672): der Meldorfer Dom vom Markt aus, die
// Wallfahrtsbasilika in Werl und der Rote Turm in Chemnitz, der dort frei steht. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, LACK, HOLZ, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, archWin, clock } from './haus-bau.js';
import { bruchstein, davorFrei, klinker, quader, teil } from './ortsbild-bau.js';
import { loft, ngon, rrect } from './wahrzeichen-formen.js';

const { cos, sin, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const kupfer = DECKE.kupfer;
const EBEN = { caps: 'f', sides: false };

const achteck = (r, x, z, a = PI / 8) => ngon(8, r / cos(PI / 8), a, 0, 0, x, z);
/** Viereck, dessen acht Punkte zu denen von achteck passen: So geht ein Turm ohne Spalt in seinen achteckigen Helm über. */
const viereck = (r, x, z) => achteck(1, 0, 0).map(([u, v]) => { const k = r / Math.max(Math.abs(u), Math.abs(v)); return [x + u * k, z + v * k]; });
/** Spitzbogenfenster einer Kirche: dunkel, im hellen Gewände, mit einem Mittelpfosten. */
function gotisch(b, x, y, w, h, gewaende) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, w + 0.44, y - 0.2, h + 0.5, n, true), 0, 0.07, gewaende, { caps: 'f' });
  b.G.extrude(arch(x, w, y, h, n, true), 0.075, 0.085, dunkel, { ...EBEN, licht: b.brennt(x, y) });
  if (!lod && w > 0.9) F.box(x, y, 0.1, 0.11, h * 0.8, 0.05, gewaende, { skip: 'kb' });
}
/** Giebelwand mit Dach dahinter: First nach hinten, w breit, Traufe und First in Metern, die Wand steht bei z. Die Seitenwände enden in der Dicke des Dachs. */
function giebelwand(b, x, z, w, traufe, first, tief, wand, dach) {
  b.F.extrude([[x - w / 2, 0], [x + w / 2, 0], [x + w / 2, traufe], [x, first], [x - w / 2, traufe]], z - 0.5, z, wand);
  beide(s => b.F.box(x + s * (w / 2 - 0.2), 0, z - tief / 2 - 0.25, 0.4, traufe - 0.12, tief - 0.5, wand, { skip: 'tbf' }));
  b.gable(x, traufe - 0.14, z - 0.44 - tief / 2, w + 0.06, tief, first - traufe - 0.2, dach, { axis: 'z', oe: 0.22, og: 0, ridge: false });
}
/** Strebepfeiler mit grüner Abdeckung. */
function strebepfeiler(b, x, z, h, wand) {
  b.F.box(x, 0, z, 1.05, h, 1.3, wand, { skip: 'tb' });
  b.dach(() => b.F.quad([x - 0.6, h - 0.05, z + 0.75], [x + 0.6, h - 0.05, z + 0.75], [x + 0.6, h + 1.5, z - 0.62], [x - 0.6, h + 1.5, z - 0.62], kupfer, { beide: true }));
}

// ==== Meldorfer Dom =======================================================================================================================
const domstein = mix(BACKSTEINE.backstein[2], BACKSTEINE.klinker[3], 0.4);
const domband = mix(BACKSTEINE.backstein[3], BACKSTEINE.klinker[1], 0.35);
const nische = mix(PUTZ.hell[1], FASSADE.rosenstein, 0.35);

export const meldorferDom = davorFrei(klinker(teil(44.6, 16, 42, b => {
  const { F, lod } = b;
  // Links der Turm: oben paarweise hohe Schallöffnungen, darüber der steile grüne Helm
  const [tx, tz, th] = [-16.6, -7.4, 21.6];
  F.box(tx, 0, tz, 8.6, th, 8.6, domstein, { skip: 'tb' });
  for (const y of [9.4, 16.2, th - 0.5]) F.box(tx, y, tz, 8.9, 0.42, 8.9, domband, { bottom: true });
  beide(s => beide(t => F.box(tx + s * 4.1, 0, tz + t * 4.1, 1.3, 15.6, 1.3, domstein, { skip: 'b' })));
  for (const a of [0, PI / 2, -PI / 2]) b.at(tx, 0, tz, a, () => b.at(0, 0, 4.3, 0, () => {
    for (const x of [-1.5, 1.5]) {
      F.extrude(arch(x, 1.9, 16.9, 3.9, lod ? 4 : 8, true), 0, 0.09, domband, { caps: 'f' });
      F.extrude(arch(x, 1.1, 17.1, 3.3, lod ? 4 : 8, true), 0.095, 0.105, dunkel, EBEN);
    }
    b.at(0, 0, 0.06, 0, () => clock(b, 0, 13.9, 1.05));
    F.extrude(arch(0, 1.1, 10.6, 1.9, lod ? 4 : 8, true), 0, 0.05, dunkel, { caps: 'f' });
  }));
  b.at(tx, 0, tz + 4.3, 0, () => gotisch(b, 0, 4, 1.7, 4.4, domband));
  b.dach(() => loft(F, [[viereck(4.62, tx, tz), th - 0.06], [achteck(3.3, tx, tz), th + 3.6], [achteck(0.14, tx, tz), 38.4]], kupfer, { top: false, bottom: true, smooth: 2 }));
  F.rod([tx, 38.2, tz], [tx, 40.4, tz], 0.08, P.gold, { seg: 5, caps: true });
  F.box(tx, 39.4, tz, 0.9, 0.12, 0.12, P.gold, { bottom: true });
  // Das Langhaus unter seinem langen grünen Dach, davor das Seitenschiff mit drei kleinen Giebeln
  F.box(-7.6, 0, -9, 11, 11.9, 9, domstein, { skip: 'tb' });
  b.gable(-7.6, 11.9, -9, 11.4, 9, 7.2, kupfer, { oe: 0.4, og: 0, ridge: false });
  F.box(-8.4, 0, -3.6, 10.6, 7.6, 2.6, domstein, { skip: 'tb' });
  for (const x of [-12, -8.4, -4.9]) {
    giebelwand(b, x, -2.2, 3.4, 7.7, 11, 3.4, domstein, kupfer);
    b.at(x, 0, -2.2, 0, () => { gotisch(b, 0, 2.6, 1.3, 3.6, domband); F.extrude(arch(0, 0.8, 8, 1.4, lod ? 4 : 8, true), 0, 0.05, nische, { caps: 'f' }); });
  }
  for (const x of [-10.2, -6.6]) strebepfeiler(b, x, -1.7, 5.4, domstein);
  // Das Querhaus: der große Giebel mit drei hellen Nischen, darunter zwei hohe Fenster und das Portal
  const qx = 3.4;
  giebelwand(b, qx, -0.6, 13.6, 13.4, 22.2, 8.6, domstein, kupfer);
  b.at(qx, 0, -0.6, 0, () => {
    F.box(0, 12.9, 0.06, 13.4, 0.4, 0.16, domband, { skip: 'k', bottom: true });
    F.box(0, 6.1, 0.06, 13.4, 0.36, 0.16, domband, { skip: 'k', bottom: true });
    beide(s => { // die Treppe aus Stein unter der Schräge
      const n = lod ? 4 : 11;
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; F.box(s * 6.3 * (1 - t), 13.5 + 8 * t - 0.5, 0.05, 6.3 / n * 0.62, 0.62, 0.12, domband, { skip: 'k', bottom: true }); }
    });
    F.extrude(arch(0, 1.7, 14.2, 4.9, lod ? 5 : 10, true), 0, 0.06, nische, { caps: 'f' });
    beide(s => { F.extrude(arch(s * 2, 1.15, 14.2, 2.6, lod ? 4 : 8, true), 0, 0.06, nische, { caps: 'f' }); F.extrude(arch(s * 3.5, 0.8, 14.2, 1.6, lod ? 4 : 8, true), 0, 0.06, nische, { caps: 'f' }); });
    beide(s => gotisch(b, s * 1.45, 7, 1.5, 4.9, domband));
    F.extrude(arch(0, 3, 0, 4.9, lod ? 6 : 10, true), 0, 0.14, domband, { caps: 'f' });
    F.extrude(arch(0, 1.9, 0.01, 4, lod ? 6 : 10, true), 0.145, 0.155, mix(HOLZ.dunkel, P.ink, 0.3), EBEN);
  });
  for (const x of [qx - 6.6, qx + 6.6]) strebepfeiler(b, x, 0, 9.4, domstein);
  // Rechts der Chor, auf dem First sitzt der schlanke Dachreiter
  F.box(16, 0, -7, 12.4, 12.7, 9, domstein, { skip: 'tb' });
  b.gable(16, 12.7, -7, 12.4, 9, 7, kupfer, { oe: 0.4, og: 0.02, giebel: domstein, ridge: false });
  b.at(0, 0, -2.5, 0, () => {
    for (const x of [13.2, 18.4]) { gotisch(b, x, 4.6, 1.9, 5.8, domband); F.box(x, 3.6, 0.05, 3, 0.3, 0.16, domband, { skip: 'k', bottom: true }); }
    F.box(16, 12.05, 0.06, 12.4, 0.4, 0.16, domband, { skip: 'k', bottom: true });
  });
  b.at(22.2, 0, -7, PI / 2, () => { gotisch(b, 0, 4.6, 2, 6.4, domband); beide(s => gotisch(b, s * 2.9, 4.6, 1.3, 5, domband)); });
  for (const x of [15.8, 21.6]) strebepfeiler(b, x, -2.1, 8.6, domstein);
  strebepfeiler(b, 10.9, -2.1, 8.6, domstein);
  const [rx, rz] = [10.7, -7];
  b.dach(() => loft(F, [[achteck(0.95, rx, rz), 18.4], [achteck(0.85, rx, rz), 22.6], [achteck(1.12, rx, rz), 22.8], [achteck(0.06, rx, rz), 31.6]], kupfer, { top: false, smooth: 2 }));
  if (!lod) for (let i = 0; i < 8; i++) b.at(rx, 0, rz, i * PI / 4, () => F.extrude(arch(0, 0.4, 20.4, 1.7, 5, true), 0.9, 0.93, dunkel, EBEN));
}), domstein, domband));

// ==== Wallfahrtsbasilika in Werl ==========================================================================================================
const gruensand = mix(STEIN.gelbsand, STEIN.hellsand, 0.35);
const werksand = mix(STEIN.gelbsand, STEIN.sandstein, 0.3);
const tafel = mix(PUTZ.weiss[1], FASSADE.creme, 0.4);

/** Rosenfenster: ein Kranz aus runden Öffnungen um die Nabe. */
function rose(b, x, y, r) {
  const { F, lod } = b;
  F.disc(x, y, 0.05, r + 0.3, werksand, { seg: lod ? 10 : 24 });
  F.disc(x, y, 0.07, r, dunkel, { seg: lod ? 10 : 24 });
  const n = lod ? 0 : 12;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * PI / n;
    F.rod([x + cos(a) * 0.4, y + sin(a) * 0.4, 0.1], [x + cos(a) * r, y + sin(a) * r, 0.1], 0.055, gruensand, { seg: 4 });
  }
  b.xf([x, y, 0.09], [PI / 2, 0, 0], 1, () => { for (const q of lod ? [r * 0.5] : [0.42, r * 0.62, r]) F.torus(0, 0, 0, q, 0.09, gruensand, { seg: lod ? 8 : 20, tube: 4 }); });
}

export const werlBasilika = davorFrei(quader(teil(36, 14, 43, b => {
  const { F, lod } = b;
  // Das Mittelschiff: ein schlichter Giebel aus Grünsandstein mit der Rose, unten drei Portale
  giebelwand(b, 0, -1.4, 11.4, 13.2, 20.4, 11, gruensand, kupfer);
  b.at(0, 0, -1.4, 0, () => {
    rose(b, 0, 10, 2.25);
    if (!lod) for (const [x, y] of [[0, 15.3], [-0.8, 15.3], [0.8, 15.3]]) F.extrude(arch(x, 0.42, y, x ? 1 : 1.5, 5), 0, 0.05, dunkel, { caps: 'f' });
    F.box(0, 6.4, 0.08, 11.2, 0.36, 0.2, werksand, { skip: 'k', bottom: true });
    for (const x of [-3.4, 0, 3.4]) {
      F.extrude(arch(x, 2.7, 0.6, 4.7, lod ? 6 : 10), 0, 0.14, werksand, { caps: 'f' });
      F.extrude(arch(x, 1.8, 0.61, 3.9, lod ? 6 : 10), 0.145, 0.155, mix(HOLZ.dunkel, HOLZ.eiche, 0.3), EBEN);
    }
    for (let i = 0; i < 3; i++) F.box(0, i * 0.2, 0.9 - i * 0.3, 11, 0.2, 1.8 - i * 0.6, FASSADE.kiesel, { skip: 'bk' });
  });
  // Die beiden Türme: Ecken aus Stein, dazwischen weiße Felder, vier Giebel und der grüne Spitzhelm
  beide(s => {
    const [x, z, r] = [s * 8.1, -4.4, 2.75];
    F.box(x, 0, z, 2 * r, 25.2, 2 * r, gruensand, { skip: 'tb' });
    for (const y of [12.6, 19.2, 24.9]) F.box(x, y, z, 2 * r + 0.26, 0.36, 2 * r + 0.26, werksand, { bottom: true });
    for (let i = 0; i < 4; i++) b.at(x, 0, z, i * PI / 2, () => b.at(0, 0, r, 0, () => {
      if (i === 2) { F.extrude([[-r, 25.2], [r, 25.2], [0, 29.6]], -0.4, 0, gruensand); return; }
      F.box(0, 13.3, 0.03, 3.5, 5.5, 0.06, tafel, { skip: 'k', bottom: true });
      F.box(0, 19.9, 0.03, 3.5, 4.7, 0.06, tafel, { skip: 'k', bottom: true });
      for (const y of [13.9, 16.6]) F.extrude(arch(0, 0.9, y, 1.7, lod ? 4 : 7), 0.06, 0.1, dunkel, { caps: 'f' });
      for (const u of [-0.95, 0, 0.95]) F.extrude(arch(u, 0.72, 20.6, 2.6, lod ? 4 : 7), 0.06, 0.1, dunkel, { caps: 'f' });
      F.box(0, 20.3, 0.1, 3.3, 0.24, 0.2, werksand, { skip: 'k', bottom: true });
      F.extrude([[-r, 25.2], [r, 25.2], [0, 29.6]], -0.4, 0, gruensand);
      F.extrude([[-1.9, 25.5], [1.9, 25.5], [0, 28.7]], 0, 0.05, tafel, { caps: 'f' });
      if (s > 0) b.at(0, 0, 0.06, 0, () => clock(b, 0, 26.6, 0.86));
      else F.extrude(arch(0, 0.9, 25.8, 1.6, lod ? 4 : 7), 0.05, 0.09, dunkel, { caps: 'f' });
      if (i % 2 === 0) for (const y of [3, 8]) F.extrude(arch(0, 0.9, y, 2.2, lod ? 4 : 7), 0, 0.06, dunkel, { caps: 'f' });
    }));
    b.dach(() => {
      // acht Flächen: vier laufen von den Ecken, vier von den Giebelspitzen zusammen
      const spitze = [x, 41, z];
      for (let i = 0; i < 4; i++) {
        const [a, c] = [i * PI / 2, (i + 1) * PI / 2];
        const ecke = [x + (sin(a) + sin(c)) * (r + 0.1), 25.1, z + (cos(a) + cos(c)) * (r + 0.1)];
        const giebel = t => [x + sin(t) * (r + 0.1), 29.7, z + cos(t) * (r + 0.1)];
        F.tri(giebel(a), ecke, spitze, kupfer);
        F.tri(ecke, giebel(c), spitze, kupfer);
      }
    });
    F.rod([x, 40.8, z], [x, 42.6, z], 0.07, P.gold, { seg: 5, caps: true });
    F.box(x, 41.9, z, 0.8, 0.12, 0.12, P.gold, { bottom: true });
  });
  // Links die Kapelle mit grünem Dach, rechts das gelbe Haus neben dem Aufgang
  F.box(-14.2, 0, -7, 7, 6.7, 7, gruensand, { skip: 'tb' });
  b.gable(-14.2, 6.7, -7, 7, 7, 3.4, kupfer, { oe: 0.35, og: 0.1, giebel: gruensand, ridge: false });
  b.at(-14.2, 0, -3.5, 0, () => { for (const x of [-2, 0.4, 2.6]) archWin(b, x, 2.2, 0.95, 2.6, { frame: werksand, cross: 0 }); });
  F.box(14.4, 0, -7, 6.8, 7.7, 8, PUTZ.ocker[0], { skip: 'tb' });
  b.gable(14.4, 7.7, -7, 6.8, 8, 4.2, DECKE.dunkelrot, { oe: 0.4, og: 0.12, giebel: PUTZ.ocker[0] });
  b.at(14.4, 0, -3, 0, () => { for (const y of [1.4, 4.9]) for (const x of [-2.1, 0, 2.1]) b.win(x, y, 0.95, 1.6, { frame: FASSADE.weiss, cross: 1 }); });
  b.at(17.8, 0, -7, PI / 2, () => { for (const y of [1.4, 4.9]) for (const x of [-2.2, 0.4]) b.win(x, y, 0.95, 1.6, { frame: FASSADE.weiss, cross: 1 }); });
}), gruensand, werksand));

// ==== Roter Turm in Chemnitz ==============================================================================================================
const porphyr = mix(mix(STEIN.tuff, STEIN.bruch, 0.42), BACKSTEINE.klinker[2], 0.5); // rotbraun wie auf dem Foto
const turmziegel = mix(BACKSTEINE.backstein[2], BACKSTEINE.klinker[3], 0.5);
const schieferblau = mix(DECKE.schiefer, DECKE.schieferhell, 0.4);

export const roterTurm = davorFrei(klinker(bruchstein(teil(26, 14, 34, b => {
  const { F, G, lod } = b;
  const [x, z, r] = [-7, -6.2, 4.6];
  // Der Schaft aus Bruchstein, oben kragt das Geschoss aus Ziegeln mit seinen Blendbögen aus
  F.box(x, 0, z, 2 * r + 0.3, 20.4, 2 * r + 0.3, porphyr, { skip: 'b' });
  F.box(x, 20.7, z, 2 * r + 0.7, 4.4, 2 * r + 0.7, turmziegel, { bottom: true });
  F.box(x, 20.64, z, 2 * r + 0.86, 0.26, 2 * r + 0.86, BACKSTEINE.klinker[1], { bottom: true });
  for (let i = 0; i < 4; i++) b.at(x, 0, z, i * PI / 2, () => b.at(0, 0, r, 0, () => {
    const n = lod ? 3 : 6;
    for (let k = 0; k < n; k++) F.box((k - (n - 1) / 2) * 2 * r / n, 20, 0.05, 0.5, 0.75, 0.55, turmziegel, { skip: 'k', bottom: true });
    for (let k = 0; k < 4; k++) {
      F.extrude(arch((k - 1.5) * 2.2, 1.5, 21.5, 2.5, lod ? 4 : 8), 0.35, 0.39, BACKSTEINE.klinker[1], { caps: 'f' });
      if (k % 3) G.box((k - 1.5) * 2.2, 21.9, 0.41, 0.7, 1.1, 0.03, P.glassDark, { skip: 'k', bottom: true, licht: b.brennt(k, i) });
    }
    if (i % 2 === 0 || i === 1) for (const [u, y] of [[0.4, 17.4], [0.4, 13.6], [i ? -1.4 : 0.4, 8.4]]) {
      const vor = 0.15;
      F.box(u, y, vor + 0.03, 1.3, 1.9, 0.14, FASSADE.sandstein, { skip: 'k', bottom: true });
      G.box(u, y + 0.22, vor + 0.11, 0.8, 1.4, 0.04, P.glassDark, { skip: 'k', bottom: true, licht: b.brennt(u, y) });
    }
  }));
  b.at(x, 0, z + r + 0.14, 0, () => {
    F.extrude(arch(0, 2.5, 0, 3.7, lod ? 5 : 10), -0.05, 0.12, FASSADE.sandstein, { caps: 'f' });
    F.extrude(arch(0, 1.6, 0.01, 3, lod ? 5 : 10), 0.125, 0.135, mix(HOLZ.dunkel, P.ink, 0.2), EBEN);
  });
  // Das gewölbte Dach aus Schiefer mit Laterne und Kugel
  const eckig = q => rrect(2 * q, 2 * q, 0.02, 1, x, z);
  b.dach(() => loft(F, [[eckig(r + 0.75), 25], [eckig(r + 0.2), 26.2], [eckig(r - 0.7), 27.5], [eckig(r - 2), 28.6], [eckig(0.7), 29.3]], schieferblau, { smooth: 0.8, bottom: true }));
  F.lathe(x, 29.2, z, [[0.55, 0], [0.4, 1.1], [0.66, 1.3], [0.16, 2.1], [0.36, 2.5], [0.03, 4]], schieferblau, { seg: lod ? 6 : 10 });
  if (!lod) beide(s => { b.at(x + s * 1.3, 26.5, z + r - 0.35, 0, () => F.extrude(arch(0, 0.8, 0, 0.7, 6), -0.7, 0.1, schieferblau)); });
  // Dahinter und rechts mit Abstand das niedrige Einkaufshaus aus Glas und hellem Stein
  F.box(6.8, 0, -10.6, 11, 8.4, 6, FASSADE.travertin, { skip: 'b' });
  G.box(6.8, 0.6, -7.56, 9.8, 5.6, 0.1, mix(P.glass, FASSADE.stahl, 0.35), { skip: 'k', bottom: true, licht: true });
  if (!lod) for (let i = 0; i < 6; i++) F.box(2.3 + i * 1.8, 0.6, -7.48, 0.12, 5.6, 0.1, LACK.graphit, { skip: 'k', bottom: true });
  F.box(6.8, 6.6, -7.2, 11.2, 0.34, 1.5, FASSADE.alu, { bottom: true });
  G.box(1.28, 0.6, -10.6, 0.06, 5, 4.6, mix(P.glass, FASSADE.stahl, 0.35), { skip: 'r', bottom: true, licht: true });
}), porphyr), turmziegel));

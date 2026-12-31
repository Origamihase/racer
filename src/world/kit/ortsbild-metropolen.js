// Große Häuser, die in den Weltstädten hinter dem Brunnen stehen, den das Spiel schon hat: das Rote Rathaus in Berlin,
// das Ferry Building in San Francisco und die National Gallery in London.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { BACKSTEINE, DECKE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader } from './ortsbild-bau.js';
import { arch, flag } from './haus-bau.js';
import { chamfer, loft } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { bogenlauf, loch } from './ortsbild-grossstadt.js';
import { bogenrand } from './ortsbild-plaetze.js';

const TAU = Math.PI * 2;

// Berlin, das Rote Rathaus, von Westen über den Neptunbrunnen gesehen: in der Mitte der hohe Turm mit offenen Ecken nach dem Vorbild
// der Kathedrale von Laon, davor der Vorbau mit dem Portal zwischen zwei achteckigen Türmchen, zu beiden Seiten je neun Achsen
// Rundbogenfenster und ein Eckbau. Alles im Maßstab 0,42, auch die Zahl der Fenster stimmt. Hof und Rückseite fehlen.
const BERLIN = {
  rot: mix(BACKSTEINE.backstein[1], FASSADE.dunkelrot, 0.25), tief: mix(BACKSTEINE.backstein[3], FASSADE.dunkelrot, 0.3), band: mix(BACKSTEINE.backstein[0], FASSADE.ziegel, 0.3), hell: mix(FASSADE.sandstein, STEIN.bruch, 0.35), granit: STEIN.granit, dach: DECKE.zinn, nische: mix(BACKSTEINE.backstein[3], P.ink, 0.42), eisen: mix(FASSADE.blech, P.petrol, 0.25), baer: mix(STEIN.bruch, FASSADE.nussbaum, 0.55),
};

/** Stehender Bär aus Stein mit einem Wappenschild vor dem Bauch, h hoch. */
function baer(b, x, y, z, h, farbe, schild) {
  const { F, lod } = b;
  F.frust(x, y, z, h * 0.42, h * 0.34, h * 0.32, h * 0.26, h * 0.72, farbe, { skip: 'b' });
  F.box(x, y + h * 0.7, z + h * 0.03, h * 0.26, h * 0.24, h * 0.26, farbe, { skip: 'b' });
  if (lod) return;
  F.box(x, y + h * 0.74, z + h * 0.2, h * 0.12, h * 0.1, h * 0.12, farbe, { skip: 'k' });
  for (const s of [-1, 1]) F.box(x + s * h * 0.1, y + h * 0.93, z, h * 0.08, h * 0.08, h * 0.08, farbe, { skip: 'b' });
  F.box(x, y + h * 0.14, z + h * 0.18, h * 0.26, h * 0.36, h * 0.05, schild, { skip: 'k' });
}

export const rathausBerlin = klinker(bauwerk(42, 14.6, 39.6, b => {
  const { F, G, lod } = b;
  const { rot, tief, band, hell, granit, dach, eisen, nische, baer: stein } = BERLIN;
  const [zc, zw, ze, zh] = [-0.95, -2.1, -1.75, -14.5]; // Vorbau, Flügel, Eckbauten, Rückwand
  const [xm, xf, xa] = [4.1, 18, 20.75]; // Rand des Vorbaus, Ende der Flügel, Schmalseite
  const [y1, y2, y3, yt] = [3.62, 7.42, 9.95, 11.4]; // erster Stock, zweiter Stock, Fries, Brüstung

  /** Rundbogenfenster aus zwei Bahnen mit einem Ring im Bogen, darum ein Bogen aus Formsteinen, bogen dick (0: keiner). */
  const fenster = (x, y, w, h, licht, bogen = 0) => {
    const n = lod ? 4 : 6;
    F.extrude(arch(x, w + 0.14, y - 0.07, h + 0.14, n), 0.013, 0.014, hell, { caps: 'f', sides: false });
    G.extrude(arch(x, w, y, h, n), 0.025, 0.028, P.glassDark, { caps: 'f', sides: false, licht });
    if (lod) return;
    G.rect(x, y, 0.04, 0.07, h - w * 0.8, hell);
    if (h > 2.2) G.rect(x, y + h * 0.42, 0.042, w, 0.07, hell);
    G.disc(x, y + h - w * 0.5, 0.045, w * 0.36, hell, { seg: 8 });
    G.disc(x, y + h - w * 0.5, 0.055, w * 0.25, P.glassDark, { seg: 8 });
    if (bogen) b.at(x, 0, 0, 0, () => F.extrude(bogenrand(w + 0.14, y + h - w / 2, 0.15, 5), 0.012, bogen, tief, { caps: 'f', sides: bogen > 0.05 }));
  };
  /** Gesims mit Bogenfries und Brüstung, in ihr die weißen Ringe aus glasiertem Ton. */
  const krone = (w, hoch = 0) => {
    F.box(0, y3, 0.05, w, 0.09, 0.1, hell, { skip: 'k' });
    F.box(0, y3 + 0.09, 0.08, w, 0.61 + hoch, 0.16, rot, { skip: 'kb' });
    F.box(0, y3 + 0.7 + hoch, 0.14, w, 0.1, 0.28, hell, { skip: 'k' });
    const n = Math.round(w / (lod ? 0.9 : 0.27));
    for (let i = 0; i < n; i++) F.rect(((i + 0.5) / n - 0.5) * w, y3 + 0.2, 0.175, lod ? 0.44 : 0.13, 0.36, nische);
    if (lod) return;
    const r = Math.round(w / 0.62);
    for (let i = 0; i < r; i++) F.disc(((i + 0.5) / r - 0.5) * w, y3 + 1.14 + hoch, 0.225, 0.12, hell, { seg: 6 });
  };
  /** Sockel aus Granit und das Band der Steinernen Chronik unter dem ersten Stock. */
  const chronik = (w, tafeln) => {
    F.box(0, 0, 0.09, w, 1, 0.18, granit, { skip: 'k' });
    F.box(0, 2.94, 0.08, w, 0.1, 0.16, hell, { skip: 'k' });
    F.box(0, 3.04, 0.07, w, 0.48, 0.14, tief, { skip: 'ktb' });
    F.box(0, 3.52, 0.1, w, 0.1, 0.2, hell, { skip: 'k' });
    F.box(0, y2, 0.06, w, 0.1, 0.12, hell, { skip: 'k' });
    for (let i = 0; i < tafeln; i++) {
      const x = ((i + 0.5) / tafeln - 0.5) * w;
      F.rect(x, 3.09, 0.15, w / tafeln - 0.2, 0.38, band);
      // die Reliefs: viele kleine Leute, hier nur angedeutet
      if (!lod) for (let k = 0; k < 4; k++) F.rect(x + (k - 1.5) * 0.26, 3.12, 0.165, 0.13, 0.2 + ((i * 3 + k * 5) % 4) * 0.035, tief);
    }
  };
  const achse = x => {
    fenster(x, 1.3, 0.86, 1.3, b.brennt(x, 1));
    fenster(x, y1 + 0.16, 0.9, 3.06, b.brennt(x, 4), 0.1);
    fenster(x, y2 + 0.28, 0.72, 1.34, b.brennt(x, 8), 0.013);
  };

  // Baukörper: die Flügel, die Eckbauten und der Vorbau, darüber das flache Dach hinter der Brüstung
  const tief1 = zw - zh;
  F.box(0, 0, (zw + zh) / 2, 2 * xa, yt - 0.7, tief1, rot, { skip: 'tb' });
  b.dach(() => F.box(0, yt - 0.76, (zw + zh) / 2, 2 * xa - 0.1, 0.06, tief1 - 0.1, dach, { skip: 'b' }));
  for (const s of [-1, 1]) {
    F.box(s * (xm + xf) / 2, y3 + 0.65, zw + 0.02, xf - xm, 0.8, 0.4, rot, { skip: 'b' });
    F.box(s * (xa + 0.02), y3 + 0.65, (ze + zh) / 2, 0.4, 0.8, ze - zh, rot, { skip: 'b' });
    F.box(s * (xf + 1.5), 0, (ze + zw) / 2 - 0.5, 3, y3 + 0.92, ze - zw + 1, rot, { skip: 'bk' });
    F.box(s * (xf + 1.5), y3 + 0.92, ze, 3, 0.65, 0.44, rot, { bottom: true });
  }
  F.box(0, y3 + 0.65, zh + 0.2, 2 * xa, 0.8, 0.4, rot, { skip: 'b' });

  // Die Flügel mit je neun Achsen
  for (const s of [-1, 1]) b.at((s * (xm + xf)) / 2, 0, zw, 0, () => {
    const w = xf - xm;
    chronik(w, 9);
    for (let i = 0; i < 9; i++) achse(((i + 0.5) / 9 - 0.5) * w);
    krone(w);
  });
  // Die Eckbauten: eine Achse zwischen zwei Lisenen
  for (const s of [-1, 1]) b.at(s * (xf + 1.5), 0, ze, 0, () => {
    chronik(3, 2);
    fenster(0, 1.3, 0.86, 1.3, b.brennt(s, 1));
    fenster(0, y1 + 0.4, 0.56, 2.3, b.brennt(s, 4), 0.1);
    fenster(0, y2 + 0.28, 0.72, 1.34, b.brennt(s, 8), 0.013);
    for (const t of [-1, 1]) F.box(t * 1.18, 1, 0.05, 0.56, y3 - 1, 0.1, rot, { skip: 'ktb' });
    krone(3, 0.12);
  });
  // Die Schmalseiten gehen mit denselben Fenstern weiter
  for (const s of [-1, 1]) b.at(s * xa, 0, (ze - 3 + zh) / 2, (s * Math.PI) / 2, () => {
    const w = ze - 3 - zh;
    chronik(w, 6);
    for (let i = 0; i < 6; i++) achse(((i + 0.5) / 6 - 0.5) * w);
    krone(w);
  });

  // Der Vorbau mit dem Portal
  b.at(0, 0, zc, 0, () => {
    F.box(0, 0, -1.2, 6.8, yt, 2.4, rot, { skip: 'bk' });
    chronik(5.4, 4);
    // tiefe Bogennische: unten die Tür, darüber das große Fenster
    F.extrude(arch(0, 2.3, 0.3, 6.3, lod ? 6 : 12), 0, 0.22, tief, { caps: 'f' });
    F.extrude(bogenrand(2.3, 5.45, 0.34, lod ? 6 : 12), 0, 0.32, band, { caps: 'f' });
    for (const s of [-1, 1]) F.box(s * 1.32, 0.3, 0.16, 0.34, 5.15, 0.32, band, { skip: 'ktb' });
    b.at(0, 0, 0.22, 0, () => {
      loch(b, 0, 3.78, 1.8, 2.6);
      F.rect(0, 0.3, 0.02, 1.1, 2.3, P.petrol);
      F.box(0, 3.02, 0.05, 2.3, 0.5, 0.1, hell, { skip: 'k' });
      if (!lod) {
        for (const x of [-0.45, 0, 0.45]) G.rect(x, 3.78, 0.035, 0.07, x ? 2.1 : 2.5, hell);
        G.rect(0, 5.1, 0.04, 1.78, 0.07, hell);
        F.rect(0, 0.3, 0.03, 0.05, 2.2, hell);
        for (let i = 0; i < 12; i++) F.rect((i - 5.5) * 0.17, 3.16, 0.11, 0.1, 0.22, tief);
      }
    });
    for (const s of [-1, 1]) {
      F.extrude(arch(s * 2.06, 0.5, 4.2, 1.95, lod ? 4 : 6), 0, 0.014, tief, { caps: 'f', sides: false });
      if (!lod) F.disc(s * 1.98, 6.78, 0.03, 0.27, tief, { seg: 10 });
    }
    for (let i = 0; i < 5; i++) fenster((i - 2) * 1.04, y2 + 0.28, 0.62, 1.34, b.brennt(i, 8), 0.013);
    for (let i = 0; i < 8; i++) F.rect((i - 3.5) * 0.66, y3 - 0.36, 0.02, 0.5, 0.86, i % 2 ? band : tief);
    F.box(0, 10.66, 0.08, 5.6, 0.1, 0.16, hell, { skip: 'k' });
    F.box(0, 10.76, 0.05, 5.6, yt - 10.76, 0.1, rot, { skip: 'kb' });
    if (!lod) for (let i = 0; i < 9; i++) F.disc((i - 4) * 0.6, 11.08, 0.11, 0.12, hell, { seg: 6 });
    // die Galerie aus Säulchen vor dem Fuß des Turms
    F.box(0, yt - 0.1, -1.5, 6.6, 2.7, 2.3, rot, { skip: 'b' });
    b.at(0, 0, -0.35, 0, () => {
      for (const x of [-2.24, -1.8, -1.1, -0.66, -0.22, 0.22, 0.66, 1.1, 1.8, 2.24]) loch(b, x, 11.55, 0.3, 1.5);
      if (!lod) for (const x of [-2.02, -1.32, -0.88, -0.44, 0, 0.44, 0.88, 1.32, 2.02]) F.box(x, 11.55, 0.05, 0.09, 1.28, 0.1, hell, { skip: 'kb' });
      F.box(0, 13.2, 0.06, 5.6, 0.1, 0.12, hell, { skip: 'k' });
      F.box(0, 13.86, 0.08, 5.6, 0.12, 0.16, hell, { skip: 'k' });
    });
  });
  // die beiden achteckigen Türmchen daneben, oben mit einem Kranz aus Säulen
  for (const s of [-1, 1]) b.at(s * 3.38, 0, zc - 0.16, 0, () => {
    const r = 0.84;
    loft(F, [[achteck(r), 0], [achteck(r), 14.05]], rot, { top: false });
    loft(F, [[achteck(r + 0.1), 0], [achteck(r + 0.1), 1]], granit);
    for (const [y, h, t] of [[2.94, 0.1, 0.09], [3.52, 0.1, 0.12], [y2, 0.1, 0.07], [10.66, 0.1, 0.1], [11.3, 0.12, 0.12], [13.72, 0.12, 0.1]].filter((_, i) => !lod || i % 2)) loft(F, [[achteck(r + t), y], [achteck(r + t), y + h]], hell, { bottom: true });
    loft(F, [[achteck(r + 0.02), 13.84], [achteck(r + 0.16), 14.1], [achteck(r + 0.16), 14.72]], rot);
    rundum(b, 8, r * FLACH, i => {
      if (i > 3 && i < 7) return;
      loch(b, 0, 11.62, 0.36, 1.9);
      if (lod) return;
      F.rect(0, 3.09, 0.02, 0.5, 0.38, band);
      F.disc(0, 14.42, 0.16, 0.13, hell, { seg: 6 });
    });
    if (!lod) for (let i = 0; i < 8; i++) {
      const a = TAU / 16 + (i * TAU) / 8;
      if (Math.sin(a) > -0.5) F.cyl(Math.cos(a) * (r + 0.02), 11.42, Math.sin(a) * (r + 0.02), 0.07, 0.07, 2.3, hell, { seg: 5 });
    }
  });

  // Der Turm
  b.at(0, 0, zc - 4.55, 0, () => {
    const [k, c] = [2.95, 2.52]; // halbe Breite des Kerns, Mitte der Eckpfeiler
    const kern = chamfer(2 * k, 2 * k, 1.3);
    F.box(0, yt - 0.8, 0, 2 * k, 20 - yt, 2 * k, rot, { skip: 'b' });
    loft(F, [[kern, 19.1], [kern, 28.6]], rot, { top: false });
    F.box(0, 28.5, 0, 2 * k + 0.3, 2.5, 2 * k + 0.3, rot, { bottom: true });
    const ecken = fn => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.at(x * c, 0, z * c, 0, () => fn(x, z)); };
    ecken((x, z) => {
      loft(F, [[achteck(0.9), 11], [achteck(0.9), 17.7], [achteck(0.84), 17.9], [achteck(0.84), 20.2]], rot, { bottom: true });
      loft(F, [[achteck(0.84), 23.7], [achteck(0.84), 25.35]], rot, { bottom: true });
      loft(F, [[achteck(0.84), 27.75], [achteck(0.84), 29.1], [achteck(1.04), 29.9], [achteck(1.04), 31.2]], rot, { bottom: true });
      for (const [y, h, t] of [[17.62, 0.12, 1.02], [19.2, 0.32, 0.92], [24.12, 0.12, 0.93], [24.86, 0.12, 0.93], [28.3, 0.12, 0.93], [29.96, 0.1, 1.12]].filter((_, i) => !lod || i % 2 === 0)) loft(F, [[achteck(t), y], [achteck(t), y + h]], hell, { bottom: true });
      // offene Ecken: Säulen tragen Bögen, dahinter sieht man bei schrägem Blick den Himmel
      for (const [y, h] of [[20.2, 3.5], [25.35, 2.4]]) {
        for (let i = 0; i < 8; i++) {
          const a = TAU / 16 + (i * TAU) / 8;
          const [sx, sz] = [Math.cos(a), Math.sin(a)];
          if (sx * x + sz * z < (z < 0 ? 1 : 0.35) || (lod && z < 0)) continue;
          F.cyl(sx * 0.74, y, sz * 0.74, 0.12, 0.105, h, hell, { seg: lod ? 3 : 5 });
          if (!lod && z > 0) F.box(sx * 0.74, y + h - 0.5, sz * 0.74, 0.27, 0.12, 0.27, hell, { skip: 't' });
        }
        if (!lod) rundum(b, 8, 0.8 * FLACH, i => {
          const a = (i * TAU) / 8;
          if (Math.sin(a) * x + Math.cos(a) * z < 0.6) return;
          b.at(0, y + h - 0.42, 0, 0, () => F.extrude(bogenlauf(0, 0.64, 0.44, 0.44, 0.3, 4), 0, 0.02, rot, { caps: 'fb', sides: false }));
        });
      }
      if (lod) return;
      rundum(b, 8, 0.9 * FLACH, i => Math.sin((i * TAU) / 8) * x + Math.cos((i * TAU) / 8) * z > 0.6 && F.extrude(arch(0, 0.34, 14.5, 2.8, 5), 0, 0.012, tief, { caps: 'f', sides: false }));
      rundum(b, 8, 0.84 * FLACH, i => Math.sin((i * TAU) / 8) * x + Math.cos((i * TAU) / 8) * z > 0.6 && F.rect(0, 28.55, 0.012, 0.42, 0.5, band));
    });
    b.at(0, 0, k, 0, () => b.sides(2 * k, 2 * k, (_, seite) => {
      // unten zwei Fenster, darüber die Bären auf ihren Pfeilern
      for (const s of [-1, 1]) {
        fenster(s * 0.62, 14.45, 0.6, 2.75, b.brennt(s, 14));
        F.box(s * 1.42, 13.9, 0.1, 0.3, 3.98, 0.2, rot, { skip: 'kb' });
        F.box(s * 1.42, 17.88, 0.16, 0.44, 0.12, 0.4, hell, { skip: 'k' });
        baer(b, s * 1.42, 18, 0.22, 1.16, stein, hell);
        // der hohe Turmsaal
        fenster(s * 0.5, 19.95, 0.54, 3.9, b.brennt(s, 20));
      }
      for (const [y, h, t] of [[17.62, 0.12, 0.14], [19.3, 0.22, 0.14], [24.12, 0.12, 0.12], [24.86, 0.12, 0.12]]) F.box(0, y, t / 2, 3.4, h, t, hell, { skip: 'k' });
      if (!lod) {
        for (let i = 0; i < 6; i++) F.rect((i - 2.5) * 0.4, 17.98, 0.02, 0.26, 1.06, tief);
        for (let i = 0; i < 5; i++) F.rect((i - 2) * 0.6, 24.34, 0.02, 0.46, 0.44, band);
      }
      // die Uhr in ihrer runden Nische
      F.disc(0, 26.55, 0.014, 1.3, tief, { seg: lod ? 10 : 20 });
      F.extrude(bogenrand(2.6, 26.55, 0.16, lod ? 6 : 12), 0, 0.12, band, { caps: 'f' });
      G.disc(0, 26.55, 0.05, 0.98, hell, { seg: lod ? 10 : 20 });
      G.disc(0, 26.55, 0.06, 0.9, FASSADE.weiss, { seg: lod ? 10 : 20 });
      if (!lod) {
        G.disc(0, 26.55, 0.07, 0.5, mix(FASSADE.nebel, FASSADE.zink, 0.5), { seg: 14 });
        for (let i = 0; i < 12; i++) b.xf([0, 26.55, 0.08], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, 0.62, 0, 0.09, 0.2, P.ink));
        for (const [a, l] of [[0.5, 0.44], [-1.9, 0.7]]) b.xf([0, 26.55, 0.09], [0, 0, a], 1, () => G.rect(0, -0.08, 0, 0.07, l, P.ink));
      }
      // der Kranz auf Kragbögen
      b.at(0, 0, 0.15, 0, () => {
        F.box(0, 28.42, 0.05, 3.5, 0.12, 0.1, hell, { skip: 'k' });
        F.box(0, 29.9, 0.12, 3.5, 1.3, 0.24, rot, { skip: 'k' });
        F.box(0, 29.96, 0.16, 3.5, 0.1, 0.3, hell, { skip: 'k' });
        const n = lod ? 5 : 11;
        for (let i = 0; i < n; i++) F.rect(((i + 0.5) / n - 0.5) * 3.4, 29.24, 0.014, lod ? 0.4 : 0.17, 0.5, nische);
        if (!lod) for (let i = 0; i < 7; i++) F.rect((i - 3) * 0.48, 28.6, 0.014, 0.36, 0.46, band);
      });
      if (seite === 'k') return;
    }, 'frkl'));
    // Dach, Aussichtsplattform und der eiserne Aufsatz mit der Fahne
    b.dach(() => F.box(0, 30.94, 0, 2 * k + 0.4, 0.1, 2 * k + 0.4, dach, { skip: 'b' }));
    b.dach(() => loft(F, [[achteck(2.1), 31], [achteck(1.3), 32.05]], dach));
    loft(F, [[achteck(1.42), 32.03], [achteck(1.42), 32.13]], eisen, { bottom: true });
    if (!lod) loft(F, [[achteck(1.4), 32.55], [achteck(1.4), 32.62]], eisen, { bottom: true });
    for (let i = 0; i < 8; i++) {
      const a = TAU / 16 + (i * TAU) / 8;
      const [sx, sz] = [Math.cos(a), Math.sin(a)];
      if (!lod) F.rod([sx * 1.34, 32.1, sz * 1.34], [sx * 1.34, 32.58, sz * 1.34], 0.04, eisen, { seg: 4 });
      if (i % 2 === 0 || !lod) F.rod([sx * 0.84, 32.1, sz * 0.84], [sx * 0.24, 35.2, sz * 0.24], lod ? 0.1 : 0.055, eisen, { seg: 4 });
    }
    loft(F, [[achteck(0.46), 32.1], [achteck(0.14), 35.2]], eisen, { top: false });
    for (const [y, r] of [[33, 0.7], [33.9, 0.52]]) if (!lod) loft(F, [[achteck(r), y], [achteck(r), y + 0.07]], eisen, { bottom: true });
    loft(F, [[achteck(0.42), 35.18], [achteck(0.42), 35.3]], eisen, { bottom: true });
    flag(b, 0, 35.3, 0, 4.2, [P.red, P.frame, P.frame, P.frame, P.red], 1.9);
  });
}), BERLIN.rot, BERLIN.tief);

// San Francisco, das Ferry Building von der Stadt aus, wie man es vom Vaillancourt-Brunnen am Embarcadero sieht: der weiße Uhrturm,
// davor der blaugraue Mittelbau mit drei großen Bogenfenstern zwischen Doppelsäulen, links und rechts die Arkaden. Maßstab 0,42. In echt ist das Haus 200 m lang, von den Arkaden stehen hier je sechs Achsen. Die Leuchtschrift auf dem
// Dach zeigt zur Bucht und fehlt, ebenso die Wasserseite.
const FRISCO = { grau: mix(FASSADE.zink, LACK.kornblume, 0.2), hell: mix(FASSADE.alu, FASSADE.zink, 0.35), weiss: FASSADE.frost, tief: mix(FASSADE.anthrazit, P.ink, 0.5), dach: mix(DECKE.zinn, P.steel, 0.4), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), blatt: mix(FASSADE.zink, FASSADE.kalk, 0.4), haube: mix(STEIN.bruch, FASSADE.anthrazit, 0.35) };

export const ferryBuilding = bauwerk(42, 12, 33, b => {
  const { F, G, lod } = b;
  const { grau, hell, weiss, tief, dach, glas, blatt, haube } = FRISCO;
  const [zm, zw, zh] = [-0.6, -1.3, -11.9]; // Mittelbau, Arkaden, Rückwand
  const [xm, xa] = [9.5, 21]; // Rand des Mittelbaus, Ende der Arkaden
  const n = lod ? 5 : 8;

  /** Bogenfenster mit senkrechten Sprossen und einem Kranz um den Bogen. */
  const fenster = (x, y, w, h, bahnen, licht, dick = 0.08) => {
    G.extrude(arch(x, w, y, h, n), 0.012, 0.014, glas, { caps: 'f', sides: false, licht });
    b.at(x, 0, 0, 0, () => F.extrude(bogenrand(w, y + h - w / 2, 0.16, n), 0, lod ? 0.02 : dick, hell, { caps: 'f', sides: !lod }));
    if (lod) return;
    for (let i = 1; i < bahnen; i++) {
      const u = i / bahnen - 0.5;
      F.rect(x + u * w, y, 0.03, 0.06, h - w / 2 + Math.sqrt(0.25 - u * u) * w - 0.02, hell);
    }
    for (const q of [0.42 * (h - w / 2), h - w / 2]) F.rect(x, y + q, 0.034, w, 0.06, hell);
  };
  /** Offener Bogen im Erdgeschoss. */
  const bogen = (x, w, h) => {
    F.extrude(arch(x, w, 0, h, n), 0.012, 0.014, tief, { caps: 'f', sides: false });
    if (!lod) b.at(x, 0, 0, 0, () => F.extrude(bogenrand(w, h - w / 2, 0.13, n), 0, 0.06, hell, { caps: 'f' }));
  };
  /** Eine Achse der Arkaden: unten der offene Bogen, oben das Fenster zwischen zwei Säulchen. */
  const achse = x => {
    bogen(x, 1.12, 1.95);
    fenster(x, 2.62, 1.2, 1.98, 3, b.brennt(x, 3));
    if (!lod) for (const s of [-1, 1]) {
      F.box(x + s * 0.74, 2.62, 0.06, 0.13, 1.36, 0.12, hell, { skip: 'kb' });
      F.box(x + s * 0.82, 3.94, 0.07, 0.28, 0.12, 0.16, hell, { skip: 'k' });
    }
  };
  const simse = (w, achsen) => {
    F.box(0, 0, 0.05, w, 0.3, 0.1, hell, { skip: 'k' });
    F.box(0, 2.28, 0.09, w, 0.2, 0.18, hell, { skip: 'k' });
    F.box(0, 5, 0.05, w, 0.12, 0.1, hell, { skip: 'k' });
    F.box(0, 5.42, 0.2, w, 0.2, 0.4, hell, { skip: 'k' });
    if (!lod) for (let i = 0, k = achsen * 5; i < k; i++) F.box(((i + 0.5) / k - 0.5) * w, 5.26, 0.1, 0.16, 0.16, 0.2, hell, { skip: 'tk' });
  };

  // Die Halle mit ihrem flachen Dach und dem langen Oberlicht
  F.box(0, 0, (zw + zh) / 2, 2 * xa, 5.9, zw - zh, grau, { skip: 'b' });
  b.dach(() => {
    F.box(0, 5.88, (zw + zh) / 2 - 0.1, 2 * xa - 0.5, 0.1, zw - zh - 0.5, dach, { skip: 'b' });
    b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[-10.4, 5.95], [-3.2, 5.95], [-4.6, 7], [-9, 7]], -xa + 0.8, xa - 0.8, dach));
  });
  for (const s of [-1, 1]) b.at((s * (xm + xa)) / 2, 0, zw, 0, () => {
    for (let i = 0; i < 6; i++) achse(((i + 0.5) / 6 - 0.5) * (xa - xm));
    simse(xa - xm, 6);
    if (!lod) for (const [x, farben] of [[-4.6, [P.signBlue]], [0, [LACK.sonne]], [4.6, [P.signBlue, FASSADE.weiss]]]) flag(b, x, 5.9, -0.8, 2.1, farben, 0.75);
  });
  for (const s of [-1, 1]) b.at(s * xa, 0, (zw + zh) / 2, (s * Math.PI) / 2, () => {
    for (let i = 0; i < 5; i++) achse(((i + 0.5) / 5 - 0.5) * (zw - zh));
    simse(zw - zh, 5);
  });

  // Der Mittelbau
  F.box(0, 0, zm - 1.4, 2 * xm, 6.9, 2.8, grau, { skip: 'b' });
  b.at(0, 0, zm, 0, () => {
    for (const m of [-3.95, 0, 3.95]) {
      F.rect(m, 0, 0.012, 2.6, 1.95, tief);
      F.box(m, 1.95, 0.05, 2.72, 0.62, 0.1, hell, { skip: 'k' });
      fenster(m, 2.62, 2.6, 2.25, 7, b.brennt(m, 3), 0.14);
      if (!lod) {
        for (const x of [-0.65, 0.65]) F.box(m + x, 0, 0.05, 0.16, 1.95, 0.1, hell, { skip: 'ktb' });
        F.box(m, 4.72, 0.12, 0.34, 0.42, 0.24, hell, { skip: 'k' });
      }
    }
    for (const s of [-1, 1]) {
      // die beiden äußeren Felder: ein kleiner Bogen, darüber drei Fenster
      bogen(s * 7.55, 1.7, 3);
      F.box(s * 7.55, 1.98, 0.04, 1.7, 0.14, 0.08, hell, { skip: 'k' });
      for (const x of [-0.6, 0, 0.6]) G.rect(s * 7.55 + x, 3.86, 0.014, 0.44, 0.86, glas, { licht: b.brennt(s, 4) });
      F.box(s * 7.55, 3.66, 0.05, 1.9, 0.12, 0.1, hell, { skip: 'k' });
      // Doppelsäulen auf hohen Sockeln, über jedem Paar springt das Gebälk vor
      for (const x of [1.98, 5.93, 9.08]) {
        const w = 0.86;
        F.box(s * x, 0, 0.24, w, 1.15, 0.48, hell, { skip: 'k' });
        F.box(s * x, 5.16, 0.24, w, 1.1, 0.48, grau, { skip: 'k' });
        F.box(s * x, 6.22, 0.3, w + 0.16, 0.16, 0.7, hell, { skip: 'k' });
        F.box(s * x, 6.38, 0.1, w, 0.62, 0.42, grau, { skip: 'k' });
        for (const t of [-1, 1]) {
          F.cyl(s * x + t * 0.21, 1.15, 0.24, 0.17, 0.145, 3.86, hell, { seg: lod ? 5 : 8 });
          if (!lod) F.box(s * x + t * 0.21, 4.92, 0.24, 0.4, 0.24, 0.4, hell);
        }
      }
    }
    F.box(0, 5.17, 0.06, 2 * xm, 0.11, 0.12, hell, { skip: 'k' });
    F.box(0, 6.02, 0.2, 2 * xm, 0.2, 0.4, hell, { skip: 'k' });
    F.box(0, 6.84, 0.04, 2 * xm + 0.08, 0.14, 0.14, hell, { skip: 'k' });
    if (!lod) for (let i = 0; i < 46; i++) F.box(((i + 0.5) / 46 - 0.5) * 2 * xm, 5.84, 0.12, 0.2, 0.18, 0.24, hell, { skip: 'tk' });
  });

  // Der Uhrturm
  b.at(0, 0, -5.4, 0, () => {
    const r = 2.22;
    const platte = (a, y, h, farbe = weiss) => F.box(0, y, 0, 2 * a, h, 2 * a, farbe);
    F.box(0, 6.5, 0, 2 * r, 10.7, 2 * r, weiss, { skip: 'tb' });
    platte(r + 0.18, 17.1, 0.24);
    F.box(0, 17.34, 0, 2 * r - 0.04, 1, 2 * r - 0.04, weiss, { skip: 'tb' });
    platte(r + 0.3, 18.3, 0.2);
    // offene Loggia: vier Eckpfeiler, dazwischen Säulen vor dem dunklen Glockenraum
    F.box(0, 18.5, 0, 2.6, 2.4, 2.6, tief, { skip: 'tb' });
    F.box(0, 18.5, 0, 2 * r - 0.1, 0.42, 2 * r - 0.1, weiss, { skip: 'b' });
    for (const x of [-1, 1]) for (const z of [-1, 1]) F.box(x * (r - 0.35), 18.5, z * (r - 0.35), 0.6, 2.3, 0.6, weiss, { skip: 'tb' });
    F.box(0, 20.66, 0, 2 * r - 0.06, 0.62, 2 * r - 0.06, weiss, { bottom: true });
    platte(r + 0.26, 21.24, 0.3);
    platte(r - 0.28, 21.54, 0.5);
    platte(r - 0.62, 22.04, 0.46);
    // das zweite, kleinere Geschoss
    F.box(0, 22.5, 0, 1.5, 2.2, 1.5, tief, { skip: 'tb' });
    platte(1.3, 22.5, 0.6);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      F.box(x * 1.06, 23.1, z * 1.06, 0.44, 1.5, 0.44, weiss, { skip: 'tb' });
      if (lod) continue;
      F.ball(x * 1.86, 22.2, z * 1.86, 0.17, blatt, { ws: 6, hs: 4 });
      F.ball(x * 1.12, 25.2, z * 1.12, 0.14, blatt, { ws: 6, hs: 4 });
    }
    platte(1.28, 24.55, 0.4);
    platte(1.42, 24.95, 0.16);
    // zwei runde Laternen, die Haube und die Fahne
    F.cyl(0, 25.1, 0, 1, 0.94, 0.42, weiss, { seg: lod ? 8 : 12 });
    F.cyl(0, 25.5, 0, 0.5, 0.5, 1.1, tief, { seg: lod ? 6 : 8 });
    rundum(b, lod ? 5 : 8, 0.76, () => F.box(0, 25.5, 0, 0.17, 1.1, 0.17, weiss, { skip: 'tb' }));
    F.cyl(0, 26.56, 0, 0.98, 0.98, 0.26, weiss, { seg: lod ? 8 : 12, bottom: true });
    F.cyl(0, 26.8, 0, 0.72, 0.6, 0.26, weiss, { seg: lod ? 8 : 12 });
    F.cyl(0, 27.04, 0, 0.3, 0.3, 0.8, tief, { seg: 6 });
    rundum(b, lod ? 4 : 6, 0.46, () => F.box(0, 27.04, 0, 0.13, 0.8, 0.13, weiss, { skip: 'tb' }));
    F.cyl(0, 27.8, 0, 0.62, 0.62, 0.16, weiss, { seg: lod ? 8 : 12, bottom: true });
    F.lathe(0, 27.94, 0, [[0.54, 0], [0.5, 0.3], [0.34, 0.62], [0.12, 0.82], [0.06, 1.1]], haube, { seg: 8 });
    flag(b, 0, 28.9, 0, 4, [P.red, P.frame, P.red, P.frame, P.red], 1.7);
    if (!lod) F.box(0.36, 32.22, 0.012, 0.62, 0.56, 0.09, P.signBlue);

    b.at(0, 0, r, 0, () => b.sides(2 * r, 2 * r, () => {
      // Schaft: flache Eckstreifen und wenige schmale Fenster
      for (const s of [-1, 1]) F.box(s * (r - 0.2), 6.9, 0.03, 0.4, 10, 0.06, weiss, { skip: 'kb' });
      for (const [x, y] of [[0, 12.1], [-1.05, 10], [1.05, 10], [0, 8.1]]) G.rect(x, y, 0.014, 0.2, 0.62, tief);
      // die große Uhr: dunkler Rand, weißer Ring mit zwölf Strichen, in der Mitte Milchglas
      const seg = lod ? 12 : 24;
      G.disc(0, 14.75, 0.05, 1.45, tief, { seg });
      G.disc(0, 14.75, 0.065, 1.37, FASSADE.weiss, { seg });
      G.disc(0, 14.75, 0.08, 0.9, tief, { seg });
      G.disc(0, 14.75, 0.095, 0.84, blatt, { seg });
      if (!lod) for (let i = 0; i < 12; i++) b.xf([0, 14.75, 0.1], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, 0.98, 0, i % 3 ? 0.11 : 0.2, 0.3, P.ink));
      for (const [a, l] of [[-1.55, 0.78], [-0.6, 1.16]]) b.xf([0, 14.75, 0.115], [0, 0, a], 1, () => G.rect(0, -0.2, 0, 0.12, l + 0.2, P.ink));
      for (let i = 0; i < 6; i++) G.rect((i - 2.5) * 0.52, 17.6, 0, 0.3, 0.36, tief);
      b.at(0, 0, -0.18, 0, () => { for (const x of [-0.93, -0.31, 0.31, 0.93]) F.cyl(x, 18.9, -0.06, 0.11, 0.09, 1.8, weiss, { seg: lod ? 4 : 6 }); });
      b.at(0, 0, 1.26 - r, 0, () => { for (const x of [-0.42, 0, 0.42]) F.box(x, 23.1, -0.12, 0.13, 1.5, 0.13, weiss, { skip: 'tbk' }); });
    }, 'frkl'));
  });
});

// London, die National Gallery über dem Trafalgar Square: in der Mitte acht korinthische Säulen unter dem Giebel, dahinter die Kuppel,
// zu beiden Seiten je ein kleiner Säulenbau mit vier Säulen und am Ende ein Eckbau mit einem runden Türmchen, davor die Terrasse mit
// der breiten Treppe. Die Seitenflügel sind verkürzt. In
// Großbritannien zeigt das Spiel die Welt gespiegelt, darum steht hier alles seitenverkehrt: die Fahne rechts, auf dem Platz links.
const LONDON = { stein: mix(FASSADE.sandstein, FASSADE.duene, 0.45), hell: mix(FASSADE.sand, FASSADE.creme, 0.3), schatten: mix(FASSADE.muschel, FASSADE.nussbaum, 0.45), blind: mix(FASSADE.muschel, FASSADE.lehm, 0.35), rahmen: FASSADE.weiss, tief: mix(FASSADE.nussbaum, P.ink, 0.65), blei: [DECKE.schieferhell, mix(DECKE.schieferhell, DECKE.blech, 0.22)], glas: mix(DECKE.blech, FASSADE.nebel, 0.3), stufe: mix(STEIN.granit, FASSADE.kiesel, 0.45), rot: mix(LACK.geranie, FASSADE.dunkelrot, 0.35), gold: LACK.sonne, eisen: P.ink };

export const nationalGallery = quader(bauwerk(45, 13, 16, b => {
  const { F, G, lod } = b;
  const { stein, hell, schatten, blind, rahmen, tief, blei, glas, stufe, rot, gold, eisen } = LONDON;
  const [xe, zw, zh] = [22.4, -7, -13]; // Hausecke, Hauswand, Rückwand
  const [y0, y1, y2, y3] = [1, 6.3, 7.05, 8]; // Terrasse, Gebälk, Gesims, Brüstung

  /** Säule mit Blattkapitell, r unten, von y0 bis y1. */
  const saeule = (x, u, o, z, r) => {
    const k = r * 1.9;
    F.box(x, u, z, r * 2.7, 0.16, r * 2.7, hell, { skip: 'b' });
    F.cyl(x, u + 0.16, z, r, r * 0.86, o - u - k - 0.16, hell, { seg: lod ? 6 : 10, facet: !lod });
    F.cyl(x, o - k, z, r * 0.9, r * 1.35, k - 0.1, hell, { seg: lod ? 4 : 8, facet: true, a0: lod ? Math.PI / 4 : 0 });
    if (!lod) F.box(x, o - 0.1, z, r * 2.9, 0.1, r * 2.9, hell, { skip: 't', bottom: true });
  };
  const pilaster = (x, z = 0) => {
    F.box(x, y0 + 0.3, z + 0.07, 0.56, y1 - y0 - 0.8, 0.14, hell, { skip: 'kb' });
    F.box(x, y1 - 0.5, z + 0.1, 0.72, 0.5, 0.2, hell, { skip: 'k', bottom: true });
  };
  /** Eine Fensterachse: unten das Sprossenfenster, oben ein kleineres Feld, das zugemauert ist. */
  const achse = x => {
    F.rect(x, 1.52, 0.012, 1, 1.5, hell);
    G.rect(x, 1.62, 0.026, 0.72, 1.28, P.glassDark, { licht: b.brennt(x, 1.6) });
    F.rect(x, 4.12, 0.012, 0.84, 1.5, hell);
    F.rect(x, 4.26, 0.026, 0.54, 1.22, blind);
    F.box(x, 5.6, 0.07, 0.94, 0.1, 0.14, hell, { skip: 'k', bottom: true });
    if (lod) return;
    F.box(x, 4.06, 0.06, 0.94, 0.08, 0.12, hell, { skip: 'k', bottom: true });
    F.rect(x, 1.62, 0.04, 0.05, 1.28, rahmen);
    for (const y of [2.02, 2.44]) F.rect(x, y, 0.042, 0.72, 0.05, rahmen);
  };
  /** Gebälk und Brüstung einer Wand, w breit; die Felder mit den kleinen Säulen liegen im Schatten. */
  const krone = (w, felder) => {
    F.box(0, y1, 0.05, w, 0.14, 0.1, hell, { skip: 'k', bottom: true });
    F.box(0, y2, 0.18, w, 0.18, 0.36, hell, { skip: 'k', bottom: true });
    F.box(0, y2 + 0.18, -0.12, w, y3 - y2 - 0.18, 0.24, stein, { skip: 'b' });
    F.box(0, y3 - 0.12, -0.08, w, 0.14, 0.36, hell, { bottom: true });
    if (!lod) for (let i = 0, n = Math.round(w / 0.36); i < n; i++) F.box(((i + 0.5) / n - 0.5) * w, y2 - 0.14, 0.08, 0.16, 0.14, 0.16, hell, { skip: 'tk' });
    for (const [x, f] of felder) {
      F.rect(x, 7.34, 0.012, f, 0.44, schatten);
      if (!lod) for (let i = 0, n = Math.round(f / 0.24); i < n; i++) F.rect(x + ((i + 0.5) / n - 0.5) * f, 7.34, 0.03, 0.12, 0.44, hell);
    }
  };

  // Die Terrasse: in der Mitte die Treppe, daneben Mauern mit einem Geländer, auf den Pfeilern die Laternen
  F.box(0, 0, (zh - 2) / 2, 2 * xe - 0.1, y0, -2 - zh, stufe, { skip: 'b' });
  for (let i = 0; i < 5; i++) F.box(0, 0, -1 - i * 0.2, 17.4, 0.2 * (i + 1) - (i > 3 ? 0.004 : 0), 2 - i * 0.4, stufe, { skip: 'bk' });
  for (const s of [-1, 1]) {
    const [xi, xo] = [8.7, xe - 0.02];
    const m = (s * (xi + xo)) / 2;
    F.box(m, 0, -1.1, xo - xi, y0 - 0.02, 1.8, stein, { skip: 'b' });
    F.box(m, y0 - 0.06, -0.42, xo - xi, 0.16, 0.5, hell, { bottom: true });
    F.box(m, 1.62, -0.42, xo - xi, 0.14, 0.42, hell, { bottom: true });
    const n = lod ? 12 : 34;
    for (let i = 0; i < n; i++) F.box(m + ((i + 0.5) / n - 0.5) * (xo - xi), y0 + 0.1, -0.42, lod ? 0.3 : 0.16, 0.54, 0.16, hell, { skip: 'tb' });
    for (const x of [xi + 0.3, 15.5, xe - 0.3]) {
      F.box(s * x, 0, -0.42, 0.64, 1.84, 0.62, hell, { skip: 'b' });
      if (x > 20) continue;
      F.cyl(s * x, 1.84, -0.42, 0.13, 0.07, 1.9, eisen, { seg: lod ? 4 : 6 });
      F.frust(s * x, 3.72, -0.42, 0.24, 0.24, 0.42, 0.42, 0.12, eisen, { bottom: true });
      G.frust(s * x, 3.84, -0.42, 0.26, 0.26, 0.42, 0.42, 0.46, FASSADE.licht, { licht: true });
      F.frust(s * x, 4.3, -0.42, 0.5, 0.5, 0.1, 0.1, 0.24, eisen, { bottom: true });
    }
  }

  // Das Haus mit seinen Oberlichtern
  F.box(0, y0, (zw + zh) / 2, 2 * xe, 6.3, zw - zh, stein, { skip: 'b' });
  for (const s of [-1, 1]) b.at((s * (3 + xe - 1)) / 2, 0, 0, -Math.PI / 2, () => b.dach(() => F.extrude([[-12.4, 7.28], [-8, 7.28], [-8.7, 8.75], [-11.7, 8.75]], -(xe - 4) / 2, (xe - 4) / 2, glas)));
  b.at(0, 0, zw, 0, () => {
    F.box(0, y0, 0.05, 2 * xe, 0.3, 0.1, hell, { skip: 'kb' });
    for (const s of [-1, 1]) {
      for (const x of [7.22, 8.98, 10.72, 18.7, 20.9]) achse(s * x);
      for (const x of [6.35, 8.1, 19.85, 21.95]) pilaster(s * x);
    }
    krone(2 * xe, [-1, 1].flatMap(s => [[s * 7.2, 1.2], [s * 9.4, 1.9], [s * 18.75, 1.3]]));
  });
  for (const s of [-1, 1]) b.at(s * xe, 0, (zw + zh) / 2, (s * Math.PI) / 2, () => {
    for (const x of [-1.9, 0, 1.9]) achse(x);
    krone(zw - zh, [[-1.4, 2], [1.4, 2]]);
  });

  // Die beiden kleinen Säulenbauten
  for (const s of [-1, 1]) b.at(s * 14.7, 0, zw + 1.7, 0, () => {
    const [w, u, o] = [5.9, 1.5, 6.05];
    F.box(0, y0, -0.85, w + 0.2, u - y0, 1.7, hell, { skip: 'bk' });
    F.rect(0, u, -1.68, w - 0.3, o - u, schatten);
    F.rect(0, u, -1.66, 1.1, 2, tief);
    if (!lod) for (const x of [-2.15, 2.15]) F.rect(x, 3.9, -1.66, 0.6, 1.1, tief);
    for (const x of [-2.7, -1.12, 1.12, 2.7]) saeule(x, u, o, -0.36, 0.24);
    F.box(0, o, -0.85, w, 1, 1.7, stein, { skip: 'k', bottom: true });
    F.box(0, o + 0.36, -0.82, w + 0.12, 0.1, 1.74, hell, { skip: 'k', bottom: true });
    F.box(0, y2 - 0.02, -0.75, w + 0.5, 0.24, 1.9, hell, { bottom: true });
    F.box(0, y2 + 0.22, -0.95, w, 0.72, 1.5, stein, { skip: 'b' });
    F.box(0, y3 - 0.1, -0.95, w + 0.16, 0.14, 1.62, hell, { bottom: true });
    F.box(0, y3 + 0.04, -0.95, 3, 0.5, 1.1, stein, { skip: 'b' });
    F.box(0, y3 + 0.5, -0.95, 3.16, 0.12, 1.26, hell, { bottom: true });
    if (!lod) for (let i = 0; i < 16; i++) F.box(((i + 0.5) / 16 - 0.5) * w, y2 - 0.16, 0.07, 0.18, 0.14, 0.14, hell, { skip: 'tk' });
  });
  // die Fahne auf dem Dach: blaues Tuch mit dem roten Kreuz auf weißem Grund, ohne die Schrägen
  F.cyl(14.7, y3 + 0.6, zw + 0.75, 0.05, 0.035, 3.5, P.frame, { seg: 6 });
  for (const [w, h, d, farbe] of [[1.3, 0.78, 0.03, P.signBlue], [1.3, 0.26, 0.05, FASSADE.weiss], [0.26, 0.78, 0.05, FASSADE.weiss], [1.3, 0.14, 0.07, P.red], [0.14, 0.78, 0.07, P.red]]) F.box(14.72 - 0.65, 11.6 - h / 2, zw + 0.75, w, h, d, farbe, { bottom: true });

  // Die Türmchen auf den Eckbauten
  for (const s of [-1, 1]) b.at(s * 20.9, 0, zw - 1.2, 0, () => {
    F.box(0, 7.25, 0, 2, 1.15, 2, stein, { skip: 'b' });
    F.box(0, 8.36, 0, 2.16, 0.14, 2.16, hell, { bottom: true });
    const oct = { seg: 8, facet: true, a0: Math.PI / 8 };
    F.cyl(0, 8.5, 0, 0.78, 0.76, 1.62, stein, oct);
    rundum(b, 8, 0.72, () => F.rect(0, 8.75, 0.014, 0.3, 1.06, schatten));
    F.cyl(0, 10.06, 0, 0.92, 0.92, 0.14, hell, { ...oct, bottom: true });
    F.lathe(0, 10.2, 0, [[0.8, 0], [0.74, 0.36], [0.52, 0.72], [0.2, 0.94], [0.1, 1]], hell, { seg: lod ? 8 : 12 });
    F.ball(0, 11.3, 0, 0.17, hell, { ws: 6, hs: 4 });
  });

  // Der große Säulenbau in der Mitte
  b.at(0, 0, zw + 3, 0, () => {
    const [w, u, o] = [11.7, 1.85, 7];
    F.box(0, y0, -1.5, w + 0.4, u - y0, 3, hell, { skip: 'bk' });
    F.rect(0, u, -2.98, w - 0.4, o - u, schatten);
    for (const x of [-3.15, 0, 3.15]) {
      F.rect(x, u, -2.96, 1.5, 2.75, hell);
      F.rect(x, u, -2.94, 1.16, 2.55, tief);
      if (lod) continue;
      F.box(x, u + 2.75, -2.88, 1.7, 0.14, 0.2, hell, { skip: 'k', bottom: true });
      F.rect(x, 5.1, -2.95, x ? 0.7 : 1.5, 1.2, blind);
    }
    if (!lod) for (const x of [-4.72, -1.57, 1.57, 4.72]) F.box(x, u, -2.9, 0.5, o - u, 0.16, stein, { skip: 'ktb' });
    for (let i = 0; i < 8; i++) saeule((i - 3.5) * 1.573, u, o, -0.45, 0.29);
    for (const s of [-1, 1]) saeule(s * 3.5 * 1.573, u, o, -2, 0.29);
    // Banner zwischen den äußeren Säulen, auf dem Gebälk die goldene Schrift, beides nur angedeutet
    for (const s of [-1, 1]) {
      F.box(s * 4.72, 3.5, -0.45, 0.74, o - 3.48, 0.04, rot, { bottom: true });
      if (!lod) for (const [x, l, y] of [[-0.14, 1.5, 4.1], [0.14, 1.5, 4.1]]) F.rect(s * 4.72 + x, y, -0.42, 0.13, l, FASSADE.weiss);
    }
    F.box(0, o, -1.5, w, 1, 3, stein, { skip: 'k', bottom: true });
    F.box(0, o + 0.3, -1.46, w + 0.1, 0.08, 3.02, hell, { skip: 'k', bottom: true });
    if (!lod) for (const [x, n] of [[-2.9, 7], [0.2, 8], [2.75, 3]]) for (let i = 0; i < n; i++) F.rect(x + (i - (n - 1) / 2) * 0.33, o + 0.48, 0.014, 0.17, 0.24, gold);
    if (!lod) for (let i = 0; i < 34; i++) F.box(((i + 0.5) / 34 - 0.5) * w, o + 0.82, 0.08, 0.18, 0.14, 0.16, hell, { skip: 'tk' });
    F.box(0, o + 0.96, -1.4, w + 0.6, 0.16, 3.4, hell, { bottom: true });
    F.extrude([[-w / 2, o + 1.12], [w / 2, o + 1.12], [0, o + 2.24]], -4, -0.02, stein, { caps: 'f', sides: false });
    b.dach(() => F.extrude([[-w / 2 - 0.3, o + 1.12], [-w / 2 + 0.75, o + 1.12], [0, o + 2.16], [w / 2 - 0.75, o + 1.12], [w / 2 + 0.3, o + 1.12], [0, o + 2.42]], -4.4, 0.3, hell));
  });

  // Die Kuppel: heller Tambour mit acht Bogenfenstern, darüber die Haube aus Bleischuppen und eine kleine Laterne
  b.at(0, 0, -10, 0, () => {
    const seg = lod ? 12 : 24;
    F.cyl(0, 7.28, 0, 2.62, 2.62, 1.3, stein, { seg });
    F.cyl(0, 8.5, 0, 2.45, 2.45, 2.7, hell, { seg });
    F.cyl(0, 11.1, 0, 2.68, 2.68, 0.2, hell, { seg, bottom: true });
    F.cyl(0, 11.3, 0, 2.5, 2.46, 0.16, blei[0], { seg });
    rundum(b, 8, 2.4, () => {
      F.extrude(arch(0, 0.84, 9.3, 1.6, lod ? 4 : 6), 0.02, 0.05, stein, { caps: 'f', sides: false });
      F.extrude(arch(0, 0.56, 9.42, 1.34, lod ? 4 : 6), 0.05, 0.07, schatten, { caps: 'f', sides: false });
    }, Math.PI / 8);
    // die Schuppen: Felder in zwei Grautönen, jede Reihe um eins versetzt
    const reihen = lod ? 3 : 7;
    const felder = lod ? 12 : 24;
    const punkt = i => { const a = (i / reihen) * 1.4; return [2.42 * Math.cos(a), 2.62 * Math.sin(a)]; };
    b.dach(() => {
      for (let i = 0; i < reihen; i++) for (let j = 0; j < felder; j++) {
        const a = (j / felder) * TAU;
        F.lathe(0, 11.42, 0, [punkt(i), punkt(i + 1)], blei[(i + j) % 2], { seg: 1, a0: a, a1: a + TAU / felder, top: false, crease: -1 });
      }
    });
    F.cyl(0, 13.96, 0, 0.56, 0.52, 0.18, hell, { seg: lod ? 6 : 10, bottom: true });
    F.cyl(0, 14.14, 0, 0.36, 0.34, 0.95, hell, { seg: lod ? 6 : 8, facet: true });
    if (!lod) rundum(b, 8, 0.33, () => F.rect(0, 14.3, 0.012, 0.13, 0.62, schatten), Math.PI / 8);
    F.cyl(0, 15.06, 0, 0.46, 0.46, 0.1, hell, { seg: lod ? 6 : 8, bottom: true });
    F.lathe(0, 15.16, 0, [[0.4, 0], [0.32, 0.2], [0.1, 0.38], [0.05, 0.7]], blei[0], { seg: 8 });
  });
}), LONDON.stein);

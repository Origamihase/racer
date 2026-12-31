// Der Lange Markt in Danzig, wie man ihn am Neptunbrunnen sieht: links das Rechtstädtische Rathaus, dahinter die Reihe der Bürgerhäuser
// mit dem Artushof in der Mitte.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { ganz, giebelwand, versetzt } from './ortsbild-giebel.js';
import { nischenwand } from './ortsbild-altstaedte.js';

const TAU = Math.PI * 2;
const ROT = mix(mix(BACKSTEINE.backstein[1], FASSADE.ziegelrot, 0.4), FASSADE.lehm, 0.42);
const HELLROT = mix(BACKSTEINE.backstein[0], FASSADE.lehm, 0.45);
const DANZIG = {
  rot: ROT, tief: mix(ROT, P.ink, 0.3), hellrot: HELLROT, feld: mix(FASSADE.sandstein, FASSADE.rosenstein, 0.5), stein: mix(FASSADE.sandstein, STEIN.bruch, 0.4),
  dunkel: mix(FASSADE.anthrazit, P.ink, 0.6), glas: mix(P.glassDark, P.ink, 0.5), kupfer: mix(LACK.tuerkis, P.ink, 0.42), patina: mix(DECKE.kupfer, LACK.tuerkis, 0.5), braun: mix(HOLZ.laerche, P.ink, 0.3), gold: P.gold,
  weiss: mix(FASSADE.nebel, FASSADE.weiss, 0.5), fuge: mix(FASSADE.schiefer, P.ink, 0.2), zier: mix(FASSADE.sandstein, FASSADE.weiss, 0.6), pflaster: mix(STEIN.granit, STEIN.kalk, 0.45), blau: mix(P.petrol, P.ink, 0.45), figur: mix(STEIN.bruch, FASSADE.muschel, 0.4),
  senf: mix(LACK.sonne, LACK.oliv, 0.48), wein: mix(LACK.weinrot, P.ink, 0.08), tuer: mix(LACK.weinrot, HOLZ.dunkel, 0.6), grau: mix(LACK.taube, FASSADE.nebel, 0.55), teal: mix(LACK.himmel, LACK.tuerkis, 0.35),
  kirsch: mix(LACK.geranie, LACK.weinrot, 0.65), ziegel: mix(DECKE.rot, LACK.geranie, 0.14), schwarz: mix(FASSADE.anthrazit, P.ink, 0.55), kreide: FASSADE.weiss, gruen: mix(LACK.tanne, P.ink, 0.12), dach: DECKE.hellrot,
};

export const langerMarktDanzig = klinker(bauwerk(46, 16.6, 42.7, b => {
  const { F, G, lod } = b;
  const { rot, tief, hellrot, feld, stein, dunkel, glas, kupfer, patina, braun, gold, weiss, fuge, zier, blau, figur, senf, wein, tuer, grau, teal, kirsch, ziegel, schwarz, kreide, gruen, dach, pflaster } = DANZIG;
  const T = 7; // Tiefe der Bürgerhäuser
  const zr = -9.4; // ihre Schauseiten, das Rathaus springt vor

  /** Sprossenfenster in einem Rahmen: nx mal ny Scheiben. */
  const fenster = (x, y, w, h, farbe, nx, ny, licht, rand = 0.09) => {
    if (lod) F.rect(x, y - rand, 0.05, w + 2 * rand, h + 2 * rand, farbe);
    else F.box(x, y - rand, 0.03, w + 2 * rand, h + 2 * rand, 0.06, farbe, { skip: 'k', bottom: true });
    G.rect(x, y, 0.072, w, h, glas, { licht });
    if (lod) return;
    for (let i = 1; i < nx; i++) F.rect(x - w / 2 + (i * w) / nx, y, 0.085, 0.045, h, farbe);
    for (let i = 1; i < ny; i++) F.rect(x, y + (i * h) / ny - 0.02, 0.09, w, 0.04, farbe);
  };
  /** Stehende Figur, h hoch, mit einem erhobenen Arm. */
  const statue = (x, y, z, h, farbe, arm = 1) => {
    if (lod) {
      F.frust(x, y, z, h * 0.32, h * 0.26, h * 0.16, h * 0.14, h * 0.98, farbe, { skip: 'b' });
      return;
    }
    F.frust(x, y, z, h * 0.3, h * 0.24, h * 0.22, h * 0.18, h * 0.55, farbe, { skip: 'b' });
    F.frust(x, y + h * 0.54, z, h * 0.24, h * 0.18, h * 0.34, h * 0.18, h * 0.28, farbe, { skip: 'b' });
    F.ball(x, y + h * 0.9, z, h * 0.09, farbe, { ws: 6, hs: 4 });
    F.rod([x + arm * h * 0.15, y + h * 0.76, z], [x + arm * h * 0.34, y + h * 0.98, z + h * 0.06], h * 0.045, farbe, { seg: 4, caps: true });
  };
  /** Geländer mit kurzen Säulen zwischen zwei Leisten, w breit. */
  const gelaender = (x, y, z, w, h, farbe, n) => {
    F.box(x, y + h * 0.84, z, w, h * 0.16, 0.22, farbe, { bottom: true });
    if (lod) {
      for (let i = 0; i <= n / 5; i++) F.rect(x + (i / Math.floor(n / 5) - 0.5) * (w - 0.24), y, z + 0.06, 0.24, h * 0.86, farbe, { beide: true });
      return;
    }
    F.box(x, y, z, w, h * 0.16, 0.2, farbe, { bottom: true });
    for (let i = 0; i < n; i++) F.box(x + ((i + 0.5) / n - 0.5) * w, y + h * 0.16, z, 0.1, h * 0.68, 0.1, farbe, { skip: 'tb' });
  };
  /** Blinder Spitzbogen: ein helles oder dunkles Feld in der Wand. */
  const blende = (x, y, w, h, farbe, spitz = true) => F.extrude(arch(x, w, y, h, lod ? 2 : 6, spitz), 0, 0.014, farbe, { caps: 'f', sides: false });
  /** Geschwungener Giebel mit Einfassung, rand: rechte Hälfte des Umrisses von unten nach oben. */
  const giebel = (rand, o) => {
    if (!lod) { giebelwand(b, rand, o); return; }
    F.extrude(ganz(rand), -o.dick, 0.015, o.stein);
    F.extrude(versetzt(ganz(rand), o.breit), 0.022, 0.028, o.wand, { caps: 'f', sides: false });
  };
  /** Satteldach hinter einem Giebel. */
  const satteldach = (w, y, h) => b.dach(() => F.extrude([[-w / 2, y], [w / 2, y], [0, y + h]], -T, -0.4, dach));
  /** Die Terrasse vor einem Haus, wie sie in Danzig vor fast jeder Tür liegt: Brüstung aus Stein, in der Mitte die Stufen. */
  const beischlag = (w, x, breit) => {
    const [h, t] = [0.72, 1.5];
    F.box(0, 0, t / 2, w - 0.03, h, t, stein, { skip: 'kb' });
    for (const s of [-1, 1]) {
      const [i, a] = [x + (s * breit) / 2, (s * w) / 2];
      if (s * (a - i) < 0.3) continue;
      F.box((i + a) / 2, h, t - 0.1, Math.abs(a - i) - 0.04, 0.66, 0.16, stein, { skip: 'b' });
      if (!lod) for (let q = Math.min(i, a) + 0.4; q < Math.max(i, a) - 0.2; q += 0.72) F.box(q, h + 0.16, t - 0.01, 0.44, 0.34, 0.03, figur, { skip: 'k', bottom: true });
    }
    for (let i = 0; i < 3; i++) F.box(x, 0, t + 0.42 - i * 0.14, breit - 0.1 - i * 0.05, (i + 1) * 0.18, 0.84 - i * 0.28, figur, { skip: 'kb' });
  };

  // ---------------------------------------------------------------- Das Rechtstädtische Rathaus
  const [xl, xo] = [-23, -10.7]; // von der Langgasse links bis zur Schauseite am Markt
  const [tw, xt] = [5, -17.9]; // Breite und Mitte des Turms
  const lang = 8.8; // Tiefe der Schauseite
  const traufe = 10.9;
  F.box((xl + xo) / 2, 0, -lang / 2, xo - xl, traufe, lang, rot, { skip: 'b' });
  F.box((xl + xo) / 2, traufe, -lang / 2, xo - xl + 0.16, 0.16, lang + 0.16, stein, { bottom: true });
  b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude([[-0.1, traufe + 0.16], [lang + 0.1, traufe + 0.16], [lang / 2, traufe + 3.7]], xl, xo - 0.7, dach)));
  // die Südseite an der Langgasse: rechts vom Turm drei Achsen, links davon zwei
  const kreuz = (x, y, w, h, licht) => fenster(x, y, w, h, stein, 2, h > 2 ? 3 : 2, licht, 0.08);
  for (const [i, x] of [-14.45, -13.15, -11.95, -21.95, -20.95].entries()) {
    if (i !== 3) kreuz(x, 1.4, 0.66, 1.3, b.brennt(x, 1));
    kreuz(x, 4.1, 0.7, 2.1, b.brennt(x, 4));
    kreuz(x, 7.7, 0.7, 2.2, b.brennt(x, 8));
  }
  if (!lod) for (const y of [3.4, 7]) for (const [x, w] of [[-13.1, 4.6], [-21.75, 2.5]]) F.box(x, y, 0.03, w, 0.12, 0.06, stein, { skip: 'k', bottom: true });
  // links hinten auf dem First ein schlanker grüner Dachreiter
  b.at(-21.7, 0, -lang / 2, 0, () => {
    F.box(0, 13, 0, 0.9, 2, 0.9, rot, { skip: 'b' });
    b.dach(() => loft(F, [[achteck(0.62), 15], [achteck(0.4), 15.6], [achteck(0.04), 19.2]], patina, { bottom: true }));
  });
  // Pflaster vor den Häusern
  F.box((xo + 23) / 2, 0, zr / 2, 23 - xo, 0.06, -zr, pflaster, { skip: 'bk' });

  // Die Schauseite zum Markt: vier Achsen, darüber die hohe Blendwand zwischen zwei Türmchen
  b.at(xo, 0, -lang / 2, Math.PI / 2, () => {
    const achsen = [-2.55, -0.85, 0.85, 2.55]; // zwischen den Ecktürmchen (weiter außen schnitten sie die äußeren Fenster an)
    const [y0, y1] = [10.85, 16.2];
    F.box(0, traufe, -0.42, lang, y1 - traufe, 0.5, rot, { skip: 'b' });
    F.box(0, y0 - 0.2, 0.05, lang, 0.2, 0.1, stein, { skip: 'k', bottom: true });
    for (const [i, x] of achsen.entries()) {
      kreuz(x, 1.4, 1, 1.5, b.brennt(i, 1));
      kreuz(x, 4.1, 1.05, 2.3, b.brennt(i, 4));
      kreuz(x, 7.6, 1.05, 2.5, b.brennt(i, 8));
      F.extrude(arch(x, 1.24, y0, 4.75, lod ? 4 : 10, true), -0.165, -0.15, tief, { caps: 'f', sides: false });
      b.at(0, 0, -0.14, 0, () => {
        for (const y of [12.3, 13.7]) {
          F.box(x, y - 0.06, 0.02, 0.86, 0.66, 0.04, stein, { skip: 'k', bottom: true });
          G.rect(x, y, 0.045, 0.72, 0.54, glas, { licht: b.brennt(i, y) });
          if (!lod) F.rect(x, y, 0.055, 0.05, 0.54, stein);
        }
        if (!lod) F.disc(x, 14.85, 0.02, 0.17, feld, { seg: 10 });
      });
    }
    b.at(0, 0, 0.02, 0, () => nischenwand(b, 7.3, y0, y1, achsen, 1.24, 4.75, 0.17, rot, true));
    if (!lod) for (const x of [-1.7, 0, 1.7]) {
      for (const [y, h] of [[11.1, 1.35], [12.75, 1.1], [14, 0.8]]) b.at(0, 0, 0.022, 0, () => blende(x, y, 0.28, h, tief));
      F.disc(x, 15.32, 0.036, 0.3, feld, { seg: 12 });
    }
    // Brüstung aus durchbrochenem Stein mit vier kleinen Figuren
    F.box(0, y1, -0.2, 7.5, 0.14, 0.75, stein, { bottom: true });
    gelaender(0, y1 + 0.14, -0.05, 7.3, 0.62, stein, 22);
    if (!lod) for (const x of [-1.9, 0, 1.9]) { F.box(x, y1 + 0.14, -0.05, 0.3, 0.66, 0.3, stein, { skip: 'b' }); F.frust(x, y1 + 0.8, -0.05, 0.34, 0.26, 0.2, 0.16, 0.42, figur, { skip: 'b' }); F.ball(x, y1 + 1.3, -0.05, 0.13, figur, { ws: 6, hs: 4 }); }
    // die achteckigen Ecktürmchen, das linke ruht auf einem Kragstein, das rechte steht am Boden
    for (const s of [-1, 1]) b.at(s * (lang / 2 - 0.42), 0, -0.2, 0, () => {
      const r = 0.82;
      const fuss = s < 0 ? 8.6 : 0;
      if (fuss) loft(F, [[achteck(0.5), 7.6], [achteck(0.66), 8], [achteck(0.7), 8.2], [achteck(0.9), 8.45], [achteck(0.9), 8.6]], stein, { bottom: true });
      loft(F, [[achteck(r), fuss], [achteck(r), 17.1]], rot, { top: false });
      loft(F, [[achteck(r + 0.04), 16.95], [achteck(r + 0.2), 17.15], [achteck(r + 0.2), 17.35]], dunkel, { bottom: true });
      if (!lod) for (const a of [0, s < 0 ? -1 : 1]) b.at(0, 0, 0, (a * TAU) / 8, () => { for (const y of [10.4, 12, 13.6, 15.2]) F.rect(0, y, r * FLACH + 0.012, 0.22, 0.5, dunkel); });
      rundum(b, 8, r * 0.98, i => { if (!lod || i % 2) F.box(0, 17.35, 0, 0.13, 1.25, 0.13, kupfer, { skip: 'tb' }); }, TAU / 16);
      if (!lod) rundum(b, 8, r * FLACH, () => F.box(0, 17.35, 0, 0.62, 0.28, 0.06, kupfer, { skip: 'b' }));
      b.dach(() => loft(F, [[achteck(0.98), 18.5], [achteck(1.06), 18.66], [achteck(0.62), 19.1], [achteck(0.36), 19.3], [achteck(0.42), 19.5], [achteck(0.12), 20.3]], patina, { bottom: true }));
      F.rod([0, 20.2, 0], [0, 22, 0], 0.05, kupfer, { seg: 4, caps: true });
      if (!lod) F.box(0.2, 21.5, 0, 0.36, 0.22, 0.03, kupfer, { bottom: true });
    });
    // die Sonnenuhr an der Ecke
    if (!lod) b.at(-lang / 2, 0, 0, -Math.PI / 2, () => { F.box(-0.5, 9, 0.38, 1.1, 1.3, 0.1, stein, { bottom: true }); F.rect(-0.5, 9.1, 0.44, 0.92, 1.02, dunkel); for (let i = -2; i <= 2; i++) b.xf([-0.5, 9.95, 0.45], [0, 0, i * 0.42], 1, () => F.rect(0, -0.66, 0, 0.03, 0.62, gold)); });
  });

  // Der Turm: unten viele zugemauerte Fenster, darüber die Blenden, die Uhr und der Helm aus Kupfer
  const yk = 26; // Kranz unter dem Helm
  b.at(xt, 0, 0.12, 0, () => {
    F.box(0, 0, -tw / 2, tw, yk - 0.8, tw, rot, { skip: 'tb' });
    const uhr = () => b.at(0, 0, 0, 0, () => {
      const seg = lod ? 12 : 28;
      F.disc(0, 23.3, 0.1, 1.78, patina, { seg });
      F.disc(0, 23.3, 0.12, 1.58, schwarz, { seg });
      F.disc(0, 23.3, 0.135, 1.02, patina, { seg });
      if (!lod) {
        for (let i = 0; i < 12; i++) b.xf([0, 23.3, 0.15], [0, 0, (i * TAU) / 12], 1, () => { F.rect(0, 1.14, 0, 0.17, 0.34, gold); F.rect(0, 0.42, 0, 0.06, 0.46, gold); });
        for (let i = 0; i < 12; i++) b.xf([0, 23.3, 0.15], [0, 0, ((i + 0.5) * TAU) / 12], 1, () => F.rect(0, 0.3, 0, 0.05, 0.36, gold));
      }
      F.disc(0, 23.3, 0.155, 0.3, gold, { seg: 8 });
      for (const [a, l, w] of [[-1.72, 1.2, 0.13], [-1.38, 0.86, 0.17]]) b.xf([0, 23.3, 0.17], [0, 0, a], 1, () => F.rect(0, 0, 0, w, l, gold));
    });
    b.sides(tw, tw, (_, seite) => {
      if (lod && seite === 'k') return;
      // oben stehen an den Ecken Pfeiler auf weißen Steinen
      for (const s of [-1, 1]) {
        F.box(s * (tw / 2 - 0.36), 16.9, 0.1, 0.9, 8.4, 0.2, rot, { skip: 'kb' });
        F.box(s * (tw / 2 - 0.36), 16.5, 0.1, 0.96, 0.42, 0.24, zier, { skip: 'k', bottom: true });
        if (!lod) for (const y of [18.2, 20.6]) b.at(0, 0, 0.202, 0, () => blende(s * (tw / 2 - 0.36), y, 0.26, 1.1, feld));
      }
      for (const [i, x] of [-1.12, 0, 1.12].entries()) {
        const auf = seite === 'f' ? i !== 1 : i === 1;
        blende(x, 17, 0.86, 1.5, i === 1 ? (lod ? feld : tief) : feld);
        if (!lod && i === 1) F.rect(x, 17.2, 0.025, 0.36, 0.7, dunkel);
        blende(x, 18.95, 0.86, 2.5, auf ? tief : feld);
        if (auf) F.rect(x, 19.15, 0.026, 0.4, 1.7, dunkel);
        if (!lod && i !== 1) F.rect(x, 21.3, 0.02, 0.36, 0.5, dunkel);
      }
      if (!lod) for (const y of [16.75, 18.72, 21.62]) F.box(0, y, 0.03, 3.3, 0.1, 0.06, rot, { skip: 'k', bottom: true });
      uhr();
      if (seite !== 'f') return;
      // die Südseite: vier Reihen kleiner Blenden, dazwischen dunkle Luken
      for (const [j, y, h, spitz] of [[0, 14.9, 0.9, false], [1, 12.5, 1.1, false], [2, 8.5, 1.5, true], [3, 6.5, 0.95, false]]) for (const [i, x] of [-1.62, -0.54, 0.54, 1.62].entries()) {
        blende(x, y, j === 2 ? 0.72 : 0.56, h, feld, spitz);
        if (!lod && (j === 1 || j === 0) && (i === 1 || i === 2)) F.rect(x, y, 0.022, 0.42, h * 0.42, dunkel);
        if (j === 2 && i === 1) F.rect(x, y + 0.3, 0.022, 0.5, 0.75, dunkel);
      }
      if (!lod) for (const y of [14.05, 11.1]) for (const x of [-0.6, 0.6]) F.rect(x, y, 0.016, 0.44, 0.42, dunkel);
      // das Portal mit dem Stadtwappen über der doppelten Treppe
      b.at(-0.9, 0, 0, 0, () => {
        const yp = 1.9; // Podest
        F.box(0, yp, 0.09, 1.9, 2.75, 0.18, zier, { skip: 'k', bottom: true });
        F.extrude(arch(0, 0.92, yp, 1.5, lod ? 4 : 8), 0.18, 0.194, dunkel, { caps: 'f', sides: false });
        for (const s of [-1, 1]) F.cyl(s * 0.76, yp, 0.3, 0.12, 0.1, 2.3, zier, { seg: lod ? 5 : 8 });
        F.box(0, yp + 2.3, 0.26, 1.96, 0.24, 0.5, zier, { skip: 'k', bottom: true });
        F.extrude(arch(0, 1.9, yp + 2.54, 0.5, lod ? 4 : 8), 0.02, 0.44, zier, { caps: 'f' });
        if (!lod) {
          F.box(0, yp + 1.66, 0.24, 0.36, 0.5, 0.1, stein, { skip: 'k', bottom: true });
          for (const s of [-1, 1]) F.ball(s * 0.36, yp + 1.85, 0.26, 0.17, stein, { ws: 6, hs: 4 });
        }
        F.box(0, 0, 0.62, 2, yp, 1.24, stein, { skip: 'kb' });
        F.rect(0, 0.1, 1.252, 0.72, 1.3, tuer);
        gelaender(0, yp, 1.14, 2, 0.6, stein, 9);
        for (const s of [-1, 1]) {
          for (let i = 0; i < 5; i++) F.box(s * (1.15 + i * 0.3), 0, 0.68, 0.3, yp - (i + 1) * 0.31, 1 - i * 0.01, stein, { skip: 'kb' });
          b.xf([s * 1.78, 1.62, 1.14], [0, 0, -s * 0.8], 1, () => F.box(0, -0.06, 0, 2.1, 0.12, 0.16, stein, { bottom: true }));
          if (!lod) for (let i = 0; i < 5; i++) F.box(s * (1.15 + i * 0.3), yp - (i + 1) * 0.31, 1.14, 0.1, 0.62, 0.1, stein, { skip: 'b' });
        }
      });
    });
    // der Kranz: ein Geländer aus Stein, an jeder Ecke ein kleiner Turm
    F.box(0, yk - 0.8, -tw / 2, tw + 0.5, 0.3, tw + 0.5, stein, { bottom: true });
    F.box(0, yk - 0.5, -tw / 2, tw + 0.3, 0.2, tw + 0.3, stein, { bottom: true });
    b.at(0, 0, -tw / 2, 0, () => {
      const g = tw / 2 + 0.02;
      for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * TAU) / 4, () => gelaender(0, yk - 0.3, g, 2 * g - 1.1, 0.8, stein, 10));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at(sx * (g - 0.28), 0, sz * (g - 0.28), 0, () => {
        F.box(0, yk - 0.3, 0, 0.78, 1.15, 0.78, rot, { skip: 'b' });
        if (!lod) loft(F, [[achteck(0.52), yk + 0.85], [achteck(0.52), yk + 1]], kupfer);
        F.cyl(0, yk + 1, 0, 0.2, 0.2, 1.1, kupfer, { seg: 5 });
        if (!lod) rundum(b, 6, 0.36, () => F.box(0, yk + 1, 0, 0.09, 1.1, 0.09, kupfer, { skip: 'tb' }));
        if (lod) {
          F.cyl(0, yk + 2.05, 0, 0.5, 0.3, 0.3, kupfer, { seg: 5, bottom: true });
          F.cyl(0, yk + 2.35, 0, 0.32, 0.03, 2.4, gold, { seg: 5 });
          return;
        }
        F.lathe(0, yk + 2.05, 0, [[0.5, 0], [0.46, 0.22], [0.24, 0.34], [0.32, 0.42], [0.12, 0.95], [0.05, 1.6]], [kupfer, gold, gold, gold, gold], { seg: 8, bottom: true });
        F.rod([0, yk + 3.6, 0], [0, yk + 5, 0], 0.035, schwarz, { seg: 4, caps: true });
        F.ball(0, yk + 4.1, 0, 0.14, gold, { ws: 6, hs: 4 });
        F.box(0.24, yk + 4.6, 0, 0.42, 0.24, 0.03, gold, { bottom: true });
      });
      // der Helm: zwei Geschosse mit Fenstern, die Galerie, das offene Glockengeschoss, die Laterne und zuoberst der goldene König
      const stufe = (r0, r1, y, h, farbe) => b.dach(() => loft(F, [[achteck(r0), y], [achteck(r1), y + h]], farbe, { top: false }));
      const rand = (r, y, h, farbe) => loft(F, [[achteck(r), y], [achteck(r), y + h]], farbe, { bottom: true });
      stufe(1.74, 1.7, yk - 0.3, 3.1, kupfer);
      if (!lod) rand(1.86, yk + 2.7, 0.16, braun);
      stufe(1.56, 1.42, yk + 2.86, 1.9, kupfer);
      stufe(1.42, 1.24, yk + 4.76, 1, kupfer);
      for (const [r, y, h] of [[1.72, yk + 0.2, 2.2], [1.5, yk + 3, 1.5]]) rundum(b, 8, r * FLACH, i => {
        if (lod && i % 2) return;
        for (const s of lod ? [0] : [-1, 1]) F.rect(s * r * 0.17, y, 0.03, lod ? r * 0.5 : r * 0.27, h, patina);
      });
      if (!lod) for (const [r, y, h] of [[1.86, yk - 0.2, 3.3], [1.62, yk + 2.86, 2.3]]) rundum(b, 8, r, () => { F.box(0, y, 0.02, 0.2, h, 0.3, kupfer, { skip: 'b' }); F.ball(0, y + h + 0.1, 0.04, 0.11, patina, { ws: 5, hs: 3 }); }, TAU / 16);
      b.dach(() => loft(F, [[achteck(1.24), yk + 5.6], [achteck(1.72), yk + 6.1], [achteck(1.72), yk + 6.24]], kupfer, { bottom: true }));
      rundum(b, 8, 1.62 * FLACH, i => { if (lod) F.rect(0, yk + 6.24, 0, 1.3, 0.56, patina); else gelaender(0, yk + 6.24, 0, 1.2, 0.56, patina, 4); });
      const yg = yk + 6.24;
      rundum(b, 8, 1.2, i => { if (!lod || i % 2) F.box(0, yg, 0, 0.26, 2.5, 0.24, kupfer, { skip: 'tb' }); }, TAU / 16);
      F.cyl(0, yg, 0, 0.12, 0.12, 2.5, dunkel, { seg: 4 });
      if (!lod) {
        for (const y of [1.1, 1.75]) F.cyl(0, yg + y, 0, 1.02, 1.02, 0.07, kupfer, { seg: 8, bottom: true });
        rundum(b, 8, 0.78, i => F.lathe(0, yg + (i % 2 ? 0.65 : 1.31), 0, [[0.24, 0], [0.16, 0.14], [0.13, 0.36], [0.05, 0.46]], braun, { seg: 6, bottom: true }));
      }
      b.dach(() => loft(F, [[achteck(1.3), yg + 2.4], [achteck(1.6), yg + 2.8], [achteck(1.6), yg + 3]], kupfer, { bottom: true }));
      loft(F, [[achteck(1.74), yg + 2.98], [achteck(1.7), yg + 3.22]], gold, { bottom: true });
      loft(F, [[achteck(1.68), yg + 3.2], [achteck(1.5), yg + 3.6], [achteck(0.96), yg + 4], [achteck(0.84), yg + 4.35]], braun);
      const yo = yg + 4.35;
      rundum(b, 8, 0.62, i => { if (!lod || i % 2) F.box(0, yo, 0, 0.16, 1.7, 0.16, braun, { skip: 'tb' }); }, TAU / 16);
      F.cyl(0, yo, 0, 0.1, 0.1, 1.7, braun, { seg: 4 });
      if (!lod) rundum(b, 4, 0.88, () => { F.box(0, yo, 0, 0.16, 0.6, 0.16, braun, { skip: 'b' }); F.ball(0, yo + 0.68, 0, 0.09, patina, { ws: 5, hs: 3 }); });
      loft(F, [[achteck(0.7), yo + 1.6], [achteck(0.88), yo + 1.8], [achteck(0.88), yo + 1.98]], gold, { bottom: true });
      F.lathe(0, yo + 1.98, 0, [[0.8, 0], [0.44, 0.24], [0.3, 0.5], [0.5, 0.7]], braun, { seg: lod ? 6 : 8 });
      F.lathe(0, yo + 2.68, 0, [[0.36, 0], [0.62, 0.16], [0.5, 0.5], [0.24, 1.1], [0.13, 1.7], [0.22, 1.86], [0.1, 2]], gold, { seg: lod ? 6 : 8 });
      F.ball(0, yo + 4.85, 0, 0.24, gold, { ws: 8, hs: 5 });
    });
  });
  b.at(xt, 0, 0.12 - tw / 2, 0, () => statue(0, yk + 15.6 - 0.02, 0, 1.1, gold));

  // ---------------------------------------------------------------- Die Bürgerhäuser, von links nach rechts
  // das senfgelbe Haus mit dem geschweiften Giebel
  b.at(-8.45, 0, zr, 0, () => {
    const w = 4.1;
    F.box(0, 0, -T / 2, w - 0.03, 9.4, T, senf, { skip: 'b' });
    F.box(0, 9.3, 0.06, w + 0.12, 0.16, 0.16, zier, { skip: 'k', bottom: true });
    satteldach(w, 9.4, 2.6);
    b.at(0, 0, 0.01, 0, () => giebel([[2.05, 9.4], [2, 9.75], [1.7, 10.05], [1.62, 10.75], [1.37, 11.15], [1.06, 11.3], [1.04, 11.85], [0.74, 12.12], [0.66, 12.36], [0.34, 12.64], [0, 12.72]], { dick: 0.4, breit: 0.16, vor: 0.06, wand: senf, stein: figur }));
    for (const [y, h, q] of [[1.05, 0.9, 2], [2.55, 1.5, 3], [4.95, 1.3, 3], [7.15, 1.25, 3]]) for (const x of [-0.92, 0.92]) {
      fenster(x, y, 0.96, h, kreide, 3, q, b.brennt(x, y));
      if (!lod && h > 1) b.at(x, 0, 0, 0, () => F.extrude(bogenleiste(1.2, y + h + 0.1, 0.34), 0, 0.03, mix(senf, P.ink, 0.25), { caps: 'f', sides: false }));
    }
    for (const x of [-0.44, 0.44]) fenster(x, 9.85, 0.44, 0.95, kreide, 2, 3, b.brennt(x, 10), 0.07);
    F.disc(0, 11.6, 0.03, 0.26, zier, { seg: lod ? 6 : 12 });
    F.disc(0, 11.6, 0.045, 0.17, glas, { seg: lod ? 6 : 12 });
    // Kratzputz an der linken Kante: eine Sonne, ein Kopf, ein Stern
    if (!lod) for (const y of [6.9, 7.8, 8.7]) { F.rect(-1.75, y - 0.32, 0.012, 0.44, 0.64, zier); F.disc(-1.75, y, 0.024, 0.17, mix(senf, P.ink, 0.3), { seg: 8 }); }
    statue(0, 12.7, -0.2, 1.05, dunkel);
  });
  // das schmale weinrote Haus mit dem dunklen Portal
  b.at(-4.75, 0, zr, 0, () => {
    const w = 3.3;
    F.box(0, 0, -T / 2, w - 0.03, 9.3, T, wein, { skip: 'b' });
    satteldach(w, 9.3, 2.2);
    b.at(0, 0, 0.012, 0, () => giebel([[1.65, 9.3], [1.44, 9.5], [1.14, 9.95], [0.92, 10.6], [0.82, 11.3], [0.8, 11.9], [0, 11.9]], { dick: 0.4, breit: 0.14, vor: 0.06, wand: wein, stein: zier }));
    F.box(0, 11.86, -0.12, 2, 0.18, 0.66, dunkel, { bottom: true });
    F.extrude(arch(0, 1.7, 12.04, 0.5, lod ? 4 : 8), -0.4, 0.14, dunkel);
    statue(0, 12.5, -0.15, 1.05, dunkel);
    for (const s of [-1, 1]) {
      F.box(s * 1.56, 0.7, 0.03, 0.18, 8.6, 0.06, zier, { skip: 'k' });
      statue(s * 1.5, 9.4, 0, 0.75, dunkel, s);
    }
    for (const [y, h] of [[4.3, 0.14], [9.2, 0.18]]) F.box(0, y, 0.07, w, h, 0.14, zier, { skip: 'k', bottom: true });
    for (const [y, h] of [[4.6, 1.45], [7.05, 1.3]]) for (const x of [-0.78, 0.78]) fenster(x, y, 0.72, h, zier, 1, 1, b.brennt(x, y), 0.13);
    if (!lod) for (const [y, h] of [[4.6, 1.45], [7.05, 1.3]]) for (const x of [-0.78, 0.78]) { F.rect(x, y, 0.08, 0.06, h, gruen); F.rect(x, y + h * 0.6, 0.082, 0.72, 0.06, gruen); }
    if (!lod) for (const x of [-0.78, 0.78]) { b.at(x, 0, 0, 0, () => F.extrude(bogenleiste(1.3, 6.3, 0.26, 0.16), 0, 0.03, zier, { caps: 'f', sides: false })); F.disc(x, 6.32, 0.04, 0.16, figur, { seg: 8 }); }
    fenster(0, 10, 0.62, 1, zier, 2, 2, b.brennt(0, 10), 0.1);
    F.disc(0, 11.45, 0.03, 0.27, zier, { seg: lod ? 6 : 12 });
    F.disc(0, 11.45, 0.045, 0.17, wein, { seg: lod ? 6 : 12 });
    // Portal zwischen zwei Säulen, darauf spitze Pyramiden, links und rechts ein grünes Fenster
    for (const x of [-1.18, 1.18]) fenster(x, 1.3, 0.4, 2, gruen, 2, 4, b.brennt(x, 1), 0.07);
    F.box(0, 0.72, 0.1, 1.5, 2.6, 0.2, dunkel, { skip: 'kb' });
    F.extrude(arch(0, 0.86, 0.72, 2, lod ? 4 : 8), 0.2, 0.214, tuer, { caps: 'f', sides: false });
    F.box(0, 3.3, 0.18, 1.8, 0.2, 0.4, dunkel, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.frust(s * 0.74, 3.5, 0.2, 0.2, 0.2, 0.05, 0.05, 1, dunkel, { skip: 'b' });
    beischlag(w, 0, 1.3);
  });

  // der Artushof: drei hohe Spitzbogenfenster in weißem Putz mit dunklen Fugen, darüber das Geschoss mit den Figuren
  b.at(1.7, 0, zr, 0, () => {
    const w = 9.6;
    const [yf, hf, y1] = [1.8, 6.1, 9.5]; // Fuß und Höhe der Fenster, Oberkante der Wand
    const bogen = [-2.98, 0, 2.98];
    F.box(0, 0, -0.6 - (T - 0.6) / 2, w, y1, T - 0.6, weiss, { skip: 'b' });
    F.box(0, 0, -0.3, w, yf, 0.6, weiss, { skip: 'kb' });
    nischenwand(b, w, yf, y1, bogen, 2.36, hf + 0.5, 0.6, weiss, true);
    for (const [i, x] of bogen.entries()) {
      // die Laibung läuft schräg auf das Fenster zu
      const n = lod ? 4 : 10;
      const aussen = arch(x, 2.36, yf, hf + 0.5, n, true);
      const innen = arch(x, 1.72, yf, hf, n, true);
      const grund = mix(weiss, fuge, 0.18);
      for (let k = 1; k < aussen.length; k++) {
        const [p, q, r, s] = [aussen[k], aussen[(k + 1) % aussen.length], innen[(k + 1) % aussen.length], innen[k]];
        F.tri([...p, -0.01], [...q, -0.01], [...r, -0.5], grund);
        F.tri([...p, -0.01], [...r, -0.5], [...s, -0.5], grund);
        if (!lod && k > 1 && k < aussen.length - 1) F.rod([...p, 0.005], [...s, -0.49], 0.018, fuge, { seg: 3 });
      }
      G.extrude(innen, -0.52, -0.5, glas, { caps: 'f', sides: false, licht: b.brennt(i, 3) });
      if (!lod) {
        F.extrude([...innen.slice(1), innen[0], ...arch(x, 1.56, yf + 0.08, hf - 0.16, n, true).slice(0, 1), ...arch(x, 1.56, yf + 0.08, hf - 0.16, n, true).slice(1).reverse()], -0.5, -0.46, blau, { caps: 'f', sides: false });
        for (const q of [-0.43, 0, 0.43]) F.rect(x + q, yf, -0.45, 0.055, hf - (q ? 0.62 : 0.1), blau);
        for (let q = 1; q < 6; q++) F.rect(x, yf + q * 0.94, -0.445, 1.7 - (q > 4 ? 0.36 : 0), 0.05, blau);
      }
      // das vergoldete Wappen über dem Bogen
      F.box(x, 8.62, 0.04, 0.26, 0.52, 0.08, zier, { skip: 'k', bottom: true });
      if (!lod) F.rect(x, 8.68, 0.09, 0.15, 0.36, gold);
      // die Fugen laufen um den Bogen herum wie Strahlen
      if (!lod) for (const [px, py] of aussen.slice(2)) {
        const a = Math.atan2(px - x, py - 6.2);
        const weit = Math.min((1.46 - Math.abs(px - x)) / Math.max(0.01, Math.abs(Math.sin(a))), (y1 - 0.12 - py) / Math.max(0.2, Math.cos(a)), 1.1);
        if (Math.abs(a) > 0.05 && weit > 0.12) b.xf([px, py, 0.012], [0, 0, -a], 1, () => F.rect(0, 0.02, 0, 0.035, weit - 0.02, fuge));
      }
    }
    if (!lod) for (let i = 0; i < 17; i++) {
      const y = 0.6 + i * 0.52;
      const oben = y > 7.1;
      for (const [x, l] of oben ? [[-4.64, 0.28], [4.64, 0.28]] : [[-4.48, 0.6], [-1.49, 0.6], [1.49, 0.6], [4.48, 0.6]]) if (y > 3.9 || Math.abs(x) > 2 || y < 0.1) F.rect(x, y, 0.013, l, 0.035, fuge);
    }
    // vier Figuren auf Konsolen
    for (const [i, x] of [-4.48, -1.49, 1.49, 4.48].entries()) {
      F.frust(x, 6.3, 0.16, 0.16, 0.1, 0.4, 0.34, 0.5, zier, { bottom: true });
      statue(x, 6.8, 0.22, 1.3, figur, i % 3 ? 1 : -1);
    }
    // das Portal mit Medaillons, dahinter die geschnitzte Tür, davor die Stufen
    F.box(0, 0.75, 0.16, 3.1, 2.75, 0.32, zier, { skip: 'kb' });
    F.extrude(arch(0, 1.56, 0.75, 2.2, lod ? 4 : 10), 0.32, 0.334, tuer, { caps: 'f', sides: false });
    F.box(0, 3.5, 0.26, 3.4, 0.26, 0.56, zier, { skip: 'k', bottom: true });
    if (!lod) {
      b.at(0, 0, 0, 0, () => F.extrude(arch(0, 1.56, 0.75, 2.2, 10).slice(1).concat([[-0.95, 0.75]], arch(0, 1.9, 0.75, 2.36, 10).slice(2).reverse(), [[0.95, 0.75]]), 0.32, 0.4, stein, { caps: 'f' }));
      for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) b.xf([i * 0.24, 1.55, 0.345], [0, 0, (s * Math.PI) / 4], 1, () => F.rect(0, -0.5, 0, 0.03, 1, braun));
      for (const s of [-1, 1]) {
        F.disc(s * 1.25, 2.95, 0.335, 0.2, ziegel, { seg: 10 });
        F.disc(s * 1.25, 2.95, 0.35, 0.11, figur, { seg: 8 });
        F.extrude(arch(s * 1.25, 0.36, 1.4, 1, 6), 0.32, 0.334, figur, { caps: 'f', sides: false });
      }
      for (const [x, c] of [[-0.42, ziegel], [0, zier], [0.42, ziegel]]) F.box(x, 3.1, 0.36, 0.2, 0.36, 0.08, c, { skip: 'k', bottom: true });
    }
    for (let i = 0; i < 4; i++) F.box(0, 0, 0.95 - i * 0.17, 3.5 - i * 0.05, (i + 1) * 0.187, 1.9 - i * 0.34, i % 2 ? stein : figur, { skip: 'kb' });
    // durchbrochene Brüstung mit runden Steinen, darüber das obere Geschoss
    F.box(0, y1, -0.1, w + 0.16, 0.16, 0.5, zier, { bottom: true });
    F.box(0, y1 + 0.16, -0.22, w, 0.56, 0.34, zier, { skip: 'b' });
    F.box(0, y1 + 0.72, -0.12, w + 0.16, 0.12, 0.56, zier, { bottom: true });
    for (const x of [-4.05, -2.45, -0.62, 0.62, 2.45, 4.05]) {
      if (!lod) F.rect(x, y1 + 0.2, -0.035, 0.86, 0.46, dunkel);
      if (!lod) F.disc(x, y1 + 0.43, -0.02, 0.13, patina, { seg: 8 });
      else F.rect(x, y1 + 0.28, -0.04, 0.6, 0.3, fuge);
      if (!lod) for (const s of [-1, 1]) for (const q of [-1, 1]) b.xf([x + s * 0.27, y1 + 0.43, -0.025], [0, 0, q * 0.7], 1, () => F.rect(0, -0.24, 0, 0.07, 0.48, zier));
    }
    if (!lod) for (const x of [-1.55, 1.55]) F.disc(x, y1 + 0.43, -0.03, 0.19, gold, { seg: 10 });
    const [ya, ha, wa] = [y1 + 0.84, 2.5, 6.5];
    F.box(0, ya, -0.35 - (T - 0.7) / 2, wa, ha, T - 0.7, zier, { skip: 'b' });
    b.at(0, 0, -0.35, 0, () => {
      for (const [i, x] of [-2.55, -0.74, 0.74, 2.55].entries()) fenster(x, ya + 0.05, 0.94, 2.1, blau, 3, 6, b.brennt(i, 11), 0.05);
      for (const x of [-3.12, -1.98, -1.32, 0, 1.32, 1.98, 3.12]) {
        if (lod) F.rect(x, ya, 0.1, 0.24, ha - 0.1, zier);
        else F.box(x, ya, 0.08, 0.24, ha - 0.1, 0.16, zier, { skip: 'k' });
        if (!lod) F.box(x, ya + ha - 0.42, 0.12, 0.32, 0.26, 0.24, zier, { skip: 'k', bottom: true });
      }
      for (const x of [-1.65, 1.65]) {
        F.extrude(arch(x, 0.44, ya + 0.3, 1.75, lod ? 3 : 6), 0, 0.02, mix(zier, P.ink, 0.35), { caps: 'f', sides: false });
        statue(x, ya + 0.35, 0.14, 1.3, zier, -1);
      }
      F.box(0, ya + ha - 0.1, 0.1, wa + 0.3, 0.3, 0.6, zier, { bottom: true });
      gelaender(0, ya + ha + 0.2, 0.12, wa - 0.1, 0.8, zier, 26);
      if (!lod) for (const x of [-3.12, -1.65, 0, 1.65, 3.12]) F.box(x, ya + ha + 0.2, 0.12, 0.36, 0.84, 0.26, zier, { skip: 'b' });
    });
    // seitlich Voluten und Obelisken mit goldenen Kugeln
    for (const s of [-1, 1]) {
      F.extrude([[3.25, ya], [4.25, ya], [4.2, ya + 0.6], [3.95, ya + 0.75], [3.75, ya + 1.1], [3.6, ya + 1.7], [3.25, ya + 1.9]].map(([x, y]) => [s * x, y]), -0.7, -0.38, zier);
      if (!lod) for (const [x, y, r] of [[3.88, 0.42, 0.24], [3.5, 1.3, 0.2]]) F.disc(s * x, ya + y, -0.36, r, mix(zier, STEIN.bruch, 0.5), { seg: 10 });
      F.box(s * 4.5, ya, -0.3, 0.42, 0.42, 0.42, zier, { skip: 'b' });
      F.frust(s * 4.5, ya + 0.42, -0.3, 0.32, 0.32, 0.08, 0.08, 2.5, zier, { skip: 'b' });
      F.ball(s * 4.5, ya + 3, -0.3, 0.12, gold, { ws: 6, hs: 4 });
      // die schlanken Schornsteine dahinter
      F.box(s * 3.42, ya + 1, -1.9, 0.56, 4.1, 0.56, weiss, { skip: 'b' });
      F.box(s * 3.42, ya + 4.9, -1.9, 0.74, 0.16, 0.74, zier, { bottom: true });
      F.box(s * 3.42, ya + 5.06, -1.9, 0.4, 0.6, 0.4, zier, { skip: 'b' });
      F.box(s * 3.42, ya + 5.6, -1.9, 0.54, 0.12, 0.54, zier, { bottom: true });
      F.ball(s * 3.42, ya + 5.86, -1.9, 0.16, zier, { ws: 6, hs: 4 });
    }
    // rotes Walmdach, darauf Fortuna und die Fahne der Stadt
    const yd = ya + ha;
    b.dach(() => F.frust(0, yd, -3.6, wa - 0.3, 5.6, 0.9, 0.9, 2.5, dach, { skip: 'b' }));
    F.box(0, yd + 2.45, -3.6, 0.7, 0.5, 0.7, patina, { skip: 'b' });
    statue(0, yd + 2.95, -3.6, 1.3, patina);
    F.rod([1.25, yd, -0.9], [1.25, yd + 4.8, -0.9], 0.035, dunkel, { seg: 4, caps: true });
    F.box(0.74, yd + 4, -0.9, 0.98, 0.66, 0.03, LACK.geranie, { bottom: true });
  });

  // das Neue Schöffenhaus: Pfeiler aus Backstein, rote Gitterfenster, grauer Giebel mit goldener Kartusche
  b.at(9.85, 0, zr, 0, () => {
    const w = 6.7;
    const y1 = 11.3;
    F.box(0, 0, -T / 2, w - 0.03, y1, T, teal, { skip: 'b' });
    for (const [x, q] of [[-2.86, 0.98], [-1.02, 0.66], [1.02, 0.66], [2.86, 0.98]]) F.box(x, 0, 0.11, q, y1 - 0.24, 0.22, hellrot, { skip: 'kb' });
    F.box(0, 0, 0.05, w - 0.06, 1.3, 0.1, hellrot, { skip: 'kb' });
    F.box(0, 4.75, 0.13, w - 0.04, 0.6, 0.26, teal, { skip: 'k', bottom: true });
    for (const [i, x] of [-1.86, 0, 1.86].entries()) {
      if (i !== 1) fenster(x, 1.4, 0.94, 3.1, kirsch, 2, 4, b.brennt(i, 1), 0.12);
      else fenster(x, 3.45, 0.94, 1.1, kirsch, 2, 2, b.brennt(i, 1), 0.12);
      fenster(x, 5.5, 0.94, 2.65, kirsch, 2, 3, b.brennt(i, 6), 0.12);
      fenster(x, 9.2, 0.94, 1.3, kirsch, 2, 2, b.brennt(i, 9), 0.12);
    }
    // Portal aus hellem Stein mit zwei kleinen Figuren
    F.box(0, 0.7, 0.2, 1.64, 2.3, 0.4, zier, { skip: 'kb' });
    F.extrude(arch(0, 0.9, 0.7, 1.8, lod ? 4 : 8), 0.4, 0.414, tuer, { caps: 'f', sides: false });
    F.box(0, 3, 0.24, 1.84, 0.2, 0.5, zier, { skip: 'k', bottom: true });
    if (!lod) for (const s of [-1, 1]) F.lathe(s * 0.72, 3.2, 0.26, [[0.14, 0], [0.16, 0.2], [0.07, 0.5], [0.03, 0.62]], figur, { seg: 6 });
    // der Giebel: geschwungen, vergoldete Kanten, darauf Justitia zwischen zwei Vasen
    F.box(0, y1 - 0.24, 0.1, w, 0.26, 0.24, grau, { skip: 'k', bottom: true });
    satteldach(w - 0.4, y1, 2.3);
    b.at(0, 0, 0.014, 0, () => giebel([[3.3, y1], [3.2, y1 + 0.16], [2.6, y1 + 0.42], [2.1, y1 + 0.92], [1.78, y1 + 1.55], [1.62, y1 + 2.3], [1.6, y1 + 2.9], [0, y1 + 2.9]], { dick: 0.4, breit: 0.12, vor: 0.05, wand: grau, stein: mix(gold, zier, 0.45) }));
    F.box(0, y1 + 2.86, -0.1, 3.7, 0.18, 0.7, grau, { bottom: true });
    b.xf([0, y1 + 1.55, 0.04], [0, 0, 0], [0.86, 1.1, 1], () => F.disc(0, 0, 0, 0.98, mix(gold, zier, 0.45), { seg: lod ? 8 : 16 }));
    b.xf([0, y1 + 1.55, 0.055], [0, 0, 0], [0.8, 1.05, 1], () => F.disc(0, 0, 0, 0.7, zier, { seg: lod ? 8 : 16 }));
    b.xf([0, y1 + 1.55, 0.07], [0, 0, 0], [0.75, 1.05, 1], () => F.disc(0, 0, 0, 0.48, glas, { seg: lod ? 8 : 14 }));
    if (!lod) { F.rect(0, y1 + 1.08, 0.085, 0.05, 0.94, kreide); for (const y of [1.3, 1.62, 1.9]) F.rect(0, y1 + y, 0.09, 0.6, 0.04, kreide); }
    const vase = (x, y) => lod ? F.frust(x, y, -0.1, 0.3, 0.3, 0.06, 0.06, 0.95, mix(gold, figur, 0.5), { skip: 'b' }) : F.lathe(x, y, -0.1, [[0.12, 0], [0.09, 0.16], [0.2, 0.34], [0.16, 0.6], [0.06, 0.72], [0.1, 0.84], [0.03, 0.98]], mix(gold, figur, 0.5), { seg: 8 });
    for (const [x, y] of [[-3.05, y1 + 0.16], [3.05, y1 + 0.16], [-1.35, y1 + 3.04], [1.35, y1 + 3.04]]) vase(x, y);
    F.box(0, y1 + 3.04, -0.1, 0.6, 0.24, 0.44, zier, { skip: 'b' });
    statue(0, y1 + 3.28, -0.1, 1.4, mix(gold, figur, 0.25));
    beischlag(w, 0, 1.9);
  });

  // das ziegelrote Haus mit schwarzem Schmuck
  b.at(15.55, 0, zr, 0, () => {
    const w = 4.7;
    const y1 = 13.2;
    F.box(0, 0, -T / 2, w - 0.03, y1, T, ziegel, { skip: 'b' });
    satteldach(w - 0.3, y1, 2);
    b.at(0, 0, 0.012, 0, () => giebel([[2.35, y1], [2.33, y1 + 0.5], [2.1, y1 + 0.78], [1.82, y1 + 0.74], [1.52, y1 + 1.05], [1.36, y1 + 1.5], [1.2, y1 + 1.7], [1.2, y1 + 1.95], [0, y1 + 1.95]], { dick: 0.4, breit: 0.17, vor: 0.06, wand: ziegel, stein: schwarz }));
    F.box(0, y1 + 1.93, -0.1, 2.7, 0.16, 0.66, schwarz, { bottom: true });
    F.box(0, y1 + 2.09, -0.12, 2.3, 0.4, 0.5, ziegel, { skip: 'b' });
    F.box(0, y1 + 2.49, -0.1, 2.7, 0.16, 0.66, schwarz, { bottom: true });
    F.extrude(arch(0, 2.3, y1 + 2.65, 0.9, lod ? 4 : 10), -0.4, 0.16, schwarz);
    F.extrude(arch(0, 1.86, y1 + 2.66, 0.66, lod ? 4 : 10), 0.16, 0.175, ziegel, { caps: 'f', sides: false });
    for (const s of [-1, 1]) {
      F.box(s * 1.72, y1 - 0.02, 0.05, 1.3, 0.16, 0.12, schwarz, { skip: 'k', bottom: true });
      F.box(s * 1.1, y1 + 0.14, 0.045, 0.2, 1.5, 0.09, schwarz, { skip: 'k' });
      if (!lod) for (let i = 0; i < 3; i++) F.box(s * 1.02, y1 + 0.3 + i * 0.5, 0.05, 0.36, 0.24, 0.1, schwarz, { skip: 'k', bottom: true });
      if (!lod) F.disc(s * 1.78, y1 + 0.42, 0.03, 0.2, schwarz, { seg: 8 });
    }
    b.xf([0, y1 + 0.75, 0.03], [0, 0, 0], [0.8, 1.1, 1], () => F.disc(0, 0, 0, 0.5, schwarz, { seg: lod ? 8 : 14 }));
    b.xf([0, y1 + 0.75, 0.045], [0, 0, 0], [0.75, 1.1, 1], () => F.disc(0, 0, 0, 0.36, glas, { seg: lod ? 8 : 14 }));
    /** Fenster im schwarzen Rahmen mit einem Giebel darüber. */
    const schmuck = (x, y, h, rund) => {
      F.box(x, y - 0.14, 0.03, 1.5, h + 0.42, 0.06, schwarz, { skip: 'k', bottom: true });
      b.at(0, 0, 0.05, 0, () => fenster(x, y, 0.98, h, kreide, 4, h > 1.7 ? 6 : 4, b.brennt(x, y), 0.07));
      F.box(x, y + h + 0.28, 0.1, 1.66, 0.1, 0.2, schwarz, { skip: 'k', bottom: true });
      if (lod) F.extrude([[x - 0.83, y + h + 0.38], [x + 0.83, y + h + 0.38], [x, y + h + 0.74]], 0, 0.14, schwarz, { caps: 'f', sides: false });
      else if (rund) b.at(x, 0, 0, 0, () => F.extrude(bogenleiste(1.66, y + h + 0.38, 0.34, 0.11), 0, 0.2, schwarz, { caps: 'f' }));
      else for (const s of [-1, 1]) b.xf([x + s * 0.42, y + h + 0.52, 0.1], [0, 0, -s * 0.4], 1, () => F.box(0, -0.02, 0, 0.94, 0.11, 0.2, schwarz, { bottom: true }));
    };
    for (const x of [-1.05, 1.05]) {
      schmuck(x, 10.7, 1.45, false);
      schmuck(x, 7.9, 1.8, true);
      schmuck(x, 4.75, 2, false);
    }
    F.box(-1.05, 1.05, 0.03, 1.4, 2.7, 0.06, schwarz, { skip: 'k', bottom: true });
    b.at(0, 0, 0.05, 0, () => fenster(-1.05, 1.2, 1, 2.3, kreide, 4, 6, b.brennt(-1, 1), 0.07));
    F.box(1.05, 0.7, 0.14, 1.9, 3.1, 0.28, schwarz, { skip: 'kb' });
    F.rect(1.05, 0.72, 0.294, 1.1, 1.75, FASSADE.zink);
    F.box(1.05, 3.6, 0.22, 2.1, 0.2, 0.46, schwarz, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.cyl(1.05 + s * 0.76, 0.7, 0.34, 0.13, 0.11, 2.9, schwarz, { seg: lod ? 5 : 8 });
    beischlag(w, 1.05, 1.7);
  });

  // das Goldene Haus: vier weiße Pfeiler, zwischen den Geschossen Bänder mit Bildern, oben vier Figuren und ein rotes Dach
  b.at(20.45, 0, zr, 0, () => {
    const w = 5.1;
    const y1 = 14.1;
    F.box(0, 0, -T / 2, w - 0.03, y1, T, zier, { skip: 'bf' });
    F.box(0, 0, 0.01, w - 0.06, y1, 0.02, kreide, { skip: 'kb' });
    const pfeiler = [-2.32, -0.79, 0.79, 2.32];
    const baender = [[4.1, 1], [7.5, 1.05], [11.15, 0.95]];
    for (const x of pfeiler) F.box(x, 0, 0.1, 0.42, y1, 0.2, kreide, { skip: 'kb' });
    for (const [j, [y, h]] of baender.entries()) {
      F.box(0, y, 0.05, w - 0.06, h, 0.1, zier, { skip: 'k', bottom: true });
      for (const q of [y - 0.05, y + h - 0.08]) F.box(0, q, 0.13, w + 0.04, 0.12, 0.3, kreide, { skip: 'k', bottom: true });
      if (lod) continue;
      for (const [i, x] of [-1.55, 0, 1.55].entries()) {
        // Reliefs: Reiter und Krieger, nur als Umrisse
        for (let q = 0; q < 5; q++) F.box(x + (q - 2) * 0.19, y + 0.24 + ((q * 7 + i * 3 + j) % 3) * 0.07, 0.11, 0.13, 0.3 + ((q * 5 + j * 2 + i) % 3) * 0.08, 0.06, kreide, { skip: 'k', bottom: true });
        F.rect(x, y + 0.13, 0.115, 0.5, 0.05, gold);
      }
      for (const x of pfeiler) F.ball(x, y + h * 0.52, 0.2, 0.14, mix(gold, FASSADE.sandstein, 0.6), { ws: 6, hs: 4 });
    }
    for (const [j, [y, h, ny]] of [[1.15, 2.75, 4], [5.25, 2.1, 4], [8.7, 2.3, 4], [12.3, 1.55, 3]].entries()) for (const [i, x] of [-1.55, 0, 1.55].entries()) {
      if (!j && i === 1) fenster(x, 2.85, 0.86, 1.05, gruen, 2, 2, b.brennt(i, 1), 0.12);
      else fenster(x, y, 0.86, h, gruen, 2, ny, b.brennt(i, y), 0.12);
      // goldene Trauben an den Pfeilern
      if (!lod && j) F.box(pfeiler[i], y + 0.5, 0.215, 0.16, 0.5, 0.05, mix(gold, kreide, 0.45), { skip: 'k', bottom: true });
    }
    F.extrude(arch(0, 0.84, 0.7, 1.75, lod ? 4 : 8), 0, 0.05, dunkel, { caps: 'f', sides: false });
    F.rect(0, 0.72, 0.065, 0.74, 1.1, gruen);
    F.box(0, 2.46, 0.14, 1.2, 0.16, 0.3, kreide, { skip: 'k', bottom: true });
    if (!lod) statue(0, 2.62, 0.2, 0.95, kreide);
    F.box(0, y1, -T / 2 + 0.1, w + 0.26, 0.2, T + 0.3, kreide, { bottom: true });
    gelaender(0, y1 + 0.2, 0.02, w - 0.1, 0.82, kreide, 18);
    for (const [i, x] of pfeiler.entries()) {
      F.box(x, y1 + 0.2, 0.02, 0.44, 0.86, 0.36, kreide, { skip: 'b' });
      statue(x, y1 + 1.06, 0.02, 1.55, kreide, i < 2 ? -1 : 1);
    }
    b.dach(() => F.frust(0, y1 + 0.2, -3.6, w - 0.5, 5.6, 0.5, 0.5, 3, dach, { skip: 'b' }));
    F.box(0, y1 + 3.15, -3.6, 0.56, 0.3, 0.56, zier, { skip: 'b' });
    statue(0, y1 + 3.45, -3.6, 1.15, mix(gold, figur, 0.4));
    beischlag(w, 0, 1.4);
  });
}), ROT, HELLROT);

/** Gebogene Leiste über einem Fenster: w breit, in der Mitte h hoch, dick stark. */
function bogenleiste(w, y, h, dick = 0.07) {
  const n = 8;
  const r = (w * w) / (8 * h) + h / 2;
  const a = Math.asin(w / 2 / r);
  const lauf = q => Array.from({ length: n + 1 }, (_, i) => [Math.sin(a - (2 * a * i) / n) * q, y + h - r + Math.cos(a - (2 * a * i) / n) * q]);
  return [...lauf(r), ...lauf(r - dick).reverse()];
}

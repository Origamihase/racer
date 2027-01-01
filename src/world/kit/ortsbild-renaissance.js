// Rathäuser der Neorenaissance, die in echt hinter dem Brunnen stehen, den das Spiel schon hat: das Hamburger Rathaus.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch, archWin } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { DUNKEL, loch } from './ortsbild-grossstadt.js';
import { kreuzfenster } from './ortsbild-schauseiten.js';
import { bogenrand } from './ortsbild-plaetze.js';

const TAU = Math.PI * 2;
/** Quadrat im Grundriss für loft, r ist das halbe Maß. */
const quadrat = r => [[-r, r], [r, r], [r, -r], [-r, -r]];

/** Stehende Figur aus Metall, h hoch: Gewand, Schultern und Kopf, dazu ein erhobener Arm oder zwei Flügel. */
function figur(b, x, y, z, h, farbe, { arm = false, fluegel = false } = {}) {
  const { F, lod } = b;
  if (lod && !fluegel) return void F.frust(x, y, z, h * 0.34, h * 0.26, h * 0.18, h * 0.16, h, farbe, { skip: 'b' });
  F.frust(x, y, z, h * 0.34, h * 0.26, h * 0.19, h * 0.16, h * 0.56, farbe, { skip: 'b' });
  F.frust(x, y + h * 0.55, z, h * 0.22, h * 0.17, h * 0.3, h * 0.18, h * 0.27, farbe, { skip: 'b' });
  F.box(x, y + h * 0.82, z, h * 0.15, h * 0.18, h * 0.15, farbe, { skip: 'b' });
  if (fluegel) for (const s of [-1, 1]) F.extrude(outward([[x + s * h * 0.08, y + h * 0.5], [x + s * h * 0.62, y + h * 0.92], [x + s * h * 0.16, y + h * 0.86]]), z - h * 0.16, z - h * 0.1, farbe);
  if (arm && !lod) F.rod([x + h * 0.14, y + h * 0.76, z], [x + h * 0.36, y + h * 1.12, z], h * 0.05, farbe, { seg: 5, caps: true });
}

/** Obelisk auf kleinem Sockel, w breit und h hoch. */
function obelisk(b, x, y, z, w, h, farbe) {
  const { F, lod } = b;
  if (!lod) F.box(x, y, z, w * 1.25, h * 0.24, w * 1.25, farbe, { skip: 'b', unten: true });
  F.frust(x, y + (lod ? 0 : h * 0.24), z, w * 0.84, w * 0.84, w * 0.16, w * 0.16, h * (lod ? 1 : 0.76), farbe, { skip: 'b' });
}

/** Schmiedeeisernes Geländer auf einem Balkon: zwei Stäbe waagrecht, dazwischen viele senkrechte. In der Ferne ein dunkler Streifen. */
function gitter(b, x, y, z, w, h, farbe) {
  const { F, lod } = b;
  if (lod) return void F.rect(x, y, z, w, h, mix(farbe, STEIN.kalk, 0.4));
  for (const v of [0.05, h - 0.05]) F.box(x, y + v, z, w, 0.05, 0.05, farbe);
  const n = Math.round(w / 0.21);
  for (let i = 0; i <= n; i++) F.rect(x - w / 2 + 0.03 + (i * (w - 0.06)) / n, y + 0.08, z, i % 4 ? 0.035 : 0.08, h - 0.12, farbe);
}

// Hamburg, das Rathaus vom Rathausmarkt gesehen, das hinter der Alsterfontäne über die Häuser ragt: in der Mitte der Turm mit der goldenen Uhr und der
// grünen Spitze, zu beiden Seiten je acht Fenster mit den bronzenen Kaisern dazwischen, an den Ecken die beiden Giebel mit Katharina
// und Michael, dahinter das Kupferdach. Maßstab gut ein Drittel, der Innenhof und die Rückseite zur Börse fehlen.
const HAMBURG = { wand: mix(FASSADE.muschel, STEIN.hellsand, 0.42), rustika: mix(mix(STEIN.sandstein, STEIN.bruch, 0.5), HOLZ.braun, 0.3), hell: mix(STEIN.hellsand, FASSADE.kalk, 0.5), russ: mix(STEIN.bruch, DECKE.pech, 0.55), dach: mix(DECKE.kupfer, P.water, 0.16), gruen: mix(DECKE.kupfer, P.patina, 0.38), tiefgruen: mix(P.patina, DUNKEL, 0.5), bronze: mix(DUNKEL, STEIN.bruch, 0.22), rot: mix(P.rust, P.red, 0.3), uhr: mix(P.rust, DUNKEL, 0.35) };
export const rathausHamburg = quader(bauwerk(42, 15, 38, b => {
  const { F, G, lod } = b;
  const { wand, rustika, hell, russ, dach, gruen, tiefgruen, bronze, rot, uhr } = HAMBURG;
  const [zw, zr, zt, zp] = [-2.1, -1.65, -1.2, -0.85]; // Vorderkanten: Flügel, Eckbauten, Turm, Portal
  const [zf, zh] = [zw - 7.2, -14.7]; // Rückseite des vorderen Flügels und der Seitenflügel
  const [y1, y2, y3] = [3.2, 7.5, 11.1]; // Hauptgeschoss, Traufe, First
  const xa = 19.75;
  const eck = 18.08; // Mitte der Eckbauten

  // Baukörper: unten der derbe Sockel, darüber glatter Sandstein
  const koerper = (x, z0, z1, w, oben, skip = 'tb') => {
    F.box(x, 0, (z0 + z1) / 2, w, y1, z0 - z1, rustika, { skip });
    F.box(x, y1, (z0 + z1) / 2, w, oben - y1, z0 - z1, wand, { skip });
  };
  koerper(0, zw, zf, 2 * xa, y2);
  for (const s of [-1, 1]) {
    koerper(s * eck, zr, zr - 3, 3.46, y2 + 0.1, 'b');
    koerper(s * 16.27, zf, zh, 6.96, y2, 'fb');
  }
  F.box(0, 0, (zf + zh) / 2, 17, 8.2, zf - zh, wand, { skip: 'fb' });

  // Kupferdach: vorn der lange First, an den Enden die Dächer der Seitenflügel, in der Mitte dahinter der hohe Festsaal
  const kupferdach = (x0, x1, za, ze, y, first, ex) => {
    const [zm, r0, r1] = [(za + ze) / 2, [[x0, za], [x1, za], [x1, ze], [x0, ze]], []];
    const quer = ex >= (x1 - x0) / 2; // First läuft nach hinten
    for (const [x, z] of r0) r1.push(quer ? [(x0 + x1) / 2, z + (z > zm ? -ex : ex)] : [x + (x < (x0 + x1) / 2 ? ex : -ex), zm]);
    b.dach(() => loft(F, [[r0, y], [r1, first]], dach, { g: [0.86, 1.06], top: false }));
  };
  kupferdach(-16.3, 16.3, zw + 0.05, zf - 0.05, y2, y3, 0);
  for (const s of [-1, 1]) kupferdach(s * 16.27 - 3.5, s * 16.27 + 3.5, zw - 0.35, zh - 0.05, y2, y3 - 0.06, 3.5);
  kupferdach(-8.55, 8.55, -6.4, zh - 0.05, 8.2, 12.7, 3.4);
  const kamm = (x, y, z, w, d) => {
    F.box(x, y - 0.05, z, w, 0.12, d, gruen, { skip: 'b' });
    if (!lod) for (let i = 0, n = Math.round(Math.max(w, d) / 0.8); i <= n; i++) F.box(x + (w > d ? (i / n - 0.5) * (w - 0.1) : 0), y + 0.07, z + (d > w ? (i / n - 0.5) * (d - 0.1) : 0), 0.06, 0.16, 0.06, gruen, { skip: 'b' });
  };
  for (const s of [-1, 1]) kamm(s * 9.4, y3, (zw + zf) / 2, 13.4, 0.08);

  /** Bogenfenster im Sockel mit dem kleinen Kellerfenster darunter. */
  const sockelfenster = (x, w) => {
    if (lod) return loch(b, x, 1.42, w, 1.3);
    F.rect(x, 0.22, 0.02, 0.44, 0.62, DUNKEL);
    F.extrude(arch(x, w + 0.2, 1.3, 1.5, 6), 0, 0.03, hell, { caps: 'f', sides: false });
    G.extrude(arch(x, w, 1.4, 1.3, 6), 0, 0.045, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(x, 1) });
    F.rect(x, 1.4, 0.06, 0.07, 1.26, hell);
    F.rect(x, 2.2, 0.06, w, 0.06, hell);
    F.box(x, 2.78, 0.08, 0.2, 0.3, 0.16, hell, { skip: 'k' });
  };
  /** Fenster mit steinernem Kreuz, in der Ferne nur flach. */
  const fenster = (x, y, w, h, quer, rand, licht) => {
    if (!lod) return void kreuzfenster(b, x, y, w, h, 2, quer, hell, { rand, licht });
    F.rect(x, y - rand, 0.015, w + 2 * rand, h + 2 * rand, hell);
    G.rect(x, y, 0.03, w, h, P.glassDark, { licht });
  };
  /** Dreieckiger Giebel über einem Fenster, w breit. */
  const dreieck = (x, y, w, h, t, farbe) => F.extrude([[x - w / 2, y], [x + w / 2, y], [x, y + h]], 0, t, farbe, { caps: 'f' });
  /** Eine Achse der Flügel: Sockelfenster, hohes Fenster unter einem Giebel, Zwillingsfenster und der steinerne Giebel vor dem Dach. */
  const achse = (x, gaube = 1) => {
    sockelfenster(x, 0.66);
    fenster(x, 3.45, 0.72, 1.45, [0.92], 0.09, b.brennt(x, 4));
    dreieck(x, 5.17, 1.3, 0.46, 0.2, hell);
    fenster(x, 5.98, 0.68, 0.82, [], 0.07, b.brennt(x, 6));
    if (!lod) {
      for (const s of [-1, 1]) F.box(x + s * 0.53, y1, 0.07, 0.13, 1.84, 0.14, hell, { skip: 'ktb' });
      F.box(x, 5.04, 0.1, 1.24, 0.13, 0.2, hell, { skip: 'k' });
      F.extrude([[x - 0.42, 5.24], [x + 0.42, 5.24], [x, 5.52]], 0.2, 0.21, russ, { caps: 'f', sides: false });
      F.box(x, 5.6, 0.1, 0.2, 0.3, 0.18, russ, { skip: 'b' });
    }
    b.xf([x, y2, -0.1], [0, 0, 0], gaube, () => {
      F.box(0, 0, -0.55, 0.94, 1.22, 1.1, wand, { skip: 'bk' });
      F.extrude([[-0.56, 1.22], [0.56, 1.22], [0, 1.7]], -0.9, 0.08, wand, { caps: 'fb' });
      for (const s of [-1, 1]) {
        if (lod) F.rect(s * 0.19, 0.34, 0.02, 0.24, 0.62, DUNKEL);
        else {
          F.extrude(arch(s * 0.17, 0.24, 0.34, 0.66, 4), 0, 0.02, DUNKEL, { caps: 'f', sides: false });
          F.box(s * 0.4, 0.2, 0.05, 0.11, 1.02, 0.1, hell, { skip: 'ktb' });
          F.frust(s * 0.56, 0, -0.1, 0.24, 0.3, 0.1, 0.2, 0.62, russ, { skip: 'bk' });
        }
      }
      if (!lod) F.box(0, 1.42, -0.04, 0.42, 0.44, 0.3, russ);
      F.frust(0, lod ? 1.5 : 1.86, -0.04, 0.24, 0.24, 0.07, 0.07, lod ? 0.86 : 0.5, russ, { skip: 'b' });
    });
  };
  /** Bronzener Kaiser in seiner Nische zwischen zwei Fenstern. */
  const kaiser = (x, y = 3.72, h = 0.86) => {
    if (lod) return void F.rect(x, y, 0.02, h * 0.36, h, bronze);
    F.extrude(arch(x, h * 0.5, y - 0.08, h * 1.3, 4), 0, 0.02, russ, { caps: 'f', sides: false });
    F.box(x, y - 0.2, 0.12, h * 0.4, 0.2, 0.22, hell, { skip: 'k' });
    figur(b, x, y, 0.14, h, bronze);
  };
  /** Balkon über dem Sockel, auf Konsolen, mit eisernem Gitter. */
  const balkon = (x, w, n) => {
    F.box(x, 3.04, 0.27, w, 0.16, 0.54, hell, { skip: 'k' });
    gitter(b, x, y1, 0.5, w - 0.04, 0.46, DUNKEL);
    if (!lod) for (let i = 0; i < n; i++) F.frust(x + ((i + 0.5) / n - 0.5) * w, 2.6, 0.02, 0.16, 0.04, 0.2, 0.8, 0.44, hell, { skip: 'tk' });
  };
  /** Gesims unter der Traufe, mit kleinen Konsolen. */
  const gesims = (x, w, y, tief = 0.4) => {
    F.box(x, y - 0.16, tief / 2, w, 0.16, tief, hell, { skip: 'k' });
    if (lod) return;
    F.box(x, y - 0.4, 0.05, w, 0.08, 0.1, hell, { skip: 'k' });
    for (let i = 0, n = Math.round(w / 0.66); i < n; i++) F.box(x + ((i + 0.5) / n - 0.5) * w, y - 0.32, tief * 0.36, 0.13, 0.16, tief * 0.72, hell, { skip: 'tk' });
  };
  /** Eckstreifen aus derben Quadern, abwechselnd breit und schmal. */
  const ecke = (x, w, ya, ye) => {
    if (lod) return void F.box(x, ya, 0.04, w, ye - ya, 0.08, rustika, { skip: 'bk' });
    const n = Math.round((ye - ya) / 0.42);
    const h = (ye - ya) / n;
    for (let i = 0; i < n; i++) F.box(x, ya + i * h + 0.03, i % 2 ? 0.05 : 0.07, w * (i % 2 ? 0.8 : 1), h - 0.05, i % 2 ? 0.1 : 0.14, rustika, { skip: 'k' });
  };

  // Die beiden Flügel mit je acht Achsen
  for (const s of [-1, 1]) b.at(s * 9.7, 0, zw, 0, () => {
    const w = 13.2;
    for (let i = 0; i < 8; i++) {
      const x = ((i + 0.5) / 8 - 0.5) * w;
      achse(x);
      if (i) kaiser(x - w / 16);
      if (!lod && i) b.dach(() => b.xf([x - w / 16, y2 + 2.35, -2.3], [0, 0, 0], 1, () => {
        F.box(0, -0.3, 0, 0.26, 0.5, 0.7, gruen, { skip: 'b' });
        F.frust(0, 0.2, 0, 0.36, 0.8, 0.04, 0.5, 0.22, gruen, { skip: 'b' });
      }));
    }
    F.box(0, 1.02, 0.05, w, 0.12, 0.1, hell, { skip: 'k' });
    F.box(0, 5.76, 0.05, w, 0.1, 0.1, hell, { skip: 'k' });
    balkon(0, w, 8);
    gesims(0, w, y2);
  });

  // Die Eckbauten: ein großes Fenster zwischen zwei Kaisern, darüber der Giebel mit seiner Figur, links Katharina, rechts Michael
  for (const s of [-1, 1]) b.at(s * eck, 0, zr, 0, () => {
    const w = 3.46;
    sockelfenster(0, 0.8);
    fenster(0, 3.45, 0.86, 1.5, [0.95], 0.1, b.brennt(s, 4));
    dreieck(0, 5.24, 1.7, 0.6, 0.22, hell);
    for (const t of [-1, 1]) {
      kaiser(t * 0.88);
      if (!lod) for (const x of [0.58, 1.16]) F.box(t * x, y1, 0.09, 0.13, 1.9, 0.18, hell, { skip: 'k' });
      fenster(t * 0.42, 5.98, 0.56, 0.82, [], 0.07, b.brennt(t, 6));
      ecke(t * (w / 2 - 0.23), 0.46, y1, 7.1);
    }
    if (!lod) {
      F.box(0, 5.1, 0.1, 2.5, 0.14, 0.2, hell, { skip: 'k' });
      F.disc(0, 5.46, 0.23, 0.17, P.gold, { seg: 8 });
    }
    F.box(0, 1.02, 0.05, w, 0.12, 0.1, hell, { skip: 'k' });
    balkon(0, 2.6, 2);
    gesims(0, w, y2 + 0.1, 0.42);
    // Giebel in drei Stufen
    b.at(0, y2 + 0.1, 0, 0, () => {
      F.box(0, 0, -0.65, 3.44, 0.34, 1.26, wand, { skip: 'b' });
      F.box(0, 0.34, -0.62, 2.7, 1.34, 1.12, wand, { skip: 'b' });
      F.box(0, 1.68, -0.62, 2.92, 0.14, 1.36, hell);
      b.at(0, 0, -0.06, 0, () => {
        for (const t of [-1, 1]) {
          loch(b, t * 0.23, 0.56, 0.32, 0.88);
          if (lod) continue;
          loch(b, t * 0.89, 0.56, 0.28, 0.84, false, mix(wand, russ, 0.6));
          for (const x of [0.5, 0.68, 1.1, 1.27]) F.box(t * x, 0.34, 0.05, 0.12, 1.34, 0.1, hell, { skip: 'k' });
        }
        F.extrude([[-1.15, 1.82], [1.15, 1.82], [0, 2.42]], -0.7, 0.1, hell, { caps: 'fb' });
        // darüber das Wappen zwischen zwei Schnecken und Obelisken
        F.box(0, 1.82, -0.42, 1.66, 1.62, 0.84, russ, { skip: 'b' });
        F.box(0, 3.44, -0.42, 1.86, 0.14, 1.04, russ);
        G.disc(0, 2.86, 0.03, 0.3, P.gold, { seg: lod ? 8 : 14 });
        if (!lod) G.disc(0, 2.86, 0.045, 0.19, DUNKEL, { seg: 10 });
        for (const t of [-1, 1]) {
          F.extrude(outward([[t * 0.83, 1.82], [t * 1.36, 1.82], [t * 1.3, 2.2], [t * 1.02, 2.5], [t * 0.83, 3.1]]), -0.6, -0.1, russ);
          figur(b, t * 1.53, 0.34, -0.4, 1, russ);
          obelisk(b, t * 1.26, 1.82, -0.34, 0.28, 1.5, russ);
          obelisk(b, t * 0.76, 3.58, -0.4, 0.22, 1.05, russ);
        }
        F.extrude([[-0.62, 3.58], [0.62, 3.58], [0.34, 4.02], [0, 4.2], [-0.34, 4.02]], -0.62, -0.18, russ, { caps: 'fb' });
        F.box(0, 3.58, -0.4, 0.5, 0.82, 0.5, russ, { skip: 'b' });
        figur(b, 0, 4.38, -0.4, 1.4, gruen, s < 0 ? { arm: true } : { arm: true, fluegel: true });
      });
    });
  });

  // Die beiden Schmalseiten gehen mit denselben Fenstern weiter, ihre Giebel vor dem Dach sind größer
  for (const s of [-1, 1]) b.at(s * xa, 0, (zr - 3 + zh) / 2, (s * Math.PI) / 2, () => {
    const w = zr - 3 - zh;
    for (let i = 0; i < 5; i++) achse(((i + 0.5) / 5 - 0.5) * w, 1.35);
    F.box(0, 1.02, 0.05, w, 0.12, 0.1, hell, { skip: 'k' });
    F.box(0, y1 - 0.1, 0.08, w, 0.18, 0.16, hell, { skip: 'k' });
    gesims(0, w, y2);
  });

  // Rechts sitzt an der Ecke ein achteckiger Erker mit Kupferhaube und Laterne
  b.at(xa + 0.02, 0, zr - 2.5, 0, () => {
    const r = 0.92;
    loft(F, [[achteck(0.3), 2.5], [achteck(r), 3.3], [achteck(r), 9]], [hell, wand], { bottom: true, top: false });
    for (const [y, t] of [[3.3, 0.1], [5.62, 0.08], [7.3, 0.16], [8.86, 0.12]]) loft(F, [[achteck(r + t), y], [achteck(r + t), y + 0.16]], hell, { bottom: true });
    rundum(b, 8, r * FLACH, i => {
      if (i > 3 && i < 7) return;
      for (const [y, h] of [[3.75, 1.3], [6.05, 0.75]]) b.G.rect(0, y, 0.02, 0.32, h, P.glassDark);
      loch(b, 0, 7.75, 0.28, 0.8);
    });
    b.dach(() => {
      loft(F, [[achteck(1), 9.02], [achteck(0.96), 9.5], [achteck(0.7), 9.96], [achteck(0.34), 10.2]], gruen, { top: false });
      loft(F, [[achteck(0.34), 10.2], [achteck(0.34), 11], [achteck(0.52), 11.05], [achteck(0.46), 11.32], [achteck(0.14), 11.66], [achteck(0.03), 13.6]], [tiefgruen, gruen, gruen, gruen, gruen]);
    });
    G.ball(0, 13.6, 0, 0.09, P.gold, { ws: 6, hs: 4 });
  });

  // Das Portal vor dem Fuß des Turms
  b.at(0, 0, zp, 0, () => {
    F.box(0, 0, -0.8, 6.1, y1, 1.6, rustika, { skip: 'bk' });
    F.box(0, y1, -0.8, 6.1, y2 - y1, 1.6, wand, { skip: 'bk' });
    loch(b, 0, 0, 1.74, 2.6);
    F.extrude(bogenrand(1.74, 1.73, 0.42, lod ? 5 : 9), 0, 0.09, hell, { caps: 'f' });
    F.box(0, 2.56, 0.12, 0.36, 0.5, 0.24, hell, { skip: 'k' });
    if (!lod) {
      // schmiedeeisernes Gitter mit dem roten Stadtwappen im Torbogen
      F.rect(0, 1.62, 0.03, 1.72, 0.07, bronze);
      F.rect(0, 1.78, 0.035, 0.34, 0.42, rot);
      for (const s of [-1, 1]) {
        F.rect(s * 2.3, 0.22, 0.02, 0.44, 0.62, DUNKEL);
        F.box(s * 1.12, 0, 0.05, 0.28, 1.72, 0.1, hell, { skip: 'k' });
      }
    }
    for (const s of [-1, 1]) F.box(s * 2.16, 1.02, 0.03, 1.8, 0.12, 0.08, hell, { skip: 'k' }); // (nicht quer durch das Portal)
    balkon(0, 5.5, 4);
    // großes Fenster unter dem Mosaik der Hammonia, daneben je ein Kaiser zwischen zwei Säulen
    archWin(b, 0, 3.4, 1.36, 2.2, { frame: hell, pane: P.glassDark, cross: 1, fw: 0.16, licht: b.brennt(0, 4) });
    F.extrude(arch(0, 1.3, 4.93, 0.65, lod ? 4 : 8), 0.05, 0.06, P.gold, { caps: 'f', sides: false });
    if (!lod) {
      F.extrude(arch(0, 0.86, 4.98, 0.43, 8), 0.06, 0.07, mix(P.marine, P.gold, 0.25), { caps: 'f', sides: false });
      F.rect(0, 4.98, 0.08, 0.2, 0.36, hell);
    }
    for (const s of [-1, 1]) {
      kaiser(s * 1.5, 3.9, 1.06);
      for (const x of [1.06, 1.94]) {
        F.box(s * x, y1, 0.22, 0.3, 0.5, 0.4, hell, { skip: 'k' });
        F.cyl(s * x, 3.7, 0.24, 0.13, 0.11, 1.86, hell, { seg: lod ? 5 : 8 });
        if (!lod) F.box(s * x, 5.5, 0.22, 0.3, 0.12, 0.42, hell, { skip: 'k' });
        // die vier Bürgertugenden
        figur(b, s * x, 5.98, 0.24, 0.98, gruen, { arm: x > 1.5 });
      }
      ecke(s * 2.72, 0.62, y1, 7.1);
    }
    F.box(0, 5.62, 0.24, 4.5, 0.34, 0.48, hell, { skip: 'k' });
    // Tafel mit der goldenen Inschrift
    F.box(0, 6.1, 0.04, 1.6, 0.82, 0.08, hell, { skip: 'k' });
    if (!lod) for (const [i, n] of [7, 9, 6].entries()) for (let k = 0; k < n; k++) G.rect((k - (n - 1) / 2) * 0.15, 6.7 - i * 0.24, 0.09, 0.09, 0.12, P.gold);
    else G.rect(0, 6.3, 0.09, 1.3, 0.4, mix(P.gold, hell, 0.5));
    gesims(0, 6.1, y2, 0.44);
  });

  // Der Turm
  const r = 2.65;
  b.at(0, 0, zt - r, 0, () => {
    F.box(0, 0, 0, 2 * r, 19.4, 2 * r, wand, { skip: 'tb' });
    // derbe Quader an allen vier Kanten, oben auf Kragsteinen weiter außen
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const n = lod ? 1 : 12;
      for (let i = 0; i < n; i++) {
        const h = 5.7 / n;
        const w = 0.72 - (i % 2 && 0.16);
        const a = r + 0.08 - w / 2;
        F.box(x * a, 7.7 + i * h, z * a, w, h - (lod ? 0 : 0.05), w, rustika, { skip: lod ? 'b' : '' });
      }
      F.frust(x * (r - 0.24), 13.4, z * (r - 0.24), 0.74, 0.74, 1.06, 1.06, 0.7, rustika);
      F.box(x * (r - 0.24), 14.1, z * (r - 0.24), 1.06, 2, 1.06, rustika, { skip: 'b' });
      F.box(x * (r - 0.3), 16.1, z * (r - 0.3), 0.86, 3.1, 0.86, rustika, { skip: 'b' });
    }
    for (const [y, h, t] of [[16.02, 0.26, 0.3], [19.1, 0.2, 0.18], [19.3, 0.34, 0.42]]) F.box(0, y, 0, 2 * (r + t), h, 2 * (r + t), hell);
    F.box(0, 19.64, 0, 2 * r + 0.1, 0.5, 2 * r + 0.1, wand, { skip: 'b' });

    b.at(0, 0, r, 0, () => b.sides(2 * r, 2 * r, (_, seite) => {
      // Glockenstube: drei Bogen hinter einem Balkon
      F.box(0, 16.1, 0.36, 3.3, 0.2, 0.72, hell);
      F.box(0, 16.3, 0.62, 3.3, 0.5, 0.12, hell, { skip: 'b' });
      if (!lod) {
        for (let i = 0; i < 4; i++) F.frust((i - 1.5) * 0.98, 15.55, 0.05, 0.2, 0.06, 0.24, 1.1, 0.55, hell, { skip: 't' });
        for (let i = 0; i < 11; i++) F.rect((i - 5) * 0.28, 16.38, 0.685, 0.13, 0.32, russ);
        for (let i = 0; i < 9; i++) F.box((i - 4) * 0.52, 18.86, 0.12, 0.15, 0.24, 0.26, hell, { skip: 'k' });
      }
      for (const x of [-1, 0, 1]) loch(b, x * 0.98, 16.95, 0.56, 1.6);
      for (const x of [-1.5, -0.5, 0.5, 1.5]) F.box(x * 0.98, 16.6, 0.08, 0.2, 2.2, 0.16, hell, { skip: 'k' });
      // Giebel am Helm: zwei Fenster, darüber das Wappen und ein Ritter
      b.at(0, 20.14, 0.02, 0, () => {
        F.box(0, 0, -0.45, 2.7, 1.34, 0.9, wand, { skip: 'b' });
        for (const s of [-1, 1]) {
          loch(b, s * 0.24, 0.36, 0.32, 0.8);
          if (!lod) for (const x of [0.54, 1.16]) F.box(s * x, 0.1, 0.05, 0.14, 1.24, 0.1, hell, { skip: 'k' });
          obelisk(b, s * 1.32, 1.34, -0.2, 0.26, 1.15, russ);
          obelisk(b, s * 0.68, 2.72, -0.3, 0.2, 0.8, russ);
          F.extrude(outward([[s * 0.66, 1.46], [s * 1.12, 1.46], [s * 1.02, 1.9], [s * 0.66, 2.5]]), -0.6, -0.1, russ);
        }
        F.box(0, 1.34, -0.4, 2.9, 0.12, 1.06, hell);
        F.extrude([[-1, 1.46], [1, 1.46], [0, 1.98]], -0.5, 0.06, hell, { caps: 'fb' });
        F.box(0, 1.46, -0.42, 1.34, 1.2, 0.8, russ, { skip: 'b' });
        F.box(0, 2.6, -0.42, 1.52, 0.12, 0.94, russ);
        F.rect(0, 2.02, -0.01, 0.42, 0.46, rot);
        F.extrude([[-0.52, 2.72], [0.52, 2.72], [0, 3.5]], -0.6, -0.2, russ, { caps: 'fb' });
        figur(b, 0, 3.3, -0.4, 0.95, gruen, { arm: true });
      });
      if (seite === 'k') return;
      // Uhr: ein goldenes Quadrat, darin der schwarze Ring mit goldenen Ziffern um das rote Feld
      b.at(0, 14.05, 0.02, 0, () => {
        F.box(0, -1.2, 0.02, 2.4, 2.4, 0.06, hell, { skip: 'k' });
        G.rect(0, -1.04, 0.06, 2.08, 2.08, P.gold);
        if (!lod) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.xf([x * 0.86, y * 0.86, 0.066], [0, 0, TAU / 8], 1, () => G.rect(0, -0.1, 0, 0.2, 0.2, uhr));
        G.disc(0, 0, 0.075, 0.96, P.ink, { seg: lod ? 10 : 20 });
        G.disc(0, 0, 0.09, 0.55, uhr, { seg: lod ? 8 : 16 });
        for (let i = 0; i < 12; i += lod ? 3 : 1) b.xf([0, 0, 0.1], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, 0.62, 0, 0.13, 0.26, P.gold));
        for (const [a, l] of [[0.15, 0.5], [1.05, 0.78]]) b.xf([0, 0, 0.12], [0, 0, a], 1, () => G.rect(0, -0.1, 0, 0.09, l, P.gold));
      });
      if (seite !== 'f') return;
      // Die Phönix-Laube zwischen Uhr und Wappen
      F.box(0, 9.86, 0.3, 1.3, 0.14, 0.6, russ);
      F.box(0, 10, 0.54, 1.3, 0.4, 0.1, russ, { skip: 'b' });
      F.box(0, 10, 0.1, 1.06, 1.5, 0.2, russ, { skip: 'bk' });
      b.at(0, 0, 0.2, 0, () => loch(b, 0, 10.35, 0.5, 0.86));
      F.extrude([[-0.72, 11.5], [0.72, 11.5], [0.4, 11.86], [-0.4, 11.86]], 0, 0.32, russ);
      if (!lod) {
        for (const s of [-1, 1]) {
          F.frust(s * 0.42, 9.35, 0.04, 0.16, 0.06, 0.2, 0.5, 0.52, russ, { skip: 't' });
          F.cyl(s * 0.4, 10.3, 0.34, 0.07, 0.06, 1.2, hell, { seg: 6 });
        }
        G.disc(0, 11.68, 0.34, 0.13, P.gold, { seg: 8 });
      }
      for (const s of [-1, 1]) F.extrude(outward([[s * 0.04, 11.98], [s * 0.34, 12], [s * 0.66, 12.42], [s * 0.42, 12.36], [s * 0.1, 12.5]]), 0.08, 0.2, russ);
      F.frust(0, 11.86, 0.14, 0.24, 0.2, 0.12, 0.12, 0.82, russ, { skip: 'b' });
      // Das große Stadtwappen: weiße Burg auf Rot, darum Helm, Pfauenfedern und Löwen
      b.at(0, 7.72, 0, 0, () => {
        F.extrude([[-1.05, 0], [1.05, 0], [1.12, 0.5], [0.72, 1.1], [0.3, 1.56], [-0.3, 1.56], [-0.72, 1.1], [-1.12, 0.5]], 0, 0.2, russ, { caps: 'f' });
        F.extrude([[-0.34, 0.3], [0, 0.12], [0.34, 0.3], [0.34, 0.9], [-0.34, 0.9]], 0.2, 0.24, rot, { caps: 'f' });
        F.rect(0, 0.36, 0.25, 0.4, 0.2, P.frame);
        for (const [x, h] of [[-0.15, 0.36], [0, 0.44], [0.15, 0.36]]) F.rect(x, 0.38, 0.255, 0.09, h, P.frame);
        for (const s of [-1, 1]) figur(b, s * 1.5, 0, 0.2, 0.95, russ);
      });
    }, 'frkl'));

    // Der Helm aus Kupfer: geschwungen, darauf die Galerie, die offene Laube und die Laterne mit der Nadel
    b.dach(() => loft(F, [[quadrat(2.36), 20.1], [quadrat(1.86), 22], [quadrat(1.46), 24], [quadrat(1.24), 25.9]], dach, { top: false }));
    b.dach(() => {
      loft(F, [[quadrat(1.24), 25.9], [quadrat(1.24), 26.5], [quadrat(1.52), 26.8], [quadrat(1.52), 27.4]], [tiefgruen, tiefgruen, gruen], { capCol: tiefgruen });
      loft(F, [[quadrat(1.26), 27.35], [quadrat(1.26), 28.6]], gruen, { top: false });
      loft(F, [[quadrat(1.58), 28.58], [quadrat(1.58), 28.82]], gruen, { bottom: true });
      loft(F, [[quadrat(1.42), 28.8], [quadrat(1.1), 29.4], [quadrat(0.66), 29.9]], gruen);
      loft(F, [[achteck(0.8), 29.3], [achteck(0.8), 31.2]], gruen, { top: false });
      loft(F, [[achteck(1.02), 31.2], [achteck(1.02), 31.42]], gruen, { bottom: true });
      loft(F, [[achteck(0.88), 31.4], [achteck(0.74), 31.95], [achteck(0.36), 32.45], [achteck(0.36), 32.6]], gruen);
      loft(F, [[achteck(0.5), 32.6], [achteck(0.5), 32.76], [achteck(0.32), 32.9], [achteck(0.06), 36.4]], gruen, { bottom: true });
      if (!lod) for (let i = 0; i < 6; i++) loft(F, [[achteck(0.36 - i * 0.045), 33.3 + i * 0.5], [achteck(0.34 - i * 0.045), 33.4 + i * 0.5]], gruen, { bottom: true });
      for (const x of [-1.32, 1.32]) for (const z of [-1.32, 1.32]) {
        F.box(x, 28.82, z, 0.42, 0.5, 0.42, gruen, { skip: 'b' });
        F.frust(x, 29.32, z, 0.26, 0.26, 0.04, 0.04, 2.6, gruen, { skip: 'b' });
        if (!lod) F.box(x, 30.3, z, 0.3, 0.1, 0.3, gruen);
      }
    });
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * TAU) / 4, () => {
      const n = lod ? 3 : 5;
      b.at(0, 0, 1.26, 0, () => { for (let i = 0; i < n; i++) loch(b, ((i - (n - 1) / 2) * 2.2) / n, 27.62, 1.25 / n, 0.84, false, DUNKEL); });
      if (lod) return;
      for (let i = 0; i < 5; i++) F.disc((i - 2) * 0.46, 26.22, 1.255, 0.14, gruen, { seg: 8 });
      for (let i = 0; i < 9; i++) F.rect((i - 4) * 0.32, 26.95, 1.525, 0.14, 0.32, tiefgruen);
    });
    rundum(b, 8, 0.8 * FLACH, i => { if (!lod || i % 2 === 0) loch(b, 0, 30.1, 0.32, 0.92); });
    // Kugel und Adler, beide vergoldet
    G.ball(0, 36.5, 0, 0.19, P.gold, { ws: 8, hs: 5 });
    F.box(0, 36.6, 0, 0.05, 0.6, 0.05, P.gold, { skip: 'b' });
    for (const a of [0, TAU / 8]) b.xf([0, 37.4, a ? 0.01 : 0], [0, 0, a], 1, () => G.box(0, -0.22, 0, 0.44, 0.44, 0.08, P.gold));
  });
}), HAMBURG.wand, HAMBURG.rustika);

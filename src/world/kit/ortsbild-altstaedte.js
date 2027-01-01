// Burg, Rathaus, Dom und Museum hinter Brunnen, die das Spiel schon hat: das Castello Sforzesco in Mailand, das Rathaus in Aachen,
// der Dom in Salzburg und das Kunstmuseum in Göteborg.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { BACKSTEINE, DECKE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, klinker, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { bogenrand } from './ortsbild-plaetze.js';

const TAU = Math.PI * 2;

/** Bogenreihe auf Kragsteinen: ein Streifen von y bis y + h, w breit, mit n Bögen, dick vor der Wandebene; dahinter liegt Schatten. */
function kragbogen(b, w, n, y, h, dick, farbe, schatten) {
  const { F, lod } = b;
  const s = w / n;
  const r = s * 0.33;
  F.rect(0, y + 0.02, 0.014, w - 0.02, h - 0.04, schatten);
  if (lod) {
    // aus der Ferne: helle Kragsteine vor dem Schatten, darüber der Rand
    F.box(0, y + h * 0.72, dick / 2, w, h * 0.28, dick, farbe, { skip: 'kt', bottom: true });
    for (let i = 0; i < n; i += 2) F.rect((i + 0.5 - n / 2) * s, y, 0.03, s * 0.8, h * 0.75, farbe);
    return;
  }
  const pts = [[w / 2, y], [w / 2, y + h], [-w / 2, y + h], [-w / 2, y]];
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5 - n / 2) * s;
    for (let k = 0; k <= 4; k++) pts.push([m - Math.cos((k / 4) * Math.PI) * r, k % 4 ? y + h * 0.62 + Math.sin((k / 4) * Math.PI) * r : y]);
  }
  F.extrude(pts, 0.014, dick, farbe, { caps: 'f' });
}

// Mailand, das Castello Sforzesco vom Largo Cairoli, vor ihm die Fontana del Castello: in der Mitte die Torre del Filarete mit der Uhr und
// der Laterne, links und rechts die Mauer aus Backstein mit ihrem Wehrgang, an den Ecken die runden Türme aus dunklem Stein.
// Maßstab 0,45, die Mauern sind auf ein Drittel gekürzt. Die Höfe dahinter fehlen.
const MAILAND = {
  rot: mix(BACKSTEINE.backstein[1], FASSADE.muschel, 0.34), blass: mix(BACKSTEINE.backstein[1], FASSADE.muschel, 0.62), hell: mix(FASSADE.creme, FASSADE.kalk, 0.3), stein: mix(STEIN.granit, P.ink, 0.38),
  schatten: mix(BACKSTEINE.klinker[2], P.ink, 0.6), dach: mix(DECKE.braun, DECKE.pech, 0.35), haube: mix(FASSADE.anthrazit, FASSADE.nussbaum, 0.45), rand: mix(LACK.geranie, FASSADE.dunkelrot, 0.55), ring: mix(P.petrol, P.ink, 0.35), blatt: mix(FASSADE.creme, LACK.lachs, 0.45), figur: mix(FASSADE.kalk, STEIN.bruch, 0.5),
};

export const castelloMailand = klinker(quader(bauwerk(46, 13.4, 33.1, b => {
  const { F, lod } = b;
  const { rot, blass, hell, stein, schatten, dach, haube, rand, ring, blatt, figur } = MAILAND;
  const [zt, zw] = [-1.9, -3.3]; // Vorderseite des Turms und der Mauer
  const [xt, xr, zr] = [4.95, 19.25, -3.95]; // halbe Breite des Turms, Mitte der runden Türme

  /** Schmale Öffnungen des Wehrgangs unter dem Dach. */
  const scharten = (w, n, y, h) => { for (let i = 0; i < n; i++) F.rect(((i + 0.5) / n - 0.5) * w, y, 0.014, Math.min(0.44, (w / n) * 0.5), h, schatten); };
  /** Vier kleine Quader im Kreuz, wie sie überall in der Mauer sitzen. */
  const kreuz = (x, y) => { if (!lod) for (const [dx, dy] of [[-0.13, 0], [0.13, 0], [-0.13, 0.22], [0.13, 0.22]]) F.rect(x + dx, y + dy, 0.012, 0.17, 0.15, hell); };
  const bogenfenster = (x, y, w, h) => F.extrude(arch(x, w, y, h, lod ? 3 : 6), 0.012, 0.014, schatten, { caps: 'f', sides: false });

  // Die Mauern mit dem Wehrgang
  for (const s of [-1, 1]) {
    const [a, e] = [xt - 0.1, xr - 1.4];
    const w = e - a;
    b.at((s * (a + e)) / 2, 0, zw, 0, () => {
      F.box(0, 0, -1.3, w, 8.5, 2.6, rot, { skip: 'btrl' });
      b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[0.02, 0], [0.34, 0], [0.12, 2.05], [0.02, 2.05]], -w / 2, w / 2, blass, { caps: false }));
      F.box(0, 2.05, 0.07, w, 0.12, 0.16, hell, { skip: 'krl' });
      kragbogen(b, w, 20, 5.25, 1.2, 0.36, rot, schatten);
      F.box(0, 6.45, 0.17, w, 2.05, 0.38, rot, { skip: 'ktbrl' });
      b.at(0, 0, 0.36, 0, () => scharten(w, 11, 7.2, 1.05));
      F.box(0, 8.42, -1.1, w, 0.12, 3.4, dach, { skip: 'rl', bottom: true });
      b.dach(() => b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[-2.8, 8.54], [0.6, 8.54], [-1.1, 9.2]], -w / 2, w / 2, dach, { caps: false })));
      // das große Fenster neben dem runden Turm, zum Tor hin zwei kleinere
      const g = s * (w / 2 - 2.6);
      F.extrude(arch(g, 1.62, 2.35, 2.6, lod ? 4 : 8, true), 0, 0.05, hell, { caps: 'f', sides: !lod });
      F.extrude(arch(g, 1.12, 2.5, 2.16, lod ? 4 : 8, true), 0.06, 0.065, schatten, { caps: 'f', sides: false });
      if (!lod) {
        for (const x of [-0.19, 0.19]) F.rect(g + x, 2.5, 0.075, 0.07, 1.6, hell);
        F.rect(g, 3.5, 0.08, 1.12, 0.07, hell);
      }
      for (const x of [w / 2 - 6.6, w / 2 - 9.8]) {
        F.extrude(arch(s * x, 1.08, 2.6, 1.66, lod ? 3 : 6), 0, 0.03, blass, { caps: 'f', sides: false });
        F.extrude(arch(s * x, 0.76, 2.7, 1.38, lod ? 3 : 6), 0.04, 0.045, schatten, { caps: 'f', sides: false });
      }
      kreuz(s * (w / 2 - 4.7), 4.3);
      kreuz(s * (w / 2 - 8.3), 4.1);
    });
  }

  // Die runden Türme aus Steinen, die wie Diamanten geschliffen sind
  for (const s of [-1, 1]) b.at(s * xr, 0, zr, 0, () => {
    const seg = lod ? 12 : 24;
    F.cyl(0, 0, 0, 3.22, 3.16, 2.2, stein, { seg });
    F.cyl(0, 2.2, 0, 3.24, 3.24, 0.16, hell, { seg, bottom: true });
    F.cyl(0, 2.36, 0, 3.12, 3.06, 8.1, stein, { seg });
    F.cyl(0, 10.12, 0, 3.15, 3.15, 0.13, hell, { seg, bottom: true });
    const m = lod ? 12 : 24;
    const [ri, ra] = [3.05, 3.5]; // Schaft und Wehrgang
    F.cyl(0, 11.2, 0, ra, ra, 2.1, rot, { seg: m, facet: true, a0: Math.PI / m, bottom: true });
    F.cyl(0, 12.02, 0, ra + 0.06, ra + 0.06, 0.12, hell, { seg: m, facet: true, a0: Math.PI / m, bottom: true });
    rundum(b, m, ri, i => {
      if (lod && i % 2) return;
      const w = 2 * ra * Math.tan(Math.PI / m) - 0.01;
      kragbogen(b, w, 1, 10.28, 0.98, ra - ri - 0.03, rot, schatten);
    });
    rundum(b, m, ra * Math.cos(Math.PI / m), () => F.rect(0, 12.4, 0.014, lod ? 0.5 : 0.36, 0.84, schatten));
    F.cyl(0, 13.24, 0, ra + 0.34, ra + 0.34, 0.12, dach, { seg, bottom: true });
    b.dach(() => F.cyl(0, 13.36, 0, ra + 0.34, 1, 1, dach, { seg }));
    // oben ein kleiner Kranz aus Eisen, ein Knauf und die Stange
    F.lathe(0, 14.3, 0, [[0.62, 0], [0.62, 0.42], [0.42, 0.55], [0.36, 0.95], [0.16, 1.15], [0.1, 1.5]], rot, { seg: 8 });
    F.rod([0, 15.75, 0], [0, 18.2, 0], 0.04, haube, { seg: 4, caps: true });
    if (!lod) {
      b.xf([0, 14.85, 0], [0, 0, 0], 1, () => F.torus(0, 0, 0, 1.02, 0.025, haube, { seg: 14, tube: 3 }));
      rundum(b, 7, 1.02, () => F.box(0, 14.3, 0, 0.04, 0.56, 0.04, haube, { skip: 'b' }));
    }
    // das Wappen aus Marmor und die vergitterten Fenster, alle zur Straße
    b.at(0, 0, 0, s * -0.35, () => b.at(0, 0, 3.08, 0, () => {
      F.box(0, 7.4, 0.06, 1.05, 1.35, 0.14, hell, { bottom: true });
      if (lod) return;
      F.box(0, 7.62, 0.15, 0.62, 0.62, 0.06, figur, { bottom: true });
      F.box(0, 8.34, 0.15, 0.36, 0.26, 0.06, figur, { bottom: true });
    }));
    for (const [a, y] of [[0.42, 4.6], [0.42, 6.6], [0.42, 8.6], [-1.05, 5.4], [-1.05, 7.8]]) b.at(0, 0, 0, s * a, () => b.at(0, 0, 3.12, 0, () => F.box(0, y, 0, 0.5, 0.5, 0.06, schatten, { skip: 'k', bottom: true })));
  });

  // Die Torre del Filarete: der breite Torturm
  b.at(0, 0, zt, 0, () => {
    const [w, k] = [2 * xt, 0.44]; // Breite, Auskragung
    F.box(0, 0, -xt, w, 12.5, w, rot, { skip: 'tb' });
    F.box(0, 12.4, -xt, w + 2 * k, 2.9, w + 2 * k, rot, { skip: 't', bottom: true });
    F.box(0, 15.24, -xt, w + 2.24, 0.14, w + 2.24, dach, { bottom: true });
    b.dach(() => F.frust(0, 15.38, -xt, w + 2.24, w + 2.24, 5.7, 5.7, 1.16, dach, { skip: 'b' }));
    b.sides(w, w, (_, seite) => {
      const vorn = seite === 'f';
      // der Kranz aus Bögen auf Kragsteinen, vorn macht er der Nische Platz
      if (vorn) for (const s of [-1, 1]) b.at(s * 3.03, 0, 0, 0, () => kragbogen(b, 3.84, 6, 11.1, 1.3, k, rot, schatten));
      else kragbogen(b, w, 15, 11.1, 1.3, k, rot, schatten);
      b.at(0, 0, k, 0, () => scharten(w + 0.5, 9, 13.94, 1.26));
      for (const [x, y] of [[-3.95, 13.3], [-1.6, 13.3], [1.6, 13.3], [3.95, 13.3]]) if (!lod) F.rect(x, y, k + 0.012, 0.3, 0.1, hell);
      for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) bogenfenster(x, 7.75, 0.4, 0.86);
      for (const [x, y] of [[-4.4, 7.9], [-2.7, 8.3], [2.7, 8.3], [4.4, 7.9], [-3, 5.6], [3, 5.6], [-1.6, 6.5], [1.6, 6.5], [4.3, 5], [2.9, 4.2]]) kreuz(x, y);
      // helle Quader an den Ecken, unten mehr als oben
      for (const s of [-1, 1]) for (let i = 0; i < (lod ? 3 : 7); i++) {
        const q = i % 2 ? 0.62 : 1.02;
        F.rect(s * (w / 2 - q / 2 - 0.01), 0.1 + i * 0.5, 0.012, q, 0.42, i % 3 === 1 ? hell : figur);
      }
      if (!lod) for (let i = 0; i < 26; i++) F.rect(-4.5 + ((i * 3.7) % 9), 4.4 + ((i * 1.83) % 6.4), 0.01, 0.12, 0.12, schatten); // Löcher vom Gerüst
      if (!vorn) return;
      // das Tor, darüber der reitende König auf weißem Marmor, links die kleine Pforte
      F.rect(-0.95, 0, 0.014, 3.9, 3.05, figur);
      F.extrude(arch(0, 2.5, 0, 3.02, lod ? 5 : 10), 0, 0.09, hell, { caps: 'f', sides: !lod });
      F.extrude(arch(0, 2, 0, 2.72, lod ? 5 : 10), 0.1, 0.105, schatten, { caps: 'f', sides: false });
      F.extrude(arch(-2.32, 0.62, 0, 1.3, lod ? 3 : 6), 0.03, 0.035, schatten, { caps: 'f', sides: false });
      F.extrude(arch(-2.32, 0.72, 3.3, 1.2, lod ? 3 : 6), 0.02, 0.025, schatten, { caps: 'f', sides: false });
      F.rect(-2.32, 4.4, 0.03, 0.16, 1.6, schatten);
      F.extrude(arch(0, 2.36, 3.16, 3.5, lod ? 5 : 10), 0, 0.05, blass, { caps: 'f', sides: false });
      F.rect(0, 3.3, 0.06, 2, 2.75, hell);
      b.at(0, 0, 0.06, 0, () => {
        F.box(0.05, 4.42, 0.06, 0.95, 0.4, 0.12, figur, { skip: 'k', bottom: true });
        F.box(0.02, 4.8, 0.06, 0.26, 0.6, 0.12, figur, { skip: 'k' });
        if (lod) return;
        b.xf([-0.5, 4.66, 0.07], [0, 0, 0.6], 1, () => F.box(0, 0, 0, 0.24, 0.62, 0.12, figur));
        F.box(-0.86, 5.02, 0.07, 0.36, 0.2, 0.12, figur, { bottom: true });
        F.ball(0.02, 5.5, 0.06, 0.13, figur, { ws: 6, hs: 4 });
        for (const x of [-0.36, -0.18, 0.32, 0.48]) F.box(x, 3.72, 0.06, 0.1, 0.72, 0.1, figur, { skip: 'k', bottom: true });
      });
      // die Nische mit dem heiligen Ambrosius zwischen zwei gemalten Feldern
      F.extrude(arch(0, 2.2, 8.9, 3.5, lod ? 5 : 10), 0, 0.08, rand, { caps: 'f', sides: !lod });
      F.extrude(arch(0, 1.96, 9.02, 3.26, lod ? 5 : 10), 0.09, 0.095, hell, { caps: 'f', sides: false });
      F.rect(0, 9.3, 0.11, 0.96, 2, figur);
      F.extrude([[-0.62, 11.36], [0.62, 11.36], [0, 11.72]], 0.1, 0.2, hell, { caps: 'f' });
      F.box(0, 9.14, 0.2, 1.1, 0.16, 0.24, hell, { skip: 'k', bottom: true });
      F.frust(0, 9.3, 0.24, 0.62, 0.24, 0.42, 0.2, 1.3, FASSADE.weiss, { skip: 'b' });
      F.ball(0, 10.74, 0.25, 0.17, FASSADE.weiss, { ws: 6, hs: 4 });
      F.frust(0, 10.84, 0.25, 0.26, 0.16, 0.06, 0.06, 0.34, FASSADE.weiss, { bottom: true });
      if (!lod) F.rod([0.36, 9.3, 0.3], [0.36, 11.05, 0.3], 0.025, FASSADE.weiss, { seg: 4, caps: true });
      for (const s of [-1, 1]) {
        F.rect(s * 2.62, 9.1, 0.014, 2.6, 1.62, rand);
        F.rect(s * 2.62, 9.2, 0.026, 2.4, 1.42, hell);
        for (const [i, farbe] of [mix(LACK.salbei, figur, 0.25), mix(LACK.lachs, LACK.ocker, 0.35), mix(LACK.kornblume, figur, 0.35)].entries()) {
          const x = s * 2.62 + (i - 1) * 0.74;
          F.rect(x, 9.36, 0.04, 0.4, 0.84, farbe);
          if (!lod) F.rect(x + 0.16, 9.7, 0.045, 0.3, 0.62, i % 2 ? rand : mix(LACK.ocker, figur, 0.4));
        }
      }
    }, 'frkl');
  });

  // Darüber der Turm mit der Uhr, dann Glockengeschoss, Laterne und Haube
  b.at(0, 0, zt - xt, 0, () => {
    const wand = (halb, fn) => b.at(0, 0, halb, 0, () => b.sides(2 * halb, 2 * halb, fn, 'frkl'));
    F.frust(0, 16.4, 0, 5.72, 5.72, 5.42, 5.42, 3.75, rot, { skip: 'tb' });
    F.box(0, 20.5, 0, 5.9, 0.95, 5.9, rot, { skip: 't', bottom: true });
    wand(2.71, () => kragbogen(b, 5.42, 8, 19.85, 0.72, 0.23, rot, schatten));
    b.dach(() => F.box(0, 21.1, 0, 5.8, 0.08, 5.8, dach, { skip: 'b' }));
    // Zinnen mit eingeschnittener Spitze
    wand(2.95, () => {
      F.box(0, 21.45, -0.17, 5.9, 0.02, 0.34, rot, { skip: 'b' });
      const n = 6;
      for (let i = 0; i < n; i++) {
        if (i === n - 1) continue; // die letzte Zinne steht schon auf der nächsten Seite
        const x = (i / (n - 1) - 0.5) * (5.9 - 0.56);
        F.extrude([[x - 0.28, 21.45], [x + 0.28, 21.45], [x + 0.28, 22.55], [x, 22.24], [x - 0.28, 22.55]], i ? -0.34 : -0.56, 0, rot, { caps: 'fb' });
      }
    });
    wand(2.76, (_, seite) => {
      if (seite === 'r' || seite === 'l') {
        // (die Wand läuft hier noch schräg zu und steht unten 6 cm weiter vorn)
        b.at(0, 0, 0.06, 0, () => { for (const x of [-1.3, 1.3]) bogenfenster(x, 17.6, 0.4, 0.9); });
        return;
      }
      // die große Uhr: Zifferblatt mit Sonne, darum ein Kranz mit zwölf runden Scheiben, oben ein kleines Dach
      F.box(0, 17.45, 0.04, 2.62, 2.62, 0.16, hell, { bottom: true });
      b.at(0, 18.76, 0.12, 0, () => {
        const seg = lod ? 12 : 24;
        if (!lod) for (let i = 0; i < 9; i++) F.rect((i - 4) * 0.27, i % 2 ? 1.16 : 1.05, 0.012, 0.15, 0.13, rand);
        F.disc(0, 0, 0.03, 1.27, ring, { seg });
        F.disc(0, 0, 0.045, 1, blatt, { seg });
        F.disc(0, 0, 0.06, 0.62, hell, { seg: lod ? 8 : 16 });
        F.disc(0, 0, 0.075, 0.34, LACK.ocker, { seg: lod ? 6 : 10 });
        if (!lod) for (let i = 0; i < 12; i++) b.xf([0, 0, 0.07], [0, 0, (i * TAU) / 12], 1, () => {
          F.disc(0, 1.135, 0, 0.095, mix(P.patina, FASSADE.kalk, 0.45), { seg: 8 });
          b.xf([0, 0.42, 0.002], [0, 0, 0], 1, () => F.extrude([[-0.07, -0.12], [0.07, -0.12], [0.02, 0.15]], 0, 0.004, LACK.ocker, { caps: 'f', sides: false }));
        });
        for (const [a, l] of [[-2.35, 0.62], [-1.15, 0.92]]) b.xf([0, 0, 0.09], [0, 0, a], 1, () => F.rect(0, -0.16, 0, 0.09, l + 0.16, P.ink));
      });
      b.dach(() => F.extrude([[-1.68, 20.32], [1.68, 20.32], [1.5, 20.62], [-1.5, 20.62]], 0.2, 0.86, haube, { caps: 'fb' }));
    });
    // der weiße Streifen mit den roten Zacken
    F.box(0, 21.1, 0, 3.96, 1.5, 3.96, rot, { skip: 'tb' });
    F.box(0, 22.55, 0, 4.1, 0.62, 4.1, hell, { bottom: true });
    F.box(0, 23.17, 0, 4.24, 0.16, 4.24, rot, { bottom: true });
    if (!lod) wand(2.05, () => { for (let i = 0; i < 10; i++) F.extrude([[(i - 5) * 0.4 + 0.03, 22.66], [(i - 4) * 0.4 - 0.03, 22.66], [(i - 4.5) * 0.4, 23.04]], 0.01, 0.014, rand, { caps: 'f', sides: false }); });
    // das Geschoss mit der Glocke
    F.frust(0, 23.33, 0, 3.62, 3.62, 3.44, 3.44, 2.8, rot, { skip: 'tb' });
    wand(1.8, () => {
      F.extrude(arch(0, 1.1, 23.9, 1.75, lod ? 4 : 8), 0, 0.02, schatten, { caps: 'f', sides: false });
      b.at(0, 0, 0, 0, () => F.extrude(bogenrand(1.1, 25.1, 0.2, lod ? 4 : 8), 0, 0.05, blass, { caps: 'f', sides: !lod }));
      if (lod) return;
      F.extrude([[-0.3, 24.3], [0.3, 24.3], [0.2, 24.5], [0.15, 24.86], [0, 24.98], [-0.15, 24.86], [-0.2, 24.5]], 0.03, 0.034, mix(P.patina, FASSADE.beton, 0.5), { caps: 'f', sides: false });
      F.rect(0, 23.9, 0.03, 1.1, 0.12, haube);
      for (const x of [-1.2, 1.2]) kreuz(x, 25.6);
    });
    F.box(0, 26.1, 0, 3.56, 0.5, 3.56, hell, { skip: 't', bottom: true });
    if (!lod) wand(1.78, () => { for (let i = 0; i < 18; i++) if (i !== 8 && i !== 12) F.rect((i - 8.5) * 0.17, 26.24, 0.012, 0.09, 0.2, schatten); }); // die Schrift, nur angedeutet
    F.box(0, 26.6, 0, 3.94, 0.32, 3.94, rot, { bottom: true });
    if (!lod) for (const x of [-1, 1]) for (const z of [-1, 1]) F.ball(x * 1.78, 27.06, z * 1.78, 0.15, hell, { ws: 6, hs: 4 });
    // die achteckige Laterne: Pfeiler und Bögen, dazwischen sieht man den Himmel
    const r = 1.42;
    if (lod) {
      loft(F, [[achteck(r - 0.06), 26.92], [achteck(r - 0.06), 29]], rot, { top: false });
      rundum(b, 8, (r - 0.06) * FLACH, () => F.rect(0, 27.1, 0.014, 0.5, 1.5, P.skyHorizon));
    } else rundum(b, 8, r * FLACH, () => {
      const s = r * 2 * Math.sin(Math.PI / 8);
      const pts = [[s / 2, 26.86], [s / 2, 28.95], [-s / 2, 28.95], [-s / 2, 26.86]];
      for (let k = 0; k <= 6; k++) pts.push([-Math.cos((k / 6) * Math.PI) * 0.31, k % 6 ? 28.22 + Math.sin((k / 6) * Math.PI) * 0.31 : 26.86]);
      F.extrude(pts, -0.2, 0, rot, { caps: 'fb' });
      F.rect(0, 28.6, 0.012, s - 0.2, 0.12, hell);
    });
    loft(F, [[achteck(r + 0.02), 28.93], [achteck(r + 0.02), 29.35]], hell, { bottom: true, top: false });
    loft(F, [[achteck(r + 0.06), 29.35], [achteck(r + 0.16), 29.55], [achteck(r + 0.16), 29.7]], rot, { bottom: true });
    b.dach(() => F.lathe(0, 29.7, 0, [[1.3, 0], [1.3, 0.55], [1.18, 1.05], [0.88, 1.55], [0.46, 1.92], [0.14, 2.06]], haube, { seg: 8, a0: TAU / 16, crease: 0.5 }));
    F.lathe(0, 31.7, 0, [[0.2, 0], [0.09, 0.16], [0.05, 0.4]], figur, { seg: 6 });
    F.ball(0, 32.3, 0, 0.21, haube, { ws: 8, hs: 5 });
    F.rod([0, 32.45, 0], [0, 33.1, 0], 0.03, haube, { seg: 4, caps: true });
  });

  // drei Fahnen vor der rechten Mauer: Europa, Italien und Mailand
  for (const [x, streifen] of [[7.4, [[0.96, P.signBlue]]], [8.5, [[0.32, P.signGreen], [0.32, FASSADE.weiss], [0.32, P.red]]], [9.6, [[0.4, FASSADE.weiss], [0.16, P.red], [0.4, FASSADE.weiss]]]]) {
    F.cyl(x, 0, -1.5, 0.06, 0.04, 5.6, P.frame, { seg: 5 });
    F.box(x, 0, -1.5, 0.5, 0.2, 0.5, figur, { skip: 'b' });
    let l = x + 0.05;
    for (const [w, farbe] of streifen) {
      F.box(l + w / 2, 4.75, -1.5, w, 0.7, 0.03, farbe, { bottom: true });
      l += w;
    }
    if (x > 9) F.box(x + 0.53, 5.02, -1.5, 0.96, 0.16, 0.045, P.red, { bottom: true });
  }
}), MAILAND.stein), MAILAND.rot, MAILAND.blass);

// Aachen, das Rathaus vom Markt, vor ihm der Karlsbrunnen: fünf Felder mit je drei Achsen zwischen schlanken Pfeilern, oben je zwei
// Herrscher über dem Fenster, in der Mitte das Portal über der Treppe. Rechts endet das Haus rund im Marktturm aus Bruchstein, links
// hinten steht der Granusturm. Maßstab gut 0,5. Von den Figuren sind nur die Umrisse da, die Rückseite zum Katschhof fehlt.
const AACHEN = {
  stein: mix(FASSADE.muschel, STEIN.kalk, 0.22), hell: mix(FASSADE.kalk, FASSADE.travertin, 0.4), russ: mix(STEIN.bruch, FASSADE.nussbaum, 0.28), sockel: mix(STEIN.bruch, P.ink, 0.5), feld: mix(FASSADE.nussbaum, P.ink, 0.62), glas: mix(P.glassDark, P.ink, 0.72), bruch: mix(STEIN.bruch, FASSADE.sandstein, 0.22),
  dach: mix(DECKE.schiefer, LACK.taube, 0.35), blei: mix(LACK.taube, DECKE.blech, 0.35), haube: mix(DECKE.schiefer, P.ink, 0.5), rot: FASSADE.dunkelrot, uhr: P.ink, gold: P.gold,
};

export const rathausAachen = bruchstein(quader(bauwerk(41, 14, 35.8, b => {
  const { F, G, lod } = b;
  const { stein, hell, russ, sockel, feld, glas, bruch, dach, blei, haube: spitz, rot, uhr, gold } = AACHEN;
  const [x0, x1, zf, zh] = [-19.4, 12.6, -3.1, -13.5]; // Hausfront von links bis rechts, vorn und hinten
  const joch = (x1 - x0) / 5;
  const [r, zr] = [(zf - zh) / 2, (zf + zh) / 2]; // der runde Marktturm nimmt die ganze Tiefe ein

  /** Figur auf einer Konsole vor der Wand. */
  const figur = (x, y, h, z = 0.12) => {
    F.frust(x, y, z, h * 0.34, 0.18, h * 0.24, 0.14, h * 0.78, hell, { skip: 'b' });
    if (!lod) F.box(x, y + h * 0.78, z, h * 0.16, h * 0.2, 0.14, hell, { skip: 'b' });
  };
  /** Ein Feld mit zwei dunklen Nischen nebeneinander, darin Figuren oder Reliefs. */
  const nischen = (x, y, w, h, figuren) => {
    F.rect(x, y, 0.014, w, h, feld);
    if (lod) {
      if (figuren) for (const s of [-1, 1]) F.rect(x + s * w * 0.25, y + 0.2, 0.05, w * 0.22, h * 0.55, hell);
      return;
    }
    F.rect(x, y, 0.03, 0.09, h, russ);
    for (const s of [-1, 1]) {
      const m = x + s * w * 0.26;
      if (figuren) {
        F.box(m, y + 0.12, 0.12, 0.34, 0.16, 0.22, russ, { skip: 'k', bottom: true });
        figur(m, y + 0.28, h * 0.5);
        F.frust(m, y + h * 0.7, 0.12, 0.38, 0.22, 0.2, 0.12, h * 0.24, russ, { bottom: true });
      } else {
        F.rect(m, y + 0.14, 0.03, w * 0.3, h - 0.3, russ);
        F.disc(m, y + h * 0.48, 0.045, w * 0.12, stein, { seg: 6 });
      }
    }
  };
  /** Fenster mit Kreuzen aus Stein: zwei Bahnen, reihen übereinander. */
  const fenster = (x, y, w, h, reihen, licht) => {
    F.rect(x, y - 0.1, 0.012, w + 0.24, h + 0.2, hell);
    G.rect(x, y, 0.026, w, h, glas, { licht });
    if (lod) return;
    F.rect(x, y, 0.045, 0.1, h, hell);
    for (let i = 1; i < reihen; i++) F.rect(x, y + (h * i) / reihen - 0.05, 0.048, w, 0.1, hell);
  };
  const zinne = (x, z, w, d = 0.4) => F.box(x, 15.62, z, w, 0.8, d, stein, { skip: 'b' });
  /** Dachgaube mit rotem Laden und spitzem Dach auf der Dachfläche z = lage(y). */
  const gaube = (x, y, w, lage) => {
    const z = lage(y);
    const h = w * 0.8;
    const t = lage(y) - lage(y + h) + 0.1;
    F.box(x, y, z - t / 2 + 0.14, w, h, t, rot, { skip: 'kb' });
    if (!lod) F.box(x, y + h * 0.42, z + 0.15, w * 0.84, 0.05, 0.02, feld, { bottom: true });
    b.dach(() => F.frust(x, y + h, z - t / 2 + 0.16, w * 1.24, t + 0.2, 0.04, 0.04, w * 1.05, spitz, { bottom: true }));
  };

  // Das Haus und sein steiles Dach
  F.box((x0 + x1) / 2, 0, zr, x1 - x0, 15.6, zf - zh, stein, { skip: 'br' });
  b.dach(() => F.box((x0 + x1) / 2, 15.2, zr, x1 - x0 - 0.7, 0.12, zf - zh - 0.7, dach, { skip: 'b' }));
  const [yf, first] = [15.3, 22];
  const lage = y => zf - 0.8 - ((y - yf) / (first - yf)) * (zf - 0.8 - zr);
  const [ra, re] = [x0 + 1.3, x1 - 0.4]; // Traufe
  const [fa, fe] = [ra + 4.8, re - 4.2]; // First, an beiden Enden abgewalmt
  b.dach(() => {
    const [v, h] = [zf - 0.8, zh + 0.8];
    F.quad([ra, yf, v], [re, yf, v], [fe, first, zr], [fa, first, zr], dach);
    F.quad([re, yf, h], [ra, yf, h], [fa, first, zr], [fe, first, zr], dach);
    F.tri([ra, yf, h], [ra, yf, v], [fa, first, zr], dach);
    F.tri([re, yf, v], [re, yf, h], [fe, first, zr], dach);
  });
  for (let i = 0; i < 5; i++) gaube(x0 + joch * (i + 0.52), 16.2, 0.92, lage);
  if (!lod) for (let i = 0; i < 6; i++) gaube(x0 + 6.4 + i * 3.8, 18.5, 0.62, lage);
  if (!lod) for (let i = 0; i < 5; i++) gaube(x0 + 8.7 + i * 3.75, 20.1, 0.52, lage);
  for (const x of [fa + 1.4, fa + 11.8]) F.box(x, first - 0.6, zr, 1.15, 1.4, 0.9, dach, { skip: 'b' });

  // Die Front: je Feld drei Achsen
  b.at(0, 0, zf, 0, () => {
    const mitte = (x0 + x1) / 2;
    const breit = x1 - x0;
    F.box(mitte, 0, 0.1, breit, 2.72, 0.2, sockel, { skip: 'kb' });
    F.box(mitte, 2.72, 0.12, breit, 0.14, 0.24, hell, { skip: 'k' });
    F.box(mitte, 8.52, 0.08, breit, 0.14, 0.16, hell, { skip: 'k', bottom: true });
    F.box(mitte, 14.86, 0.12, breit, 0.3, 0.24, stein, { skip: 'k', bottom: true });
    F.box(mitte, 15.16, 0.1, breit, 0.46, 0.3, russ, { skip: 'k', bottom: true });
    // unten sitzt der Ruß in den Steinen, einzelne sind ausgetauscht und hell
    F.rect(mitte, 2.86, 0.007, breit, 5.7, russ);
    if (!lod) for (let i = 0; i < 70; i++) {
      const [q, y] = [(i * 0.618) % 1, 3 + ((i * 2.37) % 5.2)];
      F.rect(x0 + 0.5 + q * (breit - 1), y, 0.01, 0.42, 0.26, i % 3 ? stein : hell);
      F.rect(x0 + 0.5 + ((q + 0.31) % 1) * (breit - 1), y + 5.7, 0.01, 0.42, 0.26, i % 3 ? russ : hell);
    }
    if (!lod) for (let i = 0; i < 80; i++) F.extrude(arch(x0 + (i + 0.5) * (breit / 80), 0.26, 14.56, 0.26, 3), 0.012, 0.014, feld, { caps: 'f', sides: false });
    for (let i = 0; i < 5; i++) {
      const m = x0 + joch * (i + 0.5);
      for (const [k, dx] of [-1.75, 0, 1.75].entries()) {
        const x = m + dx;
        nischen(x, 11.98, 1.16, 2.42, true);
        fenster(x, 8.86, 1.16, 2.96, 2, b.brennt(i * 3 + k, 8));
        if (i === 2 && k === 1) continue; // das Portal
        nischen(x, 7.2, 1.16, 1.08, false);
        nischen(x, 6.02, 1.16, 0.86, false);
        fenster(x, 3.5, 1.16, 2.42, 2, b.brennt(i * 3 + k, 3));
      }
      // Zinnen mit kleinen Nischen
      const n = lod ? 3 : 6;
      for (let k = 0; k < n; k++) {
        const x = m + ((k + 0.5) / n - 0.5) * joch;
        zinne(x, 0.05, lod ? 1.05 : 0.56);
        if (!lod) F.rect(x, 15.68, 0.264, 0.26, 0.6, feld);
      }
    }
    // die Pfeiler zwischen den Feldern: Figurenpaare unter Baldachinen, oben eine Fiale
    for (let i = 1; i <= 5; i++) {
      const x = x0 + joch * i - (i === 5 ? 0.3 : 0);
      F.box(x, 0, 0.26, 0.78, 5.5, 0.5, i % 2 ? stein : russ, { skip: 'kb' });
      F.box(x, 5.5, 0.17, 0.56, 9.4, 0.32, stein, { skip: 'kb' });
      for (const [y, h] of [[5.7, 1.35], [10.3, 1.45]]) {
        F.box(x, y - 0.3, 0.38, 0.86, 0.3, 0.44, russ, { skip: 'k', bottom: true });
        for (const s of [-1, 1]) figur(x + s * 0.22, y, h, 0.44);
        F.frust(x, y + h + 0.16, 0.36, 0.86, 0.42, 0.24, 0.16, 1.15, russ, { bottom: true });
      }
      F.box(x, 14.8, 0.2, 0.72, 1.75, 0.5, stein, { skip: 'b', bottom: true });
      F.frust(x, 16.55, 0.2, 0.44, 0.4, 0.06, 0.06, 2.55, russ, { skip: 'b' });
      if (!lod) F.box(x, 18.75, 0.2, 0.3, 0.12, 0.3, russ, { bottom: true });
    }
    // unten kleine Fenster und Türen des Ratskellers
    for (const [x, w, h, y] of [[1.15, 0.95, 2.1, 0], [2.35, 0.42, 1.2, 0.95], [2.9, 0.42, 1.2, 0.95], [4.05, 0.42, 1.2, 0.95], [4.6, 0.42, 1.2, 0.95], [26.8, 0.9, 1.1, 0.95], [28.6, 0.98, 2.1, 0], [30.2, 0.5, 1.4, 0.6]]) F.rect(x0 + x, y, 0.212, w, h, feld);
  });

  // Portal mit der Figurengruppe unter dem Giebel, davor die Treppe
  b.at(x0 + joch * 2.5, 0, zf, 0, () => {
    F.box(0, 2.86, 0.1, 1.62, 2.3, 0.2, hell, { skip: 'k' });
    F.extrude(arch(0, 1.2, 2.86, 2.06, lod ? 3 : 6), 0.21, 0.215, feld, { caps: 'f', sides: false });
    F.box(0, 5.2, 0.3, 1.9, 0.34, 0.6, hell, { skip: 'k', bottom: true });
    F.extrude(arch(0, 1.2, 5.54, 1.9, lod ? 4 : 8, true), 0.02, 0.05, feld, { caps: 'f', sides: false });
    F.extrude([[-0.82, 6.5], [-0.6, 6.5], [0, 8.05], [0.6, 6.5], [0.82, 6.5], [0, 8.5]], 0.05, 0.42, hell, { caps: 'f' });
    figur(0, 5.54, 1.5, 0.3);
    for (const s of [-1, 1]) {
      figur(s * 0.72, 5.54, 1.15, 0.34);
      F.box(s * 0.78, 6.86, 0.24, 0.24, 0.6, 0.24, hell, { skip: 'kb', bottom: true });
      F.frust(s * 0.78, 7.46, 0.24, 0.24, 0.24, 0.04, 0.04, 0.8, hell, { skip: 'b' });
    }
    // der Podest springt in der Mitte vor, auf beiden Seiten geht es zu einem Absatz und dann nach vorn hinunter
    const [h0, h1] = [2.7, 1.35];
    const gelaender = (xa, xe, z, ya, ye) => {
      const l = Math.hypot(xe - xa, ye - ya);
      const n = Math.max(2, Math.round(l / (lod ? 0.9 : 0.3)));
      b.xf([(xa + xe) / 2, (ya + ye) / 2 + 0.86, z], [0, 0, Math.atan2(ye - ya, xe - xa)], 1, () => F.box(0, 0, 0, l, 0.14, 0.26, hell, { bottom: true }));
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n;
        F.box(xa + (xe - xa) * q, ya + (ye - ya) * q - 0.04, z, lod ? 0.4 : 0.13, 0.94, 0.13, hell, { skip: 'tb' });
      }
    };
    F.box(0, 0, 1.1, 8, h0, 1.8, stein, { skip: 'bk' });
    F.extrude([[-1.8, -1.95], [1.8, -1.95], [1.2, -2.75], [-1.2, -2.75]].map(([x, z]) => [x, z]), 0, 0, stein, { caps: false, sides: false });
    loft(F, [[[[-1.8, 1.9], [1.8, 1.9], [1.15, 2.7], [-1.15, 2.7]].reverse(), 0], [[[-1.8, 1.9], [1.8, 1.9], [1.15, 2.7], [-1.15, 2.7]].reverse(), h0]], stein);
    F.rect(0, 0, 2.714, 0.9, 1.9, russ);
    for (const s of [-1, 1]) {
      gelaender(s * 1.95, s * 3.9, 1.86, h0, h0);
      gelaender(s * 0.02, s * 1.05, 2.56, h0, h0);
      for (const [x, z] of [[1.8, 1.86], [1.12, 2.56], [3.98, 1.86]]) {
        F.box(s * x, 0, z, 0.36, h0 + 1.1, 0.34, russ, { skip: 'b' });
        F.frust(s * x, h0 + 1.1, z, 0.36, 0.34, 0.1, 0.1, 0.24, hell, { skip: 'b' });
      }
      for (const x of [2.5, 3.3]) if (!lod) F.rect(s * x, 1.2, 2.014, 0.2, 0.5, feld);
      // der obere Lauf, der Absatz und der untere Lauf zur Straße
      for (let i = 0; i < 5; i++) F.box(s * (4 + (i + 0.5) * 0.42), 0, 1.1, 0.42, h0 - (i + 1) * 0.225, 1.8, stein, { skip: s > 0 ? 'bkl' : 'bkr' });
      gelaender(s * 4.16, s * 6, 1.86, h0 - 0.1, h1);
      F.box(s * 7.2, 0, 1.1, 2.2, h1, 1.8, stein, { skip: 'bk' });
      for (let i = 0; i < 4; i++) F.box(s * 7.2, 0, 2 + (i + 0.5) * 0.24, 1.8, h1 - (i + 1) * 0.27, 0.24, stein, { skip: 'bk' });
      for (const x of [6.2, 8.2]) F.box(s * x, 0, 2.42, 0.24, h1 + 0.5, 0.86, hell, { skip: 'b' });
      gelaender(s * 8.2, s * 8.24, 1.6, h1, h1);
    }
  });

  // Links die Ecke mit ihrem Türmchen, dahinter der Granusturm
  b.at(x0 + 0.3, 0, zf - 0.3, 0, () => {
    loft(F, [[achteck(0.84), 0], [achteck(0.84), 17.2]], stein, { top: false });
    for (const y of [2.72, 8.52, 14.9]) loft(F, [[achteck(0.95), y], [achteck(0.95), y + 0.2]], hell, { bottom: true });
    loft(F, [[achteck(0.98), 17.1], [achteck(0.98), 17.5]], russ, { bottom: true });
    b.dach(() => loft(F, [[achteck(0.94), 17.5], [achteck(0.05), 23.2]], dach));
    F.lathe(0, 23, 0, [[0.05, 0], [0.18, 0.3], [0.05, 0.55], [0.03, 0.8]], gold, { seg: 6 });
  });
  b.at(x0 + 2.1, 0, zf - 1.5, 0, () => {
    F.box(0, 15.2, 0, 1.1, 1.9, 1.1, stein, { skip: 'b' });
    b.dach(() => F.frust(0, 17.1, 0, 1.3, 1.3, 0.05, 0.05, 2.7, dach, { bottom: true }));
  });
  // Die Schmalseite links: Bruchstein mit wenigen Fenstern
  b.at(x0, 0, zr, -Math.PI / 2, () => {
    for (const x of [-2.6, 0.6]) for (const y of [4, 9]) fenster(x, y, 1.1, 2.6, 2, b.brennt(x, y));
    F.box(0, 15.16, 0.1, zf - zh, 0.46, 0.2, russ, { skip: 'k', bottom: true });
    for (let i = 0; i < 5; i++) zinne((i - 2.4) * 1.9, -0.1, 0.9);
  });
  /** Turmhaube: geschweiftes Schieferdach, achteckige Laterne aus Blei, Kranz mit Zinnen und Spitze. y: Fuß, r: Laterne, spitze: Höhe. */
  const haube = (profil, y, rl, h, spitze, seg) => {
    b.dach(() => F.lathe(0, 0, 0, profil, dach, { seg: lod ? 8 : seg, a0: TAU / 16, bottom: true }));
    const k = h * 0.36; // unten mit Pfeilern besetzt, darüber die offenen Bögen
    loft(F, [[achteck(rl * 1.06), y], [achteck(rl), y + k]], dach);
    if (!lod) rundum(b, 8, rl * 1.02, i => { F.box(0, y, 0, 0.26, k * (i % 2 ? 0.8 : 1), 0.3, blei, { skip: 'b' }); }, TAU / 16);
    loft(F, [[achteck(rl * 1.08), y + k], [achteck(rl * 1.08), y + k + 0.3]], blei, { bottom: true });
    loft(F, [[achteck(rl * 0.7), y + k + 0.3], [achteck(rl * 0.7), y + h]], feld, { top: false });
    rundum(b, 8, rl * 0.93, () => F.box(0, y + k + 0.3, 0, 0.24, h - k - 0.3, 0.24, blei, { skip: 'tb' }), TAU / 16);
    if (!lod) rundum(b, 8, rl * 0.93 * FLACH, () => {
      const w = rl * 1.86 * Math.sin(Math.PI / 8);
      F.rect(0, y + h - 0.42, 0.02, w, 0.42, blei);
      F.box(0, y + k + 0.3, 0, 0.1, h - k - 0.7, 0.1, blei, { skip: 'tb' });
    });
    loft(F, [[achteck(rl * 1.02), y + h - 0.04], [achteck(rl * 1.26), y + h + 0.36], [achteck(rl * 1.26), y + h + 0.86]], blei, { bottom: true });
    rundum(b, 8, rl * 1.22, () => F.box(0, y + h + 0.86, 0, 0.42, 0.46, 0.3, blei, { bottom: true }), TAU / 16);
    if (!lod) rundum(b, 8, rl * 1.26 * FLACH, () => F.box(0, y + h + 0.86, -0.13, 0.36, 0.4, 0.22, blei, { skip: 'b' }));
    b.dach(() => loft(F, [[achteck(rl * 0.86), y + h + 0.8], [achteck(0.07), spitze]], dach));
    // die Kreuzblume
    F.rod([0, spitze - 0.1, 0], [0, spitze + 1.75, 0], 0.05, blei, { seg: 4, caps: true });
    for (const [q, m] of [[0.5, 0.26], [0.95, 0.34], [1.3, 0.2]]) if (!lod || m > 0.3) F.lathe(0, spitze + q - 0.1, 0, [[0.05, 0], [m, 0.1], [m, 0.2], [0.05, 0.3]], blei, { seg: 5 });
  };
  b.at(x0 + 3, 0, zh + 3, 0, () => {
    F.box(0, 15, 0, 5.4, 2.1, 5.4, bruch, { skip: 'b' });
    haube([[2.9, 17.1], [2.5, 18.4], [2, 19.8], [1.6, 21.2]], 21, 1.5, 3.9, 30.4, 12);
  });

  // Rechts der runde Marktturm aus Bruchstein
  b.at(x1, 0, zr, 0, () => {
    const seg = lod ? 16 : 32;
    F.cyl(0, 0, 0, r, r, 14.6, bruch, { seg });
    F.cyl(0, 14.5, 0, r + 0.2, r + 0.2, 0.42, russ, { seg, bottom: true });
    F.cyl(0, 14.92, 0, r + 0.12, r + 0.12, 0.72, stein, { seg });
    const n = lod ? 11 : 18;
    for (let i = 0; i < n; i++) b.at(0, 0, 0, ((i + 0.5) / n) * Math.PI, () => zinne(0, r - 0.1, lod ? 0.9 : 0.6, 0.44));
    b.at(0, 0, 0, 0, () => haube([[r - 0.6, 15.6], [3.7, 17.4], [2.7, 19.2], [2, 20.9]], 20.7, 1.85, 6.4, 33.4, 24));
    if (!lod) gaube(-0.4, 17.4, 0.78, y => 3.72 - (y - 17.4) / 1.8); // (die Haube wird nach oben schmaler)
    for (const [a, y] of [[1.35, 11.2], [1.75, 6.4], [2.1, 11.2]]) b.at(0, 0, 0, a, () => b.at(0, 0, r, 0, () => F.box(0, y, 0, 0.42, 1, 0.08, feld, { skip: 'k', bottom: true })));
  });
  // davor der Anbau mit der Uhr …
  b.at(x1 + 1.85, 0, zf + 0.16, 0, () => {
    F.box(0, 0, -1.6, 3.1, 11.6, 3.2, hell, { skip: 'bk' });
    F.box(0, 0, 0.05, 3.16, 2.7, 0.16, sockel, { skip: 'kb' });
    F.box(0, 7.7, 0.06, 3.2, 0.14, 0.14, stein, { skip: 'k', bottom: true });
    F.box(0, 11.5, -1.5, 3.36, 0.16, 3.4, stein, { skip: 'k', bottom: true });
    b.dach(() => b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[-3, 11.66], [0.22, 11.66], [-2, 13.7], [-3, 13.7]], -1.66, 1.66, dach)));
    // (die Uhr sitzt nur vorn: Rechts steckt die halbe Seite im runden Turm)
    b.at(0, 0, 0, 0, () => b.sides(3.1, 3.2, () => {
      F.rect(0, 9.55, 0.014, 1.66, 1.66, russ);
      G.rect(0, 9.67, 0.03, 1.42, 1.42, uhr);
      if (lod) G.disc(0, 10.38, 0.04, 0.5, gold, { seg: 8 });
      else {
        for (let i = 0; i < 12; i++) b.xf([0, 10.38, 0.045], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, 0.44, 0, 0.07, 0.17, gold));
        for (const [a, l] of [[-0.12, 0.34], [-1.6, 0.44]]) b.xf([0, 10.38, 0.05], [0, 0, a], 1, () => G.rect(0, 0, 0, 0.07, l, gold));
      }
    }, 'f'));
    for (const [y, h] of [[8.4, 0.6], [6.4, 0.7], [4.7, 0.6]]) F.rect(0.1, y, 0.014, 0.34, h, feld);
    F.extrude(arch(0, 1.7, 2.9, 1.5, lod ? 4 : 8, true), 0, 0.06, stein, { caps: 'f', sides: !lod });
    F.rect(0, 3.02, 0.07, 1.3, 0.72, russ);
  });
  // … und das gotische Tor
  b.at(x1 + 5.2, 0, zf - 0.95, 0, () => {
    F.box(0, 0, -2.1, 3.9, 6.5, 4.2, hell, { skip: 'bk' });
    F.box(0, 6.42, -2, 4.1, 0.14, 4.4, stein, { skip: 'k', bottom: true });
    b.dach(() => F.frust(0, 6.56, -2.1, 4.2, 4.5, 2.6, 1.6, 2, dach, { bottom: true }));
    F.extrude(arch(0.1, 2.3, 0, 4.7, lod ? 6 : 12, true), 0, 0.12, stein, { caps: 'f', sides: !lod });
    F.extrude(arch(0.1, 1.86, 2.5, 2, lod ? 6 : 12, true), 0.125, 0.13, feld, { caps: 'f', sides: false });
    F.rect(0.1, 0, 0.13, 1.66, 2.3, feld);
    F.extrude([[-1.35, 3.7], [-1.12, 3.7], [0.1, 5.9], [1.32, 3.7], [1.55, 3.7], [0.1, 6.35]], 0.02, 0.2, hell, { caps: 'f' });
    F.frust(0.1, 6.2, 0.1, 0.24, 0.24, 0.05, 0.05, 1.1, stein, { bottom: true });
    if (!lod) figur(0.1, 2.6, 1.3, 0.2);
    for (const s of [-1, 1]) F.box(s * 1.8, 0, 0.12, 0.42, 5.4, 0.36, stein, { skip: 'kb' });
  });
}), AACHEN.stein, AACHEN.hell, AACHEN.sockel, AACHEN.russ), AACHEN.bruch);

// Salzburg, der Dom vom Residenzplatz, vor ihm der Residenzbrunnen: links das Querhaus, das zum Platz hin rund endet, darüber die
// achteckige Kuppel aus Kupfer, dann das Langhaus mit vier Achsen und rechts einer der beiden Türme aus hellem Marmor. Der zweite Turm
// steht dahinter. Maßstab 0,45. Die Schauseite zum Domplatz sieht man von hier nicht, sie fehlt, ebenso das südliche Querhaus.
const SALZBURG = {
  stein: mix(mix(FASSADE.kalk, STEIN.bruch, 0.42), FASSADE.kiesel, 0.5), sims: mix(FASSADE.muschel, FASSADE.kiesel, 0.6), marmor: mix(FASSADE.kiesel, FASSADE.weiss, 0.6), schatten: mix(FASSADE.kiesel, FASSADE.kalk, 0.6), rahmen: FASSADE.weiss, glas: mix(P.glassDark, P.ink, 0.72), tief: mix(FASSADE.anthrazit, P.ink, 0.6),
  kupfer: mix(DECKE.kupfer, LACK.tuerkis, 0.3), gruen: mix(DECKE.kupfer, P.patina, 0.55), dach: mix(DECKE.zinn, DECKE.anthrazit, 0.5), gold: P.gold,
};

export const domSalzburg = quader(bauwerk(46, 17.2, 36.6, b => {
  const { F, G, lod } = b;
  const { stein, sims, marmor, schatten, rahmen, glas, tief, kupfer, gruen, dach, gold } = SALZBURG;
  const [xq, zq, rq] = [-11, -7.1, 5.95]; // Mitte und Halbmesser des runden Querhauses
  const [zs, zl, zh] = [-6.6, -9.2, -17]; // Wand des Seitenschiffs, Wand des Langhauses, Rückseite

  /** Doppelfenster in weißem Rahmen; rund: oben mit Bogen. */
  const doppel = (x, y, w, h, licht, rund = false, dick = 0.09) => {
    const n = lod ? 4 : 8;
    if (rund) F.extrude(arch(x, w, y, h, n), 0, dick, rahmen, { caps: 'f', sides: !lod });
    else F.box(x, y, dick / 2, w, h, dick, rahmen, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) G.rect(x + s * w * 0.2, y + 0.24, dick + 0.012, w * 0.33, h - (rund ? w * 0.36 : 0.46), glas, { licht });
    if (lod) return;
    for (let i = 1; i < 4; i++) F.rect(x, y + 0.24 + (i * (h - 0.6)) / 4, dick + 0.02, w * 0.73, 0.045, tief);
  };
  /** Halbrundes Fenster in weißem Rahmen. */
  const lunette = (x, y, w, h, licht, dick = 0.09) => {
    const n = lod ? 4 : 10;
    F.extrude(arch(x, w, y, h, n), 0, dick, rahmen, { caps: 'f', sides: !lod });
    G.extrude(arch(x, w - 0.5, y + 0.24, h - 0.48, n), dick + 0.01, dick + 0.014, glas, { caps: 'f', sides: false, licht });
    if (!lod) for (let i = -2; i <= 2; i++) F.rect(x + i * (w / 7), y + 0.24, dick + 0.02, 0.045, h - 0.52 - Math.abs(i) * 0.1, tief);
  };
  /** Ochsenauge: liegendes Oval mit weißem Rand. */
  const oval = (x, y, w, h, dick = 0.05) => {
    for (const [q, farbe, z] of [[1, rahmen, dick], [0.7, glas, dick + 0.015]]) b.xf([x, y, z], [0, 0, 0], [w * q, h * q, 1], () => F.disc(0, 0, 0, 0.5, farbe, { seg: lod ? 8 : 16 }));
  };
  const rundherum = (cx, cz, r, a, fn) => b.at(cx, 0, cz, a, () => b.at(0, 0, r, 0, fn));

  // Der Chor links hinten, ebenfalls rund, davor ein niedriger Anbau
  const seg = lod ? 18 : 40;
  F.cyl(-17.1, 0, -11, 5.85, 5.85, 15.1, stein, { seg });
  F.cyl(-17.1, 15.05, -11, 6.15, 6.15, 0.42, sims, { seg, bottom: true });
  b.dach(() => F.cyl(-17.1, 15.47, -11, 6.1, 0.6, 1.3, kupfer, { seg }));
  for (const a of [-0.42, -1.25, -2.1]) rundherum(-17.1, -11, 5.8, a, () => oval(0, 13.2, 1.5, 0.95, 0.12));
  F.box(-19.85, 0, -8.6, 6.3, 11.4, 6.2, stein, { skip: 'b' });
  F.box(-19.85, 11.3, -8.5, 6.6, 0.24, 6.5, sims, { bottom: true });
  b.dach(() => F.frust(-19.85, 11.54, -8.5, 6.6, 6.5, 5.4, 2.4, 1, kupfer, { skip: 'b' }));
  b.at(-19.85, 0, -5.5, 0, () => {
    doppel(0, 7.3, 2.2, 2.4, b.brennt(-19, 7));
    lunette(0, 3.9, 2.1, 1.75, b.brennt(-19, 4));
    F.box(0, 0, 0.06, 6.3, 0.7, 0.12, sims, { skip: 'k' });
  });
  b.at(-23, 0, -8.6, -Math.PI / 2, () => { doppel(0, 7.3, 2.2, 2.4, b.brennt(-22, 7)); lunette(0, 3.9, 2.1, 1.75, b.brennt(-22, 4)); });

  // Das runde Querhaus: drei Geschosse Fenster, oben ovale und in der Mitte das Wappen
  b.at(xq, 0, zq, 0, () => {
    F.cyl(0, 0, 0, rq, rq, 19.2, stein, { seg });
    F.cyl(0, 0, 0, rq + 0.12, rq + 0.12, 0.7, sims, { seg });
    F.cyl(0, 12.5, 0, rq + 0.16, rq + 0.16, 0.34, sims, { seg, bottom: true });
    F.cyl(0, 18.6, 0, rq + 0.12, rq + 0.42, 0.6, sims, { seg, bottom: true });
    F.cyl(0, 19.2, 0, rq + 0.48, rq + 0.48, 0.14, tief, { seg, bottom: true });
    b.dach(() => F.cyl(0, 19.34, 0, rq + 0.46, 3, 1.2, dach, { seg }));
    for (const [i, a] of [-1.57, -0.8, 0, 0.8].entries()) rundherum(0, 0, rq - 0.17, a, () => {
      lunette(0, 4.1, 2.3, 1.9, b.brennt(i, 4), 0.24);
      doppel(0, 7.7, 2.5, 2.8, b.brennt(i, 8), false, 0.24);
      doppel(0, 13.1, 2.3, 2.9, b.brennt(i, 13), true, 0.24);
      if (a) oval(0, 17, 1.15, 1.3, 0.24);
      else {
        // Wappen mit zwei Tuchgehängen
        F.box(0, 16.35, 0.24, 0.8, 1.5, 0.16, marmor, { skip: 'k', bottom: true });
        if (lod) return;
        F.box(0, 16.6, 0.34, 0.46, 0.86, 0.08, schatten, { skip: 'k', bottom: true });
        for (const s of [-1, 1]) for (const [x, y] of [[0.62, 16.85], [0.92, 16.6], [1.22, 16.55], [1.5, 16.8]]) F.box(s * x, y, 0.22, 0.32, 0.24, 0.14, marmor, { skip: 'k', bottom: true });
      }
    });
  });

  // Die Kuppel: achteckiger Tambour, acht gewölbte Felder aus Kupfer, die Laterne mit goldener Spitze
  b.at(xq, 0, -11.6, 0, () => {
    const R = 5.55;
    loft(F, [[achteck(R), 16], [achteck(R), 22.9]], stein, { top: false });
    loft(F, [[achteck(R + 0.05), 22.5], [achteck(R + 0.4), 23.1], [achteck(R + 0.4), 23.34]], sims, { bottom: true });
    rundum(b, 8, R * FLACH, () => {
      G.rect(0, 20.1, 0.02, 1.1, 1.6, glas);
      F.box(0, 21.6, 0.12, 1.8, 0.2, 0.24, rahmen, { skip: 'k', bottom: true });
      F.extrude([[-0.95, 21.8], [0.95, 21.8], [0.55, 22.24], [0, 22.38], [-0.55, 22.24]], 0.02, lod ? 0.03 : 0.2, rahmen, { caps: 'f', sides: !lod });
    });
    const bogen = [[1.02, 0], [1, 0.9], [0.94, 2], [0.83, 3.1], [0.66, 4.1], [0.45, 4.85], [0.3, 5.2]].filter((_, i) => !lod || i % 2 === 0);
    b.dach(() => loft(F, bogen.map(([q, h]) => [achteck(R * q), 23.34 + h]), kupfer));
    // die Grate zwischen den Feldern und die kleinen Luken
    if (!lod) for (let k = 0; k < 8; k++) {
      const a = TAU / 16 + (k * TAU) / 8;
      for (let i = 1; i < bogen.length; i++) {
        const [[q0, h0], [q1, h1]] = [bogen[i - 1], bogen[i]];
        F.rod([Math.cos(a) * R * q0, 23.34 + h0, Math.sin(a) * R * q0], [Math.cos(a) * R * q1, 23.34 + h1, Math.sin(a) * R * q1], 0.07, kupfer, { seg: 4 });
      }
    }
    if (!lod) rundum(b, 8, 4.72 * FLACH, () => F.box(0, 26.25, -0.16, 0.42, 0.26, 0.5, tief, { bottom: true }));
    // Laterne
    loft(F, [[achteck(1.62), 28.45], [achteck(1.5), 28.8], [achteck(1.24), 28.85], [achteck(1.24), 31.2]], stein, { top: false });
    rundum(b, 8, 1.24 * FLACH, () => {
      F.rect(0, 29.05, 0.012, 0.72, 1.4, rahmen);
      G.rect(0, 29.15, 0.026, 0.46, 1.1, glas);
      F.box(0, 30.5, 0.05, 0.74, 0.12, 0.1, rahmen, { skip: 'k', bottom: true });
    });
    if (!lod) rundum(b, 8, 1.24, () => F.box(0, 28.8, 0.16, 0.2, 1.3, 0.34, stein, { skip: 'kb' }), TAU / 16);
    loft(F, [[achteck(1.28), 30.95], [achteck(1.6), 31.35], [achteck(1.6), 31.6]], sims, { bottom: true });
    b.dach(() => loft(F, [[achteck(1.56), 31.6], [achteck(0.8), 32.4], [achteck(0.36), 33.3], [achteck(0.1), 34.5]], kupfer));
    F.lathe(0, 34.4, 0, [[0.08, 0], [0.2, 0.2], [0.24, 0.42], [0.1, 0.62], [0.06, 1.7]], gold, { seg: 6 });
  });

  // Das Langhaus mit seinen ovalen Fenstern, davor das Seitenschiff
  const [xa, xe] = [xq + 5.2, 15.4];
  const lang = xe - xa;
  b.at((xa + xe) / 2, 0, zl, 0, () => {
    F.box(0, 0, (zh - zl) / 2 + 0.7, lang, 15.1, zl - zh - 1.4, stein, { skip: 'b' });
    F.box(0, 14.8, 0.1, lang, 0.34, 0.2, sims, { skip: 'k', bottom: true });
    b.dach(() => b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[-6.7, 15.12], [0.36, 15.12], [-3.1, 16.4]], -lang / 2, lang / 2, dach)));
    for (const x of [-7.6, -2.8, 1.9, 6.6]) oval(x, 13.7, 1.35, 0.85);
  });
  b.at((xa + xe) / 2, 0, zs, 0, () => {
    F.box(0, 0, -1.3, lang, 10.6, 2.6, stein, { skip: 'bk' });
    F.box(0, 0, 0.06, lang, 0.7, 0.12, sims, { skip: 'k' });
    F.box(0, 10.3, 0.12, lang, 0.36, 0.24, sims, { skip: 'k', bottom: true });
    b.dach(() => b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[-2.6, 10.66], [0.34, 10.66], [-2.6, 12.4]], -lang / 2, lang / 2, dach)));
    if (!lod) for (const x of [-5.4, -0.6, 4.1, 8.6]) F.box(x, 11.3, -0.85, 0.36, 0.34, 0.5, tief, { bottom: true });
    for (const [i, x] of [-7.6, -2.8, 1.9, 6.6].entries()) {
      doppel(x, 6.7, 2.3, 2.5, b.brennt(i, 7));
      lunette(x, 3.6, 2.1, 1.7, b.brennt(i, 4));
    }
    for (const y of [1.9, 3.5, 5.1, 6.7, 8.3]) for (const x of [-9.95, 9.2]) F.rect(x, y, 0.014, 0.4, 0.62, tief);
  });

  /** Einer der beiden Türme, Mitte der Vorderseite im Ursprung. */
  const turm = () => {
    const w = 5.4;
    const gesims = (y, h, a, farbe = marmor) => F.box(0, y, -w / 2, w + 2 * a, h, w + 2 * a, farbe, { bottom: true });
    F.box(0, 0, -w / 2, w, 26, w, marmor, { skip: 'tb' });
    for (const [y, a] of [[10.6, 0.42], [18.6, 0.5], [25.6, 0.62]]) {
      gesims(y - 0.55, 0.26, a * 0.45);
      gesims(y, 0.3, a);
      gesims(y + 0.3, 0.16, a + 0.12);
    }
    b.sides(w, w, (_, seite) => {
      if (lod && seite === 'k') return;
      // an jeder Ecke zwei Pilaster mit Blattkapitellen
      for (const [y0, y1] of [[0, 10], [11.1, 18.05], [19.1, 25.05]]) for (const s of [-1, 1]) for (const [x, q] of [[2.42, 0.52], [1.72, 0.4]]) {
        if (lod && x < 2) continue;
        F.box(s * x, y0, 0.07, q, y1 - y0, 0.14, marmor, { skip: 'kbt' });
        if (y0) F.box(s * x, y1 - 0.72, 0.12, q + 0.16, 0.72, 0.24, schatten, { skip: 'k', bottom: true });
      }
      // unten ein Fenster mit Giebel, darüber die Uhr, oben die Glockenstube
      F.box(0, 11.9, 0.05, 1.3, 2.5, 0.1, rahmen, { skip: 'k', bottom: true });
      G.rect(0, 12.1, 0.115, 0.86, 1.9, glas);
      F.box(0, 14.5, 0.14, 1.9, 0.16, 0.28, marmor, { skip: 'k', bottom: true });
      F.extrude([[-0.95, 14.66], [0.95, 14.66], [0, 15.2]], 0.02, 0.24, marmor, { caps: 'f', sides: !lod });
      F.box(0, 15.6, 0.05, 1.66, 1.9, 0.1, schatten, { skip: 'k', bottom: true });
      F.disc(0, 16.55, 0.12, 0.74, tief, { seg: lod ? 8 : 16 });
      F.disc(0, 16.55, 0.135, 0.44, marmor, { seg: lod ? 8 : 16 });
      if (!lod) {
        for (let i = 0; i < 12; i++) b.xf([0, 16.55, 0.13], [0, 0, (i * TAU) / 12], 1, () => F.rect(0, 0.51, 0.01, 0.08, 0.16, gold));
        for (const [a, l] of [[-0.9, 0.34], [2.6, 0.5]]) b.xf([0, 16.55, 0.15], [0, 0, a], 1, () => F.rect(0, 0, 0, 0.08, l, tief));
      }
      F.extrude(arch(0, 1.42, 19.7, 3, lod ? 4 : 8), 0, 0.08, rahmen, { caps: 'f', sides: !lod });
      F.extrude(arch(0, 1.02, 19.86, 2.64, lod ? 4 : 8), 0.085, 0.09, tief, { caps: 'f', sides: false });
      F.box(0, 23.1, 0.16, 2, 0.18, 0.32, marmor, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) F.extrude([[s * 1, 23.28], [s * 0.3, 23.28], [s * 0.3, 23.86], [s * 0.7, 23.68]].sort((p, q) => Math.atan2(p[1] - 23.5, p[0] - s * 0.6) - Math.atan2(q[1] - 23.5, q[0] - s * 0.6)), 0.02, 0.3, marmor, { caps: 'f', sides: !lod });
      if (seite === 'f') F.box(0, 6.9, 0.04, 1.2, 1.5, 0.08, rahmen, { skip: 'k', bottom: true });
      if (seite === 'f') G.rect(0, 7.1, 0.095, 0.8, 1.1, glas);
    }, 'frkl');
    // Geländer, das achteckige Obergeschoss mit ovalen Fenstern, die grüne Haube mit ihrer Laterne
    b.at(0, 0, -w / 2, 0, () => {
      const g = w / 2 + 0.42;
      for (const s of [-1, 1]) {
        F.box(0, 26.66, s * g, 2 * g + 0.2, 0.12, 0.2, marmor, { bottom: true });
        F.box(s * g, 26.67, 0, 0.18, 0.1, 2 * g - 0.2, marmor, { bottom: true });
        const n = lod ? 5 : 15;
        for (let i = 0; i < n; i++) {
          const q = ((i + 0.5) / n - 0.5) * 2 * g;
          F.box(q, 26.04, s * g, 0.14, 0.64, 0.12, marmor, { skip: 'tb' });
          F.box(s * g, 26.04, q, 0.12, 0.64, 0.14, marmor, { skip: 'tb' });
        }
      }
      b.dach(() => F.box(0, 25.98, 0, 2 * g - 0.3, 0.09, 2 * g - 0.3, dach, { skip: 'b' }));
      loft(F, [[achteck(2.42), 26], [achteck(2.36), 29]], marmor, { top: false });
      rundum(b, 8, 2.38 * FLACH, () => { b.xf([0, 28.1, 0.03], [0, 0, 0], [1.1, 0.78, 1], () => F.disc(0, 0, 0, 0.5, schatten, { seg: lod ? 8 : 14 })); b.xf([0, 28.1, 0.045], [0, 0, 0], [0.86, 0.58, 1], () => F.disc(0, 0, 0, 0.5, tief, { seg: lod ? 8 : 14 })); });
      loft(F, [[achteck(2.42), 28.75], [achteck(2.66), 29.05], [achteck(2.66), 29.2]], marmor, { bottom: true });
      b.dach(() => loft(F, [[2.62, 29.2], [2.52, 29.9], [2.2, 30.7], [1.66, 31.4], [1, 31.95], [0.86, 32.1]].filter((_, i) => !lod || i % 2 === 0 || i === 5).map(([q, y]) => [achteck(q), y]), gruen));
      if (!lod) rundum(b, 8, 2.26 * FLACH, () => F.box(0, 30.35, -0.1, 0.26, 0.2, 0.34, tief, { bottom: true }));
      loft(F, [[achteck(0.42), 32], [achteck(0.42), 33.7]], tief, { top: false });
      rundum(b, 8, 0.66, () => F.box(0, 32, 0, 0.13, 1.7, 0.13, gruen, { skip: 'tb' }), TAU / 16);
      loft(F, [[achteck(0.98), 32.1], [achteck(0.98), 32.24]], gruen, { bottom: true });
      if (!lod) rundum(b, 8, 0.95, () => F.box(0, 32.24, 0, 0.06, 0.5, 0.06, gruen, { skip: 'b' }), TAU / 16);
      b.dach(() => loft(F, [[achteck(0.72), 33.6], [achteck(0.96), 33.72], [achteck(0.5), 34.2], [achteck(0.2), 34.8], [achteck(0.07), 35.4]], gruen, { bottom: true }));
      G.ball(0, 35.5, 0, 0.22, gold, { ws: 8, hs: 5 });
      F.box(0, 35.6, 0, 0.06, 1, 0.06, gold, { skip: 'b' });
      F.box(0, 36.2, 0, 0.42, 0.07, 0.06, gold, { bottom: true });
    });
  };
  b.at(17.6, 0, -2.9, 0, turm);
  b.at(17.6, 0, zh + 5.5, 0, turm);
  F.box(17.4, 0, -9.9, 4.6, 15, 4.4, marmor, { skip: 'bfk' });
  b.dach(() => F.box(17.4, 15, -9.9, 4.6, 0.12, 4.4, dach, { skip: 'bfk' }));

  // Rechts beginnt der Gang zur Residenz: unten offene Bögen, oben ein Geländer
  b.at(21.45, 0, 0, 0, () => {
    const [w, d] = [3.1, 6.2];
    F.box(0, 0, -d / 2, w, 7.9, d, marmor, { skip: 'b' });
    F.box(0, 5.1, -d / 2, w + 0.2, 0.2, d + 0.2, marmor, { bottom: true });
    F.box(0, 7.6, -d / 2, w + 0.4, 0.34, d + 0.4, marmor, { bottom: true });
    b.dach(() => F.box(0, 7.94, -d / 2, w, 0.08, d, dach, { skip: 'b' }));
    b.sides(w, d, (l, seite) => {
      const n = seite === 'f' ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * l;
        F.extrude(arch(x, 2, 0, 4.3, lod ? 4 : 10), 0, 0.06, schatten, { caps: 'f', sides: !lod });
        F.extrude(arch(x, 1.66, 0, 4.1, lod ? 4 : 10), 0.065, 0.07, tief, { caps: 'f', sides: false });
        F.box(x, 5.7, 0.04, 0.98, 1.5, 0.08, rahmen, { skip: 'k', bottom: true });
        G.rect(x, 5.84, 0.09, 0.7, 1.2, glas, { licht: b.brennt(x, 6) });
      }
      F.box(0, 8.6, 0.06, l + 0.1, 0.12, 0.18, marmor, { bottom: true });
      const m = lod ? 4 : Math.round(l / 0.3);
      for (let i = 0; i < m; i++) F.box(((i + 0.5) / m - 0.5) * l, 7.94, 0.06, 0.13, 0.67, 0.12, marmor, { skip: 'tb' });
    }, 'frl');
  });
}), SALZBURG.stein);

// Göteborg, das Kunstmuseum am Götaplatsen, vor ihm der Poseidonbrunnen: eine breite Wand aus gelbem Backstein mit sieben hohen
// Bogennischen, davor die Terrasse aus Granit mit ihren beiden Treppen und dem Eingang hinter grünen Gittern. Rechts springt die
// Kunsthalle vor, in ihren Nischen sitzen Löwen aus Bronze. Maßstab knapp 0,6. Die Kunsthalle ist auf die Hälfte gekürzt.
const GELB = mix(BACKSTEINE.gelbklinker[3], LACK.ocker, 0.28);
const GOETEBORG = {
  gelb: GELB, nische: mix(GELB, FASSADE.nussbaum, 0.62), hell: mix(GELB, FASSADE.creme, 0.4), granit: mix(STEIN.granit, STEIN.bruch, 0.5), platte: mix(STEIN.granit, STEIN.kalk, 0.5), kappe: mix(DECKE.braun, DECKE.pech, 0.4),
  eisen: mix(P.petrol, P.ink, 0.62), blau: mix(LACK.kornblume, P.ink, 0.15), bronze: mix(P.patina, P.ink, 0.25), glas: mix(P.glassDark, P.ink, 0.6), dunkel: mix(FASSADE.anthrazit, P.ink, 0.5), mast: FASSADE.weiss,
};

/** Wand mit offenen Bogennischen von y0 bis y1: mitten = x der Nischen, w und h ihre Größe, dick die Tiefe hinter der Wandebene. */
export function nischenwand(b, breit, y0, y1, mitten, w, h, dick, farbe, spitz = false, caps = 'f') {
  const { F, lod } = b;
  const n = lod ? 5 : 12;
  const pts = [[breit / 2, y0], [breit / 2, y1], [-breit / 2, y1], [-breit / 2, y0]];
  if (spitz) for (const m of mitten) pts.push([m - w / 2, y0], ...arch(m, w, y0, h, lod ? 4 : 10, true).slice(2).reverse(), [m + w / 2, y0]);
  else for (const m of mitten) for (let k = -1; k <= n + 1; k++) {
    const a = (Math.min(n, Math.max(0, k)) / n) * Math.PI;
    pts.push([m - (Math.cos(a) * w) / 2, k < 0 || k > n ? y0 : y0 + h - w / 2 + (Math.sin(a) * w) / 2]);
  }
  F.extrude(pts, -dick, 0, farbe, { caps });
}

export const konstmuseumGoeteborg = klinker(quader(bauwerk(46, 17, 16.6, b => {
  const { F, G, lod } = b;
  const { gelb, nische, hell, granit, platte, kappe, eisen, blau, bronze, glas, dunkel, mast } = GOETEBORG;
  const [xm, R] = [-2.6, 20.1]; // Mitte und halbe Breite des Museums
  const [zt, zf, zh] = [-4.9, -9.6, -16.6]; // Vorderkante der Terrasse, Schauseite, Rückseite
  const [y0, yt, y1] = [0.45, 3.4, 4.6]; // Vorplatz, Terrasse, Fuß der Nischen
  const achsen = [-3, -2, -1, 0, 1, 2, 3].map(i => i * 3.51);

  /** Poller aus Gusseisen mit blauem Ring, wie sie überall am Platz stehen. */
  const poller = (x, y, z) => {
    F.cyl(x, y, z, 0.2, 0.15, 0.42, eisen, { seg: lod ? 5 : 8 });
    if (lod) return;
    F.cyl(x, y + 0.14, z, 0.215, 0.205, 0.12, blau, { seg: 8, bottom: true });
    F.cyl(x, y + 0.42, z, 0.09, 0.09, 0.14, eisen, { seg: 6 });
    F.ball(x, y + 0.62, z, 0.12, eisen, { ws: 6, hs: 4 });
  };
  /** Kette zwischen zwei Pollern, in der Mitte hängt sie durch. */
  const kette = (p, q) => {
    if (lod) return;
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.2, (p[2] + q[2]) / 2];
    for (const e of [p, q]) F.rod([e[0], e[1] + 0.48, e[2]], m, 0.03, eisen, { seg: 3 });
  };
  /** Statue aus grüner Bronze auf einem Sockel. */
  const statue = (x, y, z, sockel) => {
    F.box(x, y, z, 0.6, sockel, 0.6, granit, { skip: 'b' });
    F.frust(x, y + sockel, z, 0.36, 0.28, 0.24, 0.2, 0.95, bronze, { skip: 'b' });
    F.box(x, y + sockel + 0.9, z, 0.42, 0.3, 0.22, bronze, { bottom: true });
    F.ball(x, y + sockel + 1.3, z, 0.12, bronze, { ws: 6, hs: 4 });
  };
  /** Buchstaben einer Inschrift, nur angedeutet. */
  const schrift = (x, y, w, h, n, luecke, z = 0.02) => {
    if (lod) return;
    const s = w / n;
    for (let i = 0; i < n; i++) if (i !== luecke) {
      const m = x - w / 2 + (i + 0.5) * s;
      F.rect(m - s * 0.22, y, z, s * 0.16, h, dunkel);
      if (i % 3) F.rect(m + s * 0.2, y, z, s * 0.16, h, dunkel);
      F.rect(m, i % 2 ? y : y + h * 0.8, z + 0.002, s * 0.56, h * 0.2, dunkel);
      if (i % 3 !== 1) F.rect(m, y + h * 0.4, z + 0.002, s * 0.5, h * 0.18, dunkel);
    }
  };

  b.at(xm, 0, 0, 0, () => {
    // Das Museum: unten geschlossen, darüber die Wand mit den Nischen, Gesims und Attika
    F.box(0, 0, (zf + zh) / 2, 2 * R, y1 - 0.02, zf - zh, gelb, { skip: 'b' });
    F.box(0, y1, (zf - 1 + zh) / 2, 2 * R, 14.2 - y1, zf - 1 - zh, gelb, { skip: 'btf' });
    b.at(0, 0, zf, 0, () => {
      nischenwand(b, 2 * R, y1, 14.2, achsen, 1.8, 6.68, 1, gelb);
      F.rect(0, y1, -0.98, 25, 7, nische);
      for (const [i, x] of achsen.entries()) {
        if (!lod) b.at(x, 0, 0, 0, () => F.extrude(bogenrand(1.8, y1 + 5.78, 0.2, 12), 0, 0.03, hell, { caps: 'f' }));
        // oben im Schatten ein vergittertes Fenster mit einem Gehänge darunter
        F.rect(x, 8.75, -0.96, 0.96, 1.12, dunkel);
        G.rect(x, 8.85, -0.945, 0.76, 0.92, glas, { licht: b.brennt(i, 9) });
        if (!lod) {
          for (const k of [-1, 0, 1]) F.rect(x + k * 0.19, 8.85, -0.93, 0.035, 0.92, dunkel);
          for (const k of [1, 2, 3]) F.rect(x, 8.85 + k * 0.23, -0.928, 0.76, 0.035, dunkel);
          for (const [k, dy] of [[-2, 0.16], [-1, -0.04], [0, -0.1], [1, -0.04], [2, 0.16]]) F.box(x + k * 0.21, 8.36 + dy, -0.9, 0.24, 0.17, 0.12, dunkel, { bottom: true });
        }
        // der graue Fuß der Pfeiler
        if (i) F.box(x - 1.755, y1, -0.44, 1.83, 0.55, 1.04, granit, { skip: 'bk' });
      }
      F.rect(0, y1, -0.95, 1.15, 1.45, dunkel);
      // zwei Fahnen für die Ausstellungen links, eine rechts
      for (const [x, farbe, unten] of [[-16.9, mix(P.signBlue, P.ink, 0.7), LACK.ocker], [-14, FASSADE.weiss, mix(LACK.geranie, FASSADE.weiss, 0.4)], [14.4, mix(LACK.kornblume, FASSADE.weiss, 0.55), FASSADE.weiss]]) {
        F.box(x, 5.95, 0.07, 2.5, 4, 0.06, farbe, { bottom: true });
        F.rect(x, 6.2, 0.105, 2.1, 0.7, unten);
        if (!lod) F.disc(x, 8.4, 0.105, 0.86, unten, { seg: 14 });
      }
    });
    const [m, t] = [(zf + zh) / 2, zf - zh];
    if (!lod) for (let i = 0; i < 80; i++) F.rect((i - 39.5) * 0.5, 14.02, zf + 0.012, 0.24, 0.16, nische);
    F.box(0, 14.2, m, 2 * R + 0.5, 0.22, t + 0.5, hell, { skip: 't', bottom: true });
    F.box(0, 14.42, m, 2 * R + 1.1, 0.34, t + 1.1, hell, { bottom: true });
    F.box(0, 14.76, m, 2 * R - 0.3, 1.6, t - 0.3, gelb, { skip: 'b' });
    for (const y of [15.24, 15.78]) F.box(0, y, m, 2 * R - 0.18, 0.07, t - 0.18, hell, { bottom: true });
    b.dach(() => F.box(0, 16.36, m, 2 * R - 0.1, 0.14, t - 0.1, kappe, { bottom: true }));

    // Die Stufen vor den Nischen, daran vier Statuen
    for (let i = 0; i < 4; i++) F.box(0, yt, (zf - 0.02 + zf + 1.6 - i * 0.4) / 2, 27 - i * 0.05, (i + 1) * 0.3, 1.62 - i * 0.4, i % 2 ? granit : platte, { skip: 'bk' });
    for (const s of [-1, 1]) {
      statue(s * 5.27, yt, zf + 1.1, 1.3);
      statue(s * 13.14, yt, zf + 1.4, 1.1);
    }
    // Die Terrasse mit Pollern und Ketten, dahinter fünf Fahnenmasten
    F.box(0, 0, (zt + zf) / 2, 2 * R, yt - 0.16, zt - zf, granit, { skip: 'bk' });
    F.box(0, yt - 0.16, (zt + 0.1 + zf) / 2, 2 * R + 0.1, 0.18, zt - zf + 0.1, platte, { skip: 'k', bottom: true });
    const reihe = Array.from({ length: 13 }, (_, i) => [(i - 6) * 3, yt + 0.02, zt - 0.3]);
    for (const [i, p] of reihe.entries()) {
      poller(...p);
      if (i) kette(reihe[i - 1], p);
    }
    for (const x of [-11.4, -5.7, 0, 5.7, 11.4]) F.cyl(x, yt, zt - 0.9, 0.07, 0.04, 7.4, mast, { seg: 5 });
    // Der Vorplatz liegt drei Stufen über der Straße
    for (let i = 0; i < 3; i++) F.box(0, 0, (zt - 0.7 - i * 0.36) / 2, 31 - i * 0.05, (i + 1) * 0.15, -(zt + 0.7) - i * 0.36, i % 2 ? granit : platte, { skip: 'bk' });
    F.box(0, 0, (zt - 0.02 + zt + 0.8) / 2, 30.85, y0, 0.84, platte, { skip: 'bkf' });

    // Der Eingang: Glas zwischen grünen Gittern mit Rauten, darüber der Name
    b.at(-0.3, 0, zt, 0, () => {
      F.rect(0, y0, 0.012, 9.5, 2.2, dunkel);
      for (const [x, w] of [[-2.95, 1.7], [-0.05, 2], [2.8, 1.9]]) {
        G.rect(x, y0 + 0.06, 0.03, w, 2.06, glas, { licht: b.brennt(x, 1) });
        if (!lod) for (const q of [-0.5, 0, 0.5]) F.rect(x + q * (w - 0.08), y0 + 0.06, 0.04, 0.07, 2.06, dunkel);
        if (!lod) F.rect(x, y0 + 1.6, 0.042, w, 0.07, dunkel);
      }
      for (const x of [-4.3, -1.55, 1.35, 4.25]) {
        F.box(x, y0, 0.08, 0.92, 2.2, 0.12, eisen, { skip: 'kb' });
        for (let i = 0; i < (lod ? 0 : 7); i++) for (const s of i % 2 ? [-0.22, 0.22] : [0]) b.xf([x + s, y0 + 0.24 + i * 0.29, 0.146], [0, 0, Math.PI / 4], 1, () => F.rect(0, -0.16, 0, 0.32, 0.32, i % 3 ? bronze : mix(bronze, FASSADE.weiss, 0.25)));
        if (lod) F.rect(x, y0 + 0.2, 0.146, 0.5, 1.8, bronze);
      }
      F.box(0, y0 + 2.2, 0.06, 9.6, 0.1, 0.12, granit, { skip: 'k', bottom: true });
      schrift(0.1, y0 + 2.38, 7.2, 0.3, 21, 9);
      schrift(-6.3, y0 + 1.9, 1.6, 0.2, 10, -1);
      schrift(6.4, y0 + 1.9, 1.9, 0.2, 11, -1);
    });
    // Links und rechts steigt eine Treppe von der Mitte nach außen zur Terrasse, davor eine schräge Brüstung
    for (const s of [-1, 1]) {
      const [a, e] = [7.8, 14]; // Fuß und Kopf der Treppe
      const n = lod ? 6 : 14;
      for (let i = 0; i < n; i++) {
        const w = (e - a) / n;
        F.box(s * (a + (i + 0.5) * w), y0, zt + 0.6, w, ((i + 1) / n) * (yt - y0), 1.24, i % 2 ? platte : granit, { skip: s > 0 ? 'bkr' : 'bkl' });
      }
      F.box(s * (e + 0.9), y0 - 0.02, zt + 0.6, 1.8, yt - y0 + 0.02, 1.24, granit, { skip: 'bk' });
      const p = [[a - 0.3, y0], [e + 1.8, y0], [e + 1.8, yt + 0.35], [e, yt + 0.35], [a - 0.3, y0 + 0.5]].map(([x, y]) => [s * x, y]);
      if (s < 0) p.reverse();
      F.extrude(p, zt + 1.2, zt + 1.5, granit, { caps: 'fb' });
      const q = [[a - 0.35, y0 + 0.5], [a - 0.35, y0 + 0.36], [e, yt + 0.2], [e + 1.86, yt + 0.2], [e + 1.86, yt + 0.4], [e, yt + 0.4]].map(([x, y]) => [s * x, y]);
      if (s < 0) q.reverse();
      F.extrude(q, zt + 1.12, zt + 1.6, platte, { caps: 'fb' });
      poller(s * (a - 0.9), y0, zt + 1.35);
      poller(s * (e + 0.9), yt + 0.4, zt + 1.35);
    }
  });

  // Rechts die Kunsthalle: drei Nischen zum Platz hin, darin Löwen auf Konsolen, auf dem Dach ein Geländer aus Eisen
  const [xk, bk, zv] = [xm + R - 0.1, 5.4, -0.7]; // linke Wand, Breite, Vorderkante
  const l = zv - zf;
  F.box(xk + bk / 2 + 0.25, 0, (zv + zh) / 2, bk - 0.5, 9.1, zv - zh, gelb, { skip: 'bl' });
  F.box(xk + bk / 2, 0, (zv + zh) / 2 + 0.05, bk + 0.12, 0.6, zv - zh + 0.1, granit, { skip: 'bk' });
  b.at(xk, 0, zv - l / 2, -Math.PI / 2, () => {
    const mitten = [-2.9, 0, 2.9];
    nischenwand(b, l, 0.6, 9.1, mitten, 1.7, 7.2, 0.5, gelb);
    F.rect(0, 0.6, -0.48, l - 0.1, 7.6, mix(gelb, nische, 0.4));
    for (const [i, x] of mitten.entries()) {
      if (!lod) b.at(x, 0, 0, 0, () => F.extrude(bogenrand(1.7, 0.6 + 6.35, 0.2, 12), 0, 0.03, hell, { caps: 'f' }));
      // Konsole und Löwe
      F.frust(x, 5.9, -0.2, 0.2, 0.16, 0.36, 0.5, 0.42, dunkel, { bottom: true });
      F.box(x, 6.62, -0.16, 0.28, 0.24, 0.72, dunkel, { bottom: true });
      if (!lod) {
        for (const z of [-0.42, 0.12]) F.box(x, 6.3, z, 0.24, 0.34, 0.12, dunkel, { skip: 'b' });
        F.box(x, 6.74, 0.22, 0.26, 0.3, 0.3, dunkel, { bottom: true });
      }
      if (i) continue;
      // die hinterste Nische ist der Eingang auf Höhe der Terrasse
      F.box(x, 0.6, -0.26, 1.7, yt - 0.6, 0.5, gelb, { skip: 'kb' });
      F.extrude(arch(x, 1.1, yt, 1.75, lod ? 4 : 8), -0.47, -0.4, granit, { caps: 'f' });
      F.extrude(arch(x, 0.8, yt, 1.56, lod ? 4 : 8), -0.39, -0.385, dunkel, { caps: 'f', sides: false });
      schrift(x, 5.42, 1.5, 0.2, 11, -1, -0.46);
    }
  });
  const [cx, cz, cw, cd] = [xk + bk / 2, (zv + zh) / 2, bk + 0.5, zv - zh + 0.5];
  F.box(cx, 9.1, cz, cw - 0.2, 0.2, cd - 0.2, kappe, { skip: 't', bottom: true });
  F.box(cx, 9.3, cz, cw, 0.24, cd, eisen, { bottom: true });
  for (const [ax, az, w, dreh] of [[cx, cz + cd / 2 - 0.12, cw, 0], [cx - cw / 2 + 0.12, cz, cd, -Math.PI / 2], [cx + cw / 2 - 0.12, cz, cd, Math.PI / 2]]) b.at(ax, 0, az, dreh, () => {
    F.box(0, 10.5, 0, w - 0.3, 0.14, 0.16, eisen, { bottom: true });
    F.box(0, 9.66, 0, w - 0.3, 0.07, 0.08, eisen, { bottom: true });
    const n = Math.round(w / (lod ? 1.1 : 0.36));
    for (let i = 0; i < n; i++) F.box(((i + 0.5) / n - 0.5) * (w - 0.3), 9.54, 0, 0.07, 0.97, 0.07, eisen, { skip: 'tb' });
    for (let i = 0; i <= 3; i++) F.box((i / 3 - 0.5) * (w - 0.24), 9.54, dreh ? 0.01 : 0, 0.22, 1.2, 0.22, eisen, { skip: 'b' });
  });
}), GOETEBORG.granit, GOETEBORG.platte), GOETEBORG.gelb, GOETEBORG.nische, mix(GOETEBORG.gelb, GOETEBORG.nische, 0.4));

// Baut die Flächen eines Ackers für Landstraße (roadkit.js) und Autobahn (scenery.js): den Boden, und wo der Bestand hoch
// steht, seine Oberseite und seine Seiten (24.12.2026, vorher war jedes Feld eine flache Farbfläche). Welche Frucht wie
// hoch steht, sagt flur.js, das Muster darauf fieldtex.js. Die einzelnen Pflanzen am Rand stellt flur.js bestelle. Auch
// Weiden und Wiesen (weide.js) liegen so: flach, mit weichen Flecken im Gras.
import { wiesenTon } from './bodenfarbe.js';
import { blockAb, ton } from './flur.js';
import { streifen } from './fieldtex.js';

/** Der flache Acker liegt auf Höhe des Bodens (ground.js GROUND_Y), der Polygon-Versatz seines Materials hebt ihn darüber. */
export const FELD_Y = -0.02;
// Äcker quer in Bändern von höchstens so viel Metern. Die Welt wird erst im Shader zur Kurve gebogen, Ecke für Ecke
// (curve.js), und ein Acker ist bis 110 m tief (FIELD.depth): Lief ein Viereck mit 8 m Stützweite in einem Stück quer
// über den ganzen Acker, blieb seine Diagonale in der Kurve gerade und lag in einer Landstraßenkurve mit 160 m Radius
// 0,9 m neben der gebogenen Fläche – die Reihen knickten (Code-Audit 8, Welt-Probe am ersten Halt an einer Brücke der
// Landstraße). Der Fehler wächst mit Breite mal Stützweite; 16 m mal 8 m bleibt unter dem der Fahrbahn selbst
// (rund 15 m breit, 10 m Stützweite). tools/landschaft-test.mjs prüft es an jedem Acker.
export const FELD_QUER = 16;
// (die Muster des Bodens bringen ihre Farben mit)
const ERDE = { rgb: [1, 1, 1] };
/** So weit (m) reichen die Seiten in den Boden: Zwischen Acker und Wiese bleibt kein Spalt. */
const FUSS = 0.05;
/** Kein Gras ist überall gleich grün: weiche Flecken von −1 bis 1, 50 bis 150 m weit, an derselben Stelle immer gleich. */
const fleck = (d, s) => 0.6 * Math.sin(s * 0.083 + 1.9 * Math.sin(d * 0.055)) + 0.4 * Math.sin(d * 0.11 - s * 0.037);
/** Heller wird auch an der trockensten Stelle kein Gras (Faktor auf das Muster, sRGB; die Schwaden sind selbst grün). */
const HELLSTE = 1.6;
/** Meter je Kachel an den Seiten: 16 Halme oder fünf Maisblätter; am sieben Meter hohen Hopfen größer. */
const WAND = { halme: 1.15, blaetter: 1.5 };

/**
 * Flächen des Felds f = { side, s0, s1, d0, d1, along } mit der Frucht C (flur.js CROPS) zwischen den Stellen a und b. Ruft
 * je Viereck viereck(ecken, farben, us, v, n) auf: vier Ecken [d, s, y] mit d, dem Abstand vom Rand der Straße, reihum so,
 * dass die Vorderseite in Richtung der Normale n = [x, y, z] zeigt (die Fahrt geht nach −z); farben (sRGB) und us
 * (Texturkoordinate quer zu den Reihen) je Ecke.
 * kalender: der Tag der Fahrt, danach ist das Gras grün oder fahl.
 * bezug: Die Texturkoordinaten zählen von hier, um ganze Reihen zurückgezogen (bei 1000 km hatten float32-Zahlen nur noch
 * eine Achtel Reihe Auflösung); schritt, quer: so lang und so breit sind die Stücke höchstens; weit: siehe blockAb. Ist f nur
 * ein Stück eines Felds, sagt f.saat, wo das ganze beginnt: Alle Stücke haben denselben Ton.
 */
export function feldFlaechen(f, C, a, b, { bezug = 0, schritt = 8, quer = FELD_QUER, weit = 1, kalender = null }, viereck) {
  const { side, along } = f;
  const setze = (E, farben, us, v, n) => {
    // Vorderseite nach außen: Lag der Acker mit der Rückseite oben, kehrte DoubleSide die Normale nach unten, und er blieb
    // ohne Sonne fast schwarz (links der Straße bis 08.12.2026)
    const [ux, uy, uz] = [side * (E[1][0] - E[0][0]), E[1][2] - E[0][2], E[0][1] - E[1][1]];
    const [vx, vy, vz] = [side * (E[2][0] - E[0][0]), E[2][2] - E[0][2], E[0][1] - E[2][1]];
    const vorn = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] > 0;
    if (vorn) viereck(E, farben, us, v, n);
    else viereck(E.reverse(), [...farben].reverse(), us.reverse(), v, n);
  };
  const saat = f.saat ?? f.s0;
  const oben = ton(C.wiese ? { rgb: wiesenTon(C, f.key, kalender) } : C, saat, f.d0);
  const dv = blockAb(f, C, weit);
  const teile = (von, bis, hoechstens) => {
    const n = Math.max(1, Math.ceil((bis - von) / hoechstens - 1e-9));
    return Array.from({ length: n + 1 }, (_, i) => (i === n ? bis : von + ((bis - von) * i) / n));
  };
  const S = teile(a, b, schritt);
  /** u an der Stelle s, um ganze Kacheln der Breite k zurückgezogen. */
  const uS = (s, k) => s / k - Math.floor(bezug / k);
  // (mit Wolken wird das Gras an den trockenen Stellen heller und gelber)
  const getoent = (farbe, d, s) => {
    const w = C.wolken * fleck(d, s);
    return [Math.min(HELLSTE, farbe[0] * (1 + 1.1 * w)), Math.min(HELLSTE, farbe[1] * (1 + 0.6 * w)), farbe[2] * (1 - 0.2 * w)];
  };
  const eben = (d0, d1, y, muster, farbe, { laengs = S, u = null } = {}) => {
    const D = teile(d0, d1, quer);
    const v = streifen(muster);
    const c = [farbe, farbe, farbe, farbe];
    for (let j = 1; j < D.length; j++) {
      for (let i = 1; i < laengs.length; i++) {
        const E = [[D[j - 1], laengs[i - 1], y], [D[j], laengs[i - 1], y], [D[j], laengs[i], y], [D[j - 1], laengs[i], y]];
        setze(E, C.wolken ? E.map(([d, s]) => getoent(farbe, d, s)) : c, E.map(u ?? (([d, s]) => (along ? d / C.row : uS(s, C.row)))), v, [0, 1, 0]);
      }
    }
  };
  if (C.graben) {
    // Marsch und Polder (weide.js): vorn an der Straße und am Ende je ein Graben, dazwischen das Gras
    const [g, ende, nass] = [C.graben, f.s1 - C.graben, ton(ERDE, saat, f.d0)];
    eben(f.d0, f.d0 + g, FELD_Y, 'graben', nass, { u: ([d]) => (d - f.d0) / g });
    if (a < ende) eben(f.d0 + g, f.d1, FELD_Y, C.muster, oben, { laengs: teile(a, Math.min(b, ende), schritt) });
    if (b > ende) eben(f.d0 + g, f.d1, FELD_Y, 'graben', nass, { laengs: teile(Math.max(a, ende), b, schritt), u: ([, s]) => (s - ende) / g });
    return;
  }
  if (dv > f.d0) eben(f.d0, dv, FELD_Y, C.boden ?? C.muster, C.boden ? ton(ERDE, saat, f.d0) : oben);
  if (!C.h || dv >= f.d1 - 0.5) return;
  eben(dv, f.d1, C.h, C.muster, oben);
  // Seiten: unten dunkel, oben fast so hell wie die Oberseite; die Rückseite sieht man von der Straße nie. Ihre Normale
  // zeigt halb nach oben: Zwischen Halmen kommt mehr Licht an als auf einer Mauer.
  const v = streifen(C.wand);
  const kachel = WAND[C.wand] * (C.h > 4 ? 2.2 : 1);
  const kante = C.kante ?? oben;
  const farben = [C.fuss, C.fuss, kante, kante];
  for (let i = 1; i < S.length; i++) {
    const E = [[dv, S[i - 1], -FUSS], [dv, S[i], -FUSS], [dv, S[i], C.h], [dv, S[i - 1], C.h]];
    setze(E, farben, E.map(([, s]) => uS(s, kachel)), v, [-0.8 * side, 0.6, 0]);
  }
  for (const [s, da, z] of [[f.s0, a <= f.s0 + 1e-6, 0.8], [f.s1, b >= f.s1 - 1e-6, -0.8]]) {
    if (!da) continue;
    const D = teile(dv, f.d1, quer);
    for (let j = 1; j < D.length; j++) {
      const E = [[D[j - 1], s, -FUSS], [D[j], s, -FUSS], [D[j], s, C.h], [D[j - 1], s, C.h]];
      setze(E, farben, E.map(([d]) => d / kachel), v, [0, 0.6, z]);
    }
  }
}

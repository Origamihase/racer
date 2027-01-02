// Fels und Berge am Brunnenplatz: Externsteine, Hohentwiel, Monte Kali, Cerro de la Silla, Èze und die Felswand von Petra.
// Bis zum 30.12.2026 standen dort fünf glatte Säulen nebeneinander (#672). Die Vorbilder stehen in plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BLUMEN, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { SURF } from './brunnen-formen.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { jahresbaum, spruce } from './parts.js';
import { RINDE } from '../../curve.js';

const { sin, cos, abs, min, max, floor, round, PI } = Math;
export const fels = {
  kalk: mix(STEIN.grauwacke, FASSADE.travertin, 0.45), kalkhell: mix(FASSADE.travertin, FASSADE.kiesel, 0.4), kalkdunkel: mix(STEIN.bruch, FASSADE.blech, 0.35),
  gneis: mix(FASSADE.schiefer, P.darkMetal, 0.35), gneishell: mix(STEIN.schiefer, FASSADE.schiefer, 0.4), nass: mix(P.darkMetal, FASSADE.schiefer, 0.3),
  moos: mix(LACK.oliv, DECKE.gras, 0.55), weiss: mix(SURF, P.chalk, 0.8), tief: mix(SURF, LACK.see, 0.6),
};
export const zufall = (i, j) => { const x = sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - floor(x); };
const bergwald = [mix(P.crown[1], LACK.oliv, 0.45), mix(P.crown[1], FASSADE.blech, 0.3), mix(P.crown[2], LACK.oliv, 0.4)]; // Bergwald aus der Ferne
// Unter kahlen Bäumen liegt der Hang offen da. In den drei Grüntönen vom Sommer sähe er aus wie eine Flickendecke, deshalb ist er
// dann fast einfarbig, etwas braun vom Laub.
const winterboden = new Map([P.grass[1], P.grass[2], fels.moos].map(c => [c, mix(c, mix(mix(P.grass[2], fels.moos, 0.45), HOLZ.braun, 0.15), 0.8)]));
/** Der Boden unter Bäumen (krone): ton ist sein Grün in diesem Feld. */
export const hanggrund = (b, ton) => (b.ortslaub?.buche < 0.5 && winterboden.get(ton) || ton);
const bewachsen = new Set([...winterboden.keys(), ...winterboden.values(), ...bergwald]);
const gruen = c => bewachsen.has(c); // hier bleibt im Winter der Schnee liegen

/**
 * Felswand aus schrägen Flächen, rundum geschlossen. spalten: [x, Höhe, Fuß] von links nach rechts, reihen: [Anteil der Höhe, z] vom
 * Fuß vorn über die Kante bis zum Fuß hinten. farbe(i, j) je Feld, grün ist Wiese. ruhig(x): Hier läuft Wasser, da springt nichts vor.
 * Hat eine Spalte einen Fuß über dem Boden, hängt der Fels dort über, und seine Unterseite ist zu.
 */
export function felswand(b, { spalten, reihen, zacken, farbe, ruhig }) {
  // Kein Punkt springt über die Nachbarspalte, sonst faltet sich der Fels und ist dort offen
  const luft = i => 0.35 * min(...[i - 1, i + 1].filter(k => spalten[k]).map(k => abs(spalten[k][0] - spalten[i][0])));
  const punkt = (i, j) => {
    const [x, h, fuss = 0] = spalten[i];
    const [t, z] = reihen[j];
    const frei = j === 0 || j === reihen.length - 1 || ruhig(x) ? 0 : zacken;
    const quer = i % (spalten.length - 1) ? (zufall(i, j) - 0.5) * 2 * min(frei * 0.55, luft(i)) : 0;
    return [x + quer, max(0, fuss + (h - fuss) * t + (zufall(j, i) - 0.5) * frei * 0.9 * min(1, h / 6)), z - (zufall(i + 7, j) - 0.35) * frei];
  };
  const wiese = [];
  const letzte = reihen.length - 1;
  for (let i = 0; i + 1 < spalten.length; i++) {
    for (let j = 0; j < letzte; j++) {
      const c = farbe(i, j);
      const ecken = [punkt(i, j), punkt(i + 1, j), punkt(i + 1, j + 1), punkt(i, j + 1)];
      if (gruen(c)) wiese.push([ecken, c]);
      else b.F.quad(...ecken, c);
    }
    if (spalten[i][2] && spalten[i + 1][2]) b.F.quad(punkt(i, letzte), punkt(i + 1, letzte), punkt(i + 1, 0), punkt(i, 0), farbe(i, 0));
  }
  for (const s of [0, -1]) {
    const i = s ? spalten.length - 1 : 0;
    const [x, h, fuss] = spalten[i];
    const mitte = [x, fuss ? (fuss + h) / 2 : 0, (reihen[0][1] + reihen[letzte][1]) / 2];
    for (let j = 0; j < letzte + (fuss ? 1 : 0); j++) {
      const [p, q] = [punkt(i, j), punkt(i, j < letzte ? j + 1 : 0)];
      b.F.tri(mitte, ...(s ? [q, p] : [p, q]), farbe(i ? i - 1 : 0, 0));
    }
  }
  b.organisch(() => { for (const [ecken, c] of wiese) b.F.quad(...ecken, c); }, RINDE);
}

/** Findling: kantiger Stein, halb im Boden. */
export function findling(b, [x, y, z], r, farbe, i = 0) {
  const stein = () => b.F.ball(x, y, z, r, farbe, { sx: 1 + 0.4 * zufall(i, 3), sy: 0.8 + 0.3 * zufall(i, 5), sz: 0.9, facet: true, ws: b.lod ? 5 : 7, hs: b.lod ? 3 : 5, a0: i });
  if (gruen(farbe)) b.organisch(stein, RINDE);
  else stein();
}

/** Felsblock im Wasser: Ringe mit unruhigem Umriss, oben breiter Kopf mit Büschen. */
export function felsblock(b, [x, z], r, h, saat) {
  const ringe = b.lod ? [[0, 1.2], [0.5, 0.95], [0.82, 1], [1, 0.6]] : [[0, 1.25], [0.2, 1.02], [0.42, 1.08], [0.62, 0.84], [0.82, 0.96], [0.94, 0.8], [1, 0.42]];
  const toene = [fels.gneishell, fels.kalkdunkel, fels.gneis, fels.kalk];
  felsturm(b, { x, z, rx: r * 1.15, rz: r * 0.85, h, ringe, saat, n: b.lod ? 6 : 9, farbe: (i, j) => (j ? toene[floor(zufall(i + saat, j + 5) * 4)] : fels.nass), kuppe: P.grass[1] });
}

/** Freistehender Fels aus Ringen [Anteil der Höhe, Anteil des Radius, x-Versatz]: Rippen laufen senkrecht durch, kuppe ist die Farbe oben. */
function felsturm(b, { x, z, rx, rz, h, ringe, saat, n, farbe, kuppe }) {
  const punkt = (i, j) => {
    const [t, k, dx = 0] = ringe[j];
    const a = 2 * PI * (i % n) / n + saat;
    const q = k * (0.78 + 0.44 * zufall((i % n) + saat, j % 3));
    return [x + dx + sin(a) * q * rx, h * (t + (t > 0 && t < 1 ? 0.09 * (zufall(j, (i % n) + saat) - 0.5) : 0)), z + cos(a) * q * rz];
  };
  for (let j = 0; j + 1 < ringe.length; j++) for (let i = 0; i < n; i++) b.F.quad(punkt(i, j), punkt(i + 1, j), punkt(i + 1, j + 1), punkt(i, j + 1), farbe(i, j));
  const oben = () => b.F.poly(Array.from({ length: n }, (_, i) => punkt(i, ringe.length - 1)), kuppe);
  if (gruen(kuppe)) b.organisch(oben, RINDE);
  else oben();
}

export const busch = (b, x, y, z, r, ton = P.crown[1], form = true) => b.organisch(() => b.F.ball(x, y, z, r, ton, { laub: true, sy: 0.8, ws: b.lod ? 6 : 8, hs: b.lod ? 4 : 5 }), form);
/**
 * Laubbaum am Hang oder hinter einer Mauer, von dem nur die Krone zu sehen ist: Mitte y, Halbmesser r. Anders als ein Busch folgt er dem
 * Laub am Ort (b.ortslaub, dafür braucht das Teil laub: true), im Winter steht dort das Holz.
 */
export const krone = (b, x, y, z, r) => jahresbaum(b, x, y - 0.8 * r, z, r, 1.75 * r, ({ ton, form }) => busch(b, x, y, z, r, ton, form), true);

/** Linie durch Stützpunkte [u, Wert]. */
const linie = (punkte, u) => {
  for (let i = 1; i < punkte.length; i++) if (u <= punkte[i][0]) {
    const [[a, p], [c, q]] = [punkte[i - 1], punkte[i]];
    return p + (q - p) * (u - a) / (c - a);
  }
  return punkte.at(-1)[1];
};

/**
 * Berg als Gelände über einer Grundfläche w × tief. kamm: Höhe je Stelle u von −1 bis 1, hang: Anteil davon je Stelle v von 0 (vorn)
 * bis 1 (hinten), rippe(u, v): Vielfaches von v, damit Grate und Rinnen nach unten laufen. farbe(steil, y, i, j). Ergebnis: Höhe an (x, z).
 */
export function berg(b, { w, tief, vorn, h, kamm, hang, us, vs, rauh, rippe = () => 1, farbe }) {
  const hoehe = (u, v, i = 0, j = 0) => {
    const rand = abs(u) > 0.999 || v < 0.001 || v > 0.999;
    if (rand) return 0;
    return max(0.3, h * linie(kamm, u) * linie(hang, min(1, max(0, v * rippe(u, v)))) + (zufall(i, j) - 0.5) * rauh);
  };
  const ort = (i, j) => {
    const rand = i === 0 || i === us.length - 1 || j === 0 || j === vs.length - 1;
    const u = us[i];
    const v = vs[j];
    return [u * w / 2 + (rand ? 0 : (zufall(j, i + 3) - 0.5) * rauh * 0.8), hoehe(u, v, i, j), vorn - v * tief];
  };
  const wiese = [];
  const dreieck = (p, q, r, i, j) => {
    const [a, c] = [[0, 1, 2].map(k => q[k] - p[k]), [0, 1, 2].map(k => r[k] - p[k])];
    const n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    const steil = 1 - n[1] / (Math.hypot(...n) || 1);
    const f = farbe(steil, (p[1] + q[1] + r[1]) / 3, i, j);
    if (gruen(f)) wiese.push([p, q, r, f]);
    else b.F.tri(p, q, r, f);
  };
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
    const [p, q, r, s] = [ort(i, j), ort(i + 1, j), ort(i + 1, j + 1), ort(i, j + 1)];
    if ((i + j) % 2) { dreieck(p, q, r, i, j); dreieck(p, r, s, i, j); } else { dreieck(p, q, s, i, j); dreieck(q, r, s, i, j); }
  }
  b.organisch(() => { for (const [p, q, r, f] of wiese) b.F.tri(p, q, r, f); }, RINDE);
  return (x, z) => hoehe(x / (w / 2), (vorn - z) / tief);
}
export const teilung = (n, a = 0, e = 1) => Array.from({ length: n + 1 }, (_, i) => a + (e - a) * i / n);

// ==== Externsteine ========================================================================================================================
const sand = [mix(STEIN.grauwacke, STEIN.granit, 0.5), mix(STEIN.granit, FASSADE.travertin, 0.45), mix(STEIN.schiefer, STEIN.grauwacke, 0.4), mix(STEIN.granit, STEIN.kalk, 0.25)];
// Von links: der breite Grottenfels, der schlanke Turmfels mit dem Kopf, der dritte mit der Brücke hinüber, rechts die beiden letzten
const STEINE = [
  [-10.4, -5.4, 5.6, 4, 0.75, [[0, 1.08], [0.24, 1], [0.27, 0.95], [0.3, 1.01], [0.55, 0.93], [0.575, 0.87], [0.6, 0.93], [0.82, 0.76], [0.845, 0.7], [0.87, 0.74], [1, 0.5]]],
  [-0.9, -5.6, 2.7, 2.9, 1, [[0, 1.12], [0.3, 0.86], [0.325, 0.78], [0.35, 0.84], [0.6, 0.78, 0.15], [0.625, 0.7, 0.2], [0.65, 0.84, 0.25], [0.86, 1, 0.55], [0.88, 0.88, 0.6], [0.9, 0.96, 0.6], [1, 0.62, 0.5]]],
  [4.3, -5.2, 2.6, 2.8, 0.7, [[0, 1.2], [0.35, 1], [0.38, 0.92], [0.41, 0.98], [0.72, 0.94], [0.75, 0.86], [0.78, 0.9], [1, 0.52]]],
  [10.3, -6.2, 2.6, 2.7, 0.79, [[0, 1.15], [0.34, 0.98], [0.37, 0.9], [0.4, 0.99], [0.7, 0.9], [0.73, 0.82], [0.76, 0.9], [0.92, 0.84], [1, 0.55]]],
  [14.4, -6.8, 2.2, 2.6, 0.72, [[0, 1.1], [0.42, 0.98], [0.45, 0.9], [0.48, 0.98], [0.8, 0.9], [1, 0.56]]],
];
export const externsteine = davorFrei(teil(34, 12, 24, b => {
  const { F, lod } = b;
  STEINE.forEach(([x, z, rx, rz, hoch, ringe], s) => {
    const grob = lod ? ringe.filter((_, i) => i === 0 || i === ringe.length - 1 || i % 3 === 1) : ringe;
    felsturm(b, { x, z, rx, rz, h: 24 * hoch, ringe: grob, saat: s * 3 + 1, n: lod ? 7 : 12, kuppe: sand[1],
      farbe: (i, j) => sand[floor(zufall(floor(i / 2) + s * 5, floor(j / 3)) * 3.99)] });
  });
  // Der Steg zwischen dem dritten Felsen und dem Turmfels, dazu das Geländer auf dem Grottenfels
  const steg = 16.5;
  F.box(2.2, steg, -5.4, 2.6, 0.14, 1, HOLZ.eiche);
  if (!lod) {
    for (const z of [-4.94, -5.86]) {
      for (const y of [0.55, 1.05]) F.rod([0.95, steg + y, z], [3.45, steg + y, z], 0.04, P.steel, { seg: 5 });
      for (const x of [1, 2.2, 3.4]) F.rod([x, steg + 0.1, z], [x, steg + 1.08, z], 0.045, P.steel, { seg: 5 });
    }
  }
  for (const [x, z, r] of [[-4.6, -3.4, 1.3], [-2.9, -2.6, 0.9], [2, -2.7, 1.1], [7.2, -4.6, 1.7], [8, -2.9, 1], [12.4, -3.6, 1.1], [-15.9, -5.5, 1.2]]) busch(b, x, r * 0.55, z, r);
  for (const [x, z, g] of [[7.4, -8.6, 9.5], [-4.3, -9.4, 8.5]]) spruce(b, x, 0, z, 2.2, g);
  [[-6.2, -1.3], [0.9, -2.1], [6, -2], [15.9, -3.6]].forEach(([x, z], i) => findling(b, [x, 0.12, z], 0.5 + 0.3 * zufall(i, 2), sand[i % 4], i));
}));

// ==== Hohentwiel ==========================================================================================================================
const phonolith = [mix(STEIN.granit, STEIN.grauwacke, 0.5), mix(FASSADE.beton, STEIN.schiefer, 0.4), mix(STEIN.feldstein, FASSADE.schiefer, 0.35)];
const mauer = mix(STEIN.grauwacke, STEIN.kalk, 0.35);
export const hohentwiel = Object.assign(davorFrei(teil(28, 12, 25, b => {
  const { F, lod } = b;
  const h = 20;
  const hoehe = berg(b, {
    w: 28, tief: 11.4, vorn: -0.4, h, rauh: lod ? 0.4 : 0.75,
    kamm: [[-1, 0], [-0.93, 0.34], [-0.82, 0.78], [-0.72, 0.95], [-0.3, 0.97], [0.05, 0.92], [0.3, 0.76], [0.55, 0.56], [0.8, 0.32], [1, 0]],
    hang: [[0, 0], [0.16, 0.24], [0.36, 0.42], [0.48, 0.92], [0.6, 1], [0.78, 1], [0.9, 0.55], [1, 0]],
    us: lod ? [-1, -0.9, -0.76, -0.45, -0.1, 0.2, 0.5, 0.78, 1] : [-1, -0.93, -0.84, -0.74, -0.6, -0.46, -0.3, -0.14, 0.02, 0.16, 0.3, 0.44, 0.58, 0.72, 0.86, 1],
    vs: lod ? [0, 0.16, 0.36, 0.5, 0.78, 1] : [0, 0.09, 0.18, 0.28, 0.37, 0.43, 0.5, 0.6, 0.78, 0.9, 1],
    farbe: (steil, y, i, j) => (steil > 0.42 && y > 3.4 ? phonolith[floor(zufall(i, floor(j / 2)) * 2.99)] : hanggrund(b, P.grass[1 + (i + j) % 2])),
  });
  // Oben die Ruine der Festung: hohe Mauern mit leeren Fenstern und ausgebrochenem Rand
  const ruine = (x, z, w, hoch, zinken, drehen = 0) => {
    const y = hoehe(x, z) - 1.2;
    const n = zinken.length;
    const rand = zinken.map((k, i) => [w / 2 - w * i / (n - 1), hoch * k]);
    const loecher = lod ? [] : teilung(round(w / 1.5) - 1, -w / 2 + 0.75, w / 2 - 0.75).map(q => [[q - 0.24, hoch * 0.52], [q + 0.24, hoch * 0.52], [q + 0.24, hoch * 0.52 + 0.75], [q - 0.24, hoch * 0.52 + 0.75]]);
    b.at(x, y, z, drehen, () => F.extrude([[-w / 2, 0], [w / 2, 0], ...rand], -0.55, 0, mauer, { holes: loecher }));
  };
  ruine(-7.6, -5.9, 6.2, 5.2, [0.8, 0.95, 0.72, 1, 0.9, 0.62, 0.86]);
  ruine(-2.6, -6.4, 4.6, 4.4, [0.6, 0.9, 1, 0.7, 0.82]);
  ruine(1.4, -6.1, 3.4, 3.2, [0.55, 1, 0.75, 0.5]);
  ruine(-10.4, -7.3, 2.6, 4.6, [0.9, 1, 0.75], -PI / 2);
  F.box(-5.2, hoehe(-5.2, -8) - 1.4, -8, 2.4, 6.6, 2.4, mauer);
  F.box(-5.2, hoehe(-5.2, -8) + 5.2, -8, 2.7, 0.34, 2.7, STEIN.kalk, { bottom: true });
  // Wald am Hang
  const wald = lod ? 9 : 26;
  for (let i = 0; i < wald; i++) {
    const x = -11.6 + 24 * ((i * 0.618) % 1);
    const z = -1.3 - 2.9 * zufall(i, 4);
    const r = 0.75 + 0.55 * zufall(i, 6);
    krone(b, x, hoehe(x, z) + r * 0.35, z, r);
  }
  for (const [x, z] of [[5.4, -6.4], [8, -5.4], [10.4, -4.6], [3.6, -5.2]]) krone(b, x, hoehe(x, z) + 0.4, z, 1.2);
})), { laub: true });

// ==== Monte Kali ==========================================================================================================================
const salz = [mix(P.chalk, FASSADE.kiesel, 0.45), mix(FASSADE.kiesel, FASSADE.travertin, 0.4), mix(P.chalk, FASSADE.nebel, 0.3), mix(FASSADE.travertin, FASSADE.kiesel, 0.75)];
/** Die Abraumhalde: ein langer, oben flacher Berg aus Salz, seine Flanken sind von Regenrinnen durchzogen. */
export const monteKali = davorFrei(teil(32, 12, 15, b => {
  const { lod } = b;
  berg(b, {
    w: 32, tief: 11.5, vorn: -0.35, h: 14.4, rauh: lod ? 0.25 : 0.42,
    kamm: [[-1, 0], [-0.7, 0.8], [-0.62, 0.86], [-0.1, 0.94], [0.2, 0.97], [0.62, 1], [0.7, 0.93], [1, 0]],
    hang: [[0, 0], [0.5, 0.9], [0.58, 1], [0.82, 1], [1, 0]],
    us: teilung(lod ? 14 : 30, -1), vs: lod ? [0, 0.2, 0.4, 0.58, 0.82, 1] : [0, 0.12, 0.24, 0.36, 0.48, 0.58, 0.82, 1],
    rippe: u => 1 - 0.12 * (0.5 + 0.5 * cos(u * 15 * PI)),
    farbe: (steil, y, i, j) => (j === 0 ? salz[3] : salz[steil < 0.2 ? 2 : floor(zufall(floor(i / 2), 3) * 2 + zufall(i, j) * 1.4)]),
  });
  for (let i = 0; i < (lod ? 7 : 15); i++) busch(b, -15 + 30 * i / (lod ? 6 : 14), 0.4, -0.7 - 0.4 * zufall(i, 2), 0.7 + 0.45 * zufall(i, 8));
}));

// ==== Cerro de la Silla ===================================================================================================================
const sillafels = [mix(FASSADE.blech, STEIN.granit, 0.5), mix(FASSADE.schiefer, FASSADE.blech, 0.5)];
/** Der Sattelberg über Monterrey: links die breite Kuppe, in der Mitte die Senke, rechts die beiden spitzen Gipfel. */
export const cerroSilla = davorFrei(teil(30, 12, 19, b => {
  const { lod } = b;
  berg(b, {
    w: 30, tief: 11.6, vorn: -0.3, h: 18.4, rauh: lod ? 0.3 : 0.5,
    kamm: [[-1, 0], [-0.86, 0.34], [-0.66, 0.68], [-0.52, 0.87], [-0.42, 0.93], [-0.3, 0.88], [-0.18, 0.73], [-0.08, 0.7], [0.02, 0.83], [0.1, 0.97], [0.17, 0.9], [0.25, 0.98], [0.36, 0.88], [0.54, 0.7], [0.76, 0.42], [1, 0]],
    hang: [[0, 0], [0.12, 0.16], [0.4, 0.5], [0.72, 1], [0.8, 0.94], [1, 0]],
    us: lod ? [-1, -0.84, -0.64, -0.42, -0.26, -0.1, 0.02, 0.1, 0.17, 0.25, 0.5, 0.76, 1] : [-1, -0.93, -0.84, -0.74, -0.64, -0.52, -0.42, -0.3, -0.18, -0.08, 0.02, 0.1, 0.17, 0.25, 0.36, 0.48, 0.6, 0.73, 0.86, 1],
    vs: lod ? [0, 0.14, 0.36, 0.56, 0.74, 1] : [0, 0.09, 0.2, 0.32, 0.44, 0.56, 0.66, 0.74, 0.86, 1],
    rippe: u => 1 - 0.13 * (0.5 + 0.5 * cos(u * 9 * PI)),
    farbe: (steil, y, i, j) => (y > 12.5 && steil > 0.5 && zufall(i, j) > 0.3 ? sillafels[(i + j) % 2] : steil < 0.29 ? fels.moos : bergwald[floor(zufall(floor(i / 2), j) * 2.99)]),
  });
  for (let i = 0; i < (lod ? 6 : 14); i++) busch(b, -13.4 + 26.8 * i / (lod ? 5 : 13), 0.6, -1 - 0.5 * zufall(i, 2), 0.85 + 0.5 * zufall(i, 8));
}));

// ==== Èze =================================================================================================================================
const haeuser = [STEIN.kalk, STEIN.hellsand, FASSADE.travertin, STEIN.gelbsand];
const kirchgelb = mix(FASSADE.lehm, BLUMEN.gelb, 0.18);
/**
 * Das Felsendorf vom Weg gesehen: Links ziehen sich die Häuser aus hellem Stein am Hang hinauf, in der Mitte steht die gelbe Kirche mit ihrem
 * Turm, dahinter auf der Spitze die Reste der Burg, rechts bricht der kahle Fels ab.
 */
export const eze = davorFrei(teil(40, 12, 25, b => {
  const { F, lod } = b;
  const hoehe = berg(b, {
    w: 40, tief: 11.4, vorn: -0.4, h: 17, rauh: lod ? 0.3 : 0.55,
    kamm: [[-1, 0], [-0.9, 0.2], [-0.7, 0.42], [-0.45, 0.62], [-0.2, 0.8], [0, 0.93], [0.16, 1], [0.32, 0.94], [0.44, 0.78], [0.54, 0.78], [0.68, 0.72], [0.76, 0.48], [0.88, 0.16], [1, 0]],
    hang: [[0, 0], [0.14, 0.2], [0.28, 0.32], [0.38, 0.52], [0.5, 0.64], [0.62, 0.94], [0.72, 1], [0.84, 0.8], [1, 0]],
    us: lod ? [-1, -0.8, -0.56, -0.32, -0.08, 0.16, 0.36, 0.54, 0.68, 0.8, 1] : teilung(25, -1), vs: lod ? [0, 0.14, 0.38, 0.62, 0.84, 1] : [0, 0.08, 0.16, 0.27, 0.38, 0.5, 0.6, 0.72, 0.84, 1],
    farbe: (steil, y, i, j) => ((steil > 0.4 && i > (lod ? 6 : 17) && y > 3) || (steil > 0.55 && y > 6 && zufall(i, j) > 0.5) ? [fels.kalk, fels.kalkhell, fels.kalkdunkel][floor(zufall(i, j) * 2.99)] : P.grass[1 + (i + j) % 2]),
  });
  const haus = (x, z, w, hoch, drehen, i) => {
    const y = hoehe(x, z);
    b.at(x, y - 1.8, z, drehen, () => {
      F.box(0, 0, 0, w, hoch + 1.8, 2.6, haeuser[i % 4]);
      b.dach(() => F.extrude([[-w / 2 - 0.12, hoch + 1.8], [w / 2 + 0.12, hoch + 1.8], [0, hoch + 1.8 + w * 0.2]], -1.45, 1.45, i % 3 ? DECKE.moench : DECKE.terra));
      if (lod) return;
      b.at(0, 0, 1.3, 0, () => { for (const q of w > 2.6 ? [-0.7, 0.7] : [0]) for (const r of hoch > 3 ? [2.3, 3.7] : [2.5]) b.win(q, r, 0.55, 0.85, { flat: true, shutter: i % 2 ? LACK.taube : undefined, shutterW: 0.26 }); });
    });
  };
  [[-15.6, -4.6, 2.8, 2.4, 0.2], [-13, -4, 3, 3.1, 0.1], [-10.2, -4.4, 2.6, 2.6, -0.05], [-7.6, -4, 3.2, 3.3, 0], [-4.6, -4.2, 2.8, 2.8, 0.1], [-1.8, -3.8, 3, 3.1, -0.1],
    [-12, -7, 2.8, 2.6, 0.15], [-9.2, -6.8, 2.9, 3.2, 0], [-6.4, -7, 2.6, 2.6, 0.1], [-3.6, -6.8, 2.9, 3.2, -0.1], [6.6, -4.4, 2.6, 2.5, -0.2]].forEach((q, i) => { if (!lod || i % 3 !== 2) haus(...q, i); });
  // Die Kirche: gelb verputzt, daneben der viereckige Turm mit seiner offenen Glockenstube
  b.at(2.4, hoehe(2.4, -5) - 1.6, -5.4, 0, () => {
    F.box(0, 0, 0, 5, 5, 3.4, kirchgelb);
    b.dach(() => F.extrude([[-2.7, 5], [2.7, 5], [2.7, 5.2], [0, 6.2], [-2.7, 5.2]], -1.9, 1.9, DECKE.terra));
    F.box(-3.4, 0, -0.2, 1.8, 9.6, 1.8, kirchgelb);
    for (const y of [6.2, 9.4]) F.box(-3.4, y, -0.2, 2.1, 0.22, 2.1, STEIN.hellsand, { bottom: true });
    F.box(-3.4, 9.62, -0.2, 1.4, 0.5, 1.4, STEIN.hellsand, { skip: 'b' });
    b.at(-3.4, 0, 0.7, 0, () => b.sides(1.8, 1.8, () => F.rect(0, 6.9, 0.03, 0.75, 1.9, P.ink), 'frl'));
    if (!lod) for (const x of [-1.3, 1.3]) b.at(x, 0, 1.7, 0, () => b.win(0, 2.6, 0.6, 1.2, { flat: true }));
  });
  // Die Reste der Burg: verwitterte Mauern auf dem höchsten Fels, eine Ecke steht noch hoch
  const y = hoehe(3.4, -8.2) - 1.6;
  for (const [x, z, w, oben] of [[2.4, -8, 3, [3.4, 3.9, 3.2, 4.6, 4.4]], [5, -8.4, 3.4, [3.1, 5.6, 5.4, 3.6, 2.4]], [6.6, -7.8, 1.8, [2, 2.7, 1.4]]]) {
    b.at(x, y, z, 0, () => F.extrude([[-w / 2, 0], [w / 2, 0], ...oben.map((h, i) => [w / 2 - w * i / (oben.length - 1), h])], -1.2, 0, mauer));
  }
  // Am Fuß Bäume und Gärten, am Fels bleibt es kahl
  for (let i = 0; i < (lod ? 12 : 34); i++) {
    const [x, z] = [-18 + 31 * ((i * 0.618) % 1), -0.9 - 2.3 * ((i * 0.387) % 1)];
    const r = 0.8 + 0.5 * zufall(i, 4);
    busch(b, x, hoehe(x, z) + r * 0.3, z, r);
  }
}));

// ==== Petra ===============================================================================================================================
const rose = [mix(STEIN.rotsand, STEIN.tuff, 0.5), mix(STEIN.tuff, STEIN.tufflicht, 0.45), mix(STEIN.rotsand, FASSADE.lehm, 0.45), mix(STEIN.tuff, STEIN.sandstein, 0.5)];
const [NISCHE, HOCH] = [9.3, 24.4]; // halbe Breite und Höhe der Nische, in der die Fassade steht
/** Das Schatzhaus: aus der Felswand gehauen, unten sechs Säulen mit Giebel, oben der gesprengte Giebel mit dem Rundtempel und der Urne. */
export const petra = davorFrei(teil(37, 12, 31, b => {
  const { F, G, lod } = b;
  const reihen = lod ? [[0, -0.3], [0.3, -0.7], [0.62, -1.1], [0.95, -1.9], [1, -4], [1, -9.4], [0, -11.8]] : [[0, -0.3], [0.1, -0.5], [0.22, -0.9], [0.36, -0.7], [0.5, -1.2], [0.64, -1], [0.78, -1.5], [0.92, -1.4], [1, -2.6], [1, -9.4], [0, -11.8]];
  const wand = { reihen, zacken: 1, ruhig: x => abs(x) === NISCHE, farbe: (i, j) => rose[(j + (zufall(i, j) > 0.72 ? 1 : 0)) % 4] };
  felswand(b, { ...wand, spalten: [[-18.3, 21], [-17.2, 25], [-15, 28.4], [-12.6, 27], [-10.8, 29.6], [-NISCHE, 29]] });
  felswand(b, { ...wand, spalten: [[NISCHE, 29], [11, 28], [12.9, 30.4], [15.2, 27.6], [17.3, 24.6], [18.3, 20]] });
  felswand(b, { ...wand, spalten: [[-NISCHE, 29, HOCH], [-4.6, 28.2, HOCH], [0, 29.8, HOCH], [4.6, 28.6, HOCH], [NISCHE, 29, HOCH]] });
  const stein = STEIN.tufflicht;
  const hell = mix(STEIN.tufflicht, STEIN.hellsand, 0.5);
  const tief = mix(STEIN.rotsand, P.walnut, 0.45);
  const [w, z] = [18, -2.6];
  F.box(0, 0, -7.2, 2 * NISCHE - 0.02, HOCH + 0.6, 6, rose[1], { skip: 'btlr' });
  F.box(0, 0, -2.6, w, 0.7, 3.4, stein);
  if (!lod) F.box(0, 0, -0.62, 6, 0.36, 0.7, hell);
  const saeule = (x, y, hoch, r, zz = z) => {
    F.cyl(x, y, zz, r, r * 0.84, hoch, stein, { seg: lod ? 7 : 12, bottom: false });
    F.box(x, y + hoch, zz, r * 2.7, r * 0.9, r * 2.7, hell, { bottom: true });
    if (!lod) F.box(x, y, zz, r * 2.5, r * 0.5, r * 2.5, hell);
  };
  // Unten: sechs Säulen, dahinter das dunkle Tor, zu beiden Seiten je ein flaches Relief
  for (const x of [-7.9, -5, -2.4, 2.4, 5, 7.9]) saeule(x, 0.7, 7.2, 0.66);
  G.box(0, 0.7, -4.1, 3.1, 5.8, 0.2, P.ink, { skip: 'b' });
  F.box(0, 6.5, -4.08, 3.9, 0.5, 0.3, hell);
  for (const s of [-1, 1]) {
    F.box(s * 1.75, 0.7, -4.08, 0.4, 5.8, 0.3, hell);
    F.box(s * 6.45, 2.4, -4.12, 1.7, 3.4, 0.3, tief);
  }
  F.box(0, 8.5, -3.1, w, 1.1, 2.5, stein, { bottom: true });
  F.box(0, 9.6, -3, w + 0.5, 0.35, 2.9, hell, { bottom: true });
  F.extrude([[-6.1, 9.95], [6.1, 9.95], [0, 12.3]], -4.2, -1.75, stein);
  F.extrude([[-4.8, 10.2], [4.8, 10.2], [0, 11.95]], -1.76, -1.7, tief, { sides: false, caps: 'f' });
  // Darüber die Brüstung, auf ihr die Säulen des Obergeschosses
  F.box(0, 9.95, -3.7, w - 0.4, 2.35, 1.4, stein);
  const [auf, oben] = [12.3, 5.3];
  for (const s of [-1, 1]) {
    for (const x of [8, 5.2]) saeule(s * x, auf, oben, 0.52, -3.55);
    F.box(s * 6.6, auf + 1, -4.12, 1.5, 3.2, 0.3, tief);
    const gesims = auf + oben + 0.47;
    F.box(s * 6.6, gesims, -3.6, 4.4, 0.8, 1.7, stein, { bottom: true });
    F.box(s * 6.6, gesims + 0.8, -3.55, 4.8, 0.28, 2, hell, { bottom: true });
    // Halber Giebel, nach innen hoch und dort abgeschnitten
    const giebel = [[s * 8.9, gesims + 1.08], [s * 4.3, gesims + 1.08], [s * 4.3, gesims + 3.2]];
    F.extrude(s > 0 ? giebel.slice().reverse() : giebel, -4.2, -2.6, stein);
  }
  // Der Rundtempel in der Mitte mit Kegeldach und Urne
  F.cyl(0, auf, -4, 1.25, 1.25, oben, tief, { seg: lod ? 8 : 14 });
  for (const a of lod ? [-0.6, 0.6] : [-1.15, -0.4, 0.4, 1.15]) saeule(sin(a) * 2, auf, oben, 0.4, -4 + cos(a) * 2);
  F.lathe(0, auf + oben + 0.36, -4, [[2.1, 0], [2.6, 0.3], [2.6, 0.95], [2.85, 1.05], [2.85, 1.3], [1.5, 2.5], [0.5, 3.3]], [stein, stein, hell, hell, stein, stein], { seg: lod ? 10 : 18, bottom: true });
  F.lathe(0, auf + oben + 3.6, -4, [[0.4, 0], [0.95, 0.75], [0.85, 1.35], [0.45, 1.6], [0.55, 1.9], [0.1, 2.3]], hell, { seg: lod ? 7 : 12 });
  // Vor der Wand liegen Blöcke
  [[-14.6, -0.4, 0.9], [-11.4, 0.1, 0.6], [12.2, 0, 0.8], [16, -0.6, 1]].forEach(([x, zz, r], i) => findling(b, [x, 0.15, zz], r, rose[i % 4], i));
}));

// ==== Grazer Schlossberg ==================================================================================================================
const dolomit = [mix(FASSADE.travertin, FASSADE.kiesel, 0.6), mix(STEIN.kalk, FASSADE.kiesel, 0.5), mix(STEIN.grauwacke, FASSADE.travertin, 0.5)];
const stiege = { stein: mix(STEIN.kalk, STEIN.grauwacke, 0.45), gelaender: mix(DECKE.blechgruen, STEIN.granit, 0.4), bastei: mix(STEIN.tufflicht, FASSADE.travertin, 0.5) };
/** Der bewaldete Schlossberg: oben der Uhrturm (uhr) neben der langen Mauer der Bastei, vorn am hellen Fels die Stiege im Zickzack. */
export const schlossberg = uhr => Object.assign(teil(42, 14, 43.5, b => {
  const { F, lod } = b;
  const hoehe = berg(b, {
    w: 42, tief: 13.4, vorn: -0.4, h: 25, rauh: lod ? 0.4 : 0.8,
    kamm: [[-1, 0], [-0.88, 0.42], [-0.7, 0.72], [-0.5, 0.9], [-0.2, 1], [0.3, 1], [0.62, 0.95], [0.78, 0.7], [0.9, 0.38], [1, 0]],
    hang: [[0, 0], [0.12, 0.2], [0.3, 0.6], [0.42, 0.9], [0.5, 1], [0.82, 1], [1, 0]],
    us: lod ? teilung(10, -1) : teilung(20, -1), vs: lod ? [0, 0.12, 0.32, 0.5, 0.82, 1] : [0, 0.07, 0.15, 0.24, 0.33, 0.42, 0.5, 0.66, 0.82, 1],
    // Fels schaut nur um die Stiege hervor, sonst ist der ganze Hang bewaldet
    farbe: (steil, y, i, j) => (steil > 0.3 && i > (lod ? 3 : 7) && i < (lod ? 7 : 14) && zufall(i, j) > 0.3 ? dolomit[floor(zufall(i, j) * 2.99)] : hanggrund(b, P.grass[1 + (i + j) % 2])),
  });
  // Die Bastei: eine lange, leicht geneigte Mauer unter dem Turm
  const oben = 25;
  F.extrude([[-1.4, oben - 3.4], [15.2, oben - 3.4], [15, oben + 0.5], [-1.2, oben + 1.1]], -7.2, -6.2, stiege.bastei);
  if (!lod) F.extrude([[-1.4, oben + 1.1], [15.2, oben + 0.5], [15.2, oben + 0.72], [-1.4, oben + 1.32]], -7.3, -6.05, stiege.stein);
  for (const [x, g] of [[5.4, 4.4], [8.2, 5], [11.4, 4.6]]) spruce(b, x, min(oben, hoehe(x, -8.4)) - 0.3, -8.4, 0.7, g);
  b.xf([-4.4, oben - 0.4, -4.4], [0, 0, 0], 0.55, () => uhr.bau(b));
  F.box(-4.4, oben - 1.4, -9.35, 6.9, 1.8, 6.9, stiege.bastei, { skip: 'b' });
  // Die Stiege: vier Läufe, jeder auf seiner Stützmauer
  const wege = [[-3, 0.2, 7.5, 5.2, -1.5], [7.5, 5.2, -1.5, 10.4, -2.6], [-1.5, 10.4, 6.5, 15.4, -3.8], [6.5, 15.4, 0.5, 20.4, -5]];
  for (const [x0, y0, x1, y1, z] of wege) {
    const [l, r] = x0 < x1 ? [[x0, y0], [x1, y1]] : [[x1, y1], [x0, y0]];
    F.extrude([[l[0] - 0.7, max(0, l[1] - 3.2)], [r[0] + 0.7, max(0, r[1] - 3.2)], [r[0] + 0.7, r[1]], r, l, [l[0] - 0.7, l[1]]], z - 1.6, z, stiege.stein);
    if (lod) { F.rod([l[0], l[1] + 0.85, z - 0.12], [r[0], r[1] + 0.85, z - 0.12], 0.16, stiege.gelaender, { seg: 4 }); continue; }
    F.rod([l[0], l[1] + 1, z - 0.12], [r[0], r[1] + 1, z - 0.12], 0.11, stiege.gelaender, { seg: 5 });
    const n = 9;
    for (let i = 0; i <= n; i++) F.box(l[0] + (r[0] - l[0]) * i / n, l[1] + (r[1] - l[1]) * i / n, z - 0.12, i % 3 ? 0.12 : 0.34, i % 3 ? 1 : 1.25, i % 3 ? 0.12 : 0.34, stiege.gelaender);
  }
  // Wald: am Hang dicht, um die Stiege bleibt der Fels frei
  const n = lod ? 40 : 150;
  for (let i = 0; i < n; i++) {
    const x = -19 + 38 * ((i * 0.618) % 1);
    const z = -1.6 - 5.6 * ((i * 0.387) % 1);
    if (x > -5 && x < 9.6 && z > -6) continue;
    const r = 1.1 + 0.8 * zufall(i, 6);
    krone(b, x, hoehe(x, z) + r * 0.3, z, r);
  }
  for (const [x, r] of [[-14, 1.6], [-11.4, 1.9], [-8.6, 1.5], [16.6, 1.6]]) krone(b, x, hoehe(x, -8.6) + r * 0.5, -8.6, r);
}), { laub: true });

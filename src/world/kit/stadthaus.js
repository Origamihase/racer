// Stadt-Baukasten, Teil Großstadt: die Häuser an den Straßen der Orte ab 300.000 Einwohnern (Eigentümer, Testfahrt vom
// 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“). Vorher standen dort die
// Reihenhäuser und Läden der Kleinstadt, sechs bis acht Meter breit, zwei bis vier Geschosse hoch.
//
// Hier sind es ganze Stadthäuser: 11 bis 17 m breit, fünf bis sieben Geschosse (Amerika und Japan mehr), unten zwei
// Läden mit der Haustür dazwischen. Man fährt an ihnen vorbei und sieht sie fast nur im flachen Winkel, deshalb trägt
// die Fassade, was vorsteht: Erker, Balkone, Gesimse, Giebel, an der Ecke ein Turm. Die Fenster oben sind bündig, so
// kostet ein Meter Straße nah wie fern weniger Dreiecke als die Reihenhäuser davor (grossstadt-test misst es).
//
// Dieselben Regeln wie in town.js: Mitte der Vorderkante im Ursprung, schaut nach +z, reicht nach −z. Wände in T (Farbe
// des Orts), Dachflächen in R (Dachfarbe des Orts), Fenster, Türen und Schilder in G, der Rest in F.
import { PAL, CITY, FENSTER, atlasAspect, dachbelag, mix } from './citycore.js';
import { DOORS, R, WHITE, arch, ladenzeichen, mansardprofil, onion, schildBreite, shopFront } from './haus-bau.js';
import { BACKSTEINE, FASSADE } from './palette.js';
import { ECKNAMEN, LADENHOEFE, NAMEN } from './grossstadt-plan.js';

const TURM = 1.75; // Halbmesser der Ecktürme
const SCHWELLE = 0.15; // die Läden der Großstadt liegen fast auf der Höhe des Gehwegs
export const LADEN = 1.16; // um so viel größer als in der Kleinstadt sind Schaufenster, Ladentür und Schild
// So weit fallen die Markisen ab: Ihr Saum hängt damit unter 2,2 m, und wer darunter geht, klappt den Regenschirm zu
// (citycore.js VOR.schirm). Vier Zentimeter darüber stachen die Schirme hindurch
export const MARKISE = 0.5;
const SCHILD = SCHWELLE + (2.62 + 0.52) * LADEN + 0.05; // darunter hängt nichts vor den Ladenschildern (shopFront)
const RAHMEN = FASSADE.weiss;
const CREME = FASSADE.creme;
const SCHIEFER = FASSADE.anthrazit;
const ZINK = 0x7b8794;
const KUPFER = 0x86ac9e;
const EISEN = PAL.darkMetal;

// --- Bauteile ------------------------------------------------------------------------------------------------------

/**
 * Senkrechte Wände über dem Linienzug pts = [[x, z], …] (von der Straße gesehen von links nach rechts), von y0 bis y1.
 * o.oben, o.unten: Deckel; o.pts1: der Linienzug oben, wenn er ein anderer ist (Kragsteine, geneigte Dächer).
 */
export function prisma(P, pts, y0, y1, col, o = {}) {
  const auf = o.pts1 ?? pts;
  const n = o.rund ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % pts.length;
    P.quad([pts[i][0], y0, pts[i][1]], [pts[j][0], y0, pts[j][1]], [auf[j][0], y1, auf[j][1]], [auf[i][0], y1, auf[i][1]], col, o);
  }
  if (o.oben) P.poly(auf.map(([x, z]) => [x, y1, z]), col, { k: o.k });
  if (o.unten) P.poly(pts.map(([x, z]) => [x, y0, z]).reverse(), col, { k: 0.7 });
}

/**
 * Leiste quer über die Front: Mitte x, Breite w, Unterkante y, Höhe h, Ausladung t. Unten dunkel, wie im Schatten. Nah
 * greift sie an den runden Hausecken in die Wand, fern endet sie an ihr: Dort lägen ihre Enden in den Seitenwänden.
 * o.g: Verlauf von unten nach oben, o.P: der Eimer.
 */
export function leiste(b, x, w, y, h, t, col, { g = [0.68, 1.06], P = b.F, frei = false } = {}) {
  const tief = b.lod ? 0 : 0.06;
  P.box(x, y, (t - tief) / 2, w, h, t + tief, col, { skip: frei ? undefined : 'k', g });
}

/** Vordach über den Läden: eine Platte über die ganze Front, Unterkante y. */
function ladendach(b, m, y, col, h = 0.24, t = 1.3) {
  leiste(b, 0, m.w, y, h, t, col, { g: [0.6, 1.04] });
  m.vor = Math.max(m.vor, t);
}

/** Heller Streifen im Mauerwerk eines Geschosses auf der Höhe seiner Fenster, nur zwischen ihnen (nah). */
function zwischen(b, m, y, h, col) {
  if (b.lod) return;
  const a = m.fenster.w / 2 + 0.13;
  for (let i = 0; i <= m.n; i++) {
    const [x0, x1] = [i ? m.x(i - 1) + a : -m.w / 2 + 0.04, i < m.n ? m.x(i) - a : m.w / 2 - 0.04];
    b.G.rect((x0 + x1) / 2, y, 0.012, x1 - x0, h, col);
  }
}

/** Kragsteine unter einer Leiste, je abstand Meter einer (nur nah). */
function kragsteine(b, x, w, y, h, t, col, abstand) {
  if (b.lod) return;
  const n = Math.max(2, Math.round(w / abstand));
  for (let i = 0; i <= n; i++) b.F.box(x - w / 2 + 0.2 + ((w - 0.4) * i) / n, y - h, t / 2, 0.2, h, t, col, { skip: 'kt', g: [0.75, 1] });
}

/** Eisernes Geländer an drei Seiten einer Platte: Mitte x, Oberkante der Platte y, Breite w, Tiefe t vor der Wand. */
function gelaender(b, x, y, w, t, col = EISEN, h = 0.95) {
  const { F, G } = b;
  F.box(x, y + h, t - 0.04, w, 0.07, 0.07, col, { skip: 'k' });
  for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.035), y + h, t / 2 - 0.04, 0.07, 0.07, t - 0.08, col, { skip: 'fk' });
  if (b.lod) return;
  const n = Math.max(2, Math.round(w / 0.32));
  for (let i = 0; i <= n; i++) G.rect(x - w / 2 + 0.04 + ((w - 0.08) * i) / n, y, t - 0.03, 0.05, h, col);
  const m = Math.max(1, Math.round(t / 0.32));
  for (const s of [-1, 1]) b.at(x + s * (w / 2 - 0.02), 0, t / 2, (s * Math.PI) / 2, () => {
    for (let i = 0; i < m; i++) G.rect(-t / 2 + ((i + 0.5) * t) / m, y, 0, 0.05, h, col);
  });
}

/** Balkon: Platte und eisernes Geländer, oder (farbe) eine geschlossene Brüstung. y: Fußboden des Geschosses. */
export function balkon(b, x, y, w, t, farbe) {
  const { F } = b;
  F.box(x, y - 0.18, t / 2 - 0.03, w, 0.16, t + 0.06, farbe === undefined ? PAL.stone : PAL.concrete, { skip: 'k', g: [0.62, 1] });
  if (farbe === undefined) return gelaender(b, x, y - 0.02, w, t);
  F.box(x, y - 0.02, t - 0.05, w - 0.04, 1, 0.1, farbe, { skip: b.lod ? 'bk' : 'b' });
  for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.07), y - 0.02, t / 2 - 0.05, 0.1, 1, t - 0.1, farbe, { skip: 'bfk', k: 0.94 });
}

/** Rund geschnittener Busch auf einer Dachterrasse: Mitte (x, y, z), Halbmesser r. */
export function busch(b, x, y, z, r, col) {
  b.organisch(() => b.F.ball(x, y, z, r, col, { ws: b.lod ? 5 : 7, hs: b.lod ? 3 : 5, sy: 0.8 }), true);
}

/** Fenster der oberen Geschosse: nah bündig mit Füllung, fern Scheibe mit Sturz und Bank. */
function fenster(b, x, y, w, h, o) {
  const { G } = b;
  if (b.lod === 0) {
    b.win(x, y, w, h, o);
    if (!o.flat) return;
    // senkrechte Sprossen eines breiten Glasfelds (Kaufhaus)
    for (let i = 1; i <= (o.sprossen ?? 0); i++) G.rect(x + (i / (o.sprossen + 1) - 0.5) * w, y, 0.052, 0.08, h, o.frame);
    if (o.gitter === undefined) return;
    // niedriges Eisengitter vor einem bodentiefen Fenster (Paris)
    b.F.box(x, y + 0.87, 0.1, w + 0.22, 0.06, 0.08, o.gitter, { skip: 'kb' });
    for (let i = 0; i < 5; i++) G.rect(x + (i / 4 - 0.5) * (w - 0.08), y, 0.09, 0.05, 0.88, o.gitter);
    return;
  }
  G.rect(x, y, 0.015, w, h, FENSTER.glas, { g: [1.12, 0.7], licht: b.brennt(x, y), glas: b.fensterWahl(x, y) });
  G.rect(x, y + h, 0.015, w + 0.18, 0.12, o.frame);
  G.rect(x, y - 0.12, 0.015, w + 0.18, 0.12, o.frame);
}

/** Verdachung über einem Fenster (y: Oberkante der Fasche): Gesims, darauf ein Dreieck oder ein Bogen (nur nah). */
function verdachung(b, art, x, y, w, col) {
  if (b.lod) return;
  const a = w / 2 + 0.28;
  leiste(b, x, 2 * a, y + 0.06, 0.13, 0.27, col);
  const yo = y + 0.185;
  if (art === 'spitz') b.F.extrude([[x - a, yo], [x + a, yo], [x, yo + a * 0.52]], -0.02, 0.22, col, { caps: 'f' });
  else if (art === 'bogen') {
    const pts = [[x - a, yo]];
    for (let i = 0; i <= 5; i++) pts.push([x + Math.cos((i / 5) * Math.PI) * -a * -1, yo + 0.02 + Math.sin((i / 5) * Math.PI) * a * 0.48]);
    b.F.extrude(pts, -0.02, 0.22, col, { caps: 'f', crease: 0.6 });
  }
}

/**
 * Erker vor der Wand: Achse x, Breite breit, Geschosse von … bis, Ausladung t, vorn schmaler (schraeg: Anteil), unten auf
 * einem Kragstein. oben: 'balkon' mit Geländer, 'haube' ein kleines Walmdach, sonst eine Platte. tiefer: Er endet so viel
 * unter dem nächsten Geschoss. Gibt seine Oberkante zurück.
 */
function erker(b, m, e) {
  const { T, F } = b;
  const t = e.t ?? 0.95;
  const a = e.breit / 2;
  const c = a - t * (e.schraeg ?? 0.62);
  const zug = (q, s) => [[e.x - a * q, -0.02], [e.x - c * q, t * s], [e.x + c * q, t * s], [e.x + a * q, -0.02]];
  const y0 = m.boden(e.von) - 0.25;
  const y1 = m.boden(e.bis + 1) - 0.12 - (e.tiefer ?? 0);
  const haube = Math.min(1.05, m.fenster.brust - 0.12); // (bis unter das Fenster darüber)
  const wand = e.wand ?? T;
  prisma(wand, zug(1, 1), y0, y1, e.col ?? WHITE, { g: [0.94, 1.03] });
  prisma(F, zug(0.5, 0.2), Math.max(y0 - 0.75, SCHILD), y0, m.gesims, { pts1: zug(1.04, 1.06), unten: true, g: [0.62, 0.95] });
  const [mx, mz, dreh, breite] = [(a + c) / 2, t / 2, Math.atan2(t, a - c), Math.hypot(t, a - c)];
  for (let f = e.von; f <= e.bis; f++) {
    const y = m.boden(f) + m.fenster.brust;
    const o = { frame: m.rahmen, flat: true, cross: 1, ...e.fenster };
    b.at(e.x, 0, t, 0, () => fenster(b, 0, y, 2 * c - 0.42, m.fenster.h, o));
    for (const s of [-1, 1]) b.at(e.x + s * mx, 0, mz, s * dreh, () => fenster(b, 0, y, breite - 0.42, m.fenster.h, o));
    if (f < e.bis && !b.lod) prisma(F, zug(1.035, 1.05), m.boden(f + 1) - 0.2, m.boden(f + 1) - 0.06, m.gesims, { g: [0.7, 1.05], oben: true });
  }
  prisma(F, zug(1.06, 1.08), y1, y1 + 0.2, m.gesims, { oben: true, unten: true, g: [0.7, 1.05] });
  if (e.oben === 'balkon') gelaender(b, e.x, y1 + 0.2, 2 * a * 0.98, t);
  else if (e.oben === 'haube') prisma(e.dach === undefined ? b.R : F, zug(1.02, 1.03), y1 + 0.2, y1 + 0.2 + haube, e.dach ?? WHITE, { pts1: zug(0.3, 0.12), oben: true, g: [0.85, 1.05] });
  m.vor = Math.max(m.vor, t * 1.08);
  return y1 + 0.2;
}

/** Umrisse der Zwerchgiebel, Halbbreite 1, Höhe 1: von der Traufe rechts bis zur Spitze. */
const GIEBEL = {
  spitz: [[1, 0], [0, 1]],
  stufe: [[1, 0], [1, 0.22], [0.76, 0.22], [0.76, 0.44], [0.52, 0.44], [0.52, 0.66], [0.28, 0.66], [0.28, 0.88], [0.13, 0.88], [0.13, 1]],
  schweif: [[1, 0], [0.98, 0.2], [0.8, 0.27], [0.72, 0.45], [0.55, 0.6], [0.48, 0.74], [0.26, 0.8], [0.14, 0.94], [0, 1]],
  glocke: [[1, 0], [0.86, 0.12], [0.74, 0.34], [0.66, 0.58], [0.46, 0.76], [0.38, 0.86], [0.2, 0.95], [0, 1]],
  flach: [[1, 0], [1, 0.62], [0.72, 0.72], [0.4, 0.92], [0, 1]],
};

/**
 * Giebel über der Traufe: Mitte x, Breite w, Höhe h, mit Fenstern und einem Dach dahinter, tief Meter ins Hauptdach hinein.
 * ganz: Hinter ihm liegt gleich das Dach des Hauses, so breit, mit dem First um so viel über der Traufe ([Breite, Höhe]).
 */
function giebel(b, m, { x = 0, w, h, art = 'schweif', n = 1, tief = 3.4, vor = 0.06, rand = m.gesims, rund, ganz }) {
  const { T, F } = b;
  const a = w / 2;
  const halb = GIEBEL[art];
  const um = (q) => [...halb.map(([u, v]) => [x + u * a * q, m.H + v * h * (q > 1 ? 1 + (q - 1) * 0.55 : 1)]), ...[...halb].reverse().filter(([u]) => u > 0).map(([u, v]) => [x - u * a * q, m.H + v * h * (q > 1 ? 1 + (q - 1) * 0.55 : 1)])];
  T.extrude(um(1), -0.34, vor, WHITE, { caps: 'fb', crease: 0.85, g: [0.95, 1.05] });
  // heller Rand: eine etwas größere Scheibe dahinter
  F.extrude(um(1.07), -0.26, vor - 0.05, rand, { caps: 'fb', crease: 0.85 });
  const [ww, wh] = [Math.min(1.1, m.fenster.w), Math.min(h * 0.4, m.fenster.h * 0.85)];
  b.at(0, 0, vor, 0, () => {
    for (let i = 0; i < n; i++) fenster(b, x + (i - (n - 1) / 2) * (ww + 0.75), m.H + h * 0.12, ww, wh, { frame: m.rahmen, flat: true, cross: 1 });
    if (rund && !b.lod) b.G.disc(x, m.H + h * 0.72, 0.014, 0.32, FENSTER.glas, { seg: 10 });
  });
  const [breit, hoch] = ganz ?? [w * (art === 'stufe' ? 0.94 : 0.9), h * (art === 'spitz' ? 0.93 : 0.8)];
  const y = ganz ? m.H + 0.07 : m.H - 0.05;
  b.gable(x, y, -0.3 - tief / 2, breit, tief, hoch, WHITE, { axis: 'z', oe: ganz ? 0 : 0.05, og: 0, t: 0.14, ridge: false, part: b.R });
  // Rückwand: Ohne sie schiene die Sonne unter dem Dach hindurch, und der Schatten auf der Straße hätte Löcher
  // Drei Zentimeter im Dach. Genau an der Dachkante flimmerte die ganze schräge Fuge von hinten.
  const hinten = -0.3 - tief + 0.03;
  T.tri([x + breit / 2, m.H - 0.05, hinten], [x - breit / 2, m.H - 0.05, hinten], [x, y + hoch, hinten], WHITE, { k: 0.8 });
  m.h = Math.max(m.h, m.H + h * 1.05);
}

/** Gauben auf einer schrägen Dachfläche: xs Mitten, y0 Fuß, zf ihre Vorderseite, nach hinten um lauf je Meter Höhe tiefer. */
function gauben(b, m, xs, y0, zf, lauf, o = {}) {
  const { T, F } = b;
  const w = o.w ?? 1.45;
  const h = o.h ?? 1.55;
  const tief = (h + 0.55) * lauf + 0.45;
  for (const x of xs) {
    if (m.turmX !== null && Math.abs(x - m.turmX) < TURM + w / 2 + 0.25) continue;
    (o.wand === undefined ? T : F).box(x, y0, zf - tief / 2, w, h, tief, o.wand ?? WHITE, { skip: 'kb', k: 0.98 });
    b.at(x, 0, zf, 0, () => fenster(b, 0, y0 + 0.24, w - 0.55, h - 0.5, { frame: m.rahmen, flat: true, cross: 1 }));
    if (o.art === 'bogen') {
      const pts = [];
      const n = b.lod ? 3 : 6;
      for (let i = 0; i <= n; i++) pts.push([Math.cos((i / n) * Math.PI) * (w / 2 + 0.12), y0 + h - 0.02 + Math.sin((i / n) * Math.PI) * 0.55]);
      b.at(x, 0, 0, 0, () => b.R.extrude(pts, zf - tief, zf + 0.14, WHITE, { g: [0.9, 1.06], crease: 0.5 }));
    } else if (o.art === 'flach') F.box(x, y0 + h, zf - tief / 2 + 0.1, w + 0.3, 0.14, tief + 0.2, o.dach ?? m.gesims, { skip: 'k', g: [0.75, 1.05] });
    else {
      b.gable(x, y0 + h, zf - tief / 2, w, tief, 0.6, WHITE, { axis: 'z', oe: 0.14, og: 0.14, t: 0.12, ridge: false, part: b.R });
      T.tri([x - w / 2, y0 + h, zf], [x + w / 2, y0 + h, zf], [x, y0 + h + 0.6, zf], WHITE, { k: 0.98 });
    }
  }
}

// --- Dächer ---------------------------------------------------------------------------------------------------------

/**
 * Satteldach über die ganze Breite, First parallel zur Straße rh über der Traufe. An beiden Enden steht eine Giebelwand: Ist der
 * Nachbar niedriger, sähe man sonst unter dem Dach hindurch. gesims: [Höhe, Ausladung] des Gesimses unter der Traufe, dann
 * beginnt das Dach in ihm; sonst steht es oe Meter über, um hoch angehoben, damit darunter Platz ist, und liegt auf Sparren.
 */
function satteldach(b, m, rh, { gesims, oe = 0, hoch = 0, sparren } = {}) {
  const { w, d } = m;
  const H = m.H + hoch;
  const sl = (rh / d) * 2;
  // (die Dachhaut ist 24 cm dick und liegt 7 cm über der Wandkrone, citycore.js gable: Ihre Kante bleibt im Gesims stecken)
  const vor = gesims ? Math.min(gesims[1] - 0.06, (gesims[0] - 0.17) / sl) : oe;
  b.gable(0, H, -d / 2, w, d, rh, WHITE, { axis: 'x', og: 0.02, oe: vor, part: b.R });
  if (hoch) b.T.box(0, m.H, -d / 2, w, hoch, d, WHITE, { skip: 'b', g: [0.98, 1] });
  for (const s of [-1, 1]) b.T.tri([(s * w) / 2, H, s > 0 ? 0 : -d], [(s * w) / 2, H, s > 0 ? -d : 0], [(s * w) / 2, H + rh, -d / 2], WHITE, { k: 0.96 });
  if (sparren !== undefined && !b.lod) {
    const n = Math.round(w / 0.8);
    const lang = (vor - 0.05) * Math.hypot(1, sl);
    for (let i = 0; i <= n; i++) b.xf([-w / 2 + 0.2 + ((w - 0.4) * i) / n, H - 0.17, 0], [Math.atan(sl), 0, 0], 1, () => b.F.box(0, -0.15, lang / 2, 0.14, 0.17, lang, sparren, { skip: 'kt', g: [0.8, 1] }));
  }
  m.h = Math.max(m.h, H + rh + 0.2);
}

/** Mansarddach über die ganze Breite: steile Schürze vorn und hinten, oben flach. xs: Mitten der Gauben. */
function mansarde(b, m, { rh = 3, ein = 1.35, xs = [], ...gaube } = {}) {
  const { w, d, H } = m;
  const vor = 0.14;
  const profil = [[-d / 2 - vor, H - 0.02], [d / 2 + vor, H - 0.02], [d / 2 - ein, H + rh], [-d / 2 + ein, H + rh]];
  mansardprofil(b, profil, -d / 2, w / 2 - 0.01, [0.82, 1.05]);
  b.R.box(0, H + rh, -d / 2, w - 0.02, 0.14, d - 2 * ein + 0.3, WHITE, { skip: b.lod ? 'b' : '', k: 0.8 });
  const lauf = (ein + vor) / rh;
  gauben(b, m, xs, H + 0.32, vor - 0.32 * lauf + 0.1, lauf, gaube);
  m.h = Math.max(m.h, H + rh + 0.15);
  m.dach = H + rh;
}

/** Flachdach hinter einer Attika: Die Wand steigt um hoch über die Traufe, darauf eine Abdeckung. */
function attika(b, m, { hoch = 0.9, col = m.gesims, t = 0.18 } = {}) {
  const { w, d, H } = m;
  b.T.box(0, H, -d / 2, w, hoch, d, WHITE, { skip: 'bt', g: [0.98, 1.04] });
  b.F.box(0, H + hoch, -d / 2 + t / 2, w, 0.2, d + t, col, { skip: b.lod ? 'b' : '', g: [0.85, 1.04] }); // (sie steht über die Wand vor)
  m.h = Math.max(m.h, H + hoch + 0.2);
  m.dach = H + hoch + 0.2;
}

/** Zurückgesetztes Dachgeschoss mit Fensterband, Terrasse davor und weit auskragender Dachplatte. */
function staffel(b, m, { zurueck = 1.9, h = 3, col = PAL.frame, farbe, n = 1 } = {}) {
  const { T, F, G } = b;
  const { w, d } = m;
  F.box(0, m.H, -d / 2, w, 0.24, d, col, { skip: 'b', g: [0.7, 1.05] });
  gelaender(b, 0, m.H + 0.24, w - 0.1, 0, EISEN, 0.9);
  let y = m.H + 0.24;
  for (let k = 1; k <= n; k++) {
    const z = -zurueck * k;
    const tief = d - zurueck * k - 0.6;
    (farbe === undefined ? T : F).box(0, y, z - tief / 2, w - 0.02, h, tief, farbe ?? WHITE, { skip: 'bt', g: [0.88, 1] });
    b.at(0, 0, z, 0, () => {
      b.glasband(0, y + 0.55, 0.03, w - 1.1, h - 1.15, FENSTER.glas, m.n, { g: [1.1, 0.75] });
      if (!b.lod) for (let i = 1; i < m.n; i++) G.rect(-w / 2 + 0.55 + (i * (w - 1.1)) / m.n, y + 0.55, 0.05, 0.12, h - 1.15, m.rahmen);
    });
    F.box(0, y + h, z - tief / 2 + 0.45, w, 0.24, tief + 0.9, col, { g: [0.62, 1.05] });
    y += h + 0.24;
  }
  m.h = Math.max(m.h, y);
  m.dach = y;
}

/** Aufbauten auf dem Dach: Kästen für Aufzug und Lüftung, damit der Umriss gegen den Himmel lebt. */
function aufbauten(b, m, liste) {
  for (const [x, w, h, d, col] of liste) b.F.box(x, m.dach, -m.d * 0.52, w, h, d, col ?? mix(PAL.concrete, FASSADE.beton, 0.4), { skip: 'b', g: [0.86, 1.03] });
  for (const [x, w, h] of liste) if (Math.abs(x) + w / 2 < m.w / 2) m.h = Math.max(m.h, m.dach + h);
}

/** Schornsteine an den Brandwänden, mit Tontöpfen (nah). */
function schlote(b, m, xs, h = 1.7, col = PAL.brick) {
  for (const x of xs) {
    b.F.box(x, m.dach - 0.6, -m.d * 0.45, 0.6, h + 0.6, 2.4, col, { skip: 'b', g: [0.85, 1.05] });
    if (!b.lod) for (const z of [-0.75, 0, 0.75]) b.F.cyl(x, m.dach + h, -m.d * 0.45 + z, 0.17, 0.13, 0.5, FASSADE.ziegel, { seg: 6 });
  }
  m.h = Math.max(m.h, m.dach + h + 0.5);
}

/** Wasserspeicher aus Holz auf vier Beinen (New York, Chicago). */
function wasserturm(b, m, x) {
  const { F } = b;
  const near = b.lod === 0;
  const z = -m.d * 0.5;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(x + sx * 0.95, m.dach, z + sz * 0.95, 0.18, 2.1, 0.18, EISEN, { skip: 'bt' });
  F.box(x, m.dach + 2.1, z, 2.5, 0.16, 2.5, EISEN);
  F.lathe(x, m.dach + 2.26, z, [[1.45, 0], [1.4, 3]], 0x8a6a4e, { seg: near ? 12 : 7, top: false, g: [0.86, 1.05] });
  b.dach(() => F.lathe(x, m.dach + 5.26, z, [[1.62, 0], [0, 1.25]], 0x6f5a48, { seg: near ? 12 : 7, bottom: true, g: [0.8, 1.05] }));
  m.h = Math.max(m.h, m.dach + 6.6);
}

/** Eiserne Feuertreppe vor der Front (New York): je Geschoss ein Podest mit Geländer, dazwischen schräge Läufe. */
function feuertreppe(b, m, x, breit = 3.6) {
  const { F, G } = b;
  const t = 1.05;
  for (let f = 2; f < m.floors; f++) {
    const y = m.boden(f);
    F.box(x, y - 0.1, t / 2, breit, 0.1, t, EISEN, { skip: 'k' });
    F.box(x, y + 0.88, t - 0.03, breit, 0.06, 0.06, EISEN, { skip: 'kb' });
    if (b.lod) continue;
    for (let i = 0; i <= 7; i++) G.rect(x - breit / 2 + 0.05 + ((breit - 0.1) * i) / 7, y, t - 0.02, 0.05, 0.9, EISEN);
    for (const s of [-1, 1]) F.box(x + s * (breit / 2 - 0.03), y + 0.88, t / 2, 0.06, 0.06, t - 0.1, EISEN, { skip: 'fk' });
    if (f === m.floors - 1) continue;
    const s = f % 2 ? 1 : -1;
    const lang = Math.hypot(m.fh, 2.3);
    b.xf([x, y + m.fh / 2, t * 0.6], [0, 0, s * Math.atan2(m.fh, 2.3)], 1, () => F.box(0, -0.05, 0, lang - 0.1, 0.1, 0.55, EISEN));
  }
  m.vor = Math.max(m.vor, 0.4);
}

/**
 * Leuchtschild quer zur Front, mit der Schrift key hochkant: am linken oder rechten Rand (seite: ∓1) neben dem äußersten
 * Fenster, Unterkante y, Höhe h, ragt t vor die Wand. Nachts leuchtet die Röhre, die rundum läuft (neon), und die
 * schmale Vorderkante.
 */
function hochschild(b, m, seite, y, h, key, col, t = 0.2, neon = 0xffd98a) {
  const { G, F } = b;
  const x = seite * (m.w / 2 - 0.2);
  const w = h / atlasAspect(key);
  F.box(x, y, t + w / 2, 0.26, h + 0.16, w + 0.16, col, { skip: '' });
  G.rect(x, y, t + w + 0.09, 0.27, h + 0.16, neon, { licht: true });
  for (const s of [-1, 1]) b.at(x + s * 0.135, 0, t + w / 2, (s * Math.PI) / 2, () => {
    for (const q of [-1, 1]) G.rect((q * (w + 0.1)) / 2, y, 0, 0.1, h + 0.16, neon, { licht: true });
    for (const q of [0, h + 0.06]) G.rect(0, y + q, 0.001, w + 0.2, 0.1, neon, { licht: true });
  });
  for (const s of [-1, 1]) b.at(x + s * 0.14, y + 0.08 + h / 2, t + w / 2, (s * Math.PI) / 2, () => b.xf([0, 0, 0], [0, 0, Math.PI / 2], 1, () => G.sign(0, -w / 2, 0, h, key)));
  for (const q of [0.15, 0.85]) F.box(x, y + h * q, t / 2, 0.08, 0.08, t + 0.1, EISEN, { skip: 'fk' });
}

/** Stapel aus Leuchtkästen am Rand der Front (Japan): je Kasten eine Farbe und ein Zeichen. */
function schildsaeule(b, x, y0, zeichen) {
  const { F, G } = b;
  zeichen.forEach(([key, col], i) => {
    const y = y0 + i * 1.62;
    F.box(x, y, 0.92, 0.3, 1.5, 1.4, col, { skip: 'f', g: [0.94, 1.04] });
    G.rect(x, y, 1.62, 0.3, 1.5, col, { licht: true, glas: i });
    for (const s of [-1, 1]) b.at(x + s * 0.155, 0, 0.92, (s * Math.PI) / 2, () => G.rect(0, y + 1.38, 0, 1.4, 0.12, 0xfff0c8, { licht: true }));
    if (key) for (const s of [-1, 1]) b.at(x + s * 0.16, 0, 0.92, (s * Math.PI) / 2, () => G.sign(0, y + 0.18, 0, 1.14, key));
  });
  F.box(x, y0 - 0.1, 0.1, 0.12, zeichen.length * 1.62 + 0.1, 0.2, EISEN, { skip: 'k' });
}

/** Werbetafel auf dem Dach: drei Plakate nebeneinander auf einem Stahlgerüst, Vorderseite bei z. */
function dachreklame(b, m, x, z = -1.2, w = 3.1) {
  const { F, G } = b;
  const y = m.dach + 1.5;
  const h = (w - 0.12) / atlasAspect('p:fest');
  for (const q of [-1.2, 0, 1.2]) F.box(x + q * w, m.dach, z - 0.3, 0.16, 1.5 + h * 0.8, 0.16, EISEN, { skip: 'bt' });
  F.box(x, y - 0.14, z - 0.13, 3 * w + 0.5, h + 0.28, 0.2, CITY.ink, { skip: b.lod ? '' : 'f' });
  ['p:fest', 'p:live', 'p:floh'].forEach((key, i) => b.lod ? G.sign(x + (i - 1) * w, y, z, w - 0.12, key) : G.tafel(x + (i - 1) * w, y, z - 0.03, w - 0.12, key, [[0.31, 0.12], [0, 0], [0.12, 0.31]][i].concat(0.14, 0.14), CITY.ink));
  m.h = Math.max(m.h, y + h + 0.2);
}

/**
 * Vordach über der Hoteltür mit der Tafel an seiner Vorderkante: Dort hängen die Hotelnamen aus dem Wissensarchiv
 * (schilder.js schildwahl, Feld „hotel“). Von hinten hat die Tafel eine Rückwand.
 */
function hotelvordach(b, m, col) {
  const { F, G } = b;
  const y = SCHWELLE + 3.49; // (4 cm über dem Glas daneben: Auf gleicher Höhe flackerte die Unterseite von Dach und Fensterrahmen, tiefer verdeckte es das Glas)
  F.rbox(0, y, 1.05, 5.4, 0.28, 2.1, 0.14, col, { seg: 1, bottom: true });
  for (const s of [-1, 1]) F.cyl(s * 2.4, 0, 1.9, 0.06, 0.06, y, CITY.gold, { seg: 6, top: false });
  b.at(0, 0, 1.95, 0, () => {
    const h = b.board(0, y + 0.36, 5, 'hotel', { skip: 'b' }); // (die Unterseite liegt 5 cm über dem Dach)
    b.at(0, 0, 0, Math.PI, () => G.rect(0, y + 0.33, 0, 5.06, h + 0.06, PAL.darkMetal));
  });
  m.vor = Math.max(m.vor, 2.1);
}

/** Riesenplakat [key, Breite] an der Seitenwand eines Eckhauses, zur Querstraße (in ihren Koordinaten, stadthaus). */
function wandplakat(b, m, [key, w]) {
  const y = m.y1 + 1.2;
  // (die Platte so hoch wie das Bild samt Rand: Mit w * 1.5 ragte es oben bis zu 3 cm über sie hinaus)
  b.G.box(0, y - 0.15, 0.06, w + 0.3, w / atlasAspect(key) + 0.3, 0.12, CITY.ink, { skip: 'kf' });
  b.G.tafel(0, y, 0.12, w, key, 0.15, CITY.ink);
}

/**
 * Hängt die Zeichen der Läden auf (zeichen: [{ x, w, key, left }], wie sie shopFront bekam), wenn alles steht, was vorn vorragt:
 * am Ausleger über dem Schild; steckte es dort in Vordach, Balkon oder Erker, an einem Stab unter dessen Platte; steht dort der
 * Eckturm, dasselbe am anderen Rand des Ladens, zuletzt weiter innen. Gemessen an den fertigen Dreiecken, so gilt es für jede Bauweise.
 */
function haengeZeichen(b, zeichen) {
  if (b.lod) return;
  const teile = [b.T, b.F];
  // die unterste waagerechte Fläche über dem Punkt (x, z), ab der Höhe des Ladenschilds
  const platte = (x, z) => {
    let u = Infinity;
    for (const { p } of teile) for (let i = 0; i < p.length; i += 9) {
      const y = p[i + 1];
      if (y < SCHILD - 0.4 || y > Math.min(u, 6) || Math.abs(p[i + 4] - y) > 1e-3 || Math.abs(p[i + 7] - y) > 1e-3) continue;
      const seite = (k, l) => (p[i + l] - p[i + k]) * (z - p[i + k + 2]) - (p[i + l + 2] - p[i + k + 2]) * (x - p[i + k]);
      const s = [seite(0, 3), seite(3, 6), seite(6, 0)];
      if (Math.min(...s) >= 0 || Math.max(...s) <= 0) u = y;
    }
    return u;
  };
  // Ragt etwas in den Platz der Figur? (rund 0,2 m dick, 0,7 m breit und 0,75 m hoch, y: ihre Oberkante)
  const frei = (x, y, z) => {
    const [lo, hi] = [[x - 0.16, y - 0.76, z - 0.36], [x + 0.16, y, z + 0.36]];
    for (const { p } of teile) for (let i = 0; i < p.length; i += 9) {
      if ([0, 1, 2].every((a) => Math.max(p[i + a], p[i + 3 + a], p[i + 6 + a]) > lo[a] && Math.min(p[i + a], p[i + 3 + a], p[i + 6 + a]) < hi[a])) return false;
    }
    return true;
  };
  for (const { x, w, key, left } of zeichen) {
    const plaetze = [];
    // (vor dem Schild, auch dem des Nachbarn, hängt nichts: Dort bleibt nur, was über ihm Platz hat; der Globus ist rund)
    const vorm = (wx, unten) => unten < SCHILD && zeichen.some((q) => Math.abs(wx - q.x) < (schildBreite(q.w, q.key) * LADEN) / 2 + (key === 'travel' ? 0.36 : 0.2));
    for (const rand of [0.35, w - 0.75, 0.2, w - 0.2, 1.2, w - 1.6, w / 2]) {
      const wx = x + (left ? w / 2 - rand : rand - w / 2) * LADEN;
      const arm = { z: 0, y: 4, L: 0.95, rand };
      const z = 0.95 * 0.66 * LADEN;
      if (frei(wx, SCHWELLE + 3.86 * LADEN, z)) plaetze.push(arm);
      const u = platte(wx, z);
      // (die Platte liegt in Metern, der Laden ist um LADEN größer; ihr Stab ist 18 cm lang)
      if (u < 6 && !vorm(wx, u - 1.1 * LADEN) && frei(wx, u - 0.2 * LADEN, z)) plaetze.push({ z: z / LADEN, y: (u - SCHWELLE) / LADEN, L: 0, rand });
    }
    if (plaetze.length) b.xf([x, SCHWELLE, 0], [0, 0, 0], LADEN, () => ladenzeichen(b, w, key, left, plaetze[0]));
  }
}

const BAND = 1.05; // über den Bögen bleibt so viel Wand für die Ladenschilder
/** Bogengang vor den Läden (Turin): Wand aus Bögen in der Front, Decke darüber; tief: so weit liegen die Läden dahinter. */
function bogengang(b, m, tief) {
  const { T, F } = b;
  const { w, y1, n, achse } = m;
  const hoch = y1 - SCHWELLE;
  if (b.lod) {
    for (let i = 0; i <= n; i++) T.box(-w / 2 + achse * i + (i === 0 ? 0.3 : i === n ? -0.3 : 0), SCHWELLE, -0.35, 0.6, hoch - 1, 0.7, WHITE, { skip: 'bt', g: [0.8, 1] });
    T.box(0, y1 - 1.1, -0.35, w, 1.1, 0.7, WHITE, { skip: 't' });
  } else {
    const loch = (x) => {
      const r = achse / 2 - 0.34;
      const yb = y1 - BAND - r;
      const pts = [[x - r, SCHWELLE], [x + r, SCHWELLE]];
      for (let i = 0; i <= 6; i++) pts.push([x + Math.cos((i / 6) * Math.PI) * r, yb + Math.sin((i / 6) * Math.PI) * r]);
      return pts;
    };
    T.extrude([[-w / 2, SCHWELLE], [w / 2, SCHWELLE], [w / 2, y1], [-w / 2, y1]], -0.7, 0, WHITE, { holes: Array.from({ length: n }, (_, i) => loch(m.x(i))), g: [0.84, 1.02] });
    // Kämpfer: ein Gesims rundum, wo der Bogen beginnt
    const yk = y1 - BAND - (achse / 2 - 0.34) - 0.16;
    for (let i = 0; i <= n; i++) {
      const s = i === 0 ? 0.19 : i === n ? -0.19 : 0;
      F.box(-w / 2 + achse * i + s, yk, -0.35, (i % n ? 0.76 : 0.36), 0.16, 0.82, m.gesims, { g: [0.75, 1.05] });
    }
  }
  // Decke des Gangs, genau an der Unterkante der Wand darüber (sonst bleibt an der Seite ein Spalt), mit einer Reihe Laternen
  F.quad([-w / 2, y1, -tief - 2 * R], [w / 2, y1, -tief - 2 * R], [w / 2, y1, -0.7], [-w / 2, y1, -0.7], FASSADE.muschel, { k: 0.8 });
  for (let i = 1; i < n; i += 2) {
    const z = -tief / 2 - 0.3;
    b.G.box(m.x(i), y1 - 1.3, z, 0.34, 0.5, 0.34, FASSADE.licht, { licht: true, skip: 't' });
    // Deckel und Stab bis zur Decke: Ohne sie schwebten die Laternen
    F.box(m.x(i), y1 - 0.8, z, 0.42, 0.07, 0.42, EISEN);
    F.box(m.x(i), y1 - 0.73, z, 0.06, 0.73, 0.06, EISEN, { skip: 'tb' });
  }
}

// --- Haus -----------------------------------------------------------------------------------------------------------

/**
 * Das Stadthaus: Körper, Läden, Haustür, Fenster; was seine Bauweise ausmacht, baut p.zier(b, m) davor und p.dach(b, m)
 * darauf. m: seine Maße, für beide: x(i) Mitte der Achse i, boden(f) Fußboden des Obergeschosses f (1 …), H Traufe,
 * frei: Achsen ohne Fenster in der Wand (davor steht ein Erker), als „f:i“ oder „*:i“, offen(f, i): dort ist eins.
 * p.eck: Eckhaus an einer Querstraße oder einem Platz, 1: seine rechte Seitenwand (+x) liegt frei, −1: die linke. Sie hat
 * Fenster, und vorn an der Ecke steht der Turm der Bauweise (p.turm). Hinter ihm (m.turmX) sind keine Fenster, und was
 * über die ganze Front läuft, endet vor ihm (m.zx Mitte, m.zw Breite).
 */
export function stadthaus(b, p) {
  const { T, F } = b;
  const near = b.lod === 0;
  const { w, d, floors, gh, fh, n } = p;
  const y1 = SCHWELLE + gh;
  const m = {
    ...p, near, y1, H: y1 + (floors - 1) * fh, h: 0, dach: 0, vor: 0.4, achse: w / n,
    x: (i) => -w / 2 + (w / n) * (i + 0.5),
    boden: (f) => y1 + (f - 1) * fh,
    frei: new Set(),
    offen: (f, i) => !m.frei.has('*:' + i) && !m.frei.has(f + ':' + i),
    turmX: null, zx: 0, zw: w,
    schilder: [], // [von, bis, Unterkante] der Ladenschilder: Davor steht keine Litfaßsäule (layout.js vorbauRaeumen)
  };
  if (p.eck && p.turm) {
    m.turmX = p.eck * (w / 2 - TURM * 0.62);
    m.zx = -p.eck * TURM * 0.84;
    m.zw = w - TURM * 1.68;
    m.frei.add('*:' + (p.eck > 0 ? n - 1 : 0));
  }
  const { H } = m;
  m.h = H;
  m.dach = H;
  // Körper: Erdgeschoss für sich (Stein oder der dunklere Ton der Wand), darüber die Wand bis zur Traufe. bogengang: Das
  // Erdgeschoss liegt so viele Meter hinter der Front, davor läuft der Gehweg unter Bögen durch
  const gang = p.bogengang ?? 0;
  F.box(0, 0, -d / 2, w + 0.04, SCHWELLE, d + 0.04, PAL.stone, { skip: 'b' });
  const kasten = (P, y, h, col, ks, z = 0, deckel = false) => {
    if (near) P.rbox(0, y, (z - d) / 2, w, h, d + z, R, col, { seg: 2, top: deckel, prof: [[0, 0], [0, h - 0.6], [0, h]], ks });
    else P.box(0, y, (z - d) / 2, w, h, d + z, col, { skip: deckel ? 'b' : 'bt', g: [ks[0], ks[1]] });
  };
  if (p.unten === undefined) kasten(T, SCHWELLE, gh, WHITE, gang ? [0.6, 0.66, 0.6] : [0.72, 0.88, 0.84], -gang);
  else kasten(F, SCHWELLE, gh, p.unten, [0.76, 1, 0.94], -gang);
  // (mit Deckel an der Traufe: Die Dächer sitzen einen Zentimeter hinter der Seitenwand, und fiel die Sonne daran entlang,
  // schien sie durch diese Fuge ins Haus und vorn wieder hinaus. In Wien lagen drei Lichtpunkte auf dem Gehweg im Schatten)
  kasten(T, y1, H - y1, WHITE, [0.93, 1.05, 0.72], 0, true);
  if (gang) bogengang(b, m, gang);

  // Erdgeschoss: ein oder zwei Läden, die Haustür dazwischen oder am Rand
  const zeichen = [];
  b.at(0, 0, -gang, 0, () => {
    if (p.eingang) p.eingang(b, m);
    else if (p.laeden) {
      const tuer = p.tuer ?? 1.9;
      const zwei = p.laeden.length > 1;
      const breit = zwei ? (w - tuer) / 2 : w - tuer;
      p.laeden.forEach((key, i) => {
        const x = zwei ? ((i ? 1 : -1) * (tuer + breit)) / 2 : -tuer / 2;
        b.xf([x, SCHWELLE, 0], [0, 0, 0], LADEN, () => {
          const over = shopFront(b, (breit - 0.1) / LADEN, key, 0, { doorLeft: zwei && i === 1, frame: p.ladenrahmen ?? p.rahmen, door: p.tuerfarbe ?? DOORS[(i + n) % DOORS.length], plinth: p.ladensockel, awning: p.markisen, fall: MARKISE, zeichen: { z: 0, y: 4, L: 0.95, rand: 0.35, spaeter: !gang }, gang: gang ? { z: gang / LADEN, y: (y1 - BAND + 0.04 - SCHWELLE) / LADEN } : undefined });
          if (!gang) m.vor = Math.max(m.vor, over * LADEN);
        });
        if (!gang) zeichen.push({ x, w: (breit - 0.1) / LADEN, key, left: zwei && i === 1 });
        const s = (schildBreite((breit - 0.1) / LADEN, key) * LADEN) / 2;
        m.schilder.push([x - s, x + s, gang ? y1 - BAND : SCHWELLE + 2.62 * LADEN]);
      });
      const tx = zwei ? 0 : w / 2 - tuer / 2;
      b.door(tx, 1.2, 2.45, p.tuerfarbe ?? CITY.woodDark, { y: SCHWELLE, light: true, frame: p.rahmen });
      leiste(b, tx, 1.75, SCHWELLE + 3.08, 0.16, gang ? 0.2 : 0.42, p.gesims);
    } else {
      // Wohnhaus: Hochparterre mit Fenstern, die Haustür in der Mitte
      const mitte = Math.floor(n / 2);
      for (let i = 0; i < n; i++) {
        if (i === mitte) b.door(m.x(i), 1.45, 2.6, p.tuerfarbe ?? CITY.woodDark, { y: SCHWELLE, light: true, frame: p.rahmen, steps: !gang });
        else fenster(b, m.x(i), SCHWELLE + 1.35, Math.min(p.fenster.w, 1.5), Math.min(p.fenster.h, gh - 2.1), { frame: p.rahmen, cross: 2, flat: near && i % 2 === 1 });
      }
      leiste(b, m.x(mitte), 2.3, SCHWELLE + 3.25, 0.2, gang ? 0.2 : 0.55, p.gesims);
    }
  });
  // Oberkante 2 cm unter der ersten Balkonplatte. Sonst liegen oben zwei Farben in derselben Ebene.
  if (p.gurt !== false) leiste(b, 0, gang ? w - 0.02 : w, y1 - 0.34, 0.3, 0.34, p.gesims);

  if (p.zier) p.zier(b, m);
  // Fenster der Obergeschosse: im ersten mit tiefer Fasche, Sprossen und Bank, darüber bündig
  const { w: ww, h: wh, brust, cross = 2, laden, gitter, sprossen } = p.fenster;
  for (let f = 1; f < floors; f++) {
    for (let i = 0; i < n; i++) {
      if (!m.offen(f, i)) continue;
      const voll = near && f <= (p.voll ?? 1);
      fenster(b, m.x(i), m.boden(f) + brust, ww, wh, { frame: p.rahmen, cross, flat: !voll, shutter: laden, shutterW: laden === undefined ? undefined : Math.min(ww / 2, m.achse / 2 - ww / 2 - 0.16), sillCol: p.gesims, sprossen, gitter: gitter?.in.includes(f) ? gitter.col : undefined });
    }
  }
  // Seitenwand an einer Querstraße oder einem Platz: Fenster wie vorn, unten Schaufenster
  if (p.eck) {
    const k = Math.max(2, Math.round(d / Math.max(3.1, ww + 0.65))); // (die breiten Glasfelder der Kaufhäuser brauchen mehr Platz)
    b.sides(w, d, () => {
      for (let i = 0; i < k; i++) {
        const x = -d / 2 + (d / k) * (i + 0.5);
        const hinten = d / 2 + p.eck * x; // so weit hinter der Front
        for (let f = 1; f < floors; f++) {
          const y = m.boden(f) + brust;
          // (kein Fenster hinter dem Eckturm und hinter dem Riesenplakat)
          if (m.turmX !== null && hinten - ww / 2 < TURM * 1.62 + 0.1) continue;
          if (p.plakat && Math.abs(x) < (p.plakat[1] + ww) / 2 + 0.35 && y < m.y1 + 1.6 + p.plakat[1] * 1.5) continue;
          fenster(b, x, y, ww, wh, { frame: p.rahmen, flat: true });
        }
        // (neben einem Bogengang ist das Erdgeschoss offen)
        if (gang && hinten < gang + d / k / 2) continue;
        // (Schaufenster wie vorn: Rahmen, Sprossen und Auslage; eine Scheibe ohne Rahmen sah aus wie ein blaues Rechteck)
        b.win(x, SCHWELLE + 0.65, (d / k) * 0.72, 2.1, { frame: p.ladenrahmen ?? p.rahmen, shop: true, flat: true });
      }
      leiste(b, 0, gang ? d - 0.02 : d, y1 - 0.34, 0.32, 0.24, p.gesims, { frei: near && gang > 0 }); // (über dem Bogengang sieht man sie auch von innen)
      if (p.plakat) wandplakat(b, m, p.plakat);
    }, p.eck > 0 ? 'r' : 'l');
  }
  // In der Gasse setzt sich der Laden an dieser Ecke fort. Das Haus bestimmt die
  // Fensterteilung auch in der Ferne, ohne einen neuen Wurf bei der Ortsplanung.
  if (p.seitenwand) b.sides(w, d, () => {
    const rechts = p.seitenwand === 'r';
    const geschaeft = p.laeden?.[rechts ? p.laeden.length - 1 : 0];
    const variante = p.variante % 3;
    const schmal = variante === 1;
    const schaufenster = Math.max(2.2, Math.min(variante ? 3.4 : 4, p.achse * [1.55, 1.04, 1.28][variante]));
    for (let f = 0; f < floors; f++) {
      const unten = f === 0;
      const y = unten ? SCHWELLE + 0.65 : m.boden(f) + brust;
      const h = unten ? 2.1 : wh;
      const breite = unten ? schaufenster : Math.min(ww, schmal ? 1.65 : 2.7);
      const achsen = unten ? (variante === 0 ? 1 : 2) : floors > 10 || variante === 0 ? 2 : 3;
      for (let i = 0; i < achsen; i++) {
        const x = d * ((i + 0.5) / achsen - 0.5);
        if (unten && gang && d / 2 + (rechts ? x : -x) < gang + breite / 2 + 0.2) continue;
        const shop = unten && !!geschaeft;
        if (near) fenster(b, x, y, breite, h, {
          frame: shop ? p.ladenrahmen ?? p.rahmen : p.rahmen, shop, auslage: shop && AUSLAGE[geschaeft],
          flat: true, sprossen: unten ? 0 : sprossen,
        });
        else b.G.rect(x, y, 0.015, breite, h, FENSTER.glas, { g: [1.12, 0.7], licht: shop || b.brennt(x, y), glas: b.fensterWahl(x, y) });
      }
    }
    // Nur das Gurtgesims der Vorderseite läuft um die Ecke.
    if (near && p.gurt !== false) b.F.rect(0, y1 - 0.34, 0.016, d - 0.04, 0.3, p.gesims, { g: [0.68, 1.06], beide: gang > 0 });
  }, p.seitenwand);
  // Am Ladepark und vor dem Platz bleibt der Sockel geschlossen. Die Brüstungen und die
  // besonderen Fensterreihen laufen in den Obergeschossen um die Ecke (#532).
  if (p.hof) b.sides(w, d, () => {
    // In der Ferne höchstens 30 Scheiben. Breite Fenster stehen paarweise.
    const achsen = ww >= 1.65 || floors > 11 ? 2 : 3;
    // Der Blick über das Ladedach lässt unten nur Platz für die straßenseitige
    // Fenstergruppe. Die hintere Achse beginnt ein Geschoss darüber.
    const park = p.hof !== 'platz';
    const tiefen = achsen === 2 ? [2.4, 8.5] : [1.3, 3.3, 8.5];
    for (let f = 1; f < floors; f++) {
      const o = m.sonderreihe?.f === f ? m.sonderreihe : p.fenster;
      const y = m.boden(f) + o.brust;
      const anzahl = park && f === 1 ? achsen - 1 : achsen;
      for (let i = 0; i < anzahl; i++) {
        const x = park ? d / 2 - tiefen[i] : d * ((i + 0.5) / achsen - 0.5);
        if (near) b.win(x, y, o.w, o.h, { flat: true, frame: o.frame ?? p.rahmen, arch: o.arch, cross: o.cross });
        else if (o.arch) {
          // Derselbe lokale Ursprung wie bei b.win bestimmt das Glas des Bogens.
          b.at(x, 0, 0, 0, () => b.G.extrude(arch(0, o.w, y, o.h, 6), 0.014, 0.015, FENSTER.glas, { caps: 'f', sides: false, g: [1.12, 0.7] }));
        } else b.G.rect(x, y, 0.015, o.w, o.h, FENSTER.glas, { g: [1.12, 0.7], licht: b.brennt(x, y), glas: b.fensterWahl(x, y) });
      }
    }
    if (near && p.gurt !== false) F.rect(0, y1 - 0.34, 0.016, d - 0.04, 0.3, p.gesims, { g: [0.68, 1.06] });
  }, 'l');
  // Nach der niedrigen Altstadt ragt oft die obere Hälfte der Seitenwand frei über die Nachbardächer.
  // Unten bleibt die Brandwand geschlossen. Oben sieht man das Treppenhaus und die Fugen der Geschosse.
  if (p.stufe) b.sides(w, d, () => {
    const einzeln = m.boden(floors - 2) < 18;
    for (let f = 1; f < floors; f++) {
      const y = m.boden(f);
      if (y < 18) continue;
      const h = Math.min(2.28, fh - 1);
      F.rect(0, y, 0.045, d, 0.18, FASSADE.kiesel);
      if (einzeln) {
        F.rect(0, y + 0.5, 0.03, 1.87, h + 0.24, m.rahmen);
        b.G.rect(0, y + 0.62, 0.045, 1.65, h, FENSTER.glas, { licht: b.brennt(0, y + 0.62) });
      } else {
        fenster(b, 0, y + 0.62, 1.65, h, { frame: m.rahmen, flat: true });
        if (near) for (const x of [-d / 4, d / 4]) F.rect(x, y + 0.18, 0.034, 0.1, fh - 0.18, FASSADE.kiesel);
      }
    }
    if (!near || einzeln) F.rect(0, m.H - 0.22, 0.17, d - 0.08, 0.22, m.gesims);
    else leiste(b, 0, d - 0.08, m.H - 0.22, 0.22, 0.17, m.gesims);
  }, 'l');
  p.dach(b, m);
  if (m.turmX !== null) eckturm(b, m, p.turm);
  haengeZeichen(b, zeichen);
  return { w, d, h: m.h + 0.1, eaves: H, over: m.vor, rh: m.h - H, schilder: m.schilder, roofCol: p.dachfarbe ?? SCHIEFER, ...(p.backstein !== undefined ? { backstein: p.backstein } : {}), ...(p.material ? { material: true } : {}) };
}

// --- Bauweisen -----------------------------------------------------------------------------------------------------

/** Alle Achsen von … bis. */
const achsen = (von, bis) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);

/** Hauptgesims mit Kragsteinen unter der Traufe, so lang, wie über den Fenstern Platz ist. */
function kranz(b, m, h = 0.42, t = 0.6, abstand = 1.15) {
  leiste(b, 0, m.w, m.H - h, h, t, m.gesims);
  const platz = Math.min(0.34, m.fh - m.fenster.brust - m.fenster.h - h - 0.1);
  if (platz > 0.08) kragsteine(b, 0, m.w, m.H - h, platz, t * 0.72, m.gesims, abstand);
  m.vor = Math.max(m.vor, t);
}

/**
 * Senkrechte Streifen (Lisenen, Pfeiler) zwischen den Achsen; ks: vor welcher Achse (0 … n), von y0 bis y1. An den beiden
 * Hausecken nur so breit, wie neben dem Fenster Platz ist.
 */
function lisenen(b, m, ks, y0, y1, breit, t, col) {
  const eng = Math.min(breit, m.achse / 2 - m.fenster.w / 2 - 0.12);
  for (const k of ks) {
    const rand = k === 0 || k === m.n;
    const x = -m.w / 2 + m.achse * k + (rand ? (k ? -1 : 1) * (eng / 2 + 0.01) : 0);
    // (über der Traufe deckt kein Gesims sie ab; am Rand ist die Hausecke dahinter gerundet)
    // (tiefe Scheiben neben den Balkonen beginnen frei über dem Laden, zu ihnen schaut man hinauf)
    const skip = (rand && !b.lod ? '' : 'k') + (t > 0.6 && !b.lod ? '' : 'b') + (y1 > m.H ? '' : 't');
    if (col === undefined) b.T.box(x, y0, t / 2 - 0.02, rand ? eng : breit, y1 - y0, t + 0.04, WHITE, { skip, k: 1.04 });
    else b.F.box(x, y0, t / 2 - 0.02, rand ? eng : breit, y1 - y0, t + 0.04, col, { skip, g: [0.9, 1.04] });
  }
}

/**
 * Eckturm an der freien Ecke eines Eckhauses: achteckig, vom ersten Obergeschoss bis über die Traufe, oben eine Haube.
 * Seine Mitte steht ein Stück hinter der Ecke, er ragt also in die Querstraße und über den Gehweg.
 */
function eckturm(b, m, { ueber = 2.6, haube = 'kegel', col, wand } = {}) {
  const { T, F, G } = b;
  const near = b.lod === 0;
  const r = TURM;
  const s = m.eck;
  const [x, z] = [m.turmX, -r * 0.62];
  const y0 = m.y1 - 0.1;
  const y1 = m.H + ueber;
  const P = wand === undefined ? T : F;
  const fuss = Math.min(1.5, (y0 - SCHILD) * 1.9); // (steht er vor der Front, liegt er über dem Ladenschild)
  P.lathe(x, y0 - fuss, z, [[r * 0.35, 0], [r, fuss]], wand ?? WHITE, { seg: 8, a0: Math.PI / 8, top: false, bottom: true, facet: true, k: 0.82 });
  P.lathe(x, y0, z, [[r, 0], [r, y1 - y0]], wand ?? WHITE, { seg: 8, a0: Math.PI / 8, top: false, facet: true, g: [0.92, 1.05] });
  // Fenster vorn, schräg und zur Seite, auch im Geschoss über der Traufe
  const ap = r * Math.cos(Math.PI / 8);
  for (let f = 1; f <= m.floors; f++) {
    const y = m.boden(f) + (f === m.floors ? 0.65 : m.fenster.brust);
    const h = f === m.floors ? ueber - 1.15 : m.fenster.h;
    for (const k of [0, 1, 2]) b.at(x, 0, z, (s * k * Math.PI) / 4, () => b.at(0, 0, ap, 0, () => {
      if (near) G.rect(0, y - 0.09, 0.02, r * 0.5 + 0.18, h + 0.18, m.rahmen);
      G.rect(0, y, near ? 0.035 : 0.02, r * 0.5, h, FENSTER.glas, { g: [1.1, 0.7], licht: b.brennt(k, y), glas: k + f });
      if (near) G.rect(0, y + h * 0.66, 0.05, r * 0.5, 0.07, m.rahmen); // (Kämpfer; ohne Rahmen sahen sie aus wie aufgeklebte Himmelsbilder)
    }));
    if (near && f > 1) F.lathe(x, m.boden(f) - 0.18, z, [[r + 0.02, 0], [r + 0.14, 0.15], [r + 0.02, 0.2]], m.gesims, { seg: 8, a0: Math.PI / 8, top: false, facet: true });
  }
  F.lathe(x, y1 - 0.05, z, [[r + 0.05, 0], [r + 0.34, 0.12], [r + 0.34, 0.32]], m.gesims, { seg: 8, a0: Math.PI / 8, bottom: true, facet: true });
  const D = col === undefined ? b.R : F;
  const c = col ?? WHITE;
  const seg = near ? 12 : 8;
  // Für den Kegel im Ortston legt composeGeo den Belag erst beim Einfärben fest.
  if (haube === 'kegel') b.dach(() => D.lathe(x, y1 + 0.27, z, [[r + 0.22, 0], [r * 0.42, r * 1.5], [0, r * 2.9]], c, { seg: 8, a0: Math.PI / 8, facet: true, g: [0.82, 1.06] }), D === b.R ? 0 : dachbelag(c));
  else if (haube === 'kuppel') D.kuppel(x, y1 + 0.27, z, [[r + 0.12, 0], [r * 1.08, r * 0.45], [r * 0.8, r * 0.95], [r * 0.3, r * 1.3], [0.12, r * 1.45]], c, { seg, g: [0.82, 1.06] });
  else D.kuppel(x, y1 + 0.27, z, onion(r * 0.86, r * 2.5).slice(0, -1), c, { seg, g: [0.82, 1.06] });
  const spitze = y1 + 0.27 + r * (haube === 'kegel' ? 2.85 : haube === 'kuppel' ? 1.4 : 2.2);
  F.cyl(x, spitze, z, 0.07, 0.03, 1.5, CITY.gold, { seg: 5 });
  m.h = Math.max(m.h, spitze + 1.5);
  m.vor = Math.max(m.vor, r * 0.38 + 0.4);
}

/** Achsen aus der Liste is, vor denen neben dem Eckturm noch Platz für einen Erker ist. */
const nebenTurm = (m, is) => (m.turmX === null ? is : is.filter((i) => Math.abs(m.x(i) - m.turmX) > TURM + 1.3));

/** Senkrechter Fensterstreifen der Art-déco-Stufen: Mitte x, Unterkante y, w × h, mit Sprossen (nah). */
function streifen(b, x, y, w, h) {
  b.G.rect(x, y, 0.02, w, h, FENSTER.glas, { g: [1.1, 0.72], licht: b.brennt(x, y), glas: b.fensterWahl(x, y) });
  if (!b.lod) b.G.rect(x, y + h * 0.5, 0.04, w, 0.35, FASSADE.beton);
}

// Silhouetten auf dem Regal im seitlichen Schaufenster. Flache Schachteln in
// der Pizzeria, schmale Buchrücken, bunte Spielzeugkisten. Breite, Höhe, Farbe.
const AUSLAGE = {
  bakery: [0.52, 0.19, 0xe7a352], hair: [0.16, 0.44, 0xb5dfd4],
  ice: [0.26, 0.27, 0xffc7cf], books: [0.16, 0.48, 0xbe5345],
  doner: [0.28, 0.42, 0xdd793f], kiosk: [0.27, 0.34, 0x96a6d9],
  pharmacy: [0.2, 0.34, 0x90d6b7], flowers: [0.36, 0.52, 0xf18aab],
  bank: [0.34, 0.5, 0x5790be], travel: [0.48, 0.61, 0x55c6e0],
  cafe: [0.32, 0.24, 0xf6e0bb], veg: [0.54, 0.25, 0x87bf50],
  toys: [0.36, 0.38, 0xffad33], pizza: [0.58, 0.12, 0xf2cf94],
  driving: [0.41, 0.48, 0xf68940], electro: [0.52, 0.36, 0x8597ae],
};

// die beiden Läden eines Hauses, in der Reihenfolge von NAMEN: der erste ist der seines Namens (danach sucht das Spiel einen
// Laden)
const LAEDEN = [['bakery', 'hair'], ['ice', 'books'], ['doner', 'kiosk'], ['pharmacy', 'flowers'], ['bank', 'travel'], ['cafe', 'veg'], ['toys', 'ice'], ['pizza', 'driving'], ['travel', 'cafe'], ['electro', 'hair'], null];
// Fensterachsen je Haus: Breiten von 11 bis 17 m durcheinander, damit sich in der Zeile kein Takt wiederholt
const ACHSEN = [5, 6, 5, 6, 7, 5, 6, 5, 6, 7, 6];

/**
 * Je Bauweise: Maße, Farben, Zierde und Dach eines Stadthauses, nr: das wievielte aus NAMEN (die Spielarten wechseln sich
 * damit ab), eck: 1 oder −1 für ein Eckhaus (stadthaus).
 */
export const KLEID = {
  // Gründerzeit (Berlin, Leipzig, Wien, Hannover, Köln): Stuckfassade mit Verdachungen über den Fenstern der Beletage,
  // Erker und Balkone, kräftiges Hauptgesims, Mansarddach mit Gauben
  gruenderzeit(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 4;
    const floors = nr % 3 === 1 ? 6 : 5;
    return {
      floors, gh: 4.3, fh: 3.45, achse: 2.32, n, rahmen: RAHMEN, gesims: CREME, dachfarbe: SCHIEFER,
      turm: { haube: art % 2 ? 'zwiebel' : 'kegel', col: art % 2 ? KUPFER : undefined },
      fenster: { w: 1.14, h: 2.05, brust: 0.72 },
      zier(b, m) {
        const mitte = (n - 1) / 2;
        const bis = floors - 2;
        if (art === 0 && !eck) {
          for (const i of n % 2 ? [mitte] : [mitte - 0.5, mitte + 0.5]) for (const f of achsen(1, bis)) m.frei.add(f + ':' + i);
          erker(b, m, { x: 0, breit: n % 2 ? 2.9 : 4.6, von: 1, bis, oben: 'balkon' });
        } else if (art === 1 || (eck && art !== 3)) {
          for (const i of nebenTurm(m, [1, n - 2])) {
            for (const f of achsen(1, bis)) m.frei.add(f + ':' + i);
            erker(b, m, { x: m.x(i), breit: 2.5, von: 1, bis, oben: 'haube', t: 0.85 });
          }
        } else if (art === 2) {
          for (const f of [2, 3]) balkon(b, 0, m.boden(f), m.achse * (n % 2 ? 2.9 : 1.9), 1.05);
          balkon(b, 0, m.boden(1), m.achse * (n % 2 ? 2.9 : 3.9), 1.15);
        } else {
          lisenen(b, m, achsen(0, n), m.boden(2) - 0.1, m.boden(floors - 1) - 0.1, 0.42, 0.14, CREME);
          for (const i of nebenTurm(m, [0, n - 1])) balkon(b, m.x(i), m.boden(2), 2, 0.95);
        }
        for (let i = 0; i < n; i++) {
          if (m.offen(1, i)) verdachung(b, art === 1 ? 'bogen' : art === 3 ? 'gerade' : 'spitz', m.x(i), m.boden(1) + 0.72 + 2.05 + 0.11, 1.14, CREME);
          if (m.offen(2, i) && art !== 3) verdachung(b, 'gerade', m.x(i), m.boden(2) + 0.72 + 2.05, 1.14, CREME);
        }
        leiste(b, 0, m.w, m.boden(floors - 1) - 0.16, 0.2, 0.2, CREME);
        if (art === 3) leiste(b, 0, m.w, m.boden(2) - 0.28, 0.2, 0.22, CREME);
        kranz(b, m);
      },
      dach(b, m) {
        const mitte = art === 0 && !eck;
        if (mitte) giebel(b, m, { w: m.w * 0.42, h: 4.4, art: 'schweif', n: 2, rund: true });
        const xs = achsen(0, n - 1).filter((i) => (mitte ? Math.abs(m.x(i)) > m.w * 0.27 : i % 2 === (n % 2 ? 0 : i < n / 2 ? 0 : 1))).map((i) => m.x(i));
        mansarde(b, m, { rh: 3.1, xs, art: art === 1 ? 'bogen' : 'spitz' });
        if (!eck) schlote(b, m, [m.w * (nr % 2 ? 0.46 : -0.46)], 1.4);
      },
    };
  },

  // Barock (Dresden, Wien, Krakau, Graz): Pilaster vom ersten Geschoss bis unter die Traufe, in der Mitte ein flacher
  // Vorsprung mit Dreiecksgiebel, runde Gauben, an der Ecke eine Zwiebel aus Kupfer
  barock(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 3;
    const floors = nr % 4 === 3 ? 6 : 5;
    return {
      floors, gh: 4.4, fh: 3.5, achse: 2.36, n, rahmen: PAL.frame, gesims: FASSADE.creme, dachfarbe: 0xa8452f,
      turm: { haube: 'zwiebel', col: KUPFER },
      fenster: { w: 1.12, h: 2.05, brust: 0.75 },
      zier(b, m) {
        const o = m.H - 0.45;
        const u = m.y1;
        if (art === 0) lisenen(b, m, achsen(0, n), u, o, 0.5, 0.2, FASSADE.weiss);
        else if (art === 1) {
          // Mittelrisalit: drei, bei gerader Zahl zwei Achsen treten vor
          const k = n % 2 ? 3 : 2;
          const breit = m.achse * k;
          lisenen(b, m, [0, n], u, o, 0.5, 0.2, FASSADE.weiss);
          for (const q of [(n - k) / 2, (n + k) / 2]) lisenen(b, m, [q], u, o, 0.6, 0.34, FASSADE.weiss);
          balkon(b, 0, m.boden(1), breit - 0.7, 1.15);
          kragsteine(b, 0, breit - 1.1, m.boden(1) - 0.18, 0.5, 0.75, m.gesims, 1.7);
        } else {
          lisenen(b, m, [0, 1, n - 1, n], u, o, 0.5, 0.2, FASSADE.weiss);
          erker(b, m, { x: 0, breit: n % 2 ? 2.8 : 4.4, von: 1, bis: 2, oben: 'balkon', t: 0.9 });
          for (const f of [1, 2]) for (const i of n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2]) m.frei.add(f + ':' + i);
        }
        for (let i = 0; i < n; i++) if (m.offen(1, i)) verdachung(b, i % 2 ? 'bogen' : 'spitz', m.x(i), m.boden(1) + 2.91, 1.12, FASSADE.creme);
        leiste(b, 0, m.w, m.boden(floors - 1) - 0.2, 0.18, 0.27, m.gesims);
        kranz(b, m, 0.5, 0.62, 1.3);
      },
      dach(b, m) {
        if (art === 1 && !eck) giebel(b, m, { w: m.achse * (n % 2 ? 3 : 2) + 1, h: 2.9, art: 'spitz', n: 1, vor: 0.26 });
        const xs = achsen(0, n - 1).filter((i) => (art === 1 && !eck ? Math.abs(m.x(i)) > m.achse * 1.9 : (i + n) % 2 === 1 || n < 6)).map((i) => m.x(i));
        mansarde(b, m, { rh: 3.2, ein: 1.5, xs, art: 'bogen' });
      },
    };
  },

  // Paris und seine Verwandten (Mailand, Barcelona, Marseille): heller Haustein, bodentiefe Fenster, durchlaufende
  // Eisenbalkone im zweiten und fünften Geschoss, steiles Zinkdach mit Lukarnen, breite Schlote mit Tontöpfen
  haussmann(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 3;
    return {
      floors: 6, gh: 4.7, fh: 3.25, achse: 2.26, n, rahmen: FASSADE.creme, gesims: FASSADE.creme, dachfarbe: ZINK, voll: 0,
      turm: { haube: 'kuppel', col: ZINK, ueber: 2 },
      // (vor jedem Fenster ohne Balkon steht ein niedriges Gitter)
      fenster: { w: 1.08, h: 2.45, brust: 0.16, gitter: { col: EISEN, in: art === 2 ? [1, 3] : [1, 3, 4] } },
      zier(b, m) {
        for (const f of art === 1 ? [2, 5] : art === 2 ? [2, 4, 5] : [2, 5]) {
          balkon(b, m.zx, m.boden(f), m.zw - 0.3, f === 5 ? 0.75 : 0.95);
          kragsteine(b, m.zx, m.zw - 1, m.boden(f) - 0.18, 0.42, 0.6, m.gesims, 2.26);
        }
        if (art !== 1) for (let i = 0; i < n; i++) if (m.offen(2, i)) verdachung(b, art ? 'bogen' : 'gerade', m.x(i), m.boden(3) - 0.62, 1.08, m.gesims);
        kranz(b, m, 0.36, 0.5, 0.95);
      },
      dach(b, m) {
        const { w, d, H } = m;
        const [vor, ein, rh, oben] = [0.06, 1.15, 2.7, 1.5];
        const profil = [[-d / 2 - vor, H], [d / 2 + vor, H], [d / 2 - ein, H + rh], [1.4, H + rh + oben], [-1.4, H + rh + oben], [-d / 2 + ein, H + rh]];
        mansardprofil(b, profil, -d / 2, w / 2 - 0.01, [0.84, 1.06]);
        b.at(0, 0, -ein, 0, () => leiste(b, 0, w, H + rh - 0.06, 0.14, 0.08, FASSADE.blech));
        m.dach = H + rh;
        m.h = H + rh + oben;
        const lauf = (ein + vor) / rh;
        gauben(b, m, achsen(0, n - 1).map((i) => m.x(i)), H + 0.3, vor - 0.3 * lauf + 0.08, lauf, { art: art === 2 ? 'spitz' : 'bogen', w: 1.4, h: 1.7 });
        if (!eck) schlote(b, m, [m.w / 2 - 0.34, 0.34 - m.w / 2], 2.1, FASSADE.sandstein);
      },
    };
  },

  // Wiederaufbau und Wirtschaftswunder (Frankfurt, Stuttgart, Essen, Dortmund, Rotterdam): Rasterfassaden, Fensterbänder,
  // farbige Brüstungen, durchlaufendes Vordach über den Läden, zurückgesetztes Dachgeschoss unter einer dünnen Platte
  nachkrieg(nr, eck) {
    const art = nr % 4;
    const n = [6, 5, 5, 9][art] + (nr % 3 === 0 ? 1 : 0);
    const floors = [7, 7, 6, 8][art];
    const akzent = [0x6f9a94, 0xc9785a, 0x7f97b5, 0xd9b25a, 0x8f9f7a][nr % 5];
    return {
      floors, gh: 4.4, fh: 3.1, achse: [2.45, 2.8, 2.7, 1.62][art], n, rahmen: PAL.frame, gesims: FASSADE.kiesel, voll: 0, markisen: false, gurt: false, tuerfarbe: FASSADE.anthrazit, ladensockel: FASSADE.beton,
      fenster: { w: [2.0, 2.45, 1.7, 1.24][art], h: [1.75, 1.7, 1.55, 1.95][art], brust: [0.98, 0.98, 0.95, 0.8][art], cross: 1 },
      zier(b, m) {
        const { G } = b;
        const { w, H, y1 } = m;
        ladendach(b, m, y1 - 0.42, FASSADE.kiesel);
        if (art === 0) {
          // Raster aus Pfeilern und Decken, dazwischen Fenster über farbigen Feldern
          lisenen(b, m, achsen(0, n), y1 - 0.1, H, 0.3, 0.34, FASSADE.sand);
          for (let f = 1; f < floors; f++) {
            leiste(b, 0, w, m.boden(f) - 0.14, 0.2, 0.3, FASSADE.sand);
            G.rect(0, m.boden(f) + 0.06, 0.012, w - 0.4, 0.8, f % 2 ? akzent : mix(akzent, PAL.frame, 0.45), { g: [0.86, 1.04] });
          }
        } else if (art === 1) {
          // Fensterbänder zwischen glatten Brüstungen, am Rand das gläserne Treppenhaus
          for (let f = 1; f < floors; f++) {
            for (const k of achsen(0, n - 2)) m.frei.add(f + ':' + k);
            const bw = m.achse * (n - 1) - 0.5;
            b.glasband(-m.achse / 2, m.boden(f) + 0.98, 0.02, bw, 1.7, FENSTER.glas, (n - 1) * 2, { g: [1.12, 0.72] });
            if (!b.lod) for (let i = 1; i < (n - 1) * 2; i++) G.rect(-m.achse / 2 - bw / 2 + (i * bw) / ((n - 1) * 2), m.boden(f) + 0.98, 0.04, 0.09, 1.7, PAL.frame);
            leiste(b, -m.achse / 2, bw + 0.2, m.boden(f) + 0.84, 0.13, 0.12, FASSADE.creme);
            m.frei.add(f + ':' + (n - 1));
          }
          const x = m.x(n - 1);
          G.rect(x, y1 + 0.3, 0.03, 1.7, H - y1 - 0.9, mix(PAL.glass, 0xffffff, 0.3), { g: [0.85, 1.1], licht: true });
          if (!b.lod) {
            for (let f = 1; f < floors * 2 - 2; f++) G.rect(x, y1 + 0.3 + f * 1.55, 0.05, 1.7, 0.1, PAL.frame);
            for (const q of [-0.85, 0, 0.85]) G.rect(x + q, y1 + 0.3, 0.05, 0.09, H - y1 - 0.9, PAL.frame);
          }
        } else if (art === 2) {
          // Putzbau mit Balkonen in der Mitte, farbige Brüstungen
          const paar = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
          for (let f = 1; f < floors; f++) for (const i of paar) balkon(b, m.x(i), m.boden(f), m.achse - 0.25, 1.15, f % 2 ? akzent : mix(akzent, PAL.frame, 0.5));
          for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.1, 0.1, 0.05, FASSADE.sand);
        } else {
          // Geschäftshaus: schmale Rippen über alle Geschosse
          lisenen(b, m, achsen(0, n), y1 - 0.1, H, 0.2, 0.42, FASSADE.creme);
          for (let f = 1; f < floors; f++) G.rect(0, m.boden(f) - 0.06, 0.012, w - 0.3, 0.8, mix(akzent, 0x8a8f94, 0.35), { g: [0.86, 1.04] });
        }
        if (art !== 2) leiste(b, 0, w, H - 0.24, 0.24, art === 3 ? 0.46 : 0.38, FASSADE.sand);
      },
      dach(b, m) {
        staffel(b, m, { zurueck: art === 3 ? 2.4 : 1.9, farbe: art === 3 ? FASSADE.travertin : undefined });
        aufbauten(b, m, [[m.w * 0.2, 3.4, 1.7, 3.2]]);
      },
    };
  },

  // Plattenbau in der Innenstadt (Berlin, Leipzig, Dresden, Warschau): zehn, elf Geschosse aus Großtafeln mit Loggien in
  // zwei Farben, unten eine Ladenzeile unter durchlaufendem Vordach
  platte(nr, eck) {
    const n = 6 + (nr % 3 === 1 ? 1 : 0);
    const floors = [10, 9, 11][nr % 3];
    const paar = [[0xd06a4a, 0xe8b84a], [0x5f8fb8, FASSADE.creme], [0x6fae6a, FASSADE.creme], [FASSADE.lehm, FASSADE.sand]][nr % 4];
    return {
      floors, gh: 4.1, fh: 2.82, achse: 2.7, n, rahmen: PAL.frame, gesims: FASSADE.travertin, voll: 0, markisen: false, gurt: false, backstein: false, tuerfarbe: FASSADE.anthrazit,
      fenster: { w: 1.5, h: 1.4, brust: 0.9, cross: 1 },
      zier(b, m) {
        const { F, T } = b;
        ladendach(b, m, m.y1 - 0.4, FASSADE.travertin, 0.26);
        for (let f = 1; f < floors; f++) {
          for (let i = nr % 2; i < n; i += 3) {
            balkon(b, m.x(i), m.boden(f), 2.45, 1.05, paar[(i + f) % 2]);
            if (!b.lod) for (const s of [-1, 1]) F.box(m.x(i) + s * 1.27, m.boden(f) - 0.18, 0.5, 0.1, 2.82, 1.0, FASSADE.kiesel, { skip: 'kbt' });
          }
          if (f > 1) T.rect(0, m.boden(f) - 0.05, 0.03, m.w - 0.2, 0.07, WHITE, { k: 0.76 });
        }
        if (!b.lod) for (let i = 1; i < n; i++) T.rect(-m.w / 2 + m.achse * i, m.y1, 0.03, 0.06, m.H - m.y1, WHITE, { k: 0.8 });
      },
      dach(b, m) {
        attika(b, m, { hoch: 0.7, col: 0xb9b4aa, t: 0.1 });
        aufbauten(b, m, [[-m.w * 0.22, 4, 2.6, 3.6], [m.w * 0.28, 2.2, 1.5, 2.4]]);
      },
    };
  },

  // Kontorhaus aus Klinker (Hamburg, Münster, Danzig, Malmö): Pfeiler über alle Geschosse, weiße Sprossenfenster, oben zwei
  // zurückgesetzte Geschosse; dazwischen spitze Erker wie am Chilehaus und Treppengiebel
  brick(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 4;
    const floors = [7, 6, 7, 6][art];
    return {
      floors, gh: 4.5, fh: 3.25, achse: 2.2, n, rahmen: RAHMEN, gesims: art === 3 ? CREME : FASSADE.sandstein, dachfarbe: FASSADE.stahl, voll: 1, markisen: art === 1 || art === 3 ? undefined : false,
      tints: art % 2 ? BACKSTEINE.backstein : BACKSTEINE.klinker, material: true, tuerfarbe: FASSADE.tanne, turm: art === 3 || art === 1 ? { haube: 'kegel', col: KUPFER } : undefined,
      fenster: { w: 1.3, h: art === 3 ? 1.95 : 1.85, brust: 0.85 },
      zier(b, m) {
        const { H, y1, w } = m;
        if (art === 0) {
          lisenen(b, m, achsen(0, n), y1, H + 0.35, 0.5, 0.24);
          leiste(b, 0, w, m.boden(floors - 1) - 0.24, 0.2, 0.34, m.gesims);
        } else if (art === 1) {
          for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.16, 0.16, 0.07, m.gesims);
          leiste(b, 0, w, H - 0.3, 0.3, 0.34, m.gesims);
        } else if (art === 2) {
          // spitze Erker: jede zweite Achse eine Kante zur Straße
          for (let i = n % 2 ? 1 : 1; i < n - 1; i += 2) {
            erker(b, m, { x: m.x(i), breit: 2.7, von: 1, bis: floors - 1, t: 0.8, schraeg: 1.25, fenster: { frame: RAHMEN } });
            m.frei.add('*:' + i);
          }
          leiste(b, 0, w, H - 0.26, 0.26, 0.3, m.gesims);
        } else {
          for (let f = 1; f < floors; f++) {
            leiste(b, 0, w, m.boden(f) + 0.3, 0.18, 0.05, CREME);
            zwischen(b, m, m.boden(f) + 1.9, 0.18, CREME);
          }
          for (const i of [1, n - 2]) {
            for (const f of achsen(1, floors - 2)) m.frei.add(f + ':' + i);
            erker(b, m, { x: m.x(i), breit: 2.4, von: 1, bis: floors - 2, oben: 'balkon', t: 0.8 });
          }
          kranz(b, m);
        }
      },
      dach(b, m) {
        if (art === 1) {
          giebel(b, m, { w: m.w * 0.86, h: 7.2, art: 'stufe', n: 3, rand: m.gesims, tief: 6, rund: true });
          satteldach(b, m, 5.6, { gesims: [0.3, 0.34] });
        } else if (art === 3) {
          mansarde(b, m, { rh: 3.1, xs: achsen(0, n - 1).filter((i) => i % 2 === 0).map((i) => m.x(i)) });
        } else {
          staffel(b, m, { n: 2, zurueck: 1.7, h: 2.9, col: art ? KUPFER : FASSADE.muschel });
          aufbauten(b, m, [[m.w * 0.22, 2.6, 1.5, 2.6, 0x7d4436]]);
        }
      },
    };
  },

  // Roter Sandstein unter steilen Ziegeldächern (Nürnberg, Mannheim): helle Gewände, hölzernes Chörlein im ersten
  // Geschoss, Treppengiebel, zwei Reihen Gauben
  sandstein(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 3;
    const hell = FASSADE.duene;
    return {
      floors: nr % 4 === 1 ? 6 : 5, gh: 4.3, fh: 3.2, achse: 2.3, n, rahmen: hell, gesims: hell, dachfarbe: 0x8b3e2c, turm: { haube: 'kegel' },
      tints: [0xa9574a, FASSADE.ziegel, FASSADE.dunkelrot, 0xbc6f5a, FASSADE.ziegelrot], material: true, tuerfarbe: 0x4e3a30,
      fenster: { w: 1.12, h: 1.85, brust: 0.75 },
      zier(b, m) {
        if (art === 0) {
          // Chörlein aus dunklem Holz
          erker(b, m, { x: 0, breit: n % 2 ? 2.5 : 4.2, von: 1, bis: 1, wand: b.F, col: 0x6a4630, oben: 'haube', dach: KUPFER, t: 1.0, fenster: { frame: 0xd8b98a } });
          for (const i of n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2]) m.frei.add('1:' + i);
        } else if (art === 1) {
          for (const i of nebenTurm(m, [1, n - 2])) {
            for (const f of achsen(1, 3)) m.frei.add(f + ':' + i);
            erker(b, m, { x: m.x(i), breit: 2.4, von: 1, bis: 3, oben: 'haube', t: 0.85 });
          }
        } else lisenen(b, m, [0, n], m.y1, m.H - 0.3, 0.55, 0.18, hell);
        for (let f = 2; f < m.floors; f++) leiste(b, 0, m.w, m.boden(f) - 0.14, 0.16, 0.12, hell);
        if (art === 2) for (let i = 0; i < n; i++) if (m.offen(1, i)) verdachung(b, 'spitz', m.x(i), m.boden(1) + 2.71, 1.12, hell);
        leiste(b, 0, m.w, m.H - 0.32, 0.32, 0.4, hell);
      },
      dach(b, m) {
        const rh = 5.6;
        if (art === 2 && !eck) giebel(b, m, { w: m.w * 0.5, h: 6, art: 'stufe', n: 2, rand: hell, tief: 5, rund: true });
        satteldach(b, m, rh, { gesims: [0.32, 0.4] });
        m.dach = m.H + rh * 0.55;
        const lauf = m.d / 2 / rh;
        const xs = achsen(0, n - 1).map((i) => m.x(i)).filter((x) => art !== 2 || eck || Math.abs(x) > m.w * 0.3);
        gauben(b, m, xs.filter((_, i) => i % 2 === 0), m.H + 0.45, -0.45 * lauf + 0.06, lauf, { w: 1.4, h: 1.35 });
        if (xs.length > 3) gauben(b, m, xs.filter((_, i) => i % 2 === 1), m.H + 2.6, -2.6 * lauf + 0.06, lauf, { w: 1.1, h: 1.0 });
        if (!eck) schlote(b, m, [m.w * 0.4], 2.8, FASSADE.dunkelrot);
      },
    };
  },

  // Wuppertal: Gründerzeit mit Erkern und Giebeln, die in Schiefer gekleidet sind, weiße Rahmen, grüne Läden
  schiefer(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 3;
    const behang = FASSADE.stahl;
    return {
      floors: nr % 3 === 2 ? 6 : 5, gh: 4.3, fh: 3.35, achse: 2.34, n, rahmen: PAL.frame, gesims: FASSADE.weiss, dachfarbe: FASSADE.stahl, tuerfarbe: 0x2f5d4a, turm: { haube: 'kegel', wand: behang },
      fenster: { w: 1.06, h: 1.95, brust: 0.75, laden: art === 2 ? 0x2f6b3f : undefined },
      zier(b, m) {
        const { w, floors } = m;
        const haelfte = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
        if (art !== 2) {
          const ks = art ? nebenTurm(m, [1, n - 2]) : haelfte;
          for (const i of ks) for (const f of achsen(1, floors - 2)) m.frei.add(f + ':' + i);
          if (art) for (const i of ks) erker(b, m, { x: m.x(i), breit: 2.45, von: 1, bis: floors - 2, wand: b.F, col: behang, oben: 'haube' });
          else erker(b, m, { x: 0, breit: n % 2 ? 2.7 : 4.5, von: 1, bis: floors - 2, wand: b.F, col: behang, oben: 'balkon' });
        } else for (const i of haelfte) for (const f of [1, 2, 3]) balkon(b, m.x(i), m.boden(f), 2.1, 0.95);
        // oberstes Geschoss ganz im Schieferkleid
        const fuss = m.boden(floors - 1) - 0.08;
        leiste(b, 0, w, fuss, m.H - 0.34 - fuss, 0.07, behang, { g: [0.9, 1.06] });
        for (let i = 0; i < n; i++) {
          if (!m.offen(floors - 1, i)) continue;
          m.frei.add(floors - 1 + ':' + i);
          b.at(0, 0, 0.075, 0, () => fenster(b, m.x(i), m.boden(floors - 1) + 0.7, 1.06, 1.8, { frame: PAL.frame, flat: true }));
        }
        leiste(b, 0, w, m.boden(floors - 1) - 0.3, 0.22, 0.24, m.gesims);
        kranz(b, m, 0.34, 0.55);
      },
      dach(b, m) {
        if (art !== 1 && !eck) giebel(b, m, { w: m.w * 0.44, h: 4.2, art: 'flach', n: 2 });
        const xs = achsen(0, n - 1).map((i) => m.x(i)).filter((x) => art === 1 || eck || Math.abs(x) > m.w * 0.29);
        mansarde(b, m, { rh: 3.1, xs, art: 'spitz' });
      },
    };
  },

  // Prag, Warschau, Krakau, Danzig, Zürich: bunte Bürgerhäuser mit geschweiften Giebeln und weißem Zierrat, runde Erker
  altstadt(nr, eck) {
    const n = [5, 5, 6, 5, 6, 5, 5, 6, 5, 6, 5][nr];
    const art = nr % 4;
    const zier = FASSADE.weiss;
    const floors = nr % 3 === 0 ? 6 : 5;
    return {
      floors, gh: 4.4, fh: 3.3, achse: 2.25, n, rahmen: PAL.frame, gesims: zier, dachfarbe: 0xa8452f,
      turm: { haube: art % 2 ? 'zwiebel' : 'kegel', col: art % 2 ? KUPFER : undefined },
      fenster: { w: 1.08, h: 1.95, brust: 0.75 },
      zier(b, m) {
        const { w } = m;
        const mitte = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
        if (art === 0 || art === 3) {
          for (const i of mitte) for (const f of achsen(1, floors - 2)) m.frei.add(f + ':' + i);
          erker(b, m, { x: 0, breit: n % 2 ? 2.6 : 4.4, von: 1, bis: floors - 2, oben: art ? 'haube' : 'balkon', dach: art ? KUPFER : undefined, schraeg: 0.9 });
        } else if (art === 1) lisenen(b, m, achsen(0, n), m.y1, m.H - 0.4, 0.4, 0.12, zier);
        else for (const f of [1, 2, 3]) balkon(b, 0, m.boden(f), m.achse * (n % 2 ? 2.8 : 3.8) * (f === 1 ? 1 : 0.62), 1.05);
        for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.16, 0.16, 0.13, zier);
        for (const f of [1, 2]) for (let i = 0; i < n; i++) if (m.offen(f, i)) verdachung(b, f === 1 ? 'bogen' : 'spitz', m.x(i), m.boden(f) + 2.81, 1.08, zier);
        kranz(b, m, 0.36, 0.5);
      },
      dach(b, m) {
        if (art === 3 && !eck) {
          mansarde(b, m, { rh: 3.4, xs: achsen(0, n - 1).map((i) => m.x(i)), art: 'bogen' });
          return;
        }
        const ganz = art === 1 || art === 2;
        if (!eck) giebel(b, m, { w: m.w * (ganz ? 0.8 : 0.56), h: ganz ? 6.2 : 4.8, art: ['schweif', 'glocke', 'stufe'][art], n: ganz ? 3 : 2, tief: 5, rund: true });
        satteldach(b, m, 4.9, { gesims: [0.36, 0.5] });
        m.dach = m.H + 2.6;
        const lauf = m.d / 2 / 4.9;
        if (eck) gauben(b, m, achsen(1, n - 2).map((i) => m.x(i)), m.H + 0.4, -0.4 * lauf + 0.06, lauf, { art: 'bogen' });
      },
    };
  },

  // Mittelmeer (Rom, Valencia, Palermo, Lissabon, Nizza): Fensterläden, Balkone, weit vorstehendes Dach oder Terrasse
  // mit Brüstung, in Spanien verglaste Balkone über alle Geschosse
  med(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 4;
    const laden = [0x5f8a5a, 0x6f8fa8, 0x8a6a4a, 0x4f7a6a][nr % 4];
    const floors = nr % 3 === 2 ? 7 : 6;
    return {
      floors, gh: 4.5, fh: 3.25, achse: 2.5, n, rahmen: FASSADE.creme, gesims: FASSADE.creme, dachfarbe: 0xc4673f, tuerfarbe: FASSADE.nussbaum, voll: 0, turm: { haube: 'kuppel', col: art % 2 ? 0xc4673f : KUPFER, ueber: 2.8 },
      fenster: { w: 1.05, h: 2.0, brust: 0.72, laden: art === 2 ? undefined : laden },
      zier(b, m) {
        const { w } = m;
        if (art === 0) {
          for (let f = 1; f < floors; f++) for (let i = (f + nr) % 2; i < n; i += 2) if (m.offen(f, i)) balkon(b, m.x(i), m.boden(f), 2.0, 0.85);
        } else if (art === 1) {
          for (const f of [2, 4]) balkon(b, m.zx, m.boden(f), m.zw - 0.4, 0.95);
          kragsteine(b, m.zx, m.zw - 1.2, m.boden(2) - 0.18, 0.4, 0.6, m.gesims, 2.5);
        } else if (art === 2) {
          // Miradores: weiße Holzerker mit viel Glas über alle Geschosse, bis unter das Dach
          for (const i of nebenTurm(m, n > 5 ? [1, 4] : [1, 3])) {
            m.frei.add('*:' + i);
            erker(b, m, { x: m.x(i), breit: 2.7, von: 1, bis: floors - 1, wand: b.F, col: FASSADE.weiss, t: 0.85, schraeg: 0.35, oben: 'platte', tiefer: 0.24, fenster: { frame: FASSADE.weiss } });
          }
        } else for (let f = 1; f < floors; f++) balkon(b, 0, m.boden(f), m.achse * (n % 2 ? 1 : 2) - 0.3, 0.95);
        for (let f = 2; f < floors; f += 2) leiste(b, 0, w, m.boden(f) - 0.14, 0.14, 0.1, m.gesims);
        if (art === 3 || art === 1) kranz(b, m, 0.34, 0.5, 1.0);
      },
      dach(b, m) {
        if (art === 0 || art === 2) {
          satteldach(b, m, 2.3, { oe: 0.95, hoch: 0.36, sparren: 0x7b5a40 });
          m.dach = m.H + 1.56;
          m.vor = Math.max(m.vor, 0.95);
        } else {
          attika(b, m, { hoch: 1.0, t: 0.2 });
          // Dachterrasse: Laube aus Holz mit Grün
          const x = m.w * 0.18;
          for (const [q, z] of [[-1.7, -2], [1.7, -2], [-1.7, -4.6], [1.7, -4.6]]) b.F.box(x + q, m.dach, z, 0.14, 2.4, 0.14, 0x9a7350, { skip: 'bt' });
          b.F.box(x, m.dach + 2.4, -3.3, 4.2, 0.12, 3.4, 0x9a7350);
          busch(b, x - 1.2, m.dach + 2.75, -2.4, 0.75, CITY.leaf);
          busch(b, x + 0.9, m.dach + 2.8, -2.7, 0.9, CITY.leafDark);
          m.h = Math.max(m.h, m.dach + 3.4);
          aufbauten(b, m, [[-m.w * 0.28, 2.6, 2.5, 3]]);
        }
      },
    };
  },

  // Stockholm, Kopenhagen, Oslo, Helsinki: glatte Fassaden in Ocker und Rost, Sockel aus Granit, Erker und Dächer aus
  // grünem Kupfer, geschweifte Giebel, Funktionalismus mit runden Balkonen
  nordic(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 4;
    const floors = nr % 3 === 1 ? 7 : 6;
    return {
      floors, gh: 4.3, fh: 3.15, achse: 2.28, n, rahmen: PAL.frame, gesims: FASSADE.sand, dachfarbe: 0x7da394, unten: 0xa39e96, voll: art === 2 ? 0 : 1, turm: art === 2 ? undefined : { haube: art % 2 ? 'kuppel' : 'kegel', col: KUPFER },
      fenster: { w: 1.16, h: 1.8, brust: 0.8 },
      zier(b, m) {
        const { w } = m;
        const mitte = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
        if (art === 0) {
          for (const i of nebenTurm(m, [1, n - 2])) {
            for (const f of achsen(1, floors - 2)) m.frei.add(f + ':' + i);
            erker(b, m, { x: m.x(i), breit: 2.45, von: 1, bis: floors - 2, wand: b.F, col: KUPFER, oben: 'haube', dach: KUPFER, t: 0.8 });
          }
        } else if (art === 1) {
          for (const i of mitte) for (const f of achsen(1, floors - 2)) m.frei.add(f + ':' + i);
          erker(b, m, { x: 0, breit: n % 2 ? 2.6 : 4.4, von: 1, bis: floors - 2, oben: 'balkon', schraeg: 0.95 });
        } else if (art === 2) {
          for (let f = 1; f < floors; f++) for (const i of [0, n - 1]) balkon(b, m.x(i), m.boden(f), 2.15, 1.1, FASSADE.creme);
        } else lisenen(b, m, [0, 2, n - 2, n], m.y1, m.H - 0.2, 0.4, 0.1);
        leiste(b, 0, w, m.H - 0.3, 0.3, 0.42, m.gesims);
        if (art !== 2) leiste(b, 0, w, m.boden(floors - 1) - 0.16, 0.16, 0.14, m.gesims);
      },
      dach(b, m) {
        if (art === 2) {
          staffel(b, m, { zurueck: 1.7, col: FASSADE.creme });
          aufbauten(b, m, [[m.w * 0.2, 2.8, 1.5, 2.8]]);
        } else {
          if ((art === 1 || art === 3) && !eck) giebel(b, m, { w: m.w * (art === 1 ? 0.6 : 0.46), h: art === 1 ? 5.4 : 4.4, art: art === 1 ? 'glocke' : 'flach', n: 2, tief: 4.4, rund: art === 1 });
          satteldach(b, m, 4.6, { gesims: [0.3, 0.42] });
          m.dach = m.H + 2.4;
          const lauf = m.d / 2 / 4.6;
          gauben(b, m, achsen(0, n - 1).map((i) => m.x(i)).filter((x, i) => (art === 0 || eck ? i % 2 === 0 : Math.abs(x) > m.w * 0.34)), m.H + 0.4, -0.4 * lauf + 0.06, lauf, { art: 'flach', dach: KUPFER, w: 1.5, h: 1.4 });
        }
      },
    };
  },

  // London, Dublin, Liverpool: roter Backstein mit Bändern aus hellem Stein, Erker, Schweifgiebel und Reihen von
  // Schornsteinen; dazwischen Kaufmannspaläste aus Portlandstein und Dubliner Backstein mit bunten Türen
  british(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 4;
    const stein = FASSADE.creme;
    const floors = [5, 6, 5, 6][art];
    const front = [0x2f5d4a, 0x2f3f66, 0x7a2f35, 0x2e3036][nr % 4];
    const hell = art === 1;
    return {
      floors, gh: 4.4, fh: 3.3, achse: 2.3, n, rahmen: PAL.frame, gesims: stein, dachfarbe: FASSADE.anthrazit, tuerfarbe: front, ladenrahmen: front, ladensockel: front, voll: 1, turm: { haube: hell ? 'kuppel' : 'kegel', col: hell ? KUPFER : undefined, wand: stein },
      tints: hell ? [FASSADE.creme, FASSADE.duene, 0xf0e9da] : [FASSADE.ziegel, FASSADE.ziegelrot, FASSADE.klinker, 0xb0704f], material: true, backstein: !hell,
      fenster: { w: 1.1, h: 1.9, brust: 0.75 },
      zier(b, m) {
        const { w, H } = m;
        if (art === 0) {
          for (let f = 1; f < floors; f++) {
            leiste(b, 0, w, m.boden(f) + 0.35, 0.2, 0.05, stein);
            zwischen(b, m, m.boden(f) + 1.7, 0.2, stein);
          }
          for (const i of nebenTurm(m, [1, n - 2])) {
            m.frei.add('*:' + i);
            erker(b, m, { x: m.x(i), breit: 2.5, von: 1, bis: floors - 1, wand: b.F, col: stein, t: 0.85, oben: 'platte' });
          }
        } else if (art === 1) {
          lisenen(b, m, achsen(0, n), m.boden(1), m.boden(floors - 1) - 0.2, 0.5, 0.22, stein);
          balkon(b, m.zx, m.boden(1), m.zw - 0.6, 0.9);
          leiste(b, 0, w, m.boden(floors - 1) - 0.4, 0.4, 0.5, stein);
          for (let i = 0; i < n; i++) if (m.offen(1, i)) verdachung(b, i % 2 ? 'bogen' : 'spitz', m.x(i), m.boden(1) + 2.76, 1.1, stein);
        } else if (art === 2) {
          for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.14, 0.18, 0.08, stein);
          for (const f of [1, 2, 3]) for (let i = 0; i < n; i++) if (m.offen(f, i)) verdachung(b, 'gerade', m.x(i), m.boden(f) + 2.68, 1.1, stein);
        } else {
          lisenen(b, m, achsen(0, n), m.y1, H - 0.3, 0.46, 0.16);
          for (let f = 2; f < floors; f += 2) leiste(b, 0, w, m.boden(f) - 0.16, 0.2, 0.2, stein);
        }
        kranz(b, m, 0.36, 0.45, art === 1 ? 0.9 : 1.4);
      },
      dach(b, m) {
        if (art === 0 && !eck) for (const i of [1, n - 2]) giebel(b, m, { x: m.x(i), w: 3.4, h: 4.2, art: 'schweif', n: 1, rand: stein });
        if (art === 2) attika(b, m, { hoch: 0.9 });
        else mansarde(b, m, { rh: 3.0, ein: 1.6, xs: achsen(0, n - 1).filter((i) => art || eck || (i !== 1 && i !== n - 2)).map((i) => m.x(i)), art: art === 1 ? 'bogen' : 'flach', dach: SCHIEFER });
        schlote(b, m, [m.w / 2 - 0.34, 0.34 - m.w / 2], 1.9, hell ? FASSADE.travertin : FASSADE.klinker);
      },
    };
  },

  // Amerika (New York, Chicago, Houston, Seattle): zehn bis dreizehn Geschosse, unten Stein, oben Backstein, ein schweres
  // Gesims, Feuertreppen, Wasserspeicher und Werbetafeln auf den Dächern; dazu Art déco mit Stufen und ein Glasbau
  american(nr, eck) {
    const art = nr % 4;
    const n = [5, 6, 5, 6][art] + (nr % 3 === 2 ? 1 : 0);
    const floors = [9, 11, 13, 10][art] + (nr % 5 === 0 ? 1 : 0);
    const stein = FASSADE.sand;
    return {
      floors, gh: 4.9, fh: 3.3, achse: [2.35, 2.45, 2.3, 2.6][art], n, rahmen: art === 3 ? FASSADE.alu : FASSADE.creme, gesims: art === 1 ? KUPFER : stein, unten: art === 3 ? FASSADE.stahl : stein, voll: 0, tuerfarbe: 0x3a3530, plakat: art === 2 ? undefined : ['p:live', 5.4],
      tints: [[FASSADE.ziegel, FASSADE.ziegelrot, FASSADE.klinker, FASSADE.lehm], [FASSADE.travertin, FASSADE.sandstein, FASSADE.duene], [FASSADE.rosenstein, 0xb99f80, FASSADE.travertin], [0xb9c6cf, 0xa9b8c4, FASSADE.alu]][art], material: true, backstein: art === 0,
      fenster: { w: [1.2, 1.25, 1.25, 2.15][art], h: [1.9, 1.95, 2.05, 2.3][art], brust: [0.8, 0.75, 0.7, 0.5][art], cross: 1 },
      zier(b, m) {
        const { F, G } = b;
        const { w, H, y1 } = m;
        // zwei Geschosse Steinsockel
        if (art < 2) {
          const sockel = { f: 1, brust: 0.75, w: 1.3, h: 2, frame: FASSADE.creme };
          m.sonderreihe = sockel;
          leiste(b, 0, w, y1 - 0.02, m.fh - 0.1, 0.09, stein, { g: [0.92, 1.04] });
          for (let i = 0; i < n; i++) {
            m.frei.add('1:' + i);
            b.at(0, 0, 0.09, 0, () => fenster(b, m.x(i), m.boden(1) + sockel.brust, sockel.w, sockel.h, { frame: sockel.frame, flat: true }));
          }
          leiste(b, 0, w, m.boden(2) - 0.12, 0.3, 0.34, stein);
        }
        if (art === 0) {
          feuertreppe(b, m, m.x(n % 2 ? (n - 1) / 2 : n / 2 - 1) + (n % 2 ? 0 : m.achse / 2), m.achse * (n % 2 ? 1.9 : 1.7));
          for (let i = 0; i < n; i++) if (!b.lod) for (let f = 2; f < floors; f += 1) F.box(m.x(i), m.boden(f) + 2.79, 0.04, 1.5, 0.16, 0.1, stein, { skip: 'k' });
          leiste(b, 0, w, m.boden(floors - 1) - 0.2, 0.22, 0.24, stein);
        } else if (art === 1) {
          lisenen(b, m, achsen(0, n), m.boden(floors - 2), H - 0.8, 0.6, 0.2, stein);
          leiste(b, 0, w, m.boden(floors - 2) - 0.3, 0.3, 0.4, stein);
          for (let i = 0; i < n; i++) verdachung(b, 'gerade', m.x(i), m.boden(2) + 2.7, 1.25, stein);
        } else if (art === 2) {
          lisenen(b, m, achsen(0, n), y1 - 0.1, H + 0.6, 0.62, 0.3);
          // Felder unter den Fenstern (im ersten Stock erst ab dem Gurtgesims, sonst schauen darunter graue Streifen heraus)
          for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) {
            const tief = f > 1 ? 0.42 : 0.2;
            G.rect(m.x(i), m.boden(f) - tief, 0.012, 1.3, 0.62 + tief, mix(FASSADE.schiefer, KUPFER, 0.35), { g: [0.86, 1.08] });
          }
        } else for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.2, 0.34, 0.12, FASSADE.anthrazit);
        if (art < 2) {
          leiste(b, 0, w, H - 0.48, 0.2, 0.45, m.gesims);
          leiste(b, 0, w - 0.02, H - 0.1, 0.55, 1.05, m.gesims);
          kragsteine(b, 0, w, H - 0.08, 0.2, 0.85, m.gesims, 1.1);
          m.vor = Math.max(m.vor, 0.6);
        }
      },
      dach(b, m) {
        const { T } = b;
        const { w, d } = m;
        if (art === 2) {
          // Art déco: zwei Stufen nach oben, in der Mitte eine Laterne
          m.dach = m.H;
          b.F.box(0, m.H, -d / 2, w, 0.7, d, stein, { skip: 'b', g: [0.9, 1.05] });
          let y = m.H + 0.7;
          for (const [q, h] of [[0.74, 5.4], [0.44, 4.6]]) {
            const [bw, bd] = [w * q, d * (0.4 + q * 0.5)];
            T.box(0, y, -d / 2, bw, h, bd, WHITE, { skip: 'b', g: [0.92, 1.05] });
            b.at(0, 0, -d / 2 + bd / 2, 0, () => {
              const k = Math.max(2, Math.round(bw / 2.3));
              for (let i = 0; i < k; i++) streifen(b, -bw / 2 + (bw / k) * (i + 0.5), y + 0.5, 0.95, h - 1.1);
            });
            b.F.box(0, y + h, -d / 2, bw + 0.3, 0.4, bd + 0.3, stein, { g: [0.8, 1.05] });
            y += h + 0.4;
          }
          b.F.cyl(0, y, -d / 2, 0.3, 0.06, 7, PAL.steel, { seg: 6 });
          m.h = Math.max(m.h, y + 7);
          return;
        }
        attika(b, m, { hoch: art === 3 ? 0.6 : 1.1, col: art === 3 ? FASSADE.anthrazit : stein, t: 0.12 });
        aufbauten(b, m, [[-w * 0.24, 3.4, 2.7, 3.6, 0x9a8672]]);
        if (art === 3) dachreklame(b, m, w * 0.1, -1.4, 3);
        else if (nr % 3 !== 1) wasserturm(b, m, w * 0.24);
        if (nr === 1) hochschild(b, m, 1, m.y1 + 1.2, 6.4, 's:hotel', 0x34466b);
      },
    };
  },

  // Tokio und Osaka: schmale, hohe Häuser aus Fliesen und Glas, Leuchtkästen übereinander, Klimageräte, Tafeln auf dem Dach
  japanese(nr, eck) {
    const art = nr % 4;
    const n = [4, 5, 4, 5][art];
    const floors = [9, 10, 11, 8][art] + (nr % 3 === 1 ? 1 : 0);
    const bunt = [FASSADE.signal, 0x2f6fb0, 0xf2c230, 0x3f9a62, 0xe57f2c, FASSADE.weiss];
    const paare = [['p:x'], ['y:heart'], ['y:ticket'], ['y:phone'], ['y:info'], ['y:live'], ['y:open']];
    return {
      floors, gh: 4.2, fh: 3.05, achse: [2.55, 2.3, 2.5, 2.4][art], n, rahmen: FASSADE.kiesel, gesims: FASSADE.kiesel, voll: 0, tuer: 1.8, markisen: art === 1 ? undefined : false, tuerfarbe: FASSADE.anthrazit, gurt: art !== 1, plakat: ['p:fest', 5],
      tints: [[FASSADE.creme, FASSADE.kiesel, FASSADE.alu], [FASSADE.muschel, FASSADE.rosenstein, 0xa99a88], [FASSADE.frost, FASSADE.nebel, FASSADE.sand], [FASSADE.alu, FASSADE.kiesel, FASSADE.zink]][art], material: true, backstein: false,
      fenster: { w: [1.6, 1.35, 1.9, 1.5][art], h: [1.65, 1.6, 2.0, 2.1][art], brust: [0.85, 0.85, 0.3, 0.55][art], cross: 1 },
      zier(b, m) {
        const { F, G } = b;
        const { w, H, y1 } = m;
        const seite = nr % 2 ? 1 : -1;
        if (art === 0 || art === 3) {
          const k = Math.min(floors, 9) - 1;
          schildsaeule(b, seite * (w / 2 - 0.19), y1 + 0.35, Array.from({ length: Math.floor(((H - y1) * 0.86) / 1.62) }, (_, i) => [paare[1 + ((i * 5 + nr) % 6)][0], bunt[(i * 7 + nr * 3 + k) % 6]]));
        }
        if (art === 2) {
          // Wohnhaus: Balkone über die ganze Front, zwischen den Wohnungen Trennwände, dahinter Klimageräte
          for (let f = 1; f < floors; f++) {
            balkon(b, 0, m.boden(f), w - 0.3, 1.15, f % 2 ? FASSADE.nebel : 0xd6dce0);
            if (!b.lod) for (const i of [1, n - 1]) F.box(-w / 2 + m.achse * i, m.boden(f), 0.5, 0.08, 2.3, 0.95, FASSADE.alu, { skip: 'kbt' });
          }
        } else if (art === 1) {
          for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.1, 0.12, 0.06, FASSADE.travertin);
          if (!b.lod) for (let f = 1; f < floors; f++) for (let i = (f * 2 + nr) % 3; i < n; i += 3) F.box(m.x(i) + 0.9, m.boden(f) + 0.12, 0.22, 0.75, 0.6, 0.42, FASSADE.nebel, { skip: 'k' });
        } else for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.16, 0.24, 0.1, art ? FASSADE.stahl : m.gesims);
        if (art === 3) {
          // am anderen Rand das gläserne Treppenhaus
          const i = seite > 0 ? 0 : n - 1;
          m.frei.add('*:' + i);
          for (let f = 1; f < floors; f++) G.rect(m.x(i), m.boden(f) + 0.14, 0.02, 1.7, m.fh - 0.36, mix(PAL.glass, 0xffffff, 0.25), { g: [0.85, 1.1], licht: true, glas: f });
        }
      },
      dach(b, m) {
        attika(b, m, { hoch: 0.7, t: 0.08 });
        aufbauten(b, m, [[-m.w * 0.22, 3, 2.8, 3.4], [m.w * 0.24, 1.6, 1.4, 1.8, FASSADE.zink]]);
        if (art === 0 || art === 3) dachreklame(b, m, 0, -0.9, Math.min(3.1, m.w / 3.3));
        else b.F.cyl(m.w * 0.3, m.dach, -m.d * 0.7, 0.12, 0.05, 6, FASSADE.signal, { seg: 5 });
        if (art === 1) hochschild(b, m, 1, m.y1 + 0.8, 5.6, 's:ramen', FASSADE.signal);
        m.h = Math.max(m.h, m.dach + 6);
      },
    };
  },

  // Grachtenstädte (Amsterdam, Brüssel): zwei schmale Kaufmannshäuser nebeneinander, dunkler und heller Backstein,
  // hohe weiße Fenster, Hals- und Treppengiebel mit Lastbalken
  dutch(nr) {
    const art = nr % 3;
    const n = 6;
    const zweit = BACKSTEINE.gracht[(nr * 2 + 1) % 5];
    const floors = nr % 2 ? 6 : 5;
    return {
      floors, gh: 4.2, fh: 3.15, achse: 2.1, n, rahmen: PAL.frame, gesims: FASSADE.weiss, dachfarbe: 0x5a4a44, voll: 1, gurt: false,
      tints: BACKSTEINE.gracht, material: true, backstein: true, tuerfarbe: [FASSADE.tanne, 0x3a3f5a, 0x5a2f2f][nr % 3], ladenrahmen: [FASSADE.tanne, 0x3a3f5a, 0x5a2f2f][nr % 3],
      fenster: { w: 1.16, h: 2.0, brust: 0.7 },
      zier(b, m) {
        const { w, H, y1 } = m;
        // die rechte Hälfte in einem anderen Backstein, eine Handbreit niedriger
        b.mauerwerk([zweit], () => b.F.box(w / 4, y1, 0.02, w / 2 - 0.02, H - y1, 0.08, zweit, { skip: 'k', g: [0.95, 1.03] }));
        for (let f = 1; f < floors; f++) for (let i = n / 2; i < n; i++) {
          m.frei.add(f + ':' + i);
          b.at(0, 0, 0.065, 0, () => fenster(b, m.x(i), m.boden(f) + 0.7, 1.16, 2.0, { frame: PAL.frame, flat: f > 1, cross: 2 }));
        }
        leiste(b, 0, w, y1 - 0.3, 0.28, 0.3, m.gesims);
        for (const s of [-1, 1]) leiste(b, s * w * 0.25, w / 2 - 0.3, H - 0.2, 0.2, 0.26, m.gesims);
      },
      dach(b, m) {
        const { w, H } = m;
        for (const s of [-1, 1]) {
          const k = (art + (s > 0 ? 1 : 0)) % 3;
          giebel(b, m, { x: s * w * 0.25, w: w / 2 - 0.2, h: 5.2, art: ['glocke', 'stufe', 'schweif'][k], n: 1, tief: m.d - 0.3, rund: true, rand: m.gesims, vor: s > 0 ? 0.08 : 0.04, ganz: [w / 2, 4] });
          b.F.box(s * w * 0.25, H + 4.2, 0.55, 0.16, 0.18, 1.3, CITY.woodDark, { skip: 'k' });
        }
        m.dach = H + 2;
      },
    };
  },

  // Turin und Mailand: durchgehende Bogengänge vor den Läden, darüber fünf Geschosse mit Läden und schweren Gesimsen
  laube(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 3;
    const stein = FASSADE.sand;
    return {
      floors: 6, gh: 5.6, fh: 3.3, achse: 2.5, n, rahmen: FASSADE.creme, gesims: stein, dachfarbe: 0x7a4e3c, bogengang: 3.4, voll: 1, tuerfarbe: FASSADE.nussbaum, markisen: false,
      fenster: { w: 1.1, h: 2.05, brust: 0.72, laden: art ? undefined : 0x6d7f6a },
      zier(b, m) {
        const { w } = m;
        for (let i = 0; i < n; i++) if (art && m.offen(1, i)) verdachung(b, i % 2 ? 'bogen' : 'spitz', m.x(i), m.boden(1) + 2.88, 1.1, stein);
        for (const f of art === 1 ? [1, 3] : [2]) balkon(b, 0, m.boden(f), m.achse * (n % 2 ? 3 : 4) - 0.6, 1.0);
        if (art === 2) lisenen(b, m, achsen(0, n), m.boden(1), m.boden(3) - 0.2, 0.42, 0.14, stein);
        for (const f of [3, 5]) leiste(b, 0, w, m.boden(f) - 0.21, 0.21, 0.2, stein);
        kranz(b, m, 0.44, 0.7, 0.95);
      },
      dach(b, m) {
        satteldach(b, m, 3.1, { gesims: [0.44, 0.7] });
        m.dach = m.H + 1.6;
        const lauf = m.d / 2 / 3.1;
        gauben(b, m, achsen(0, n - 1).filter((i) => i % 2 === 0).map((i) => m.x(i)), m.H + 0.3, -0.3 * lauf + 0.06, lauf, { art: 'flach', w: 1.3, h: 1.3 });
      },
    };
  },

  // Amman und Jerewan: Würfel aus Kalkstein und Tuff, Balkone mit steinerner Brüstung, Bögen im obersten Geschoss,
  // Wassertanks auf den flachen Dächern
  levante(nr, eck) {
    const n = ACHSEN[nr] - (nr % 2);
    const art = nr % 3;
    const floors = 6 + (nr % 3 === 0 ? 1 : 0);
    const stein = FASSADE.creme;
    return {
      floors, gh: 4.3, fh: 3.2, achse: 2.5, n, rahmen: FASSADE.sand, gesims: stein, turm: { haube: 'kuppel', col: 0xd9c08c, ueber: 1.8 }, voll: 0, tuerfarbe: 0x4e6a6a,
      fenster: { w: 1.15, h: 1.85, brust: 0.8 },
      zier(b, m) {
        const { w, H } = m;
        const mitte = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
        if (art === 0) for (let f = 1; f < floors; f++) for (const i of nebenTurm(m, [0, n - 1])) balkon(b, m.x(i), m.boden(f), 2.3, 1.15, FASSADE.sand);
        else if (art === 1) for (let f = 1; f < floors - 1; f++) balkon(b, 0, m.boden(f), m.achse * mitte.length + 0.9, 1.15, f % 2 ? FASSADE.sand : 0xdccba6);
        else {
          for (const i of mitte) for (const f of achsen(1, floors - 2)) m.frei.add(f + ':' + i);
          erker(b, m, { x: 0, breit: n % 2 ? 2.8 : 4.8, von: 1, bis: floors - 2, oben: 'balkon', schraeg: 0.12, t: 0.9 });
        }
        // oberstes Geschoss: Bögen
        const bogen = { f: floors - 1, brust: 0.6, w: 1.25, h: 2.1, arch: true, frame: stein };
        m.sonderreihe = bogen;
        for (let i = 0; i < n; i++) {
          if (!m.offen(floors - 1, i)) continue;
          m.frei.add(floors - 1 + ':' + i);
          b.win(m.x(i), m.boden(bogen.f) + bogen.brust, bogen.w, bogen.h, bogen);
        }
        for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.14, 0.14, 0.09, stein);
        leiste(b, 0, w, H - 0.3, 0.3, 0.4, stein);
      },
      dach(b, m) {
        attika(b, m, { hoch: 0.9, t: 0.12 });
        aufbauten(b, m, [[-m.w * 0.26, 3, 2.5, 3.4, FASSADE.sandstein]]);
        const near = b.lod === 0;
        for (const [x, z] of [[m.w * 0.12, -3], [m.w * 0.26, -3.4], [m.w * 0.19, -5.4]]) b.F.cyl(x, m.dach, z, 0.62, 0.62, 1.6, FASSADE.frost, { seg: near ? 9 : 6 });
        m.h = Math.max(m.h, m.dach + 1.7);
      },
    };
  },

  // Kapstadt, Monterrey, Santo Domingo, Miami: Art déco der Tropen, Pastell mit Sonnenblenden über den Fensterreihen,
  // runde Ecktürme, senkrechte Finnen mit Leuchtschrift, breite Balkone
  kolonial(nr, eck) {
    const n = ACHSEN[nr];
    const art = nr % 3;
    const floors = [6, 7, 6][art];
    const weiss = FASSADE.weiss;
    return {
      floors, gh: 4.4, fh: 3.15, achse: 2.45, n, rahmen: weiss, gesims: weiss, voll: 0, tuerfarbe: 0x3f7f86, turm: { haube: 'kuppel', col: 0xf4a6a0, ueber: 2 },
      fenster: { w: 1.45, h: 1.6, brust: 0.85, cross: 1 },
      zier(b, m) {
        const { F } = b;
        const { w, H, y1 } = m;
        if (art === 0) {
          // Augenbrauen: Blenden über jeder Fensterreihe, in der Mitte drei Finnen bis über das Dach
          for (let f = 1; f < floors; f++) for (const s of [-1, 1]) leiste(b, s * w * 0.275, w * 0.4, m.boden(f) + 2.62, 0.14, 0.62, weiss);
          const [weit, dick] = n % 2 ? [0.7, 0.3] : [0.28, 0.18];
          for (const q of [-weit, 0, weit]) F.box(q, y1, 0.24, dick, H - y1 + (q ? 2 : 3.2), 0.5, q ? weiss : 0xf4a6a0, { skip: 'b', g: [0.92, 1.04] });
          for (const i of n % 2 ? [(n - 1) / 2] : []) m.frei.add('*:' + i);
          m.h = Math.max(m.h, H + 3.3);
        } else if (art === 1) {
          for (let f = 1; f < floors; f++) balkon(b, m.zx, m.boden(f), m.zw - 0.5, 1.2, f % 2 ? weiss : FASSADE.weiss);
          for (const k of [0, n]) lisenen(b, m, [k], y1, H, 0.36, 1.25, weiss);
        } else {
          // Kolonialbalkone: Eisengitter und dünne Säulen über zwei Geschosse
          for (const f of [1, 2, 3]) balkon(b, m.zx, m.boden(f), m.zw - 0.4, 1.35);
          if (!b.lod) for (let i = 0; i <= n; i++) F.cyl(m.zx - m.zw / 2 + 0.3 + ((m.zw - 0.6) * i) / n, y1, 1.25, 0.07, 0.07, 3.15 * 3, weiss, { seg: 5, top: false });
          leiste(b, m.zx, m.zw - 0.2, m.boden(4) - 0.18, 0.18, 1.5, weiss);
          for (let f = 4; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.14, 0.14, 0.1, weiss);
        }
        leiste(b, 0, w, H - 0.26, 0.26, 0.34, weiss);
      },
      dach(b, m) {
        attika(b, m, { hoch: 0.9, t: 0.14, col: weiss });
        aufbauten(b, m, [[m.w * 0.27, 3, 2.3, 3.2, FASSADE.sand]]);
        if (nr === 4) hochschild(b, m, -1, m.y1 + 1, 5.2, 's:hotel', 0x3f7f86, 1.4); // (vor der Wange der Balkone)
      },
    };
  },

  // Neubauten zwischen den alten Häusern, NEUBAU nennt ihre Namen. Erste Reihe: Büros hinter einem Raster aus hellem Stein,
  // Wohnungen mit farbigen Loggien, ein Hotel, ein Kaufhaus mit hohen Glasfeldern
  modern(nr, eck) {
    const n = [7, 6, 7, 5][nr];
    const floors = [8, 8, 8, 6][nr];
    const hell = FASSADE.weiss;
    return {
      floors, gh: 4.8, fh: [3.65, 3.0, 3.25, 4.1][nr], achse: [3.0, 3.3, 2.7, 5.0][nr], n, rahmen: nr === 0 ? FASSADE.anthrazit : hell, gesims: hell, voll: 0, gurt: nr === 2, tuer: nr === 3 ? 4 : 2.2, tuerfarbe: FASSADE.anthrazit, ladensockel: FASSADE.beton, markisen: nr === 2 ? undefined : false, plakat: nr === 3 ? ['p:fest', 5.4] : undefined,
      tints: [[FASSADE.creme, FASSADE.travertin, FASSADE.alu], [FASSADE.weiss, FASSADE.sand, FASSADE.nebel], [FASSADE.sand, FASSADE.creme, FASSADE.sandstein], [FASSADE.creme, FASSADE.sand, FASSADE.nebel]][nr], material: true, backstein: false,
      fenster: { w: [2.35, 2.3, 1.35, 4.2][nr], h: [2.65, 2.15, 2.0, 3.2][nr], brust: [0.5, 0.32, 0.7, 0.4][nr], cross: 1, sprossen: nr === 3 ? 2 : 0 },
      zier(b, m) {
        const { F, G } = b;
        const { w, H, y1 } = m;
        if (nr === 0) {
          // Steinraster: tiefe Pfeiler, je zwei Geschosse ein kräftiger Riegel
          lisenen(b, m, achsen(0, n), y1 - 0.1, H, 0.55, 0.42);
          for (let f = 1; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.2, f % 2 ? 0.55 : 0.4, f % 2 ? 0.5 : 0.24, WHITE, { P: b.T, g: [0.75, 1.04] });
          m.vor = Math.max(m.vor, 0.45);
        } else if (nr === 1) {
          // Loggien über die ganze Front, die Brüstungen in vier Farben gewürfelt
          const bunt = [0xe5a23c, 0x4f9a8f, 0xd9634a, FASSADE.weiss, 0xf3efe6];
          for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) if ((i + f) % 3) balkon(b, m.x(i), m.boden(f), m.achse - 0.12, 1.3, bunt[(i * 3 + f * 2) % 5]);
        } else if (nr === 2) {
          // Hotel: Markisen über den Fenstern im ersten und zweiten Geschoss, Balkone darüber, Schrift hochkant
          for (const f of [1, 2]) for (let i = 0; i < n; i++) {
            const y = m.boden(f) + 2.97;
            F.quad([m.x(i) - 0.85, y - 0.55, 0.75], [m.x(i) + 0.85, y - 0.55, 0.75], [m.x(i) + 0.85, y, 0.06], [m.x(i) - 0.85, y, 0.06], 0x8f3a3f, { g: [0.88, 1.05] });
            // die Unterseite: Von der Straße aus sieht man das Tuch nur von unten
            F.quad([m.x(i) - 0.85, y, 0.06], [m.x(i) + 0.85, y, 0.06], [m.x(i) + 0.85, y - 0.55, 0.75], [m.x(i) - 0.85, y - 0.55, 0.75], 0x8f3a3f, { k: 0.72 });
            F.box(m.x(i), y - 0.72, 0.74, 1.7, 0.18, 0.04, 0x7d2f35, { skip: 'k' });
          }
          for (const f of [3, 5]) balkon(b, 0, m.boden(f), w - 0.5, 1);
          leiste(b, 0, w, m.boden(3) - 0.42, 0.24, 0.4, hell);
          hochschild(b, m, -1, m.boden(3) + 0.4, 7.6, 's:hotel', 0x34466b);
          hotelvordach(b, m, 0x8f3a3f);
        } else {
          // Kaufhaus: hohe Glasfelder zwischen schlanken Rippen, über dem Eingang der Schriftzug
          lisenen(b, m, achsen(0, n), y1 - 0.1, H + 0.5, 0.4, 0.5, hell);
          for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.25, 0.4, 0.3, hell);
          F.box(0, y1 - 0.1, 0.45, 10.6, 2.95, 0.5, CITY.ink, { skip: 'k' });
          G.sign(0, y1 + 0.1, 0.72, 10, 's:kaufhaus');
          m.vor = Math.max(m.vor, 0.7);
        }
        if (nr !== 2) ladendach(b, m, y1 - 0.45, FASSADE.kiesel, 0.24, 1.4);
        m.vor = Math.max(m.vor, 1);
      },
      dach(b, m) {
        if (nr === 3) attika(b, m, { hoch: 0.8 });
        else staffel(b, m, { zurueck: 2.2, farbe: nr === 1 ? FASSADE.alu : undefined });
        aufbauten(b, m, [[m.w * 0.22, 4.2, 2, 3.4], [-m.w * 0.2, 2.4, 1.4, 2.4]]);
      },
    };
  },
  // Zweite Reihe: Büros aus dunklem Klinker mit großen Fenstern, weiße Wohnungen mit hölzernen Schiebeläden, ein Hotel aus
  // Glasbändern, ein Kaufhaus ganz aus Glas
  neubau(nr, eck) {
    const n = [6, 6, 7, 6][nr];
    const floors = [7, 9, 9, 5][nr];
    const holz = FASSADE.lehm;
    return {
      floors, gh: 4.8, fh: [3.7, 2.95, 3.15, 4.4][nr], achse: [3.4, 2.9, 2.6, 4.0][nr], n, rahmen: [FASSADE.stahl, FASSADE.stahl, FASSADE.frost, FASSADE.kiesel][nr], gesims: [FASSADE.beton, FASSADE.weiss, 0xf3efe6, FASSADE.kiesel][nr], voll: 0, gurt: false, tuer: nr === 3 ? 4 : 2.2, tuerfarbe: FASSADE.stahl, ladensockel: FASSADE.schiefer, markisen: false,
      plakat: nr === 3 ? ['p:live', 5.4] : undefined, tints: [BACKSTEINE.klinker, [FASSADE.weiss, FASSADE.creme, 0xeae6da], [FASSADE.frost, FASSADE.weiss, FASSADE.nebel], [FASSADE.nebel, FASSADE.frost]][nr], material: true, backstein: nr === 0,
      fenster: { w: [2.6, 1.5, 2.3, 3.7][nr], h: [2.75, 2.3, 2.1, 4.0][nr], brust: [0.45, 0.2, 0.55, 0.2][nr], cross: 1, sprossen: nr === 3 ? 2 : 0 },
      zier(b, m) {
        const { F, G } = b;
        const { w, H, y1 } = m;
        if (nr === 0) {
          lisenen(b, m, achsen(0, n), y1 - 0.1, H, 0.7, 0.3);
          for (let f = 1; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.2, 0.57, 0.19, WHITE, { P: b.T, g: [0.9, 1.02] });
        } else if (nr === 1) {
          // Schiebeläden zwischen den Fenstern: Mal steht einer am linken, mal am rechten, mal keiner
          for (let f = 1; f < floors; f++) for (let i = 0; i < n - 1; i++) {
            const q = (i * 5 + f * 3 + nr) % 5;
            if (q < 4) F.box(m.x(i) + m.achse / 2 + (q % 2 ? 0.22 : -0.22), m.boden(f) + 0.1, 0.06, 0.72, 2.5, 0.12, mix(holz, 0x7a5636, q * 0.15), { skip: 'k', g: [0.9, 1.05] });
          }
          for (let f = 2; f < floors; f += 2) balkon(b, m.x(f % 4 ? 1 : n - 2), m.boden(f), 2.7, 1.35, FASSADE.weiss);
          for (let f = 2; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.12, 0.12, 0.06, FASSADE.kiesel);
        } else if (nr === 2) {
          for (let f = 1; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.3, 0.72, 0.34, FASSADE.weiss);
          leiste(b, 0, w, H - 0.3, 0.5, 0.34, FASSADE.weiss);
          for (const f of [2, 3, 4]) m.frei.add(f + ':' + (n - 1));
          hochschild(b, m, 1, m.boden(2), 7.6, 's:hotel', FASSADE.stahl);
          hotelvordach(b, m, FASSADE.nebel);
        } else {
          for (let f = 1; f < floors; f++) leiste(b, 0, w, m.boden(f) - 0.16, 0.26, 0.16, FASSADE.kiesel);
          F.box(0, H - 3.4, 0.52, 10.6, 2.9, 0.4, PAL.red, { skip: 'k' });
          for (const s of [-1, 1]) for (const q of [0.58, 3.48]) F.box(s * 4.2, H - q, 0.25, 0.24, 0.16, 0.52, EISEN, { skip: 'k' });
          G.sign(0, H - 3.2, 0.74, 10, 's:kaufhaus');
        }
        if (nr !== 2) ladendach(b, m, y1 - 0.45, nr === 0 ? FASSADE.beton : FASSADE.nebel, 0.24, 1.4);
        m.vor = Math.max(m.vor, 1.4);
      },
      dach(b, m) {
        if (nr === 0 || nr === 3) attika(b, m, { hoch: 0.8 });
        else staffel(b, m, { zurueck: 2.2, farbe: nr === 1 ? holz : undefined });
        aufbauten(b, m, [[m.w * 0.24, 4.2, 2, 3.4]]);
        if (nr === 0) {
          // Dachgarten
          for (const [q, z, k] of [[-0.34, -2.4, 1.2], [-0.16, -3, 1], [0.02, -2.2, 0.9]]) busch(b, m.w * q, m.dach + 0.5 * k, z, k, q < -0.3 ? CITY.leaf : CITY.leafDark);
          m.h = Math.max(m.h, m.dach + 2);
        }
      },
    };
  },

  // Lichtspielhaus: gläsernes Foyer unter einem roten Vordach mit Lichterkette, darüber drei Filmplakate zwischen
  // Lichtbändern (sie kündigen die Filme aus dem Wissensarchiv an, schilder.js Gruppe „film“), hochkant die Leuchtschrift
  kino(nr, eck) {
    const n = 6;
    const rot = 0x9c2f35;
    const hell = FASSADE.weiss;
    return {
      floors: 6, gh: 6.2, fh: 3.6, achse: 3.2, n, rahmen: hell, gesims: hell, voll: 0,
      tints: [FASSADE.sand, FASSADE.kalk, FASSADE.nebel, 0xc98f7a], material: true, backstein: false,
      fenster: { w: 2, h: 2.1, brust: 0.75, cross: 1 },
      eingang(b, m) {
        const { F, G } = b;
        G.rect(0, SCHWELLE + 0.05, 0.02, 11.6, 3.9, FENSTER.glas, { g: [1.15, 0.9], licht: true, glas: 1 });
        G.rect(0, SCHWELLE + 3.05, 0.03, 11.6, 0.8, FASSADE.licht, { licht: true });
        for (const x of [-3.6, 0, 3.6]) b.at(0, 0, 0.02, 0, () => b.door(x, 2.2, 2.7, rot, { y: SCHWELLE, glass: true }));
        for (const x of [-5.8, -1.8, 1.8, 5.8]) F.box(x, SCHWELLE, 0.14, 0.42, 4.1, 0.28, hell, { skip: 'kb' });
        for (const [x, key] of [[-7.6, 'p:live'], [7.6, 'p:fest']]) {
          G.box(x, 0.85, 0.05, 1.86, 2.76, 0.1, CITY.ink, { skip: 'k' });
          G.sign(x, 0.94, 0.105, 1.7, key);
        }
        // Vordach, darauf der Name des Kinos
        F.rbox(0, 4.35, 1.15, m.w - 0.8, 0.75, 2.3, 0.4, rot, { bottom: true, seg: 2 });
        if (!b.lod) for (let i = 0; i < 24; i++) G.ball(-m.w / 2 + 1 + ((m.w - 2) * i) / 23, 4.33, 2.1, 0.08, FASSADE.licht, { ws: 5, hs: 3, licht: true });
        F.box(0, 5.1, 1.9, 8.6, 1.6, 0.36, CITY.ink, { skip: 'b' });
        G.sign(0, 5.22, 2.09, 8, 'cinema');
        for (const y of [5.1, 6.6]) G.rect(0, y, 2.095, 8.6, 0.1, 0xffd98a, { licht: true });
        m.vor = Math.max(m.vor, 2.3);
      },
      zier(b, m) {
        const { G } = b;
        for (let f = 1; f <= 3; f++) for (let i = 1; i < 5; i++) m.frei.add(f + ':' + i);
        const y = m.boden(1) + 1.9;
        ['p:live', 'p:floh', 'p:fest'].forEach((key, i) => {
          // (6 cm Luft bis zur Lisene bei 6,4 m: Sie schnitt den Rahmen der äußeren Plakate ab, und die Lichtbänder dort steckten ganz in ihr)
          const x = (i - 1) * 4.22;
          G.box(x, y - 0.12, 0.07, 3.74, 5.7, 0.14, CITY.ink, { skip: 'k' });
          G.sign(x, y, 0.15, 3.5, key);
        });
        for (const [x, z] of [[-6.4, 0.25], [-2.11, 0.03], [2.11, 0.03], [6.4, 0.25]]) G.rect(x, m.boden(1) + 1.2, z, 0.3, 3 * m.fh - 1.8, 0xffd98a, { licht: true });
        lisenen(b, m, [0, 1, 5, 6], m.y1, m.H, 0.5, 0.22);
        leiste(b, 0, m.w, m.boden(4) - 0.3, 0.3, 0.4, hell);
        leiste(b, 0, m.w, m.H - 0.35, 0.35, 0.5, hell);
        // (über den Plakaten: Daneben verdeckte sie das eine Plakat vor dem Fahrer)
        hochschild(b, m, eck < 0 ? -1 : 1, m.boden(4) - 1.9, 9.4, 's:kino', rot, 0.3);
      },
      dach(b, m) {
        attika(b, m, { hoch: 1.1 });
        aufbauten(b, m, [[-m.w * 0.2, 4, 2, 3.2]]);
      },
    };
  },
};

/** Neubauten (KLEID modern, neubau, kino): der Name vor dem @ und die Läden im Erdgeschoss; Hotel und Kino haben eine Halle. */
const NEUBAU = [['office', ['cafe', 'travel']], ['apartment', ['bakery', 'pharmacy']], ['hotel', null], ['deptStore', ['toys', 'electro']]];
const NEU = { modern: NEUBAU, neubau: NEUBAU, kino: [['cinema', null]] };

/**
 * Alle Stadthäuser als Bausteine: Laden@bauweise-gross, als Eckhaus -eckr (seine rechte Seitenwand liegt frei) und -eckl
 * (die linke). Der Name vor dem @ ist der eines Bausteins, den es auch in der Kleinstadt gibt.
 */
const mitHof = new Map();
for (const ort of Object.values(LADENHOEFE)) {
  for (const [lage, name] of Object.entries(ort)) mitHof.set(name, lage);
}
export const STADTHAEUSER = {};
for (const [look, kleid] of Object.entries(KLEID)) {
  const neu = NEU[look];
  (neu ?? NAMEN.map((name, nr) => [name, LAEDEN[nr]])).forEach(([name, laeden], nr) => {
    for (const eck of ECKNAMEN.includes(name) ? [0, 1, -1] : [0]) {
      const p = kleid(nr, eck);
      const key = `${name}@${look}-gross${eck ? (eck > 0 ? '-eckr' : '-eckl') : ''}`;
      const haus = { d: neu ? 15 : 13, laeden, w: p.n * p.achse, ...p, eck };
      STADTHAEUSER[key] = {
        kind: neu ? 'city' : laeden ? 'shop' : 'town',
        tints: p.tints ?? [FASSADE.sand, FASSADE.sandstein, FASSADE.kalk, FASSADE.duene, FASSADE.travertin, FASSADE.creme],
        far: true,
        shop: laeden?.[0],
        region: look,
        make: (b) => stadthaus(b, haus),
      };
      for (const [ende, seitenwand] of [['-platz', 'r'], ['-kai', 'l']]) {
        if (eck && (ende === '-kai' || eck > 0)) continue;
        STADTHAEUSER[key + ende] = { ...STADTHAEUSER[key], statt: key, make: b => stadthaus(b, { ...haus, seitenwand, variante: nr }) };
      }
      if (mitHof.has(key)) {
        STADTHAEUSER[key + '-hof'] = { ...STADTHAEUSER[key], statt: key, make: (b) => stadthaus(b, { ...haus, hof: mitHof.get(key) }) };
      }
      if (!eck && SCHWELLE + p.gh + (p.floors - 2) * p.fh >= 18) {
        STADTHAEUSER[key + '-stufe'] = { ...STADTHAEUSER[key], statt: key, make: (b) => stadthaus(b, { ...haus, stufe: true }) };
      }
    }
  });
}

// Bludenz, die Rathausgasse hinter dem Nepomukbrunnen: das helle Laubenhaus an der Ecke, das rote Alte Rathaus und das weiße
// Giebelhaus dahinter.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. x = 0 ist die linke Ecke des Laubenhauses, z = 0 seine Vorderwand.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { outward } from './wahrzeichen-formen.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const { PI, sin, cos } = Math;
const S = 0.95;
const FARBE = {
  gelb: mix(PUTZ.land[1], PUTZ.hell[0], 0.62), rot: mix(HOLZ.falun, LACK.geranie, 0.35), weiss: mix(PUTZ.hell[0], FASSADE.weiss, 0.6), kehle: mix(PUTZ.hell[0], FASSADE.creme, 0.4), rahmen: mix(FASSADE.weiss, FASSADE.nebel, 0.4),
  pfeiler: mix(FASSADE.kalk, FASSADE.kiesel, 0.5), stein: mix(STEIN.granit, STEIN.schiefer, 0.5), nische: mix(STEIN.schiefer, P.ink, 0.35), dach: mix(DECKE.dunkelrot, DECKE.anthrazit, 0.5), dachdunkel: mix(DECKE.braun, DECKE.anthrazit, 0.6),
  dachbraun: mix(DECKE.holzschindel, DECKE.braun, 0.3), gaube: mix(DECKE.dunkelrot, HOLZ.schwarz, 0.25), rinne: mix(HOLZ.schwarz, P.ink, 0.3), fluegel: mix(HOLZ.dunkel, HOLZ.schwarz, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.55), laden: mix(P.glassDark, FASSADE.anthrazit, 0.3),
  decke: mix(PUTZ.hell[3], FASSADE.kalk, 0.4), innen: mix(PUTZ.land[1], HOLZ.dunkel, 0.35), efeu: mix(LACK.tanne, P.grass[2], 0.3), efeuhell: mix(LACK.tanne, P.grass[2], 0.6), korb: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.5),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const TIEFE = 3; // so tief sind die Lauben

/** Ein Haus der Gasse. b, t: Breite und Tiefe, traufe, first, giebel: zeigt der Giebel nach vorn? */
const GELB = { b: 20.2, t: 16.6, traufe: 11.4, first: 18.6 };
const ROT = { b: 16.8, t: 14.6, traufe: 10.5, first: 16.2 };
const WEISS = { b: 10.4, t: 12.4, traufe: 10.4, first: 15.8 };

// ==== Einzelteile ==========================================================================================================================
/** Fenster mit gemaltem weißen Rahmen: oben zwei Schnörkel (zier), unten der Blumenkorb (korb). x Mitte, y Unterkante. */
function fenster(b, x, y, w, h, o = {}) {
  const { F, G, lod } = b;
  const { rahmen, fluegel, glas, korb } = FARBE;
  const r = o.rand ?? 0.17;
  F.box(x, y - r, 0.015, w + 2 * r, h + 2 * r, 0.05, rahmen, VORN);
  if (o.zier) F.extrude(flachbogen(x, w + 0.52, y + h + r, 0.3, 0.26, lod ? 4 : 8), 0, 0.045, rahmen, { caps: 'f', bottom: true });
  F.rect(x, y, 0.05, w, h, fluegel);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.06, 0.06, w * 0.41, h - 0.12, glas, { licht });
  if (!lod) for (const t of o.quer ?? [0.34, 0.67]) F.rect(x, y + h * t - 0.02, 0.068, w - 0.04, 0.045, fluegel);
  if (o.zier) F.box(x, y - r - 0.12, 0.1, w + 0.5, 0.12, 0.2, rahmen, VORN);
  if (o.korb) F.box(x, y - 0.6, 0.2, w + 0.55, 0.26, 0.38, korb, VORN);
}
/** Die Wand mit ihren Bögen, dahinter der Gang mit den Schaufenstern. boegen: [Mitte, Breite, Höhe], breite Bögen sind oben flacher. */
function laube(b, h, farbe, boegen, umriss) {
  const { F, G, lod } = b;
  const n = lod ? 7 : 14;
  const form = ([x, w, hoch], d = 0) => {
    const kaempfer = hoch - Math.min(w / 2, hoch - 1.2);
    return [[x - w / 2 - d, 0], [x + w / 2 + d, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [x + cos(a) * (w / 2 + d), kaempfer + sin(a) * (hoch - kaempfer + d)]; })];
  };
  F.extrude(umriss, -0.55, 0, farbe, { caps: 'fb', holes: boegen.map(q => form(q)) });
  for (const q of boegen) F.extrude(form(q, 0.16), 0, 0.03, FARBE.rahmen, { caps: 'f', holes: [form(q)] });
  // Der Gang: Decke, Rückwand und in jedem Bogen ein Schaufenster
  const [l, r] = [0.3, h.b - 0.3];
  F.box((l + r) / 2, 4.02, -(TIEFE + 0.5) / 2, r - l, 0.1, TIEFE - 0.5, FARBE.decke, { skip: 'tkf', bottom: true });
  for (const [x, a] of [[l, PI / 2], [r, -PI / 2]]) b.at(x, 0, -(TIEFE + 0.5) / 2, a, () => F.rect(0, 0, 0, TIEFE - 0.4, 4.05, FARBE.innen));
  b.at(0, 0, -TIEFE, 0, () => {
    F.rect((l + r) / 2, 0, 0, r - l, 4.02, FARBE.innen);
    for (const [x, w] of boegen) { F.rect(x, 0.1, 0.02, w * 0.86, 2.75, FARBE.fluegel); for (const s of lod ? [0] : [-1, 1]) G.rect(x + s * w * 0.205, 0.35, 0.035, lod ? w * 0.78 : w * 0.37, 2.4, FARBE.laden, { licht: b.brennt(x, s) }); }
  });
}
/** So hoch reicht die Wand eines Hauses mit dem First längs zur Gasse: wie ihre Seitenwände bis knapp unter das Dach, sonst sieht man über sie hinein. */
const wandhoch = (h, ueber) => h.traufe + (ueber * (h.first - h.traufe)) / (h.t / 2 + ueber) - 0.12;
/** Dach mit dem First längs zur Gasse. Die Seitenwände reichen bis knapp unter das Dach. */
function laengsdach(b, h, farbe, dach, ueber = 0.75) {
  const { F, lod } = b;
  const k = (h.first - h.traufe) / (h.t / 2 + ueber);
  const y = z => h.traufe + (ueber - z) * k;
  const zm = -h.t / 2;
  const [l, r] = [-0.32, h.b + 0.32];
  for (const [x, a] of [[0, -PI / 2], [h.b, PI / 2]]) b.at(x, 0, zm, a, () => {
    const q = h.t / 2;
    F.extrude([[-q, 0], [q, 0], [q, y(0) - 0.12], [0, h.first - 0.12], [-q, y(0) - 0.12]], -0.02, 0, farbe, FLACH);
  });
  b.at(h.b / 2, 0, -h.t, PI, () => F.rect(0, 0, 0, h.b, h.traufe, farbe));
  b.dach(() => {
    F.quad([l, y(ueber), ueber], [r, y(ueber), ueber], [r, h.first, zm], [l, h.first, zm], dach);
    F.quad([r, y(ueber), -h.t - ueber], [l, y(ueber), -h.t - ueber], [l, h.first, zm], [r, h.first, zm], dach);
  });
  // Unterseite am Giebel und hinten, Ortgang, Hohlkehle unter der Traufe und Rinne
  for (const [x0, x1] of [[l, 0.02], [h.b - 0.02, r]]) for (const [z0, z1] of [[ueber, zm], [-h.t - ueber, zm]]) F.poly([[x0, h.traufe - 0.06, z0], [x1, h.traufe - 0.06, z0], [x1, h.first - 0.06, z1], [x0, h.first - 0.06, z1]], FARBE.kehle, { beide: true });
  F.quad([l, h.traufe - 0.06, -h.t - ueber], [r, h.traufe - 0.06, -h.t - ueber], [r, h.traufe - 0.06 + ueber * k, -h.t], [l, h.traufe - 0.06 + ueber * k, -h.t], FARBE.kehle, { beide: true });
  for (const x of [l, r]) for (const [z0, z1] of [[ueber, zm], [-h.t - ueber, zm]]) F.poly([[x, h.traufe - 0.3, z0], [x, h.traufe + 0.02, z0], [x, h.first + 0.02, z1], [x, h.first - 0.3, z1]], FARBE.rinne, { beide: true });
  const kehle = [[0, -1.15], [0.12, -0.75], [0.4, -0.42], [ueber - 0.04, -0.2]];
  for (let i = 0; i + 1 < kehle.length; i++) { const [[p, q], [u, v]] = [kehle[i], kehle[i + 1]]; F.quad([l, h.traufe + q, p], [r, h.traufe + q, p], [r, h.traufe + v, u], [l, h.traufe + v, u], FARBE.kehle, { beide: true }); }
  F.box(h.b / 2, h.traufe - 0.22, ueber + 0.02, r - l, 0.2, 0.2, FARBE.rinne, { bottom: true });
  if (!lod) for (const t of [0.24, 0.5]) F.box(h.b / 2, y(ueber - t * 9) + 0.03, ueber - t * 9, r - l - 0.8, 0.07, 0.08, FARBE.rinne, { skip: 'b' });
  return y;
}

// ==== Das Laubenhaus =======================================================================================================================
function laubenhaus(b) {
  const { F, lod } = b;
  const { gelb, gaube, rinne, stein, nische, efeu, efeuhell, dachdunkel } = FARBE;
  const h = GELB;
  laube(b, h, gelb, [[3.6, 4, 3.55], [8.6, 3.7, 3.5], [13.65, 3.4, 3.45]], [[0, 0], [h.b, 0], [h.b, wandhoch(h, 0.75)], [0, wandhoch(h, 0.75)]]);
  const y = laengsdach(b, h, gelb, FARBE.dach);
  for (const x of [2.3, 5.3, 8.4, 11.3, 14.3, 17.7]) { fenster(b, x, 5.75, 1.25, 1.85, { zier: true, korb: x < 17 }); fenster(b, x, 9, 1.25, 1.35, { zier: true, korb: x !== 11.3, quer: [0.33, 0.66] }); }
  // Drei verschindelte Gauben mit flachem Dach
  for (const x of [6.1, 11.1, 15.9]) {
    const [z, w] = [-1.75, 2.1];
    const fuss = y(z) - 0.1;
    F.box(x, fuss, z - 1, w, 1.55, 2, gaube, { skip: 'kbt' });
    b.at(0, 0, z, 0, () => fenster(b, x, fuss + 0.42, 1.25, 0.95, { rand: 0.06, quer: [0.33, 0.66] }));
    b.dach(() => F.poly([[x - w / 2 - 0.25, fuss + 1.52, z + 0.4], [x + w / 2 + 0.25, fuss + 1.52, z + 0.4], [x + w / 2 + 0.25, fuss + 2.05, z - 2], [x - w / 2 - 0.25, fuss + 2.05, z - 2]], dachdunkel));
    F.box(x, fuss + 1.4, z + 0.36, w + 0.5, 0.13, 0.1, rinne, { bottom: true });
    if (!lod) for (const s of [-1, 1]) F.poly([[x + s * (w / 2 + 0.24), fuss + 1.4, z + 0.4], [x + s * (w / 2 + 0.24), fuss + 1.53, z + 0.4], [x + s * (w / 2 + 0.24), fuss + 2.05, z - 2], [x + s * (w / 2 + 0.24), fuss + 1.93, z - 2]], rinne, { beide: true });
  }
  // Schornstein
  F.box(13.4, h.first - 1.6, -h.t / 2 - 1.1, 0.9, 2.6, 0.7, FARBE.pfeiler, { skip: 'b' });
  b.dach(() => F.box(13.4, h.first + 1, -h.t / 2 - 1.1, 1.1, 0.14, 0.9, rinne, { bottom: true }));
  // Das steinerne Portal mit gesprengtem Giebel und Wappen
  b.at(17.95, 0, 0, 0, () => {
    const n = lod ? 6 : 12;
    F.box(0, 0, 0.06, 2.95, 3.55, 0.12, stein, { skip: 'k' });
    F.extrude(arch(0, 1.55, 0, 2.75, n), 0.125, 0.135, nische, FLACH);
    F.extrude(arch(0, 2.1, 0, 3.02, n), 0.12, 0.26, stein, { caps: 'f', holes: [arch(0, 1.55, 0, 2.75, n)] });
    for (const s of [-1, 1]) { F.box(s * 1.28, 0, 0.2, 0.42, 3.4, 0.2, stein, { skip: 'k' }); F.box(s * 1.28, 0, 0.26, 0.56, 0.5, 0.3, stein, { skip: 'k' }); }
    F.box(0, 3.4, 0.24, 3.2, 0.32, 0.36, stein, VORN);
    F.box(0, 3.95, 0.3, 3.4, 0.16, 0.5, stein, VORN); F.box(0, 3.7, 0.2, 3, 0.26, 0.3, stein, VORN);
    for (const s of [-1, 1]) F.extrude(outward([[s * 1.68, 4.1], [s * 0.62, 4.1], [s * 0.62, 4.98], [s * 0.95, 4.86], [s * 1.32, 4.52]]), 0.05, 0.44, stein, { caps: 'f' });
    F.box(0, 4.1, 0.16, 1.06, 1.3, 0.24, stein, { skip: 'kb' });
    F.extrude(flachbogen(0, 1.34, 5.38, 0.42, 0.4, lod ? 5 : 9), 0.05, 0.42, stein, { caps: 'f', bottom: true });
    if (!lod) F.extrude(arch(0, 0.62, 4.3, 0.9, 8), 0.285, 0.31, FARBE.pfeiler, { caps: 'f' });
  });
  // Der Efeu an der Hausecke
  const ranke = (z, farbe, pts) => F.extrude(outward(pts), z, z + 0.16, farbe, { caps: 'f' });
  ranke(0.06, efeu, [[19.3, 0.1], [20.5, 0], [20.75, 2.2], [21.3, 3.4], [20.9, 4.9], [21.1, 6.3], [20.55, 7.8], [19.75, 8.3], [19.1, 7.5], [18.75, 6.2], [18.95, 5.2], [19.4, 4.2], [19.25, 2.4]]);
  ranke(0.2, efeuhell, [[19.65, 0.4], [20.25, 0.3], [20.4, 2.4], [20.85, 3.6], [20.45, 5], [20.6, 6.2], [20.1, 7.4], [19.6, 7.2], [19.3, 6.3], [19.7, 4.6], [19.65, 2.6]]);
  if (!lod) for (const [x, v, r] of [[20.2, 1.2, 0.4], [20, 2.9, 0.46], [20.6, 3.9, 0.42], [20, 5.1, 0.5], [19.6, 6.4, 0.46], [20.3, 6.9, 0.42], [19.9, 7.7, 0.36]]) F.ball(x, v, 0.26, r, v % 2 < 1 ? efeu : efeuhell, { ws: 7, hs: 5, sz: 0.5 });
  // Die linke Giebelseite: drei Bögen, darüber zwei Reihen Fenster und die im Giebel
  b.at(0, 0, -h.t / 2, -PI / 2, () => {
    for (const x of [4.9, 0.6, -3.7]) { F.extrude(arch(x, 2.9, 0, 3.4, lod ? 6 : 12), 0, 0.03, FARBE.rahmen, FLACH); F.extrude(arch(x, 2.6, 0, 3.25, lod ? 6 : 12), 0.03, 0.045, nische, FLACH); }
    for (const x of [5.6, 2, -1.6, -5.2]) { fenster(b, x, 5.75, 1.15, 1.85, { korb: true }); fenster(b, x, 9, 1.1, 1.35, { korb: true }); }
    for (const x of [2.4, -2.4]) fenster(b, x, 12.4, 1, 1.2, {});
    F.extrude(arch(0, 1.1, 12.3, 2, lod ? 5 : 9), 0, 0.03, FARBE.fluegel, FLACH);
  });
}

// ==== Das Alte Rathaus =====================================================================================================================
function rathaus(b) {
  const { F } = b;
  const { rot, pfeiler } = FARBE;
  const h = ROT;
  const boegen = [2.5, 6.4, 10.3, 14.2].map(x => [x, 2.75, 3.15]);
  laube(b, h, rot, boegen, [[0, 0], [h.b, 0], [h.b, wandhoch(h, 0.9)], [0, wandhoch(h, 0.9)]]);
  // Die Pfeiler zwischen den Bögen sind unten hell
  for (const [l, r] of [[0, 1.13], [3.87, 5.03], [7.77, 8.93], [11.67, 12.83], [15.57, 16.8]]) F.box((l + r) / 2, 0, 0.03, r - l - 0.34, 1.9, 0.08, pfeiler, { skip: 'k' });
  laengsdach(b, h, rot, FARBE.dachdunkel, 0.9);
  for (const x of [2.1, 5.2, 8.4, 11.6, 14.7]) { fenster(b, x, 4.75, 1.45, 1.65, { rand: 0.13, quer: [0.5] }); fenster(b, x, 7.65, 1.45, 1.6, { rand: 0.13, quer: [0.5] }); }
}

// ==== Das weiße Giebelhaus =================================================================================================================
function giebelhaus(b) {
  const { F, lod } = b;
  const { weiss, dachbraun, rinne } = FARBE;
  const h = WEISS;
  const m = h.b / 2;
  const k = (h.first - h.traufe) / m;
  laube(b, h, weiss, [[2, 2.3, 2.75], [5.2, 2.3, 2.75], [8.4, 2.3, 2.75]], [[0, 0], [h.b, 0], [h.b, h.traufe - 0.1], [m, h.first - 0.1], [0, h.traufe - 0.1]]);
  for (const x of [0, h.b]) b.at(x, 0, -h.t / 2, x ? PI / 2 : -PI / 2, () => F.rect(0, 0, 0, h.t, h.traufe - 0.05, weiss));
  b.at(m, 0, -h.t, PI, () => F.extrude([[-m, 0], [m, 0], [m, h.traufe - 0.1], [0, h.first - 0.1], [-m, h.traufe - 0.1]], -0.02, 0, weiss, FLACH));
  for (const s of [-1, 1]) {
    const [xa, ya] = [m + s * (m + 0.5), h.traufe - 0.5 * k];
    b.dach(() => { const q = [[xa, ya, 0.45], [xa, ya, -h.t - 0.3], [m, h.first, -h.t - 0.3], [m, h.first, 0.45]]; F.poly(s > 0 ? q : q.reverse(), dachbraun); });
    { const [xi, yi] = [m + s * (m - 0.02), h.traufe - 0.06]; F.poly([[xa, ya - 0.06, 0.45], [xi, yi, 0.45], [xi, yi, -h.t - 0.3], [xa, ya - 0.06, -h.t - 0.3]], FARBE.kehle, { beide: true }); }
    for (const [z0, z1] of [[0.45, -0.02], [-h.t + 0.02, -h.t - 0.3]]) F.poly([[xa, ya - 0.06, z0], [m, h.first - 0.06, z0], [m, h.first - 0.06, z1], [xa, ya - 0.06, z1]], FARBE.kehle, { beide: true });
    F.poly([[xa, ya - 0.26, 0.46], [xa, ya + 0.02, 0.46], [m, h.first + 0.02, 0.46], [m, h.first - 0.26, 0.46]], rinne, { beide: true });
    F.box(xa, ya - 0.2, -h.t / 2, 0.18, 0.18, h.t + 0.6, rinne, { bottom: true });
  }
  for (const x of [1.6, 4, 6.4, 8.8]) for (const [y, w, hoch] of [[4.1, 1, 1.25], [6.65, 1, 1.25], [9.15, 0.95, 1.15]]) fenster(b, x, y, w, hoch, { rand: 0.08, quer: [0.5], korb: y < 5 });
  fenster(b, m, 12, 1.1, 1.15, { rand: 0.08, quer: [0.5] });
  // Die rechte Seite, an der man vorbeifährt: dieselben Fenster
  b.at(h.b, 0, -h.t / 2, PI / 2, () => { for (const x of [-4.2, -1.4, 1.4, 4.2]) for (const y of lod ? [4.1, 6.65] : [1.3, 4.1, 6.65]) fenster(b, x, y, 1, 1.25, { rand: 0.08, quer: [0.5] }); });
}

const [WR, WW] = [0.09, 0.17]; // so weit dreht die Gasse nach hinten weg
export const rathausgasseBludenz = davorFrei(bauwerk(45, 16, 18.8, b => {
  platzpflaster(b.F, -22, 22, 0.1, -TIEFE * S - 1.4);
  b.xf([-23.55 * S, 0, -0.45], [0, 0, 0], S, () => { // (so weit zurück, dass das Portal keine Marktbude berührt: weihnachtsmarkt-test)
    laubenhaus(b);
    b.at(GELB.b, 0, -0.05, WR, () => {
      rathaus(b);
      b.at(ROT.b, 0, -0.06, WW - WR, () => giebelhaus(b));
    });
  });
}));

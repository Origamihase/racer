// Vohenstrauß, Schloss Friedrichsburg von Norden: der weiße Kastenbau mit dem steilen Ziegeldach und den Wellengiebeln, an jeder Ecke
// ein runder Turm mit Spitzhelm, in der Mitte der höhere Eingangsturm.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. z = 0 ist die Vorderwand, +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { outward } from './wahrzeichen-formen.js';

const { PI, sin, cos, hypot } = Math;
const FARBE = {
  weiss: mix(FASSADE.weiss, PUTZ.hell[0], 0.15), granit: mix(FASSADE.stahl, STEIN.granit, 0.45), sockel: mix(FASSADE.sandstein, FASSADE.kiesel, 0.55), dach: mix(DECKE.dunkelrot, DECKE.hellrot, 0.4), helm: mix(DECKE.dunkelrot, DECKE.hellrot, 0.6),
  blech: mix(FASSADE.zink, FASSADE.nebel, 0.4), traufe: mix(FASSADE.stahl, P.ink, 0.35), fluegel: mix(HOLZ.dunkel, DECKE.dunkelrot, 0.25), glas: mix(P.glassDark, FASSADE.anthrazit, 0.5), tief: mix(P.ink, FASSADE.anthrazit, 0.4),
  sandstein: mix(FASSADE.sandstein, PUTZ.ocker[1], 0.45), figur: mix(FASSADE.sandstein, STEIN.granit, 0.4), tuer: mix(FASSADE.stahl, FASSADE.anthrazit, 0.4), holz: mix(HOLZ.dunkel, DECKE.dunkelrot, 0.4),
};
const S = 0.9;
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Maße -------------------------------------------------------------------------------------------------------------------------------
const [HALB, TIEF, TRAUFE, FIRST] = [20.42, 15.4, 12, 23.5]; // halbe Länge, Tiefe (in echt 18,57 m), Höhen
const [R, VOR] = [3.35, 0.9]; // Halbmesser der Türme, so weit steht ihre Mitte vor der Ecke
const WAND = 2.9 - R - VOR - 0.55; // damit der Eingangsturm vorn auf den Platz passt
const REIHEN = [1.5, 5.75, 9.15]; // Unterkanten der Fenster in den drei Geschossen

// ---- Fenster und Türen ------------------------------------------------------------------------------------------------------------------
/** Fenster im grauen Steinrahmen, y ist die Unterkante des Rahmens. tiefer: so weit greift der Rahmen in eine runde Wand. */
function fenster(b, x, y, w = 1.6, h = 2, tiefer = 0) {
  const { F, G, lod } = b;
  F.box(x, y, 0.03 - tiefer / 2, w, h, 0.06 + tiefer, FARBE.granit, VORN);
  const [u, v] = [w - 0.5, h - 0.5];
  F.rect(x, y + 0.25, 0.075, u, v, FARBE.fluegel);
  if (lod) { G.rect(x, y + 0.3, 0.095, u - 0.1, v - 0.1, FARBE.glas, { licht: b.brennt(x, y) }); return; }
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) for (const [q, k] of [[0.05, 0.52], [0.62, 0.32]]) G.rect(x + s * u * 0.235, y + 0.25 + v * q, 0.09, u * 0.39, v * k, FARBE.glas, { licht });
}
/** Schlichte Tür mit Oberlicht im grauen Rahmen. */
function tuer(b, x, farbe) {
  const { F } = b;
  F.box(x, 0, 0.04, 1.75, 3.5, 0.08, FARBE.granit, { skip: 'k' });
  F.rect(x, 0.02, 0.095, 1.15, 2.35, farbe);
  F.rect(x, 2.5, 0.095, 1.15, 0.7, FARBE.tief);
}
/** Portal aus gelbem Sandstein mit rundem Giebel und Kugel. hoch: Maßstab der Höhe. */
function portal(b, hoch) {
  const { F, lod } = b;
  const { sandstein } = FARBE;
  const n = lod ? 6 : 10;
  F.box(0, 0, 0.1, 2.3, 3.1 * hoch, 0.7, sandstein, { skip: 'k' });
  F.extrude(arch(0, 1.25, 0, 2.6 * hoch, n), 0.455, 0.465, FARBE.tuer, FLACH);
  for (const s of [-1, 1]) F.box(s * 0.92, 0, 0.5, 0.36, 2.75 * hoch, 0.16, sandstein, { skip: 'k' });
  F.box(0, 2.75 * hoch, 0.3, 2.6, 0.38, 0.62, sandstein, VORN);
  F.extrude(outward([[-1.05, 3.1 * hoch], [1.05, 3.1 * hoch], ...Array.from({ length: n - 1 }, (_, i) => { const a = (i + 1) / n * PI; return [cos(a) * 1.05, 3.1 * hoch + sin(a) * 0.75]; })]), 0.02, 0.5, sandstein, { caps: 'fb' });
  F.ball(0, 3.1 * hoch + 0.95, 0.26, 0.2, sandstein, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
}

// ---- Türme ------------------------------------------------------------------------------------------------------------------------------
/** Runder Turm um (x, z): Sockel, Gurtgesimse, Traufring, Spitzhelm. fenster: [Winkel, Unterkante, Breite, Höhe]. */
function rundturm(b, x, z, o) {
  const { F, lod } = b;
  const seg = lod ? 12 : 26;
  const { weiss, granit, traufe, blech } = FARBE;
  F.lathe(x, 0, z, [[R + 0.1, 0], [R + 0.1, 0.75], [R, 0.85]], FARBE.sockel, { seg });
  F.lathe(x, 0, z, [[R, 0.8], [R, o.traufe]], weiss, { seg });
  for (const y of o.gurte) F.lathe(x, y, z, [[R - 0.02, 0], [R + 0.15, 0.06], [R + 0.15, 0.26], [R - 0.02, 0.34]], granit, { seg });
  F.lathe(x, o.traufe, z, [[R - 0.02, -0.5], [R + 0.22, -0.32], [R + 0.5, -0.12], [R + 0.5, 0.02]], traufe, { seg });
  const spitze = o.traufe + o.helm;
  b.dach(() => {
    F.lathe(x, 0, z, [[R + 0.54, o.traufe], [R - 0.1, o.traufe + 0.85], [0.3, spitze - 0.5]], FARBE.helm, { seg });
    F.lathe(x, 0, z, [[0.36, spitze - 0.56], [0.03, spitze + 0.12]], blech, { seg: lod ? 6 : 10 });
  });
  F.rod([x, spitze, z], [x, spitze + 1.25, z], 0.035, traufe, { seg: 4 });
  if (!lod) F.ball(x, spitze + 0.6, z, 0.12, traufe, { ws: 6, hs: 5 });
  for (const [a, y, w, h] of o.fenster) b.at(x + sin(a) * R, 0, z + cos(a) * R, a, () => fenster(b, 0, y, w, h, 0.22));
}

// ---- Giebel -----------------------------------------------------------------------------------------------------------------------------
/** Halbe Breite und Höhe an jedem Absatz: an der Traufe, viermal im Giebel, an der Spitze. */
const ABSATZ = [[TIEF / 2 + 0.02, TRAUFE], [6.1, 14.7], [4.4, 17.3], [3, 19.7], [1.6, 21.8], [0.65, FIRST + 0.35]];
/** Umriss einer Giebelhälfte von der Traufe zur Spitze: fünf Wellen, jede steigt erst gerade und legt sich dann nach innen. */
function welle(n) {
  const pts = [];
  for (let i = 0; i + 1 < ABSATZ.length; i++) {
    const [[u, v], [u1, v1]] = [ABSATZ[i], ABSATZ[i + 1]];
    pts.push([u, v]);
    for (let j = 1; j <= n; j++) { const a = j / n * PI / 2; pts.push([u - (u - u1) * 0.72 * (1 - cos(a)), v + (v1 - v) * (0.35 + 0.45 * sin(a))]); }
    pts.push([u1, v + (v1 - v) * 0.86]);
  }
  return [...pts, ABSATZ[5], [0.35, FIRST + 0.8], [0, FIRST + 0.92]];
}
function wellengiebel(b, seite) {
  const { F, lod } = b;
  const { weiss, granit, blech } = FARBE;
  const halb = welle(lod ? 2 : 4);
  const links = halb.slice(0, -1).map(([u, v]) => [-u, v]).reverse();
  F.extrude(outward([[-halb[0][0], 0], [halb[0][0], 0], ...halb, ...links]), -0.6, 0, weiss, { caps: 'fb' });
  // Die Abdeckung aus Blech folgt der Welle
  const kante = [...halb, ...links];
  b.dach(() => {
    for (let i = 0; i + 1 < kante.length; i++) {
      const [[p, q], [u, v]] = [kante[i], kante[i + 1]];
      const l = hypot(u - p, v - q);
      const [nx, ny] = [(v - q) / l * 0.14, (p - u) / l * 0.14];
      F.extrude(outward([[p - nx, q - ny], [u - nx, v - ny], [u + nx, v + ny], [p + nx, q + ny]]), -0.72, 0.14, blech, { caps: 'fb', bottom: true });
    }
  });
  // Graue Bänder: das Gesims in Höhe der Traufe, an jeder Welle ein Absatz mit einem stehenden Band
  const band = (x, y, w, h) => F.box(x, y, 0.03, w, h, 0.09, granit, VORN);
  band(0, TRAUFE - 0.15, TIEF - 0.3, 0.3);
  for (let i = 1; i < 5; i++) {
    const [[u, v], [u1, v1]] = [ABSATZ[i], ABSATZ[i + 1]];
    for (const s of [-1, 1]) { band(s * (u1 - 0.13), v + 0.14, 0.26, v1 - v - (i < 4 ? 0.28 : 0.5)); if (i < 4) band(s * (u + u1 - 0.26) / 2, v - 0.14, u - u1 + 0.2, 0.28); }
  }
  band(0, ABSATZ[4][1] - 0.14, 3.1, 0.28);
  // Fenster: im Giebel vier, vier, zwei und eins, darunter drei Reihen. seite 1: der Westgiebel, den man auf den Fotos sieht
  for (const x of [-4.4, -1.45, 1.45, 4.4]) fenster(b, x, 12.6, 1.45, 1.8);
  for (const x of [-3.25, -1.1, 1.1, 3.25]) fenster(b, x, 15.2, 1.15, 1.5);
  for (const x of [-1.3, 1.3]) fenster(b, x, 17.75, 1.1, 1.45);
  fenster(b, 0, 20.1, 1, 1.3);
  for (const y of REIHEN) for (const x of [-1.8, 1.6, 4.6]) fenster(b, x * seite, y, 1.5, 1.95);
}

// ---- Das Schloss ------------------------------------------------------------------------------------------------------------------------
export const friedrichsburg = bauwerk(45, 18.6, 22.9, b => {
  const { F: boden } = b;
  platzpflaster(boden, -22.5, 22.5, 2.68, -4);
  b.xf([0, 0, 0], [0, 0, 0], S, () => b.at(0, 0, WAND, 0, () => {
    const { F, G, lod } = b;
    const { weiss, granit, dach, traufe, sockel, tief } = FARBE;
    // Vorderwand mit Sockel, Rückwand
    F.rect(0, 0, 0, HALB * 2 - 0.8, TRAUFE - 0.05, weiss);
    for (const s of [-1, 1]) for (const [von, bis] of [[2.8, 15.33], [17.07, 17.6]]) F.box((s * (von + bis)) / 2, 0, 0.05, bis - von, 0.8, 0.1, sockel, { skip: 'kb' }); // (offen vor den Türen)
    b.at(0, 0, -TIEF, PI, () => F.rect(0, 0, 0, HALB * 2 - 0.8, TRAUFE - 0.05, weiss));
    // Dach zwischen den Giebeln, Traufgesims
    const UEBER = 0.35;
    const k = (FIRST - TRAUFE) / (TIEF / 2 + UEBER);
    const y = z => TRAUFE + (UEBER - z) * k;
    const l = HALB - 0.58;
    b.dach(() => {
      F.quad([-l, TRAUFE, UEBER], [l, TRAUFE, UEBER], [l, FIRST, -TIEF / 2], [-l, FIRST, -TIEF / 2], dach);
      F.quad([l, TRAUFE, -TIEF - UEBER], [-l, TRAUFE, -TIEF - UEBER], [-l, FIRST, -TIEF / 2], [l, FIRST, -TIEF / 2], dach);
    });
    for (const z of [0.16, -TIEF - 0.16]) F.box(0, TRAUFE - 0.36, z, l * 2, 0.35, 0.34, traufe, { bottom: true });
    // Schleppgauben: drei Reihen schmaler Luken
    for (const [i, z] of [[0, -1.6], [1, -3.6], [2, -5.5]]) for (const x of [4.3, 9.9 - i * 0.3, 15.8 - i * 0.6]) for (const s of [-1, 1]) {
      const [m, w, h, d] = [s * x, 1.5, 0.62, 1.5];
      const [u, o] = [y(z), y(z) + h];
      const hinten = y(z - d);
      F.rect(m, u - 0.05, z, w - 0.1, h, tief);
      if (!lod) for (const q of [-1, 1]) F.tri([m + q * (w / 2 - 0.05), u, z], [m + q * (w / 2 - 0.05), hinten, z - d], [m + q * (w / 2 - 0.05), o, z], dach, { beide: true });
      b.dach(() => F.quad([m - w / 2, o, z + 0.14], [m + w / 2, o, z + 0.14], [m + w / 2 + 0.25, hinten + 0.02, z - d], [m - w / 2 - 0.25, hinten + 0.02, z - d], dach, { beide: true }));
    }
    // Zwei weiße Schornsteine am First
    for (const x of [-4.1, 5.2]) {
      F.box(x, FIRST - 1.6, -TIEF / 2 - 0.6, 1.25, 2.9, 1, weiss, { skip: 'b' });
      b.dach(() => F.box(x, FIRST + 1.3, -TIEF / 2 - 0.6, 1.5, 0.2, 1.25, weiss, { bottom: true }));
      if (!lod) G.rect(x, FIRST + 0.55, -TIEF / 2 - 0.09, 0.5, 0.4, tief);
    }
    // Fenster der Vorderseite nach dem Panorama: links und rechts des Eingangsturms verschieden
    for (const [r, xs] of [[2, [-15.3, -10.7, -4.8, 4.8, 8.8, 11.8, 15.6]], [1, [-15.6, -11.5, -8.2, -4.9, 4.9, 9, 12.2, 15.9]], [0, [-11.6, -4.9, 5, 9.4, 12.8]]]) for (const x of xs) fenster(b, x, REIHEN[r]);
    tuer(b, -16.2, FARBE.holz); tuer(b, 16.2, FARBE.tuer);
    // Kellerfenster unter Bögen
    for (const x of [-9.2, 9.6]) {
      F.extrude(arch(x, 2.5, 0, 1.3, lod ? 5 : 10), 0.1, 0.13, granit, { caps: 'f' });
      F.extrude(arch(x, 1.8, 0, 1, lod ? 5 : 10), 0.13, 0.145, tief, FLACH);
    }
    if (!lod) for (const s of [-1, 1]) F.rod([s * 17.45, 0, 0.12], [s * 17.45, TRAUFE - 0.3, 0.12], 0.07, traufe, { seg: 5 });
    // Giebel nach Osten und Westen
    for (const s of [-1, 1]) b.at(s * HALB, 0, -TIEF / 2, s * PI / 2, () => wellengiebel(b, s));
    // Vier Ecktürme, vorn mit Sandsteinportal
    const ecke = { traufe: 14.6, helm: 6, gurte: [5, 8.4, 11.7] };
    const reihe = a => [[a, 2.6, 1.4, 1.5], [a, 6, 1.45, 1.6], [a, 9.4, 1.4, 1.6], [a, 12.45, 1.25, 1.4]];
    for (const s of [-1, 1]) {
      const x = s * (HALB + 0.55);
      rundturm(b, x, VOR, { ...ecke, fenster: [...reihe(s * -0.1), ...reihe(s * 1.35).slice(1)] });
      rundturm(b, x, -TIEF - VOR, { ...ecke, fenster: reihe(s * 1.45) });
      const a = s * -0.72;
      b.at(x + sin(a) * (R - 0.2), 0, VOR + cos(a) * (R - 0.2), a, () => portal(b, 1));
    }
    // Der Eingangsturm in der Mitte ist ein Geschoss höher, sein Portal schaut nach Osten
    rundturm(b, 0, VOR, { traufe: 17.7, helm: 6.4, gurte: [5, 8.3, 11.5, 14.7], fenster: [[-0.12, 15.5, 1.3, 1.45], [-0.08, 12.4, 1.35, 1.6], [-0.65, 9.1, 1.4, 1.75], [0.95, 9.6, 1.4, 1.75], [1.0, 2.2, 1.4, 1.75]] });
    b.at(-sin(1.2) * (R - 0.2), 0, VOR + cos(1.2) * (R - 0.2), -1.2, () => {
      portal(b, 1.3);
      F.lathe(0, 4.95, 0.26, [[0.3, 0], [0.24, 0.7], [0.3, 1.1], [0.12, 1.35]], FARBE.figur, { seg: lod ? 5 : 8, bottom: true });
      F.ball(0, 6.45, 0.26, 0.19, FARBE.figur, { ws: 6, hs: 5 });
    });
  }));
});

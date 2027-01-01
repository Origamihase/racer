// Seefeld in Tirol, was man am Brunnen auf dem Dorfplatz sieht: die Pfarrkirche St. Oswald mit ihrem Chor, dem Turm unter dem roten Spitzhelm und
// der Schutzmantelmadonna an der Wand, links der gelbe Pfarrhof, rechts der Gasthof mit den Holzbalkonen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Jedes Haus ist in Metern gerechnet, am Schluss kommt sein Maßstab dazu. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { brett, strebe } from './ortsbild-fritzlar.js';
import { flach, leiste, oval } from './ortsbild-landsberg.js';
import { schrift } from './ortsbild-bauwerke.js';

const FARBE = {
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.4), stein: mix(FASSADE.kalk, FASSADE.kiesel, 0.45), sims: mix(FASSADE.muschel, STEIN.bruch, 0.3), sockel: mix(STEIN.feldstein, FASSADE.kalk, 0.45), kupfer: mix(DECKE.kupfer, DECKE.schiefer, 0.5), falz: mix(DECKE.kupfer, DECKE.schiefer, 0.8),
  rot: mix(mix(DECKE.rot, LACK.weinrot, 0.6), FASSADE.schiefer, 0.3), lamelle: mix(HOLZ.braun, HOLZ.laerche, 0.5), dunkel: mix(HOLZ.schwarz, P.ink, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), blei: mix(FASSADE.stahl, P.ink, 0.35), rinne: mix(DECKE.anthrazit, FASSADE.stahl, 0.4), gold: P.gold,
  bronze: mix(LACK.salbei, P.ink, 0.22), patina: mix(LACK.salbei, DECKE.kupfer, 0.35), ring: mix(LACK.weinrot, LACK.geranie, 0.3), blatt: mix(FASSADE.nebel, FASSADE.kalk, 0.4), mitte: mix(LACK.weinrot, LACK.graphit, 0.42), ziffer: mix(LACK.graphit, P.ink, 0.5), schild: mix(LACK.sonne, LACK.ocker, 0.6), himmel: mix(LACK.himmel, FASSADE.frost, 0.3),
  gelb: mix(PUTZ.land[1], PUTZ.bunt[0], 0.25), ecke: FASSADE.weiss, braundach: mix(DECKE.braun, HOLZ.schwarz, 0.35), ort: mix(HOLZ.schwarz, P.ink, 0.25), rahmen: FASSADE.weiss, glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tuer: mix(HOLZ.dunkel, HOLZ.schwarz, 0.5),
  holz: mix(HOLZ.honig, HOLZ.stamm, 0.45), kante: mix(HOLZ.braun, HOLZ.laerche, 0.4), giebel: mix(HOLZ.laerche, HOLZ.honig, 0.22), sparren: mix(HOLZ.dunkel, HOLZ.laerche, 0.4), fenster: mix(HOLZ.honig, LACK.ocker, 0.35), tor: mix(FASSADE.rosenstein, LACK.lachs, 0.35), tafel: mix(HOLZ.schwarz, HOLZ.dunkel, 0.5),
  gruen: mix(LACK.tanne, LACK.oliv, 0.4), haut: mix(LACK.lachs, PUTZ.ocker[5], 0.5), bild: mix(FASSADE.sandstein, FASSADE.kiesel, 0.35), band: mix(FASSADE.rosenstein, FASSADE.creme, 0.6), tuch: mix(LACK.kornblume, FASSADE.nebel, 0.4), pelz: mix(HOLZ.dunkel, HOLZ.braun, 0.4), markise: mix(FASSADE.weiss, FASSADE.kiesel, 0.3), stufe: STEIN.granit,
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Die Pfarrkirche ----------------------------------------------------------------------------------------------------------------------------
const TR = 11.3; // Traufe von Chor und Halle
const CHOR = [[-6, -15], [-6, -3.9], [-2.65, 0], [2.65, 0], [6, -3.9], [6, -15]]; // von oben, die mittlere Wand steht bei z = 0
const APEX = [0, 19.2, -6.2];
const HALLE = { x0: -8.2, x1: 12.8, z0: -4.3, z1: -21, oben: 19.6, zf: -12.2, xl: -1.4, xr: 6.3 };
const TURM = { x: -6.1, z: -11.4, r: 2.95 }; // Mitte, Vorderwand, halbe Breite

/** Gotisches Fenster: Gewände aus hellem Stein, zwei Bahnen, darüber ein Kreis. Fuß bei y. */
function masswerk(b, x, y, w, h, wo = 0) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 8;
  const { stein, blei, sims } = FARBE;
  F.extrude(arch(x, w + 0.6, y - 0.05, h + 0.36, n, true), 0, 0.07, stein, { caps: 'f', sides: !lod, holes: [arch(x, w, y, h, n, true)] });
  G.extrude(arch(x, w, y, h, n, true), 0.01, 0.022, blei, { ...EBEN, licht: b.brennt(wo + x, y) });
  F.frust(x, y - 0.3, 0, w + 0.66, 0.4, w + 0.6, 0.15, 0.26, stein, VORN);
  if (lod) return;
  F.rect(x, y, 0.03, 0.09, h - w * 0.86, stein);
  const ry = y + h - w * 0.68;
  F.extrude(circle(w * 0.27, 12, x, ry), 0.024, 0.036, stein, { ...EBEN, holes: [circle(w * 0.18, 12, x, ry)] });
  for (const s of [-1, 1]) F.extrude(arch(x + (s * w) / 4, w * 0.5, ry - w * 0.62, w * 0.42, 6, true), 0.024, 0.033, stein, { ...EBEN, holes: [arch(x + (s * w) / 4, w * 0.36, ry - w * 0.61, w * 0.31, 6, true)] });
  const m = Math.round((h - w) / 0.8);
  for (let i = 1; i < m; i++) F.rect(x, y + (i * (h - w)) / m, 0.028, w - 0.02, 0.035, sims);
}
/** Senkrechte Falze auf einer Dachfläche: Linien von der Traufe p–q hinauf zu r–s. */
function falze(b, p, q, r, s, n) {
  if (b.lod) return;
  const auf = (u, v, t) => u.map((k, i) => k + (v[i] - k) * t);
  b.dach(() => { for (let i = 1; i < n; i++) { const [a, e] = [auf(p, q, i / n), auf(r, s, i / n)]; b.F.rod([a[0], a[1] + 0.03, a[2]], [e[0], e[1] + 0.03, e[2]], 0.045, FARBE.falz, { seg: 3 }); } });
}
/** Goldene Kugel auf einem Stab, unten bei y. */
function knauf(b, x, y, z, h = 1.1) {
  b.F.rod([x, y - 0.1, z], [x, y + h - 0.2, z], 0.05, FARBE.dunkel, { seg: 4 });
  b.dach(() => b.F.ball(x, y + h - 0.16, z, 0.19, FARBE.gold, { ws: 6, hs: 4 }));
}
function chor(b) {
  const { F, lod } = b;
  const { weiss, stein, sims, sockel, kupfer, rinne } = FARBE;
  loft(F, [[CHOR, 0], [CHOR, TR - 0.05]], weiss, { top: false });
  const weiter = e => [[-6 - e, -15], [-6 - e, -3.9 + e * 0.35], [-2.65 - e * 0.45, e], [2.65 + e * 0.45, e], [6 + e, -3.9 + e * 0.35], [6 + e, -15]];
  loft(F, [[weiter(0.1), 0], [weiter(0.1), 0.7]], sockel);
  loft(F, [[weiter(0.06), TR - 0.62], [weiter(0.12), TR - 0.5], [weiter(0.38), TR - 0.12], [weiter(0.38), TR]], sims, { bottom: true, top: false });
  loft(F, [[weiter(0.62), TR - 0.06], [weiter(0.62), TR + 0.08]], rinne, { bottom: true, top: false });
  // das Dach: fünf Flächen laufen an der Spitze zusammen, dahinter der First
  const [a, c, d, e, f, g] = weiter(0.56).map(([x, z]) => [x, TR + 0.04, z]);
  const hinten = [0, 19.2, -15];
  b.dach(() => { F.tri(c, d, APEX, kupfer); F.tri(d, e, APEX, kupfer); F.tri(e, f, APEX, kupfer); F.quad(f, g, hinten, APEX, kupfer); F.quad(a, c, APEX, hinten, kupfer); });
  for (const [p, q, n] of [[c, d, 6], [d, e, 7], [e, f, 6]]) falze(b, p, q, APEX, APEX, n);
  falze(b, f, g, APEX, hinten, 10);
  b.dach(() => { for (const p of [c, d, e, f]) F.rod([p[0], p[1] + 0.04, p[2]], [APEX[0], APEX[1] + 0.02, APEX[2]], 0.08, FARBE.falz, { seg: lod ? 3 : 4 }); });
  knauf(b, ...APEX);
  // drei Fenster, an den Ecken Lisenen bis zur halben Höhe
  const schraeg = Math.atan2(3.35, 3.9);
  masswerk(b, 0, 3.5, 1.44, 6);
  for (const s of [-1, 1]) {
    b.at(s * 4.325, 0, -1.95, s * (Math.PI / 2 - schraeg), () => masswerk(b, 0, 3.5, 1.44, 6, 4 + s));
    b.at(s * 2.65, 0, 0, (s * (Math.PI / 2 - schraeg)) / 2, () => { F.box(0, 0.5, 0, 0.5, 4.9, 0.6, stein, { skip: 'b' }); F.frust(0, 5.4, 0, 0.58, 0.68, 0.4, 0.2, 0.34, sims, { bottom: true }); });
    b.at(s * 6, 0, -3.9, (s * (Math.PI - schraeg)) / 2, () => { F.box(0, 0.5, 0, 0.5, 4.9, 0.6, stein, { skip: 'b' }); F.frust(0, 5.4, 0, 0.58, 0.68, 0.4, 0.2, 0.34, sims, { bottom: true }); });
    b.at(s * 6, 0, -7.6, (s * Math.PI) / 2, () => { if (s < 0) masswerk(b, 0, 3.5, 1.44, 6, 9); });
  }
  F.box(-2.95, 0, 0.12, 0.13, TR - 0.1, 0.13, rinne, { skip: 'tb' });
}
/** Die Schutzmantelmadonna aus Bronze: Schleier, Gesicht, die beiden Bahnen des Mantels, das Kreuz und unten das Geflecht aus Kreuzen. */
function madonna(b) {
  const { F, lod } = b;
  const { bronze, patina, dunkel } = FARBE;
  const v = (pts, z0, z1, farbe) => F.extrude(outward(pts), z0, z1, farbe, { caps: 'f', bottom: true });
  v([[-1.09, 1.26], [-0.18, 1.26], [-0.15, 3.2], [-0.2, 4.6], [-0.34, 5.47], [-0.36, 6.0], [-0.2, 6.3], [-0.2, 6.5], [-0.48, 6.35], [-0.52, 5.47], [-0.69, 3.96]], 0, 0.16, bronze);
  v([[0.47, 1.26], [1.51, 1.26], [1.13, 2.83], [0.69, 4.09], [0.38, 5.47], [0.06, 6.35], [-0.2, 6.5], [-0.2, 6.3], [-0.06, 6.0], [0.08, 5.35], [0.19, 4.47], [0.28, 3.2]], 0, 0.16, bronze);
  F.extrude(oval(0.13, 0.27, lod ? 6 : 10).map(([x, y]) => [x - 0.18, y + 6]), 0, 0.14, patina, { caps: 'f' });
  // das Kreuz auf der Brust
  v([[-0.12, 4.36], [0.03, 4.36], [0.06, 5.3], [-0.12, 5.3]], 0.05, 0.22, dunkel);
  v([[-0.5, 5.06], [0.44, 5.1], [0.44, 5.2], [-0.5, 5.16]], 0.1, 0.24, dunkel);
  if (lod) { v([[-1.3, 0.3], [1.75, 0.3], [1.7, 1.34], [-1.25, 1.34]], 0, 0.18, bronze); return; }
  for (let i = 0; i < 16; i++) {
    const x = -1.28 + i * 0.2;
    const [u, o] = [0.12 + ((i * 7) % 5) * 0.07, 1.2 + ((i * 3) % 4) * 0.08];
    F.box(x, u, 0.06, 0.09, o - u, 0.13, i % 3 ? bronze : dunkel, VORN);
  }
  for (const [y, x0, x1] of [[0.38, -1.3, 1.78], [0.66, -1.36, 1.84], [0.94, -1.3, 1.78], [1.2, -1.2, 1.66]]) F.box((x0 + x1) / 2, y, 0.06, x1 - x0, 0.1, 0.18, bronze, VORN);
  // Kreuze und Häuser als feines Relief auf dem Mantel
  for (const [x, y, h] of [[-0.8, 1.5, 0.7], [-0.45, 1.7, 0.6], [-0.62, 2.5, 0.6], [-0.4, 3.2, 0.5], [0.7, 1.5, 0.7], [1.05, 1.6, 0.6], [0.6, 2.5, 0.6], [0.88, 2.4, 0.5], [0.5, 3.3, 0.5]]) { F.rect(x, y, 0.172, 0.06, h, patina); F.rect(x, y + h * 0.6, 0.176, 0.24, 0.06, patina); }
}
function halle(b) {
  const { F, lod } = b;
  const { weiss, stein, sims, sockel, kupfer, rinne, dunkel, falz } = FARBE;
  const { x0, x1, z0, z1, oben, zf, xl, xr } = HALLE;
  const grund = [[5.5, z0], [x1, z0], [x1, z1], [x0, z1], [x0, -14], [5.5, -14]];
  loft(F, [[grund, 0], [grund, TR - 0.05]], weiss, { top: false });
  // (die Rinne läuft auf der Seite ecke bis an die Ecke des Dachs)
  const wand = (x, z, ry, l, o, ecke = 1) => b.at(x, 0, z, ry, () => { F.box(0, 0, 0.03, l, 0.7, 0.14, sockel, { skip: 'kb' }); F.box(0, TR - 0.5, 0.16, l + (o ?? 0), 0.5, 0.36, sims, { skip: 'kt', bottom: true }); F.box(ecke * 0.175, TR - 0.06, 0.62, l + 1.05, 0.14, 0.16, rinne, { bottom: true }); F.quad([-l / 2 - 0.4, TR - 0.02, 0], [l / 2 + 0.4, TR - 0.02, 0], [l / 2 + 0.4, TR - 0.02, 0.6], [-l / 2 - 0.4, TR - 0.02, 0.6], sims); });
  wand((6.2 + x1) / 2, z0, 0, x1 - 6.2, 0.3);
  wand(x1, (z0 + z1) / 2, Math.PI / 2, z0 - z1 - 0.04, 0, -1);
  wand(x0, (-14 + z1) / 2, -Math.PI / 2, -14 - z1 - 0.04);
  // das Dach: nach vorn und nach beiden Seiten geneigt, oben fast flach, das sieht vom Platz niemand
  const [ex, ez, y] = [x1 + 0.6, z0 + 0.6, TR + 0.04];
  const e = [[x0 - 0.6, y, z1], [x0 - 0.6, y, -13.2], [xl, oben, zf - 1.4], [xl, oben, z1]];
  const links = x => [x, y + ((oben - y) * (5.4 - x)) / 6.2, ez + ((zf - ez) * (5.4 - x)) / 6.2]; // Punkt in der vorderen Fläche unter dem Chordach
  b.dach(() => {
    F.quad(links(5.4), [ex, y, ez], [xr, oben, zf], links(-0.8), kupfer);
    F.quad([ex, y, ez], [ex, y, z1], [xr, oben, z1], [xr, oben, zf], kupfer);
    F.quad(...e, kupfer);
    F.quad([-0.8, oben, zf], [xr, oben, zf], [xr, oben, z1], [xl, oben, z1], kupfer);
    F.tri([xl, oben, z1], [xl, oben, zf - 1.4], [-0.8, oben, zf], kupfer);
    F.rod([ex, y + 0.04, ez], [xr, oben + 0.02, zf], 0.08, falz, { seg: 3 });
  });
  falze(b, [6.6, y, ez], [ex, y, ez], [0.2, oben, zf], [xr, oben, zf], 13);
  falze(b, [ex, y, ez], [ex, y, z1], [xr, oben, zf], [xr, oben, z1], 16);
  knauf(b, xr, oben, zf);
  // die Rückwand geht bis unter das Dach
  b.at(0, 0, z1, Math.PI, () => F.poly([[-x1, TR - 0.1, 0.005], [-x0, TR - 0.1, 0.005], [-xl, oben - 0.12, 0.005], [-xr, oben - 0.12, 0.005]], weiss));
  // hinter dem Chor steht noch eine kleine Haube auf dem Dach
  b.at(-2.6, 0, -15.4, 0, () => {
    F.box(0, 17.6, 0, 3.3, 2.3, 3.3, dunkel, { skip: 'tb' });
    b.dach(() => F.frust(0, 19.85, 0, 4, 4, 0.1, 0.1, 2, kupfer, { bottom: true }));
    knauf(b, 0, 21.8, 0);
  });
  // vorn an der Wand die Madonna, darunter das schmale Brett für die Blumenkästen (die Kästen fehlen)
  b.xf([9.35, 1.35, z0], [0, 0, 0], [1.12, 1.15, 1], () => madonna(b));
  F.box(9.45, 0.94, z0 + 0.16, 4.9, 0.2, 0.34, FARBE.lamelle, VORN);
  F.box(6.3, 0, z0 + 0.12, 0.13, TR - 0.1, 0.13, rinne, { skip: 'tb' });
  // rechts die lange Seite: hohe Fenster, darunter kleine, dazwischen schmale Pfeiler
  b.at(x1, 0, 0, Math.PI / 2, () => {
    for (const z of [7.4, 11.2]) {
      masswerk(b, z, 5.2, 1.2, 4.3, 14 + z);
      F.box(z, 2.5, 0.03, 0.92, 1.12, 0.08, stein, VORN);
      F.rect(z, 2.64, 0.076, 0.64, 0.84, dunkel);
    }
    for (const z of [9.3, 13.4, 17.4]) { F.box(z, 0.5, 0.18, 0.6, z > 12 ? 7.8 : 5.4, 0.4, stein, { skip: 'kb' }); F.frust(z, z > 12 ? 8.3 : 5.9, 0.1, 0.66, 0.66, 0.5, 0.2, 0.34, sims, VORN); }
    for (const z of [15.4, 19.4]) masswerk(b, z, 3.6, 1.5, 6, 20 + z);
    F.box(5, 0, 0.12, 0.13, TR - 0.1, 0.13, rinne, { skip: 'ktb' });
  });
  if (!lod) F.box(x1 - 0.2, 0, z0 + 0.1, 0.13, TR - 0.1, 0.13, rinne, { skip: 'tb' });
}
/** Die gemalte Uhr: roter Rand, heller Ring mit dunklen Ziffern, in der Mitte die Sonne; an den Ecken vier Wappenschilde. */
function turmuhr(b, y, r) {
  const { F, lod } = b;
  const { ring, blatt, mitte, ziffer, gold, schild, weiss } = FARBE;
  const seg = lod ? 10 : 24;
  const w = [[0, 0.42], [0.36, 0.46], [0.36, -0.1], [0, -0.46], [-0.36, -0.1], [-0.36, 0.46]];
  for (const [sx, sy, f] of [[-1, 1, schild], [1, 1, schild], [-1, -1, ring], [1, -1, schild]]) {
    flach(b, w, sx * r * 0.86, y + sy * r * 0.9, 0.014, f);
    if (lod) continue;
    if (f === ring) flach(b, [[-0.36, -0.04], [0.36, -0.04], [0.36, 0.18], [-0.36, 0.18]], sx * r * 0.86, y + sy * r * 0.9, 0.018, weiss);
    else flach(b, [[0, -0.28], [0.22, 0.06], [0.1, 0.1], [0, 0.32], [-0.1, 0.1], [-0.22, 0.06]], sx * r * 0.86, y + sy * r * 0.9, 0.018, sy > 0 ? ziffer : ring);
  }
  F.extrude(circle(r, seg, 0, y), 0.01, 0.024, ring, EBEN);
  F.extrude(circle(r * 0.91, seg, 0, y), 0.02, 0.03, blatt, EBEN);
  F.extrude(circle(r * 0.56, seg, 0, y), 0.025, 0.036, ring, EBEN);
  F.extrude(circle(r * 0.5, seg, 0, y), 0.03, 0.042, mitte, EBEN);
  b.at(0, y, 0.036, 0, () => { for (let i = 0; i < 12; i++) if (!lod || i % 3 === 0) { const [u, v] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)]; b.at(0, 0, -0.03, 0, () => strebe(b, u * r * 0.63, v * r * 0.63, u * r * 0.85, v * r * 0.85, ziffer, i % 3 ? 0.1 : 0.16)); } });
  b.at(0, y, 0.014, 0, () => { strebe(b, -0.06, -0.14, 0.4 * r, 0.62 * r, gold, 0.1); b.at(0, 0, 0.01, 0, () => strebe(b, 0.05, 0.1, -0.24 * r, -0.44 * r, gold, 0.13)); });
  F.extrude(circle(0.14 * r, lod ? 5 : 8, 0, y), 0.05, 0.066, gold, EBEN);
}
/** Links am Turm die Sonnenuhr: blauer Himmel, gelbes Feld, die Sonne und das Schriftband. */
function sonnenuhr(b, y) {
  const { F, lod } = b;
  const { himmel, schild, blatt, ring, dunkel, gold } = FARBE;
  F.rect(0, y, 0.012, 2.5, 2.2, blatt);
  F.rect(0, y + 0.22, 0.018, 2.04, 1.76, himmel);
  F.rect(0, y + 0.6, 0.024, 2.04, 0.86, schild);
  F.extrude(circle(0.34, lod ? 6 : 12, 0, y + 1.6), 0.024, 0.032, gold, EBEN);
  if (!lod) for (let i = -4; i <= 4; i++) b.at(0, 0, 0.002, 0, () => strebe(b, i * 0.03, y + 1.5, i * 0.24, y + 0.3 + Math.abs(i) * 0.12, dunkel, 0.03));
  F.rod([0, y + 1.6, 0.02], [0, y + 0.5, 0.5], 0.025, ring, { seg: 3 });
}
function turm(b) {
  const { F, lod } = b;
  const { weiss, stein, sims, rot, lamelle, dunkel, tief, sockel, rinne, gold } = FARBE;
  const { x, z, r } = TURM;
  const GK = 22; // darüber beginnen die Giebel
  const n = lod ? 4 : 8;
  b.at(x, 0, z - r, 0, () => {
    F.box(0, 0, 0, 2 * r, GK, 2 * r, weiss, { skip: 'tb' });
    F.box(0, 0, 0, 2 * r + 0.16, 0.9, 2 * r + 0.16, sockel, { skip: 'b' });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, r, 0, () => {
      // Schallfenster mit braunen Lamellen, darüber der weiße Giebel mit dem zweiten, dunklen
      F.extrude(arch(0, 2.1, 17, 4, n, true), 0, 0.07, stein, { caps: 'f', sides: !lod, holes: [arch(0, 1.66, 17.2, 3.56, n, true)], bottom: true });
      F.extrude(arch(0, 1.68, 17.19, 3.58, n, true), 0, 0.016, dunkel, EBEN);
      for (let k = 0; k < (lod ? 5 : 11); k++) { const y = 17.3 + (k * 3) / (lod ? 5 : 11); const w = Math.min(1.6, (20.9 - y) * 1.5); F.quad([-w / 2, y, 0.06], [w / 2, y, 0.06], [w / 2, y + (lod ? 0.46 : 0.2), 0.02], [-w / 2, y + (lod ? 0.46 : 0.2), 0.02], lamelle); }
      F.box(0, 16.86, 0.08, 2.2, 0.14, 0.2, sims, VORN);
      leiste(b, 0, GK - 0.1, 2 * r + 0.24, 0.16, 0.12, rinne);
      const h = 6.2;
      F.extrude([[-r + 0.03, GK], [r - 0.03, GK], [0, GK + h]], -0.4, 0, weiss, { caps: 'f', sides: false });
      F.extrude(arch(0, 1.62, GK + 1.25, 3.3, n, true), 0, 0.05, stein, { ...EBEN, holes: [arch(0, 1.34, GK + 1.4, 2.98, n, true)] });
      F.extrude(arch(0, 1.36, GK + 1.4, 3, n, true), 0, 0.016, tief, EBEN);
      if (!lod) for (let k = 0; k < 9; k++) { const y = GK + 1.5 + k * 0.28; const w = Math.min(1.26, (GK + 4.4 - y) * 1.3); F.rect(0, y, 0.024, w, 0.06, sims); }
      // das kleine Gitter aus dunklen Rauten
      for (let k = 0; k < (lod ? 1 : 12); k++) { const [u, v] = lod ? [0, 0.7] : [-0.36 + (k % 4) * 0.24 + (Math.floor(k / 4) % 2 ? 0.06 : -0.06), 0.38 + Math.floor(k / 4) * 0.24]; const q = lod ? 0.3 : 0.1; flach(b, [[q, 0], [0, q], [-q, 0], [0, -q]], u, GK + v + 0.1, 0.014, tief); }
      // das Dach über dem Giebel
      for (const s of [-1, 1]) {
        const p = [[s * (r + 0.12), GK - 0.12, 0.2], [s * (r + 0.12), GK - 0.12, -1.6], [0, GK + h + 0.16, -1.6], [0, GK + h + 0.16, 0.2]];
        b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), rot), DACH);
      }
      brett(b, [[-r - 0.1, GK - 0.06], [0, GK + h + 0.12], [r + 0.1, GK - 0.06]], 0.2, 0.02, 0.18, rot);
      knauf(b, 0, GK + h, 0.05, 0.8);
      if (i === 0) for (const [y, q] of [[5.2, 0.62], [2.4, 0.5]]) { F.box(0.2, y - 0.1, 0.02, 0.5, q + 0.2, 0.06, stein, VORN); F.rect(0.2, y, 0.055, 0.28, q, tief); }
    }));
    b.at(0, 0, r, 0, () => turmuhr(b, 12.6, 1.4));
    b.at(-r, 0, 0, -Math.PI / 2, () => { turmuhr(b, 12.6, 1.4); sonnenuhr(b, 7.2); });
    // der achteckige Helm, unten läuft er auf die vier Ecken aus
    const acht = a => chamfer(2 * a, 2 * a, a * (2 - Math.SQRT2));
    b.dach(() => loft(F, [[chamfer(2 * r + 0.2, 2 * r + 0.2, 0.06), GK], [acht(2.05), GK + 6], [acht(0.09), 42.6]], rot, { bottom: true }), DACH);
    if (!lod) b.dach(() => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; const e = 1 / Math.cos(Math.PI / 8); F.rod([Math.sin(a) * e * 2.06, GK + 6, Math.cos(a) * e * 2.06], [Math.sin(a) * 0.1, 42.6, Math.cos(a) * 0.1], 0.06, mix(rot, HOLZ.schwarz, 0.25), { seg: 3, r1: 0.03 }); } });
    b.dach(() => F.ball(0, 42.8, 0, 0.32, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 6 }));
    F.box(0, 43, 0, 0.1, 1.5, 0.1, gold, { skip: 'b' });
    F.box(0, 43.75, 0, 0.9, 0.1, 0.09, gold, { bottom: true });
  });
}

// ---- Der gelbe Pfarrhof links ------------------------------------------------------------------------------------------------------------------
const [PB, PT, PTR, PFI] = [5.3, 14, 6, 11]; // halbe Breite, Tiefe, Traufe, First
/** Satteldach mit dem First in die Tiefe über einem Giebel zum Platz. aus: Überstand an den Seiten, vor: vorn. */
function giebeldach(b, r, t, traufe, first, aus, vor, dick, farbe) {
  const k = (first - traufe) / r;
  const y = traufe - aus * k;
  b.dach(() => b.F.extrude(outward([[-r - aus, y], [0, first], [r + aus, y], [r + aus, y - dick], [0, first - dick], [-r - aus, y - dick]]), -t - 0.3, vor, farbe, { bottom: true }), DACH);
}
function pfarrhof(b) {
  const { F, G, lod } = b;
  const { gelb, ecke, braundach, ort, rahmen, glas, tuer, sockel, stufe, rinne, dunkel } = FARBE;
  F.extrude([[-PB, 0], [PB, 0], [PB, PTR], [0, PFI - 0.3], [-PB, PTR]], -PT, 0, gelb);
  F.box(0, 0, -PT / 2 + 0.05, 2 * PB + 0.1, 0.9, PT + 0.06, sockel, { skip: 'b' });
  // (oben schräg wie das Dach: Ein gerader Streifen kam an der Ecke durch die Ziegel)
  for (const s of [-1, 1]) F.poly(outward([[s * (PB - 0.4), 0.9], [s * PB, 0.9], [s * PB, PTR + 0.08], [s * (PB - 0.4), PTR + 0.45]]).map(([x, y]) => [x, y, 0.012]), ecke);
  const fenster = (x, y, w, h, wo) => {
    F.box(x, y - 0.12, 0.02, w + 0.26, h + 0.24, 0.07, rahmen, VORN);
    G.rect(x, y, 0.062, w, h, glas, { licht: b.brennt(wo + x, y) });
    F.rect(x, y, 0.07, 0.07, h, rahmen);
    if (!lod) for (const q of [0.36, 0.68]) F.rect(x, y + h * q, 0.068, w, 0.04, rahmen);
  };
  for (const x of [-3.9, -2.2, 0.1, 1.8, 3.6]) fenster(x, 4.35, 0.8, 1.35, 60);
  for (const x of [-1.6, 0.35, 2]) fenster(x, 7.55, 0.66, 1.05, 66);
  // unten links zwei Bogenfenster mit Gittern, in der Mitte die Tür mit ihrer Treppe, rechts zwei weitere Fenster
  for (const x of [-4, -2.35]) {
    F.extrude(arch(x, 1.06, 1.5, 1.56, lod ? 4 : 8), 0, 0.05, rahmen, { caps: 'f', bottom: true });
    F.extrude(arch(x, 0.78, 1.62, 1.3, lod ? 4 : 8), 0.05, 0.06, dunkel, EBEN);
    if (!lod) for (let i = 1; i < 4; i++) F.rect(x - 0.39 + i * 0.195, 1.62, 0.066, 0.03, 1.1, rinne);
  }
  for (const x of [1.9, 3.7]) fenster(x, 1.6, 0.76, 1.3, 70);
  F.extrude(arch(0, 1.5, 0.9, 2.25, lod ? 4 : 8), 0, 0.06, rahmen, { caps: 'f' });
  F.extrude(arch(0, 1.14, 0.9, 2.02, lod ? 4 : 8), 0.06, 0.07, tuer, EBEN);
  for (const [i, y] of [0, 0.3, 0.6].entries()) F.box(0, y, 0.75 - i * 0.22, 2.2, 0.32, 1.4 - i * 0.44, stufe, { skip: 'kb' });
  for (const s of [-1, 1]) { F.rod([s * 1.05, 1.95, -0.05], [s * 1.05, 1.2, 1.4], 0.035, rinne, { seg: 3 }); F.rod([s * 1.05, 0.2, 1.38], [s * 1.05, 1.22, 1.38], 0.035, rinne, { seg: 3 }); }
  giebeldach(b, PB, PT, PTR + 0.16, PFI, 0.7, 0.75, 0.16, braundach);
  const k = (PFI - PTR - 0.16) / PB;
  brett(b, [[-PB - 0.74, PTR + 0.2 - 0.74 * k], [0, PFI + 0.04], [PB + 0.74, PTR + 0.2 - 0.74 * k]], 0.42, 0.7, 0.8, ort);
  for (const s of [-1, 1]) F.box(s * (PB + 0.76), PTR - 0.62, -PT / 2 + 0.2, 0.15, 0.14, PT + 0.6, rinne, { bottom: true });
  // rechts am Haus die Fenster der langen Seite sieht man nur schräg: zwei je Stockwerk
}

// ---- Der Gasthof mit den Holzbalkonen rechts ----------------------------------------------------------------------------------------------------
const [GB, GT, GTR, GFI] = [6.5, 15, 14.7, 17.9]; // halbe Breite, Tiefe, Höhe der Wand an der Seite unter dem Dach, First
/** Balkon über die Breite x0 bis x1: Boden bei y, Brüstung aus Brettern, darunter die Kragbalken, vorn Kästen aus Holz. */
function balkon(b, x0, x1, y, tief, seiten = true) {
  const { F, lod } = b;
  const { holz, kante, sparren } = FARBE;
  const [m, w, h] = [(x0 + x1) / 2, x1 - x0, 1.1];
  F.box(m, y - 0.16, tief / 2, w, 0.16, tief, sparren, VORN);
  F.box(m, y, tief - 0.05, w, h, 0.09, holz, { bottom: true });
  if (seiten) for (const s of [-1, 1]) F.box(m + s * (w / 2 - 0.05), y, tief / 2 - 0.05, 0.09, h, tief - 0.1, holz, { skip: 'kf', bottom: true });
  F.box(m, y + h, tief - 0.05, w + 0.1, 0.09, 0.2, kante, { bottom: true });
  F.box(m, y - 0.02, tief, w + 0.04, 0.16, 0.1, kante, { bottom: true });
  const n = Math.round(w / 1.8);
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.25 + (i * (w - 0.5)) / n;
    F.frust(x, y - 0.56, tief * 0.4, 0.2, tief * 0.5, 0.2, tief * 0.94, 0.42, kante, { skip: 'kt', bottom: true });
    if (!lod) F.rect(x, y + 0.12, tief + 0.012, 0.12, h - 0.14, kante);
  }
  if (lod) return;
  for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.3) F.rect(x, y + 0.14, tief + 0.002, 0.03, h - 0.16, sparren);
  for (let i = 0; i < n; i++) F.box(x0 + 0.25 + ((i + 0.5) * (w - 0.5)) / n, y + h - 0.3, tief + 0.12, 1.05, 0.2, 0.24, kante, { bottom: true, skip: 'k' });
}
/** Bild an der Wand, unten bei y: vor einem hellen Bogen ein Mensch in Tracht, darunter das Schriftband. wirt: der Mann mit Hut und Gamskrickel, sonst die Frau mit Pelzhaube. */
function wandbild(b, x, y, wirt) {
  const { bild, band, haut, gold, dunkel, gruen, ring, tuch, pelz, rahmen } = FARBE;
  const f = (pts, z, farbe) => flach(b, pts, x, y, z, farbe);
  f(arch(0, 1.24, 0.3, 1.68, b.lod ? 5 : 12), 0.012, bild);
  const jacke = [[-0.66, 0.36], [0.66, 0.36], [0.68, 0.72], [0.5, 1.06], [0.16, 1.2], [-0.16, 1.2], [-0.5, 1.06], [-0.68, 0.72]];
  f(jacke, 0.024, wirt ? gruen : tuch);
  f([[-0.22, 0.36], [0.22, 0.36], [0.2, 1.08], [-0.2, 1.08]], 0.036, ring);
  f(oval(0.17, 0.22, b.lod ? 6 : 10).map(([u, v]) => [u, v + 1.4]), 0.036, haut);
  f([[-0.68, 0.06], [-0.4, 0.13], [0.4, 0.13], [0.68, 0.06], [0.68, 0.28], [0.4, 0.35], [-0.4, 0.35], [-0.68, 0.28]], 0.052, band);
  if (wirt) {
    f([[-0.36, 1.52], [0.36, 1.52], [0.34, 1.6], [0.17, 1.62], [0.14, 1.78], [-0.14, 1.78], [-0.17, 1.62], [-0.34, 1.6]], 0.062, dunkel);
  } else f([[-0.23, 1.46], [0.23, 1.46], [0.24, 1.66], [0.12, 1.8], [-0.12, 1.8], [-0.24, 1.66]], 0.062, pelz);
  if (b.lod) return;
  if (wirt) {
    for (const s of [-1, 1]) f([[s * 0.02, 1.77], [s * 0.07, 1.77], [s * 0.1, 1.94], [s * 0.2, 2.02], [s * 0.06, 1.98]], 0.044, dunkel); // Krickel
    f([[-0.2, 0.9], [0.2, 0.9], [0.2, 1.02], [-0.2, 1.02]], 0.048, tuch); // Quersteg der Hosenträger
    f([[-0.52, 1.06], [-0.34, 1.06], [-0.36, 1.32], [-0.5, 1.32]], 0.048, rahmen); // das erhobene Glas
    f([[-0.5, 0.92], [-0.34, 0.92], [-0.32, 1.06], [-0.52, 1.06]], 0.048, haut);
  } else {
    f([[-0.5, 1.02], [0.5, 1.02], [0.18, 1.2], [-0.18, 1.2]], 0.048, rahmen); // das helle Schultertuch
    f([[0.34, 0.62], [0.52, 0.62], [0.49, 1.14], [0.37, 1.14]], 0.062, rahmen); // der Krug
    for (const u of [-0.06, 0.12]) f([[u - 0.02, 0.5], [u + 0.02, 0.5], [u + 0.07, 0.78], [u - 0.07, 0.78]], 0.062, rahmen); // zwei Gläser
  }
  f([[-0.3, 0.38], [0.3, 0.38], [0.26, 0.5], [-0.26, 0.5]], 0.048, wirt ? haut : gold);
}
function gasthof(b) {
  const { F, G, lod } = b;
  const { weiss, giebel, sparren, kante, holz, fenster, glas, tor, tuer, tafel, tief, braundach, markise, sockel, rinne } = FARBE;
  const k = (GFI - GTR) / GB;
  F.box(0, 0, -GT / 2, 2 * GB, 10, GT, weiss, { skip: 'tb' });
  F.extrude([[-GB + 0.03, 9.96], [GB - 0.03, 9.96], [GB - 0.03, GTR - 0.3], [0, GFI - 0.3], [-GB + 0.03, GTR - 0.3]], -GT, -0.04, giebel);
  F.box(0, 0, 0, 2 * GB + 0.08, 0.5, 0.12, sockel, { skip: 'kb' });
  if (!lod) for (let i = 0; i < 18; i++) { const y = 10.2 + i * 0.4; const w = Math.min(GB - 0.1, (GFI - 0.4 - y) / k); if (w > 0.3) F.rect(0, y, -0.03, 2 * w, 0.04, sparren); }
  const scheibe = (x, y, w, h, z, wo) => { F.box(x, y - 0.1, z + 0.02, w + 0.2, h + 0.2, 0.08, fenster, VORN); G.rect(x, y, z + 0.066, w, h, glas, { licht: b.brennt(wo + x, y) }); };
  for (const x of [-2.6, 0.9, 4.5]) { scheibe(x, 8.4, 0.9, 1.05, 0, 80); scheibe(x, 11.55, 0.9, 0.9, -0.04, 84); }
  // erster Stock: links der Erker, zwei gemalte Figuren, zwei Fenster
  loft(F, [[chamfer(2.5, 1.5, 0.5, -5.1, 0), 3.7], [chamfer(2.7, 1.7, 0.55, -5.1, 0), 3.95], [chamfer(2.7, 1.7, 0.55, -5.1, 0), 6.6]], weiss, { bottom: true });
  for (const x of [-5.6, -4.6]) scheibe(x, 4.85, 0.8, 1.2, 0.86, 88);
  scheibe(0.75, 4.85, 0.75, 1.2, 0, 90);
  for (const x of [4.45, 5.25]) scheibe(x, 4.85, 0.7, 1.15, 0, 92);
  wandbild(b, -1.55, 4.2, true);
  wandbild(b, 2.65, 4.2, false);
  // Erdgeschoss: das breite Fenster unter der Tafel, das Tor im rosa Bogen, rechts das Schaufenster unter der kleinen Markise
  F.box(-3, 0.65, 0.03, 4, 2.1, 0.1, fenster, VORN);
  for (const x of [-4.28, -3, -1.72]) G.rect(x, 0.8, 0.086, 1.12, 1.8, glas, { licht: b.brennt(94 + x, 1) });
  F.box(-2.3, 3.06, 0.05, 2.8, 0.5, 0.12, tafel, VORN);
  if (!lod) schrift(F, 'RESTAURANT', (u, v) => [-2.3 + u * 0.29, 3.17 + v * 0.29, 0.118], markise, 0.17);
  F.extrude(arch(0.65, 2, 0, 2.75, lod ? 4 : 10), 0, 0.12, tor, { caps: 'f' });
  F.extrude(arch(0.65, 1.3, 0, 2.3, lod ? 4 : 10), 0.12, 0.13, tuer, EBEN);
  if (!lod) for (const x of [0.42, 0.88]) F.rect(x, 0.1, 0.136, 0.05, 1.7, sparren);
  F.rect(4.25, 0.3, 0.012, 3.7, 2.5, tief);
  for (const x of [3.1, 4.3, 5.4]) G.rect(x, 0.36, 0.02, 1, 2.2, glas, { licht: true });
  b.dach(() => F.quad([2.3, 2.62, 0.95], [6.2, 2.62, 0.95], [6.2, 3.2, 0.05], [2.3, 3.2, 0.05], markise));
  F.quad([6.2, 2.56, 0.95], [2.3, 2.56, 0.95], [2.3, 3.14, 0.05], [6.2, 3.14, 0.05], markise);
  F.box(4.25, 2.42, 0.96, 3.96, 0.22, 0.04, markise, { bottom: true });
  // drei Balkone übereinander, der oberste ist kürzer
  balkon(b, -GB - 1, GB + 1.2, 6.95, 1.55);
  balkon(b, -GB - 1, GB + 1.1, 10.1, 1.55);
  balkon(b, -3, 4.2, 13.1, 1.4);
  // das weite Dach mit Pfetten und Bügen, vorn die Bretter der Dachkante
  giebeldach(b, GB, GT, GTR, GFI, 1.75, 2.35, 0.24, braundach);
  brett(b, [[-GB - 1.8, GTR + 0.05 - 1.8 * k], [0, GFI + 0.05], [GB + 1.8, GTR + 0.05 - 1.8 * k]], 0.42, 2.28, 2.42, kante);
  brett(b, [[-GB - 1.7, GTR - 0.28 - 1.7 * k], [0, GFI - 0.28], [GB + 1.7, GTR - 0.28 - 1.7 * k]], 0.22, 2.1, 2.24, holz);
  for (const x of [-GB + 0.1, -3.2, 0, 3.2, GB - 0.1]) {
    const y = GFI - 0.62 - Math.abs(x) * k;
    F.box(x, y - 0.12, 1.05, 0.26, 0.32, 2.1, kante, VORN);
    if (Math.abs(x) > 1) F.rod([x, y - 1.3, -0.02], [x, y - 0.05, 1.35], 0.1, kante, { seg: 4 });
  }
  for (const s of [-1, 1]) F.box(s * (GB + 1.82), GTR - 0.3 - 1.8 * k, -GT / 2 + 1, 0.15, 0.15, GT + 2.4, rinne, { bottom: true });
}

const [SK, SP, SG] = [0.93, 0.88, 0.78];
export const oswaldSeefeld = bauwerk(46.6, 18.6, 41.5, b => {
  platzpflaster(b.F, -23.2, 23.2, 0, -19.6);
  b.xf([-17.6, 0, 0], [0, 0, 0], SP, () => pfarrhof(b));
  b.xf([-2.9, 0, 0.1], [0, 0, 0], SK, () => { chor(b); halle(b); turm(b); });
  b.xf([16.4, 0, 0], [0, 0, 0], SG, () => gasthof(b));
});

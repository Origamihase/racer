// Überlingen, der Landungsplatz am Bodenseereiter: links die Greth, das alte Korn- und Lagerhaus der Stadt mit ihrem hohen Walmdach, rechts das
// Haus Fauler Pelz mit Mansarddach und Zinkgauben, dahinter ein Haus mit hellrotem Dach.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz (hier: zum See).
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { beidseits, flach, leiste, oval } from './ortsbild-landsberg.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const S = 0.94;
const FARBE = {
  weiss: mix(PUTZ.weiss[0], FASSADE.frost, 0.35), rahmen: mix(FASSADE.nebel, FASSADE.zink, 0.28), rille: mix(FASSADE.nebel, FASSADE.zink, 0.75), laden: mix(LACK.taube, FASSADE.zink, 0.3), lamelle: mix(LACK.taube, FASSADE.anthrazit, 0.2), holz: PUTZ.weiss[0],
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), tuer: mix(HOLZ.braun, HOLZ.honig, 0.4), rinne: mix(HOLZ.dunkel, P.ink, 0.42), tief: DUNKEL,
  dach: mix(DECKE.braun, HOLZ.laerche, 0.55), first: mix(DECKE.hellrot, DECKE.braun, 0.5), gaube: mix(DECKE.braun, HOLZ.dunkel, 0.7), balken: mix(HOLZ.dunkel, HOLZ.schwarz, 0.4), blei: mix(FASSADE.blech, FASSADE.schiefer, 0.35),
  creme: mix(PUTZ.land[1], FASSADE.creme, 0.35), gold: P.gold, stein: mix(LACK.lachs, FASSADE.ziegel, 0.3), helmdecke: mix(LACK.lachs, DECKE.orange, 0.5), laub: mix(LACK.oliv, DECKE.gras, 0.35), blatt: mix(LACK.oliv, DECKE.gras, 0.7), adler: mix(P.ink, HOLZ.schwarz, 0.3), eisenhelm: FASSADE.schiefer,
  gruen: mix(mix(PUTZ.land[4], FASSADE.kiesel, 0.25), STEIN.kalk, 0.15), gewaende: mix(FASSADE.muschel, STEIN.schiefer, 0.45), sims: mix(FASSADE.kiesel, FASSADE.weiss, 0.45), zink: mix(FASSADE.blech, FASSADE.zink, 0.4), zinkhell: mix(FASSADE.zink, FASSADE.alu, 0.4),
  mansarde: mix(DECKE.braun, HOLZ.schwarz, 0.55), band: mix(LACK.weinrot, HOLZ.ochsenblut, 0.55), eisen: mix(P.darkMetal, P.ink, 0.45),
  pfirsich: mix(PUTZ.ocker[1], PUTZ.land[2], 0.55), rotdach: mix(DECKE.hellrot, DECKE.orange, 0.3), bretter: mix(FASSADE.kiesel, FASSADE.weiss, 0.3), sockel: mix(FASSADE.kiesel, FASSADE.beton, 0.4),
};
const NUR = { caps: 'f', sides: false };
const fuerbeide = (fn) => { fn(-1); fn(1); };
/** Band in der Wand von a nach e, w breit, z davor. */
function band(b, [x0, y0], [x1, y1], w, z, farbe) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [dx, dy] = [((y0 - y1) / l) * w * 0.5, ((x1 - x0) / l) * w * 0.5];
  b.F.quad([x0 - dx, y0 - dy, z], [x1 - dx, y1 - dy, z], [x1 + dx, y1 + dy, z], [x0 + dx, y0 + dy, z], farbe);
}
/** Klappladen mit Lamellen. */
function klappladen(b, x, y, w, h) {
  const { F, lod } = b;
  F.box(x, y, 0.05, w, h, 0.07, FARBE.laden, { skip: 'k', bottom: true });
  if (lod) return;
  for (const t of [0, 1]) F.rect(x, y + 0.09 + (t * (h - 0.1)) / 2, 0.092, w - 0.13, (h - 0.1) / 2 - 0.1, FARBE.lamelle);
}
/** Fenster mit zwei Flügeln, unten bei y. o: { q: Breite des Rahmens, laden: Breite eines Ladens, quer: Sprossen, blind, rahmen } */
function fenster(b, [x, y, w, h], { q = 0.15, laden = 0, quer = 2, blind = false, rahmen = FARBE.rahmen } = {}) {
  const { F, G, lod } = b;
  F.box(x, y - q, 0.02, w + 2 * q, h + 2 * q, 0.06, rahmen, { skip: 'k', bottom: true });
  if (laden) fuerbeide(s => klappladen(b, x + s * (w / 2 + laden / 2 + 0.04), y - 0.04, laden, h + 0.08));
  if (blind) return void F.rect(x, y, 0.062, w, h, FARBE.weiss);
  F.rect(x, y, 0.062, w, h, FARBE.holz);
  const licht = b.brennt(x, y);
  fuerbeide(s => G.rect(x + s * w * 0.235, y + 0.06, 0.076, w * 0.4, h - 0.12, FARBE.glas, { licht }));
  if (!lod) for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.025, 0.09, w - 0.06, 0.05, FARBE.holz);
}

// ==== Die Greth ============================================================================================================================
const [GB, GH, GT, GURT] = [15.6, 9.06, 20.6, 4.5]; // halbe Breite, Höhe der Wand, Tiefe, Gurt über dem Erdgeschoss
const [UEBER, STEIL] = [0.62, 0.903]; // Dachüberstand, Neigung vorn und hinten im Bild
const [FIRST, FIRSTZ, FIRSTX] = [22.3, -14, 4.5];
const RISALIT = 3.85; // halbe Breite des Mittelteils
const TORE = [-11.3, -3.3, 3.3, 11.3];
/** Fries unter dem Dach: zwei Leisten, dazwischen kleine Rillen. */
function fries(b, x0, x1, z) {
  const { F, lod } = b;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, 7.84, z + 0.035, l, 0.1, 0.09, FARBE.weiss, { skip: 'k', bottom: true });
  F.box(m, 8.4, z + 0.045, l, 0.1, 0.11, FARBE.weiss, { skip: 'k', bottom: true });
  if (lod) return void F.rect(m, 8.02, z + 0.012, l, 0.3, FARBE.rahmen);
  const n = Math.round(l / 0.36);
  for (let i = 0; i < n; i++) F.rect(x0 + ((i + 0.5) * l) / n, 8.0, z + 0.012, 0.12, 0.34, FARBE.rille);
}
/** Hohlkehle unter der Traufe, rundum mit Gehrung; vorn in der Mitte unterbrochen, dort steht der runde Giebel. */
function hohlkehle(b) {
  const { F, lod } = b;
  const { weiss } = FARBE;
  const profil = lod ? [[0.02, 8.49], [0.56, GH]] : [[0.02, 8.49], [0.09, 8.62], [0.2, 8.8], [0.36, 8.95], [0.56, GH]];
  const g = RISALIT + 0.1;
  for (let i = 1; i < profil.length; i++) {
    const [[e, y], [f, o]] = [profil[i - 1], profil[i]];
    F.quad([-GB - e, y, e], [-g, y, e], [-g, o, f], [-GB - f, o, f], weiss);
    F.quad([g, y, e], [GB + e, y, e], [GB + f, o, f], [g, o, f], weiss);
    F.quad([GB + e, y, e], [GB + e, y, -GT - e], [GB + f, o, -GT - f], [GB + f, o, f], weiss);
    F.quad([-GB - e, y, -GT - e], [-GB - e, y, e], [-GB - f, o, f], [-GB - f, o, -GT - f], weiss);
    F.quad([GB + e, y, -GT - e], [-GB - e, y, -GT - e], [-GB - f, o, -GT - f], [GB + f, o, -GT - f], weiss);
    F.tri([-g, GH, 0], [-g, o, f], [-g, y, e], weiss);
    F.tri([g, GH, 0], [g, y, e], [g, o, f], weiss);
  }
}
/** Hochparterre: Bogentor mit Glas und Holztür, davor der graue Ring mit seinem Schlussstein. */
function bogentor(b, x) {
  const { F, G, lod } = b;
  const { rahmen, glas, tuer } = FARBE;
  const n = lod ? 5 : 12;
  const z = lod ? 0.03 : -0.34;
  F.extrude(arch(x, 3.08, 0, 3.84, n), 0, 0.06, rahmen, { caps: 'f', holes: lod ? [] : [arch(x, 2.2, 0.001, 3.4, n)] });
  G.extrude(arch(x, 2.2, 0.02, 3.38, n), z, z + (lod ? 0.04 : 0.01), glas, { ...NUR, licht: true });
  if (lod) return void F.rect(x, 0.02, 0.08, 1.7, 2.8, tuer);
  F.box(x, 3.36, 0.06, 0.34, 0.56, 0.12, rahmen, { skip: 'k', bottom: true });
  F.box(x, 0, z + 0.05, 1.8, 2.84, 0.08, tuer, { skip: 'kb' });
  for (const s of [-1, 1]) G.rect(x + s * 0.42, 0.55, z + 0.102, 0.6, 2.05, glas, { licht: true });
  F.rect(x, 0.02, z + 0.115, 0.05, 2.74, FARBE.balken);
}
/** Gaube mit Schleppdach auf einer Dachfläche der Neigung k: Pfosten aus Holz, helle dreieckige Wangen. y: ihr Fuß. */
function schleppgaube(b, x, y, w, h, k) {
  const { F, G, lod } = b;
  const { balken, weiss, gaube, glas } = FARBE;
  const z = UEBER - (y - GH - 0.06) / k;
  const flacher = 0.32;
  const t = h / (k - flacher); // so weit reicht die Gaube nach hinten
  F.rect(x, y - 0.12, z + 0.06, w, h + 0.1, balken);
  G.rect(x, y + h * 0.22, z + 0.074, w - 0.34, h * 0.54, glas, { licht: b.brennt(x, y) });
  if (!lod) F.rect(x, y + h * 0.2, z + 0.088, 0.05, h * 0.58, FARBE.rahmen);
  fuerbeide((s) => {
    const [a, e, o] = [[x + s * w * 0.5, y - 0.12, z + 0.06], [x + s * w * 0.5, y + k * t, z - t], [x + s * w * 0.5, y + h, z + 0.06]];
    if (s > 0) F.tri(a, e, o, weiss); else F.tri(a, o, e, weiss);
  });
  const dach = (zz, dick) => [-zz, y + h - 0.02 + (z - zz) * flacher + dick];
  b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([dach(z + 0.36, 0), dach(z + 0.36, 0.11), dach(z - t - 0.3, 0.11), dach(z - t - 0.3, 0)]), x - w / 2 - 0.32, x + w / 2 + 0.32, gaube)));
}
/** Das Walmdach: vorn ist über dem runden Giebel eine Lücke in der Dachkante. */
function walmdach(b) {
  const { F, lod } = b;
  const { dach, first, rinne } = FARBE;
  const [x, y, hinten] = [GB + UEBER, GH + 0.06, -GT - UEBER];
  const [zk, zm, g] = [-3, 0.08, RISALIT + 0.17]; // das mittlere Stück beginnt erst hinter dem Giebelfeld
  const yk = y + (UEBER - zk) * STEIL;
  const xk = x - ((yk - y) * (x - FIRSTX)) / (FIRST - y);
  const [l, r] = [[-FIRSTX, FIRST, FIRSTZ], [FIRSTX, FIRST, FIRSTZ]];
  b.dach(() => {
    F.quad([-x, y, UEBER], [-g, y, UEBER], [-g, yk, zk], [-xk, yk, zk], dach);
    F.quad([g, y, UEBER], [x, y, UEBER], [xk, yk, zk], [g, yk, zk], dach);
    F.quad([-g, y + (UEBER - zm) * STEIL, zm], [g, y + (UEBER - zm) * STEIL, zm], [g, yk, zk], [-g, yk, zk], dach);
    F.poly([l, [-xk, yk, zk], [-g, yk, zk], [g, yk, zk], [xk, yk, zk], r], dach);
    F.quad([x, y, UEBER], [x, y, hinten], r, [xk, yk, zk], dach);
    F.quad([-x, y, hinten], [-x, y, UEBER], [-xk, yk, zk], l, dach);
    F.quad([x, y, hinten], [-x, y, hinten], l, r, dach);
  }, DACH);
  if (!lod) b.dach(() => {
    F.rod(l, r, 0.13, first, { seg: 5 });
    for (const p of [l, r]) for (const z of [UEBER, hinten]) F.rod([Math.sign(p[0]) * (x - 0.05), y + 0.03, z * 0.996], p, 0.12, first, { seg: 5 });
  });
  const rohr = 0.15;
  for (const s of [-1, 1]) {
    F.box((s * (x + 0.07 + g + 0.02)) / 2, y - 0.13, UEBER, x + 0.05 - g, rohr, rohr, rinne, { bottom: true });
    F.box(s * x, y - 0.13, (UEBER + hinten) / 2, rohr, rohr, UEBER - hinten - 0.17, rinne, { bottom: true, skip: 'fk' });
  }
  F.box(0, y - 0.13, hinten, 2 * x + 0.15, rohr, rohr, rinne, { bottom: true });
}

/** Ziffern der Jahreszahl 1788 aus Strichen und Ringen, h hoch. */
function ziffer(b, x, y, h, art) {
  const { gold } = FARBE;
  if (art === 1) return band(b, [x, y], [x, y + h], 0.06, 0.172, gold);
  if (art === 7) { band(b, [x - h * 0.26, y + h - 0.03], [x + h * 0.26, y + h - 0.03], 0.06, 0.172, gold); return band(b, [x - h * 0.1, y], [x + h * 0.24, y + h - 0.05], 0.06, 0.17, gold); }
  for (const [o, r] of [[0.27, 0.27], [0.76, 0.22]]) b.F.extrude(circle(h * r, 8, x, y + h * o), 0.16, 0.172, gold, { ...NUR, holes: [circle(h * r - 0.055, 8, x, y + h * o)] });
}
/** Das Wappen im Giebelfeld: roter Rahmen, Schild mit dem Doppeladler, Helm mit Löwe, daneben Laub und Gehänge. */
function wappen(b) {
  const { F, lod } = b;
  const { gold, stein, helmdecke, laub, blatt, adler, eisenhelm } = FARBE;
  const y = 9.45;
  F.extrude(outward([[-0.8, y], [0.8, y], [0.76, y + 1.4], [-0.76, y + 1.4]]), 0.14, 0.24, stein, { caps: 'f', bottom: true, holes: [outward([[-0.6, y + 0.2], [0.6, y + 0.2], [0.58, y + 1.22], [-0.58, y + 1.22]])] });
  const schild = beidseits([[0, 0], [0.24, 0.12], [0.4, 0.4], [0.38, 0.98]]);
  F.extrude(outward(schild.map(([p, q]) => [p, y + 0.08 + q])), 0.14, 0.32, gold, { caps: 'f', bottom: true });
  flach(b, beidseits([[0, 0.14], [0.1, 0.3], [0.3, 0.3], [0.33, 0.82], [0.17, 0.62], [0.07, 0.74], [0.1, 0.92], [0.02, 0.84]]), 0, y + 0.08, 0.334, adler);
  // Gehänge: vom Rahmen zum Nagel und hinab, unten eine goldene Quaste
  fuerbeide((s) => {
    const zug = lod ? [[0.72, 1.3], [1.35, 1.05], [2, 1.02], [2.06, 0.22]] : [[0.74, 1.38], [0.62, 0.9], [0.8, 0.78], [0.94, 1.36], [1.12, 1.02], [1.44, 0.82], [1.78, 0.86], [2.0, 1.08], [2.06, 0.7], [2.1, 0.2]];
    for (let i = 1; i < zug.length; i++) F.rod([s * zug[i - 1][0], y + zug[i - 1][1], 0.2], [s * zug[i][0], y + zug[i][1], 0.2], 0.075, laub, { seg: lod ? 3 : 5 });
    if (lod) return;
    F.ball(s * 2.1, y + 0.13, 0.2, 0.08, gold, { ws: 6, hs: 4 });
    F.ball(s * 2.0, y + 1.1, 0.2, 0.08, gold, { ws: 6, hs: 4 });
    // zwei Zweige hinter dem Gehänge
    for (const [[x0, y0], [x1, y1]] of [[[0.86, 0.06], [1.42, 1.46]], [[0.9, 0.1], [1.72, 0.6]]]) {
      band(b, [s * x0, y + y0], [s * x1, y + y1], 0.035, 0.151, laub);
      for (let i = 1; i <= 6; i++) for (const q of [-1, 1]) {
        const [t, l] = [i / 6.2, Math.hypot(x1 - x0, y1 - y0)];
        const [dx, dy] = [(x1 - x0) / l, (y1 - y0) / l];
        const [px, py] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
        const [ex, ey] = [px + dx * 0.2 - q * dy * 0.2, py + dy * 0.2 + q * dx * 0.2];
        const [mx, my] = [(px + ex) / 2, (py + ey) / 2];
        const n = 0.065;
        F.extrude(outward([[s * px, y + py], [s * (mx + dy * n), y + my - dx * n], [s * ex, y + ey], [s * (mx - dy * n), y + my + dx * n]]), 0.15, 0.162, blatt, NUR);
      }
    }
    // Helmdecke in Locken
    for (const [p, q, r] of [[0.5, 0.96, 0.15], [0.62, 0.72, 0.13], [0.56, 0.44, 0.13], [0.6, 0.2, 0.11]]) F.ball(s * p, y + q, 0.28, r, helmdecke, { ws: 6, hs: 4 });
  });
  if (lod) return void F.box(0, y + 1.05, 0.26, 0.3, 0.72, 0.16, helmdecke, { bottom: true });
  F.ball(0, y + 1.2, 0.34, 0.16, eisenhelm, { ws: 8, hs: 6 });
  F.rect(0, y + 1.17, 0.505, 0.18, 0.05, gold);
  F.cyl(0, y + 1.33, 0.32, 0.12, 0.17, 0.09, gold, { seg: 8 });
  // der kleine Löwe mit dem Schwert
  F.ball(0.03, y + 1.54, 0.3, 0.13, helmdecke, { ws: 6, hs: 5 });
  F.ball(0.05, y + 1.72, 0.32, 0.1, helmdecke, { ws: 6, hs: 5 });
  F.rod([-0.1, y + 1.5, 0.36], [-0.24, y + 1.6, 0.36], 0.035, helmdecke, { seg: 4 });
  band(b, [-0.24, y + 1.46], [-0.24, y + 1.95], 0.05, 0.36, gold);
}
/** Der Mittelteil im Obergeschoss und darüber der runde Giebel. */
function mittelteil(b) {
  const { F, lod } = b;
  const { weiss, creme, blei } = FARBE;
  const n = lod ? 8 : 20;
  F.box(0, GURT + 0.08, 0.04, 2 * RISALIT, 8.88 - GURT, 0.16, weiss, { skip: 'k' });
  b.at(0, 0, 0.12, 0, () => {
    for (const x of [-2.4, 0.05, 2.5]) fenster(b, [x, 5.5, 0.92, 1.55], { laden: 0.5, blind: x === 0.05 });
    fries(b, -RISALIT, RISALIT, 0);
    leiste(b, 0, 8.86, 2 * RISALIT + 0.24, 0.17, 0.26, weiss);
  });
  const fuss = 9.02;
  const bogen = (r, h, y = fuss - 0.04) => flachbogen(0, 2 * r, y, h, h, n);
  // Mauer und Bleidach laufen nach hinten in das Walmdach
  b.dach(() => F.extrude(bogen(4.12, 2.98, fuss - 0.015), -3.6, 0.62, blei, { caps: '' }));
  F.extrude(bogen(4.12, 2.98, fuss - 0.015), 0.5, 0.62, blei, { ...NUR, holes: [bogen(4, 2.88, fuss - 0.014)] });
  F.extrude(bogen(4.1, 2.97), 0.3, 0.57, weiss, { caps: 'f', holes: [bogen(3.68, 2.58, fuss - 0.039)] }); // (bis hinter die Bleikante, dort bliebe sonst ein Spalt)
  F.extrude(bogen(3.7, 2.6), 0.12, 0.34, weiss, { caps: 'f', holes: [bogen(3.46, 2.4, fuss - 0.039)] });
  F.extrude(bogen(3.5, 2.44), 0.06, 0.14, creme, NUR);
  wappen(b);
  if (lod) return;
  b.at(0, 9.62, 0, 0, () => { ziffer(b, -2.62, 0, 0.34, 1); ziffer(b, -2.38, 0, 0.34, 7); ziffer(b, 2.42, 0, 0.34, 8); ziffer(b, 2.68, 0, 0.34, 8); });
}
function greth(b) {
  const { F, lod } = b;
  const { weiss, rahmen, rinne } = FARBE;
  // Vorderwand mit den Öffnungen der Tore
  F.extrude([[-GB, 0], [GB, 0], [GB, GH], [-GB, GH]], -0.36, 0, weiss, { caps: 'f', sides: !lod, holes: lod ? [] : TORE.map(x => arch(x, 2.2, 0, 3.4, 12)) });
  for (const x of TORE) bogentor(b, x);
  for (const x of [-7.4, 0, 7.4]) fenster(b, [x, 1.95, 0.9, 1.5], { q: 0.17 });
  for (const x of [-12.2, -9.85, -7.5, -5.1, 4.95, 7.3, 9.65, 12]) fenster(b, [x, 5.5, 0.92, 1.55], { laden: 0.5 });
  F.box(0, GURT - 0.08, 0.02, 2 * GB, 0.09, 0.1, weiss, { skip: 'k', bottom: true });
  F.box(0, GURT, 0.05, 2 * GB + 0.06, 0.08, 0.18, rinne, { skip: 'k', bottom: true });
  // glatte Streifen an den Ecken, Fries, Fallrohre
  fuerbeide((s) => {
    F.box(s * (GB - 0.44), 0, 0.01, 0.96, GURT - 0.08, 0.08, rahmen, { skip: 'kb' });
    F.box(s * (GB - 0.44), GURT + 0.08, 0.01, 0.96, 7.76 - GURT, 0.08, rahmen, { skip: 'k' });
    fries(b, s < 0 ? -GB : RISALIT + 0.02, s < 0 ? -RISALIT - 0.02 : GB, 0);
    F.box(s * 6.15, 0.1, 0.18, 0.11, GH - 0.1, 0.11, rinne, { skip: 't', bottom: true });
  });
  // links die Seite zum Brunnen hin, rechts die schmale Gasse
  b.at(-GB, 0, -GT / 2, -Math.PI / 2, () => {
    const x = v => GT / 2 - v;
    F.rect(0, 0, 0, GT, GH, weiss);
    for (const v of [3.75, 8.6, 13.5, 18.3]) fenster(b, [x(v), 5.5, 0.92, 1.55], { laden: 0.5 });
    for (const v of [8.6, 18.3]) fenster(b, [x(v), 1.7, 0.9, 1.75], { q: 0.17 });
    F.extrude(arch(x(13.4), 1.9, 0, 3.3, lod ? 5 : 10), 0, 0.05, rahmen, { caps: 'f' });
    b.G.extrude(arch(x(13.4), 1.45, 0.02, 3.05, lod ? 5 : 10), 0.05, 0.064, FARBE.glas, { ...NUR, licht: false });
    fries(b, -GT / 2, GT / 2, 0);
    F.box(GT / 2 - 0.44, 0, 0.01, 0.96, 7.84, 0.08, rahmen, { skip: 'kb' });
    for (const [v, y] of [[6, 11.1], [10.6, 11.1], [15.2, 11.1], [9.6, 14.6], [14, 14.6]]) schleppgaube(b, x(v), y, y < 12 ? 1.5 : 1.15, 0.92, 1.127);
  });
  b.at(GB, 0, -GT / 2, Math.PI / 2, () => {
    F.rect(0, 0, 0, GT, GH, weiss);
    for (const v of [13.4, 18]) fenster(b, [v - GT / 2, 5.6, 0.74, 1.5], { rahmen: FARBE.rille });
    fries(b, -GT / 2, GT / 2, 0);
    for (const [v, y] of [[6, 11.1], [11, 11.1], [9.6, 14.6]]) schleppgaube(b, v - GT / 2, y, y < 12 ? 1.5 : 1.15, 0.92, 1.127);
  });
  b.at(0, 0, -GT, Math.PI, () => F.rect(0, 0, 0, 2 * GB, GH, weiss));
  hohlkehle(b);
  mittelteil(b);
  walmdach(b);
  for (const [x, w] of [[-10.2, 1.5], [-5.6, 1.7], [7.7, 1.7], [11.6, 1.5]]) schleppgaube(b, x, 11.1, w, 0.95, STEIL);
  for (const x of [-5.9, 0.1, 6.7]) schleppgaube(b, x, 15.1, 1.2, 0.88, STEIL);
}

// ==== Der Faule Pelz =======================================================================================================================
const [PB, PH, PT, NISCHE] = [14.6, 8.7, 13, 3.4]; // Breite, Wand, Tiefe, so breit ist links das zurückgesetzte Stück
/** Hohes Fenster im Obergeschoss: graues Gewände, darüber ein Feld mit kleinem Gesims, Bank auf zwei Konsolen. */
function saalfenster(b, x, laden) {
  const { F, lod } = b;
  const { gewaende } = FARBE;
  fenster(b, [x, 4.3, 0.96, 1.8], { q: 0.14, laden: laden ? 0.52 : 0, quer: 3, rahmen: gewaende });
  F.box(x, 6.24, 0.02, 1.24, 0.5, 0.07, gewaende, { skip: 'k', bottom: true });
  F.box(x, 6.74, 0.07, 1.6, 0.12, 0.2, gewaende, { skip: 'k', bottom: true });
  if (lod) return;
  F.box(x, 4.02, 0.09, 1.5, 0.13, 0.22, gewaende, { skip: 'k', bottom: true });
  fuerbeide(s => F.box(x + s * 0.5, 3.8, 0.07, 0.16, 0.22, 0.15, gewaende, { skip: 'kt', bottom: true }));
}
const wirtsfenster = (b, x, laden) => fenster(b, [x, 0.8, 0.98, 1.75], { q: 0.12, laden: laden ? 0.5 : 0, quer: 0, rahmen: FARBE.gewaende });
/** Runde Gaube aus Zink mit ovalem Fenster, z: ihre Vorderseite, y: ihr Fuß. */
function ochsenauge(b, x, y, z) {
  const { F, lod } = b;
  const { zink, zinkhell, tief } = FARBE;
  const n = lod ? 6 : 12;
  b.dach(() => {
    F.extrude(outward([[x - 0.52, y], [x + 0.52, y], [x + 0.46, y + 0.95], ...circle(0.46, n, x, y + 0.95).filter(p => p[1] > y + 0.97).sort((p, q) => q[0] - p[0]), [x - 0.46, y + 0.95]]), z - 1, z, zink, { caps: 'f' });
    F.box(x, y - 0.12, z - 0.4, 1.3, 0.14, 1, zinkhell, { bottom: true });
    if (lod) return;
    // der Wulst über dem Oval und die Rollen an seinen Enden
    const wulst = Array.from({ length: 9 }, (_, i) => { const a = (Math.PI * i) / 8; return [x + Math.cos(a) * 0.5, y + 0.92 + Math.sin(a) * 0.52, z + 0.05]; });
    for (let i = 1; i < 9; i++) F.rod(wulst[i - 1], wulst[i], 0.085, zinkhell, { seg: 5 });
    fuerbeide(s => F.ball(x + s * 0.56, y + 0.84, z + 0.05, 0.14, zinkhell, { ws: 7, hs: 5 }));
  });
  F.extrude(oval(0.32, 0.4, n).map(([p, q]) => [x + p, y + 0.76 + q]), z, z + 0.05, zinkhell, { caps: 'f' });
  F.extrude(oval(0.23, 0.31, n).map(([p, q]) => [x + p, y + 0.76 + q]), z + 0.05, z + 0.062, tief, NUR);
}
/** Das Mansarddach: unten steil mit den Zinkgauben, ein rotes Band, oben flach bis zum First. */
function mansarddach(b) {
  const { F, lod } = b;
  const { mansarde, band: rot, sims, zink } = FARBE;
  const [y0, y1, y2] = [PH + 0.34, PH + 2.94, PH + 3.38];
  // Ring um das Haus, e nach außen
  const ring = (e, y) => [[-e, y, e], [PB + e, y, e], [PB + e, y, -PT - e], [-e, y, -PT - e]];
  const mantel = (u, o, farbe) => { for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; F.quad(u[i], u[k], o[k], o[i], farbe); } };
  b.dach(() => {
    mantel(ring(0.42, y0), ring(-0.84, y1), mansarde);
    const oben = ring(-0.62, y2);
    const [l, r] = [[4.6, y2 + 2.1, -PT / 2], [PB - 4.6, y2 + 2.1, -PT / 2]];
    F.quad(oben[0], oben[1], r, l, mansarde);
    F.tri(oben[1], oben[2], r, mansarde);
    F.quad(oben[2], oben[3], l, r, mansarde);
    F.tri(oben[3], oben[0], l, mansarde);
  });
  mantel(ring(-0.8, y1 - 0.02), ring(-0.8, y1 + 0.24), rot);
  mantel(ring(-0.8, y1 + 0.22), ring(-0.56, y1 + 0.24), sims);
  mantel(ring(-0.56, y1 + 0.24), ring(-0.56, y2 - 0.02), sims);
  mantel(ring(-0.56, y2 - 0.02), ring(-0.9, y2 + 0.02), sims);
  // Gesims und Rinne aus Zink
  mantel(ring(0.02, PH - 0.2), ring(0.3, PH + 0.1), sims);
  mantel(ring(0.3, PH + 0.1), ring(0.3, PH + 0.18), sims);
  mantel(ring(0.3, PH + 0.18), ring(0.46, PH + 0.2), zink);
  mantel(ring(0.46, PH + 0.2), ring(0.46, y0 + 0.03), zink);
  mantel(ring(0.46, y0 + 0.03), ring(0.36, y0 + 0.06), zink);
  const z = y => 0.42 - ((y - y0) * 1.26) / (y1 - y0);
  for (const x of [1.7, 6.5, 9.9]) ochsenauge(b, x, y0 + 0.5, z(y0 + 0.5) + 0.06);
  b.at(PB, 0, -PT / 2, Math.PI / 2, () => { for (const x of lod ? [-4.4, 0] : [-4.4, 0, 4.4]) ochsenauge(b, x, y0 + 0.5, z(y0 + 0.5) + 0.06); });
}
/** Balkon aus Eisen vor dem zweiten Fenster. */
function balkon(b, x) {
  const { F, lod } = b;
  const { gewaende, eisen } = FARBE;
  const [y, l, v] = [3.96, 3, 0.86];
  F.box(x, y - 0.16, v / 2, l, 0.16, v, gewaende, { skip: 'k', bottom: true });
  for (const s of [-0.95, 0.95]) b.at(x + s, 0, 0, Math.PI / 2, () => F.extrude(outward([[0, y - 0.16], [0, y - 0.72], [-0.2, y - 0.6], [-0.62, y - 0.16]]), -0.11, 0.11, gewaende));
  for (const h of [0.12, 0.92]) {
    F.box(x, y + h, v - 0.06, l - 0.06, 0.045, 0.045, eisen, { bottom: true });
    for (const s of [-1, 1]) F.box(x + s * (l / 2 - 0.05), y + h, (v - 0.09) / 2, 0.045, 0.045, v - 0.09, eisen, { bottom: true, skip: 'k' });
  }
  const n = lod ? 4 : 18;
  for (let i = 0; i <= n; i++) F.box(x - l / 2 + 0.05 + (i * (l - 0.1)) / n, y, v - 0.06, 0.026, 0.93, 0.026, eisen, { skip: 'tb' });
  if (!lod) for (const s of [-1, 1]) for (let i = 1; i < 5; i++) F.box(x + s * (l / 2 - 0.05), y, (i * v) / 5.4, 0.026, 0.93, 0.026, eisen, { skip: 'tb' });
}
function faulerpelz(b) {
  const { F, lod } = b;
  const { gruen, zink, sockel, gewaende, tief } = FARBE;
  const tiefer = -0.28;
  F.box((PB + NISCHE) / 2, 0, -PT / 2, PB - NISCHE, PH + 0.06, PT, gruen, { skip: 'tb' });
  F.box(NISCHE / 2, 0, (tiefer - PT) / 2, NISCHE, PH + 0.06, PT + tiefer, gruen, { skip: 'tbr' });
  F.box((PB + NISCHE) / 2 + 0.02, 0, 0.02, PB - NISCHE + 0.08, 0.34, 0.12, sockel, { skip: 'kb' });
  for (const [i, x] of [12.25, 9.65, 7.05, 5.05].entries()) { saalfenster(b, x, true); wirtsfenster(b, x, i !== 1 || lod); }
  if (!lod) fuerbeide(s => klappladen(b, 9.65 + s * 0.8, 0.76, 0.5, 1.83));
  balkon(b, 9.65);
  b.at(0, 0, tiefer, 0, () => {
    saalfenster(b, 2.15, false);
    wirtsfenster(b, 2.15, false);
    fenster(b, [2.15, 7.2, 0.5, 0.5], { q: 0.11, quer: 0, rahmen: gewaende });
    F.box(0.62, 0, 0.02, 1, 2.6, 0.06, gewaende, { skip: 'kb' });
    F.rect(0.62, 0, 0.062, 0.8, 2.46, tief);
  });
  for (const x of [NISCHE + 0.22, PB - 0.16]) F.box(x, 0.1, 0.15, 0.12, PH + 0.05, 0.12, zink, { skip: 't', bottom: true });
  b.at(PB, 0, -PT / 2, Math.PI / 2, () => {
    F.box(0, 0, 0.02, PT, 0.34, 0.12, sockel, { skip: 'kb' });
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 2.4 - 0.2; fenster(b, [x, 4.3, 0.96, 1.8], { q: 0.14, laden: 0.52, quer: 3, rahmen: gewaende }); F.box(x, 6.24, 0.02, 1.24, 0.5, 0.07, gewaende, { skip: 'k', bottom: true }); wirtsfenster(b, x, true); }
    F.box(PT / 2 - 0.16, 0.1, 0.15, 0.12, PH + 0.05, 0.12, zink, { skip: 't', bottom: true });
  });
  if (!lod) { b.F.box(13.5, 3.3, 0.02, 0.62, 0.34, 0.07, FARBE.band, { skip: 'k', bottom: true }); }
  mansarddach(b);
}

// ==== Das Haus mit dem hellroten Dach dahinter =============================================================================================
function hinterhaus(b) {
  const { F, G, lod } = b;
  const { pfirsich, rotdach, bretter, rinne, glas } = FARBE;
  const [w, t, h, first] = [10.5, 6.4, 13.2, 17.6];
  F.box(w / 2, 0, -t / 2, w, h + 0.1, t, pfirsich, { skip: 'tb' });
  const e = 0.7;
  const [l, r] = [[3.1, first, -t / 2], [w - 3.1, first, -t / 2]];
  const [a, c, d, f] = [[-e, h, e], [w + e, h, e], [w + e, h, -t - e], [-e, h, -t - e]];
  b.dach(() => { F.quad(a, c, r, l, rotdach); F.tri(c, d, r, rotdach); F.quad(d, f, l, r, rotdach); F.tri(f, a, l, rotdach); });
  F.quad(a, f, d, c, bretter);
  for (const [x, z, bx, bz] of [[w / 2, e, w + 2 * e + 0.12, 0.12], [w + e, -t / 2, 0.12, t + 2 * e - 0.12], [-e, -t / 2, 0.12, t + 2 * e - 0.12]]) F.box(x, h - 0.1, z, bx, 0.14, bz, rinne, { bottom: true });
  // Gaube mit hellen Brettern und zwei Fenstern
  const [y, z] = [h + 1.1, -0.35];
  F.box(6.4, y - 0.5, z - 1.2, 3.4, 1.7, 2.4, bretter, { skip: 'kbt' });
  for (const s of [-0.85, 0.85]) { G.rect(6.4 + s, y - 0.1, z + 0.012, 1, 1, glas, { licht: b.brennt(s, y) }); if (!lod) F.rect(6.4 + s, y - 0.1, z + 0.026, 0.06, 1, FARBE.holz); }
  b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-z - 0.35, y + 1.1], [-z - 0.35, y + 1.22], [2.7, y + 1.92], [2.7, y + 1.8]]), 6.4 - 1.95, 6.4 + 1.95, rotdach)));
  F.box(2.6, first - 1.6, -t / 2 - 0.6, 0.8, 2.2, 0.8, FASSADE.schiefer, { skip: 'b' });
}

export const landungsplatzUeberlingen = bauwerk(45.8, 18.6, 21.2, (b) => {
  b.xf([-7.56, 0, 0.85], [0, 0, 0], S, () => greth(b));
  b.xf([8.42, 0, 0], [0, 0, 0], S, () => faulerpelz(b));
  b.xf([9.4, 0, -12.9], [0, 0, 0], S, () => hinterhaus(b));
});

// Langen (Hessen), was man am Vierröhrenbrunnen sieht: die Stadtkirche aus rotem Sandstein mit ihrem hohen Turm, rechts davon das weiße Haus
// mit der breiten Gaube, das Eckhaus unter dem roten Dach und das Fachwerkhaus.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Jedes Haus ist in Metern gerechnet, am Schluss kommt sein Maßstab dazu. +z zeigt zum Platz, die Vorderwände stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL, strebepfeiler } from './ortsbild-grossstadt.js';
import { brett, pfosten, riegel, strebe } from './ortsbild-fritzlar.js';
import { flach, leiste } from './ortsbild-landsberg.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const FARBE = {
  stein: mix(mix(STEIN.rotsand, FASSADE.ziegelrot, 0.25), FASSADE.muschel, 0.22), hell: mix(mix(STEIN.rotsand, FASSADE.lehm, 0.3), FASSADE.muschel, 0.3), sims: mix(HOLZ.schwarz, DECKE.braun, 0.3), schraege: mix(STEIN.bruch, DECKE.holzschindel, 0.35), helm: mix(DECKE.braun, STEIN.rotsand, 0.25), alt: mix(FASSADE.schiefer, STEIN.bruch, 0.4),
  schiefer: mix(DECKE.schiefer, DECKE.zinn, 0.35), blei: mix(FASSADE.stahl, FASSADE.schiefer, 0.45), lamelle: mix(FASSADE.kalk, PUTZ.baltisch[4], 0.4), tuer: mix(LACK.kornblume, LACK.taube, 0.55), brett: mix(LACK.kornblume, LACK.graphit, 0.45), stufe: mix(STEIN.rotsand, STEIN.bruch, 0.45),
  blatt: mix(LACK.graphit, P.ink, 0.65), gold: P.gold, tief: mix(DUNKEL, HOLZ.schwarz, 0.4), rohr: mix(FASSADE.zink, FASSADE.blech, 0.55),
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.3), putz: mix(FASSADE.creme, FASSADE.weiss, 0.45), sockel: mix(HOLZ.laerche, DECKE.braun, 0.5), graudach: mix(DECKE.holzschindel, DECKE.braun, 0.4), gaube: mix(DECKE.dunkelrot, DECKE.braun, 0.75), rotdach: mix(DECKE.rot, DECKE.hellrot, 0.35),
  rahmen: FASSADE.weiss, glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), laden: mix(FASSADE.blech, FASSADE.zink, 0.45), rollo: mix(FASSADE.nebel, FASSADE.alu, 0.4), rinne: mix(DECKE.anthrazit, FASSADE.stahl, 0.4), markise: mix(DECKE.anthrazit, DECKE.zinn, 0.55), kante: mix(DECKE.zinn, FASSADE.alu, 0.3),
  balken: mix(HOLZ.schwarz, P.ink, 0.35), gefach: mix(PUTZ.weiss[1], FASSADE.creme, 0.35), biber: mix(DECKE.braun, DECKE.rot, 0.35), ort: mix(FASSADE.creme, FASSADE.kalk, 0.4), gewaende: mix(LACK.ocker, HOLZ.grau, 0.6), fuss: mix(HOLZ.schwarz, DECKE.pech, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4), knauf: mix(DECKE.rot, FASSADE.lehm, 0.3),
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Die Stadtkirche ---------------------------------------------------------------------------------------------------------------------------
const K = 3.35; // halbe Breite des Turms, seine Vorderwand steht bei z = 0
const [G1, G2, G3, G4] = [8.1, 16.1, 22.7, 32.5]; // die vier dunklen Gesimse
const KAPELLE = { x: 10.2, z0: -6.3, z1: -12.6, traufe: 12.3, first: 15.4 };
const SCHIFF = { x: 5.6, z0: -6.4, z1: -24.4, traufe: 15.2, first: 19.8 };
const SEITE = { x: 9.2, z0: -12.6, z1: -15.8, traufe: 6.9, oben: 9.6 };
const QUER = { x: 10.9, z0: -15.8, z1: -24.5, traufe: 14.5, first: 18.6 };

/** Fenster mit Spitzbogen: heller Rand, Bleiglas, dünne Querstäbe. Fuß bei y, r: Breite des Rands. */
function lanzette(b, x, y, w, h, r = 0.2, wo = 0) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, w + 2 * r, y - 0.02, h + r + 0.02, n, true), 0, 0.09, FARBE.hell, { caps: 'f', sides: !lod, holes: [arch(x, w, y, h, n, true)] });
  G.extrude(arch(x, w, y, h, n, true), 0.012, 0.024, FARBE.blei, { ...EBEN, licht: b.brennt(wo + x, y) });
  F.frust(x, y - 0.32, 0, w + 2 * r + 0.1, 0.42, w + 2 * r, 0.16, 0.3, FARBE.schraege, VORN);
  if (lod) return;
  const m = Math.max(2, Math.round((h - w * 0.6) / 0.85));
  for (let i = 1; i <= m; i++) F.rect(x, y + (i * (h - w * 0.6)) / m, 0.034, w - 0.02, 0.05, FARBE.eisen);
  if (w > 1.1) F.rect(x, y, 0.03, 0.05, h - 0.12, FARBE.eisen);
}
/**
 * Strebepfeiler vor der Wand z = 0, Mitte x, w breit. stufen von unten nach oben: [bis zu dieser Höhe, so weit steht er vor]. Wo er schmaler
 * wird, liegt eine helle Schräge; simse: Höhen, an denen das dunkle Gesims um ihn herumläuft.
 */
function pfeiler(b, x, w, stufen, simse = []) {
  const { F, lod } = b;
  const liste = lod ? stufen.filter(([, v], i) => v - (stufen[i + 1]?.[1] ?? 0) > 0.1) : stufen; // von weitem ohne die kleinen Stufen
  const p = [[liste[0][1], 0]];
  const weit = y => liste.find(([bis]) => y < bis)?.[1] ?? 0;
  for (const [i, [bis, vor]] of liste.entries()) {
    const dann = liste[i + 1]?.[1] ?? 0;
    const h = Math.max(0.12, (vor - dann) * 1.3);
    p.push([vor, bis - h], [dann, bis]);
    if (vor - dann < (lod ? 0.4 : 0.12)) continue;
    const e = 0.02;
    F.quad([x - w / 2 - e, bis - h - 0.06, vor + e], [x + w / 2 + e, bis - h - 0.06, vor + e], [x + w / 2 + e, bis + e, dann + e], [x - w / 2 - e, bis + e, dann + e], FARBE.schraege);
  }
  b.at(x, 0, 0, 0, () => strebepfeiler(b, p, w, FARBE.stein));
  for (const y of simse) { const t = weit(y - 0.4) + 0.16; F.box(x, y, t / 2 - 0.02, w + 0.26, 0.26, t + 0.04, FARBE.sims, VORN); }
}
/** Zwei Giebelchen über Kreuz auf einem viereckigen Pfeiler, w breit. */
function kreuzgiebel(b, y, w, h) {
  if (b.lod) return void b.dach(() => b.F.frust(0, y, 0, w, w, 0.1, 0.1, h, FARBE.stein, { bottom: true, skip: 't' }));
  const p = [[-w / 2, y], [w / 2, y], [0, y + h]];
  b.dach(() => { b.F.extrude(p, -w / 2, w / 2, FARBE.stein, { bottom: true }); b.at(0, 0, 0, Math.PI / 2, () => b.F.extrude(p, -w / 2, w / 2, FARBE.stein, { bottom: true })); });
}
/** Spitze auf einem Pfeiler mit dunklem Knauf. */
function spitze(b, y0, y1, w) {
  b.F.frust(0, y0, 0, w, w, 0.1, 0.1, y1 - y0, FARBE.stein, { skip: 'bt' });
  b.dach(() => b.F.frust(0, y1 - 0.22, 0, 0.34, 0.34, 0.16, 0.16, 0.3, FARBE.sims, { bottom: true }));
}
/** Steinernes Kreuz auf einer Giebelspitze: Sockel, Teller, Knauf. */
function giebelblume(b, y, h) {
  const { F } = b;
  F.frust(0, y - 0.3, 0, 0.62, 0.62, 0.3, 0.3, h * 0.55 + 0.3, FARBE.hell, { skip: 'bt' });
  if (b.lod) return void b.dach(() => F.frust(0, y + h * 0.5, 0, 0.6, 0.6, 0.3, 0.3, h * 0.45, FARBE.sims));
  b.dach(() => { F.frust(0, y + h * 0.5, 0, 0.36, 0.36, 0.8, 0.8, h * 0.18, FARBE.sims, { bottom: true }); F.frust(0, y + h * 0.68, 0, 0.42, 0.42, 0.2, 0.2, h * 0.32, FARBE.sims); });
}
/** Hauskörper mit dem Giebel nach ±x: Mitte zm, w breit, bis x = ±r. Darüber das Schieferdach zwischen den Giebeln. */
function quergiebel(b, { x: r, z0, z1, traufe, first }, innen) {
  const { F } = b;
  const [zm, w] = [(z0 + z1) / 2, z0 - z1];
  b.at(0, 0, zm, Math.PI / 2, () => F.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, traufe], [0, first - 0.1], [-w / 2, traufe]], -r, r, FARBE.stein));
  const k = (first - traufe) / (w / 2);
  for (const s of [-1, 1]) {
    // die Platten liegen auf dem Dach zwischen dem Schiff und dem Giebel
    const p = [[-w / 2 - 0.3, traufe - 0.3 * k + 0.06], [0, first + 0.06], [w / 2 + 0.3, traufe - 0.3 * k + 0.06], [w / 2 + 0.3, traufe - 0.3 * k - 0.12], [0, first - 0.09], [-w / 2 - 0.3, traufe - 0.3 * k - 0.12]];
    b.at(0, 0, zm, (s * Math.PI) / 2, () => {
      b.dach(() => F.extrude(outward(p), innen, r - 0.42, FARBE.schiefer, { caps: '', bottom: true }), DACH);
      // der Giebel steht über das Dach hinaus und trägt helle Platten und ein Kreuz
      brett(b, [[-w / 2 - 0.2, traufe - 0.1], [0, first + 0.42], [w / 2 + 0.2, traufe - 0.1]], 0.62, r - 0.46, r + 0.12, FARBE.hell);
      b.at(0, 0, r - 0.17, 0, () => giebelblume(b, first + 0.3, 1.7));
    });
  }
}

/** Eine Seite der Glockenstube: zwei hohe Schallöffnungen, Uhr, Brüstung, Giebel. Auf allen vier Seiten gleich. */
function turmseite(b) {
  const { F, G, lod } = b;
  const { hell, stein, lamelle, tief, blatt, gold, sims, helm, alt, schraege } = FARBE;
  const n = lod ? 4 : 8;
  for (const s of [-1, 1]) {
    pfeiler(b, s * 2.65, 1.4, [[29.4, 0.44], [G4, 0.12]]);
    const x = s * 0.8;
    F.extrude(arch(x, 1.42, G3 + 0.3, 6.35, n, true), 0, 0.13, hell, { caps: 'f', holes: [arch(x, 0.96, G3 + 0.3, 6.05, n, true)], sides: !lod, bottom: true });
    F.extrude(arch(x, 0.98, G3 + 0.3, 6.07, n, true), 0, 0.016, lamelle, EBEN);
    if (!lod) for (let i = 0; i < 15; i++) F.rect(x, 24.2 + i * 0.3, 0.026, 0.92, 0.07, alt);
    F.frust(x, G3 + 0.26, 0, 1.36, 0.6, 1.1, 0.12, 1.05, tief, VORN);
  }
  F.rod([0, 24, 0.16], [0, 28, 0.16], 0.13, stein, { seg: lod ? 4 : 7 });
  F.box(0, 27.9, 0.12, 0.42, 0.42, 0.3, sims, VORN);
  if (!lod) F.box(0, 26, 0.12, 0.36, 0.16, 0.3, sims, VORN);
  // die Uhr: dunkles Blatt, goldene Ziffern und Zeiger
  const seg = lod ? 10 : 24;
  F.extrude(circle(1.2, seg, 0, 30.35), 0, 0.08, hell, { caps: 'f', sides: !lod, holes: [circle(0.97, seg, 0, 30.35)] });
  G.extrude(circle(0.98, seg, 0, 30.35), 0.03, 0.05, blatt, EBEN);
  b.at(0, 30.35, 0.056, 0, () => {
    for (let i = 0; i < 12; i++) if (!lod || i % 3 === 0) { const [u, v] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)]; strebe(b, u * 0.68, v * 0.68, u * 0.92, v * 0.92, gold, i % 3 ? 0.1 : 0.15); }
    strebe(b, -0.05, 0.03, 0.46, -0.24, gold, 0.13);
    b.at(0, 0, 0.012, 0, () => strebe(b, -0.1, -0.03, 0.62, 0.2, gold, 0.08));
  });
  if (!lod) for (let i = 0; i < 9; i++) F.box(-1.76 + i * 0.44, G4 - 0.34, 0.06, 0.24, 0.24, 0.12, hell, { skip: 'kt', bottom: true });
  // die Brüstung aus Stein mit ihren Vierpässen
  F.box(0, G4 + 0.4, -0.12, 4.1, 1.2, 0.2, stein, { skip: 'k' });
  F.rect(0, G4 + 0.55, -0.012, 3.9, 0.86, sims);
  for (const y of [G4 + 0.42, G4 + 1.42]) F.box(0, y, -0.06, 4.1, 0.14, 0.2, hell, VORN);
  for (let i = 0; i < 4; i++) {
    const x = -1.44 + i * 0.96;
    if (lod) { flach(b, [[0.4, 0], [0, 0.4], [-0.4, 0], [0, -0.4]], x, G4 + 0.98, 0.01, hell); continue; }
    F.extrude(circle(0.44, 12, x, G4 + 0.98), -0.01, 0.01, hell, { ...EBEN, holes: [circle(0.3, 12, x, G4 + 0.98)] });
    for (const a of [-1, 1]) flach(b, [[-0.3, -0.05], [0.3, -0.05], [0.3, 0.05], [-0.3, 0.05]].map(([u, v]) => [(u - a * v) * 0.7, (v + a * u) * 0.7]), x, G4 + 0.98, 0.014 + a * 0.002, hell);
  }
  // der spitze Giebel dahinter mit einem blinden Bogen und dem kleinen Fenster
  b.at(0, 0, -0.42, 0, () => {
    F.extrude([[-1.98, G4 + 0.3], [1.98, G4 + 0.3], [0, 38.2]], -0.3, 0, stein, { caps: 'f', sides: false });
    F.extrude(arch(0, 2.44, G4 + 0.3, 3.7, n, true), 0, 0.03, hell, { ...EBEN, holes: [arch(0, 2.14, G4 + 0.31, 3.46, n, true)] });
    F.box(0, G4 + 1.62, 0.02, 1.02, 0.6, 0.06, hell, VORN);
    F.rect(0, G4 + 1.72, 0.056, 0.8, 0.4, tief);
    brett(b, [[-2.1, G4 + 0.5], [0, 38.55], [2.1, G4 + 0.5]], 0.62, -0.2, 0.12, schraege);
    for (const s of [-1, 1]) {
      const p = [[s * 2.04, G4 + 0.42, -0.1], [s * 2.04, G4 + 0.42, -2.4], [0, 38.3, -2.4], [0, 38.3, -0.1]];
      b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), helm));
    }
  });
}
function turm(b) {
  const { F, lod } = b;
  const { stein, sims, hell, helm, alt, tief } = FARBE;
  F.box(0, 0, -K, 2 * K, G4 + 0.3, 2 * K, stein, { skip: 'tb' });
  // unten stehen die Pfeiler an den Ecken weit vor, nach oben werden sie flacher; an der Seite ragen sie weiter heraus als vorn
  const vorn = [[1.3, 1.12], [G1, 1], [13.6, 0.82], [G2, 0.74], [G3, 0.58], [G3 + 0.5, 0.44]];
  const seite = [[1.3, 1.52], [G1, 1.4], [13.6, 1.18], [G2, 1.1], [G3, 0.86], [G3 + 0.5, 0.44]];
  for (const [i, stufen] of [vorn, seite, null, seite].entries()) b.at(0, 0, -K, (i * Math.PI) / 2, () => b.at(0, 0, K, 0, () => {
    if (stufen) for (const s of [-1, 1]) pfeiler(b, s * 2.65, 1.4, stufen, [G1, G2, G3]);
    if (i === 0) for (const y of [G1, G2]) leiste(b, 0, y, 3.94, 0.26, 0.14, sims);
    else leiste(b, 0, G2, 3.94, 0.26, 0.14, sims);
    leiste(b, 0, G3, 3.94, 0.26, 0.14, sims);
    turmseite(b);
  }));
  // das Hauptgesims und darüber die vier Ecktürmchen
  F.box(0, G4, -K, 2 * K + 0.56, 0.2, 2 * K + 0.56, sims, { skip: 't', bottom: true });
  F.box(0, G4 + 0.2, -K, 2 * K + 0.8, 0.22, 2 * K + 0.8, sims, { bottom: true });
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) b.at(sx * 2.76, 0, -K + sz * 2.76, 0, () => {
    F.box(0, G4 + 0.42, 0, 1.24, 2.5, 1.24, stein, { skip: 'tb' });
    kreuzgiebel(b, 35.3, 1.42, 0.95);
    F.box(0, 35.4, 0, 0.84, 1.9, 0.84, hell, { skip: 'tb' });
    kreuzgiebel(b, 37.2, 1.02, 0.7);
    spitze(b, 37.4, 39.7, 0.72);
  });
  // hinter den Giebeln wird das Viereck zum Achteck: unten verwitterte Schrägen, oben wieder Sandstein
  const acht = a => chamfer(2 * a, 2 * a, a * (2 - Math.SQRT2), 0, -K);
  b.dach(() => loft(F, [[chamfer(5.3, 5.3, 0.05, 0, -K), G4 + 0.4], [acht(2.2), 37.7]], alt, { top: false }));
  loft(F, [[acht(2.14), 37.6], [acht(2.14), 39]], stein, { top: false });
  loft(F, [[acht(2.14), 38.98], [acht(2.42), 39.14], [acht(2.42), 39.32]], sims, { bottom: true });
  loft(F, [[acht(2.2), 39.32], [acht(2.2), 40.16]], stein, { top: false });
  loft(F, [[acht(2.32), 40.12], [acht(2.32), 40.32]], hell, { bottom: true });
  for (let i = 0; i < 8; i++) b.at(0, 0, -K, (i * Math.PI) / 4, () => { for (const x of lod ? [0] : [-0.56, 0, 0.56]) F.extrude(arch(x, lod ? 1.4 : 0.36, 39.4, 0.66, 4), 2.2, 2.212, tief, EBEN); });
  // der steinerne Helm mit der Kreuzblume
  loft(F, [[acht(1.5), 40.3], [acht(0.26), 48.5]], helm);
  if (!lod) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; const e = 1 / Math.cos(Math.PI / 8); const [u, v] = [Math.sin(a) * e, Math.cos(a) * e]; F.rod([u * 1.5, 40.32, -K + v * 1.5], [u * 0.26, 48.5, -K + v * 0.26], 0.07, hell, { seg: 4, r1: 0.04 }); }
  b.dach(() => {
    F.frust(0, 48.3, -K, 0.66, 0.66, 0.44, 0.44, 0.3, sims, { bottom: true });
    F.ball(0, 49, -K, 0.44, sims, { ws: lod ? 6 : 10, hs: lod ? 4 : 6 });
    if (!lod) for (let i = 0; i < 4; i++) F.ball(Math.sin((i * Math.PI) / 2) * 0.42, 49.05, -K + Math.cos((i * Math.PI) / 2) * 0.42, 0.22, sims, { ws: 6, hs: 4 });
    F.ball(0, 49.62, -K, 0.24, sims, { ws: 6, hs: 4 });
  });
  F.rod([0, 49.7, -K], [0, 50.7, -K], 0.035, FARBE.eisen, { seg: 3 });
}
/** Unten am Turm: Freitreppe, das Portal mit der blauen Tür, darüber das hohe Fenster und das Fensterpaar. */
function portal(b) {
  const { F, lod } = b;
  const { hell, stein, tuer, brett: leisten, stufe, gold, tief, eisen } = FARBE;
  const n = lod ? 4 : 10;
  lanzette(b, 0, 10, 1.34, 3.7, 0.26);
  for (const s of [-1, 1]) lanzette(b, s * 0.77, 17.5, 0.8, 3.3, 0.2, 3);
  const bogen = (w, h, z0, z1, farbe, o) => F.extrude(arch(0, w, 1.35, h, n, true), z0, z1, farbe, o);
  bogen(3.3, 6.1, 0, 0.16, stein, { caps: 'f', holes: [arch(0, 2.62, 1.36, 5.6, n, true)] });
  bogen(2.64, 5.62, 0, 0.1, hell, { caps: 'f', holes: [arch(0, 2.2, 1.36, 5.26, n, true)] });
  bogen(2.22, 5.28, 0, 0.02, hell, EBEN);
  F.rect(0, 1.36, 0.028, 1.72, 3.3, tief);
  // die Tür aus Brettern, darüber der Sturz und das Bogenfeld mit der goldenen Schrift
  F.rect(0, 1.36, 0.036, 1.6, 3.2, tuer);
  for (let i = 0; i < (lod ? 1 : 8); i++) F.rect(lod ? 0 : -0.7 + i * 0.2, 1.38, 0.042, lod ? 0.05 : 0.025, 3.16, leisten);
  if (!lod) F.box(0.1, 2.75, 0.06, 0.06, 0.24, 0.06, eisen, VORN);
  leiste(b, 0, 4.62, 2.36, 0.26, 0.16, hell);
  if (!lod) for (const [x, y, w] of [[-0.24, 5.62, 0.9], [0.08, 5.34, 1.24], [0.4, 5.12, 0.6]]) F.rect(x, y, 0.03, w, 0.09, gold);
  for (const s of [-1, 1]) {
    F.rod([s * 1.0, 1.6, 0.18], [s * 1.0, 4.5, 0.18], 0.09, hell, { seg: lod ? 4 : 7 });
    F.box(s * 1.0, 4.42, 0.16, 0.3, 0.24, 0.3, hell, VORN);
    F.box(s * 1.0, 1.36, 0.16, 0.3, 0.26, 0.3, hell, VORN);
  }
  if (!lod) F.box(-1.62, 3.6, 0.12, 0.2, 0.7, 0.16, gold, VORN);
  // sechs Stufen zwischen zwei Wangen
  const m = lod ? 3 : 6;
  const [weit, h] = [2.9, 1.35];
  const treppe = [[0, 0], [weit, 0]];
  for (let i = 0; i < m; i++) treppe.push([weit - (i * (weit - 0.9)) / m, ((i + 1) * h) / m], [weit - ((i + 1) * (weit - 0.9)) / m, ((i + 1) * h) / m]);
  treppe.push([0, h]);
  b.at(0, 0, 0, -Math.PI / 2, () => F.extrude(treppe, -1.93, 1.93, stufe));
  for (const s of [-1, 1]) {
    b.at(s * 2.06, 0, 0, 0, () => strebepfeiler(b, [[2.6, 0], [2.6, 0.36], [1.1, 1.52], [0, 1.52]], 0.3, stein));
    F.rod([s * 2.06, 2.3, 1.1], [s * 2.06, 1.2, 2.5], 0.035, eisen, { seg: 3 });
    if (!lod) for (const [y, z] of [[1.5, 1.14], [0.42, 2.46]]) F.rod([s * 2.06, y, z], [s * 2.06, y + 0.8, z], 0.03, eisen, { seg: 3 });
  }
}
/** Schiff, Kapellen, Seitenschiff und Querhaus hinter dem Turm. */
function schiff(b) {
  const { F, lod } = b;
  const { stein, sims, hell, schiefer, alt, rohr } = FARBE;
  const { x: r, z0, z1, traufe, first } = SCHIFF;
  F.extrude([[-r, 0], [r, 0], [r, traufe], [0, first - 0.1], [-r, traufe]], z1, z0, stein);
  const k = (first - traufe) / r;
  const dach = [[-r - 0.3, traufe - 0.3 * k + 0.06], [0, first + 0.06], [r + 0.3, traufe - 0.3 * k + 0.06], [r + 0.3, traufe - 0.3 * k - 0.12], [0, first - 0.09], [-r - 0.3, traufe - 0.3 * k - 0.12]];
  b.dach(() => F.extrude(outward(dach), z1 - 0.12, z0 - 0.4, schiefer, { caps: 'fb', bottom: true }), DACH);
  quergiebel(b, KAPELLE, r - 0.1);
  quergiebel(b, QUER, 0);
  for (const s of [-1, 1]) {
    // vorn neben dem Turm: die glatte Wand mit ihrem Eckpfeiler und dem Fallrohr
    b.at(0, 0, KAPELLE.z0, 0, () => {
      pfeiler(b, s * (KAPELLE.x - 0.45), 0.92, [[1.2, 1], [7.9, 0.9], [11.2, 0.62]], [7.9]);
      leiste(b, s * 6.9, 7.9, 6.2, 0.24, 0.13, sims);
      F.box(s * 7.3, 12.02, 0.18, 4.5, 0.16, 0.36, sims, VORN);
      F.box(s * 8.35, 0, 0.09, 0.14, 12.05, 0.14, rohr, { skip: 'kb' });
      // das Türmchen an der Ecke des Schiffs
      pfeiler(b, s * 5.9, 1.24, [[1.2, 0.92], [11.6, 0.8], [16, 0.62]], [7.9, 15.7]);
    });
    b.at(s * 5.9, 0, KAPELLE.z0, 0, () => {
      F.box(0, 15.2, 0, 1, 4, 1, stein, { skip: 'tb' });
      if (!lod) F.extrude(arch(0, 0.56, 16.6, 2.1, 6, true), 0.5, 0.512, sims, EBEN);
      F.box(0, 19, 0, 1.2, 0.24, 1.2, sims, { bottom: true });
      kreuzgiebel(b, 19.22, 1.06, 0.8);
      spitze(b, 19.5, 22.8, 0.8);
    });
    // zwischen Turm und Türmchen die verwitterte Mauer
    F.box(s * 4.46, 13.5, KAPELLE.z0 - 0.2, 2.16, 5.1, 0.5, alt, { skip: 'b' });
    b.dach(() => F.box(s * 4.5, 18.58, KAPELLE.z0 - 0.2, 2.3, 0.16, 0.66, sims, { bottom: true }));
  }
  // die Giebelseiten links und rechts
  for (const s of [-1, 1]) {
    const seite = (x, z, fn) => b.at(s * x, 0, z, (s * Math.PI) / 2, fn);
    seite(KAPELLE.x, (KAPELLE.z0 + KAPELLE.z1) / 2, () => {
      for (const q of [-1, 1]) pfeiler(b, q * 2.7, 0.9, [[1.2, 1.1], [7.9, 1], [11.4, 0.7]], [7.9]);
      leiste(b, 0, 7.9, 4.5, 0.24, 0.13, sims);
      lanzette(b, 0, 2.7, 1.05, 3.6, 0.22, 5);
      F.extrude(arch(0, 3.3, 8.5, 5.4, lod ? 4 : 8, true), 0, 0.06, hell, { caps: 'f', holes: [arch(0, 2.9, 8.52, 5.05, lod ? 4 : 8, true)], bottom: true });
      lanzette(b, 0, 9.1, 1.2, 3.4, 0.24, 7);
    });
    seite(QUER.x, (QUER.z0 + QUER.z1) / 2, () => {
      for (const q of [-1, 0, 1]) pfeiler(b, q * 3.89, 0.9, [[1.2, 1.1], [8, 1], [q ? 13.4 : 12.4, 0.66]], [8]);
      for (const q of [-1, 1]) {
        leiste(b, q * 2.02, 8, 3.1, 0.24, 0.13, sims);
        lanzette(b, q * 2.02, 2.7, 1.1, 3.8, 0.24, 9 + q);
        F.extrude(arch(q * 2.02, 2.8, 8.6, 5.2, lod ? 4 : 8), 0, 0.06, hell, { caps: 'f', holes: [arch(q * 2.02, 2.44, 8.62, 5, lod ? 4 : 8)], bottom: true });
        lanzette(b, q * 2.02, 9.2, 1.4, 3.5, 0.26, 12 + q);
      }
      // oben im Giebel das runde Fenster
      F.extrude(circle(0.82, lod ? 8 : 16, 0, 15.6), 0, 0.08, hell, { caps: 'f', holes: [circle(0.56, lod ? 8 : 16, 0, 15.6)] });
      b.G.extrude(circle(0.57, lod ? 8 : 16, 0, 15.6), 0.012, 0.024, FARBE.blei, EBEN);
    });
    // das niedrige Seitenschiff mit seinem Pultdach, darüber das Fenster des hohen Schiffs
    const { x, z0: a, z1: e, traufe: t, oben } = SEITE;
    const m = (a + e) / 2;
    seite(x, m, () => {
      F.rect(0, 0, 0, a - e, t, stein);
      F.box(0, t - 0.22, 0.14, a - e, 0.2, 0.3, sims, VORN);
      for (const q of [-1, 1]) lanzette(b, q * 0.62, 2.7, 0.72, 2.9, 0.16, 15 + q);
      leiste(b, 0, 2, a - e, 0.18, 0.1, hell);
    });
    const p = [[s * (x + 0.36), t - 0.06, a], [s * (x + 0.36), t - 0.06, e], [s * r, oben, e], [s * r, oben, a]];
    b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), schiefer), DACH);
    seite(r, m, () => {
      F.extrude(arch(0, 2.5, oben + 0.1, 4.6, lod ? 4 : 8), 0, 0.06, hell, { caps: 'f', holes: [arch(0, 2.16, oben + 0.12, 4.4, lod ? 4 : 8)] });
      lanzette(b, 0, oben + 0.9, 1, 2.5, 0.2, 18);
    });
  }
}

// ---- Das weiße Haus mit der breiten Gaube -------------------------------------------------------------------------------------------------------
/** Sprossenfenster in weißem Rahmen, Fuß bei y. */
function sprossen(b, x, y, w, h, z = 0, wo = 0) {
  const { F, G, lod } = b;
  F.box(x, y - 0.1, z + 0.03, w + 0.2, h + 0.2, 0.08, FARBE.rahmen, VORN);
  G.rect(x, y, z + 0.076, w, h, FARBE.glas, { licht: b.brennt(wo + x, y) });
  F.rect(x, y, z + 0.084, 0.08, h, FARBE.rahmen);
  if (!lod) for (const k of [1, 2]) F.rect(x, y + (k * h) / 3, z + 0.082, w, 0.04, FARBE.rahmen);
}
const [WB, WT, WTR, WFI] = [9.6, 10, 7.9, 12.5]; // Breite, Tiefe, Traufe, First
const [CB, CT, CTR, CFI] = [10.6, 10, 8.4, 13.3];
/** Dach mit dem First längs zum Platz über x0 bis x1, die Vorderwand bei z = 0, t tief. */
function laengsdach(b, x0, x1, t, traufe, first, aus, farbe) {
  const k = (first - traufe) / (t / 2);
  const p = [[-aus, traufe - aus * k], [t / 2, first], [t + aus, traufe - aus * k], [t + aus, traufe - aus * k - 0.18], [t / 2, first - 0.18], [-aus, traufe - aus * k - 0.18]];
  b.at(0, 0, 0, Math.PI / 2, () => b.dach(() => b.F.extrude(outward(p), x0, x1, farbe, { bottom: true }), DACH));
}
function weissesHaus(b) {
  const { F, lod } = b;
  const { weiss, sockel, graudach, gaube, rollo, rinne, rahmen, kante } = FARBE;
  b.at(0, 0, 0, Math.PI / 2, () => F.extrude([[0, 0], [WT, 0], [WT, WTR], [WT / 2, WFI - 0.26], [0, WTR]], 0, WB, weiss));
  F.box(WB / 2, 0, 0.03, WB - 0.04, 1.25, 0.1, sockel, { skip: 'kb' });
  leiste(b, WB / 2, 4.36, WB - 0.02, 0.16, 0.08, mix(weiss, FASSADE.kiesel, 0.4));
  for (const x of [2.2, 3.75, 5.85, 7.4]) {
    sprossen(b, x, 5.55, 0.86, 1.24, 0, 20);
    leiste(b, x, 5.32, 1.14, 0.09, 0.14, mix(weiss, FASSADE.kiesel, 0.5));
    // unten sind die Rollläden halb herunter
    sprossen(b, x, 2.05, 0.86, 1.5, 0, 26);
    F.rect(x, 2.9, 0.1, 0.9, 0.68, rollo);
  }
  laengsdach(b, -0.14, WB + 0.02, WT, WTR + 0.14, WFI, 0.34, graudach);
  F.box(WB / 2, WTR - 0.34, 0.42, WB + 0.06, 0.13, 0.14, rinne, { bottom: true });
  // die breite Gaube: rotbraune Platten, zwei weiße Fenster, ein flaches Schleppdach
  const [g0, g1, gz] = [1.35, WB - 0.9, -0.75];
  F.box((g0 + g1) / 2, 8.5, gz - 1.6, g1 - g0, 2.25, 3.2, gaube, { skip: 'btk' });
  if (!lod) for (let i = 1; i < 8; i++) F.rect((g0 + g1) / 2, 8.5 + i * 0.28, gz + 0.012, g1 - g0, 0.025, mix(gaube, HOLZ.schwarz, 0.35));
  for (const x of [g0 + 2, g1 - 1.9]) sprossen(b, x, 9.16, 1.35, 1.1, gz + 0.01, 30);
  const p = [[g0 - 0.25, 10.68, gz + 0.45], [g1 + 0.25, 10.68, gz + 0.45], [g1 + 0.25, 11.96, -4.35], [g0 - 0.25, 11.96, -4.35]];
  b.dach(() => F.quad(...p, graudach), DACH);
  F.quad(...[...p].reverse().map(([x, y, z]) => [x, y - 0.1, z]), kante);
  F.box((g0 + g1) / 2, 10.56, gz + 0.46, g1 - g0 + 0.54, 0.16, 0.1, rinne, { bottom: true });
  for (const x of [g0 - 0.24, g1 + 0.24]) b.at(x, 0, 0, Math.PI / 2, () => F.extrude(outward([[-gz - 0.45, 10.72], [4.35, 12], [4.35, 11.83], [-gz - 0.45, 10.55]]), -0.03, 0.03, rinne));
  F.box(0.16, 1.25, 0.08, 0.1, WTR - 1.6, 0.1, rahmen, { skip: 'ktb' });
}

// ---- Das Eckhaus unter dem roten Dach -----------------------------------------------------------------------------------------------------------
const ECKE = [[0, 0], [CB, 0], [CB + 2.2, -2.6], [CB + 2.2, -CT], [0, -CT]]; // von oben: rechts knickt die Wand mit der Gasse ab
function eckhaus(b) {
  const { F, lod } = b;
  const { putz, rotdach, laden, rinne, rahmen, markise, tief, schiefer, eisen, kante, sockel } = FARBE;
  const ring = (e, y, links = 0) => { const q = [[links, e], [CB + e * 0.45, e], [CB + 2.2 + e, -2.6 + e * 0.5], [CB + 2.2 + e, -CT - e], [links, -CT - e]]; return [e ? q : ECKE, y]; };
  loft(F, [ring(0, 0), ring(0, CTR - 0.05)], putz, { top: false });
  loft(F, [ring(0.1, CTR - 0.42, -0.02), ring(0.34, CTR - 0.16, -0.02), ring(0.34, CTR, -0.02)], rahmen, { bottom: true, top: false });
  loft(F, [ring(0.5, CTR - 0.05, -0.04), ring(0.5, CTR + 0.1, -0.04)], rinne, { bottom: true, top: false });
  // das Dach: vorn und hinten steil, rechts abgewalmt; links stößt es an das weiße Haus
  const [zf, x1] = [-CT / 2, CB - 1.6];
  const [A, B, C, D, E] = ring(0.44, 0)[0].map(([x, z]) => [x, CTR + 0.06, z]);
  const [L, R] = [[0, CFI, zf], [x1, CFI, zf]];
  b.dach(() => { F.quad(A, B, R, L, rotdach); F.tri(B, C, R, rotdach); F.tri(C, D, R, rotdach); F.quad(D, E, L, R, rotdach); }, DACH);
  F.tri(A, L, E, putz); // Das Wandstück darunter ist bereits im Mauerring enthalten.
  b.dach(() => { for (const [p, q] of [[B, R], [C, R]]) F.rod([p[0], p[1] + 0.04, p[2]], [q[0], q[1] + 0.02, q[2]], 0.1, mix(rotdach, FASSADE.lehm, 0.3), { seg: 4 }); F.rod([0, CFI, zf], [x1, CFI, zf], 0.12, mix(rotdach, FASSADE.lehm, 0.3), { seg: 4 }); });
  // zwei Gauben mit Schiefer an den Wangen
  const steil = (CFI - CTR) / (0.44 - zf);
  const gaube = (x, y, w, h) => {
    const z = 0.44 - (y - CTR) / steil - 0.02;
    const t = (h + 0.2) / steil;
    F.box(x, y - 0.1, z + 0.12 - t / 2, w + 0.7, h + 0.34, t, schiefer, { skip: 'btk' });
    sprossen(b, x, y + 0.1, w, h - 0.05, z + 0.12, 34);
    const p = [[x - w / 2 - 0.55, y + h + 0.24, z + 0.5], [x + w / 2 + 0.55, y + h + 0.24, z + 0.5], [x + w / 2 + 0.55, y + h + 0.52, z - t - 0.3], [x - w / 2 - 0.55, y + h + 0.52, z - t - 0.3]];
    b.dach(() => F.quad(...p, rotdach), DACH);
    F.quad(...[...p].reverse().map(([a, c, d]) => [a, c - 0.09, d]), rahmen);
    F.box(x, y + h + 0.12, z + 0.5, w + 1.14, 0.16, 0.1, rinne, { bottom: true });
  };
  gaube(3, 9.5, 1.3, 1.15); gaube(7, 9.5, 1.3, 1.15);
  // im ersten Stock drei Fenster hinter geschlossenen grauen Läden
  const laeden = (x, y, w, h) => {
    leiste(b, x, y - 0.14, w + 0.3, 0.13, 0.14, mix(laden, HOLZ.grau, 0.4));
    for (const s of [-1, 1]) {
      F.box(x + (s * w) / 4, y, 0.04, w / 2 - 0.03, h, 0.07, laden, VORN);
      for (let i = 0; i < (lod ? 2 : 12); i++) F.rect(x + (s * w) / 4, y + 0.1 + ((h - 0.16) * i) / (lod ? 2 : 12), 0.082, w / 2 - 0.2, lod ? 0.07 : 0.05, mix(laden, FASSADE.stahl, 0.45));
      if (!lod) for (const q of [0.24, h - 0.3]) F.rect(x + s * (w / 2 - 0.08), y + q, 0.088, 0.2, 0.06, eisen);
    }
  };
  for (const x of [2.15, 5.3, 8.5]) laeden(x, 5.15, 1.5, 1.75);
  b.at(CB + 1.1, 0, -1.3, Math.atan2(2.6, 2.2), () => {
    laeden(0, 5.15, 1.3, 1.75);
    leiste(b, 0, 3.9, 3.3, 0.13, 0.09, eisen);
    for (const s of [-1, 1]) { F.extrude(flachbogen(s * 0.82, 1.36, 0.22, 3.14, 0.22, lod ? 3 : 6), 0, 0.07, eisen, { caps: 'f' }); b.G.extrude(flachbogen(s * 0.82, 1.1, 0.3, 2.92, 0.18, lod ? 3 : 6), 0.07, 0.082, FARBE.glas, { ...EBEN, licht: b.brennt(40 + s, 1) }); }
  });
  leiste(b, CB / 2, 3.9, CB - 0.02, 0.13, 0.09, eisen);
  // unten die Ladenfront unter der Markise, rechts die Tür in ihrem flachen Bogen
  F.box(CB / 2, 0, 0.02, CB - 0.02, 0.24, 0.08, sockel, { skip: 'kb' });
  F.rect(4.1, 0.26, 0.012, 7.7, 2.76, tief);
  for (const [x, w] of [[1.3, 1.7], [5.4, 1.3], [6.9, 1.4]]) b.G.rect(x, 0.5, 0.02, w, 2.3, FARBE.glas, { licht: b.brennt(44 + x, 1) });
  F.box(3.5, 0.26, 0.05, 1.1, 2.5, 0.08, rahmen, VORN);
  b.G.rect(3.5, 1.1, 0.096, 0.8, 1.5, FARBE.glas, { licht: true });
  for (const x of [2.35, 4.6, 6.15, 7.8]) F.box(x, 0.26, 0.04, 0.12, 2.76, 0.08, rahmen, VORN);
  F.extrude(flachbogen(9.3, 1.9, 0.22, 3.24, 0.24, lod ? 3 : 6), 0, 0.09, eisen, { caps: 'f' });
  b.G.extrude(flachbogen(9.3, 1.6, 0.3, 3, 0.2, lod ? 3 : 6), 0.09, 0.102, FARBE.glas, { ...EBEN, licht: true });
  if (!lod) for (const x of [8.8, 9.3, 9.8]) F.rect(x, 0.3, 0.11, 0.07, 2.7, eisen);
  const [m0, m1] = [[3.55, 0.06], [2.72, 2.1]]; // Höhe und Abstand der Markise an der Wand und vorn
  b.dach(() => F.quad([0.3, m1[0], m1[1]], [8.1, m1[0], m1[1]], [8.1, m0[0], m0[1]], [0.3, m0[0], m0[1]], markise));
  F.quad([8.1, m1[0] - 0.05, m1[1]], [0.3, m1[0] - 0.05, m1[1]], [0.3, m0[0] - 0.05, m0[1]], [8.1, m0[0] - 0.05, m0[1]], markise);
  F.box(4.2, m1[0] - 0.34, m1[1] + 0.02, 7.86, 0.36, 0.05, kante, { bottom: true });
  for (const x of [0.32, 8.08]) b.at(x, 0, 0, -Math.PI / 2, () => F.extrude(outward([[m0[1], m0[0] + 0.03], [m0[1], m0[0] - 0.09], [m1[1] + 0.01, m1[0] - 0.09], [m1[1] + 0.01, m1[0] + 0.03]]), -0.03, 0.03, kante));
  F.box(-0.06, 0.2, 0.18, 0.12, CTR - 0.4, 0.12, rinne, { skip: 'tb' });
}

// ---- Das Fachwerkhaus ---------------------------------------------------------------------------------------------------------------------------
const FH = 4.1; // halbe Breite des Giebels
const FT = 11; // Tiefe
const [EG, OG, TRAUFE, WALM, FIRST] = [0.55, 3.3, 6.3, 10.3, 12.2];
/** Fenster im Fachwerk: ockerfarbener Rahmen, weiße Flügel. gitter: schmiedeeisernes Gitter davor. */
function fachfenster(b, x, y, w, h, { gitter = false, wo = 0 } = {}) {
  const { F, G, lod } = b;
  F.box(x, y - 0.12, 0.04, w + 0.24, h + 0.24, 0.1, gitter ? FARBE.balken : FARBE.gewaende, VORN);
  F.rect(x, y, 0.096, w, h, gitter ? FARBE.eisen : FARBE.rahmen);
  for (const s of [-1, 1]) G.rect(x + (s * w) / 4, y + 0.06, 0.104, w / 2 - 0.1, h - 0.12, FARBE.glas, { licht: b.brennt(wo + x, y) });
  if (lod) return;
  if (gitter) { for (let i = 0; i < 5; i++) F.box(x - w / 2 + 0.06 + (i * (w - 0.12)) / 4, y, 0.17, 0.035, h, 0.035, FARBE.eisen, { skip: 'k' }); for (const q of [0.15, h * 0.55, h - 0.15]) F.box(x, y + q, 0.17, w, 0.035, 0.035, FARBE.eisen, { skip: 'k' }); } else for (const q of [0.4, 0.7]) F.rect(x, y + h * q, 0.11, w, 0.035, FARBE.rahmen);
}
function fachwerkhaus(b) {
  const { F, lod } = b;
  const { balken, gefach, fuss, biber, ort, rinne, knauf } = FARBE;
  const k = (WALM - TRAUFE) / (FH - 1.95); // so steil ist das Dach zwischen Traufe und Walm
  // der Giebel: unten gerade Wände, oben schräg bis unter den kleinen Walm. Er knickt wie das Dach, sonst ragt er dort 3 cm heraus
  const knick = [FH - 0.62, TRAUFE + 1.0];
  const giebel = [[-FH, 0], [FH, 0], [FH, TRAUFE], knick, [1.95, WALM], [-1.95, WALM], [-knick[0], knick[1]], [-FH, TRAUFE]];
  F.extrude(giebel, -FT, 0, gefach);
  F.box(0, 0, -FT / 2 + 0.03, 2 * FH + 0.1, EG, FT + 0.06, fuss, { skip: 'b' });
  const w = 0.2;
  // Die Stirnseiten von Pfosten und Riegeln enden 2 cm vor der benachbarten Wand.
  const ende = FH - 0.02;
  const aussen = ende - w / 2;
  const P1 = (x, y0, y1) => pfosten(b, x, y0, y1, balken, w);
  const R1 = (x0, x1, y, h = 0.2) => riegel(b, x0, x1, y, h, balken, 0.06);
  const S1 = (x0, y0, x1, y1) => b.at(0, 0, 0.012, 0, () => strebe(b, x0, y0, x1, y1, balken, 0.18));
  // Erdgeschoss
  for (const x of [-aussen, -1.75, -1.15, 0.55, 1.05, 2.85, aussen]) P1(x, EG, OG);
  R1(-1.75, -1.15, 1.9); R1(2.85, 4, 1.9); R1(-4, -3.2, 1.9); R1(0.55, 1.05, 1.9);
  if (!lod) { P1(3.4, 1.95, OG); S1(3, 0.6, 3.6, 1.9); }
  for (const x of [-2.5, -0.3, 1.95]) fachfenster(b, x, 1.25, 0.98, 1.6, { gitter: true, wo: 50 });
  // Obergeschoss: links ein Fenster, in der Mitte zwei
  R1(-ende, ende, OG - 0.1, 0.24); R1(-ende, ende, OG + 0.36, 0.16);
  for (const x of [-aussen, -3.25, -2.02, -1.35, -0.55, 2.38, 3.1, aussen]) P1(x, OG + 0.4, TRAUFE - 0.15);
  for (const [a, e] of [[-4, -3.25], [-2.02, -1.35], [-1.35, -0.55], [2.38, 3.1], [3.1, 4]]) { R1(a, e, 4.5, 0.17); if (!lod) R1(a, e, 5.35, 0.17); }
  R1(-3.25, -2.02, 4.3, 0.17); R1(-0.55, 2.38, 4.3, 0.17);
  S1(3.9, 3.7, 3.2, 5.4); S1(-3.9, 3.7, -3.4, 5.4);
  fachfenster(b, -2.63, 4.55, 0.86, 1.42, { wo: 54 });
  for (const x of [0.32, 1.5]) fachfenster(b, x, 4.55, 0.9, 1.5, { wo: 54 });
  if (!lod) for (const x of [-2.9, 0.4, 1.4]) P1(x, OG + 0.42, 4.3);
  // im Giebel
  const breit = y => FH - (y - TRAUFE) / k - 0.12;
  R1(-ende, ende, TRAUFE - 0.2, 0.26);
  for (const y of [7.6, 9]) R1(-breit(y + 0.2), breit(y + 0.2), y, 0.2);
  R1(-1.95, 1.95, WALM - 0.24, 0.24);
  for (const x of [-1.9, -0.75, 0.15, 1.3]) P1(x, TRAUFE, x < -1.5 ? 8.6 : WALM - 0.2);
  S1(-3.3, 6.4, -2.6, 7.6); S1(3.3, 6.4, 2.5, 7.6); S1(-2.3, 7.75, -1.5, 9); S1(2.5, 7.75, 1.7, 9);
  if (!lod) { P1(2.05, TRAUFE, 8.2); P1(-2.6, TRAUFE, 7.6); S1(1.65, 9.2, 1.35, 10); S1(-1.65, 9.2, -1.35, 10); }
  fachfenster(b, -0.3, 8.1, 0.62, 0.95, { wo: 58 });
  // die lange Seite nach rechts, links ist sie glatt
  b.at(FH, 0, -FT / 2, Math.PI / 2, () => {
    const h = FT / 2 - 0.02;
    R1(-h, h, OG - 0.1, 0.24); R1(-h, h, OG + 0.36, 0.16); R1(-h, h, TRAUFE - 0.2, 0.2);
    for (const x of [-h + 0.1, -4.3, -3.7, -1.86, -1.2, 0.1, 1.4, 2, 3.8, 4.6, h - 0.1]) { P1(x, OG + 0.4, TRAUFE - 0.15); if (!lod || Math.round(x) % 2) P1(x, EG, OG); }
    for (const [a, e] of [[-h, -3.7], [-1.86, 2], [3.8, h]]) { R1(a, e, 4.5, 0.17); R1(a, e, 1.9, 0.17); }
    S1(-5.2, 3.7, -4.6, 6.1); S1(5.2, 3.7, 4.7, 6.1);
    fachfenster(b, -2.78, 4.5, 1.5, 1.45, { wo: 60 });
    fachfenster(b, 2.9, 4.5, 1.5, 1.45, { wo: 62 });
    fachfenster(b, -2.78, 1.3, 1.4, 1.4, { gitter: true, wo: 64 });
  });
  // das Dach: unten flacher, dann steil bis zum First, vorn der kleine Walm
  const [aus, vor] = [0.42, 0.3];
  const unten = TRAUFE - 0.12;
  b.dach(() => {
    for (const s of [-1, 1]) {
      const q = (...p) => F.quad(...(s > 0 ? p : [...p].reverse()), biber);
      const [t0, t1, t2] = [[s * (FH + aus), unten], [s * knick[0], knick[1] + 0.12], [s * 2.02, WALM + 0.12]];
      q([...t0, vor], [...t0, -FT - vor], [...t1, -FT - vor], [...t1, vor]);
      q([...t1, vor], [...t1, -FT - vor], [...t2, -FT - vor], [...t2, vor]);
      const oben = [0, FIRST, -1.75];
      q([...t2, vor], [...t2, -FT - vor], [0, FIRST, -FT - vor], oben);
      if (s > 0) F.tri([-2.02, WALM + 0.12, vor], [2.02, WALM + 0.12, vor], oben, biber);
    }
  }, DACH);
  b.at(0, 0, -FT - vor + 0.02, Math.PI, () => F.extrude([[-FH - aus + 0.1, unten], [FH + aus - 0.1, unten], [knick[0] - 0.04, knick[1]], [1.98, WALM], [0, FIRST - 0.12], [-1.98, WALM], [-knick[0] + 0.04, knick[1]]], -0.3, 0, gefach, { caps: 'fb', bottom: true }));
  // die hellen Bretter unter der Dachkante, Rinne und der Tonschmuck am First
  brett(b, [[-FH - aus, unten + 0.05], [-knick[0], knick[1] + 0.08], [-2.02, WALM + 0.08], [2.02, WALM + 0.08], [knick[0], knick[1] + 0.08], [FH + aus, unten + 0.05]], 0.26, 0.1, vor + 0.03, ort);
  for (const s of [-1, 1]) F.box(s * (FH + aus + 0.02), unten - 0.1, -FT / 2, 0.14, 0.14, FT + 0.5, rinne, { bottom: true });
  b.dach(() => { F.box(0, FIRST - 0.06, -FT / 2 - 0.9, 0.24, 0.14, FT - 1.6, mix(biber, FASSADE.lehm, 0.3)); F.frust(0, FIRST, -1.75, 0.22, 0.3, 0.1, 0.1, 0.55, knauf); });
}

const [SK, SH] = [0.8, 0.9];
export const stadtkircheLangen = quader(bauwerk(46.6, 18.6, 40.6, b => {
  platzpflaster(b.F, -23.2, 23.2, 0, -19.6);
  b.xf([-13.7, 0, 0], [0, 0, 0], SK, () => { turm(b); portal(b); schiff(b); });
  b.xf([-3.9, 0, 0], [0, 0, 0], SH, () => {
    weissesHaus(b);
    b.at(WB, 0, 0.12, 0, () => eckhaus(b));
  });
  b.xf([19.2, 0, 0], [0, 0, 0], SH, () => fachwerkhaus(b));
}), FARBE.stein, FARBE.hell);

// Palermo, die Piazza Pretoria, wie man sie hinter der Fontana Pretoria sieht: links San Giuseppe dei Teatini mit der gelb-grünen
// Kuppel und den kleinen Kuppeln über den Kapellen, rechts der Palazzo Guggino-Chiaramonte Bordonaro mit seinen Balkonen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Vorderwand des Palasts steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward, spire } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { flach, oval, raute } from './ortsbild-landsberg.js';
import { bruestung } from './ortsbild-graz.js';

const FARBE = {
  wand: mix(STEIN.sandstein, FASSADE.muschel, 0.5), marmor: mix(FASSADE.blech, FASSADE.kiesel, 0.5), hell: mix(FASSADE.kalk, FASSADE.kiesel, 0.4), docke: mix(STEIN.hellsand, FASSADE.kalk, 0.4), schiff: mix(FASSADE.kalk, STEIN.gelbsand, 0.35), streifen: mix(FASSADE.travertin, FASSADE.kiesel, 0.4),
  ziegel: mix(DECKE.moench, DECKE.braun, 0.55), attika: mix(DECKE.terra, STEIN.tuff, 0.6), kupfer: mix(DECKE.terra, DECKE.braun, 0.6), haube: mix(DECKE.braun, DECKE.zinn, 0.35), glasur: mix(LACK.tuerkis, LACK.tanne, 0.45), topf: mix(DECKE.terra, STEIN.tufflicht, 0.4), blei: mix(DECKE.zinn, DECKE.blech, 0.35),
  trommel: mix(STEIN.sandstein, FASSADE.lehm, 0.3), saeule: mix(FASSADE.creme, STEIN.hellsand, 0.4), gesims: mix(STEIN.gelbsand, FASSADE.lehm, 0.25), gelb: mix(LACK.sonne, STEIN.hellsand, 0.3), gruen: mix(LACK.tuerkis, LACK.tanne, 0.35), rippe: mix(LACK.taube, DECKE.schiefer, 0.5), kugel: mix(DECKE.kupfer, LACK.ocker, 0.28),
  putz: mix(FASSADE.kiesel, FASSADE.creme, 0.35), weiss: mix(FASSADE.kiesel, FASSADE.weiss, 0.85), oben: mix(FASSADE.creme, STEIN.hellsand, 0.3), ocker: mix(STEIN.gelbsand, LACK.ocker, 0.1), grau: mix(FASSADE.muschel, FASSADE.zink, 0.5), zier: mix(FASSADE.duene, FASSADE.creme, 0.5), relief: mix(FASSADE.muschel, FASSADE.kalk, 0.4),
  laden: mix(HOLZ.honig, DECKE.orange, 0.45), braun: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.5), lamelle: mix(FASSADE.muschel, HOLZ.grau, 0.5), fuge: mix(HOLZ.laerche, HOLZ.schwarz, 0.4), salbei: mix(LACK.salbei, HOLZ.gruen, 0.4), tor: mix(LACK.ocker, HOLZ.honig, 0.35), rollo: mix(FASSADE.blech, LACK.taube, 0.5), blende: mix(LACK.weinrot, LACK.geranie, 0.4),
  porphyr: mix(STEIN.tuff, FASSADE.rosenstein, 0.45), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.35), eisen: mix(P.darkMetal, P.ink, 0.5), rohr: mix(HOLZ.teer, FASSADE.muschel, 0.35), rahmen: mix(FASSADE.weiss, FASSADE.kiesel, 0.4),
};
const FLACH = { caps: 'f', sides: false };

/** Rechteck a0..a1 quer und z0..z1 tief als Grundriss. */
const feld = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Bogenband über einem Fenster, w breit, unten bei y: 'bogen' flach gewölbt, sonst als Giebel. */
function band(w, y, h, d, bogen, n) {
  const aussen = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1; aussen.push([(t * w) / 2, y + h * (bogen ? Math.sqrt(1 - t * t * 0.86) - 0.374 : 1 - Math.abs(t)) / (bogen ? 0.626 : 1)]); }
  return outward([...aussen, ...aussen.map(([p, q]) => [p * 0.97, q - d]).reverse()]);
}

// ==== San Giuseppe dei Teatini =============================================================================================================
const KZ = -2.2; // so weit steht die Kirche hinter dem Palast
const [QX, QB] = [-20.75, 7]; // Querhaus: Mitte und halbe Breite
const KD = 18.6; // Tiefe der Kirche
const [LINKS, RECHTS] = [QX + QB, 4.4]; // das Langhaus, sein Ende steckt im Palast
const JOCH = 4.5;
const [GURT, KANTE, TRAUF] = [12.1, 23, 20.1]; // Gesims unten, Gesims am Querhaus, Traufe am Langhaus
const RUECK = -6.2; // die Wand des Mittelschiffs hinter den Kapellen

/** Pfeilerpaar oder einzelner Pfeiler aus grauem Marmor, von y0 bis y1. */
function pilaster(b, x, y0, y1, w, z = 0.09) {
  b.F.box(x, y0, z / 2, w, y1 - y0, z, FARBE.marmor, { skip: 'kb' });
}
/** Geschwungenes Kapitell aus zwei Rollen. */
function kapitell(b, x, y) {
  const { F, lod } = b;
  if (lod) return void F.box(x, y, 0.12, 1.06, 0.9, 0.26, FARBE.hell, { skip: 'k', bottom: true });
  F.box(x, y, 0.1, 0.96, 0.72, 0.22, FARBE.hell, { skip: 'k', bottom: true });
  F.box(x, y + 0.7, 0.13, 1.16, 0.2, 0.3, FARBE.hell, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.extrude(circle(0.2, 8).map(([p, q]) => [x + s * 0.38 + p, y + 0.5 + q]), 0.1, 0.3, FARBE.hell, { caps: 'f' });
}
/** Eine Seite des Querhauses mit Pfeilern und dem großen Fenster. */
function querwand(b) {
  const { F, G, lod } = b;
  const { hell, marmor, glas, tief } = FARBE;
  for (const s of [-1, 1]) {
    for (const x of [4.95, 6.45]) {
      pilaster(b, s * x, 2.3, 11.2, 0.86);
      F.box(s * x, 0, 0.08, 1, 2.3, 0.16, marmor, { skip: 'kb' });
      pilaster(b, s * x, 13.5, 20.45, 0.84);
      F.box(s * x, 13.5, 0.09, 1.06, 0.36, 0.2, hell, { skip: 'k' });
      kapitell(b, s * x, 20.45);
      F.rect(s * x, 21.98, 0.03, 0.7, 0.66, marmor);
      if (!lod) F.rect(s * x, 22.08, 0.042, 0.48, 0.46, hell);
    }
    F.box(s * 5.7, 12.3, 0.1, 2.7, 1.2, 0.22, marmor, { skip: 'kb' });
  }
  F.box(0, 2.1, 0.06, 13.82, 0.26, 0.16, marmor, { skip: 'k', bottom: true });
  for (const x of [-3, 0.1, 3.1]) { F.rect(x, 0.96, 0.02, 1.06, 0.96, tief); if (!lod) for (let i = 0; i < 4; i++) F.rect(x + (i - 1.5) * 0.24, 0.96, 0.034, 0.04, 0.96, marmor); }
  // das Fenster in seinem Rahmen mit Ohren und Schlussstein
  F.extrude(flachbogen(0, 3.3, 15.05, 5.65, 0.42, lod ? 4 : 8), 0, 0.16, hell, { caps: 'f', bottom: true });
  for (const s of [-1, 1]) { F.box(s * 1.72, 19.1, 0.08, 0.34, 1.2, 0.14, hell, { skip: 'k', bottom: true }); F.box(s * 1.42, 14.76, 0.1, 0.72, 0.36, 0.2, hell, { skip: 'k', bottom: true }); }
  F.box(0, 15.3, 0.16, 2.8, 0.3, 0.3, hell, { skip: 'k', bottom: true });
  G.extrude(flachbogen(0, 2.16, 15.7, 4.3, 0.34, lod ? 4 : 8), 0.16, 0.172, glas, { ...FLACH, licht: b.brennt(0, 15) });
  F.box(0, 20.1, 0.14, 0.46, 0.76, 0.28, hell, { skip: 'k', bottom: true });
  if (lod) return;
  for (const x of [-0.54, 0, 0.54]) F.rect(x, 15.72, 0.186, x ? 0.04 : 0.09, 4.1, marmor);
  for (let i = 0; i < 6; i++) F.rect(0, 16.3 + i * 0.6, 0.188, 2.14, i === 3 ? 0.1 : 0.04, marmor);
}
/** Das Portal „Maria und Josef“: zwei Säulen, Inschrift, gesprengter Giebel, darüber ein Fenster mit eigenem Giebel. */
function portal(b) {
  const { F, lod } = b;
  const { hell, marmor, tief, salbei } = FARBE;
  F.box(0, 0, 0.3, 4, 0.62, 0.7, marmor, { skip: 'kb' });
  F.box(0, 0.6, 0.08, 3.5, 4.1, 0.2, marmor, { skip: 'kb' });
  F.rect(0, 0.62, 0.2, 1.94, 3.5, salbei);
  if (!lod) {
    F.rect(0, 0.62, 0.212, 0.05, 3.5, tief);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.rect(s * 0.48, 0.86 + i * 1.1, 0.214, 0.6, 0.84, FARBE.rippe);
  }
  for (const s of [-1, 1]) {
    F.box(s * 1.38, 0.6, 0.28, 0.6, 0.4, 0.5, hell, { skip: 'kb' });
    F.cyl(s * 1.38, 0.98, 0.3, 0.23, 0.2, 3, hell, { seg: lod ? 5 : 10 });
    F.box(s * 1.38, 3.96, 0.28, 0.56, 0.3, 0.5, hell, { skip: 'k', bottom: true });
    F.extrude(outward([[s * 1.95, 5.2], [s * 1.95, 5.42], [s * 0.72, 6.16], [s * 0.72, 5.86]]), 0, 0.62, marmor, { caps: 'f', bottom: true });
  }
  F.box(0, 4.24, 0.22, 3.5, 0.72, 0.56, marmor, { skip: 'k', bottom: true });
  F.rect(0, 4.36, 0.512, 2.5, 0.46, hell);
  if (!lod) for (let i = 0; i < 11; i++) if (i !== 5) F.rect((i - 5) * 0.2, 4.47, 0.524, 0.09, 0.24, tief);
  F.box(0, 4.94, 0.3, 4, 0.28, 0.72, hell, { skip: 'k', bottom: true });
  // das Fenster darüber
  F.box(0, 7.3, 0.08, 2.1, 2.1, 0.18, marmor, { skip: 'k', bottom: true });
  F.extrude(flachbogen(0, 1.14, 7.76, 1.2, 0.2, lod ? 3 : 6), 0.17, 0.182, tief, FLACH);
  for (const s of [-1, 1]) F.box(s * 0.94, 7, 0.14, 0.4, 2.5, 0.28, hell, { skip: 'k', bottom: true });
  F.box(0, 9.4, 0.18, 2.4, 0.22, 0.42, hell, { skip: 'k', bottom: true });
  F.extrude(band(2.4, 9.84, 0.5, 0.22, true, lod ? 4 : 8), 0, 0.42, marmor, { caps: 'f', bottom: true });
  F.box(0, 9.6, 0.2, 0.5, 0.62, 0.42, hell, { skip: 'k', bottom: true });
}
/** Vase oder Zapfen auf der Balustrade. */
function vase(b, x, y, z, h, farbe) {
  const { F, lod } = b;
  if (lod) return void loft(F, [[circle(h * 0.22, 4, x, z), y], [circle(0.02, 4, x, z), y + h]], farbe, { top: false });
  const n = 6;
  F.box(x, y, z, h * 0.3, h * 0.2, h * 0.3, farbe, { skip: 'b' });
  loft(F, [[circle(h * 0.1, n, x, z), y + h * 0.18], [circle(h * 0.23, n, x, z), y + h * 0.5], [circle(h * 0.1, n, x, z), y + h * 0.8], [circle(0.02, n, x, z), y + h]], farbe, { bottom: true, top: false });
}
/** Kleine Kuppel über einer Kapelle mit ihrer Laterne. */
function kapelle(b, x) {
  const { F, G, lod } = b;
  const { haube, kupfer, docke, glas } = FARBE;
  const n = lod ? 6 : 12;
  b.at(x, 0, -3.7, 0, () => {
    const r = (nah, fern) => (lod ? fern : nah);
    F.box(0, GURT, 0, 4, 2.4, 3.6, docke, { skip: 'b' });
    b.dach(() => loft(F, r([[circle(1.86, n), 14.4], [circle(1.7, n), 15.1], [circle(1.24, n), 15.75], [circle(0.8, n), 16.05]], [[circle(1.86, n), 14.4], [circle(1.5, n), 15.5], [circle(0.8, n), 16.05]]), haube, { smooth: 0.7 }));
    loft(F, [[ngon(8, 0.78, Math.PI / 8), 15.9], [ngon(8, 0.78, Math.PI / 8), 17.5]], docke, { top: false });
    for (const a of r([-1, 0, 1], [0, 1])) b.at(0, 0, 0, (a * Math.PI) / 4, () => G.rect(0, 16.35, 0.735, 0.42, 0.94, glas));
    if (!lod) for (const s of [-1, 1]) b.at(0, 0, 0, (s * Math.PI) / 8, () => F.box(0, 15.9, 0.82, 0.16, 1.5, 0.12, docke, { skip: 'kb' }));
    b.dach(() => {
      loft(F, r([[circle(0.96, n), 17.42], [circle(0.98, n), 17.6], [circle(0.86, n), 18.05], [circle(0.5, n), 18.5], [circle(0.12, n), 18.66]], [[circle(0.98, n), 17.42], [circle(0.86, n), 18.05], [circle(0.12, n), 18.66]]), kupfer, { smooth: 0.7, bottom: true });
      if (lod) spire(F, circle(0.2, 4), 18.6, 19.36, kupfer);
      else loft(F, [[circle(0.1, 6), 18.6], [circle(0.21, 6), 18.86], [circle(0.1, 6), 19.06], [circle(0.02, 6), 19.36]], kupfer, { bottom: true });
    });
  });
}
/** Das Langhaus: unten die Wand der Kapellen, darüber zwei Balustraden, die kleinen Kuppeln und die Wand des Mittelschiffs. */
function langhaus(b) {
  const { F, G, lod } = b;
  const { wand, marmor, hell, docke, schiff, streifen, ziegel, glasur, topf, glas, tief } = FARBE;
  const mitte = (LINKS + RECHTS) / 2;
  const lang = RECHTS - LINKS;
  F.box(mitte, 0, -3.4, lang, GURT, 6.8, wand, { skip: 'klrb' });
  F.box(mitte, 0, 0.06, lang, 0.92, 0.14, marmor, { skip: 'klrb' });
  F.box(mitte, 11.2, 0.03, lang, 0.34, 0.1, marmor, { skip: 'klr', bottom: true });
  b.dach(() => F.box(mitte, GURT - 0.1, 0.2, lang, 0.36, 0.6, hell, { skip: 'klr', bottom: true }));
  F.box(mitte, GURT, (RUECK - KD) / 2, lang, TRAUF - GURT, KD + RUECK, schiff, { skip: 'klrtb' });
  for (let i = 0; i < 4; i++) {
    const x = LINKS + (i + 0.5) * JOCH;
    if (i === 0) b.at(x - 0.05, 0, 0, 0, () => portal(b));
    else {
      F.extrude(flachbogen(x, 1.8, 7.55, 1.84, 0.22, lod ? 3 : 6), 0, 0.09, marmor, { caps: 'f', bottom: true });
      F.extrude(flachbogen(x, 1.12, 7.98, 1.12, 0.18, lod ? 3 : 6), 0.09, 0.102, tief, FLACH);
      if (!lod) for (const s of [-1, 1]) for (let k = -1; k < 2; k++) F.quad([x + k * 0.36 - s * 0.2, 8.1, 0.116], [x + k * 0.36 - s * 0.2 + 0.045, 8.1, 0.116], [x + k * 0.36 + s * 0.2 + 0.045, 8.86, 0.116], [x + k * 0.36 + s * 0.2, 8.86, 0.116], marmor);
      for (const s of [-1, 1]) if (!lod) { F.box(x + s * 1.46, 1, 0.09, 0.12, 8.9, 0.12, FARBE.rohr, { skip: 'kb' }); F.box(x + s * 1.46, 9.88, 0.12, 0.24, 0.24, 0.22, FARBE.rohr, { skip: 'k', bottom: true }); }
    }
    // die Wand des Mittelschiffs: Fenster im Bogen, darüber die kleinen Luken
    b.at(x, 0, RUECK, 0, () => {
      F.extrude(arch(0, 1.96, 14.6, 3.5, lod ? 4 : 10), 0, 0.09, hell, { caps: 'f' });
      G.extrude(arch(0, 1.4, 14.6, 3.2, lod ? 4 : 10), 0.09, 0.102, glas, FLACH);
      F.rect(0, 19.02, 0.02, 0.92, 0.62, tief);
      if (!lod) { F.rect(0, 14.6, 0.116, 0.06, 3.1, marmor); F.rect(0, 16.6, 0.118, 1.36, 0.06, marmor); }
    });
    kapelle(b, x);
    bruestung(b, x - JOCH / 2 + 0.46, x + JOCH / 2 - 0.46, GURT + 0.26, 0.12, 0.96, docke);
    bruestung(b, x - JOCH / 2 + 0.36, x + JOCH / 2 - 0.36, 14.14, -1.62, 0.94, docke);
    F.box(x, GURT + 0.2, -1.7, JOCH, 1.96, 0.5, schiff, { skip: 'klrb' });
    for (const s of [-1, 1]) if (!lod) vase(b, x + s * 0.72, GURT + 1.2, 0.12, 0.86, topf);
  }
  for (let i = 1; i <= 4; i++) {
    const x = LINKS + i * JOCH;
    if (i < 4) pilaster(b, x, 0.9, 11.2, 0.76);
    if (i === 4) continue;
    F.box(x, GURT + 0.2, 0.1, 0.92, 2, 0.76, docke, { skip: 'b' });
    F.box(x, GURT + 2.16, 0.1, 1.1, 0.16, 0.98, docke, { bottom: true });
    vase(b, x, GURT + 2.3, 0.1, 1.24, docke);
    F.box(x, GURT + 0.19, -1.6, 0.72, 3.11, 0.66, docke, { skip: 'b' });
    vase(b, x, 15.38, -1.6, 1.1, FARBE.haube);
    F.box(x, 13, RUECK + 0.05, 0.62, TRAUF - 13, 0.14, streifen, { skip: 'kb' });
    // der Strebebogen mit seinem Rücken aus grün glasierten Ziegeln, oben ein Zapfen
    b.at(x, 0, 0, Math.PI / 2, () => {
      F.extrude(outward([[2, 13.4], [2, 15.5], [-RUECK - 0.1, 17.9], [-RUECK - 0.1, 13.4]]), -0.3, 0.3, schiff);
      b.dach(() => F.extrude(outward([[2.06, 15.56], [2.06, 15.74], [-RUECK - 0.1, 18.12], [-RUECK - 0.1, 17.94]]), -0.42, 0.42, glasur));
    });
    F.box(x, 17.9, RUECK + 0.5, 0.6, 0.56, 0.8, hell);
    vase(b, x, 18.44, RUECK + 0.5, 0.9, hell);
  }
  F.box(mitte, 18.36, RUECK + 0.05, lang, 0.26, 0.16, hell, { skip: 'klr', bottom: true });
  F.box(mitte, TRAUF - 0.3, RUECK + 0.12, lang, 0.3, 0.36, hell, { skip: 'klr', bottom: true });
  // das Dach, rechts abgewalmt
  const [v, h] = [RUECK + 0.6, -KD - 0.2];
  const first = [[LINKS - 2, 22.7, (v + h) / 2], [RECHTS - 4.6, 22.7, (v + h) / 2]];
  b.dach(() => {
    F.quad([LINKS - 2, TRAUF + 0.06, v], [RECHTS + 0.5, TRAUF + 0.06, v], first[1], first[0], ziegel);
    F.quad([RECHTS + 0.5, TRAUF + 0.06, h], [LINKS - 2, TRAUF + 0.06, h], first[0], first[1], ziegel);
    F.tri([RECHTS + 0.5, TRAUF + 0.06, v], [RECHTS + 0.5, TRAUF + 0.06, h], first[1], ziegel);
    F.box(mitte + 0.25, TRAUF - 0.02, v - 0.2, lang + 0.5, 0.09, 0.42, ziegel, { skip: 'kl', bottom: true });
  });
  F.box(RECHTS - 0.1, GURT, (RUECK - KD) / 2, 0.2, TRAUF - GURT, KD + RUECK - 0.02, schiff, { skip: 'b' });
}
// ---- Die Kuppel ----
const PROFIL = [[5.3, 0], [5.24, 1], [5, 2.3], [4.56, 3.5], [3.88, 4.65], [3.02, 5.65], [2.06, 6.35]]; // Halbmesser und Höhe
/** Halbmesser der Kuppel in der Höhe h. */
function weite(h) {
  let i = 1;
  while (i < PROFIL.length - 1 && PROFIL[i][1] < h) i++;
  const [[r0, h0], [r1, h1]] = [PROFIL[i - 1], PROFIL[i]];
  return r0 + ((r1 - r0) * (h - h0)) / (h1 - h0);
}
/** Grünes Zickzackband auf den gelben Kacheln, zwischen den Winkeln a0 und a1, zacken: Zahl der halben Wellen. */
function zickzack(b, a0, a1, h, zacken, breit) {
  const p = (i, oben) => {
    const a = a0 + ((a1 - a0) * i) / zacken;
    const y = h + (i % 2 ? 0.17 : -0.17) + (oben ? breit : 0);
    const r = weite(y) + 0.05;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  for (let i = 0; i < zacken; i++) b.F.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), FARBE.gruen);
}
function kuppel(b) {
  const { F, G, lod } = b;
  const { trommel, gesims, saeule, gelb, rippe, glas, hell, blei, kugel, eisen, relief } = FARBE;
  const n = lod ? 14 : 28;
  const rund = r => circle(r, n);
  loft(F, [[rund(5.3), 24.2], [rund(5.3), 32]], trommel, { smooth: 0.7 });
  if (!lod) loft(F, [[rund(5.62), 24.4], [rund(5.62), 24.9], [rund(5.4), 24.95]], gesims, { smooth: 0.7 });
  loft(F, lod ? [[rund(5.3), 29.6], [rund(6.05), 30.1], [rund(6.05), 30.42], [rund(5.3), 30.5]] : [[rund(5.3), 28.9], [rund(5.62), 28.95], [rund(5.62), 29.9], [rund(6.05), 30.2], [rund(6.05), 30.42], [rund(5.4), 30.5]], gesims, { smooth: 0.7, top: false });
  loft(F, [[rund(5.3), 31.7], [rund(5.62), 31.75], [rund(5.62), 31.95], [rund(5.2), 32]], gesims, { smooth: 0.7, top: false });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    // was hinten liegt, sieht man vom Platz nie
    if (Math.cos(a) > (lod ? -0.1 : -0.5)) b.at(0, 0, 0, a, () => {
      F.box(0, 25.1, 5.24, 1.9, 3.1, 0.24, gesims, { skip: 'k' });
      G.rect(0, 25.3, 5.372, 1.06, 2, glas, { licht: b.brennt(i, 26) });
      if (!lod) { F.rect(0, 25.3, 5.384, 0.06, 2, hell); F.rect(0, 26.3, 5.386, 1.06, 0.06, hell); flach(b, oval(0.42, 0.14, 8), 0, 27.62, 5.38, relief); }
      F.box(0, 27.96, 5.4, 2.2, 0.2, 0.5, gesims, { skip: 'k', bottom: true });
      F.extrude(band(2.2, 28.3, 0.42, 0.18, true, lod ? 3 : 6), 5.1, 5.6, gesims, { caps: 'f', bottom: true });
    });
    for (const s of [-1, 1]) {
      const c = a + Math.PI / 8 + s * 0.105;
      if (Math.cos(c) < (lod ? -0.2 : -0.45)) continue;
      b.at(0, 0, 0, c, () => {
        F.cyl(0, 24.94, 5.78, 0.27, 0.23, 3.5, saeule, { seg: lod ? 4 : 8 });
        if (lod) { F.box(0, 28.4, 5.8, 0.86, 2.06, 0.9, gesims, { skip: 'k', bottom: true }); F.box(0, 30.44, 5.6, 0.7, 1.5, 0.7, trommel, { skip: 'kb' }); return; }
        F.box(0, 24.4, 5.75, 0.78, 0.56, 0.72, gesims, { skip: 'kb' });
        F.box(0, 28.4, 5.76, 0.66, 0.5, 0.62, saeule, { skip: 'k', bottom: true });
        F.box(0, 28.92, 5.76, 0.72, 1.02, 0.74, trommel, { skip: 'k', bottom: true });
        F.box(0, 29.92, 5.86, 0.94, 0.54, 1, gesims, { skip: 'k', bottom: true });
        F.box(0, 30.44, 5.6, 0.6, 1.3, 0.62, trommel, { skip: 'kb' });
        F.box(0, 31.72, 5.62, 0.76, 0.24, 0.78, gesims, { skip: 'k', bottom: true });
        vase(b, 0, 31.94, 5.64, 1.05, gesims);
      });
    }
  }
  // die Schale aus gelben und grünen Kacheln, darauf sechzehn Rippen aus Blei
  b.at(0, 32, 0, 0, () => {
    b.dach(() => loft(F, PROFIL.map(([r, h]) => [rund(r), h]), gelb, { smooth: 0.7 }));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      if (Math.cos(a) < -0.3) continue;
      const reihen = lod ? 5 : 10;
      for (let k = 0; k < reihen; k++) {
        const h = 0.42 + (k * 5.6) / reihen;
        zickzack(b, a - 0.27, a + 0.27, h, lod ? 4 : 8, lod ? 0.32 : 0.21);
        if (!lod) zickzack(b, a + Math.PI / 8 - 0.09, a + Math.PI / 8 + 0.09, h, 3, 0.21);
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.floor(i / 2) * (Math.PI / 4) + Math.PI / 8 + (i % 2 ? 0.105 : -0.105);
      if (Math.cos(a) < -0.4) continue;
      b.at(0, 0, 0, a, () => {
        for (let k = 1; k < PROFIL.length; k++) {
          const [[r0, h0], [r1, h1]] = [PROFIL[k - 1], PROFIL[k]];
          const [w0, w1] = [0.2 - k * 0.012, 0.188 - k * 0.012];
          const [z0, z1] = [r0 + 0.17, r1 + 0.17];
          b.dach(() => F.quad([-w0, h0, z0], [w0, h0, z0], [w1, h1, z1], [-w1, h1, z1], rippe));
          for (const s of lod ? [] : [-1, 1]) { const [p, q, r, t] = [[s * w0, h0, z0], [s * w0 * 1.1, h0, r0 - 0.05], [s * w1 * 1.1, h1, r1 - 0.05], [s * w1, h1, z1]]; F.quad(...(s > 0 ? [p, q, r, t] : [t, r, q, p]), rippe); }
        }
      });
    }
  });
  // die Laterne auf ihrem runden Balkon
  const m = lod ? 6 : 16;
  const klein = r => circle(r, m);
  loft(F, lod ? [[klein(1.9), 38.2], [klein(2.34), 38.7], [klein(2.34), 38.92], [klein(1.4), 38.96]] : [[klein(1.9), 38.2], [klein(2.1), 38.34], [klein(2.34), 38.7], [klein(2.34), 38.92], [klein(1.4), 38.96]], hell, { smooth: 0.7, bottom: true });
  loft(F, [[ngon(8, 1.5, Math.PI / 8), 38.9], [ngon(8, 1.5, Math.PI / 8), 41.7]], hell);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    if (Math.cos(a) < -0.3) continue;
    b.at(0, 0, 0, a, () => { G.rect(0, 39.4, 1.4, 0.62, 1.7, glas); if (!lod) { F.rect(0, 39.4, 1.412, 0.05, 1.7, hell); F.rect(0, 40.2, 1.414, 0.62, 0.05, hell); } });
    b.at(0, 0, 0, a + Math.PI / 8, () => { F.box(0, 38.94, 1.56, 0.26, 2.5, 0.2, saeule, { skip: 'kb' }); if (!lod) F.box(0, 41.3, 1.58, 0.4, 0.36, 0.3, saeule, { skip: 'k', bottom: true }); });
  }
  if (!lod) {
    loft(F, [[klein(2.3), 39.7], [klein(2.3), 39.78]], eisen, { top: false });
    for (let i = 0; i < 22; i++) { const a = ((i + 0.5) / 22 - 0.5) * Math.PI * 1.3; b.at(0, 0, 0, a, () => F.rect(0, 38.92, 2.28, 0.03, 0.82, eisen)); }
  }
  loft(F, [[klein(1.5), 41.6], [klein(1.86), 41.84], [klein(1.86), 42.02], [klein(1.4), 42.08]], hell, { smooth: 0.7, bottom: true });
  b.dach(() => {
    loft(F, lod ? [[klein(1.5), 42.04], [klein(1.1), 42.7], [klein(0.4), 43.2], [klein(0.24), 43.9]] : [[klein(1.5), 42.04], [klein(1.36), 42.4], [klein(0.98), 42.84], [klein(0.5), 43.12], [klein(0.32), 43.5], [klein(0.24), 43.9]], blei, { smooth: 0.7 });
    loft(F, lod ? [[klein(0.16), 43.86], [klein(0.4), 44.36], [klein(0.1), 44.84]] : [[klein(0.16), 43.86], [klein(0.36), 44.14], [klein(0.4), 44.4], [klein(0.3), 44.68], [klein(0.1), 44.84]], kugel, { smooth: 0.7, bottom: true });
  });
  F.box(0, 44.8, 0, 0.08, 1.7, 0.08, eisen, { skip: 'b' });
  F.box(0, 45.7, 0, 0.7, 0.08, 0.07, eisen, { bottom: true });
}
function kirche(b) {
  const { F, lod } = b;
  const { wand, hell, ziegel, attika } = FARBE;
  langhaus(b);
  b.at(QX, 0, 0, 0, () => {
    loft(F, [[feld(-QB, QB, -KD, 0), 0], [feld(-QB, QB, -KD, 0), KANTE]], wand);
    const rundum = (y0, y1, v, farbe) => loft(F, [[feld(-QB + 0.1, QB - 0.1, -KD, -0.1), y0], [feld(-QB - v, QB + v, -KD, v), y0], [feld(-QB - v, QB + v, -KD, v), y1], [feld(-QB + 0.1, QB - 0.1, -KD, -0.1), y1]], farbe, { top: false });
    rundum(11.22, 11.54, 0.08, FARBE.marmor);
    b.dach(() => rundum(GURT - 0.08, GURT + 0.24, 0.46, hell));
    rundum(21.36, 21.72, 0.16, hell);
    b.dach(() => rundum(KANTE - 0.34, KANTE - 0.02, 0.5, hell));
    b.dach(() => loft(F, [[feld(-QB - 0.66, QB + 0.66, -KD, 0.66), KANTE], [feld(-QB - 0.66, QB + 0.66, -KD, 0.66), KANTE + 0.1], [feld(-QB + 0.8, QB - 0.8, -KD + 0.8, -0.8), KANTE + 0.62]], ziegel, { bottom: true }));
    F.box(0, KANTE + 0.2, -KD / 2 - 0.1, 2 * QB - 1.8, 1.1, KD - 2.2, attika, { skip: 'b' });
    querwand(b);
    b.at(-QB, 0, -8.6, -Math.PI / 2, () => querwand(b));
    // rechts schaut über den Kapellen noch ein Pfeiler heraus
    b.at(QB, 0, -1, Math.PI / 2, () => { pilaster(b, 0, 13.5, 20.45, 0.84); kapitell(b, 0, 20.45); });
    if (!lod) for (let i = 0; i < 30; i++) F.box((i - 14.5) * 0.48, KANTE - 0.52, 0.3, 0.2, 0.18, 0.3, hell, { skip: 'kt', bottom: true });
    b.at(0, 0, -9.2, 0, () => kuppel(b));
  });
}

// ==== Der Palazzo Guggino-Chiaramonte Bordonaro ============================================================================================
const [PX, W, D] = [15.65, 12.1, 15]; // Mitte, halbe Breite und Tiefe
const [BEL, ZWEI, FRIES, SIMS, DACH] = [6.7, 12.1, 14.7, 15.3, 18.5]; // die Stockwerke
const VORN = [-9.3, -5.45, -2.6, -0.2, 3.4, 6.9, 8.65, 10.5]; // die Achsen zum Platz, das Tor steht unter der fünften
const SEITE = [-5.1, -2.3, 0.5, 4.8]; // und die an der rechten Seite

/** Balkon aus Eisen von x0 bis x1. o: { tief, hoch, arme: lange Stützen aus Schmiedeeisen } */
function balkon(b, x0, x1, y, { tief = 0.95, hoch = 0.95, arme = false } = {}) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y - 0.1, tief / 2, l, 0.1, tief, eisen, { skip: 'k', bottom: true });
  if (lod) { F.rect(m, y + hoch - 0.08, tief - 0.03, l, 0.09, eisen); F.rect(m, y + 0.36, tief - 0.03, l, 0.12, eisen); for (const s of [-1, 1]) b.at(m + s * (l / 2 - 0.02), 0, tief / 2, (s * Math.PI) / 2, () => F.rect(0, y + hoch - 0.08, 0, tief, 0.09, eisen)); return; }
  F.box(m, y + hoch - 0.05, tief - 0.03, l, 0.06, 0.06, eisen, { bottom: true });
  for (const s of [-1, 1]) F.box(m + s * (l / 2 - 0.03), y + hoch - 0.05, tief / 2, 0.06, 0.06, tief, eisen, { skip: 'k', bottom: true });
  const n = Math.max(2, Math.round(l / 0.21));
  for (let i = 0; i <= n; i++) F.rect(m + (i / n - 0.5) * (l - 0.05), y, tief - 0.03, 0.035, hoch - 0.05, eisen);
  for (let i = 0; i < Math.round(l / 0.62); i++) flach(b, raute(0.22, 0.42), m + ((i + 0.5) / Math.round(l / 0.62) - 0.5) * l, y + 0.45, tief - 0.012, eisen);
  for (const s of [-1, 1]) b.at(m + s * (l / 2 - 0.02), 0, 0, (s * Math.PI) / 2, () => { for (let i = 0; i < Math.round(tief / 0.22); i++) F.rect(-s * (0.12 + i * 0.2), y, 0, 0.035, hoch - 0.05, eisen); });
  const k = Math.max(2, Math.round(l / 0.85));
  if (tief > 0.4) for (let i = 0; i < k; i++) {
    const x = m + ((i + 0.5) / k - 0.5) * l;
    if (arme) b.at(x, y - 0.1, 0, Math.PI / 2, () => F.extrude(outward([[0, 0], [-tief * 0.8, 0], [-tief * 0.8, -0.14], [-0.2, -0.95], [0, -0.95]]), -0.03, 0.03, eisen));
    else F.box(x, y - 0.32, tief * 0.36, 0.07, 0.22, tief * 0.72, eisen, { skip: 'kt', bottom: true });
  }
}
/** Fenstertür mit Läden. art: 'laden' orange, 'braun', 'lamelle', 'gruen', 'glas' oder 'halb' (links Laden, rechts Lamellen). */
function tuer(b, x, y, w, h, art) {
  const { F, G, lod } = b;
  const { laden, braun, lamelle, salbei, fuge, glas, rahmen, zier, relief } = FARBE;
  F.box(x, y, 0.04, w + 0.42, h + 0.2, 0.1, zier, { skip: 'kb' });
  if (art === 'glas') {
    F.rect(x, y, 0.1, w, h, rahmen);
    for (const s of [-1, 1]) for (let i = 0; i < (lod ? 1 : 3); i++) G.rect(x + s * w * 0.235, y + 0.12 + (lod ? 0 : i * (h - 0.16) / 3), 0.112, w * 0.38, lod ? h - 0.24 : (h - 0.16) / 3 - 0.09, i === 1 ? laden : glas, { licht: b.brennt(x + s, y + i) });
    return;
  }
  const farbe = { laden, braun, lamelle, gruen: salbei, halb: laden }[art];
  F.rect(x, y, 0.1, w, h, farbe);
  if (art === 'halb') F.rect(x + w / 4, y, 0.112, w / 2, h, lamelle);
  if (lod) return;
  F.rect(x, y, 0.126, 0.045, h, fuge);
  if (art === 'lamelle' || art === 'halb') { const [m, v] = art === 'halb' ? [x + w / 4, w / 2 - 0.12] : [x, w - 0.12]; for (let i = 0; i < 9; i++) F.rect(m, y + 0.14 + (i * (h - 0.2)) / 9, 0.124, v, 0.05, relief); }
  else for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.rect(x + s * w * 0.25, y + 0.12 + (i * (h - 0.12)) / 3, 0.124, w * 0.34, (h - 0.12) / 3 - 0.12, mix(farbe, fuge, 0.28));
}
/** Verdachung über einem Fenster: 'bogen', 'spitz' oder 'welle'; darunter eine Kartusche aus Stuck. */
function verdachung(b, x, y, w, art) {
  const { F, lod } = b;
  const { zier, relief } = FARBE;
  b.at(x, 0, 0, 0, () => {
    if (art === 'welle') {
      F.box(0, y, 0.16, w * 0.62, 0.2, 0.34, zier, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) F.extrude(outward([[s * w * 0.3, y], [s * w * 0.3, y + 0.2], [s * w * 0.4, y + 0.1], [s * w * 0.5, y + 0.04], [s * w * 0.5, y - 0.12], [s * w * 0.4, y - 0.1]]), 0, 0.33, zier, { caps: 'f', bottom: true });
    } else {
      F.box(0, y - 0.1, 0.14, w, 0.13, 0.3, zier, { skip: 'k', bottom: true });
      F.extrude(band(w, y + 0.2, 0.42, 0.17, art === 'bogen', art === 'bogen' ? (lod ? 3 : 8) : 2), 0, 0.36, zier, { caps: 'f', bottom: true });
    }
    if (lod) return void F.rect(0, y - 0.6, 0.075, 0.7, 0.36, relief);
    flach(b, oval(0.27, 0.23, 10), 0, y - 0.4, 0.075, relief);
    for (const s of [-1, 1]) { flach(b, oval(0.2, 0.09, 7), s * 0.4, y - 0.34, 0.068, relief); flach(b, oval(0.1, 0.16, 7), s * 0.58, y - 0.5, 0.06, relief); }
  });
}
/** Fenster mit flachem Bogen im Erdgeschoss. unter: was darunter ist ('laden', 'rollo' oder nichts), gitter: Rauten aus Eisen, breit und kranz: Breite des grauen Felds und des Bogens darüber, neben dem Tor schmaler, damit sich Nachbarn nicht überdecken. */
function unten(b, x, { y = 3.15, h = 1.65, gitter = false, unter = '', breit = 2.1, kranz = 2.24 }) {
  const { F, G, lod } = b;
  const { zier, grau, braun, tief, eisen, rollo, glas, weiss, lamelle } = FARBE;
  F.extrude(flachbogen(x, breit, y - 0.2, h + 0.55, 0.32, lod ? 3 : 6), 0, 0.09, grau, { caps: 'f', bottom: true });
  F.extrude(flachbogen(x, 1.4, y, h, 0.24, lod ? 3 : 6), 0.09, 0.102, gitter ? tief : braun, FLACH);
  b.at(x, 0, 0, 0, () => F.extrude(band(kranz, y + h + 0.36, 0.3, 0.13, true, lod ? 3 : 6), 0, 0.3, zier, { caps: 'f', bottom: true }));
  if (!gitter) { F.box(x, y - 0.36, 0.14, kranz + 0.06, 0.16, 0.32, zier, { skip: 'k', bottom: true }); if (!lod) for (const s of [-1, 1]) F.rect(x + s * 0.34, y + 0.12, 0.116, 0.54, h - 0.44, lamelle); }
  else if (!lod) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    const [p, q] = [-0.66 + k * 0.22, Math.min(h - 0.3, 1.2)];
    F.quad([x + s * p, y + 0.05 + (h > 2 ? h - 1.6 : 0), 0.114 + (s > 0 ? 0.012 : 0)], [x + s * p + 0.04, y + 0.05 + (h > 2 ? h - 1.6 : 0), 0.114 + (s > 0 ? 0.012 : 0)], [x + s * Math.min(0.62, p + q * 0.5) + 0.04, y + 0.05 + (h > 2 ? h - 1.6 : 0) + Math.min(q, (0.62 - p) * 2), 0.114 + (s > 0 ? 0.012 : 0)], [x + s * Math.min(0.62, p + q * 0.5), y + 0.05 + (h > 2 ? h - 1.6 : 0) + Math.min(q, (0.62 - p) * 2), 0.114 + (s > 0 ? 0.012 : 0)], eisen);
  }
  if (unter === 'rollo') { F.rect(x, 0.05, 0.02, 1.52, y - 0.5, rollo); if (!lod) for (let i = 0; i < 8; i++) F.rect(x, 0.24 + i * 0.27, 0.032, 1.52, 0.03, eisen); }
  if (unter === 'laden') {
    F.box(x, 0, 0.05, 1.9, 2.62, 0.12, zier, { skip: 'kb' });
    F.rect(x, 0.05, 0.122, 1.5, 1.7, tief);
    G.rect(x, 0.1, 0.134, 1.36, 0.6, glas);
    F.box(x, 1.98, 0.16, 1.66, 0.5, 0.12, weiss, { bottom: true });
    F.box(x, 1.78, 0.3, 1.7, 0.1, 0.5, eisen, { skip: 'k', bottom: true });
  }
}
/** Das Tor: zwei Säulen aus rotem Stein auf hohen Sockeln, dahinter Quader, der Bogen mit seinem Gitter und die gelbe Tür. */
function tor(b) {
  const { F, lod } = b;
  const { zier, relief, grau, porphyr, tief, eisen, fuge } = FARBE;
  for (const s of [-1, 1]) {
    F.box(s * 1.86, 0, 0.16, 1.3, 5.8, 0.34, relief, { skip: 'kb' });
    if (!lod) for (let i = 0; i < 9; i++) F.box(s * 1.86, 1.62 + i * 0.44, 0.2, 1.42, 0.34, 0.36, grau, { skip: 'k', bottom: true });
    F.box(s * 1.9, 0, 0.62, 0.92, 1.5, 0.84, zier, { skip: 'kb' });
    F.cyl(s * 1.9, 1.5, 0.66, 0.33, 0.28, 3.7, porphyr, { seg: lod ? 6 : 12 });
    F.box(s * 1.9, 1.48, 0.68, 0.8, 0.16, 0.76, zier, { skip: 'b' });
    F.box(s * 1.9, 5.16, 0.62, 0.8, 0.36, 0.8, zier, { skip: 'k', bottom: true });
    F.box(s * 1.9, 5.5, 0.56, 0.72, 0.76, 0.76, relief, { skip: 'k', bottom: true });
  }
  F.box(0, 5.5, 0.18, 3.1, 0.76, 0.34, relief, { skip: 'k', bottom: true });
  F.box(0, 6.24, 0.6, 4.7, 0.34, 1.2, zier, { skip: 'k', bottom: true });
  F.extrude(arch(0, 2.56, 0, 4.82, lod ? 5 : 12), 0.02, 0.24, zier, { caps: 'f' });
  F.extrude(arch(0, 2.12, 0.02, 4.58, lod ? 5 : 12), 0.24, 0.252, tief, FLACH);
  F.rect(0, 0.03, 0.264, 2.1, 3.3, FARBE.tor);
  F.box(0, 4.5, 0.32, 0.56, 1.5, 0.42, relief, { skip: 'k', bottom: true });
  if (lod) return;
  F.box(0, 3.3, 0.28, 2.12, 0.12, 0.08, eisen, { skip: 'k', bottom: true });
  for (const a of [-1.2, -0.72, -0.24, 0.24, 0.72, 1.2]) { const [p, q] = [Math.sin(a), Math.cos(a)]; F.quad([-q * 0.02 + p * 0.2, 3.46 + q * 0.2, 0.27], [q * 0.02 + p * 0.2, 3.46 + q * 0.2, 0.27], [q * 0.02 + p * 0.98, 3.5 + q * 0.98, 0.27], [-q * 0.02 + p * 0.98, 3.5 + q * 0.98, 0.27], eisen); }
  F.rect(0, 0.03, 0.276, 0.05, 3.26, fuge);
  for (const s of [-1, 1]) for (const [y, h] of [[0.24, 1.36], [1.8, 1.3]]) { F.rect(s * 0.52, y, 0.278, 0.74, h, fuge); F.rect(s * 0.52, y + 0.05, 0.29, 0.64, h - 0.1, FARBE.tor); }
}
/** Rundes Fenster über der Beletage. */
function ochsenauge(b, x, farbe) {
  flach(b, circle(0.62, b.lod ? 8 : 16), x, 11.36, 0.06, FARBE.zier);
  flach(b, circle(0.41, b.lod ? 8 : 16), x, 11.36, 0.074, farbe);
}
/** Regenrohr. */
const rohr = (b, x, y0, y1) => { if (!b.lod) b.F.box(x, y0, 0.1, 0.12, y1 - y0, 0.14, FARBE.rohr, { skip: 'kb', bottom: true }); };
/** Eckpfeiler aus Quadern bis zum ersten Stock, darüber glatt. */
function ecke(b, x, w) {
  const { F, lod } = b;
  const { ocker, weiss, zier, relief } = FARBE;
  F.box(x, 0, 0.05, w, BEL - 0.3, 0.12, ocker, { skip: 'kb' });
  if (!lod) for (let y = 0.9; y < BEL - 0.5; y += 0.45) F.rect(x, y, 0.122, w, 0.06, relief);
  F.box(x, BEL + 0.1, 0.05, w, FRIES - BEL - 0.1, 0.12, weiss, { skip: 'kb', unten: true });
  F.box(x, BEL + 0.1, 0.08, w + 0.08, 0.5, 0.2, zier, { skip: 'kb' });
  F.box(x, ZWEI - 0.3, 0.08, w + 0.1, 0.26, 0.2, zier, { skip: 'k', bottom: true });
}
/** Verwitterte Stellen im Putz: Umrisse in einer anderen Farbe, dicht auf der Wand. */
function flecken(b, liste) {
  for (const [farbe, z, ...pts] of liste) b.F.extrude(outward(pts), z - 0.01, z, FARBE[farbe], FLACH);
}
function vorderseite(b) {
  const { F, lod } = b;
  const { tief, glas, grau, relief, zier } = FARBE;
  flecken(b, [
    ['ocker', 0.012, [-10.9, 0.9], [-7.9, 0.7], [-7.8, 4.2], [-8.1, 6.4], [-10.9, 6.4]],
    ['ocker', 0.012, [-6.3, 2.2], [-4.2, 2.6], [-3.9, 4.4], [-4.5, 5.9], [-6.4, 6.3]],
    ['ocker', 0.012, [-10.9, 6.9], [-7.8, 6.9], [-7.8, 10.6], [-8.6, 11.2], [-10.9, 11.4]],
    ['ocker', 0.012, [-6.6, 10.2], [-4.6, 11], [-3.6, 11.9], [-6.6, 11.9]],
    ['ocker', 0.012, [1.1, 9.8], [2.3, 10.9], [5.6, 11.2], [5.9, 11.9], [1.2, 11.9]],
    ['grau', 0.012, [-10.8, 12.3], [-9.9, 12.3], [-8.1, 12.4], [-7.9, 13.6], [-9, 14.2], [-10.9, 13.8]],
    ['ocker', 0.012, [0.9, 12.3], [2.3, 12.3], [2.5, 14.2], [1.4, 14.5], [0.8, 14.3]],
    ['ocker', 0.012, [4.7, 12.3], [5.9, 12.3], [6, 13.9], [4.8, 14.3]],
    ['grau', 0.012, [9.6, 6.9], [11.2, 6.9], [11.1, 10], [9.6, 9.2]],
  ]);
  ecke(b, -11.45, 1.2);
  ecke(b, 11.72, 0.7);
  F.box(-7, 0.9, 0.05, 0.72, 5.6, 0.12, zier, { skip: 'kb' });
  if (!lod) for (let y = 1.3; y < 6.3; y += 0.42) F.rect(-7, y, 0.122, 0.72, 0.05, relief);
  // das Erdgeschoss
  unten(b, VORN[0], { unter: 'laden' });
  unten(b, VORN[1], { unter: 'rollo' });
  unten(b, VORN[2], { gitter: true, unter: 'rollo' });
  unten(b, VORN[3], { gitter: true, unter: 'rollo' });
  b.at(VORN[4], 0, 0, 0, () => tor(b));
  unten(b, VORN[5], { y: 1.5, h: 3.3, gitter: true, breit: 1.72, kranz: 1.74 });
  unten(b, VORN[6], { y: 0.1, h: 4.7, gitter: true, breit: 1.72, kranz: 1.74 });
  unten(b, VORN[7], { breit: 1.92, kranz: 1.94 });
  // die Beletage
  const art = ['glas', 'braun', 'glas', 'braun', 'glas', 'glas', 'halb', 'lamelle'];
  for (const [i, x] of VORN.entries()) if (i !== 4) { tuer(b, x, BEL + 0.12, 1.14, 2.6, art[i]); verdachung(b, x, 10.3, 2.1, i === 3 || i === 5 ? 'spitz' : 'bogen'); }
  b.at(VORN[4], 0, 0, 0, () => {
    tuer(b, 0, BEL + 0.12, 1.24, 2.7, 'glas');
    for (const s of [-1, 1]) for (let i = 0; i < (lod ? 1 : 8); i++) F.box(s * 0.98, BEL + 0.12 + i * 0.36, 0.08, 0.26, lod ? 2.9 : 0.27, 0.2, zier, { skip: 'k', bottom: true });
    F.box(0, 9.86, 0.14, 2.3, 0.3, 0.3, relief, { skip: 'k', bottom: true });
    F.box(0, 10.14, 0.2, 2.6, 0.16, 0.42, zier, { skip: 'k', bottom: true });
    F.extrude(band(2.6, 10.62, 0.66, 0.22, true, lod ? 4 : 8), 0, 0.46, zier, { caps: 'f', bottom: true });
    F.extrude(flachbogen(0, 2.3, 10.28, 0.82, 0.68, lod ? 4 : 8), 0, 0.1, relief, { caps: 'f' });
    flach(b, oval(0.3, 0.36, lod ? 6 : 12), 0, 10.72, 0.24, zier);
  });
  ochsenauge(b, VORN[1], tief); ochsenauge(b, VORN[3], grau); ochsenauge(b, VORN[5], glas); ochsenauge(b, VORN[7], tief);
  balkon(b, VORN[0] - 0.84, VORN[0] + 0.84, BEL + 0.1, { tief: 0.24 });
  balkon(b, -6.45, -1.7, BEL + 0.1, { arme: true });
  balkon(b, 1, 5.8, BEL, { tief: 1.24 });
  balkon(b, VORN[5] - 0.8, VORN[5] + 0.8, BEL + 0.1, { tief: 0.24 });
  balkon(b, 7.85, 11.6, BEL + 0.1, { arme: true });
  // der zweite Stock
  for (const [i, x] of VORN.entries()) {
    if (i < 7) tuer(b, x, ZWEI + 0.12, 0.98, 2.02, 'laden');
    else F.box(x, ZWEI + 0.12, 0.03, 1.3, 2.2, 0.08, zier, { skip: 'kb' });
    if (i < 3 || i === 4) balkon(b, x - 1.04, x + 1.04, ZWEI + 0.1);
  }
  balkon(b, 5.95, 11.6, ZWEI + 0.1);
  rohr(b, -7.62, 2, 17.8); rohr(b, -1.4, 0.4, 17.8); rohr(b, 7.75, 3.4, 17.8);
}
/** Die rechte Seite: Läden, drei Stockwerke mit Balkonen, oben im Dachgeschoss noch zwei. */
function schmalseite(b) {
  const { F, G, lod } = b;
  const { zier, tief, glas, blende, grau, rollo, eisen, weiss } = FARBE;
  flecken(b, [
    ['ocker', 0.012, [-6.5, 9.8], [-3.8, 10.7], [1.4, 10.9], [1.6, 11.9], [-6.5, 11.9]],
    ['grau', 0.012, [-4.4, 12.3], [-3.2, 12.3], [-3.3, 14.3], [-4.2, 14.2]],
    ['ocker', 0.012, [2.9, 6.9], [3.8, 6.9], [3.7, 9.6], [3.3, 11.6], [2.9, 11.4]],
    ['grau', 0.012, [1.6, 12.3], [3.6, 12.3], [3.7, 14.3], [1.7, 14]],
    ['ocker', 0.012, [2.9, 2.9], [3.7, 2.9], [3.6, 5.9], [2.9, 6.2]],
  ]);
  ecke(b, -6.95, 0.9);
  ecke(b, 7.1, 0.7);
  F.box(2.55, 0, 0.05, 0.6, BEL - 0.3, 0.12, zier, { skip: 'kb' });
  if (!lod) for (let y = 0.9; y < 6.2; y += 0.45) F.rect(2.55, y, 0.122, 0.6, 0.06, FARBE.relief);
  // unten Fenster mit Gitter und Läden
  F.box(-5.1, 1.5, 0.03, 1.2, 1.2, 0.08, zier, { skip: 'k', bottom: true });
  F.rect(-5.1, 1.6, 0.082, 1, 1, tief);
  if (!lod) for (let i = 0; i < 4; i++) F.rect(-5.1 + (i - 1.5) * 0.25, 1.6, 0.096, 0.04, 1, eisen);
  for (const x of [-2.3, 0.5]) { F.rect(x, 0.05, 0.02, 1.7, 2.75, FARBE.braun); F.rect(x, 1.34, 0.034, 1.7, 0.44, blende); G.rect(x, 1.9, 0.036, 1.4, 0.7, glas); F.rect(x, 0.05, 0.036, 1.7, 1.2, rollo); }
  F.rect(4.8, 0.05, 0.02, 2.4, 2.4, grau); F.rect(4.8, 1.3, 0.034, 2.2, 0.9, tief); F.box(4.8, 0.7, 0.08, 2.2, 0.5, 0.1, weiss, { skip: 'k', bottom: true });
  const [mitte, oben, dach] = [['gruen', 'gruen', 'laden', 'gruen'], ['lamelle', 'braun', 'glas', 'braun'], ['laden', 'laden', 'lamelle', 'laden']];
  for (const [i, x] of SEITE.entries()) {
    tuer(b, x, 3.5, 1.06, 2.1, mitte[i]);
    verdachung(b, x, 6.1, 1.9, 'welle');
    tuer(b, x, BEL + 0.12, 1.12, 2.6, oben[i]);
    verdachung(b, x, 10.3, i < 3 ? 2.3 : 2.1, 'bogen');
    tuer(b, x, ZWEI + 0.12, 0.98, 2.02, dach[i]);
    if (i < 3) { F.extrude(flachbogen(x, 0.94, 11.02, 0.86, 0.16, lod ? 3 : 5), 0, 0.04, zier, { caps: 'f', bottom: true }); F.extrude(flachbogen(x, 0.74, 11.1, 0.7, 0.13, lod ? 3 : 5), 0.04, 0.052, i === 2 ? FARBE.salbei : tief, FLACH); }
  }
  for (const y of [3.46, BEL + 0.1, ZWEI + 0.1]) { balkon(b, -6.2, 1.9, y); balkon(b, 3.65, 6.05, y); }
  rohr(b, 2.12, 2.7, 17.8);
}
function palast(b) {
  const { F, lod } = b;
  const { putz, weiss, oben, zier, relief, ziegel, tief, grau } = FARBE;
  const ring = v => feld(-W - v, W + v, -D - v, v);
  loft(F, [[ring(0), 0], [ring(0), ZWEI - 0.1]], putz, { top: false });
  loft(F, [[ring(0), ZWEI - 0.1], [ring(0), SIMS]], weiss, { top: false });
  loft(F, [[ring(-0.14), SIMS + 0.4], [ring(-0.14), DACH]], oben);
  const rundum = (y0, y1, v, farbe) => loft(F, [[ring(-0.2), y0], [ring(v), y0], [ring(v), y1], [ring(-0.2), y1]], farbe, { top: false });
  rundum(BEL - 0.24, BEL - 0.02, 0.16, zier);
  rundum(ZWEI - 0.2, ZWEI - 0.04, 0.08, zier);
  rundum(FRIES - 0.12, FRIES, 0.1, zier);
  rundum(SIMS - 0.1, SIMS + 0.08, 0.2, zier);
  b.dach(() => rundum(SIMS + 0.1, SIMS + 0.36, 0.62, zier));
  b.dach(() => rundum(DACH - 0.04, DACH + 0.16, 0.2, zier));
  b.dach(() => loft(F, [[ring(-0.1), DACH + 0.1], [ring(-0.1), DACH + 0.18], [feld(-W + 5, W - 5, -D + 6, -6), DACH + 1.1]], ziegel));
  vorderseite(b);
  b.at(W, 0, -D / 2, Math.PI / 2, () => schmalseite(b));
  // das Dachgeschoss: kleine Fenster mit Läden, dazwischen gerahmte Felder
  const klein = (x, art, h = 1.28) => tuer(b, x, SIMS + 0.72, 0.76, h, art);
  b.at(0, 0, -0.14, 0, () => {
    for (const [i, x] of [-9.3, -5.5, -2.7, -0.3, 3.3, 6.6, 8.5].entries()) klein(x, i === 2 || i === 3 || i === 4 || i === 6 ? 'lamelle' : 'laden');
    if (!lod) for (const [x, w] of [[-7.5, 1.6], [-4.1, 1.2], [1.5, 2], [5, 1.6], [10.5, 2]]) { F.rect(x, SIMS + 0.7, 0.02, w, 1.9, relief); F.rect(x, SIMS + 0.76, 0.032, w - 0.12, 1.78, oben); }
  });
  b.at(W - 0.14, 0, -D / 2, Math.PI / 2, () => {
    for (const x of [SEITE[0], SEITE[1], SEITE[3]]) klein(x, 'laden', 1.7);
    if (!lod) { F.rect(0.7, SIMS + 0.7, 0.02, 1.4, 1.9, relief); F.rect(0.7, SIMS + 0.76, 0.032, 1.28, 1.78, oben); }
    balkon(b, -6, -1.3, SIMS + 0.6, { tief: 0.7 }); balkon(b, 3.8, 5.8, SIMS + 0.6, { tief: 0.7 });
  });
  // Rillen im Fries
  if (!lod) {
    for (let i = 0; i < 62; i++) F.rect((i - 30.5) * 0.38, FRIES + 0.12, 0.02, 0.16, 0.36, relief);
    b.at(W, 0, -D / 2, Math.PI / 2, () => { for (let i = 0; i < 38; i++) F.rect((i - 18.5) * 0.38, FRIES + 0.12, 0.02, 0.16, 0.36, relief); });
  }
  // der kleine Aufbau auf dem Dach
  F.box(1.1, DACH + 0.1, -2.1, 1.9, 1.7, 2.6, grau, { skip: 'b' });
  F.rect(1.4, DACH + 0.76, -0.788, 0.5, 0.7, tief);
  b.dach(() => F.box(1.1, DACH + 1.78, -2.1, 2.2, 0.16, 2.9, relief, { bottom: true }));
  F.box(-9.6, DACH + 0.1, -4, 0.8, 1.5, 0.6, zier, { skip: 'b' });
}

const S = 46.7 / 56.4; // so passt der Platz in die Häuserzeile
export const platzPalermo = quader(bauwerk(46.7, 17.4, 38.6, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(0, 0, KZ, 0, () => kirche(b));
  b.at(PX, 0, 0, 0, () => palast(b));
})), FARBE.wand, FARBE.schiff);

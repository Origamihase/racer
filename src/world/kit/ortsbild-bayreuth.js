// Bayreuth, das Neue Schloss, wie man es hinter dem Markgrafenbrunnen sieht: in der Mitte der hohe Bau mit vier Säulen, drei
// Bogenfenstern und den Statuen auf dem Dach, daneben die langen Flügel aus Sandstein, rechts springt der Eckflügel vor.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zur Straße, bei z = 0 endet der Eckflügel.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { bruestung } from './ortsbild-graz.js';

const S = 0.9;
const WAND = mix(mix(STEIN.gelbsand, STEIN.bruch, 0.2), STEIN.kalk, 0.12);
const FARBE = {
  hell: mix(STEIN.gelbsand, STEIN.kalk, 0.35), warm: mix(STEIN.gelbsand, STEIN.sandstein, 0.55), sockel: mix(WAND, STEIN.bruch, 0.45), saeule: mix(STEIN.bruch, FASSADE.nussbaum, 0.3), figur: mix(mix(STEIN.bruch, FASSADE.nussbaum, 0.3), FASSADE.anthrazit, 0.25),
  weiss: FASSADE.weiss, glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), tief: mix(DUNKEL, STEIN.bruch, 0.12), tor: mix(HOLZ.dunkel, P.ink, 0.3), schiefer: mix(DECKE.schiefer, P.ink, 0.18), blech: mix(FASSADE.zink, FASSADE.weiss, 0.35),
  kupfer: mix(DECKE.kupfer, FASSADE.zink, 0.3), rinne: mix(P.darkMetal, P.ink, 0.3), eisen: mix(P.darkMetal, P.ink, 0.45), kamin: mix(DECKE.rot, STEIN.bruch, 0.35),
  blau: mix(LACK.kornblume, P.ink, 0.35), gold: LACK.sonne, himmel: mix(LACK.kornblume, FASSADE.weiss, 0.35), rot: LACK.geranie,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss und die Höhen -----------------------------------------------------------------------------------------------
const [FLUEGEL, MITTE, HINTEN] = [-4.4, -3.2, -14.6]; // Wände von vorn nach hinten, der Eckflügel endet bei 0
const [HM, ENDE, ECK] = [8.7, 25.2, 18.6]; // halbe Breite der Mitte und des Schlosses, ab ECK springt der rechte Flügel vor
const [GURT, BAND, TRAUFE] = [4.62, 9.1, 12.1]; // über dem Erdgeschoss, über dem Hauptgeschoss, Dachkante
const [KAPITELL, SIMS, DACH] = [12.15, 13.5, 15.3]; // Mittelbau: Oberkante der Säulen, des Gesimses und der Brüstung
const SAEULEN = [-7.95, -2.65, 2.65, 7.95];
const FELDER = [-5.3, 0, 5.3];

/** Fenster mit flachem Bogen: Gewände, weiße Sprossen, Schlussstein und Sohlbank. quer: Zahl der Querriegel. */
function fenster(b, x, y, w, h, wo, quer) {
  const { F, G, lod } = b;
  const { hell, weiss, glas } = FARBE;
  const n = lod ? 2 : 4;
  F.extrude(flachbogen(x, w + 0.42, y, h + 0.2, 0.2, n), 0, lod ? 0.03 : 0.07, hell, { caps: 'f', sides: !lod });
  F.extrude(flachbogen(x, w, y, h, 0.16, n), 0.07, 0.08, weiss, FLACH);
  G.extrude(flachbogen(x, w - 0.16, y + 0.08, h - 0.16, 0.14, n), 0.085, 0.095, glas, { ...FLACH, licht: b.brennt(wo, y) });
  F.rect(x, y, 0.11, lod ? 0.13 : 0.1, h - 0.06, weiss);
  if (lod) return;
  for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.03, 0.115, w, i === quer - 1 ? 0.1 : 0.055, weiss);
  F.box(x, y + h - 0.04, 0.06, 0.26, 0.4, 0.16, hell, { skip: 'k', bottom: true });
  F.box(x, y - 0.16, 0.08, w + 0.56, 0.16, 0.24, hell, { skip: 'k', bottom: true });
}
/** Fast quadratisches Fenster unter dem Dach zwischen zwei flachen Streifen, darunter eine Platte. */
function oberfenster(b, x, wo) {
  const { F, G, lod } = b;
  const { hell, warm, weiss, glas } = FARBE;
  F.rect(x, 9.95, 0.03, 1.16, 1.62, weiss);
  G.rect(x, 10.03, 0.045, 1, 1.46, glas, { licht: b.brennt(wo, 10) });
  if (lod) return;
  F.rect(x, 9.95, 0.06, 0.09, 1.6, weiss);
  for (const y of [10.46, 10.98]) F.rect(x, y, 0.065, 1.16, 0.06, weiss);
  F.rect(x, BAND + 0.3, 0.02, 1.16, 0.5, warm);
  for (const s of [-1, 1]) F.box(x + s * 0.76, BAND + 0.28, 0.02, 0.24, TRAUFE - BAND - 0.4, 0.07, hell, { skip: 'k', bottom: true });
}
/** Eine Wandfläche der Flügel: breit um x = 0, achsen die Mitten der Fenster, keller: kleine Öffnungen im Sockel. */
function flucht(b, breit, achsen, wo, keller = false) {
  const { F, lod } = b;
  const { hell, sockel, blech, tief } = FARBE;
  for (const [i, x] of achsen.entries()) {
    fenster(b, x, 1.65, 1.26, 2.1, wo + i, 4);
    fenster(b, x, 5.6, 1.26, 2.5, wo + i + 20, 2);
    oberfenster(b, x, wo + i + 40);
    if (lod) continue;
    F.box(x, GURT + 0.36, 0.02, 1.2, 0.42, 0.07, hell, { skip: 'k', bottom: true });
    if (keller) { F.box(x, 0.14, 0.1, 1.24, 0.6, 0.1, hell, { skip: 'k' }); F.rect(x, 0.26, 0.16, 0.92, 0.34, tief); }
  }
  F.box(0, 0, 0.03, breit + 0.06, 1, 0.12, sockel, { skip: 'k' });
  F.box(0, GURT, 0.03, breit + 0.08, 0.26, 0.2, hell, { skip: 'k', bottom: true });
  F.box(0, BAND - 0.12, 0.05, breit + 0.12, 0.3, 0.3, hell, { skip: 'k', bottom: true });
  F.box(0, BAND + 0.18, 0.07, breit + 0.16, 0.06, 0.36, blech, { skip: 'k', bottom: true });
}
/** Die Flügel mit ihrem Dach aus Schiefer. */
function fluegel(b) {
  const { F, lod } = b;
  const { hell, schiefer, rinne, kamin, eisen, tief, blech } = FARBE;
  F.box((ECK - ENDE) / 2, 0, (FLUEGEL + HINTEN) / 2, ECK + ENDE, TRAUFE, FLUEGEL - HINTEN, WAND, { skip: 'tb' });
  F.box((ECK + ENDE) / 2, 0, HINTEN / 2, ENDE - ECK, TRAUFE, -HINTEN, WAND, { skip: 'tb' });
  b.at(-(HM + ENDE) / 2, 0, FLUEGEL, 0, () => flucht(b, ENDE - HM, [-7.35, -4.5, -1.05, 2.05, 6.45].map(x => x * 0.97), 0));
  b.at((HM + ECK) / 2, 0, FLUEGEL, 0, () => flucht(b, ECK - HM, [-3.55, -0.65, 2.25], 5, true));
  b.at((ECK + ENDE) / 2, 0, 0, 0, () => flucht(b, ENDE - ECK, [-1.55, 1.55], 10, true));
  b.at(ECK, 0, FLUEGEL / 2, -Math.PI / 2, () => flucht(b, -FLUEGEL, [0], 13));
  b.at(ENDE, 0, HINTEN / 2, Math.PI / 2, () => flucht(b, -HINTEN, [-5.4, -1.8, 1.8, 5.4], 14, true));
  // das Gesims unter dem Dach und die Rinne
  const v = 0.35;
  F.box((ECK - ENDE - v) / 2, TRAUFE, (FLUEGEL + HINTEN + v) / 2, ECK + ENDE + v, 0.24, FLUEGEL - HINTEN + v, hell, { bottom: true });
  F.box((ECK + ENDE) / 2, TRAUFE - 0.004, (HINTEN + v) / 2, ENDE - ECK + 2 * v, 0.248, -HINTEN + v, hell, { bottom: true });
  // das Dach: der lange First und quer dazu der Eckflügel mit Walm
  const [y0, neigung, firstX] = [TRAUFE + 0.23, 0.7, (ECK + ENDE) / 2];
  const [xl, zv, zh] = [-ENDE - 0.45, FLUEGEL + 0.45, HINTEN - 0.1];
  const [w, d] = [(ENDE - ECK) / 2 + 0.45, (zv - zh) / 2];
  const y1 = y0 + neigung * w;
  const ring = (e, xr) => [[xl + e, zh + e], [xr, zh + e], [xr, zv - e], [xl + e, zv - e]];
  const e2 = d - 0.02;
  b.dach(() => {
    loft(F, [[ring(0, firstX), y0], [ring(w, firstX), y1], [ring(e2, firstX - (e2 - w)), y0 + neigung * e2]], schiefer, { bottom: true });
    loft(F, [[[[firstX - w, zh], [firstX + w, zh], [firstX + w, 0.45], [firstX - w, 0.45]], y0], [[[firstX - 0.02, zh + w], [firstX + 0.02, zh + w], [firstX + 0.02, 0.45 - w], [firstX - 0.02, 0.45 - w]], y1]], schiefer, { bottom: true });
  });
  // vor der Dachkante die Rinne aus dunklem Blech
  F.box((xl + ECK - 0.45) / 2, y0 - 0.1, zv + 0.06, ECK - 0.45 - xl, 0.16, 0.12, rinne, { bottom: true });
  F.box(firstX, y0 - 0.1, 0.51, 2 * w + 0.02, 0.16, 0.12, rinne, { bottom: true });
  F.box(firstX + w + 0.05, y0 - 0.1, (0.45 + zh) / 2, 0.1, 0.16, 0.45 - zh, rinne, { bottom: true });
  // links der Kamin, ein Dachfenster und die Fangstangen
  F.box(-20.2, 14.6, -9.4, 0.9, 2.5, 0.7, kamin, { skip: 'b' });
  F.box(-20.2, 17.1, -9.4, 1.06, 0.14, 0.86, tief);
  if (lod) return;
  for (const x of [-14.5, 13.8]) F.rod([x, 15.9, (zv + zh) / 2], [x, 17.4, (zv + zh) / 2], 0.035, eisen, { seg: 3, caps: true });
  b.xf([14.4, y0 + neigung * 2.6, zv - 2.6], [Math.atan(neigung), 0, 0], 1, () => { F.box(0, -0.06, 0, 0.8, 0.2, 0.9, blech); F.box(0, 0.13, 0, 0.6, 0.03, 0.7, tief); });
  for (const s of [-1, 1]) F.box(s * (HM + 0.3), 0.6, FLUEGEL + 0.14, 0.14, TRAUFE - 0.6, 0.14, rinne, { skip: 'k', bottom: true });
}

// ---- Der Mittelbau -------------------------------------------------------------------------------------------------------------
/** Pfeiler im Erdgeschoss aus glatten Lagen mit Fugen, an den Seiten je ein schmaler Pfeiler etwas weiter hinten. */
function pfeiler(b, x) {
  const { F, lod } = b;
  const { hell, sockel } = FARBE;
  F.box(x, 0, 0.72, 1.36, GURT - 0.1, 1.44, WAND, { skip: 'kb' });
  for (const s of [-1, 1]) F.box(x + s * 0.93, 0, 0.5, 0.52, GURT - 0.1, 1, WAND, { skip: 'kb' });
  F.box(x, 0, 0.76, 1.56, 0.86, 1.6, sockel, { skip: 'kb' });
  if (lod) return;
  for (const s of [-1, 1]) F.box(x + s * 0.95, 0, 0.55, 0.62, 0.84, 1.14, sockel, { skip: 'kb' });
  for (let i = 0; i < 6; i++) {
    F.box(x, 0.94 + i * 0.58, 0.76, 1.46, 0.5, 1.48, hell, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.box(x + s * 0.94, 0.94 + i * 0.58, 0.52, 0.52, 0.5, 1.04, hell, { skip: 'k', bottom: true });
  }
}
/** Erdgeschoss zwischen zwei Pfeilern: oben zwei geschwungene Konsolen, dahinter das breite Fenster oder die Durchfahrt. */
function unten(b, x, durchfahrt) {
  const { F, G, lod } = b;
  const { hell, sockel, weiss, glas, tief, tor } = FARBE;
  const o = 1.48;
  const seite = lod ? [[o, 3.1], [o - 0.5, 4.1]] : [[o, 2.95], [o - 0.1, 3.3], [o - 0.42, 3.5], [o - 0.5, 3.8], [o - 0.56, 4.1]];
  const pts = [[1.6, 0], [1.6, GURT - 0.1], [-1.6, GURT - 0.1], [-1.6, 0], [-o, 0], ...seite.map(([px, py]) => [-px, py]), ...[...seite].reverse(), [o, 0]];
  F.extrude(outward(pts.map(([px, py]) => [x + px, py])), 0, 0.86, WAND, { caps: 'f', bottom: true });
  if (durchfahrt) {
    F.rect(x, 0, 0.02, 3, 4.12, tief);
    F.box(x - 0.76, 0, 0.12, 1.4, 4, 0.12, tor, { skip: 'kb' }); // der linke Torflügel ist zu
    return;
  }
  // unten ein Stück Mauer, darüber vier Bahnen mit weißen Sprossen
  F.box(x, 0, 0.1, 2.98, 1.26, 0.2, sockel, { skip: 'kb' });
  F.rect(x, 1.26, 0.05, 2.98, 2.86, weiss);
  for (const s of [-1, 1]) {
    G.rect(x + s * 0.74, 1.4, 0.065, 1.24, 2.6, glas, { licht: b.brennt(60 + x + s, 1) });
    if (lod) continue;
    F.rect(x + s * 0.74, 1.3, 0.08, 0.1, 2.8, weiss);
    F.rect(x + s * 0.74, 2.8, 0.085, 1.3, 0.1, weiss);
    for (const q of [-0.32, 0.32]) F.rect(x + s * 0.74 + q, 1.3, 0.082, 0.045, 2.8, weiss);
    for (const y of [1.88, 2.34, 3.3]) F.rect(x + s * 0.74, y, 0.084, 1.3, 0.045, weiss);
  }
  if (!lod) F.box(x, 0.34, 1.12, 2.5, 0.13, 0.42, hell, { bottom: true }); // die Bank aus Stein
  if (!lod) for (const s of [-1, 0, 1]) F.box(x + s * 0.95, 0, 1.12, 0.3, 0.35, 0.34, hell, { skip: 'tb' });
}
/** Hohe Fenstertür im Bogen: breites Gewände, kleine Säulen, oben die Kartusche. */
function saalfenster(b, x, wo) {
  const { F, G, lod } = b;
  const { hell, weiss, glas, saeule: dunkel } = FARBE;
  const [y, w, h] = [5.05, 2.04, 5.5];
  const n = lod ? 5 : 12;
  F.extrude(arch(x, 3.44, y, 6.3, n), 0, 0.2, hell, { caps: 'f', sides: !lod });
  if (!lod) F.extrude(arch(x, 2.96, y, 6.04, n), 0.2, 0.26, WAND, { caps: 'f' });
  F.extrude(arch(x, 2.5, y, 5.8, n), 0.26, 0.28, hell, FLACH);
  F.extrude(arch(x, w, y, h, n), 0.29, 0.3, weiss, FLACH);
  const m = y + h - w / 2; // Kämpfer
  G.rect(x, y + 1.02, 0.315, w - 0.22, m - y - 1.2, glas, { licht: b.brennt(wo, 6) });
  G.extrude(arch(x, w - 0.24, m + 0.1, w / 2 - 0.2, n), 0.31, 0.32, glas, { ...FLACH, licht: b.brennt(wo, 6) });
  F.rect(x, y, 0.335, 0.2, m - y + 0.2, weiss);
  if (lod) return;
  for (const q of [-0.5, 0.5]) F.rect(x + q, y, 0.33, 0.06, m - y, weiss);
  for (let i = 1; i < 6; i++) F.rect(x, y + 1 + (i * (m - y - 1.18)) / 6, 0.333, w - 0.1, 0.06, weiss);
  for (const a of [-1.05, -0.52, 0, 0.52, 1.05]) F.quad([x + Math.sin(a - 0.06) * 0.42, m + 0.1 + Math.cos(a - 0.06) * 0.42, 0.33], [x + Math.sin(a + 0.06) * 0.42, m + 0.1 + Math.cos(a + 0.06) * 0.42, 0.33], [x + Math.sin(a + 0.03) * 0.92, m + 0.08 + Math.cos(a + 0.03) * 0.9, 0.33], [x + Math.sin(a - 0.03) * 0.92, m + 0.08 + Math.cos(a - 0.03) * 0.9, 0.33], weiss);
  for (const s of [-1, 1]) {
    F.box(x + s * 1.48, y, 0.3, 0.42, 0.9, 0.42, hell, { skip: 'k' });
    F.cyl(x + s * 1.48, y + 0.9, 0.32, 0.17, 0.15, 3.1, dunkel, { seg: 7 });
    F.box(x + s * 1.48, y + 4, 0.28, 0.56, 0.3, 0.5, hell, { skip: 'k', bottom: true });
  }
  // die Kartusche: ovales Feld mit zwei Schnecken
  const oval = (r, z0, z1, farbe) => F.extrude(circle(r, 10).map(([px, py]) => [x + px * 0.86, 11.42 + py]), z0, z1, farbe, { caps: 'f' });
  F.extrude(outward([[-0.86, 11.56], [-0.6, 11.98], [0.6, 11.98], [0.86, 11.56], [0.5, 10.98], [0, 10.84], [-0.5, 10.98]].map(([px, py]) => [x + px, py])), 0.12, 0.34, hell, { caps: 'f' });
  oval(0.42, 0.34, 0.4, WAND);
  for (const s of [-1, 1]) F.extrude(circle(0.2, 7).map(([px, py]) => [x + s * 0.74 + px, 11.74 + py]), 0.34, 0.42, hell, { caps: 'f' });
}
/** Statue auf dem Dach: langes Gewand, ein Arm in der Hüfte, der andere hält etwas vor der Brust. s: zu welcher Seite. */
function statue(b, x, y, z, h, s) {
  const { F, lod } = b;
  const f = FARBE.figur;
  if (lod) return void figur(b, x, y, z, h, f);
  const p = (px, py, pz) => [x + s * px * h, y + py * h, z + pz * h];
  F.cyl(x, y, z, 0.17 * h, 0.17 * h, 0.05 * h, f, { seg: 7 });
  F.cyl(x + s * 0.01 * h, y + 0.04 * h, z, 0.155 * h, 0.1 * h, 0.46 * h, f, { seg: 7 });
  F.cyl(x - s * 0.01 * h, y + 0.48 * h, z, 0.095 * h, 0.13 * h, 0.27 * h, f, { seg: 7 });
  F.cyl(x - s * 0.01 * h, y + 0.75 * h, z, 0.12 * h, 0.045 * h, 0.07 * h, f, { seg: 7 });
  F.ball(x + s * 0.01 * h, y + 0.89 * h, z + 0.01 * h, 0.075 * h, f, { ws: 7, hs: 5 });
  F.rod(p(0.13, 0.75, 0), p(0.24, 0.56, 0.02), 0.04 * h, f, { seg: 5, caps: true });
  F.rod(p(0.24, 0.56, 0.02), p(0.1, 0.47, 0.08), 0.035 * h, f, { seg: 5, caps: true });
  F.rod(p(-0.13, 0.75, 0), p(-0.2, 0.55, 0.08), 0.04 * h, f, { seg: 5, caps: true });
  F.rod(p(-0.2, 0.55, 0.08), p(-0.05, 0.62, 0.16), 0.035 * h, f, { seg: 5, caps: true });
  F.ball(...p(-0.06, 0.66, 0.17), 0.075 * h, f, { ws: 6, hs: 4 });
  F.rod(p(-0.1, 0.44, 0.06), p(-0.17, 0.06, 0.09), 0.045 * h, f, { seg: 5, caps: true }); // die lange Falte im Gewand
}
/** Säule auf dem Postament, dahinter ein flacher Pfeiler, oben das Kapitell mit Blättern. */
function saeule(b, x) {
  const { F, lod } = b;
  const { hell, saeule: dunkel, sockel } = FARBE;
  const [z, y] = [0.8, GURT + 0.34];
  F.box(x, y, 0.08, 1.02, KAPITELL - y, 0.24, WAND, { skip: 'kb' });
  F.box(x, y, z, 1.16, 1.14, 1.16, sockel, { skip: 'b' });
  F.cyl(x, y + 1.14, z, 0.52, 0.46, 0.24, dunkel, { seg: lod ? 6 : 10 });
  F.cyl(x, y + 1.38, z, 0.41, 0.35, 9.7 - y, dunkel, { seg: lod ? 6 : 12 });
  const k = y + 1.38 + 9.7 - y;
  F.frust(x, k, z, 0.62, 0.62, 1.02, 1.02, KAPITELL - k - 0.12, hell, { bottom: true });
  F.box(x, KAPITELL - 0.12, z, 1.16, 0.12, 1.16, hell, { bottom: true });
  if (!lod) for (const [dx, dz] of [[-1, 1], [1, 1], [0, 1.1], [-1.1, 0], [1.1, 0]]) F.box(x + dx * 0.36, k + 0.16, z + dz * 0.36, 0.24, 0.42, 0.24, hell, { bottom: true });
}
/** Balkon mit Geländer, Säulen, Gebälk und die Brüstung mit den Statuen. */
function mitte(b) {
  const { F, lod } = b;
  const { hell, kupfer, eisen, sockel } = FARBE;
  const zb = -8.6; // so weit reicht der hohe Teil in das Dach
  F.box(0, 0, (MITTE + FLUEGEL - 1) / 2, 2 * HM, TRAUFE, MITTE - FLUEGEL + 1, WAND, { skip: 'tbk' });
  F.box(0, TRAUFE - 0.02, (MITTE + zb) / 2, 2 * HM - 0.02, SIMS - TRAUFE, MITTE - zb - 0.02, WAND, { skip: 'tb' });
  b.at(0, 0, MITTE, 0, () => {
    for (const [i, x] of FELDER.entries()) { unten(b, x, i === 1); saalfenster(b, x, 70 + i); }
    // die Platte des Balkons, über den Pfeilern springt sie vor
    F.box(0, GURT - 0.1, 0.6, 2 * HM + 0.3, 0.4, 1.24, hell, { skip: 'k', bottom: true });
    b.dach(() => F.box(0, GURT + 0.3, 0.62, 2 * HM + 0.4, 0.04, 1.32, kupfer, { skip: 'k', bottom: true }));
    for (const x of SAEULEN) {
      pfeiler(b, x);
      F.box(x, GURT - 0.11, 0.82, 1.7, 0.42, 1.7, hell, { skip: 'k', bottom: true });
      b.dach(() => F.box(x, GURT + 0.305, 0.84, 1.8, 0.04, 1.78, kupfer, { skip: 'k', bottom: true }));
      saeule(b, x);
    }
    // das Geländer aus Eisen
    for (const x of FELDER) {
      const [breit, z] = [4.1, 1.14];
      for (const [y, h] of [[GURT + 0.46, 0.06], [GURT + 1.32, 0.09]]) F.box(x, y, z, breit, h, 0.06, eisen, { bottom: true });
      const n = lod ? 5 : 17;
      for (let i = 0; i < n; i++) F.box(x + ((i + 0.5) / n - 0.5) * breit, GURT + 0.34, z, lod ? 0.07 : 0.045, 1, 0.045, eisen, { skip: 'tb' });
      if (!lod) for (let i = 1; i < n; i += 3) F.extrude(circle(0.13, 6).map(([px, py]) => [x + ((i + 1) / n - 0.5) * breit + px, GURT + 0.92 + py]), z - 0.02, z + 0.02, eisen, { caps: 'f' });
    }
    // Gebälk und Gesims, über jeder Säule vorgezogen, oben mit grüner Kante
    F.box(0, KAPITELL, 0.14, 2 * HM + 0.24, 0.8, 0.3, hell, { skip: 'k', bottom: true });
    F.box(0, 12.95, 0.3, 2 * HM + 0.7, SIMS - 12.95, 0.72, hell, { skip: 'k', bottom: true });
    b.dach(() => F.box(0, SIMS, 0.34, 2 * HM + 0.84, 0.05, 0.8, kupfer, { skip: 'k', bottom: true }));
    for (const x of SAEULEN) {
      F.box(x, KAPITELL + 0.004, 0.66, 1.1, 0.8, 1.3, WAND, { skip: 'k', bottom: true });
      F.box(x, 12.94, 0.82, 1.62, SIMS - 12.93, 1.66, hell, { skip: 'k', bottom: true });
      b.dach(() => F.box(x, SIMS + 0.01, 0.86, 1.74, 0.05, 1.74, kupfer, { skip: 'k', bottom: true }));
      F.box(x, SIMS + 0.04, 0.66, 1, DACH - SIMS - 0.04, 1, WAND, { skip: 'b' });
      F.box(x, DACH, 0.66, 1.2, 0.14, 1.2, hell, { bottom: true });
      statue(b, x, DACH + 0.14, 0.66, 2.15, x < 0 ? 1 : -1);
    }
    // zwischen den Postamenten: außen Baluster, in der Mitte eine geschlossene Wand
    F.box(0, SIMS + 0.04, 0.4, 2 * HM - 1.6, 0.42, 0.5, WAND, { skip: 'b' });
    for (const s of [-1, 1]) bruestung(b, s * 5.3 - 2.16, s * 5.3 + 2.16, SIMS + 0.46, 0.4, DACH - SIMS - 0.56, hell);
    F.box(0, SIMS + 0.46, 0.4, 4.32, DACH - SIMS - 0.72, 0.34, WAND, { skip: 'b' });
    F.box(0, DACH - 0.26, 0.4, 4.34, 0.16, 0.46, hell, { bottom: true });
  });
  // an den Seiten läuft das Gesims mit der Brüstung bis ins Dach, hinten steht noch je eine Statue
  for (const s of [-1, 1]) {
    const l = MITTE - zb;
    b.at(s * HM, 0, (MITTE + zb) / 2, (s * Math.PI) / 2, () => {
      F.box(0, 12.955, 0.1, l, SIMS - 12.96, 0.5, hell, { skip: 'k', bottom: true });
      b.dach(() => F.box(0, SIMS + 0.004, 0.13, l, 0.04, 0.58, kupfer, { skip: 'k', bottom: true }));
      F.box(0, SIMS + 0.04, -0.4, l, DACH - SIMS - 0.3, 0.4, WAND, { skip: 'b' });
      F.box(0, DACH - 0.265, -0.4, l, 0.16, 0.52, hell, { bottom: true });
    });
    F.box(s * (HM - 0.4), SIMS, zb + 1.2, 1, DACH - SIMS, 1, WAND, { skip: 'b' });
    statue(b, s * (HM - 0.4), DACH, zb + 1.2, 2.15, s);
  }
  F.box(0, SIMS - 0.02, (MITTE + zb) / 2, 2 * HM - 0.5, 0.12, MITTE - zb - 0.2, sockel, { skip: 'b' });
}

/** Die drei Fahnen vor dem rechten Flügel: Europa, Deutschland und Weiß-Blau. */
function fahnen(b) {
  const { F, lod } = b;
  const { weiss, blech, blau, gold, himmel, rot, eisen } = FARBE;
  for (const [i, bahnen] of [[blau], [eisen, rot, gold], [weiss, himmel]].entries()) {
    const [x, z, h] = [10.6 + 2.5 * i, -1.5, 10.4];
    F.cyl(x, 0, z, 0.1, 0.055, h, blech, { seg: lod ? 4 : 6 });
    F.ball(x, h + 0.06, z, 0.11, blech, { ws: 6, hs: 4 });
    // das Tuch hängt am Mast herab und ist unten leicht gerafft
    const saum = j => h - 3.4 + 0.1 * Math.min(j, bahnen.length - j);
    const w = 1.05 / bahnen.length;
    for (const [k, farbe] of bahnen.entries()) {
      const [xa, xe] = [x + 0.09 + k * w, x + 0.09 + (k + 1) * w];
      const u = q => x + 0.09 + (q - x - 0.09) * 0.72;
      F.extrude(outward([[xa, h - 0.3], [xe, h - 0.3], [u(xe), saum(k + 1)], [u(xa), saum(k)]]), z - 0.02, z + 0.02, farbe);
    }
    if (!i && !lod) for (let k = 0; k < 12; k++) F.rect(x + 0.55 + 0.27 * Math.sin((k * Math.PI) / 6), h - 1.6 + 0.27 * Math.cos((k * Math.PI) / 6), z + 0.03, 0.08, 0.08, gold);
  }
}

export const schlossBayreuth = quader(bauwerk(46, 13.9, 16.3, b => b.xf([0, 0, -0.5], [0, 0, 0], S, () => {
  fluegel(b);
  mitte(b);
  fahnen(b);
})), WAND);

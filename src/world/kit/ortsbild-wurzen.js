// Wurzen, der Markt hinter dem Ringelnatzbrunnen: rechts das rosa Alte Rathaus von 1803 mit seinem Turm und der langen Seite zur Wenceslaigasse,
// links daneben die Häuser Markt 2 (weiß mit Stuck), Markt 3 (großes Ziegeldach) und Markt 4 (grüner Giebel).
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, x = 0 ist die Fuge zwischen Rathaus und Markt 2.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward, prism } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const S = 0.89;
const FARBE = {
  rosa: mix(mix(LACK.rosa, P.wall[2], 0.62), FASSADE.kiesel, 0.42), rosatief: mix(mix(LACK.rosa, P.wall[2], 0.62), FASSADE.kalk, 0.5), weiss: FASSADE.frost, stein: mix(FASSADE.nebel, STEIN.granit, 0.25), wappen: mix(STEIN.granit, FASSADE.zink, 0.4),
  holz: mix(LACK.kornblume, FASSADE.blech, 0.62), holzdunkel: mix(mix(LACK.kornblume, FASSADE.blech, 0.6), P.ink, 0.3), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), laden: mix(P.glassDark, P.ink, 0.6), tief: mix(DUNKEL, STEIN.bruch, 0.1),
  ziegel: mix(mix(DECKE.rot, DECKE.dunkelrot, 0.5), DECKE.braun, 0.3), ziegelbraun: mix(mix(DECKE.braun, DECKE.dunkelrot, 0.5), DECKE.rot, 0.2), altbraun: mix(mix(DECKE.braun, DECKE.pech, 0.35), DECKE.moench, 0.12), first: mix(DECKE.dunkelrot, DECKE.rot, 0.3), rinne: mix(P.darkMetal, P.ink, 0.3), zink: mix(FASSADE.zink, FASSADE.blech, 0.35),
  ocker: mix(mix(HOLZ.eiche, LACK.ocker, 0.25), HOLZ.dunkel, 0.25), schiefer: mix(DECKE.schiefer, P.ink, 0.4), eisen: mix(P.darkMetal, P.ink, 0.6), gold: mix(P.gold, P.brass, 0.3), lamelle: mix(HOLZ.dunkel, P.ink, 0.35), traufe: mix(HOLZ.dunkel, HOLZ.schwarz, 0.5),
  hell: mix(FASSADE.weiss, FASSADE.frost, 0.6), stuck: mix(FASSADE.creme, STEIN.hellsand, 0.5), stucktief: mix(STEIN.hellsand, FASSADE.kalk, 0.6), weinrot: mix(LACK.weinrot, HOLZ.schwarz, 0.5),
  grau: mix(FASSADE.kiesel, FASSADE.zink, 0.4), gewaende: mix(mix(LACK.weinrot, HOLZ.laerche, 0.55), STEIN.rotsand, 0.2), braun: mix(HOLZ.schwarz, LACK.weinrot, 0.18), tafel: mix(FASSADE.creme, LACK.sonne, 0.2),
  gruen: mix(mix(P.wall[4], DECKE.gras, 0.14), STEIN.granit, 0.36), zier: mix(FASSADE.kiesel, P.wall[4], 0.16), ziertief: mix(FASSADE.kalk, STEIN.granit, 0.3), sockel: mix(STEIN.granit, STEIN.bruch, 0.35),
};
const FLACH = { caps: 'f', sides: false };
const ZV = 1; // Straßenwand

/** Fenster: glatter Rahmen, vier Flügel mit Sprossen. x Mitte, y Unterkante, w und h außen. */
function fenster(b, x, y, w, h, o = {}) {
  const { F, G, lod } = b;
  const { rahmen = FARBE.weiss, holz = FARBE.holz, rand = 0.17, quer = 0.52, sprossen = 2, bank = true } = o;
  F.box(x, y, 0.012, w, h, 0.05, rahmen, { skip: 'k', bottom: true });
  const [lw, lh] = [w - 2 * rand, h - 2 * rand + 0.06];
  const y0 = y + rand - 0.06;
  F.rect(x, y0, 0.047, lw, lh, FARBE.tief);
  F.rect(x, y0, 0.056, lw - 0.06, lh - 0.05, holz);
  const licht = b.brennt(x, y);
  if (lod) G.rect(x, y0 + 0.07, 0.068, lw - 0.22, lh - 0.2, glas(), { licht });
  else {
    const fw = lw / 2 - 0.13;
    for (const [t0, t1] of [[0.07, lh * quer - 0.05], [lh * quer + 0.05, lh - 0.12]]) {
      for (const s of [-1, 1]) {
        G.rect(x + s * (fw / 2 + 0.035), y0 + t0, 0.067, fw, t1 - t0, glas(), { licht });
        for (let i = 1; i < sprossen; i++) F.rect(x + s * (fw / 2 + 0.035), y0 + t0 + ((t1 - t0) * i) / sprossen - 0.015, 0.078, fw, 0.03, holz);
      }
    }
  }
  if (bank) F.box(x, y - 0.03, 0.07, w - 0.2, 0.08, 0.18, FARBE.rinne, { skip: 'k', bottom: true });
}
const glas = () => FARBE.glas;
/** Fallrohr vor der Wand. */
function fallrohr(b, x, y1, farbe = FARBE.rinne) {
  const { F, lod } = b;
  const seg = lod ? 3 : 6;
  F.rod([x, 0.05, 0.12], [x, y1 - 0.6, 0.12], 0.065, farbe, { seg });
  F.rod([x, y1 - 0.6, 0.12], [x, y1, 0.42], 0.065, farbe, { seg });
}
/** Eisernes Geländer eines Balkons, w breit und t tief. */
function gelaender(b, x, y, w, t) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  const seite = l => {
    const n = lod ? 5 : Math.max(5, Math.round(l / 0.17));
    for (let i = 0; i <= n; i++) F.rect(-l / 2 + (l * i) / n, 0, 0, lod ? 0.06 : 0.035, 0.94, eisen, { beide: true });
    for (const [q, h] of [[0.04, 0.04], [0.9, 0.06], ...(lod ? [] : [[0.3, 0.03], [0.62, 0.03]])]) F.rect(0, q, 0.012, l, h, eisen, { beide: true });
    if (!lod) for (let i = 0; i < n; i++) F.rect(-l / 2 + (l * (i + 0.5)) / n, 0.41, 0.004, 0.11, 0.11, eisen, { beide: true });
  };
  b.at(x, y, t, 0, () => seite(w));
  for (const s of [-1, 1]) b.at(x + s * (w / 2), y, t / 2, (s * Math.PI) / 2, () => seite(t));
}
/** Konsole wie eine Rolle unter dem Balkon. */
const konsole = (b, x, y, h) => {
  b.F.box(x, y + 0.12, 0.26, 0.32, h - 0.12, 0.38, FARBE.stein, { skip: 'k', bottom: true });
  b.F.box(x, y, 0.16, 0.36, 0.17, 0.26, FARBE.stein, { skip: 'k', bottom: true });
};

// ---- Das Alte Rathaus ----------------------------------------------------------------------------------------------------------------------------
const [BX, TIEFE] = [16, 22.9]; // rechte vordere Ecke, Tiefe
const SCHRAEG = 4.65; // so weit läuft die Gassenseite nach hinten auswärts
const LANG = Math.hypot(SCHRAEG, TIEFE);
const [NX, NZ] = [TIEFE / LANG, SCHRAEG / LANG]; // so schaut die Gassenseite
const RINNE = 9.12;
const KNICK = 12.9;
const FIRST = 16.7;
const PROFIL = [[0.32, RINNE], [-0.15, 9.9], [-0.62, 10.85], [-1, 11.85], [-1.37, KNICK]];
const TURM = { x: 7.91, w: 3.46, vorn: 0.16 };
const HOF = 11.7; // Tiefe des Flügels am Markt
/** Eckpunkte des Umrisses, um e nach außen: links vorn, rechts vorn, rechts hinten. */
const umriss = e => [[0, e], [BX + (e * (1 - NZ)) / NX, e], [BX + (e + NZ * (TIEFE + e)) / NX, -TIEFE - e]];
/** Innenseite des Gassenflügels bei der Tiefe z, um e vom First zum Hof. */
const innen = (e, z) => BX + (e - NZ * z) / NX;

/** Das Mansarddach: unten steil und geschweift, oben flacher. Es läuft um die Ecke in die Gasse und fällt innen zum Hof. */
function rathausdach(b) {
  const { F, lod } = b;
  const { ziegel, ziegelbraun, first, rinne } = FARBE;
  const profil = lod ? PROFIL.filter((_, i) => i % 2 === 0) : PROFIL;
  const XH = 9; // dort endet hinten der Gassenflügel
  b.dach(() => {
    for (let i = 0; i + 1 < profil.length; i++) {
      const [[e0, y0], [e1, y1]] = [profil[i], profil[i + 1]];
      const [u, o] = [umriss(e0), umriss(e1)];
      F.quad([0, y0, e0], [u[1][0], y0, u[1][1]], [o[1][0], y1, o[1][1]], [0, y1, e1], ziegel);
      F.quad([u[1][0], y0, u[1][1]], [u[2][0], y0, u[2][1]], [o[2][0], y1, o[2][1]], [o[1][0], y1, o[1][1]], ziegel);
      F.quad([u[2][0], y0, u[2][1]], [XH, y0, u[2][1]], [XH, y1, o[2][1]], [o[2][0], y1, o[2][1]], ziegel);
    }
    if (!lod) F.tri([0, RINNE, 0], [0, RINNE, 0.32], [0, 9.65, 0], ziegel); // links steht die Traufe vor das Nachbarhaus, dort sähe man sonst unter das Dach
    // das obere Dach: First am Markt, First in der Gasse, dazwischen Grat und Kehle
    const [a, m] = [-1.2, -6.55];
    const [u, f] = [umriss(a), umriss(m)];
    const h = -TIEFE - m; // Ende des Firsts hinten
    const fh = [innen(m, h), FIRST, h];
    const [l, ecke] = [[1.9, FIRST, m], [f[1][0], FIRST, m]];
    const y = KNICK + 0.04;
    const [gz, ge] = [-HOF, -HOF];
    const hof = [innen(ge, gz), y, gz];
    F.quad([0, y, a], [u[1][0], y, a], ecke, l, ziegelbraun);
    F.quad([u[1][0], y, a], [u[2][0], y, u[2][1]], fh, ecke, ziegelbraun);
    F.quad([hof[0], y, gz], [0, y, gz], l, ecke, ziegelbraun);
    F.quad([innen(ge, -TIEFE - a), y, -TIEFE - a], hof, ecke, fh, ziegelbraun);
    F.tri([u[2][0], y, u[2][1]], [innen(ge, -TIEFE - a), y, -TIEFE - a], fh, ziegelbraun);
    F.tri([0, y, gz], [0, y, a], l, ziegelbraun);
    if (lod) return;
    F.rod(l, ecke, 0.12, first, { seg: 6, caps: true }); F.rod(ecke, fh, 0.12, first, { seg: 6, caps: true }); F.rod([u[1][0], y, a], ecke, 0.11, first, { seg: 6, caps: true }); F.rod([u[2][0], y, u[2][1]], fh, 0.11, first, { seg: 6, caps: true });
    for (let i = 0; i + 1 < PROFIL.length; i++) { const [p, q] = [PROFIL[i], PROFIL[i + 1]].map(([e, k]) => { const [x, z] = umriss(e)[1]; return [x, k + 0.02, z]; }); F.rod(p, q, 0.1, first, { seg: 6 }); }
  });
  // die Kante zwischen den Dächern und die Schneefänge darüber
  const kante = (x0, x1) => {
    const [mx, w] = [(x0 + x1) / 2, x1 - x0];
    b.dach(() => F.box(mx, KNICK - 0.09, -1.2, w, 0.1, 0.24, rinne, { skip: 'k', bottom: true }));
    if (lod) return;
    b.dach(() => { for (const q of [0.2, 0.36]) F.rod([x0 + 0.2, KNICK + q, -1.5], [x1 - 0.2, KNICK + q, -1.5], 0.022, rinne, { seg: 3 }); const n = Math.round(w / 0.8); for (let i = 0; i <= n; i++) F.rod([x0 + 0.2 + ((w - 0.4) * i) / n, KNICK + 0.05, -1.5], [x0 + 0.2 + ((w - 0.4) * i) / n, KNICK + 0.4, -1.5], 0.022, rinne, { seg: 3 }); });
  };
  kante(0, TURM.x - TURM.w / 2); kante(TURM.x + TURM.w / 2, BX - 1);
  b.at(BX, 0, 0, Math.atan2(NX, NZ), () => kante(1, LANG - 1.2));
}
/** Gaube mit rundem Blechdach und ockerfarbenem Rahmen; z = 0 ist die Wand darunter. */
function gaube(b, x) {
  const { F, G, lod } = b;
  const { ocker, rinne, holz, schiefer } = FARBE;
  const n = lod ? 4 : 8;
  const bogen = (w, h, y) => Array.from({ length: n + 1 }, (_, i) => { const t = 1 - (2 * i) / n; return [x + (t * w) / 2, y + h * (1 - t * t)]; });
  const z = -0.24;
  F.box(x, 9.62, z - 0.5, 1.12, 1.9, 0.94, schiefer, { skip: 'fkt' });
  F.extrude([[x - 0.56, 9.62], [x + 0.56, 9.62], ...bogen(1.12, 0.2, 11.5)], z - 0.03, z, ocker, { caps: 'f', bottom: true });
  F.box(x, 9.52, z - 0.1, 1.2, 0.18, 0.3, rinne, { skip: 'k', bottom: true });
  F.extrude([[x - 0.39, 9.84], [x + 0.39, 9.84], ...bogen(0.78, 0.13, 11.2)], z, z + 0.02, holz, FLACH);
  const licht = b.brennt(x, 10);
  for (const s of [-1, 1]) for (const [y, h] of lod ? [[9.91, 1.3]] : [[9.91, 0.6], [10.6, 0.6]]) {
    G.rect(x + s * 0.18, y, z + 0.032, 0.29, h, FARBE.glas, { licht });
    if (!lod) F.rect(x + s * 0.18, y + h / 2 - 0.012, z + 0.042, 0.29, 0.024, holz);
  }
  const [a, i] = [bogen(1.36, 0.24, 11.54), bogen(1.36, 0.24, 11.43)];
  b.dach(() => F.extrude([...a, ...i.reverse()], z - 1.05, z + 0.12, rinne, { bottom: true }));
}
/** Der Wappenstein über der Tür zum unteren Balkon: im schwarzen Oval ein goldener Reiter. */
function wappen(b, x, y) {
  const { F, lod } = b;
  const { wappen: stein, tief, gold } = FARBE;
  const n = lod ? 8 : 26;
  const rand = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const r = lod ? 1 : 1 + 0.09 * Math.sin(a * 6 + 0.5); return [x + Math.cos(a) * 0.4 * r, y + Math.sin(a) * 0.46 * r]; });
  F.extrude(rand, 0.02, 0.17, stein, { caps: 'f', bottom: true });
  F.extrude(circle(1, lod ? 7 : 14).map(([p, q]) => [x + p * 0.2, y + q * 0.27]), 0.17, 0.185, tief, FLACH);
  if (lod) { F.rect(x, y - 0.12, 0.196, 0.2, 0.22, gold); return; }
  for (const t of [[[-0.12, -0.02], [0.08, -0.04], [0.12, 0.06], [-0.1, 0.05]], [[0.06, 0], [0.16, 0.1], [0.13, 0.14], [0.04, 0.06]], [[-0.12, -0.02], [-0.08, -0.02], [-0.12, -0.16], [-0.15, -0.16]], [[0.04, -0.03], [0.08, -0.03], [0.15, -0.12], [0.12, -0.14]], [[-0.05, 0.04], [0.02, 0.04], [0.01, 0.18], [-0.05, 0.18]], [[0.05, 0.02], [0.07, 0.02], [0.05, 0.22], [0.03, 0.22]]]) F.poly(outward(t).map(([p, q]) => [x + p, y + q, 0.198]), gold);
}
/** Der Turm steht auf der Mitte der Marktseite: zwei Balkone, Tür im Bogen, Uhr, Schallfenster und die geschweifte Haube mit der Fahne. */
function rathausturm(b) {
  const { F, G, lod } = b;
  const { rosa, weiss, stein, holz, holzdunkel, glas: scheibe, tief, lamelle, schiefer, traufe, eisen, gold, rinne } = FARBE;
  const { w } = TURM;
  const n = lod ? 6 : 14;
  F.box(0, 8.6, -w / 2, w, 9.95, w, rosa, { skip: 'bt' });
  F.box(0, 0, -0.1, w, 8.6, 0.2, rosa, { skip: 'kbt' });
  // unten die Haustür mit ihrem Oberlicht
  F.box(0, 0, 0.03, 2.2, 3.24, 0.12, weiss, { skip: 'kb' });
  F.rect(0, 0.02, 0.1, 1.78, 2.98, holzdunkel);
  G.rect(0, 2.42, 0.112, 1.6, 0.46, scheibe, { licht: true });
  for (const s of [-1, 1]) { F.rect(s * 0.42, 0.1, 0.112, 0.74, 2.12, holz); if (!lod) for (const [y, h] of [[0.22, 0.62], [1, 1.05]]) F.rect(s * 0.42, y, 0.122, 0.5, h, holzdunkel); }
  if (!lod) for (const x of [-0.6, -0.2, 0.2, 0.6]) b.xf([x, 2.65, 0.124], [0, 0, Math.PI / 4], 1, () => { F.rect(0, -0.16, 0, 0.03, 0.32, holz); F.rect(0, -0.015, 0, 0.32, 0.03, holz); });
  // zwei Balkone übereinander auf je zwei Konsolen
  for (const [y, tiefe, oben] of [[4.22, 1.05, 0.3], [8.55, 1.1, 0.48]]) {
    for (const s of [-1, 1]) konsole(b, s * 1.04, y - 0.86, 0.86);
    F.box(0, y, tiefe / 2 - 0.08, 2.86, oben * 0.45, tiefe - 0.16, stein, { skip: 'k', bottom: true });
    F.box(0, y + oben * 0.45, tiefe / 2 + 0.02, 3.2, oben * 0.55, tiefe + 0.04, weiss, { skip: 'k', bottom: true });
    gelaender(b, 0, y + oben, 3, tiefe - 0.06);
  }
  // die Tür im ersten Stock, darüber der Wappenstein
  F.box(0, 4.53, 0.03, 1.8, 3.05, 0.12, stein, { skip: 'k', bottom: true });
  F.rect(0, 4.56, 0.1, 1.36, 2.78, holz);
  for (const s of [-1, 1]) for (const [y, h] of [[5.2, 1.25], [6.6, 0.62]]) { G.rect(s * 0.33, y, 0.112, 0.5, h, scheibe, { licht: b.brennt(s, y) }); if (!lod) F.rect(s * 0.33, y + h / 2, 0.122, 0.5, 0.03, holz); }
  wappen(b, 0, 7.76);
  // die hohe Tür im Bogen
  F.extrude(arch(0, 1.46, 9.03, 3.55, n), 0, 0.05, weiss, { caps: 'f' });
  F.extrude(arch(0, 1.08, 9.03, 3.36, n), 0.05, 0.062, holz, FLACH);
  for (const s of [-1, 1]) { G.rect(s * 0.26, 10.05, 0.074, 0.4, 0.68, scheibe, { licht: true }); G.rect(s * 0.26, 10.95, 0.074, 0.42, 0.84, scheibe, { licht: true }); }
  G.extrude(arch(0, 0.92, 11.86, 0.46, n), 0.062, 0.074, scheibe, { ...FLACH, licht: true });
  if (!lod) {
    for (const y of [10.39, 11.36]) F.rect(0, y, 0.086, 0.94, 0.03, holz);
    for (const s of [-1, 1]) b.xf([s * 0.26, 11.37, 0.088], [0, 0, Math.PI / 4], 1, () => { F.rect(0, -0.26, 0, 0.025, 0.52, holz); F.rect(0, -0.012, 0, 0.52, 0.025, holz); });
    for (const a of [-0.8, 0, 0.8]) b.xf([0, 11.86, 0.088], [0, 0, a], 1, () => F.rect(0, 0, 0, 0.03, 0.44, holz));
  }
  // Gesims und Uhr
  for (const s of [-1, 1]) F.box(s * (w / 4 + 0.29), 13.02, 0, w / 2 - 0.42, 0.26, 0.2, weiss, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(s * (w / 2 + 0.03), 13.02, -w / 2 + 0.05, 0.14, 0.26, w + 0.1, weiss, { skip: s > 0 ? 'l' : 'r', bottom: true });
  const scheiben = [[0.79, 0.06, weiss], [0.68, 0.12, rinne], [0.47, 0.13, FASSADE.weiss]];
  for (const [r, z, farbe] of scheiben) F.extrude(circle(r, lod ? 10 : 22).map(([p, q]) => [p, 13.98 + q]), 0, z, farbe, { caps: 'f', bottom: true });
  if (!lod) for (let i = 0; i < 12; i++) b.xf([0, 13.98, 0.14], [0, 0, (i / 12) * Math.PI * 2], 1, () => F.rect(0, 0.31, 0, i % 3 ? 0.035 : 0.06, 0.12, tief));
  for (const [a, l, q] of [[-1.2, 0.24, 0.05], [Math.PI, 0.34, 0.035]]) b.xf([0, 13.98, 0.15], [0, 0, a], 1, () => F.rect(0, -0.05, 0, q, l + 0.05, tief));
  // Schallfenster nach vorn und zu beiden Seiten
  const schall = () => {
    F.box(0, 15.05, 0.01, 1.36, 2.72, 0.06, weiss, { skip: 'k', bottom: true });
    F.rect(0, 15.22, 0.046, 1.02, 2.38, tief);
    if (lod) { F.rect(0, 15.3, 0.056, 0.86, 2.1, lamelle); return; }
    for (let i = 0; i < 15; i++) F.rect(0, 15.27 + i * 0.155, 0.056, 0.96, 0.085, lamelle);
    F.rect(0, 15.22, 0.066, 0.09, 2.38, traufe);
  };
  schall();
  for (const s of [-1, 1]) b.at(s * (w / 2), 0, -w / 2, (s * Math.PI) / 2, schall);
  // die Haube
  const quadrat = r => outward([[-r, -r], [r, -r], [r, r], [-r, r]]);
  b.at(0, 0, -w / 2, 0, () => {
    loft(F, [[quadrat(1.7), 18.45], [quadrat(1.98), 18.72]], traufe, { top: false, bottom: true });
    b.dach(() => {
      loft(F, [[2.02, 18.7], [2.02, 18.8], [1.74, 18.98], [1.62, 19.3], [1.6, 19.95], [1.5, 20.45], [1.26, 20.85], [0.88, 21.08], [0.2, 21.2]].map(([r, y]) => [quadrat(r), y]), schiefer, { bottom: true });
      F.cyl(0, 21.15, 0, 0.17, 0.1, 1.15, schiefer, { seg: lod ? 4 : 7 });
      F.ball(0, 22.55, 0, 0.3, schiefer, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
      F.rod([0, 22.7, 0], [0, 25.8, 0], 0.045, eisen, { seg: 4 });
      F.box(0, 24.2, 0, 1.75, 0.5, 0.04, eisen, { bottom: true });
      F.tri([0.88, 24.25, 0], [1.3, 24.45, 0], [0.88, 24.65, 0], eisen, { beide: true });
      if (!lod) { for (const [x, l] of [[-0.45, 0.62], [0.42, 0.55]]) F.box(x, 24.34, 0, l, 0.2, 0.052, gold, { bottom: true }); for (const s of [-1, 1]) b.xf([-0.95, 24.45, 0], [0, 0, s * 0.8], 1, () => F.box(0, -0.02, 0, 0.45, 0.04, 0.04, eisen, { bottom: true })); }
    });
  });
}
/** Pilaster an der Ecke mit Fuß. */
const pilaster = (b, x, w) => { b.F.box(x, 0, 0.02, w, 8.42, 0.08, FARBE.weiss, { skip: 'kbt' }); b.F.box(x, 0, 0.03, w + 0.12, 1.15, 0.14, FARBE.weiss, { skip: 'kb' }); };
/** Gurt, Gesims und Rinne an einer Wand von x0 bis x1. */
function gesims(b, x0, x1, z = 0, ueberstand = 0) {
  const { F } = b;
  const { weiss, rinne } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, 4.12, z + 0.02, l, 0.34, 0.09, weiss, { skip: 'k', bottom: true });
  F.box(m, 8.4, z + 0.03, l, 0.24, 0.16, weiss, { skip: 'k', bottom: true });
  F.box(m, 8.6, z + 0.12, l, 0.34, 0.34, weiss, { skip: 'k', bottom: true });
  F.box(m + ueberstand / 2, 8.93, z + 0.24, l + Math.abs(ueberstand), 0.2, 0.24, rinne, { skip: 'k', bottom: true }); // (bis ins Gesims, sonst Himmel dazwischen)
}
function rathaus(b) {
  const { F, G, lod } = b;
  const { rosa, weiss, tief, holz, rinne, glas: scheibe } = FARBE;
  // die Marktseite: vier Achsen, die beiden inneren stehen etwas vor
  F.rect(BX / 2, 0, 0, BX, 8.98, rosa);
  for (const [x0, x1] of [[3.4, TURM.x - TURM.w / 2], [TURM.x + TURM.w / 2, 12]]) F.box((x0 + x1) / 2, 0, 0.03, x1 - x0, 8.9, 0.06, rosa, { skip: 'kbt' });
  pilaster(b, 0.46, 0.8); pilaster(b, 15.3, 0.8);
  gesims(b, 0, 3.4, 0, -0.02); gesims(b, 3.4, TURM.x - TURM.w / 2, 0.06); gesims(b, TURM.x + TURM.w / 2, 12, 0.06); gesims(b, 12, BX - 0.6);
  // an der Ecke laufen Gurt, Gesims und Rinne in die Gasse weiter
  for (const [e, y0, y1, farbe] of [[0.065, 4.12, 4.46, weiss], [0.11, 8.4, 8.64, weiss], [0.29, 8.6, 8.94, weiss], [0.36, 8.93, 9.13, rinne]]) prism(F, [[BX - 0.6, e], umriss(e)[1], [BX + NZ * 0.6 + NX * e, NZ * e - NX * 0.6], [BX - 0.3, -0.3]], y0, y1, farbe, { bottom: true });
  for (const [x, z] of [[2.31, 0], [5.0, 0.06], [10.75, 0.06], [13.47, 0]]) b.at(x, 0, z, 0, () => { fenster(b, 0, 0.9, 1.34, 2.32, { sprossen: 3 }); fenster(b, 0, 5.4, 1.34, 2.24, { sprossen: 3 }); });
  for (const x of [2.35, 4.8, 11.0, 13.1]) gaube(b, x);
  b.at(TURM.x, 0, TURM.vorn, 0, () => rathausturm(b));
  fallrohr(b, 0.03, 8.98);
  // die Seite an der Gasse: sieben Achsen, die drei mittleren stehen etwas vor
  b.at(BX, 0, 0, Math.atan2(NX, NZ), () => {
    F.rect(LANG / 2, 0, 0, LANG, 8.98, rosa);
    const [m0, m1, m] = [7.05, 16.3, 11.7];
    F.box((m0 + m1) / 2, 0, 0.03, m1 - m0, 8.9, 0.06, rosa, { skip: 'kbt' });
    pilaster(b, 0.46, 0.8); pilaster(b, LANG - 0.5, 0.9);
    gesims(b, 0.6, m0); gesims(b, m0, m1, 0.06); gesims(b, m1, LANG + 0.3, 0, 0.02);
    for (const [x, z] of [[2.53, 0], [5.7, 0], [8.85, 0.06], [14.5, 0.06], [17.7, 0], [20.75, 0]]) b.at(x, 0, z, 0, () => { fenster(b, 0, 0.9, 1.34, 2.32, { sprossen: 3 }); fenster(b, 0, 5.4, 1.34, 2.24, { sprossen: 3 }); });
    // die mittlere Achse ist breiter, unten mit einem Dreiecksgiebel, oben mit einem Gesims
    b.at(m, 0, 0.06, 0, () => {
      fenster(b, 0, 0.9, 1.86, 2.5, { sprossen: 3 });
      F.box(0, 3.4, 0.08, 1.94, 0.4, 0.14, weiss, { skip: 'kt', bottom: true });
      F.box(0, 3.78, 0.14, 2.4, 0.14, 0.32, weiss, { skip: 'k', bottom: true });
      F.extrude([[-1.2, 3.92], [1.2, 3.92], [0, 4.62]], 0, 0.3, weiss, { caps: 'f' });
      F.extrude([[-0.78, 4.0], [0.78, 4.0], [0, 4.45]], 0.3, 0.312, rosa, FLACH);
      fenster(b, 0, 5.4, 1.86, 2.4, { sprossen: 3 });
      F.box(0, 8.02, 0.1, 2.1, 0.13, 0.24, weiss, { skip: 'k', bottom: true });
    });
    for (const x of [4.2, 7.9, 15.7, 19.1]) gaube(b, x);
    // in der Mitte steht eine breite weiße Gaube aus Stein mit geschwungenem Giebel
    b.at(m, 0, -0.2, 0, () => {
      const halb = [[0.95, 9.5], [0.86, 9.62], [0.74, 9.95], [0.72, 11.6], [0.78, 11.7], [0.72, 11.82], [0.5, 12.02], [0.26, 12.13], [0, 12.17]];
      const bogen = [...halb, ...halb.slice(0, -1).reverse().map(([p, q]) => [-p, q])];
      F.box(0, 9.5, -0.64, 1.42, 2.2, 1.24, rosa, { skip: 'fkt' });
      F.extrude(bogen, -0.06, 0.02, weiss, { caps: 'f', bottom: true });
      F.extrude(arch(0, 0.98, 9.86, 1.8, lod ? 4 : 9), 0.02, 0.032, tief, FLACH);
      F.extrude(arch(0, 0.86, 9.92, 1.68, lod ? 4 : 9), 0.032, 0.044, holz, FLACH);
      for (const s of [-1, 1]) for (const [y, h] of lod ? [[10, 1.2]] : [[10, 0.6], [10.7, 0.56]]) G.rect(s * 0.2, y, 0.056, 0.31, h, scheibe, { licht: b.brennt(m, 10) });
      const [a, i] = [halb.slice(4), halb.slice(4).map(([p, q]) => [p * 1.12 + (p ? 0.03 : 0), q + 0.09])];
      const kappe = [...i, ...i.slice(0, -1).reverse().map(([p, q]) => [-p, q]), ...a.slice(0, -1).map(([p, q]) => [-p, q]), ...a.slice().reverse()];
      b.dach(() => F.extrude(kappe, -1.45, 0.14, rinne, { bottom: true }));
    });
    fallrohr(b, 1.15, 8.98); fallrohr(b, LANG - 1.1, 8.98);
  });
  rathausdach(b);
  // hinten und zum Hof glatte Wände
  const [xh, xr] = [9, BX + SCHRAEG];
  b.at((xh + xr) / 2, 0, -TIEFE, Math.PI, () => F.rect(0, 0, 0, xr - xh, 8.98, rosa));
  F.poly([[0, 0, -HOF], [0, KNICK, -HOF], [innen(-HOF, -HOF), KNICK, -HOF], [innen(-HOF, -HOF), 0, -HOF]], rosa);
  F.poly([[xh, 0, -HOF], [xh, KNICK, -HOF], [xh, KNICK, -TIEFE + 1.37], [xh, RINNE, -TIEFE - 0.3], [xh, 0, -TIEFE]], rosa);
}

// ---- Markt 2, 3 und 4 ------------------------------------------------------------------------------------------------------------------------------
/** Dach mit dem First längs der Straße über x0 bis x1, dazu glatte Giebel und die Rückwand. */
function laengsdach(b, x0, x1, trauf, first, tiefe, dach, putz, u = 0.36) {
  const { F } = b;
  const [m, xm, w] = [-tiefe / 2, (x0 + x1) / 2, x1 - x0];
  b.dach(() => {
    F.quad([x0, trauf, u], [x1, trauf, u], [x1, first, m], [x0, first, m], dach);
    F.quad([x1, trauf, -tiefe - u], [x0, trauf, -tiefe - u], [x0, first, m], [x1, first, m], dach);
    if (!b.lod) F.rod([x0 + 0.05, first + 0.02, m], [x1 - 0.05, first + 0.02, m], 0.13, FARBE.first, { seg: 6 });
  });
  const rand = trauf + (u * (first - trauf)) / (tiefe / 2 + u) - 0.08; // so hoch liegt das Dach über der Wand
  const giebel = [[-tiefe / 2, 0], [tiefe / 2, 0], [tiefe / 2, rand], [0, first - 0.08], [-tiefe / 2, rand]];
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, m, (s * Math.PI) / 2, () => F.extrude(giebel, -0.02, 0, putz, FLACH));
  b.at(xm, 0, -tiefe, Math.PI, () => F.rect(0, 0, 0, w, trauf, putz));
  if (!b.lod) F.rect(xm, trauf - 0.25, -0.01, w, rand - trauf + 0.29, putz); // hinter der Rinne reicht die Vorderwand bis unter das Dach
}
/** Markt 2: weiß, zwei Reihen Fenster mit Stuck, unten der Laden (ohne Aufschrift). */
function markt2(b) {
  const { F, G, lod } = b;
  const { hell, stuck, stucktief, weinrot, laden, zink, tief, ziegelbraun } = FARBE;
  const B = 11.9;
  F.rect(B / 2, 0, 0, B, 12.2, hell);
  laengsdach(b, 0, B, 12.38, 16.2, 11.6, ziegelbraun, hell, 0.42);
  // die Bänder: ein schmales, eins mit Zahnschnitt, ein schmales, oben das Kranzgesims mit Konsolen
  F.box(B / 2, 3.62, 0.03, B - 0.02, 0.12, 0.12, stuck, { skip: 'k', bottom: true });
  for (const [y, h, z] of [[4.55, 0.2, 0.08], [4.75, 0.22, 0.16], [4.93, 0.1, 0.26]]) F.box(B / 2, y, 0.03, B - 0.02, h, z, stuck, { skip: 'k', bottom: true });
  for (const [y, h, z] of [[8.32, 0.14, 0.12], [8.46, 0.12, 0.22]]) F.box(B / 2, y, 0.03, B - 0.02, h, z, stuck, { skip: 'k', bottom: true });
  F.box(B / 2, 11.05, 0.02, B - 0.02, 0.55, 0.08, stuck, { skip: 'k', bottom: true });
  F.box(B / 2, 11.58, 0.12, B - 0.02, 0.4, 0.36, stuck, { skip: 'k', bottom: true });
  F.box(B / 2, 11.96, 0.22, B - 0.02, 0.2, 0.52, stuck, { skip: 'k', bottom: true });
  F.box(B / 2, 12.16, 0.42, B - 0.02, 0.15, 0.18, zink, { skip: 'k', bottom: true });
  const n = lod ? 12 : 27;
  for (let i = 0; i < n; i++) F.box(((i + 0.5) * B) / n, 11.22, 0.16, 0.18, 0.37, 0.24, stuck, { skip: 'k', bottom: true });
  if (!lod) for (let i = 0; i < 40; i++) F.rect(((i + 0.5) * B) / 40, 4.6, 0.074, 0.14, 0.12, stucktief);
  for (const x of [1.45, 3.35, 5.75, 7.97, 10.4]) for (const [y, h] of [[5.06, 1.8], [8.6, 1.6]]) {
    fenster(b, x, y, 1.26, h + 0.14, { rahmen: stuck, holz: weinrot, rand: 0.14, quer: 0.64, sprossen: 1, bank: false });
    // der Sturz mit seinem Rankenfeld und dem Gesims darüber
    F.box(x, y + h + 0.13, 0.03, 1.3, 0.34, 0.11, stuck, { skip: 'k', bottom: true });
    F.rect(x, y + h + 0.19, 0.092, 1, 0.2, stucktief);
    if (!lod) for (const s of [-1, 1]) { F.extrude(circle(0.08, 6).map(([p, q]) => [x + s * 0.17 + p, y + h + 0.29 + q]), 0.09, 0.115, stuck, { caps: 'f' }); F.extrude(circle(0.07, 6).map(([p, q]) => [x + s * 0.37 + p, y + h + 0.29 + q]), 0.09, 0.115, stuck, { caps: 'f' }); }
    F.box(x, y + h + 0.46, 0.1, 1.56, 0.12, 0.28, stuck, { skip: 'k', bottom: true });
  }
  // ein leeres Feld zwischen den Stockwerken
  for (const [x, y, w, h] of [[5.95, 7.66, 7.9, 0.05], [5.95, 8.13, 7.9, 0.05], [2.02, 7.66, 0.05, 0.52], [9.88, 7.66, 0.05, 0.52]]) F.rect(x, y, 0.016, w, h, stuck);
  // unten Tür, Schaufenster und der Eingang
  F.rect(1.25, 0, 0.02, 0.92, 2.9, weinrot); F.rect(1.25, 2.1, 0.032, 0.76, 0.7, tief);
  for (const [x, w, y0, y1] of [[2.88, 1.35, 0.85, 2.95], [5.6, 1.75, 0.05, 2.98], [8.12, 1.62, 0.75, 3.05], [10.3, 1.6, 0.75, 3.05]]) {
    F.rect(x, y0, 0.02, w, y1 - y0, weinrot);
    for (const s of [-1, 1]) for (const [p, q] of [[y0 + 0.07, y1 - 1.02], [y1 - 0.94, y1 - 0.07]]) G.rect(x + s * (w / 4 - 0.005), p, 0.034, w / 2 - 0.11, q - p, laden, { licht: true });
    if (y0 > 0.5) F.box(x, y0 - 0.08, 0.06, w + 0.1, 0.08, 0.16, zink, { skip: 'k', bottom: true });
  }
  fallrohr(b, B - 0.24, 12.2, zink);
}
/** Markt 3: niedriges weißes Haus mit rotbraunen Fensterrahmen, dunkler Ladenfront aus Holz und großem altem Ziegeldach. */
function markt3(b) {
  const { F, G, lod } = b;
  const { grau, gewaende, hell, braun, tafel, laden, zink, tief, altbraun, eisen, sockel } = FARBE;
  const B = 10.7;
  F.rect(B / 2, 0, 0, B, 7.8, grau);
  laengsdach(b, 0, B, 7.98, 15.4, 11.8, altbraun, grau, 0.4);
  F.box(B / 2, 7.3, 0.06, B - 0.02, 0.26, 0.2, gewaende, { skip: 'k', bottom: true });
  F.box(B / 2, 7.54, 0.14, B - 0.02, 0.24, 0.38, gewaende, { skip: 'k', bottom: true });
  F.box(B / 2, 7.76, 0.38, B - 0.06, 0.15, 0.2, zink, { skip: 'k', bottom: true });
  for (const x of [1.9, 3.73, 5.85, 8.34]) fenster(b, x, 5.1, 1.3, 1.76, { rahmen: gewaende, holz: hell, rand: 0.2, quer: 0.64, sprossen: 1, bank: false });
  // die Ladenfront: zwei Kästen aus dunklem Holz, darüber leere helle Tafeln
  F.box(B / 2, 0, 0.012, B - 0.02, 0.3, 0.06, sockel, { skip: 'kb' });
  for (const [x0, x1, tafelbreite] of [[0.15, 4.85, 3.5], [5.15, 8.1, 1.8]]) {
    const [m, w] = [(x0 + x1) / 2, x1 - x0];
    F.box(m, 0.3, 0.05, w, 3.3, 0.14, braun, { skip: 'k', bottom: true });
    F.box(m, 3.56, 0.14, w + 0.14, 0.24, 0.36, braun, { skip: 'k', bottom: true });
    F.rect(m, 3.06, 0.132, tafelbreite, 0.38, tafel);
    for (const x of x0 < 1 ? [x0 + 0.2, 1.72, 2.98, x1 - 0.2] : [x0 + 0.2, x1 - 0.2]) F.box(x, 0.3, 0.1, 0.24, 2.7, 0.14, braun, { skip: 'kt', bottom: true });
  }
  for (const [x, w] of [[1.03, 1.1], [3.82, 1.4], [6.62, 2.2]]) G.rect(x, 0.62, 0.134, w, 2.28, laden, { licht: true });
  F.rect(2.35, 0.32, 0.134, 0.98, 2.58, mix(braun, HOLZ.laerche, 0.25));
  F.box(9.08, 0, 0.02, 1.44, 2.9, 0.08, gewaende, { skip: 'kb' });
  F.rect(9.08, 0.02, 0.066, 0.98, 2.66, braun);
  G.rect(9.08, 2.02, 0.078, 0.8, 0.54, laden, { licht: true });
  if (!lod) for (const s of [-1, 1]) F.rect(9.08 + s * 0.23, 0.22, 0.078, 0.32, 1.5, tief);
  // im Dach fünf kleine Dachfenster, unten der Schneefang, am First ein Kamin
  const [m, k] = [(7.98 - 15.4) / (0.4 + 5.9), 15.4];
  const neig = Math.atan(-m);
  const luke = (x, z, w, h, farbe) => b.xf([x, k + m * (z + 5.9), z], [neig - Math.PI / 2, 0, 0], 1, () => { F.box(0, -h / 2, 0.03, w, h, 0.12, eisen, { skip: 'k', bottom: true }); G.rect(0, -h / 2 + 0.07, 0.1, w - 0.14, h - 0.14, farbe); });
  b.dach(() => {
    for (const x of [1.95, 5.3, 8.4]) luke(x, -1, 0.95, 0.85, FARBE.glas);
    for (const x of [2.75, 5.4]) luke(x, -3.9, 0.6, 0.5, FARBE.glas);
    if (!lod) { for (const q of [0.12, 0.3]) F.rod([0.2, 8.5 + q, 0.02], [B - 0.2, 8.5 + q, 0.02], 0.022, zink, { seg: 3 }); for (let i = 0; i <= 13; i++) F.rod([0.2 + (i * (B - 0.4)) / 13, 8.4, 0.02], [0.2 + (i * (B - 0.4)) / 13, 8.84, 0.02], 0.022, zink, { seg: 3 }); }
  });
  F.box(6.2, 14.4, -6.3, 0.7, 1.9, 0.55, STEIN.gelbsand, { skip: 'b' });
  fallrohr(b, 0.1, 7.8, zink);
}
/** Markt 4: der grüne Giebel mit seiner hellen Zierde aus Pilastern und Voluten. */
function markt4(b) {
  const { F, G, lod } = b;
  const { gruen, zier, ziertief, hell, laden, braun, tief, sockel, ziegel, first, zink } = FARBE;
  const [B, T] = [8.7, 12];
  const m = B / 2;
  const [trauf, spitze] = [7.72, 13.75];
  F.extrude([[0, 0], [B, 0], [B, trauf], [m, spitze - 0.12], [0, trauf]], -0.04, 0, gruen, { caps: 'f' }); // (mit Rand: Das Nachbarhaus steht 3 cm weiter hinten)
  b.dach(() => {
    const [u, v] = [0.14, 0.14];
    const y = trauf - (u * (spitze - trauf)) / m;
    F.quad([B, trauf, v], [B, trauf, -T], [m, spitze, -T], [m, spitze, v], ziegel);
    F.quad([-u, y, -T], [-u, y, v], [m, spitze, v], [m, spitze, -T], ziegel);
    // die roten Ziegel am Rand des Giebels
    for (const s of [-1, 1]) { const x = s > 0 ? B : -u; const p = [[x, (s > 0 ? trauf : y) + 0.02], [m, spitze + 0.02], [m, spitze - 0.16], [x, (s > 0 ? trauf : y) - 0.16]]; F.extrude(outward(p), 0.02, 0.17, first, { bottom: true }); }
    F.box(m, spitze - 0.02, 0.08, 0.26, 0.2, 0.24, first, { bottom: true });
  });
  b.at(0, 0, -T / 2, -Math.PI / 2, () => F.rect(0, 0, 0, T, trauf - 0.1, gruen));
  b.at(m, 0, -T, Math.PI, () => F.extrude([[-m, 0], [m, 0], [m, trauf - 0.1], [0, spitze - 0.12], [-m, trauf - 0.1]], -0.02, 0, gruen, FLACH));
  F.box(-0.09, 7.42, -T / 2 + 0.05, 0.18, 0.14, T, zink, { skip: 'r', bottom: true });
  // die beiden Gesimse
  for (const [y, h, z] of [[7.36, 0.16, 0.14], [7.52, 0.16, 0.26]]) F.box(m, y, 0.03, B - 0.02, h, z, zier, { skip: 'k', bottom: true });
  for (const [y, h, z] of [[3.72, 0.16, 0.16], [3.88, 0.16, 0.3]]) F.box(m, y, 0.03, B - 0.02, h, z, zier, { skip: 'k', bottom: true });
  // drei Fenster im ersten Stock mit geradem Sturz
  for (const x of [2.32, 4.58, 7.1]) {
    fenster(b, x, 4.98, 1.24, 1.82, { rahmen: zier, holz: hell, rand: 0.17, quer: 0.66, sprossen: 1, bank: false });
    F.box(x, 6.8, 0.03, 1.24, 0.24, 0.1, zier, { skip: 'k', bottom: true });
    F.box(x, 7.03, 0.08, 1.42, 0.1, 0.24, zier, { skip: 'k', bottom: true });
    F.box(x, 4.86, 0.08, 1.42, 0.12, 0.22, ziertief, { skip: 'k', bottom: true });
  }
  // die Zierde im Giebel: in der Mitte zwei hohe Pilaster, daneben zwei niedrige, dazwischen Voluten
  const saeule = (x, w, y1) => { F.box(m + x, 7.7, 0.05, w, y1 - 7.7, 0.14, zier, { skip: 'kbt' }); F.box(m + x, 7.7, 0.06, w + 0.12, 0.18, 0.2, zier, { skip: 'kb' }); F.box(m + x, y1 - 0.16, 0.06, w + 0.1, 0.14, 0.2, zier, { skip: 'k', bottom: true }); };
  F.rect(m, 7.7, 0.02, 1.42, 3.5, zier); F.rect(m, 10.28, 0.034, 0.86, 0.72, ziertief); F.rect(m, 7.82, 0.034, 0.86, 0.85, ziertief);
  for (const s of [-1, 1]) {
    saeule(s * 0.7, 0.3, 11.12); saeule(s * 1.98, 0.3, 9.86);
    F.box(m + s * 1.52, 9.84, 0.06, 1.42, 0.2, 0.2, zier, { skip: 'k', bottom: true }); F.box(m + s * 1.52, 10.03, 0.1, 1.54, 0.14, 0.32, zier, { skip: 'k', bottom: true });
    const volute = [[0.86, 10.17], [2.0, 10.17], [2.02, 10.4], [1.85, 10.56], [1.6, 10.58], [1.38, 10.7], [1.12, 11.0], [0.86, 11.12]];
    F.extrude(outward(volute.map(([p, q]) => [m + s * p, q])), 0, 0.09, zier, { caps: 'f' });
    F.extrude(circle(0.14, lod ? 5 : 10).map(([p, q]) => [m + s * 1.74 + p, 10.37 + q]), 0.09, 0.13, ziertief, { caps: 'f' });
    fenster(b, m + s * 1.44, 8.62, 0.72, 1.08, { rahmen: zier, holz: hell, rand: 0.09, quer: 0.62, sprossen: 1, bank: false });
    F.box(m + s * 1.44, 8.5, 0.05, 0.86, 0.12, 0.16, ziertief, { skip: 'k', bottom: true });
  }
  fenster(b, m, 8.82, 0.96, 1.3, { rahmen: zier, holz: hell, rand: 0.09, quer: 0.62, sprossen: 1, bank: false });
  F.box(m, 11.12, 0.08, 1.86, 0.2, 0.26, zier, { skip: 'k', bottom: true }); F.box(m, 11.31, 0.13, 2.06, 0.16, 0.4, zier, { skip: 'k', bottom: true });
  const kopf = [[0.86, 11.47], [0.8, 11.62], [0.62, 11.68], [0.48, 11.84], [0.44, 12.1], [0.3, 12.34], [0, 12.44]];
  F.extrude(outward([...kopf, ...kopf.slice(0, -1).reverse().map(([p, q]) => [-p, q])].map(([p, q]) => [m + p, q])), 0, 0.12, zier, { caps: 'f' });
  F.extrude(circle(1, lod ? 7 : 14).map(([p, q]) => [m + p * 0.24, 11.95 + q * 0.3]), 0.12, 0.132, tief, FLACH);
  G.extrude(circle(1, lod ? 7 : 14).map(([p, q]) => [m + p * 0.19, 11.95 + q * 0.25]), 0.132, 0.144, FARBE.glas, FLACH);
  if (!lod) F.rect(m, 11.7, 0.156, 0.05, 0.5, hell);
  // unten der Laden: Pfeiler, zwei Schaufenster und in der Mitte zwei Türen unter einem flachen Dreiecksgiebel
  F.box(m, 0, 0.02, B - 0.02, 0.36, 0.1, sockel, { skip: 'kb' });
  F.box(0.39, 0.36, 0.04, 0.74, 3.36, 0.1, zier, { skip: 'kbt' });
  if (!lod) for (let i = 1; i < 7; i++) F.rect(0.39, 0.36 + i * 0.48, 0.094, 0.72, 0.04, ziertief);
  for (const x of [1.0, 3.42, 4.62, 5.82, 8.22]) { F.box(x, 0.36, 0.07, 0.34, 2.75, 0.18, zier, { skip: 'kbt' }); F.box(x, 3.04, 0.09, 0.46, 0.16, 0.26, zier, { skip: 'k', bottom: true }); F.box(x, 0, 0.09, 0.44, 0.44, 0.26, sockel, { skip: 'kb' }); }
  for (const x of [2.21, 7.02]) { F.rect(x, 0.42, 0.074, 2.04, 2.68, braun); G.rect(x, 0.5, 0.086, 1.88, 2.5, laden, { licht: true }); }
  for (const x of [4.02, 5.22]) { F.rect(x, 0.02, 0.074, 0.86, 3.04, braun); G.rect(x, 0.72, 0.086, 0.6, 1.5, laden, { licht: true }); }
  F.extrude([[3.2, 4.04], [6.0, 4.04], [4.6, 4.62]], 0, 0.24, zier, { caps: 'f' });
  F.extrude([[3.75, 4.12], [5.45, 4.12], [4.6, 4.47]], 0.24, 0.252, ziertief, FLACH);
  fallrohr(b, B - 0.1, 7.4, zink);
}

export const rathausWurzen = bauwerk(46.8, 18.6, 23, b => b.xf([5.14 * S, 0, ZV * S], [0, 0, 0], S, () => {
  rathaus(b);
  b.at(-11.9, 0, 0, 0, () => markt2(b));
  b.at(-22.6, 0, -0.03, 0, () => markt3(b));
  b.at(-31.3, 0, 0, 0, () => markt4(b));
}));

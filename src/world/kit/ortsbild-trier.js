// Trier, die Westseite des Hauptmarkts, wie man sie hinter dem Petrusbrunnen sieht: links die Steipe mit den Zinnen und dem steilen
// Dach, um die Ecke in der Dietrichstraße das Rote Haus, rechts zurückgesetzt das gelbe und das rosa Giebelhaus und das graue Eckhaus.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';

const ROTWAND = mix(mix(LACK.weinrot, STEIN.rotsand, 0.35), STEIN.bruch, 0.12); // die Quader am Roten Haus
const FARBE = {
  weiss: mix(FASSADE.weiss, PUTZ.weiss[0], 0.5), rot: mix(LACK.weinrot, LACK.lachs, 0.25), kappe: mix(DECKE.dunkelrot, LACK.lachs, 0.35), sims: mix(mix(LACK.ocker, STEIN.bruch, 0.5), P.ink, 0.42), blau: mix(mix(LACK.taube, LACK.kornblume, 0.45), P.ink, 0.12),
  gold: mix(P.gold, LACK.ocker, 0.4), dach: mix(mix(DECKE.schiefer, LACK.taube, 0.35), P.ink, 0.2), glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), rahmen: FASSADE.weiss, tief: mix(DUNKEL, FASSADE.anthrazit, 0.2), eisen: mix(FASSADE.blech, STEIN.bruch, 0.3), speer: mix(P.darkMetal, P.ink, 0.4), haut: STEIN.tufflicht,
  zier: mix(LACK.lachs, STEIN.rotsand, 0.55), gelb: mix(PUTZ.bunt[0], PUTZ.hell[1], 0.42), gelbZier: mix(mix(STEIN.bruch, LACK.weinrot, 0.22), P.ink, 0.06), rosa: mix(mix(LACK.rosa, LACK.lachs, 0.3), FASSADE.weiss, 0.62), rosaZier: mix(FASSADE.blech, LACK.weinrot, 0.14),
  putz: mix(FASSADE.frost, FASSADE.weiss, 0.5), schatten: mix(FASSADE.frost, FASSADE.zink, 0.45), feld: mix(LACK.kornblume, FASSADE.weiss, 0.5), loewe: LACK.kornblume, vase: mix(FASSADE.zink, STEIN.hellsand, 0.3), schieferhell: mix(DECKE.schieferhell, LACK.taube, 0.35),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss -------------------------------------------------------------------------------------------------------------
const VORN = -0.55; // Vorderwand der Steipe
const [SX, SB, ST] = [-5.8, 5.5, 8]; // Steipe: Mitte, halbe Breite, Tiefe
const ZURUECK = -3.95; // so weit steht die Front der beiden Giebelhäuser hinten
const RH = 8.95; // Breite des Roten Hauses

/** Baut an einer Seite der Steipe: s = -1 Dietrichstraße, s = 1 zum gelben Haus. x = 0 liegt u Meter hinter der vorderen Ecke. */
const anSeite = (b, s, u, bau) => b.at(SX + s * SB, 0, VORN - u, (s * Math.PI) / 2, bau);

/** Kielbogen um x: unten bauchig, oben in eine Spitze gezogen. */
function kiel(x, w, y, h, n) {
  const halb = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const [a, c, d] = [(1 - t) ** 3 + 3 * t * (1 - t) ** 2 * 1.14, 3 * t * t * (1 - t) * 0.12, 3 * t * (1 - t) ** 2 * 0.5 + 3 * t * t * (1 - t) * 0.5 + t ** 3];
    return [(w / 2) * (a + c), h * d];
  });
  return [...halb.map(([px, py]) => [x + px, y + py]), ...halb.slice(0, -1).reverse().map(([px, py]) => [x - px, y + py])];
}
/** Band entlang eines Linienzugs, für die Schnecken an den Giebeln. */
function schweif(b, pts, breit, z0, z1, farbe) {
  const seite = s => pts.map(([x, y], i) => {
    const [[ax, ay], [cx, cy]] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const l = Math.hypot(cx - ax, cy - ay);
    return [x - (s * breit * (cy - ay)) / l / 2, y + (s * breit * (cx - ax)) / l / 2];
  });
  b.F.extrude(outward([...seite(1), ...seite(-1).reverse()]), z0, z1, farbe, { caps: 'f' });
}
/** Punkte an beiden Seiten eines Giebels: rechts wie angegeben, links gespiegelt. */
const beide = pts => [...pts, ...[...pts].reverse().map(([x, y]) => [-x, y])];

// ---- Die Steipe ----------------------------------------------------------------------------------------------------------------
const [KAEMPFER, B1, B2, B3, GESIMS, WEHR, ZINNE] = [1.8, 5.1, 9, 12.3, 15, 16.1, 17.05]; // Höhen: Sockel, vier Gesimse, Brüstung, Zinnen

/** Zwei spitze Lichter nebeneinander. oben: im dritten Stock sind die Spitzen rot gefüllt. */
function spitzpaar(b, x, y, wo, oben) {
  const { F, G, lod } = b;
  const { rot, blau, rahmen, glas, gold } = FARBE;
  const [w, h, a] = oben ? [0.52, 1.95, 0.33] : [0.66, 2.1, 0.41];
  const n = lod ? 2 : 6;
  for (const s of [-1, 1]) {
    const m = x + s * a;
    F.extrude(arch(m, w + 0.2, y, h + 0.14, n, true), 0, lod ? 0.03 : 0.07, oben ? blau : rot, { caps: 'f', sides: !lod });
    if (oben) {
      F.extrude(arch(m, w, y, h, n, true), 0.07, 0.08, rot, FLACH);
      F.rect(m, y, 0.09, w - 0.02, h - 0.5, rahmen);
      G.rect(m, y + 0.06, 0.1, w - 0.14, h - 0.62, glas, { licht: b.brennt(wo + s, y) });
      if (!lod) F.rect(m, y + h - 0.42, 0.09, 0.2, 0.12, gold);
    } else {
      if (!lod) F.extrude(arch(m, w + 0.02, y, h, n, true), 0.07, 0.08, blau, FLACH);
      F.extrude(arch(m, w - 0.08, y, h - 0.1, n, true), 0.08, 0.09, rahmen, FLACH);
      G.extrude(arch(m, w - 0.24, y + 0.06, h - 0.32, n, true), 0.09, 0.1, glas, { ...FLACH, licht: b.brennt(wo + s, y) });
    }
  }
  if (!lod && !oben) F.rect(x, y + h + 0.06, 0.02, 0.13, 0.13, gold);
}
/** Rechteckiges Fenster mit rotem Gewände und Mittelpfosten. */
function eckfenster(b, x, y, wo) {
  const { F, G, lod } = b;
  F.box(x, y, 0.03, 1.5, 2.05, 0.08, FARBE.rot, { skip: 'kb' });
  for (const s of [-1, 1]) {
    F.rect(x + s * 0.35, y, 0.08, 0.54, 1.9, FARBE.rahmen);
    G.rect(x + s * 0.35, y + 0.06, 0.09, 0.4, 1.76, FARBE.glas, { licht: b.brennt(wo + s, y) });
  }
  if (!lod) F.box(x, y + 2.05, 0.06, 1.62, 0.08, 0.14, FARBE.rot, { skip: 'k', bottom: true });
}

/** Ein Bogen des Erdgeschosses: roter Kielbogen mit blauem Rand über der Öffnung. zier: vorn mit goldenen Krabben. */
function laubenbogen(b, x, w, offen, hoch, zier) {
  const { F, lod } = b;
  const { rot, blau, gold } = FARBE;
  const n = lod ? 5 : 12;
  const m = lod ? 4 : 10;
  const h = B1 - KAEMPFER - 0.42;
  const loch = arch(x, offen, KAEMPFER, hoch, m, true);
  F.extrude(kiel(x, w, KAEMPFER, h, n), 0, 0.1, rot, { caps: 'f', holes: [loch.map(([px, py]) => [px, py <= KAEMPFER ? py + 0.001 : py])] });
  // blauer Rand außen und um die Öffnung
  const rand = (s, d) => kiel(x, w - d, KAEMPFER, h - d * 1.7, n).slice(0, n + 1).map(([px, py]) => [x + s * (px - x), py]);
  for (const s of [-1, 1]) F.extrude(outward([...rand(s, 0), ...rand(s, 0.2).reverse()]), 0.1, 0.2, blau, { caps: 'f' });
  if (!lod) {
    const innen = arch(x, offen + 0.26, KAEMPFER, hoch + 0.2, m, true);
    F.extrude(outward([...innen.slice(1), innen[0], loch[0], ...loch.slice(2).reverse(), loch[1]].map(([px, py]) => [px, py])), 0.1, 0.15, blau, { caps: 'f' });
  }
  F.box(x, B1 - 0.44, 0.12, 0.2, 0.12, 0.24, blau, { skip: 'k', bottom: true });
  F.box(x, B1 - 0.32, 0.14, 0.5, 0.2, 0.26, gold, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(x + s * (offen / 2 + 0.2), KAEMPFER - 0.16, 0.06, 0.5, 0.17, 0.16, blau, { skip: 'k', bottom: true });
  if (!zier) return;
  const kante = kiel(x, w + 0.12, KAEMPFER, h + 0.1, lod ? 4 : 7);
  for (const [i, [px, py]] of kante.entries()) if (i && i !== (kante.length - 1) / 2 && i < kante.length - 1) F.box(px, py - 0.07, 0.13, 0.18, 0.18, 0.18, gold, { skip: 'k', bottom: true });
}

/** Heiliger auf einer Konsole unter seinem Baldachin. */
function heiliger(b, x, kleid, mantel) {
  const { F, lod } = b;
  const { kappe, gold } = FARBE;
  F.frust(x, 2.3, 0.2, 0.12, 0.12, 0.44, 0.38, 0.4, kappe, { skip: 'k', bottom: true });
  figur(b, x, 2.7, 0.2, 1.4, kleid);
  if (!lod) {
    F.box(x + 0.12, 2.72, 0.32, 0.2, 0.95, 0.14, mantel, { skip: 'k', bottom: true });
    F.box(x, 3.88, 0.22, 0.2, 0.2, 0.2, FARBE.haut);
  }
  F.box(x, 4.24, 0.2, 0.56, 0.2, 0.42, kappe, { skip: 'k', bottom: true });
  for (const d of lod ? [0] : [-0.21, 0, 0.21]) F.frust(x + d, 4.44, 0.24, 0.12, 0.12, 0.02, 0.02, 0.34, d ? kappe : gold, { skip: 'b' });
}
/** Ritter an der Ecke, die Lanze zur Mitte geneigt. */
function ritter(b, s) {
  const { F, lod } = b;
  const x = s * (SB - 0.3);
  F.frust(x, 6.05, 0.22, 0.1, 0.1, 0.62, 0.42, 0.42, FARBE.kappe, { skip: 'k', bottom: true });
  if (lod) F.frust(x, 6.47, 0.22, 0.4, 0.3, 0.5, 0.34, 1.85, FARBE.eisen, { skip: 'b' });
  else {
    for (const d of [-0.12, 0.12]) F.frust(x + d, 6.47, 0.22, 0.17, 0.2, 0.2, 0.22, 0.84, FARBE.eisen, { skip: 'b' });
    F.frust(x, 7.24, 0.22, 0.46, 0.28, 0.3, 0.22, 0.24, FARBE.eisen, { bottom: true });
    F.frust(x, 7.46, 0.22, 0.32, 0.24, 0.5, 0.32, 0.38, FARBE.eisen, { skip: 'b' });
    F.box(x, 7.84, 0.22, 0.14, 0.1, 0.14, FARBE.speer, { skip: 'tb' });
    F.box(x, 7.92, 0.22, 0.25, 0.26, 0.25, FARBE.haut);
    F.frust(x, 8.12, 0.22, 0.52, 0.46, 0.2, 0.2, 0.22, FARBE.eisen, { bottom: true });
    F.rod([x - s * 0.24, 7.74, 0.24], [x - s * 0.62, 7.6, 0.36], 0.07, FARBE.eisen, { seg: 5, caps: true });
    F.rod([x + s * 0.24, 7.78, 0.24], [x + s * 0.4, 7.5, 0.26], 0.07, FARBE.eisen, { seg: 5, caps: true });
    F.rod([x + s * 0.4, 7.5, 0.26], [x + s * 0.2, 7.28, 0.32], 0.06, FARBE.eisen, { seg: 5, caps: true });
  }
  F.rod([x - s * 0.36, 6.4, 0.34], [x - s * 1.05, 9.35, 0.34], 0.035, FARBE.speer, { seg: 4, caps: true });
  F.box(x - s * 1.12, 8.92, 0.36, 0.3, 0.32, 0.06, FARBE.gold, { bottom: true });
}

/** Umriss der Brüstung: An den Ecken wölben sich kleine runde Türme vor. d macht ihn größer. */
function wehrgang(d, n) {
  const [r, e] = [1.2 + d, 1]; // Radius und Abstand des Mittelpunkts von beiden Wänden
  const pts = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const [cx, cz] = [[SB - e, -e], [-SB + e, -e], [-SB + e, -ST + e], [SB - e, -ST + e]][k];
    // von der einen Wandebene bis zur anderen
    const w = Math.acos((e + d) / r);
    for (let i = 0; i <= n; i++) { const t = a - w + (i / n) * (Math.PI / 2 + 2 * w); pts.push([cx + r * Math.cos(t), cz + r * Math.sin(t)]); }
  }
  return pts;
}
/** Zinne in der Flucht der Wand: weiß, mit rotem Rand aus Sandstein. */
function zinne(b, x) {
  const { F, lod } = b;
  const { weiss, kappe } = FARBE;
  F.box(x, WEHR, -0.22, 0.92, ZINNE - WEHR, 0.4, weiss, { skip: 'b' });
  if (!lod) for (const s of [-1, 1]) F.box(x + s * 0.5, WEHR, -0.22, 0.12, ZINNE - WEHR, 0.44, kappe, { skip: 'b' });
  F.box(x, ZINNE, -0.22, 1.16, 0.12, 0.5, kappe, { bottom: true });
}
/** Zinne auf einem runden Eckturm, um die Diagonale gelegt. */
function eckzinne(b, sx, sz) {
  const { F, lod } = b;
  const [cx, cz] = [sx * (SB - 1), sz > 0 ? -1 : -ST + 1];
  const mitte = Math.atan2(sz, sx);
  const n = lod ? 2 : 5;
  const bogen = (r, w) => Array.from({ length: n + 1 }, (_, i) => { const t = mitte + (i / n - 0.5) * w; return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
  const stueck = (ra, ri, w) => outward([...bogen(ra, w), ...bogen(ri, w).reverse()]);
  loft(F, [[stueck(1.2, 0.82, 0.95), WEHR], [stueck(1.2, 0.82, 0.95), ZINNE]], FARBE.weiss, { top: false });
  loft(F, [[stueck(1.25, 0.77, 1.1), ZINNE], [stueck(1.25, 0.77, 1.1), ZINNE + 0.12]], FARBE.kappe, { bottom: true });
  if (!lod) for (const s of [-1, 1]) {
    const t = mitte + s * 0.52;
    b.at(cx + 1.01 * Math.cos(t), 0, cz + 1.01 * Math.sin(t), -t, () => F.box(0, WEHR, 0, 0.44, ZINNE - WEHR, 0.12, FARBE.kappe, { skip: 'b' }));
  }
}
/** Goldene Muschel unter dem Eckturm und das Tier, das dort als Wasserspeier hockt. */
function eckschmuck(b, sx, sz) {
  const { F, lod } = b;
  const { gold, kappe } = FARBE;
  const n = lod ? 3 : 7;
  const schale = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (i / n) * Math.PI; return [0.66 * Math.cos(a), GESIMS - 0.18 + 0.42 * Math.sin(a)]; });
  const [cx, cz] = [sx * (SB - 1), sz > 0 ? 0 : -ST];
  if (sz > 0) b.at(cx, 0, cz, 0, () => F.extrude(schale, 0, 0.16, gold, { caps: 'f' }));
  b.at(sx * SB, 0, sz > 0 ? -1 : -ST + 1, (sx * Math.PI) / 2, () => F.extrude(schale, 0, 0.16, gold, { caps: 'f' }));
  b.at(sx * (SB - 0.1), 0, sz > 0 ? -0.1 : -ST + 0.1, Math.atan2(sx, sz), () => {
    F.rod([0, GESIMS + 0.02, -0.1], [0, GESIMS + 0.14, 0.62], 0.15, kappe, { seg: lod ? 4 : 6, r1: 0.1, caps: true });
    if (!lod) F.box(0, GESIMS + 0.06, 0.62, 0.26, 0.24, 0.24, kappe, { bottom: true });
  });
}

function dachgaube(b, x, y) {
  const { F, G } = b;
  const z = -ST / 2 + (3.1 * (24.3 - y)) / 8.4; // auf der Dachfläche
  F.box(x, y - 0.3, z - 0.5, 0.62, 1, 1.2, FARBE.dach, { skip: 'b' });
  G.rect(x, y + 0.02, z + 0.11, 0.4, 0.5, FARBE.glas, { licht: b.brennt(x, y) });
  F.box(x, y - 0.08, z + 0.12, 0.46, 0.1, 0.08, FARBE.weiss, { skip: 'k', bottom: true });
  F.extrude([[x - 0.46, y + 0.66], [x + 0.46, y + 0.66], [x, y + 1.42]], z - 1.2, z + 0.2, FARBE.dach);
}

function steipe(b) {
  const { F, G, lod } = b;
  const { weiss, rot, sims, dach, tief, glas, kappe, blau } = FARBE;
  const seitlich = SB - 0.35;
  b.at(SX, 0, VORN, 0, () => {
    // Erdgeschoss: vorn drei offene Bögen, dahinter Schaufenster
    const bogen = [-3.15, 0, 3.1];
    F.box(0, 0, -(0.9 + ST) / 2, 2 * seitlich, B1, ST - 0.9, tief, { skip: 'b' });
    nischenwand(b, 2 * seitlich, KAEMPFER, B1, bogen, 2.1, 1.75, 0.9, weiss, true);
    for (const [x0, x1] of [[-seitlich, -4.2], [-2.1, -1.05], [1.05, 2.05], [4.15, seitlich]]) F.box((x0 + x1) / 2, 0, -0.45, x1 - x0, KAEMPFER, 0.9, rot, { skip: 'b' });
    for (const x of bogen) {
      laubenbogen(b, x, 2.86, 2.1, 1.75, true);
      F.rect(x, 0.35, -0.89, 1.86, 2.2, rot);
      G.rect(x, 0.5, -0.88, 1.66, 1.9, glas, { licht: true });
    }
    for (const [x, kleid, mantel] of [[-5.15, STEIN.sandstein, rot], [-1.6, rot, LACK.ocker], [1.52, LACK.tanne, rot], [5.15, LACK.kornblume, blau]]) heiliger(b, x, kleid, mantel);
    // Obergeschosse
    F.box(0, B1, -ST / 2, 2 * SB, GESIMS - B1, ST, weiss, { skip: 'tb' });
    for (const [i, x] of [-3.4, -1.25, 1, 3.3].entries()) {
      spitzpaar(b, x, B1 + 0.15, i * 3);
      eckfenster(b, x, B2 + 0.12, i * 3 + 1);
      spitzpaar(b, x, B3 + 0.14, i * 3 + 2, true);
    }
    for (const y of [B1, B2, B3]) F.box(0, y - 0.1, -ST / 2, 2 * SB + 0.32, 0.2, ST + 0.32, sims, { bottom: true });
    for (const s of [-1, 1]) ritter(b, s);
    // Brüstung mit Zinnen und runden Ecken
    const n = lod ? 3 : 8;
    loft(F, [[wehrgang(0.16, n), GESIMS - 0.1], [wehrgang(0.16, n), GESIMS + 0.1]], sims, { bottom: true });
    loft(F, [[wehrgang(0, n), GESIMS], [wehrgang(0, n), WEHR]], weiss, { top: false });
    loft(F, [[wehrgang(0.03, n), WEHR - 0.02], [wehrgang(0.03, n), WEHR + 0.07]], kappe);
    for (const x of [-3.7, -1.85, 0, 1.85, 3.7]) zinne(b, x);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      eckzinne(b, sx, sz);
      if (sx < 0 || sz > 0) eckschmuck(b, sx, sz);
    }
    // das steile Schieferdach
    b.dach(() => loft(F, [[[[-4, -ST / 2 - 3.1], [4, -ST / 2 - 3.1], [4, -ST / 2 + 3.1], [-4, -ST / 2 + 3.1]], WEHR], [[[-2.55, -ST / 2 - 0.08], [2.55, -ST / 2 - 0.08], [2.55, -ST / 2 + 0.08], [-2.55, -ST / 2 + 0.08]], 24.3]], dach));
    for (const [x, y] of [[-1.8, 18.7], [1.8, 18.7], [0, 21.1]]) dachgaube(b, x, y);
  });
  // die Seite zur Dietrichstraße: drei verglaste Bögen, der Kamin, zwei Achsen
  anSeite(b, -1, ST / 2, () => {
    const bogen = [-2.4, 0.2, 2.76];
    nischenwand(b, ST, KAEMPFER, B1, bogen, 1.46, 1.7, 0.35, weiss, true);
    for (const [x0, x1] of [[-ST / 2, -3.13], [-1.67, -0.53], [0.93, 2.03], [3.49, ST / 2]]) F.box((x0 + x1) / 2, 0, -0.175, x1 - x0, KAEMPFER, 0.35, rot, { skip: 'b' });
    for (const [i, x] of bogen.entries()) { laubenbogen(b, x, 2.2, 1.46, 1.7); G.rect(x, 0.6, -0.33, 1.2, 1.7, glas, { licht: b.brennt(i, 7) }); }
    for (const [i, x] of [-1.85, 2.1].entries()) { spitzpaar(b, x, B1 + 0.15, 20 + i); eckfenster(b, x, B2 + 0.12, 22 + i); spitzpaar(b, x, B3 + 0.14, 24 + i, true); }
    for (const x of [-1.75, 2.05]) zinne(b, x);
    // Kamin mit dem roten Blendmaßwerk darunter, obenauf das runde Türmchen
    F.box(0.15, B2 - 0.12, 0, 1.36, ZINNE + 0.1 - B2, 0.4, weiss, { bottom: true });
    for (const y of [B2, B3, GESIMS]) F.box(0.15, y - 0.1, 0.05, 1.5, 0.2, 0.6, sims, { bottom: true });
    F.box(0.15, ZINNE - 0.02, -0.15, 1.5, 0.14, 0.9, kappe, { bottom: true });
    F.box(0.15, ZINNE + 0.12, -0.15, 1.1, 0.5, 0.74, weiss, { skip: 'b' });
    F.cyl(0.15, ZINNE + 0.62, -0.15, 0.42, 0.42, 0.95, weiss, { seg: lod ? 6 : 10 });
    F.cyl(0.15, ZINNE + 1.5, -0.15, 0.52, 0.04, 0.85, kappe, { seg: lod ? 6 : 10, bottom: true });
    F.box(0.15, 7.5, 0.06, 1.1, 1.36, 0.14, rot, { skip: 'k', bottom: true });
    if (!lod) {
      for (const s of [-1, 1]) { F.box(0.15 + s * 0.47, 7.36, 0.14, 0.18, 1.5, 0.2, rot, { skip: 'k', bottom: true }); F.extrude(arch(0.15 + s * 0.2, 0.32, 7.6, 0.72, 4, true), 0.13, 0.14, blau, FLACH); F.rect(0.15 + s * 0.2, ZINNE + 0.8, 0.28, 0.1, 0.4, tief); }
      F.extrude([[-0.2, 8.42], [0.5, 8.42], [0.15, 8.82]], 0.13, 0.16, blau, FLACH);
    }
  });
  // die Seite zum gelben Haus: eine Achse steht frei
  anSeite(b, 1, ST / 2, () => {
    nischenwand(b, ST, KAEMPFER, B1, [-2.25], 1.46, 1.7, 0.35, weiss, true);
    for (const [x0, x1] of [[-ST / 2, -2.98], [-1.52, ST / 2]]) F.box((x0 + x1) / 2, 0, -0.175, x1 - x0, KAEMPFER, 0.35, rot, { skip: 'b' });
    laubenbogen(b, -2.25, 2.2, 1.46, 1.7);
    G.rect(-2.25, 0.6, -0.33, 1.2, 1.7, glas, { licht: b.brennt(3, 7) });
    spitzpaar(b, -2.25, B1 + 0.15, 30);
    eckfenster(b, -2.25, B2 + 0.12, 31);
    spitzpaar(b, -2.25, B3 + 0.14, 32, true);
    for (const x of [-1.85, 0, 1.85]) zinne(b, x);
  });
  b.at(SX, 0, VORN - ST, Math.PI, () => { for (const x of [-3.2, -1.1, 1.1, 3.2]) zinne(b, x); });
}

// ---- Fenster der drei Bürgerhäuser ---------------------------------------------------------------------------------------------
/** Sprossenfenster nebeneinander in einem gemeinsamen Steinrahmen. xs = Mitten, w und h die Größe eines Fensters. */
function reihe(b, xs, y, w, h, stein, wo) {
  const { F, G, lod } = b;
  const [x0, x1] = [Math.min(...xs) - w / 2 - 0.2, Math.max(...xs) + w / 2 + 0.2];
  F.box((x0 + x1) / 2, y - 0.02, 0.03, x1 - x0, h + 0.24, 0.08, stein, { skip: 'kb' });
  F.box((x0 + x1) / 2, y - 0.16, 0.09, x1 - x0 + 0.2, 0.15, 0.2, stein, { skip: 'k', bottom: true });
  for (const [i, x] of xs.entries()) {
    F.rect(x, y, 0.08, w, h, FARBE.rahmen);
    G.rect(x, y + 0.07, 0.09, w - 0.14, h - 0.14, FARBE.glas, { licht: b.brennt(wo + i * 1.7, y) });
    if (lod) continue;
    F.rect(x, y, 0.1, 0.05, h, FARBE.rahmen);
    for (const t of h > 1.4 ? [0.25, 0.5, 0.75] : [0.33, 0.67]) F.rect(x, y + h * t - 0.025, 0.1, w, t === 0.5 ? 0.08 : 0.04, FARBE.rahmen);
  }
}
/** Kleiner Obelisk mit Kugel. */
function spitze(b, x, y, z, h, farbe) {
  const { F, lod } = b;
  F.frust(x, y, z, 0.3, 0.3, 0.1, 0.1, h - 0.12, farbe, { skip: 'b' });
  if (!lod) F.box(x, y + h - 0.16, z, 0.18, 0.17, 0.18, farbe, { bottom: true });
}

// ---- Das Rote Haus -------------------------------------------------------------------------------------------------------------
/** Goldene Schrift: Buchstaben als Striche, denn lesen kann man sie von der Straße nicht. */
function schrift(b, x, y, l, h) {
  const n = Math.round(l / 0.19);
  for (let i = 0; i < n; i++) if (i % 7 !== 5) b.F.rect(x + (i / (n - 1) - 0.5) * l, y, 0.02, i % 3 === 1 ? 0.11 : 0.05, i % 3 === 1 ? h * 0.3 : h, FARBE.gold);
}
function rotesHaus(b) {
  const { F, G, lod } = b;
  const { zier, dach, rahmen, glas, tief } = FARBE;
  const w = RH / 2;
  const [G1, G2, TRAUFE, S1, S2] = [3.35, 7.05, 10.8, 14, 16.9]; // Gesimse
  const tiefe = 11;
  F.box(0, 0, -tiefe / 2, RH, TRAUFE, tiefe, ROTWAND, { skip: 'b' });
  // der geschweifte Giebel in zwei Stufen
  F.extrude(beide([[4.3, TRAUFE], [4.4, 11.4], [4.15, 12.2], [3.8, 12.75], [3.75, 13.3], [3.35, 13.35], [3.1, 13.65], [3.35, S1]]), -0.4, 0, ROTWAND);
  F.extrude(beide([[3.3, S1], [3.5, 14.6], [3.2, 15.25], [2.72, 15.8], [2.1, 15.75], [1.6, 16], [1.28, 16.45], [1.25, S2]]), -0.4, 0, ROTWAND);
  F.extrude(beide([[1.32, S2 + 0.14], [1.2, S2 + 0.4], [0.85, S2 + 0.42], [0.8, S2 + 0.85], [0.35, S2 + 1.12]]), -0.32, 0.08, zier);
  for (const [y, l] of [[G1, RH], [G2, RH], [TRAUFE, RH], [S1, 7.3], [S2, 3]]) F.box(0, y - 0.06, 0.02, l + (y > S1 - 1 ? 0 : -0.02), 0.2, y > TRAUFE ? 0.96 : 0.4, zier, { bottom: true });
  spitze(b, 0, S2 + 1.1, -0.1, 1.15, zier);
  for (const s of [-1, 1]) {
    spitze(b, s * 3.78, 13.3, -0.18, 1, zier);
    F.box(s * 2.42, 15.72, -0.18, 0.62, 0.16, 0.5, zier, { bottom: true });
    F.box(s * 2.42, 15.88, -0.18, 0.3, 0.3, 0.3, zier, { bottom: true });
    const zug = (pts, breit) => schweif(b, (lod ? pts.filter((_, i) => i % 2 === 0) : pts).map(([x, y]) => [s * x, y]), breit, 0, 0.14, zier);
    zug([[3.05, 13.8], [3, 13.5], [3.2, 13], [3.75, 12.45], [4.08, 11.8], [3.85, 11.15], [3.3, 11.05], [2.8, 11.2], [2.75, 11.3]], 0.3);
    zug([[3.18, 16.3 - 0.55], [2.85, 15.5], [3.2, 14.95], [3.22, 14.55], [2.85, 14.25], [2.4, 14.4], [2.3, 14.75], [2.55, 15.05], [2.8, 14.9]], 0.26);
    zug([[1.5, 16.75], [1.42, 16.4], [1.6, 16.1], [1.95, 15.75], [2.3, 15.4]], 0.22);
    if (!lod) {
      zug([[2.7, 12.6], [2.55, 12.3], [2.85, 11.95], [3.35, 11.75], [3.6, 11.95], [3.5, 12.3]], 0.24);
      F.extrude(circle(0.22, 8).map(([px, py]) => [s * 3.25 + px, 11.5 + py]), 0, 0.16, zier, { caps: 'f' });
      zug([[1.05, 15.9], [1.25, 15.7], [1.5, 15.85], [1.42, 16.1]], 0.2);
    }
  }
  const ring = r => circle(r, lod ? 8 : 16).map(([px, py]) => [px, 16.22 + py]);
  F.extrude(ring(0.6), 0, 0.12, zier, { caps: 'f', holes: [ring(0.36)] });
  if (!lod) for (const s of [-1, 1]) F.box(s * 0.3, S2 + 0.68, 0.1, 0.26, 0.2, 0.1, ROTWAND, { skip: 'k', bottom: true }); // Augen der Fratze
  // Fensterreihen
  reihe(b, [-0.88, 0, 0.88], 14.2, 0.6, 1.05, zier, 40);
  reihe(b, [-1.42, -0.52, 0.52, 1.42], 12.05, 0.62, 1.3, zier, 41);
  for (const s of [-1, 1]) reihe(b, [1.12, 2.02, 2.92, 3.82].map(x => s * x), 8.35, 0.58, 1.75, zier, 42 + s);
  for (const m of [-2.98, 0, 2.98]) reihe(b, [m - 0.87, m, m + 0.87], 4.35, 0.6, 1.75, zier, 45 + m);
  for (const m of [-2.95, 2.88]) reihe(b, [m - 0.92, m, m + 0.92], 1.1, 0.62, 1.95, zier, 48 + m);
  // Heiliger in der Nische zwischen den Fenstern, darüber ein kleiner Giebel
  F.extrude(arch(0, 0.92, 8.3, 1.95, lod ? 4 : 8), 0, 0.02, tief, FLACH);
  figur(b, 0, 8.36, 0.16, 1.7, FARBE.weiss);
  F.box(0, 10.3, 0.14, 1.2, 0.14, 0.3, zier, { skip: 'k', bottom: true });
  F.extrude([[-0.62, 10.44], [0.62, 10.44], [0.3, 10.72], [-0.3, 10.72]], 0, 0.26, zier, { caps: 'f' });
  if (!lod) {
    for (const s of [-1, 1]) { schrift(b, s * 2.35, 10.42, 3.1, 0.2); F.box(s * 0.62, 7.82, 0.08, 0.72, 0.18, 0.16, zier, { skip: 'k', bottom: true }); }
    schrift(b, 0, 6.74, 8.2, 0.2);
    schrift(b, 0, 6.42, 7.4, 0.2);
  }
  // Portal: weiße Tür im Bogen zwischen zwei Säulen, darüber der gesprengte Giebel
  F.extrude(arch(0, 1.95, 0, 3.1, lod ? 5 : 10), 0, 0.06, zier, { caps: 'f' });
  F.rect(0, 0.1, 0.07, 1.6, 2.1, rahmen);
  G.extrude(arch(0, 1.6, 2.2, 0.82, lod ? 5 : 10).map(([px, py]) => [px, Math.max(2.2, py)]), 0.07, 0.08, glas, { ...FLACH, licht: b.brennt(50, 1) });
  for (const s of [-1, 1]) {
    if (!lod) G.rect(s * 0.4, 1, 0.08, 0.5, 1, glas);
    F.box(s * 1.16, 0, 0.12, 0.44, 0.9, 0.3, zier, { skip: 'kb' });
    F.box(s * 1.16, 0.9, 0.1, 0.32, 2.3, 0.24, zier, { skip: 'kb' });
    F.box(s * 1.16, 3.1, 0.14, 0.5, 0.36, 0.36, zier, { skip: 'k', bottom: true });
    F.extrude(outward([[s * 1.5, 3.48], [s * 0.6, 3.82], [s * 0.6, 3.66], [s * 1.1, 3.48]]), 0, 0.3, zier, { caps: 'f' });
    F.box(s * 1.16, 3.7, 0.12, 0.26, 0.5, 0.26, zier, { skip: 'k', bottom: true });
  }
  // das Dach hinter dem Giebel
  b.dach(() => F.extrude([[-w + 0.15, TRAUFE], [w - 0.15, TRAUFE], [0, 16.4]], -tiefe, -0.4, dach));
}

// ---- Das gelbe und das rosa Haus -----------------------------------------------------------------------------------------------
/** Giebelhaus mit zwei Fensterreihen und Laden. o: w Breite, t Traufhöhe, wand, zier, unten und oben die Fenster, rund: Segmentbogen statt Dreieck. */
function giebelhaus(b, o) {
  const { F, G, lod } = b;
  const { w, t, wand, zier, fenster, breit, rund } = o;
  const { tief, glas, dach, gold } = FARBE;
  const [h1, h2, h3] = [t + 2.05, t + 4, t + 5.15]; // drei Absätze des Giebels
  const k = w / 6.4; // Maßstab der Breite
  F.box(0, 0, -4.75, w, t, 9.5, wand, { skip: 'b' });
  // Laden mit drei Schaufenstern
  F.box(-0.12, 0, 0.02, 5.3 * k, 2.9, 0.08, zier, { skip: 'kb' });
  for (const x of [-1.78, -0.12, 1.54]) { F.rect(x * k, 0.08, 0.07, 1.46 * k, 2.6, tief); G.rect(x * k, 0.4, 0.08, 1.34 * k, 2.2, glas, { licht: true }); }
  reihe(b, fenster, 4.5, breit, 1.75, zier, o.wo);
  reihe(b, fenster, t - 2.55, breit, 1.75, zier, o.wo + 3);
  // Giebelfläche: unten geschweift, darüber zwei gerade Schrägen, obenauf ein kleines Häuschen für die Figur
  const kurve = [[3.02, t], [3.05, t + 0.35], [2.6, t + 0.85], [2.32, t + 1.4], [2.24, h1]];
  F.extrude(beide([...(lod ? kurve.filter((_, i) => i !== 1) : kurve), [2.2, h1 + 0.1], [1.32, h2 - 0.42], [1.3, h2]].map(([x, y]) => [x * k, y])), -0.36, 0, wand);
  F.box(0, t - 0.1, 0.02, w - 0.02, 0.22, 0.4, zier, { bottom: true });
  F.box(0, h1 - 0.05, 0.01, 4.5 * k, 0.13, 0.1, zier, { skip: 'k', bottom: true });
  F.box(0, h2 - 0.42, 0.01, 2.7 * k, 0.12, 0.1, zier, { skip: 'k', bottom: true });
  F.box(0, h2, -0.1, 3 * k, 0.24, 0.66, zier, { bottom: true });
  F.box(0, h2 + 0.24, -0.16, 1.16, h3 - h2 - 0.24, 0.42, rund ? wand : zier, { skip: 'b' });
  F.rect(0, h2 + 0.32, 0.06, 0.66, 0.72, tief);
  figur(b, 0, h2 + 0.32, 0.13, 0.66, o.figur);
  F.box(0, h3, -0.1, 1.5, 0.16, 0.66, zier, { bottom: true });
  const n = lod ? 4 : 8;
  const kopf = rund ? Array.from({ length: n + 1 }, (_, i) => [0.62 * Math.cos((i / n) * Math.PI), h3 + 0.16 + 0.52 * Math.sin((i / n) * Math.PI)]) : [[0.74, h3 + 0.16], [0, h3 + 0.74], [-0.74, h3 + 0.16]];
  F.extrude(kopf, -0.36, 0.16, zier);
  if (!lod) F.extrude(kopf.map(([x, y]) => [x * 0.62, h3 + 0.22 + (y - h3 - 0.16) * 0.62]), 0.16, 0.17, wand, FLACH);
  spitze(b, 0, h3 + 0.62, -0.1, 0.95, zier);
  for (const s of [-1, 1]) {
    spitze(b, s * 2.1 * k, h1 + 0.08, -0.14, 1, zier);
    spitze(b, s * 1.3 * k, h2 + 0.24, -0.1, 0.8, zier);
    const zug = (pts, dick) => schweif(b, (lod ? pts.filter((_, i) => i % 2 === 0) : pts).map(([x, y]) => [s * x * k, y]), dick, 0, 0.1, zier);
    zug([[2.24, h1 - 0.15], [2.3, h1 - 0.55], [2.6, t + 1.15], [2.86, t + 1.05], [2.9, t + 0.75], [2.95, t + 0.45], [2.7, t + 0.2], [2.5, t + 0.4], [2.68, t + 0.55]], 0.17);
    zug([[2.02, h1 + 0.1], [1.68, h1 + 0.72], [1.3, h2 - 0.42]], 0.18);
    zug([[0.66, h2 + 1.02], [0.78, h2 + 0.75], [0.76, h2 + 0.5], [1, h2 + 0.36], [1.08, h2 + 0.5]], 0.16);
    if (!lod && !rund) F.box(s * 0.86, h1 + 0.62, 0.05, 0.62, 0.1, 0.1, zier, { skip: 'k', bottom: true });
  }
  reihe(b, [-0.42, 0.42], t + 0.72, 0.58, 1.15, zier, o.wo + 5);
  const oval = r => circle(r, lod ? 8 : 14).map(([px, py]) => [px * 1.3, h1 + 0.72 + py]);
  F.extrude(oval(0.4), 0, 0.09, zier, { caps: 'f' });
  G.extrude(oval(0.23), 0.09, 0.1, glas, { ...FLACH, licht: b.brennt(o.wo, 9) });
  if (o.schild && !lod) for (let i = 0; i < 8; i++) F.box((i - 3.5) * 0.42, 3.35, 0.05, 0.28, 0.34, 0.1, gold === wand ? tief : mix(P.darkMetal, P.ink, 0.3), { skip: 'k', bottom: true });
  b.dach(() => F.extrude([[-w / 2 + 0.12, t], [w / 2 - 0.12, t], [0, t + 4.3]], -9.5, -0.36, dach));
}

// ---- Das graue Eckhaus ---------------------------------------------------------------------------------------------------------
/** Vase mit Deckel auf der Brüstung. */
function vase(b, x, y, z, h) {
  const { F, lod } = b;
  F.box(x, y, z, 0.36, h * 0.16, 0.36, FARBE.putz, { skip: 'b' });
  F.lathe(x, y + h * 0.16, z, (lod ? [[0.09, 0], [0.2, 0.4], [0.04, 0.84]] : [[0.09, 0], [0.1, 0.1], [0.19, 0.22], [0.21, 0.38], [0.13, 0.48], [0.17, 0.54], [0.12, 0.68], [0.04, 0.84]]).map(([r, t]) => [r * (h / 1.1), t * h]), FARBE.vase, { seg: lod ? 4 : 8 });
  if (!lod) F.box(x, y + h * 0.52, z, 0.42, 0.06, 0.42, FARBE.gold, { bottom: true });
}
/** Zwei Stockwerke zwischen Pfeilern: Fenster an den Stellen xs, Pfeiler an den Stellen ps. */
function pfeilerfront(b, w, xs, ps, wo) {
  const { F, G, lod } = b;
  const { putz, schatten, feld, rahmen, glas, gold, speer } = FARBE;
  for (const p of ps) {
    F.box(p, 4.1, 0.09, 0.62, 5.7, 0.2, putz, { skip: 'kb' });
    F.box(p, 9.8, 0.13, 0.74, 0.5, 0.3, putz, { skip: 'k', bottom: true });
    if (!lod) { F.box(p, 9.62, 0.2, 0.5, 0.2, 0.12, schatten, { skip: 'k', bottom: true }); F.box(p, 4.1, 0.14, 0.72, 0.5, 0.24, putz, { skip: 'kb' }); }
  }
  for (const [i, x] of xs.entries()) for (const y of [4.6, 7.85]) {
    F.rect(x, y, 0.02, 1.06, 2.35, rahmen);
    G.rect(x, y + 0.06, 0.03, 0.9, 2.2, glas, { licht: b.brennt(wo + i, y) });
    F.box(x, y + 0.72, 0.16, 1.12, 0.05, 0.05, speer, { bottom: true });
    if (y > 5) F.box(x, y - 0.6, 0.03, 1.06, 0.42, 0.06, feld, { skip: 'k', bottom: true });
    if (lod) continue;
    F.rect(x, y, 0.045, 0.09, 2.3, rahmen);
    for (const t of [0.4, 0.62, 0.82]) F.rect(x, y + 2.35 * t, 0.045, 1, t === 0.62 ? 0.09 : 0.045, rahmen);
    for (let k = 0; k < 7; k++) F.box(x + (k / 6 - 0.5) * 1.04, y, 0.16, 0.035, 0.72, 0.035, k % 3 ? speer : gold, { skip: 'tb' });
    if (y > 5) for (const s of [-1, 1]) F.box(x + s * 0.24, y - 0.44, 0.07, 0.36, 0.1, 0.06, gold, { skip: 'k', bottom: true });
  }
  F.box(0, 3.85, 0.13, w + 0.02, 0.28, 0.3, putz, { skip: 'k', bottom: true });
}
function eckhaus(b) {
  const { F, G, lod } = b;
  const { putz, schatten, glas, tief, feld, loewe, schieferhell, rahmen, rosaZier } = FARBE;
  const [w, t, gesims] = [9.7, 9.5, 10.3];
  const [vorn, seite] = [[-4.5, -2.7, -0.9, 0.9, 2.7, 4.5], [-4.4, -2.75, -1, 0.75, 2.5, 4.3]];
  F.box(0, 0, -t / 2, w, gesims, t, putz, { skip: 'b' });
  pfeilerfront(b, w, [-3.6, -1.8, 0, 1.8, 3.6], vorn, 80);
  // Erdgeschoss: Haustür, zwei Schaufenster, ganz rechts der Eingang an der Ecke
  const n = lod ? 5 : 10;
  for (const [x, bw, h] of [[-4.02, 1.05, 3.1], [-1.75, 2.15, 3.35], [0.95, 2.15, 3.35], [3.55, 1.5, 3.35]]) {
    F.extrude(arch(x, bw, 0.2, h - 0.2, n), 0, 0.03, tief, FLACH);
    if (bw > 2) { G.rect(x, 0.4, 0.04, bw - 0.16, 1.75, glas, { licht: true }); F.rect(x, 2.15, 0.04, bw, 0.36, FARBE.speer); }
    else if (bw < 1.2) F.rect(x, 0.2, 0.04, 0.86, 2.2, rahmen);
    F.box(x, h - 0.02, 0.1, 0.5, 0.42, 0.2, schatten, { skip: 'k', bottom: true });
  }
  F.box(0, 0, 0.03, w + 0.02, 0.32, 0.08, rosaZier, { skip: 'kb' });
  // die Seite zur Gasse: erst ein ovales Fenster, dann vier Achsen
  b.at(w / 2, 0, -t / 2, Math.PI / 2, () => {
    pfeilerfront(b, t, [-1.88, -0.12, 1.62, 3.4], seite, 90);
    const oval = r => circle(r, lod ? 8 : 14).map(([px, py]) => [-3.58 + px * 0.72, 6 + py]);
    F.extrude(oval(0.72), 0, 0.1, schatten, { caps: 'f' });
    G.extrude(oval(0.46), 0.1, 0.11, glas, FLACH);
    for (const x of [-3.5, -1.2, 1, 3.2]) { F.extrude(arch(x, 1.5, 0.2, 3.1, n), 0, 0.03, tief, FLACH); G.rect(x, 0.5, 0.04, 1.3, 1.9, glas, { licht: b.brennt(x, 95) }); }
    F.box(0, 0, 0.03, t + 0.02, 0.32, 0.08, rosaZier, { skip: 'kb' });
  });
  // Hauptgesims, Brüstung mit Vasen
  F.box(0, gesims, -t / 2 + 0.1, w + 0.75, 0.26, t + 0.6, putz, { bottom: true });
  F.box(0, gesims + 0.26, -t / 2 + 0.02, w + 0.1, 0.86, t + 0.1, putz, { skip: 'b' });
  F.box(0, gesims + 1.12, -t / 2 + 0.05, w + 0.3, 0.12, t + 0.3, putz, { bottom: true });
  const oben = gesims + 1.24;
  if (!lod) for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) F.rect(x, gesims + 0.42, 0.09, 1.3, 0.5, feld);
  for (const x of [-4.55, -2.75, 2.75, 4.55]) vase(b, x, oben, -0.12, 1.25);
  for (const z of lod ? [-4.6, -9.1] : [-2.4, -4.6, -6.9, -9.1]) vase(b, w / 2 - 0.12, oben, z, 1.2);
  // Mansarddach mit flachem Walm und einer Vase auf der Spitze
  const [m, zm] = [oben + 2.65, -t / 2];
  const viereck = (x, z) => [[-x, zm - z], [x, zm - z], [x, zm + z], [-x, zm + z]];
  b.dach(() => {
    loft(F, [[viereck(4.15, 4.05), oben - 0.02], [viereck(3.35, 3.35), m]], schieferhell);
    loft(F, [[viereck(3.5, 3.5), m], [viereck(0.06, 0.4), m + 1.9]], schieferhell, { bottom: true });
  });
  F.box(0, m - 0.14, zm, 6.95, 0.12, 6.95, schatten, { bottom: true }); // (endet unter der Dachhaut, nicht genau in ihr)
  vase(b, 0, m + 1.8, zm + 0.3, 1.2);
  // drei Gauben, neben der mittleren zwei blaue Löwen
  for (const x of [-1.78, 0, 1.78]) {
    const bw = x ? 1.12 : 1.3;
    F.box(x, oben - 0.02, -1.35, bw, 1.62, 2, putz, { skip: 'b' });
    F.rect(x, oben + 0.1, -0.34, 0.78, 1.36, rahmen);
    G.rect(x, oben + 0.16, -0.33, 0.64, 1.24, glas, { licht: b.brennt(x, 12) });
    if (!lod) { F.rect(x, oben + 0.1, -0.32, 0.06, 1.36, rahmen); for (const q of [0.45, 0.9]) F.rect(x, oben + 0.1 + q, -0.32, 0.7, 0.05, rahmen); }
    F.box(x, oben + 1.6, -1.3, bw + 0.26, 0.12, 2.2, putz, { bottom: true });
    const h = oben + 1.72;
    const k = lod ? 4 : 8;
    F.extrude(x ? [[x + 0.68, h], [x, h + 0.42], [x - 0.68, h]] : Array.from({ length: k + 1 }, (_, i) => [0.76 * Math.cos((i / k) * Math.PI), h + 0.42 * Math.sin((i / k) * Math.PI)]), -2.2, -0.22, putz);
  }
  for (const s of [-1, 1]) {
    // sitzt aufrecht, eine Tatze am Fensterrahmen
    F.frust(s * 0.98, oben, -0.16, 0.3, 0.5, 0.24, 0.3, 0.72, loewe, { skip: 'b' });
    F.box(s * 0.94, oben + 0.66, -0.1, 0.32, 0.34, 0.36, loewe, { bottom: true });
    if (!lod) { F.box(s * 0.76, oben + 0.34, -0.02, 0.22, 0.12, 0.14, loewe, { bottom: true }); F.box(s * 1.13, oben + 0.1, -0.2, 0.08, 0.5, 0.08, FARBE.gold, { bottom: true }); }
  }
}

const MITTE = -4.95; // so weit rücken alle Häuser nach links, damit die Gruppe in der Mitte steht
export const steipeTrier = quader(bauwerk(34.6, 17.9, 24.4, b => b.at(MITTE, 0, 0, 0, () => {
  steipe(b);
  b.at(SX - SB + 0.1, 0, VORN - ST - RH / 2, -Math.PI / 2, () => rotesHaus(b));
  b.at(2.9, 0, ZURUECK, 0, () => giebelhaus(b, { w: 6.4, t: 10.6, wand: FARBE.gelb, zier: FARBE.gelbZier, fenster: [-2.45, -1.62, -0.6, 0.2, 1.22, 2.05], breit: 0.6, figur: LACK.kornblume, wo: 60 }));
  b.at(9.05, 0, ZURUECK + 0.03, 0, () => giebelhaus(b, { w: 5.9, t: 11, wand: FARBE.rosa, zier: FARBE.rosaZier, fenster: [-1.7, -0.7, 0.65, 1.65], breit: 0.76, figur: LACK.weinrot, rund: true, schild: true, wo: 70 }));
  b.at(16.87, 0, ZURUECK + 0.1, 0, () => eckhaus(b));
})), ROTWAND);

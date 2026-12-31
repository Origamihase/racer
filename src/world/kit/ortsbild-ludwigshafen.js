// Ludwigshafen, der Turm der Lutherkirche hinter dem Lutherbrunnen: roter Sandstein, unten die alte Rückwand mit dem zugemauerten
// Bogen zum zerstörten Kirchenschiff, oben der durchbrochene Turmhelm.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. x = 0 ist die Mitte, z = 0 die Wand zum Brunnen.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, loft, ngon } from './wahrzeichen-formen.js';
import { achteck, rundum } from './ortsbild-kirchen.js';

const { PI, cos, sin } = Math;
const S = 0.76;
const FARBE = {
  wand: mix(STEIN.rotsand, STEIN.gelbsand, 0.4), turm: mix(mix(STEIN.rotsand, DECKE.terra, 0.2), STEIN.gelbsand, 0.12), feld: mix(STEIN.rotsand, STEIN.gelbsand, 0.62), zier: mix(mix(STEIN.rotsand, DECKE.terra, 0.3), STEIN.gelbsand, 0.12), kante: mix(mix(STEIN.rotsand, DECKE.terra, 0.2), HOLZ.schwarz, 0.45),
  tief: mix(HOLZ.schwarz, P.ink, 0.45), glas: mix(P.ink, FASSADE.anthrazit, 0.4), blech: mix(DECKE.blechgruen, DECKE.zinn, 0.55), gruen: mix(DECKE.kupfer, DECKE.blechgruen, 0.3), rahmen: mix(FASSADE.weiss, FASSADE.kalk, 0.3), markise: mix(LACK.sonne, LACK.ocker, 0.35), blau: mix(LACK.kornblume, FASSADE.anthrazit, 0.5), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ==== Maße =================================================================================================================================
const [HALB, TIEF, TRAUFE] = [10.3, 6.6, 15.5]; // halbe Breite, Tiefe und Traufhöhe des Unterbaus
const [T, ANLAUF, SIMS] = [3.4, 22.6, 37.5]; // halbe Breite des Turms, Dachanschluss, Oberkante des Schafts
const TZ = -TIEF / 2;
const EBEN = cos(PI / 8);
const n = b => (b.lod ? 4 : 8);
const spitz = (b, x, w, y, h) => arch(x, w, y, h, n(b), true);

/** Ein Steinring um eine spitzbogige Öffnung und die Fläche dahinter. */
function bogen(b, x, y, w, h, rand, farbe, dick = 0.1) {
  const { F } = b;
  const innen = spitz(b, x, w, y, h);
  F.extrude(innen, 0.008, 0.012, farbe, FLACH);
  F.extrude(spitz(b, x, w + 2 * rand, y, h + rand * 1.5), 0, dick, FARBE.zier, { caps: 'f', holes: [innen] });
}
/** Spitzbogenfenster mit weißem Rahmen. */
function fenster(b, x, y, w, h, kreuz = 0.42) {
  const { F, G, lod } = b;
  bogen(b, x, y, w, h, 0.16, FARBE.rahmen, 0.05);
  const form = spitz(b, x, w - 0.16, y + 0.08, h - 0.2);
  if (b.brennt(x, y)) G.extrude(form, 0.016, 0.022, FARBE.glas, { ...FLACH, licht: true });
  else F.extrude(form, 0.016, 0.022, FARBE.glas, FLACH);
  F.box(x, y - 0.14, 0.08, w + 0.36, 0.14, 0.24, FARBE.zier, VORN);
  if (!lod && kreuz) F.rect(x, y + h * kreuz, 0.03, w - 0.1, 0.07, FARBE.rahmen);
}
/** Reihe kleiner Kragsteine unter einem Gesims. */
function kragsteine(b, x, y, breit, zahl, hoch = 0.34) {
  if (!b.lod) for (let i = 0; i < zahl; i++) b.F.box(x + breit * ((i + 0.5) / zahl - 0.5), y, 0.09, breit / zahl * 0.5, hoch, 0.2, FARBE.zier, VORN);
}
/** Fiale: kantiger Schaft mit vier kleinen Giebeln, Spitze und Kreuzblume. */
function fiale(b, w, y0, y1, top) {
  const { F, lod } = b;
  const { turm, zier, kante } = FARBE;
  F.box(0, y0, 0, w, y1 - y0, w, turm, { skip: 'bt' });
  F.box(0, y1 - 0.02, 0, w + 0.24, 0.16, w + 0.24, kante, { bottom: true });
  const auf = y1 + 0.14;
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    F.extrude([[-w * 0.5, auf], [w * 0.5, auf], [0, auf + w * 0.95]], w * 0.3, w * 0.5, zier, { caps: 'f' });
    if (!lod && w > 0.8) F.extrude(spitz(b, 0, w * 0.46, y1 - w * 1.05, w * 0.92), w / 2 + 0.005, w / 2 + 0.01, kante, FLACH);
  });
  F.frust(0, auf, 0, w * 0.82, w * 0.82, 0.16, 0.16, top - auf - 0.75, turm);
  F.box(0, top - 0.86, 0, 0.42, 0.14, 0.42, kante, { bottom: true });
  F.box(0, top - 0.72, 0, 0.14, 0.72, 0.14, zier, { skip: 'b' });
  F.box(0, top - 0.42, 0, 0.6, 0.2, 0.2, zier, { bottom: true }); F.box(0, top - 0.42, 0, 0.2, 0.2, 0.6, zier, { bottom: true });
}

// ==== Der Unterbau: die Wand, an der früher das Kirchenschiff begann =========================================================================
function unterbau(b) {
  const { F, lod } = b;
  const { wand, turm, feld, zier, kante, tief, blech, gruen, rahmen, markise, blau, glas } = FARBE;
  const giebel = [[-HALB, 0], [HALB, 0], [HALB, TRAUFE - 0.1], [T, ANLAUF - 0.1], [-T, ANLAUF - 0.1], [-HALB, TRAUFE - 0.1]];
  F.extrude(giebel, -0.5, 0, wand, { caps: 'f', sides: false });
  F.extrude(giebel, -TIEF, -TIEF + 0.5, turm, { caps: 'b', sides: false });
  // Das Dach steigt von den Traufen zum Turm. Ein grüner Blechstreifen deckt den Rand der Wand.
  for (const s of [-1, 1]) {
    const [p, q] = [[s * (HALB + 0.3), TRAUFE - 0.31], [s * T, ANLAUF]];
    b.dach(() => {
      const eck = [[p[0], p[1], 0.08], [p[0], p[1], -TIEF - 0.08], [q[0], q[1], -TIEF - 0.08], [q[0], q[1], 0.08]];
      F.poly(s > 0 ? eck : eck.reverse(), blech);
      if (!lod) for (let i = 1; i < 6; i++) { const z = -i * TIEF / 6; F.rod([p[0], p[1] + 0.03, z], [q[0], q[1] + 0.03, z], 0.05, blech, { seg: 3 }); }
    });
    F.extrude(s > 0 ? [[p[0], p[1] - 0.26], [p[0], p[1] + 0.04], [q[0], q[1] + 0.04], [q[0], q[1] - 0.26]] : [[p[0], p[1] + 0.04], [p[0], p[1] - 0.26], [q[0], q[1] - 0.26], [q[0], q[1] + 0.04]], 0.02, 0.12, gruen, { caps: 'fb', bottom: true });
  }
  // Oben das eine Fenster, darunter die Reste des Turmpfeilers und der große zugemauerte Bogen
  fenster(b, 0, 16.55, 1.1, 2.6, 0);
  for (const s of [-1, 1]) F.box(s * 2.95, 16.5, 0.06, 0.62, 6, 0.14, turm, VORN);
  F.box(0, 16.2, 0.1, 6.1, 0.28, 0.24, zier, VORN);
  for (const s of [-1, 1]) F.box(s * 2.86, 0, 0.05, 0.86, 16.2, 0.12, turm, { skip: 'kb' });
  bogen(b, 0, 6.35, 4.1, 8.5, 0.36, feld, 0.16);
  F.box(0, 6.05, 0.1, 4.9, 0.28, 0.24, zier, VORN);
  for (const s of [-1, 1]) bogen(b, s * 1.22, 0, 1.75, 4.9, 0.2, feld, 0.16);
  for (const s of [-1, 1]) F.rect(s * 1.22, 0.02, 0.02, 1.2, 2.9, zier);
  for (const s of [-1, 1]) {
    fenster(b, s * 7.9, 6.65, 1.05, 2.45);
    // Die beiden Eingänge zum Lokal
    bogen(b, s * 6.65, 0, 1.95, 5.2, 0.22, rahmen, 0.08);
    F.rect(s * 6.65, 0.05, 0.018, 1.75, 2.35, s > 0 ? glas : tief);
    F.extrude(spitz(b, s * 6.65, 1.75, 2.55, 2.45), 0.016, 0.022, glas, FLACH);
    if (!lod) F.rect(s * 6.65, 0.05, 0.026, 0.08, 4.7, rahmen);
  }
  // Rechts die gelbe Markise
  F.quad([5.6, 2.75, 1.5], [9.3, 2.75, 1.5], [9.3, 3.75, 0.02], [5.6, 3.75, 0.02], markise, { beide: true });
  F.box(7.45, 2.45, 1.5, 3.7, 0.32, 0.05, markise, { bottom: true });
  // Die schmalen Seiten: spitzbogige Tür, darüber das Doppelfenster mit Vierpass, am Rand die Strebepfeiler mit ihren Fialen
  for (const s of [-1, 1]) {
    b.at(s * HALB, 0, TZ, s * PI / 2, () => {
      F.rect(0, 0, 0, TIEF, TRAUFE - 0.12, turm);
      bogen(b, 0, 0, 1.8, 5.1, 0.5, tief, 0.22);
      F.rect(0, 0.05, 0.02, 1.4, 2.7, blau); F.rect(0, 2.9, 0.02, 1.3, 1.1, glas);
      F.box(0, 6.8, 0.1, 4.2, 0.26, 0.24, zier, VORN);
      F.box(0, 7.3, 0.04, 2.7, 6.2, 0.1, zier, VORN);
      F.extrude(spitz(b, 0, 1.3, 8.3, 3.1), 0.092, 0.098, tief, FLACH);
      if (!lod) { F.rect(0, 8.3, 0.105, 0.1, 2.9, zier); F.rect(0, 9.7, 0.103, 1.24, 0.09, rahmen); F.extrude(ngon(8, 0.52, PI / 8).map(([p, q]) => [p, q + 12.3]), 0.092, 0.098, tief, FLACH); for (const q of [7.45, 7.45]) for (const x of [-0.7, 0, 0.7]) F.extrude(ngon(6, 0.26, 0).map(([a, c]) => [x + a, c + q + 0.2]), 0.092, 0.098, kante, FLACH); }
      for (const x of [-1.55, 1.55]) F.box(x, 7, 0.14, 0.3, 5.6, 0.3, turm, VORN);
      F.box(0, 14.55, 0.08, 4.2, 0.24, 0.2, zier, VORN);
      kragsteine(b, 0, 14.2, 4.2, 9);
      F.box(0, TRAUFE - 0.75, 0.1, 4.6, 0.36, 0.3, blech, VORN);
    });
    // Zum Brunnen hin der schlanke Pfeiler, zur Straße der stärkere
    F.box(s * (HALB + 0.5), 0, -0.75, 1, 14.6, 1.1, turm, { skip: 'b' });
    F.box(s * (HALB + 0.62), 0, -0.75, 1.26, 6.9, 1.3, turm, { skip: 'b' });
    b.at(s * (HALB + 0.55), 0, -0.75, 0, () => fiale(b, 0.72, 14.4, 16.9, 19.3));
    F.box(s * (HALB + 0.5), 0, -TIEF + 0.65, 1.1, 15.4, 1.5, turm, { skip: 'b' });
    F.box(s * (HALB + 0.68), 0, -TIEF + 0.65, 1.46, 6.9, 1.7, turm, { skip: 'b' });
    b.at(s * (HALB + 0.1), 0, -TIEF + 0.7, 0, () => fiale(b, 1.15, 15.2, 18.9, 22.5));
  }
}

// ==== Der Turm =============================================================================================================================
function uhr(b, y, r) {
  const { F, lod } = b;
  const { zier, feld, gold } = FARBE;
  const scheibe = (q, z0, z1, farbe, o) => F.extrude(ngon(lod ? 10 : 22, q, 0).map(([a, c]) => [a, c + y]), z0, z1, farbe, o);
  scheibe(r + 0.16, 0, 0.12, zier, { caps: 'f' });
  scheibe(r, 0.12, 0.13, feld, FLACH);
  scheibe(r * 0.52, 0.13, 0.17, zier, { caps: 'f' });
  if (lod) { for (let i = 0; i < 4; i++) { const a = i * PI / 2; F.rect(cos(a) * r * 0.78, y + sin(a) * r * 0.78 - 0.22, 0.15, 0.4, 0.44, gold); } return; }
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; const [c, s] = [cos(a), sin(a)]; F.poly([[-0.14, r * 0.62], [0.14, r * 0.62], [0.17, r * 0.93], [-0.17, r * 0.93]].map(([p, q]) => [p * c - q * s, y + p * s + q * c, 0.15]), gold); }
  F.tri([-0.09, y - 0.08, 0.2], [0.09, y - 0.12, 0.2], [1.08, y + 0.82, 0.2], gold, { beide: true });
  F.tri([-0.1, y + 0.05, 0.21], [-0.02, y - 0.12, 0.21], [0.95, y - 0.62, 0.21], gold, { beide: true });
}
/** Eine Seite des Turms über dem Dach, z = 0 ist die Wand. */
function turmseite(b, i) {
  const { F, lod } = b;
  const { turm, zier, kante, tief } = FARBE;
  const y0 = i % 2 ? 17 : ANLAUF - 0.3;
  for (const s of [-1, 1]) {
    F.box(s * (T - 0.48), y0, 0.1, 0.96, SIMS - y0, 0.24, turm, { skip: 'kbt' });
    F.box(s * 2.02, y0, 0.05, 0.42, SIMS - y0 - 0.2, 0.13, turm, { skip: 'kbt' });
  }
  // Blendbögen, drei Schallöffnungen, darüber Maßwerkfelder und die Uhr
  F.box(0, 26.85, 0.07, 3.6, 0.2, 0.18, zier, VORN);
  kragsteine(b, 0, 26.55, 3.5, 9, 0.3);
  for (const x of [-1.26, 0, 1.26]) {
    F.box(x, 27.3, 0.05, 1.16, 6.05, 0.12, zier, VORN);
    F.extrude(spitz(b, x, 0.74, 28.3, 3.25), 0.112, 0.118, tief, FLACH);
    if (lod) continue;
    for (let k = 0; k < 8; k++) F.box(x, 28.45 + k * 0.33, 0.14, 0.7, 0.07, 0.08, kante, VORN);
    F.extrude(ngon(4, 0.26, 0).map(([p, q]) => [p + x, q + 27.8]), 0.112, 0.118, kante, FLACH);
    for (const [u, v] of [[-0.24, 32], [0.24, 32], [-0.24, 32.5], [0.24, 32.5]]) F.extrude(ngon(4, 0.19, 0).map(([p, q]) => [p + x + u, q + v]), 0.112, 0.118, kante, FLACH);
  }
  uhr(b, 34.95, 1.52);
  kragsteine(b, 0, SIMS - 0.62, 4.6, 9, 0.44);
}
function schaft(b) {
  const { F, lod } = b;
  const { turm, zier, kante, tief, blech } = FARBE;
  F.box(0, 16, TZ, 2 * T, SIMS - 16, 2 * T, turm, { skip: 'bt' });
  // Zur Straße läuft der Turm bis zum Boden
  F.box(0, 0, -TIEF - 0.05, 2 * T, 23, 0.5, turm, { skip: 'bf' });
  for (let i = 0; i < 4; i++) if (!lod || i !== 2) b.at(0, 0, TZ, i * PI / 2, () => b.at(0, 0, T, 0, () => turmseite(b, i)));
  // Gesims und Brüstung mit Maßwerk
  loft(F, [[chamfer(2 * T + 0.2, 2 * T + 0.2, 0, 0, TZ), SIMS - 0.1], [chamfer(2 * T + 0.75, 2 * T + 0.75, 0, 0, TZ), SIMS + 0.12], [chamfer(2 * T + 0.75, 2 * T + 0.75, 0, 0, TZ), SIMS + 0.3]], kante, { bottom: true });
  b.dach(() => F.box(0, SIMS + 0.3, TZ, 2 * T, 0.06, 2 * T, blech, { skip: 'b' }));
  for (let i = 0; i < 4; i++) b.at(0, 0, TZ, i * PI / 2, () => {
    F.box(0, SIMS + 0.32, T + 0.05, 2 * T - 2.2, 1.24, 0.26, turm, { skip: 'b' });
    F.box(0, SIMS + 1.56, T + 0.05, 2 * T - 2.2, 0.14, 0.44, kante, { bottom: true });
    if (!lod) for (let k = 0; k < 5; k++) F.extrude(ngon(4, 0.4, 0).map(([p, q]) => [p + (k - 2) * 0.9, q + SIMS + 0.94]), T + 0.182, T + 0.188, k % 2 ? tief : kante, FLACH);
  });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at(x * (T - 0.62), 0, TZ + z * (T - 0.62), 0, () => {
    F.box(0, SIMS + 0.32, 0, 1.5, 1.3, 1.5, turm, { skip: 'b' });
    F.box(0, SIMS + 1.6, 0, 1.68, 0.14, 1.68, kante, { bottom: true });
    fiale(b, 1.3, SIMS + 1.7, 41.9, 45);
  });
  if (!lod) F.box(0, SIMS + 0.3, TZ, 0.3, 0.05, 0.3, zier, { skip: 'b' });
}

// ==== Der durchbrochene Helm =================================================================================================================
/** Abstand der acht Flächen von der Achse in der Höhe y. */
const weite = y => 2.07 - (y - 42.8) * 0.1155;
function helm(b) {
  const { F, lod } = b;
  const { turm, zier, kante, tief } = FARBE;
  const ring = (y, vor = 0) => achteck((weite(y) + vor) / EBEN);
  const gesims = (y, vor = 0.2, h = 0.2) => loft(F, [[ring(y, 0.02), y], [ring(y, vor), y + h * 0.45], [ring(y, vor), y + h]], kante, { bottom: true });
  // Der achteckige Sockel mit spitzen Öffnungen
  loft(F, [[achteck(2.15 / EBEN), SIMS + 0.35], [achteck(2.15 / EBEN), 41]], turm, {});
  rundum(b, 8, 2.15, () => F.extrude(spitz(b, 0, 0.86, 39.1, 1.6), 0.005, 0.012, tief, FLACH));
  loft(F, [[achteck(2.2 / EBEN), 40.95], [achteck(2.62 / EBEN), 41.12], [achteck(2.62 / EBEN), 41.3]], kante, { bottom: true });
  // Ringsum acht kleine Giebel mit Maßwerk, dazwischen Pfosten
  const seite = 2 * 2.3 * Math.tan(PI / 8);
  rundum(b, 8, 2.3, () => {
    const kreis = ngon(lod ? 6 : 10, 0.4, 0).map(([p, q]) => [p, q + 41.92]);
    F.extrude([[-seite / 2, 41.3], [seite / 2, 41.3], [0, 43.15]], -0.14, 0.06, zier, { caps: 'fb', holes: [kreis] });
    if (!lod) { F.box(0, 41.86, -0.03, 0.8, 0.1, 0.1, zier, { bottom: true }); F.box(0, 41.52, -0.03, 0.1, 0.8, 0.1, zier, { bottom: true }); }
  });
  rundum(b, 8, 2.44, () => { F.box(0, 41.3, 0, 0.34, 1.6, 0.34, turm, { skip: 'b' }); F.frust(0, 42.9, 0, 0.34, 0.34, 0.06, 0.06, 0.6, turm); }, PI / 8);
  loft(F, [[ring(42.6, 0.1), 42.55], [ring(42.8, 0.1), 42.95]], zier, { bottom: true });
  // Acht Rippen laufen oben zusammen, dazwischen dünne Stäbe. Man sieht durch den Helm hindurch.
  const punkt = (y, a, aus = 0) => { const r = weite(y) / EBEN + aus; return [sin(a) * r, y, cos(a) * r]; };
  for (let i = 0; i < 8; i++) {
    const a = PI / 8 + i * PI / 4;
    F.rod(punkt(42.8, a, -0.1), punkt(54, a, -0.08), 0.19, turm, { seg: lod ? 3 : 5 });
    if (lod) continue;
    const m = i * PI / 4;
    const [e, f] = [weite(42.9), weite(46.4)];
    F.rod([sin(m) * e * 0.99, 42.9, cos(m) * e * 0.99], [sin(m) * f, 46.4, cos(m) * f], 0.07, zier, { seg: 4 });
    F.rod([sin(m) * weite(48.8), 48.8, cos(m) * weite(48.8)], [sin(m) * weite(50.6), 50.6, cos(m) * weite(50.6)], 0.06, zier, { seg: 4 });
  }
  // Waagrechte Bänder: ein Stab in der Mitte jeder Öffnung, dazwischen zwei Kränze mit Vierpässen
  for (const [y, h] of [[44.75, 0.34], [50.6, 0.26]]) rundum(b, 8, weite(y) - 0.02, () => F.box(0, y, 0, 2 * weite(y) * Math.tan(PI / 8), h, 0.14, zier, { bottom: true }));
  for (const [y0, y1] of [[46.45, 48.5], [52.45, 53.85]]) {
    gesims(y0); gesims(y1, 0.18, 0.18);
    rundum(b, 8, weite((y0 + y1) / 2), () => {
      const [w, h] = [2 * weite(y0) * Math.tan(PI / 8), y1 - y0 - 0.2];
      const mitte = y0 + 0.2 + h / 2;
      F.extrude([[-w / 2, y0 + 0.2], [w / 2, y0 + 0.2], [w / 2, y1], [-w / 2, y1]], -0.1, 0.03, zier, { caps: 'fb', holes: lod ? [] : [ngon(6, Math.min(w, h) * 0.32, 0).map(([p, q]) => [p, q + mitte])] });
    });
  }
  // Die geschlossene Spitze mit Schlitzen, Knauf und Kreuzblume
  loft(F, [[achteck(0.82 / EBEN), 54], [achteck(0.28 / EBEN), 58.3]], turm, { bottom: true });
  if (!lod) rundum(b, 8, 0, () => F.quad([-0.07, 54.2, 0.81], [0.07, 54.2, 0.81], [0.04, 56.4, 0.54], [-0.04, 56.4, 0.54], tief));
  loft(F, [[achteck(0.3), 58.2], [achteck(0.58), 58.45], [achteck(0.58), 58.62], [achteck(0.26), 58.8]], kante, { bottom: true });
  F.rod([0, 58.7, 0], [0, 61, 0], 0.2, zier, { seg: lod ? 4 : 6 });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => { F.box(0, 59.75, 0.42, 0.42, 0.42, 0.62, zier, { bottom: true }); F.box(0, 59.55, 0.78, 0.46, 0.5, 0.3, kante, { bottom: true }); });
  F.ball(0, 61, 0, 0.24, kante, { ws: lod ? 5 : 8, hs: lod ? 3 : 5 });
}

export const lutherturmLudwigshafen = davorFrei(quader(bauwerk(18.6, 6.4, 46.8, b => b.xf([0, 0, 0.4], [0, 0, 0], S, () => {
  unterbau(b);
  schaft(b);
  b.at(0, 0, TZ, 0, () => helm(b));
})), FARBE.wand, FARBE.turm, FARBE.feld));

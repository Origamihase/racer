// Halle an der Saale, der Marktplatz mit seinen fünf Türmen, von Südosten gesehen: rechts vorn der Rote Turm, links die Marktkirche mit den
// beiden hellen Hausmannstürmen und ihrer Brücke, dahinter die beiden spitzen Blauen Türme.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. Beide Bauten sind gedreht, so sieht man sie wie auf den Fotos
// über Eck. In ihrem eigenen Maß zeigt +z nach Osten zum Markt und +x nach Norden.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, klinker, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, loft, ngon, spire } from './wahrzeichen-formen.js';
import { bogenlauf, DUNKEL } from './ortsbild-grossstadt.js';
import { leiste } from './ortsbild-landsberg.js';
import { figur } from './ortsbild-muenster.js';

const S = 0.5;
const [DREHT, DREHK] = [(40 * Math.PI) / 180, (50 * Math.PI) / 180]; // Roter Turm, Marktkirche
const STEINGRAU = mix(mix(STEIN.bruch, STEIN.schiefer, 0.35), DUNKEL, 0.24);
const HELL = mix(STEIN.hellsand, FASSADE.travertin, 0.45);
const KUPFER = mix(DECKE.kupfer, P.patina, 0.25);
const FARBE = {
  turm: STEINGRAU, fuss: mix(STEIN.bruch, STEIN.hellsand, 0.22), kante: mix(STEINGRAU, STEIN.bruch, 0.55), laibung: mix(STEINGRAU, STEIN.hellsand, 0.3), blind: mix(STEINGRAU, DUNKEL, 0.22),
  helm: mix(mix(DECKE.schiefer, P.petrol, 0.3), DUNKEL, 0.4), helmhell: mix(mix(DECKE.schiefer, P.petrol, 0.3), DUNKEL, 0.15), saum: mix(KUPFER, DECKE.anthrazit, 0.3), erker: mix(FASSADE.creme, FASSADE.travertin, 0.4), gold: P.gold,
  roland: mix(STEIN.sandstein, STEIN.hellsand, 0.3), schwert: mix(KUPFER, DECKE.anthrazit, 0.25), uhr: mix(DECKE.anthrazit, DUNKEL, 0.5),
  kirche: HELL, putz: mix(FASSADE.creme, STEIN.hellsand, 0.35), sims: mix(HELL, STEIN.bruch, 0.3), nische: mix(FASSADE.creme, FASSADE.weiss, 0.5), schiff: mix(STEIN.hellsand, FASSADE.rosenstein, 0.4), pfeiler: mix(HELL, FASSADE.weiss, 0.25),
  schiefer: mix(DECKE.schiefer, DUNKEL, 0.18), gaube: mix(mix(DECKE.schiefer, P.marine, 0.2), DUNKEL, 0.45), rand: mix(HOLZ.schwarz, DECKE.schiefer, 0.4), haube: KUPFER, haubetief: mix(KUPFER, DUNKEL, 0.62), laterne: mix(DECKE.anthrazit, DUNKEL, 0.45),
  bruch: mix(FASSADE.creme, STEIN.hellsand, 0.6), ecke: mix(STEIN.hellsand, STEIN.bruch, 0.5), ziegel: mix(BACKSTEINE.backstein[3], BACKSTEINE.klinker[1], 0.8), spitz: mix(mix(DECKE.schiefer, P.marine, 0.25), DUNKEL, 0.25),
  glas: mix(P.glassDark, P.ink, 0.68), stab: mix(STEIN.hellsand, FASSADE.kalk, 0.4), gitter: mix(LACK.graphit, P.ink, 0.3), tief: mix(DUNKEL, STEIN.bruch, 0.12),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const ACHTEL = Math.PI / 8;
const eck = r => ngon(8, r, ACHTEL);
/** Umkreis zu einem Achteck, dessen Seiten a von der Mitte entfernt sind. */
const um = a => a / Math.cos(ACHTEL);
/** Für jede Seite eines Achtecks: fn mit der Wandebene bei z = 0. nur: welche Seiten, 0 ist vorn, 2 rechts. */
function seiten(b, a, fn, nur = [0, 1, 2, 3, 4, 5, 6, 7]) {
  for (const i of nur) b.at(0, 0, 0, (i * Math.PI) / 4, () => b.at(0, 0, a, 0, () => fn(i)));
}
const SICHTBAR = [6, 7, 0, 1, 2];

/** Gotisches Fenster: Gewände, dunkle Tiefe, Stäbe und zwei kleine Bögen. */
function gotik(b, x, y, w, h, bahnen, gewaende, stab = FARBE.stab) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  if (!lod) F.extrude(bogenlauf(x, w + 0.9, h + 0.65, w, h, n).map(([p, q]) => [p, q + y]), 0, 0.14, gewaende, { caps: 'f' });
  F.extrude(arch(x, w, y, h, n, true), 0.02, 0.05, FARBE.glas, FLACH);
  if (lod) return;
  for (let i = 1; i < bahnen; i++) F.rect(x - w / 2 + (i * w) / bahnen, y, 0.09, 0.16, h - w * 0.62, stab);
  F.extrude(bogenlauf(x, w * 0.62, h * 0.3, w * 0.62 - 0.26, h * 0.3 - 0.2, 6).map(([p, q]) => [p, q + y + h * 0.62]), 0.08, 0.1, stab, FLACH);
}
/** Fries aus kleinen Bögen unter einem Gesims, w breit, Oberkante bei y. */
function fries(b, w, y, n, farbe) {
  if (b.lod) return;
  for (let i = 0; i < n; i++) {
    const [x, r] = [((i + 0.5) / n - 0.5) * w, (w / n) * 0.4];
    b.F.extrude([[x - r, y], [x - r, y - 0.35], [x, y - 0.8], [x + r, y - 0.35], [x + r, y]], 0.02, 0.05, farbe, FLACH);
  }
}

// ---- Der Rote Turm: Mitte im Fußpunkt, 15 m breit, 12,4 m tief ---------------------------------------------------------------------------
const [TB, TT] = [15, 12.4];
/** Uhr: ein Quadrat aus dunklem Blech mit goldenen Ziffern, darüber ein kleines grünes Dach. */
function turmuhr(b, x, y) {
  const { F, lod } = b;
  F.box(x, y, 0.14, 3.9, 4, 0.3, FARBE.saum, VORN);
  F.rect(x, y + 0.2, 0.31, 3.5, 3.6, FARBE.uhr);
  b.dach(() => F.extrude([[x - 2.2, y + 4], [x + 2.2, y + 4], [x + 2.2, y + 4.12], [x - 2.2, y + 4.12]], 0, 0.95, FARBE.saum, { bottom: true }));
  b.dach(() => F.quad([x - 2.2, y + 4.12, 0.95], [x + 2.2, y + 4.12, 0.95], [x + 1.9, y + 5.1, 0], [x - 1.9, y + 5.1, 0], FARBE.saum));
  for (const s of [-1, 1]) F.poly((s > 0 ? [[2.2, 4.12, 0.95], [2.2, 4.12, 0], [1.9, 5.1, 0]] : [[2.2, 4.12, 0], [2.2, 4.12, 0.95], [1.9, 5.1, 0]]).map(([p, q, z]) => [x + s * p, y + q, z]), FARBE.saum);
  for (let i = 0; i < 12; i += lod ? 3 : 1) b.xf([x, y + 2, 0.33], [0, 0, (-i * Math.PI) / 6], 1, () => F.rect(0, 1.18, 0, i % 3 ? 0.2 : 0.32, 0.42, FARBE.gold));
  for (const [w, l] of [[-0.35, 1.35], [1.75, 0.95]]) b.xf([x, y + 2, 0.36], [0, 0, -w], 1, () => F.rect(0, -0.3, 0, 0.17, l + 0.3, FARBE.gold));
}
/** Der gemauerte Turm: unten der Klotz aus Bruchstein, darauf zwei achteckige Geschosse mit gotischen Fenstern. */
function schaft(b) {
  const { F, lod } = b;
  const { turm, fuss, kante, laibung, blind, tief } = FARBE;
  F.box(0, 0, 0, TB + 0.7, 1.5, TT + 0.7, fuss, { skip: 'tb' });
  loft(F, [[chamfer(TB + 0.7, TT + 0.7, 0.04), 1.5], [chamfer(TB, TT, 0.04), 1.9]], kante, { top: false });
  F.box(0, 1.5, 0, TB, 11.6, TT, fuss, { skip: 'tb' });
  F.box(0, 13.1, 0, TB, 7.4, TT, turm, { skip: 'tb' });
  // die Schräge, auf der das Achteck beginnt
  F.box(0, 20.2, 0, TB + 0.4, 0.35, TT + 0.4, kante, { bottom: true, skip: 't' });
  loft(F, [[chamfer(TB + 0.4, TT + 0.4, 0.04), 20.55], [chamfer(13.94, 11.34, 3.2), 22.7]], kante, { top: false });
  const [u, o] = [chamfer(14, 11.4, 3.2), chamfer(13.3, 10.7, 3.1)];
  loft(F, [[u, 20.6], [u, 30.2]], turm, { top: false });
  loft(F, [[chamfer(14.4, 11.8, 3.3), 30], [chamfer(14.4, 11.8, 3.3), 30.25], [chamfer(13.3, 10.7, 3.1), 30.8]], kante, { top: false, bottom: true });
  loft(F, [[o, 30.6], [o, 42.1]], turm, { top: false });
  // je Seite: Abstand der Wand, Drehung, Zahl der Fenster unten, Breite des großen Fensters oben
  for (const [z1, z2, a, unten, gross] of [[7, 6.65, Math.PI / 2, 1, 2.3], [5.7, 5.35, 0, 2, 3.2], [7, 6.65, -Math.PI / 2, 1, 2.3], [5.7, 5.35, Math.PI, 0, 0]]) {
    b.at(0, 0, 0, a, () => {
      const tiefe = a === 0 || a === Math.PI ? TT / 2 : TB / 2;
      if (unten) b.at(0, 0, tiefe, 0, () => turmuhr(b, 0, 16.1));
      if (unten) b.at(0, 0, z1, 0, () => { for (const x of unten === 2 ? [-2, 2] : [0]) gotik(b, x, 22.9, 1.75, 5.4, 2, laibung, kante); });
      if (gross) b.at(0, 0, z2, 0, () => gotik(b, 0, 32, gross, 8.2, a === 0 ? 3 : 2, laibung, kante));
      if (!lod) b.at(0, 0, z2, 0, () => fries(b, a === 0 || a === Math.PI ? 6.6 : 4.1, 42, a === 0 || a === Math.PI ? 7 : 5, laibung));
    });
  }
  // an den schrägen Seiten blinde Fenster, davor auf jeder Ecke des Klotzes eine schlanke Fiale
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.at(sx * (13.3 / 2 - 1.55), 0, sz * (10.7 / 2 - 1.55), Math.atan2(sx, sz), () => {
      F.extrude(arch(0, 2.1, 32.5, 7.2, lod ? 4 : 8, true), 0.02, 0.05, blind, FLACH);
      fries(b, 4, 42, 4, laibung);
    });
    b.at(sx * 6.1, 0, sz * 4.8, Math.atan2(sx, sz), () => {
      F.box(0, 20.6, 0, 0.9, 5.2, 0.9, laibung, { skip: 'tb' });
      F.frust(0, 25.8, 0, 1.15, 1.15, 0.12, 0.12, 3.6, laibung, { bottom: true });
      if (!lod) F.box(0, 29, 0, 0.62, 0.34, 0.62, laibung, { bottom: true });
    });
  }
  if (lod) return;
  // Säulchen auf den Kanten des oberen Geschosses
  for (const [x, z] of o) F.box(x * 0.995, 33.5, z * 0.995, 0.4, 7.6, 0.4, kante, { bottom: true });
  // kleine Fenster im Klotz
  b.at(TB / 2, 0, 0, Math.PI / 2, () => { F.extrude(arch(1.2, 1.5, 11.2, 3.2, 6, true), 0.03, 0.05, tief, FLACH); F.rect(-2.6, 8.4, 0.05, 0.3, 0.9, tief); });
  b.at(0, 0, TT / 2, 0, () => { for (const [x, y] of [[3.6, 12.4], [-0.8, 9.2]]) F.rect(x, y, 0.05, 0.3, 0.9, tief); });
  b.at(-TB / 2, 0, 0, -Math.PI / 2, () => { for (const y of [6.8, 9.4, 12.2]) F.rect(-0.6, y, 0.05, 0.3, 0.8, tief); });
}
/** Der Helm von 1976: unten geschweift, vier weiße Erker mit Spitzen, spitze Giebel, die offene Laterne und die hohe Nadel mit der Goldkugel. */
function helm(b) {
  const { F, lod } = b;
  const { helm: dunkel, helmhell, saum, erker, gold, tief } = FARBE;
  b.dach(() => {
    loft(F, [[chamfer(14.7, 12.1, 3.45), 42], [chamfer(14.7, 12.1, 3.45), 42.35], [chamfer(11.9, 9.7, 2.8), 44.1]], saum, { top: false, bottom: true });
    loft(F, [[chamfer(11.9, 9.7, 2.8), 44.1], [chamfer(9.1, 7.6, 2.1), 46.9], [chamfer(8.4, 7.1, 1.9), 50]], dunkel, { top: false });
    loft(F, [[chamfer(8.6, 7.3, 1.95), 49.9], [chamfer(5.1, 4.9, 1.5), 57.2]], helmhell, { bottom: true });
  });
  for (const [z, w, a] of [[3.6, 4.4, 0], [4.25, 3.4, Math.PI / 2], [3.6, 4.4, Math.PI], [4.25, 3.4, -Math.PI / 2]]) b.at(0, 0, 0, a, () => {
    // Gaube im unteren Dach und der spitze Giebel darüber
    F.box(0, 43.6, z + 0.6, 1.7, 4.4, 1.4, dunkel, { skip: 'kb' });
    F.rect(0, 45.8, z + 1.32, 0.9, 1.8, tief);
    b.dach(() => F.frust(0, 48, z + 0.6, 2.1, 1.8, 0.1, 1.4, 1.9, helmhell, { bottom: true }));
    b.dach(() => F.extrude([[-w / 2, 49.9], [w / 2, 49.9], [0, 56.4]], z - 2.6, z - 0.05, dunkel, { caps: 'f' }));
    if (!lod) for (const s of [-1, 1]) F.rod([(s * w) / 2, 50, z + 0.02], [0, 56.4, z + 0.02], 0.1, saum, { seg: 3 });
    if (!lod) F.ball(0, 56.6, z - 0.1, 0.24, saum, { ws: 6, hs: 4 });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at(sx * 5, 0, sz * 3.7, Math.atan2(sx, sz), () => {
    loft(F, [[eck(1.45), 41.9], [eck(1.45), 46.2]], erker, { top: false, bottom: true });
    if (!lod) for (const a of [-1, 0, 1]) b.at(0, 0, 0, (a * Math.PI) / 4, () => { F.rect(0, 44.1, 1.37, 0.42, 0.9, tief); });
    b.dach(() => {
      loft(F, [[eck(1.75), 46.1], [eck(1.75), 46.5], [eck(0.85), 47.5]], dunkel, { top: false, bottom: true });
      spire(F, eck(0.85), 47.5, 55.6, dunkel);
    });
    F.ball(0, 55.7, 0, 0.3, gold, { ws: 6, hs: 4 });
  });
  // die offene Laterne: acht Pfosten zwischen Brüstung und Balken, darüber ein Kranz kleiner Giebel
  const a = 2.45;
  loft(F, [[eck(um(a)), 57.1], [eck(um(a)), 58]], dunkel, { bottom: true });
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4 + ACHTEL, () => F.box(0, 58, um(a) - 0.25, 0.42, 2.5, 0.42, dunkel, { skip: 'tb' }));
  loft(F, [[eck(um(a)), 60.4], [eck(um(a)), 61.2]], dunkel, { bottom: true });
  seiten(b, a, () => {
    b.dach(() => F.extrude([[-1.05, 61.1], [1.05, 61.1], [0, 63.1]], -1.1, 0.04, helmhell, { caps: 'f' }));
    if (!lod) { F.rod([0, 63, 0], [0, 63.7, 0], 0.05, saum, { seg: 3 }); F.ball(0, 63.8, 0, 0.2, saum, { ws: 5, hs: 3 }); }
  });
  b.dach(() => spire(F, eck(1.75), 61.2, 79.4, dunkel));
  F.ball(0, 79.5, 0, 0.62, gold, { ws: 8, hs: 6 });
  F.frust(0, 79.9, 0, 0.85, 0.85, 0.6, 0.6, 0.75, dunkel, { bottom: true });
}
/** Der Roland an der Ostseite: auf hohem Sockel, mit dem Schwert vor der Brust, unter einem Giebelchen. */
function roland(b) {
  const { F, lod } = b;
  const { roland: stein, kante, schwert } = FARBE;
  b.at(-4.7, 0, TT / 2, 0, () => {
    F.box(0, 0, 0.95, 1.9, 0.6, 1.9, stein, { skip: 'kb' });
    F.box(0, 0.6, 0.85, 1.55, 2.2, 1.6, stein, { skip: 'kb' });
    F.box(0, 2.75, 0.9, 1.8, 0.3, 1.8, kante, VORN);
    F.box(0, 3.05, 0.2, 1.7, 4.4, 0.4, FARBE.blind, { skip: 'kb' });
    figur(b, 0, 3.05, 0.95, 4.3, stein);
    F.extrude([[-1.1, 7.4], [1.1, 7.4], [0, 8.6]], 0, 1.3, kante, { caps: 'f', bottom: true });
    if (!lod) { F.box(-0.42, 4.6, 1.62, 0.13, 3.5, 0.07, schwert, { bottom: true }); F.box(-0.42, 5.3, 1.62, 0.7, 0.13, 0.1, schwert, { bottom: true }); }
  });
}

// ---- Die Marktkirche: ihre Ostseite liegt bei z = 0, das Schiff reicht nach hinten bis zu den Blauen Türmen ---------------------------------
const [HX, HZ, HA] = [6.5, -4.2, 4.2]; // Mitte und halbe Breite der Hausmannstürme
const [NB, NV, NH] = [12, -8.2, -25.4]; // Schiff: halbe Breite, vorn, hinten
const [TRAUFE, FIRST] = [17.4, 36.2];
/** Grüne Haube mit dunklen Kielbögen, darüber die offene Laterne mit einer zweiten kleinen Haube und der Wetterfahne. */
function haube(b, y) {
  const { F, lod } = b;
  const { haube: gruen, haubetief, laterne, rand } = FARBE;
  const kielbogen = (w, h) => [[-w / 2, 0], [w / 2, 0], [w * 0.46, h * 0.3], [w * 0.16, h * 0.66], [0, h], [-w * 0.16, h * 0.66], [-w * 0.46, h * 0.3]];
  b.dach(() => {
    loft(F, [[eck(4.75), y - 0.1], [eck(4.75), y + 0.25]], rand, { bottom: true });
    loft(F, [[eck(4.1), y + 0.25], [eck(4.3), y + 1.6], [eck(4), y + 3], [eck(3.1), y + 4.3], [eck(1.85), y + 5.1]], gruen, { top: true });
    loft(F, [[eck(1.5), y + 5], [eck(1.5), y + 6.2]], laterne, { top: true });
    loft(F, [[eck(1.75), y + 8.4], [eck(1.9), y + 9.4], [eck(1.45), y + 10.2], [eck(0.5), y + 11.1], [eck(0.16), y + 12.4], [eck(0.06), y + 14.2]], gruen, { bottom: true });
  });
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4 + ACHTEL, () => F.box(0, y + 6.2, 1.28, 0.36, 2.25, 0.36, laterne, { skip: 'tb' }));
  F.ball(0, y + 13.3, 0, 0.42, gruen, { ws: 6, hs: 4 });
  if (lod) return;
  seiten(b, 3.98, () => {
    F.extrude(kielbogen(2.3, 2.9).map(([p, q]) => [p, q + y + 0.3]), -0.4, 0.1, haubetief, { caps: 'f' });
    F.rod([0, y + 3.1, 0], [0, y + 3.9, -0.1], 0.07, gruen, { seg: 3 });
    F.ball(0, y + 4, -0.1, 0.22, gruen, { ws: 5, hs: 3 });
  });
  seiten(b, 1.72, () => F.extrude(kielbogen(1.05, 1.2).map(([p, q]) => [p, q + y + 8.5]), -0.2, 0.08, haubetief, { caps: 'f' }));
  F.box(0.28, y + 13.9, 0, 0.62, 0.42, 0.06, gruen, { bottom: true });
}
/** Hausmannsturm: achteckig, unten alter Sandstein mit Bogenfriesen, oben heller Putz, darauf der Umgang und die Stube unter der Haube. */
function hausmannsturm(b, x) {
  const { F, G, lod } = b;
  const { kirche, putz, sims, nische, rand, gitter, tief, glas } = FARBE;
  const wand = 2 * HA * Math.tan(ACHTEL);
  b.at(x, 0, HZ, 0, () => {
    loft(F, [[eck(um(HA + 0.3)), 0], [eck(um(HA + 0.3)), 1.4], [eck(um(HA)), 1.8]], sims, { top: false });
    loft(F, [[eck(um(HA)), 1.6], [eck(um(HA)), 33]], kirche, { top: false });
    loft(F, [[eck(um(HA - 0.12)), 33], [eck(um(HA - 0.12)), 42.2]], putz, { top: false });
    for (const y of [18.4, 25.2, 33]) loft(F, [[eck(um(HA + 0.03)), y - 0.42], [eck(um(HA + 0.24)), y - 0.2], [eck(um(HA + 0.24)), y], [eck(um(HA)), y + 0.2]], sims, { top: false, bottom: true });
    seiten(b, HA, i => {
      for (const y of [18.4, 25.2, 33]) fries(b, wand, y - 0.35, 4, sims);
      // helle Nischen mit einem kleinen Fenster, darunter schmale Schlitze
      if (i % 2 === 0 || !lod) F.extrude(arch(0, 1.5, 26.6, 4.6, lod ? 3 : 6, true), 0.02, 0.05, nische, FLACH);
      if (i % 2 === 0) G.rect(0, 26.9, 0.08, 0.8, 1.5, glas, { licht: b.brennt(i + x, 27) });
      else if (!lod) { F.extrude(arch(0, 0.85, 19.6, 3.9, 4, true), 0.02, 0.05, nische, FLACH); F.rect(0, 20.3, 0.08, 0.4, 0.8, tief); }
    }, SICHTBAR);
    seiten(b, HA - 0.12, i => { if (i % 2) return; if (!lod) F.box(0, 36.3, 0.04, 1.35, 1.95, 0.1, sims, VORN); G.rect(0, 36.5, 0.12, 0.95, 1.55, glas, { licht: b.brennt(i + x, 36) }); }, SICHTBAR);
    // Umgang mit Geländer, dahinter die Stube
    loft(F, [[eck(um(HA - 0.1)), 41.6], [eck(um(HA + 0.75)), 42.3], [eck(um(HA + 0.75)), 42.6]], rand, { bottom: true });
    loft(F, [[eck(um(HA - 0.5)), 42.5], [eck(um(HA - 0.5)), 46.2]], putz, { top: false });
    seiten(b, HA + 0.62, () => { F.box(0, 43.62, 0, wand + 0.5, 0.1, 0.1, gitter, { bottom: true }); if (!lod) for (let i = -4; i <= 4; i++) F.rect(i * 0.44, 42.6, 0.02, 0.07, 1.05, gitter); });
    seiten(b, HA - 0.5, i => { for (const q of lod ? [0] : [-0.75, 0.75]) G.rect(q, 43.9, 0.03, lod ? 1.6 : 0.75, 1.35, glas, { licht: b.brennt(i + q, 43) }); }, SICHTBAR);
    haube(b, 46.1);
  });
}
/** Die Wand zwischen den Hausmannstürmen mit dem großen Fenster, den Strebepfeilern und dem Schieferdach davor. */
function ostseite(b) {
  const { F, lod } = b;
  const { kirche, sims, pfeiler, schiefer, gaube, tief, nische, gitter } = FARBE;
  F.box(0, 0, -4.4, 2 * HX, 25.2, 8, kirche, { skip: 'tb' });
  b.at(0, 0, -0.4, 0, () => {
    leiste(b, 0, 0, 6, 1.6, 0.35, sims);
    gotik(b, 0, 1.6, 2.9, 8.4, 3, sims);
    if (!lod) F.extrude(bogenlauf(0, 4.9, 12, 4.5, 11.75, 8).map(([p, q]) => [p, q + 1.6]), 0.02, 0.05, sims, FLACH);
    F.rect(0, 14.6, 0.05, 1, 1.5, tief);
    for (const x of [-1.6, 1.6]) gotik(b, x, 19.8, 1.5, 4.3, 2, sims);
    for (const y of [18.4, 25.2]) { leiste(b, 0, y - 0.3, 5.4, 0.42, 0.3, sims); fries(b, 5.2, y - 0.35, 6, sims); }
  });
  // vor jedem Turm ein hoher Strebepfeiler mit steilem Schieferdach, neben dem Fenster je ein kleiner
  for (const [x, w, vor, h, oben] of [[-HX, 2.5, 3.2, 14, 18], [HX, 2.5, 3.2, 14, 18], [-3.1, 1.2, 1.7, 8.6, 10.6], [3.1, 1.2, 1.7, 8.6, 10.6]]) {
    const z0 = Math.abs(x) > 5 ? -0.1 : -0.5;
    const [u, o] = [oben - ((oben - h + 0.1) * (vor - z0)) / (vor + 0.12 - z0) - 0.03, oben - 0.03]; // die Mauer endet dicht unter dem Dach
    F.box(x, 0, (z0 + vor) / 2, w, u, vor - z0, pfeiler, { skip: 'tkb' });
    for (const s of [-1, 1]) F.poly((s > 0 ? [[vor, u], [z0, u], [z0, o]] : [[z0, u], [vor, u], [z0, o]]).map(([z, y]) => [x + (s * w) / 2, y, z]), pfeiler);
    b.dach(() => F.quad([x - w / 2 - 0.12, h - 0.1, vor + 0.12], [x + w / 2 + 0.12, h - 0.1, vor + 0.12], [x + w / 2 + 0.12, oben, z0], [x - w / 2 - 0.12, oben, z0], schiefer));
    b.dach(() => F.box(x, h - 0.3, vor + 0.02, w + 0.24, 0.22, 0.24, gaube, { bottom: true }));
  }
  // das Dach über dieser Wand stößt an den First des Kirchenschiffs
  b.dach(() => {
    F.tri([-HX, 25.3, 0], [HX, 25.3, 0], [0, FIRST - 0.1, -5.6], schiefer);
    F.quad([HX, 25.3, 0], [HX, 25.3, NV - 1], [0, FIRST - 0.1, NV - 1], [0, FIRST - 0.1, -5.6], schiefer);
    F.quad([-HX, 25.3, NV - 1], [-HX, 25.3, 0], [0, FIRST - 0.1, -5.6], [0, FIRST - 0.1, NV - 1], schiefer);
    F.box(0, 25.15, 0.05, 2 * HX - 7, 0.2, 0.3, gaube, { bottom: true });
    if (!lod) for (const [x, y] of [[-1.2, 28], [1.2, 28], [0, 31]]) b.at(x, y, (-5.6 * (y - 25.3)) / (FIRST - 25.4), 0, () => { F.box(0, -1, 0, 0.8, 1.9, 1, gaube, { skip: 'kb' }); F.rect(0, 0.2, 0.52, 0.4, 0.5, nische); F.frust(0, 0.85, 0, 1, 1.2, 0.06, 1, 0.6, gaube, { bottom: true }); });
  });
  // die Brücke, über die der Türmer von einem Turm zum anderen ging
  const w = HX - HA + 0.3;
  F.extrude([[-w, 42.45], [-w, 40], [-w + 0.7, 41.1], [0, 41.75], [w - 0.7, 41.1], [w, 40], [w, 42.45]], HZ - 0.9, HZ + 0.9, FARBE.rand, { caps: 'fb', bottom: true });
  for (const z of [HZ - 0.85, HZ + 0.85]) { F.box(0, 43.55, z, 2 * w, 0.1, 0.1, gitter, { bottom: true }); if (!lod) for (let i = -4; i <= 4; i++) F.box(i * 0.5, 42.4, z, 0.07, 1.2, 0.07, gitter, { skip: 'tb' }); }
}
/** Das Kirchenschiff: hohe Fenster zwischen Strebepfeilern, darüber das riesige Schieferdach mit drei Reihen kleiner Gauben. */
function schiff(b) {
  const { F, lod } = b;
  const { schiff: wand, pfeiler, sims, schiefer, gaube, nische, saum } = FARBE;
  F.box(0, 0, (NV + NH) / 2, 2 * NB, TRAUFE - 0.1, NV - NH, wand, { skip: 'tb' });
  b.dach(() => F.extrude([[-NB - 0.9, TRAUFE - 0.25], [NB + 0.9, TRAUFE - 0.25], [0, FIRST]], NH - 0.3, NV + 0.15, schiefer, { caps: 'f', bottom: true }));
  const lauf = 4.2;
  for (const s of [-1, 1]) b.at(s * NB, 0, 0, (s * Math.PI) / 2, () => {
    for (let i = 0; i <= 4; i++) {
      const x = s * (8.7 + i * lauf - (i === 4 ? 0.5 : 0));
      F.box(x, 0, 0.45, 0.95, 16.2, 0.95, pfeiler, { skip: 'tkb' });
      F.box(x, 16.05, 0.5, 1.25, 0.5, 1.15, sims, VORN);
      F.box(x, 0, 0.95, 1.05, 8.6, 1.9, pfeiler, { skip: 'tkb' });
      F.quad([x - 0.53, 8.6, 1.9], [x + 0.53, 8.6, 1.9], [x + 0.53, 10.6, 0.9], [x - 0.53, 10.6, 0.9], sims);
      for (const q of [-1, 1]) F.poly((q > 0 ? [[1.9, 8.6], [0.9, 8.6], [0.9, 10.6]] : [[0.9, 8.6], [1.9, 8.6], [0.9, 10.6]]).map(([z, y]) => [x + q * 0.525, y, z]), pfeiler);
      if (i === 4) continue;
      const m = s * (8.7 + (i + 0.5) * lauf);
      gotik(b, m, 3.4, 2, 11.8, 3, sims);
      // unter der Traufe läuft zwischen den Pfeilern eine grüne Kehle
      if (!lod) F.quad([m - 1.55, 16.3, 0.03], [m + 1.55, 16.3, 0.03], [m + 1.55, 17.1, 0.8], [m - 1.55, 17.1, 0.8], saum);
    }
    leiste(b, (s * -(NV + NH)) / 2, 0, NV - NH, 1.5, 0.3, sims);
  });
  if (lod) return;
  // drei Reihen Gauben auf jeder Dachseite, gegeneinander versetzt
  const steig = (FIRST - TRAUFE + 0.25) / (NB + 0.9);
  b.dach(() => {
    for (const s of [-1, 1]) for (const [y, r] of [[20.4, 0], [25.2, 1], [30, 0]]) for (let i = 0; i < 4; i++) {
      const x = NB + 0.9 - (y - TRAUFE + 0.25) / steig;
      b.at(s * x, y, -10.2 - i * 4 - r * 1.8, (s * Math.PI) / 2, () => { F.box(0, -0.5, -0.2, 0.75, 1.45, 1, gaube, { skip: 'kb' }); F.rect(0, 0.15, 0.32, 0.4, 0.6, nische); F.frust(0, 0.9, -0.2, 1, 1.3, 0.06, 1, 0.6, gaube, { bottom: true }); });
    }
  });
  // der kleine Treppenturm in der Ecke zwischen Nordturm und Schiff
  b.at(NB - 0.4, 0, NV + 0.9, 0, () => {
    loft(F, [[eck(2.1), 0], [eck(2.1), 11.4]], pfeiler, { top: false });
    b.dach(() => { loft(F, [[eck(2.45), 11.3], [eck(2.45), 11.6]], gaube, { bottom: true }); spire(F, eck(2.4), 11.6, 16.6, schiefer); });
    b.at(0, 0, 0, Math.PI / 4, () => { for (const y of [4, 8]) F.rect(0, y, 1.96, 0.9, 1.1, FARBE.glas); });
  });
}
/** Einer der beiden Blauen Türme: der Schaft aus hellem Bruchstein, das Achteck aus Backstein und die hohe, dunkle Spitze. */
function blauerTurm(b, x) {
  const { F, lod } = b;
  const { bruch, ecke, ziegel, spitz, gaube, tief, saum } = FARBE;
  const [q, a, y0, y1] = [4.75, 4.35, 35.6, 44.2]; // halbe Breite des Schafts, Achteck, Unterkante und Oberkante des Achtecks
  b.at(x, 0, -30, 0, () => {
    F.box(0, 0, 0, 2 * q, y0, 2 * q, bruch, { skip: 'tb' });
    for (const y of [13, 24, 30.4]) F.box(0, y, 0, 2 * q + 0.24, 0.26, 2 * q + 0.24, ecke, { bottom: true });
    if (!lod) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 9; i++) F.box(sx * (q - 0.35), 13.6 + i * 2.4, sz * (q - 0.35), 0.82, 0.9, 0.82, ecke, { bottom: true });
    for (const r of [-1, 0, 1]) b.at(0, 0, 0, (r * Math.PI) / 2, () => b.at(0, 0, q, 0, () => { F.extrude(arch(0, 1.3, 31.4, 2.6, lod ? 3 : 6), 0.02, 0.05, tief, FLACH); if (!lod) F.rect(0, 31.4, 0.08, 0.16, 2, ecke); }));
    b.dach(() => { F.box(0, y0 - 0.05, 0, 2 * q + 0.7, 0.3, 2 * q + 0.7, gaube, { bottom: true }); F.frust(0, y0 + 0.25, 0, 2 * q + 0.5, 2 * q + 0.5, 2 * a - 0.6, 2 * a - 0.6, 1.3, spitz, { skip: 'b' }); });
    loft(F, [[eck(um(a)), y0 + 0.3], [eck(um(a)), y1]], ziegel, { top: false });
    seiten(b, a, () => { if (!lod) F.extrude(bogenlauf(0, 1.75, 4.3, 1.3, 4, 6).map(([p, h]) => [p, h + 38.2]), 0.02, 0.05, mix(ziegel, DUNKEL, 0.25), FLACH); F.extrude(arch(0, 1.3, 38.2, 4, lod ? 3 : 6, true), 0.06, 0.08, tief, FLACH); }, [0, 2, 6]);
    b.dach(() => {
      loft(F, [[eck(um(a + 0.45)), y1 - 0.1], [eck(um(a + 0.45)), y1 + 0.3], [eck(um(3)), y1 + 3.6]], gaube, { bottom: true });
      loft(F, [[eck(2.9), y1 + 2], [eck(1.42), y1 + 21.4]], spitz, { top: false });
      loft(F, [[eck(1.62), y1 + 21.3], [eck(1.75), y1 + 21.8], [eck(1.5), y1 + 22.6]], gaube, { bottom: true });
      spire(F, eck(1.3), y1 + 22.6, y1 + 33.4, spitz);
    });
    seiten(b, a + 0.3, () => {
      b.dach(() => F.extrude([[-1.7, y1 + 0.2], [1.7, y1 + 0.2], [0, y1 + 3.5]], -1.8, 0.06, spitz, { caps: 'f' }));
      if (lod) return;
      F.rod([0, y1 + 3.4, 0], [0, y1 + 4.3, 0], 0.07, saum, { seg: 3 });
      F.ball(0, y1 + 4.4, 0, 0.24, saum, { ws: 5, hs: 3 });
    });
    F.ball(0, y1 + 33.5, 0, 0.42, saum, { ws: 6, hs: 4 });
  });
}

/** Der Rote Turm rechts vorn und die Marktkirche links dahinter, beide über Eck. */
export const marktHalle = klinker(bruchstein(quader(bauwerk(40, 18.6, 40.4, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(29.6, 0, -6.6, DREHT, () => { schaft(b); helm(b); roland(b); });
  b.at(-5.4, 0, -7.2, DREHK, () => {
    for (const x of [-HX, HX]) hausmannsturm(b, x);
    ostseite(b);
    schiff(b);
    for (const x of [-7.2, 7.2]) blauerTurm(b, x);
  });
})), FARBE.turm, FARBE.kirche, FARBE.schiff, FARBE.pfeiler), FARBE.fuss, FARBE.bruch), FARBE.ziegel);

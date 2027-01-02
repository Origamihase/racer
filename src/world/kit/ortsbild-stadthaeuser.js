// Fünf Häuser und Türme nach ihren Fotos (#680, Runde 8): das alte Gericht in Fredericksburg, heute Bibliothek, der Hafenbahnhof mit dem
// Zeppelin in Friedrichshafen, das Rathaus in Gmund am Tegernsee, der Rathausturm in Hagen und in Haunetal die Kirche von Neukirchen neben
// der Werkstatt im Fachwerk. Bis zum 2.1.2027 standen dort Giebelhäuser, eine Halle und Türme aus dem Baukasten. Firmennamen und
// Schriftzüge fehlen mit Absicht. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um
// x = 0, vorn ist +z.
import { BRUCHSTEIN, QUADER, RINDE, STOFFDACH } from '../../curve.js';
import { BLUMEN, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN, UFER } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { bogen, ecksteine, golduhr, seiten } from './ortsbild-turmkirchen.js';
import { acht, loft, ngon, vier } from './wahrzeichen-formen.js';
import { blueht, kastenton } from './winterblumen.js';

const { abs, cos, sin, max, min, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const laden = mix(HOLZ.dunkel, P.ink, 0.45);

/** Fenster mit Rahmen und Kreuz: Rahmen steht 8 cm vor der Wand, die Scheibe liegt darin. */
function rahmenfenster(b, x, y, w, h, rahmen, { kreuz = 0.6, teile = 2, licht = true } = {}) {
  const { F, G, lod } = b;
  F.box(x, y - 0.1, 0.02, w + 0.2, h + 0.2, 0.12, rahmen, { skip: 'k', bottom: true });
  const an = licht && b.brennt(x, y);
  (an ? G : F).rect(x, y, 0.095, w, h, dunkel, { licht: an });
  if (lod) return;
  for (let i = 1; i < teile; i++) F.box(x - w / 2 + i * w / teile, y, 0.1, 0.07, h, 0.05, rahmen, { skip: 'kb' });
  if (kreuz) F.box(x, y + h * kreuz, 0.1, w, 0.07, 0.05, rahmen, { skip: 'k', bottom: true });
}
/** Satteldach, dessen First nach hinten läuft: Ziegel, darunter (holz) die Untersicht aus Brettern. */
function tiefdach(b, cx, halb, traufe, first, z0, z1, farbe, ueber, holz) {
  const k = (first - traufe) / halb;
  const [e, y] = [halb + ueber, traufe - ueber * k];
  const lage = (o, t) => [[cx - e, y + o], [cx - e, y + o - t], [cx, first + o - t * 1.1], [cx + e, y + o - t], [cx + e, y + o], [cx, first + o]];
  b.dach(() => b.F.extrude(lage(0.3, 0.22), z1, z0, farbe));
  if (holz != null) b.F.extrude(lage(0.06, 0.16).map(([u, v]) => [cx + (u - cx) * 0.99, v]), z1 + 0.05, z0 - 0.05, holz);
}

// ==== Altes Gericht, Fredericksburg (Texas) ===============================================================================================
const hillstein = mix(mix(STEIN.hellsand, FASSADE.weiss, 0.35), STEIN.bruch, 0.1);
const hillhell = mix(hillstein, FASSADE.weiss, 0.45);
const hillbraun = mix(mix(HOLZ.eiche, FASSADE.schiefer, 0.5), P.ink, 0.1);
const hilldach = mix(DECKE.blech, DECKE.zinn, 0.45);

export const gerichtFredericksburg = davorFrei(teil(32, 17.6, 16.4, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -8.8, 31.6, 0.3, 17, P.grass[1], { skip: 'b' }), RINDE);
  F.box(0, 0, -1.6, 3, 0.36, 2.7, STEIN.kalk, { skip: 'b' });
  const segment = (x, y, w, h) => { // Fenster unter einem flachen hellen Sturz
    F.box(x, y + h + 0.06, 0.02, w + 0.7, 0.42, 0.14, hillhell, { skip: 'k', bottom: true });
    F.box(x, y - 0.3, 0.05, w + 0.5, 0.18, 0.22, hillhell, { skip: 'k', bottom: true });
    rahmenfenster(b, x, y, w, h, hillbraun, { kreuz: 0.52, teile: lod ? 1 : 2 });
  };
  // Links und rechts die beiden Flügel, ihre Giebel schauen nach vorn
  beide(s => {
    const [cx, halb, zf, zb, traufe, first] = [s * 11.2, 3.95, -2.9, -15.6, 11.2, 14.1];
    b.mauerwerk([hillstein], () => F.extrude([[cx - halb, 0], [cx + halb, 0], [cx + halb, traufe - 0.08], [cx, first - 0.1], [cx - halb, traufe - 0.08]], zb, zf, hillstein), BRUCHSTEIN);
    for (const a of [-1, 1]) ecksteine(b, cx + a * halb, zf, 0.3, traufe - 0.8, hillhell, a, 1);
    F.box(cx, 0.28, (zf + zb) / 2, 2 * halb + 0.2, 0.5, zf - zb + 0.2, hillhell, { skip: 'b' });
    tiefdach(b, cx, halb, traufe, first, zf + 0.75, zb - 0.3, hilldach, 0.75, hillbraun);
    // Braunes Gesims: an den Seiten auf Konsolen, vorn steigt es mit dem Giebel
    for (const a of [-1, 1]) {
      F.box(cx + a * (halb + 0.22), traufe - 1.15, (zf + zb) / 2, 0.5, 0.42, zf - zb + 0.9, hillbraun, { bottom: true });
      F.box(cx + a * (halb - 0.55), traufe - 1.15, zf + 0.26, 1.7, 0.42, 0.5, hillbraun, { bottom: true });
      if (!lod) for (let z = zb + 0.6; z < zf; z += 1.15) F.box(cx + a * (halb + 0.3), traufe - 0.75, z, 0.55, 0.5, 0.26, hillbraun, { bottom: true });
      const k = (first - traufe) / halb;
      const [u0, u1] = [cx + a * (halb + 0.6), cx];
      const y = u => traufe + (halb - abs(u - cx)) * k;
      F.extrude([[u0, y(u0) - 0.5], [u1, y(u1) - 0.5], [u1, y(u1) + 0.02], [u0, y(u0) + 0.02]], zf, zf + 0.5, hillbraun);
      if (!lod) for (let i = 1; i < 6; i++) { const u = cx + a * i * 0.72; F.box(u, y(u) - 0.85, zf + 0.22, 0.24, 0.42, 0.5, hillbraun, { bottom: true }); }
    }
    b.at(cx, 0, zf, 0, () => {
      bogen(b, 0, 6.3, 1.75, 3.5, hillhell, { rand: 0.42, licht: true });
      F.box(0, 6, 0.06, 2.5, 0.2, 0.24, hillhell, { skip: 'k', bottom: true });
      if (!lod) { for (const u of [-0.3, 0.3]) F.box(u, 6.3, 0.1, 0.09, 3.2, 0.06, hillbraun, { skip: 'kb' }); for (const y of [7.6, 8.9]) F.box(0, y, 0.1, 1.72, 0.1, 0.06, hillbraun, { skip: 'k', bottom: true }); }
      for (const u of [-1.95, 1.95]) segment(u, 1.5, 1, 2.9);
      // Im Giebel der kleine Vierpass
      for (const [u, v] of [[-0.17, 0], [0.17, 0], [0, 0.17], [0, -0.17]]) F.extrude(ngon(8, 0.2, 0, 0, 0, u, 11.6 + v), 0.02 + abs(u) * 0.02, 0.03 + abs(u) * 0.02, hillbraun, EBEN);
      F.rod([0, first + 0.2, 0.4], [0, first + 1.6, 0.4], 0.06, DECKE.kupfer, { seg: 4 });
      for (const [y, r] of [[0.62, 0.26], [1.15, 0.17]]) F.ball(0, first + y, 0.4, r, DECKE.kupfer, { ws: 6, hs: 4 });
    });
    b.at(cx + s * halb, 0, 0, s * PI / 2, () => { for (const u of [5.6, 9.2, 12.8]) for (const y of [1.5, 6.3]) segment(s * u, y, 1, 2.7); });
  });
  // In der Mitte der zurückgesetzte Bau mit dem runden Aufsatz über dem Gesims
  const zm = -5.9;
  b.mauerwerk([hillstein], () => F.box(0, 0, (zm - 15.2) / 2, 14.6, 10, zm + 15.2, hillstein, { skip: 'tb' }), BRUCHSTEIN);
  F.box(0, 9.25, (zm - 15.2) / 2, 14.5, 0.75, zm + 15.9, hillbraun, { bottom: true });
  F.box(0, 10, (zm - 15.2) / 2, 14.5, 0.2, zm + 16.6, hillbraun, { bottom: true });
  b.dach(() => F.frust(0, 10.2, (zm - 15.2) / 2, 14.5, zm + 16.2, 10, 1.6, 1.5, hilldach));
  b.at(0, 0, zm, 0, () => {
    if (!lod) for (let u = -6.9; u < 7; u += 1.06) if (abs(u) > 2) F.box(u, 9.5, 0.45, 0.24, 0.5, 0.4, hillbraun, { bottom: true });
    const k = lod ? 6 : 14;
    const halbkreis = (r, y) => Array.from({ length: k + 1 }, (_, i) => [r * cos(PI * i / k), y + r * sin(PI * i / k)]);
    F.extrude(halbkreis(2.15, 10.15), -0.5, 0.62, hillbraun, { caps: 'fk' });
    b.mauerwerk([hillhell], () => F.extrude([[-1.5, 9], ...halbkreis(1.5, 10.15).reverse().map(([u, v]) => [u, v]), [1.5, 9]].reverse(), 0.3, 0.66, hillhell, { caps: 'f' }), QUADER);
    F.extrude(ngon(lod ? 8 : 14, 0.42, 0, 0, 0, 0, 10.3), 0.66, 0.72, hillbraun, { caps: 'f' });
    F.extrude(ngon(5, 0.26, PI / 2, 0, 0, 0, 10.3), 0.74, 0.75, hillhell, EBEN);
    for (const u of [-5.1, -2.55, 0, 2.55, 5.1]) segment(u, 6.1, 1, 2.4);
    for (const u of [-4.1, 4.1]) segment(u, 1.5, 1.05, 2.6);
    F.box(0, 0.4, 0.03, 2.3, 3.95, 0.16, hillbraun, { skip: 'k', bottom: true });
    F.box(0, 0.4, 0.12, 1.85, 2.85, 0.06, mix(LACK.weinrot, P.ink, 0.55), { skip: 'kb' });
    b.G.rect(0, 3.35, 0.125, 1.85, 0.8, dunkel, { licht: true });
    // Die Veranda füllt die Ecke zwischen den Flügeln, oben das Geländer aus Eisen
    const vor = 2.75;
    F.box(0, 0.28, vor / 2, 14.4, 0.14, vor, STEIN.kalk, { skip: 'kb' });
    F.box(0, 4.85, vor / 2, 14.5, 0.62, vor + 0.1, hillbraun, { skip: 'k', bottom: true });
    F.box(0, 5.47, vor / 2 + 0.05, 14.5, 0.12, vor + 0.34, hillbraun, { skip: 'k', bottom: true });
    for (const u of [-6.5, -3.2, -1.95, 1.95, 3.2, 6.5]) { F.box(u, 0.4, vor - 0.3, 0.3, 4.5, 0.3, hillbraun, { skip: 'tb' }); F.box(u, 0.4, vor - 0.3, 0.46, 0.5, 0.46, hillbraun, { skip: 'b' }); F.box(u, 4.5, vor - 0.3, 0.5, 0.2, 0.5, hillbraun, { bottom: true }); }
    F.box(0, 6.62, vor + 0.02, 14.4, 0.09, 0.09, LACK.graphit, { bottom: true });
    F.box(0, 5.74, vor + 0.02, 14.4, 0.06, 0.06, LACK.graphit, { bottom: true });
    for (let u = -7; u < 7.1; u += lod ? 1.4 : 0.35) F.box(u, 5.58, vor + 0.02, 0.05, 1.06, 0.05, LACK.graphit, { skip: 'b' });
    if (!lod) for (const u of [-4, 4]) { F.box(u, 0.82, 1.2, 2, 0.1, 0.55, HOLZ.schwarz, { bottom: true }); F.box(u, 0.9, 0.95, 2, 0.6, 0.08, HOLZ.schwarz, { bottom: true }); for (const a of [-0.8, 0.8]) F.box(u + a, 0.4, 1.2, 0.1, 0.45, 0.5, HOLZ.schwarz, { skip: 'b' }); }
  });
  for (const [x, z, r] of [[-12.6, -1.9, 0.9], [12.6, -1.9, 1], [-4.4, -1.6, 0.65], [4.4, -1.6, 0.65], [-6.3, -1.4, 0.5], [6.3, -1.4, 0.5]]) busch(b, x, 0.2 + r * 0.6, z, r);
}));

// ==== Hafenbahnhof und Zeppelin, Friedrichshafen ==========================================================================================
const museumsweiss = mix(FASSADE.weiss, FASSADE.frost, 0.3);
const museumssockel = mix(STEIN.kalk, FASSADE.beton, 0.4);
const museumsglas = mix(P.glassDark, FASSADE.zink, 0.22);
const bodensee = mix(UFER.glas, P.water, 0.35);

export const hafenbahnhofFriedrichshafen = davorFrei(teil(46.4, 17.8, 28.6, b => {
  const { F, G, W, lod } = b;
  const [x0, x1, zf, zb] = [-20.4, 22.6, -5.4, -15.4];
  const [xm, zm, w, d] = [(x0 + x1) / 2, (zf + zb) / 2, x1 - x0, zf - zb];
  // Unten hellgrauer Stein, darüber der lange weiße Bau unter seiner dünnen Dachplatte
  b.mauerwerk([museumssockel], () => F.box(xm, 0, zm, w, 3.9, d, museumssockel, { skip: 'tb' }), QUADER);
  F.box(xm, 3.86, zm, w + 0.14, 8.6, d + 0.14, museumsweiss, { skip: 't', bottom: true });
  b.dach(() => F.box(xm, 12.44, zm + 0.1, w + 1.2, 0.3, d + 1.5, mix(museumsweiss, FASSADE.blech, 0.18), { bottom: true }), STOFFDACH);
  // Auf dem Dach die lange graue Oberlichthalle
  F.box(3.4, 12.7, -10.8, 17, 1.05, 5.4, FASSADE.blech, { skip: 'b' });
  b.dach(() => F.box(3.4, 13.75, -10.8, 17.4, 0.16, 5.8, FASSADE.zink, { bottom: true }), STOFFDACH);
  // Links der Uhrturm
  const [tx, tw, th] = [-18.6, 4.2, 21.4];
  const tz = -9.6;
  F.box(tx, 0, tz, 2 * tw, th, 7.6, museumsweiss, { skip: 'b' });
  F.box(tx, th, tz, 2 * tw + 0.2, 0.24, 7.8, mix(museumsweiss, FASSADE.blech, 0.25), { bottom: true });
  F.box(tx + 0.4, th + 0.24, tz, 3.4, 1, 2.6, museumsglas, { skip: 'b' });
  F.box(tx + 0.4, th + 1.24, tz, 3.8, 0.14, 3, FASSADE.zink, { bottom: true });
  F.rod([tx - 3.4, th + 0.2, tz + 2], [tx - 3.4, th + 4.6, tz + 2], 0.07, LACK.graphit, { seg: 4 });
  F.rod([tx + 3.2, th + 0.2, tz + 2], [tx + 3.2, th + 3.6, tz + 2], 0.06, FASSADE.zink, { seg: 4 });
  b.at(tx, 0, tz + 3.8, 0, () => {
    // Die Uhr besteht nur aus Strichen auf der weißen Wand
    const [ux, uy, r] = [-1.9, 18.4, 1.35];
    const strich = (a, r0, r1, t, z) => b.xf([ux, uy, z], [0, 0, -a], 1, () => F.box(0, r0, 0, t, r1 - r0, 0.05, P.ink, { skip: 'k', bottom: true }));
    for (let i = 0; i < 12; i += lod ? 3 : 1) strich(i * PI / 6, r * 0.72, r, 0.13, 0.02);
    strich(-PI * 0.36, -0.15, r * 0.5, 0.15, 0.05);
    strich(PI * 0.3, -0.15, r * 0.78, 0.11, 0.08);
    for (const y of [18.6, 16.4, 14.2]) {
      F.box(1.9, y, 0.01, 3.5, 0.95, 0.05, P.ink, { skip: 'k', bottom: true });
      G.rect(1.9, y + 0.06, 0.05, 3.4, 0.83, museumsglas, { licht: b.brennt(1.9, y) });
      if (!lod) for (let i = 1; i < 5; i++) F.box(0.15 + i * 0.7, y, 0.06, 0.09, 0.95, 0.06, museumsweiss, { skip: 'kb' });
    }
  });
  b.at(tx - tw, 0, tz, -PI / 2, () => { for (const y of [14.2, 16.4, 18.6]) rahmenfenster(b, 0.6, y, 1.5, 1.05, FASSADE.zink); });
  b.at(0, 0, zf + 0.07, 0, () => {
    const band = (a, c, y, h, n) => { // Glasband zwischen schmalen weißen Pfosten
      F.box((a + c) / 2, y - 0.08, 0, c - a + 0.1, h + 0.16, 0.08, LACK.graphit, { skip: 'k', bottom: true });
      const t = (c - a) / n;
      for (let i = 0; i < n; i++) G.rect(a + (i + 0.5) * t, y, 0.055, t - 0.12, h, museumsglas, { licht: b.brennt(a + i * t, y) });
      if (!lod) for (let i = 0; i <= n; i++) F.box(a + i * t, y, 0.07, 0.14, h, 0.1, museumsweiss, { skip: 'kb' });
    };
    band(-19.6, 9.6, 5.5, 1.75, lod ? 14 : 28);
    band(-19.6, -7.8, 8.6, 1.9, lod ? 6 : 12);
    // Weiter rechts nur kleine Fenster, viele hinter weißen Blenden
    for (let i = 0; i < 14; i++) { const x = -6.1 + i * 2.14; F.box(x, 8.9, 0.02, 1.35, 1.2, 0.12, i === 13 ? LACK.graphit : mix(museumsweiss, FASSADE.zink, 0.3), { skip: 'k', bottom: true }); if (i === 13) G.rect(x, 8.96, 0.095, 1.2, 1.08, museumsglas, { licht: true }); }
    for (const [x, an] of [[12.1, 1], [14.6, 0], [17.1, 0], [19.6, 0]]) { F.box(x, 5.7, 0.02, 1.35, 1.2, 0.12, an ? LACK.graphit : mix(museumsweiss, FASSADE.zink, 0.3), { skip: 'k', bottom: true }); if (an) G.rect(x, 5.76, 0.095, 1.2, 1.08, museumsglas, { licht: true }); }
    // Die lange Terrasse im ersten Stock mit roten Markisen
    F.box(-6.2, 4.15, 1.45, 33.6, 0.95, 2.9, museumsweiss, { skip: 'k', bottom: true });
    b.at(-13.2, 0, 0, PI / 2, () => F.extrude([[0, 7.95], [-2.1, 7.25], [-2.1, 7.02], [0, 7.72]], -6.3, 6.3, mix(LACK.weinrot, FASSADE.rosenstein, 0.35)));
    if (!lod) for (let x = -22.6; x < 10.6; x += 1.66) F.box(x, 5.08, 2.78, 0.06, 0.95, 0.06, FASSADE.zink, { skip: 'b' });
    F.box(-6.2, 6, 2.78, 33.4, 0.07, 0.07, FASSADE.zink, { bottom: true });
    for (const x of [-22.3, -16, -9.7, -3.4, 2.9, 9.4]) F.box(x, 0, 2.3, 0.34, 4.2, 0.34, museumsweiss, { skip: 'tb' });
  });
  b.at(0, 0, zf, 0, () => {
    for (let x = -18; x < 15.5; x += 2.75) { F.box(x, 0.5, 0.02, 2.05, 2.75, 0.1, LACK.graphit, { skip: 'k', bottom: true }); G.rect(x, 0.6, 0.08, 1.9, 2.55, museumsglas, { licht: b.brennt(x, 0.6) }); if (!lod) for (const a of [-0.32, 0.32]) F.box(x + a, 0.6, 0.09, 0.07, 2.55, 0.05, museumsweiss, { skip: 'kb' }); }
    for (const x of [17.8, 19.8, 21.6]) for (const y of [0.6, 2.5]) rahmenfenster(b, x, y, 0.95, 0.85, museumsweiss);
  });
  // Die rechte Stirnseite zur Stadt
  b.at(x1 + 0.07, 0, zm, PI / 2, () => { for (const u of [-3.1, 0.7]) for (const y of [5.6, 9]) rahmenfenster(b, u, y, 1.8, 1.6, FASSADE.zink, { teile: 4, kreuz: 0 }); F.box(3.6, 5.6, 0.02, 0.6, 5, 0.1, museumsglas, { skip: 'k', bottom: true }); });
  b.at(x1, 0, zm, PI / 2, () => { for (const u of [-3.6, -1.2, 1.2, 3.6]) rahmenfenster(b, u, 1.9, 0.95, 1.1, museumsweiss); });
  // Vorn das Hafenbecken mit gelb gekappten Pfählen
  const kai = mix(UFER.kai, STEIN.bruch, 0.4);
  F.box(-8, 0, -2, 29, 0.34, 0.5, kai, { skip: 'b' });
  F.box(-8, 0, -0.3, 29, 0.34, 0.4, kai, { skip: 'b' });
  beide(s => F.box(-8 + s * 14.7, 0, -1.15, 0.4, 0.34, 1.9, kai, { skip: 'b' }));
  F.box(-8, 0, -1.15, 29, 0.08, 1.4, mix(bodensee, P.ink, 0.4), { skip: 'bfklr' });
  W.poolRect(-8, 0.24, -1.15, 29, 1.4, bodensee, { rings: 0.06 });
  for (let i = 0; i < 10; i++) { const x = -21 + i * 2.9; F.cyl(x, 0, -1.15 - (i % 2) * 0.3, 0.2, 0.18, 1.55, LACK.graphit, { seg: lod ? 5 : 8 }); F.cyl(x, 1.5, -1.15 - (i % 2) * 0.3, 0.24, 0.22, 0.5, LACK.sonne, { seg: lod ? 5 : 8, bottom: true }); }
  // Darüber der Zeppelin, auf einer dünnen Stütze über dem Dach
  const [hx, hy, hz] = [5.4, 23, -9.6];
  const huelle = mix(FASSADE.weiss, FASSADE.zink, 0.25);
  F.cyl(hx + 4.4, 13.8, hz, 0.22, 0.16, 4.7, FASSADE.zink, { seg: 6 });
  b.xf([hx, hy, hz], [0, 0, PI / 2], 1, () => F.lathe(0, 0, 0, [[0.02, -13.4], [0.95, -13.1], [2, -11], [2.6, -8], [2.95, -4], [3.05, 0], [2.9, 4.5], [2.35, 8.5], [1.5, 11.4], [0.7, 13], [0.02, 13.5]], huelle, { seg: lod ? 10 : 20 }));
  // Der Bug zeigt nach rechts. Unter ihm hängt die Gondel, am Heck stehen drei Leitwerke
  F.box(hx + 4.4, hy - 4.5, hz, 5.4, 1.9, 1.7, FASSADE.weiss, { bottom: true });
  for (const ry of [0, PI]) b.at(hx + 4.4, 0, hz, ry, () => G.rect(0, hy - 3.95, 0.86, 4.8, 0.7, museumsglas, { licht: true }));
  b.at(hx + 7.1, 0, hz, PI / 2, () => G.rect(0, hy - 3.95, 0.01, 1.4, 0.8, museumsglas, { licht: true }));
  for (const a of [0, 2 * PI / 3, -2 * PI / 3]) b.xf([hx, hy, hz], [a, 0, 0], 1, () => F.extrude([[-12.6, 0.8], [-7.6, 1.9], [-9.9, 4.9], [-12.2, 5.05]], -0.12, 0.12, huelle));
}));

// ==== Rathaus, Gmund am Tegernsee =========================================================================================================
const gmundputz = mix(PUTZ.hell[1], FASSADE.weiss, 0.3);
const gmundziegel = mix(DECKE.rot, DECKE.dunkelrot, 0.45);
const gmundholz = mix(HOLZ.dunkel, HOLZ.grau, 0.28);
const gmundladen = mix(HOLZ.grau, LACK.oliv, 0.45);

export const rathausGmund = davorFrei(teil(27, 18.4, 16, b => {
  const { F, G, lod } = b;
  const [cx, halb, zf, zb, traufe, first] = [-1, 8.4, -4.2, -17.4, 7.9, 14];
  const k = (first - traufe) / halb;
  F.extrude([[cx - halb, 0], [cx + halb, 0], [cx + halb, traufe - 0.08], [cx, first - 0.08], [cx - halb, traufe - 0.08]], zb, zf, gmundputz);
  // Das rote Dach ragt vorn weit über den Giebel, geschnitzte Büge tragen es
  tiefdach(b, cx, halb, traufe, first, zf + 2, zb - 0.5, gmundziegel, 1.5, gmundholz);
  const unten = u => first + 0.06 - 0.16 - (abs(u - cx) + 0.3) * k;
  beide(s => {
    const e = cx + s * (halb + 1.56);
    const y = u => first + 0.34 - abs(u - cx) * k;
    F.extrude([[e, y(e) - 0.62], [cx, y(cx) - 0.68], [cx, y(cx)], [e, y(e)]], zf + 1.94, zf + 2.1, gmundholz);
  });
  for (const u of lod ? [-5.9, 0, 5.9] : [-8.1, -5.6, -2.9, 0, 2.9, 5.6, 8.1]) {
    const y = unten(cx + u);
    b.at(cx + u, 0, zf, -PI / 2, () => F.extrude([[0, y - 1.75], [0.24, y - 1.75], [0.5, y - 0.95], [1, y - 0.5], [1.8, y - 0.32], [1.8, y], [0, y]], -0.15, 0.15, gmundholz));
  }
  /** Fenster mit weißer Faschung und flachem Bogen, auf Wunsch Läden und Blumenkasten. */
  const fenster = (x, y, w, h, { lade = false, blumen = 0 } = {}) => {
    const bo = (q, e) => { const n = lod ? 2 : 6; return [[x - q / 2 - e, y - e], [x + q / 2 + e, y - e], ...Array.from({ length: n + 1 }, (_, i) => { const t = 1 - 2 * i / n; return [x + t * (q / 2 + e), y + h - 0.2 + e + 0.2 * (1 - t * t)]; })]; };
    F.extrude(bo(w, 0.15), 0, 0.05, FASSADE.weiss, { caps: 'f' });
    const an = b.brennt(x, y);
    (an ? G : F).extrude(bo(w, 0), 0.06, 0.07, dunkel, { ...EBEN, licht: an });
    if (!lod) { F.box(x, y, 0.075, 0.08, h - 0.02, 0.05, FASSADE.weiss, { skip: 'kb' }); for (const t of [0.34, 0.66]) F.box(x, y + h * t, 0.075, w, 0.06, 0.05, FASSADE.weiss, { skip: 'k', bottom: true }); }
    if (lade) beide(s => F.box(x + s * (w / 2 + 0.42), y - 0.06, 0.03, 0.48, h + 0.06, 0.1, gmundladen, { skip: 'k', bottom: true }));
    if (!blumen) return;
    F.box(x, y - 0.42, 0.22, w + 0.3, 0.22, 0.34, HOLZ.braun, { skip: 'k', bottom: true });
    b.organisch(() => { for (let i = 0; i < (lod ? 2 : 4); i++) F.ball(x + (i - (lod ? 0.5 : 1.5)) * (w + 0.2) / (lod ? 2 : 4), y - 0.16 - (i % 2) * 0.07, 0.34, lod ? 0.38 : 0.27, kastenton(b, (i + blumen) % 3 ? LACK.geranie : BLUMEN.rosa, i), { sy: 0.8, ws: lod ? 5 : 7, hs: lod ? 3 : 5 }); }, false);
  };
  b.at(cx, 0, zf, 0, () => {
    for (const [i, u] of [-6.5, -3.9, 3.1, 6.2].entries()) { fenster(u, 2.2, i > 1 ? 1.3 : 1.05, 1.6, { blumen: 1 + i }); fenster(u, 5.3, i > 1 ? 1.25 : 1, 1.75, { lade: true, blumen: 2 + i }); }
    for (const u of [-1.05, -0.05]) fenster(u, 5.3, 0.62, 1.75);
    F.box(-0.55, 4.25, 0.02, 0.5, 0.75, 0.06, mix(FASSADE.rosenstein, LACK.lachs, 0.3), { skip: 'k', bottom: true });
    for (const u of [-3.9, -0.5, 3.1]) fenster(u, 9, 0.95, 1.4, { lade: true });
    // Die Tür in ihrer weißen Nische, davor sechs Stufen
    F.extrude(arch(-0.5, 1.75, 1.1, 2.75, lod ? 4 : 8), 0, 0.06, FASSADE.weiss, { caps: 'f' });
    F.box(-0.5, 1.1, 0.07, 1.15, 2.2, 0.05, LACK.graphit, { skip: 'k', bottom: true });
    F.box(-2.4, 2.8, 0.14, 0.2, 0.45, 0.26, LACK.graphit, { skip: 'k', bottom: true });
    for (let i = 0; i < 6; i++) F.box(-0.5, 0, 2.05 - i * 0.34, 2.9, (i + 1) * 1.1 / 6, 0.35, STEIN.granit, { skip: 'bk' });
    if (!lod) beide(s => { F.rod([-0.5 + s * 1.38, 1.05, 2.1], [-0.5 + s * 1.38, 2.05, 0.3], 0.035, FASSADE.zink, { seg: 4 }); for (const [y, z] of [[0.15, 2.1], [1, 0.3]]) F.rod([-0.5 + s * 1.38, y, z], [-0.5 + s * 1.38, y + 1, z], 0.035, FASSADE.zink, { seg: 4 }); });
    // Zwei Stufen Blumenbeete links und rechts der Treppe
    for (const [a, c] of [[-8.2, -2.2], [1.2, 8.2]]) for (const [z, h, t] of [[2.3, 0.3, 0.9], [1.2, 0.62, 1.2]]) {
      F.box((a + c) / 2, 0, z, c - a, h, t, mix(STEIN.granit, FASSADE.weiss, 0.35), { skip: 'bk' });
      b.organisch(() => { const n = lod ? 4 : Math.round((c - a) / 0.42); F.box((a + c) / 2, h - 0.04, z, c - a - 0.3, 0.16, t - 0.3, P.crown[0], { skip: 'b' }); for (let i = 0; i < n; i++) F.ball(a + 0.35 + (i + 0.5) * (c - a - 0.7) / n, h + 0.18, z + ((i % 3) - 1) * 0.2, lod ? 0.34 : 0.2, kastenton(b, [BLUMEN.rot, BLUMEN.rosa, BLUMEN.weiss, BLUMEN.rot][i % 4], i), { sy: 0.8, ws: 5, hs: 3 }); }, false);
    }
  });
  // Rechts die lange Seite mit Regenrohren, dem kleinen Vordach und dem Rosenbusch
  b.at(cx + halb, 0, 0, PI / 2, () => {
    for (const u of [5.6, 7.8, 10, 12.2, 14.4, 16.4]) { fenster(u, 5.3, 0.95, 1.6); if (u !== 12.2) fenster(u, 2, 0.95, 1.5); }
    for (const u of [6.7, 15.4]) F.rod([u, 0.1, 0.16], [u, traufe - 1, 0.16], 0.07, LACK.graphit, { seg: 5 });
    F.box(12.2, 0.02, 0.03, 1.3, 2.5, 0.1, laden, { skip: 'kb' });
    b.dach(() => F.extrude([[11, 2.85], [13.4, 2.85], [13.1, 3.15], [12.2, 3.35], [11.3, 3.15]], 0, 1.5, mix(DECKE.kupfer, DECKE.braun, 0.5)));
    for (const u of [11.2, 13.2]) F.box(u, 0, 1.35, 0.12, 2.86, 0.12, gmundholz, { skip: 'tb' });
  });
  b.organisch(() => {
    const tief = mix(P.crown[2], P.ink, 0.12);
    for (const [x, z, g] of [[9, -6.4, 1.15], [9.1, -8.2, 1.3], [9, -10, 1.1]]) {
      F.ball(x, g * 0.75, z, g, tief, { sy: 0.95, ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
      if (!lod && blueht(b)) for (let i = 0; i < 9; i++) { const [a, h] = [i * 2.4, 0.3 + (i % 4) * 0.2]; F.ball(x + cos(a) * g * sin(h * 2) * 0.96, g * (0.75 + 0.9 * cos(h * 2)), z + sin(a) * g * sin(h * 2) * 0.96, 0.17, BLUMEN.rosa, { ws: 5, hs: 3 }); }
    }
  }, true);
  F.box(cx + 4.4, 10.4, -13.2, 0.9, 2.6, 0.9, FASSADE.kiesel, { skip: 'b' });
  b.dach(() => { F.box(cx + 4.4, 13.3, -13.2, 1.3, 0.12, 1.3, DECKE.dunkelrot, { bottom: true }); F.frust(cx + 4.4, 13.42, -13.2, 1.3, 1.3, 0.1, 0.1, 0.4, DECKE.dunkelrot); });
  for (const s of [-0.4, 0.4]) F.box(cx + 4.4 + s, 13, -13.2, 0.1, 0.3, 0.8, DECKE.braun, { skip: 'tb' });
  for (const [x, z, g] of [[-11.2, -3.2, 0.9], [11.6, -3.4, 0.8]]) busch(b, x, g * 0.55, z, g);
}));

// ==== Rathausturm und Galerien, Hagen =====================================================================================================
const ruhrsandstein = mix(mix(STEIN.gelbsand, STEIN.bruch, 0.42), DECKE.braun, 0.08);
const ruhrhell = mix(ruhrsandstein, FASSADE.sand, 0.4);
const laternenglas = mix(P.glass, DECKE.kupfer, 0.25);
const galerieglas = mix(P.glassDark, FASSADE.zink, 0.28);
const galerieweiss = mix(FASSADE.weiss, FASSADE.kiesel, 0.35);
const galeriestein = mix(STEIN.kalk, FASSADE.kiesel, 0.5);
const schirmgrau = mix(DECKE.zinn, LACK.graphit, 0.5);

export const rathausturmHagen = davorFrei(teil(46.4, 18.2, 44.6, b => {
  const { F, G, lod } = b;
  // Der alte Rathausturm aus Ruhrsandstein
  const [tx, tz, halb, oben] = [1.2, -9.4, 3.9, 30];
  b.mauerwerk([ruhrsandstein], () => F.box(tx, 0, tz, 2 * halb, oben, 2 * halb, ruhrsandstein, { skip: 'tb' }), QUADER);
  b.at(tx, 0, tz, 0, () => {
    for (const [y, e] of [[oben - 0.9, 0.16], [oben - 0.45, 0.4]]) F.box(0, y, 0, 2 * halb + 2 * e, 0.48, 2 * halb + 2 * e, ruhrhell, { bottom: true });
    F.box(0, oben, 0, 10.2, 0.42, 10.2, schirmgrau, { bottom: true });
    for (const h of [0.55, 1.1]) beide(s => { F.box(0, oben + 0.42 + h, s * 4.95, 10, 0.06, 0.06, LACK.graphit, { bottom: true }); F.box(s * 4.95, oben + 0.42 + h, 0, 0.06, 0.06, 10, LACK.graphit, { bottom: true }); });
    for (let i = 0; i < (lod ? 5 : 11); i++) { const u = -4.95 + i * 9.9 / (lod ? 4 : 10); beide(s => { F.box(u, oben + 0.42, s * 4.95, 0.06, 1.12, 0.06, LACK.graphit, { skip: 'b' }); if (i && i < (lod ? 4 : 10)) F.box(s * 4.95, oben + 0.42, u, 0.06, 1.12, 0.06, LACK.graphit, { skip: 'b' }); }); }
    seiten(b, halb, i => {
      F.box(0.9, 27.3, 0.01, 0.95, 0.95, 0.06, P.ink, { skip: 'k', bottom: true });
      for (const [u, y] of [[-1.6, 20.2], [2.2, 13.4], [-2.6, 12.6]]) F.box(u, y, 0.01, 0.24, 1, 0.05, P.ink, { skip: 'k', bottom: true });
      if (i === 2) return;
      // Die helle Uhr in ihrem dunklen Rahmen
      F.box(0.5, 21.6, 0.04, 2.9, 2.9, 0.2, mix(ruhrsandstein, P.ink, 0.45), { skip: 'k', bottom: true });
      F.extrude(ngon(lod ? 12 : 20, 1.28, 0, 0, 0, 0.5, 23.05), 0.14, 0.17, FASSADE.weiss, EBEN);
      const strich = (a, r0, r1, t, z) => b.xf([0.5, 23.05, z], [0, 0, -a], 1, () => F.box(0, r0, 0, t, r1 - r0, 0.03, P.ink, { skip: 'k', bottom: true }));
      for (let n = 0; n < 12; n += lod ? 3 : 1) strich(n * PI / 6, 0.92, 1.16, 0.12, 0.19);
      strich(PI * 0.34, -0.2, 0.7, 0.14, 0.21);
      strich(PI * 1.32, -0.2, 0.98, 0.1, 0.24);
    });
    // Oben die achteckige Laterne aus Glas unter dem breiten dunklen Dach
    loft(G, [[acht(2.55, 0, 0), oben + 0.42], [acht(2.55, 0, 0), oben + 7.4]], laternenglas, { top: false, hell: acht(1, 0, 0).map(() => true) });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; F.rod([sin(a) * 2.78, oben + 0.4, cos(a) * 2.78], [sin(a) * 2.78, oben + 7.4, cos(a) * 2.78], 0.1, FASSADE.weiss, { seg: 4 }); }
    if (!lod) for (const y of [2.4, 4.8]) loft(F, [[acht(2.6, 0, 0), oben + y], [acht(2.6, 0, 0), oben + y + 0.08]], FASSADE.weiss, { top: false, bottom: true });
    loft(F, [[acht(2.9, 0, 0), oben + 7.3], [acht(3.7, 0, 0), oben + 7.9], [acht(3.7, 0, 0), oben + 8.5]], schirmgrau, { top: false, bottom: true });
    b.dach(() => loft(F, [[acht(3.7, 0, 0), oben + 8.5], [acht(0.2, 0, 0), oben + 9.3]], schirmgrau, { smooth: 2 }), STOFFDACH);
    F.rod([0, oben + 9.2, 0], [0, oben + 14.2, 0], 0.09, FASSADE.zink, { seg: 5, r1: 0.03 });
    // Vorn der Erker mit Maßwerkfenstern unter seinem grauen Helm, darüber ein Doppelfenster
    b.at(-0.9, 0, halb, 0, () => {
      const erker = e => [[-1.75 - e, 0], [-1.05 - e * 0.6, 1.1 + e], [1.05 + e * 0.6, 1.1 + e], [1.75 + e, 0]];
      loft(F, [[erker(-0.7), 5], [erker(0), 6]], ruhrhell, { top: false, bottom: true });
      loft(F, [[erker(0), 6], [erker(0), 14]], ruhrhell, { top: false });
      for (const y of [6, 9.6, 13.5]) loft(F, [[erker(0.14), y], [erker(0.14), y + 0.5]], mix(ruhrhell, FASSADE.sand, 0.4), { bottom: true });
      b.dach(() => loft(F, [[erker(0.24), 13.98], [erker(0.18), 14.2], [[[-0.75, 0], [-0.4, 0.3], [0.4, 0.3], [0.75, 0]], 16.4]], DECKE.zinn, { bottom: true }));
      b.at(0, 0, 1.1, 0, () => { for (const y of [6.9, 10.6]) for (const u of [-0.5, 0.5]) bogen(b, u, y, 0.68, 2.4, null, { licht: true }); });
      if (!lod) beide(s => b.at(s * 1.4, 0, 0.55, s * 1.0, () => { for (const y of [6.9, 10.6]) bogen(b, 0, y, 0.6, 2.4, null, { licht: true }); }));
      for (const u of [-0.42, 0.42]) bogen(b, u, 17.2, 0.55, 1.8, ruhrhell, { rand: 0.14 });
      for (const u of [-0.9, 0, 0.9]) bogen(b, u, 1.5, 0.62, 2.4, ruhrhell, { rand: 0.14, licht: true });
    });
    // Efeu wächst an der rechten Hälfte hinauf
    b.organisch(() => {
      const n = lod ? 9 : 26;
      for (let i = 0; i < n; i++) { const t = i / (n - 1); const q = (i * 0.618) % 1; F.ball(3.5 - q * (2.6 - 1.7 * t), 1.2 + 14.8 * t, halb - 0.1, (lod ? 1.15 : 0.85) * (1 - 0.45 * t), P.crown[i % 3 ? 2 : 1], { sy: 1.35, sz: 0.45, ws: lod ? 5 : 7, hs: lod ? 3 : 5 }); }
      for (let i = 0; i < n * 0.6; i++) { const t = i / (n * 0.6); const q = (i * 0.618) % 1; F.ball(halb - 0.1, 1.15 + 9.85 * t, 3.5 - q * (2.2 - 1.4 * t), (lod ? 1.1 : 0.8) * (1 - 0.4 * t), P.crown[i % 3 ? 2 : 1], { sy: 1.35, sx: 0.45, ws: lod ? 5 : 7, hs: lod ? 3 : 5 }); }
    }, true);
  });
  // Links die Galerie: eine gläserne Halle unter dem Bogendach, davor das lange dünne Flugdach
  const [ga, ge, gz] = [-20.6, -9.8, -5.6];
  const gm = (ga + ge) / 2;
  const gr = (ge - ga) / 2;
  const n = lod ? 8 : 16;
  const tonne = r => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [gm + (gr + r) * cos(a), 10 + (4 + r) * sin(a)]; });
  G.extrude([[ga, 0], [ge, 0], ...tonne(0)], -17, gz, galerieglas, { caps: 'f', g: [0.9, 1.1] });
  F.extrude([...tonne(0.42), ...tonne(0.02).reverse()], -17, gz + 0.5, galerieweiss);
  b.at(0, 0, gz, 0, () => {
    for (let i = 1; i < (lod ? 4 : 8); i++) { const u = ga + i * (ge - ga) / (lod ? 4 : 8); const o = 10 + 4 * Math.sqrt(max(0, 1 - ((u - gm) / gr) ** 2)); F.box(u, 0, 0.06, 0.14, o, 0.12, FASSADE.zink, { skip: 'kb' }); }
    for (let y = 2.4; y < 13.4; y += lod ? 3.4 : 1.7) { const q = y > 10 ? gr * Math.sqrt(1 - ((y - 10) / 4) ** 2) : gr; F.box(gm, y, 0.06, 2 * q, 0.1, 0.1, FASSADE.zink, { skip: 'k', bottom: true }); }
  });
  for (const [a, c, h] of [[-22.8, ga, 9.7], [ge, tx - halb, 9.9]]) {
    F.box((a + c) / 2, 0, -11, c - a, h, 11.4, galerieweiss, { skip: 'b' });
    if (c - a < 3) continue;
    b.at((a + c) / 2, 0, -5.3, 0, () => { for (const y of [0.3, 4, 7.2]) { F.box(-0.4, y, 0.01, 4.2, 2.3, 0.05, LACK.graphit, { skip: 'k', bottom: true }); for (const u of [-1.8, -0.4, 1]) G.rect(u, y + 0.1, 0.05, 1.28, 2.1, galerieglas, { licht: b.brennt(u, y) }); } });
  }
  F.box(-6.4, 9.8, -13, 6.4, 3.6, 7.6, FASSADE.zink, { skip: 'b' });
  F.extrude([[-23, 10.3], [-2.9, 9.7], [-2.9, 9.95], [-23, 10.65]], -7, -2.9, schirmgrau);
  for (const u of [-21.6, -15.2, -8.8, -4]) F.rod([u, 0, -3.5], [u, 9.9, -3.5], 0.13, FASSADE.zink, { seg: 6 });
  // Rechts die zweite Galerie: das Dach steigt zur gläsernen Ecke an und schwingt dahinter wieder hinunter
  const grund = [[5.1, -17.4], [5.1, -7.6], [11.2, -6.9], ...[[12.4, -6.2], [13.8, -5.3], [15.5, -4.9], [17.2, -5.2], [18.6, -6.2]], [22.3, -9.6], [22.3, -17.4]];
  const dachhoch = x => 10.4 + 3 * sin(PI * min(1, max(0, (x - 4) / 23)));
  const aus = e => grund.map(([x, z], i) => [x + (i > 7 ? e : i < 2 ? -e * 0.3 : e * 0.2), z + (i && i < 9 ? e : 0)]);
  loft(F, [[grund, 0], [grund, x => dachhoch(x)]], galeriestein, { top: false, smooth: 0.9 });
  loft(F, [[aus(0.9), x => dachhoch(x) - 0.02], [aus(0.9), x => dachhoch(x) + 0.3]], schirmgrau, { top: false, bottom: true, smooth: 0.9 });
  b.dach(() => loft(F, [[aus(0.9), x => dachhoch(x) + 0.3], [aus(0.5), x => dachhoch(x) + 0.34]], galerieweiss, {}), STOFFDACH);
  const wand = (p, q, fn) => b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => fn(Math.hypot(q[0] - p[0], q[1] - p[1]), dachhoch((p[0] + q[0]) / 2)));
  // die gläserne Ecke: je Feld ein hohes Glas mit Querriegeln
  for (let i = 2; i < 8; i++) wand(grund[i], grund[i + 1], (l, h) => {
    if (i === 7) return;
    G.rect(0, 0.2, 0.04, l - 0.1, h - 1.5, galerieglas, { licht: b.brennt(i, 1) });
    for (let y = 2.6; y < h - 1.6; y += 2.4) F.box(0, y, 0.05, l, 0.13, 0.09, FASSADE.zink, { skip: 'k', bottom: true });
    F.box(l / 2, 0.1, 0.03, 0.14, h - 1.3, 0.14, FASSADE.zink, { skip: 'kb' });
  });
  wand(grund[1], grund[2], l => {
    for (const y of [6.3, 8.2]) for (let i = 0; i < 5; i++) { const u = -l / 2 + 0.75 + i * (l - 1.5) / 4; F.box(u, y, 0.01, 0.62, 1.25, 0.06, P.ink, { skip: 'k', bottom: true }); }
    F.box(0, 0.2, 0.01, l - 0.6, 5.2, 0.06, LACK.graphit, { skip: 'k', bottom: true });
    for (let i = 0; i < 3; i++) for (const y of [0.3, 3]) G.rect(-l / 2 + 0.3 + (i + 0.5) * (l - 0.6) / 3, y, 0.06, (l - 0.6) / 3 - 0.14, 2.3, galerieglas, { licht: b.brennt(i, y) });
  });
  const reihen = (l, h, m) => {
    F.box(0, 0.2, 0.01, l - 0.5, 3.2, 0.06, LACK.graphit, { skip: 'k', bottom: true });
    for (let i = 0; i < 3; i++) G.rect(-l / 2 + 0.25 + (i + 0.5) * (l - 0.5) / 3, 0.3, 0.06, (l - 0.5) / 3 - 0.14, 2.95, galerieglas, { licht: b.brennt(i, 1) });
    for (const y of [4.5, 6.8, 9.1]) if (y + 1.5 < h - 0.3) for (let i = 0; i < m; i++) { const u = -l / 2 + 0.6 + i * (l - 1.2) / (m - 1); F.box(u, y, 0.01, 0.42, 1.5, 0.06, P.ink, { skip: 'k', bottom: true }); }
  };
  wand(grund[7], grund[8], (l, h) => reihen(l, h, 6));
  wand(grund[8], grund[9], (l, h) => reihen(l, h, 8));
}));

// ==== Kirche und Werkstatt, Haunetal-Neukirchen ===========================================================================================
const hauneputz = mix(PUTZ.land[1], FASSADE.creme, 0.35);
const haunestein = mix(STEIN.rotsand, STEIN.bruch, 0.45);
const hauneschiefer = mix(mix(DECKE.schiefer, DECKE.pech, 0.5), P.ink, 0.1);
const hauneziegel = mix(mix(DECKE.ziegel ?? DECKE.rot, DECKE.braun, 0.4), FASSADE.rosenstein, 0.12);
const werkstattziegel = mix(mix(DECKE.braun, DECKE.dunkelrot, 0.35), DECKE.pech, 0.2);
const haunekupfer = mix(DECKE.terra, P.gold, 0.25);
const haunerot = mix(LACK.weinrot, HOLZ.falun, 0.4);
const werkstattweiss = mix(FASSADE.kiesel, FASSADE.weiss, 0.45);
const werkstattholz = mix(HOLZ.schwarz, P.ink, 0.3);
const treppengruen = mix(LACK.tanne, P.ink, 0.45);

export const kircheHaunetal = davorFrei(teil(44, 18, 37, b => {
  const { F, lod } = b;
  // Links die Werkstatt, in der Konrad Zuse nach dem Krieg Rechner baute: unten geweißte Ziegel, oben Fachwerk
  const [wx0, wx1, wz, wh, wt, wf] = [-21.4, -6.4, -8.6, 4.1, 6.4, 10.8];
  const wm = (wx0 + wx1) / 2;
  F.box(wm, 0, wz, wx1 - wx0, wt, 2 * wh, werkstattweiss, { skip: 'tb' });
  for (const [x, s] of [[wx0, -1], [wx1, 1]]) b.at(x, 0, wz, s * PI / 2, () => F.extrude([[-wh, wt - 0.1], [wh, wt - 0.1], [0, wf - 0.3]], -0.3, 0, werkstattweiss, { caps: 'f' }));
  langdach(b, wx0 - 0.25, wx1 + 0.25, wz, wh, wt, wf, werkstattziegel, 0.55);
  const fachwerk = (a, c, y0, y1, pfosten, streben) => {
    const [d, v] = [0.2, 0.09];
    for (const y of [y0, (y0 + y1) / 2, y1 - d]) F.box((a + c) / 2, y, 0.03, c - a, d, v, werkstattholz, { skip: 'k', bottom: true });
    for (const u of pfosten) F.box(u, y0, 0.035, d, y1 - y0, v, werkstattholz, { skip: 'kb' });
    for (const [u, q] of streben) F.extrude([[u - 0.1, y0 + d], [u + 0.1, y0 + d], [q + 0.1, y1 - d], [q - 0.1, y1 - d]], 0.02, 0.07, werkstattholz, { caps: 'f' });
  };
  b.at(wm, 0, wz + wh, 0, () => {
    fachwerk(-7.45, 7.45, 3.3, 6.25, [-7.35, -5.5, -3.5, -2.1, -0.5, 1.7, 2.6, 4.4, 5.8, 7.35], [[-7, -5.9], [-2.3, -3.2], [2.2, 2.5], [6.2, 7]]);
    for (const [u, w, h, y] of [[-4.5, 1.7, 1.55, 4.1], [0.6, 1.7, 1.45, 4.15], [3.5, 1.25, 1.35, 4.2]]) rahmenfenster(b, u, y, w, h, werkstattholz, { kreuz: 0 });
    F.box(-1.3, 3.5, 0.06, 1.25, 2.5, 0.12, werkstattholz, { skip: 'k', bottom: true });
    b.G.rect(-1.3, 4.5, 0.13, 0.9, 1.2, dunkel, { licht: true });
    // Unten das große Tor, Fenster und zwei Türen
    F.box(-4.1, 0.02, 0.03, 2.7, 2.6, 0.1, werkstattholz, { skip: 'kb' });
    if (!lod) for (let i = 1; i < 6; i++) F.box(-5.45 + i * 0.45, 0.1, 0.09, 0.05, 2.4, 0.03, LACK.graphit, { skip: 'kb' });
    for (const [u, w, h] of [[-6.5, 1.1, 1.4], [-0.6, 1.5, 1.3]]) rahmenfenster(b, u, 1.2, w, h, LACK.graphit, { kreuz: 0.5, teile: 3 });
    bogen(b, 4, 1.3, 0.75, 1.1, null, { licht: true });
    F.box(6, 0.02, 0.03, 1.2, 2.3, 0.1, werkstattholz, { skip: 'kb' });
    // Die grüne Außentreppe zum Obergeschoss
    F.box(-1.4, 3.2, 0.62, 1.9, 0.12, 1.15, treppengruen, { skip: 'k', bottom: true });
    for (const u of [-2.3, -0.5]) F.box(u, 0, 1.12, 0.1, 4.3, 0.1, treppengruen, { skip: 'b' });
    F.box(-1.4, 4.22, 1.12, 1.9, 0.08, 0.08, treppengruen, { bottom: true });
    for (const z of [0.2, 1.12]) F.extrude([[-0.45, 3.3], [-0.45, 3.02], [3.1, 0], [3.5, 0]], z - 0.04, z + 0.04, treppengruen);
    F.extrude([[-0.5, 4.3], [-0.5, 4.2], [3.3, 0.95], [3.3, 1.05]], 1.08, 1.16, treppengruen);
    F.box(3.3, 0, 1.12, 0.08, 1.04, 0.08, treppengruen, { skip: 'b' });
    for (let i = 1; i < (lod ? 6 : 12); i++) F.box(-0.45 + i * 3.7 / (lod ? 6 : 12), 3.2 - i * 3.2 / (lod ? 6 : 12), 0.66, 0.3, 0.06, 0.9, treppengruen, { bottom: true });
  });
  b.at(wx1, 0, wz, PI / 2, () => { fachwerk(-4.05, 4.05, 3.3, 6.25, [-3.95, -1.4, 1.4, 3.95], [[-3.6, -1.8], [3.6, 1.8]]); rahmenfenster(b, 0, 1.2, 1.3, 1.3, LACK.graphit, { kreuz: 0.5 }); });
  // Rechts die Kirche: das Schiff mit hohen Spitzbogenfenstern
  const [x0, x1, zm, halb, traufe, first] = [-4.2, 11.6, -10.9, 5, 7.6, 13.6];
  F.box((x0 + x1) / 2, 0, zm, x1 - x0, traufe, 2 * halb, hauneputz, { skip: 'tb' });
  F.box((x0 + x1) / 2, traufe - 0.58, zm, x1 - x0 + 0.1, 0.3, 2 * halb + 0.24, haunestein, { bottom: true });
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.at(x, 0, zm, s * PI / 2, () => F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first - 0.3]], -0.3, 0, hauneputz, { caps: 'f' }));
  langdach(b, x0 - 0.3, x1 + 0.2, zm, halb, traufe, first, hauneziegel, 0.45);
  ecksteine(b, x0, zm + halb, 0, traufe - 0.6, haunestein, -1, 1);
  // Im freien Giebel links zwei kleine Fenster und darüber das runde
  b.at(x0, 0, zm, -PI / 2, () => {
    F.extrude(ngon(lod ? 8 : 14, 0.72, 0, 0, 0, 0, 11), 0, 0.07, haunestein, { caps: 'f' });
    F.extrude(ngon(lod ? 8 : 14, 0.46, 0, 0, 0, 0, 11), 0.08, 0.09, dunkel, EBEN);
    for (const u of [-1.15, 1.15]) { F.box(u, 8.1, 0.01, 0.95, 1.3, 0.07, haunestein, { skip: 'k', bottom: true }); F.rect(u, 8.3, 0.09, 0.6, 0.9, dunkel); }
  });
  b.at(0, 0, zm + halb, 0, () => {
    for (const x of [-0.9, 4.6, 9.2]) { bogen(b, x, 1.6, 1.05, 4.5, haunestein, { spitz: true, rand: 0.24, licht: true }); if (!lod) { F.box(x, 1.6, 0.1, 0.07, 4.1, 0.05, LACK.graphit, { skip: 'kb' }); for (let i = 1; i < 5; i++) F.box(x, 1.6 + i * 0.8, 0.1, 1, 0.05, 0.05, LACK.graphit, { skip: 'k', bottom: true }); } }
    F.box(1.9, 0, 0.04, 2.1, 3, 0.14, haunestein, { skip: 'kb' });
    F.extrude(arch(1.9, 1.4, 0, 2.6, lod ? 4 : 8, true), 0.12, 0.13, laden, EBEN);
    F.box(1.9, 3.1, 0.03, 0.6, 0.85, 0.1, haunerot, { skip: 'k', bottom: true });
    F.extrude(arch(6.9, 1.5, 0, 2.7, lod ? 4 : 8), 0, 0.07, haunestein, { caps: 'f' });
  });
  // Der Turm: gelber Putz, darüber das verschieferte Uhrengeschoss, vier Ecktürmchen und der sehr spitze Helm
  const [tx, tz, th] = [14.8, -9.2, 3.35];
  F.box(tx, 0, tz, 2 * th, 12, 2 * th, hauneputz, { skip: 'tb' });
  for (const [a, c] of [[-1, 1], [1, 1], [1, -1]]) ecksteine(b, tx + a * th, tz + c * th, 0, 11.8, haunestein, a, c);
  F.box(tx, 5.9, tz, 2 * th + 0.24, 0.26, 2 * th + 0.24, haunestein, { bottom: true });
  b.at(tx, 0, tz, 0, () => {
    F.box(0, 11.9, 0, 2 * th + 0.3, 3.1, 2 * th + 0.3, hauneschiefer, { skip: 't', bottom: true });
    F.box(0, 11.72, 0, 2 * th + 0.46, 0.24, 2 * th + 0.46, haunerot, { bottom: true });
    F.box(0, 14.9, 0, 2 * th + 0.7, 0.26, 2 * th + 0.7, haunerot, { bottom: true });
    seiten(b, th, i => {
      bogen(b, 0, 1.6, 1, 3.6, haunestein, { spitz: true, rand: 0.24, licht: true });
      if (i < 2) bogen(b, 0, 7.6, 0.95, 2.1, haunestein, { spitz: true, rand: 0.24, laeden: 5 });
      F.extrude(ngon(lod ? 10 : 16, 0.92, 0, 0, 0, 0, 13.4), 0.15, 0.2, haunerot, { caps: 'f' });
      if (i < 2) golduhr(b, 0, 13.4, 0.86, 0.2);
      else for (let n = 0; n < (lod ? 1 : 6); n++) { const a = n * PI / 3; F.extrude(ngon(8, lod ? 0.6 : 0.24, 0, 0, 0, lod ? 0 : 0.47 * cos(a), 13.4 + (lod ? 0 : 0.47 * sin(a))), 0.21, 0.22, dunkel, EBEN); }
    });
    b.dach(() => loft(F, [[vier(th + 0.55, 0, 0), 15.1], [vier(th + 0.5, 0, 0), 15.3], [vier(2.9, 0, 0), 16.5], [acht(2.15, 0, 0), 17.8], [acht(0.06, 0, 0), 35]], hauneschiefer, { smooth: 2, bottom: true, top: false }));
    for (const [a, c] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) b.at(a * 2.75, 0, c * 2.75, 0, () => {
      F.box(0, 15.1, 0, 1.25, 2.1, 1.25, hauneschiefer, { skip: 'tb' });
      F.box(0, 17.1, 0, 1.45, 0.14, 1.45, haunerot, { bottom: true });
      b.dach(() => F.frust(0, 17.24, 0, 1.45, 1.45, 0.05, 0.05, 6.2, hauneschiefer));
      b.at(0, 0, 0, a > 0 ? PI / 2 : -PI / 2, () => F.box(0, 15.9, 0.6, 0.62, 0.75, 0.08, haunerot, { skip: 'k', bottom: true }));
      b.at(0, 0, 0, c > 0 ? 0 : PI, () => F.box(0, 15.9, 0.6, 0.62, 0.75, 0.08, haunerot, { skip: 'k', bottom: true }));
      F.cyl(0, 22.1, 0, 0.16, 0.05, 1.4, haunekupfer, { seg: 6 });
      F.ball(0, 23.6, 0, 0.16, haunekupfer, { ws: 6, hs: 4 });
    });
    F.cyl(0, 33.2, 0, 0.26, 0.09, 1.7, haunekupfer, { seg: 8 });
    F.ball(0, 35.1, 0, 0.3, haunekupfer, { ws: 8, hs: 6 });
    F.rod([0, 35, 0], [0, 36.9, 0], 0.05, P.gold, { seg: 4 });
    F.quad([-0.55, 36.3, 0], [0.4, 36.3, 0], [0.4, 36.6, 0], [-0.55, 36.75, 0], P.gold, { beide: true });
  });
  // Davor die niedrige Mauer aus rotem Sandstein, in der Mitte offen
  b.organisch(() => F.box(7.6, 0, -4, 24.4, 0.3, 5, P.grass[1], { skip: 'b' }), RINDE);
  b.mauerwerk([haunestein], () => { for (const [a, c] of [[-4.8, 0], [3.8, 21.2]]) F.box((a + c) / 2, 0, -1.6, c - a, 1.1, 0.55, haunestein, { skip: 'b' }); for (const x of [-0.3, 4.1]) F.box(x, 0, -1.6, 0.8, 1.5, 0.75, haunestein, { skip: 'b' }); }, QUADER);
  for (const [x, z, g] of [[-18.9, -3, 1.2], [19.6, -5.4, 1], [6.9, -3.6, 0.7], [-3.2, -3.8, 0.8]]) busch(b, x, g * 0.55, z, g);
}));

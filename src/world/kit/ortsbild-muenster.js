// Münster, der Prinzipalmarkt, wie man ihn vom Michaelisplatz aus sieht: rechts das gotische Rathaus mit seinem Schaugiebel, links das
// Stadtweinhaus. Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md. Maßstab 0,9.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL, bogenlauf, loch, masswerk } from './ortsbild-grossstadt.js';

const WAND = mix(mix(FASSADE.kalk, STEIN.hellsand, 0.42), STEIN.bruch, 0.06); // Baumberger Sandstein
const SEITE = mix(mix(STEIN.hellsand, STEIN.bruch, 0.4), FASSADE.kalk, 0.2); // die Seiten aus Bruchstein
const FARBE = {
  hell: mix(WAND, FASSADE.weiss, 0.3), nische: mix(WAND, STEIN.bruch, 0.32), gewaende: mix(WAND, STEIN.bruch, 0.3), grau: mix(STEIN.bruch, STEIN.schiefer, 0.6), sims: mix(STEIN.bruch, P.ink, 0.3),
  dach: mix(DECKE.dunkelrot, DECKE.braun, 0.35), ziegel: mix(FASSADE.klinker, STEIN.bruch, 0.3), glas: mix(DUNKEL, STEIN.bruch, 0.2), innen: mix(STEIN.bruch, P.ink, 0.35), scheibe: mix(P.petrol, STEIN.kalk, 0.35),
  rahmen: FASSADE.weiss, tief: mix(DUNKEL, STEIN.bruch, 0.12), grund: mix(DECKE.dunkelrot, P.ink, 0.72), silber: mix(FASSADE.weiss, STEIN.granit, 0.2), stab: mix(P.darkMetal, P.ink, 0.3), platte: mix(STEIN.grauwacke, STEIN.bruch, 0.3),
};
const FLACH = { caps: 'f', sides: false };

/** Kleine Figur aus Stein: Gewand, Schultern, Kopf. fluegel: ein Engel. */
export function figur(b, x, y, z, h, farbe, fluegel = false) {
  const { F, lod } = b;
  if (lod) return void F.frust(x, y, z, h * 0.34, h * 0.3, h * 0.2, h * 0.2, h, farbe, { skip: 'b' });
  F.frust(x, y, z, h * 0.32, h * 0.28, h * 0.22, h * 0.2, h * 0.56, farbe, { skip: 'b' });
  F.frust(x, y + h * 0.55, z, h * 0.26, h * 0.2, h * 0.32, h * 0.22, h * 0.26, farbe, { skip: 'b' });
  F.box(x, y + h * 0.8, z, h * 0.17, h * 0.2, h * 0.17, farbe, { skip: 'b' });
  if (fluegel) for (const s of [-1, 1]) F.extrude(outward([[0.06, 0.4], [0.24, 0.3], [0.34, 0.62], [0.32, 1.02], [0.16, 0.8]].map(([px, py]) => [x + s * px * h, y + py * h])), z - h * 0.2, z - h * 0.12, farbe);
}

/** Rundes Wappen im dunklen Feld: Schild aus Streifen von oben nach unten, darüber eine Krone, wenn eine da ist. */
function wappen(b, x, y, r, streifen, krone) {
  const { F, lod } = b;
  const kreis = (rr, n) => circle(rr, n).map(([px, pz]) => [x + px, y + pz]);
  F.extrude(kreis(r, lod ? 8 : 16), 0.02, 0.03, FARBE.grund, FLACH);
  if (!lod) F.extrude(kreis(r * 1.14, 16), 0, 0.07, FARBE.hell, { caps: 'f', holes: [kreis(r, 16)] });
  const [w, h] = [r * 1.05, (r * 1.15) / streifen.length];
  const oben = y + r * (krone ? 0.42 : 0.6);
  for (const [i, farbe] of streifen.entries()) F.box(x, oben - (i + 1) * h, 0.05, w * (i && i === streifen.length - 1 ? 0.8 : 1), h, 0.05, farbe, { skip: 'k', bottom: true });
  if (krone) F.box(x, oben + 0.01, 0.05, w * 0.95, r * 0.3, 0.05, krone, { skip: 'k' });
}

// ---- Das Rathaus ---------------------------------------------------------------------------------------------------------------
const B = 7.45; // halbe Breite
const H1 = 6; // Oberkante der Bogenhalle
const H2 = 11.23; // Hauptgesims, hier beginnt der Giebel
const T = 12; // Tiefe
const HALLE = 3.6; // so weit steht der Vorbau über den fünf Rundpfeilern vor

/** Fiale am Giebel: Schaft bis ys, Helm mit Krabben, darauf eine Figur bis oben. */
function fiale(b, x, z, w, y0, ys, oben, engel) {
  const { F, lod } = b;
  const { grau } = FARBE;
  const kopf = oben - 1.25; // Fuß der Figur
  F.box(x, y0, z, w, ys - y0, w, grau, { skip: 'b' });
  if (lod) F.frust(x, ys, z, w * 1.1, w * 1.1, 0.12, 0.12, kopf - ys, grau, { skip: 'b' });
  else {
    F.box(x, ys - 0.1, z, w * 1.3, 0.16, w * 1.3, grau, { bottom: true });
    F.frust(x, ys + 0.06, z, w * 1.02, w * 1.02, 0.14, 0.14, kopf - ys - 0.06, grau, { skip: 'b' });
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.7) / 3.4;
      const r = w * (1.02 - t * 0.8);
      F.box(x, ys + t * (kopf - ys), z, r + 0.2, 0.09, r + 0.2, grau, { bottom: true });
    }
    F.box(x, kopf - 0.08, z, 0.36, 0.12, 0.36, grau, { bottom: true });
  }
  figur(b, x, kopf, z, 1.25, grau, engel);
}

/** Durchbrochenes Maßwerk zwischen zwei Fialen: drei Bahnen, oben steigt es zur Mitte des Giebels an. s = 1: innen liegt links. */
function gitter(b, x, y, w, aussen, innen, s) {
  const { F, lod } = b;
  const u = (t, h) => [x + s * w * (0.5 - t), y + h]; // t von 0 (außen) bis 1 (innen)
  const kante = t => aussen + (innen - aussen) * Math.sqrt(1 - (1 - t) ** 2);
  const n = lod ? 3 : 6;
  const umriss = [u(0, 0), u(1, 0), ...Array.from({ length: n + 1 }, (_, i) => u(1 - i / n, kante(1 - i / n)))];
  const bahn = (w - 0.24) / 3;
  const holes = [];
  for (let i = 0; i < 3; i++) {
    const t = (0.12 + (i + 0.5) * bahn) / w;
    holes.push(arch(u(t, 0)[0], bahn - 0.1, y + 0.1, aussen * 0.62, lod ? 2 : 4, true));
  }
  if (!lod) for (const [t, h, r] of [[0.33, 0.8, 0.17], [0.66, 0.82, 0.2]]) {
    const [cx] = u(t, 0);
    holes.push(circle(r, 7).map(([px, pz]) => [cx + px, y + aussen * h + pz + 0.06]));
  }
  F.extrude(umriss, -0.12, 0.08, FARBE.grau, { holes });
  if (!lod) for (const t of [0.2, 0.5, 0.8]) F.box(...u(t, kante(t) - 0.03), -0.02, 0.2, 0.17, 0.2, FARBE.grau);
}

/** Der Schaugiebel über dem Hauptgesims: sieben Felder zwischen acht Pfeilern, nach außen in drei Stufen. */
function giebel(b) {
  const { F, lod } = b;
  const { hell, nische, grau, sims, glas, tief } = FARBE;
  const [x1, x2, x3, x4] = [1.05, 3.15, 5.22, 7.35]; // die Pfeiler
  const [s1, s2, s3] = [14.04, 17.3, 20.25]; // die Stufen
  const [zv, zh] = [-0.12, -0.66]; // Vorder- und Rückseite der Wand
  F.extrude([[-B, H2], [B, H2], [B, s1], [x3, s1], [x3, s2], [x2, s2], [x2, s3], [-x2, s3], [-x2, s2], [-x3, s2], [-x3, s1], [-B, s1]], zh, zv, WAND, { g: [0.94, 1.03] });
  // Die beiden Wimperge: offen, man sieht den Himmel durch das Maßwerk
  for (const s of [-1, 1]) {
    const m = s * 2.1;
    const [oy, oh, ow] = [20.45, 2.8, 1.24];
    F.extrude([[m - 1.05, s3], [m + 1.05, s3], [m + 1.05, 23.3], [m, 24.9], [m - 1.05, 23.3]], zh, zv, WAND, { holes: [arch(m, ow, oy, oh, lod ? 4 : 8, true)] });
    const stab = (x, y, w, h) => F.box(x, y, -0.4, w, h, 0.12, grau, { bottom: true });
    for (const d of lod ? [0] : [-0.31, 0, 0.31]) stab(m + d, oy, 0.07, d ? 1.55 : 1.7);
    stab(m, oy + 0.72, ow, 0.1);
    if (!lod) {
      const ring = (x, y, r) => F.extrude(circle(r, 10).map(([px, pz]) => [x + px, y + pz]), -0.46, -0.34, grau, { holes: [circle(r * 0.66, 10).map(([px, pz]) => [x + px, y + pz])] });
      ring(m, oy + 2.06, 0.34);
      for (const d of [-0.31, 0.31]) ring(m + d, oy + 1.62, 0.24);
    }
    // schräge Kanten mit Kreuzblume
    for (const q of [-1, 1]) F.quad(...(q > 0 ? [[m, 24.72, 0.06], [m + 1.05, 23.12, 0.06], [m + 1.05, 23.36, 0.06], [m, 24.96, 0.06]] : [[m - 1.05, 23.12, 0.06], [m, 24.72, 0.06], [m, 24.96, 0.06], [m - 1.05, 23.36, 0.06]]), grau);
    F.box(m, 24.75, -0.3, 0.26, 1.15, 0.26, grau, { bottom: true });
    F.box(m, 25.7, -0.3, 0.46, 0.3, 0.46, grau, { bottom: true });
    // kleine Brüstung dahinter
    F.extrude([[m - 1.05, 23.9], [m + 1.05, 23.9], [m + 1.05, 25.15], [m - 1.05, 25.15]], -0.62, -0.5, grau, { holes: [-0.72, -0.26, 0.26, 0.72].slice(lod ? 1 : 0, lod ? 3 : 4).map(d => arch(m + d, 0.34, 24.05, 0.85, lod ? 2 : 4, true)) });
  }
  // Das mittlere Feld mit dem Schrein
  F.box(0, s3, (zv + zh) / 2, 2.1, 25.95 - s3, zv - zh, WAND, { skip: 'b' });
  b.at(0, 0, zv, 0, () => {
    F.extrude(bogenlauf(0, 2.02, 3, 1.62, 2.72, lod ? 4 : 8).map(([x, y]) => [x, y + 20.15]), 0, 0.12, hell, { caps: 'f' });
    F.box(0, 20.35, 0.2, 0.34, 0.5, 0.4, hell, { skip: 'k', bottom: true });
    figur(b, 0, 20.85, 0.26, 1.62, grau);
    if (!lod) {
      F.box(0, 22.42, 0.26, 0.3, 0.13, 0.3, P.gold);
      F.box(0.33, 21.75, 0.36, 0.16, 0.16, 0.16, P.gold, { bottom: true });
      F.rod([-0.3, 21.5, 0.38], [-0.36, 22.3, 0.38], 0.035, P.gold, { seg: 4, caps: true });
    }
    F.box(0, 23.3, 0.1, 2.1, 0.5, 0.2, grau, { skip: 'k', bottom: true });
    F.rect(0, 23.85, 0.02, 1.62, 1.5, tief);
    if (!lod) for (let i = 0; i < 6; i++) F.rect(-0.75 + i * 0.3, 23.44, 0.205, 0.17, 0.2, tief);
    // Maria und Christus, darüber der Baldachin mit seinen kleinen Giebeln
    for (const s of [-1, 1]) {
      F.box(s * 0.36, 23.8, 0.14, 0.46, 0.55, 0.26, hell, { skip: 'k' });
      F.frust(s * 0.36, 24.33, 0.12, 0.42, 0.22, 0.34, 0.2, 0.46, hell, { skip: 'k' });
      F.box(s * 0.36, 24.78, 0.12, 0.2, 0.26, 0.2, hell, { skip: 'k' });
    }
    if (!lod) F.box(0.62, 24.5, 0.3, 0.13, 0.13, 0.1, P.gold, { bottom: true });
    F.box(0, 25.32, 0.16, 1.9, 0.62, 0.32, grau, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 4; i++) F.extrude([[-0.9 + i * 0.45, 25.32], [-0.45 + i * 0.45, 25.32], [-0.675 + i * 0.45, 25.86]], 0.32, 0.38, hell, { caps: 'f' });
  });
  // Pfeiler und Fialen
  for (const s of [-1, 1]) {
    for (const [x, w, y, ys, oben] of [[x1, 0.4, H2, 25.9, 28.6], [x2, 0.46, H2, 25.5, 28.6], [x3, 0.46, H2, 19.6, 22.75], [x4, 0.46, H2, 16.2, 19.15]]) {
      fiale(b, s * x, -0.3, w, y, ys, oben, x < 4);
    }
    // Stufen mit ihren Gesimsen und dem Maßwerk, das über ihnen steht
    for (const [x, y] of [[(x3 + x4) / 2, s1], [(x2 + x3) / 2, s2], [(x1 + x2) / 2, s3]]) F.box(s * x, y - 0.12, -0.35, 1.9, 0.24, 0.9, sims, { bottom: true });
    gitter(b, s * (x3 + x4) / 2, s1 + 0.1, 1.72, 1.85, 2.5, s);
    gitter(b, s * (x2 + x3) / 2, s2 + 0.1, 1.66, 1.85, 2.55, s);
  }
  // Wasserspeier und die Stangen, die den Giebel nach hinten halten
  if (!lod) for (const s of [-1, 1]) {
    F.rod([s * x2, 23.1, -0.1], [s * (x2 + 0.95), 23.35, 0.1], 0.13, grau, { seg: 5, caps: true });
    F.rod([s * x1, 23.15, 0], [s * (x1 - 0.1), 23.3, 0.85], 0.12, grau, { seg: 5, caps: true });
    F.rod([s * x4, 16, -0.4], [s * 6.4, 12.4, -4.4], 0.04, FARBE.stab, { seg: 4 });
    F.rod([s * x3, 19.2, -0.4], [s * 4.4, 14.7, -5.2], 0.04, FARBE.stab, { seg: 4 });
    F.rod([s * x2, 24.6, -0.4], [s * 2.2, 17.1, -7], 0.04, FARBE.stab, { seg: 4 });
  }
  // Fenster, Blenden und Wappen in den Feldern
  b.at(0, 0, zv, 0, () => {
    const blende = (x, y, w, h) => loch(b, x, y, w, h, true, nische);
    const fenster = (x, y, w, h) => masswerk(b, x, y, w, h, 2, FARBE.gewaende, 0.12, glas);
    for (const s of [-1, 1]) {
      blende(s * 6.28, 11.45, 1.3, 2.05);
      blende(s * 4.18, 13.4, 1.26, 3.4);
      fenster(s * 4.18, 11.42, 1.02, 1.55);
      fenster(s * 2.1, 11.42, 1.02, 1.6);
      fenster(s * 2.1, 13.66, 1.02, 1.85);
      wappen(b, s * 2.1, 17, 0.46, [P.gold, P.red, FARBE.silber]);
      blende(s * 2.1, 17.9, 1.2, 1.7);
    }
    for (const [y, h] of [[11.45, 1.3], [13.65, 1.65], [16.4, 1.5]]) blende(0, y, 0.98, h);
    wappen(b, 0, 19.55, 0.5, [P.gold, P.gold], P.gold);
    if (!lod) F.box(0, 19.24, 0.09, 0.26, 0.4, 0.03, P.ink, { skip: 'k', bottom: true });
  });
}

/** Unterbau: Bogenhalle auf fünf Rundpfeilern, darüber der Saal mit den vier großen Fenstern. */
function rathaus(b) {
  const { F, lod } = b;
  const { hell, nische, grau, sims, glas, innen, tief, dach, ziegel } = FARBE;
  const n = lod ? 4 : 8;
  const [k0, k1] = [1.55, 2.02]; // Kapitelle
  const feld = 3.53;
  const pfeiler = [-2, -1, 0, 1, 2].map(i => i * feld);
  const boden = 0.14;
  F.box(0, 0, -HALLE / 2 + 0.25, 2 * B + 0.5, boden, HALLE + 0.5, FARBE.platte);

  // Vorn: Wand mit vier Spitzbögen über den Kapitellen
  const loecher = (von, bis, breit, w, hoch) => {
    const pts = [[von, H1], [von, k1]];
    for (const m of breit) {
      const [l, r, ...bogen] = arch(m, w, k1, hoch, n, true);
      pts.push(l, ...bogen.reverse(), r);
    }
    return [...pts, [bis, k1], [bis, H1]];
  };
  const dick = 0.86;
  F.extrude(loecher(-B, B, [-1.5, -0.5, 0.5, 1.5].map(i => i * feld), feld - dick, 2.46), -dick, 0, WAND, { g: [0.94, 1.02] });
  // Seiten der Halle mit je einem Bogen
  for (const s of [-1, 1]) b.at(s * B, 0, -HALLE / 2, s * Math.PI / 2, () => {
    F.extrude(loecher(-HALLE / 2 + dick - 0.02, HALLE / 2 + 0.02, [0], HALLE - 2 * dick, 2.46).map(([x, y]) => [-s * x, y]), -dick, 0, WAND);
  });
  for (const x of pfeiler) {
    const z = -dick / 2;
    F.cyl(x, boden, z, 0.42, 0.4, k0 - boden, hell, { seg: lod ? 6 : 12, top: false });
    if (!lod) F.cyl(x, boden, z, 0.52, 0.5, 0.42, hell, { seg: 12 });
    F.frust(x, k0, z, 0.8, 0.8, 1.06, 1.06, k1 - k0, hell, { bottom: true });
  }
  // Decke und Rückwand der Halle: zwei Türen in der Mitte, zwei Fenster außen
  F.box(0, 4.7, -HALLE / 2 - 0.2, 2 * B - 0.1, 0.2, HALLE - 0.6, innen, { bottom: true });
  F.box(0, 0, -(HALLE + T) / 2, 2 * B, H1, T - HALLE, SEITE, { skip: 'tb' });
  b.at(0, 0, -HALLE + 0.02, 0, () => {
    F.rect(0, boden, 0, 2 * B - 0.02, 4.6, innen);
    for (const [x, w, y, h] of [[-0.5, 1.5, 0.75, 2.35], [0.5, 1.5, 0.75, 2.35], [-1.5, 0.95, 1.2, 1.9], [1.5, 0.95, 1.2, 1.9]]) {
      F.extrude(arch(x * feld, w + 0.5, y, h + 0.3, n, true), 0, 0.05, hell, { caps: 'f', sides: !lod });
      F.extrude(arch(x * feld, w, y, h, n, true), 0.055, 0.06, tief, FLACH);
    }
    if (!lod) for (let i = 0; i < 3; i++) F.box(0, boden, 0.3 + (2 - i) * 0.28, 5.9, (i + 1) * 0.2, 0.3, hell, { skip: 'kb' });
  });

  // Der Saal
  // (hinter dem Giebel beginnt das Dach 42 cm unter dem Hauptgesims: Höher stand die Wand als Steinstreifen auf den Ziegeln)
  F.box(0, H1, -T / 2, 2 * B, H2 - 0.42 - H1, T, SEITE, { skip: 'tbf' });
  F.box(0, H2 - 0.42, -0.33, 2 * B, 0.42, 0.66, SEITE, { skip: 'tbf' });
  F.rect(0, H1, 0, 2 * B, H2 - H1, WAND);
  F.box(0, H1 - 0.14, -HALLE / 2 + 0.1, 2 * B + 0.5, 0.3, HALLE + 0.3, grau, { bottom: true });
  if (!lod) for (let i = 0; i < 30; i++) F.box(-B + 0.25 + (i * (2 * B - 0.5)) / 29, H1 - 0.06, 0.26, 0.3, 0.17, 0.1, hell, { skip: 'k', bottom: true });
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const x = i * feld;
    masswerk(b, x, 6.5, 1.86, 3.55, 3, FARBE.gewaende, 0.18, glas);
    F.extrude(bogenlauf(x, 2.72, 2.95, 2.3, 2.6, n).map(([px, y]) => [px, y + 7.62]), 0, 0.16, hell, { caps: 'f' });
    if (lod) continue;
    F.box(x, 10.4, 0.08, 0.3, 0.4, 0.2, hell, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      F.box(x + s * 1.26, 7.4, 0.1, 0.3, 0.24, 0.2, hell, { skip: 'k', bottom: true });
      for (const [dx, y] of [[1.32, 8.5], [1.18, 9.1], [0.88, 9.7], [0.5, 10.15]]) F.box(x + s * dx, y, 0.1, 0.17, 0.15, 0.24, hell, { skip: 'k', bottom: true });
      F.rect(x + s * 0.31, 9.2, 0.05, 0.05, 0.5, hell);
    }
  }
  if (!lod) for (const x of pfeiler) for (const d of Math.abs(x) > 7 ? [0] : [-0.17, 0.17]) F.box(x - Math.sign(x) * (Math.abs(x) > 7 ? 0.05 : 0) + d, H1 + 0.16, 0.04, 0.1, H2 - H1 - 0.3, 0.08, hell, { skip: 'kb' });
  F.box(0, H2 - 0.14, -0.3, 2 * B + 0.32, 0.26, 0.95, sims, { bottom: true });

  // Seiten: vorn glatte Quader mit einer Doppelblende, dahinter Bruchstein mit einem Spitzbogenfenster
  for (const s of [-1, 1]) b.at(s * B, 0, -T / 2, s * Math.PI / 2, () => {
    const an = z => -s * (z + T / 2); // z der Welt als x an dieser Wand
    F.rect(an(-HALLE / 2 - 0.3), H1 + 0.15, 0.012, HALLE + 0.6, H2 - H1 - 0.6, WAND);
    b.at(0, 0, 0.014, 0, () => {
      for (const d of [-0.5, 0.5]) loch(b, an(-2.3) + d, 8.6, 0.84, 1.75, true, nische);
      masswerk(b, an(-6), 7, 1.35, 2.75, 2, FARBE.gewaende, 0.2, glas);
      if (s < 0) for (const d of [-0.62, 0, 0.62]) loch(b, an(-5.6) + d, 1.4, 0.4, 2.5, true, tief);
    });
  });
  F.box(0, H2 - 0.8, -T / 2 - 0.5, 2 * B + 0.36, 0.2, T - 1.2, sims, { bottom: true });

  // Rotes Satteldach hinter dem Giebel, hinten eine Wand aus Backstein
  const first = 18.4;
  const zr = -T;
  F.extrude([[-B, H2 - 0.42], [B, H2 - 0.42], [0, first - 0.1]], zr, zr + 0.3, ziegel);
  b.gable(0, H2 - 0.42, (zr - 0.5) / 2, 2 * B, T - 0.75, first - H2 + 0.42, dach, { axis: 'z', og: 0.06, oe: 0.4 });
  b.at(0, 0, zr, Math.PI, () => { for (const [x, y] of [[-3.6, 12], [-1.2, 12], [1.2, 12], [3.6, 12], [-1.2, 14.4], [1.2, 14.4]]) loch(b, x, y, 0.7, 1.2, false, tief); });
  giebel(b);
}

// ---- Das Stadtweinhaus ---------------------------------------------------------------------------------------------------------
/** Obelisk mit Kugel und Flamme, in Münster golden. */
export function obelisk(b, x, y, z, h, farbe = FARBE.grau, kugel = P.gold) {
  const { F, lod } = b;
  F.frust(x, y, z, 0.4, 0.4, 0.13, 0.13, h, farbe, { skip: 'b' });
  if (!lod) for (const t of [0.2, 0.45, 0.7]) F.box(x, y + h * t, z, 0.4 - t * 0.26, 0.06, 0.4 - t * 0.26, farbe, { bottom: true });
  F.box(x, y + h, z, 0.17, 0.17, 0.17, kugel, { bottom: true });
  if (!lod) F.frust(x, y + h + 0.17, z, 0.13, 0.05, 0.05, 0.05, 0.26, kugel, { skip: 'b' });
}

/** Volute am Giebel: Schnecke außen, Schwung nach oben zur Wand. x an der Wand, s zeigt nach außen. */
export function volute(b, x, y, w, h, s, farbe = FARBE.grau, feld = WAND) {
  const { F, lod } = b;
  const r = Math.min(w * 0.3, h * 0.34);
  const cx = w - r;
  const m = lod ? 3 : 7;
  const rund = Array.from({ length: m + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / m) * Math.PI * 1.25; return [cx + r * Math.cos(a), r + r * Math.sin(a)]; });
  const bogen = lod ? [[w * 0.3, h * 0.5]] : [[cx - r * 0.95, r * 1.25], [w * 0.36, h * 0.42], [w * 0.2, h * 0.62], [w * 0.2, h * 0.78]];
  const pts = [[0, 0], ...rund, ...bogen, [w * 0.3, h * 0.9], [w * 0.16, h], [0, h]].map(([px, py]) => [x + s * px, y + py]);
  F.extrude(pts, -0.4, -0.12, farbe);
  if (!lod) {
    const kreis = rr => circle(rr, 8).map(([px, pz]) => [x + s * cx + px, y + r + pz]);
    F.extrude(kreis(r * 0.68), -0.12, -0.06, feld, { caps: 'f', holes: [kreis(r * 0.34)] });
  }
}

/** Fenster mit weißem Rahmen und Bleiglas. fluegel: so viele Flügel nebeneinander. */
function fensterWeiss(b, x, y, w, h, quer) {
  const { F, lod } = b;
  F.rect(x, y, 0.02, w, h, FARBE.rahmen);
  const t = (w - 0.24) / 2;
  const hoehen = quer ? [[y + 0.07, h * 0.56], [y + h * 0.66, h * 0.29]] : [[y + 0.07, h - 0.14]];
  if (lod) return void F.rect(x, y + 0.08, 0.03, w - 0.16, h - 0.16, FARBE.scheibe);
  for (const s of [-1, 1]) for (const [v, hh] of hoehen) F.rect(x + s * (t / 2 + 0.05), v, 0.03, t, hh, FARBE.scheibe);
  F.box(x, y - 0.1, 0.05, w + 0.16, 0.1, 0.12, FARBE.hell, { skip: 'k', bottom: true });
}

function weinhaus(b) {
  const { F, lod } = b;
  const { hell, grau, sims, tief, dach } = FARBE;
  const R = 5.15; // halbe Breite
  const [y1, y2, y3, y4, y5, y6] = [4.27, 7.48, 10.38, 12.67, 14.6, 16.6];
  const n = lod ? 5 : 10;
  const tiefe = 8;
  const boden = 0.14;
  F.box(0, 0, -0.5, 2 * R - 0.1, boden, 4.6, FARBE.platte);

  // Unten vier Bögen: außen zwei breite in der Wand, innen zwei am Vorbau unter dem Balkon
  const vor = 1.5; // so weit steht der Vorbau vor
  const [pl, pr] = [-2.75, 1.75]; // Vorbau von links nach rechts, er sitzt etwas links der Mitte
  const pts = [[-R, y1], [-R, boden]];
  for (const [m, w] of [[-3.55, 1.5], [3.4, 2]]) { const [l, r, ...bogen] = arch(m, w, boden, 3.25, n); pts.push(l, ...bogen.reverse(), r); }
  F.extrude([...pts, [R, boden], [R, y1]], -0.7, 0, WAND, { g: [0.94, 1.02] });
  F.rect(0, boden, -2.6, 2 * R - 0.1, 4, tief);
  F.box(0, y1 - 0.4, -1.65, 2 * R - 0.04, 0.2, 1.9, tief, { bottom: true });
  for (const s of [-1, 1]) F.box(s * (R - 0.1), 0, -tiefe / 2 - 0.3, 0.2, y1, tiefe - 0.8, SEITE, { skip: 'tb' });
  b.at((pl + pr) / 2, 0, vor, 0, () => {
    const w = pr - pl;
    const feld = (w - 0.55) / 2;
    const [k0, k1] = [2.1, 2.45];
    const u = [[-w / 2, y1], [-w / 2, k1]];
    for (const s of [-1, 1]) { const [l, r, ...bogen] = arch((s * feld) / 2, feld - 0.5, k1, 0.85, n); u.push(l, ...bogen.reverse(), r); }
    F.extrude([...u, [w / 2, k1], [w / 2, y1]], -0.55, 0, WAND);
    F.rect(0, boden, 0.012 - vor, w - 0.1, y1 - boden, tief);
    for (const s of [-1, 1]) b.at((s * w) / 2, 0, -vor / 2 - 0.27, (s * Math.PI) / 2, () => {
      const [l, r, ...bogen] = arch(0, vor - 0.75, k1, 0.55, n);
      F.extrude([[-vor / 2 + 0.27, y1], [-vor / 2 + 0.27, k1], l, ...bogen.reverse(), r, [vor / 2 - 0.27, k1], [vor / 2 - 0.27, y1]], -0.5, 0, WAND);
    });
    for (const x of [-feld, 0, feld]) {
      F.box(x, boden, -0.28, 0.56, 0.75, 0.56, hell, { skip: 'b' });
      F.cyl(x, boden + 0.75, -0.28, 0.24, 0.21, k0 - boden - 0.75, hell, { seg: lod ? 6 : 10, top: false });
      F.frust(x, k0, -0.28, 0.44, 0.44, 0.6, 0.6, k1 - k0, hell, { bottom: true });
      if (!lod && x) F.box(x / 2, 3.2, 0.06, 0.24, 0.34, 0.14, hell, { skip: 'k', bottom: true });
    }
    // Balkon mit Balustern und fünf kleinen Figuren
    F.box(0, y1 - 0.1, -vor / 2 + 0.1, w + 0.34, 0.26, vor + 0.16, grau, { bottom: true });
    if (!lod) for (let i = 0; i < 5; i++) F.box((i - 2) * (w / 4.2), y1 - 0.4, 0.1, 0.32, 0.3, 0.2, grau, { skip: 'k', bottom: true });
    const [g0, g1] = [y1 + 0.16, y1 + 1.12];
    const gelaender = (x0, x1, z) => {
      const l = x1 - x0;
      F.box((x0 + x1) / 2, g1 - 0.14, z, l, 0.14, 0.24, grau, { bottom: true });
      if (lod) return void F.box((x0 + x1) / 2, g0, z, l, g1 - g0 - 0.14, 0.12, grau);
      const m = Math.round(l / 0.26);
      for (let i = 0; i < m; i++) F.frust(x0 + ((i + 0.5) * l) / m, g0, z, 0.15, 0.13, 0.09, 0.09, g1 - g0 - 0.14, grau, { skip: 'b' });
    };
    gelaender(-w / 2, w / 2, 0.06);
    if (!lod) for (let i = 0; i < 5; i++) {
      F.box((i - 2) * (w / 4.2), g0, 0.06, 0.32, g1 - g0 + 0.02, 0.26, grau, { skip: 'b' });
      figur(b, (i - 2) * (w / 4.2), g0 + 0.06, 0.22, 0.7, hell);
    }
    for (const s of [-1, 1]) b.at((s * w) / 2, 0, -vor / 2, (s * Math.PI) / 2, () => gelaender(-vor / 2 + 0.02, vor / 2 - 0.1, 0.06));
  });
  F.box(0, y1 - 0.02, -0.35, 2 * R + 0.3, 0.2, 0.96, sims, { bottom: true });
  if (!lod) for (const [m, w] of [[-3.55, 1.5], [3.4, 2]]) {
    const [a, i] = [arch(m, w + 0.44, boden, 3.47, n), arch(m, w, boden, 3.25, n)];
    F.extrude([...a.slice(1), a[0], i[0], ...i.slice(1).reverse()].filter(([, y]) => y > 0), 0, 0.07, hell, { caps: 'f' });
    F.box(m, 3.3, 0.08, 0.28, 0.4, 0.16, hell, { skip: 'k', bottom: true });
  }

  // Erster Stock und die vier Stufen des Giebels
  F.box(0, y1, -tiefe / 2, 2 * R, y2 + 0.4 - y1, tiefe, SEITE, { skip: 'tbf' });
  F.rect(0, y1, 0, 2 * R, y2 + 0.86 - y1, WAND);
  const gesims = (y, halb, h = 0.2) => F.box(0, y - h / 2, -0.24, 2 * halb, h, 0.86, sims, { bottom: true });
  const wand = (y0, y, halb) => F.box(0, y0, -0.27, 2 * halb, y - y0, 0.54, WAND, { skip: 'b' });
  wand(y2 + 0.4, y3, 4.1);
  wand(y3, y4, 2.88);
  wand(y4, y5, 1.86);
  wand(y5, y6, 0.8);
  gesims(y2, R + 0.18, 0.24);
  if (!lod) F.box(0, y2 + 0.8, -0.24, 2 * R + 0.12, 0.12, 0.7, sims, { bottom: true });
  F.box(0, y2 + 0.1, -0.27, 2 * R - 0.02, 0.76, 0.5, WAND, { skip: 'bf' });
  gesims(y3, 4.6);
  gesims(y4, 3.28);
  gesims(y5, 2.02);
  gesims(y6, 1);
  b.at(0, 0, 0.004, 0, () => {
    for (const x of [-4.05, -2.68, -1.03, 0.84, 2.48, 3.88]) fensterWeiss(b, x, 4.92, 0.84, 1.88, true);
    for (const x of [-2.93, -1.73, -0.06, 1.59, 2.82]) fensterWeiss(b, x, 8.45, 0.8, 1.42, false);
    for (const x of [-1.84, -0.64, 0.56, 1.78]) fensterWeiss(b, x, 11.05, 0.84, 1, false);
    for (const x of [-0.64, 0.56]) fensterWeiss(b, x, 13.18, 0.84, 0.8, false);
    if (!lod) F.extrude(circle(0.12, 8).map(([px, pz]) => [px, 15.7 + pz]), 0, 0.01, tief, FLACH);
    // Das große Stadtwappen über dem Balkon
    F.box(-0.1, 7.66, 0.12, 1.2, 1.1, 0.24, grau, { skip: 'k', bottom: true });
    F.box(-0.1, 8.76, 0.1, 0.7, 0.32, 0.2, grau, { skip: 'k' });
    for (const [i, farbe] of [P.gold, P.red, FARBE.silber].entries()) F.box(-0.1, 8.34 - i * 0.2, 0.26, 0.5, 0.2, 0.06, farbe, { skip: 'k', bottom: true });
  });
  // Voluten, Obelisken und die goldenen Kugeln
  for (const s of [-1, 1]) {
    volute(b, s * 4.08, y2 + 0.86, 1.2, 1.15, s);
    F.box(s * 4.9, y2 + 1.55, -0.26, 0.26, 0.24, 0.26, grau);
    F.box(s * 4.9, y2 + 1.8, -0.26, 0.17, 0.24, 0.17, P.gold);
    volute(b, s * 2.86, y3 + 0.1, 1.55, 1.5, s);
    obelisk(b, s * 4.05, y3 + 0.5, -0.26, 2.2);
    volute(b, s * 1.84, y4 + 0.1, 1.3, 1.3, s);
    obelisk(b, s * 2.72, y4 + 0.5, -0.26, 2.3);
    volute(b, s * 0.78, y5 + 0.1, 1.1, 1.5, s);
    F.box(s * 1.28, y5 + 0.9, -0.26, 0.84, 0.3, 0.5, grau, { bottom: true });
    obelisk(b, s * 1.28, y5 + 1.2, -0.26, 2.05);
    volute(b, s * 0.28, y6 + 0.1, 0.5, 0.72, s);
  }
  F.box(0, y6 + 0.1, -0.26, 0.56, 0.9, 0.36, grau, { skip: 'b' });
  F.box(0, y6 + 1, -0.26, 0.96, 0.26, 0.5, grau, { bottom: true });
  F.frust(0, y6 + 1.26, -0.26, 0.6, 0.4, 0.4, 0.4, 0.3, grau, { skip: 'b' });
  obelisk(b, 0, y6 + 1.5, -0.26, 2);

  // Dach und Rückseite
  const first = 14.3;
  F.extrude([[-R, y2 + 0.4], [R, y2 + 0.4], [0, first - 0.1]], -tiefe, -tiefe + 0.3, FARBE.ziegel);
  b.gable(0, y2 + 0.4, -tiefe / 2 - 0.22, 2 * R, tiefe - 0.6, first - y2 - 0.4, dach, { axis: 'z', og: 0.06, oe: 0.3 });
}

// Der Prinzipalmarkt: Rathaus und Stadtweinhaus stehen nebeneinander, dazwischen führt ein Durchgang unter einem Haus aus Backstein hindurch.
const [BREIT, XR, XW, ZW] = [28.6, 6.55, -8.85, -3.9]; // ganze Breite, Mitte des Rathauses, Mitte und Front des Weinhauses
export const prinzipalmarktMuenster = quader(bruchstein(bauwerk(BREIT, 12.6, 28.6, b => {
  const { F, lod } = b;
  // Pflaster vom Platz bis unter die Bögen des Weinhauses
  F.box((XW - 5.5 + XR - B) / 2, 0, -2.6, XR - B - XW + 5.5, 0.1, 6.2, FARBE.platte);
  b.at(XR, 0, -0.35, 0, () => rathaus(b));
  b.at(XW, 0, ZW, 0, () => weinhaus(b));
  const [l, r] = [XW + 5.15, XR - B];
  const [m, w] = [(l + r) / 2, r - l];
  F.box(m, 0, -9.6, w, 6.7, 3, FARBE.ziegel, { skip: 'b' });
  F.box(m, 6.7, -9.6, w - 0.04, 0.2, 3.1, FARBE.sims, { bottom: true });
  b.at(m, 0, -8.1, 0, () => {
    loch(b, 0, 0, 1.5, 3.2, false, FARBE.tief);
    if (!lod) for (const x of [-0.55, 0, 0.55]) fensterWeiss(b, x, 4.35, 0.5, 1.2, false);
  });
}), SEITE), WAND, FARBE.hell);

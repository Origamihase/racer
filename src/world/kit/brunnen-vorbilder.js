// Miniaturen nach den Vorbildern in plan/BRUNNEN.md. Die Art reserviert weiterhin die Grundfläche für
// Straße, Garten und Kameras. Ein eigener Aufbau ersetzt die ganze Art, einschließlich ihrer Wasserstrahlen.
import { CITY, PAL, mix, rng } from './citycore.js';
import { FOUNTAIN_R } from './ortsprofil.js';
import { blossom } from './parts.js';
import { placeFigure } from './brunnenfiguren.js';
import { PATINA } from './brunnen-familie2.js';
import { TAU, SAND, STONE, IRON, JET, SURF, basin, bowl, paving, fountainJet, figureAt, spout, mask, statueRecol } from './brunnen-formen.js';

function kreis(n, r, fn, phase = 0) {
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n + phase;
    fn(Math.sin(a) * r, Math.cos(a) * r, a, i);
  }
}

// Wasserfläche und Rand teilen sich die Kontur. Nach vorn zeigt bei Vielecken eine Seite.
function becken(b, r, wy, n = 0, sz = 1, z = 0) {
  const seg = n || (b.lod ? 20 : 48);
  const a0 = n ? Math.PI / n : 0;
  const rw = basin(b, 0, 0.09, z, r, wy + 0.02, { n, sz, t: 0.21, depth: Math.min(wy - 0.04, 0.39), seg });
  b.W.pool(0, wy, z, rw, SURF, { sz, seg, a0, hit: r * 0.61, rings: 0.85 });
}

function bogen(b, p, v, wy, r = 0.035) {
  const hit = b.W.jet(p, v, wy, r, JET, { n: b.lod ? 5 : 12, seg: b.lod ? 3 : 6, ph: p[0] * 2 + p[2] });
  if (!b.lod) b.W.splash(hit[0], wy + 0.012, hit[2], 0.03, 0.24, SURF, { T: 1.1, ph: p[0] });
}

function duese(b, x, z, wy, h, rnd, dicke = 0.05) {
  b.F.cyl(x, wy - 0.07, z, dicke * 1.6, dicke, 0.27, PAL.steel, { seg: 10 });
  fountainJet(b, x, wy + 0.2, z, h, wy, rnd, { r: dicke, drops: b.lod ? 4 : Math.min(42, Math.round(7 + h * 2)), spread: Math.min(0.82, h * 0.09) });
}

function figur(b, id, x, y, z, a, h, mat = 'dunkel') {
  const recol = b.recol;
  b.recol = statueRecol(mat, STONE, PAL.red);
  placeFigure(b, id, x, y, z, a, h);
  b.recol = recol;
}

function sockel(b, x, z, h, r, seg = 16) {
  b.F.lathe(x, 0, z, [[r, 0.1], [r, h * 0.38], [r * 0.82, h * 0.46], [r * 0.66, h - 0.17], [r, h - 0.09], [r, h]], STONE, { seg, facet: seg <= 8, ks: [0.72, 0.83, 0.95, 1, 0.9, 1.05] });
}

function langendiebach(b) {
  const { F } = b;
  const wy = 0.49;
  F.lathe(0, 0, 0, [[1.03, 0.08], [1.01, 1.04], [1.07, 1.08], [1.07, 1.16], [0.76, 1.16], [0.76, 0.28]], SAND, { seg: 32, ks: [0.76, 0.94, 1, 1.08, 0.85, 0.49] });
  b.W.pool(0, wy, 0, 0.76, SURF, { seg: 32 });
  for (const k of [-1, 1]) {
    F.rbox(k * 0.87, 1.15, 0, 0.32, 1.47, 0.38, 0.03, SAND);
    F.ball(k * 0.8, 3.04, 0, 0.16, SAND, { sy: 1.3 });
    // Seitliche Voluten des Giebels
    b.xf([k * 0.49, 3.08, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.18, 0.095, SAND));
    F.rod([k * 0.48, 3.21, 0], [0, 3.45, 0], 0.11, SAND);
  }
  F.rbox(0, 2.58, 0, 2.09, 0.29, 0.41, 0.03, SAND);
  F.rbox(0, 2.87, 0, 2.24, 0.11, 0.52, 0.04, STONE);
  F.ball(0, 3.32, 0, 0.26, SAND, { sy: 1.48, sz: 0.73 });
  F.rod([-0.85, 2, 0], [0.85, 2, 0], 0.035, IRON);
  F.cyl(0, 1.07, 0, 0.018, 0.018, 0.93, CITY.woodDark);
  F.rod([-0.16, 1.07, 0], [0.16, 1.07, 0], 0.013, IRON);
  F.lathe(0, 0.76, 0, [[0.15, 0], [0.19, 0.32], [0.16, 0.32], [0.12, 0.03]], CITY.wood, { seg: 12 });
  return [wy, 3.72];
}

function vilbel(b) {
  const { F } = b;
  const wy = 0.86;
  becken(b, 1.85, wy);
  sockel(b, 0, 0, 1.28, 0.49);
  figureAt(b, 0, 1.28, 0, 0, 1.64);
  kreis(6, 1.72, (x, z, a) => {
    F.lathe(x, 0.94, z, [[0.21, 0], [0.21, 0.13], [0.135, 0.19], [0.13, 2.44], [0.21, 2.51], [0.21, 2.62]], STONE, { seg: 12, facet: true });
    if (!b.lod) kreis(8, 0.145, (dx, dz, t, i) => blossom(b, x + dx * 1.4, 1.07 + 0.05 * (i % 3), z + dz * 1.4, 0.13, i % 2 ? PAL.red : CITY.leaf));
    spout(b, a, 0.37, 1.07, wy, { len: 0.22, v: 0.95, r: 0.025 });
  }, Math.PI / 6);
  F.lathe(0, 3.54, 0, [[1.93, 0], [2.05, 0.1], [2.05, 0.3], [2.16, 0.36], [1.7, 0.54], [1, 0.69], [0.25, 0.79]], [STONE, STONE, STONE, PATINA, PATINA, PATINA], { seg: 32, bottom: true });
  return [wy, 4.33];
}

// Die beiden Seezeichen, der ovale Teich in Halle und der Große Garten haben jeweils genau einen Strahl.
function hochstrahl(b, pass, rnd) {
  const ort = pass.ort;
  const h = { Genf: 24, Hamburg: 11, 'Halle an der Saale': 14, Hannover: 13 }[ort];
  const wy = ort === 'Hannover' ? 0.49 : 0.29;
  becken(b, 3.43, wy, 0, ort === 'Halle an der Saale' ? 0.68 : 1);
  if (ort === 'Genf') {
    // Der schmale Steg zur Düse
    b.F.box(-1.68, wy + 0.015, 0, 3.06, 0.085, 0.4, STONE);
    for (const z of [-0.18, 0.18]) {
      for (let i = 0; i <= 6; i++) b.F.cyl(-3.15 + i * 0.49, wy + 0.1, z, 0.019, 0.019, 0.31, IRON);
      b.F.rod([-3.15, wy + 0.4, z], [-0.21, wy + 0.4, z], 0.02, IRON);
    }
  } else if (ort === 'Hamburg') {
    b.F.torus(0, wy, 0, 0.48, 0.09, IRON);
    kreis(6, 0.48, (x, z) => b.F.ball(x, wy + 0.07, z, 0.08, PAL.red));
  }
  duese(b, 0, 0, wy, h, rnd, 0.14);
  return [wy, wy + h + 0.19];
}

function wasserspiel(b, pass, rnd) {
  const typ = pass.extra;
  const wy = 0.46;
  const wien = typ === 'kalender';
  const r = wien ? 5.85 : 3.35;
  becken(b, r, wy);
  if (typ === 'musik') {
    for (const k of [-1, 1]) for (let i = -5; i <= 5; i++) duese(b, i * 0.47, k * 0.72, wy, 1.8 + 1.21 * Math.sin(i * 0.91 + k), rnd);
    return [wy, 3.68];
  }
  if (typ === 'tanz') {
    for (const k of [-1, 1]) for (let i = -3; i <= 3; i++) {
      const z = i * 0.58;
      b.F.cyl(k * 1.97, wy - 0.04, z, 0.1, 0.08, 0.26, PAL.steel);
      bogen(b, [k * 1.97, wy + 0.21, z], [-k * 2.35, 5.8 + 0.44 * i, -0.15 * k], wy, 0.045);
    }
    return [wy, 3.3];
  }
  if (typ === 'sanssouci') kreis(8, 3.46, (x, z, a) => {
    sockel(b, x, z, 0.98, 0.27, 8);
    figureAt(b, x, 0.98, z, a + Math.PI, 0.82);
  }, Math.PI / 8);
  const h = { kalender: 12, magica: 4, friedrich: 5.1, castello: 4.5, sanssouci: 7.3 }[typ];
  duese(b, 0, 0, wy, h, rnd, 0.11);
  if (wien) {
    kreis(12, 1.52, (x, z) => duese(b, x, z, wy, 3.6, rnd));
    kreis(24, 4.15, (x, z) => duese(b, x, z, wy, 1.42, rnd));
  } else if (typ === 'friedrich') {
    kreis(16, 2.68, (x, z) => duese(b, x, z, wy, 1.06, rnd));
  } else if (typ === 'magica' || typ === 'castello') {
    const magisch = typ === 'magica';
    kreis(magisch ? 12 : 8, 1.25, (x, z, a, i) => duese(b, x, z, wy, magisch ? 2.8 : 2 + i % 2, rnd));
    kreis(magisch ? 24 : 18, 2.91, (x, z, a) => {
      b.F.cyl(x, wy - 0.04, z, 0.08, 0.07, 0.25, PAL.steel);
      bogen(b, [x, wy + 0.2, z], [-Math.sin(a), magisch ? 4.9 : 3.25, -Math.cos(a)], wy);
    });
  }
  return [wy, wy + h + 0.19];
}

function kuppel(b, pass, rnd) {
  const wy = 0.25;
  becken(b, 3.78, wy);
  b.F.ball(0, wy, 0, 1.32, PAL.steel, { lat: [0, Math.PI / 2], ws: 32, hs: 12 });
  for (const [radius, n, v] of [[0.66, 8, 6.4], [1.18, 16, 3.6]]) kreis(n, radius, (x, z, a) => {
    const y = wy + Math.sqrt(1.32 ** 2 - radius ** 2);
    b.F.ball(x, y, z, 0.07, IRON, { ws: 6, hs: 4 });
    bogen(b, [x, y + 0.05, z], [1.55 * Math.sin(a), v, 1.55 * Math.cos(a)], wy);
  });
  duese(b, 0, 0, wy + 1.25, 3.37, rnd, 0.08);
  return [wy, 5.06];
}

// Säulen mit Figuren, Masken, unterschiedlich vielen Ausläufen und Begleitfiguren
function saeule(b, pass) {
  const ort = pass.ort;
  const klein = pass.kind === 'fountainFrog';
  const wy = klein ? 0.62 : 0.74;
  const ecken = { Koblenz: 8, Trier: 6, Dresden: 8, Bayreuth: 8, Eisenach: 8 }[ort];
  const h = { Koblenz: 1.6, Bensheim: 1.82, Eisenach: 1.69, Nizza: 1.31, Dresden: 2.24, Bayreuth: 2.03 }[ort] ?? 2.63;
  becken(b, klein ? 1.88 : 2.85, wy, ecken);
  sockel(b, 0, 0, h, klein ? 0.37 : 0.62, ort === 'Bensheim' ? 4 : 8);
  if (ort === 'Koblenz') {
    figureAt(b, 0, h, 0, 0, 1.4);
    return [wy, h + 1.45];
  }
  const personen = {
    Trier: ['justitia', 'grazie', 'grazie', 'grazie'],
    Würzburg: ['gelehrter', 'herzog', 'moench'],
    Bayreuth: ['loewe', 'adler', 'pferd', 'baer'],
    Nizza: ['pferd', 'grazie', 'herzog', 'grazie', 'pferd'],
  }[ort];
  if (personen) kreis(personen.length, ort === 'Nizza' ? 1.84 : 0.99, (x, z, a, i) => {
    sockel(b, x, z, wy + 0.17, 0.38, 8);
    figur(b, personen[i], x, wy + 0.17, z, a, ort === 'Nizza' ? 0.88 : 1, pass.mat);
  }, Math.PI / personen.length);
  const masken = ort === 'Dresden' || ort === 'Erfurt';
  const count = ort === 'Dresden' ? 1 : personen?.length ?? 4;
  kreis(count, klein ? 0.28 : 0.43, (x, z, a) => {
    const y = klein ? 1.18 : ort === 'Nizza' ? 1.08 : 1.48;
    if (masken) b.at(x, y, z, a, () => mask(b, 0, 0, 0, 1.2, PATINA));
    spout(b, a, klein ? 0.28 : 0.43, y, wy, { len: klein ? 0.25 : 0.45, v: klein ? 1.04 : 1.72, col: masken ? PATINA : IRON });
  });
  const statur = klein ? 1.07 : ort === 'Nizza' ? 2.74 : 1.57;
  figureAt(b, 0, h, 0, 0, statur);
  if (ort === 'Bayreuth') figur(b, 'herzog', 0, h + 0.68, 0, Math.PI / 2, 1.18, 'stein');
  return [wy, h + statur + 0.31];
}

function marktdach(b) {
  const wy = 0.86;
  becken(b, 2.24, wy);
  kreis(3, 2, (x, z, a) => {
    b.at(x, 0, z, a, () => {
      b.F.rbox(0, 0.08, 0, 0.69, 1.1, 0.69, 0.06, STONE);
      b.F.rbox(0, 1.18, 0, 0.42, 2.14, 0.42, 0.04, SAND);
      b.F.box(0, 3.21, 0, 0.68, 0.18, 0.68, STONE);
      mask(b, 0, 1.64, 0.21, 1.05, CITY.gold);
      b.F.rod([0, 3.6, 0], [0, 4.65, -2], 0.145, STONE, { seg: 8 });
    });
    bogen(b, [x * 0.88, 1.53, z * 0.88], [-x * 0.76, 0.42, -z * 0.76], wy);
    b.at(0, 3.35, 0, a + Math.PI / 3, () => {
      b.F.rbox(0, 0, 1, 3.56, 0.34, 0.53, 0.04, STONE);
      b.F.box(0, 0.26, 1, 3.6, 0.05, 0.55, CITY.gold);
    });
  }, Math.PI);
  b.F.cyl(0, 4.52, 0, 0.44, 0.34, 0.27, STONE);
  figureAt(b, 0, 4.79, 0, 0, 1.07);
  return [wy, 5.94];
}

function obelisk(b, pass) {
  const { F } = b;
  const glas = pass.extra === 'glas';
  const mende = pass.extra === 'mende';
  const wy = glas ? 0.36 : 0.66;
  becken(b, 3.04, wy, 0, glas ? 0.76 : 1);
  if (glas) {
    for (let i = 0; i < 16; i++) {
      const col = mix(PAL.steel, SURF, (i % 5) * 0.16);
      b.at(0, 0.18 + i * 0.36, 0, i * 0.14, () => F.rbox(0, 0, 0, 0.91, 0.38, 0.91, 0.045, col));
    }
    const rnd = rng(33);
    kreis(14, 2.19, (x, z) => duese(b, x, z * 0.76, wy, 0.92, rnd));
    return [wy, 5.96];
  }
  sockel(b, 0, 0, 1.51, 0.97, 8);
  const y = mende ? 1.5 : 1.89;
  if (!mende) for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) F.ball(x, 1.7, z, 0.2, STONE);
  F.rbox(0, y, 0, 1.18, 0.16, 1.18, 0.035, STONE);
  const h = mende ? 4.23 : 2.66;
  F.frust(0, y + 0.16, 0, 0.95, 0.95, 0.45, 0.45, h, SAND);
  F.frust(0, y + h + 0.16, 0, 0.45, 0.45, 0.03, 0.03, 0.38, SAND);
  kreis(4, 0.7, (x, z, a) => spout(b, a, 0.69, 1.23, wy, { len: 0.43 }));
  if (mende) for (const k of [-1, 1]) {
    sockel(b, 1.34 * k, 0.78, 0.87, 0.53);
    figureAt(b, 1.34 * k, 0.87, 0.78, k < 0 ? -0.5 : Math.PI + 0.5, 1.25);
    figur(b, 'oceanus', 1.31 * k, 0.84, 0.37, 0, 1.51);
  }
  return [wy, y + h + 0.54];
}

// Eine gefüllte Schale, deren Überlauf in die nächste Etage fällt
function schale(b, y, r, unten, n, col = STONE) {
  const [wy, rw] = bowl(b, 0, y, 0, r, { col });
  b.W.pool(0, wy, 0, rw, SURF, { hit: r * 0.65, seg: 32 });
  kreis(n, r * 0.99, (x, z, a) => bogen(b, [x, y + r * 0.36, z], [0.41 * Math.sin(a), 0.11, 0.41 * Math.cos(a)], unten, 0.027));
  return wy;
}

function schalen(b, pass, rnd) {
  const { F } = b;
  const typ = pass.extra;
  const wy = 0.59;
  const vatikan = typ === 'petersplatz';
  const berlin = typ === 'berlin';
  const salzburg = typ === 'residenz';
  const chicago = typ === 'buckingham';
  const ny = typ === 'bethesda';
  const r = vatikan ? 2.1 : berlin ? 5.2 : 3.17;
  becken(b, r, wy, salzburg ? 12 : vatikan ? 8 : 0);
  const y = vatikan ? 1.27 : berlin ? 1.79 : chicago ? 0.91 : 1.36;
  const radius = vatikan ? 1.25 : berlin ? 2.29 : chicago ? 2.14 : 1.78;
  sockel(b, 0, 0, y + 0.08, berlin ? 1 : 0.57);
  const unten = schale(b, y, radius, wy, chicago ? 24 : 12, ny || berlin ? PATINA : STONE);
  if (typ === 'neptun' || berlin) {
    F.cyl(0, unten - 0.14, 0, 0.42, 0.41, 0.37, STONE);
    figureAt(b, 0, unten + 0.23, 0, 0, berlin ? 2.4 : 1.88);
    if (berlin) kreis(4, r - 0.16, (x, z, a) => {
      figur(b, 'grazie', x, wy + 0.11, z, a, 1.38);
      bogen(b, [x * 0.92, 0.99, z * 0.92], [-Math.sin(a) * 2.2, 2.7, -Math.cos(a) * 2.2], wy);
    }, Math.PI / 4);
    return [wy, unten + (berlin ? 3.1 : 2.55)];
  }
  if (vatikan) {
    F.lathe(0, unten - 0.1, 0, [[0.28, 0], [0.16, 0.43], [0.23, 0.77], [0.77, 0.82], [0.71, 0.93], [0.31, 1.07], [0.08, 1.1]], STONE, { seg: 24, bottom: true });
    kreis(16, 0.75, (x, z) => bogen(b, [x, unten + 0.78, z], [x * 0.38, 0.12, z * 0.38], unten, 0.024));
    duese(b, 0, 0, unten + 0.94, 0.88, rnd);
    return [wy, unten + 2.02];
  }
  if (salzburg || chicago) kreis(4, r - 0.62, (x, z, a) => {
    sockel(b, x, z, wy + 0.08, 0.36);
    if (salzburg) figureAt(b, x, wy + 0.08, z, a - Math.PI / 2, 1.08);
    else figur(b, 'pferd', x, wy + 0.08, z, a - Math.PI / 2, 0.68);
  }, Math.PI / 4);
  const y2 = unten + (chicago ? 0.54 : 0.99);
  F.cyl(0, unten - 0.19, 0, 0.36, 0.27, y2 - unten + 0.23, ny ? PATINA : STONE);
  const oben = schale(b, y2, chicago ? 1.38 : 0.95, unten, 10, ny ? PATINA : STONE);
  if (ny) {
    F.cyl(0, oben - 0.11, 0, 0.21, 0.28, 0.28, PATINA);
    figureAt(b, 0, oben + 0.17, 0, 0, 1.53);
    return [wy, oben + 1.8];
  }
  if (salzburg) figur(b, 'oceanus', 0, oben, 0, 0, 1.08, 'stein');
  const h = chicago ? 5.6 : salzburg ? 0.59 : 1.87;
  duese(b, 0, 0, oben + (salzburg ? 0.95 : 0), h, rnd, 0.079);
  return [wy, oben + h + (salzburg ? 1.14 : 0.19)];
}

function belvedere(b, pass, rnd) {
  const wy = 0.81;
  becken(b, 2.45, wy, 0, 0.95, -0.65);
  becken(b, 0.88, 0.4, 0, 0.86, 2.41);
  b.F.box(0, wy - 0.04, 1.77, 0.64, 0.18, 0.51, STONE);
  for (const x of [-0.19, 0, 0.19]) bogen(b, [x, wy + 0.14, 2], [0, 0.06, 0.75], 0.4, 0.05);
  duese(b, 0, -0.65, wy, 3.2, rnd, 0.078);
  return [wy, 4.2];
}

// In Rom führt die Fassade den Blick auf Oceanus, in Brüssel rahmt nur eine Nische die kleine Figur.
function nische(b, pass) {
  const { F } = b;
  const rom = pass.extra === 'trevi';
  const wy = 0.55;
  const z = rom ? -1.32 : -0.62;
  const r = rom ? 1.16 : 0.78;
  const y = rom ? 3.42 : 2.22;
  const breite = rom ? 5.94 : 2.56;
  becken(b, rom ? 2.94 : 1.69, wy, 0, 0.73, 0.34);
  F.rbox(0, 0.08, z - 0.33, breite, y + r + 0.21, 0.64, 0.05, STONE);
  // Dunkle Laibung und umlaufendes, vorspringendes Gesims
  const dunkel = mix(CITY.slate, STONE, 0.22);
  F.box(0, 0.58, z, 2 * r, y - 0.58, 0.07, dunkel);
  F.disc(0, y, z + 0.04, r, dunkel, { seg: 24 });
  b.xf([0, y, z + 0.034], [Math.PI / 2, 0, 0], 1, () => {
    F.torus(0, 0, 0, r, 0.11, SAND, { a0: Math.PI / 2, a1: 1.5 * Math.PI, seg: 24 });
  });
  const haut = y + r + 0.26;
  for (const k of [-1, 1]) {
    const x = k * (r + 0.13);
    for (const px of rom ? [x, k * 2.66] : [x]) {
      F.lathe(px, wy, z + 0.11, [[0.24, 0], [0.24, 0.36], [0.15, 0.43], [0.13, haut - 0.94], [0.23, haut - 0.86], [0.23, haut - 0.74]], SAND, { seg: 14, facet: true });
    }
    if (rom) {
      F.box(2 * k, 1.47, z + 0.06, 0.73, 1.93, 0.12, dunkel);
      F.box(2 * k, 1.32, z + 0.2, 0.82, 0.16, 0.58, SAND);
      figur(b, 'grazie', 2 * k, 1.48, z + 0.24, 0, 1.51, 'stein');
      figur(b, 'pferd', 1.29 * k, 0.94, 0.26, k < 0 ? Math.PI + 0.5 : -0.5, 1.15, 'stein');
      for (let i = 0; i < 6; i++) F.ball(k * (0.32 + i * 0.4), 0.58, -0.23 + Math.sin(i) * 0.35, 0.49, STONE, { ws: 7, hs: 4, sy: 1.22 - 0.08 * i });
    }
  }
  F.rbox(0, haut - 0.19, z - 0.12, breite + 0.16, 0.24, 1.04, 0.04, SAND);
  F.rbox(0, haut + 0.05, z - 0.17, breite * 0.58, 0.49, 0.76, 0.07, STONE);
  F.ball(0, haut + 0.43, z + 0.21, 0.33, SAND, { sy: 1.24, sz: 0.51 });
  if (rom) {
    sockel(b, 0, -0.63, 1.21, 0.76);
    figureAt(b, 0, 1.21, -0.63, 0, 2.67);
    for (let i = -4; i <= 4; i++) bogen(b, [0.15 * i, 1.16, 0.09], [i * 0.1, 0.22, 1.9], wy, 0.083);
  } else {
    sockel(b, 0, -0.29, 1.23, 0.39);
    figureAt(b, 0, 1.23, -0.14, 0, 0.84);
    for (const k of [-1, 1]) F.ball(0.94 * k, haut + 0.23, z, 0.19, SAND);
  }
  return [wy, haut + 0.86];
}

function gespann(b, pass) {
  const { F } = b;
  const gefion = pass.extra === 'gefion';
  const wy = 0.58;
  becken(b, 3.17, wy, gefion ? 0 : 12, gefion ? 1 : 0.81);
  F.rbox(0, 0.18, -1.07, 1.49, 1.13, 1.51, 0.18, STONE);
  F.rbox(0, 0.15, 0.43, 3.26, 0.61, 1.37, 0.24, STONE);
  if (gefion) {
    figur(b, 'quelle', 0, 1.31, -1.08, 0, 1.79, 'bronze');
    F.rod([0.49, 2.74, -1.06], [1.2, 3.41, -0.16], 0.033, IRON);
    F.rod([0, 1.21, -1.01], [0, 1, 0.73], 0.09, IRON);
    F.rod([-1.38, 1.05, 0.42], [1.38, 1.05, 0.42], 0.08, IRON);
    for (const x of [-1.23, -0.41, 0.41, 1.23]) {
      figureAt(b, x, 0.76, 0.44, x * 0.16, 1.34);
      bogen(b, [x, 0.79, 1.14], [0.15 * x, 1.32, 2.37], wy, 0.06);
    }
  } else {
    figureAt(b, 0, 1.31, -1.07, 0, 1.8);
    for (const k of [-1, 1]) {
      figur(b, 'pferd', k * 0.72, 0.76, 0.62, -Math.PI / 2 + k * 0.57, 1.28);
      for (let i = 0; i < 5; i++) bogen(b, [k * 1.51, 0.82, 0.83 - i * 0.25], [0.92 * k, 1.28 + i * 0.39, 0.2], wy);
    }
  }
  return [wy, 3.48];
}

function gruppen(b, pass) {
  const { F } = b;
  const wy = 0.62;
  const typ = pass.extra;
  becken(b, 2.74, wy);
  if (typ === 'rad') {
    F.rbox(0, 0.12, 0, 2.32, 0.89, 0.61, 0.12, STONE);
    for (const k of [-1, 1]) {
      figureAt(b, k * 0.68, 1.01, 0, k * 0.28, 1.56);
      for (const s of [-1, 1]) bogen(b, [k * 0.79, 0.91, s * 0.32], [k * 0.26, 0.5, 1.97 * s], wy);
    }
    return [wy, 2.6];
  }
  if (typ === 'treppe') {
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = k * (1.84 - 0.26 * i);
      const y = 0.9 + i * 0.26;
      F.box(x, 0.2, -0.63, 0.29, y - 0.2, 1.4, SAND);
      if (i % 3 === 1) figureAt(b, x, y, -0.22, -k * 0.31, 0.59);
      if (!b.lod) F.ball(x, y + 0.04, -0.04, 0.053, CITY.leaf);
    }
    sockel(b, 0, -0.65, 2.51, 0.41);
    figur(b, 'marktfrau', 0, 2.51, -0.65, 0, 1.22, 'stein');
    for (const x of [-0.78, 0, 0.78]) {
      mask(b, x, 1.15, 0.07, 1.15, PATINA);
      bogen(b, [x, 1.11, 0.26], [0, 0.32, 2.15], wy);
    }
    return [wy, 3.83];
  }
  const amanda = typ === 'amanda';
  const graces = typ === 'graces';
  const y = graces ? 1.29 : amanda ? 1.6 : 2.27;
  sockel(b, 0, 0, y, graces ? 0.85 : 0.59);
  if (graces) {
    kreis(3, 0.38, (x, z, a) => figureAt(b, x, y, z, a, 1.69));
    kreis(3, 0, (x, z, a) => spout(b, a, 0.73, 1.03, wy));
  } else if (amanda) {
    figureAt(b, 0, y, 0, 0, 1.69);
    kreis(4, 2.64, (x, z, a) => {
      b.at(x, wy + 0.1, z, a + Math.PI, () => {
        F.ball(0, 0.18, 0, 0.24, PATINA, { sz: 1.9 });
        F.rod([0, 0.19, 0.19], [0, 0.54, 0.28], 0.17, PATINA, { r1: 0.1 });
        F.ball(0, 0.55, 0.32, 0.15, PATINA, { sz: 1.42 });
        for (const k of [-1, 1]) F.ball(k * 0.21, 0.08, 0.13, 0.15, PATINA, { sy: 0.36, sz: 1.52 });
      });
      figur(b, 'fisch', x * 0.23, wy, z * 0.23, a, 0.61);
      bogen(b, [x * 0.25, 1.17, z * 0.25], [x * 0.67, 1.18, z * 0.67], wy);
    }, Math.PI / 4);
  } else {
    figureAt(b, 0, y, 0, 0, 1.18);
    kreis(3, 0.71, (x, z, a) => {
      sockel(b, x, z, 0.77, 0.29);
      figur(b, 'schoepfer', x, 0.76, z, a, 1.16);
      b.at(x, 1.16, z, a, () => {
        F.cyl(0, 0, 0.29, 0.13, 0.19, 0.26, PATINA, { seg: 12 });
        bogen(b, [0, 0.24, 0.46], [0, 0.16, 1.55], wy - 1.16, 0.052);
      });
    });
  }
  return [wy, 3.41];
}

function maschinen(b) {
  const { F } = b;
  const wy = 0.39;
  becken(b, 3.28, wy, 0, 0.82);
  // Asymmetrische, genietete Gestänge, Schaufeln, Räder und ein Sprührechen
  const geraete = [[-2.15, 0.34, 1.49], [-1.22, -1.01, 2.26], [0.35, -1.37, 1.87], [1.71, -0.75, 1.52], [2.28, 0.53, 1.97], [0.44, 1.06, 1.13], [-0.9, 1.29, 0.88]];
  geraete.forEach(([x, z, h], i) => {
    b.at(x, 0, z, i * 0.91, () => {
      F.cyl(0, 0.1, 0, 0.21, 0.19, 0.42, IRON);
      F.rod([0, 0.43, 0], [0, h, 0], 0.067, IRON);
      F.rod([-0.42, h, 0], [0.53, h, 0], 0.055, IRON);
      F.rod([0, h - 0.28, 0], [0.33, h, 0], 0.035, IRON);
      F.ball(0, h, 0.035, 0.09, PAL.steel);
      if (i === 1) figureAt(b, -0.31, h - 0.38, 0.11, 0, 1);
      else if (i % 2) F.frust(-0.4, h - 0.21, 0, 0.22, 0.22, 0.4, 0.4, 0.23, IRON);
      else b.xf([-0.31, h, 0.11], [Math.PI / 2, 0, 0], 1, () => {
        F.torus(0, 0, 0, 0.27, 0.04, IRON);
        kreis(6, 0.27, (u, v) => F.rod([0, 0, 0], [u, 0, v], 0.015, IRON));
      });
    });
    const px = x + Math.cos(i * 0.91) * 0.53;
    const pz = z - Math.sin(i * 0.91) * 0.53;
    bogen(b, [px, h, pz], [-0.55 * px, 1 + (i % 3), -0.64 * pz], wy);
  });
  return [wy, 2.61];
}

function rohre(b) {
  const wy = 0.31;
  becken(b, 2.23, wy, 8);
  for (const [x, z, h, k] of [[-1.28, 0, 1.72, 1], [-0.48, -0.95, 2.64, -1], [0.39, -0.47, 2.17, 1], [1.29, 0.52, 1.37, -1]]) {
    b.F.box(x, 0.1, z, 0.52, h - 0.1, 0.52, STONE);
    b.F.box(x + k * 0.52, h - 0.52, z, 0.55, 0.52, 0.51, STONE);
    b.F.box(x + k * 0.52, h - 0.52, z + 0.52, 0.55, 0.52, 0.55, STONE);
    b.F.box(x + k * 0.52, h - 0.44, z + 0.8, 0.4, 0.36, 0.018, CITY.slate);
    for (const dx of [-0.12, 0, 0.12]) bogen(b, [x + k * 0.52 + dx, h - 0.37, z + 0.81], [0, 0.07, 0.65], wy, 0.055);
  }
  return [wy, 2.64];
}

function wasserfall(b, pass) {
  const { F } = b;
  const wy = 0.39;
  const typ = pass.extra;
  becken(b, 3.46, wy);
  if (typ === 'wand') {
    const h = 3.95;
    F.lathe(0, 0, 0, [[3.01, 0.1], [3.01, h], [2.72, h], [2.72, 0.1]], STONE, { a0: Math.PI / 2, a1: 1.5 * Math.PI, seg: 36, top: false });
    const n = b.lod ? 16 : 48;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.5 + (i + 0.5) / n);
      const x = 2.65 * Math.sin(a);
      const z = 2.65 * Math.cos(a);
      bogen(b, [x, h - 0.04, z], [-0.035 * x, -0.37, -0.035 * z], wy, 0.091);
    }
    return [wy, h];
  }
  if (typ === 'stufen') {
    for (let i = 0; i < 6; i++) {
      const r = 0.91 + 0.34 * i;
      const h = wy + (i + 1) * 0.31;
      // Nach vorne offen, damit die tiefer liegende Mitte vom Wagen aus zu sehen ist.
      const a0 = Math.PI / 3;
      const da = (TAU - 2 * a0) / 8;
      const profil = [[r + 0.34, wy], [r + 0.34, h], [r, h], [r, wy]];
      F.lathe(0, 0, 0, profil, STONE, { seg: 8, a0, a1: TAU - a0, facet: true, top: false });
      for (const a of [-a0, a0]) F.poly(profil.map(([u, y]) => [u * Math.sin(a), y, u * Math.cos(a)]), SAND, { beide: true });
      for (let j = 0; j < 8; j++) {
        const a = a0 + da * (j + 0.5);
        const x = Math.sin(a);
        const z = Math.cos(a);
        const radius = r * Math.cos(da / 2);
        bogen(b, [x * radius, h + 0.03, z * radius], [-x * 0.79, 0.1, -z * 0.79], h - 0.31, 0.068);
      }
    }
    return [wy, 2.31];
  }
  for (const [x, z, h] of [[-1.96, -0.83, 1.71], [-0.87, -1.41, 2.38], [0.19, -1.52, 2.23], [1.28, -0.8, 2.64], [2.13, 0.14, 1.66], [-0.31, 0.81, 1.11]]) {
    F.box(x, 0.12, z, 0.89, h - 0.34, 0.92, STONE);
    F.box(x, h - 0.22, z, 1.03, 0.22, 1.44, STONE);
    for (let i = -3; i <= 3; i++) bogen(b, [x + i * 0.134, h, z + 0.74], [0, 0.01, 0.38], wy, 0.067);
  }
  return [wy, 2.64];
}

// Kleine Motive aus den Reiseberichten. Das Pflaster ist zugleich der Steg am Trinkbrunnen.
function pier(b) {
  const { F } = b;
  const wy = 1.01;
  for (let i = -4; i <= 4; i++) F.box(0, 0.1, i * 0.29, 2 * Math.sqrt(1.7 ** 2 - (Math.abs(i) * 0.29 + 0.15) ** 2), 0.048, 0.284, CITY.wood);
  F.cyl(0, 0.14, 0, 0.24, 0.17, 0.77, PAL.steel);
  const [, rw] = bowl(b, 0, 0.89, 0, 0.41, { col: PAL.steel });
  b.W.pool(0, wy, 0, rw, SURF, { hit: 0.13 });
  F.cyl(-0.31, 0.98, 0, 0.067, 0.054, 0.25, IRON);
  F.ball(0.13, 0.69, 0.12, 0.063, PAL.red);
  bogen(b, [-0.29, 1.23, 0], [1.01, 1.47, 0], wy, 0.018);
  return [wy, 1.43];
}

function hund(b) {
  const wy = 0.29;
  becken(b, 0.76, wy, 0, 1, 0.49);
  sockel(b, 0, -0.5, 1.1, 0.34);
  figureAt(b, 0, 1.1, -0.5, 0, 1.16);
  b.at(0, 0, -0.5, 0, () => spout(b, 0, 0.25, 0.83, wy, { v: 0.77, len: 0.22 }));
  for (const k of [-1, 1]) {
    const x = k * 1.22;
    b.F.ball(x, 0.1, 0.31, 0.19, IRON, { sy: 0.14 });
    for (let i = -1; i <= 1; i++) b.F.ball(x + i * 0.16, 0.1, 0.56 - 0.04 * Math.abs(i), 0.074, IRON, { sy: 0.24 });
  }
  return [wy, 2.4];
}

function kanal(b) {
  const { F } = b;
  const wy = 0.23;
  F.box(0, 0.1, 0, 4.65, 0.04, 0.95, STONE);
  for (const k of [-1, 1]) {
    F.rbox(0, 0.1, k * 0.51, 4.68, 0.21, 0.16, 0.035, STONE);
    F.rbox(2.26 * k, 0.1, 0, 0.16, 0.21, 0.86, 0.035, STONE);
  }
  b.W.poolRect(0, wy, 0, 4.36, 0.86, SURF, { c: [-1.75, 0], rings: 0.9 });
  for (let i = 0; i < 6; i++) F.box(0.65 + 0.13 * i, 0.31, 0, 0.121, 0.056, 1.31, CITY.wood);
  F.cyl(-2.2, 0.27, 0, 0.112, 0.096, 0.23, IRON);
  F.rod([-2.2, 0.49, 0], [-1.99, 0.49, 0], 0.066, IRON);
  bogen(b, [-1.99, 0.49, 0], [0.85, 0.08, 0], wy);
  return [wy, 0.56];
}

function pinguin(b) {
  const wy = 0.53;
  becken(b, 2.13, wy);
  b.F.ball(0, 0.42, 0, 0.83, STONE, { ws: 9, hs: 5, sy: 0.83 });
  figureAt(b, 0, 1.07, 0, 0, 1.06);
  kreis(5, 0.63, (x, z) => bogen(b, [x, 0.83, z], [x * 2.52, 1.25, z * 2.52], wy));
  return [wy, 2.2];
}

function krug(b) {
  const wy = 0.72;
  becken(b, 2.24, wy, 8);
  sockel(b, 0, -0.58, 1.14, 0.65, 8);
  figureAt(b, 0, 1.14, -0.58, 0, 1.86);
  b.xf([-0.25, 1.9, -0.14], [1.94, 0, 0], 1, () => {
    b.F.lathe(0, 0, 0, [[0.13, -0.23], [0.26, 0], [0.19, 0.14], [0.09, 0.29], [0.14, 0.35]], PATINA, { seg: 12 });
    b.xf([0.19, 0.12, 0], [Math.PI / 2, 0, 0], 1, () => b.F.torus(0, 0, 0, 0.14, 0.035, PATINA));
  });
  bogen(b, [-0.25, 1.77, 0.19], [0, -0.32, 1.49], wy, 0.055);
  return [wy, 3.12];
}

function rosen(b) {
  const wy = 0.78;
  becken(b, 2.67, wy, 8);
  sockel(b, 0, 0, 2.43, 0.48, 8);
  b.F.ball(0, 2.53, 0, 0.25, CITY.gold);
  kreis(4, 0.34, (x, z, a) => spout(b, a, 0.34, 1.75, wy));
  for (let j = 0; j < 4; j++) kreis(12 + j * 7, 0.79 + j * 0.4, (x, z, a, i) => {
    if (b.lod && i % 2) return;
    const rose = [0xcb2341, 0xff8eab, 0xffefd7][(i + j) % 3];
    blossom(b, x, wy + 0.025, z, 0.093, rose);
    if (!b.lod) kreis(5, 0.084, (u, v) => b.F.ball(x + u, wy + 0.03, z + v, 0.073, mix(rose, 0xffffff, 0.21), { ws: 5, hs: 3, sy: 0.66 }), a);
    if (!b.lod) b.F.ball(x + 0.112, wy + 0.02, z - 0.08, 0.098, CITY.leaf, { ws: 6, hs: 3, sy: 0.18 });
  }, j * 0.36);
  return [wy, 2.78];
}

function zwilling(b, pass, rnd) {
  const wy = 0.58;
  for (const k of [-1, 1]) b.at(k * 1.76, 0, 0, 0, () => {
    becken(b, 1.55, wy);
    sockel(b, 0, 0, 1.29, 0.32);
    const oben = schale(b, 1.22, 0.85, wy, 8);
    duese(b, 0, 0, oben, 1.14, rnd);
  });
  return [wy, 2.84];
}

function tide(b) {
  const wy = 0.61;
  becken(b, 2.82, wy);
  b.F.cyl(0, 0.1, 0, 0.22, 0.22, 2.84, PAL.steel);
  for (let i = 0; i < 11; i++) b.F.box(-0.045, 0.62 + i * 0.2, 0.22, i % 2 ? 0.11 : 0.26, 0.06, 0.02, IRON);
  for (let i = 0; i < 3; i++) b.F.torus(0, 0.72 + i * 0.44, 0, 1.91 - 0.49 * i, 0.079, PATINA);
  kreis(6, 1, (x, z) => {
    b.F.rod([0.15 * x, 2.3, 0.15 * z], [1.91 * x, 0.72, 1.91 * z], 0.06, PATINA);
  });
  kreis(6, 1, (x, z) => {
    b.F.rod([1.42 * x, 1.16, 1.42 * z], [1.65 * x, 1.27, 1.65 * z], 0.053, PATINA);
    bogen(b, [1.65 * x, 1.27, 1.65 * z], [1.51 * x, 0.75, 1.51 * z], wy);
  }, Math.PI / 6);
  return [wy, 2.94];
}

function reihen(b, pass, rnd) {
  const wy = 0.31;
  const klein = pass.extra === 'passage';
  const licht = pass.extra === 'lichter';
  becken(b, klein ? 2.31 : 3.47, wy, 0, klein ? 0.7 : 0.81);
  if (licht) {
    for (const k of [-1, 1]) for (let i = -4; i <= 4; i++) {
      const x = i * 0.58;
      const z = k * 1.13;
      b.F.torus(x, wy, z, 0.18, 0.042, [0x33b4cf, 0xffc81c, 0xea5577][(i + 4) % 3], { flat: true });
      duese(b, x, z, wy, 1.97 - Math.abs(i) * 0.36, rnd);
    }
    return [wy, 2.5];
  }
  const n = klein ? 3 : 7;
  for (let i = -n; i <= n; i++) {
    const x = i * (klein ? 0.42 : 0.34);
    const z = klein ? 0.81 : 1.28;
    const v = klein ? 3.65 : 5.2 + 1.38 * Math.cos(i * 0.84);
    b.F.cyl(x, wy - 0.1, -z, 0.081, 0.063, 0.32, IRON);
    bogen(b, [x, wy + 0.22, -z], [0, v, 9.81 * z / v], wy, 0.051);
  }
  return [wy, klein ? 1.27 : 2.81];
}

function freude(b, pass, rnd) {
  const wy = 0.29;
  becken(b, 3.53, wy);
  sockel(b, 0, 0, 0.34, 0.89);
  figureAt(b, 0, 0.34, 0, 0, 1.95);
  kreis(6, 1.66, (x, z, a, i) => {
    sockel(b, x, z, 0.36, 0.38, 8);
    figur(b, ['gans', 'baer', 'pferd'][i % 3], x, 0.36, z, a, 0.68);
  });
  kreis(12, 2.71, (x, z, a, i) => {
    if (i % 2) duese(b, x, z, wy, 0.89, rnd);
    else bogen(b, [x, wy + 0.02, z], [-0.74 * x, 4.28, -0.74 * z], wy);
  }, Math.PI / 12);
  return [wy, 2.45];
}

function scott(b, pass, rnd) {
  const wy = 0.52;
  becken(b, 3.64, wy);
  kreis(8, 2.54, (x, z, a) => {
    basin(b, x, 0.28, z, 0.73, 0.46, { t: 0.12 });
    b.W.pool(x, 0.68, z, 0.6, SURF);
    bogen(b, [x * 0.68, 0.93, z * 0.68], [Math.sin(a) * 2.05, 0.89, Math.cos(a) * 2.05], 0.68);
  });
  sockel(b, 0, 0, 1.16, 1.69);
  kreis(8, 1.5, (x, z, a) => b.F.rod([x * 0.63, 0.93, z * 0.63], [1.71 * Math.sin(a), 0.93, 1.71 * Math.cos(a)], 0.075, PATINA));
  kreis(4, 1.31, (x, z, a) => figureAt(b, x, 1.16, z, a, 0.84));
  const oben = schale(b, 1.13, 0.77, 1.16, 10);
  duese(b, 0, 0, oben, 6.72, rnd, 0.11);
  return [wy, 8.31];
}

function pretoria(b) {
  const wy = 0.59;
  becken(b, 5.56, wy);
  sockel(b, 0, 0, 1.42, 2.26);
  kreis(4, 0, (x, z, a) => b.at(0, 0, 0, a, () => {
    for (let i = 0; i < 8; i++) b.F.box(0, 0.11, 4.81 - i * 0.37, 1.15, 0.55 + i * 0.108, 0.39, STONE);
    for (const k of [-1, 1]) {
      b.F.rod([k * 0.59, 0.94, 4.89], [k * 0.59, 1.78, 2.13], 0.064, STONE);
      for (let j = 0; j <= 4; j++) b.F.cyl(k * 0.59, 0.54 + 0.209 * j, 4.89 - j * 0.69, 0.051, 0.051, 0.4, STONE);
      sockel(b, k * 1.51, 3.67, 1.03, 0.46);
      figur(b, k < 0 ? 'grazie' : 'herzog', k * 1.51, 1.03, 3.67, k * 0.35, 1.24, 'stein');
    }
  }));
  const y = schale(b, 1.39, 2.33, wy, 20);
  b.F.cyl(0, y - 0.18, 0, 0.42, 0.26, 1.23, STONE);
  const oben = schale(b, y + 0.94, 1.27, y, 12);
  b.F.cyl(0, oben - 0.12, 0, 0.28, 0.22, 0.41, STONE);
  figureAt(b, 0, oben + 0.29, 0, 0, 1.29);
  return [wy, oben + 1.8];
}

function fluss(b, pass, rnd) {
  const wy = 0.58;
  const turia = pass.extra === 'turia';
  becken(b, 3.51, wy, 0, turia ? 0.77 : 0.48);
  b.F.ball(0, wy - 0.11, 0, 1.39, STONE, { sy: 0.25, sz: 0.51 });
  figureAt(b, 0.16, wy, 0, 0, 1.84);
  if (turia) kreis(8, 3.46, (x, z, a) => {
    sockel(b, x, z * 0.77, 0.81, 0.28);
    figur(b, 'grazie', x, 0.81, z * 0.77, a + Math.PI, 1.09);
    bogen(b, [x * 0.93, 1.38, z * 0.71], [-0.47 * x, 0.55, -0.47 * z], wy);
  }, Math.PI / 8);
  else for (const k of [-1, 1]) for (let i = -4; i <= 4; i++) duese(b, i * 0.55, k * 0.88, wy, 0.21 + Math.abs(i) * 0.12, rnd, 0.035);
  return [wy, 2.07];
}

const BAU = {
  pier, hund, kanal, pinguin, krug, rosen, zwilling, tide, freude, scott, pretoria,
  passage: reihen, lichter: reihen, musikinsel: reihen, livia: fluss, turia: fluss,
  langendiebach, vilbel, hochstrahl, kuppel, marktdach, belvedere, maschinen, rohre,
  kalender: wasserspiel, magica: wasserspiel, friedrich: wasserspiel, musik: wasserspiel,
  tanz: wasserspiel, castello: wasserspiel, sanssouci: wasserspiel,
  saeule, schaengel: saeule, mende: obelisk, glas: obelisk, kugeln: obelisk,
  trafalgar: schalen, neptun: schalen, bethesda: schalen, petersplatz: schalen,
  residenz: schalen, berlin: schalen, buckingham: schalen,
  nische, trevi: nische, gefion: gespann, domshof: gespann,
  rad: gruppen, treppe: gruppen, amanda: gruppen, fisch: gruppen, graces: gruppen,
  wand: wasserfall, stufen: wasserfall, keller: wasserfall,
};

export function vorbild(b, pass) {
  const r = FOUNTAIN_R[pass.kind];
  paving(b, r - 0.05);
  const [water, h] = BAU[pass.extra](b, pass, rng(137));
  return {
    w: 2 * r, d: 2 * r, h, r, water, size: r > 5 ? 'gross' : r < 3 ? 'klein' : 'stadt',
    oneSided: ['krug', 'hund', 'turia', 'livia', 'pinguin', 'trevi', 'nische', 'treppe', 'rad', 'gefion', 'domshof', 'wand', 'keller', 'stufen', 'rohre'].includes(pass.extra),
    cam: { pos: [0.24 * r, 1.25, 1.3 * r], look: [0, Math.min(2.6, h * 0.45), 0] },
  };
}

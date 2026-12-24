// Sattelzug des Verkehrs: Zugmaschine und Fahrgestell als ein Netz (models/blech.js), nah, mittel und fern. Die Plane mit
// der Firmenschrift und das Kennzeichen sind eigene Netze (models/vehicles.js). Maße in Metern, u längs ab dem Bug.
//
// Das Fahrerhaus ist wie ein Pkw eine Haut um den Grundriss (models/karosserie.js baueHaut), nur höher: Stoßfänger,
// Grill, Frontscheibe und Türen liegen als Auflagen darauf. Darüber das gewölbte Dach mit dem Windabweiser, dahinter
// Seitenverkleidung, Tank und Kotflügel, unter dem Auflieger das Fahrgestell mit Achsen, Stützen und Palettenkasten.
// schwer: der Schwertransport „Brunnen auf Reisen“ – dieselbe Zugmaschine, statt des Aufbaus ein Tieflader.
import { lerp } from '../util.js';
import { band, Flaeche, Grund, kurve, Netz, oval, profilkasten, quader, rundeck, rundkasten, stab } from './blech.js';
import { baueHaut, grundriss } from './karosserie.js';
import { blinkerVorn, blinkerWeit, lenkrad, leuchteHinten, pluesch, scheinwerfer, tafeln, vorn, zeichen } from './gesicht.js';
import { rad } from './raeder.js';

const { cos, max, min, sin } = Math;

export const TRUCK_L = 16.5;
/** Räder: [u, Radius, Breite] – Vorderachse, Antriebsachse (Zwillingsreifen), drei Achsen des Aufliegers. */
export const RAEDER = [[1.35, 0.52, 0.32], [4.9, 0.52, 0.55], [13.3, 0.48, 0.5], [14.6, 0.48, 0.5], [15.9, 0.48, 0.5]];
const z = (u) => u - TRUCK_L / 2;
/** Außenseite der Reifen quer. */
const AUSSEN = 1.23;

/** Fahrerhaus: Länge L, halbe Breite half, Rundungen des Grundrisses, Höhe und Einzug je Zeile vorn, seitlich, hinten. */
const HAUS = {
  L: 2.34, half: 1.245, bug: { tief: 0.44, a: 4.6, b: 2.3 }, ende: { tief: 0.1, a: 14, b: 2.5 },
  VY: [0.36, 0.42, 0.6, 1.0, 1.3, 1.98, 2.08, 3.16, 3.42], VD: [0.1, 0.03, 0, 0.004, 0.02, 0.03, 0.045, 0.21, 0.32],
  SY: [0.46, 0.5, 0.62, 1.0, 1.3, 1.98, 2.08, 3.16, 3.42], SD: [0.06, 0.02, 0, 0, 0, 0, 0.004, 0.05, 0.14],
  HY: [0.95, 0.97, 1.0, 1.06, 1.3, 1.98, 2.08, 3.16, 3.42], HD: [0.02, 0.01, 0, 0, 0, 0, 0, 0.01, 0.06],
};
const ZEILEN = [[0, 2, 3, 4, 5, 6, 7, 8], [0, 2, 3, 5, 6, 7, 8], [0, 2, 3, 5, 7, 8]];

const GESICHT = {
  scheinwerfer: { ecken: [['v', 0.66, 0.66], ['s', 0.36, 0.68], ['s', 0.36, 0.95], ['v', 0.72, 0.95]], rund: 0.04, tag: [[0.06, 0.1], [0.5, 0.1], [0.92, 0.12], [0.93, 0.5], [0.9, 0.88]], tagBreit: 0.024, linsen: [[0.1, 0.42, 0.3, 0.86], [0.5, 0.8, 0.3, 0.86]] },
  grill: [{ unten: [0.76, 1.12], oben: [0.86, 1.86], streben: 5, rund: 0.06, strebe: 'chrom', dick: 0.022, rahmen: 'lippe' }, { unten: [0.62, 0.44], oben: [0.56, 0.62], streben: 0 }],
  nebel: [['v', 0.93, 0.52]], tafel: [0.8, 1.06],
};

/** Die Flächen des Fahrerhauses (wie models/karosserie.js karosse). */
function haus(wr, stufe) {
  const { L, half, bug, ende, VY, VD, SY, SD, HY, HD } = HAUS;
  const G = grundriss(L, half, bug, ende);
  const zeilen = (t) => {
    const c = G.bei(t);
    const v = c.nu < 0 ? c.nu * c.nu : 0;
    const h = c.nu > 0 ? c.nu * c.nu : 0;
    const s = 1 - v - h;
    c.y = SY.map((y, i) => s * y + v * VY[i] + h * HY[i]);
    c.d = SD.map((d, i) => s * d + v * VD[i] + h * HD[i]);
    return c;
  };
  const haut = new Flaeche((t, y) => {
    const c = zeilen(t);
    let k = 0;
    while (k < 7 && y > c.y[k + 1]) k++;
    const f = (y - c.y[k]) / (c.y[k + 1] - c.y[k]);
    const einzug = (D) => lerp(D[k], D[k + 1], f);
    // (hinten ist die Ecke enger als der Einzug zum Dach: Längs ihrer Rundung verschoben faltete sich das Blech dort)
    if (c.nu > 0) return [c.x * (1 - einzug(SD) / half), y, z(c.u - einzug(HD) * c.nu * c.nu)];
    const d = einzug(c.d);
    return [c.x - d * c.nx, y, z(c.u - d * c.nu)];
  }, (t) => {
    const c = G.bei(t);
    return [c.nx, 0, c.nu];
  }, 0.02, 0.022);
  return { auf: {}, p: {}, stufe, fein: stufe === 0, rund: stufe === 0 ? 3 : 0, L, half, z, G, rA: wr + 0.08, wr, axles: [RAEDER[0][0]], cl: 0.46, zeilen, haut, glasig: new Flaeche(haut.f, haut.aussen, 0.05, 0.09), innen: half - 0.42, knicke: new Set([2, 3, 5]), stellen: [] };
}

/** Dach: ein flaches Kissen von der Oberkante der Haut (Spalten C) zur Mittellinie. */
function baueDach(n, K, C, stufe) {
  const hoch = kurve([[0.9, 0.1], [1.4, 0.13], [2.34, 0.14]]);
  // t: Weg auf dem Grundriss, s: 0 am Rand, 1 in der Mitte
  const fl = new Flaeche((t, s) => {
    const [x, y, zz] = K.haut.f(t, K.zeilen(t).y[8]);
    const u = zz + TRUCK_L / 2;
    const m = min(1.9, max(0.95, u));
    return [x * (1 - s), y + hoch(m) * (1 - Math.abs(1 - s) ** 1.8), z(lerp(u, m, s))];
  }, [0, 1, 0], 0.03, 0.04);
  const S = stufe === 0 ? [0, 0.16, 0.45, 1] : [0, 0.3, 1];
  const R = C.filter((c, i) => !i || c.t - C[i - 1].t > 1e-6).map((c) => S.map((s) => {
    // (auf der Mittellinie laufen die Spalten zusammen: dort zeigt das Dach gerade nach oben)
    if (s === 1) return [...fl.f(c.t, 1), 0, 1, 0];
    const e = fl.ecke(c.t, s);
    if (c.t === 0 || c.t === K.G.lang) e[3] = 0;
    return e;
  }));
  n.gitter(R, 'lack', 0, [0, 1, 0]);
}

function fahrerhaus(n, K, stufe) {
  const { G, haut } = K;
  const nah = stufe === 0;
  K.zeilenListe = ZEILEN[stufe];
  // (unten an der Seite dunkler Kunststoff neben dem Radlauf; fern hat die Haut keinen, dort ist die Zeile halb dunkel)
  const C = baueHaut(n, K, stufe, (k, u, nx) => (k < 2 ? 'lippe' : k === 2 && nx > 0.85 ? ['lippe', 'lippe', 'lackTief'][stufe] : 'lack'));
  baueDach(n, K, C, stufe);
  const auf = K.auf.haut;
  const s = (u) => G.seite(u);
  const glas = (P, e, r, o = {}) => {
    const kl = P.map(([a, b], i) => [a + (i === 0 || i === 3 ? e : -e), b + (i < 2 ? e : -e)]);
    auf.auflegen(n, nah ? rundeck(P, r, 3) : P, 'rahmen', { ueber: 0.004, ...o });
    auf.auflegen(n, nah ? rundeck(kl, r * 0.8, 3) : kl, 'glas', { ueber: 0.007, lage: 2, ...o });
  };
  n.klein(() => {
    // Frontscheibe um die Ecken gezogen, Seitenscheiben, darunter Grill, Leuchten, Stoßfänger
    const tw = G.vorn(1.14);
    glas([[-tw, 2.05], [tw, 2.05], [tw * 0.95, 3.12], [-tw * 0.95, 3.12]], 0.035, 0.09);
    glas([[s(0.56), 2.05], [s(1.78), 2.05], [s(1.78), 3.02], [s(0.76), 3.02]], 0.03, 0.08);
    scheinwerfer(n, K, GESICHT.scheinwerfer, GESICHT.nebel);
    vorn(n, K, GESICHT);
    // Trittstufen vor dem Radlauf
    for (const y of nah ? [0.56, 1.05] : [0.56]) {
      const e = [[s(0.42), y - 0.05], [s(0.7), y - 0.05], [s(0.7), y + 0.05], [s(0.42), y + 0.05]];
      if (y > 1) auf.auflegen(n, rundeck(e, 0.02, 2), 'rahmen', { ueber: 0.003 });
      auf.auflegen(n, [[s(0.44), y - 0.04], [s(0.68), y - 0.04], [s(0.68), y - 0.015], [s(0.44), y - 0.015]], 'felge', { ueber: 0.012, lage: 2 });
    }
    leute(n, K, s);
    if (!K.fein) return;
    zeichen(n, K, 0, 1.95, 0.075);
    // Tür, Griff, Blinker an der Seite (Glas), Leiste unter der Scheibe
    const o = { ueber: 0.002 };
    auf.alle(n, band([[s(0.47), 3.08], [s(0.47), 1.5], [s(0.62), 1.2], [s(1.88), 1.2], [s(1.88), 3.08], [s(0.47), 3.08]], 0.014), 'fuge', o);
    auf.auflegen(n, rundeck([[s(1.55), 1.72], [s(1.8), 1.72], [s(1.8), 1.79], [s(1.55), 1.79]], 0.02, 2), 'rahmen', { ueber: 0.02, lage: 2 });
    auf.auflegen(n, rundeck([[s(0.5), 1.36], [s(0.62), 1.36], [s(0.62), 1.41], [s(0.5), 1.41]], 0.015, 2), 'seitenlicht', { ueber: 0.012, lage: 2 });
    wischer(n, K);
  });
  // Sonnenblende über der Scheibe
  const [, y1, z1] = haut.f(0, 3.14);
  const blende = [[z1 - 0.2, y1 - 0.04], [z1 + 0.06, y1 + 0.16], [z1 + 0.06, y1 + 0.1], [z1 - 0.18, y1 - 0.1]];
  profilkasten(n, blende, { bis: 0.98, r: 0.012, lage: 1, ohne: stufe === 2 ? [1, 2] : [] }, 'glas');
  anbauten(n, stufe);
}

/**
 * Hinter der Scheibe: zwei Sitze, das Armaturenbrett, am Steuer (links) ein Mensch, nebenan manchmal noch jemand; in
 * der mittleren Form alles eckig, in der fernen nur Jacke und Gesicht.
 */
function leute(n, K, s) {
  const { haut } = K.auf;
  const fern = K.stufe === 2;
  // (Sitz, Kleidung, Haare, Gesicht wie models/gesicht.js insassen)
  const l = [{ ueber: 0.008, lage: 3 }, { ueber: 0.0088, lage: fern ? 3 : 4 }, { ueber: 0.0104, lage: 5 }, { ueber: 0.0096, lage: fern ? 3 : 4 }];
  const rund = K.fein ? 2 : 0;
  const kasten = (x, y0, b0, b1, h, r) => rundeck([[x - b0, y0], [x + b0, y0], [x + b1, y0 + h], [x - b1, y0 + h]], r, rund);
  const kopf = (x, y, rx, ry) => (K.fein ? oval(x, y, rx, ry, 12) : kasten(x, y - ry * 0.88, rx * 0.88, rx * 0.88, ry * 1.76, 0));
  const x = 0.62;
  const beide = (u, farbe, o) => {
    n.beide(() => haut.auflegen(n, u, farbe[0], o));
    haut.auflegen(n, u, farbe[1], { ...o, links: true });
  };
  const y0 = 2.09;
  const sitz = K.fein ? [kasten(x, y0, 0.24, 0.21, 0.5, 0.07), kasten(x, y0 + 0.53, 0.12, 0.1, 0.14, 0.04)] : [kasten(x, y0, 0.25, 0.15, 0.64, 0)];
  for (const u of fern ? [] : sitz) beide(u, ['sitz', 'sitz'], l[0]);
  const seite = (P) => P.map(([u, y]) => [s(u), y]);
  beide(kasten(x, y0, 0.23, 0.15, K.fein ? 0.34 : 0.3, 0.08), ['jacke2', 'jacke'], l[1]);
  // (fern ohne Haare, die sind so dunkel wie das Glas: Das Gesicht reicht dann nur bis zu ihnen)
  beide(fern ? kasten(x, y0 + 0.334, 0.08, 0.08, 0.151, 0) : kopf(x, y0 + 0.44, K.fein ? 0.12 : 0.09, 0.12), ['gesicht2', 'gesicht'], l[3]);
  if (fern) {
    haut.auflegen(n, seite([[1.2, 2.09], [1.58, 2.09], [1.58, 2.36], [1.4, 2.4]]), 'jacke', { ...l[1], links: true });
    haut.auflegen(n, seite([[1.36, 2.41], [1.5, 2.41], [1.46, 2.6], [1.36, 2.6]]), 'gesicht', { ...l[3], links: true });
    return;
  }
  beide(kasten(x, y0 + 0.485, K.fein ? 0.126 : 0.098, 0.074, 0.1, 0.045), ['haare2', 'haare'], l[2]);
  const stickerei = (lage) => ({ ueber: l[2].ueber + (lage - 5) * 0.0008, lage });
  if (K.fein) {
    pluesch(x, y0 + 0.44, 1.15, (u, farbe, lage) => beide(u, [farbe + '2', farbe], stickerei(lage)));
    lenkrad(x, y0 + 0.1, 1.15, (u, farbe, lage) => haut.auflegen(n, u, farbe, { ...stickerei(lage), links: true }));
    n.beide(() => haut.auflegen(n, rundeck([[0.08, y0 - 0.005], [1.0, y0 - 0.005], [0.96, y0 + 0.07], [0.08, y0 + 0.07]], 0.03, 2), 'sitz', l[0]));
    haut.auflegen(n, rundeck([[0.0, y0 - 0.005], [1.0, y0 - 0.005], [0.96, y0 + 0.07], [0.0, y0 + 0.07]], 0.03, 2), 'sitz', { ...l[0], links: true });
  }
  // durch die Seitenscheibe
  haut.auflegen(n, rundeck(seite([[1.42, 2.09], [1.66, 2.09], [1.72, 2.62], [1.54, 2.62]]), 0.05, rund), 'sitz', l[0]);
  for (const [P, farbe, k] of [
    [rundeck(seite([[1.2, 2.09], [1.58, 2.09], [1.58, 2.36], [1.4, 2.4]]), 0.06, rund), 'jacke', 1],
    [kopf(s(1.44), 2.52, 0.1, 0.12), 'gesicht', 3],
    [rundeck(seite([[1.45, 2.48], [1.57, 2.42], [1.56, 2.66], [1.38, 2.68], [1.36, 2.6]]), 0.04, rund), 'haare', 2],
  ]) haut.auflegen(n, P, farbe, { ...l[k], links: true });
  if (K.fein) pluesch(s(1.44), 2.52, 1.1, (u, farbe, lage) => haut.auflegen(n, u, farbe, { ...stickerei(lage), links: true }), true);
}

function wischer(n, K) {
  const { haut } = K.auf;
  const o = { ueber: 0.016, lage: 6 };
  const P = [[0.08, 2.1], [0.45, 2.105], [0.86, 2.13]];
  n.beide(() => haut.alle(n, band(P, 0.02), 'wischer', o));
  haut.alle(n, band([[0.04, 2.1], [0.45, 2.105], [0.84, 2.13]], 0.02), 'wischer', { ...o, links: true });
}

/** Windabweiser, Seitenverkleidung und Spiegel. */
function anbauten(n, stufe) {
  const nah = stufe === 0;
  const spoiler = nah ? [[0.72, 3.46], [0.98, 3.66], [1.45, 3.85], [2.0, 3.96], [2.36, 3.98], [2.36, 3.22], [0.78, 3.22]] : [[0.72, 3.46], [1.2, 3.77], [2.36, 3.98], [2.36, 3.22], [0.78, 3.22]];
  // (einen Zentimeter breiter als die Dachkante: Sonst bleibt neben ihm ein halber Zentimeter Dach frei, der von oben als
  // helle, flimmernde Linie über der Tür steht)
  profilkasten(n, spoiler.map(([u, y]) => [z(u), y]), { bis: 1.115, r: 0.16, rund: [2, 1, 1][stufe], ohne: [spoiler.length - 2], weich: 60 }, 'lack');
  // Verkleidung bis kurz vor den Auflieger: Sie führt die Flanke des Fahrerhauses bis zum Windabweiser hinauf weiter
  // (sie beginnt in ihm, einen Zentimeter hinter dem Blech: ein schmaler Spalt an der runden Ecke. Fern beginnt sie
  // genau an der Ecke: Dort trennt die Tiefe des Bilds die beiden nicht mehr, wo sie sich überlappen)
  const V = [[1.12, 0], [2.02, 0], [3.16, 0.05], [3.42, 0.14], [3.86, 0.155]];
  const flanke = (dx, s) => V.map(([y, d], i) => [stufe === 2 ? 2.283 : 2.28, i ? 2.76 : 2.68].map((u) => [HAUS.half - 0.012 - d - dx, y, z(u), s, 0, 0]));
  const [aussen, innen] = [flanke(0, 1), flanke(0.03, -1)];
  // (fern aufgesetzt: Die Stirnwand der Plane steht nur 13 cm dahinter)
  n.gitter(aussen, 'lack', stufe === 2 ? 1 : 0, [1, 0, 0]);
  n.gitter(innen, 'lackTief', 0, [-1, 0, 0]);
  const rand = [...aussen.map((r) => r[1]), aussen[V.length - 1][0]];
  const randI = [...innen.map((r) => r[1]), innen[V.length - 1][0]];
  for (let i = 0; i < V.length; i++) {
    const o = i < V.length - 1 ? [0, 0, 1] : [0, 1, 0];
    n.quad(...[rand[i], rand[i + 1], randI[i + 1], randI[i]].map((e) => e.slice(0, 3)), 'lack', o);
  }
  // Spiegel: ein großer, darunter der für den Nahbereich
  const [x, u] = [1.42, 0.42];
  if (stufe === 2) {
    quader(n, [x + 0.03, 2.52, z(u)], [0.085, 0.36, 0.05], 'rahmen');
    return;
  }
  if (!nah) {
    quader(n, [x + 0.03, 2.66, z(u)], [0.09, 0.24, 0.055], 'rahmen');
    quader(n, [x + 0.03, 2.26, z(u)], [0.08, 0.12, 0.05], 'rahmen');
    return;
  }
  rundkasten(n, [x - 0.06, x + 0.12], [2.42, 2.9], [z(u - 0.06), z(u + 0.05)], 0.035, 'rahmen');
  rundkasten(n, [x - 0.05, x + 0.11], [2.14, 2.38], [z(u - 0.05), z(u + 0.05)], 0.03, 'rahmen');
  n.klein(() => {
    // (nur auf dem ebenen Teil der Rückseite: Breiter schaute das Glas von vorn neben dem Gehäuse hervor)
    for (const [y0, y1] of [[2.455, 2.865], [2.17, 2.35]]) n.quad(...[[-0.02, y0], [0.076, y0], [0.076, y1], [-0.02, y1]].map(([d, y]) => [x + d, y, z(u) + 0.053]), 'glasHell', [0, 0, 1], 1);
  });
  for (const y of [2.2, 2.84]) stab(n, [[1.2, y, z(u + 0.12)], [x, y, z(u)]], 0.018, 'rahmen', { enden: false });
}

// ---------------------------------------------------------------------------
// Fahrgestell

/** Mitte eines Rads quer (Breite wdt): seine Außenseite liegt bei AUSSEN. */
const radMitte = (wdt) => AUSSEN - wdt / 2;

/**
 * Fahrgestell (der Eigentümer nach der Testfahrt, 17.12.2026: „Beim LKW gibt es nur Reifen, aber kein Fahrgestell“ – die
 * Räder standen frei unter dem Rahmen, der Unterfahrschutz hing in der Luft, und zwischen den Rädern sah man unter dem
 * Wagen durch). Maße in Metern; u längs ab dem Bug.
 * - achse: halbe Kante des Achsrohrs von Rad zu Rad, an der Zugmaschine wie am Auflieger (Auflieger-Achsen sind
 *   Vierkantrohre); jede endet einen Zentimeter im Reifen.
 * - traeger: die beiden Längsträger des Aufliegers unter dem Rahmen bis ans Heck – Mitte x und halbe Breite b quer,
 *   Unterkante y0, Oberkante y1 (dort liegt der Rahmen auf), von u0 bis u1.
 * - bock: an jeder Achse des Aufliegers ein Achsbock unter dem Träger (Lenker und Luftfeder als ein Block, die Achse
 *   läuft hindurch) – halbe Breite, Unterkante, so weit vor und hinter der Achse.
 * - halter: die beiden Halter, an denen der Unterfahrschutz am Rahmen hängt – halbe Breite, Unterkante (die Oberkante
 *   des Unterfahrschutzes), von u0 bis u1.
 * - stuetze: die Stützfüße hinter der Zugmaschine, außen am Träger – Mitte quer, halbe Kante, Unterkante, Lage längs;
 *   darunter die Fußplatte (halbe Kante platte, Dicke dick).
 * - kasten: der Palettenkasten zwischen Stützen und Achsen – halbe Breite (er bleibt hinter dem Seitenschutz),
 *   Unterkante, von u0 bis u1.
 */
const FAHRGESTELL = {
  achse: 0.07,
  traeger: { x: 0.55, b: 0.07, y0: 0.6, y1: 0.97, u0: 6.35, u1: 16.4 },
  bock: { b: 0.06, y0: 0.4, vor: 0.45, hinter: 0.3 },
  halter: { b: 0.05, y0: 0.675, u0: 16.4, u1: 16.5 },
  stuetze: { x: 0.68, b: 0.06, y0: 0.34, u: 6.6, platte: 0.11, dick: 0.06 },
  kasten: { b: 1.1, y0: 0.45, u0: 8.3, u1: 10.9 },
};

/**
 * Das Fahrgestell ins Netz n. Was quer durchgeht, entsteht für beide Seiten in einem, der Rest rechts (gespiegelt).
 * Seiten, die an einem anderen Teil anliegen, fehlen (quader, ohne). Die Fernform hat weder Achsböcke noch Fußplatten
 * (auf 200 m ändern sie am Bild nichts; gemessen in tools/fernverkehr-test.mjs).
 */
function fahrgestell(n, stufe) {
  const F = FAHRGESTELL;
  const T = F.traeger;
  const mitte = (a, b) => (a + b) / 2;
  const halb = (a, b) => (b - a) / 2;
  n.beide(() => {
    // (bis einen Zentimeter hinter die Innenseite des Reifens: Dort ist sein Ende verdeckt, die Stirnseiten fehlen)
    for (const [u, r, wdt] of RAEDER) quader(n, [0, r, z(u)], [radMitte(wdt) - wdt / 2 + 0.01, F.achse, F.achse], 'rahmen', 0, 0, 'x+x-');
    const K = F.kasten;
    quader(n, [0, mitte(K.y0, T.y1), z(mitte(K.u0, K.u1))], [K.b, halb(K.y0, T.y1), halb(K.u0, K.u1)], 'lippe', 0, 0, 'y+');
  });
  quader(n, [T.x, mitte(T.y0, T.y1), z(mitte(T.u0, T.u1))], [T.b, halb(T.y0, T.y1), halb(T.u0, T.u1)], 'rahmen', 0, 0, 'y+');
  const H = F.halter;
  quader(n, [T.x, mitte(H.y0, T.y1), z(mitte(H.u0, H.u1))], [H.b, halb(H.y0, T.y1), halb(H.u0, H.u1)], 'felge', 0, 0, 'y+y-');
  const S = F.stuetze;
  quader(n, [S.x, mitte(S.y0, T.y1), z(S.u)], [S.b, halb(S.y0, T.y1), S.b], 'felge', 0, 0, 'y+');
  if (stufe > 1) return;
  quader(n, [S.x, S.y0 - S.dick / 2, z(S.u)], [S.platte, S.dick / 2, S.platte], 'felge');
  const B = F.bock;
  // (die Achsen des Aufliegers: alle hinter dem Anfang seiner Träger)
  for (const [u] of RAEDER) {
    if (u > T.u0) quader(n, [T.x, mitte(B.y0, T.y0), z(u + (B.hinter - B.vor) / 2)], [B.b, halb(B.y0, T.y0), (B.vor + B.hinter) / 2], 'rahmen', 0, 0, 'y+');
  }
}

/** Kotflügel als Bogen über dem Rad bei u (Radius r), quer von x0 bis x1, von Winkel w0 bis w1 (0 = oben, + = hinten). */
function kotfluegel(n, u, r, [x0, x1], [w0, w1], m) {
  const P = (w, rr) => [r + rr * cos(w), z(u) + rr * sin(w)];
  const R = r + 0.09;
  for (let i = 0; i < m; i++) {
    const [a, b] = [lerp(w0, w1, i / m), lerp(w0, w1, (i + 1) / m)];
    const e = (w, rr, x, s) => [x, ...P(w, rr), 0, s * cos(w), s * sin(w)];
    n.quad(e(a, R, x0, 1), e(b, R, x0, 1), e(b, R, x1, 1), e(a, R, x1, 1), 'lippe');
    n.quad(e(a, R - 0.03, x0, -1), e(b, R - 0.03, x0, -1), e(b, R - 0.03, x1, -1), e(a, R - 0.03, x1, -1), 'lippe');
    n.quad([x1, ...P(a, R)], [x1, ...P(b, R)], [x1, ...P(b, R - 0.03)], [x1, ...P(a, R - 0.03)], 'lippe', [1, 0, 0]);
  }
  for (const [w, s] of [[w0, -1], [w1, 1]]) n.quad([x0, ...P(w, R)], [x1, ...P(w, R)], [x1, ...P(w, R - 0.03)], [x0, ...P(w, R - 0.03)], 'lippe', [0, -s * sin(w), s * cos(w)]);
}

/** Rahmen, Tank und Kotflügel der Zugmaschine. */
function zugmaschine(n, stufe) {
  n.beide(() => quader(n, [0, 0.78, z(3.25)], [0.5, 0.22, 2.7], 'lippe'));
  if (stufe === 2) {
    // (bis unter den Rahmen des Aufliegers, der außen bündig mit ihm liegt)
    quader(n, [0.89, 0.705, z(3.26)], [0.31, 0.265, 0.76], 'felge');
    return;
  }
  // Tank mit Spannbändern und Deckel, dahinter der Kotflügel der Antriebsachse
  const umriss = (e) => rundeck([[0.58 - e, 0.42 - e], [1.2 + e, 0.42 - e], [1.2 + e, 1.0 + e], [0.58 - e, 1.0 + e]], 0.2, stufe === 0 ? 3 : 1);
  n.laengs(() => profilkasten(n, umriss(0), { von: z(2.5), bis: z(4.02), r: 0.03, weich: 80, rund: 1 }, 'felge'));
  if (stufe === 0) n.klein(() => {
    const [aussen, innen] = [umriss(0.01), umriss(0)];
    for (const u of [2.82, 3.62]) for (let i = 0; i < aussen.length; i++) {
      const k = (i + 1) % aussen.length;
      const [a, b] = [aussen[i], aussen[k]];
      const m = [(a[0] + b[0]) / 2 - 0.89, (a[1] + b[1]) / 2 - 0.71, 0];
      n.quad([...a, z(u)], [...b, z(u)], [...b, z(u + 0.06)], [...a, z(u + 0.06)], 'rahmen', m);
      // (die Kante zum Tank nur dort, wohin man sieht: vorn und hinten an der Außenseite)
      if (m[0] > -0.2) for (const [w, s] of [[u, -1], [u + 0.06, 1]]) n.quad([...a, z(w)], [...b, z(w)], [...innen[k], z(w)], [...innen[i], z(w)], 'rahmen', [0, 0, s]);
    }
    stab(n, [[1.09, 0.98, z(3.24)], [1.12, 1.03, z(3.24)]], 0.05, 'lippe', { n: 8 });
  });
  kotfluegel(n, 4.9, 0.52, [0.66, AUSSEN], [-1.35, 1.35], stufe === 0 ? 10 : 5);
}

/** Auflieger: Rahmen, Seitenschutz, Heck mit Leuchten und Unterfahrschutz; plane: Leisten rings um die Plane. */
function auflieger(n, K, stufe, plane) {
  const nah = stufe === 0;
  const L = TRUCK_L;
  n.beide(() => {
    // (am Schwertransport schmaler: Aus der Ferne schiene er sonst durch den Holm der Ladefläche)
    quader(n, [0, 1.12, z(9.7)], [plane ? 1.2 : 0.95, 0.15, 6.8], 'lippe');
    // Heckträger mit den Leuchten, darunter der Unterfahrschutz
    quader(n, [0, 1.06, z(16.48)], [1.24, 0.15, 0.035], 'rahmen');
    quader(n, [0, 0.6, z(16.45)], [1.2, 0.075, 0.06], 'felge');
  });
  // Leuchten auf dem Heckträger
  const g = new Grund();
  g.quad(...[[0, 0.9], [1.3, 0.9], [1.3, 1.25], [0, 1.25]].map(([x, y]) => ({ a: x, b: y, e: [x, y, z(16.515), 0, 0, 1] })));
  K.auf.rueck = g;
  n.klein(() => {
    leuchteHinten(n, K, LEUCHTE);
    if (stufe > 1) return;
    // Seitenleuchten in Orange (am Schwertransport sitzt dort der Holm der Ladefläche), am Unterfahrschutz rote Strahler
    for (let k = 0; plane && k < (nah ? 6 : 3); k++) {
      const u = 3.6 + k * (nah ? 2.4 : 4.8);
      n.quad(...[[-0.06, 1.09], [0.06, 1.09], [0.06, 1.15], [-0.06, 1.15]].map(([d, y]) => [1.262, y, z(u + d)]), 'seitenlicht', [1, 0, 0], 2);
    }
    n.quad(...[[1.02, 0.56], [1.17, 0.56], [1.17, 0.64], [1.02, 0.64]].map(([x, y]) => [x, y, z(16.515)]), 'lichtGlas', [0, 0, 1], 1);
  });
  // Seitenschutz: zwei Leisten an Pfosten (mittel ohne die Pfosten, fern eine Blende)
  if (stufe < 2) for (const y of [0.72, 0.97]) {
    if (nah) rundkasten(n, [1.2, 1.24], [y - 0.07, y + 0.07], [z(5.72), z(12.6)], 0.012, 'felge');
    else quader(n, [1.22, y, z(9.16)], [0.02, 0.07, 3.44], 'felge', 1);
  }
  if (nah) for (const u of [5.9, 8.0, 11.0, 12.4]) quader(n, [1.18, 0.92, z(u)], [0.02, 0.24, 0.035], 'rahmen');
  if (stufe === 2) quader(n, [1.22, 0.85, z(9.16)], [0.025, 0.19, 3.44], 'felge', 1);
  // Schmutzfänger hinter der letzten Achse
  if (stufe < 2) quader(n, [0.985, 0.58, z(16.41)], [0.245, 0.38, 0.008], 'lippe');
  // Kotflügel über den Achsen des Aufliegers (ohne eigenen Schatten: Er fiele in den des Aufliegers, ebenso der der Leisten)
  if (nah) n.klein(() => RAEDER.slice(2).forEach(([u, r]) => kotfluegel(n, u, r, [0.74, AUSSEN], [-0.92, 0.92], 7)));
  if (!plane) return;
  // Aluleisten rings um die Plane: unten, oben, an den vier Ecken; das Heckportal bekommt einen Rahmen
  const [x0, x1] = [1.24, 1.29];
  const leiste = (x, y, u) => quader(n, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z((u[0] + u[1]) / 2)], [(x[1] - x[0]) / 2, (y[1] - y[0]) / 2, (u[1] - u[0]) / 2], 'felge', stufe === 2 ? 1 : 0);
  n.klein(() => {
    leiste([x0, x1], [1.17, 1.3], [2.89, L + 0.02]);
    if (stufe > 1) return;
    leiste([x0, x1], [3.965, 4.04], [2.89, L + 0.02]);
    leiste([x0, x1], [1.3, 3.965], [2.89, 2.97]);
    leiste([x0, x1], [1.3, 3.965], [L - 0.06, L + 0.02]);
    n.beide(() => leiste([-x0, x0], [3.965, 4.04], [L - 0.04, L + 0.02]));
  });
  if (!nah) return;
  n.klein(() => {
    // Spanner der Plane an der unteren Leiste
    for (let k = 0; k < 11; k++) {
      const u = 3.5 + k * 1.22;
      n.quad(...[[-0.022, 1.2], [0.022, 1.2], [0.022, 1.42], [-0.022, 1.42]].map(([d, y]) => [1.296, y, z(u + d)]), 'rahmen', [1, 0, 0], 2);
    }
    // Scharniere des Heckportals
    for (const y of [1.55, 2.3, 3.05, 3.8]) n.quad(...[[1.13, -0.03], [1.27, -0.03], [1.27, 0.03], [1.13, 0.03]].map(([x, d]) => [x, y + d, z(L) + 0.026]), 'felgeTief', [0, 0, 1], 2);
  });
}

/** Leuchten des Aufliegers: außen das Rücklicht, daneben Blinker, Bremslicht und Rückfahrlicht. */
const LEUCHTE = {
  auf: 'rueck', ecken: [[0.62, 0.97], [1.2, 0.97], [1.2, 1.15], [0.62, 1.15]], rund: 0.03,
  band: [[[[0.78, 0.5], [0.96, 0.5]], 0.11]], bremse: [[0.28, 0.5, 0.18, 0.82]], blinker: [[0.53, 0.75, 0.18, 0.82]], rueckfahr: [[0.05, 0.25, 0.18, 0.82]],
};

/**
 * Der ganze Zug ohne Plane in einer Form (stufe 0 nah, 1 mittel, 2 fern): { K, geo, tafel (Ort der Kennzeichen), blinker
 * [links, rechts] }. schwer: mit Tieflader statt Aufbau.
 */
export function sattelzugBau(stufe, { schwer = false } = {}) {
  const n = new Netz();
  const K = haus(RAEDER[0][1], stufe);
  fahrerhaus(n, K, stufe);
  zugmaschine(n, stufe);
  auflieger(n, K, stufe, !schwer);
  fahrgestell(n, stufe);
  // (fern hat die Haut keine Radläufe: Das Vorderrad sitzt davor)
  RAEDER.forEach(([u, r, wdt], i) => rad(n, { x: stufe === 2 && !i ? HAUS.half + 0.015 : AUSSEN, r, z: z(u), stufe, breit: wdt, felge: { art: 'lkw', tief: i === 1 ? 0.17 : 0.05 } }));
  const [yv, yh] = GESICHT.tafel;
  const tafel = { vorn: [yv, K.haut.f(0, yv)[2] - 0.012], hinten: [yh, z(16.515) + 0.012] };
  if (stufe === 2) tafeln(n, tafel);
  n.spiegeln();
  const geo = n.fertig(schatten);
  return { K, geo, tafel, blinker: [blinker(K, -1, stufe), blinker(K, 1, stufe)] };
}

function blinker(K, s, stufe) {
  const n = new Netz();
  const [r, e] = [K.auf.rueck, LEUCHTE.ecken];
  if (stufe > 0) {
    blinkerWeit(n, K, GESICHT.scheinwerfer, [r, e, z(16.56)], stufe);
    return n.einzeln(s);
  }
  blinkerVorn(n, K, GESICHT.scheinwerfer);
  const [a, b] = [lerp(e[0][0], e[1][0], 0.53), lerp(e[0][0], e[1][0], 0.75)];
  r.auflegen(n, rundeck([[a, 1.0], [b, 1.0], [b, 1.12], [a, 1.12]], 0.02, 2), 'blinker', { ueber: 0.014, lage: 0 });
  const t = (u) => K.G.seite(u);
  K.auf.haut.auflegen(n, rundeck([[t(0.49), 1.35], [t(0.63), 1.35], [t(0.63), 1.42], [t(0.49), 1.42]], 0.015, 2), 'blinker', { ueber: 0.018, lage: 0 });
  return n.einzeln(s);
}

/** Nähe zum Boden: unter dem Wagen dunkler, unter dem Auflieger fast schwarz. */
const schatten = (x, y, zz, nx, ny, nz, teil) => {
  if (teil === 'licht' || teil === 'linse' || teil === 'tagfahr') return 0;
  const t = max(0, min(1, (1.1 - y) / 0.9));
  return min(0.6, 0.38 * t * t + (ny < -0.3 ? 0.3 : 0));
};

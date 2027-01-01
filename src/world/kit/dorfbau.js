// Bauteile der Häuser am Straßenrand (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das Spiel, damit
// es nicht langweilig wird.“, „Wenn du Städte oder Dörfer optimierst, sieh dir bitte vorher das Original an“): Bis dahin
// standen von der Nordsee bis Texas dieselben bunten Häuser mit derselben Kirche neben der Straße. Hier steht, woraus ein
// Hof besteht: Wände aus Putz, Backstein, Bruchstein, Holz oder Fachwerk, Sattel-, Krüppelwalm- und Mansarddächer aus
// Ziegeln, Schiefer oder Reet, Tore, Gauben, Lauben. Die Häuser selbst stehen in dorfhaeuser.js, die Kirchen in
// dorfkirchen.js, was in welcher Gegend steht in xxl/dorf.js.
//
// Gebaut wird mit dem Bau der Orte (citycore.js). Gezeichnet wird aber jedes Haus als Instanz, viele auf einmal: Alles liegt
// deshalb in EINER Geometrie ohne Bildkoordinaten, in drei Formen (nah, mittel, fern; rowcull.js). Das Attribut fenster sagt,
// was eine Ecke ist (dorfstoff.js): WAND nimmt die Farbe der Instanz an, DACHTON schwankt von Haus zu Haus, ab 1 steht die
// Nummer der Scheibe (nachts brennt in manchen Licht), unter 0 leuchtet sie immer, 0 bleibt, wie es gebaut ist.
//
// Ein Haus steht mit der Mitte seines Grundrisses im Ursprung und schaut mit der Front nach +z.
import * as THREE from 'three';
import { Bau, PAL, CITY, mix, dachbelag, glasV } from './citycore.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, REET, STEIN } from './palette.js';
import { stil } from './stil.js';
import { fuse, formen } from './shapes.js';
import { arch } from './haus-bau.js';
import { ohneWurf } from '../../util.js';
import { BACKSTEIN, BRUCHSTEIN, QUADER, DACH, formWert, weichheit } from '../../curve.js';

export { arch, archWin, clock, onion, weathercock } from './haus-bau.js';
export { PAL, CITY, BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, REET, STEIN, mix };

const SALZ = 322; // (Nummern der Fenster, DorfBau.merke)
/** Kennzahlen des Attributs fenster (dorfstoff.js). */
export const WAND = 0.25;
export const DACHTON = 0.5;

const SOFFIT = 0x7d7064; // Untersicht der Dächer wie an den Häusern der Orte
const RUND = 0.14; // Radius der Hausecken
const KANTE = 0.03; // … am Fachwerk und an Eckquadern: Die Hölzer standen vor der runden Ecke in der Luft (R84-A158)
const GLASFERN = mix(PAL.glassDark, 0x4a5868, 0.35);
const GLAS_AB_V = glasV(0) - 1e-7;
/** Neutral: Die Farbe der Instanz steht darin so, wie sie ist. */
export const HELL = 0xffffff;

/**
 * So viel weiter (m) steht in der Mittel- und in der Fernform vor der Wand, was auf ihr liegt: Fenster, Türen, Fachwerk,
 * Uhren. Der Tiefenpuffer trennt auf 300 m Flächen erst ab gut 2 cm, auf 600 m ab 9 cm: Mit den 1,5 cm der Nahform schlug
 * dort die Wand durch, und das Haus flimmerte (Testfahrt 24.12.2026; tools/dorf-test.mjs).
 */
const LUFT = [0, 0.05, 0.12];

/**
 * Was höher als HOCH (m) beginnt, und jedes Dach bekommt aus der Nähe eine Unterseite (citycore.js Bau.hoch, wie an den Wahrzeichen):
 * Der Fahrer schaut von unten zu ihm hinauf und sah zwischen Traufe und Mauer durch Kuppeln, Helme und Kegel in den Himmel
 * (Code-Audit 11, R84-A158).
 */
const HOCH = 1.2;
/** Höher als so (m) liegt keine Schwelle über dem Boden: Eine Tür darüber geht auf einen Balkon, dorthin führt keine Stufe. */
const SCHWELLE = 1.3;
/** So weit (m) steht das Blatt eines Tors vor seiner Wand, das am Boden beginnt: Der Sockel ragt 5 bis 6 cm vor. */
const VORM_SOCKEL = 0.07;

/**
 * Bau für eine der Formen (stufe 0 nah, 1 mittel, 2 fern, −1 ganz nah: nur die Zäune), der sich die Scheiben merkt und wo es
 * hineingeht.
 */
export class DorfBau extends Bau {
  constructor(stufe) {
    super({ lod: stufe > 0 ? 1 : 0, hoch: HOCH });
    this.luft = LUFT[stufe] ?? 0;
    this.weit = stufe === 2;
    this.fein = stufe < 0;
    this.scheiben = [];
    this.eingaenge = []; // [Art 'tuer' | 'tor', x, z, Richtung nx, nz, Breite] im Grundriss
  }

  /** Bei (x, z) geht es durch eine Tür oder ein Tor hinein (dorfbauten.js EINGANG: dorthin führt der Weg von der Straße). */
  geht(art, x, w) {
    const e = this.m.elements;
    this.eingaenge.push([art, e[0] * x + e[12], e[2] * x + e[14], e[8], e[10], w]);
    return this;
  }

  /**
   * Tür wie im Bau der Orte; o.steps: Stufen vom Boden bis zur Schwelle (o.y), keine höher als 30 cm. Ein Block in einem Stück war an
   * manchem Haus 60 cm hoch.
   */
  door(x, w, h, col, { steps = false, ...o } = {}) {
    const y = o.y ?? 0;
    if (y < SCHWELLE) this.geht('tuer', x, w);
    super.door(x, w, h, col, o);
    if (!steps || this.lod) return this;
    const n = Math.min(3, Math.max(1, Math.ceil(y / 0.3)));
    // (die oberste 1 cm unter der Schwelle: Auf gleicher Höhe flimmerte sie mit der Oberkante des Sockels)
    for (let i = 0; i < n; i++) this.F.box(x, 0, 0.12 + 0.23 * i, w + 0.5, ((y - 0.01) * (n - i)) / n, 0.24, PAL.stone, { skip: 'kb' });
    return this;
  }

  /**
   * Fenster wie im Bau der Orte; in der Fernform nur die Scheibe, um den Rahmen heller. Seine Nummer hängt an seinem Ort im
   * Haus: So brennt in jeder Form dasselbe Licht. o.shop: leuchtet immer.
   */
  win(x, y, w, h, o = {}) {
    const von = this.G.ecken;
    if (this.weit) this.G.rect(x, y - 0.05, 0.05, w + 0.12, h + 0.1, mix(GLASFERN, o.frame ?? PAL.frame, 0.34), { glas: 0 });
    else super.win(x, y, w, h, o);
    // (die Giebel eines Dorfs sieht man von der Straße zuerst: Auch dort haben die Fenster Sprossen)
    if (this.lod === 0 && o.flat && o.cross) {
      const f = o.frame ?? PAL.frame;
      this.G.rect(x, y, 0.021, 0.05, h, f);
      if (o.cross > 1) this.G.rect(x, y + h * 0.58, 0.021, w, 0.05, f);
    }
    return this.merke(von, x, y, o.shop);
  }

  /**
   * Was seit der Ecke von in b.G liegt, ist die Scheibe bei (x, y) mit allem, was in ihr hängt. Ihre Nummer folgt aus der Stelle, nah und fern dieselbe;
   * nach ihr brennt dort Licht (dorfstoff.js). SALZ streut die Nummern so, dass in keinem Haus mit acht oder mehr Fenstern alle zusammen an- oder ausgehen.
   */
  merke(von, x, y, immer = false) {
    const e = this.m.elements;
    const [X, Y, Z] = [0, 1, 2].map((k) => e[k] * x + e[4 + k] * y + e[12 + k]);
    const nr = 1 + (((Math.round(X * 2.3) * 73856093) ^ (Math.round(Y * 1.7) * 19349663) ^ (Math.round(Z * 2.9) * 83492791) ^ SALZ) >>> 0) % 97;
    this.scheiben.push([von, this.G.ecken, immer ? -1 : nr]);
    return this;
  }

  /** Wie im Bau der Orte; was auf einer Wand liegt (gloss), rückt dabei um LUFT von ihr weg, Schicht für Schicht gleich. */
  done(o) {
    const g = super.done(o);
    if (g.gloss && this.luft) {
      const P = g.gloss.attributes.position.array;
      const N = g.gloss.attributes.normal.array;
      for (let i = 0; i < P.length; i++) P[i] += N[i] * this.luft;
    }
    return g;
  }
}

// --- Wände -------------------------------------------------------------------------------------------------------------
const MAUERWERK = { backstein: BACKSTEIN, bruch: BRUCHSTEIN, quader: QUADER };
/** fn baut Wände in dieser Farbe aus art: 'putz', 'backstein', 'bruch', 'quader', 'schiefer' (Behang), 'holz', 'fachwerk'. */
export function gemauert(b, art, farbe, fn) {
  if (MAUERWERK[art]) b.mauerwerk([farbe], fn, MAUERWERK[art]);
  else if (art === 'schiefer') b.organisch(fn, DACH);
  else fn();
}
/** Eimer und Farbe einer Wand: ohne eigene Farbe färbt sie die Instanz. */
export const eimer = (b, col) => (col === undefined ? [b.T, HELL] : [b.F, col]);

/** Ein Geschoss über dem Rechteck w × d (Front bei z = 0) von y0 bis y1. o: art, col, oben (das letzte unter dem Dach), k, kantig (Ecken). */
export function geschoss(b, w, d, y0, y1, { art = 'putz', col, oben = true, k = 1, kantig = false } = {}) {
  const [P, c] = eimer(b, col);
  const h = y1 - y0;
  gemauert(b, art, c, () => {
    if (b.weit) P.box(0, y0, -d / 2, w, h, d, c, { skip: 'tb', k, g: [0.9, 1.02] });
    else if (art === 'bruch') P.box(0, y0, -d / 2, w, h, d, c, { skip: 'tb', k, g: [0.92, 1.02] });
    else {
      const [prof, ks] = h > 1.2 ? [[[0, 0], [0, 0.5], [0, h - 0.5], [0, h]], [0.82, 0.98, 1.04, oben ? 0.72 : 0.96]] : [[[0, 0], [0, h]], [0.9, 1]];
      P.rbox(0, y0, -d / 2, w, h, d, kantig ? KANTE : RUND, c, { prof, ks: ks.map((v) => v * k), top: false, seg: b.lod || kantig ? 1 : 2 });
    }
  });
}

/** Schattenfugen einer Bretterwand (Wandebene z = 0) von y0 bis y1; senkrecht: stehende Bretter. */
export function bretter(b, len, y0, y1, col, { senkrecht = false, weit = 0.3 } = {}) {
  if (b.lod) return;
  const [P, c] = eimer(b, col);
  if (senkrecht) {
    const n = Math.round((len - 2 * RUND) / weit);
    for (let i = 1; i < n; i++) P.rect(-len / 2 + RUND + ((len - 2 * RUND) * i) / n, y0, 0.008, 0.035, y1 - y0, c, { k: 0.8 });
  } else for (let y = y0 + weit; y < y1 - 0.1; y += weit) P.rect(0, y, 0.008, len - 2 * RUND, 0.035, c, { k: 0.8 });
}

/**
 * Fachwerk auf einer Wand der Breite len von y0 bis y1. offen: Öffnungen [{ x, w, y, h }], zwischen denen die Ständer stehen.
 * art: 'gitter' (Norden, Siegerland: ein Netz aus Ständern und Riegeln) oder 'mann' (Hessen, Franken, Elsass: weniger Hölzer,
 * dafür Streben an den Ecken). grob: Seiten, die man seltener sieht. Von weitem sind es halb so viele, dafür breitere Balken.
 */
export function fachwerk(b, len, y0, y1, offen, { col = PAL.timber, art = 'gitter', grob = false } = {}) {
  if (b.weit) return;
  const { G } = b;
  const fern = b.lod > 0;
  const t = fern ? 0.24 : 0.17;
  const z = fern ? 0.005 : 0.012; // (in der mittleren Form kommt LUFT dazu)
  const hw = len / 2 - RUND * 0.4;
  const balken = (ax, ay, bx, by) => {
    const l = Math.hypot(bx - ax, by - ay);
    const nx = ((ay - by) / l) * (t / 2);
    const ny = ((bx - ax) / l) * (t / 2);
    G.quad([ax - nx, ay - ny, z], [bx - nx, by - ny, z], [bx + nx, by + ny, z], [ax + nx, ay + ny, z], col);
  };
  balken(-hw, y0 + t / 2, hw, y0 + t / 2);
  balken(-hw, y1 - t / 2, hw, y1 - t / 2);
  const weit = fern || grob ? (art === 'gitter' ? 2.1 : 2.8) : art === 'gitter' ? 1.2 : 1.7;
  const [u, o] = [y0 + t, y1 - t];
  const felder = [];
  let a = t / 2 - hw;
  const fuelle = (e) => {
    const n = Math.max(1, Math.round((e - a) / weit));
    for (let i = 0; i < n; i++) felder.push([a + ((e - a) * i) / n, a + ((e - a) * (i + 1)) / n, null]);
    a = e;
  };
  for (const q of [...offen].sort((p, r) => p.x - r.x)) {
    const r = q.w / 2 + 0.11 + t / 2;
    if (q.x - r > a + 0.3) fuelle(q.x - r);
    felder.push([Math.max(a, q.x - r), q.x + r, q]);
    a = q.x + r;
  }
  if (hw - t / 2 > a + 0.3) fuelle(hw - t / 2);
  const mitte = (u + o) / 2;
  felder.forEach(([x0, x1, q], i) => {
    balken(x0, u, x0, o);
    if (q) {
      if (fern) return;
      if (q.y - 0.11 > u + 0.25) balken(x0 + t / 2, q.y - 0.11 - t / 2, x1 - t / 2, q.y - 0.11 - t / 2);
      if (q.y + q.h + 0.11 < o - 0.25) balken(x0 + t / 2, q.y + q.h + 0.11 + t / 2, x1 - t / 2, q.y + q.h + 0.11 + t / 2);
      return;
    }
    const rand = i === 0 || i === felder.length - 1;
    if (art === 'gitter') {
      for (const y of fern || grob ? [mitte] : [u + (o - u) * 0.33, u + (o - u) * 0.67]) balken(x0 + t / 2, y, x1 - t / 2, y);
      if (rand && !fern) balken(i ? x0 : x1, u, i ? x1 : x0, u + (o - u) * 0.67);
    } else {
      balken(x0 + t / 2, u + (o - u) * 0.6, x1 - t / 2, u + (o - u) * 0.6);
      if (rand || (!fern && !grob && i % 3 === 1)) {
        balken(i ? x0 : x1, u, i ? x1 : x0, o);
        if (!fern && rand) balken(i ? x1 : x0, u, i ? x0 : x1, u + (o - u) * 0.6);
      }
    }
  });
  balken(hw - t / 2, u, hw - t / 2, o);
}

/** Fachwerk im Giebel über der Höhe y0: halbe Breite S am Fuß, Dachhöhe rh, oben bei Anteil bis abgeschnitten (Krüppelwalm). */
export function fachwerkGiebel(b, S, y0, rh, bis, offen, { col = PAL.timber, art = 'gitter' } = {}) {
  if (b.weit) return;
  const { G } = b;
  const fern = b.lod > 0;
  const t = fern ? 0.24 : 0.17;
  const z = fern ? 0.005 : 0.012; // (in der mittleren Form kommt LUFT dazu)
  const steil = rh / S;
  const rand = 0.3 * Math.hypot(1, 1 / steil); // so weit bleiben die Hölzer unter der Dachplatte
  const halb = (y) => Math.max(0, S - (y - y0) / steil - rand);
  const frei = (x0, x1, ya, yb) => !offen.some((q) => x1 > q.x - q.w / 2 - 0.1 && x0 < q.x + q.w / 2 + 0.1 && yb > q.y - 0.1 && ya < q.y + q.h + 0.1);
  const hoch = rh * bis;
  const reihen = Math.max(1, Math.round(hoch / (fern ? 2.2 : 1.35)));
  const riegel = (y, x0, x1) => G.quad([x0, y - t / 2, z], [x1, y - t / 2, z], [x1, y + t / 2, z], [x0, y + t / 2, z], col);
  for (let i = 0; i < reihen; i++) {
    const ya = y0 + (hoch * i) / reihen + (i ? 0 : t / 2);
    const yb = y0 + (hoch * (i + 1)) / reihen;
    const q = halb(ya + t);
    if (q < 0.5) break;
    // (vor einem Fenster ist er unterbrochen: Er lag in der Ebene der Scheibe und flimmerte in ihr, R84-A160)
    let links = -q;
    for (const f of offen.filter((v) => ya + t / 2 > v.y - 0.08 && ya - t / 2 < v.y + v.h + 0.08).sort((u, v) => u.x - v.x)) {
      if (f.x - f.w / 2 - 0.08 > links + 0.1) riegel(ya, links, Math.min(q, f.x - f.w / 2 - 0.08));
      links = Math.max(links, f.x + f.w / 2 + 0.08);
    }
    if (q > links + 0.1) riegel(ya, links, q);
    // Ständer dieser Reihe, von der Mitte nach außen; wo sie unter die Schräge kämen, sind sie zu Ende
    const w = halb(yb) - t;
    const n = Math.max(0, Math.floor((w * 2) / (fern ? 2.4 : art === 'gitter' ? 1.2 : 1.8)));
    for (let k = 0; k <= n; k++) {
      const x = n ? -w + (2 * w * k) / n : 0;
      if (w > 0.2 && frei(x - t / 2, x + t / 2, ya, yb)) G.quad([x - t / 2, ya, z], [x + t / 2, ya, z], [x + t / 2, yb, z], [x - t / 2, yb, z], col);
    }
  }
}

// --- Tore, Türen, Öffnungen --------------------------------------------------------------------------------------------
/**
 * Tor mit zwei Flügeln aus Brettern in der Wandebene: Mitte x, Schwelle y, w × h. o: bogen (Rundbogen), rahmen (Farbe von
 * Gewände oder Zarge), offen (dunkle Durchfahrt statt Flügeln), blatt (Farbe schmaler Bretter darauf). Beginnt es am Boden, steht
 * sein Blatt vor dem Sockel des Hauses: Der lief sonst aus der Nähe quer durch das Tor (Code-Audit 11, R84-A157).
 */
export function tor(b, x, y, w, h, col, { bogen = false, rahmen, offen = false, r = 0.2 } = {}) {
  const { G } = b;
  if (y < 0.6 && w > 1.8) b.geht('tor', x, w);
  const c = offen ? mix(CITY.ink, PAL.timber, 0.3) : col;
  if (b.weit) {
    G.rect(x, y, 0.06, w, bogen ? h - w * 0.12 : h, c);
    return;
  }
  const fern = b.lod > 0;
  const n = fern ? 6 : 10;
  const eck = (q, H) => [[x - q, y], [x + q, y], [x + q, y + H], [x - q, y + H]];
  const innen = bogen ? arch(x, w, y, h, n) : eck(w / 2, h);
  if (rahmen !== undefined) {
    const aussen = bogen ? arch(x, w + 2 * r, y, h + r, n) : eck(w / 2 + r, h + r);
    G.extrude(aussen, 0, fern ? 0.045 : 0.09, rahmen, { caps: 'f', holes: [innen], sides: !fern });
  }
  const z = fern ? 0.04 : y < 0.3 ? VORM_SOCKEL : 0.03;
  // (ohne Gewände hat das Blatt eine Kante, sonst hinge es von der Seite gesehen vor der Wand)
  const kante = !fern && !offen && rahmen === undefined;
  G.extrude(innen, kante ? 0 : z - 0.001, z, c, { caps: 'f', sides: kante, g: offen ? [1, 0.7] : [0.84, 1.05] });
  if (fern || offen) return;
  const dunkel = mix(col, CITY.ink, 0.32);
  const R = w / 2;
  const hoehe = (q) => (bogen ? h - R + Math.sqrt(Math.max(0, R * R - (q - x) ** 2)) : h);
  for (let q = x - R + 0.3; q < x + R - 0.15; q += 0.3) if (Math.abs(q - x) > 0.12) G.rect(q, y, z + 0.004, 0.03, hoehe(q) - 0.03, dunkel);
  G.rect(x, y, z + 0.006, 0.07, h - 0.04, mix(col, CITY.ink, 0.5));
  for (const s of [-1, 1]) for (const q of [0.16, 0.62]) G.rect(x + s * R * 0.5, y + h * q, z + 0.008, R * 0.9, 0.09, dunkel);
}

/**
 * Öffnungen eines Geschosses nach einem Muster, je Zeichen ein Feld: F Fenster, f kleines Fenster, T Haustür, G Tor,
 * B Bogentor, D dunkle Durchfahrt, L Luke, . nichts. Ein Tor nimmt sich seine Breite, den Rest teilen die anderen Felder
 * gleichmäßig. fen, tuer, tore: Maße und Farben. Ergebnis: was offen ist.
 */
export function oeffnungen(b, len, y0, h, muster, { fen = {}, tuer = {}, tore = {}, vorn = true, traufe = Infinity } = {}) {
  const offen = [];
  const gross = [...muster].filter((q) => 'GBD'.includes(q)).length;
  const klein = muster.length - gross;
  const torfeld = klein ? Math.min((tore.w ?? 3) + 0.7, (len / muster.length) * 3) : len / gross;
  const feld = klein ? (len - gross * torfeld) / klein : 0;
  let xf = -len / 2;
  [...muster].forEach((art, i) => {
    const breit = 'GBD'.includes(art) ? torfeld : feld;
    const x = xf + breit / 2;
    xf += breit;
    if (art === 'F' || art === 'f') {
      const luke = art === 'f';
      // (im äußersten Feld bleiben sie auf dem ebenen Teil der Wand: Daneben ist die Ecke rund, und sie hingen davor)
      const rand = i === 0 || i === muster.length - 1 ? 0.12 : 0;
      const w = luke ? 0.62 : Math.min(fen.w ?? 1, breit - 0.4 - rand);
      let hoch = Math.min(luke ? 0.62 : fen.h ?? 1.25, h - 0.75);
      let y = y0 + (luke ? h * 0.52 : Math.max(0.55, (h - hoch) * 0.56));
      // Unter einer tiefen Traufe rückt es nach unten und wird niedriger, wo auch das nicht reicht: An Häusern mit Reet oder
      // Stroh verdeckte das Dach sonst mehr als die Hälfte (R84-A158)
      if (y + hoch - traufe > 0.2 * hoch) {
        y = Math.max(y0 + 0.5, traufe - hoch);
        hoch = Math.max(0.6, Math.min(hoch, traufe - y));
      }
      b.win(x, y, w, hoch, {
        frame: fen.rahmen, cross: luke ? 0 : fen.kreuz ?? 2, flat: !vorn, sillCol: fen.bank,
        shutter: luke ? undefined : fen.laden, shutterW: fen.ladenB ?? Math.min(w / 2, breit / 2 - w / 2 - 0.17 - rand),
        flowers: vorn && !luke && !b.lod && fen.blumen ? fen.blumen[i % fen.blumen.length] : 0,
      });
      offen.push({ x, w: w + (luke || !fen.laden ? 0 : 0.2), y, h: hoch });
    } else if (art === 'T') {
      const w = tuer.w ?? 1.05;
      if (b.weit) b.G.rect(x, y0, 0.05, w, 2.1, tuer.col ?? PAL.door[3]);
      else b.door(x, w, 2.1, tuer.col ?? PAL.door[3], { y: y0, frame: tuer.rahmen ?? fen.rahmen, steps: tuer.stufen !== false && y0 > 0.15 && y0 < SCHWELLE, light: tuer.licht && h > 2.7 && traufe > y0 + 2.4 });
      offen.push({ x, w, y: y0, h: 2.1 });
    } else if ('GBD'.includes(art)) {
      const w = Math.min(tore.w ?? 3, breit - 0.4);
      // (unter einer Traufe bleibt auch sein Rahmen unter der Dachhaut: Am Langgevelhaus schaute er oben aus dem Reet)
      const hoch = tore.hoch ? tore.h ?? 3.4 : Math.min(tore.h ?? 3, h - 0.15 - (traufe < Infinity && tore.rahmen !== undefined ? 0.2 : 0));
      const unten = tore.y ?? 0.02;
      tor(b, x, unten, w, hoch + y0 - unten, tore.col ?? HOLZ.braun, { bogen: art !== 'G', rahmen: tore.rahmen, offen: art === 'D' });
      offen.push({ x, w: w + 0.2, y: y0, h: hoch });
    } else if (art === 'L') {
      tor(b, x, y0 + h * 0.18, 1.3, Math.min(1.6, h * 0.66), tore.col ?? HOLZ.braun, { rahmen: tore.rahmen, r: 0.12 });
      offen.push({ x, w: 1.4, y: y0 + h * 0.18, h: 1.6 });
    }
  });
  return offen;
}

// --- Dächer -------------------------------------------------------------------------------------------------------------
/** Teil und Farbe einer Dachfläche: Das Hauptdach (col undefined) färbt das Haus (dach in dorfhaeuser.js), anderes ist fest. */
const deckung = (b, col) => (col === undefined ? [b.R, HELL, 0] : [b.F, col, dachbelag(col)]);

/**
 * Dach mit First längs z über dem Rechteck w × d um (0, z), Traufe bei H, rh hoch, an den Enden (o.enden: 'f' vorn, 'k' hinten)
 * um den Anteil kw der Höhe abgewalmt (Krüppelwalm). kw = 0: ein Satteldach. o: oe, og Überstand an Traufe und Giebel, t Dicke, col, tief.
 */
export function krueppelwalm(b, w, d, z, H, rh, { kw = 0.4, enden = 'fk', oe = 0.5, og = 0.4, t = 0.24, col, tief, first = true } = {}) {
  const [P, c, art] = deckung(b, col);
  const { F } = b;
  const S = w / 2;
  const steil = rh / S;
  const L = d / 2 + og;
  const ye = H - oe * steil + 0.07;
  const yr = H + rh + 0.07;
  const xk = S * kw;
  const yk = yr - xk * steil;
  const m = tief ?? xk * 0.8;
  const [mf, mk] = ['f', 'k'].map((e) => (kw && enden.includes(e) ? m : 0));
  const xf = mf ? xk : 0;
  const xh = mk ? xk : 0;
  b.at(0, 0, z, 0, () => {
    b.mirror(() => {
      const A = [S + oe, ye, L];
      const B = [S + oe, ye, -L];
      const oben = [...(mk ? [[xh, yk, -L]] : []), [0, yr, mk - L], [0, yr, L - mf], ...(mf ? [[xf, yk, L]] : [])];
      const tiefer = (p) => [p[0], p[1] - t, p[2]];
      b.dach(() => {
        P.poly([A, B, ...oben], c, { g: [0.84, 1.05] });
        for (const [an, y, s] of [[mf, L, 1], [mk, -L, -1]]) {
          if (!an) continue;
          const [p, q, r] = [[0, yk, y], [xk, yk, y], [0, yr, y - s * an]];
          if (s > 0) P.tri(p, q, r, c, { k: 1 });
          else P.tri(q, p, r, c, { k: 0.96 });
        }
      }, art);
      // Stirn an der Traufe, am Ortgang und an der Traufe des kleinen Walms
      P.quad(tiefer(A), tiefer(B), B, A, c, { k: 0.8 });
      const vorn = mf ? [xk, yk, L] : [0, yr, L];
      const hinten = mk ? [xk, yk, -L] : [0, yr, -L];
      P.quad(tiefer(A), A, vorn, tiefer(vorn), c, { k: 0.86 });
      P.quad(B, tiefer(B), tiefer(hinten), hinten, c, { k: 0.86 });
      if (mf) P.quad(tiefer([0, yk, L]), tiefer(vorn), vorn, [0, yk, L], c, { k: 0.8 });
      if (mk) P.quad(tiefer(hinten), tiefer([0, yk, -L]), [0, yk, -L], hinten, c, { k: 0.8 });
      if (!b.weit) F.poly([tiefer(A), ...oben.map(tiefer).reverse(), tiefer(B)], SOFFIT);
    });
    if (b.lod === 0 && first) {
      const dick = col === REET || t > 0.4 ? 0.2 : 0.1;
      P.rod([0, yr - 0.03, mk - L - (mk ? 0 : 0.03)], [0, yr - 0.03, L - mf + (mf ? 0 : 0.03)], dick, c, { seg: 6, caps: true, k: 0.84 });
    }
  });
}

/** Mansard- oder Scheunendach mit Knick (gambrel) und First längs z: unten steil bis zur Höhe knick · rh, dort halb × S breit. */
export function knickdach(b, w, d, z, H, rh, { knick = 0.6, halb = 0.62, oe = 0.4, og = 0.4, t = 0.18, col } = {}) {
  const [P, c, art] = deckung(b, col);
  const S = w / 2;
  const L = d / 2 + og;
  const [ye, yk, yr] = [H - 0.12, H + rh * knick + 0.07, H + rh + 0.07];
  const xk = S * halb;
  const prof = [[-S - oe, ye], [-xk - 0.1, yk], [0, yr], [xk + 0.1, yk], [S + oe, ye], [S + oe, ye - t], [xk + 0.05, yk - t * 1.2], [0, yr - t], [-xk - 0.05, yk - t * 1.2], [-S - oe, ye - t]];
  b.at(0, 0, z, 0, () => {
    b.dach(() => P.extrude(prof, -L, L, c, { g: [0.84, 1.05], crease: 2, down: SOFFIT, downTo: b.F }), art);
  });
}

/**
 * Pultdach von x0 bis x1, das nach +z fällt: vorn die Oberkante bei [z, y], hinten bei [z, y], t dick, mit Stirn und Untersicht. Ein Blatt ohne
 * Dicke verschwand, sobald das Auge in seiner Ebene lag, am Streckhof rund 6 m vor den Pfeilern (R84-A166).
 */
export function pultdach(b, x0, x1, [zv, yv], [zh, yh], { t = 0.14, col } = {}) {
  const [P, c, art] = deckung(b, col);
  b.at(0, 0, 0, Math.PI / 2, () => b.dach(() => P.extrude([[-zv, yv - t], [-zh, yh - t], [-zh, yh], [-zv, yv]], x0, x1, c, { crease: 2, down: SOFFIT, downTo: b.F }), art));
}

/** So viel höher als die Traufe H liegt die Untersicht eines knickdach (halb 0.6, knick 0.62) über der Mauer, halbe Breite S. */
const knickUnter = (S, rh, { oe = 0.4, t = 0.18 } = {}) => (oe * (rh * 0.62 + 0.19 - 0.2 * t)) / (S * 0.4 + oe - 0.05) - 0.12 - t;

/** Giebelwand als Vieleck: halbe Breite S, Traufe H, Dach rh, oben beim Anteil bis abgeschnitten. */
const giebelform = (S, H, rh, bis) => (bis >= 1 ? [[-S, H], [S, H], [0, H + rh]] : [[-S, H], [S, H], [S * (1 - bis), H + rh * bis], [S * (bis - 1), H + rh * bis]]);

/** fn baut einen Baukörper, dessen Mitte bei (x, z) liegt, um ry gedreht; gibt zurück, was fn zurückgibt. */
export function teil(b, x, z, ry, fn) {
  let m;
  b.at(x, 0, z, ry, () => {
    m = fn();
  });
  return m;
}

/** Hofmauer in der Ebene z = 0 von x0 bis x1, h hoch, t stark, mit Abdeckung. */
export function mauer(b, x0, x1, h, { t = 0.4, art, col, deckel = DECKE.rot } = {}) {
  const [P, c] = eimer(b, col);
  gemauert(b, art, c, () => P.box((x0 + x1) / 2, 0, -t / 2, x1 - x0, h, t, c, { skip: 'tb', g: [0.88, 1] }));
  b.F.box((x0 + x1) / 2, h, -t / 2, x1 - x0, 0.14, t + 0.24, deckel, { skip: '' });
}

/** Ring aus vier Flügeln um einen Innenhof: Außenwände, H hoch, und die gleich hohen Firste; tief die Tiefe der Flügel; kantig wie geschoss. */
export function ringhof(b, w, d, tief, H, rh, { wand = {}, t = 0.24, oe = 0.5, kantig = false } = {}) {
  const [P, c] = eimer(b, wand.col);
  // Die Mauer endet unter dem Dach: Über einem flachen kam ihre Oberkante als heller Strich aus den Ziegeln (R84-A161)
  const K = Math.min(H, H - 0.25 + (oe * (rh + 0.2)) / (tief / 2 + oe));
  gemauert(b, wand.art, c, () => {
    P.rbox(0, 0, 0, w, K, d, kantig ? KANTE : RUND, c, { prof: b.weit ? [[0, 0], [0, K]] : [[0, 0], [0, 0.5], [0, H - 0.5], [0, K]], ks: b.weit ? [0.9, 1] : [0.82, 0.98, 1.03, 0.74], top: false, seg: 1 });
    // Wände zum Innenhof: nur von oben zu sehen
    if (!b.lod) for (const [ry, len, z] of [[0, w, d], [Math.PI / 2, d, w], [Math.PI, w, d], [-Math.PI / 2, d, w]]) b.at(0, 0, 0, ry, () => P.rect(0, 0, tief - z / 2, len - 2 * tief, H, c, { k: 0.8 }));
  });
  const ring = (a, y) => [[-w / 2 + a, y, d / 2 - a], [w / 2 - a, y, d / 2 - a], [w / 2 - a, y, -d / 2 + a], [-w / 2 + a, y, -d / 2 + a]];
  const [A, F, I, T] = [ring(-oe, H - 0.2), ring(tief / 2, H + rh), ring(tief + 0.3, H - 0.1), ring(-oe, H - 0.2 - t)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.R.quad(A[i], A[j], F[j], F[i], HELL, { g: [0.84, 1.05] });
    b.R.quad(I[j], I[i], F[i], F[j], HELL, { g: [0.84, 1.05] });
    b.R.quad(T[i], T[j], A[j], A[i], HELL, { k: 0.8 });
    if (!b.weit) b.F.quad(ring(0, H - 0.2 - t)[i], ring(0, H - 0.2 - t)[j], T[j], T[i], SOFFIT);
  }
}

/** Schornstein bei (x, z), dessen Kopf oben über y endet; er beginnt im Dach bei fuss. */
export function kamin(b, x, z, fuss, oben, col = PAL.brick) {
  if (b.weit) b.F.box(x, fuss, z, 0.6, oben - fuss, 0.6, col, { skip: 'b' });
  else b.chimney(x, fuss, z, oben - fuss, col);
}

/**
 * Gaube auf einer Dachfläche, die nach +z schaut: Mitte x, Fuß y, dort z der Dachhaut, steil (Höhe je Meter Tiefe). form: 'sattel',
 * 'schlepp' (flaches Pultdach) oder 'auge' (Fledermausgaube im Reet).
 */
export function gaube(b, x, y, z, steil, { w = 1.3, h = 1.15, form = 'sattel', art = 'putz', wand, col, rahmen } = {}) {
  const [T, wc] = eimer(b, wand);
  const [P, dc, da] = deckung(b, col);
  const zv = z - 0.12;
  if (form === 'schlepp' || form === 'auge') {
    const lauf = (h + 0.1) / Math.max(steil - 0.28, 0.3);
    const seg = form === 'auge' ? (b.lod ? 4 : 7) : 1;
    if (form === 'schlepp') {
      gemauert(b, art, wc, () => T.box(x, y, zv - lauf / 2, w, h, lauf, wc, { skip: 'kbt', k: 0.96 }));
      b.dach(() => P.quad([x - w / 2 - 0.2, y + h - 0.06, zv + 0.25], [x + w / 2 + 0.2, y + h - 0.06, zv + 0.25], [x + w / 2 + 0.2, y + h + lauf * 0.28, zv - lauf], [x - w / 2 - 0.2, y + h + lauf * 0.28, zv - lauf], dc, { k: 1.02 }), da);
      if (!b.lod) {
        P.quad([x - w / 2 - 0.2, y + h - 0.18, zv + 0.25], [x + w / 2 + 0.2, y + h - 0.18, zv + 0.25], [x + w / 2 + 0.2, y + h - 0.06, zv + 0.25], [x - w / 2 - 0.2, y + h - 0.06, zv + 0.25], dc, { k: 0.8 });
        // … und an den Seiten, sonst war das Dächlein dort ein Blatt ohne Dicke (R84-A166)
        for (const s of [-1, 1]) {
          const ecken = [[y + h - 0.18, 0.25], [y + h + lauf * 0.28 - 0.12, -lauf], [y + h + lauf * 0.28, -lauf], [y + h - 0.06, 0.25]].map(([q, r]) => [x + s * (w / 2 + 0.2), q, zv + r]);
          P.quad(...(s > 0 ? ecken : ecken.reverse()), dc, { k: 0.86, beide: true });
        }
      }
    } else {
      // Das Reet schwingt über dem Fenster hoch
      const breit = w * 1.7;
      const hoch = (u) => h * (0.5 + 0.5 * Math.cos(Math.PI * u)) + 0.12;
      const vorn = [];
      for (let i = 0; i <= seg; i++) {
        const u = -1 + (2 * i) / seg;
        vorn.push([x + breit * u, y + hoch(u), zv + 0.2]);
      }
      gemauert(b, art, wc, () => T.rect(x, y - 0.1, zv, w + 0.5, h * 0.92, wc, { k: 0.94 }));
      const spitz = [x, y + h * 1.25 + 0.12, zv - (h * 1.35) / steil];
      b.dach(() => {
        for (let i = 0; i < seg; i++) P.tri(vorn[i], vorn[i + 1], spitz, dc, { k: 1 });
      }, da);
      for (let i = 0; i < seg; i++) P.quad([vorn[i][0], vorn[i][1] - 0.32, zv + 0.12], [vorn[i + 1][0], vorn[i + 1][1] - 0.32, zv + 0.12], vorn[i + 1], vorn[i], dc, { k: 0.78 });
    }
  } else {
    const rh = w * 0.5;
    const lauf = (h + rh + 0.1) / steil;
    gemauert(b, art, wc, () => {
      T.box(x, y, zv - lauf / 2, w, h, lauf, wc, { skip: 'kbt', k: 0.97 });
      T.tri([x - w / 2, y + h, zv], [x + w / 2, y + h, zv], [x, y + h + rh, zv], wc);
    });
    b.at(x, 0, zv - lauf / 2, 0, () => krueppelwalm(b, w, lauf, 0, y + h, rh, { kw: 0, oe: 0.15, og: 0.15, t: 0.12, col, first: false }));
  }
  if (h > 0.7 || form === 'auge') b.at(x, 0, zv, 0, () => b.win(0, y + 0.18, Math.min(form === 'schlepp' ? 1.3 : 0.8, w - 0.45), h * 0.62, { frame: rahmen, cross: 1, sill: false, fw: 0.07, flat: true }));
}

// --- Der Hof -------------------------------------------------------------------------------------------------------------
/** In der Fernform stehen keine Balken: Dort geht die ganze Wand ein Stück in ihre Farbe (eine getönte wird dunkler). */
const ausDerFerne = (q) => (!q?.fach ? q : q.col === undefined ? { ...q, k: 0.8 } : { ...q, col: mix(q.col, q.holz ?? PAL.timber, 0.28) });

/**
 * Ein Haus vom Land, Front nach +z, Mitte im Ursprung. p:
 *   w, d      Breite der Front und Tiefe
 *   h         Höhen der Geschosse; sockel (0,35), sockelCol
 *   wand      je Geschoss { art, col, holz, fach, brett }: Baustoff, Farbe (keine: Instanz), Balkenfarbe und Art des Fachwerks
 *             (gemauert), brett: 'auf' stehende, 'quer' liegende Bretter; das letzte gilt für alle darüber. { teile: [[x0, x1, wand], …] }:
 *             von links nach rechts verschieden gebaut
 *   giebel    dasselbe für die Giebeldreiecke (sonst wie das oberste Geschoss)
 *   dach      { first: 'x' Traufe zur Straße | 'z' Giebel zur Straße, form: 'sattel' | 'krueppel' | 'walm' | 'knick', rh, … } oder
 *             { form: 'flach', brust, belag }
 *   ecken     Farbe der Eckbretter an Holzhäusern
 *   v, s, l, k  Muster der Öffnungen je Geschoss: vorn, rechts, links (sonst wie rechts), hinten (oeffnungen)
 *   gv, gs    Fenster in den Giebeln vorn bzw. an den Seiten: Reihen von unten, etwa ['FF', 'f']
 *   fen, tuer (stufen: false auf einer Veranda), tore  Maße und Farben; schorn: [[x, z, Farbe]] Schornsteine in Anteilen der halben Breite und Tiefe
 *   laube     vor Fenstern unter der Traufe hängt eine Laube: Sie bleiben, wo sie sind (tiefer verschwänden sie hinter der Brüstung)
 *   frei      je Geschoss, was vorn außer den Mustern noch offen ist ([{ x, w, y, h }]): Dort läuft kein Fachwerk durch
 * Ergebnis: { H, rh, S } (Traufhöhe, Dachhöhe, halbe Breite quer zum First).
 */
export function hof(b, p) {
  const { w, d } = p;
  const sockel = p.sockel ?? 0.35;
  const H = p.h.reduce((a, q) => a + q, sockel);
  const { first = 'x', form = 'sattel', rh, kw = 0.4, oe, og, t, enden } = p.dach;
  const laengs = first === 'x'; // First längs der Straße
  const fern = b.weit ? ausDerFerne : (q) => q;
  const wandVon = (i) => fern(p.wand[Math.min(i, p.wand.length - 1)]);
  const giebel = p.giebel ? fern(p.giebel) : wandVon(99);
  const bis = form === 'krueppel' ? 1 - kw : 1;
  const vier = [['f', p.v, w], ['r', p.s, d], ['k', p.k, w], ['l', p.l ?? p.s, d]];
  // Bis wohin man eine Wand unter der Traufe sieht, vom Auto aus 12 m davor (in allen drei Formen gleich, sonst spränge ein Fenster)
  const ueber = oe ?? 0.5;
  const kante = { walm: H - (t ?? 0.22), knick: H - 0.12 - (t ?? 0.18) }[form] ?? H + 0.03 - (ueber * rh * 2) / (laengs ? d : w) - (t ?? 0.24);
  const traufe = form === 'flach' || p.laube ? Infinity : kante + ((kante - 1.3) * ueber) / (12 - ueber);
  // Ein Mansarddach steigt an der Traufe steil an, seine Untersicht liegt dort höher als die Mauer. So viel wächst sie an den Längsseiten:
  // Dicht an der Wand entlang sah man durch den Spalt in den Himmel, an der roten Scheune war er 36 cm hoch (R84-A164)
  const hub = form === 'knick' ? knickUnter((laengs ? d : w) / 2, rh, p.dach) : 0;
  b.at(0, 0, d / 2, 0, () => {
    if (!b.weit && sockel > 0) b.F.box(0, 0, -d / 2, w + 0.1, sockel, d + 0.1, p.sockelCol ?? PAL.stone, { skip: 'b', g: [0.8, 1] });
    let y = b.weit ? 0 : sockel;
    p.h.forEach((q, i) => {
      const oben = H - p.h.slice(i + 1).reduce((a, v) => a + v, 0);
      const wa = wandVon(i);
      const teile = wa.teile ?? [[-w / 2, w / 2, wa]];
      for (const [x0, x1, st] of teile) b.at((x0 + x1) / 2, 0, 0, 0, () => geschoss(b, x1 - x0, d, y, oben, { art: st.art, col: st.col, oben: i === p.h.length - 1, k: st.k, kantig: !!st.fach }));
      const y0 = i ? y : sockel;
      b.sides(w, d, (len, seite) => {
        const muster = vier.find(([n]) => n === seite)[1]?.[i] ?? '';
        const vorn = seite === 'f';
        // Über die Traufe hinaus reicht ein Tor nur unter einem Giebel
        const tore = p.tore?.hoch && laengs === 'fk'.includes(seite) ? { ...p.tore, hoch: false } : p.tore;
        const unterTraufe = i === p.h.length - 1 && (form === 'walm' || laengs === 'fk'.includes(seite));
        const offen = muster ? oeffnungen(b, len, y0, oben - y0, muster, { ...p, tore, vorn, traufe: unterTraufe ? traufe : Infinity }) : [];
        if (wa.fach) fachwerk(b, len, y0, oben, [...offen, ...((vorn && p.frei?.[i]) || [])], { col: wa.holz, art: wa.fach, grob: !vorn });
        // (die Rückseite läuft andersherum, und an den Enden steht nur ein Teil)
        const s = { f: 1, k: -1 }[seite];
        const felder = s ? teile.map(([x0, x1, st]) => [(s * (x0 + x1)) / 2, x1 - x0, st]) : [[0, len, teile.at(seite === 'r' ? -1 : 0)[2]]];
        const mehr = i === p.h.length - 1 && laengs === 'fk'.includes(seite) ? hub : 0;
        for (const [x, l, st] of felder) b.at(x, 0, 0, 0, () => {
          if (mehr && !b.weit) b.at(0, 0, 0, 0, () => eimer(b, st.col)[0].rect(0, H - 0.01, 0, l, mehr + 0.04, eimer(b, st.col)[1], { k: 0.72 }));
          if (st.brett) bretter(b, l, y0, oben + mehr, st.col, { senkrecht: st.brett === 'auf' });
        });
      });
      y = oben;
    });
    // Eckbretter, sie stehen 7 cm vor der Wand: Unter einem steilen Dach enden sie tiefer, sonst schauen sie an der Traufe heraus
    const brett = H - sockel + (hub ? hub - 0.12 : -Math.max(0, ((rh ?? 0) * 0.14) / (laengs ? d : w) - 0.04));
    if (p.ecken !== undefined && !b.weit) for (const x of [-1, 1]) for (const z of [0, -d]) b.F.box(x * (w / 2 - 0.06), sockel, z + (z ? 0.06 : -0.06), 0.26, brett, 0.26, p.ecken, { skip: 'tb' });
    if (form === 'flach') {
      // Flachdach: Brüstung in der Farbe der Wand, darin der Belag
      const { brust = 0.45, belag = PAL.concrete } = p.dach;
      const [P, c] = eimer(b, wandVon(99).col);
      gemauert(b, wandVon(99).art, c, () => P.box(0, H, -d / 2, w, brust, d, c, { skip: 'b', g: [1, 1.04] }));
      b.F.quad([-w / 2 + 0.35, H + brust + 0.02, -0.35], [w / 2 - 0.35, H + brust + 0.02, -0.35], [w / 2 - 0.35, H + brust + 0.02, 0.35 - d], [0.35 - w / 2, H + brust + 0.02, 0.35 - d], belag, { k: 0.86 });
      return;
    }
    // Giebel und Dach
    const S = (laengs ? d : w) / 2;
    const L = (laengs ? w : d) / 2;
    // Krüppelwalm: Die Giebelwand reicht bis 5 cm unter den kleinen Walm. Sie endete in Höhe seiner Traufe, und weil er vor ihr
    // überhängt, stand das Haus darüber offen, am Hallenhaus einen halben Meter hoch (R84-A158)
    const wandBis = form === 'krueppel' ? Math.min(0.98, bis + (og ?? 0.4) / (0.8 * S) + 0.02 / rh) : 1;
    b.at(0, 0, -d / 2, laengs ? Math.PI / 2 : 0, () => {
      const [P, c] = eimer(b, giebel.col);
      const art = { oe, og, t };
      for (const k of Object.keys(art)) if (art[k] === undefined) delete art[k];
      if (form !== 'walm') {
        const umriss = form === 'knick' ? [[-S, H], [S, H], [S, H + hub], [S * 0.6, H + rh * 0.62], [0, H + rh], [-S * 0.6, H + rh * 0.62], [-S, H + hub]] : giebelform(S, H, rh, wandBis);
        gemauert(b, giebel.art, c, () => P.extrude(umriss, 0.01 - L, L - 0.01, c, { sides: false, g: [0.96, 1.02], k: giebel.k ?? 1 }));
        for (const [seite, dreh, reihen] of [[1, 0, laengs ? p.gs : p.gv], [-1, Math.PI, laengs ? p.gl ?? p.gs : p.gk ?? p.gs]]) {
          b.at(0, 0, seite * (L - 0.01), dreh, () => {
            const offen = [];
            (reihen ?? []).forEach((muster, i) => {
              // (unter einem Krüppelwalm ist oben weniger Platz: Das Fenster steckte dort im Dach)
              const y0 = Math.min(H + 0.15 + i * 2.35, form === 'krueppel' ? H + rh * bis - 1.95 : Infinity);
              const breit = 2 * S * (1 - (y0 + 1.7 - H) / rh);
              if (breit > 1) offen.push(...oeffnungen(b, Math.min(breit, muster.length * 2.6), y0, 2.2, muster, { ...p, fen: { ...p.fen, h: Math.min(p.fen?.h ?? 1.2, 1.2), blumen: undefined }, vorn: seite > 0 && !laengs }));
            });
            if (giebel.fach) fachwerkGiebel(b, S, H, rh, bis, offen, { col: giebel.holz, art: giebel.fach });
            if (giebel.brett && !b.lod) giebelbretter(b, S, H, rh, wandBis, giebel.col);
          });
        }
      }
      if (form === 'walm') b.hip(0, H, 0, 2 * S, 2 * L, rh, HELL, { part: b.R, oe: oe ?? 0.5, t: t ?? 0.22, ridge: p.dach.grat });
      else if (form === 'knick') knickdach(b, 2 * S, 2 * L, 0, H, rh, { ...art, halb: 0.6, knick: 0.62 });
      else if (form === 'krueppel') krueppelwalm(b, 2 * S, 2 * L, 0, H, rh, { ...art, kw, enden });
      else if (b.weit || (t ?? 0) > 0.4) krueppelwalm(b, 2 * S, 2 * L, 0, H, rh, { ...art, kw: 0 });
      else b.gable(0, H, 0, 2 * S, 2 * L, rh, HELL, { axis: 'z', part: b.R, ...art });
      for (const [x, z, col] of p.schorn ?? []) {
        const [q, u] = laengs ? [-z * S, x * L] : [x * S, z * L];
        const hoch = Math.min(1 - Math.abs(q) / S, form === 'walm' ? (L - Math.abs(u)) / Math.min(S, L) : 1); // Dachhöhe am Fuß
        kamin(b, q, u, H + rh * hoch - 0.5, H + rh + 0.75, col);
      }
    });
  });
  return { H, rh, S: (laengs ? d : w) / 2 };
}

/**
 * Gauben auf dem Dach eines Hofs mit Traufe zur Straße (m aus hof): x längs, anteil der Dachhöhe (0 Traufe, 1 First), hinten: auch
 * auf der Rückseite. o wie gaube.
 */
export function gauben(b, m, xe, anteil, o = {}) {
  const [y, z] = [m.H + anteil * m.rh + 0.05, m.S * (1 - anteil)];
  for (const x of xe) gaube(b, x, y, z, m.rh / m.S, o);
  if (o.hinten && !b.weit) b.at(0, 0, 0, Math.PI, () => xe.forEach((x) => gaube(b, x, y, z, m.rh / m.S, o)));
}

/**
 * Zwerchhaus: ein Stück Wand mit eigenem Giebel, das über der Traufe bündig weitergeht (First quer zum Hauptdach). m aus hof,
 * Mitte x, w breit, hoch über der Traufe, rh sein Dach. muster: Öffnungen darin; wand, col (Dach) wie am Hof.
 */
export function zwerchhaus(b, m, x, w, hoch, rh, { wand = {}, col, muster = 'F', vor = 0.02, oben = '', ...p } = {}) {
  const [T, c] = eimer(b, wand.col);
  const steil = m.rh / m.S;
  const lauf = (hoch + rh) / steil;
  const y0 = m.H - 0.35;
  b.at(x, 0, m.S + vor, 0, () => {
    gemauert(b, wand.art, c, () => {
      if (vor > 0.1) T.box(0, 0, -vor / 2, w, m.H + hoch, vor, c, { skip: 'kbt', g: [0.88, 1.02] });
      else T.rect(0, y0, 0, w, hoch + 0.35, c, { k: 1 });
      for (const s of [-1, 1]) {
        const [a, q] = [[s * w * 0.5, m.H - 0.05, 0], [s * w * 0.5, m.H + hoch, 0]];
        const [r, u] = [[s * w * 0.5, m.H + hoch, -hoch / steil - vor], [s * w * 0.5, m.H - 0.05, -vor]];
        if (s > 0) T.quad(a, u, r, q, c, { k: 0.94 });
        else T.quad(u, a, q, r, c, { k: 0.94 });
      }
      T.tri([-w / 2, m.H + hoch, 0], [w / 2, m.H + hoch, 0], [0, m.H + hoch + rh, 0], c);
    });
    const offen = muster ? oeffnungen(b, w, m.H - 0.45, hoch + 0.45 + (rh > w * 0.6 ? 0.5 : 0), muster, p) : [];
    if (oben) oeffnungen(b, w * 0.6, m.H + hoch - 0.35, Math.min(2, rh * 0.8), oben, { ...p, fen: { ...p.fen, laden: undefined, blumen: undefined } });
    if (wand.fach) fachwerk(b, w, y0, m.H + hoch, offen, { col: wand.holz, art: wand.fach });
    if (wand.fach) fachwerkGiebel(b, w / 2, m.H + hoch, rh, 1, [], { col: wand.holz, art: wand.fach });
    b.at(0, 0, -lauf / 2 - vor / 2, 0, () => krueppelwalm(b, w, lauf + vor, 0, m.H + hoch, rh, { kw: 0, oe: 0.3, og: 0.28, t: p.t ?? 0.2, col, first: false }));
  });
}

/**
 * Schmuckgiebel in der Ebene z = 0, t stark, der über das Dach hinausragt: halbe Breite S, Traufe H, Dach rh. form: 'barock'
 * (geschwungen, Böhmen), 'stufen' (Backstein des Nordens), 'kap' (Kapholland), 'mission' (Kalifornien, Mexiko), 'flach' (Pultgiebel).
 */
export function schmuckgiebel(b, S, H, rh, form, { art = 'putz', col, t = 0.4, rand } = {}) {
  const [P, c] = eimer(b, col);
  const n = b.weit ? 2 : b.lod ? 4 : 7;
  // rechte Hälfte von der Traufe zur Spitze, in Anteilen von S und rh; ein Zug [x, y, bauch] ist ein Bogen
  const zug = {
    barock: [[1.06, -0.06], [1.06, 0.1], [0.62, 0.52, -0.16], [0.66, 0.56], [0.66, 0.62], [0.3, 0.96, -0.12], [0.34, 1], [0.34, 1.05], [0, 1.32, 0.16]],
    kap: [[1.04, -0.04], [1.04, 0.12], [0.7, 0.5, 0.18], [0.56, 0.62, -0.1], [0.5, 0.98, -0.06], [0.56, 1.02], [0, 1.34, 0.14]],
    mission: [[1.05, -0.05], [1.05, 0.3], [0.7, 0.42, -0.12], [0.62, 0.8, 0.02], [0, 1.3, 0.2]],
    stufen: [[1.06, -0.05], [1.06, 0.2], [0.82, 0.2], [0.82, 0.45], [0.58, 0.45], [0.58, 0.7], [0.34, 0.7], [0.34, 0.95], [0.14, 0.95], [0.14, 1.18], [0, 1.18]],
    flach: [[1.05, -0.08], [1.05, 0.12], [0, 1.1]],
  }[form];
  const halb = [];
  zug.forEach(([x, y, bauch], i) => {
    if (bauch) {
      const [px, py] = zug[i - 1];
      const l = Math.hypot((x - px) * S, (y - py) * rh);
      for (let k = 1; k < n; k++) {
        const u = k / n;
        const s = 4 * u * (1 - u) * bauch * l;
        const [dx, dy] = [((x - px) * S) / l, ((y - py) * rh) / l];
        halb.push([(px + (x - px) * u) * S + dy * s, H + (py + (y - py) * u) * rh - dx * s]);
      }
    }
    halb.push([x * S, H + y * rh]);
  });
  const links = halb.slice(0, halb.at(-1)[0] === 0 ? -1 : undefined).map(([x, y]) => [-x, y]);
  const umriss = [...halb, ...links.reverse()];
  gemauert(b, art, c, () => P.extrude(umriss, -t, 0, c, { caps: 'fb', g: [0.97, 1.03], crease: 2 }));
  if (rand !== undefined && !b.weit) {
    // Abdeckung: ein heller Streifen, der dem Umriss folgt
    for (let i = 0; i + 1 < umriss.length; i++) {
      const [[x0, y0], [x1, y1]] = [umriss[i], umriss[i + 1]];
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [nx, ny] = [((y1 - y0) / l) * 0.16, (-(x1 - x0) / l) * 0.16];
      b.G.quad([x0 - nx, y0 - ny, 0.02], [x0, y0, 0.02], [x1, y1, 0.02], [x1 - nx, y1 - ny, 0.02], rand);
    }
  }
}

/** Stehende Bretter im Giebeldreieck. */
function giebelbretter(b, S, H, rh, bis, col) {
  const [P, c] = eimer(b, col);
  for (let x = -S + 0.45; x < S - 0.3; x += 0.42) {
    const h = Math.min(rh * (1 - Math.abs(x) / S), rh * bis) - 0.2;
    if (h > 0.4) P.rect(x, H, 0.008, 0.04, h, c, { k: 0.8 });
  }
}

/**
 * Laube (Balkon aus Holz) vor einer Wand (z = 0) von x0 bis x1, Boden bei y. o: tief, col, blumen (Farben), stuetz (Höhe der
 * Pfosten bis zum Dach darüber, 0 keine).
 */
export function laube(b, x0, x1, y, { tief = 1.1, col = HOLZ.dunkel, blumen, stuetz = 0 } = {}) {
  const { F, G } = b;
  const [x, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(x, y - 0.16, tief / 2, w, 0.16, tief, col, { g: [0.8, 1] });
  F.box(x, y, tief - 0.05, w, 0.92, 0.08, col, { g: [0.88, 1.06], skip: 'b' });
  if (b.weit) return;
  for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.04), y, tief / 2 - 0.05, 0.08, 0.92, tief - 0.1, col, { skip: 'b' });
  if (!b.lod) {
    const fuge = mix(col, CITY.ink, 0.35);
    for (let q = x0 + 0.28; q < x1 - 0.15; q += 0.28) G.rect(q, y + 0.08, tief - 0.006, 0.05, 0.74, fuge);
    if (stuetz) for (let i = 0, n = Math.max(1, Math.round(w / 2.6)); i <= n; i++) F.box(x0 + 0.08 + ((w - 0.16) * i) / n, y + 0.92, tief - 0.05, 0.13, stuetz - 0.92, 0.13, col, { skip: 'tb' });
  }
  if (blumen) {
    F.box(x, y + 0.92, tief - 0.1, w - 0.2, 0.18, 0.24, col, { skip: 'b' });
    b.bewuchs(F, x0 + 0.12, x1 - 0.12, y + 1.1, tief - 0.1, 0.3, blumen, b.lod ? { s: 0.62, rb: 0.26 } : { s: 0.44, rb: 0.19 });
  }
}

/** Zwei Stufen vor einer Veranda oder Säulenhalle, deren Boden y hoch liegt: Mitte x, breit, Vorderkante bei z. */
export function stufen(b, x, y, z, breit, col = PAL.stone) {
  if (b.lod) return;
  const n = Math.min(2, Math.ceil(y / 0.27) - 1);
  for (let i = 0; i < n; i++) b.F.box(x, 0, z + 0.1 + 0.21 * i, breit, (y * (n - i)) / (n + 1), 0.22, col, { skip: 'kb' });
}

/**
 * Veranda vor einer Wand (z = 0): Boden, Pfosten, Pultdach. o: tief, h (Traufe), col, dach, felder (zwischen den Pfosten). Bei auf
 * (Mitte) liegt die Haustür: Dort ist das Geländer offen, und es geht Stufen hinunter.
 */
export function veranda(b, x0, x1, y, { tief = 2.2, h = 2.7, col = HOLZ.weiss, dach = DECKE.anthrazit, felder = 0, boden = true, auf = (x0 + x1) / 2 } = {}) {
  const { F } = b;
  const [x, w] = [(x0 + x1) / 2, x1 - x0];
  if (boden) {
    // (er beginnt vor dem Sockel des Hauses: Auf gleicher Höhe flimmerten beide, R84-A160)
    F.box(x, 0, tief / 2 + 0.025, w, y, tief - 0.05, mix(col, PAL.stone, 0.4), { skip: 'b', g: [0.75, 1] });
    stufen(b, auf, y, tief, 1.5, mix(col, PAL.stone, 0.55));
  }
  const [yw, yv] = [y + h + 0.5, y + h];
  b.dach(() => F.quad([x0 - 0.2, yv, tief + 0.3], [x1 + 0.2, yv, tief + 0.3], [x1 + 0.2, yw, 0], [x0 - 0.2, yw, 0], dach), dachbelag(dach));
  F.quad([x0 - 0.2, yv - 0.12, tief + 0.3], [x1 + 0.2, yv - 0.12, tief + 0.3], [x1 + 0.2, yv, tief + 0.3], [x0 - 0.2, yv, tief + 0.3], col);
  if (b.weit) return;
  F.quad([x0 - 0.2, yw - 0.12, 0], [x1 + 0.2, yw - 0.12, 0], [x1 + 0.2, yv - 0.12, tief + 0.3], [x0 - 0.2, yv - 0.12, tief + 0.3], SOFFIT);
  const n = felder || Math.max(2, Math.round(w / 2.6));
  for (let i = 0; i <= n; i++) F.box(x0 + 0.12 + ((w - 0.24) * i) / n, y, tief - 0.1, 0.16, h - 0.1, 0.16, col, { skip: 'tb' });
  if (b.lod) return;
  // die Dachplatte hat auch an den Seiten eine Stirn
  for (const s of [-1, 1]) {
    const q = s > 0 ? x1 + 0.2 : x0 - 0.2;
    const P = [[q, yv - 0.12, tief + 0.3], [q, yw - 0.12, 0], [q, yw, 0], [q, yv, tief + 0.3]];
    F.quad(...(s > 0 ? P : P.reverse()), col, { k: 0.92 });
  }
  // das Geländer beiderseits der Tür
  for (const [a, c, s] of [[x0 + 0.12, auf - 0.85, 1], [auf + 0.85, x1 - 0.12, -1]]) {
    if (c - a < 0.3) continue;
    F.box((a + c) / 2, y + 0.8, tief - 0.1, c - a, 0.07, 0.07, col);
    F.box(s > 0 ? c : a, y, tief - 0.1, 0.09, 0.9, 0.09, col, { skip: 'b' });
  }
}

/** Wand mit einer Reihe von Bögen (Laubengang, Portikus) in der Ebene z = 0, t stark nach hinten: von x0 bis x1, h hoch, n Bögen. */
export function bogengang(b, x0, x1, h, n, { t = 0.4, col, art = 'putz', pfeiler = 0.55, scheitel = 0.45, dunkel = true, tief = 2 } = {}) {
  const [P, c] = eimer(b, col);
  const feld = (x1 - x0) / n;
  const w = feld - pfeiler;
  if (b.weit) {
    P.rect((x0 + x1) / 2, h - scheitel, 0, x1 - x0, scheitel, c);
    // (an den Enden ein halber Pfeiler: Ein ganzer stünde in der Wand des Nachbarn)
    for (let i = 0; i <= n; i++) {
      const [l, r] = [Math.max(x0, x0 + feld * i - pfeiler / 2), Math.min(x1, x0 + feld * i + pfeiler / 2)];
      P.box((l + r) / 2, 0, -t / 2, r - l, h - scheitel, t, c, { skip: 'tb' });
    }
  } else {
    const loecher = Array.from({ length: n }, (_, i) => arch(x0 + feld * (i + 0.5), w, 0, h - scheitel, b.lod ? 4 : 8));
    gemauert(b, art, c, () => P.extrude([[x0, 0], [x1, 0], [x1, h], [x0, h]], -t, 0, c, { holes: loecher, caps: 'fb', g: [0.9, 1.03] }));
  }
  if (dunkel) b.F.rect((x0 + x1) / 2, 0.02, -tief, x1 - x0 - 0.1, h - 0.1, mix(PAL.stone, CITY.ink, 0.45), { g: [1, 0.7] });
}

// --- Fertige Geometrie -----------------------------------------------------------------------------------------------------
const linear = (hex) => {
  const c = new THREE.Color().setHex(stil(hex));
  return [c.r, c.g, c.b];
};
function stoff(geo, farbe, marke, belag = 0) {
  if (!geo) return null;
  const n = geo.attributes.position.count;
  const C = geo.attributes.color.array;
  if (farbe) for (let i = 0; i < n * 3; i++) C[i] *= farbe[i % 3];
  if (!geo.attributes.cwForm) geo.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(n).fill(formWert(null, false)), 1));
  else if (belag) {
    const A = geo.attributes.cwForm.array;
    for (let i = 0; i < n; i++) if (!weichheit(A[i])) A[i] += 1000 * Math.round(100 * belag);
  }
  geo.setAttribute('fenster', new THREE.BufferAttribute(new Float32Array(n).fill(marke), 1));
  return geo;
}

/**
 * Eine Form eines Hauses (stufe 0 nah, 1 mittel, 2 fern): baue(b) baut es, dach ist die Farbe seines Hauptdachs, winter: mit
 * Christrosen statt Sommerblumen (winterblumen.js).
 */
export function backe(baue, dach, stufe, winter = false) {
  const b = new DorfBau(stufe);
  b.winter = winter;
  baue(b);
  const { scheiben } = b;
  const g = b.done({ kind: 'dorf' });
  const glanz = stoff(g.gloss, null, 0);
  if (glanz) {
    const V = glanz.attributes.uv.array;
    const N = glanz.attributes.fenster.array;
    for (const [von, zu, nr] of scheiben) for (let i = von; i < zu; i++) if (V[i * 2 + 1] > GLAS_AB_V) N[i] = nr;
    glanz.deleteAttribute('uv');
  }
  return fuse([stoff(g.tint, null, WAND), stoff(g.roof, linear(dach), DACHTON, dachbelag(dach)), stoff(g.fixed, null, 0), glanz].filter(Boolean));
}

/**
 * Wo man in den Bau m hineingeht, abgelesen an seinen Türen und Toren (DorfBau.geht), auf 10 cm: { tuer, tor, seite } wie in
 * dorfeingang.js, null ohne Eingang.
 */
export function eingangVon(m) {
  const b = new DorfBau(0);
  ohneWurf(() => m.baue(b));
  const rund = (v) => Math.round(v * 10) / 10 + 0;
  const [, tief] = m.mass;
  // (ein Tor hinten im offenen Hof gehört nicht mehr zur Front)
  const front = b.eingaenge.filter(([, , z, , nz]) => nz > 0.9 && z > tief / 2 - 4.5);
  const tuer = front.filter(([art]) => art === 'tuer').sort((p, q) => p[1] - q[1]).map(([, x, z]) => [rund(x), rund(z)]);
  const [einfahrt] = front.filter(([art]) => art === 'tor').sort((p, q) => q[2] - p[2]);
  const [seite] = front.length ? [] : b.eingaenge.filter(([, , , nx]) => Math.abs(nx) > 0.9).sort((p, q) => q[2] - p[2]);
  if (!front.length && !seite) return null;
  return { ...(tuer.length && { tuer }), ...(einfahrt && { tor: [rund(einfahrt[1]), rund(einfahrt[2]), rund(einfahrt[5])] }), ...(seite && { seite: [rund(seite[1]), rund(seite[2])] }) };
}
/** Alle drei Formen in einer Geometrie (fein: dazu die ganz nahe), in Teilen (xxl/raten.js). */
export function* hausRaten(baue, dach, fein = false, winter = false) {
  const f = [];
  for (const stufe of fein ? [0, 1, 2, -1] : [0, 1, 2]) {
    f.push(ohneWurf(() => backe(baue, dach, stufe, winter)));
    yield;
  }
  return ohneWurf(() => formen(...f));
}
/** Einen Bau in Teilen auf einmal zu Ende bringen. */
export function sofort(raten) {
  let q = raten.next();
  while (!q.done) q = raten.next();
  return q.value;
}

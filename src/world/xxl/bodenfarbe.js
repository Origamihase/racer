// Farbe des Bodens je Gegend (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das Spiel“). Bis dahin
// lag von Lappland bis Jordanien dieselbe grüne Wiese, auch unter den Kakteen in Arizona.
//
// Wie grün der Boden im Sommer wirklich ist, sagen Satellitenbilder: Sentinel-2, Juli und August 2021 (am Kap Januar und
// Februar), je Gegend drei Stellen, nur dort, wo nach ESA WorldCover weder Acker noch Wald, Haus oder Wasser liegt, also Weide,
// Brache, Busch und kahle Erde. Quellen und Lesart stehen in plan/GEGENDEN.md, gelesen hat sie tools/map/bodenfarbe.mjs.
//
// Aus den vier Zahlen je Gegend wird eine Farbe des Spiels: wie viel wächst (Rot gegen nahes Infrarot), wie trocken das Gras
// ist (Rot gegen Grün) und welche Farbe die Erde dazwischen hat. Der Shader macht sie mit einer Matrix aus der Kachel der
// Wiese (ground.js uBoden): Muster und Licht bleiben, nur der Ton wandert. Zwischen zwei Gegenden läuft er auf WEITE Metern
// weich hinüber, für den ganzen Boden zugleich.
//
// Seit dem 29.12.2026 folgt sie auch dem Kalender: Bis dahin lag im Januar bei Plusgraden noch der satte Sommerrasen unter den
// kahlen Bäumen. Dieselben Stellen sind dafür zu sieben Zeiten des Jahres gemessen (JAHR). Im Winter ist eine Wiese in
// Mitteleuropa fahl und oliv, im April wird sie in ein paar Wochen grün, am Mittelmeer ist es umgekehrt.
import { Vector3 } from 'three';
import { GRASS_RGB } from '../../textures.js';
import { HALM } from '../kit/palette.js';
import { JAHR, SOMMER } from './bodenfarbe-daten.js';
import { natur } from '../jahreszeit.js';
import { naturUniforms } from '../../curve.js';
import { gegendBei } from './gegend.js';

const linear = (v) => (v <= 0.04045 * 255 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const vonHex = (h) => [linear((h >> 16) & 255), linear((h >> 8) & 255), linear(h & 255)];
/** Die Kachel der Wiese im Mittel (ground.js meadowTexture), in linearem Licht wie alles hier. */
const WIESE = [GRASS_RGB[0], GRASS_RGB[1] - 8, GRASS_RGB[2] - 9].map(linear);
const HELL = [0.2126, 0.7152, 0.0722];
const hell = (c) => HELL[0] * c[0] + HELL[1] * c[1] + HELL[2] * c[2];
const weich = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// So rot gegen grün ist eine Wiese in der Mitte Deutschlands: Dort bleibt die Kachel, wie sie ist.
const MITTE = 0.83;
/** Farbe des Grases, q: Rot je Grün im Satellitenbild (HALM: vom satten Grün bis zum Stroh). */
export function grasBeiQ(q) {
  const T = [HALM.satt, [MITTE, null], ...HALM.trocken].map(([x, h]) => [x, h === null ? WIESE : vonHex(h)]);
  if (q <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) {
    const [b, B] = T[i];
    const [a, A] = T[i - 1];
    if (q <= b) return A.map((v, k) => v + ((B[k] - v) * (q - a)) / (b - a));
  }
  return T[T.length - 1][1];
}
/** Farbe der Erde: der Farbton der Messung, satter wie alles im Spiel; helle Erde bleibt heller als dunkle, aber keine blendet. */
export function erdeAus([r, g, b]) {
  const roh = [(r / g) ** 1.5, 1, (b / g) ** 1.5];
  const h = Math.min(0.5, 0.36 + 0.2 * Math.max(0, (g - 1000) / 1700)) / hell(roh);
  return roh.map((v) => v * h);
}
/** Wie viel vom Boden bewachsen ist (0 … 1): Pflanzen strahlen im nahen Infrarot, Erde nicht. */
export const bewuchsAus = ([r, , , n]) => weich(0.1, 0.5, (n - r) / (n + r));

/**
 * Aus einer Messung { farbe: Ziel in linearem Licht, gruen: Bewuchs 0 … 1, m: Matrix in Zeilen }. Ein Teil der Matrix dehnt die
 * drei Farben der Kachel einzeln, dann bleibt ihr Muster aus kühlen und warmen Flecken; im Sand soll davon nichts Grünes
 * bleiben, dort zählt nur noch ihre Helligkeit. heute(roh): die Farbe des Tages, wenn sie nicht die der Tafel ist.
 */
function bodenAus(z, heute = (roh) => roh) {
  const gruen = bewuchsAus(z);
  const gras = grasBeiQ(z[0] / z[1]);
  const roh = erdeAus(z).map((e, i) => e + (gras[i] - e) * gruen);
  const farbe = heute(roh);
  const bunt = 0.2 + 0.8 * gruen;
  const m = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.push((i === j ? (bunt * farbe[i]) / WIESE[i] : 0) + ((1 - bunt) * farbe[i] * HELL[j]) / hell(WIESE));
  return { farbe, gruen, m };
}
/** Je Gegend ihr Boden im Sommer. */
export const BODEN = Object.fromEntries(Object.entries(SOMMER).map(([key, z]) => [key, bodenAus(z)]));

const ZEITEN = new Map(); // Gegend → ihr Boden zu den Zeiten, die gemessen sind, jede mit ihrem Tag des Jahres
/**
 * Der Farbton kommt wie im Sommer aus Rot je Grün. Stroh ist auf der Tafel aber hell und satt wie im August in der Toskana, und
 * so ist fahles Gras im Winter nicht. Wie hell und wie satt der Boden gegenüber dem Sommer ist, sagt deshalb auch die Messung:
 * die Helligkeit, und wie viel weniger Blau als Grün er zurückwirft.
 */
function zeitenVon(key) {
  if (!ZEITEN.has(key)) {
    const S = SOMMER[key];
    const sommer = BODEN[key];
    const satt = (z) => 1 - z[2] / z[1];
    const zwischen = (a, b, v) => Math.min(b, Math.max(a, v));
    ZEITEN.set(key, JAHR[key].map(([tag, ...z]) => (!z.length ? { tag, ...sommer } : { tag, ...bodenAus(z, (roh) => {
      const licht = zwischen(0.7, 1.4, hell(z) / hell(S)) * hell(sommer.farbe);
      const k = zwischen(0.7, 1.1, satt(z) / satt(S));
      return roh.map((v) => licht * (1 + k * (v / hell(roh) - 1)));
    }) })));
  }
  return ZEITEN.get(key);
}
let tafel = null; // zuletzt gefragter Tag, damit nicht jedes Feld neu rechnet
/** Der Boden aller Gegenden am Tag k (jahreszeit.js kalender), Tag für Tag weich weiter. Ohne Kalender der Sommer. */
export function bodenAm(k) {
  if (!k) return BODEN;
  if (tafel?.nr !== k.nr) {
    const boden = Object.fromEntries(Object.keys(SOMMER).map((key) => {
      const Z = zeitenVon(key);
      const n = Z.findIndex((z) => k.nr < z.tag);
      const [A, B] = [Z.at(n < 0 ? -1 : n - 1), Z[Math.max(0, n)]];
      const lang = (B.tag - A.tag + 365) % 365; // (über Silvester)
      const w = ((k.nr - A.tag + 365) % 365) / lang;
      const misch = (a, b) => a.map((v, j) => v + (b[j] - v) * w);
      return [key, { farbe: misch(A.farbe, B.farbe), gruen: A.gruen + (B.gruen - A.gruen) * w, m: misch(A.m, B.m) }];
    }));
    tafel = { nr: k.nr, boden };
  }
  return tafel.boden;
}

const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/**
 * Farbe einer Weide oder Wiese (weide.js WIESEN: rgb in sRGB, gras: die Gegend, zu deren Boden rgb passt) in der Gegend key am
 * Tag k: Um so viel, wie dort der Boden dann anders ist, ist es auch sie. Werte über 1 kommen vor, wo das Muster selbst grün ist
 * (Schwaden).
 */
export function wiesenTon({ rgb, gras }, key, k = null) {
  if (!gras || !BODEN[key]) return rgb;
  const [von, nach] = [BODEN[gras].farbe, bodenAm(k)[key].farbe];
  return rgb.map((v, i) => srgb((linear(v * 255) * nach[i]) / von[i]));
}

// Der Übergang zwischen zwei Gegenden: so weit vor und hinter dem Wagen zählt eine Stelle mit, alle TAKT Meter eine
export const WEITE = 600;
const TAKT = 100;
/** So viel heller und gelblicher als im Sommer ist ein Blatt, das sich gerade entfaltet hat (Faktoren auf Rot, Grün, Blau). */
const JUNG = [1.5, 1.22, 0.8];
const EINS = new Vector3(1, 1, 1);

/** Die Farbe des Bodens dort, wo der Wagen ist, als Matrix für den Shader. */
export class Bodenfarbe {
  /** ziel: die Matrix des Bodens (ground.js BODEN). */
  constructor(ziel) {
    this.ziel = ziel;
    this.kalender = null; // der Tag der Fahrt (jahreszeit.js), null: Sommer
    this.stellen = new Map(); // Nummer der Stelle → { key, laub, frisch }: Gegend und Laubbäume dort
    this.version = null;
    this.weg = null;
    this.gruen = 1; // Bewuchs am Wagen
    this.laub = 1; // so viele Laubbäume tragen hier Blätter
    this.frisch = 0; // so jung sind die Blätter
    this.summe = new Float64Array(15);
    this.alt = this.summe; // das Mittel im Bild, bevor der Weg im Umkreis zuletzt ein anderer wurde
    this.ab = -Infinity; // dort war das
    this.s = NaN; // so weit war der Wagen im letzten Bild
  }

  /** Gegend bei s auf dem Weg trip.cur; vor dem Anfang und hinter dem Ende gilt sein erster und letzter Abschnitt. */
  static gegend(sections, s) {
    return Bodenfarbe.ort(sections, s).key;
  }

  /** Dasselbe mit der Höhe: { key, h … } (gegend.js gegendBei). */
  static ort(sections, s) {
    let sec = sections[0];
    for (const q of sections) {
      if (s < q.s0) break;
      sec = q;
    }
    const base = sec.orig || sec;
    return gegendBei(base, Math.min(Math.max(s, sec.s0), sec.s1) - base.s0);
  }

  /**
   * Einmal je Bild: Wagen bei s auf der Fahrt trip. Nur vom Ort abhängig, nicht vom Tempo. Ändert sich unterwegs der Weg (eine
   * Abfahrt, ein neues Ziel, hinten fällt Straße weg), sind andere Stellen im Umkreis: Die alte Farbe geht auf WEITE Metern in
   * die neue über, statt in einem Bild umzuspringen.
   */
  update(trip, s) {
    // Nach einem Startortwechsel kann der neue Weg dieselbe Versionsnummer haben.
    let vorher = null;
    const nah = Math.abs(s - this.s) < TAKT;
    if (!nah) this.ab = -Infinity; // nach einem Sprung gilt sofort die Farbe dort
    if (trip.cur !== this.weg || trip.version !== this.version || this.kalender !== this.tag) {
      const weiter = this.kalender === this.tag && nah && (trip.cur === this.weg || !!trip.cur.fork);
      if (weiter) vorher = { stellen: this.stellen, summe: this.summe.slice() };
      else this.ab = -Infinity;
      this.weg = trip.cur;
      this.version = trip.version;
      this.tag = this.kalender;
      this.stellen = new Map();
    }
    this.s = s;
    const S = this.mische(trip, s);
    if (vorher && [...vorher.stellen].some(([k, { key, laub, frisch }]) => {
      const st = this.stellen.get(k);
      return st && (st.key !== key || st.laub !== laub || st.frisch !== frisch);
    })) {
      this.alt = vorher.summe;
      this.ab = s;
    }
    const weg = Math.abs(s - this.ab) / WEITE;
    if (weg < 1) for (let i = 0; i < 15; i++) S[i] += (0.5 + 0.5 * Math.cos(Math.PI * weg)) * (this.alt[i] - S[i]);
    this.ziel.set(S[0], S[1], S[2], S[3], S[4], S[5], S[6], S[7], S[8]);
    [this.gruen, this.laub, this.frisch] = [S[9], S[13], S[14]];
    // Rasen und Laub der Bausteine bringen ihre Farbe mit (kit/), eine saftige Wiese im Sommer. Der Rasen geht mit dem Boden, auf
    // dem er liegt: in der Gegend und am Tag. Bis zum 30.12.2026 folgte er nur dem Kalender. Dann lag im Harz und in Sachsen ein
    // Stück Rasen wie ein aufgelegter Teppich in der gelberen Wiese, und in Petra stand sattes Grün in der Wüste. Wo kaum etwas
    // wächst, wird er nur trocken und nicht zu Sand: In einem Ort wird gegossen.
    // (0 an vierter Stelle schaltet das ganz ab. Das darf nur sein, wo sich nichts ändert, sonst springt der Ton dort)
    const { farbe } = this.jetzt();
    const mit = this.kalender ? 0.6 + 0.4 * this.gruen : 0;
    const [r, g, b] = farbe.map((v, i) => 1 + mit * (v / WIESE[i] - 1));
    naturUniforms.uWiese.value.set(r, g, b, Math.max(Math.abs(r - 1), Math.abs(g - 1), Math.abs(b - 1)) > 1e-6 ? farbe[0] / farbe[1] : 0);
    naturUniforms.uLaub.value.fromArray(JUNG).sub(EINS).multiplyScalar(this.frisch).add(EINS);
  }

  /** Mittel aller Stellen um s, die nahen zählen am meisten: Matrix, Bewuchs, Farbe im Sommer, Laub und junges Laub. */
  mische(trip, s) {
    const S = this.summe.fill(0);
    const k0 = Math.ceil((s - WEITE) / TAKT);
    const k1 = Math.floor((s + WEITE) / TAKT);
    for (const k of this.stellen.keys()) if (k < k0 || k > k1) this.stellen.delete(k);
    const heute = bodenAm(this.kalender);
    let summe = 0;
    for (let k = k0; k <= k1; k++) {
      let st = this.stellen.get(k);
      if (st === undefined) {
        const { key, h } = Bodenfarbe.ort(trip.cur.sections, k * TAKT);
        const { laub, frisch } = natur(this.kalender, key, h);
        this.stellen.set(k, (st = { key, laub, frisch }));
      }
      const w = 0.5 + 0.5 * Math.cos((Math.PI * (k * TAKT - s)) / WEITE);
      const { m, gruen } = heute[st.key];
      const { farbe } = BODEN[st.key];
      for (let i = 0; i < 9; i++) S[i] += w * m[i];
      S[9] += w * gruen;
      for (let i = 0; i < 3; i++) S[10 + i] += w * farbe[i];
      S[13] += w * st.laub;
      S[14] += w * st.frisch;
      summe += w;
    }
    for (let i = 0; i < 15; i++) S[i] /= summe;
    return S;
  }

  /**
   * Die Farbe am Wagen für die Hügel am Horizont (sky.js setSkyline): ihr Ton, der Bewuchs und die Wiese der Kachel, dazu
   * die Gegend (gegend.js) und der Tag (jahreszeit.js kalender).
   */
  jetzt() {
    const S = this.summe;
    return { farbe: [0, 3, 6].map((i) => S[i] * WIESE[0] + S[i + 1] * WIESE[1] + S[i + 2] * WIESE[2]), gruen: this.gruen, wiese: WIESE, laub: this.laub, frisch: this.frisch, gegend: this.stellen.get(Math.round(this.s / TAKT))?.key, tag: this.kalender };
  }
}

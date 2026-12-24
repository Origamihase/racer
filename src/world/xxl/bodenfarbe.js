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
import { GRASS_RGB } from '../../textures.js';
import { HALM } from '../kit/palette.js';
import { SOMMER } from './bodenfarbe-daten.js';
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
 * Je Gegend { farbe: Ziel in linearem Licht, gruen: Bewuchs 0 … 1, m: Matrix in Zeilen }. Ein Teil der Matrix dehnt die drei
 * Farben der Kachel einzeln, dann bleibt ihr Muster aus kühlen und warmen Flecken; im Sand soll davon nichts Grünes bleiben,
 * dort zählt nur noch ihre Helligkeit.
 */
export const BODEN = Object.fromEntries(Object.entries(SOMMER).map(([key, z]) => {
  const gruen = bewuchsAus(z);
  const gras = grasBeiQ(z[0] / z[1]);
  const farbe = erdeAus(z).map((e, i) => e + (gras[i] - e) * gruen);
  const bunt = 0.2 + 0.8 * gruen;
  const m = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.push((i === j ? (bunt * farbe[i]) / WIESE[i] : 0) + ((1 - bunt) * farbe[i] * HELL[j]) / hell(WIESE));
  return [key, { farbe, gruen, m }];
}));

const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/**
 * Farbe einer Weide oder Wiese (weide.js WIESEN: rgb in sRGB, gras: die Gegend, zu deren Boden rgb passt) in der Gegend key: Um
 * so viel, wie dort der Boden anders ist, ist es auch sie. Werte über 1 kommen vor, wo das Muster selbst grün ist (Schwaden).
 */
export function wiesenTon({ rgb, gras }, key) {
  if (!gras || !BODEN[key]) return rgb;
  const [von, nach] = [BODEN[gras].farbe, BODEN[key].farbe];
  return rgb.map((v, i) => srgb((linear(v * 255) * nach[i]) / von[i]));
}

// Der Übergang zwischen zwei Gegenden: so weit vor und hinter dem Wagen zählt eine Stelle mit, alle TAKT Meter eine
export const WEITE = 600;
const TAKT = 100;

/** Die Farbe des Bodens dort, wo der Wagen ist, als Matrix für den Shader. */
export class Bodenfarbe {
  /** ziel: die Matrix des Bodens (ground.js BODEN). */
  constructor(ziel) {
    this.ziel = ziel;
    this.stellen = new Map(); // Nummer der Stelle → Schlüssel der Gegend
    this.version = null;
    this.weg = null;
    this.gruen = 1; // Bewuchs am Wagen
    this.summe = new Float64Array(10);
  }

  /** Gegend bei s auf dem Weg trip.cur; vor dem Anfang und hinter dem Ende gilt sein erster und letzter Abschnitt. */
  static gegend(sections, s) {
    let sec = sections[0];
    for (const q of sections) {
      if (s < q.s0) break;
      sec = q;
    }
    const base = sec.orig || sec;
    return gegendBei(base, Math.min(Math.max(s, sec.s0), sec.s1) - base.s0).key;
  }

  /** Einmal je Bild: Wagen bei s auf der Fahrt trip. Nur vom Ort abhängig, nicht vom Tempo. */
  update(trip, s) {
    // Nach einem Startortwechsel kann der neue Weg dieselbe Versionsnummer haben.
    if (trip.cur !== this.weg || trip.version !== this.version) {
      this.weg = trip.cur;
      this.version = trip.version;
      this.stellen.clear();
    }
    const S = this.summe.fill(0);
    const k0 = Math.ceil((s - WEITE) / TAKT);
    const k1 = Math.floor((s + WEITE) / TAKT);
    for (const k of this.stellen.keys()) if (k < k0 || k > k1) this.stellen.delete(k);
    let summe = 0;
    for (let k = k0; k <= k1; k++) {
      let key = this.stellen.get(k);
      if (key === undefined) this.stellen.set(k, (key = Bodenfarbe.gegend(trip.cur.sections, k * TAKT)));
      const w = 0.5 + 0.5 * Math.cos((Math.PI * (k * TAKT - s)) / WEITE);
      const { m, gruen } = BODEN[key];
      for (let i = 0; i < 9; i++) S[i] += w * m[i];
      S[9] += w * gruen;
      summe += w;
    }
    for (let i = 0; i < 10; i++) S[i] /= summe;
    this.ziel.set(S[0], S[1], S[2], S[3], S[4], S[5], S[6], S[7], S[8]);
    this.gruen = S[9];
  }

  /** Die Farbe am Wagen für die Hügel am Horizont (sky.js setSkyline): ihr Ton, der Bewuchs und die Wiese der Kachel. */
  jetzt() {
    const S = this.summe;
    return { farbe: [0, 3, 6].map((i) => S[i] * WIESE[0] + S[i + 1] * WIESE[1] + S[i + 2] * WIESE[2]), gruen: this.gruen, wiese: WIESE };
  }
}

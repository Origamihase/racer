// Kulisse des Zielbrunnens (30.12.2026, Eigentümer: „Geh bitte nochmal jede Stadt durch. Suche nach Fehlern und
// Optimierungspotenzial.“): Beim Ankommen steht der Brunnen vor dem ersten Haus hinter seinem Platz. Trug es dieselbe Farbe
// wie sein Stein, sah man ihn aus dem Wagen kaum, so der rote Herkules in Heidelberg vor einer roten und der helle Neptun in
// Görlitz vor einer hellen Wand. In 188 von 427 Orten war der Unterschied kleiner als KLAR. Rein rechnerisch, ohne three.js.
import { BRUNNENTON } from './brunnenton.js';
import { PAL } from './palette.js';

/** Unter diesem Abstand verschwimmen Brunnen und Wand auf der Straße: Das Haus bekommt eine andere Farbe … */
export const KLAR = 19;
/** … und zwar eine, die mindestens so weit weg ist (die Schätzung liegt bei Ziegel und Sandstein bis zu 6 daneben). */
export const ZIEL = 23;

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const wurzel = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const kanaele = (hex) => [16, 8, 0].map((s) => linear(((hex >> s) & 255) / 255));
/** Lineare Farbe als [Helligkeit, Rot gegen Grün, Gelb gegen Blau] (CIELAB). */
function lab([r, g, b]) {
  const [x, y, z] = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883].map(wurzel);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const WEIT = 70; // m hinter dem Brunnen: Was weiter weg steht, ist aus dem Wagen klein
const weit = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
/** So verschieden sehen zwei Farben (sRGB, 0xRRGGBB) aus. */
export const abstand = (a, b) => weit(lab(kanaele(a)), lab(kanaele(b)));
/**
 * … und so verschieden Brunnen und Haus aus dem Wagen. Eine Hauswand mit ihren Fenstern, Rahmen und Schatten wirkt grauer als
 * ihr Anstrich: im Mittel über 427 Orte 46 % davon und dazu ein Grau von 17 % (gemessen an der Geometrie, je Kanal linear).
 */
export const kontrast = (ton, anstrich) => weit(lab(kanaele(ton)), lab(kanaele(anstrich).map((v) => 0.46 * v + 0.17)));

// Kräftige Anstriche, wie sie in jeder Stadt an einem einzelnen Haus vorkommen: nur, wo keine Farbe des Orts genügt
// (Ocker, Ziegelrot, Salbei, Himmelblau, Rosa, Kalkweiß, Kastanie, Taubenblau)
const EINZELSTUECK = [PAL.field[1], PAL.brick, PAL.olive[0], PAL.glass, PAL.wall[2], PAL.chalk, PAL.roof[4], PAL.roof[3]];
// (und für wenige mittelgraue Brunnen, vor denen keine davon genügt: Lindgrün, Lavendel, Goldgelb)
const NOTFALLS = [PAL.field[2], PAL.lavendel[1], PAL.awning[3]];

/**
 * Farbe für das Haus hinter dem Brunnen des Orts key: seine eigene, wo sie genügt, sonst eine aus farben (die des Orts), sonst ein
 * Einzelstück. neben: Farben der Nachbarn, die es nicht trägt; saat: damit nicht überall dieselbe kommt.
 */
export function kulissenfarbe(key, jetzt, farben, neben, saat) {
  const ton = BRUNNENTON[key];
  if (ton === undefined || kontrast(ton, jetzt) >= KLAR) return jetzt;
  const sortiert = (liste) => liste.map((f) => [kontrast(ton, f), f]).sort((a, b) => b[0] - a[0]);
  for (const liste of [farben, EINZELSTUECK]) {
    // (unter den drei deutlichsten, sonst stünde hinter jedem roten Brunnen dasselbe Haus)
    const gut = sortiert(liste.filter((f) => !neben.includes(f))).filter(([k]) => k >= ZIEL).slice(0, 3);
    if (gut.length) return gut[saat % gut.length][1];
  }
  const [k, beste] = sortiert([jetzt, ...farben, ...EINZELSTUECK])[0];
  return (k < KLAR && NOTFALLS.find((f) => !neben.includes(f) && kontrast(ton, f) >= ZIEL)) || beste;
}

/**
 * Häuser, vor denen der Brunnen { x, u } für den Fahrer steht, das wichtigste zuerst. haeuser: { x (Hausfront), seite (1 rechts,
 * −1 links), u, w, d }. Geprüft wird auf dem Weg vom Auge (32 m vorher) durch die Mitte und die beiden Ränder des Brunnens.
 */
export function dahinter(haeuser, { x, u, r = 1.2 }, auge = { x: 8.4, u: u - 32 }) {
  const treffer = new Map();
  for (const [quer, zaehlt] of [[0, 2], [-r, 1], [r, 1]]) {
    const [dx, du] = [x + quer - auge.x, u - auge.u];
    let erstes = null;
    let nah = Infinity;
    for (const h of haeuser) {
      const [x0, x1] = h.seite > 0 ? [h.x, h.x + h.d] : [h.x - h.d, h.x];
      const [t0, t1] = [(h.u - h.w / 2 - auge.u) / du, (h.u + h.w / 2 - auge.u) / du];
      const quere = [(x0 - auge.x) / dx, (x1 - auge.x) / dx].sort((a, b) => a - b);
      const [a, b] = Math.abs(dx) < 1e-6 ? [auge.x > x0 && auge.x < x1 ? -Infinity : Infinity, Infinity] : quere;
      const ein = Math.max(t0, a);
      if (ein > Math.min(t1, b) || ein <= 1 || ein >= nah || (ein - 1) * du > WEIT) continue;
      erstes = h;
      nah = ein;
    }
    if (erstes) treffer.set(erstes, (treffer.get(erstes) ?? 0) + zaehlt);
  }
  return [...treffer].sort((a, b) => b[1] - a[1]).map(([h]) => h);
}

// Wohin die Verbindungsfahrbahn im Autobahnkreuz dreht: eine Regel für die Straße der Welt (game/course.js plan) und für
// die Linie auf der Karte (navroute.js sectionPieces). Nach rechts ein Bogen, nach links die Schleife des Kleeblatts
// rechtsherum, fast geradeaus ein Schwung über die Brücke; im Linksverkehr seitenverkehrt. Lädt nichts von der Karte:
// Der Graph kommt von außen wie in course.js.
// (Code-Audit 11, R84-A182, 1.1.2027: Die Karte nahm den kürzesten Bogen auf die neue Straße, und der führte oft im
// Kreis. Am Kamener Kreuz bog die Straße von der A2 nach rechts auf die A1, die Linie fuhr dort eine Schleife von 281
// Grad links herum; auf zehn zufälligen Fahrten an 34 von 75 Wechseln.)
const TAU = Math.PI * 2;
/** Winkel auf −π … π. */
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Die Schleife dreht höchstens so weit (Bogenmaß): Mehr passt mit 180 m Halbmesser nicht zwischen ihre Ruhezonen. */
export const SCHLEIFE_MAX = 850 / 180;
/**
 * So weit vor und hinter dem Knoten zählt der Kurs einer Straße (Meter Spielstrecke, höchstens ein Viertel der Etappe),
 * gemittelt über RUNDUM davor und dahinter: wie die Ruhezonen der Welt (course.js CALM, mapCourse). Was die Karte dichter
 * am Knoten noch dreht, sind die letzten Meter einer echten Rampe.
 */
const NAH = 400;
const RUNDUM = 100;

/** Der Anteil der Etappe de, so weit vor oder hinter dem Knoten ihr Kurs zählt (NAH). */
export function anteilNah(G, de) {
  const len = G.edgeLen(G.deEdge(de));
  return Math.min(NAH, len / 4) / len;
}
/** Kurs der gerichteten Kante de dort (anteilNah) vor ihrem Ende (ende) oder hinter ihrem Anfang: Norden 0, rechts positiv. */
export function kursNah(G, de, ende) {
  const p = G.dePoints(de);
  const kx = Math.cos((((p[0][0] + p[p.length - 1][0]) / 2) * Math.PI) / 180);
  const r = RUNDUM / G.edgeLen(G.deEdge(de));
  let f0 = anteilNah(G, de) - r;
  let f1 = f0 + 2 * r;
  if (ende) [f0, f1] = [1 - f1, 1 - f0];
  const seg = [];
  let L = 0;
  for (let i = 1; i < p.length; i++) {
    const x = (p[i][1] - p[i - 1][1]) * kx;
    const y = p[i][0] - p[i - 1][0];
    const d = Math.hypot(x, y);
    seg.push([x, y, d]);
    L += d;
  }
  let [a, x, y] = [0, 0, 0];
  for (const [dx, dy, d] of seg) {
    const u = Math.min(a + d, f1 * L) - Math.max(a, f0 * L);
    if (u > 0 && d > 0) {
      x += (dx / d) * u;
      y += (dy / d) * u;
    }
    a += d;
  }
  return Math.atan2(x, y);
}

/**
 * Drehung von der Autobahn ein auf die Straße aus (gerichtete Kanten) in Bogenmaß, rechts positiv: vor dem Knoten biegt
 * die Autobahn zur Hälfte auf ihre Fortsetzung ein (halb), die Verbindung dreht den Rest (rest: wohin, −π … π), in einer
 * Schleife also gut 180 Grad andersherum (schleife: ±2π, sonst 0).
 */
export function kreuzDrehung(G, ein, aus, links = false) {
  const st = G.straight(ein);
  const k = kursNah(G, ein, true);
  const halb = st >= 0 ? wrap(kursNah(G, st, false) - k) / 2 : 0;
  const rest = wrap(kursNah(G, aus, false) - k - halb);
  const s = links ? -1 : 1; // (Linksverkehr: die Schleife führt nach rechts, linksherum)
  return { halb, rest, schleife: rest * s < 0 && TAU + rest * s <= SCHLEIFE_MAX ? s * TAU : 0 };
}

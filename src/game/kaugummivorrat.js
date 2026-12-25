// Aus genau diesen Kugeln bestehen das Fenster am Automaten, die Tafel und die Ziehung.
// Spielmischung nach dem Vorschlag zu #474 vom 25.12.2026. In Dillich (Wiki 24.03.2022)
// sind Rot und Weiß, ein Leerzug („Scambetrug“) und zwei Kugeln für eine Münze belegt.
// Die Mengen und Häufigkeiten sind Spielwerte.
import { shuffle } from '../util.js';

export const VORRAT = { rot: 8, weiss: 7, gelb: 7, gruen: 6, blau: 6, orange: 6, rosa: 5 };
const KUGELN = Object.entries(VORRAT).flatMap(([f, n]) => Array(n).fill(f));
const LEER = 0.035, DOPPELT = 0.03;

/** Alle 45 Kugeln ohne Zurücklegen. Für die Anordnung hinter Glas einen anderen Keim nehmen. */
export const mischeKugeln = (rnd) => shuffle(KUGELN, rnd);

/**
 * Vor der Frage alle zwanzig möglichen Münzen auswürfeln, auch bei einer kurzen Wette.
 * Damit verschiebt selbst ein früher Treffer die nächste Runde nicht. Ein leerer Platz
 * verbraucht eine Münze. Zwei Kugeln im selben Platz können verschiedene Farben haben.
 */
export function ziehfolge(rnd) {
  const vorrat = mischeKugeln(rnd);
  return Array.from({ length: 20 }, () => {
    const r = rnd();
    if (r < LEER) return [];
    return r < LEER + DOPPELT ? [vorrat.pop(), vorrat.pop()] : [vorrat.pop()];
  });
}

/** Exakte Chance für mindestens soll Kugeln einer Farbe unter n Ziehungen. */
export function farbchance(farbe, n, soll = 1) {
  // Wie viele Kugeln liefert der Automat? An jedem Zug kann sich die Anzahl um 0, 1 oder 2 erhöhen.
  const anzahl = new Float64Array(2 * n + 1);
  anzahl[0] = 1;
  for (let i = 0; i < n; i++) {
    for (let m = 2 * i; m >= 0; m--) {
      anzahl[m + 2] += anzahl[m] * DOPPELT;
      anzahl[m + 1] += anzahl[m] * (1 - LEER - DOPPELT);
      anzahl[m] *= LEER;
    }
  }
  // Unter m Kugeln liegen bisher j Treffer. Der Treffer auf Kugel m+1 hängt nur vom Restvorrat ab.
  const offen = new Float64Array(soll);
  offen[0] = 1;
  let nein = 0;
  for (let m = 0; m <= 2 * n; m++) {
    for (let j = soll - 1; j >= 0; j--) {
      nein += anzahl[m] * offen[j];
      const mehr = offen[j] * (VORRAT[farbe] - j) / (KUGELN.length - m);
      if (j + 1 < soll) offen[j + 1] += mehr;
      offen[j] -= mehr;
    }
  }
  return 1 - nein;
}

/** Mindestens ein Scambetrug. */
export const leerchance = (n) => 1 - (1 - LEER) ** n;

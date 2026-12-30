// Weich statt sprunghaft: Ein Wert, der bisher von einem Bild aufs nächste woanders war, geht in DAUER hinüber. Wer ihn benutzt, merkt sich beim
// Sprung, wie weit das Gezeigte vom neuen Ziel weg ist, und zeigt immer Ziel + Rest · k. Das Ziel darf sich dabei schon weiterbewegen.
// Für die Szenen der Erlebnisse (scenes/hinueber.js) und Mini Adams Arme darin (models/miniAdam.js).
import { smoothstep } from './util.js';

/** So lange dauert es (s). */
export const DAUER = 0.26;

/**
 * Auf langsamen Geräten liegt mehr Zeit zwischen zwei Bildern (s), und derselbe Sprung sieht aus wie eine zügige Bewegung. Länger als bei
 * 60 Bildern je Sekunde zählt sie darum nicht: Bei 30 sprang in Warstein der Arm des Piloten (Codex, 30.12.2026).
 */
const BILD = 1 / 60;

/** Achtet auf einen Wert. grenze: Schneller (je Sekunde) bewegt sich nichts von einem Bild aufs nächste, wenn es sich im Bild davor kaum bewegt hat. */
export class Sprung {
  constructor(grenze) {
    this.grenze = grenze;
    this.vergiss();
  }
  /** Nach einem Schnitt fängt alles neu an. */
  vergiss() {
    this.t = this.seit = -1;
    this.tempo = 0;
  }
  /** weit: So weit ist das Ziel seit dem letzten Bild gerückt, neu: Es ist ein anderes. Ergebnis: Er springt, ab jetzt geht es hinüber. */
  springt(weit, t, neu = false) {
    const dt = t - this.t;
    if (this.t < 0 || dt < 0 || dt > 0.5) {
      this.vergiss();
      this.t = t;
      return false;
    }
    const tempo = dt > 0 ? weit / dt : 0;
    const ja = neu || (weit > this.grenze * Math.min(dt, BILD) && tempo > 3 * this.tempo);
    if (dt > 0) this.tempo = tempo;
    this.t = t;
    if (ja) this.seit = t;
    return ja;
  }
  /** So viel vom Rest ist noch da (1 … 0). */
  k(t) {
    if (this.seit < 0) return 0;
    const k = 1 - smoothstep(0, DAUER, t - this.seit);
    if (k <= 0) this.seit = -1;
    return k;
  }
}

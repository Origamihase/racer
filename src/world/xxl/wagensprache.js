// Die Aufschriften der Wagen im Verkehr richten sich nach dem Land, in dem sie dazukommen (Wunsch des Eigentümers,
// 28.12.2026, #603; models/vehicles.js beschrifteAuf). Hier steht, welches das gerade ist. Wer schon fährt, behält seine
// Aufschriften, auch über die Grenze: Vor den Augen des Spielers ändert sich keine.
import { beschrifteAuf } from '../../models/vehicles.js';
import { spracheBei } from './landessprache.js';

/** Neue Wagen tauchen bis zu so viele Meter vor dem Spieler auf: Es zählt das Land dort. */
export const WAGEN_VORAUS = 600;

export class WagenSprache {
  /** @param {import('./world.js').XxlWorld} welt */
  constructor(welt) {
    this.welt = welt;
    this.reset();
  }

  /** Neue Fahrt: Beim nächsten update gilt die Sprache sofort, denn gleich füllt sich die Straße. */
  reset() {
    if (this.bau?.offen) this.welt.raten.lass(this.bau);
    this.bau = null;
    this.lang = null;
  }

  /** Einmal je Bild, ehe Wagen dazukommen; s: der Spieler auf seinem Weg. */
  update(s) {
    const L = this.welt.trip.cur.sections;
    const sec = L.find((c) => s + WAGEN_VORAUS < c.s1) ?? L[L.length - 1];
    if (!sec) return;
    const lang = spracheBei(sec, s + WAGEN_VORAUS);
    if (lang === this.lang) return;
    const sofort = this.lang === null;
    if (this.bau?.offen) this.welt.raten.lass(this.bau);
    this.lang = lang;
    this.bau = this.welt.raten.neu(beschrifteAuf(lang), sofort);
  }
}

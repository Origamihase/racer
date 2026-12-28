// Die Aufschriften der Wagen im Verkehr richten sich nach dem Land, in dem sie dazukommen (Wunsch des Eigentümers,
// 28.12.2026, #603; models/vehicles.js neuBeschriften). Es zählt die Stelle, an der ein Wagen auf die Straße kommt: Vor der
// Grenze kann der nächste schon drüben beginnen und der übernächste noch hier. Deshalb stehen die Blätter aller Sprachen
// bereit, die es im Bereich um den Spieler gibt. Wer schon fährt, behält seine Aufschriften, auch über die Grenze: Vor den
// Augen des Spielers ändert sich keine.
import { blattHolen, blattLassen } from '../../models/vehicles.js';
import { spracheBei } from './landessprache.js';

/**
 * Der Bereich in Metern hinter und vor dem Spieler. Neue Wagen kommen bis zu 190 m hinter ihm (world/traffic.js NACHSCHUB)
 * und bis zu 1.300 m vor ihm dazu (spawnOncoming). Der Rest nach vorn ist Zeit, das Blatt in Raten zu zeichnen.
 */
export const WAGEN_BEREICH = { hinten: 200, vorn: 2000 };

export class WagenSprache {
  /** @param {import('./world.js').XxlWorld} welt */
  constructor(welt) {
    this.welt = welt;
    this.blaetter = new Map(); // fremde Sprache → der Bau ihres Blatts (raten.js)
    this.da = new Set(); // fremde Sprachen im Bereich, in diesem Bild
    this.neu = true; // beginnt gerade eine Fahrt?
  }

  /** Neue Fahrt: Beim nächsten update stehen alle Blätter sofort da, denn gleich füllt sich die Straße. */
  reset() {
    for (const lang of this.blaetter.keys()) this.lass(lang);
    this.neu = true;
  }

  lass(lang) {
    const bau = this.blaetter.get(lang);
    this.blaetter.delete(lang);
    if (bau.offen) this.welt.raten.lass(bau);
    else blattLassen(lang);
  }

  /** Die Sprache des Lands bei s auf dem Weg des Spielers. */
  bei(s) {
    const L = this.welt.trip.cur.sections;
    const sec = L.find((c) => s < c.s1) ?? L[L.length - 1];
    return sec ? spracheBei(sec, s) : 'de';
  }

  /** Einmal je Bild, ehe Wagen dazukommen; s: der Spieler auf seinem Weg. */
  update(s) {
    const { da, blaetter, neu } = this;
    const [von, bis] = [s - WAGEN_BEREICH.hinten, s + WAGEN_BEREICH.vorn];
    da.clear();
    // (auf einem Abschnitt wechselt das Land höchstens einmal, an borderS: Seine beiden Enden genügen)
    for (const c of this.welt.trip.cur.sections) {
      if (c.s1 > von && c.s0 < bis) da.add(spracheBei(c, Math.max(von, c.s0))).add(spracheBei(c, Math.min(bis, c.s1)));
    }
    da.delete('de'); // (das deutsche Blatt liegt immer bereit)
    for (const lang of blaetter.keys()) if (!da.has(lang)) this.lass(lang);
    // am Anfang der Fahrt und nach einem Sprung in ein anderes Land gleich ganz, sonst in Raten
    const hier = this.bei(s);
    for (const lang of da) if (!blaetter.has(lang)) blaetter.set(lang, this.welt.raten.neu(blattHolen(lang), neu || lang === hier));
    this.neu = false;
  }
}

// Was Zuschauer zu ihrer Spende schreiben: wofür sie ist, einen Gruß oder, am Ziel, einen Ort. Die Texte stammen aus
// dem SkylineTV-Wissensarchiv (src/data-spenden.js). In einem Stream kommt jeder einmal dran, bevor sich einer
// wiederholt.
//
// Eigener Bereich des Zufalls (zufall.js): Welcher Text kommt, ändert nichts am übrigen Stream.
import { ORTSSPENDEN, SPENDENGRUESSE, SPENDENZWECKE } from '../data-spenden.js';
import { fmtCent } from '../util.js';
import { stapel, zufall } from '../zufall.js';

const WURF = zufall('spendentexte');
const ZUR_SPENDE = [...SPENDENZWECKE, ...SPENDENGRUESSE.map((e) => ({ ...e, gruss: true }))];
const HIER = ORTSSPENDEN.filter((e) => e.ort);
const IRGENDWO = ORTSSPENDEN.filter((e) => !e.ort);

/** So oft steht bei einer Ortsspende ein Text, der nicht vom erreichten Ort handelt. */
export const ORT_ANTEIL = 0.25;

const gruss = (name, betrag, t) => ({ name, what: '', line: `${name} hat ${fmtCent(betrag)} gespendet: »${t}«` });

/** James’ Zeile zu einer Ortsspende. Kurz gehalten, es kommen ja mehrere hintereinander: „Ortsspende von …: 5,00 €“ */
export const ortsspende = (name, betrag, t) => `Ortsspende von ${name}: ${fmtCent(betrag)}${t ? ` für »${t}«` : ''}`;

export class Spendentexte {
  constructor() {
    this.zurSpende = stapel(WURF, ZUR_SPENDE);
    this.hier = stapel(WURF, HIER);
    this.irgendwo = stapel(WURF, IRGENDWO);
    this.reset();
  }

  /** Neuer Stream (Game.start). Die Stapel beginnen von selbst von vorn, wie jeder Bereich des Zufalls. */
  reset() {
    // wer es sich anders überlegt hat und gleich noch einmal schreibt: { name, t }
    this.nochmal = null;
  }

  /**
   * Eine Spende des Streams, wie Game.donate sie braucht: { name, what, line }. name: wer an der Reihe ist · betrag in
   * Euro · dazu: ob etwas dabeisteht · echt: einer der Discord-Fans (data-discord.js). Sie sind echte Leute, und was hier
   * steht, hat jemand anders geschrieben, also steht bei ihnen nie etwas dabei.
   * Hat es sich jemand anders überlegt (dann), kommt auch die nächste Spende von ihm.
   */
  spende(name, betrag, dazu, echt = false) {
    if (echt) return { name, what: '' };
    if (this.nochmal) {
      const n = this.nochmal;
      this.nochmal = null;
      return gruss(n.name, betrag, n.t);
    }
    if (!dazu) return { name, what: '' };
    const e = this.zurSpende();
    if (e.dann) this.nochmal = { name, t: e.dann };
    return e.gruss ? gruss(name, betrag, e.t) : { name, what: e.t };
  }

  /**
   * Was bei den n Ortsspenden an diesem Ort steht (ort: Schlüssel in places), je Spende ein Text oder ''. Die erste
   * trägt einen über diesen Ort, wenn es einen gibt, von den übrigen etwa jede vierte irgendeinen (ORT_ANTEIL).
   */
  ortsspenden(ort, n) {
    const out = [];
    // (die Antwort auf einen Text steht bei der nächsten Spende: Zur letzten passt keiner, der eine hat)
    const passt = (e) => !e.dann || out.length < n - 1;
    while (out.length < n) {
      let e = out.length ? null : this.hier((x) => x.ort === ort && passt(x));
      if (!e && WURF.chance(ORT_ANTEIL)) e = this.irgendwo(passt);
      out.push(e ? e.t : '');
      if (e?.dann) out.push(e.dann);
    }
    return out;
  }
}

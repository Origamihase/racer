// Was der Chat eben schon erzählt hat, auch wenn drumherum andere Wörter stehen.
// Dasselbe Zitat steht in manchen Vorräten zweimal, einmal mit und einmal ohne die Geschichte dazu, oder im Vorrat und beim
// Ort, aus dem es stammt. Und zu manchem Ort gibt es zwei Zeilen über dasselbe: „Prag 2021: Spielemuseum mitten im
// Einkaufszentrum“ und „Prag 2021: Spielemuseum im Einkaufszentrum“ standen kurz nacheinander im Chat. (Code-Audit 11
// R81-A29, 31.12.2026: In 16 Stunden brachte der Chat allein „Jetzt habe ich wieder drei Abonnenten mehr“ 35-mal binnen
// einer halben Stunde in der anderen Fassung noch einmal.) Keine Zeile fällt weg: Kommt die eine, wartet die andere.
import { hashString } from '../util.js';

/** So viele Wörter hintereinander, und es ist derselbe Satz. */
export const WORTE = 5;
/** So lange bringt der Chat ihn nicht noch einmal: so viele Zeilen aus den Vorräten, rund eine halbe Stunde. */
export const ERZAEHLT_RUHE = 1400;

/** Alle Folgen von WORTE Wörtern in einer Zeile, jede als Zahl. Eine Lücke ({ort}) unterbricht sie. */
export function wortfolgen(zeile) {
  const aus = [];
  for (const teil of zeile.toLowerCase().split(/\{[^}]*\}/)) {
    const w = teil.match(/[a-zà-ɏ0-9]+/g) || [];
    for (let i = WORTE; i <= w.length; i++) aus.push(hashString(w.slice(i - WORTE, i).join(' ')));
  }
  return aus;
}

/**
 * Bringt eine Zeile über einen Ort nach einer anderen über ihn nichts Neues (neu und alt: worum es geht, durchsagen.js kern)?
 * Zwei Wörter hat sie mit ihr gemeinsam, und das sind mindestens drei von fünf ihrer eigenen. Umgekehrt darf die reichere
 * nach der knappen kommen: Erst „2026 gab's da das Festival ohne Bands“, dann der Witz darüber.
 */
export function nichtsNeues(neu, alt) {
  let n = 0;
  for (const w of neu) if (alt.has(w)) n++;
  return n >= 2 && n >= 0.6 * neu.size;
}

/** Die Wortfolgen, die zuletzt zu lesen oder zu hören waren: Folge → die wievielte Zeile aus den Vorräten das war. */
export class Erzaehlt {
  constructor() {
    this.wann = new Map();
  }

  /** zeile ist eben gefallen, bei Zeile nr aus den Vorräten (Game.chatNr). */
  merke(zeile, nr) {
    for (const f of wortfolgen(zeile)) {
      this.wann.delete(f);
      this.wann.set(f, nr);
    }
    // (die ältesten stehen vorn)
    for (const [f, n] of this.wann) {
      if (nr - n < ERZAEHLT_RUHE) return;
      this.wann.delete(f);
    }
  }

  /** Fiel ein Stück dieser Zeile eben schon, bei nr noch keine ERZAEHLT_RUHE her? selbst: Bei dieser Nummer kam sie selbst zuletzt. */
  schon(zeile, nr, selbst = -1) {
    return wortfolgen(zeile).some((f) => {
      const n = this.wann.get(f);
      return n > selbst && nr - n < ERZAEHLT_RUHE;
    });
  }
}

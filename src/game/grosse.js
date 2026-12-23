// Die großen Streamer, die beim Stream vorbeischauen (nur auf der Reise, nur mit ausgedachten Namen): König Knolli
// raidet, BontanaBack bietet groß, und Scarbex kann beides (der Eigentümer, 22.12.2026: „Füge bitte Scarbex als großen
// Streamer hinzu. Er soll wie König Knolli oder BontanaBack agieren können.“). Was jemand sagt, steht in data.js
// (CREW_LINES, CHAT) und data-chat.js, wie oft geraidet wird, in data.js CREW, wie ein großes Gebot läuft, in economy.js
// BONTANA – hier steht, wer es ist.
//
// Jeder raidet höchstens einmal. Die Großgebote laufen unabhängig davon weiter. Raidet König Knolli zuerst,
// bietet Scarbex als Erster groß, sonst BontanaBack. Wer den ersten Raid hat, wechselt von Stream zu Stream
// (save.stats.runs zählt die abgerechneten). Ohne Zufall: So kommt jeder dran, und kein Wurf verschiebt den übrigen
// Stream. Reine Daten und Logik ohne Grafik (läuft unter Node).
import { CREW, CREW_LINES, CHAT } from '../data.js';
import { BONTANA } from './economy.js';

/**
 * Wer raidet: id (auch das Stichwort seiner Memes, data-memes.js, und seine Uhr in Game.crewT), name, kurz (wie ihn der
 * Chat ruft), zeichen, hallo (sein Gruß), leute (seine Partypeople), jubel (er oder ein Zuschauer), danke (nie er selbst).
 */
export const RAIDER = [
  { id: 'knolli', name: CREW.knolli, kurz: 'Knolli', zeichen: '👑', hallo: CREW_LINES.knolliHallo, leute: CREW_LINES.raider, jubel: CREW_LINES.knolliJubel, danke: CREW_LINES.danke },
  { id: 'scarbex', name: CREW.scarbex, kurz: 'Scarbex', zeichen: '🚲', hallo: CREW_LINES.scarbexHallo, leute: CREW_LINES.scarbexLeute, jubel: CREW_LINES.scarbexJubel, danke: CREW_LINES.scarbexDanke },
];

/**
 * Wer groß bietet (economy.js BONTANA, Plan-Art 'bontana'): rein (der Chat, wenn er einsteigt und nachlegt), selbst
 * (sein Gruß), konter (zu dem, der dagegenhält), schluss (sein letztes Wort), ende (der Chat danach).
 */
export const GROSSBIETER = [
  { id: 'bontana', name: BONTANA.name, rein: CHAT.bontana, selbst: CHAT.bontanaSelbst, konter: CHAT.bontanaKonter, schluss: CHAT.bontanaSchluss, ende: CHAT.bontanaEnde },
  { id: 'scarbex', name: CREW.scarbex, rein: CHAT.scarbex, selbst: CHAT.scarbexSelbst, konter: CHAT.scarbexKonter, schluss: CHAT.scarbexSchluss, ende: CHAT.scarbexEnde },
];

/** Wer gerade dran ist, je Stream (Game.grosse). */
export class Grosse {
  constructor() {
    this.reset();
  }

  /** Ein neuer Stream. n: wie viele Streams der Spielstand schon abgerechnet hat – im nächsten fängt der andere an. */
  reset(n = 0) {
    // (gerade oder ungerade; ohne Zahl wie 0)
    const erster = n & 1;
    this.offen = [...RAIDER.slice(erster), ...RAIDER.slice(0, erster)];
    this.bietN = 1 - erster;
    // wer zuletzt geraidet hat (FACTS knolli und scarbex) und wer gerade groß bietet
    this.raidVon = null;
    this.bietet = null;
  }

  /** Wer als Nächster raidet (der Wunschbrunnen nennt ihn vorher). */
  get raider() {
    return this.offen[0] ?? null;
  }

  /** Nach dem letzten Raid bleibt sein Absender für die laufenden Reaktionen erhalten. */
  raidet() {
    if (!this.raider) return null;
    this.raidVon = this.offen.shift();
    return this.raidVon;
  }

  /**
   * Der Großbieter: Mit seinem ersten Gebot (first) steigt der Nächste ein und bleibt es bis zum letzten. Gezählt wird
   * erst hier – ein Auftritt, der geplant war und vor seinem ersten Gebot endet, nimmt niemandem den Platz.
   */
  bieter(first) {
    if (first || !this.bietet) this.bietet = GROSSBIETER[this.bietN++ % GROSSBIETER.length];
    return this.bietet;
  }
}

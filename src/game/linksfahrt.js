// Linksverkehr (Besitzer, 08.12.2026, Idee 9 aus dem Wissensarchiv): Kommt Mini Adam in einem Stream zum ersten Mal
// in ein Land mit Linksverkehr (map/linksverkehr.js: GB, IE, MT, JP), bittet er den Chat um Hilfe – wie Adam in
// Malta am 07.06.2018, als er zum ersten Mal live links fuhr (https://youtu.be/XuR-yL3Ily0?t=2706, Whisper 0:45:20 bis
// 0:46:08): „Leute, ihr müsst mir wirklich helfen … das ist jetzt kein Spiel.“ – „Schreibt bitte in jedem zweiten Wort
// links.“ Der Chat versteht es falsch: „Werden Links vom Nightbot gesperrt?“ – „Nein, nicht Links … dass ich links
// fahren soll.“ Die Sätze nennen die Seite schon so, wie man sie sieht (FEST: nicht tauschen).
//
// Dazu kommt in diesen Ländern die Box des Bundesamts für Güterverkehr als Sprachdurchsage (data.js DURCHSAGEN, when
// linksverkehr), auf der Autobahn bittet OMI um „Die rechte Fahrspur ist freigeschaltet.“ (die Seiten tauscht main.js).
import { secLinks, FEST } from '../map/linksverkehr.js';

/** Die Szene: wann (Sekunden nach dem Ankommen) wer was sagt. after: so lange nach dem Terminal, chatName: wer fragt. */
export const LINKSFAHRT = {
  after: 4,
  min: 30, // frühestens so lange nach dem Beginn des Streams (sonst gleich nach dem Start in London)
  // (Adam sagte „Leute“; die Zuseher heißen im Spiel Partypeople: der Eigentümer, 22.12.2026)
  saetze: [
    { t: 0, adam: 'Partypeople, ihr müsst mir wirklich helfen … das ist jetzt kein Spiel.' },
    { t: 5.5, adam: 'Schreibt bitte in jedem zweiten Wort links.' },
    { t: 9.5, chat: 'Werden Links vom Nightbot gesperrt?' },
    { t: 12.5, adam: 'Nein, nicht Links … dass ich links fahren soll.' },
  ],
};

export class Linksfahrt {
  /** g: das Spiel (Game: world, t, tv, charging, automat, later, chat, speech, ui). */
  constructor(g) {
    this.g = g;
    this.reset();
  }

  /** Neuer Stream: Mini Adam kennt den Linksverkehr noch nicht. */
  reset() {
    this.done = false;
    this.since = -1; // seit wann der Wagen hinter dem Terminal im Linksverkehr fährt
  }

  update() {
    const g = this.g;
    if (this.done || !g.world || !g.world.trip) return;
    const sec = g.world.trip()?.section;
    if (!sec || !secLinks(sec) || sec.kind === 'term') {
      this.since = -1;
      return;
    }
    if (this.since < 0) this.since = g.t;
    if (g.t - this.since < LINKSFAHRT.after || g.t < LINKSFAHRT.min || g.tv || g.charging || g.automat) return;
    this.done = true;
    for (const z of LINKSFAHRT.saetze) g.later(z.t, () => (z.adam ? this.adam(z.adam) : g.chat(FEST + z.chat)));
  }

  /** Ein Satz von Mini Adam: gesprochen und als Zeile am Rand. */
  adam(text) {
    const g = this.g;
    let said = null;
    const d = g.speech?.say?.(FEST + text, 'adam', { onStart: (dd) => (said = g.ui.adam(FEST + text, dd + 0.8)), onDrop: () => said && (said.t = 0) });
    if (!d) g.ui.adam(FEST + text, 3.5);
    else g.voiceUntil = Math.max(g.voiceUntil, g.t + d + 0.6);
  }
}

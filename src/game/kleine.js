// Die kleinen Streamer: Alle paar Minuten schaut einer mit seinen wenigen Leuten vorbei (der Eigentümer, 23.12.2026:
// „Mach die Raids der großen Streamer seltener und die Raids der kleinen Streamer öfter“). Wie oft und mit wie vielen,
// steht in data.js CREW.klein, was dabei gesagt wird und woher es stammt, in CREW_LINES. Die beiden großen: Game.raid und
// grosse.js.
//
// Jeder Kanal kann pro Stream einmal raiden. Die kleinen Kanäle sind ausgedacht (data-nicks.js kanalAus).
//
// Eigener Bereich des Zufalls (zufall.js): Was hier gewürfelt wird, verschiebt keinen Wurf anderswo. Die Sätze nimmt der
// Chat wie immer aus seinem Vorrat (Game.chatLine), ohne Wiederholung.
import { CREW, CREW_LINES, viewerNameAt, fillTemplate } from '../data.js';
import { RAIDER } from './grosse.js';
import { kanalAus } from '../data-nicks.js';
import { fmtNum } from '../util.js';
import { zufall } from '../zufall.js';

const WURF = zufall('kleinraids');
const K = CREW.klein;
/** So viele Sekunden schreiben Streamer, Partypeople und Chat zu einem Raid. */
const DAUER = 7;
const minuten = ([von, bis]) => WURF.rand(von, bis) * 60;
const zuschauer = () => viewerNameAt(WURF.randInt(0, 9972));

export class KleineStreamer {
  constructor(game) {
    this.g = game;
  }

  /** Ein neuer Stream (Game.start, nach zufallKeim). */
  reset() {
    this.uhr = minuten(K.first);
    this.namen = new Set(RAIDER.map(({ name }) => name.toLowerCase()));
  }

  /** Ist nach 50 Versuchen kein Name frei, fällt dieser Raid aus. */
  neuerKanal() {
    for (let i = 0; i < 50; i++) {
      const name = kanalAus(WURF.random);
      const id = name.toLowerCase();
      if (this.namen.has(id)) continue;
      this.namen.add(id);
      return name;
    }
    return null;
  }

  /**
   * Passt ein kleiner Raid gerade? Nicht in einer Folge BrunnenTV und nicht kurz davor, nicht am Automaten oder beim
   * Einkauf, nicht beim Hausmeister der Großfamilie und nicht dicht vor oder nach einem großen Raid.
   */
  passt() {
    const g = this.g;
    // Der Wunschbrunnen kann den nächsten großen Raid vorziehen (wunschTick).
    const w = g.wunschOffen;
    const wunschIn = w?.kind === 'raid' && w.ok && w.gast === g.grosse.raider ? w.at - g.t : Infinity;
    return g.folgeIn() > DAUER && !g.automat && !g.gags.famila.laeuft && Math.min(g.crewT.raid, wunschIn, g.t - g.raidT) > K.abstand;
  }

  /** Jeder Schritt der Fahrt außer im Funkloch (Game.updateCrew). Passt es gerade nicht, kommt der Raid etwas später. */
  update(dt) {
    this.uhr -= dt;
    if (this.uhr > 0) return;
    const jetzt = this.passt();
    this.uhr = jetzt ? minuten(K.every) : K.warten;
    if (jetzt) this.raid();
  }

  /**
   * Der Raid: Nora sagt ihn an, ein paar Zuschauer kommen dazu, Mini Adam lächelt. Dann grüßt der Streamer, seine Leute
   * sagen Hallo, und oft antwortet jemand aus dem eigenen Chat.
   */
  raid() {
    const g = this.g;
    const name = this.neuerKanal();
    if (!name) return;
    const n = Math.round(K.n[0] + (K.n[1] - K.n[0]) * WURF.random() ** K.schief);
    const texte = { name, n: fmtNum(n) };
    const schreibt = (wer, vorrat) => g.chat(fillTemplate(g.chatLine(vorrat), texte), wer);

    g.eco.raidIn(n, CREW.raid.fade, 'kleinerRaid');
    g.viewers = g.eco.viewers;
    g.thank('raids', name, n);
    g.bot('nora', fillTemplate(CREW_LINES.kleinRaid, texte));
    g.ui.toast(`${K.zeichen} Raid von ${name}: +${texte.n} Zuschauer`, 'good', 'kleinraid');
    g.onMood('happy', 0.6);

    g.later(1.3, () => schreibt(name, CREW_LINES.kleinHallo));
    const leute = n < 20 ? 1 : n < 60 ? 2 : 3;
    for (let i = 0; i < leute; i++) g.later(2.6 + i * WURF.rand(0.7, 1.1), () => schreibt(g.neuerName(zuschauer()), CREW_LINES.kleinLeute));
    if (WURF.chance(K.antwort)) g.later(5.4, () => schreibt(zuschauer(), CREW_LINES.kleinChat));
  }
}

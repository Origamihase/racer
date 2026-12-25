// „Oha!“ bei Überraschungen (Eigentümer, 24.12.2026). Wortlaut und Stellen in den Streams
// https://github.com/Origamihase/racer/issues/305#issuecomment-8046119901
import { hashString } from '../util.js';
import { folge } from '../zufall.js';

const SATZ = {
  spende: 'Oha, da fängt die Eskalation ja langsam an.',
  gebot: 'Oha. Wow.',
  regen: 'Oha, ich werde nass.',
  raid: 'Oha, das ist groß.',
  abos: 'Oha, das ist aber lieb.',
  laden: 'Oha, hier kannst du dein Auto laden.',
};
// Vier Stunden stream-sim mit den vier Fahrweisen, Saat 13 bis 16. Ab 100 Euro bleiben
// 16 von 4.289 Spenden und 10 von 161 Gebotssprüngen, ab 20 Abos 11 von 106 Paketen.
// Nur die vier großen Raids ruft stream.js auf. Die kleinen aus kleine.js bleiben außen vor.
const FRIST = 0.7;

export class Oha {
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  reset(seed) {
    this.rnd = folge(hashString('Oha!' + seed));
    this.zeiten = [];
    this.zuletzt = null;
    this.laden = false;
    this.ruheBis = 0;
    this.offen = null;
  }

  unfall() {
    this.offen = null;
    this.ruheBis = this.g.t + 5;
  }

  passt() {
    const g = this.g;
    return g.running && !g.over && g.t >= this.ruheBis && !g.tv && !g.charging && !g.automat &&
      !g.halt && !g.navi.stopping && !(g.funkloch > 0) && g.folgeIn() > 5;
  }

  // Erst am Ende des Bildes rufen. Dasselbe Manöver kann beim zweiten Wagen doch noch ein Rempler sein.
  merke(art, gilt = null) {
    const g = this.g;
    if (this.offen || art === this.zuletzt || (art === 'laden' && this.laden) || !this.passt()) return;
    if (this.zeiten.length && g.t - this.zeiten.at(-1) < 240) return;
    if (this.zeiten.length === 8 && g.t - this.zeiten[0] < 3600) return;
    // Spricht jemand, bleibt nur das Gesicht. Auch ein gerade endender Satz gibt den Ruf nicht nachträglich frei.
    if (this.belegt()) {
      g.onMood('startled', 0.75);
      return;
    }
    this.offen = { art, gilt, bis: g.t + FRIST };
  }

  belegt() {
    const g = this.g;
    return g.speech.busy || g.speech.queue.length || g.t < g.dsHold || g.t < g.voiceUntil;
  }

  ruf() {
    if (!this.offen) return;
    const { art, gilt, bis } = this.offen;
    this.offen = null;
    const g = this.g;
    const aktuell = () => g.t <= bis && g.t >= g.voiceUntil && g.t >= g.dsHold && this.passt() && (!gilt || gilt());
    if (!aktuell()) return;
    if (this.belegt()) {
      g.onMood('startled', 0.75);
      return;
    }
    const text = SATZ[art] && this.rnd() < 0.25 ? SATZ[art] : 'Oha!';
    let zeile;
    // Auch die kurze Pause zwischen zwei Sätzen zählt zur Frist. Erst ein gesprochener Ruf zählt zum Limit.
    g.speech.say(text, 'adam', {
      stale: bis - g.t,
      wortlaut: () => (aktuell() ? text : null),
      onStart: (d) => {
        this.zuletzt = art;
        this.zeiten.push(g.t);
        if (this.zeiten.length > 8) this.zeiten.shift();
        if (art === 'laden') this.laden = true;
        g.onMood('startled', 1);
        // Wie bei den anderen kurzen Ansagen erst beim tatsächlichen
        // Sprechbeginn leiser stellen, für die Dauer der eingeblendeten Zeile.
        g.voiceUntil = Math.max(g.voiceUntil, g.t + d + 0.8);
        zeile = g.ui.adam(text, d + 0.8);
      },
      onDrop: () => { if (zeile) zeile.t = 0; },
    });
  }
}

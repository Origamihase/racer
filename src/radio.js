// Das Autoradio (der Eigentümer, 27.11.2026: „Ja, bau bitte die Möglichkeit ein, diesen Sender zu hören“ – JAM FM,
// ein Sender, bei dem Adam war; „Wenn man den Radio umschaltet, sollte Bayern 1 kommen“; „Standardmäßig sollte das
// Radio aus sein“). Taste R (oder der Knopf in der Pause) schaltet weiter: aus → JAM FM → Bayern 1 → Bananensaft Boost → aus.
// Bananensaft Boost (der Eigentümer, 07.12.2026: sein eigenes Lied über Adam und SkylineTV LIVE, „Nachdem das MP3 fertig
// abgespielt wurde, soll sich der Radio auch ausschalten“) ist kein Webradio, sondern ein Lied aus docs/audio/: Es läuft
// jedes Mal von vorn, im Hintergrund hält es an und spielt danach weiter, und am Ende schaltet sich das Radio aus.
//
// Die Sender kommen als Webradio aus dem Netz (ein <audio>-Element, nicht über Web Audio: so braucht der Strom keine
// Freigabe für fremde Seiten). Klappt eine Adresse nicht, versucht es die nächste; klappt keine, zeigt das Radio
// „kein Empfang“. Während OMI oder das Sprachstudio sprechen, wird es leiser, ohne Ton (Einstellungen) ist es stumm.
// Bei jeder Fahrt und jedem Laden der Seite ist es zuerst aus.

/**
 * stations: Name, Kürzel fürs Display und Adressen der Streams (https: Die Seite läuft über https, http-Ströme würde
 * der Browser sperren). vol: Lautstärke des Radios bei vollem Regler (0…1, mal gain), duck: Anteil davon, solange jemand spricht, fade: Sekunden
 * (Zeitkonstante) fürs Ein- und Ausblenden, wait: so viele Sekunden darf ein Sender zum Anlaufen brauchen.
 */
export const RADIO = {
  stations: [
    {
      id: 'jamfm',
      name: 'JAM FM',
      urls: ['https://stream.jam.fm/jamfm-live/mp3-128/', 'https://stream.jam.fm/jamfm-live/mp3-192/', 'https://stream.jam.fm/jamfm-live/aac-64/'],
    },
    {
      id: 'bayern1',
      name: 'Bayern 1',
      urls: ['https://dispatcher.rndfnk.com/br/br1/obb/mp3/mid', 'https://dispatcher.rndfnk.com/br/br1/obb/mp3/high', 'https://dispatcher.rndfnk.com/br/br1/obb/mp3/low'],
    },
    {
      // song: ein Lied (liegt neben index.html, Adresse relativ), kein Live-Strom
      id: 'bananensaft',
      name: 'Bananensaft Boost',
      urls: ['audio/bananensaft-boost.mp3'],
      song: true,
    },
  ],
  // (gain aus den Einstellungen: Radio-Lautstärke mal Lautstärke; mit 0,5 und 0,8 sind es 0,28 – der Eigentümer fand 0,55
  // „ein wenig laut“ und wollte einen Regler)
  vol: 0.7,
  duck: 0.3,
  fade: 0.25,
  wait: 12,
};

export class Radio {
  /** make: baut das Abspielgerät (im Browser ein <audio>-Element; die Prüfstände geben eine Attrappe). */
  constructor(make = () => new window.Audio()) {
    this.make = make;
    this.el = null;
    this.index = -1; // -1: aus, sonst RADIO.stations[index]
    this.url = 0; // welche Adresse des Senders gerade versucht wird
    this.status = 'aus'; // 'aus' | 'sucht' | 'an' | 'kein Empfang'
    this.level = 0; // aktuelle Lautstärke (blendet weich)
    this.since = 0; // Sekunden seit dem Umschalten (für RADIO.wait)
    this.onChange = null; // (radio) => void: Sender oder Empfang hat sich geändert
    this.attempt = 0; // Nummer des Versuchs (play): Fehler eines älteren Versuchs zählen nicht
    this.failedAt = -1;
    this.ended = false; // true: das Lied ist zu Ende gespielt und hat das Radio ausgeschaltet (bis zum nächsten Umschalten)
  }

  /** Der Sender, der läuft (oder null). */
  get station() {
    return this.index >= 0 ? RADIO.stations[this.index] : null;
  }

  /** Was das Display zeigt: Name und Empfang (oder null, wenn das Radio aus ist). */
  get label() {
    const S = this.station;
    if (!S) return null;
    return this.status === 'kein Empfang' ? S.name + ' · kein Empfang' : this.status === 'sucht' ? S.name + ' · sucht …' : S.name;
  }

  /** Weiterschalten: aus → erster Sender → zweiter → … → aus. Muss aus einer Nutzer-Geste kommen (Autoplay). */
  cycle() {
    this.tune(this.index + 1 < RADIO.stations.length ? this.index + 1 : -1);
    return this.station;
  }

  /** Einen Sender wählen (-1: aus). */
  tune(index) {
    this.index = index;
    this.ended = false;
    this.url = 0;
    this.since = 0;
    if (index < 0) {
      this.stop();
      this.status = 'aus';
    } else this.play();
    this.onChange?.(this);
  }

  /** Seite im Hintergrund (on) oder wieder da: anhalten, danach wieder live einsteigen. */
  hold(on) {
    if (this.index < 0 || !this.el) return;
    if (on) this.el.pause?.();
    else if (this.status === 'kein Empfang') return;
    // ein Lied spielt dort weiter, wo es angehalten hat; ein Live-Strom steigt neu ein
    else if (this.station.song && this.el.src) {
      const p = this.el.play?.();
      if (p && p.catch) p.catch(() => {});
    } else this.play();
  }

  /** Aus (auch beim Verlassen der Seite). */
  off() {
    if (this.index >= 0) this.tune(-1);
  }

  play() {
    const S = this.station;
    if (!S) return;
    if (!this.el) {
      this.el = this.make();
      this.el.preload = 'none';
      this.el.loop = false;
      // (für einen Live-Strom: nichts zwischenspeichern, was nicht gebraucht wird)
      // (ein Fehler kommt oft doppelt: als Ereignis und als abgelehntes play(); er zählt einmal je Versuch)
      this.el.addEventListener?.('error', () => this.failed(this.attempt));
      // ein Lied ist zu Ende: Das Radio schaltet sich aus (ein Live-Strom endet nie, bricht er ab, meldet er error)
      this.el.addEventListener?.('ended', () => {
        if (!this.station?.song) return;
        this.tune(-1);
        this.ended = true;
        this.onChange?.(this);
      });
      this.el.addEventListener?.('playing', () => {
        if (this.status !== 'an' && this.index >= 0) {
          this.status = 'an';
          this.onChange?.(this);
        }
      });
    }
    this.status = 'sucht';
    this.el.volume = this.level = 0;
    this.el.src = S.urls[this.url];
    const n = ++this.attempt;
    const p = this.el.play?.();
    if (p && p.catch) p.catch(() => this.failed(n));
  }

  /** Diese Adresse geht nicht: die nächste, sonst „kein Empfang“. */
  failed(n = this.attempt) {
    const S = this.station;
    if (!S || this.status === 'kein Empfang' || n !== this.attempt || this.failedAt === n) return;
    this.failedAt = n;
    if (this.url + 1 < S.urls.length) {
      this.url++;
      this.since = 0;
      this.play();
      return;
    }
    this.stop();
    this.status = 'kein Empfang';
    this.onChange?.(this);
  }

  stop() {
    if (!this.el) return;
    this.attempt++; // (was der alte Strom noch meldet, zählt nicht mehr)
    this.el.pause?.();
    this.el.removeAttribute?.('src');
    this.el.load?.();
    this.level = 0;
  }

  /**
   * Jedes Bild: Lautstärke (sound: Ton an, duck: gerade spricht jemand), und wer zu lange sucht, versucht die nächste
   * Adresse.
   */
  update(dt, { sound = true, duck = false, gain = 1 } = {}) {
    if (this.index < 0 || !this.el) return;
    this.since += dt;
    if (this.status === 'sucht' && this.since > RADIO.wait) {
      this.failed();
      return;
    }
    const want = sound && this.status === 'an' ? RADIO.vol * gain * (duck ? RADIO.duck : 1) : 0;
    this.level += (want - this.level) * Math.min(1, dt / RADIO.fade);
    this.el.volume = Math.max(0, Math.min(1, this.level));
  }
}

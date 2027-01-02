// Das Autoradio (der Eigentümer, 27.11.2026: „Ja, bau bitte die Möglichkeit ein, diesen Sender zu hören“ – JAM FM,
// ein Sender, bei dem Adam war; „Wenn man den Radio umschaltet, sollte Bayern 1 kommen“; „Standardmäßig sollte das
// Radio aus sein“). Taste R (oder der Knopf im Titel und in der Pause) schaltet weiter: aus → JAM FM → Bayern 1 → Bananensaft Boost →
// Push Don’t Blush → aus.
// Bananensaft Boost (der Eigentümer, 07.12.2026: sein eigenes Lied über Adam und SkylineTV LIVE, „Nachdem das MP3 fertig
// abgespielt wurde, soll sich der Radio auch ausschalten“) ist kein Webradio, sondern ein Lied aus docs/audio/: Es läuft
// jedes Mal von vorn, im Hintergrund hält es an und spielt danach weiter, und am Ende schaltet sich das Radio aus.
// Im Stream sagt das Sprachstudio es zuerst an, und erst danach beginnt das Lied (der Eigentümer, 07.12.2026: „Mach bitte
// zuerst die Ansage für den Song und spiele erst danach den Song ab“): Das Radio wartet (cue, Status 'ansage'), bis das
// Spiel es mit release() freigibt – spätestens nach RADIO.cueMax Sekunden.
// Push Don’t Blush (der Eigentümer, 12.12.2026: sein unveröffentlichtes Lied zur Wiederbelebungs-Aktion im Stream bei der
// Frauen-EM 2025 in Basel, YouTube lbItN-BYlKE) kommt gleich nach Bananensaft Boost und ist auch ein Lied: Ansage, Lied,
// am Ende ist das Radio aus (ended; endedSong sagt, welches Lied es war). Nach Bananensaft Boost kommt es von selbst:
// Abschlussansage, Ansage, Lied (der Eigentümer, 16.12.2026).
//
// Die Sender kommen als Webradio aus dem Netz (ein <audio>-Element, nicht über Web Audio: so braucht der Strom keine
// Freigabe für fremde Seiten). Klappt eine Adresse nicht, versucht es die nächste; klappt keine, zeigt das Radio
// „kein Empfang“. Während OMI oder das Sprachstudio sprechen, wird es leiser, ohne Ton (Einstellungen) ist es stumm.
// Beim Laden der Seite ist es zuerst aus; ein neuer Stream lässt es weiterspielen (der Eigentümer, 17.12.2026).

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
    {
      id: 'pushdontblush',
      name: 'Push Don’t Blush',
      urls: ['audio/push-dont-blush.mp3'],
      song: true,
    },
  ],
  // (gain aus den Einstellungen: Radio-Lautstärke mal Lautstärke; mit 0,5 und 0,8 sind es 0,28 – der Eigentümer fand 0,55
  // „ein wenig laut“ und wollte einen Regler)
  vol: 0.7,
  duck: 0.3,
  fade: 0.25,
  wait: 12,
  // (Code-Audit 11 R84-A201) Reißt ein Sender ab, der schon lief: Nach still Sekunden ohne neue Daten sucht das Radio wieder,
  // und endet der Strom, steigt es neu ein – mit derselben Adresse, wenn sie mindestens lief Sekunden gespielt hat
  still: 3,
  lief: 60,
  // so lange wartet ein Lied höchstens auf seine Ansage (falls die Freigabe ausbleibt; die Ansage zu Push Don’t Blush
  // dauert gut 20 Sekunden, nach Bananensaft Boost kommt noch dessen Abschlussansage davor)
  cueMax: 45,
};

/**
 * Ein abgelehntes play() ist nur ein Empfangsfehler, wenn es nicht unterbrochen wurde: AbortError heißt, pause() oder
 * eine neue Adresse kam dazwischen – das tut das Radio selbst (Hintergrund, Ansage, Umschalten). (Audit 9, Befund BR4,
 * 16.12.2026: Ging der Tab in den Hintergrund, während ein Sender noch suchte, galt der Abbruch durch pause() als Fehler:
 * Ein Live-Sender sprang auf die nächste Adresse und startete sie im Hintergrund, ein Lied meldete „kein Empfang“.)
 */
const unterbrochen = (e) => !!e && e.name === 'AbortError';

// Sekunden. 1.800 Bilder zu 1/30 s ergeben aufsummiert knapp weniger als 60 s.
const EMPFANG_TOLERANZ = 1e-8;

export class Radio {
  /** make: baut das Abspielgerät (im Browser ein <audio>-Element; die Prüfstände geben eine Attrappe). */
  constructor(make = () => new window.Audio()) {
    this.make = make;
    this.el = null;
    this.index = -1; // -1: aus, sonst RADIO.stations[index]
    this.url = 0; // welche Adresse des Senders gerade versucht wird
    this.status = 'aus'; // 'aus' | 'ansage' (ein Lied wartet auf seine Ansage) | 'sucht' | 'an' | 'angehalten' | 'kein Empfang'
    this.playing = null; // das Versprechen des letzten play() (cue hält danach an)
    this.level = 0; // aktuelle Lautstärke (blendet weich)
    this.since = 0; // Sekunden seit dem Umschalten (für RADIO.wait)
    this.onChange = null; // (radio) => void: Sender oder Empfang hat sich geändert
    this.attempt = 0; // Nummer des Versuchs (play): Fehler eines älteren Versuchs zählen nicht
    this.failedAt = -1;
    this.ended = false; // true: das Lied ist zu Ende gespielt (das Radio ist aus, oder das nächste Lied ist dran; bis zum nächsten Umschalten)
    this.endedSong = null; // welches Lied (RADIO.stations-Eintrag) zuletzt zu Ende gespielt hat
    this.frei = false; // das Gerät ist in einer Nutzer-Geste freigegeben (unlock, iPhone)
    this.freiOffen = false;
    this.stumm = false; // Ton aus oder Regler auf 0 (update): das Gerät ist stumm geschaltet (muted)
    this.justEnded = false; // true nur im onChange, das das Ende eines Lieds meldet
    this.cueNext = false; // true: das nächste Lied nach einem Lied wartet auf seine Ansage (im laufenden Stream, main.js)
    this.tuned = 0; // zählt jedes Umschalten (tune): release(tuned) gilt nur für das Lied, dessen Ansage es war
    this.held = false; // die Seite ist im Hintergrund (hold): Kein Weg startet das Gerät, hold(false) steigt ein
    this.steht = false; // dem Gerät fehlen gerade Daten (waiting; bis playing)
    this.still = 0; // … so viele Sekunden schon (für RADIO.still)
    this.gespielt = 0; // so viele Sekunden kam auf dieser Adresse Ton (für RADIO.lief; since ist die Suchfrist und beginnt öfter neu)
  }

  /** Der Sender, der läuft (oder null). */
  get station() {
    return this.index >= 0 ? RADIO.stations[this.index] : null;
  }

  /** Was das Display zeigt: Name und Empfang (oder null, wenn das Radio aus ist). */
  get label() {
    const S = this.station;
    if (!S) return null;
    return this.status === 'kein Empfang' ? S.name + ' · kein Empfang' : this.status === 'sucht' ? S.name + ' · sucht …' : this.status === 'ansage' ? S.name + ' · gleich …' : this.status === 'angehalten' ? S.name + ' · angehalten' : S.name;
  }

  /**
   * Weiterschalten: aus → erster Sender → zweiter → … → aus. Muss aus einer Nutzer-Geste kommen (Autoplay). cue: ein Lied
   * wartet auf seine Ansage (tune).
   */
  cycle({ cue = false } = {}) {
    this.tune(this.index + 1 < RADIO.stations.length ? this.index + 1 : -1, { cue });
    return this.station;
  }

  /**
   * Einen Sender wählen (-1: aus). cue: Ist es ein Lied, beginnt es erst mit release() (die Ansage läuft vorher); das
   * Abspielgerät wird trotzdem jetzt, in der Nutzer-Geste, einmal gestartet und gleich angehalten – so darf es später
   * ohne Geste spielen (Autoplay, vor allem auf dem iPhone).
   */
  tune(index, { cue = false } = {}) {
    this.tuned++;
    this.index = index;
    this.ended = false;
    this.url = 0;
    this.since = 0;
    if (index < 0) {
      this.stop();
      this.status = 'aus';
    } else {
      this.play();
      if (cue && this.station.song) this.cue();
    }
    this.onChange?.(this);
  }

  /** Das Lied wartet auf seine Ansage: angehalten am Anfang, stumm. */
  cue() {
    this.status = 'ansage';
    const el = this.el;
    const n = this.attempt;
    el.muted = true;
    const hold = () => {
      if (this.status !== 'ansage' || n !== this.attempt) return;
      el.pause?.();
      try {
        el.currentTime = 0;
      } catch {}
    };
    hold();
    const p = this.playing;
    if (p && p.then) p.then(hold, () => {});
  }

  /**
   * Die Ansage ist vorbei (oder entfällt): Das wartende Lied beginnt jetzt, von vorn. tuned: radio.tuned beim Umschalten
   * auf das Lied – wurde seitdem weitergeschaltet, gehört die Ansage zu einem anderen Lied und gibt nichts frei (sonst
   * begann nach der Ansage zu Push Don’t Blush Bananensaft Boost, wenn währenddessen bis dorthin weitergeschaltet wurde;
   * der Eigentümer, 16.12.2026).
   */
  release(tuned = this.tuned) {
    if (this.status !== 'ansage' || !this.el || tuned !== this.tuned) return;
    this.el.muted = this.stumm;
    this.status = 'sucht';
    this.since = 0;
    try {
      this.el.currentTime = 0;
    } catch {}
    // (im Hintergrund beginnt das Lied erst mit der Rückkehr, hold(false))
    if (this.held) {
      this.el.pause?.();
      this.onChange?.(this);
      return;
    }
    const n = this.attempt;
    const p = this.el.play?.();
    if (p && p.catch) p.catch((e) => unterbrochen(e) || this.failed(n));
    this.onChange?.(this);
  }

  /**
   * Seite im Hintergrund (on) oder wieder da: anhalten, danach wieder live einsteigen. Solange sie im Hintergrund ist
   * (held), startet kein Weg das Gerät – weder die Freigabe nach der Ansage (release) noch die nächste Adresse nach
   * einem Fehler oder ein Umschalten (play). (Audit 11 R11-D1, 19.12.2026: Begann in einem anderen Tab ein Stream,
   * endete der verborgene – Game.end gibt das Lied frei, das auf seine Ansage wartete, radioFrei –, und Bananensaft
   * Boost spielte im verborgenen Tab los, über dem Stream im anderen.)
   */
  hold(on) {
    this.held = !!on;
    if (this.index < 0 || !this.el) return;
    if (on) this.el.pause?.();
    // (von außen angehalten: Wer auf Pause gedrückt hat, will bei der Rückkehr nicht plötzlich Musik)
    else if (this.status !== 'kein Empfang' && this.status !== 'ansage' && this.status !== 'angehalten') this.fortsetzen();
  }

  /**
   * Das Gerät hat angehalten, und das Radio war es nicht: Die Pausetaste der Tastatur oder des Headsets gilt dem Radio, und
   * am Handy hält der Browser an, wenn der Kopfhörer weg ist. Das Display sagt es, mit der Wiedergabetaste (playing) oder R
   * (weiter) spielt es wieder. (Code-Audit 11 R84-A206, 2.1.2027: Es blieb stumm, das Display nannte weiter den Sender, und R
   * schaltete zum nächsten.) Ein Lied oder ein Strom, der zu Ende ist, meldet sich davor auch mit pause: Das ist zuEnde.
   */
  angehalten() {
    if ((this.status !== 'an' && this.status !== 'sucht') || this.held || !this.el.paused || this.el.ended) return;
    this.status = 'angehalten';
    this.level = 0;
    this.onChange?.(this);
  }

  /** Von außen angehalten: denselben Sender weiterspielen. Liefert, ob es etwas fortzusetzen gab. */
  weiter() {
    if (this.status !== 'angehalten') return false;
    this.fortsetzen();
    return true;
  }

  /** Wieder los nach dem Anhalten: ein Lied dort, wo es stand, ein Live-Strom steigt neu ein. */
  fortsetzen() {
    if (this.station.song && this.el.src) {
      // (ein neuer Versuch wie in play, nur ohne neue Adresse: Lehnt der Browser ihn ab oder bleibt er hängen, heißt es
      // „kein Empfang“. Codex, 22.12.2026: Die Ablehnung verfiel, das Radio stand stumm auf „an“.)
      this.status = 'sucht';
      this.since = 0;
      const n = ++this.attempt;
      this.onChange?.(this);
      const p = this.el.play?.();
      if (p && p.then) {
        p.then(
          () => n === this.attempt && this.laeuft(),
          (e) => unterbrochen(e) || this.failed(n),
        );
      }
    } else {
      this.play();
      this.onChange?.(this);
    }
  }

  /** Aus (auch beim Verlassen der Seite). */
  off() {
    if (this.index >= 0) this.tune(-1);
  }

  /** Das Abspielgerät (einmal gebaut, mit seinen Hörern). */
  geraet() {
    if (this.el) return this.el;
    this.el = this.make();
    this.el.preload = 'none';
    this.el.loop = false;
    // (für einen Live-Strom: nichts zwischenspeichern, was nicht gebraucht wird)
    // (ein Fehler kommt oft doppelt: als Ereignis und als abgelehntes play(); er zählt einmal je Versuch)
    this.el.addEventListener?.('error', () => this.failed(this.attempt));
    // ein Lied ist zu Ende: Kommt danach noch ein Lied, ist es dran (nach seiner Ansage, cueNext), sonst schaltet sich
    // das Radio aus. Der Eigentümer, 16.12.2026: „Nach dem Song Bananensaft Boost und der nachträglichen Ansage, startet
    // leider der nächste Song nicht.“
    this.el.addEventListener?.('ended', () => {
      const song = this.station;
      if (!song?.song) return this.zuEnde();
      const next = RADIO.stations[this.index + 1]?.song ? this.index + 1 : -1;
      this.tune(next, { cue: next >= 0 && this.cueNext });
      this.endedSong = song;
      this.ended = true;
      // (justEnded nur in diesem einen onChange: Spielt danach das nächste Lied an, meldet es sich wieder, und das
      // Ende von Bananensaft Boost samt Ansagen käme ein zweites Mal)
      this.justEnded = true;
      this.onChange?.(this);
      this.justEnded = false;
    });
    this.el.addEventListener?.('playing', () => this.laeuft());
    this.el.addEventListener?.('waiting', () => (this.steht = true));
    this.el.addEventListener?.('pause', () => this.angehalten());
    return this.el;
  }

  /**
   * Ein Live-Strom ist zu Ende: Der Sender hat die Verbindung geschlossen, der Browser meldet das wie das Ende eines Lieds
   * (ended) und keinen Fehler. Gleich wieder einsteigen; war nach ein paar Sekunden schon Schluss, taugt die Adresse nicht.
   * (Code-Audit 11 R84-A201, 1.1.2027, in Chromium nachgestellt: Das Radio blieb stumm, und das Display nannte weiter JAM FM.)
   */
  zuEnde() {
    if (this.index < 0 || this.status === 'kein Empfang') return;
    if (this.gespielt + EMPFANG_TOLERANZ < RADIO.lief) {
      this.failed();
      return;
    }
    this.play();
    this.onChange?.(this);
  }

  /** Das Gerät spielt: Der Sender ist da. */
  laeuft() {
    this.steht = false;
    this.still = 0;
    if (this.status === 'an' || this.status === 'ansage' || this.index < 0) return;
    this.status = 'an';
    this.onChange?.(this);
  }

  /**
   * iPhone/iPad (WebKit): Ein <audio>-Element spielt ohne Nutzer-Geste erst, wenn es einmal in einer gestartet wurde –
   * sonst lehnt es play() ab (NotAllowedError). main.js ruft das in jeder Geste (Tippen, Klick, Taste), bis es geklappt
   * hat: das Gerät anlegen, ohne Adresse starten und gleich wieder anhalten (still) – nur, solange das Radio aus ist.
   * (Audit 9, Befund BR2, 16.12.2026: Taste R startete das Radio aus der Spielschleife, ohne Geste – auf dem iPad mit
   * Tastatur hieß es „kein Empfang“; nur der Knopf in der Pause ging, er schaltet im Klick.)
   */
  unlock() {
    if (this.frei || this.freiOffen || this.index >= 0) return;
    const el = this.geraet();
    const p = el.play?.();
    el.pause?.();
    if (!p || !p.then) {
      this.frei = true;
      return;
    }
    // (abgelehnt mit NotAllowedError: Diese Geste zählte nicht als Geste – die nächste versucht es wieder)
    this.freiOffen = true;
    p.then(
      () => (this.frei = true),
      (e) => (this.frei = !e || e.name !== 'NotAllowedError'),
    ).finally(() => (this.freiOffen = false));
  }

  /**
   * Die Adresse this.url des Senders starten: Jeder Versuch hat seine vollen RADIO.wait Sekunden (since). (Audit 11
   * R10-T2, 19.12.2026: Beim Wiedereinstieg nach dem Hintergrund, hold, lief since seit dem Umschalten weiter – nach
   * mehr als RADIO.wait Sekunden Empfang galt der Sender im ersten Bild als „sucht zu lange“, sprang auf die nächste
   * Adresse und nach der dritten Rückkehr in den Tab auf „kein Empfang“.)
   */
  play() {
    const S = this.station;
    if (!S) return;
    this.geraet();
    this.status = 'sucht';
    this.since = 0;
    this.steht = false;
    this.still = 0;
    this.gespielt = 0;
    this.el.muted = this.stumm;
    this.el.volume = this.level = 0;
    this.el.src = S.urls[this.url];
    const n = ++this.attempt;
    // (im Hintergrund nur die Adresse: Gestartet wird mit der Rückkehr, hold(false))
    if (this.held) {
      this.playing = null;
      this.el.pause?.();
      return;
    }
    const p = (this.playing = this.el.play?.());
    if (p && p.catch) p.catch((e) => unterbrochen(e) || this.failed(n));
  }

  /**
   * Diese Adresse geht nicht: die nächste, sonst „kein Empfang“. Von außen angehalten bleibt es still, auch wenn die Adresse erst
   * jetzt ihren Fehler meldet: R versucht sie noch einmal (weiter). (Codex, 2.1.2027: Die Ersatzadresse spielte trotz Pause los.)
   */
  failed(n = this.attempt) {
    const S = this.station;
    if (!S || ['kein Empfang', 'ansage', 'angehalten'].includes(this.status) || n !== this.attempt || this.failedAt === n) return;
    this.failedAt = n;
    if (this.url + 1 < S.urls.length) {
      this.url++;
      this.since = 0;
      this.play();
      // (ein Sender, der eben noch lief, sucht jetzt wieder: Die Zeile im Titel sagt es)
      this.onChange?.(this);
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
   * Adresse. paused: Das Spiel steht (Pause). Das Radio spielt dann weiter, aber ein Lied, das auf seine Ansage wartet,
   * wartet mit ihr: Die Ansage kommt in Spielzeit (Game.onRadio), also steht auch ihre Frist RADIO.cueMax still.
   * (Audit 9, Befund ZT4, 16.12.2026: Die Frist zählte in der Pause weiter – ein Lied, gewählt kurz vor Esc, lief nach
   * RADIO.cueMax mitten in der Pause los, und nach „Weiter“ sagte das Studio ein Lied an, das schon lief. Ein Lied, das
   * erst in der Pause gewählt wird, wartet auf keine Ansage, es beginnt gleich: main.js radioCycle.)
   */
  update(dt, { sound = true, duck = false, gain = 1, paused = false } = {}) {
    if (this.index < 0 || !this.el) return;
    // Ton aus oder Regler auf 0: stumm geschaltet (muted). Die Lautstärke allein reicht nicht – auf dem iPhone/iPad lässt
    // WebKit el.volume nicht schreiben, das Radio spielte dort nach „Ton aus“ mit voller Lautstärke weiter. (Audit 9,
    // Befund BR3, 16.12.2026. Zwischenstufen und das Leiserwerden beim Sprechen bleiben dort wirkungslos: Ein Live-Sender
    // kommt von einer fremden Seite und klänge über Web Audio nur mit deren Freigabe, CORS.)
    this.stumm = !sound || !(gain > 0);
    if (this.status === 'ansage') {
      if (!paused) this.since += dt;
      if (this.since > RADIO.cueMax) this.release();
      return;
    }
    this.since += dt;
    if (this.status === 'an' && !this.steht && !this.held) this.gespielt += dt;
    // Es lief schon, und jetzt kommt nichts mehr nach (das Netz ist weg, der Sender schweigt): Davon meldet der Browser keinen
    // Fehler, manchmal minutenlang. Das Radio sucht wieder, wie beim Umschalten. (R84-A201, siehe zuEnde)
    if (this.status === 'an' && this.steht && (this.still += dt) > RADIO.still) {
      this.status = 'sucht';
      this.since = 0;
      this.onChange?.(this);
    }
    if (this.status === 'sucht' && this.since > RADIO.wait) {
      this.failed();
      return;
    }
    if (this.el.muted !== this.stumm) this.el.muted = this.stumm;
    const want = sound && this.status === 'an' ? RADIO.vol * gain * (duck ? RADIO.duck : 1) : 0;
    this.level += (want - this.level) * Math.min(1, dt / RADIO.fade);
    this.el.volume = Math.max(0, Math.min(1, this.level));
  }
}

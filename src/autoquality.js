// Qualität „Auto“: die Regel, wann das Spiel spart und wann alles zurückkommt (main.js adaptResolution ruft tick in
// jedem Bild und setzt um, was sich ändert). Ohne Browser und three.js, damit ein Prüfstand sie durchspielen kann
// (tools/autoqualitaet-test.mjs).
//
// Gemessen wird die mittlere Dauer von 40 Bildern. Ist sie länger als 1/45 s, spart das Spiel zuerst, wo man es kaum
// sieht – die Welt im Rückspiegel nur jedes zweite, dann jedes dritte Bild (AUTO_MIRROR), ab Stufe 2 das Seitenfenster
// der Facecam gemalt statt gefilmt (main.js sideOn) –, und erst danach an der Schärfe des ganzen Bilds (pixelRatio, in
// Schritten von 0,12 bis hinab auf 0,55).
//
// Zurück kommt alles in umgekehrter Reihenfolge. Früher erst über 75 Bildern je Sekunde: Das erreicht ein Bildschirm
// mit 60 Hz nie, denn er zeigt höchstens 60, und wie viel Luft die Grafikkarte dabei noch hätte, verrät der Browser
// nicht. Wer einmal gespart hatte (dafür reichte eine Sekunde Nachladen), blieb bis zum Ende der Sitzung unscharf.
//
// Deshalb geht es jetzt auf Probe hinauf: Läuft das Bild flüssig (über 57 je Sekunde, also auf 60 Hz fast jedes Bild
// pünktlich), kommt ein Schritt zurück. Ist das Bild danach immer noch flüssig, gilt er und der nächste folgt. Ist es
// langsamer geworden, nimmt das Spiel ihn sofort zurück und versucht es später wieder: nach 30 Sekunden, nach jedem
// weiteren Fehlschlag doppelt so spät, höchstens alle 5 Minuten. Hält ein Schritt 20 Sekunden, zählt die Wartezeit
// wieder von vorn. Ein Schritt hinauf gilt also nur, wenn das Bild mit ihm flüssig bleibt.
//
// Auch nach einem Schritt hinab wartet der nächste Versuch 30 Sekunden: Was eben zu langsam war, ist es gleich darauf
// meist noch. Mit einer Ausnahme: Läuft das Bild danach über 75 je Sekunde (das zeigen nur schnellere Bildschirme),
// war der Schritt die Folge eines Rucklers und nicht der Dauerlast, denn ein einzelner Schritt macht aus „zu langsam“
// nicht „sicher Luft“. Dann kommt er ohne Wartezeit auf Probe zurück, wie früher (quick); gewartet wird dort erst,
// wenn eine Probe gescheitert ist.
//
// Eine Probe sagt das aber nur für die Art von Bild, in der sie gelaufen ist. Mit Cockpit zeichnet das Spiel mehr als
// ohne (Rückspiegel, Innenraum, Facecam mit Seitenfenster), und nur dort ändert die Sparstufe etwas. In der
// Drohnenansicht, im Titel oder in einer Szene von außen käme sonst alles zurück, weil es dort nichts kostet, und bei
// jeder Rückkehr ins Cockpit liefe das Bild erst einmal zu langsam. Deshalb hat jede der beiden Arten ihren eigenen
// Stand (AutoViews): Stufe, Schärfe und Wartezeit bleiben liegen, während die andere gezeigt wird. Und fehlt im Cockpit
// die Facecam, die beim Fahren dazugehört (Startszene, ein Hinweis liegt auf ihrem Platz), ist das Bild leichter als
// sonst (light): Dann wird gespart, wenn es nötig ist, aber nichts zurückgeholt und keine Probe bestätigt.
//
// Nur beim ersten Mal geht das Cockpit vom Stand von außen aus. Nach dem Start (oder einer neuen Einstellung) hat es
// selbst noch nichts gemessen, der Titel davor aber schon: Musste dort die Schärfe hinab, ist das Bild mit Cockpit
// erst recht zu viel, denn es zeichnet dieselbe Welt und mehr. Also beginnt es mit der Schärfe von außen und auf der
// letzten Sparstufe (die Regel spart immer erst an den Stufen), statt alles noch einmal Schritt für Schritt zu finden:
// Das dauerte auf einem langsamen Gerät am Anfang der ersten Fahrt bis zu 15 Sekunden länger als mit einem Stand für
// alles. War das zu vorsichtig, holt die erste flüssige Messung es auf Probe zurück. Später gilt das nicht mehr: Dann
// kennt das Cockpit seinen Stand, und ein Ruckler in der Drohnenansicht soll ihn nicht verschlechtern.
//
// Schärfer als beim Start (Bildschirme mit hoher Punktdichte, bis maxPR) wird das Bild wie bisher nur, wenn sicher
// Luft ist: über 75 Bildern je Sekunde, also auf Bildschirmen, die das zeigen können.
//
// Ist das Bild zu langsam, liegt das nicht immer am Zeichnen. Im Stromsparmodus zeigen das iPhone und Chrome am Akku nur
// noch 30 Bilder je Sekunde, ein Fernseher am HDMI-Kabel manchmal auch, und manche Geräte 40. (Code-Audit 11 R69-G1,
// 23.12.2026: Dort sparte „Auto“ bis ganz hinab, und nach einer Viertelminute war das Bild unscharf, ohne ein Bild je
// Sekunde mehr.) Deshalb geht dem ersten Schritt hinab eine Taktprobe voraus (Schirm): Acht Bilder lang zeichnet das Spiel
// nur jedes zweite, dazwischen bleibt das letzte stehen. Kommen die Bilder jetzt schneller, lag es am Zeichnen, und es wird
// gespart. Kommen sie genauso langsam, zeigt der Bildschirm nicht mehr. Dann messen sich „flüssig“ und „zu langsam“ an
// seinem Takt: Die Qualität bleibt oder kommt zurück, und gespart wird erst, wenn das Bild auch dafür zu langsam ist.
// (Jedes zweite und nicht acht am Stück: Die Probe läuft auch während der Fahrt, und bei 30 Bildern je Sekunde stünde die
// Straße dann 0,3 s lang, bei 180 km/h fünfzehn Meter weit. Gefunden von Codex, 23.12.2026.)

/** Stufe 0, 1, 2: Die Welt im Rückspiegel wird in jedem, jedem zweiten, jedem dritten Bild neu gezeichnet. */
export const AUTO_MIRROR = [1, 2, 3];

export const AUTO = {
  frames: 40, // so viele Bilder je Messung
  slow: 1 / 45, // im Mittel länger: sparen
  smooth: 1 / 57, // ohne die zwei längsten Bilder im Mittel kürzer: flüssig, es darf wieder hinauf (bis zum Startwert)
  spare: 1 / 75, // im Mittel kürzer: Luft auch für mehr Schärfe als beim Start
  minPR: 0.55,
  down: 0.12, // Schritt der Schärfe hinab …
  up: 0.06, // … und hinauf
  settle: 1, // s nach jedem Schritt ohne Messung (neue Bildpuffer kosten einmal Zeit)
  start: 3, // s nach dem Start oder einer neuen Einstellung ohne Messung
  retry: 30, // s bis zum nächsten Versuch nach einem Schritt hinab oder zurück
  retryMax: 300,
  held: 20, // s, die ein Schritt hinauf halten muss, damit die Wartezeit wieder bei retry beginnt
};

export const TAKT = {
  frames: 8, // so viele Bilder dauert die Taktprobe; jedes zweite davon bleibt ungezeichnet
  short: 3, // so viele davon deutlich kürzer (unter drei Vierteln) als das Mittel davor: Es lag am Zeichnen …
  even: 6, // … sonst müssen so viele gleich lang sein (auf 15 %), oder der Rechner war beschäftigt und nicht der Bildschirm langsam
  gap: 60, // s bis zur nächsten Taktprobe, nach jeder mit demselben Ergebnis doppelt so spät …
  gapMax: 300, // … höchstens so spät
  sure: 2, // so oft hintereinander „er zeigt nicht mehr“, dann gilt es ohne weitere Probe
  slowest: 1 / 21, // „zu langsam“ liegt auch auf dem langsamsten Bildschirm hier (main.js zählt höchstens 1/20 s je Bild)
};

/**
 * Wie viele Bilder je Sekunde der Bildschirm zeigt (die Taktprobe, siehe oben). Beide Arten von Bild teilen sich einen.
 */
export class Schirm {
  constructor() {
    this.reset();
  }

  /** Nichts bekannt: Es gelten die Grenzen für einen Bildschirm mit 60 Hz. */
  reset() {
    this.takt = 0; // s je Bild, wenn der Bildschirm langsamer ist als 57 Hz, sonst 0
    this.probe = null; // die Dauer ihrer Bilder, solange eine Taktprobe läuft
    this.avg = 0; // das Mittel der Messung, das nach der Probe fragte
    this.wait = 0; // s, bis wieder eine Probe beginnen darf
    this.gap = TAKT.gap;
    this.sure = 0; // so oft hintereinander hieß es: Er zeigt nicht mehr
  }

  /** Kürzer ist flüssig (s): fast jedes Bild pünktlich. */
  get smooth() {
    return Math.max(AUTO.smooth, this.takt * 60 * AUTO.smooth);
  }

  /** Länger ist zu langsam (s): weniger als drei Viertel der Bilder, die er zeigen kann. */
  get slow() {
    return Math.max(AUTO.slow, Math.min(TAKT.slowest, this.takt * 60 * AUTO.slow));
  }

  /** Ein Bild der Dauer dt (s) ist vergangen. */
  tick(dt) {
    this.wait -= dt;
  }

  /** Bleibt das nächste Bild ungezeichnet? In der Taktprobe jedes zweite, angefangen mit dem ersten. */
  get still() {
    return !!this.probe && this.probe.length % 2 === 0;
  }

  /** Eine Messung mit dem Mittel avg ist langsam. Beginnt jetzt die Taktprobe? (Langsamer als slowest ist kein Bildschirm.) */
  ask(avg) {
    if (avg <= AUTO.slow || avg > TAKT.slowest || this.wait > 0 || this.sure >= TAKT.sure) return false;
    this.probe = [];
    this.avg = avg;
    return true;
  }

  /** Die Bilder kommen schneller als gedacht (calm, s): Der Stromsparmodus ist aus, das Fenster auf einem anderen Bildschirm. */
  faster(calm) {
    if (this.takt && calm < 0.75 * this.takt) this.reset();
  }

  /**
   * Ein Bild während der Taktprobe: Das davor dauerte dt (s). drawn: Es wurde gezeichnet. Hätte es ungezeichnet bleiben
   * sollen (eine Pause kam dazwischen), beginnt die Probe von vorn. Gibt true zurück, wenn sie fertig ist.
   */
  measure(dt, drawn) {
    if (drawn && this.still) {
      this.probe.length = 0;
      return false;
    }
    this.probe.push(dt);
    if (this.probe.length < TAKT.frames) return false;
    // (die Grafikkarte hat jetzt für jedes Bild doppelt so viel Zeit: Lag es an ihr, ist von je zwei Bildern mindestens
    // eines höchstens halb so lang wie zuvor, gleich wie viele Bilder der Browser ihr im Voraus gibt)
    const list = this.probe.sort((a, b) => a - b);
    const faster = list.filter((x) => x < 0.75 * this.avg).length >= TAKT.short;
    const mid = (list[(list.length - 1) >> 1] + list[list.length >> 1]) / 2;
    const even = list.filter((x) => Math.abs(x - mid) < 0.15 * mid).length >= TAKT.even;
    const takt = faster ? list[0] : even ? mid : 0;
    this.takt = takt > AUTO.smooth ? takt : 0;
    const capped = this.takt > AUTO.slow;
    this.gap = capped === (this.sure > 0) ? Math.min(this.gap * 2, TAKT.gapMax) : TAKT.gap;
    this.wait = this.gap;
    this.sure = capped ? this.sure + 1 : 0;
    this.probe = null;
    return true;
  }

  /** Die laufende Taktprobe endet ohne Ergebnis. */
  stop() {
    this.probe = null;
  }
}

/** Die Regel für eine Art von Bild. */
export class AutoQuality {
  /**
   * pr: die Schärfe, mit der „Auto“ beginnt (main.js qualityPreset). levels: so viele Sparstufen hat diese Art von
   * Bild (ohne Cockpit eine einzige: Dort bleibt nur die Schärfe). schirm: der Bildschirm, an dessen Takt sie misst.
   */
  constructor(pr = 1, levels = AUTO_MIRROR.length, schirm = new Schirm()) {
    this.levels = levels;
    this.schirm = schirm;
    this.reset(pr);
  }

  /** Von vorn mit voller Qualität (Start, neue Einstellung). */
  reset(pr) {
    this.level = 0;
    this.pixelRatio = pr;
    this.base = pr;
    this.settle = AUTO.start;
    this.wait = 0; // s, bis wieder ein Schritt hinauf versucht wird
    this.retry = AUTO.retry; // die Wartezeit nach dem nächsten Fehlschlag
    this.trial = null; // Stand vor dem letzten Schritt hinauf, solange er noch nicht bestätigt ist
    this.held = -1; // s seit dem letzten Schritt hinauf, -1: keiner, der noch halten müsste
    this.quick = false; // der letzte Schritt hinab kam vom zu langsamen Bild, und seither ist keine Probe gescheitert
    this.fresh = true; // seit reset noch kein Bild dieser Art gesehen
    this.clear();
  }

  /** Die Messung beginnt neu. */
  clear() {
    this.acc = 0;
    this.n = 0;
    this.long1 = 0; // die zwei längsten Bilder der Messung
    this.long2 = 0;
    this.light = false; // in dieser Messung war ein Bild leichter als sonst
  }

  /**
   * Ein Bild der Dauer dt (s). maxPR: die größte sinnvolle Schärfe dieses Bildschirms. light: Diesem Bild fehlt etwas,
   * das sonst dazugehört (siehe oben). probe: Vor dem Sparen darf eine Taktprobe beginnen (AutoViews). Gibt true zurück,
   * wenn sich level oder pixelRatio geändert haben.
   */
  tick(dt, maxPR = this.base, light = false, probe = false) {
    this.fresh = false;
    const S = this.schirm;
    this.wait -= dt;
    // (ob ein Schritt hält, zeigt nur das volle Bild)
    if (this.held >= 0 && !light) {
      this.held += dt;
      if (this.held >= AUTO.held) {
        this.held = -1;
        this.retry = AUTO.retry;
      }
    }
    if (this.settle > 0) {
      this.settle -= dt;
      return false;
    }
    this.acc += dt;
    this.n++;
    if (light) this.light = true;
    if (dt > this.long1) {
      this.long2 = this.long1;
      this.long1 = dt;
    } else if (dt > this.long2) this.long2 = dt;
    if (this.n < AUTO.frames) return false;
    const avg = this.acc / this.n;
    // „flüssig“ ohne die zwei längsten Bilder: Ein einzelner Ruckler (ein Ort lädt nach) sagt nichts darüber, ob die
    // Grafikkarte mitkommt; fällt dagegen regelmäßig ein Bild aus, ist auch dieses Mittel zu lang
    const calm = (this.acc - this.long1 - this.long2) / (this.n - 2);
    const full = !this.light;
    this.clear();
    S.faster(calm);

    const trial = this.trial;
    if (trial && calm >= S.smooth) {
      // der Schritt hinauf hat das Bild langsamer gemacht (erst recht, wenn es schon das leichtere ist): zurück damit
      this.trial = null;
      this.quick = false;
      this.back();
      return this.set(trial.level, trial.pixelRatio);
    }
    // (liegt es überhaupt am Zeichnen? Das sagt die Taktprobe, AutoViews.tick)
    if (probe && S.ask(avg)) return false;
    if (avg > S.slow) return this.lower();
    // Das leichtere Bild sagt nicht, ob es auch fürs volle reicht: Eine offene Probe bleibt offen, keine neue beginnt
    if (!full) return false;
    this.trial = null;
    // (mit sicher Luft nach einem Schritt hinab ohne Wartezeit, siehe oben)
    if (calm < S.smooth && (this.wait <= 0 || (this.quick && avg < AUTO.spare))) {
      const top = avg < AUTO.spare ? maxPR : Math.min(maxPR, this.base);
      if (this.pixelRatio < top) return this.raise(this.level, Math.min(top, this.pixelRatio + AUTO.up));
      if (this.level > 0) return this.raise(this.level - 1, this.pixelRatio);
    }
    return false;
  }

  /** Zu langsam: ein Schritt hinab, erst an den Sparstufen, dann an der Schärfe. */
  lower() {
    // (eine offene Probe ist hier schon zurückgenommen: Zu langsam und zugleich flüssig wäre eine Messung nur mit
    // Bildern, die mehr als 1/20 s zählen, und die lässt main.js nicht durch)
    this.trial = null;
    const saveLevel = this.level < this.levels - 1;
    if (!saveLevel && this.pixelRatio <= AUTO.minPR) return false;
    this.back();
    this.quick = true;
    return saveLevel ? this.set(this.level + 1, this.pixelRatio) : this.set(this.level, Math.max(AUTO.minPR, this.pixelRatio - AUTO.down));
  }

  /** Ein Schritt hinauf, auf Probe: Die nächste Messung bestätigt ihn oder nimmt ihn zurück. */
  raise(level, pixelRatio) {
    this.trial = { level: this.level, pixelRatio: this.pixelRatio };
    this.held = 0;
    return this.set(level, pixelRatio);
  }

  /** Ein Schritt hinab oder zurück: Der nächste Versuch wartet, und länger, wenn gerade erst einer gescheitert ist. */
  back() {
    this.wait = this.retry;
    if (this.held >= 0) this.retry = Math.min(this.retry * 2, AUTO.retryMax);
    this.held = -1;
  }

  set(level, pixelRatio) {
    this.level = level;
    this.pixelRatio = pixelRatio;
    this.settle = AUTO.settle;
    this.clear();
    return true;
  }
}

/**
 * Qualität „Auto“ für beide Arten von Bild: mit Cockpit (inside) und ohne (outside: Drohne, Titel, Szenen von außen).
 * Jede hat ihren eigenen Stand; gemessen und verändert wird nur der des Bilds, das gerade gezeigt wird (siehe oben).
 */
export class AutoViews {
  constructor(pr = 1) {
    this.schirm = new Schirm();
    this.inside = new AutoQuality(pr, AUTO_MIRROR.length, this.schirm);
    this.outside = new AutoQuality(pr, 1, this.schirm);
    this.now = this.outside;
  }

  /** Von vorn mit voller Qualität (Start, neue Einstellung, ein anderer Bildschirm). */
  reset(pr) {
    this.schirm.reset();
    this.inside.reset(pr);
    this.outside.reset(pr);
  }

  /** Bleibt das nächste Bild ungezeichnet (Taktprobe)? Das letzte steht solange da. */
  get still() {
    return this.schirm.still;
  }

  /** Das nächste Bild muss gezeichnet werden (neue Zeichenfläche): Eine Taktprobe endet hier. */
  stop() {
    this.schirm.stop();
  }

  /** Sparstufe für Rückspiegel und Seitenfenster: Beides gibt es nur mit Cockpit. */
  get level() {
    return this.inside.level;
  }

  /** Schärfe des Bilds, das gerade gezeigt wird. */
  get pixelRatio() {
    return this.now.pixelRatio;
  }

  /**
   * Ein Bild der Dauer dt (s), inside: mit Cockpit; maxPR und light wie AutoQuality.tick; drawn: Es wurde gezeichnet
   * (still). Gibt true zurück, wenn sich level oder pixelRatio geändert haben können (auch beim Wechsel der Ansicht).
   */
  tick(dt, maxPR, inside, light = false, drawn = true) {
    const q = inside ? this.inside : this.outside;
    const other = inside ? this.outside : this.inside;
    const S = this.schirm;
    S.tick(dt);
    // die Ruhezeit nach dem Start ist Zeit seit dem Start: Sie läuft auch für die Ansicht ab, die nicht gezeigt wird
    if (other.settle > 0) other.settle -= dt;
    if (q !== this.now) {
      // Wechsel der Ansicht: Dieses Bild war das erste der neuen, noch in der Schärfe der alten gezeichnet. Die Messung
      // beginnt neu, und zwar erst, wenn die Bildpuffer in der Schärfe dieser Ansicht stehen
      this.now = q;
      q.clear();
      // das Cockpit zum ersten Mal: Was von außen schon zu viel war, ist es hier erst recht (siehe oben)
      if (inside && q.fresh && other.pixelRatio < q.pixelRatio) {
        q.level = q.levels - 1;
        q.pixelRatio = other.pixelRatio;
      }
      q.settle = Math.max(q.settle, AUTO.settle);
      S.stop();
      return true;
    }
    if (S.probe) {
      if (!S.measure(dt, drawn)) return false;
      // (lag es am Zeichnen, folgt der Schritt hinab sofort)
      return S.avg > S.slow && q.lower();
    }
    return q.tick(dt, maxPR, light, true);
  }
}

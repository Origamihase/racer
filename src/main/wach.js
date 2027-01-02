// Der Bildschirm bleibt an, solange gestreamt wird (Screen Wake Lock, https://www.w3.org/TR/screen-wake-lock/).
// (Code-Audit 11, R84-A202, 1.1.2027) Ein Handy sperrt sich nach einer Weile ohne Berührung, oft schon nach 30 Sekunden. Ein
// Besuch dauert 33 bis 79, dazu kommen das Staffelfinale und das Lesen des Abspanns, und zu tippen gibt es dabei kaum etwas:
// Mitten darin wurde es dunkel, und danach stand das Spiel in der Pause.

/**
 * wieder: Der Browser lehnt ab, wenn der Akku fast leer ist oder Strom gespart wird, und Safari, wenn kurz davor niemand
 * getippt hat – so viele Sekunden später der nächste Versuch. ruhe: Steht der Wagen so viele Sekunden und läuft auch keine
 * Szene, darf es dunkel werden. Wer das Handy weglegt, hätte sonst einen leeren Akku.
 */
export const WACH = { wieder: 5, ruhe: 300 };

export class Wach {
  /** nav: navigator, die Prüfstände geben eine Attrappe. Kennt der Browser die Sperre nicht, bleibt alles, wie es war. */
  constructor(nav = window.navigator) {
    this.api = nav.wakeLock ?? null;
    this.sperre = null; // die Sperre (WakeLockSentinel), solange der Browser sie hält
    this.fragt = false; // eine Anfrage läuft
    this.soll = false;
    this.warte = 0; // Sekunden bis zum nächsten Versuch
    this.still = 0; // so viele Sekunden tut sich schon nichts
  }

  /** Jedes Bild. an: Der Stream läuft, samt Abspann, und steht nicht in der Pause. belebt: Der Wagen fährt, oder eine Szene läuft. */
  update(dt, an, belebt) {
    if (!this.api) return;
    this.still = an && !belebt ? this.still + dt : 0;
    this.warte = Math.max(0, this.warte - dt);
    this.soll = an && this.still < WACH.ruhe;
    if (!this.soll) this.los();
    else if (!this.sperre && !this.fragt && !this.warte) this.hol();
  }

  hol() {
    this.fragt = true;
    this.api.request('screen').then(
      (sperre) => {
        this.fragt = false;
        this.sperre = sperre;
        // (der Browser nimmt sie selbst zurück, wenn die Seite verborgen wird oder der Akku knapp ist)
        sperre.addEventListener('release', () => {
          if (this.sperre === sperre) this.sperre = null;
        });
        // (inzwischen steht das Spiel in der Pause)
        if (!this.soll) this.los();
      },
      () => {
        this.fragt = false;
        this.warte = WACH.wieder;
      },
    );
  }

  /** Die Sperre zurückgeben (Pause, Titel, lange nichts los). */
  los() {
    const sperre = this.sperre;
    if (!sperre) return;
    this.sperre = null;
    sperre.release().catch(() => {});
  }
}

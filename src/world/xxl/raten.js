// Bauen in Raten: Eine Anschlussstelle, eine Flussbrücke oder ein Fluss neben der Straße kostet am Stück 20 bis 100 ms,
// ein Ort 200, ein Bild hat 16 – unterwegs stockte es bei jedem. Dabei entstehen sie einen Kilometer und mehr vor dem
// Wagen, es eilt also nicht. Ihr Bau ist deshalb ein Generator: Nach jedem Teil (yield) darf das Bild weiterlaufen, und je
// Bild kommt nur dazu, was in RATE_MS passt. Zu sehen ist etwas erst, wenn es ganz dasteht. Was nahe entsteht (am Start,
// nach einem Sprung), steht noch im selben Bild. Gebaut wird in beiden Fällen dasselbe, in derselben Reihenfolge.
// Brücken, Anschlussstellen und Flüsse gibt man hier ab (neu), sie gehen der Reihe nach voran, bis zur Entfernung NAH; die
// Orte teilen sich selbst ein (baue, xxl/towns.js), aus dem, was vom Bild noch übrig ist.
// (tools/raten-test.mjs, tools/ortsraten-test.mjs)

/** So viele Millisekunden je Bild dürfen Bauten in der Ferne kosten; ein angefangener Teil wird noch fertig. */
export const RATE_MS = 4;
/** Näher als so viele Meter vor dem Wagen muss ein Bauwerk fertig dastehen. */
export const NAH = 1500;

export class Raten {
  constructor() {
    this.ms = RATE_MS;
    this.offen = []; // angefangene Bauten, der älteste zuerst
    this.zeit = 0; // in diesem Bild schon verbraucht (ms)
  }

  /** Die Straße hat Vorrang. Mit der übrigen Zeit dieses Bilds an den angefangenen Bauten weiterbauen. */
  takt(verbraucht = 0) {
    this.zeit = verbraucht;
    this.weiter();
  }

  /**
   * Einen Bau beginnen: gen, ein Generator. sofort: noch in diesem Bild ganz fertig. Ergebnis: { offen }, wahr, solange
   * noch etwas fehlt. Hat das Bild noch Zeit, geht es gleich los (steht die Uhr wie in den Proben im Browser, ist der Bau
   * damit fertig und jedes Bild dasselbe).
   */
  neu(gen, sofort) {
    const bau = { gen, offen: true };
    if (sofort) this.fertig(bau);
    else {
      this.offen.push(bau);
      this.weiter();
    }
    return bau;
  }

  /** Den Bau noch in diesem Bild zu Ende bringen. */
  fertig(bau) {
    while (bau.offen) teil(bau);
  }

  /**
   * An einem Bau weiterbauen, den sein Besitzer selbst einteilt (ein Ort: xxl/towns.js), solange das Bild noch Zeit hat.
   * bau: { gen, offen: true }. Ergebnis: Steht er?
   */
  baue(bau) {
    while (bau.offen && this.zeit < this.ms) this.miss(bau);
    return !bau.offen;
  }

  /** Den Bau aufgeben: Was er schon in die Welt gestellt hat, räumt ab, wer ihn begonnen hat. */
  lass(bau) {
    bau.offen = false;
    bau.gen.return();
  }

  weiter() {
    while (this.offen.length && this.zeit < this.ms) {
      const bau = this.offen[0];
      if (bau.offen) this.miss(bau);
      if (!bau.offen) this.offen.shift();
    }
  }

  miss(bau) {
    const t0 = performance.now();
    teil(bau);
    this.zeit += performance.now() - t0;
  }
}

function teil(bau) {
  if (bau.gen.next().done) bau.offen = false;
}

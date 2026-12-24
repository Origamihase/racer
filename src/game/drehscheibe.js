// Die Drehscheibe im Kaugummiautomaten: das Spiel hinter allen sechs Wetten (der Eigentümer, 24.12.2026: „Die Minigames
// bei AutomatenTV (Kaugummis) sind generell eine sehr gute Idees. Sie sollten aber noch überarbeitet und besser erklärt
// werden.“). Bis dahin entschied in fünf der sechs Wetten allein der Zufall, und was aus dem Automaten kam, sah niemand.
//
// So geht es jetzt, und so arbeitet ein echter Kaugummiautomat: Unter dem Vorrat dreht sich eine Scheibe mit Fächern.
// Oben rutscht in jedes Fach ein Kaugummi, unten ist das Loch. Mini Adam dreht am Griff, die Fächer wandern über das Loch,
// und beim Druck auf die Taste fällt heraus, was gerade darüber liegt. Manchmal rutscht oben nichts nach: Wer das leere
// Fach erwischt, hat einen Scambetrug (Wiki: „liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen
// werden kann“).
//
// Das Vorbild steht in Orlando (Stream vom 25.01.2024, YouTube 55LaX28PTu4): ein Automat, bei dem man die Kugeln im
// richtigen Moment loslassen muss. 3:50 „time the release of the ball“, 5:01 „man muss wirklich treffen in der Zeit“,
// 9:23 „ach so, man muss im richtigen Moment“, 13:41 „Einmal zu früh, einmal zu spät, bedeutet jetzt genau richtig,
// oder?“.
//
// Hier steht nur die Scheibe: wo sie wann steht, was in den Fächern liegt und was ein Druck herausholt. Alles rechnet mit
// der Spielzeit und nicht mit Bildern: Ein langsames Handy spielt dasselbe Spiel wie ein schneller Rechner. Die Wetten
// mit ihren Scheiben stehen in kaugummiwetten.js, den Ablauf der Runde führt kaugummi.js, gemalt wird sie in
// ui/automatentafel.js.

/**
 * Wie sich die Scheibe benimmt (Sekunden, Fächer): n – so viele Fächer hat sie · vorlauf – so alt ist das Bild, auf das
 * jemand drückt, wenn man es nicht genauer weiß (ein bis zwei Bilder, bis die Taste ankommt) · kulanz – so viel weiter als
 * ein halbes Fach darf man danebenliegen und bekommt trotzdem, was man wollte · anlauf – um so viele Fächer später kommt
 * nach dem ersten gesuchten der zweite: Man sieht ihn von oben kommen, und wer gleich drauflosdrückt, trifft ihn nicht ·
 * rast – bis das Fach über dem Loch einrastet · halt – so lange steht sie dann · wirbel – danach dreht sie sich um
 * wirbelUm Fächer schnell weiter: Wer nur hämmert, zieht blind · fall – so lange fällt der Kaugummi, fluss – … wenn die
 * Scheibe dabei weiterläuft · rutsch – so lange braucht die klebrige Scheibe bis zum Loch · deckel – so lange gehen die
 * Deckel auf oder zu · nah – bis zu so vielen Fächern Abstand heißt es „zu früh“ oder „zu spät“.
 */
export const SCHEIBE = {
  n: 12, vorlauf: 0.04, kulanz: 0.15, anlauf: 3, rast: 0.08, halt: 0.3, wirbel: 0.45, wirbelUm: [3, 7], fall: 0.4, fluss: 0.25, rutsch: 0.42, deckel: 0.3, nah: 2.2,
};

const N = SCHEIBE.n;
const mod = (a) => ((a % N) + N) % N;

/** Der Lauf der Scheibe: Stützpunkte { t, p, v } (Zeit, Lage und Tempo in Fächern), dazwischen weich, danach gleichmäßig. */
class Lauf {
  constructor(t, p, v) {
    this.punkte = [{ t, p, v }];
  }

  /** Lage p und Tempo v zur Zeit t. */
  bei(t) {
    const P = this.punkte;
    let i = P.length - 1;
    while (i > 0 && t < P[i].t) i--;
    const a = P[i];
    const b = P[i + 1];
    if (!b || t <= a.t) return { p: a.p + a.v * (t - a.t), v: a.v };
    const h = b.t - a.t;
    const s = (t - a.t) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return {
      p: (2 * s3 - 3 * s2 + 1) * a.p + (s3 - 2 * s2 + s) * h * a.v + (3 * s2 - 2 * s3) * b.p + (s3 - s2) * h * b.v,
      v: ((6 * s2 - 6 * s) * (a.p - b.p)) / h + (3 * s2 - 4 * s + 1) * a.v + (3 * s2 - 2 * s) * b.v,
    };
  }

  /** Ab t geht es anders weiter: vom jetzigen Stand über die neuen Stützpunkte. */
  weiter(t, ...punkte) {
    this.punkte = [{ t, ...this.bei(t) }, ...punkte];
  }
}

/**
 * Eine Scheibe. rad beschreibt sie (kaugummiwetten.js):
 *   takt – Sekunden je Fach, [am Anfang, am Ende] der Runde (setzeStand) · farben – was nachrutscht, mit Gewichten · ziel –
 *   die gesuchte Farbe, abstand – alle so viele Fächer kommt eine (ohne ziel: Jedes volle Fach ist recht) · luecke – alle so
 *   viele Fächer rutscht nichts nach · fest – es rutscht gar nichts nach · defekt – die Säule ist kaputt, alle Fächer sind
 *   leer · fluss – sie hält nach einem Druck nicht an · rutsch – so viele Fächer rutscht sie nach dem Druck noch weiter
 *   (Liste: je Treffer) · klemmt – so viele Sekunden länger steht sie, wenn man danebenlag · deckel – die Fächer haben
 *   Deckel mit Nummern: je Durchgang so viele leere Fächer (Liste), zuege – so viele Ziehungen hat ein Durchgang, zeig – so
 *   lange stehen die Deckel offen, und zeigJe länger für jedes leere Fach.
 * rnd: ihr Zufall · t: ab wann sie läuft.
 */
export class Drehscheibe {
  constructor(rad, rnd, t, anlauf = SCHEIBE.anlauf) {
    this.rad = rad;
    this.rnd = rnd;
    this.stand = 0; // Fortschritt der Runde 0 … 1 (Tempo)
    this.treffer = 0; // gezogene gesuchte (rutsch)
    this.zuege = 0;
    this.frei = t; // ab wann der nächste Druck zählt
    this.genommen = -Infinity; // das zuletzt gezogene Fach (Umläufe mitgezählt): Je Umlauf gilt es nur einmal
    this.weg = new Set(); // gezogene Fächer, die noch nicht wieder oben waren
    // (bis zum nächsten gesuchten und bis zur nächsten Lücke, in Fächern; kamZiel: Eben kam ein gesuchter. Am Anfang liegt
    // einer gleich hinter dem Loch: Man sieht sofort, was gesucht ist, und bis zum nächsten bleibt Zeit. Auch die erste
    // Lücke sieht man erst kommen)
    this.bisZiel = rad.ziel ? N / 2 - 1 : Infinity;
    this.bisLuecke = rad.luecke ? N / 2 + this.zwischen(rad.luecke) : Infinity;
    this.kamZiel = false;
    this.anlauf = anlauf;
    const p = 0.5;
    this.lauf = new Lauf(t, p, this.tempo);
    this.oben = Math.floor(p + N / 2);
    /** Was in den Fächern liegt: eine Farbe oder null (leer). */
    this.fach = [];
    for (let i = this.oben - N + 1; i <= this.oben; i++) this.fach[mod(i)] = this.vorrat();
    this.auf = null; // Deckel: { von, bis } – so lange stehen sie offen
    if (rad.deckel) this.mische(t);
  }

  zwischen([a, b]) {
    return a + Math.floor(this.rnd() * (b - a + 1));
  }

  /** Fächer je Sekunde beim jetzigen Stand der Runde. */
  get tempo() {
    const [a, b = a] = [].concat(this.rad.takt);
    return 1 / (a + (b - a) * this.stand);
  }

  /** So viele Fächer rutscht die Scheibe nach dem nächsten Druck noch weiter. */
  get rutsch() {
    const r = [].concat(this.rad.rutsch ?? 0);
    return r[Math.min(this.treffer, r.length - 1)];
  }

  /** Lage der Scheibe zur Zeit t in Fächern: Bei einer ganzen Zahl i liegt Fach i (Rest durch N) genau über dem Loch. */
  lage(t) {
    return this.lauf.bei(t).p;
  }

  /** Ist in Fach i, was gesucht ist (ohne gesuchte Farbe: irgendetwas)? */
  gut(i) {
    const f = this.fach[mod(i)];
    return this.rad.ziel ? f === this.rad.ziel : f !== null;
  }

  // --- was in den Fächern liegt -----------------------------------------------------------------------------------

  /** Eine Farbe nach ihren Gewichten, nie die gesuchte. */
  farbe() {
    const L = Object.entries(this.rad.farben).filter(([f]) => f !== this.rad.ziel);
    let r = this.rnd() * L.reduce((s, [, g]) => s + g, 0);
    for (const [f, g] of L) if ((r -= g) < 0) return f;
    return L[L.length - 1][0];
  }

  /** Was als Nächstes aus dem Vorrat rutscht: alle abstand Fächer ein gesuchter, alle luecke Fächer nichts, sonst irgendeiner. */
  vorrat() {
    const { rad } = this;
    if (rad.defekt) return null;
    const nachZiel = this.kamZiel;
    this.kamZiel = --this.bisZiel <= 0;
    this.bisLuecke--;
    if (this.kamZiel) {
      this.bisZiel = this.zwischen(rad.abstand) + this.anlauf;
      this.anlauf = 0;
      return rad.ziel;
    }
    // (eine Lücke liegt nie direkt neben einem gesuchten: Wer ihn knapp verpasst, soll nicht auch noch leer ausgehen)
    if (this.bisLuecke > 0 || nachZiel || this.bisZiel <= 1) return this.farbe();
    this.bisLuecke = this.zwischen(rad.luecke);
    return null;
  }

  /** Mit Deckeln: Ein Durchgang beginnt. Alle Fächer voll, so viele leere wie dran sind, und die Deckel stehen offen. */
  mische(t) {
    const { rad } = this;
    const leere = rad.deckel[Math.min(Math.floor(this.zuege / rad.zuege), rad.deckel.length - 1)];
    const leer = new Set();
    while (leer.size < leere) {
      const i = Math.floor(this.rnd() * N);
      if (!leer.has(mod(i - 1)) && !leer.has(mod(i + 1))) leer.add(i);
    }
    for (let i = 0; i < N; i++) this.fach[i] = leer.has(i) ? null : this.farbe();
    this.weg.clear();
    const zu = t + rad.zeig + rad.zeigJe * leere;
    const p = Math.ceil(this.lage(t) + 0.3);
    this.auf = { von: t, bis: zu };
    this.frei = zu + SCHEIBE.deckel;
    this.lauf.weiter(t, { t: t + 0.3, p, v: 0 }, { t: zu, p, v: 0 }, { t: zu + 0.5, p: p + 1, v: this.tempo });
  }

  /** Die Scheibe bis zur Zeit t weiterdrehen: Oben rutscht nach. */
  tick(t) {
    const { rad } = this;
    for (const o = Math.floor(this.lage(t) + N / 2); this.oben < o; ) {
      const i = mod(++this.oben);
      const gezogen = this.weg.delete(i);
      // (mit Deckeln bleibt, was wo liegt; nur ein gezogenes Fach wird wieder voll)
      if (!rad.fest && (!rad.deckel || gezogen)) this.fach[i] = rad.deckel ? this.farbe() : this.vorrat();
    }
  }

  // --- der Druck ----------------------------------------------------------------------------------------------------

  /** Zählt ein Druck zur Zeit t (die Scheibe dreht sich ruhig, die Deckel sind zu)? */
  bereit(t) {
    return t >= this.frei;
  }

  /**
   * Druck zur Zeit t: Heraus fällt, was über dem Loch lag, als gedrückt wurde – auf dem Bild, das man dabei sah. Gibt { i:
   * Fach, f: Farbe oder null (leer), gut, urteil, fall } zurück oder null, wenn der Druck nicht zählt. urteil: 'genau' und
   * 'treffer' · 'frueh' oder 'spaet' (das gesuchte Fach war nah dran) · 'daneben' · 'leer'. fall: So viele Sekunden nach
   * dem Druck liegt es in der Klappe.
   * seh: die Spielzeit dieses Bilds. Auf einem langsamen Handy ist es älter, und die Scheibe wäre sonst schon weiter, als
   * man sie sah. kulanz: wie in SCHEIBE; zieht Mini Adam selbst, gilt genau, was gerade über dem Loch liegt (seh = t, 0).
   */
  druck(t, seh = t - SCHEIBE.vorlauf, kulanz = SCHEIBE.kulanz) {
    if (!this.bereit(t)) return null;
    this.tick(t);
    const { rad } = this;
    const S = SCHEIBE;
    // x: die Stelle, auf die gedrückt wurde, i: das Fach (Umläufe mitgezählt)
    const x = this.lage(seh) + this.rutsch;
    let i = Math.round(x);
    if (!this.gut(i)) {
      const j = i + (x > i ? 1 : -1);
      if (kulanz && this.gut(j) && j > this.genommen && Math.abs(x - j) <= 0.5 + kulanz) i = j;
    }
    if (i <= this.genommen) return null;
    this.genommen = i;
    const k = mod(i);
    const f = this.fach[k];
    const gut = this.gut(k);
    const urteil = gut ? (Math.abs(x - i) < 0.2 ? 'genau' : 'treffer') : this.daneben(x, f);
    this.fach[k] = null;
    this.weg.add(k);
    this.zuege++;
    if (gut) this.treffer++;
    const c = { i: k, f, gut, urteil };
    if (rad.fluss) return { ...c, fall: S.fluss };
    const [von, bis] = S.wirbelUm;
    const steht = t + (rad.rutsch ? S.rutsch : S.rast);
    const los = steht + S.halt + ((!gut && rad.klemmt) || 0);
    const weiter = von + this.rnd() * (bis - von);
    // (ein kleines Stück braucht nicht so lange wie ein Wirbel)
    const dauer = Math.min(S.wirbel, (2 * weiter) / this.tempo);
    this.lauf.weiter(t, { t: steht, p: i, v: 0 }, { t: los, p: i, v: 0 }, { t: los + dauer, p: i + weiter, v: this.tempo });
    this.frei = los + dauer;
    return { ...c, fall: steht - t + S.fall };
  }

  /** Gedrückt an der Stelle x, und f war nicht gesucht: War ein gesuchtes Fach nah dran, dann zu früh oder zu spät. */
  daneben(x, f) {
    if (this.rad.ziel) {
      let d = Infinity;
      for (let j = Math.ceil(x - N / 2); j <= x + N / 2; j++) if (this.gut(j) && Math.abs(j - x) < Math.abs(d)) d = j - x;
      if (Math.abs(d) <= SCHEIBE.nah) return d > 0 ? 'frueh' : 'spaet';
    }
    return f === null ? 'leer' : 'daneben';
  }

  /** Der Fortschritt der Runde (0 … 1) zur Zeit t: Er bestimmt das Tempo – im Fluss gleich, sonst nach dem Halt. */
  setzeStand(q, t) {
    this.stand = Math.min(1, Math.max(0, q));
    const { p, v } = this.lauf.bei(t);
    const P = this.lauf.punkte;
    const letzter = P[P.length - 1];
    if (this.rad.fluss) this.lauf.weiter(t, { t: t + 0.3, p: p + 0.15 * (v + this.tempo), v: this.tempo });
    else if (t < letzter.t) letzter.v = this.tempo;
  }

  /** Mit Deckeln: Sind die Züge dieses Durchgangs durch, gehen sie zur Zeit t wieder auf (true). */
  durchgang(t) {
    const { rad } = this;
    if (!rad.deckel || this.zuege % rad.zuege || this.zuege >= rad.zuege * rad.deckel.length) return false;
    this.tick(t);
    this.mische(t);
    return true;
  }

  /** Wie weit die Deckel zur Zeit t zu sind (0 offen … 1 zu); ohne Deckel 0. */
  zu(t) {
    if (!this.auf) return 0;
    const { von, bis } = this.auf;
    const D = SCHEIBE.deckel;
    if (t >= bis) return Math.min(1, (t - bis) / D);
    return this.zuege ? Math.max(0, 1 - (t - von) / D) : 0;
  }

  /**
   * Wann liegt das nächste gute Fach genau richtig (ab Zeit t, gleichmäßig gedreht), oder null, wenn auf der halben Scheibe
   * vor dem Loch keines ist? So drückt die Vorführung auf der Tafel, und so rechnet der Prüfstand.
   */
  naechstes(t) {
    const ab = Math.max(t, this.frei);
    const { p, v } = this.lauf.bei(ab);
    const x = p + this.rutsch;
    // ab kann in der Zukunft liegen. Was erst noch oben nachrutscht, hat dann eine
    // andere Farbe als jetzt. Nur ein schon gefülltes Fach darf die Vorführung einplanen.
    for (let j = Math.max(Math.ceil(x), this.genommen + 1); j <= this.oben && j < p + N / 2; j++) if (this.gut(j)) return ab + (j - x) / v + SCHEIBE.vorlauf;
    return null;
  }
}

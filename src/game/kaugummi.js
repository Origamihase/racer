// Die Kaugummiautomaten-Sidequest (der Besitzer am 29.11.2026: „Kaugummiautomaten wären eine gute Sidequest“, zum
// Vorschlag „Das klingt gut“). Wo die Automaten stehen, sagt der Plan der Welt (world/xxl/kaugummi.js); hier läuft, was
// an einem geschieht:
//
// 1. Neben einem Automaten anhalten: Der Rand oben bietet ihn an (Taste K, auf dem Handy ein Knopf, am Gamepad der Knopf
//    für BrunnenTV, wo kein Brunnen ist). Wie am echten Automaten kostet jede Ziehung 10 oder 20 Cent aus der Kasse des
//    Streams; im Minus bleibt der Automat zu (Regel des Besitzers vom 25.11.: im Minus kein Geld ausgeben).
// 2. Mini Adam steigt aus (auf den Karton aus Alsfeld, sonst käme er nicht an den Griff), und jemand im Chat bietet eine
//    der sechs Kaugummi-Wetten an, die am 24.03.2022 in Dillich liefen – im Wortlaut des Wikis. Wer hupt, nimmt sie an
//    (wie die Spontan-Wetten in wetten.js: Mini Adam setzt auf „Ja“, der Wettende auf „Nein“; gewinnt Mini Adam, zahlt
//    der Wettende seinen Einsatz als Spende, sonst lacht der Chat – eigenes Geld steht nie auf dem Spiel). Ohne Hupen
//    wetten die Zuschauer mit Kanalpunkten unter sich, wie im echten Stream.
// 3. Dann wird gezogen: von selbst in ruhigem Takt, mit K schneller. Die Wette „30 Kaugummis“ ist ein
//    Geschicklichkeitsspiel: Jede Ziehung braucht einen Druck auf K, die Zeit ist kürzer als die drei Minuten von damals.
//    Ab und zu verschwindet die Münze, ohne dass etwas kommt – ein Scambetrug (Wiki: „liegt vor, wenn trotz eingeworfener
//    Münze kein Automateninhalt gezogen werden kann“). In Alsfeld kommt aus der rechten Säule nie etwas.
// 4. Steht der Ausgang der Wette fest, endet die Runde: Abrechnung am Rand, alles Gezogene ins Kaugummi-Heft des Albums
//    (über alle Streams, save.kaugummi), Mini Adam steigt wieder ein.
//
// Eigener Zufall (mulberry32, je Stream neu gesät): Wer nie an einem Automaten hält, hat denselben Stream wie ohne ihn.
// Reine Logik ohne Grafik (läuft unter Node, tools/kaugummi-test.mjs); die Szene dazu baut scenes/kaugummi.js.
import { viewerNameAt, fillTemplate, canBuy, WETTEN_LINES, SCHOENNBRUN } from '../data.js';
import { mulberry32, fmtEuro, fmtCent } from '../util.js';
import { places } from '../map/graph.js';
import { heftOf, cleanHeft } from './kaugummiheft.js';
import { automatOf, nebenAutomat, KAMMER, FARBE, automatenOrte, AUTOMAT } from '../world/xxl/kaugummi.js';

/**
 * Takt der Runde (Sekunden): aus – Mini Adam steigt aus (Abblenden, Schnitt, Aufblenden), angebot – so lange steht die
 * Wette am Rand, ruhig/schnell – Dauer einer Ziehung ohne bzw. mit K, mash – im Geschicklichkeitsspiel, nach – die
 * Abrechnung, ein – Mini Adam steigt ein (Abblenden, Schnitt zurück). hurry: so lange nach dem letzten K bleibt es schnell.
 * remind: Steht der Wagen länger daneben, kommt der Hinweis am Rand so oft wieder.
 */
export const KG = { aus: 1.3, angebot: 7, ruhig: 1.35, schnell: 0.6, mash: 0.42, hurry: 1.6, nach: 2.6, ein: 1.1, remind: 8, doppelt: 0.03 };

/**
 * Automaten-TV (der Besitzer, 08.12.2026, Idee 14 aus dem Wissensarchiv): In Graz am 14.09.2017 steht Adam vor einem
 * Automaten und sagt „Schöner Automat. Automaten-TV?“ (https://youtu.be/8L9Rw61VUUk?t=5108), später „Wollt ihr
 * Automaten-TV? Dann suche ich euch nächstes Mal ganz viele Automaten raus.“ (https://youtu.be/8L9Rw61VUUk?t=7900). Keine
 * Folge von BrunnenTV: Bei der ersten Runde eines Streams sagt Mini Adam es manchmal (chance) in Herrn Schönnbruns
 * Stimme, am Rand mit seinem Namen; der Chat antwortet. at: so viele Sekunden nach dem Aussteigen.
 */
export const AUTOMATEN_TV = {
  text: 'Schöner Automat. Automaten-TV?',
  chance: 0.6,
  at: 1.2,
  chat: ['Automaten-TV! 📺', 'Automaten-TV statt BrunnenTV? 😄', 'Ja, Automaten-TV! 🍬📺', '„Dann suche ich euch nächstes Mal ganz viele Automaten raus.“ 😄'],
};

/**
 * Der Tipp vorweg (der Besitzer, 01.12.2026: „Alles drei bauen“ – Chat-Tipp, Zeichen im Navi, Halt mit K – und:
 * „Zusätzlich soll das Sprachstudio den Chat-Tipp vorlesen“). Echter Hintergrund: Den Siebenfach-Automaten in Dillich
 * fand Adam im März 2022 durch den Tipp eines Straßenfotografen. at: so viele Meter vor dem Automaten schreibt jemand
 * im Chat (und das Sprachstudio liest es vor), reach: so weit vorn nimmt K ihn als Halt an (der Wagen bremst dann von
 * selbst bis daneben), brake: Bremsverzögerung dafür (m/s², wie am Brunnen: plan.js BRAKE_PLAN).
 */
export const TIPP = { at: 150, reach: 220, brake: 2.4 };

/**
 * Die sechs Wetten vom 24.03.2022 (Wiki, „Übersicht der Wetten“), in ihrem Wortlaut – „Adam“ heißt hier Mini Adam,
 * die Kammern beschreibend statt mit Sortennamen. n: Ziehungen, kammer: aus welcher, ja(z): steht „Ja“ fest, nein(z):
 * steht „Nein“ fest (z: { n Ziehungen, scam, farben: Zähler je Farbe, t: Sekunden seit der ersten Ziehung }). Die
 * dritte Minute der fünften Wette ist hier eine Frist von secs Sekunden (das habe ich dem Besitzer so vorgeschlagen).
 */
export const KG_WETTEN = [
  { nr: 1, kammer: 'bunt', n: 1, frage: 'Ist der nächste gezogene Kaugummi ein roter?', ja: (z) => (z.farben.rot || 0) > 0, nein: (z) => z.n >= 1 },
  { nr: 2, kammer: 'glibber', n: 10, frage: 'Ist unter zehn Ziehungen mindestens ein Scambetrug dabei?', ja: (z) => z.scam > 0 },
  { nr: 3, kammer: 'bunt', n: 15, frage: 'Ist unter fünfzehn Ziehungen mindestens ein Scambetrug dabei?', ja: (z) => z.scam > 0 },
  {
    nr: 4, kammer: 'bunt', n: 20, frage: 'Sind unter zwanzig Ziehungen mindestens fünf weiße Kaugummis dabei?',
    ja: (z) => (z.farben.weiss || 0) >= 5, nein: (z) => (z.farben.weiss || 0) + (20 - z.n) < 5,
  },
  {
    nr: 5, kammer: 'cola', n: 30, secs: 20, mash: true,
    frage: 'Schafft Mini Adam es innerhalb von 20 Sekunden 30 Kaugummis zu ziehen? Es darf keine Scambetrug-Ziehung dabei sein.',
    kurz: '30 Kaugummis in 20 Sekunden, ohne Scambetrug',
    ja: (z) => z.n - z.scam >= 30 && z.scam === 0, nein: (z) => z.scam > 0 || z.t > 20,
  },
  {
    nr: 6, kammer: 'glibber', n: 12, frage: 'Sind mindestens vier Glibber-Spielzeuge aus 12 Ziehungen gelb?',
    ja: (z) => (z.farben.gelb || 0) >= 4, nein: (z) => (z.farben.gelb || 0) + (12 - z.n) < 4,
  },
];

/** Einsatz des Wettenden nach seiner Chance (p: wie wahrscheinlich „Ja“ ist): je unwahrscheinlicher, desto mehr. */
export const EINSATZ = [[0.3, 15], [0.5, 10], [1.01, 5]];

/** Was Chat, Sprachstudio und Rand dazu sagen – jede Zeile mit Bezug zu einem echten Kaugummi-Stream des Wikis. */
export const KG_TEXT = {
  hier: '🍬 Kaugummiautomat: Taste K',
  hierTouch: '🍬 Kaugummiautomat: Knopf unten',
  zu: '🍬 Kein Kleingeld: Im Minus bleibt der Kaugummiautomat zu',
  // der Tipp vorweg: am Rand, im Chat und vom Sprachstudio vorgelesen ({name}: wer ihn schreibt)
  vorn: '🍬 Kaugummiautomat in {m} m rechts · K hält dort',
  vornTouch: '🍬 Kaugummiautomat in {m} m rechts · Knopf hält dort',
  haelt: '🍬 Mini Adam hält am Kaugummiautomaten',
  tipp: [
    'Da vorne rechts hängt ein Kaugummiautomat! 🍬',
    'Kaugummiautomat in Sicht, gleich rechts! Kanalpunkte bereit? 🍬',
    'Tipp: Gleich rechts kommt ein Kaugummiautomat, wie der Tipp vom Straßenfotografen für Dillich 📸',
    'Rechts! Ein Kaugummiautomat! Anhalten, Mini Adam 🍬',
  ],
  tippEcht: {
    gifhorn: 'Gleich kommt der Kaugummiautomat am Supermarkt, wie am 06.02.2022 in Gifhorn! 🍬',
    alsfeld: 'Da vorne ist der Automat aus Alsfeld, der mit der kaputten rechten Säule! 🍬',
    dillich: 'Gleich rechts: DER Siebenfach-Automat aus Dillich! 🤩',
  },
  studio: ['Tipp aus dem Chat von {name}: Da vorne rechts hängt ein Kaugummiautomat.', '{name} schreibt: Gleich rechts kommt ein Kaugummiautomat.'],
  // Mini Adam steigt aus (Chat)
  los: ['Kaugummiautomat! Kanalpunkte bereit 🍬', 'Endlich wieder ein Kaugummi-Stream 🍬', 'Wie damals in Dillich 😄', 'Kanalpunktewetten am Automaten, mein Lieblingsformat'],
  karton: ['Ist das der Karton aus Alsfeld? 📦', 'Der Karton aus Alsfeld kommt wieder zum Einsatz 📦'],
  echt: {
    gifhorn: ['Gifhorn, Supermarkt, Kaugummiautomat: genau wie am 06.02.2022 😄', 'So endete der Tesla-Stream nach Gifhorn auch 🍬'],
    alsfeld: ['Vorsicht, die rechte Säule ist kaputt! Wie 2022 😅', 'Der Automat aus Alsfeld! Rechts kommt nichts raus'],
    dillich: ['DER Siebenfach-Automat! 🤩', 'Sieben Kammern, wie in Dillich 😍'],
  },
  angebot: ['Wette! {frage} Ich sage Nein und setze {betrag} 🎲', '{betrag} auf Nein: {frage} 😏', 'Kanalpunkte reichen mir nicht. {frage} {betrag} auf Nein 🤝'],
  scam: ['SCAMBETRUG! 😂', 'Münze weg, nichts da: Scambetrug!', 'Scambetrug liegt vor! 🚨', 'Klassischer Scambetrug 😂'],
  scamDefekt: ['Die rechte Säule, wie 2022 in Alsfeld 😂', 'Wir haben es doch gesagt: rechts ist kaputt'],
  doppelt: ['Zwei auf einmal! Wie gleich zu Beginn in Dillich 😮', 'Zwei für den Preis von einem 🍬'],
  ja: ['Kanalpunkte auf Ja ausgezahlt 🎉', 'Ja! Wer hätte das gedacht 😮'],
  nein: ['Nein, wie alle sechs Wetten in Dillich 😄', 'Kanalpunkte auf Nein ausgezahlt 😎'],
  passant: '🍬 Ein Passant fragt nach der Kameratechnik. Mini Adam schenkt ihm ein paar Kaugummis.',
  reutlingen: ['Und wenn jemand fragt: Wir kommen aus Reutlingen 😄'],
};

/** Zahlen des Hefts: Automaten der Karte, davon benutzt, Sorten und Farben gesammelt. */
export function heftCounts(h) {
  const orte = automatenOrte();
  const keys = new Set(orte.map((p) => p.key));
  const used = Object.keys(h.o).filter((k) => keys.has(k)).length;
  let sorten = 0;
  for (const [k, K] of Object.entries(KAMMER)) for (const f of Object.keys(K.farben)) sorten += h.f[k + ':' + f] ? 1 : 0;
  let alle = 0;
  for (const K of Object.values(KAMMER)) alle += Object.keys(K.farben).length;
  return { automaten: orte.length, benutzt: used, sorten, alle, z: h.z, s: h.s, r: h.r, w: h.w, d: h.d };
}

/** Name eines gezogenen Dings: „roter Kaugummi“, „gelbes Glibber-Spielzeug“, „Cola-Kugel“, „Flummi“. */
export function dingName(kammer, f) {
  const K = KAMMER[kammer];
  if (kammer === 'spielzeug') return FARBE[f];
  if (kammer === 'cola') return K.ding;
  const adj = { rot: 'rot', weiss: 'weiß', gelb: 'gelb', gruen: 'grün', blau: 'blau', orange: 'orange', rosa: 'rosa', lila: 'lila' }[f] || f;
  return kammer === 'glibber' ? `${adj}es ${K.ding}` : `${adj}er ${K.ding}`;
}

/** Farbe nach Gewichten (r: Zufallszahl 0 … 1). */
function farbe(farben, r) {
  let acc = 0;
  const keys = Object.keys(farben);
  for (const k of keys) {
    acc += farben[k];
    if (r < acc) return k;
  }
  return keys[keys.length - 1];
}

/**
 * Wie wahrscheinlich „Ja“ bei einer Wette w an einer Kammer ist, ohne Wissen um eine kaputte Säule (so schätzt es der
 * Wettende): gerechnet mit festem Zufall, immer gleich. Die fünfte zählt als halb und halb (Geschick).
 */
export function chanceJa(w) {
  if (w.mash) return 0.5;
  const K = KAMMER[w.kammer];
  const rnd = mulberry32(4242 + w.nr);
  let ja = 0;
  const N = 600;
  for (let i = 0; i < N; i++) {
    const z = { n: 0, scam: 0, farben: {}, t: 0 };
    for (let k = 0; k < w.n; k++) {
      z.n++;
      if (rnd() < K.scam) z.scam++;
      else {
        const f = farbe(K.farben, rnd());
        z.farben[f] = (z.farben[f] || 0) + 1;
      }
      if (w.ja(z)) {
        ja++;
        break;
      }
      if (w.nein && w.nein(z)) break;
    }
  }
  return ja / N;
}
export { heftOf, cleanHeft };
const CHANCE = new Map(KG_WETTEN.map((w) => [w.nr, chanceJa(w)]));

export class Kaugummi {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  /** Neuer Stream: keine Runde, nichts gezogen. */
  reset(seed) {
    this.rnd = mulberry32((seed ^ 0x6b61) >>> 0);
    this.run = null;
    this.done = new WeakSet(); // Ortsdurchfahrten, deren Automat in diesem Stream schon dran war
    this.hint = false;
    this.hintT = -99;
    this.tipped = new WeakSet(); // Ortsdurchfahrten, deren Automat schon vorweg angesagt ist
    this.near = false;
    this.want = null; // { a, sec, braked }: K vorweg gedrückt, der Wagen hält dort
    this.kartonSaid = false;
    this.atv = false; // Automaten-TV war in diesem Stream schon dran (oder ist entfallen)
    this.n = Math.floor(this.rnd() * 1000) + 500;
    this.stats = { runden: 0, ziehungen: 0, scam: 0, ausgaben: 0, gewonnen: 0 };
    // die zuletzt gefragte Wette je Automat: nie zweimal dieselbe hintereinander
    this.lastNr = 0;
  }

  /** Läuft gerade eine Runde (Mini Adam ist ausgestiegen)? */
  get on() {
    return !!this.run;
  }

  /** Der Automat neben dem Wagen ({ a, sec }) oder null: in einem Ort, fast still, nicht in einer anderen Szene. */
  offer() {
    const g = this.g;
    if (!g.running || g.over || this.run || g.tv || g.charging || g.halt || g.funkloch > 0 || g.navi.stopping) return null;
    if (g.world.stopping && g.world.stopping()) return null;
    const trip = g.world.trip();
    const sec = trip && trip.section;
    if (!sec || sec.kind !== 'stadt' || this.done.has(sec)) return null;
    const a = automatOf(sec);
    if (!a || !nebenAutomat(a, trip.s, g.player.x, g.player.speed)) return null;
    return { a, sec };
  }

  /** Was eine Runde an diesem Automaten höchstens kostet (alle Ziehungen der Wette). */
  static kosten(w) {
    return Math.round(w.n * KAMMER[w.kammer].preis * 100) / 100;
  }

  /** Die Wetten, die an diesem Automaten gehen (ihre Kammer hat er). In Alsfeld die über die rechte Säule. */
  wettenFor(a) {
    const has = (k) => a.kammern.includes(k);
    let list = KG_WETTEN.filter((w) => has(w.kammer) && w.nr !== this.lastNr);
    if (a.defekt >= 0) {
      const kaputt = a.kammern[a.defekt];
      const dort = list.filter((w) => w.kammer === kaputt);
      if (dort.length) list = dort;
    }
    return list.length ? list : KG_WETTEN.filter((w) => has(w.kammer));
  }

  /**
   * Taste K (Knopf, Gamepad): neben einem Automaten beginnt die Runde, in einer Runde wird schneller gezogen (bzw. im
   * Geschicklichkeitsspiel einmal gezogen), im Angebot geht es ohne Wette los. Gibt true zurück, wenn K etwas tat.
   */
  press(vorweg = true) {
    if (this.run) return this.pressInRun();
    const o = this.offer();
    if (o) return this.start(o);
    return vorweg ? this.pressAhead() : false;
  }

  /**
   * Der nächste Automat vorn auf dem Weg ({ a, sec, d }: d Meter bis zu seinem Halt) bis max Meter, in dem er noch
   * nicht dran war, oder null.
   */
  ahead(max) {
    const g = this.g;
    const trip = g.world.trip();
    const L = trip && trip.cur && trip.cur.sections;
    if (!L) return null;
    const s = trip.s;
    for (const sec of L) {
      if (sec.s1 < s || sec.kind !== 'stadt') continue;
      if (sec.s0 > s + max) break;
      if (this.done.has(sec)) continue;
      const a = automatOf(sec);
      if (!a) continue;
      const d = a.s + AUTOMAT.stop.at - s;
      if (d >= -AUTOMAT.stop.back && d <= max) return { a, sec, d };
    }
    return null;
  }

  /** Darf jetzt etwas vorweg kommen (Tipp, Halt)? Nicht in einer Szene, nicht im Funkloch, nicht beim Halt am Ziel. */
  free() {
    const g = this.g;
    return g.running && !g.over && !this.run && !g.tv && !g.charging && !g.halt && !(g.funkloch > 0) && !g.navi.stopping;
  }

  /**
   * K vor dem Automaten (bis TIPP.reach vorn): Der Wagen bremst von selbst bis daneben, dort beginnt die Runde. Nur
   * wenn der Bremsweg reicht; ein zweites K streicht den Halt wieder. Gibt true zurück, wenn K etwas tat.
   */
  pressAhead() {
    const g = this.g;
    if (this.want) {
      this.want = null;
      g.world.kgRelease?.();
      g.ui.dropKey('kaugummi');
      return true;
    }
    if (!this.free()) return false;
    const o = this.ahead(TIPP.reach);
    if (!o) return false;
    const v = Math.max(0, g.player.speed);
    // zu spät: Er käme erst hinter dem Fenster daneben zum Stehen
    if (v * v / (2 * TIPP.brake) > o.d + AUTOMAT.stop.ahead) return false;
    this.want = { a: o.a, sec: o.sec, braked: false };
    g.ui.toast(KG_TEXT.haelt, 'info', 'kaugummi');
    return true;
  }

  /** Der vorgemerkte Halt (want): im Ort des Automaten bremsen, daneben die Runde beginnen, vorbei: vergessen. */
  tickWant() {
    const g = this.g;
    const W = this.want;
    if (!W) return;
    const trip = g.world.trip();
    const stopS = W.a.s + AUTOMAT.stop.at;
    if (!trip || this.done.has(W.sec) || trip.s > stopS + AUTOMAT.stop.ahead + 1 || (W.braked && trip.section !== W.sec) || !this.free()) {
      if (W.braked) g.world.kgRelease?.();
      this.want = null;
      return;
    }
    if (!W.braked && trip.section === W.sec) {
      // Halt dort, wo der Wagen mit TIPP.brake zum Stehen kommt, frühestens am Anfang des Fensters, spätestens am Automaten
      const v = Math.max(0, g.player.speed);
      const s = Math.min(stopS, Math.max(stopS - AUTOMAT.stop.back + 1, trip.s + (v * v) / (2 * TIPP.brake) + 0.3));
      W.braked = g.world.kgBrake ? g.world.kgBrake(W.sec, s) !== false : true;
    }
    const o = this.offer();
    if (o && o.sec === W.sec) {
      this.want = null;
      this.start(o);
    }
  }

  /**
   * Der Tipp vorweg: TIPP.at Meter vor einem Automaten (einmal je Durchfahrt) schreibt jemand im Chat, das Sprachstudio
   * liest es vor, und am Rand steht, wie weit es noch ist und dass K dort hält. Ohne Kleingeld kein Tipp.
   */
  tickTipp() {
    const g = this.g;
    if (this.want || !this.free()) return;
    const o = this.ahead(TIPP.at);
    if (!o || o.d < 25 || this.tipped.has(o.sec)) return;
    this.tipped.add(o.sec);
    // ohne Kleingeld für die billigste Wette hier kein Tipp (die Runde ginge ohnehin nicht los)
    const billig = Math.min(...this.wettenFor(o.a).map((w) => Kaugummi.kosten(w)));
    if (!canBuy((g.save?.wallet || 0) + g.money, billig)) return;
    const m = Math.max(50, Math.round(o.d / 10) * 10);
    g.ui.toast(fillTemplate(g.touchUI ? KG_TEXT.vornTouch : KG_TEXT.vorn, { m }), 'info', 'kaugummi');
    const name = viewerNameAt(this.n++);
    const echt = o.a.echt && KG_TEXT.tippEcht[o.a.echt];
    this.say(echt || this.pick(KG_TEXT.tipp), name);
    g.studio?.tipp?.(fillTemplate(this.pick(KG_TEXT.studio), { name }));
  }

  start({ a, sec }) {
    const g = this.g;
    const list = this.wettenFor(a);
    const w = list[Math.floor(this.rnd() * list.length)];
    const cost = Kaugummi.kosten(w);
    // im Minus (gespeichertes Guthaben samt Kasse dieses Streams) bleibt er zu
    if (!canBuy((g.save?.wallet || 0) + g.money, cost)) {
      this.done.add(sec);
      g.ui.dropKey('kaugummi');
      g.ui.toast(KG_TEXT.zu, 'bad', 'kaugummi');
      return true;
    }
    this.lastNr = w.nr;
    this.done.add(sec);
    g.ui.dropKey('kaugummi');
    g.world.hold(sec);
    const p = places[a.place];
    // die Spalte: vor der Kammer der Wette (die erste von links, die sie hat; in Alsfeld die kaputte)
    let col = a.defekt >= 0 && a.kammern[a.defekt] === w.kammer ? a.defekt : a.kammern.indexOf(w.kammer);
    if (col < 0) col = 0;
    const p0 = CHANCE.get(w.nr);
    // Kanalpunkte des Chats: mehr auf Nein, wenn Ja unwahrscheinlich ist (mit etwas Laune)
    const jaPct = Math.round(Math.min(85, Math.max(12, 100 * p0 + (this.rnd() - 0.5) * 24)));
    const stake = EINSATZ.find(([q]) => p0 < q)[1];
    this.run = {
      a, sec, w, col, p, t0: g.t, phase: 'aus', phaseT: g.t, stake, jaPct, name: viewerNameAt(this.n++),
      accepted: false, z: { n: 0, scam: 0, farben: {}, t: 0 }, items: [], cur: null, first: null, queued: 0, fastUntil: -1,
      ergebnis: null, kosten: 0, pulls: 0,
    };
    this.stats.runden++;
    const R = this.run;
    g.onMood?.('happy', 0.4);
    // der Chat freut sich; an einem der echten Automaten weiß er, wo er ist; einmal je Stream fällt ihm der Karton auf
    g.later(0.6, () => this.say(this.pick(KG_TEXT.los)));
    if (a.echt) g.later(1.6, () => this.say(this.pick(KG_TEXT.echt[a.echt])));
    if (!this.kartonSaid) {
      this.kartonSaid = true;
      g.later(2.6, () => this.say(this.pick(KG_TEXT.karton)));
    }
    // bei der ersten Runde des Streams manchmal: „Schöner Automat. Automaten-TV?“
    if (!this.atv) {
      this.atv = true;
      if (this.rnd() < AUTOMATEN_TV.chance) g.later(AUTOMATEN_TV.at, () => this.automatenTV());
    }
    g.ui.wette(this.row());
    return R;
  }

  /** Mini Adam als Herr Schönnbrun am Automaten (AUTOMATEN_TV): gesprochen, am Rand mit Namen, der Chat antwortet. */
  automatenTV() {
    const g = this.g;
    if (!this.run || this.run.phase === 'ein') return;
    const text = AUTOMATEN_TV.text;
    const dur = g.speech?.say?.(text, 'schoennbrun', {}) || 2.4;
    g.ui.adam(text, dur + 0.8, SCHOENNBRUN.name);
    this.stats.automatenTV = (this.stats.automatenTV || 0) + 1;
    g.later(dur + 0.6, () => this.say(this.pick(AUTOMATEN_TV.chat)));
  }

  /** K in der Runde. */
  pressInRun() {
    const R = this.run;
    const g = this.g;
    if (R.phase === 'angebot') {
      this.phase('ziehen');
      return true;
    }
    if (R.phase !== 'ziehen') return true;
    if (R.w.mash) {
      // jede Ziehung braucht einen Druck; einer darf vorgemerkt sein, solange die Ziehung noch läuft
      if (!R.cur) this.pull();
      else R.queued = 1;
      return true;
    }
    R.fastUntil = g.t + KG.hurry;
    // die laufende Ziehung wird schneller fertig
    if (R.cur) R.cur.dur = Math.min(R.cur.dur, Math.max(g.t - R.cur.t0 + 0.08, KG.schnell));
    return true;
  }

  /** Die Hupe in der Runde: Steht das Angebot, gilt die Wette. Gibt true zurück, wenn die Hupe dafür verbraucht ist. */
  horn() {
    const R = this.run;
    if (!R) return false;
    if (R.phase === 'angebot') {
      R.accepted = true;
      const g = this.g;
      g.ui.dropKey('kaugummiWette');
      g.ui.toast(`🤝 Wette gilt: ${R.w.kurz || R.w.frage}`, 'good', 'kaugummiWette');
      this.say(this.pick(WETTEN_LINES.top), R.name);
      g.audio?.chime?.();
      this.phase('ziehen');
      return true;
    }
    // in der Runde ist die Hupe still (Mini Adam steht draußen)
    return true;
  }

  phase(p) {
    const R = this.run;
    const g = this.g;
    R.phase = p;
    R.phaseT = g.t;
    if (p === 'angebot') {
      const w = R.w;
      const key = g.hornKey();
      const n = g.ui.toast(`🎲 ${R.name} wettet ${fmtEuro(R.stake)} auf Nein: ${w.frage} Annehmen (Ja): Hupen (${key})`, 'info', 'kaugummiWette');
      if (n && typeof n === 'object') n.t = n.hold = KG.angebot;
      this.say(fillTemplate(this.pick(KG_TEXT.angebot), { frage: w.frage, betrag: fmtEuro(R.stake) }), R.name);
    } else if (p === 'ziehen') {
      g.ui.dropKey('kaugummiWette');
      g.ui.wette(this.row());
    }
  }

  /** Eine Ziehung beginnen: Münze rein (aus der Kasse), Griff drehen; was herauskommt, steht jetzt schon fest. */
  pull() {
    const R = this.run;
    const g = this.g;
    const K = KAMMER[R.w.kammer];
    if (R.first === null) R.first = g.t;
    const kaputt = R.a.defekt >= 0 && R.col === R.a.defekt;
    const scam = kaputt || this.rnd() < K.scam;
    const f = scam ? null : farbe(K.farben, this.rnd());
    // gleich die erste kann zwei auf einmal bringen (wie in Dillich: zwei Kaugummis für 10 Cent)
    const doppelt = !scam && R.pulls === 0 && this.rnd() < KG.doppelt;
    // bezahlt: still in die Kasse (die Abrechnung am Rand kommt am Ende der Runde)
    g.money -= K.preis;
    g.breakdown.Kaugummiautomat = Math.round(((g.breakdown.Kaugummiautomat || 0) - K.preis) * 100) / 100;
    R.kosten = Math.round((R.kosten + K.preis) * 100) / 100;
    R.pulls++;
    const fast = R.w.mash || g.t < R.fastUntil;
    R.cur = { i: R.pulls, t0: g.t, dur: R.w.mash ? KG.mash : fast ? KG.schnell : KG.ruhig, scam, f, doppelt, kammer: R.w.kammer, kaputt };
    this.stats.ziehungen++;
    this.stats.ausgaben = Math.round((this.stats.ausgaben + K.preis) * 100) / 100;
  }

  /** Die Ziehung ist fertig: was herauskam, zählt (Wette, Heft, Chat). */
  pulled() {
    const R = this.run;
    const g = this.g;
    const c = R.cur;
    R.cur = null;
    const z = R.z;
    z.n++;
    const h = heftOf(g.save || {});
    h.z++;
    const key = places[R.a.place].key;
    h.o[key] = (h.o[key] || 0) + 1;
    if (c.scam) {
      z.scam++;
      h.s++;
      this.stats.scam++;
      g.eco.cheer('scambetrug');
      this.say(this.pick(c.kaputt && R.a.echt === 'alsfeld' && z.scam === 1 ? KG_TEXT.scamDefekt : KG_TEXT.scam));
    } else {
      const n = c.doppelt ? 2 : 1;
      z.farben[c.f] = (z.farben[c.f] || 0) + n;
      R.items.push({ kammer: c.kammer, f: c.f, n });
      const fk = c.kammer + ':' + c.f;
      h.f[fk] = (h.f[fk] || 0) + n;
      if (c.doppelt) {
        h.d++;
        this.say(this.pick(KG_TEXT.doppelt));
      }
    }
    if (R.first !== null) z.t = g.t - R.first;
    g.ui.wette(this.row());
    this.decide();
  }

  /** Steht der Ausgang fest (oder sind alle Ziehungen durch), endet das Ziehen. */
  decide() {
    const R = this.run;
    const w = R.w;
    const z = R.z;
    let r = null;
    if (w.ja(z)) r = 'ja';
    else if ((w.nein && w.nein(z)) || z.n >= w.n) r = 'nein';
    if (r) this.result(r);
  }

  /** Ausgang der Runde: Wette, Abrechnung am Rand, Chat, Heft. */
  result(r) {
    const R = this.run;
    const g = this.g;
    R.ergebnis = r;
    R.phase = 'fertig';
    R.phaseT = g.t;
    const h = heftOf(g.save || {});
    h.r++;
    g.ui.wette(null);
    if (R.kosten > 0) g.ui.money(-R.kosten, 'Kaugummiautomat');
    g.audio?.coin?.();
    const what = R.z.scam ? ` · ${R.z.scam} Scambetrug` : '';
    const parts = R.z.n === 1 ? '1 Ziehung' : `${R.z.n} Ziehungen`;
    g.ui.toast(`🍬 ${parts}${what} · −${fmtCent(R.kosten)}`, 'info', 'kaugummi');
    g.eco.cheer('kaugummi');
    if (R.accepted && r === 'ja') {
      h.w++;
      this.stats.gewonnen++;
      g.ui.toast(`🎲 Wette gewonnen! ${R.name} zahlt ${fmtEuro(R.stake)}`, 'good', 'kaugummiWette');
      this.say(this.pick(WETTEN_LINES.verloren), R.name);
      g.eco.cheer('wetteGewonnen');
      const text = R.w.kurz || R.w.frage;
      g.later(1.2, () => g.donate(R.name, R.stake, '', { label: 'Wetten', line: fillTemplate(this.pick(WETTEN_LINES.zahlt), { name: R.name, betrag: fmtEuro(R.stake), text }) }));
    } else if (R.accepted) {
      g.ui.toast(`🎲 Wette verloren: ${R.w.kurz || R.w.frage}`, 'info', 'kaugummiWette');
      this.say(this.pick(WETTEN_LINES.gewonnen), R.name);
      g.eco.cheer('wetteVerloren');
    } else {
      this.say(this.pick(r === 'ja' ? KG_TEXT.ja : KG_TEXT.nein));
    }
    // wie in Dillich: ein Passant fragt nach der Technik und bekommt Kaugummis geschenkt; selten die Ausrede mit Reutlingen
    const roll = this.rnd();
    if (roll < 0.18) g.later(1.4, () => g.ui.toast(KG_TEXT.passant, 'info', 'kaugummiPassant'));
    else if (roll < 0.26) g.later(1.8, () => this.say(this.pick(KG_TEXT.reutlingen)));
    g.onKaugummi?.(R);
  }

  update() {
    const g = this.g;
    const R = this.run;
    if (!R) {
      // ein Automat vorn in Reichweite (der Knopf auf dem Handy zeigt sich dann schon)
      this.near = !!this.want || (this.free() && !!this.ahead(TIPP.at));
      this.tickTipp();
      this.tickWant();
      if (!this.run) this.offerHint();
      return;
    }
    const t = g.t - R.phaseT;
    if (R.phase === 'aus' && t >= KG.aus) this.phase('angebot');
    else if (R.phase === 'angebot' && t >= KG.angebot) this.phase('ziehen');
    else if (R.phase === 'ziehen') {
      // das Geschicklichkeitsspiel endet mit seiner Frist
      if (R.w.mash && R.first !== null && !R.cur) {
        R.z.t = g.t - R.first;
        if (R.z.t > R.w.secs) return this.result('nein');
      }
      if (R.cur && g.t >= R.cur.t0 + R.cur.dur) this.pulled();
      if (this.run && R.phase === 'ziehen' && !R.cur) {
        if (!R.w.mash) this.pull();
        else if (R.queued) {
          R.queued = 0;
          this.pull();
        }
      }
      if (R.w.mash && R.first !== null && R.phase === 'ziehen') {
        const left = Math.max(0, Math.ceil(R.w.secs - (g.t - R.first)));
        if (left !== R.left) {
          R.left = left;
          g.ui.wette(this.row());
        }
      }
    } else if (R.phase === 'fertig' && t >= KG.nach) {
      R.phase = 'ein';
      R.phaseT = g.t;
    } else if (R.phase === 'ein' && t >= KG.ein) this.finish();
  }

  /** Mini Adam ist wieder eingestiegen: Der Wagen darf weiter. */
  finish() {
    const g = this.g;
    this.run = null;
    g.world.release();
    // was OMI während der Runde sagen wollte, sagt sie jetzt
    g.sayHeld?.();
    // eine Spontan-Wette, die während der Runde ruhte, steht wieder in der Jobliste
    if (g.wetten?.bet) g.ui.wette(g.wetten.row());
  }

  /** Endet der Stream mitten in der Runde: Gezogen und bezahlt ist, was gezogen ist; der Rand wird leer. */
  cutShort() {
    const R = this.run;
    if (!R) return;
    if (R.cur) this.pulled();
    this.run = null;
  }

  /** Steht der Wagen neben einem Automaten, sagt es der Rand oben (alle KG.remind Sekunden wieder). */
  offerHint() {
    const g = this.g;
    const o = !!this.offer();
    if (o && (!this.hint || g.t - this.hintT >= KG.remind)) {
      this.hintT = g.t;
      g.ui.toast(g.touchUI ? KG_TEXT.hierTouch : KG_TEXT.hier, 'info', 'kaugummi');
    } else if (!o && this.hint) g.ui.dropKey('kaugummi');
    this.hint = o;
  }

  /** Die Zeile in der Jobliste: Wette, Stand der Ziehungen, Kanalpunkte bzw. Einsatz; im Geschicklichkeitsspiel die Frist. */
  row() {
    const R = this.run;
    if (!R || R.phase === 'fertig' || R.phase === 'ein') return null;
    const w = R.w;
    const what = R.accepted ? `${fmtEuro(R.stake)} von ${R.name}` : `Kanalpunkte: ${R.jaPct} % Ja`;
    const left = w.mash && R.first !== null ? Math.max(0, Math.ceil(w.secs - (this.g.t - R.first))) : null;
    const done = w.mash ? R.z.n - R.z.scam : R.z.n;
    return { text: `🍬 ${w.kurz || w.frage} (${what})`, progress: Math.min(1, done / w.n), left };
  }

  /** Für den Abspann: was die Automaten in diesem Stream gebracht und gekostet haben. */
  report() {
    return { ...this.stats };
  }

  say(text, name = null) {
    this.g.chat(text, name || viewerNameAt(this.n++));
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }
}

/** Die Ziehung gerade (für die Szene): Anteil 0 … 1 der laufenden, oder null. */
export function ziehungJetzt(run, t) {
  const c = run && run.cur;
  return c ? { ...c, k: Math.min(1, Math.max(0, (t - c.t0) / c.dur)) } : null;
}

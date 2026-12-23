// Der Einkauf am Weihnachtsmarkt als Szene (der Besitzer am 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf
// einen Parkplatz stellen. Dann beginnt eine Szene, ähnlich wie beim Kaugummiautomaten. In dieser Szene steht Mini Adam
// wieder auf einer Kiste und führt einen Mitleidskauf durch.“). Wo die Parklücke liegt, steht in world/xxl/marktbucht.js,
// was es an den Hütten gibt, in data-funde.js (EINKAEUFE), was dabei gesprochen wird, in data-weihnachtsmarkt.js
// (MARKT_SZENE). Hier läuft, was geschieht:
//
// 1. Das Sprachstudio und der Rand sagen vorher, dass rechts ein Markt mit einer freien Parklücke kommt – nur, wenn das Geld
//    reicht (im Minus kauft Mini Adam nichts, Regel des Besitzers vom 25.11.), und im Ort des Navi-Ziels erst nach der Folge
//    BrunnenTV.
// 2. Steht der Wagen still in der Bucht, steigt Mini Adam aus, stellt seine Kiste vor die erste Hütte und redet mit den
//    Leuten am Stand. Einparken muss der Spieler selbst, der Wagen bremst nie von allein.
// 3. Er bezahlt aus der Kasse des Streams (gags.js kaufe: Abrechnung, Stimmung, Hinweis am Rand), hält das Mitbringsel in
//    die Kamera und steigt wieder ein. Neun bis sechzehn Sekunden, je Durchfahrt einmal.
//
// Bis dahin kaufte er still ein, wenn der Wagen neben dem Markt stehen blieb. Diese Käufe sind jetzt die Szene.
//
// Eigener Zufall: Wer nie in der Bucht hält, hat denselben Stream wie ohne sie. Reine Logik ohne Grafik (läuft unter Node,
// tools/marktkauf-test.mjs), die Szene dazu baut scenes/marktkauf.js.
import { places } from '../map/graph.js';
import { fillTemplate, viewerNameAt, shopLocked, VOICES } from '../data.js';
import { MARKT_KAUF, MARKT_STUDIO, MARKT_SZENE } from '../data-weihnachtsmarkt.js';
import { clamp, kontoStand } from '../util.js';
import { folge } from '../zufall.js';
import { estimateSpeech } from '../speech.js';
import { buchtOf } from '../world/xxl/plan.js';
import { BUCHT } from '../world/xxl/marktbucht.js';
import { MITLEID, MARKT } from './gags.js';
import { KG_TEXT } from './kaugummi.js';
import { ANSAGE } from './studio.js';

/**
 * Takt der Szene (Sekunden): aus – Mini Adam steigt aus (schnitt: so lange blendet das Bild ab), pause – zwischen zwei
 * Sätzen, stumm – redet da noch jemand anders, kommt ein Satz spätestens dann als Untertitel ohne Stimme, laenger – so viel
 * langsamer als geschätzt darf eine echte Stimme sein, gabe – Geld und Ware wechseln über den Tresen (zahlt: der
 * Augenblick, in dem gebucht wird), zeigen – so lange hält er es nach seinem Satz noch hoch, ein – er steigt wieder ein.
 */
export const KAUF = { aus: 1.3, schnitt: 0.42, pause: 0.3, stumm: 4, laenger: 2.5, gabe: 1.9, zahlt: 0.95, zeigen: 0.9, ein: 1.1 };

/**
 * In der Bucht: Der Wagen steht stand Sekunden unter kmh, mindestens rand Meter hinter ihrem Anfang und vor ihrem Ende und
 * mit der Mitte hinter x (dort streift ihn in der Spur daneben niemand mehr). vor: So viele Meter vorher sagt es der Rand,
 * nah: näher nur noch, wenn der Wagen langsam (langsam, m/s) ist; neben: Steht er so viele Sekunden in der Spur neben dem
 * Markt, sagt der Rand frühestens remind Sekunden nach dem ersten Hinweis noch einmal, wo die Bucht ist.
 */
export const PARK = { stand: 0.5, kmh: 1, rand: 4, x: BUCHT.x - 0.75, vor: 150, nah: 25, langsam: 4, neben: 2, remind: 12 };

/**
 * Die Ansage des Sprachstudios, je Durchfahrt eine: Sie kommt sek Sekunden vor der Bucht, mindestens ab und höchstens bis
 * Meter vorher. Redet da noch jemand, wartet sie höchstens warten Sekunden, dann entscheidet ansage neu. Beginnt sie, muss
 * die Bucht noch reicht Sekunden entfernt sein, oder der Wagen steht vor oder neben ihr.
 */
export const STIMME = { sek: 16, ab: 200, bis: 400, reicht: 6, warten: 10 };

export const KAUF_TEXT = {
  vorn: '🅿️ Weihnachtsmarkt in {m} m rechts · in der Parklücke anhalten',
  hier: '🅿️ Weihnachtsmarkt: rechts in der Parklücke anhalten',
  minus: '🎄 Kein Kleingeld: Im Minus gibt es keinen Mitleidskauf',
  kleingeld: '🎄 Kein Kleingeld für einen Mitleidskauf',
};

/** Wer am Stand spricht (MARKT_SZENE rede): sein Name im Untertitel; die Stimme heißt wie er (data.js VOICES). */
const NAME = { adam: 'Mini Adam', stand: 'Am Stand' };

/** Steht das Zitat einer Chatzeile schon unter den gesprochenen Sätzen (saetze)? Dann käme es zweimal. */
const nur = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, '').replace(/ +/g, ' ').trim();
export const doppelt = (zeile, saetze) => [...zeile.matchAll(/„([^“]+)“/g)].some(([, z]) => saetze.some((s) => nur(s).includes(nur(z)) || nur(z).includes(nur(s))));

export class Marktkauf {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  /** Neuer Stream: kein Einkauf, nichts angesagt. */
  reset(seed) {
    this.rnd = folge((seed ^ 0x51c3) >>> 0);
    this.run = null;
    this.done = new WeakSet(); // Ortsdurchfahrten, in denen er schon eingekauft hat
    this.tipped = new WeakSet(); // … deren Markt der Rand schon angesagt hat
    this.nochmal = new WeakSet(); // … an deren Bucht er ein zweites Mal erinnert hat (öfter nicht: Wer nicht will, will nicht)
    this.arm = new WeakSet(); // … in deren Bucht das Geld nicht reichte (einmal gesagt)
    this.gesprochen = new WeakSet(); // … deren Markt das Studio schon angesagt hat
    this.wartet = false; // Gerade wartet eine Ansage, bis die anderen ausgeredet haben
    this.zuletzt = new Map(); // wann jeder Satz des Studios zuletzt dran war
    this.still = 0; // so lange steht der Wagen schon in der Bucht
    this.nebenan = 0; // … in der Spur neben dem Markt
    this.hintT = -99;
    this.n = Math.floor(this.rnd() * 1000) + 200;
  }

  /** Darf jetzt eine Szene beginnen (oder der Rand sie ankündigen)? Nicht in einer anderen, nicht beim Halt am Ziel. */
  free() {
    const g = this.g;
    return g.running && !g.over && !g.tv && !g.charging && !g.automat && !g.halt && !(g.funkloch > 0) && !g.navi.stopping && !g.world.stopping?.();
  }

  /** Die Parklücke der Ortsdurchfahrt sec, wenn dort eine Hütte steht; null auch, solange der Ort noch nicht geplant ist. */
  bucht(sec) {
    const b = buchtOf(sec);
    return b && this.g.world.town?.(sec)?.plan.markt?.huetten.length ? b : null;
  }

  /** Die Bucht, in der der Wagen gerade steht ({ sec, b }), oder null. */
  offer() {
    const g = this.g;
    if (!this.free() || Math.abs(g.player.kmh) >= PARK.kmh) return null;
    const trip = g.world.trip();
    const sec = trip?.section;
    if (!sec || this.done.has(sec)) return null;
    const b = this.bucht(sec);
    return b && trip.s >= b.s0 + PARK.rand && trip.s <= b.s1 - PARK.rand && g.player.x >= PARK.x ? { sec, b } : null;
  }

  /**
   * Die nächste Bucht vorn auf dem Weg ({ sec, b, d }: d Meter bis dorthin, wo er in ihr stehen kann) bis vor Meter.
   * Im Ort des Navi-Ziels zählt erst der Brunnen: Bis zur Folge dort gibt es sie noch nicht.
   */
  ahead(vor = PARK.vor) {
    const trip = this.g.world.trip();
    for (const sec of trip?.cur?.sections ?? []) {
      if (sec.s1 < trip.s || sec.kind !== 'stadt') continue;
      if (sec.s0 > trip.s + vor) break;
      if (this.done.has(sec) || (!sec.start && !sec.spotDone && sec.place === trip.target)) continue;
      const b = this.bucht(sec);
      const d = b ? b.s0 + PARK.rand - trip.s : NaN;
      if (d <= vor && trip.s <= b.s1 - PARK.rand) return { sec, b, d };
    }
    return null;
  }

  /** Was sich Mini Adam dort leisten kann (data-funde.js EINKAEUFE; ohne Preis zählt der höchste des Ladens). */
  angebot(sec) {
    const { gags } = this.g;
    return gags.angebot(MARKT, sec.place).filter((e) => gags.kannZahlen(gags.preisHoechstens(MARKT, e)));
  }

  /** Hinweise am Rand: einmal vorweg, und noch einmal, wo die Bucht ist, wenn der Wagen daneben in der Spur steht. */
  hinweis(dt) {
    const g = this.g;
    const o = this.free() ? this.ahead() : null;
    const steht = Math.abs(g.player.kmh) < PARK.kmh;
    this.nebenan = o && steht && o.d < PARK.nah && g.player.x < PARK.x ? this.nebenan + dt : 0;
    if (!o || !this.angebot(o.sec).length) return;
    if (!this.tipped.has(o.sec) && (o.d >= PARK.nah || Math.abs(g.player.speed) < PARK.langsam)) {
      this.tipped.add(o.sec);
      this.hintT = g.t;
      const m = Math.round(o.d / 10) * 10;
      g.ui.toast(m >= 20 ? fillTemplate(KAUF_TEXT.vorn, { m }) : KAUF_TEXT.hier, 'info', 'marktkauf');
    } else if (this.nebenan >= PARK.neben && !this.nochmal.has(o.sec) && g.t - this.hintT >= PARK.remind) {
      this.nochmal.add(o.sec);
      g.ui.toast(KAUF_TEXT.hier, 'info', 'marktkauf');
    }
  }

  /** Die Ortsdurchfahrt, deren Markt das Studio jetzt ansagen kann (STIMME), sonst null. */
  anlass() {
    const { player } = this.g;
    const v = Math.abs(player.speed);
    const o = this.free() && player.x < PARK.x ? this.ahead(clamp(v * STIMME.sek, STIMME.ab, STIMME.bis)) : null;
    if (!o || this.gesprochen.has(o.sec) || !this.angebot(o.sec).length) return null;
    return o.d >= v * STIMME.reicht || v * 3.6 < PARK.kmh ? o.sec : null;
  }

  /**
   * Das Sprachstudio sagt den Markt mit seiner freien Lücke an (der Besitzer am 23.12.2026: „Das Studio soll den
   * Weihnachtsmarkt ansprechen und sagen, dass da noch eine Parklücke ist.“). Spricht noch jemand, wartet die Ansage. Ist
   * sie dran, muss sie noch stimmen (anlass). Kein Satz kommt wieder, der eben erst dran war (ANSAGE.sperre), dann lieber
   * keiner.
   */
  ansage() {
    const g = this.g;
    const sec = this.wartet || !g.studio ? null : this.anlass();
    const frisch = sec ? MARKT_STUDIO.filter((l) => !(g.t - this.zuletzt.get(l) < ANSAGE.sperre)) : [];
    if (!frisch.length) return;
    const text = this.pick(frisch);
    const weg = () => (this.wartet = false);
    const los = () => {
      weg();
      this.gesprochen.add(sec);
      this.zuletzt.set(text, g.t);
    };
    this.wartet = true;
    if (!g.studio.hinweis(text, { stale: STIMME.warten, gilt: () => this.anlass() === sec, los, weg })) weg();
  }

  /** Der Wagen steht in der Bucht: aussteigen und etwas aussuchen. */
  start({ sec, b }) {
    const g = this.g;
    const dinge = this.angebot(sec);
    if (!dinge.length) {
      if (this.arm.has(sec)) return null;
      this.arm.add(sec);
      g.ui.toast(shopLocked(kontoStand(g.save?.wallet, g.money)) ? KAUF_TEXT.minus : KAUF_TEXT.kleingeld, 'bad', 'marktkauf');
      return null;
    }
    this.done.add(sec);
    const what = g.gags.fund.laden[MARKT]((e) => dinge.includes(e));
    const szene = MARKT_SZENE[what.t];
    this.run = { sec, b, what, szene, place: places[sec.place], huette: g.world.town(sec).plan.markt.huetten[0], t0: g.t, phase: 'aus', phaseT: g.t, i: 0, satz: null, geparkt: false, bezahlt: 0 };
    g.ui.dropKey('marktkauf');
    g.ui.dropKey('brunnenHier');
    g.world.hold(sec);
    // (ab jetzt beginnt in der Sprachausgabe nur, was zur Szene gehört: Game.szeneTon)
    g.szeneTon?.();
    g.onMood?.('happy', 0.4);
    // einmal je Stream fällt dem Chat der Karton auf, am Kaugummiautomaten oder hier
    if (g.kaugummi && !g.kaugummi.kartonSaid) {
      g.kaugummi.kartonSaid = true;
      g.later(2.2, () => this.say(this.pick(KG_TEXT.karton)));
    }
    return this.run;
  }

  phase(p) {
    const R = this.run;
    R.phase = p;
    R.phaseT = this.g.t;
    R.satz = null;
    if (p === 'rede') this.sag(...R.szene.rede[(R.i = 0)]);
    else if (p === 'zeigen') this.sag('adam', R.szene.dazu);
  }

  /** wer (NAME) sagt text, mit Untertitel. Reden noch andere aus, wartet der Satz auf sie (gesagt: höchstens KAUF.stumm). */
  sag(wer, text) {
    const g = this.g;
    const R = this.run;
    const S = { wer, text, at: g.t, von: null, dur: 0 };
    S.los = (dur) => {
      if (S.von !== null) return;
      S.von = g.t;
      S.dur = dur;
      g.ui.adam(text, dur + KAUF.pause, NAME[wer]);
    };
    R.satz = S;
    g.speech?.say?.(text, wer, { scene: true, wortlaut: () => (this.run === R && R.satz === S && S.von === null ? text : null), onStart: S.los });
  }

  /** Ist der Satz zu Ende gesprochen? */
  gesagt() {
    const g = this.g;
    const S = this.run.satz;
    if (S.von === null) {
      if (g.t - S.at >= KAUF.stumm) {
        S.los(estimateSpeech(S.text, VOICES[S.wer].rate));
        g.speech?.withdraw?.(S.text);
      }
      return false;
    }
    const rest = S.von + S.dur - g.t;
    return rest <= -KAUF.laenger || (rest <= 0 && !g.speech?.pending?.(S.text));
  }

  update(dt) {
    const g = this.g;
    const R = this.run;
    if (!R) {
      this.hinweis(dt);
      this.ansage();
      const o = this.offer();
      this.still = o ? this.still + dt : 0;
      if (this.still >= PARK.stand) this.start(o);
      return;
    }
    const t = g.t - R.phaseT;
    // im Dunkeln rückt der Wagen gerade in die Mitte der Bucht
    if (!R.geparkt && t >= KAUF.schnitt) {
      R.geparkt = true;
      g.player.x = BUCHT.x;
    }
    if (R.phase === 'aus') {
      if (t >= KAUF.aus) this.phase('rede');
    } else if (R.phase === 'rede') {
      if (!this.gesagt()) R.stille = g.t;
      else if (g.t - R.stille >= KAUF.pause) {
        if (++R.i < R.szene.rede.length) this.sag(...R.szene.rede[R.i]);
        else this.phase('gabe');
      }
    } else if (R.phase === 'gabe') {
      if (!R.bezahlt && t >= KAUF.zahlt) this.zahlen();
      else if (t >= KAUF.gabe) this.phase('zeigen');
    } else if (R.phase === 'zeigen') {
      if (!this.gesagt()) R.stille = g.t;
      else if (g.t - R.stille >= KAUF.zeigen) this.phase('ein');
    } else if (t >= KAUF.ein) this.finish();
  }

  /** Das Geld ist auf dem Tresen: buchen, und der Chat sagt etwas zu genau diesem Kauf, dann vielleicht etwas zum Markt. */
  zahlen() {
    const g = this.g;
    const { what, szene, sec } = this.run;
    this.run.bezahlt = g.gags.kaufe(MARKT, what, sec);
    g.gags.mitleid.next = g.t + MITLEID.gap;
    g.later(1.3 + this.rnd() * 0.5, () => this.say(what.c));
    if (this.rnd() < 0.6) g.later(3 + this.rnd() * 1.2, () => this.say(this.pick(this.danach(szene))));
  }

  /** Was der Chat zu jedem Einkauf hier sagen kann, ohne einen Satz dieser Szene zu wiederholen. */
  danach(szene) {
    const saetze = [...szene.rede.map(([, text]) => text), szene.dazu];
    return MARKT_KAUF.filter((l) => !doppelt(l, saetze));
  }

  /** Mini Adam ist wieder eingestiegen: Der Wagen darf weiter. */
  finish() {
    const g = this.g;
    this.run = null;
    this.still = 0;
    g.world.release();
    g.szeneTon?.();
    // was OMI in der Szene sagen wollte, sagt sie jetzt
    g.sayHeld?.();
  }

  /** Der Stream endet mitten im Einkauf: Bezahlt ist, was bezahlt ist. */
  cutShort() {
    this.run = null;
  }

  say(text) {
    this.g.chat(text, viewerNameAt(this.n++));
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }
}

// Die Baustelle als Geschicklichkeitsspiel (der Eigentümer, 27.11.2026: „Eine Baustelle könnte ein
// Geschicklichkeitsspiel werden.“). Ab und zu sperrt eine Baustelle die beiden linken Spuren der Autobahn: Ein Schild
// kündigt sie einen Kilometer vorher an, OMI sagt es, und dann führen Leitbaken auf zwei schmalen Spuren rechts vorbei
// und einmal nach links hinüber und zurück (world/baustelle-plan.js). Die Baken sind die Grenze des Wagens: Wer sie
// streift (oder sich von der Verengung schieben lässt), schrammt wie an der Leitplanke, und der Chat lacht. Wer ohne
// eine einzige Berührung durchkommt, wird gefeiert – das Sprachstudio lobt, und manchmal spendet jemand.
import { BAUSTELLE_LINES, fillTemplate, VOICES } from '../data.js';
import { estimateSpeech, GONG } from '../speech.js';
import { tempoArt, tempoZahl } from '../world/tempo-land.js';
import { BAU_LEN, bauGasse, bauShift, bauShiftRate, gelbPhase, bauStilName, bauGeraet, bauSchildArt } from '../world/baustelle-plan.js';
import { folge } from '../zufall.js';
import { ROAD } from '../textures.js';
import { fmtRoad } from '../map/navroute.js';
import { smoothstep } from '../util.js';

/**
 * every: so viele Meter liegen zwischen zwei Baustellen (die erste nach first), ahead: so weit vor dem Wagen beginnt
 * die Verengung, wenn sie eingerichtet wird (das Schild steht sign Meter davor, Tempo 80 limit davor), room: so viel
 * Autobahn ohne Gabelung braucht sie davor, cool: Sekunden zwischen zwei gezählten Berührungen, zone: Tempo
 * des Debug-Autopiloten und der Prüffahrer darin (km/h, ab brake Metern vor dem Schild; der Tempomat des Spielers
 * kennt es nicht, er hält nur dessen Tempo), pad: Luft zwischen Wagen und Gasse, touch: so nah an
 * ihrer Grenze liegt der Wagen an den Baken an, tidy: so weit hinter ihrem Ende ist sie abgebaut (der Verkehr fährt wieder frei),
 * nah: näher davor kündigt OMI sie nicht mehr an (dort stehen die Tempo-Schilder),
 * shift: so viel weiter versucht sie es, wenn die Szenerie eines ihrer Teile nicht aufstellen könnte (erst 400 m weiter,
 * wie sonst, fiele gut jede fünfte Baustelle aus: tools/baustellenschilder-test.mjs).
 */
export const BAUSTELLE = { first: [5000, 8000], every: [10000, 16000], ahead: 1300, sign: 1000, limit: 200, room: 250, cool: 1.2, zone: 80, brake: 250, tidy: 300, nah: 250, pad: 0.04, touch: 0.01, look: 0.9, shift: 20 };

/**
 * Auf so vielen Metern laufen die Grenzen des Wagens am Beginn der Baustelle vom Rand der Straße auf die Gasse zu:
 * rechts, solange dort noch keine Bake steht (die erste steht bei gut 60 m, bakenBetween), links bis zur zweiten.
 */
export const EINLAUF = { links: 9, rechts: 54 };

/** Eine Strecke, wie OMI sie sagt: auf 100 Meter genau, „in einem Kilometer“, „in 800 Metern“. */
export function strecke(m) {
  const h = Math.max(1, Math.round(m / 100));
  return h === 10 ? 'einem Kilometer' : `${h * 100} Metern`;
}

/**
 * Liegt zwischen s0 und s1 eine Gabelung dieser Autobahn (Ausfahrt, Kreuz, Ende)? Dort darf keine Baustelle stehen:
 * Ihre Gasse ließe die Ausfahrt nicht erreichen. Davor (ab from, dem Wagen) darf eine liegen, an der der Plan
 * geradeaus fährt – nimmt er sie, käme der Wagen nie bis zur Baustelle.
 */
export function forkBetween(trip, s0, s1, from = s0) {
  if (!trip.cur) return false;
  for (const c of trip.cur.sections) {
    const f = c.fork;
    if (!f || f.s >= s1) continue;
    // (schon entschieden: Fährt der Wagen gerade ab – auf dem Verzögerungsstreifen, oder eben hinter der Gabelung –, kommt
    // er nie dorthin)
    if (f.taken) {
      if (f.taken === 'exit' && f.s > from - 400) return true;
      continue;
    }
    if (f.s <= from) continue;
    // (davor nur eine Ausfahrt, die der Plan nimmt: Dann käme der Wagen gar nicht bis zur Baustelle)
    if (f.s > s0 || f.forced || trip.planFor(f) === 'exit') return true;
  }
  // (reicht der gebaute Weg nicht bis hinter die Baustelle, weiß niemand, was dort kommt: lieber nicht)
  const last = trip.cur.sections[trip.cur.sections.length - 1];
  return !last || last.s1 < s1;
}

export class Baustelle {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  /**
   * Neue Fahrt: keine Baustelle, die erste nach BAUSTELLE.first Metern. Eigener Zufall (seed): Wann eine Baustelle
   * kommt, ändert nichts an dem, was der Zufall sonst bringt.
   */
  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.zone = null; // { s0, touches, t0, entered, done, work }
    this.next = BAUSTELLE.first[0] + this.rnd() * (BAUSTELLE.first[1] - BAUSTELLE.first[0]);
    this.stats = { built: 0, clean: 0, touched: 0 };
    this.touchT = -99;
    this._g = { left: 0, right: 0 };
    // die Spuren der Gasse (update): zwei Felder im Wechsel, ein neues je neuer Verschwenkung (setLimits vergleicht die
    // Referenz), ohne Speicheranforderung je Bild
    this._lanes = [[0, 0, 0, 0], [0, 0, 0, 0]];
    this._li = 0;
    this._sh = null; // (noch keine Verschwenkung gerechnet; kein NaN – dauerlauf-test sucht NaN in allen Feldern)
  }

  /** Ist eine Baustelle eingerichtet und noch nicht abgebaut? (Polizei, Elefanten, Blitzer warten dann.) */
  get active() {
    return !!this.zone;
  }

  /** Vergessen (Autobahn verlassen, neue Fahrt): Der Verkehr fährt wieder frei. */
  drop() {
    if (!this.zone) return;
    if (this.g.traffic.work === this.zone.work) this.g.traffic.work = null;
    this.zone = null;
  }

  /** Jedes Bild vor dem Fahren: einrichten, die Gasse als Grenze des Wagens setzen, Berührungen zählen, abrechnen. */
  update() {
    const g = this.g;
    const p = g.player;
    if (g.offAutobahn) return this.drop();
    if (!this.zone) return this.maybeStart();
    const Z = this.zone;
    const u = p.s - Z.s0;
    // (hat der Verkehr neu angefangen, etwa auf einer anderen Autobahn, ist die Baustelle nicht mehr da)
    if (g.traffic.work !== Z.work || u > BAU_LEN + BAUSTELLE.tidy) {
      this.drop();
      return;
    }
    const G = bauGasse(u, this._g);
    if (G) {
      if (!Z.entered && u > 0) {
        Z.entered = true;
        Z.t0 = g.t;
        // (die Rempler bis hierher: Ein Rempler in der Gasse ist auch eine Berührung, finish)
        Z.hits = g.stats.crashes;
        g.burst(BAUSTELLE_LINES.chatStart, 2, 2);
      }
      const half = p.w / 2 + BAUSTELLE.pad;
      const L = p.limits;
      // (die Gasse beginnt schmaler, als der Wagen fahren darf: rechts am Rand der Fahrspuren, links ein Stück vor der
      // Leitplanke. Die Grenzen laufen darum vom Fahrbahnrand her zu, EINLAUF. 30.12.2026: Wer auf dem Standstreifen
      // hineinfuhr, stand im nächsten Bild 3,5 m weiter links auf der rechten Spur, oft in einem anderen Wagen. Solange
      // rechts noch keine Bake steht, zählt es auch nicht als Berührung)
      const left = Math.max(L.left, L.left + (G.left + half - L.left) * smoothstep(0, EINLAUF.links, u));
      const right = Math.min(L.right, L.right + (G.right - half - L.right) * smoothstep(0, EINLAUF.rechts, u));
      // liegt der Wagen an den Baken an (die Verengung oder Verschwenkung schiebt ihn, oder er lehnt sich an), zählt das
      // wie Streifen (wer aktiv hineinlenkt, schrammt dazu wie an der Leitplanke: rail)
      if (p.x < left + BAUSTELLE.touch) this.touch(-1, true);
      else if (p.x > right - BAUSTELLE.touch && u > EINLAUF.rechts) this.touch(1, true);
      // die Spuren der Autobahn mit der Verschwenkung der Gasse, und wie schnell sie gerade quer wandern: Spurhalte-
      // assistent, Tipp und Wischen führen in die beiden Gassenspuren beiderseits der gelben Leitlinie und fahren den
      // Schwenk mit (Audit 9, Befund FP1, 16.12.2026: Die Grenzen schwenkten mit, die Spuren blieben die der Autobahn –
      // mitten im Schwenk blieb davon nur x = 1,875, der Assistent hielt den Wagen dort, während die Gasse unter ihm
      // wegschwenkte: über die gelbe Linie, gut 10 s auf der anderen Gassenspur)
      const sh = bauShift(u);
      if (sh !== this._sh) {
        this._sh = sh;
        this._li = 1 - this._li;
        const ln = this._lanes[this._li];
        for (let i = 0; i < ln.length; i++) ln[i] = ROAD.laneCenter(i) + sh;
      }
      p.setLimits({ left, right, lanes: this._lanes[this._li], laneDrift: bauShiftRate(u) });
    } else if (Z.entered && !Z.done && u > BAU_LEN) this.finish();
  }

  /** Neue Baustelle, wenn es Zeit ist und Platz: Autobahn ohne Ausfahrt, kein Blitzer, kein Brunnen, keine Folge, keine freigeschaltete linke Spur. */
  maybeStart() {
    const g = this.g;
    const p = g.player;
    if (p.s < this.next) return;
    const trip = g.world.trip();
    const s0 = p.s + BAUSTELLE.ahead;
    const lm = g.landmark;
    // (jedes Teil wie das Land, in dem es steht – die Grenze kann zwischen Wagen und Baustelle liegen, trip.countryAt)
    const ccAt = (s) => (trip.countryAt ? trip.countryAt(s) : trip.country) || 'DE';
    const ok = trip.section.kind === 'ab' && !g.left?.open && g.traffic.passive !== true && !g.tv && !g.blitzer && !(g.navi && g.navi.stopping) &&
      !forkBetween(trip, s0 - BAUSTELLE.room, s0 + BAU_LEN + 60, p.s) && (!lm || lm.s < s0 - BAUSTELLE.sign - 200 || lm.s > s0 + BAU_LEN + 200);
    if (!ok) {
      this.next = p.s + 400;
      return;
    }
    // … und nur, wo die Szenerie alles aufstellen kann, was die Baustelle bestellt; sonst ein Stück weiter, die Schilder
    // bleiben an ihrem Platz vor und hinter der Gasse (Audit 8, Befund TW2, 16.12.2026: Fiel eine Tafel auf fremdes
    // Gebiet – den Keil an einer Gabelung, eine Tafel am Rand, eine Anschlussstelle, die Aue einer Brücke –, baute die
    // Szenerie sie still nicht: Etwa jede fünfte Tafel fehlte, der Spieler fuhr ohne Warnschild, ohne 80 oder ohne
    // Ende-Schild in die Gasse)
    const plan = this.bestellungen(s0, ccAt);
    // Die ersten Autos sind bis zu 1.250 m voraus. Auch ihr Bremsweg muss
    // noch vor die Verengung passen, bevor wir Schilder bestellen und OMI spricht.
    if (g.traffic.platzVorBaustelle?.(s0) === false || plan.some(([type, s]) => g.scenery.wouldBlock?.(type, s) === true)) {
      this.next = p.s + BAUSTELLE.shift;
      return;
    }
    this.next = s0 + BAU_LEN + BAUSTELLE.every[0] + this.rnd() * (BAUSTELLE.every[1] - BAUSTELLE.every[0]);
    this.zone = { s0, touches: 0, entered: false, done: false, t0: 0, hits: 0, work: { s0 } };
    this.stats.built++;
    g.traffic.work = this.zone.work;
    this.zone.stil = bauStilName(ccAt(s0));
    this.zone.geraet = bauGeraet(ccAt(s0));
    for (const [type, s, data] of plan) g.scenery.request(type, s, data);
    // Blitzer, Brunnen, Elsa und Elefanten kommen erst dahinter
    const S = g.S;
    S.blitzer = Math.max(S.blitzer, s0 + BAU_LEN + 200);
    S.landmark = Math.max(S.landmark, s0 + BAU_LEN + 250 - 1500);
    S.elefant = Math.max(S.elefant, s0 + BAU_LEN + 200);
    // (OMI sagt es höchstens alle zwölf Minuten, studio.js ANSAGE; dazwischen – oder wenn sie nicht rechtzeitig zu Wort
    // kommt – warnt der Rand, und das Schild steht wie immer. Mit der Strecke von dem Augenblick, in dem sie spricht, wie
    // bei der nächsten Ausfahrt: Code-Audit 11 R69-A12, 23.12.2026: „in einem Kilometer“ sagte sie zwischen 1.290 und
    // 757 Metern davor)
    const Z = this.zone;
    const weg = () => (this.zone === Z ? s0 - g.player.s : 0);
    // Auch nach einer Navi-Durchsage müssen noch drei Sekunden zum Einordnen bleiben. Die Stimme kann
    // wie bei der Ausfahrt (ziel.js) bis zu 35 % länger brauchen. Vor und nach dem Gong zählt der aktuelle Weg.
    const kurz = BAUSTELLE_LINES.omiKurz;
    const zeit = (text) => GONG.omi + 1.35 * estimateSpeech(text, VOICES.board.rate) + 3;
    const satz = () => {
      const meter = weg();
      if (meter <= BAUSTELLE.nah) return null;
      const frei = meter / Math.max(1, p.speed ?? 0);
      const lang = fillTemplate(BAUSTELLE_LINES.omi, { d: strecke(meter) });
      if (frei > zeit(lang)) return lang;
      return frei > zeit(kurz) ? kurz : null;
    };
    // Auch bei Vollgas darf der kurze Satz während des Gongs nicht verfallen. Für die zweite Prüfung
    // die Zeit des Gongs und ein langsames Bild zusätzlich freihalten. Beim Verfall übernimmt der Rand.
    const vmax = Math.max(1, p.speed ?? 0, p.vmax ?? 0);
    const stale = Math.min(12, BAUSTELLE.ahead / vmax - zeit(kurz) - GONG.omi - 0.1);
    let laut = false; // sie hat es gesagt
    // Der Chat redet darüber, sobald sie es sagt oder es am Rand steht. (Code-Audit 11 R80-A15, 30.12.2026: Er schrieb
    // immer zweieinhalb Sekunden nach der Planung. Wartete OMI noch auf ihr Wort, stand „Links gesperrt.“ in zwei von zehn
    // mitgelesenen Baustellen fünf bis neun Sekunden vor der Ansage da, noch rund 200 m vor dem ersten Schild)
    const bekannt = () => g.later(2.5, () => g.burst(BAUSTELLE_LINES.chatSign, 2, 2.5));
    const rand = () => {
      if (laut || !g.running || weg() <= 0) return;
      g.ui.toast(`🚧 Baustelle in ${fmtRoad(weg())} · linke Spuren gesperrt`, 'warn', 'baustelle');
      bekannt();
    };
    const gesagt = () => {
      laut = true;
      bekannt();
    };
    if (!g.sayFrisch(satz(), 'worried', { priority: false, vorn: true, stale, wortlaut: satz, onStart: gesagt, onDrop: rand }, BAUSTELLE_LINES.omi)) rand();
  }

  /**
   * Was eine Baustelle ab s0 bei der Szenerie bestellt, in dieser Reihenfolge: [[Art, Stelle, Daten], …] – Warnschild,
   * Tempo 80, je 100 m Baken und Markierung, Ende-Schild. Markierung, Leitgeräte und Warnschild wie im Land der
   * Autobahn (world/baustelle-plan.js), die Tempo-Schilder auch (world/tempo-land.js) – jedes Teil wie das Land, in dem
   * es steht: ccAt(s) (trip.countryAt; ein Ländercode gilt für alle Teile).
   */
  bestellungen(s0, ccAt) {
    const land = typeof ccAt === 'function' ? ccAt : () => ccAt;
    const phase = gelbPhase(s0);
    const tempo = (s, limit, bau = false) => {
      const art = tempoArt(land(s));
      return ['speed', s, { limit: limit === 'ende' ? limit : tempoZahl(limit, art), art, ...(bau ? { bau } : {}) }];
    };
    const out = [['bauSchild', s0 - BAUSTELLE.sign, { schild: bauSchildArt(land(s0 - BAUSTELLE.sign)) }], tempo(s0 - BAUSTELLE.limit, BAUSTELLE.zone)];
    for (let k = 0; k * 100 < BAU_LEN; k++) {
      const s = s0 + k * 100;
      out.push(['baken', s, { k, geraet: bauGeraet(land(s)) }]);
      out.push(['bauLeit', s, { k, phase, stil: bauStilName(land(s)) }]);
    }
    out.push(tempo(s0 + BAU_LEN + 20, 'ende', true));
    return out;
  }

  /**
   * Wohin ein braver Fahrer der Prüfstände lenkt (want: sein Ziel-x sonst): ab 300 m vor der Verengung bis zum Ende
   * mitten auf die linke der beiden Spuren der Gasse, mit ihrer Verschwenkung.
   */
  steer(want, s) {
    const Z = this.zone;
    if (!Z || s < Z.s0 - 300 || s > Z.s0 + BAU_LEN || this.g.offAutobahn) return want;
    // (er schaut voraus wie ein Mensch: dorthin, wo die Gasse in BAUSTELLE.look Sekunden ist)
    return 1.875 + bauShift(s + this.g.player.speed * BAUSTELLE.look - Z.s0);
  }

  /** Tempo der Baustelle für Autopilot und Prüffahrer an der Stelle s des Wagens (Infinity außerhalb). */
  zoneLimit(s) {
    const Z = this.zone;
    if (!Z) return Infinity;
    const u = s - Z.s0;
    // (ab brake Metern vor dem Schild, damit der Fahrer bis dahin sanft herunterkommt)
    return u > -BAUSTELLE.limit - BAUSTELLE.brake && u < BAU_LEN ? BAUSTELLE.zone / 3.6 : Infinity;
  }

  /** Der Wagen hat an der Leitplanke geschrammt (Player.rails): in der Baustelle war es eine Bake. */
  rail(e) {
    const Z = this.zone;
    if (!Z || !Z.entered || Z.done) return false;
    this.touch(e.side, false);
    return true;
  }

  /** Eine Bake berührt: zählen (höchstens alle BAUSTELLE.cool Sekunden), Kratzer, und der Chat sieht es. */
  touch(side, pushed) {
    const g = this.g;
    const Z = this.zone;
    if (!Z.entered || Z.done || g.t - this.touchT < BAUSTELLE.cool) return;
    this.touchT = g.t;
    Z.touches++;
    if (pushed) {
      // (gestreift hat er sie ja: eine Schramme an der Seite, wie an der Leitplanke – an der Seite des Wagens, im
      // Linksverkehr der anderen als in der Simulation: Player.wagenSeite, Audit 9, Befund FP2)
      g.player.damage.scrape(g.player.wagenSeite(side < 0 ? 'left' : 'right'));
      g.audio.scrape();
      g.fx.shake(0.2);
      g.eco.cheer('scrape');
    }
    if (Z.touches === 1 || this.rnd() < 0.5) g.chat(g.chatLine(BAUSTELLE_LINES.touch));
  }

  /** Hinter der letzten Bake: sauber durch, oder wie viele Baken er mitgenommen hat. */
  finish() {
    const g = this.g;
    const Z = this.zone;
    Z.done = true;
    const secs = Math.max(1, g.t - Z.t0);
    const kmh = Math.round(((BAU_LEN / secs) * 3.6));
    Z.kmh = kmh;
    // ein Rempler mit einem Wagen in der Gasse (Game.onCrash) ist auch eine Berührung: keine Feier „ohne Kratzer“, kein
    // Job „Eine Baustelle ohne Berührung“ (fivejobs.js). Code-Audit 11 R46-W1, 20.12.2026: Gezählt wurden nur die Baken –
    // wer in der Gasse auffuhr, bekam die Missbilligung für den Rempler und gleich danach „Baustelle ohne Kratzer!“
    const rempler = g.stats.crashes !== Z.hits;
    if (!Z.touches && !rempler) {
      this.stats.clean++;
      // („ohne Kratzer“ stand hier auch, wenn der Wagen von vorher welche hatte. Der Eigentümer, 24.12.2026)
      g.ui.toast(`🚧 Sauber durch die Baustelle! (${kmh} km/h im Schnitt)`, 'good', 'baustelle');
      g.burst(kmh >= 100 ? BAUSTELLE_LINES.cleanFast : BAUSTELLE_LINES.clean, 3, 2.5);
      g.thrill('baustelle', 'die saubere Baustelle');
      g.onMood('proud', 1);
      g.studio.praise('baustelle', { kmh });
      return;
    }
    this.stats.touched++;
    const n = Z.touches;
    if (!n) {
      // (nur der Rempler: Die Baken hat er nicht gestreift, und über den Rempler hat der Chat schon geschrieben)
      g.ui.toast('🚧 Baustelle geschafft', 'info', 'baustelle');
      return;
    }
    const baken = `${n} ${n === 1 ? 'Bake' : 'Baken'}`;
    g.ui.toast(`🚧 Baustelle geschafft · ${baken} gestreift`, 'info', 'baustelle');
    g.chat(fillTemplate(g.chatLine(BAUSTELLE_LINES.messy), { n, baken }));
  }
}

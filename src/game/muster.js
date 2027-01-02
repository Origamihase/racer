// Neue Verkehrsmuster auf der Autobahn (der Eigentümer, 27.11.2026: „Mehr Verkehrsmuster wären auch schön.“): eine
// Kolonne Wohnmobile in Urlaubsstimmung, ein Drängler, der hinten klebt und links blinkt, bis Mini Adam Platz macht,
// und ein Schwertransport – ein ganzer Brunnen auf dem Tieflader („Brunnen auf Reisen“), den man anhupen kann wie
// einen am Straßenrand. Die Baustelle (baustelle.js) ist das vierte Muster.
//
// Wann eines kommt, würfelt ein eigener Zufall (mulberry32, je Stream neu gesät) nach gefahrenen Metern.
import { MUSTER_LINES } from '../data.js';
import { ELEPHANTS } from '../world/traffic.js';
import { folge } from '../zufall.js';
import { FRIST } from './frist.js';
import { forkBetween } from './baustelle.js';

/**
 * Je Muster: first (Meter bis zum ersten), every (Meter bis zum nächsten), retry (passt es gerade nicht: so viele
 * Meter später wieder). gap: so viele Meter liegen mindestens zwischen zwei Mustern (auch der Baustelle).
 * draengler.kmh: so schnell muss der Wagen auf einer der linken Spuren fahren; platz: Sekunden, in denen Platzmachen
 * als souverän gilt; greet: so nah (Meter) hupt man den reisenden Brunnen an; sicht: so weit voraus erkennt der Chat ihn.
 */
export const MUSTER = {
  kolonne: { first: [4000, 7000], every: [10000, 16000], retry: 500 },
  draengler: { first: [3000, 6000], every: [8000, 13000], retry: 300, kmh: 120, platz: 10 },
  schwer: { first: [9000, 13000], every: [15000, 24000], retry: 600, greet: 140 },
  gap: 1500,
  // ab hier sieht der Chat, was voraus fährt (so weit wie ein Elefantenrennen, traffic.js ELEPHANTS). Code-Audit 11 R81-A31,
  // 31.12.2026: „Urlaubszeit! 🚐🚐🚐“ kam immer vier Sekunden nach dem Einsetzen der Kolonne, 380 bis 470 m voraus, auch
  // wenn Mini Adam sie nie einholte, und „Ein Brunnen auf Reisen!“ einmal vier Sekunden vor OMIs Ansage
  sicht: ELEPHANTS.far,
  // so viele Meter voraus darf der Plan die Autobahn nicht verlassen (sonst sieht man das Muster nie)
  clear: { kolonne: 1500, draengler: 800, schwer: 2200 },
};

export class Verkehrsmuster {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.next = {};
    for (const k of ['kolonne', 'draengler', 'schwer']) this.next[k] = this.between(MUSTER[k].first);
    this.quietUntil = 0; // (Meter) bis hierhin kommt kein neues Muster
    this.drg = null; // { car, t0, close, free }
    this.schwer = null; // { car, greeted, ruf, bekannt }
    this.kolonne = null; // die Wohnmobile, vom hintersten bis zum vordersten
    this.stats = { kolonne: 0, draengler: 0, schwer: 0, platz: 0, gruss: 0 };
  }

  between([a, b]) {
    return a + (b - a) * this.rnd();
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }

  /**
   * Passt gerade ein Muster (kind)? Auf der Autobahn, keine Folge, kein Halt, keine Baustelle, und die Fahrt bleibt
   * noch MUSTER.clear Meter auf ihr (keine Ausfahrt, die der Plan nimmt: sonst fährt man am Muster vorbei ab).
   */
  free(kind) {
    const g = this.g;
    const trip = g.world.trip();
    const s = g.player.s;
    if (g.offAutobahn || trip.section.kind !== 'ab' || g.traffic.passive === true || g.tv || (g.navi && g.navi.stopping) || g.bau.active || s <= this.quietUntil) return false;
    const end = s + (MUSTER.clear[kind] ?? 1500);
    // (Gabelungen, an denen der Plan geradeaus fährt, stören nicht: s0 = end)
    // Der Wagen ist schon gefahren, Trip entscheidet erst nach Game.update über die Ausfahrt. Auch
    // die Gabelung im eben gefahrenen Stück zählt noch (spielspass-test).
    return !forkBetween(trip, end, end, Math.min(trip.s, s));
  }

  update() {
    const g = this.g;
    const p = g.player;
    this.watchDraengler();
    // (endet die Autobahn, fährt er mit hinaus und bleibt vor Mini Adam: traffic.js weg)
    if (this.schwer && (!g.traffic.cars?.includes(this.schwer.car) || (g.offAutobahn && !this.schwer.car.weg))) this.schwer = null;
    if (this.schwer && this.zuSehen(this.schwer.car)) this.bekannt(this.schwer);
    this.ruf();
    const gruppe = this.kolonne;
    if (gruppe && !this.zusammen(gruppe)) this.kolonne = null;
    else if (gruppe && this.zuSehen(gruppe[0])) {
      this.kolonne = null;
      g.later(0.6, () => g.burst(MUSTER_LINES.kolonne, 2, 3, () => this.zusammen(gruppe)));
    }
    for (const k of ['draengler', 'kolonne', 'schwer']) {
      if (p.s < this.next[k]) continue;
      if (!this.free(k) || !this.start(k)) {
        this.next[k] = p.s + MUSTER[k].retry;
        continue;
      }
      this.stats[k]++;
      this.next[k] = p.s + this.between(MUSTER[k].every);
      this.quietUntil = p.s + MUSTER.gap;
      break;
    }
  }

  /** Ein Muster beginnen. Liefert false, wenn es gerade nicht geht (dann versucht es das Spiel später). */
  start(kind) {
    const g = this.g;
    const T = g.traffic;
    const p = g.player;
    if (kind === 'kolonne') {
      const list = T.kolonne?.(p.s);
      if (!Array.isArray(list) || !list.length) return false;
      this.kolonne = list;
      return true;
    }
    if (kind === 'draengler') {
      if (p.kmh < MUSTER.draengler.kmh || this.drg) return false;
      const car = T.draengler?.(p);
      if (!car || typeof car !== 'object') return false;
      this.drg = { car, t0: g.t, close: false, free: false };
      return true;
    }
    if (kind === 'schwer') {
      // Bei langer gemeinsamer Fahrt bleibt der Gruß beim ersten Tieflader.
      if (this.schwer) return false;
      const pair = T.schwertransport?.(p.s);
      if (!Array.isArray(pair)) return false;
      const S = (this.schwer = { car: pair[0], greeted: false, ruf: false, bekannt: false });
      g.say(MUSTER_LINES.omiSchwer, 'think', { priority: false, onStart: () => this.bekannt(S), wortlaut: () => (this.schwer === S && S.car.s > p.s ? MUSTER_LINES.omiSchwer : null) });
      return true;
    }
    return false;
  }

  // Wer zu weit voraus ist, verschwindet einzeln. Nach der Ausfahrt zählt
  // nur noch, wer mit Mini Adam auf der Landstraße weiterfährt (#541).
  zusammen(gruppe) {
    const g = this.g;
    return gruppe.every(c => g.traffic.cars?.includes(c) && (!g.offAutobahn || c.weg));
  }

  /** Fährt der Wagen c so dicht voraus, dass der Chat ihn erkennt? */
  zuSehen(c) {
    const ds = c.s - this.g.player.s;
    return ds > 0 && ds <= MUSTER.sicht;
  }

  /** Der Chat weiß vom reisenden Brunnen: OMI sagt ihn gerade an, oder er ist zu sehen (einmal je Transport). */
  bekannt(S) {
    if (S.bekannt) return;
    S.bekannt = true;
    this.g.later(3, () => this.g.burst(MUSTER_LINES.schwer, 3, 3));
  }

  /** Der Drängler: erst klebt er (der Chat ärgert sich), dann macht Mini Adam Platz (souverän) – oder eben nicht. */
  watchDraengler() {
    const d = this.drg;
    if (!d) return;
    const g = this.g;
    const c = d.car;
    if (!g.traffic.cars?.includes(c) || (g.offAutobahn && !c.weg) || (c.behavior !== 'draengler' && !d.abschied)) {
      this.drg = null;
      return;
    }
    // Beim Wiedereinscheren kann er zum ersten Mal dicht dahinter sein, obwohl er
    // schon freie Fahrt hatte. Dann weder Alarm noch nachträglich einen Punkt geben.
    if (c.close && !d.close && !c.free) {
      d.close = true;
      d.closeT = g.t;
      d.spur = c.lane;
      g.burst(MUSTER_LINES.draengler, 2, 2);
      g.say(MUSTER_LINES.omiDraengler, 'worried', {
        priority: false,
        wortlaut: () => (this.drg === d && !d.free && (c.draengt || c.close) ? MUSTER_LINES.omiDraengler : null),
      });
    }
    if (c.free && !d.free) {
      d.free = true;
      // Am Autobahnende oder vor einer Baustelle kann auch der Drängler selbst ausweichen.
      if (!d.close || d.spur !== c.lane) return;
      // (Platz gemacht ist Platz gemacht, auch spät: Der Job „Dem Drängler Platz machen“ nennt keine Frist. Code-Audit 11
      // R78-A22, 24.12.2026: Nach mehr als zehn Sekunden schrieb der Chat „Na endlich ist der vorbei“, und der Job blieb offen)
      this.stats.platz++;
      if (g.t - d.closeT < MUSTER.draengler.platz) {
        g.chat(g.chatLine(MUSTER_LINES.platz));
        g.eco.cheer('funny');
      } else d.abschied = true;
    }
    // Erst wenn sein Heck an unserer Nase vorbei ist, auch wenn die Rolle inzwischen endete.
    if (d.abschied && c.s - g.player.s > (c.len + g.player.len) / 2) {
      d.abschied = false;
      g.chat(g.chatLine(MUSTER_LINES.endlich));
    }
  }

  /**
   * Wartet der reisende Brunnen auf seinen Gruß – ungegrüßt und noch nicht überholt (nah: gerade in Grußweite, die
   * Hupe gälte ihm)? Wie ein Brunnen am Rand geht er einem Wettangebot vor (wetten.js quiet, horn).
   */
  grussOffen(nah = false) {
    const S = this.schwer;
    if (!S || S.greeted) return false;
    const ds = S.car.s - this.g.player.s;
    return ds >= -30 && (!nah || ds <= MUSTER.schwer.greet);
  }

  /**
   * Der Chat ruft nach der Hupe, sobald sie den reisenden Brunnen erreicht (einmal je Transport). Code-Audit 11 R77-A2,
   * 24.12.2026: „Hupen! Der Brunnen will gegrüßt werden 📯“ stand sechs Sekunden nach OMIs Ansage im Chat. Da fuhr er
   * noch gut 500 m voraus, die Hupe galt niemandem, und als sie zählte, eineinhalb Minuten später, rief keiner mehr.
   */
  ruf() {
    if (!this.schwer || this.schwer.ruf || !this.grussOffen(true)) return;
    this.schwer.ruf = true;
    this.g.chat(this.g.chatLine(MUSTER_LINES.schwerNah));
  }

  /** Die Hupe: Ist der reisende Brunnen nah, ist es ein Gruß wie an einen am Rand (einmal je Transport). */
  horn() {
    if (!this.grussOffen(true)) return false;
    const S = this.schwer;
    const g = this.g;
    S.greeted = true;
    this.stats.gruss++;
    g.ui.toast('⛲ Gruß an den reisenden Brunnen!', 'good', 'schwer', null, FRIST.antwort);
    g.burst(MUSTER_LINES.gruss, 2, 2);
    g.thrill('greet', 'den reisenden Brunnen');
    return true;
  }

  /** Vorbei am Schwertransport (Traffic-Ereignis passSchwer). */
  passed() {
    this.g.later(1.5, () => this.g.chat(this.g.chatLine(MUSTER_LINES.tschuess)));
  }
}

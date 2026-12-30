// Spontan-Wetten (der Eigentümer, 27.11.2026: „Der dritte Punkt gefällt mir. Das können wir so machen :D“). Ab und zu
// bietet jemand im Chat eine kleine Wette an, die zur Lage passt: zweimal haarscharf in einer Minute, ein paar
// Minuten ohne Kratzer, ein Tempo in kurzer Zeit, das Navi-Ziel vor einer Uhrzeit. Das Angebot steht oben am Rand;
// wer annehmen will, hupt. Gewinnt Mini Adam, zahlt der Wettende seinen Einsatz als Spende (Zeile „Wetten“ der
// Abrechnung). Verliert er, lacht der Chat – eigenes Geld steht nie auf dem Spiel. Die „5 Cent, wenn du …“-Angebote
// (gags.js) bleiben, was sie sind: ein Meme ohne Geld.
//
// Eigener Zufall (mulberry32, je Stream neu gesät) und Namen aus einer festen Folge: Solange niemand annimmt, verläuft
// der Stream genauso wie ohne Wetten.
import { WETTEN_LINES, viewerNameAt, fillTemplate } from '../data.js';
import { mulberry32, fmtClock, fmtEuro, fmtSpan } from '../util.js';
import { folge } from '../zufall.js';
import { FRIST } from './frist.js';
import { scratchMarks } from './parts/ziel.js';

/**
 * first: so viele Sekunden nach dem Start kommt frühestens das erste Angebot, gap: so lange nach dem Ende einer Wette
 * (oder einem verfallenen Angebot) das nächste, offer: so lange steht ein Angebot, stamm: so oft wettet ein Stammgast,
 * retry: so lange wartet ein Angebot, zu dem gerade keine Wette passt, early: so viel früher darf die Wette auf das
 * feste Navi-Ziel kommen (einmal je Ziel, Wetten.aufsZiel).
 */
export const WETTE = { first: [80, 140], gap: [150, 260], offer: 12, stamm: 0.35, retry: 15, early: 120 };

/**
 * Hat der Wagen noch so viele Meter freie Autobahn vor sich? Keine Baustelle (einspurig hinter allen anderen her), und der
 * Weg des Navis fährt vorher nicht ab, auch nicht an einem Kreuz; ohne Ziel zählt nur das Ende der Autobahn, auch hinter
 * der nächsten Ausfahrt. (Code-Audit 11 R66-A13, 23.12.2026: Jedes fünfte Angebot „2× haarscharf in 60 Sekunden“ und „In
 * 40 Sekunden auf 200 km/h“ kam in den letzten 30 Sekunden vor der Ausfahrt. Danach gibt es niemanden zu überholen und
 * ein Tempolimit: nicht zu gewinnen. R67-C1, gefunden von Codex: Ohne Ziel sah die Wette nur bis zur ersten Ausfahrt)
 */
function freieAutobahn(g, meter) {
  const tr = g.world.trip();
  if (tr.section.kind !== 'ab' || g.bau.active) return false;
  const G = tr.guidance();
  if (G.type === 'follow') return true;
  return (G.type === 'none' ? tr.geradeaus(meter) : G.dist) >= meter;
}

/**
 * Die Wetten. ok(g): passt sie gerade, auch zum Weg, der noch kommt; secs: ihre Frist, wo sie fest ist (oder zur Wahl
 * steht); make(g, rnd): Ziel, Frist (Sekunden, Infinity: keine; mit uhr in Sekunden der Uhr des Spiels, Wetten.now),
 * Einsatz und die Zahlen für den Text; ab(g): die Zählerstände, ab denen sie gilt, genommen beim Annehmen (30.12.2026:
 * Sie stammten vom Angebot, bis zu zwölf Sekunden davor. Wer dazwischen die Leitplanke streifte, verlor „ohne Kratzer und
 * Rempler“ im Bild nach dem Hupen, und zwei knappe Manöver vor der Hupe gewannen „2× haarscharf“ sofort); done/lost(g, w): gewonnen, verloren (sonst läuft sie weiter, bis die Frist um
 * ist); halt(g): ruht gerade (wie in einer Folge: Die Frist steht); show(g, w): Stand für die Zeile in der Jobliste
 * (0..1).
 */
export const WETTEN = {
  haarscharf: {
    ok: (g) => g.player.kmh > 90 && freieAutobahn(g, (g.player.kmh / 3.6) * (WETTE.offer + WETTEN.haarscharf.secs)),
    secs: 60,
    make: (g, rnd) => ({ k: 2, secs: WETTEN.haarscharf.secs, stake: 5 + 5 * Math.floor(rnd() * 2) }),
    ab: (g) => ({ base: g.stats.nearMisses }),
    count: (g, w) => g.stats.nearMisses - w.base,
    done: (g, w) => WETTEN.haarscharf.count(g, w) >= w.k,
    show: (g, w) => WETTEN.haarscharf.count(g, w) / w.k,
  },
  sauber: {
    // (in Minuten, nicht Kilometern: Die Reisekilometer der Karte laufen je nach Straße verschieden schnell)
    ok: (g) => g.player.kmh > 60,
    make: (g, rnd) => {
      const min = 1 + Math.floor(rnd() * 3);
      return { min, dauer: min === 1 ? 'Eine Minute' : `${min} Minuten`, secs: min * 60, stake: 5 * min };
    },
    ab: (g) => ({ hits: g.stats.crashes, marks: scratchMarks(g.player.damage) }),
    done: (g, w) => g.t - w.t0 >= w.secs,
    lost: (g, w) => g.stats.crashes !== w.hits || scratchMarks(g.player.damage) !== w.marks,
    // (im Stand ruht sie. Code-Audit 11 R69-A7, 23.12.2026: „3 Minuten ohne Kratzer und Rempler“ gewann auch, wer nach dem
    // Hupen anhielt und wartete)
    halt: (g) => g.player.kmh < 3,
    show: (g, w) => (g.t - w.t0) / w.secs,
  },
  tempo: {
    // nur ohne Tempolimit, und nur wenn bis zur Marke noch Luft ist und die Autobahn dafür reicht
    ok: (g) => {
      const mark = WETTEN.tempo.mark(g);
      const kmh = g.player.kmh;
      return g.player.limits.vmax === Infinity && mark - kmh > 35 && freieAutobahn(g, (kmh * WETTE.offer + mark * WETTEN.tempo.secs[1]) / 3.6);
    },
    mark: (g) => Math.min(220, Math.floor((g.player.vmax * 3.6 - 8) / 10) * 10),
    secs: [30, 40],
    make: (g, rnd) => ({ kmh: WETTEN.tempo.mark(g), secs: WETTEN.tempo.secs[Math.floor(rnd() * 2)], stake: 5 }),
    done: (g, w) => g.player.kmh >= w.kmh - 0.5,
    show: (g, w) => g.player.kmh / w.kmh,
  },
  ziel: {
    // erst, wenn das Ziel feststeht (Zuschlag 5 km davor, ziel.js zuschlag): Vorher könnte ein Gebot es noch ändern
    ok: (g) => {
      const n = g.navi;
      if (!n.target || n.stopping || g.auction.phase !== 'fest') return false;
      const s = n.driveSecs();
      return s > 75 && s < 600;
    },
    make: (g, rnd) => {
      // in halben Minuten, etwas Luft über der Fahrzeit des Navis – in der Uhr des Spiels, in der das Navi die Ankunft
      // nennt (uhr; Audit 9, Befund ZA4, 16.12.2026: Die Frist kam aus der Fahrzeit in echten Sekunden, die Uhr läuft
      // bis zum Ziel 1,4- bis 2,1-mal so schnell – „Hanau in unter 2 Minuten“, während das Navi um 18:01 „Ankunft
      // 18:04“ zeigte, und gewonnen um 18:04). Der Einsatz bleibt, wie er war: nach der Fahrzeit in echten Sekunden.
      const luft = 1.08 + 0.08 * rnd();
      // (ab zwei Stunden in Stunden und ganzen Minuten: „Fort Worth in unter 515½ Minuten“ hieß es auf dem Weg durch die
      // USA. Code-Audit 11 R70-A10, 23.12.2026)
      let halbe = Math.ceil((g.navi.clockSecs() * luft) / 30);
      const stunden = halbe >= 240;
      if (stunden) halbe += halbe % 2;
      const echt = Math.ceil((g.navi.driveSecs() * luft) / 30);
      const min = Math.floor(halbe / 2);
      const dauer = stunden ? fmtSpan(halbe * 30) : (halbe % 2 ? (min ? `${min}½` : '½') : `${min}`) + (halbe === 2 ? ' Minute' : ' Minuten');
      // (zw: Das Ziel ist der Brunnen eines Zwischenstopps, ziel.js zwischenWahl – dort zählt das Navi keine Ankunft)
      const z = g.zwischen && g.navi.target === g.zwischen.t ? g.zwischen : null;
      return { ort: g.navi.target.name, dauer, secs: halbe * 30, uhr: true, stake: Math.min(20, 5 + 5 * Math.floor(echt / 4)), reached: g.stats.naviReached, zw: z };
    },
    // gewonnen, wenn er neben dem Brunnen steht: Dann zählt das Navi die Ankunft (naviReached). Rollt er vorbei
    // (navi.miss), ist das Ziel verpasst und die Wette verloren. Zwischen Zielpunkt und Halt ruht ihre Frist (halt): Den
    // Ort hat er rechtzeitig erreicht, entschieden wird am Brunnen (Audit 8, Befund SZ1, 16.12.2026: Gewonnen war sie
    // schon am Zielpunkt, sobald das Navi zum Halt übergab – so geschrieben, als die Welt den Wagen am Brunnen noch
    // selbst anhielt; seit Code-Audit 7 hält der Spieler selbst, und wer vorbeirollte, gewann die Wette trotzdem)
    // Am Brunnen eines Zwischenstopps (zw) entscheidet dasselbe: Steht er dort, beginnt die Folge (folge, gewonnen);
    // rollt er vorbei, geht es weiter zum Ziel der Runde (vorbei, verloren). Code-Audit 11 R23-D1, 19.12.2026: Dort zählt
    // das Navi keine Ankunft, und danach steht wieder das Ziel der Runde im Navi – die Wette „platzte“ immer, auch wer
    // rechtzeitig am Brunnen stand
    done: (g, w) => g.stats.naviReached > w.reached || !!(w.zw && w.zw.folge),
    lost: (g, w) => g.navi.missed || !!(w.zw && w.zw.vorbei),
    halt: (g) => !!g.navi.stopping,
    // (das Ziel ändert sich nach dem Zuschlag nicht mehr – sollte es doch, platzt die Wette, und niemand zahlt; nach dem
    // Zwischenstopp steht das Ziel der Runde wieder im Navi, entschieden ist die Wette dann schon. Eine Wette aufs Ziel
    // der Runde platzt nicht, wenn ein Zwischenstopp davor gewählt ist – Entscheidung des Eigentümers 19.12.2026, G5:
    // Ihre Frist wächst um den Umweg, Wetten.zwischenstopp; Code-Audit 11 R25-G5-Antwort-2, R27-G-Antwort-h)
    void: (g, w) => !(w.zw && (w.zw.folge || w.zw.vorbei)) && !!g.navi.target && g.navi.target.name !== w.ort && !(g.zwischen && g.zwischen.haupt.name === w.ort),
    show: (g, w) => (g.clock * 60 - w.t0) / w.secs,
  },
};

export class Wetten {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.rnd = mulberry32(1);
    this.reset(1);
  }

  /** Neuer Stream: keine Wette, das erste Angebot nach WETTE.first Sekunden. */
  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.offer = null; // { kind, name, text, stake, until, note }
    this.zuletzt = null; // die Art des letzten Angebots
    this.ziele = new Set(); // die Navi-Ziele, auf die schon jemand gewettet hat (aufsZiel)
    this.bet = null; // die laufende Wette
    // (die zuletzt gezeigte Zeile: Sonst stand nach einem Neustart die Wette des alten Streams noch da – stream-leck-test)
    this.shown = null;
    this.n = Math.floor(this.rnd() * 1000);
    this.next = this.between(WETTE.first[0], WETTE.first[1]);
    this.stats = { offered: 0, taken: 0, won: 0, lost: 0, void: 0 };
  }

  /**
   * Das Navi-Ziel samt der Runde, zu der es gehört: Auf jedes wird nur einmal gewettet. (Code-Audit 11 R70-A2,
   * 23.12.2026: early galt nach jedem Angebot wieder, und seit dem Ziel-Takt steht das Ziel oft minutenlang fest – auf
   * Friedrichshafen wetteten sieben Zuschauer nacheinander, „in unter 88½“, „82½“, „80“, … „18½ Minuten“. Regel des
   * Eigentümers, 19.12.2026: „so oft soll keine Ansage wiederholt werden“)
   */
  aufsZiel() {
    const g = this.g;
    return g.navi.target ? g.stats.naviReached + ' ' + g.navi.target.name : '';
  }

  /** Passt gerade ein Angebot (nichts anderes läuft, das die Hupe oder die Aufmerksamkeit braucht)? */
  quiet() {
    const g = this.g;
    // (läuft der Lava-Countdown, gehört ihm die Zeile am Rand: lava.js; der reisende Brunnen, der noch gegrüßt werden
    // will, braucht die Hupe wie einer am Rand: muster.js grussOffen, R46-W3 – ebenso der Übertragungswagen am Rand,
    // memes.js wagenOffen, R47-D1, und ein Ladenschild mit Deppenapostroph, das der Chat gerufen hat: gags.js hupeOffen)
    return !g.tv && !g.muster?.grussOffen?.() && !g.memes?.wagenOffen?.() && !g.gags?.hupeOffen?.() && !g.charging && !g.automat && !(g.funkloch > 0) && !g.stuck && !g.navi.stopping && !(g.landmark && !g.landmark.greeted) && g.player.kmh > 40 && !(g.lava && (g.lava.on || g.lava.waiting));
  }

  /**
   * Die Zeit, in der die Wette w zählt (Sekunden): mit uhr die Uhr des Spiels, in der das Navi die Ankunft nennt
   * (Game.clock), sonst die Spielsekunden.
   */
  now(w) {
    return w && w.uhr ? this.g.clock * 60 : this.g.t;
  }

  update(dt) {
    const g = this.g;
    // (am Kaugummiautomaten gehört die Hupe ihm, kaugummi.js horn: Ein Angebot, das noch steht, verfällt still, sobald Mini
    // Adam aussteigt. Code-Audit 11 R78-A23, 24.12.2026: „Annehmen: Hupen“ stand weiter da, und die Hupe tat nichts)
    if (this.offer && g.kaugummi?.run) this.expire(true);
    if (this.offer && g.t > this.offer.until) this.expire();
    // (während einer Folge BrunnenTV oder beim Laden ruht die laufende Wette: Die Uhr steht, nichts zählt – die Wette
    // aufs Navi-Ziel auch zwischen Zielpunkt und Halt am Brunnen, WETTEN.ziel halt. Eine Wette in der Uhr des Spiels
    // ruht um so viel, wie die Uhr seit dem letzten Bild weiterlief.)
    const b = this.bet;
    const step = b && b.uhr ? this.now(b) - b.seen : dt;
    if (b && b.uhr) b.seen = this.now(b);
    if (b && (g.tv || g.charging || g.automat || WETTEN[b.kind].halt?.(g))) {
      b.t0 += step;
      b.end += step;
      // (die Ankunft am Brunnen entscheidet die Wette aufs Navi-Ziel und beginnt im selben Augenblick die Folge:
      // gewonnen ist sie dann gleich, nicht erst nach der Folge)
      if (b.kind === 'ziel' && WETTEN.ziel.done(g, b)) this.finish('won');
    } else if (b) this.watch();
    if (this.offer || this.bet) return;
    // steht das Navi-Ziel fest, darf die Wette darauf etwas früher kommen (das Fenster dafür ist kurz)
    const passt = (k) => (k !== 'ziel' || !this.ziele.has(this.aufsZiel())) && WETTEN[k].ok(g);
    const ziel = g.t >= this.next - WETTE.early && this.quiet() && passt('ziel');
    if (!ziel && g.t < this.next) return;
    if (!this.quiet()) {
      this.next = g.t + 2;
      return;
    }
    const kinds = ziel ? ['ziel'] : Object.keys(WETTEN).filter(passt);
    if (!kinds.length) {
      this.next = g.t + WETTE.retry;
      return;
    }
    // (passt noch eine andere, kommt nicht dieselbe Art wie zuletzt: Ohne Kratzer fahren kann er fast überall)
    const andere = kinds.filter((k) => k !== this.zuletzt);
    const kind = this.pick(andere.length ? andere : kinds);
    this.zuletzt = kind;
    if (kind === 'ziel') this.ziele.add(this.aufsZiel());
    const w = WETTEN[kind].make(g, this.rnd);
    // (ein Stammgast wettet erst, wenn er gegrüßt hat, stamm.js donor)
    const here = g.stamm.here;
    const gast = here.length && this.rnd() < WETTE.stamm ? this.pick(here).name : null;
    const name = gast && g.stamm.gegruesst.has(gast) ? gast : viewerNameAt(this.n++);
    const text = fillTemplate(WETTEN_LINES.text[kind], w);
    this.offer = { kind, w, name, text, until: g.t + WETTE.offer };
    this.stats.offered++;
    const key = g.hornKey();
    // (der Hinweis steht, solange das Angebot gilt)
    g.ui.toast(`🎲 ${name} wettet ${fmtEuro(w.stake)}: ${text}. Annehmen: Hupen (${key})`, 'info', 'wette', null, FRIST.angebot(WETTE.offer));
    g.chat(fillTemplate(this.pick(WETTEN_LINES.angebot), { text, betrag: fmtEuro(w.stake) }), name, g.stamm.badge(name));
  }

  /** Die Hupe: Steht ein Angebot, gilt die Wette. Gibt true zurück, wenn sie damit angenommen ist. */
  horn() {
    const g = this.g;
    const o = this.offer;
    // (ein Brunnen oder Elsa, die gerade gegrüßt werden wollen, gehen vor: Die Hupe gilt ihnen – auch der Brunnen auf dem
    // Tieflader in Grußweite, muster.js grussOffen. Code-Audit 11 R46-W3, 20.12.2026: Stand ein Angebot, nahm die Hupe
    // die Wette an, und der reisende Brunnen blieb ungegrüßt – auch der Five-Jobs-Job „Den Brunnen auf Reisen anhupen“)
    // (… und der Übertragungswagen in Hupweite, memes.js wagenOffen. Code-Audit 11 R47-D1, 20.12.2026: Die Hupe nahm die
    // Wette an, Mini Adam kam nicht ins Fernsehen, und beim Vorbeifahren schrieb der Chat „Nicht gehupt? Kein Fernsehen“)
    // (… und das Ladenschild mit Deppenapostroph, das der Chat eben gerufen hat, gags.js hupeOffen)
    if (!o || this.bet || (g.landmark && g.landmark.seen && !g.landmark.greeted) || g.muster?.grussOffen?.(true) || g.memes?.wagenOffen?.(true) || g.gags?.hupeOffen?.()) return false;
    this.offer = null;
    const t0 = this.now(o.w);
    this.bet = { ...o, ...o.w, ...WETTEN[o.kind].ab?.(g), t0, end: t0 + o.w.secs, seen: t0 };
    this.stats.taken++;
    g.ui.dropKey('wette');
    g.ui.toast(`🤝 Wette gilt: ${o.text}`, 'good', 'wette', null, FRIST.antwort);
    g.chat(this.pick(WETTEN_LINES.top), o.name, g.stamm.badge(o.name));
    g.audio.chime();
    g.ui.wette(this.row());
    return true;
  }

  /**
   * Ein Zwischenstopp ist gewählt (ziel.js zwischenWahl): Eine Wette aufs Ziel der Runde (haupt), angenommen vor der
   * Wahl, läuft weiter, ihre Frist wächst um den Umweg (umweg, Fahrsekunden des Navis) – in ihrer Zeit: in der Uhr des
   * Spiels (w.uhr) im Maß uhr (Sekunden der Uhr je Fahrsekunde auf dem Weg). Entscheidung des Eigentümers 19.12.2026
   * (G5): „Die Wette platzt nicht“ (bis dahin platzte sie mit „neues Navi-Ziel“; Code-Audit 11 R23-Durchsicht, Frage 2;
   * R25-G5-Antwort-2). Den Halt am Brunnen bekommt sie nicht dazu: Solange der Wagen dort hält und die Folge läuft,
   * steht ihre Uhr ohnehin (update: WETTEN.ziel.halt, g.tv). Entscheidung des Eigentümers 19.12.2026 (auf Code-Audit 11
   * R26, Frage 1; R27-G-Antwort-h) – bis dahin wuchs die Frist auch um ZWISCHEN.halt, der Halt zählte doppelt.
   * Ein Angebot darauf, das noch steht (nicht angenommen), verfällt mit der Wahl (expire, wie ein Angebot, das niemand
   * annimmt); danach bietet der Chat wie sonst ein neues an, mit der Dauer von dann. Entscheidung des Eigentümers
   * 19.12.2026 (auf Code-Audit 11 R25, Frage 2; R27-G-Antwort-b): Die Verlängerung gilt nur angenommenen Wetten – bis
   * dahin wuchs auch die Frist des Angebots, sein Text nannte weiter die alte Dauer („in 5 Minuten“).
   */
  zwischenstopp(haupt, umweg, uhr) {
    const b = this.bet;
    const o = this.offer;
    if (b && b.kind === 'ziel' && !b.zw && b.ort === haupt.name) {
      const d = umweg * (b.uhr ? uhr : 1);
      b.secs += d;
      b.end += d;
      this.g.ui.wette(this.row());
    }
    // (still: Den Zwischenstopp hat der Chat selbst gewählt – niemand ruft „Feigling!“ hinterher. Entscheidung des
    // Eigentümers 19.12.2026, Code-Audit 11 R29-G-Antwort-m)
    if (o && o.kind === 'ziel' && !o.w.zw && o.w.ort === haupt.name) this.expire(true);
  }

  /**
   * Das Angebot verfällt ungenutzt: Der Chat nimmt es gelassen (WETTEN_LINES.feige, jedes zweite Mal). still: ohne
   * Zeile im Chat (der Zwischenstopp, zwischenstopp oben); gewürfelt wird trotzdem, die Folge des Zufalls bleibt gleich.
   */
  expire(still = false) {
    const o = this.offer;
    this.offer = null;
    this.g.ui.dropKey('wette');
    if (this.rnd() < 0.5 && !still) this.g.chat(this.pick(WETTEN_LINES.feige), o.name, this.g.stamm.badge(o.name));
    this.next = this.g.t + this.between(WETTE.gap[0], WETTE.gap[1]);
  }

  /** Die laufende Wette: gewonnen, verloren, geplatzt, oder ihr Stand in der Jobliste. */
  watch() {
    const g = this.g;
    const b = this.bet;
    const W = WETTEN[b.kind];
    if (W.void && W.void(g, b)) return this.finish('void');
    if (W.done(g, b)) return this.finish('won');
    if ((W.lost && W.lost(g, b)) || this.now(b) > b.end) return this.finish('lost');
    // verglichen wird mit der zuletzt gezeigten Zeile; row() merkt sich die neue in shown, also nur, wenn sie gezeigt
    // wird (Audit 8, Befund S6, 16.12.2026: Verglichen wurde die neue Zeile mit sich selbst – die Jobliste zeigte Stand
    // und Restzeit vom Annehmen der Wette bis zu ihrem Ende unverändert)
    const prev = this.shown;
    const row = this.row();
    if (!prev || Math.abs(row.progress - prev.progress) > 0.02 || row.left !== prev.left) g.ui.wette(row);
    else this.shown = prev;
  }

  /**
   * Die Zeile der Wette unter den Jobs: Text, Stand, Restzeit (ganze Sekunden, null ohne Frist). Eine Wette in der Uhr des
   * Spiels nennt ihre Frist als Uhrzeit wie das Navi die Ankunft (bis). (Code-Audit 11 R78-A27, 24.12.2026: Hinter
   * „Reutte in unter 102½ Minuten“ stand „6150 s“, und die Zahl fiel rund zehnmal so schnell wie echte Sekunden)
   */
  row() {
    const g = this.g;
    const b = this.bet;
    if (!b) return (this.shown = null);
    const progress = Math.max(0, Math.min(1, WETTEN[b.kind].show(g, b)));
    const left = Number.isFinite(b.end) ? Math.max(0, Math.ceil(b.end - this.now(b))) : null;
    return (this.shown = { text: `🎲 ${b.text} (${fmtEuro(b.stake)} von ${b.name})`, progress, left, bis: b.uhr ? `bis ${fmtClock(b.end / 60)}` : null });
  }

  finish(how) {
    const g = this.g;
    const b = this.bet;
    this.bet = null;
    this.next = g.t + this.between(WETTE.gap[0], WETTE.gap[1]);
    g.ui.wette(this.row());
    this.stats[how]++;
    const badge = g.stamm.badge(b.name);
    if (how === 'void') {
      g.ui.toast(`🎲 Wette geplatzt: neues Navi-Ziel`, 'info', 'wette');
      g.chat(this.pick(WETTEN_LINES.geplatzt), b.name, badge);
      return;
    }
    if (how === 'won') {
      g.ui.toast(`🎲 Wette gewonnen! ${b.name} zahlt ${fmtEuro(b.stake)}`, 'good', 'wette');
      g.chat(this.pick(WETTEN_LINES.verloren), b.name, badge);
      g.eco.cheer('wetteGewonnen');
      g.onMood('proud', 1);
      g.laterGeld(1.2, b.stake, () => g.donate(b.name, b.stake, '', { label: 'Wetten', line: fillTemplate(this.pick(WETTEN_LINES.zahlt), { name: b.name, betrag: fmtEuro(b.stake), text: b.text }) }));
      g.studio.praise('wette', { name: b.name });
      return;
    }
    g.ui.toast(`🎲 Wette verloren: ${b.text}`, 'info', 'wette');
    g.chat(this.pick(WETTEN_LINES.gewonnen), b.name, badge);
    g.later(1.5, () => g.chat(this.pick(WETTEN_LINES.trost)));
    g.eco.cheer('wetteVerloren');
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }

  between(a, b) {
    return a + (b - a) * this.rnd();
  }
}

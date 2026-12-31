// Die Jagd nach dem Deppenapostroph (data-apostroph.js): Kommt der Wagen in einem Ort auf ein Ladenschild zu, auf dem ein
// Apostroph falsch sitzt, ruft jemand im Chat, wo es hängt und was darauf steht, und andere nehmen es auseinander. Wer
// neben so einem Schild hupt, hat es gefunden, auch wenn es noch keiner gerufen hat: Der Chat jubelt, jemand spendet, und
// unten rechts erscheint ein Beweisfoto davon (main/beweisfoto.js), denn im Vorbeifahren liest man es kaum.
// Welches Schild wo hängt, sagt der gebaute Ort (world.town, group.schilder: world/kit/schilder.js schildwahl).
//
// Eigener Zufall (je Stream neu gesät) wie bei den übrigen Gags (gags.js): Er zieht nie aus Math.random, der Stream
// verläuft sonst genauso wie ohne ihn.
import { viewerNameAt, fillTemplate } from '../data.js';
import { LAEDEN } from '../data-aufschriften.js';
import { APOSTROPH, FEHLER, SCHILDER } from '../data-apostroph.js';
import { places } from '../map/graph.js';
import { fmtCent } from '../util.js';
import { folge } from '../zufall.js';
import { FRIST } from './frist.js';

/** Die Schilder mit falschem Apostroph (Namen in LAEDEN): so viele gibt es in einem Stream zu finden. */
export const DEPPEN = Object.keys(SCHILDER).filter((n) => SCHILDER[n].fund === 'Deppenapostroph');

/**
 * rechts, links: So weit voraus (m) hängt ein Schild, wenn der Ruf im Chat steht: [bis 50 km/h, darüber mehr; näher als
 * hier kommt keiner]. Vom Fahrersitz gemessen (22.12.2026): Rechts liest man den Namen ab etwa 13 m, davor verdeckt ihn
 * der Innenspiegel; links ab etwa 28 m, bei 20 m verdeckt ihn die A-Säule.
 * lesen: Wer schneller fährt, bekommt den Ruf früher: so viele Sekunden vor dem Schild, oder gar nicht mehr [so gewollt,
 * mindestens] · nach: So viele Sekunden braucht einer zum Schreiben; um diesen Weg fängt er früher an · quer: nur Läden,
 * die so weit (x, m) von der Fahrspur bis an den Gehweg reichen [links, rechts], keine hinten am Platz
 * erst: der erste Ruf frühestens so viele Sekunden nach Streambeginn, pause: so viele liegen zwischen zweien (je Ort
 * höchstens einer, jedes Schild einmal je Stream), fundort: … wenn Adam genau dieses in diesem Ort gefunden hat
 * echo: so oft stimmt ein anderer ein, wann · dazu: Sekunden bis zum Gespräch, takt: von Zeile zu Zeile
 * frage: Sekunden Fahrt bis zum ersten Ruf, in denen jemand bittet zu suchen · tipp: so viele Sekunden nach der Bitte
 * (oder dem ersten Ruf) steht am Rand, was Hupen bringt, rest: so viele Sekunden ist es dann noch hin zum Schild
 * ab: so weit (m) vor dem Ort geht es los · hupe: Ein Schild zählt, sobald es gerufen ist oder höchstens rechts/links Meter
 * voraus hängt, bis [m, dazu s] dahinter; ruhe: so viele Sekunden nach einem Fund gilt Hupen noch ihm
 * lohn: so viel Euro spendet jemand, comic: für eins in Comic Sans.
 */
export const JAGD = {
  rechts: [42, 20], links: [52, 30], lesen: [2.6, 2], nach: [0.2, 0.8], quer: [-4, 20], erst: 40, pause: 420, fundort: 120,
  echo: 0.5, wann: [0.5, 0.9], dazu: [1.4, 2], takt: [1.7, 2.4], frage: [6, 25], tipp: 1.4, rest: 0.8, ab: 240,
  hupe: { rechts: 30, links: 40, dahinter: [6, 1.2], ruhe: 1 }, lohn: [2, 6], comic: 10,
};

export class Schilderjagd {
  /** g: das Spiel (Game): Welt, Wagen, Spielzeit, später, Chat, Hinweise und Spenden. */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  /** Neuer Stream: Alle Schilder sind wieder zu finden. */
  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.fahrt = null; // die Durchfahrt gerade: { sec, alle: ihre Schilder (stellen), gerufen: über welches sie hier reden }
    this.frei = JAGD.erst; // ab dann darf wieder jemand rufen (Spielzeit)
    this.dran = new Set(); // Schilder, zu denen der Chat schon etwas gesagt hat (Namen)
    this.funde = new Set(); // … und die Mini Adam gefunden hat
    this.fundT = -Infinity; // der letzte Fund (Spielzeit)
    this.redet = 0; // bis dahin reden sie noch über ein Schild (Spielzeit)
    this.gefragt = false; // hat schon jemand gebeten zu suchen (oder gleich gerufen)?
    this.tippAb = Infinity; // ab dann (Spielzeit) der Hinweis am Rand
    this.gesagt = new Set(); // jede Zeile, die nicht zu einem Schild gehört, erst wieder, wenn alle dran waren
  }

  /** Gefundene Deppenapostrophe für die Abrechnung: { n, alle }. */
  report() {
    return { n: DEPPEN.filter((n) => this.funde.has(n)).length, alle: DEPPEN.length };
  }

  // --- Der Ort und seine Schilder -------------------------------------------------------------------------------------
  /** Der Abschnitt des Orts, wenn der Wagen darin oder kurz davor fährt, sonst null. */
  abschnitt() {
    const trip = this.g.world.trip?.();
    const s = this.g.player.s;
    return trip?.cur?.sections?.find((q) => q.kind === 'stadt' && s > q.s0 - JAGD.ab && s < q.s1) ?? null;
  }

  /**
   * Die Schilder dieses Orts, zu denen der Chat etwas weiß, der Reihe nach: [{ name, u: Mitte des Ladens (m ab
   * Ortsbeginn), rechts, vorn: direkt am Gehweg, wort, fund, comic, wert: was in diesem Ort wirklich zu finden war, vor den
   * übrigen Apostrophen, und die vor allem anderen, schild: was das Beweisfoto braucht }]; null, solange nicht alle hängen
   * (city.js: Die Fernfassungen verteilen sie).
   */
  stellen(sec) {
    const group = this.g.world.town?.(sec)?.group;
    if (!group?.schilder || group.pendingFar) return null;
    const out = [];
    for (const { it, feld, lage } of group.schilder) {
      const l = feld.startsWith('laden:') ? LAEDEN[+feld.slice(6)] : null;
      const S = l && SCHILDER[l.n];
      // (die hinteren Reihen sieht man nur zwischen den Häusern hindurch)
      if (!S || it.tiefe) continue;
      const wert = S.fund && l.ort === places[sec.place]?.key ? 3 : DEPPEN.includes(l.n) ? 2 : 1;
      const schild = S.fund ? { group, it, feld, lage, name: l.n, zeichen: l.n.search(FEHLER[S.fund]) } : null;
      out.push({ name: l.n, u: -it.z, rechts: it.x > 0, vorn: it.x > JAGD.quer[0] && it.x < JAGD.quer[1], wort: S.wort ?? l.n, fund: S.fund, comic: l.schrift === 'comic', wert, schild });
    }
    return out.sort((a, b) => a.u - b.u);
  }

  /** So weit (m) ist ein Schild noch voraus; negativ: vorbei. */
  bis(st) {
    return this.fahrt.sec.s0 + st.u - this.g.player.s;
  }

  /**
   * So weit (m) davor fängt jemand an zu schreiben, damit sein Ruf rechtzeitig dasteht; spaet: So weit muss es dafür
   * wenigstens noch sein.
   */
  frueh(st, spaet = false) {
    const v = Math.max(0, this.g.player.speed);
    const k = spaet ? 1 : 0;
    return Math.max(JAGD[st.rechts ? 'rechts' : 'links'][k], v * JAGD.lesen[k]) + v * JAGD.nach[1];
  }

  /** Das Schild, das der Chat in diesem Ort als Nächstes ruft (noch nicht zu nah, das wertvollste zuerst), oder null. */
  naechstes() {
    let best = null;
    for (const st of this.fahrt.alle) {
      if (!st.vorn || this.dran.has(st.name) || this.bis(st) < this.frueh(st, true)) continue;
      if (!best || st.wert > best.wert) best = st;
    }
    return best;
  }

  /** Eine Szene, in der niemand Schilder sucht. */
  get still() {
    const g = this.g;
    return !!(g.tv || g.charging || g.automat);
  }

  // --- Der Chat ------------------------------------------------------------------------------------------------------
  /** Einmal je Bild (StreamGags.update). reden: Der Chat hat gerade nichts Wichtigeres (gags.js); gefunden wird auch sonst. */
  update(reden = true) {
    const g = this.g;
    const sec = this.abschnitt();
    if (!sec) {
      this.fahrt = null;
      return;
    }
    if (this.fahrt?.sec !== sec) {
      const alle = this.stellen(sec);
      this.fahrt = alle && { sec, alle, gerufen: null };
    }
    if (!this.fahrt || this.still || !reden) return;
    if (g.t >= this.tippAb) this.tipp();
    const st = this.fahrt.gerufen ? null : this.naechstes();
    if (!st || g.t < Math.max(JAGD.erst, st.wert === 3 ? this.frei - JAGD.pause + JAGD.fundort : this.frei)) return;
    const d = this.bis(st) - this.frueh(st);
    if (d <= 0) this.ruft(st);
    else this.bittet(d / Math.max(1, g.player.speed));
  }

  /** Vor dem allerersten Ruf bittet jemand zu suchen (sek: Sekunden bis dahin). */
  bittet(sek) {
    if (this.gefragt || this.funde.size || sek < JAGD.frage[0] || sek > JAGD.frage[1]) return;
    this.sage(this.zeile(APOSTROPH.suche.filter((l) => l.ausser !== places[this.fahrt.sec.place]?.key)));
    this.gefragt = true;
    this.tippAb = this.g.t + JAGD.tipp;
  }

  /**
   * Einmal je Stream steht am Rand, was Hupen bringt: wenn dort Platz ist und ein Schild kommt. Wer schon eins gefunden
   * hat, weiß es.
   */
  tipp() {
    const g = this.g;
    if (this.funde.size) {
      this.tippAb = Infinity;
      return;
    }
    const st = this.fahrt.gerufen ?? this.naechstes();
    if (!st?.fund || this.bis(st) < g.player.speed * JAGD.rest || g.ui.noticeBusy?.()) return;
    this.tippAb = Infinity;
    g.ui.toast(fillTemplate(APOSTROPH.tipp, { taste: g.hornKey?.() ?? 'Hupe' }), 'info', 'apostroph', null, FRIST.jetzt);
  }

  /** Jemand ruft das Schild st aus, manchmal stimmt einer ein, dann nehmen sie es auseinander. */
  ruft(st) {
    const J = JAGD;
    const F = this.fahrt;
    F.gerufen = st;
    this.dran.add(st.name);
    this.frei = this.g.t + J.pause;
    if (!this.gefragt) this.tippAb = this.g.t + J.tipp;
    this.gefragt = true;
    const wo = st.rechts ? 'rechts' : 'links';
    const text = fillTemplate(this.zeile(SCHILDER[st.name].ruf ?? APOSTROPH.ruf), { wort: st.wort, seite: wo, Seite: wo[0].toUpperCase() + wo.slice(1) });
    const nach = this.zwischen(...J.nach);
    const schon = [];
    this.spaeter(st, nach, text, this.jemand(schon), true);
    const echo = this.rnd() < J.echo && st.fund === 'Deppenapostroph' ? this.zeile(APOSTROPH.echo) : '';
    if (echo) this.spaeter(st, nach + this.zwischen(...J.wann), echo, this.jemand(schon));
    this.gespraech(st, nach + (echo ? 0.6 : 0) + this.zwischen(...J.dazu), schon);
  }

  /**
   * Was der Chat zu diesem Schild sagt, ab in t Sekunden, jede Zeile von jemand anderem (schon: die schon dran waren).
   * Reden sie noch über das vorige (Funde Schlag auf Schlag), bleibt es beim Jubel.
   */
  gespraech(st, t, schon) {
    if (this.g.t < this.redet) return;
    const liste = SCHILDER[st.name].dazu;
    for (const text of liste[Math.floor(this.rnd() * liste.length)].z) {
      this.spaeter(st, t, text, this.jemand(schon));
      t += this.zwischen(...JAGD.takt);
    }
    this.redet = this.g.t + t;
  }

  // --- Mini Adam hupt ------------------------------------------------------------------------------------------------
  /** Bis hier (m, negativ: hinter dem Wagen) gilt Hupen einem Schild noch. */
  get hinten() {
    const [m, sek] = JAGD.hupe.dahinter;
    return -(m + sek * Math.max(0, this.g.player.speed));
  }

  /**
   * Wartet gerade ein falsches Schild auf die Hupe, das der Chat ausgerufen hat? Dann geht es einem Wettangebot vor
   * (wetten.js horn, quiet), das sonst die Hupe nähme. Eins, das noch keiner gerufen hat, tut das nicht: Es steht nirgends.
   */
  hupeOffen() {
    const st = this.fahrt?.gerufen;
    return !!st?.fund && !!st.da && !this.still && !this.funde.has(st.name) && this.bis(st) >= this.hinten;
  }

  /** Hängt gerade neben oder kurz vor dem Wagen ein falsches Schild, ist es gefunden (true: Das Hupen galt ihm). */
  honk() {
    const g = this.g;
    if (!this.fahrt || this.still) return false;
    const H = JAGD.hupe;
    if (g.t < this.fundT + H.ruhe) return true;
    const { hinten } = this;
    const weg = (q) => Math.abs(this.bis(q));
    let st = null;
    for (const q of this.fahrt.alle) {
      const d = this.bis(q);
      if (!q.fund || this.funde.has(q.name) || d < hinten) continue;
      // (das gerufene meint er auch von weitem, und eher als ein anderes)
      if (q === this.fahrt.gerufen) {
        st = q;
        break;
      }
      if (d <= (q.rechts ? H.rechts : H.links) && (!st || weg(q) < weg(st))) st = q;
    }
    if (!st) return false;
    this.gefunden(st);
    return true;
  }

  gefunden(st) {
    const g = this.g;
    const J = JAGD;
    this.funde.add(st.name);
    this.fundT = g.t;
    st.da = true;
    g.ui.dropKey?.('apostroph');
    const schon = [];
    const deppen = st.fund === 'Deppenapostroph';
    const { n, alle } = this.report();
    g.ui.beweisfoto?.({ ...st.schild, titel: deppen ? `${st.fund} ${n}/${alle}` : st.fund, ort: places[this.fahrt.sec.place].name });
    if (deppen) this.spaeter(st, this.zwischen(0.3, 0.6), n === alle ? fillTemplate(APOSTROPH.alle.t, { alle }) : this.zeile(APOSTROPH.jubel), this.jemand(schon));
    // (hat es noch keiner gerufen, reden sie jetzt darüber; bis zum nächsten Ruf ist dann wieder Pause)
    if (!this.dran.has(st.name)) {
      this.dran.add(st.name);
      this.fahrt.gerufen ??= st;
      this.frei = g.t + J.pause;
      this.gespraech(st, this.zwischen(...J.dazu), schon);
    }
    const name = this.jemand(schon);
    const betrag = st.comic ? J.comic : Math.round(this.zwischen(...J.lohn));
    const line = fillTemplate(deppen ? (st.comic ? APOSTROPH.comic : APOSTROPH.james) : APOSTROPH.anderes, { name, betrag: fmtCent(betrag), nr: n, alle, fund: st.fund });
    g.laterGeld(1.2, betrag, () => g.donate(name, betrag, st.fund + ' gefunden', { line }));
  }

  // --- Kleine Helfer ---------------------------------------------------------------------------------------------------
  zwischen(a, b) {
    return a + (b - a) * this.rnd();
  }

  /** Eine Zeile aus einem Vorrat ([{ t }]): Jede kommt einmal dran, ehe sich eine wiederholt. */
  zeile(pool) {
    let neu = pool.filter((l) => !this.gesagt.has(l));
    if (!neu.length) {
      for (const l of pool) this.gesagt.delete(l);
      neu = pool;
    }
    const l = neu[Math.floor(this.rnd() * neu.length)];
    this.gesagt.add(l);
    return l.t;
  }

  /** Ein Zuschauer, der nicht schon unter denen (Namen) ist; er kommt dazu. */
  jemand(schon = []) {
    let n = Math.floor(this.rnd() * 997);
    while (schon.includes(viewerNameAt(n))) n++;
    schon.push(viewerNameAt(n));
    return viewerNameAt(n);
  }

  sage(text, name = this.jemand()) {
    this.g.gefallen?.(text);
    this.g.ui.chat({ name, text, gag: true });
  }

  /**
   * In t Sekunden schreibt name das zum Schild st, außer der Wagen ist dann gar nicht mehr hier (Sprung, anderer Weg,
   * neuer Stream) oder es läuft eine Szene. ruf: Damit zeigt er es den anderen; ist es dafür inzwischen zu nah, lässt er
   * es, und auch sonst sagt keiner etwas dazu (st.da).
   */
  spaeter(st, t, text, name, ruf = false) {
    const { sec } = this.fahrt;
    const { s } = this.g.player;
    const stream = this.rnd;
    this.g.later(t, () => {
      const jetzt = this.g.player.s;
      const d = sec.s0 + st.u - jetzt;
      if (this.rnd !== stream || this.still || !this.g.world.trip?.()?.cur?.sections.includes(sec) || jetzt < s - 1) return;
      if (ruf) st.da = d >= JAGD[st.rechts ? 'rechts' : 'links'][1];
      if (st.da && Math.abs(d) <= 300) this.sage(text, name);
    });
  }
}

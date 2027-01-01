// „Der Boden ist Lava“ (Besitzer, 08.12.2026, Idee 5 aus dem Wissensarchiv). Im Stream war es ein Spiel des Chats
// über die Box: London, 08.03.2018 (https://youtu.be/u8sHNWmPoNY?t=11786): „Adam, Boden ist Lava!“, Adam springt auf
// Tims Schuhe, Countdown „5, 4, 3, 2, 1, 0“; Ingolstadt, 15.03.2018 (https://youtu.be/iFPh4Q1aXaY?t=6913): Lava-Spiel am
// Klettergerät mit gestoppter Zeit; Magdeburg, 03.05.2018 (https://youtu.be/CcC1Kzms8r4?t=4820): „Achtung, der Boden
// ist Lava in 10, 9, 8 …“.
//
// Im Spiel kauft ein Zuschauer die Sprachdurchsage, sobald eine Brücke so voraus liegt, dass Mini Adam sie in zehn
// Sekunden erreichen kann (bridgeplan.js: die Brücken der Fahrt über Flüsse). Sie zählt bis null, am Rand steht dieselbe
// Zahl (die Zeile der Spontan-Wette, ui.wette); bei null muss der Wagen auf einer Brücke sein. Geschafft: Mini Adam atmet
// auf, der Chat jubelt, und der Käufer legt etwas drauf. Sonst: „Ihr habt verloren!“, wie 2018 zehn Sekunden nach „Der
// Boden ist Lava!“ (https://youtu.be/w3pM--t_NQc?t=261). (Der Eigentümer, 24.12.2026: „Es kommt die Ansage "Der Boden ist
// Lava", es wird nicht ganz heruntergezählt, aber eine Auflösung gibt es nicht“. Bis dahin endete sie nach „acht …“, und
// wie es ausging, stand nur am Rand und im Chat.) Eigener Zufall je Stream (mulberry32): Der Stream verläuft sonst wie
// ohne Lava.
import { VOICES, viewerNameAt } from '../data.js';
import { fmtEuro } from '../util.js';
import { folge } from '../zufall.js';
import { DS } from './durchsagen.js';
import { bridgesOf } from '../world/xxl/bridgeplan.js';

/**
 * first/gap: Sekunden bis zur ersten Lava eines Streams und zwischen zweien (frühestens), T: der Countdown, von der ersten
 * Silbe der Durchsage bis null (hört man die Stimme, ist null, wenn sie ausgeredet hat, zwischen min und max Sekunden;
 * so lange, wie sie gebraucht hat, rechnet dann der nächste: Lava.T),
 * vor: so lange spricht sie bis „zehn“, frist: so lange darf die Auflösung auf einen Satz warten, der schon läuft, voice: wer
 * die Durchsage spricht (Brüll-William), bonus: so viel legt der Käufer drauf, wenn Mini Adam es schafft (Euro), kmh:
 * so schnell muss der Wagen mindestens fahren, reach: so viel schneller oder langsamer als jetzt darf er werden müssen
 * (Anteil des Tempos), retry: so lange wartet die nächste Prüfung, wenn gerade keine Brücke passt, ahead: in so vielen
 * Sekunden muss die nächste Brücke kommen, damit jemand die Durchsage kauft, start: sie spricht, sobald die Brücke
 * beim jetzigen Tempo in T × start Sekunden beginnt (und es still ist: quiet Sekunden nach der letzten Stimme statt DS.quiet).
 */
export const LAVA = { first: [240, 420], gap: [420, 720], T: 10, min: 5, max: 18, vor: 2, frist: 15, voice: 'william', bonus: [5, 10], kmh: 40, reach: [0.55, 1.35], retry: 3, ahead: [14, 40], start: 1.0, quiet: 0 };

export const LAVA_TEXTE = {
  // (mit Ausrufezeichen: Nach jeder Zahl holt die Stimme Luft, so zählt sie etwa im Sekundentakt)
  durchsage: 'Achtung, der Boden ist Lava in zehn! Neun! Acht! Sieben! Sechs! Fünf! Vier! Drei! Zwei! Eins! Null!',
  // die Auflösung, gesprochen gleich nach null: Mini Adam (Malente 2018, auf einer Brücke: lwxJ23KDycI?t=729) oder
  // Brüll-William (w3pM--t_NQc?t=271)
  gerettet: ['Oh, geschafft! Da hab ich noch mal Glück gehabt.', 'Geschafft! Auf der Brücke ist keine Lava.'],
  verloren: ['Lava! Ihr habt verloren!', 'Nicht auf der Brücke! Ihr habt verloren!'],
  zeile: '🌋 Der Boden ist Lava! Bei null auf einer Brücke sein',
  // (die Zitate: Videokennung und Sekunde im Wissensarchiv)
  start: ['Boden ist Lava! 🌋', 'Schnell auf die Brücke! 🌉', 'LAVA-ALARM 🔥', 'Zehn, neun, acht … 😱',
    '„Oh, nicht schon wieder. Zählst du da noch runter oder nicht?“ 🌋😂', // RaxZ46YXOaU?t=4688
    '„Muss schon runterzählen, sonst gildet das nicht.“ 🌋🤓', // RaxZ46YXOaU?t=4700
    '„Warte, stell dich auf meine Schuhe.“ 🌋👟', // u8sHNWmPoNY?t=11793
    // (nur, wo Schnee liegt: Code-Audit 11 R83-A59, 31.12.2026)
    '[schnee] „Boden ist Lava? Ja, dann gehe ich auf den Schnee.“ 🌋😂', // qZpPanLJ5TY?t=8887
    'Die Box zählte 2018 so: „zehn, acht, sieben, sechs, drei, zwei“ 🌋😂', // CcC1Kzms8r4?t=1631
  ],
  geschafft: ['Gerettet! 🌉', 'Auf der Brücke, keine Lava 😅', 'Boden ist Lava, Brücke ist sicher 🌉', 'Haarscharf! 🌋🌉',
    '„Cool, diesmal hat er langsamer gezählt.“ 🌋😅', // RaxZ46YXOaU?t=2851
    'Zählt die Brücke? „Weiß ich nicht, ob das nicht zählt.“ 🌉😂', // u8sHNWmPoNY?t=11796
    '„Das war knapp. Das war knapp.“ 🌉😅', // xiTq20NvYaM?t=12279
    '„Gilt das?“ Die Brücke gilt! 🌉', // s-PawEX72hw?t=6453
  ],
  lava: ['LAVA! 🌋', 'Zu spät, Lava! 🔥', 'Boden ist Lava, und Mini Adam steht drin 😂', 'Fünf, vier, drei, zwei, eins, null … Lava! 🌋',
    '„Verloren, verloren, verloren. Ich hoffe, du bist gut versichert.“ 🌋😂', // WR8rOduG4tA?t=582
    '„Ach Leute, warum macht ihr so etwas?“ 🌋😂', // RaxZ46YXOaU?t=5864
    '„Oh nee, das gilt nicht, das geht nicht.“ 🌋😂', // f1jqNVUH5Co?t=3798
  ],
  jubel: 'auf der Brücke, als die Lava kam',
};

export class Lava {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.T = LAVA.T; // so lange zählt die Stimme dieses Geräts bis null (vorbei)
    this.reset(1);
  }

  /** Neuer Stream: keine Lava, die erste frühestens nach LAVA.first Sekunden. */
  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.on = null; // { start, satz, name } während des Countdowns (satz: die Durchsage, wenn man sie hört, sonst null)
    this.waiting = false; // gekauft, die Durchsage wartet auf ihre Lücke
    this.next = this.between(LAVA.first[0], LAVA.first[1]);
    this.n = Math.floor(this.rnd() * 1000);
    this.stats = { bought: 0, started: 0, won: 0, lost: 0 };
    this.shown = null;
  }

  between(a, b) {
    return a + (b - a) * this.rnd();
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }

  /**
   * Die Brücken der Fahrt von s an bis ahead Meter voraus: [{ c0, c1, sc }] (Meter der Fahrt), nach Lage geordnet. Nur
   * bis zur nächsten Gabelung, an der noch nicht entschieden ist: Was dahinter liegt, ist vielleicht gar nicht der Weg.
   */
  bridges(ahead = 1200) {
    const tr = this.g.world.trip ? this.g.world.trip() : null;
    if (!tr || !tr.cur) return [];
    const out = [];
    for (const sec of tr.cur.sections) {
      if (sec.s1 < tr.s - 300) continue;
      if (sec.s0 > tr.s + ahead) break;
      for (const b of bridgesOf(sec)) if (b.c1 > tr.s - 300 && b.c0 < tr.s + ahead) out.push({ c0: b.c0, c1: b.c1, sc: b.sc });
      if (sec.fork && !sec.fork.taken && sec.s1 > tr.s) break;
    }
    return out.sort((a, b) => a.sc - b.sc);
  }

  /** Steht der Wagen gerade auf einer Brücke? */
  onBridge() {
    const tr = this.g.world.trip ? this.g.world.trip() : null;
    if (!tr) return false;
    return this.bridges(50).some((b) => tr.s >= b.c0 && tr.s <= b.c1);
  }

  /**
   * Liegt eine Brücke so voraus, dass der Wagen in T Sekunden (lead: so viel später beginnt der Countdown) auf ihr sein
   * kann, wenn er sein Tempo um höchstens LAVA.reach ändert – aber nicht schon ohnehin auf ihr ist?
   */
  reachable(lead = 0) {
    const g = this.g;
    const v = g.player.speed;
    const tr = g.world.trip();
    const t = this.T + lead;
    return this.bridges(v * t * LAVA.reach[1] + 400).some((b) => b.c0 - tr.s > 40 && (b.c0 - tr.s) / t <= v * LAVA.reach[1] && (b.c1 - tr.s) / t >= v * LAVA.reach[0]);
  }

  /** Kann jetzt Lava kommen (keine Szene, keine Wette, nicht kurz vor dem Ziel, Autobahn oder Landstraße)? */
  quiet() {
    const g = this.g;
    if (g.tv || g.charging || g.automat || g.halt || g.navi.stopping || g.funkloch > 0 || g.stuck) return false;
    if (g.wetten.offer || g.wetten.bet || g.ds.pending) return false;
    if (g.navi.target && g.navi.driveSecs() < 60) return false;
    const kind = g.roadKind();
    return (kind === 'ab' || kind === 'land') && g.player.kmh >= LAVA.kmh;
  }

  /** In wie vielen Sekunden kommt die nächste Brücke, die noch 40 m voraus liegt (beim jetzigen Tempo; Infinity: keine)? */
  nextBridge(within = LAVA.ahead[1] + 5) {
    const g = this.g;
    const v = Math.max(g.player.speed, 1);
    const s = g.world.trip().s;
    const b = this.bridges(v * within + 300).find((x) => x.c0 - s > 40);
    return b ? (b.c0 - s) / v : Infinity;
  }

  /**
   * Kommt eine Brücke in LAVA.ahead Sekunden, will ein Zuschauer die Durchsage kaufen; sie hält sich die Lücke vor
   * Sprachstudio und Stapel frei (extraDurchsage hold, dsHold; OMI und die Navi-Ansagen sprechen weiter) und spricht, sobald die Brücke in Reichweite ist (reachable) und es
   * still ist. Mit ihr beginnt der Countdown (start). Ist die Brücke vorbei, bevor sie sprechen konnte, entfällt sie.
   */
  update() {
    const g = this.g;
    if (this.on) return this.tick();
    if (this.waiting || g.t < this.next) return;
    // (die Brücke muss so weit weg sein, dass bis zu ihrem Countdown die letzte Durchsage DS.min her ist)
    const tb = this.nextBridge();
    const reach = tb - this.T * LAVA.reach[1];
    // (und das Ziel so weit, dass nach dem Countdown noch eine Minute Fahrt bleibt: quiet)
    const goal = g.navi.target ? g.navi.driveSecs() - tb - this.T : Infinity;
    // (nicht, solange eine andere Durchsage außer der Reihe wartet, ds.extra: Lava hielte ihr die Lücke zu, bis sie
    // bezahlt und ungehört verfällt – die Hymne am Ortsschild)
    // (und nicht, wo der Countdown in OMIs Ansage der nächsten Ausfahrt fiele: Er darf erst beginnen, wenn die feststeht,
    // dann ist die Brücke vorbei. Auf kurzen Etappen liegt sie oft gerade dort, 560 m vor der Ausfahrt. Der Zuschauer
    // wartete umsonst, und Studio und Stapel schwiegen so lange: Code-Audit 11, R84-A203. Zählt die Stimme länger, als die
    // Brücke weg ist, begänne er sofort, nicht vorher)
    if (!this.quiet() || g.ds.extra || tb < LAVA.ahead[0] || tb > LAVA.ahead[1] || g.t + reach < g.said.t + DS.min || goal < 60 || g.vorAusfahrt(Math.max(0, tb - this.T * LAVA.start) * g.player.speed)) {
      this.next = g.t + LAVA.retry;
      return;
    }
    const name = viewerNameAt(this.n++);
    this.waiting = true;
    this.stats.bought++;
    this.next = g.t + this.between(LAVA.gap[0], LAVA.gap[1]);
    // (bis sie spricht, hält sie sich die Lücke frei: Studio und Stapel warten; bezahlt wird erst, wenn sie spricht)
    const wait = tb + 2;
    g.T.durchsage = Math.max(g.T.durchsage, wait + 2);
    g.extraDurchsage(LAVA_TEXTE.durchsage, LAVA.voice, name, {
      wait,
      hold: wait,
      // (sie spricht, wenn der Wagen die Brücke beim jetzigen Tempo knapp nach null erreicht: Ein bisschen Gas genügt)
      // Countdown und Auflösung gehören zusammen. Erst beginnen, wenn OMIs Ansage verbindlich ist.
      ready: () => this.nextBridge() <= this.T * LAVA.start && this.reachable() && !g.ausfahrtOffen(),
      // (ihr Moment ist kurz – bei Tempo 140 wenige Sekunden: Nach OMI und den Navi-Ansagen genügt eine kurze Pause)
      quiet: LAVA.quiet,
      // (nach ihrer Länge geschätzt wäre sie nach gut sechs Sekunden fertig, und das Studio redete in den Countdown)
      dauer: this.T,
      still: () => this.quiet() && this.nextBridge() < Infinity,
      done: (d, satz) => this.start(name, satz),
    });
    g.later(wait + 1, () => (this.waiting = false));
  }

  /** Die Durchsage spricht (satz: extraDurchsage item): Ab jetzt läuft der Countdown am Rand. */
  start(name, satz = null) {
    const g = this.g;
    this.waiting = false;
    this.on = { start: g.t, satz: g.speech.hoerbar === true ? satz : null, name };
    this.stats.started++;
    // (bezahlt wird, was zu hören ist: Kommt die Brücke nicht in Reichweite, bevor es still ist, entfällt der Kauf)
    g.donate(name, g.eco.durchsagePrice(), 'Sprachdurchsage', { label: 'Sprachdurchsagen' });
    g.burst(LAVA_TEXTE.start, 2, 2);
    this.row();
  }

  /**
   * Ist die Durchsage bei null? Hört man sie, dann, wenn sie ausgeredet hat – jede Stimme zählt verschieden schnell –,
   * spätestens nach LAVA.max Sekunden. Sonst (kein Ton, oder sie brach ab) nach T.
   */
  vorbei() {
    const L = this.on;
    const t = this.g.t - L.start;
    if (L.satz && (L.satz.dropped || L.satz.abgebrochen || (L.satz.ended && t < LAVA.min))) L.satz = null;
    if (!L.satz) return t >= this.T;
    if (L.satz.ended) this.T = t;
    return L.satz.ended || t >= LAVA.max;
  }

  /**
   * Die Zahl, bei der die Durchsage gerade ist (10 … 0). Meldet die Stimme ihre Wörter (speech.js bisher), stimmt sie aufs
   * Wort, sonst nach der Uhr. Null steht erst da, wenn die Stimme es sagt.
   */
  zahl() {
    const { g, on: L } = this;
    const bisher = L.satz ? g.speech.bisher(LAVA_TEXTE.durchsage) : null;
    if (bisher !== null) return Math.max(0, 10 - bisher.split('!').length + 1);
    // (−1e-6: LAVA.vor + n Schritte sind in Fließkomma manchmal ein Haar zu viel)
    const n = 10 - Math.floor((g.t - L.start - LAVA.vor) / ((this.T - LAVA.vor) / 11) - 1e-6);
    return Math.min(10, Math.max(L.satz ? 1 : 0, n));
  }

  /** Die Zeile am Rand: die Zahl, bei der die Durchsage ist (nie wieder eine höhere). */
  row() {
    const g = this.g;
    if (!this.on) {
      this.shown = null;
      g.ui.wette(null);
      return;
    }
    const left = Math.min(this.zahl(), this.shown?.left ?? 10);
    if (this.shown && this.shown.left === left) return;
    this.shown = { text: LAVA_TEXTE.zeile, progress: 1 - left / 10, left, bis: String(left) };
    g.ui.wette(this.shown);
  }

  /**
   * Die Auflösung, laut: Sie gehört zum Countdown und kommt deshalb vor allem, was in ihm auflief (speech.js gleich). In
   * einer Szene entfällt sie.
   */
  sagt(voice, liste, name) {
    const g = this.g;
    const text = liste[(this.stats.started - 1) % liste.length];
    let line = null;
    const dur = g.speech.say(text, voice, {
      gleich: true,
      priority: true,
      stale: LAVA.frist,
      wortlaut: () => (g.tv || g.charging || g.automat ? null : text),
      onStart: (d) => {
        g.voiceUntil = Math.max(g.voiceUntil, g.t + d + DS.quiet);
        line = voice === 'adam' ? g.ui.adam(text, d + 0.8) : g.ui.durchsage(VOICES[voice].label, text, d + 1, name);
      },
      onDrop: () => {
        if (line) line.t = 0;
      },
    });
    g.voiceUntil = Math.max(g.voiceUntil, g.t + dur + DS.quiet);
  }

  /** Während des Countdowns: bei null die Wertung (eine Szene dazwischen bricht ihn ab). */
  tick() {
    const g = this.g;
    const L = this.on;
    if (g.tv || g.charging || g.automat) {
      this.on = null;
      // (am Kaugummiautomaten gehört die Zeile ab jetzt seiner Runde, kaugummi.js start hat sie schon gezeichnet. Code-
      // Audit 11 R46-W4, 20.12.2026: Der Abbruch leerte sie, bis die Runde mit dem Ziehen wieder zeichnete)
      if (g.automat) this.shown = null;
      else this.row();
      return;
    }
    if (!this.vorbei()) return this.row();
    this.on = null;
    this.row();
    if (this.onBridge()) {
      this.stats.won++;
      this.sagt('adam', LAVA_TEXTE.gerettet, L.name);
      const bonus = 5 * Math.round(this.between(LAVA.bonus[0], LAVA.bonus[1]) / 5);
      g.ui.toast(`🌉 Keine Lava! ${L.name} legt ${fmtEuro(bonus)} drauf`, 'good', 'lava');
      g.burst(LAVA_TEXTE.geschafft, 3, 2);
      g.eco.cheer('funny');
      g.onMood('proud', 1);
      g.laterGeld(1.2, bonus, () => g.donate(L.name, bonus, '', { label: 'Aktionen', line: `${L.name} hat ${fmtEuro(bonus)} gespendet: ${LAVA_TEXTE.jubel}!` }));
    } else {
      this.stats.lost++;
      this.sagt(LAVA.voice, LAVA_TEXTE.verloren, L.name);
      g.ui.toast('🌋 Lava! Mini Adam war nicht auf der Brücke', 'info', 'lava');
      g.burst(LAVA_TEXTE.lava, 3, 2);
      g.onMood('startled', 0.6);
    }
  }
}

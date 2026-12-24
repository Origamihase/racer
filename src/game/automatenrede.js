// Was am Kaugummiautomaten gesprochen wird (der Eigentümer, 23.12.2026: „Bei der Szene für den Kaugummiautomaten wird
// leider nichts per Sprache erklärt“; am 24.12.2026 zu den Minispielen dort: „Sie sollten aber noch überarbeitet und besser
// erklärt werden.“). Das Sprachstudio sagt, was zu tun ist und wann man drückt, gibt einen Tipp, wenn es zweimal gleich
// schiefgeht, und sagt den Ausgang an; auf der Tafel (ui/automatentafel.js) steht dasselbe. Mini Adam sagt dazu, was Adam
// an echten Automaten gesagt hat.
//
// Belege (Wissensarchiv):
// - YouTube SCftwqZKT1U (Rosenmontag in Fulda, 12.02.2024) 1:34 „Kaugummiautomat haben wir hier“, 1:36 „Partypeople, es
//   geht los“, 1:37 „50 Cent sind hier schon mal drin“, 1:39 „Ich hab ein gutes Gefühl“, 1:40 „Es dreht sich gut. Es dreht
//   sich gut“, 1:42 „Es dreht sich gut, aber es ist nichts passiert“, 1:47 „Es ist ein Scambetrugsautomat“, 1:54
//   „Scambetrug direkt beim ersten Mal, Partypeople“, 1:57 „50 Cent komplett verschenkt. Wir gehen nochmal in die zweite
//   Runde, einfach nur des Spaßes wegen“, 2:17 „Okay, wir drehen nochmal“, 2:20 „Doppelter Scambetrug“.
// - YouTube 55LaX28PTu4 (Orlando, Stream vom 25.01.2024: Automaten, an denen es auf den richtigen Moment ankommt) 7:29 „Ja,
//   gewonnen! Jackpot!“, 8:20 „Ich drehe, ich drehe langsam“, 13:41 „Einmal zu früh, einmal zu spät, bedeutet jetzt genau
//   richtig, oder?“, 13:49 „Ich hab es aber auch einfach nicht drauf“, 16:07 „Das geht nicht. Nicht geschafft, okay“.
// - YouTube t0DozIeITSU (Hameln, 09.03.2025) 28:39 „Nein, der Automat ist leer“: für die rechte Säule in Alsfeld, aus der
//   nie etwas kommt.
// - Wiki, 24.03.2022 (Dillich): „Ein Scambetrug liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen
//   werden kann“; gewettet wurde mit Kanalpunkten; gleich zu Beginn kamen zwei Kaugummis auf einmal. Die echten Automaten:
//   world/xxl/kaugummi.js.
//
// Gesprochen wird ein Satz nach dem anderen und neben den Ziehungen her. Nur an zwei Stellen wartet die Runde
// (kaugummi.js KG), und nur, wenn man die Stimmen hört: bis erklärt ist, was zu tun ist, und bis der Ausgang zu hören ist.
// Ein Druck kürzt die Erklärung ab. Wer eine Wette schon kennt, hört nur noch ihr Ziel, und was erklärt ist, erklärt das
// Studio im selben Stream nicht noch einmal.
import { SCHOENNBRUN, VOICES, fillTemplate } from '../data.js';
import { fmtEuro, fmtCent } from '../util.js';
import { estimateSpeech } from '../speech.js';
import { tasteGesprochen } from '../ui/controls.js';
import { KAMMER } from '../world/xxl/kaugummi.js';

/**
 * Takt der Sätze (Sekunden): auf – so lange nach K setzt Mini Adam ein (das Bild blendet gerade auf) · auftakt – so lange
 * darf dieser Satz auf jemanden warten, der noch ausredet, sonst ist gleich die Wette dran · pause – zwischen zwei Sätzen ·
 * laenger – so viel langsamer als geschätzt darf eine echte Stimme sein · prompt – so lange passt eine Reaktion auf eine
 * Ziehung noch, ein Tipp zum Zielen rat, vor dem Ausgang nur noch schluss, und Mini Adams letztes Wort vor ihm nur gleich ·
 * dreht – so lange nach dem Start hat er den Dreh raus · tipp – so lange hält ein Tipp vor · eilig – läuft die Uhr der Runde
 * kürzer, erklärt das Studio nebenher nichts: Da braucht man seine Tipps · letzte – so viele Sekunden vor dem Ende zählt es
 * die Uhr an · ausgang – so lange ist der Ausgang zu hören, bevor Mini Adam wieder einsteigt.
 */
export const REDE = { auf: 0.5, auftakt: 2.4, pause: 0.25, laenger: 2.5, prompt: 2.5, rat: 5, schluss: 2, gleich: 0.4, dreht: 3.2, tipp: 4, eilig: 15, letzte: 5, ausgang: 1.5 };

export const KG_REDE = {
  // --- Mini Adam (Belege im Kopf der Datei; {cent}, {betrag}: was der Automat hier kostet) ---
  ankunft: 'Kaugummiautomat haben wir hier.',
  nochmal: ['Wir gehen in die zweite Runde, einfach nur des Spaßes wegen.', 'Okay, wir drehen nochmal.'],
  // (es geht los: je Runde einer)
  los: ['Ich hab ein gutes Gefühl.', 'Partypeople, es geht los!', '{cent} Cent sind hier schon mal drin.'],
  dreht: 'Es dreht sich gut. Es dreht sich gut.',
  // (niemand drückt, er zieht selbst)
  langsam: 'Ich drehe, ich drehe langsam.',
  beides: 'Einmal zu früh, einmal zu spät, bedeutet jetzt genau richtig, oder?',
  scamErste: 'Scambetrug direkt beim ersten Mal, Partypeople!',
  scam: ['Es dreht sich gut, aber es ist nichts passiert.', 'Doppelter Scambetrug!', 'Es ist ein Scambetrugsautomat!'],
  scamAus: 'Es ist ein Scambetrugsautomat!',
  leer: 'Nein, der Automat ist leer!',
  geschafft: 'Ja, gewonnen! Jackpot!',
  verpasst: ['Nicht geschafft, okay.', '{betrag} komplett verschenkt.', 'Ich hab es aber auch einfach nicht drauf.'],
  // --- das Sprachstudio ({sag}: kaugummiwetten.js ziel und sag; die Regel mit der Taste steht dort auch) ---
  wette: 'Wette um {betrag}: {sag}',
  frueh: 'Zu früh, drück etwas später!',
  spaet: 'Zu spät, drück etwas früher!',
  letzte: 'Noch fünf Sekunden!',
  doppelt: 'Zwei auf einmal, wie in Dillich!',
  gewonnen: '{bilanz}: Wette gewonnen! {name} zahlt {betrag}.',
  verloren: '{bilanz}: Wette verloren.',
};

/** An welchem echten Automaten Mini Adam steht (zur kaputten Säule in Alsfeld gibt es eine eigene Wette: KG_KAPUTT). */
const ECHT_SATZ = {
  gifhorn: 'Ein Automat bei La Famila, wie im Februar 2022.',
  dillich: 'Sieben Kammern, wie im März 2022 in Dillich.',
};

/**
 * Was das Sprachstudio neben den Ziehungen erklärt, jedes einmal je Stream und nur, solange nicht mehr als die Hälfte
 * gezogen ist (danach käme der Ausgang hinter der Erklärung her): wenn(R) – passt es, wenn es dran ist (R: Kaugummi.run)? ·
 * text(R) – der Satz.
 */
export const ERKLAERT = [
  { id: 'scambetrug', wenn: (R) => /Scambetrug/.test(R.w.ziel) || R.z.scam > 0, text: () => 'Ein Scambetrug liegt vor, wenn nach der Münze nichts herauskommt.' },
  { id: 'echt', wenn: (R) => !!ECHT_SATZ[R.a.echt], text: (R) => ECHT_SATZ[R.a.echt] },
  { id: 'kanalpunkte', wenn: () => true, text: (R) => `Der Chat wettet mit Kanalpunkten mit: ${R.glaubt} Prozent glauben an dich.` },
  { id: 'heft', wenn: (R) => R.items.length > 0, text: () => 'Alles Gezogene kommt ins Kaugummi-Heft.' },
];

const ZAHL = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn'];
const gross = (s) => s[0].toUpperCase() + s.slice(1);
/** „Kein einziger weißer Kaugummi“, „Nur ein …“, „Nur drei weiße Kaugummis“, ab ziel Stück „Fünf weiße Kaugummis“. */
const gezaehlt = (n, ziel, keiner, einer, viele) => (n >= ziel ? `${gross(ZAHL[n])} ${viele}` : n > 1 ? `Nur ${ZAHL[n]} ${viele}` : n ? `Nur ein ${einer}` : `Kein ${keiner}`);

/**
 * Was bei der Wette w herauskam (z: Stand der Ziehungen, KG_WETTEN), mit den Zahlen, die sie entschieden haben. Für die
 * Wette um eine einzige Ziehung: ding – was herauskam („blauer Kaugummi“), urteil – wie gedrückt wurde (drehscheibe.js).
 */
export function bilanz(w, z, ding = '', urteil = '') {
  if (w.nr === 1) {
    if (z.scam) return 'Scambetrug';
    if (Object.values(z.farben)[0] > 1) return `Zwei auf einmal, ${z.farben.rot ? 'beide rot' : 'aber kein roter'}`;
    const zu = { frueh: 'Zu früh, ein ', spaet: 'Zu spät, ein ' }[urteil];
    return `${zu || 'Ein '}${ding}`;
  }
  if (w.nr === 4) return gezaehlt(z.farben.weiss || 0, 5, 'einziger weißer Kaugummi', 'weißer Kaugummi', 'weiße Kaugummis');
  if (w.nr === 5) return z.scam ? 'Ein Scambetrug war dabei' : `${z.n >= w.n ? '' : 'Nur '}${z.n === 1 ? 'ein Kaugummi' : `${z.n} Kaugummis`} in ${Math.min(w.secs, Math.max(1, Math.ceil(z.t)))} Sekunden`;
  if (w.nr === 6) return gezaehlt(z.farben.gelb || 0, 4, 'einziges gelbes Glibber-Spielzeug', 'gelbes Glibber-Spielzeug', 'gelbe Glibber-Spielzeuge');
  if (w.kaputt) return 'Scambetrug';
  return z.scam ? `Scambetrug bei Ziehung ${z.n}` : `${gross(ZAHL[z.n])} Ziehungen, kein Scambetrug`;
}

export class AutomatenRede {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.reset();
  }

  /** Neuer Stream: nichts gesagt, nichts erklärt. */
  reset() {
    this.R = null; // die Runde (Kaugummi.run), zu der gesprochen wird
    // was noch dran kommt, der Reihe nach: { wer, id, text(), ab?, bis?, passt?(), prompt?, dann?(dur) }
    this.warten = [];
    this.satz = null; // der laufende Satz: { wer, id, text, von, dur, ende, weg, line }
    this.frei = -Infinity; // wann der letzte Satz zu Ende war
    this.runden = 0;
    this.verpasst = 0;
    this.gesagt = new Set(); // was in dieser Runde schon dran war (id der Sätze; 'gong')
    this.erklaert = new Set(); // … und im ganzen Stream
    this.zu = null; // 'frueh' | 'spaet': So war der letzte Druck daneben
    this.tippT = -Infinity;
  }

  /**
   * Hört man die Stimmen (speech.js hoerbar)? Nur dann wartet die Runde auf einen Satz. Ohne Ton stehen dieselben Sätze als
   * Untertitel da, und die Runde läuft in ihrem Takt daneben her.
   */
  get hoerbar() {
    return !!(this.g.speech?.say && this.g.speech.hoerbar);
  }

  /** Spricht Mini Adam gerade (scenes/kaugummi.js: Er bewegt den Mund)? */
  get mund() {
    const S = this.satz;
    return !!S && S.wer !== 'studio' && this.klingt(S);
  }

  /** Erklärt das Studio gerade die Wette (scenes/kaugummi.js: Mini Adam zeigt auf die Kammer, um die es geht)? */
  get liestWette() {
    const S = this.satz;
    return (S?.id === 'wette' || S?.id === 'regel') && this.klingt(S);
  }

  klingt(S) {
    return S.von !== null && !S.ende && !S.weg && this.g.t < S.von + S.dur;
  }

  // --- was in der Runde geschieht (kaugummi.js) -------------------------------------------------------------------

  /** Mini Adam steigt aus. tv: Statt seines ersten Satzes sagt er „Automaten-TV?“ ({ text, dann(dur) }), oder null. */
  beginnt(R, tv = null) {
    this.R = R;
    this.warten = [];
    this.gesagt.clear();
    this.zu = null;
    this.tippT = -Infinity;
    const T = KG_REDE;
    const nr = this.runden++;
    const ab = this.g.t + REDE.auf;
    // (Automaten-TV wartet, bis es dran ist: Der Chat antwortet darauf)
    if (tv) this.warten.push({ wer: 'schoennbrun', id: 'tv', ab, text: () => tv.text, dann: tv.dann });
    else this.warten.push({ wer: 'adam', id: 'ankunft', ab, bis: ab + REDE.auftakt, text: () => (nr ? T.nochmal[Math.min(nr, T.nochmal.length) - 1] : T.ankunft) });
    this.warten.push({ wer: 'studio', id: 'wette', ab, text: () => this.wetteText() });
    // (wer sie schon gespielt hat, weiß, wann er drücken muss)
    if (!R.bekannt) this.warten.push({ wer: 'studio', id: 'regel', ab, text: () => (R.phase === 'aus' || R.phase === 'angebot' ? this.regel() : null) });
  }

  /** Es wird gezogen: Mini Adam legt los, das Studio erklärt nebenher, was es noch nicht erklärt hat. */
  zieht() {
    const g = this.g;
    const R = this.R;
    const T = KG_REDE;
    const los = T.los[(this.runden - 1) % T.los.length];
    this.warten.push({ wer: 'adam', id: 'los', bis: g.t + REDE.prompt, text: () => fillTemplate(los, { cent: Math.round(KAMMER[R.w.kammer].preis * 100) }) });
    // (bei einer einzigen Ziehung oder einer kurzen Uhr bleibt für Erklärungen keine Zeit)
    if (R.w.n === 1 || R.w.secs < REDE.eilig) return;
    for (const e of ERKLAERT) this.erklaere(e);
    if (!R.w.secs) this.warten.push({ wer: 'adam', id: 'dreht', ab: g.t + REDE.dreht, text: () => (R.z.scam || R.w.n - R.z.n < 4 ? null : T.dreht) });
  }

  /** Das Studio erklärt e (ERKLAERT), sobald es dran ist – läuft eine Uhr, nur, was vor „Noch fünf Sekunden!“ zu Ende ist. */
  erklaere(e) {
    const g = this.g;
    const R = this.R;
    if (this.erklaert.has(e.id) || this.warten.some((z) => z.id === e.id)) return;
    const text = () => (R.z.n < R.w.n / 2 && e.wenn(R) ? e.text(R) : null);
    const vorher = () => (R.uhrT ?? g.t) + R.w.secs - REDE.letzte - g.t;
    // Bei der Wette ab dem ersten Druck kann schon die erste Münze entscheiden. Erst wenn etwas
    // in der Klappe liegt, ist Zeit für Hintergrundwissen. Sonst übergeht das Studio die Reaktion.
    const passt = () => (!R.w.abDruck || (R.z.n > 0 && !R.fest))
      && (!R.w.secs || estimateSpeech(text() || '', VOICES.sprachstudio.rate) + REDE.pause <= vorher());
    this.warten.push({ wer: 'studio', id: e.id, text, passt });
  }

  /**
   * Gedrückt (c: Kaugummi.run.letzte; spieler: sonst zog Mini Adam selbst). Zweimal gleich daneben ist einen Tipp wert, einmal
   * so und einmal so Mini Adams Rechnung; und zieht er selbst, sagt das Studio noch einmal, wann zu drücken ist.
   */
  gedrueckt(c, spieler) {
    const g = this.g;
    const T = KG_REDE;
    const { w } = this.R;
    if (!spieler) {
      if (this.gesagt.has('hilfe')) return;
      this.gesagt.add('hilfe');
      this.prompt('adam', 'langsam', T.langsam);
      this.prompt('studio', 'hilfe', this.regel(), REDE.rat);
      return;
    }
    // Wie die Tafel: Bei einem leeren Fach kommentiert Mini Adam die leere Ausgabe.
    // Auch wenn das Zielfach nahe war, ist das kein zweiter zu früher oder zu später Druck.
    if (c.gut || c.scam || !w.rad.ziel) {
      this.zu = null;
      return;
    }
    const u = c.urteil;
    if (u !== 'frueh' && u !== 'spaet') return;
    // (wer inzwischen getroffen hat oder andersherum danebenlag, braucht den Tipp nicht mehr)
    if (this.zu === u && g.t > this.tippT + REDE.tipp) {
      this.tippT = g.t;
      this.prompt('studio', 'tipp', () => (this.zu === u ? T[u] : null), REDE.rat);
    } else if (this.zu && this.zu !== u && !this.erklaert.has('beides') && !this.offen('beides')) this.prompt('adam', 'beides', () => (this.zu ? T.beides : null), REDE.rat);
    this.zu = u;
  }

  /** Die Ziehung c liegt in der Klappe: Ein Scambetrug, eine leere Säule oder zwei auf einmal sind einen Satz wert. */
  gezogen(c) {
    const T = KG_REDE;
    const { w, z } = this.R;
    if (c.doppelt && w.n > 1) this.prompt('studio', 'doppelt', T.doppelt);
    if (!c.scam) return;
    this.prompt('adam', 'scam', c.kaputt ? T.leer : z.n === 1 ? T.scamErste : /Scambetrug/.test(w.ziel) ? T.scamAus : T.scam[z.scam - 1]);
    // (passiert es in einer Runde, in der es nicht um ihn geht, erklärt das Studio ihn jetzt)
    if (w.n > 1 && !c.kaputt) this.erklaere(ERKLAERT.find((e) => e.id === 'scambetrug'));
  }

  /**
   * Eine Reaktion: gleich nach dem laufenden Satz (und nach früheren Reaktionen), höchstens in frist Sekunden, oder gar nicht
   * mehr. text: der Satz, oder eine Funktion, die ihn sagt, wenn er dran ist (null: Er passt nicht mehr).
   */
  prompt(wer, id, text, frist = REDE.prompt) {
    if (!text) return;
    const i = this.warten.findLastIndex((z) => z.prompt) + 1;
    this.warten.splice(i, 0, { wer, id, prompt: true, bis: this.g.t + frist, text: typeof text === 'function' ? text : () => text });
  }

  /** Der Ausgang steht fest (text: was herauskam, bilanz): Mini Adam ruft etwas, das Studio sagt ihn an, alles andere entfällt. */
  ausgang(text) {
    const g = this.g;
    const R = this.R;
    const T = KG_REDE;
    const betrag = fmtEuro(R.stake);
    // (zum Scambetrug, der die Wette entschied, hat er schon etwas zu sagen)
    this.warten = this.warten.filter((z) => z.id === 'scam');
    for (const z of this.warten) z.bis = Math.min(z.bis, g.t + REDE.schluss);
    if (!this.warten.length) {
      const wort = R.geschafft ? T.geschafft : T.verpasst[this.verpasst++ % T.verpasst.length];
      this.prompt('adam', 'schluss', fillTemplate(wort, { betrag: fmtCent(R.kosten) }), REDE.gleich);
    }
    const ansage = fillTemplate(R.geschafft ? T.gewonnen : T.verloren, { bilanz: text, name: R.name, betrag });
    this.warten.push({ wer: 'studio', id: 'ausgang', text: () => ansage });
  }

  /** Die Runde ist vorbei: Wer gerade spricht, redet aus; was noch wartet, entfällt. */
  endet() {
    this.R = null;
    this.warten = [];
    this.satz = null;
  }

  // --- worauf die Runde wartet ------------------------------------------------------------------------------------

  /** Kommt der Satz id noch: Wartet er, oder ist er dran? */
  offen(id) {
    return this.satz?.id === id || this.warten.some((z) => z.id === id);
  }

  /** Ist erklärt, was zu tun ist, und das zeit Sekunden her? Ohne Ton: ja. */
  angebotDurch(zeit) {
    return !this.hoerbar || (!this.satz && !this.warten.length && this.g.t >= this.frei + zeit);
  }

  /** So viele Sekunden dauert die Erklärung noch (geschätzt; ohne Ton: null). */
  angebotNoch() {
    if (!this.hoerbar) return 0;
    const S = this.satz;
    const laenge = (wer, text) => (text ? estimateSpeech(text, VOICES[wer === 'studio' ? 'sprachstudio' : wer].rate) + REDE.pause : 0);
    const jetzt = !S ? 0 : S.von === null ? laenge(S.wer, S.plan) : Math.max(0, S.von + S.dur - this.g.t) + REDE.pause;
    return this.warten.reduce((t, z) => t + laenge(z.wer, z.text()), jetzt);
  }

  /** Ist der Ausgang schon so lange zu hören, dass Mini Adam einsteigen kann (REDE.ausgang)? Ohne Ton: ja. */
  ausgangGesagt() {
    if (!this.hoerbar || !this.offen('ausgang')) return true;
    const S = this.satz;
    return S?.id === 'ausgang' && S.von !== null && this.g.t >= S.von + REDE.ausgang;
  }

  // --- der Reihe nach ---------------------------------------------------------------------------------------------

  /** Je Bild der Runde: der nächste Satz, sobald der letzte fertig ist. */
  tick() {
    const g = this.g;
    if (!this.R) return;
    this.anzaehlen();
    if (this.satz) {
      if (!this.fertig(this.satz)) return;
      this.satz = null;
      this.frei = g.t;
    }
    if (g.t < this.frei + REDE.pause) return;
    // (was nicht mehr passt, entfällt, und der nächste ist gleich dran)
    while (!this.satz) {
      this.warten = this.warten.filter((z) => !(g.t > z.bis));
      const i = this.warten.findIndex((z) => !(g.t < z.ab) && (!z.passt || z.passt()));
      if (i < 0) return;
      this.sag(this.warten.splice(i, 1)[0]);
    }
  }

  /** Läuft eine Uhr, zählt das Studio ihr Ende an. */
  anzaehlen() {
    const R = this.R;
    if (R.phase !== 'ziehen' || !R.w.secs || R.uhrT === null || R.fest || this.gesagt.has('letzte')) return;
    if (this.g.t < R.uhrT + R.w.secs - REDE.letzte) return;
    this.gesagt.add('letzte');
    // (kommt es erst zu Wort, wenn die Zeit schon fast um ist, stimmt die Zahl nicht mehr)
    this.prompt('studio', 'letzte', KG_REDE.letzte, 1);
  }

  /** Der Satz z ist dran: Er beginnt, oder er stellt sich hinter jemanden, der noch ausredet. Passt er nicht mehr, entfällt er. */
  sag(z) {
    const g = this.g;
    let zeile = z.text();
    if (!zeile) return;
    if (!g.speech?.say) {
      // (ohne Sprachausgabe, in den kleinen Prüfständen: nur, was der Chat beantwortet)
      z.dann?.(REDE.laenger);
      return;
    }
    const S = { wer: z.wer, id: z.id, text: '', plan: zeile, von: null, dur: 0, ende: false, weg: false, line: null };
    this.satz = S;
    const wort = () => (zeile = this.satz === S ? z.text() : null);
    const opts = {
      scene: true,
      stale: z.bis === undefined ? Infinity : z.bis - g.t,
      wortlaut: wort,
      onStart: (dur, text) => {
        Object.assign(S, { von: g.t, dur, text });
        this.gesagt.add(z.id);
        this.erklaert.add(z.id);
        S.line = this.untertitel(z.wer, zeile, dur + 0.8);
        z.dann?.(dur);
      },
      onEnd: () => (S.ende = true),
      onDrop: () => {
        S.weg = true;
        if (S.line) S.line.t = 0;
      },
    };
    if (z.wer !== 'studio') return void g.speech.say(wort(), z.wer, opts);
    // (der Gong des Sprachstudios klingt einmal je Runde)
    g.studio.inSzene(wort(), { ...opts, leise: this.gesagt.has('gong') });
    this.gesagt.add('gong');
  }

  untertitel(wer, text, dur) {
    const { ui } = this.g;
    if (wer === 'studio') return ui.studio(text, dur);
    return wer === 'adam' ? ui.adam(text, dur) : ui.adam(text, dur, SCHOENNBRUN.name);
  }

  /** Ist der Satz S zu Ende gesprochen (oder entfallen)? Eine Sprachausgabe, die kein Ende meldet, hält niemanden auf. */
  fertig(S) {
    if (S.ende || S.weg) return true;
    if (S.von === null) return false;
    const rest = S.von + S.dur - this.g.t;
    return rest <= -REDE.laenger || (rest <= 0 && !this.g.speech.pending?.(S.text));
  }

  // --- Texte ------------------------------------------------------------------------------------------------------

  /** Worum es geht: beim ersten Mal mit dem Kniff, sonst (und wenn schon gezogen wird) nur das Ziel. Ist es entschieden: nichts. */
  wetteText() {
    const R = this.R;
    if (!R || R.phase === 'fertig' || R.phase === 'ein') return null;
    const { ziel, sag } = R.w;
    return fillTemplate(KG_REDE.wette, { betrag: fmtEuro(R.stake), sag: R.bekannt || R.phase === 'ziehen' ? ziel : `${ziel} ${sag}` });
  }

  /** Wann zu drücken ist, mit der Taste des Geräts, wie man sie ausspricht. */
  regel() {
    const g = this.g;
    return fillTemplate(this.R.w.regel, { druck: g.touchUI ? 'Tippe' : `Drück ${tasteGesprochen('kaugummi', g.device)}` });
  }
}

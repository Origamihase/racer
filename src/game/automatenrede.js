// Was am Kaugummiautomaten gesprochen wird (der Eigentümer, 23.12.2026: „Bei der Szene für den Kaugummiautomaten wird
// leider nichts per Sprache erklärt“). Bis dahin standen Wette, Taste und Ausgang nur am Rand und im Chat, zu hören war
// höchstens „Schöner Automat. Automaten-TV?“. Jetzt erklärt das Sprachstudio, worum gewettet wird, wie man die Wette
// annimmt, was ein Scambetrug ist, wie es schneller geht und wie es ausging. Mini Adam sagt dazu, was Adam an echten
// Automaten gesagt hat.
//
// Belege (Wissensarchiv):
// - YouTube SCftwqZKT1U (Rosenmontag in Fulda, 12.02.2024) 1:34 „Kaugummiautomat haben wir hier“, 1:36 „Partypeople, es
//   geht los“, 1:37 „50 Cent sind hier schon mal drin“, 1:39 „Ich hab ein gutes Gefühl“, 1:40 „Es dreht sich gut. Es dreht
//   sich gut“, 1:42 „Es dreht sich gut, aber es ist nichts passiert“, 1:47 „Es ist ein Scambetrugsautomat“, 1:54
//   „Scambetrug direkt beim ersten Mal, Partypeople“, 1:57 „50 Cent komplett verschenkt. Wir gehen nochmal in die zweite
//   Runde, einfach nur des Spaßes wegen“, 2:17 „Okay, wir drehen nochmal“, 2:20 „Doppelter Scambetrug“.
// - YouTube t0DozIeITSU (Hameln, 09.03.2025) 28:39 „Nein, der Automat ist leer“, 28:44 „Bitte, bitte. Das war doch nur ein
//   Defekt“, 28:49 „Er ist immer noch leer“: für die rechte Säule in Alsfeld, aus der nie etwas kommt.
// - Wiki, 24.03.2022 (Dillich): „Ein Scambetrug liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen
//   werden kann“; gewettet wurde mit Kanalpunkten; gleich zu Beginn kamen zwei Kaugummis auf einmal. Die echten Automaten:
//   world/xxl/kaugummi.js.
//
// Gesprochen wird ein Satz nach dem anderen und neben den Ziehungen her. Nur an drei Stellen wartet die Runde
// (kaugummi.js KG), und nur, wenn man die Stimmen hört: bis die Wette vorgelesen ist, bei einer einzigen Ziehung bis man
// die Frage kennt, und bis der Ausgang zu hören ist. Hupe und K kürzen ab. Was erklärt ist, erklärt das Studio im selben
// Stream nicht noch einmal.
import { SCHOENNBRUN, VOICES, fillTemplate } from '../data.js';
import { fmtEuro, fmtCent } from '../util.js';
import { estimateSpeech } from '../speech.js';
import { hinweisTaste } from '../ui/controls.js';
import { KAMMER } from '../world/xxl/kaugummi.js';

/**
 * Takt der Sätze (Sekunden): auf – so lange nach K setzt Mini Adam ein (das Bild blendet gerade auf) · auftakt – so lange
 * darf dieser Satz auf jemanden warten, der noch ausredet, sonst ist gleich die Wette dran · pause – zwischen zwei Sätzen ·
 * laenger – so viel langsamer als geschätzt darf eine echte Stimme sein · prompt – so lange passt eine Reaktion auf eine
 * Ziehung noch, vor dem Ausgang nur noch schluss · frage – so lange vor dem Ende der Frage darf die einzige Ziehung der
 * ersten Wette beginnen (die Münze fällt, die Farbe kommt erst danach) · dreht – so lange nach der ersten Münze hat er den Dreh raus · hilfe – so lange
 * drückt im Geschicklichkeitsspiel niemand K, bis das Studio es noch einmal sagt · letzte – so viele Sekunden vor seinem
 * Ende zählt es an · ausgang – so lange ist der Ausgang zu hören, bevor Mini Adam wieder einsteigt.
 */
export const REDE = { auf: 0.5, auftakt: 2.4, pause: 0.25, laenger: 2.5, prompt: 2.5, schluss: 2, frage: 1, dreht: 3.2, hilfe: 3.5, letzte: 10, ausgang: 1.5 };

export const KG_REDE = {
  // --- Mini Adam (Belege im Kopf der Datei; {cent}, {betrag}: was der Automat hier kostet) ---
  ankunft: 'Kaugummiautomat haben wir hier.',
  nochmal: ['Wir gehen in die zweite Runde, einfach nur des Spaßes wegen.', 'Okay, wir drehen nochmal.'],
  los: 'Partypeople, es geht los!',
  gefuehl: 'Ich hab ein gutes Gefühl.',
  muenze: '{cent} Cent sind hier schon mal drin.',
  dreht: 'Es dreht sich gut. Es dreht sich gut.',
  scamErste: 'Scambetrug direkt beim ersten Mal, Partypeople!',
  scam: ['Es dreht sich gut, aber es ist nichts passiert.', 'Doppelter Scambetrug!', 'Es ist ein Scambetrugsautomat!'],
  leer: ['Nein, der Automat ist leer!', null, 'Bitte, bitte! Das war doch nur ein Defekt.', null, 'Er ist immer noch leer.'],
  verschenkt: '{betrag} komplett verschenkt.',
  // --- das Sprachstudio ---
  // die Wette: noch offen, von der Hupe schon angenommen, mit K gleich losgezogen ({frage}: KG_WETTEN sag)
  wette: '{name} wettet {betrag} auf Nein: {frage}',
  gilt: 'Die Wette gilt: {frage}',
  ohne: 'Der Chat wettet: {frage}',
  // (im Geschicklichkeitsspiel und beim ersten Mal: wie es geht; …Touch: für den Knopf auf dem Handy)
  mash: 'Jeder Druck auf {k} ist eine Ziehung.',
  mashTouch: 'Jedes Tippen auf den Knopf ist eine Ziehung.',
  hupe: 'Sagst du Ja? Dann hupe!',
  hilfe: 'Drück {k}, so schnell du kannst!',
  hilfeTouch: 'Tipp auf den Knopf, so schnell du kannst!',
  letzte: 'Noch zehn Sekunden!',
  saeule: 'Die rechte Säule ist kaputt, wie 2022 in Alsfeld.',
  doppelt: 'Zwei auf einmal, wie in Dillich!',
  gewonnen: '{bilanz}: Wette gewonnen! {name} zahlt {betrag}.',
  verloren: '{bilanz}: Wette verloren.',
  ja: '{bilanz}: Ja gewinnt!',
  nein: '{bilanz}: Nein gewinnt.',
};

/**
 * So nennt eine Stimme ein Satzzeichen, das auf der Taste steht (Belegung des Systems, etwa Dvorak): „Drück Punkt“ –
 * „Drück .“ spräche sie als Pause.
 */
const GESPROCHEN = { '.': 'Punkt', ',': 'Komma', ';': 'Semikolon', "'": 'Apostroph', '-': 'Bindestrich' };

/** An welchem echten Automaten Mini Adam steht (den aus Alsfeld erklärt das Studio, sobald aus ihm nichts kommt: saeule). */
const ECHT_SATZ = {
  gifhorn: 'Ein Automat bei La Famila, wie im Februar 2022.',
  dillich: 'Sieben Kammern, wie im März 2022 in Dillich.',
};

/**
 * Was das Sprachstudio neben den Ziehungen erklärt, jedes einmal je Stream und nur, solange nicht mehr als die Hälfte
 * gezogen ist (danach käme der Ausgang hinter der Erklärung her): wenn(R) – passt es, wenn es dran ist (R: Kaugummi.run)? ·
 * text(R) – der Satz ({k}: die Taste) · touch – seine Fassung für das Handy.
 */
export const ERKLAERT = [
  { id: 'schneller', wenn: (R) => !R.w.mash && R.fastUntil < 0, text: () => 'Mit {k} geht es schneller.', touch: 'Mit dem Knopf geht es schneller.' },
  { id: 'scambetrug', wenn: (R) => /Scambetrug/.test(R.w.sag) || (R.z.scam > 0 && !R.w.mash), text: () => 'Ein Scambetrug liegt vor, wenn nach der Münze nichts herauskommt.' },
  { id: 'echt', wenn: (R) => !!ECHT_SATZ[R.a.echt], text: (R) => ECHT_SATZ[R.a.echt] },
  { id: 'kanalpunkte', wenn: (R) => !R.accepted, text: () => 'Jetzt wettet der Chat unter sich, mit Kanalpunkten.' },
  { id: 'heft', wenn: (R) => !R.w.mash && R.items.length > 0, text: () => 'Alles Gezogene kommt ins Kaugummi-Heft.' },
];

const ZAHL = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn'];
const gross = (s) => s[0].toUpperCase() + s.slice(1);
/** „Kein einziger weißer Kaugummi“, „Nur ein …“, „Nur drei weiße Kaugummis“, ab ziel Stück „Fünf weiße Kaugummis“. */
const gezaehlt = (n, ziel, keiner, einer, viele) => (n >= ziel ? `${gross(ZAHL[n])} ${viele}` : n > 1 ? `Nur ${ZAHL[n]} ${viele}` : n ? `Nur ein ${einer}` : `Kein ${keiner}`);

/**
 * Was bei der Wette w herauskam (z: Stand der Ziehungen, KG_WETTEN), mit den Zahlen, die sie entschieden haben. ding: Name
 * des zuletzt Gezogenen („blauer Kaugummi“) für die Wette um eine einzige Ziehung.
 */
export function bilanz(w, z, ding = '') {
  if (w.nr === 1) return z.scam ? 'Scambetrug' : Object.values(z.farben)[0] > 1 ? `Zwei auf einmal, ${z.farben.rot ? 'beide rot' : 'aber kein roter'}` : `Ein ${ding}`;
  if (w.nr === 4) return gezaehlt(z.farben.weiss || 0, 5, 'einziger weißer Kaugummi', 'weißer Kaugummi', 'weiße Kaugummis');
  if (w.nr === 5) return z.scam ? 'Ein Scambetrug war dabei' : `${z.n >= w.n ? '' : 'Nur '}${z.n} Kaugummis in ${Math.min(w.secs, Math.max(1, Math.ceil(z.t)))} Sekunden`;
  if (w.nr === 6) return gezaehlt(z.farben.gelb || 0, 4, 'einziges gelbes Glibber-Spielzeug', 'gelbes Glibber-Spielzeug', 'gelbe Glibber-Spielzeuge');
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
    this.gesagt = new Set(); // was in dieser Runde schon dran war (id der Sätze; 'gong')
    this.erklaert = new Set(); // … und im ganzen Stream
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

  /** Liest das Studio gerade die Wette vor (scenes/kaugummi.js: Die Kamera schaut auf die Kammer, um die es geht)? */
  get liestWette() {
    return this.satz?.id === 'wette' && this.klingt(this.satz);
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
    const T = KG_REDE;
    const nr = this.runden++;
    const ab = this.g.t + REDE.auf;
    // (Automaten-TV wartet, bis es dran ist: Der Chat antwortet darauf)
    if (tv) this.warten.push({ wer: 'schoennbrun', id: 'tv', ab, text: () => tv.text, dann: tv.dann });
    else this.warten.push({ wer: 'adam', id: 'ankunft', ab, bis: ab + REDE.auftakt, text: () => (nr ? T.nochmal[Math.min(nr, T.nochmal.length) - 1] : T.ankunft) });
    this.warten.push({ wer: 'studio', id: 'wette', ab, text: () => this.wetteText() });
  }

  /** Die Wette steht am Rand: Beim ersten Mal sagt das Studio auch, wie man sie annimmt. */
  angebot() {
    const R = this.R;
    const T = KG_REDE;
    const offen = (id, text) => !this.erklaert.has(id) && this.warten.push({ wer: 'studio', id, text: () => (R.phase === 'angebot' ? text : null) });
    if (R.w.mash) offen('mash', this.taste(T.mash, T.mashTouch));
    offen('hupe', T.hupe);
  }

  /** Es wird gezogen: Mini Adam legt los, das Studio erklärt nebenher, was es noch nicht erklärt hat. */
  zieht() {
    const g = this.g;
    const R = this.R;
    const T = KG_REDE;
    const adam = (id, text) => this.warten.push({ wer: 'adam', id, text: () => text });
    // (bei einer einzigen Ziehung bleibt für Erklärungen keine Zeit)
    const neu = R.w.n > 1 ? ERKLAERT.filter((e) => !this.erklaert.has(e.id)) : [];
    // (geht die Wette um einen Scambetrug, sagt das Studio als Erstes, was das ist: Er kann schon in der ersten Ziehung stecken)
    const worum = !R.w.mash && neu.find((e) => e.id === 'scambetrug' && e.wenn(R));
    if (R.w.mash) adam('los', T.los);
    else if (!worum && (!R.accepted || (R.w.n > 1 && !neu.some((e) => e.wenn(R))))) adam('muenze', fillTemplate(T.muenze, { cent: Math.round(KAMMER[R.w.kammer].preis * 100) }));
    if (R.accepted) adam('gefuehl', T.gefuehl);
    if (worum) this.erklaere(worum);
    for (const e of neu) this.erklaere(e);
    if (R.w.n > 1 && !R.w.mash) this.warten.push({ wer: 'adam', id: 'dreht', ab: g.t + REDE.dreht, text: () => (R.z.scam || R.w.n - R.z.n < 4 ? null : T.dreht) });
  }

  /**
   * Das Studio erklärt e (ERKLAERT), sobald es dran ist. Im Geschicklichkeitsspiel gehen Hilfe und Countdown vor (anzaehlen):
   * Dort erklärt es erst, wenn klar ist, wer K drückt, und nur, was vor „Noch zehn Sekunden!“ zu Ende ist – oder danach.
   */
  erklaere(e) {
    const g = this.g;
    const R = this.R;
    if (this.erklaert.has(e.id) || this.warten.some((z) => z.id === e.id)) return;
    const text = () => (R.z.n < R.w.n / 2 && e.wenn(R) ? this.taste(e.text(R), e.touch) : null);
    const vorher = () => R.first + R.w.secs - REDE.letzte - g.t;
    const mash = { ab: g.t + REDE.hilfe + 0.5, passt: () => vorher() <= 0 || estimateSpeech(text() || '', VOICES.sprachstudio.rate) + REDE.pause <= vorher() };
    this.warten.push({ wer: 'studio', id: e.id, text, ...(R.w.mash ? mash : {}) });
  }

  /** Die Ziehung c ist fertig: ein Scambetrug, eine leere Säule oder zwei auf einmal sind einen Satz wert. */
  gezogen(c) {
    const T = KG_REDE;
    const { w, z } = this.R;
    if (c.doppelt && w.n > 1) this.prompt('studio', 'doppelt', T.doppelt);
    if (!c.scam) return;
    if (c.kaputt) {
      if (z.scam === 2) this.prompt('studio', 'saeule', T.saeule);
      else this.prompt('adam', 'scam', T.leer[z.scam - 1]);
      return;
    }
    this.prompt('adam', 'scam', z.n === 1 ? T.scamErste : T.scam[z.scam - 1]);
    // (passiert es in einer Runde, in der es nicht um ihn geht, erklärt das Studio ihn jetzt)
    this.erklaere(ERKLAERT.find((e) => e.id === 'scambetrug'));
  }

  /** Eine Reaktion: gleich nach dem laufenden Satz (und nach früheren Reaktionen) oder gar nicht mehr. */
  prompt(wer, id, text) {
    if (!text) return;
    const i = this.warten.findLastIndex((z) => z.prompt) + 1;
    this.warten.splice(i, 0, { wer, id, prompt: true, bis: this.g.t + REDE.prompt, text: () => text });
  }

  /** Der Ausgang steht fest (r: 'ja' | 'nein'; ding: Name des zuletzt Gezogenen): Das Studio sagt ihn an, alles andere entfällt. */
  ausgang(r, ding) {
    const g = this.g;
    const R = this.R;
    const T = KG_REDE;
    // (was Mini Adam zur entscheidenden Ziehung sagt, kommt noch davor – kam gar nichts heraus, die Summe)
    this.warten = this.warten.filter((z) => z.prompt);
    if (!R.items.length && R.pulls > 2) this.warten = [{ wer: 'adam', id: 'verschenkt', prompt: true, text: () => fillTemplate(T.verschenkt, { betrag: fmtCent(R.kosten) }) }];
    for (const z of this.warten) z.bis = Math.min(z.bis ?? Infinity, g.t + REDE.schluss);
    const vorlage = R.accepted ? (r === 'ja' ? T.gewonnen : T.verloren) : r === 'ja' ? T.ja : T.nein;
    const text = fillTemplate(vorlage, { bilanz: bilanz(R.w, R.z, ding), name: R.name, betrag: fmtEuro(R.stake) });
    // (kam die Wette nicht mehr dran – zweimal K, und die einzige Ziehung ist durch –, steht die Frage vor der Antwort)
    this.warten.push({ wer: 'studio', id: 'ausgang', text: () => (this.gesagt.has('wette') ? text : `${R.w.sag} ${text}`) });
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

  /** Ist zum Angebot alles gesagt und danach zeit Sekunden Gelegenheit zum Hupen? Ohne Ton: ja. */
  angebotDurch(zeit) {
    return !this.hoerbar || (!this.satz && !this.warten.length && this.g.t >= this.frei + zeit);
  }

  /** Weiß man, worum gewettet wird? (Bei einer einzigen Ziehung käme der Ausgang sonst vor der Frage.) Ohne Ton: ja. */
  wetteGesagt() {
    if (!this.hoerbar || !this.offen('wette')) return true;
    const S = this.satz;
    return S?.id === 'wette' && S.von !== null && this.g.t >= S.von + S.dur - REDE.frage;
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
    if (this.R.w.mash) this.anzaehlen();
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

  /** Im Geschicklichkeitsspiel: Drückt niemand K, sagt das Studio noch einmal, was zu tun ist; und es zählt das Ende an. */
  anzaehlen() {
    const R = this.R;
    const T = KG_REDE;
    if (R.phase !== 'ziehen' || R.first === null) return;
    const t = this.g.t - R.first;
    const einmal = (id, text) => {
      if (this.gesagt.has(id)) return;
      this.gesagt.add(id);
      if (text) this.prompt('studio', id, text);
    };
    if (t >= REDE.hilfe) einmal('hilfe', R.fastUntil < 0 && this.taste(T.hilfe, T.hilfeTouch));
    if (t >= R.w.secs - REDE.letzte) einmal('letzte', T.letzte);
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
    const S = { wer: z.wer, id: z.id, text: '', von: null, dur: 0, ende: false, weg: false, line: null };
    this.satz = S;
    // (ein Unterstrich in einem Namen steht im Untertitel, gesprochen wird er nicht)
    const wort = () => {
      zeile = this.satz === S ? z.text() : null;
      return zeile && zeile.replace(/_/g, ' ');
    };
    const opts = {
      scene: true,
      stale: z.bis === undefined ? Infinity : z.bis - g.t,
      wortlaut: wort,
      onStart: (dur, text) => {
        Object.assign(S, { von: g.t, dur, text });
        this.gesagt.add(z.id);
        if (z.wer === 'studio') this.erklaert.add(z.id);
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

  /** Die Wette, wie sie gerade steht: offen, angenommen, oder ohne Annahme begonnen. Ist sie entschieden, entfällt sie. */
  wetteText() {
    const R = this.R;
    const T = KG_REDE;
    if (!R || R.phase === 'fertig' || R.phase === 'ein') return null;
    const vorlage = R.accepted ? T.gilt : R.phase === 'ziehen' ? T.ohne : T.wette;
    return fillTemplate(vorlage, { name: R.name, betrag: fmtEuro(R.stake), frage: R.w.sag });
  }

  /** Ein Satz mit der Taste des Geräts ({k}); touch: seine Fassung für den Knopf auf dem Handy. */
  taste(text, touch) {
    const g = this.g;
    if (g.touchUI && touch) return touch;
    const k = hinweisTaste('kaugummi', g.device, true);
    return fillTemplate(text, { k: GESPROCHEN[k] ?? k });
  }
}

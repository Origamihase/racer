// Automaten-TV: Das Studio liest die Frage vor, Mini Adam zählt die laufende Ziehung.
// Der Tipp überspringt offene Erklärungen. Wer gerade spricht, redet in Ruhe aus.
// Die erste Runde erklärt die Kosten. Bei stummen Geräten läuft die Zeit ab Anzeige der Tafel.
//
// Belege für Mini Adams Ansagen:
// - YouTube QhYdlDH7rKw (TwitchCon Paris, 08.07.2023) 3:38 und 3:48, Zählen bei
//   der Kanalpunktewette auf zehn Würfe. „Nummer eins“, „Nummer vier“ als Muster.
// - YouTube SCftwqZKT1U (Fulda, 12.02.2024) 1:34, 1:42–1:57, 2:17, 2:20.
// - Wiki Dillich 24.03.2022: zwei auf einmal und „Scambetrug“ (bezahlt, nichts bekommen).
// - Wiki Alsfeld 12.02.2022: Die rechte Säule ist kaputt.
import { SCHOENNBRUN } from '../data.js';
import { fmtEuro } from '../util.js';
import { KAMMER, FARBE } from '../world/xxl/kaugummi.js';
import { ANZAHL, farbwort } from './kaugummiwetten.js';

export const REDE = { auf: 0.5, auftakt: 2.4, pause: 0.25, laenger: 2.5, prompt: 1.1, ausgang: 1.5 };

export const KG_REDE = {
  ankunft: 'Guckt mal, ein Kaugummiautomat!',
  nochmal: ['Wir gehen in die zweite Runde, einfach nur des Spaßes wegen.', 'Okay, wir drehen nochmal.'],
  scamErste: 'Nichts drin! Scambetrug direkt beim ersten Mal, Partypeople!',
  scam: ['Es dreht sich gut, aber es kommt nichts raus.', 'Wieder nichts. Doppelter Scambetrug!', 'Es ist ein Scambetrugsautomat!'],
  doppelt: 'Zwei Kaugummis auf einmal, zum Preis von einem!',
};

/** Eine Antwort für die Tafel und die Stimme, auch bei vorzeitiger Entscheidung. */
export function bilanz(w, z) {
  if (w.kaputt) return 'Nein! Die rechte Säule ist kaputt.';
  if (!w.farbe) return z.scam ? 'Ja! Scambetrug bei Zug ' + z.n + '.' : 'Nein! Kein Scambetrug.';
  const n = w.hat(z);
  if (!n) return 'Nein! Kein ' + farbwort(w.farbe) + ' Kaugummi dabei.';
  if (w.soll === 1) return 'Ja! ' + FARBE[w.farbe][0].toUpperCase() + FARBE[w.farbe].slice(1) + ' in Zug ' + z.n + '!';
  const was = ANZAHL[n] + ' ' + farbwort(w.farbe, n > 1) + (n === 1 ? ' Kaugummi' : ' Kaugummis');
  return (n >= w.soll ? 'Ja! Es sind ' : 'Nein! Nur ') + was + '.';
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
    this.zuletzt = null; // der letzte Untertitel der Szene, auch im Nachklang
    this.satz = null; // der laufende Satz: { wer, id, text, von, dur, ende, weg, line }
    this.frei = -Infinity; // wann der letzte Satz zu Ende war
    this.runden = 0;
    this.gesagt = new Set();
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
    const T = KG_REDE;
    const nr = this.runden++;
    const ab = this.g.t + REDE.auf;
    // (Automaten-TV wartet, bis es dran ist: Der Chat antwortet darauf)
    if (tv) this.warten.push({ wer: 'schoennbrun', id: 'tv', ab, text: () => tv.text, dann: tv.dann });
    else this.warten.push({ wer: 'adam', id: 'ankunft', ab, bis: ab + REDE.auftakt, text: () => (nr ? T.nochmal[Math.min(nr, T.nochmal.length) - 1] : T.ankunft) });
    this.warten.push({ wer: 'studio', id: 'wette', ab, text: () => this.wetteText() });
    // (die Erklärung der Kosten nur beim ersten Mal)
    if (!R.bekannt) this.warten.push({ wer: 'studio', id: 'regel', ab, text: () => (R.phase === 'aus' || R.phase === 'angebot' ? this.regel() : null) });
  }

  /** Ab jetzt passen die Ansagen vor der Wette nicht mehr. */
  zieht() {
    this.warten.length = 0;
  }

  // Die Nummer gehört nur zu diesem Zug. Eine hörbare Ansage behält ihren
  // Untertitel bis onEnd. Stumm gibt es keinen Grund, die alte Zahl zu zeigen.
  nummerVorbei() {
    const s = this.zuletzt;
    if (s?.id !== 'nummer') return;
    this.zuletzt = null;
    if (s.line && (s.ende || !this.hoerbar)) s.line.t = 0;
  }

  /** Nur die aktuelle Nummer vorlesen, auch wenn schneller gekurbelt als gesprochen wird. */
  gedrueckt(c) {
    this.nummerVorbei();
    const R = this.R;
    this.warten = this.warten.filter((z) => z.id !== 'nummer');
    this.prompt('adam', 'nummer', () => R.phase === 'ziehen' && R.letzte === c
      ? 'Nummer ' + (c.i === 1 ? 'eins' : ANZAHL[c.i]) + '.' : null);
  }

  gezogen(c) {
    if (c.doppelt) this.prompt('studio', 'doppelt', KG_REDE.doppelt);
    if (!c.scam || c.kaputt) return;
    const { z } = this.R;
    this.prompt('adam', 'scam', z.n === 1 ? KG_REDE.scamErste : KG_REDE.scam[Math.min(2, z.scam - 1)]);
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

  /** Keine veraltete Zahl mehr ansagen. Ohne eigenen Tipp gewinnt ausschließlich eine Chatseite. */
  ausgang(text) {
    this.nummerVorbei();
    const R = this.R;
    this.warten = this.warten.filter((z) => z.id === 'scam' || z.id === 'doppelt');
    const ergebnis = !R.tipp ? 'Die Kanalpunkte gehen an ' + (R.ergebnis === 'ja' ? 'Ja' : 'Nein') + '.'
      : R.geschafft ? 'Richtig getippt! ' + R.name + ' spendet ' + fmtEuro(R.stake) + '.' : 'Dein Tipp war leider falsch.';
    this.warten.push({ wer: 'studio', id: 'ausgang', text: () => text + ' ' + ergebnis });
  }

  /** Die Runde ist vorbei: Wer gerade spricht, redet aus; was noch wartet, entfällt. */
  endet() {
    this.nummerVorbei();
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
        // Sonst kommt nach einer kurzen Nummer die Begrüßung wieder zum Vorschein.
        if (this.zuletzt?.line) this.zuletzt.line.t = 0;
        this.zuletzt = S;
        S.line = this.untertitel(z.wer, zeile, dur + 0.8);
        z.dann?.(dur);
      },
      onEnd: () => {
        S.ende = true;
        if (z.id === 'nummer' && this.zuletzt !== S && S.line) S.line.t = 0;
      },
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


  wetteText() {
    const R = this.R;
    if (R?.phase !== 'aus' && R?.phase !== 'angebot') return null;
    return R.w.frage + ' Tippst du auf Ja oder Nein?';
  }

  regel() {
    const cent = Math.round(KAMMER[this.R.w.kammer].preis * 100);
    return 'Der Chat wettet mit Kanalpunkten. Du zahlst nur ' + cent + ' Cent pro Zug.';
  }
}

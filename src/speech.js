// Sprachausgabe (Web Speech API, deutsche Stimme): eine Warteschlange für alle Stimmen – OMI, Sprachstudio,
// Sprachdurchsagen, Mini Adam, Herr Schönnbrun. Es spricht immer nur einer, und keiner fällt einem anderen ins Wort
// (Besitzer, 09.12.2026: „Prüfe bitte, ob eine Sprachdurchsage eine andere Sprachdurchsage unterbricht, oder ob sie
// sauber über die Warteschlange verarbeitet wird. Bezieht sich die Sprachdurchsage auf ein aktuelles Event, soll sie
// höher priorisiert werden oder verfallen, wenn die Durchsage nicht halbwegs zeitnah abgespielt werden kann.“):
// Eine Folge BrunnenTV hat Vorrang vor allem (episode), was zu einem Ereignis gehört (priority: OMI, die Navi-Durchsage,
// Mini Adams Megafon) stellt sich vor den Rest, und jeder Satz, der zu lange warten musste, verfällt (STALE).
// Ohne Sprachausgabe läuft alles mit geschätzter Dauer weiter.
import { VOICES } from './data.js';
import { liesFanNamen } from './data-discord.js';
import { lautschrift, zahlAmSatzende, ziffern } from './lautschrift.js';
import { rufe } from './ui/errorbox.js';

/** Geschätzte Sprechdauer in Sekunden (rate: Tempo der Stimme, VOICES) – auch ohne Sprachausgabe und in Node. */
export function estimateSpeech(text, rate = 1) {
  return Math.max(1.2, text.length / 14 / rate);
}
/**
 * Mini Adam (BrunnenTV): die tiefste deutsche Männerstimme, die das Gerät hat – zuerst die bekannten tiefen
 * (Edge/Windows, macOS), dann jede, die sich männlich nennt; sonst die erste deutsche (tief gestimmt, VOICES).
 * (Code-Audit 11 R42-T1, 20.12.2026: Martin – die Männerstimme von iPhone, iPad und Mac neben Anna und Helena –, die
 * Windows-Stimmen aus Österreich und der Schweiz (Michael, Karsten, Edge: Jan) und die Männerstimmen von ChromeOS und
 * Android (Deutsch 3 und 4, de-de-x-deb/-deg) fehlten: Auf einem iPhone mit Anna, Helena und Martin sprach BrunnenTV
 * mit Helena, und Martin war die Studio-Frau. Herkunft der Namen und ihres Geschlechts: Stimmenliste von Readium Speech,
 * json/de.json – tools/testlauf3-test.mjs STIMMEN.)
 */
/** Männerstimmen, die nicht in DEEP_MALE vorn stehen (iPhone/Mac, Windows AT/CH, ChromeOS, Android): R42-T1. */
const WEITERE_MAENNER = [/Martin/i, /\bMichael\b/i, /Karsten/i, /\bJan\b/i, /Chrome OS Deutsch [34]\b/i, /de-de-x-de[bg]-/i];
const DEEP_MALE = [
  /Conrad/i, /Stefan/i, /Markus/i, /Christoph/i, /Bernd/i, /Ralf/i, /Klaus/i, /Killian/i, /Florian/i, /Yannick/i, /Viktor/i,
  /Kasper/i, /Jonas/i, ...WEITERE_MAENNER, /\bmale\b/i, /männlich/i,
];

/**
 * Das Sprachstudio spricht mit zwei Stimmen (Besitzer, 21.11.2026: „Das Sprachstudio soll eine weibliche und eine
 * männliche Stimme verwenden.“), abwechselnd Satz für Satz: zuerst die bekannten deutschen Frauen- und Männerstimmen
 * (Edge/Windows, macOS, Android, Chrome), dann jede, die sich so nennt.
 */
const FEMALE = [/Katja/i, /Amala/i, /Seraphina/i, /Petra/i, /Marlene/i, /Vicki/i, /Hedda/i, /Helena/i, /Anna/i, /Google Deutsch/i, /\bfemale\b/i, /weiblich/i];
const MALE = [/Killian/i, /Florian/i, /Conrad/i, /Stefan/i, /Markus/i, /Yannick/i, /Bernd/i, /Ralf/i, /Klaus/i, /Christoph/i, /Viktor/i, /Kasper/i, /Jonas/i, ...WEITERE_MAENNER, /\bmale\b/i, /männlich/i];
const isMale = (v) => MALE.some((re) => re.test(v.name));
/** Wer mit der Stimme von BrunnenTV spricht (VOICES): Mini Adam, sein Ruf „Schöner Brunnen!“, Herr Schönnbrun. */
export const BRUNNENTV = new Set(['adam', 'brunnen', 'schoennbrun']);
/** So viele Millisekunden nach cancel() wartet der nächste Satz (Chrome verschluckt sonst sein speak()). */
const CANCEL_GAP = 60;
/**
 * Die Uhr aller Zeitspannen der Sprachausgabe (Wartezeit, Frist, Abstand nach cancel, Sicherheitsnetz, Pause) in
 * Millisekunden: monoton wie die Zeitgeber, nie die Wanduhr. (Audit 9, Befund ZT8, 16.12.2026: Mit Date.now galt nach
 * dem Zurückstellen der Systemuhr jeder Satz als „gerade nach cancel()“ – pump verschob ihn alle 60 ms, und OMI, Studio
 * und Navi schwiegen, bis die Wanduhr aufgeholt hatte; ein Satz von vor dem Zurückstellen verfiel nie.)
 */
const jetzt = () => performance.now();
/** So viele Millisekunden wartet unlock, bis eine neue Geste es wieder versuchen darf (der leere Satz meldete sich nicht). */
const FREIGABE_WARTEN = 1000;
/**
 * Verlangt dieses Gerät speak() in einer Nutzer-Geste (unlock)? Das tun nur iPhone und iPad, dort aber in jedem Browser
 * (WebKit, SpeechSynthesis.cpp: PLATFORM(IOS_FAMILY)). Ihr Kennzeichen ist -webkit-touch-callout: Das kennt kein anderer,
 * auch Safari am Mac nicht, als der sich ein iPad ausgibt.
 */
const nurNachGeste = () => !!globalThis.CSS?.supports?.('-webkit-touch-callout', 'none') || /iP(hone|ad|od)/.test(globalThis.navigator?.userAgent ?? '');
/**
 * Eine Folge BrunnenTV gehört der Sprachausgabe allein (Besitzer, 21.11.2026: Sie beginnt sofort, ihre Sätze kommen der
 * Reihe nach und ohne Unterbrechung, alles andere wartet dahinter). polite: so viele Sekunden darf ein Satz, der beim
 * Beginn einer Folge spricht, noch zu Ende sprechen – dann endet er; stale: wer so lange (Sekunden seit say) hinter
 * einer Folge gewartet hat, ist veraltet und entfällt an ihrem Ende (opts.stale je Satz).
 */
export const EPISODE = { polite: 0.4, stale: 15 };
/**
 * So viele Sekunden darf ein Satz in der Warteschlange warten, wenn er selbst nichts sagt (opts.stale): wichtig – mit
 * Vorrang (priority), meist ein Ereignis, das bald vorbei ist; sonst – alle anderen (wie hinter einer Folge, EPISODE).
 * Wer länger wartet, verfällt still (onDrop), statt verspätet zu kommen. Was immer kommen muss (die Navi-Durchsage,
 * „Keine Gebote“), trägt stale: Infinity.
 */
export const STALE = { wichtig: 20, sonst: EPISODE.stale };
/** Höchstens so viele Sätze ohne Vorrang warten; wer dann noch kommt, wird gar nicht erst eingereiht (say gibt 0). */
export const QUEUE_MAX = 3;
/**
 * Gleich beginnt eine Folge BrunnenTV (folgeIn, das Spiel sagt, in wie vielen Sekunden etwa): Ein Satz, der bis dahin
 * nicht fertig wäre, beginnt gar nicht erst, sondern wartet – sonst spräche er in „Willkommen bei BrunnenTV“ hinein und
 * würde abgeschnitten (der Eigentümer, 19.12.2026: „OMI hat auch wieder in den Anfang von Brunnen TV rein gesprochen,
 * anstatt mit der Ansage zu warten.“). vorlauf: so viele Sekunden Luft zwischen Satzende und Folge; max: so lange
 * (Sekunden) hält ein Satz höchstens an (hält der Wagen am Ziel und bleibt doch nicht am Brunnen stehen).
 */
export const FOLGE_HALTEN = { vorlauf: 3, max: 30 };
/**
 * So viele Sekunden Pause liegen zwischen dem Ende eines Satzes und dem Beginn des nächsten (pump nach done; in einer
 * Folge BrunnenTV keine). Wer einen Satz hinter einem anderen einplant, rechnet sie mit (ziel.js exitZuSpaet).
 */
export const SATZ_PAUSE = 0.25;
/** So viel langsamer als geschätzt (estimateSpeech) sprechen echte Stimmen höchstens. */
export const SPEECH_SLACK = 1.35;
/**
 * So viele Sekunden (geschätzt) liest eine Netzstimme höchstens an einem Stück: „Google Deutsch“ in Chrome bricht ein
 * speak() nach etwa 14 s ab, ohne onend (readium.org/speech/docs/WebSpeech.html; der Fehler ist über zehn Jahre alt,
 * caktusgroup.com/blog/2025/11/03/the-halting-problem). Mit SPEECH_SLACK bleibt ein Stück darunter.
 */
export const STUECK = 10;
/** Das erste Stück von text für eine Netzstimme (STUECK): bis zu einem Satzende, sonst einem Komma, sonst einem Wort. */
export function stueck(text, rate = 1) {
  const max = Math.floor(STUECK * 14 * rate);
  if (text.length <= max) return text;
  for (const re of [/[.!?…][“”"]?\s+/g, /[,;:–]\s+/g, /\s+/g]) {
    let bis = 0;
    for (const m of text.slice(0, max).matchAll(re)) bis = m.index + m[0].length;
    if (bis > max / 4) return text.slice(0, bis);
  }
  return text.slice(0, max);
}
/**
 * So viele Sekunden nach ihrem Gong beginnt OMIs Satz (Game.say, opts.gong): omi ihr Satz, navi die Navi-Durchsage. Der
 * Gong klingt erst, wenn der Satz dran ist (pump) – wer einen Satz OMIs hinter einem anderen einplant, rechnet ihn mit
 * (ziel.js exitZuSpaet); früher als GONG.omi nach dem Einreihen kann auch eine Richtigstellung der Ausfahrt nicht
 * beginnen.
 */
export const GONG = { omi: 0.35, navi: 1.3 };
/** So viele Sekunden nach dem Ende seines Gongs beginnt ein Satz spätestens, auch wenn opts.gong.warte nie zurückruft. */
const GONG_NETZ = 1;
/** Tonhöhe der Studio-Stimmen, wenn das Gerät für eine von beiden keine passende Stimme hat: deutlich höher und tiefer. */
export const STUDIO_PITCH = { f: 1.0, m: 0.7 };

/**
 * So liest die Stimme einen Satz vor. Namen aus dem Chat haben Unterstriche, einer steht in Zierschrift da
 * (data-discord.js DISCORD_VIPS): Der Untertitel zeigt sie so, gesprochen wird der Name. Sonst heißt es „biber
 * Unterstrich bernd“, und aus jedem Zierbuchstaben wird seine Nummer oder gar nichts. (Code-Audit 11 R73-A6, 24.12.2026:
 * Nur das Sprachstudio und der Kaugummiautomat nahmen den Unterstrich heraus, OMIs „Das Naviziel wurde von biber_bernd
 * umgestellt“ und die Sprachdurchsagen nicht)
 * Dazu die Lautschrift für Wörter, die sie falsch liest, und die Zahl am Ende eines Satzes als Wort (lautschrift.js).
 */
export const aussprache = (text) =>
  lautschrift(zahlAmSatzende(liesFanNamen(text).replace(/[\u{1D400}-\u{1D7FF}]/gu, (zier) => zier.normalize('NFKC'))).replace(/_/g, ' '));

export class Speech {
  constructor() {
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    this.enabled = true;
    // Lautstärke aller Stimmen (OMI, Sprachstudio, Durchsagen, Ansagen): Gesamtregler mal Regler „Sprache“
    this.volume = 1;
    this.voices = [];
    this.queue = [];
    this.busy = false;
    this.current = null;
    // angehalten (Pause): Sicherheitsnetz des laufenden Satzes steht, der nächste wartet (pause); pausedAt: seit wann
    // (jetzt), in der Pause steht auch die Wartezeit der Sätze still
    this.paused = false;
    this.pausedAt = null;
    // wann (jetzt) zuletzt ein Satz abgebrochen wurde: Chrome verschluckt ein speak() gleich nach cancel() (pump)
    this.cancelAt = -Infinity;
    this.deferred = false;
    // eine Folge BrunnenTV läuft (episode): nur ihre Sätze sprechen, alles andere wartet
    this.inEpisode = false;
    // eine andere Szene läuft (Ladestopp, Kaugummiautomat: szene): nur ihre Sätze (opts.scene) beginnen
    this.inSzene = false;
    this.politeTimer = null;
    // in wie vielen Sekunden (etwa) eine Folge beginnt – setzt das Spiel (Game.folgeIn); fehlt es, wartet niemand darauf
    this.folgeIn = null;
    this.haltTimer = null;
    // läuft in der kleinen Pause nach einem Satz (SATZ_PAUSE, beginne): So lange beginnt nur, was zu einer Folge gehört
    this.satzPause = null;
    // wort(text): so klingt ein Satz, wenn er beginnt (beginne) – main.js setzt seiten (Linksverkehr: Seiten getauscht,
    // wie im Untertitel). Der Satz selbst bleibt in der Warteschlange, was der Aufrufer sagte: Sein Untertitel (onStart
    // bekommt ihn) tauscht die Oberfläche selbst, und opts.wortlaut gibt ihn ebenso ungetauscht. (Code-Audit 11 R44-O1,
    // 20.12.2026: main.js tauschte beim Einreihen – der Wortlaut eines Satzes kam ungetauscht aus der Stimme, „Die linke
    // Fahrspur ist freigeschaltet.“ unter dem Untertitel „Die rechte …“, und OMIs übrige Untertitel tauschten doppelt:
    // „Leitplanke links gestreift.“ unter der Stimme „… rechts …“.)
    this.wort = null;
    // zuSatz(zeigen, spricht) oder null: Was mit einem Satz erscheint (zeigen, sein onStart), bleibt, bis er wirklich zu
    // Ende ist (spricht). main.js setzt hier ui.js zuSatz ein, für die Untertitel
    this.zuSatz = null;
    // freigegeben (unlock, iPhone): true, oder seit wann (jetzt) der leere Satz unterwegs ist, oder null
    this.frei = null;
    this.freiU = null;
    if (this.supported) {
      const load = () => {
        const all = window.speechSynthesis.getVoices();
        // („de-DE“, auf Android „de_DE“, in Firefox dort „deu-DEU-f00“: readium.org/speech/docs/WebSpeech.html.
        // Code-Audit 11 R84-A208, 02.01.2027: Firefox auf Android hatte damit keine deutsche Stimme und blieb stumm)
        this.voices = all.filter((v) => /^(de|deu|ger)(-|_|$)/i.test(v.lang));
      };
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }
  }

  /**
   * Hört man, was gesprochen wird: eine deutsche Stimme auf dem Gerät, die Sprachausgabe an und nicht auf null gestellt?
   * Nur dann wartet eine Szene auf ihre Sätze (automatenrede.js) – sonst stünde sie für einen Untertitel still.
   */
  get hoerbar() {
    return this.supported && this.enabled && this.voices.length > 0 && this.volume > 0;
  }

  /**
   * Die Stimme zu einem Sprecher (VOICES). Wer nicht OMI ist, klingt nie wie sie (der Eigentümer: „Man sieht das
   * Megafon, hört aber OMI.“): Hat das Gerät mehr als eine deutsche Stimme, bekommt OMI ihre, und alle anderen nehmen
   * eine andere – auch Mini Adam, wenn keine tiefe Männerstimme da ist. Und BrunnenTV hat seine Stimme für sich (der
   * Besitzer am 08.12.2026: „BrunnenTV sollte die tiefste verfügbare männliche Stimme haben (Schöööner Brunnen). Das
   * Sprachstudio (und andere) sollte nicht die selbe Stimme verwenden.“): Mini Adam, sein Ruf und Herr Schönnbrun
   * (BRUNNENTV) sprechen mit der tiefsten Männerstimme des Geräts (DEEP_MALE), und niemand sonst nimmt sie, solange es
   * irgendeine andere gibt – auch wenn sie die einzige Männerstimme ist (dann spricht eine andere Stimme tiefer).
   */
  pickVoice(key) {
    if (!this.voices.length) return null;
    if (key === 'sprachstudio' || key === 'sprachstudioM') {
      const st = this.studioVoices();
      return key === 'sprachstudio' ? st.f : st.m;
    }
    const omi = key === 'board' ? null : this.pickVoice('board');
    // (OMI wählt zuerst, BrunnenTV danach ohne OMIs Stimme – OMI also ohne Rücksicht auf BrunnenTV)
    const tv = BRUNNENTV.has(key) || key === 'board' ? null : this.brunnenVoice();
    // frei: weder OMIs noch die von BrunnenTV; gibt es nur diese beiden, lieber OMIs (in anderer Höhe, VOICES)
    const tiers = [(v) => v !== omi && v !== tv, (v) => v !== tv, (v) => v !== omi];
    const pref = BRUNNENTV.has(key) ? DEEP_MALE : {
      board: [/Google Deutsch/i, /Anna/i, /Hedda/i, /Katja/i, /Petra/i, /Helena/i],
      kassandra: [/Anna/i, /Google Deutsch/i, /Katja/i, /Hedda/i],
      weronika: [/Hedda/i, /Petra/i, /Google Deutsch/i],
      karla: [/Katja/i, /Google Deutsch/i, /Anna/i],
      william: [/Stefan/i, /Markus/i, /Yannick/i, /Conrad/i, /Killian/i, /Florian/i, /Google Deutsch/i],
      // (Kevin, das Sprachdurchsagenkind: eine andere Stimme als seine Nachbarn, wo das Gerät eine hat; den Rest
      // machen Höhe und Tempo, VOICES)
      kevin: [/Petra/i, /Marlene/i, /Vicki/i, /Katja/i, /Google Deutsch/i],
      // am Stand auf dem Weihnachtsmarkt und im Laden antwortet eine Frau, wo das Gerät eine freie hat (Mini Adam daneben spricht tief)
      stand: [/Seraphina/i, /Amala/i, /Marlene/i, /Vicki/i, ...FEMALE],
      // (die Kellnerin bei Ed Debbie’s ebenso: nie dieselbe Stimme wie das Sprachstudio daneben, wo es mehrere gibt)
      kellnerin: [/Amala/i, /Marlene/i, /Vicki/i, /Petra/i, /Seraphina/i, ...FEMALE],
      // (in Gifhorn: die Kundin und die beiden Partypeople, eine Frau und ein Mann, wie sie dort stehen)
      mitarbeiterin: [/Seraphina/i, /Amala/i, /Vicki/i, /Petra/i, ...FEMALE],
      kundin: [/Hedda/i, /Petra/i, /Marlene/i, ...FEMALE],
      partypeople: [/Vicki/i, /Amala/i, /Katja/i, /Seraphina/i, ...FEMALE],
      partypeople2: [/Yannick/i, /Florian/i, /Killian/i, /Christoph/i, ...MALE, /Google Deutsch/i],
      // der Kunde an Kasse 2 in Königsbrunn: ein Mann, der nicht klingt wie Mini Adam neben ihm, wo es mehrere gibt
      baellemeister: [/Conrad/i, /Killian/i, /Christoph/i, ...MALE, /Google Deutsch/i],
      cowboy: [/Bernd/i, /Ralf/i, /Conrad/i, /Killian/i, ...MALE, /Google Deutsch/i],
      pilot: [/Christoph/i, /Yannick/i, /Killian/i, ...MALE, /Google Deutsch/i],
      // (am Stand mit den Glückskeksen in Speyer: drei Gäste, jeder mit einer anderen Stimme, wo das Gerät genug hat)
      keksfan: [/Yannick/i, /Florian/i, /Killian/i, ...MALE, /Google Deutsch/i],
      keksherr: [/Klaus/i, /Ralf/i, /Bernd/i, /Conrad/i, ...MALE, /Google Deutsch/i],
      keksfrau: [/Vicki/i, /Marlene/i, /Hedda/i, /Petra/i, ...FEMALE],
      katzenwirt: [/Florian/i, /Jonas/i, /Christoph/i, ...MALE, /Google Deutsch/i],
      kunde: [/Killian/i, /Christoph/i, /Yannick/i, /Conrad/i, ...MALE, /Google Deutsch/i],
      // der Hausmeister der Großfamilie: auch ein Mann, wo das Gerät mehrere hat, nicht derselbe
      hausmeister: [/Ralf/i, /Bernd/i, /Klaus/i, /Stefan/i, /Kasper/i, ...MALE, /Google Deutsch/i],
      // die Stadtpolizei im Abspann nach der Verhaftung (data.js STADTPOLIZEI): eine Männerstimme, wo es eine gibt –
      // zuerst die bekannten, dann jede, die MALE kennt. (Code-Audit 11 R43-D1, 20.12.2026: Die Liste kannte nur sechs
      // Namen; auf ChromeOS, Android, mit Martin am Mac oder Michael/Karsten unter Windows sprach die Stadtpolizei mit
      // einer Frauenstimme, obwohl neben BrunnenTV eine Männerstimme frei war.)
      stadtpolizei: [/Conrad/i, /Killian/i, /Markus/i, /Stefan/i, /Florian/i, /Yannick/i, ...MALE, /Google Deutsch/i],
    }[key] || [];
    for (const free of tiers) {
      for (const re of pref) {
        const v = this.voices.find((x) => re.test(x.name) && free(x));
        if (v) return v;
      }
      const v = this.voices.find(free);
      if (v) return v;
    }
    return this.voices[0];
  }

  /** Die Stimme von BrunnenTV (Mini Adam, sein Ruf, Herr Schönnbrun): die tiefste Männerstimme des Geräts. */
  brunnenVoice() {
    return this.pickVoice('adam');
  }

  /**
   * Die beiden Stimmen des Sprachstudios: die beste deutsche Frauenstimme (f, VOICES.sprachstudio) und die beste
   * Männerstimme (m, VOICES.sprachstudioM) des Geräts – nie OMIs und nie die von BrunnenTV (brunnenVoice), solange es
   * andere gibt. Ist die Stimme von BrunnenTV die einzige Männerstimme, spricht der Studio-Mann mit einer anderen Stimme
   * tiefer (STUDIO_PITCH); gibt es nur eine Stimme außer OMI und BrunnenTV, spricht sie beide Rollen deutlich höher und
   * tiefer. Ergebnis: { f, m, pf, pm } (Stimmen und ihre Tonhöhen).
   */
  studioVoices() {
    const pf0 = VOICES.sprachstudio.pitch;
    const pm0 = VOICES.sprachstudioM.pitch;
    if (!this.voices.length) return { f: null, m: null, pf: pf0, pm: pm0 };
    const omi = this.pickVoice('board');
    const adam = this.brunnenVoice();
    let pool = this.voices.filter((v) => v !== omi && v !== adam);
    // (nur OMI und BrunnenTV: lieber OMIs Stimme in anderer Höhe als die von BrunnenTV)
    if (!pool.length) pool = this.voices.filter((v) => v !== adam);
    if (!pool.length) pool = this.voices;
    const find = (prefs, list) => {
      for (const re of prefs) {
        const v = list.find((x) => re.test(x.name));
        if (v) return v;
      }
      return null;
    };
    const women = pool.filter((v) => !isMale(v));
    const f = find(FEMALE, women) || women[0] || pool[0];
    const rest = pool.filter((v) => v !== f);
    const m = find(MALE, rest) || rest[0] || f;
    // dieselbe Stimme für beide, oder keine echte Frau / kein echter Mann: über die Tonhöhe getrennt
    const pf = m === f || isMale(f) ? STUDIO_PITCH.f : pf0;
    const pm = m === f || !isMale(m) ? STUDIO_PITCH.m : pm0;
    return { f, m, pf, pm };
  }

  /** Tonhöhe eines Sprechers (VOICES; das Sprachstudio je nach seinen Stimmen, studioVoices). */
  pitchFor(key) {
    if (key === 'sprachstudio') return this.studioVoices().pf;
    if (key === 'sprachstudioM') return this.studioVoices().pm;
    return (VOICES[key] || VOICES.board).pitch;
  }

  /**
   * Text sprechen. opts: { episode, scene, gleich, dauer, priority, stale, restzeit, wortlaut, ziffernEinzeln, ersetzt, gong, onStart, onEnd, onDrop }
   * ziffernEinzeln: Nur die Stimme liest jede Ziffer einzeln vor. Im Untertitel bleibt der Sync-Code eine Zahl.
   * Gibt die geschätzte Dauer zurück, 0, wenn der Satz gar nicht erst in die Warteschlange kommt (QUEUE_MAX). Untertitel
   * zeigt der Aufrufer mit onStart(dur, text) (dann spricht der Satz wirklich) und nimmt sie mit onDrop wieder weg: Der
   * Satz wird nie oder nicht zu Ende gesprochen (verfallen, beim Beginn einer Folge abgebrochen, stopAll).
   * onEnd(ganz) meldet das Ende auch nach einem Abbruch (ganz ist dann false). Ohne Stimme gilt der Satz nach der
   * geschätzten Dauer als vollständig. Ein Stimmfehler beendet ihn, der Untertitel bleibt lesbar.
   * wortlaut: Der Satz bekommt seinen Wortlaut erst, wenn er dran ist (() => Text, oder null: er gilt nicht mehr und
   * entfällt, onDrop) – OMIs Richtigstellung einer Ausfahrt nennt so die Meter und den Plan von dann, nicht die vom
   * Einreihen. ersetzt: (laufender Satz) => wahr, wenn dieser Satz ihn berichtigt – dann endet er gleich (onDrop): Eine
   * Richtigstellung fällt nur dem Satz ins Wort, der nicht mehr stimmt (Audit 9, N2, 16.12.2026).
   * Niemand fällt einem anderen ins Wort: Ein neuer Satz wartet, bis der laufende fertig ist – nur eine Folge BrunnenTV
   * beginnt sofort (episode(true), höflich), ihre Sätze (episode) kommen vor allen anderen und der Reihe nach. scene: der
   * Satz gehört zur laufenden Szene (Ladestopp, Automat) und darf in ihr beginnen (szene).
   * gleich: gehört zum Satz, der gerade endet, und kommt vor allen, die schon warten (die Auflösung nach dem Countdown,
   * game/lava.js), außer vor denen mit priority, die danach zu spät kämen; mit priority und stale. dauer: so lange spricht er, wenn die Schätzung nach der Länge nicht stimmt.
   * restzeit: Sekunden bis zur letzten Gelegenheit für den Satz, beim Einordnen gegenüber gleich neu abgefragt.
   * Sie kann die Wartezeit für diesen Vergleich verkürzen. Wann der Satz verfällt, bestimmt weiterhin stale.
   * gong: { sec, ton, warte, weiter } – OMIs Gong (Game.say): Ist der Satz dran und gilt er (wortlaut), klingt ton (Gong,
   * Glocke, Miene), sec Sekunden später beginnt der Satz (warte(sec, fertig): auf der Uhr des Aufrufers, der Spielzeit);
   * so lange spricht niemand sonst. weiter() (falls da) entscheidet dann,
   * ob er noch beginnen darf – false: der Aufrufer hat ihn zurückgenommen (eine Szene begann, Game.say sayHeld), er
   * entfällt ohne onDrop. (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-s: Der Gong kommt erst
   * direkt vor dem Satz, nicht schon beim Einreihen – ein Satz, der beim Warten hinter einem anderen ungültig wird,
   * hinterlässt keinen Gong ohne Satz. Bis dahin klang der Gong in Game.say, und der Satz stellte sich erst danach an.)
   * priority: gehört zu einem Ereignis (OMI, die Navi-Durchsage, Mini Adams Megafon) – vor alle ohne Vorrang, unter sich
   * nach ihrer Frist (stale): wer am wenigsten Zeit hat, zuerst. stale: so viele Sekunden darf er warten, sonst verfällt er (STALE; Infinity: kommt immer).
   * (Bis 09.12.2026 brach jeder Satz OMIs den laufenden ab – eine gekaufte Durchsage, das Sprachstudio, eine Ausfahrt –
   * und warf alles Wartende ohne Vorrang aus der Warteschlange; die Sondenmessung tools/sprache-probe.mjs zählte in zwei
   * Stunden Stream 50 abgebrochene Sätze. Und veraltet war ein Satz nur am Ende einer Folge: Ein Tipp des Studios oder
   * eine Ansage mit „in 750 Metern“ kam auch zwanzig Sekunden zu spät noch.)
   */
  say(text, voiceKey = 'board', opts = {}) {
    const v = VOICES[voiceKey] || VOICES.board;
    const dur = opts.dauer ?? estimateSpeech(text, v.rate);
    const item = { text, voiceKey, opts, dur, at: this.pausedAt ?? jetzt() };
    const rank = (q) => (q.opts.episode ? 0 : q.opts.gleich ? 0.5 : q.opts.priority ? 1 : 2);
    const r = rank(item);
    this.prune();
    // (der Satz einer Szene kommt immer in die Schlange: Was vor ihm wartet, beginnt in ihr ohnehin nicht, szene)
    if (r === 2 && !opts.scene && this.queue.filter((q) => rank(q) === 2).length >= QUEUE_MAX) return 0;
    // hinter alle, die schon warten und höheren Rang haben; unter denen mit Vorrang kommt zuerst, wer am wenigsten Zeit
    // hat (die Ausfahrt in 750 Metern vor der Akku-Warnung, die Navi-Durchsage, die immer kommt, zuletzt), bei gleicher
    // Frist und ohne Vorrang der Reihe nach
    const due = (q) => q.at + this.staleOf(q) * 1000;
    // (gleich lässt vor, wessen Frist es sonst verstreichen ließe: Auf „Hey OMI, mir ist richtig kalt“ antwortete sie zuerst,
    // und bis dahin war der Wagen an der Ausfahrt, deren alte Ansage sie berichtigen wollte. Rüttel-Probe 4, 31.12.2026)
    const vorlauf = (q) => q.opts.gong?.sec || 0;
    const eilt = (q, vor) => {
      const rest = Math.min((due(q) - (this.pausedAt ?? jetzt())) / 1000, rufe(q.opts.restzeit, 'Sprache') ?? Infinity);
      return rest < vorlauf(vor) + vor.dur * SPEECH_SLACK + SATZ_PAUSE + vorlauf(q);
    };
    const zuerst = (q) => {
      const rq = rank(q);
      if (rq === 1 && r === 0.5) return eilt(q, item);
      if (rq === 0.5 && r === 1) return !eilt(item, q);
      return rq < r || (rq === r && (r !== 1 || due(q) <= due(item)));
    };
    let i = 0;
    while (i < this.queue.length && zuerst(this.queue[i])) i++;
    this.queue.splice(i, 0, item);
    // ein Satz der Folge: Was dann noch spricht und nicht zur Folge gehört, endet (wie beim Beginn der Folge, episode)
    const cur = this.current;
    if (opts.episode && cur && !cur.opts.episode) this.cancelCurrent(true);
    // eine Richtigstellung (opts.ersetzt): Spricht noch der Satz, den sie berichtigt, endet er – er stimmt nicht mehr
    else if (opts.ersetzt && cur && opts.ersetzt(cur)) this.cancelCurrent(true);
    this.pump();
    return dur;
  }

  /**
   * Ist der Satz text noch nicht gesagt: spricht er gerade, oder wartet er (auch hinter einer Folge)? Danach wartet der
   * Abspann eines Streams, der von selbst endet (Game.endNach): end() bricht mit stopAll ab, was dann noch spricht.
   */
  pending(text) {
    return this.current?.text === text || this.queue.some((q) => q.text === text);
  }

  /**
   * Was vom Satz text schon gesprochen ist, bis vor das Wort, bei dem die Stimme gerade ist (in ihrer Schreibweise,
   * aussprache). null: Er spricht nicht, oder die Stimme meldet ihre Wörter nicht (Netzstimmen in Chrome).
   */
  bisher(text) {
    const c = this.current;
    return c?.text === text && c.wort > 0 ? c.gesagt.slice(0, c.wort) : null;
  }

  /**
   * Der Satz text gilt nicht mehr: Wartet er, entfällt er; spricht er gerade, endet er jetzt (beides onDrop). Nur für
   * Sätze, die durch eine Handlung des Spielers falsch geworden sind – die Ansage eines Liedes, nachdem das Radio schon
   * weitergeschaltet wurde (Game.onRadio; der Eigentümer, 16.12.2026: „Ansage zur Wiederbelebung, aber dann kommt der
   * Song Bananensaft Boost“). Ein Satz, der nur warten muss, wird nie so abgebrochen.
   */
  withdraw(text) {
    const gone = this.queue.filter((q) => q.text === text);
    if (gone.length) {
      this.queue = this.queue.filter((q) => q.text !== text);
      for (const q of gone) rufe(q.opts.onDrop, 'Sprache');
    }
    if (this.current?.text === text) this.cancelCurrent(true);
  }

  /** Wie lange ein wartender Satz höchstens warten darf (Sekunden, opts.stale oder STALE). */
  staleOf(q) {
    if (q.opts.episode) return Infinity;
    return q.opts.stale ?? (q.opts.priority ? STALE.wichtig : STALE.sonst);
  }

  /** Was zu lange gewartet hat, verfällt (onDrop) – es käme nicht mehr halbwegs zeitnah. */
  prune() {
    // (in der Pause zählt die Wartezeit nur bis zu ihrem Beginn: pause)
    const now = this.paused ? this.pausedAt : jetzt();
    const gone = [];
    this.queue = this.queue.filter((q) => {
      const fresh = (q.again && this.inEpisode) || now - q.at <= this.staleOf(q) * 1000;
      if (!fresh) gone.push(q);
      return fresh;
    });
    for (const q of gone) rufe(q.opts.onDrop, 'Sprache');
  }

  /**
   * Eine Folge BrunnenTV beginnt (on) oder endet. Beginn: Was gerade spricht und kein Satz der Folge ist, endet höflich
   * – ist es in EPISODE.polite Sekunden fertig, darf es ausreden, sonst (und spätestens dann) endet es; was immer kommen
   * muss (stale: Infinity, etwa die Navi-Durchsage), stellt sich dann wieder an und kommt nach der Folge ganz. Was wartet,
   * bleibt hinten stehen. Ende: Veraltetes (STALE) entfällt, der Rest kommt der Reihe nach.
   */
  episode(on) {
    if (!!on === this.inEpisode) return;
    this.inEpisode = !!on;
    clearTimeout(this.politeTimer);
    this.politeTimer = null;
    if (on) {
      // (wer vor ihr gewartet hat, weil er nicht mehr fertig geworden wäre – vorFolge –, hätte sonst gesprochen, und die
      // Folge hätte ihn abgebrochen: Was danach noch gilt (nachFolge), kommt auch nach ihr ganz, seine Wartezeit beginnt
      // erst dann – wie cutForEpisode. Code-Audit 11 R34-D2: Bis dahin verfiel OMIs Akku-Warnung, die vor der Folge
      // wartete, in ihr nach STALE.wichtig Sekunden)
      for (const q of this.queue) {
        if (q.haltAb === undefined || q.opts.episode || !this.nachFolge(q)) continue;
        q.again = true;
        q.at = jetzt();
      }
      const c = this.current;
      if (!c || c.opts.episode) return;
      // (klingt gerade erst sein Gong, beginnt er nicht mehr: nachGong entscheidet jetzt, wie nach dem Gong)
      if (c.imGong) {
        this.nachGong(c);
        return;
      }
      this.hoeflich(c);
      return;
    }
    for (const q of this.queue) {
      if (!q.again) continue;
      q.again = false;
      q.at = jetzt();
    }
    this.prune();
    this.pump();
  }

  /**
   * In einer Folge spricht noch Satz c, der nicht zu ihr gehört (episode): Bleiben ihm mehr als EPISODE.polite Sekunden,
   * endet er jetzt, sonst darf er ausreden – und endet spätestens dann (politeTimer). In der Pause steht diese Uhr wie
   * sein Sicherheitsnetz (pause entscheidet nach „Weiter“ neu, aus start, das die Pause verschiebt). (Code-Audit 11
   * R35-D3, 20.12.2026: Der politeTimer lief in der Pause weiter und brach den angehaltenen Satz in ihr ab – eine
   * Navi-Durchsage, die ohne Pause 0,3 s später fertig gewesen wäre, kam nach der Folge noch einmal ganz.)
   */
  hoeflich(c) {
    clearTimeout(this.politeTimer);
    this.politeTimer = null;
    const now = this.paused ? this.pausedAt : jetzt();
    const left = (c.start ?? now) + c.dur * 1000 - now;
    if (left > EPISODE.polite * 1000) this.cutForEpisode(c);
    else if (!this.paused) {
      this.politeTimer = setTimeout(() => {
        this.politeTimer = null;
        if (this.current === c) this.cutForEpisode(c);
      }, Math.max(0, left));
    }
  }

  /**
   * Eine Szene außer BrunnenTV läuft (on: Ladestopp, Kaugummiautomat – Game.szeneTon) oder ist vorbei. Solange sie
   * läuft, beginnt nur ein Satz, der zu ihr gehört (opts.scene: OMIs „Ladestopp: …“, Herr Schönnbrun am Automaten); was
   * gerade spricht, redet aus (anders als bei einer Folge, episode), alles andere wartet dahinter und verfällt nach
   * seiner Frist (STALE) – was immer kommen muss (die Navi-Durchsage), kommt danach. (Code-Audit 11 R28-S1, 19.12.2026:
   * Was beim Beginn der Szene in der Warteschlange wartete, sprach in sie hinein – OMI „Ladestopp eingeplant: Ladesäule
   * in Alsfeld, in 0,2 Kilometern.“ an der Säule, die Navi-Durchsage zwischen Stecker und Popcorn, Megafon-Wünsche;
   * Game.say hielt nur zurück, was erst in der Szene kam, und R25-M1 nur Mini Adams Rufe.)
   * Was in der Szene wartet, verfällt, sobald seine Frist um ist (Game.szeneTon kommt in jedem Bild), nicht erst, wenn
   * wieder jemand spricht oder die Szene endet: Sein onDrop gibt etwa ein Lied im Autoradio frei, das auf seine Ansage
   * wartet (studio.radio, Frist 8 s). (Code-Audit 11 R29-D1, 19.12.2026: In einer Runde am Automaten ohne Herrn
   * Schönnbrun spricht niemand – die Ansage verfiel erst an ihrem Ende, und das Lied schwieg bis dahin.)
   */
  szene(on) {
    if (!!on === this.inSzene) {
      if (on && this.queue.length) this.prune();
      return;
    }
    this.inSzene = !!on;
    if (!on) {
      this.prune();
      this.pump();
    }
  }

  /**
   * Die Folge beginnt mitten in Satz c: Er endet. Muss er immer kommen (stale Infinity, die Navi-Durchsage) oder ist er
   * wichtig, ohne nur jetzt zu gelten (priority ohne eigenes stale: eine Akku-Warnung OMIs), kommt er nach der Folge
   * noch einmal ganz, vor allen anderen – wie das, was OMI in einer Szene sagen wollte (Game.sayHeld). Was nur jetzt
   * gilt (eine Ausfahrt, ein Blitzer) oder kein Ereignis ist (Studio, Durchsage), entfällt.
   */
  cutForEpisode(c) {
    this.cancelCurrent(true);
    if (!this.nachFolge(c)) return;
    let i = 0;
    while (i < this.queue.length && this.queue[i].opts.episode) i++;
    // (again: Seine Wartezeit beginnt erst, wenn die Folge vorbei ist)
    this.queue.splice(i, 0, { text: c.text, voiceKey: c.voiceKey, opts: c.opts, dur: c.dur, at: jetzt(), again: true });
  }

  /** Gilt Satz q auch nach einer Folge noch (muss immer kommen, oder wichtig ohne eigene Frist)? */
  nachFolge(q) {
    return this.staleOf(q) === Infinity || (!!q.opts.priority && q.opts.stale === undefined);
  }

  /**
   * Soll der nächste Satz q noch warten, weil gleich eine Folge beginnt und er bis dahin nicht fertig wäre (FOLGE_HALTEN)?
   * Ein Satz der Folge selbst wartet nie.
   */
  vorFolge(q) {
    if (q.opts.episode || !this.folgeIn) return false;
    const now = this.paused ? this.pausedAt : jetzt();
    q.haltAb ??= now;
    if (now - q.haltAb > FOLGE_HALTEN.max * 1000) return false;
    const bis = rufe(this.folgeIn, 'Sprache');
    // (ein Satz mit Gong braucht dessen Vorlauf dazu: opts.gong, Code-Audit 11 Antwort-s)
    const gong = q.opts.gong && !q.gongt ? q.opts.gong.sec || 0 : 0;
    return Number.isFinite(bis) && bis < q.dur + gong + FOLGE_HALTEN.vorlauf;
  }

  /** Der laufende Satz endet jetzt (dropped: nicht zu Ende gesprochen – sein Untertitel geht mit, onDrop). */
  cancelCurrent(dropped = false) {
    // erst loslassen, dann abbrechen: Meldet die Sprachausgabe den Abbruch gleich (onerror), findet er den Satz nicht
    // mehr – sonst endete er dort ein zweites Mal und ginge an onDrop vorbei
    const c = this.current;
    if (c?.timer) clearTimeout(c.timer);
    this.current = null;
    this.busy = false;
    if (this.supported) this.schweig();
    if (dropped) rufe(c?.opts.onDrop, 'Sprache');
    rufe(c?.opts.onEnd, 'Sprache', false);
    this.pump();
  }

  pump() {
    if (this.busy || this.paused || !this.queue.length || this.deferred) return;
    // während einer Folge spricht nur sie: alles andere wartet hinter ihr (episode)
    if (this.inEpisode && !this.queue[0].opts.episode) return;
    // gleich nach cancel() verschluckt Chrome den nächsten Satz (kein Ton, oft auch kein onend): einen Augenblick warten
    if (this.supported && this.enabled && jetzt() - this.cancelAt < CANCEL_GAP) {
      this.deferred = true;
      setTimeout(() => {
        this.deferred = false;
        this.pump();
      }, CANCEL_GAP);
      return;
    }
    // was zu lange gewartet hat, verfällt jetzt (prune), statt verspätet zu kommen
    this.prune();
    if (!this.queue.length || (this.inEpisode && !this.queue[0].opts.episode)) return;
    // (in einer anderen Szene beginnt nur ein Satz von ihr, auch wenn andere vor ihm warten: szene)
    const i = this.inSzene && !this.inEpisode ? this.queue.findIndex((q) => q.opts.scene) : 0;
    if (i < 0) return;
    // die kleine Pause nach dem letzten Satz gilt auch, wenn in ihr ein neuer dazukommt: Ihr Zeitgeber ruft pump noch
    // einmal. (Rüttel-Probe, 22.12.2026, Verschiebung 16: Kam in dieser Viertelsekunde eine Navi-Durchsage in die
    // Schlange, begann der Satz, der schon wartete, sofort – OMI klebte am Satz des Sprachstudios.)
    if (this.satzPause && !this.queue[i].opts.episode) return;
    // gleich beginnt eine Folge: Wer bis dahin nicht fertig wäre, wartet (und verfällt, wenn er zu lange wartet)
    if (this.vorFolge(this.queue[i])) {
      if (!this.haltTimer) {
        this.haltTimer = setTimeout(() => {
          this.haltTimer = null;
          this.pump();
        }, 250);
      }
      return;
    }
    const item = this.queue.splice(i, 1)[0];
    // (ein Satz mit opts.wortlaut steht erst jetzt fest; gilt er nicht mehr, entfällt er – vor seinem Gong –, und der
    // nächste ist dran)
    if (!this.fassen(item)) {
      this.pump();
      return;
    }
    // OMIs Gong klingt jetzt, direkt vor ihrem Satz (opts.gong); bis der Satz beginnt, gehört die Sprachausgabe ihm
    const g = item.opts.gong;
    if (g && !item.gongt) {
      item.gongt = true;
      rufe(g.ton, 'Sprache');
      if (g.sec > 0) {
        this.busy = true;
        this.current = item;
        item.imGong = true;
        // (die Spielzeit des Aufrufers, warte – Game.later, wie der Gong vorher –, sonst die eigene Uhr; dazu ein
        // Sicherheitsnetz, falls die Spielzeit steht: Nach dem Ende des Streams läuft game.later nicht mehr)
        const fertig = () => this.nachGong(item);
        if (g.warte) rufe(g.warte, 'Sprache', g.sec, fertig);
        this.arm(item, fertig, g.warte ? g.sec + GONG_NETZ : g.sec);
        return;
      }
      if (g.weiter && rufe(g.weiter, 'Sprache') === false) {
        this.pump();
        return;
      }
    }
    this.beginne(item);
  }

  /**
   * Der Satz item ist dran: Mit opts.wortlaut bekommt er jetzt seinen Wortlaut. Gibt false zurück, wenn er nicht mehr
   * gilt – dann ist er entfallen (onDrop).
   */
  fassen(item) {
    if (!item.opts.wortlaut) return true;
    const text = rufe(item.opts.wortlaut, 'Sprache');
    if (!text) {
      rufe(item.opts.onDrop, 'Sprache');
      return false;
    }
    const v = VOICES[item.voiceKey] || VOICES.board;
    item.text = text;
    item.dur = estimateSpeech(text, v.rate);
    return true;
  }

  /**
   * Der Gong des Satzes item ist verklungen (opts.gong): Jetzt beginnt er – mit dem Wortlaut von jetzt (die Meter einer
   * Ausfahrt). Hat der Aufrufer ihn zurückgenommen (weiter), entfällt er still; beginnt gerade eine Szene, in der er
   * nicht sprechen darf, stellt er sich vorn wieder an und bekommt nach ihr einen neuen Gong.
   */
  nachGong(item) {
    // (nur einmal: warte und das Sicherheitsnetz rufen beide)
    if (this.current !== item || !item.imGong) return;
    item.imGong = false;
    if (item.timer) clearTimeout(item.timer);
    item.timer = null;
    this.current = null;
    this.busy = false;
    const g = item.opts.gong;
    if (g.weiter && rufe(g.weiter, 'Sprache') === false) {
      this.pump();
      return;
    }
    // (eine Folge begann: wie ein Satz, den sie abbricht – was immer kommen muss, kommt nach ihr, cutForEpisode; eine
    // andere Szene: Er wartet vorn hinter ihr, nach seiner Frist, szene)
    if (this.inEpisode && !item.opts.episode) {
      if (this.staleOf(item) !== Infinity && !(item.opts.priority && item.opts.stale === undefined)) rufe(item.opts.onDrop, 'Sprache');
      else this.nochmal(item, true);
      this.pump();
      return;
    }
    if (this.inSzene && !this.inEpisode && !item.opts.scene) {
      this.nochmal(item, false);
      this.pump();
      return;
    }
    if (!this.fassen(item)) {
      this.pump();
      return;
    }
    this.beginne(item);
  }

  /** Der Satz item stellt sich vorn wieder an (hinter die Sätze einer Folge), mit neuem Gong; again: wie cutForEpisode. */
  nochmal(item, again) {
    let i = 0;
    while (i < this.queue.length && this.queue[i].opts.episode) i++;
    const neu = { text: item.text, voiceKey: item.voiceKey, opts: item.opts, dur: item.dur, at: again ? jetzt() : item.at };
    if (again) neu.again = true;
    this.queue.splice(i, 0, neu);
  }

  /** Der Satz item beginnt jetzt zu sprechen (Untertitel: onStart), bis er fertig ist (done) oder abgebrochen wird. */
  beginne(item) {
    this.busy = true;
    this.current = item;
    item.start = jetzt();
    // Die Rückrufe der Sätze (Untertitel, Spiel) gehen über rufe: Wirft einer, steht der Fehler im Kasten, und die
    // Warteschlange läuft weiter (Audit 9, Befund LF1, 16.12.2026: Ein Fehler in onStart flog aus pump, bevor der Satz
    // seine Uhr hatte – busy blieb stehen, und niemand sprach mehr bis zum nächsten Stream; einer in onDrop oder onEnd
    // ließ die übrigen Rückrufe und den nächsten Satz aus)
    const zeigen = () => rufe(item.opts.onStart, 'Sprache', item.dur, item.text);
    if (this.zuSatz) this.zuSatz(zeigen, () => this.current === item);
    else zeigen();
    const done = (ganz = true) => {
      if (this.current !== item) return;
      if (item.timer) clearTimeout(item.timer);
      this.current = null;
      this.busy = false;
      // eine kleine Pause zwischen zwei Sätzen – in einer Folge kommt ihr nächster Satz gleich (der Ruf, wenn der Gruß
      // etwas länger brauchte als geschätzt)
      clearTimeout(this.satzPause);
      this.satzPause = setTimeout(() => {
        this.satzPause = null;
        this.pump();
      }, this.queue[0]?.opts.episode ? 0 : SATZ_PAUSE * 1000);
      rufe(item.opts.onEnd, 'Sprache', ganz);
    };
    item.fertig = done;
    if (this.supported && this.enabled && this.voices.length) {
      // (so klingt er: im Linksverkehr mit getauschten Seiten, wort)
      let gesagt = (this.wort && rufe(this.wort, 'Sprache', item.text)) || item.text;
      // (der Sync-Code zuerst: „Gebt mir eine 1050.“ ist keine Zahl am Ende eines Satzes, sondern vier Ziffern)
      if (item.opts.ziffernEinzeln) gesagt = gesagt.replace(/\d+/g, ziffern);
      item.gesagt = aussprache(gesagt);
      if (this.lies(item)) return;
    }
    this.arm(item, done, item.dur);
  }

  /**
   * Die Stimme des Geräts liest den Satz item vor, ab Zeichen ab von item.gesagt (so, wie sie ihn spricht). Eine Netzstimme
   * bekommt einen langen Satz in Stücken (STUECK). Gibt false zurück, wenn das Gerät es verweigert. (Code-Audit 11
   * R84-A209, 02.01.2027: Die Ansage von Push Don’t Blush, 20 bis 25 s, endete auf Geräten, deren einzige deutsche Stimme
   * „Google Deutsch“ ist, nach 14 s, und bis zum Sicherheitsnetz schwieg alles.)
   */
  lies(item, ab = 0) {
    const v = VOICES[item.voiceKey] || VOICES.board;
    try {
      const voice = this.pickVoice(item.voiceKey);
      const rest = item.gesagt.slice(ab);
      const gesagt = voice?.localService === false ? stueck(rest, v.rate) : rest;
      const bis = ab + gesagt.length;
      const u = new SpeechSynthesisUtterance(gesagt);
      u.lang = 'de-DE';
      if (voice) u.voice = voice;
      u.pitch = this.pitchFor(item.voiceKey);
      u.rate = v.rate;
      u.volume = Math.max(0, Math.min(1, (v.volume ?? 1) * this.volume));
      u.onend = () => {
        if (bis >= item.gesagt.length) item.fertig();
        else if (this.current === item && item.u === u) this.liesWeiter(item, bis);
      };
      u.onerror = () => item.fertig(false);
      // festhalten, bis er fertig ist: Sammelt Chrome den Satz vorher ein, kommt sein onend nie, und die Warteschlange
      // stünde bis zum Sicherheitsnetz – der nächste Satz käme Sekunden zu spät
      item.u = u;
      // (ab wo und seit wann die Stimme liest, für die Pause: unterbrich)
      item.von = ab;
      item.seit = null;
      // speak() kann der Stimme um Sekunden voraus sein (Netzstimmen in Chrome). Erst ab dem
      // tatsächlichen Start zählt die Sprechdauer. Bei Ziffern und Namen kann sie deutlich länger
      // ausfallen. Solange neue Wörter kommen, bleiben wenigstens vier Sekunden bis zum Abbruch.
      // Manche Stimmen melden weder Start noch Wörter. Auch dann bleibt die Wartezeit begrenzt.
      // Gerechnet wird mit dem, was die Stimme sagt: Aus „1965“ in einem Namen wird „neunzehnhundertfünfundsechzig“.
      const sprechzeit = Math.max((item.dur * gesagt.length) / (item.gesagt.length || 1), estimateSpeech(gesagt, v.rate));
      const hakt = () => {
        if (this.current !== item) return;
        // (ein Stück meldet sein Ende nicht: weiter mit dem nächsten)
        if (bis < item.gesagt.length) {
          this.stimmeWeg(item);
          this.liesWeiter(item, bis);
        } else this.cancelCurrent();
      };
      let begonnen = false;
      let zeichen = -1;
      const fortschritt = (index) => {
        if (this.current !== item || index <= zeichen) return;
        zeichen = index;
        const zeit = begonnen ? 4 : 2 * sprechzeit + 4;
        begonnen = true;
        if ((item.due - jetzt()) / 1000 >= zeit) return;
        clearTimeout(item.timer);
        this.arm(item, hakt, zeit);
      };
      u.onstart = () => {
        item.seit ??= jetzt();
        fortschritt(0);
      };
      u.onboundary = (e) => {
        if (!Number.isInteger(e.charIndex) || e.charIndex >= gesagt.length) return;
        fortschritt(e.charIndex);
        item.wort = Math.max(item.wort ?? 0, ab + e.charIndex);
      };
      // Schon vor speak scharfstellen. Manche Stimmen melden sich synchron. Ohne Rückmeldung
      // bleibt der bisherige Schutz gegen eine festhängende Sprachausgabe erhalten.
      this.arm(item, hakt, sprechzeit + 4);
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) {
      clearTimeout(item.timer);
      item.u = null;
      return false; /* weiter ohne Ton */
    }
  }

  /** Die Stimme des Satzes item bricht ab, und was sie noch meldet, zählt nicht mehr. */
  stimmeWeg(item) {
    if (item.u) item.u.onstart = item.u.onboundary = item.u.onend = item.u.onerror = null;
    item.u = null;
    this.schweig();
  }

  /**
   * Die Pause beginnt mitten in Satz c: Seine Stimme verstummt, und c.ab merkt sich, wo sie danach weiterliest – am Anfang
   * des Satzteils, in dem sie gerade war. Wo sie war, sagen ihre Wörter (wort). Meldet sie keine, rechnet es die Zeit, seit
   * sie liest (seit), für die langsamste Stimme (SPEECH_SLACK) und eine Sekunde zu früh: Lieber hört man etwas zweimal, als
   * dass ein Wort fehlt. Und hat sie noch gar nicht angefangen, liest sie danach alles.
   */
  unterbrich(c) {
    const v = VOICES[c.voiceKey] || VOICES.board;
    const gelesen = c.seit === null ? 0 : ((jetzt() - c.seit) / 1000 / SPEECH_SLACK - 1) * 14 * v.rate;
    const wo = c.wort > c.von ? c.wort : c.von + gelesen;
    c.ab = c.von;
    for (const m of c.gesagt.matchAll(/[.!?…,;:–][“”"]?\s+/g)) {
      const i = m.index + m[0].length;
      if (i > c.ab && i <= wo && i < c.gesagt.length) c.ab = i;
    }
    this.stimmeWeg(c);
  }

  /**
   * Der laufende Satz c liest ab Zeichen ab weiter: nach der Pause (unterbrich) oder mit seinem nächsten Stück (lies). Sein
   * Beginn (start) rückt so, dass noch bleibt, was noch zu lesen ist (hoeflich).
   */
  liesWeiter(c, ab) {
    clearTimeout(c.timer);
    c.start = jetzt() - (c.dur * 1000 * ab) / (c.gesagt.length || 1);
    const los = () => {
      c.ab = undefined;
      if (!this.lies(c, ab)) c.fertig(false);
    };
    // (gleich nach cancel() verschluckt Chrome den nächsten Satz, pump; kommt in diesem Augenblick die Pause, gilt c.ab)
    const warte = CANCEL_GAP - (jetzt() - this.cancelAt);
    c.ab = ab;
    if (warte > 0) c.timer = setTimeout(los, warte);
    else los();
  }

  /** Uhr eines Satzes: done nach sec Sekunden (die Pause hält sie an). */
  arm(item, done, sec) {
    item.done = done;
    item.due = jetzt() + sec * 1000;
    item.timer = setTimeout(done, sec * 1000);
  }

  /**
   * iPhone/iPad (WebKit): Die Sprachausgabe spricht erst, wenn einmal speak() in einer Nutzer-Geste kam – vorher
   * verwirft sie jeden Satz still, ohne Ton und ohne Ereignis. main.js ruft das in jeder Geste (Tippen, Klick, Taste),
   * bis die Sprachausgabe sich gemeldet hat: ein leerer, stummer Satz an der Warteschlange vorbei – kein Untertitel, kein
   * onStart, der laufende Satz bleibt, und wartet einer, wartet der leere hinter ihm. (Audit 9, Befund BR2, 16.12.2026:
   * Das Spiel rief speak() nur aus der Spielschleife und aus Zeitgebern – auf dem iPhone blieben OMI, das Sprachstudio
   * und BrunnenTV stumm, und jeder Satz hielt die Warteschlange bis zum Sicherheitsnetz auf.)
   * Nur dort (nurNachGeste), nie anderswo: Chrome unter Linux lehnt einen leeren Satz ab („synthesis-failed“), und danach
   * bleibt jede Stimme stumm und meldet sich nicht mehr. (Code-Audit 11 R84-A215, 02.01.2027: Der leere Satz kam in jedem
   * Browser. Mit einem echten Sprachdienst am echten Chrome 158 war vom ganzen Spiel kein Wort zu hören.)
   */
  unlock() {
    if (!this.supported || this.frei === true) return;
    if (!nurNachGeste()) {
      this.frei = true;
      return;
    }
    // (einer zur Zeit; meldet er sich nicht – auf dem iPhone, wenn diese Geste nicht als Geste zählte –, darf es eine
    // spätere Geste nach FREIGABE_WARTEN wieder versuchen)
    if (this.frei !== null && jetzt() - this.frei < FREIGABE_WARTEN) return;
    try {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      u.onstart = u.onend = u.onerror = () => {
        this.frei = true;
        this.freiU = null;
      };
      // (festhalten, bis er sich meldet: Chrome sammelt einen Satz sonst ein, bevor onend kommt)
      this.freiU = u;
      this.frei = jetzt();
      window.speechSynthesis.speak(u);
    } catch (e) {
      /* egal */
    }
  }

  /** Die Stimme des Geräts bricht ab, was sie gerade spricht. */
  schweig() {
    try {
      window.speechSynthesis.cancel();
      this.cancelAt = jetzt();
    } catch (e) {
      /* egal */
    }
  }

  /**
   * Der Satz item verstummt, sein Untertitel läuft bis zu seinem geschätzten Ende weiter, wie bei jedem Satz ohne Stimme.
   * (Die Lautstärke bekommt ein Satz beim Beginn, danach ändert sie keine Sprachausgabe mehr: Wer in der Pause „Sprache“
   * oder „Gesamt“ auf null stellte, hörte den angehaltenen Satz danach laut zu Ende, eine Durchsage bis zu 20 s lang.
   * 30.12.2026)
   */
  verstumme(item) {
    clearTimeout(item.timer);
    item.ab = undefined;
    this.stimmeWeg(item);
    this.arm(item, item.fertig, Math.max(0, item.start + item.dur * 1000 - jetzt()) / 1000);
  }

  stopAll() {
    // was noch wartet, wird nie gesprochen: onDrop, wie say verspricht (Audit 10, Befund P5, 18.12.2026: stopAll warf die
    // Warteschlange ohne onDrop weg – die Ansage eines Liedes, das im Radio auf sie wartete, gab es nie frei, und es blieb
    // im neuen Stream bis RADIO.cueMax stumm; ebenso blieben Untertitel und Angebote stehen, die mit dem Satz gehen)
    const gone = this.queue;
    this.queue = [];
    for (const q of gone) rufe(q.opts.onDrop, 'Sprache');
    this.inEpisode = false;
    this.inSzene = false;
    clearTimeout(this.politeTimer);
    this.politeTimer = null;
    clearTimeout(this.satzPause);
    this.satzPause = null;
    // (… ebenso ein Satz, dessen Gong gerade klingt: Er hat noch nicht gesprochen. Code-Audit 11 R35-D2, 20.12.2026: Er
    // endete ohne onDrop, und sein Aufrufer hielt ihn für gesagt – OMIs Akku-Warnung, akku.js warned, kam nach „Sprache
    // aus“ bis zur nächsten Stufe nicht wieder)
    this.cancelCurrent(!!this.current?.imGong);
    // (Neustart oder Ende aus der Pause)
    this.pause(false);
  }

  /**
   * Pause (p true) oder weiter: Die Sprachausgabe hält mitten im Satz an, sein Sicherheitsnetz auch – sonst gälte er
   * während einer langen Pause als fertig, und der nächste Satz liefe in die angehaltene Sprachausgabe. Die Wartezeit
   * der Sätze in der Schlange steht ebenso still: Nach „Weiter“ kommt, was vor der Pause zeitnah gewesen wäre (Frist
   * stale), und was in der Pause dazukam, wartet erst ab dann. (Audit 8, Befund UT-3, 16.12.2026: Die Pause zählte mit
   * – danach verfielen die Ausfahrt-Ansage (Frist 4 s) und die Blitzer-Warnung (3 s) schon nach wenigen Sekunden
   * Pause, OMIs Warnungen und das Studio nach jeder längeren, obwohl Meter und Ereignis noch stimmten.)
   * Anhalten heißt hier: Der Satz bricht ab, und nach „Weiter“ liest die Stimme vom Anfang seines Satzteils weiter
   * (unterbrich, liesWeiter). pause() und resume() des Browsers ruft das Spiel nie, sie halten nur auf manchem Gerät, was
   * sie versprechen. (Code-Audit 11 R84-A207 und -A210, 02.01.2027. Android kennt keine Pause, sie beendet den Satz und
   * meldet nichts: Der Rest fehlte, und bis zum Sicherheitsnetz schwieg alles, bei einer Navi-Durchsage 28 s lang. Und
   * sprach beim Beginn der Pause gerade niemand, blieb in Chrome und Edge der erste Satz danach stumm: Ihr resume() tut ohne
   * laufenden Satz nichts, die Pause galt weiter. In Firefox unter Linux sprach die Stimme in der Pause zu Ende.)
   */
  pause(p) {
    if (!!p === this.paused) return;
    this.paused = !!p;
    const now = jetzt();
    if (p) this.pausedAt = now;
    else {
      const from = this.pausedAt ?? now;
      this.pausedAt = null;
      for (const q of this.queue) {
        q.at += now - Math.max(q.at, from);
        // (… und wie lange er schon vor einer Folge wartet, vorFolge: Die Pause zählt nicht als Warten auf sie.
        // Code-Audit 11 R34-D3: Nach einer langen Pause am Zielpunkt galt FOLGE_HALTEN.max als um, und der Satz sprach
        // in „Willkommen bei BrunnenTV“ hinein)
        if (q.haltAb !== undefined) q.haltAb += now - Math.max(q.haltAb, from);
      }
      // (auch der Beginn des laufenden Satzes: Wie viel von ihm noch bleibt, rechnet episode aus start)
      if (this.current && this.current.start !== undefined) this.current.start += now - from;
    }
    const c = this.current;
    if (p && c?.u) this.unterbrich(c);
    if (c?.ab !== undefined) {
      clearTimeout(c.timer);
      // (in einer Folge fängt er nicht noch einmal an: Was immer kommen muss, kommt nach ihr ganz, hoeflich)
      if (!p && this.volume <= 0) this.verstumme(c);
      else if (!p && (!this.inEpisode || c.opts.episode)) this.liesWeiter(c, c.ab);
    } else if (c?.timer) {
      clearTimeout(c.timer);
      if (p) c.left = Math.max(0, c.due - jetzt()) / 1000;
      else this.arm(c, c.done, c.left ?? 0);
    }
    // (ein Satz, der in einer Folge noch ausreden darf: Seine Frist steht in der Pause still, hoeflich)
    if (p) {
      clearTimeout(this.politeTimer);
      this.politeTimer = null;
    } else if (this.inEpisode && c && !c.opts.episode && !c.imGong) this.hoeflich(c);
    if (!p) this.pump();
  }
}

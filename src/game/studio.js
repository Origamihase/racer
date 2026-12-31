// Das Sprachstudio: die ruhige Stimme in Mini Adams Ohr. Es liest den Chat mit und sagt, wie er drauf ist (der einzige
// Weg, auf dem die heimliche Chat-Stimmung nach außen kommt), dankt für große Spenden, macht Kassensturz und begrüßt,
// wer neu im Chat Hallo sagt. Eine eigene Klasse mit eigenem Zustand; vom Spiel (Game, game.js) liest sie nur, was
// STUDIO_HOST nennt (die Prüfstände halten die Liste ehrlich: ansagen-test).
import { CHAT, STUDIO, STUDIO_ZITATE, viewerNameAt, fillTemplate } from '../data.js';
import { rand, chance, pick, fmtCent, fmtEuro } from '../util.js';
import { untag } from './parts/stream.js';

/**
 * Was das Studio vom Spiel liest oder aufruft (und sonst nichts): Spielzeit und Kasse, den Chat (für den Hallo-Satz
 * des Neuen und die Antwort darauf: later, mit dem Zufall des Chats), die Ökonomie (Stufe und Anlass) samt
 * Game.causeTrue, ob ein Satz gerade stimmt (Game.fits), ob ein Funkloch oder eine Szene läuft, ob der Wagen am Brunnen
 * zum Halt bremst (halt, navi) oder bald eine Folge beginnt (folgeIn), bis wann OMI spricht (und bis wann eine Durchsage
 * die Lücke freihält), die Sprachausgabe, Töne und den Untertitel.
 */
export const STUDIO_HOST = [
  't', 'oha', 'money', 'chat', 'chatLine', 'chatRnd', 'neuerName', 'later', 'eco', 'causeTrue', 'fits', 'funkloch', 'tv', 'charging',
  'voiceUntil', 'speech', 'audio', 'ui', 'automat', 'dsHold', 'halt', 'navi', 'folgeIn', 'stimmungWartet',
];

/**
 * Beginnt in weniger als so vielen Sekunden eine Folge BrunnenTV (Game.folgeIn), fängt das Studio keinen Satz mehr an:
 * Er käme nicht mehr zu Ende, bevor Mini Adam „Willkommen bei BrunnenTV“ sagt (Satz plus speech.js FOLGE_HALTEN).
 */
export const STUDIO_VOR_FOLGE = 12;

/**
 * Lob für ein Manöver (praise): so lange wartet es auf eine Lücke (wait), so viele Sekunden liegen zwischen zwei Loben
 * (gap); eine Erinnerung (remember) wartet bis zu memory Sekunden. Beides kommt frühestens pause Sekunden nach dem letzten
 * Satz des Studios und nach OMIs letztem Satz (wenn sie dem Studio ins Wort fiel, redet es nicht gleich wieder los).
 */
export const PRAISE = { wait: 10, gap: 45, memory: 60, pause: 4 };

/**
 * Derselbe Satz kommt höchstens alle sperre Sekunden (fünfmal je Stunde): beim Sprachstudio jeder Satz seiner Töpfe
 * (fresh; ein Dank oder Gruß mit Namen kommt trotzdem, mit der Vorlage, die am längsten her ist), bei OMI die Sätze, die oft kämen
 * (Game.sayFrisch: „Die linke Fahrspur ist freigeschaltet.“) und die zu Remplern und zu schnellen Kurven
 * (Game.schadenSatz). Ist kein Satz frisch, schweigt die Stimme lieber. Der
 * Eigentümer, 19.12.2026: „so oft soll keine Ansage wiederholt werden“ – gemessen waren bis dahin dieselben Einstiege
 * der Stimmungsansage je zwölfmal und die freigeschaltete Spur sechzehnmal je Stunde; „Wenn es so viele Wiederholungen
 * gibt, brauchen wir mehr Material aus dem Wissensarchiv.“ Die zu kleinen Töpfe sind seitdem mit belegten Sätzen
 * gefüllt (data.js STUDIO, „// belegt“). Denselben Anlass (why: „Das Tempo gefällt ihnen.“) nennt es höchstens alle
 * grund Sekunden – sonst sagt es nur, wie der Chat drauf ist; gemessen kam das Tempo vorher 17- bis 27-mal je Stunde
 * (Prüfstand taktgeber-test, Punkt 5).
 */
export const ANSAGE = { sperre: 720, grund: 300 };

/**
 * Eine Liste vorlesen (lies): pause – so viele Sekunden liegen zwischen zwei Sätzen · neu – kam länger niemand vom Studio zu
 * Wort (eine Folge, ein Ladestopp, OMI), sagt es vor dem nächsten Satz noch einmal, worum es geht.
 */
export const LISTE = { pause: 0.35, neu: 9 };

/**
 * Der Gong des Sprachstudios: ein leiser Zweiklang, damit man hört, dass jetzt nicht OMI spricht. Er gehört zum Satz
 * (speech.js opts.gong, sec 0: der Satz beginnt mit ihm) und klingt erst, wenn der Satz dran ist und gilt – wie OMIs Gong
 * (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-s). (Code-Audit 11 R42-T2, 20.12.2026: Er klang
 * beim Einreihen – mit R während einer Sprachdurchsage oder eines Satzes von OMI mitten in deren Satz, und verfiel die
 * Liedansage dahinter nach 8 s, blieb er ein Gong ohne Satz.) Auch der Abspann (main.js abspannAnsage) nimmt ihn.
 * audio: die Töne (das Studio gibt g.audio – das Spiel selbst reicht es nicht weiter, STUDIO_HOST; Code-Audit 11 R43-D2:
 * zweiklang(g) ließ ansagen-test durchfallen).
 */
export const zweiklang = (audio) => ({
  sec: 0,
  ton: () => {
    audio.tone?.(659.25, 0.16, 'sine', 0.05);
    audio.tone?.(523.25, 0.24, 'sine', 0.05, 0.13);
  },
});

/** Wer neu im Chat Hallo sagt, bekommt nach so vielen Sekunden Antwort von einem anderen Zuschauer (von … bis). */
const GRUSS_ZURUECK = { von: 3.5, bis: 7 };

/** Was der Satz aus dem Chat zitiert, steht dort ab Sekunden nach seinem Beginn, die nächste Zeile je alle Sekunden später (zitiere). */
const ZITAT = { ab: 0.2, alle: 0.6 };

/** So lange (Sekunden) darf ein Tipp aus dem Chat hinter anderen Stimmen warten, dann ist er veraltet (tipp). */
const TIPP_STALE = 6;

export class Studio {
  /** g: das Spiel (Game), von dem nur STUDIO_HOST benutzt wird. */
  constructor(g) {
    this.g = g;
    this.reset(0, 0);
  }

  /**
   * Neuer Stream. due: Sekunden bis zur ersten Stimmungsansage, greetIn: bis zum ersten Neuen im Chat (Game.start
   * würfelt beide an ihrer alten Stelle zwischen den anderen Ereignis-Uhren, damit der Zufall gleich bleibt).
   * last, moodT: wann es zuletzt sprach und zuletzt die Stimmung ansagte; trend: wohin sie gerade kippte; why: der
   * zuletzt genannte Anlass; extra: was es sonst noch loswerden will (Dank, „Alter!“, Kassensturz), extraT: wann
   * zuletzt; greet: wen es gleich begrüßt; mark: die nächste runde Summe für den Kassensturz; used: welche Sätze gerade
   * erst dran waren (fresh); voices: wie viele Sätze schon (die Stimmen wechseln sich ab); until: bis wann es spricht.
   */
  reset(due, greetIn) {
    this.due = due;
    this.greetIn = greetIn;
    this.last = -99;
    this.moodT = -99;
    this.trend = null;
    this.why = null;
    // wann jeder Anlass zuletzt genannt wurde (ANSAGE.grund)
    this.whyT = new Map();
    this.extra = null;
    this.extraT = -99;
    this.greet = null;
    this.mark = 500;
    this.used = {};
    // wann jeder feste Satz zuletzt dran war (fresh, ANSAGE)
    this.gesagt = new Map();
    this.voices = 0;
    this.satzBis = 0;
    this.radioBis = 0;
    // ein gelungenes Manöver, das es gleich lobt (praise), und wann es zuletzt eins gelobt hat
    this.cheer = null;
    this.cheerT = -99;
    // was es gerade Satz für Satz vorliest (lies)
    this.liste = null;
  }

  // Ein Lied kann schon hinter der Jobliste warten. Wird ein Satz früher
  // fertig, darf ein Senderwechsel seine alte Schätzung nicht zurückholen.
  get until() {
    return Math.max(this.satzBis, this.radioBis);
  }

  set until(bis) {
    this.satzBis = bis;
  }

  /** Die Uhren des Studios laufen mit den Ereignis-Uhren des Spiels (Game.update, gleich vor updateEvents). */
  countdown(dt) {
    this.due -= dt;
    this.greetIn -= dt;
  }

  /**
   * Die Stimmung ist deutlich umgeschlagen (Ökonomie, Ereignis 'level'; up: nach oben): Das Studio sagt es bald an,
   * frühestens eine halbe Minute nach der letzten Ansage, damit es bei einer Laune an der Kante nicht ständig hin und
   * her meldet.
   */
  turned(up) {
    this.trend = up ? 'up' : 'down';
    this.due = Math.min(this.due, Math.max(2.5, 30 - (this.g.t - this.moodT)));
  }

  /**
   * Eine Spende ging ein (Game.donate): Eine richtig große gibt das Studio gern weiter, sobald es Luft hat (die größte
   * zuerst) – und ab 100 € ruft es sofort „Alter!“, so wie das echte Sprachstudio.
   */
  donated(name, amount) {
    if (amount >= 50 && !(this.extra?.amount >= amount)) this.extra = { kind: amount >= 100 ? 'alter' : 'thanks', name, amount, until: this.g.t + 20 };
  }

  /**
   * Ein gelungenes Manöver (Game.onNearMiss, die neue Höchstgeschwindigkeit; der Eigentümer, 27.11.2026: „Das
   * Sprachstudio könnte es zB kommentieren“): kind knapp · serie (n Manöver kurz hintereinander) · tempo (kmh). Das
   * Lob kommt nur gleich (PRAISE.wait Sekunden, sonst ist der Moment vorbei) und nicht öfter als alle PRAISE.gap
   * Sekunden – eine Serie darf immer, denn die ist selten.
   */
  praise(kind, vars = {}) {
    const g = this.g;
    if (kind !== 'serie' && g.t - this.cheerT < PRAISE.gap) return;
    this.queueCheer({ kind, vars, pool: STUDIO.praise[kind], rank: kind === 'serie' ? 2 : 1, until: g.t + PRAISE.wait });
  }

  /**
   * Etwas, woran sich das Studio erinnert (game/gedaechtnis.js): text ist schon ausgefüllt. Es wartet länger auf eine
   * Lücke als ein Lob (wait, etwa bis eine Folge vorbei ist). Eine Serie geht ihm vor. Ein angekündigtes Zitat
   * hat dabei Vorrang vor beiläufigen Meldungen.
   */
  remember(text, wait = PRAISE.memory, rank = 1.5) {
    this.queueCheer({ text, rank, until: this.g.t + wait });
  }

  /** Das nächste Lob oder die nächste Erinnerung vormerken – ein wichtigeres, das noch wartet, bleibt (rank). */
  queueCheer(c) {
    const now = this.cheer;
    if (now && this.g.t < now.until && now.rank > c.rank) return;
    this.cheer = c;
  }

  /**
   * Ist das Studio gleich dran (die Stimmungsansage in s Sekunden fällig, ein „Alter!“ oder ein Lob wartet, oder es liest
   * eine Liste vor)? Eine Sprachdurchsage lässt ihm dann den Vortritt (game/parts/ereignisse.js dsQuiet).
   */
  soon(s) {
    // (auch ein wartendes Lob: Sonst nähme eine Durchsage ihm die Lücke. Und die Liste: Nach einer Szene war es lange genug
    // still für eine Durchsage, und sie kam vor „Weiter mit den fünf Jobs.“ Rüttel-Probe, 23.12.2026)
    return this.due <= s || this.extra?.kind === 'alter' || !!this.cheer || !!this.liste;
  }

  /**
   * OMI hat das Wort (Game.say): Das Studio fängt nichts Neues an, bis sie fertig ist; einen Satz, den es gerade
   * spricht, sagt es zu Ende, und OMI kommt gleich danach (speech.js say: niemand fällt einem anderen ins Wort).
   */
  hush() {
    const g = this.g;
    if (g.t >= this.until) return;
    // (ein Satz, den es gerade spricht, redet aus: OMI wartet in der Warteschlange davor, speech.js say – bis
    // 09.12.2026 brach er mitten im Wort ab)
    if (/^sprachstudio/.test(g.speech.current?.voiceKey || '')) return;
    this.until = g.t;
  }

  /**
   * Je Bild: Etwa einmal pro Minute und wenn die Stimmung deutlich umschlägt, sagt es, wie der Chat drauf ist – aber
   * nie, während OMI oder eine Sprachdurchsage zu hören ist. Dazwischen gibt es höchstens einmal etwas anderes weiter
   * (den Dank für eine große Spende, einen Kassensturz) und begrüßt, wer neu im Chat Hallo sagt.
   */
  update() {
    const g = this.g;
    // Kassensturz bei jeder runden Summe, und ab und zu ein Gruß an jemanden, der neu im Chat ist
    if (g.money >= this.mark) {
      const step = this.mark < 2000 ? 500 : 1000;
      this.extra = this.extra || { kind: 'total', ab: this.mark, until: g.t + 30 };
      this.mark = (Math.floor(g.money / step) + 1) * step;
    }
    if (this.greetIn <= 0) {
      this.greetIn = rand(150, 240);
      // wer neu ist, meldet sich erst im Chat – und das Sprachstudio begrüßt genau ihn, sobald es Luft hat
      if (!this.greet) {
        const name = g.neuerName();
        this.greet = { name, until: g.t + 40 };
        g.chat(g.chatLine(CHAT.newViewer), name);
        // … ein anderer Zuschauer schreibt ihm nach ein paar Sekunden zurück
        g.later(GRUSS_ZURUECK.von + (GRUSS_ZURUECK.bis - GRUSS_ZURUECK.von) * g.chatRnd(), () => {
          let n = Math.floor(g.chatRnd() * 9973);
          while (viewerNameAt(n) === name) n++;
          g.chat(g.chatLine(CHAT.willkommen), viewerNameAt(n));
        });
      }
    }
    // (Kassensturz: Zieht ein Rempler die Kasse wieder unter die runde Summe, entfällt er – „Zwischenstand: 52 €. Der Chat
    // ist heute großzügig.“ 24.12.2026)
    if (this.extra && (g.t > this.extra.until || g.money < this.extra.ab)) this.extra = null;
    if (this.greet && g.t > this.greet.until) this.greet = null;
    if (this.cheer && g.t > this.cheer.until) this.cheer = null;
    const x = this.extra;
    // Außer der Reihe nur mit Abstand: zur letzten Zugabe, zum letzten Satz und zur nächsten Stimmungsansage. Nur ein
    // „Alter!“ muss gleich raus, sobald niemand spricht – die Stimmungsansage wartet dann einen Moment (und hält auch
    // sonst ein paar Sekunden Abstand zum letzten Satz, etwa wenn die Stufe gleich nach einem Dank wechselt). Ein Gruß
    // wartet nicht auf die Pause zwischen den Zugaben: Der Neue hat ja schon Hallo gesagt.
    const alter = x?.kind === 'alter' && g.t - this.last > 3;
    // (liest es gerade eine Liste vor, kommt nur ein „Alter!“ dazwischen, alles andere danach: lies)
    if (this.liste && !alter) return void this.liesWeiter();
    // (wartet ein Lob fürs Manöver, wartet die Stimmungsansage: Das Lob gilt nur PRAISE.wait Sekunden, sie kann warten.
    // Bis 08.12.2026 nahm sie ihm oft die Lücke, und nur etwa jede dritte Serie wurde gelobt; gefunden von der Gegenprobe
    // der CI-Prüfung)
    const mood = !alter && !this.cheer && this.due <= 0 && g.t - this.last > 8;
    // ein Lob fürs Manöver gleich, sobald niemand spricht (der Moment ist schnell vorbei), vor Gruß und Zugabe
    const cheer = !alter && !mood && this.cheer && g.t - this.last > PRAISE.pause && g.t - g.voiceUntil > PRAISE.pause;
    const greet = !alter && !mood && !cheer && this.greet && g.t - this.last > 10 && this.due > 6;
    if (!alter && !mood && !cheer && !greet && !(x && g.t - this.extraT > 75 && g.t - this.last > 15 && this.due > 10)) return;
    // (in einer Szene – Folge, Ladestopp – schweigt das Studio und spricht danach; ebenso, während der Wagen am Brunnen zum
    // Halt bremst: Gleich beginnt die Folge und schnitte den Satz ab – gefunden von der Gegenprobe der CI-Prüfung vom
    // 08.12.2026, ein Gruß setzte ein Bild vor „Willkommen bei BrunnenTV“ ein)
    if (this.stumm()) return;
    // (gleich beginnt eine Folge, ein neuer Satz käme nicht mehr zu Ende: Das Studio hebt ihn sich auf, speech.js
    // FOLGE_HALTEN)
    if (g.folgeIn?.() < STUDIO_VOR_FOLGE) return;
    // Nur die Stimmung aufschieben. Die Uhr bleibt fällig, der Satz wird erst danach ausgewählt.
    if (mood && g.stimmungWartet?.()) return;
    let text;
    let kasse = null;
    // der Grund, den der Satz nennt (why), und seine Teile mit ihren Stichworten (roh): Beides muss noch stimmen, wenn der
    // Satz dran ist – sonst entfällt er
    let grundWhy = null;
    const roh = [];
    const neu = (list, key) => this.fresh(list, key, roh);
    if (mood) {
      // Woran es liegt, sagt es gern dazu: bei guter Laune das Schöne, bei schlechter den Kummer – und in der Mitte
      // das, was die Stimmung gerade dorthin gebracht hat.
      const lv = g.eco.level;
      const dir = lv > 2 ? 'up' : lv < 2 ? 'down' : this.trend;
      const frisch = (k) => !(g.t - (this.whyT.get(dir + k) ?? -Infinity) < ANSAGE.grund);
      let why = dir && chance(0.75) ? g.eco.why(dir, this.why, (k) => g.causeTrue(k) && frisch(k)) : null;
      if (lv === 2 && this.trend) text = neu(STUDIO.turn[this.trend], 'turn' + this.trend);
      else text = why ? neu(STUDIO.short[lv], 'short' + lv) : neu(STUDIO.levels[lv], 'level' + lv);
      // (war jeder Satz davon eben erst dran, nimmt es einen anderen zur selben Stufe, dann ohne Anlass dahinter. Bis
      // 23.12.2026 schwieg es stattdessen: Nach zwölf Minuten bester Laune waren alle elf langen Sätze dran gewesen, die
      // neun kurzen nicht. Rüttel-Probe, Verschiebung 301)
      if (text === null) {
        why = null;
        text = neu(STUDIO.levels[lv], 'level' + lv) ?? neu(STUDIO.short[lv], 'short' + lv);
      }
      this.trend = null;
      this.moodT = g.t;
      this.due = rand(52, 72);
      // (war jeder Satz dieser Stufe eben erst dran, schweigt es diesmal: ANSAGE)
      if (text === null) return;
      const grund = why ? neu(STUDIO.why[dir][why], dir + why) : null;
      if (grund) {
        text += ' ' + grund;
        grundWhy = why;
        this.why = why;
        this.whyT.set(dir + why, g.t);
      }
    } else if (cheer) {
      const c = this.cheer;
      const satz = c.text || neu(c.pool, 'praise' + c.kind);
      this.cheer = null;
      if (satz === null) return;
      text = c.text || fillTemplate(satz, c.vars);
      this.cheerT = g.t;
      // (die Stimmungsansage wartet danach einen Moment, damit nicht Satz an Satz kommt)
      this.due = Math.max(this.due, 10);
    } else if (greet) {
      text = fillTemplate(neu(STUDIO.greet, 'greet'), { name: this.greet.name });
      this.greet = null;
    } else {
      this.extra = null;
      this.extraT = g.t;
      if (alter) {
        text = fillTemplate(neu(STUDIO.alter, 'alter'), { name: x.name, betrag: fmtCent(x.amount) });
        this.due = Math.max(this.due, 12);
      } else if (x.kind === 'thanks') text = fillTemplate(neu(STUDIO.thanks, 'thanks'), { name: x.name, betrag: fmtCent(x.amount) });
      else {
        const vorlage = neu(STUDIO.total, 'total');
        kasse = () => fillTemplate(vorlage, { summe: fmtEuro(Math.floor(g.money)) });
        text = kasse();
      }
    }
    let line = null;
    // (wartet der Satz und fährt Mini Adam inzwischen wieder 200, sagt niemand mehr „Sie gähnen und wollen Tempo“:
    // wortlaut prüft den Grund, wenn der Satz dran ist – der Eigentümer, 19.12.2026: „Solche Meldungen sollen in der
    // Warteschlange verfallen, wenn sie nicht mehr gültig sind.“)
    // (ebenso die Stichworte. Code-Audit 11 R73-A3, 24.12.2026: „Die wollen die linke Spur sehen.“ kam sechs Sekunden,
    // nachdem sie wieder zu war. Wer dem Satz folgte, fuhr ohne Freischaltung links und zahlte Strafe)
    const wortlaut = () => {
      if (g.funkloch > 0 || (grundWhy && !g.causeTrue(grundWhy)) || !roh.every((l) => g.fits(l))) return null;
      if (!kasse) return text;
      if (g.t > x.until || g.money < x.ab) return null;
      text = kasse();
      return text;
    };
    // Nur wenn genau diese große Spende vorgelesen wurde, erst nach dem letzten Wort. onEnd folgt auch auf onDrop.
    // Ein Funkloch kann erst in der Satzpause beginnen. Entfällt der Satz, darf das Radio wieder laut sein.
    let bis;
    let antwort = !mood && !cheer && !greet && x?.amount >= 100;
    const dur = g.speech.say(text, this.voice(), {
      wortlaut, gong: zweiklang(g.audio),
      onStart: (d) => {
        line = g.ui.studio(text, d + 0.8);
        this.zitiere(text);
      },
      onDrop: () => {
        antwort = false;
        if (this.satzBis === bis) this.satzBis = g.t;
        if (line) line.t = 0;
      },
      onEnd: (ganz = true) => { if (antwort && ganz) g.oha?.merke('spende'); },
    });
    this.last = g.t;
    bis = g.t + dur + 0.8;
    this.until = bis;
  }

  /**
   * Was der Satz aus dem Chat zitiert oder zählt, schreibt dort gerade jemand (STUDIO_ZITATE): jede Zeile einer, von dem in
   * diesem Stream noch nichts kam (so passt auch „Bin zum ersten Mal hier“ und „Sonst lese ich hier nur still mit“). Die Namen
   * kommen aus dem Zufall des Chats: Der übrige Stream bleibt, wie er war.
   */
  zitiere(text) {
    const g = this.g;
    const zeilen = STUDIO_ZITATE.filter(([stueck]) => text.includes(stueck)).flatMap(([, ...z]) => z);
    if (!zeilen.length) return;
    const n = Math.floor(g.chatRnd() * 9973);
    zeilen.forEach((z, i) => g.later(ZITAT.ab + ZITAT.alle * i, () => g.chat(g.chatLine([z]), g.neuerName(viewerNameAt(n + i)))));
  }

  /** Schweigt das Studio jetzt: in einer Szene, im Funkloch, beim Halt am Brunnen, oder weil noch jemand spricht? */
  stumm() {
    const g = this.g;
    return !!(g.funkloch > 0 || g.tv || g.charging || g.automat || g.halt || g.navi.stopping || g.t < g.voiceUntil + 0.6 || g.t < this.until || g.t < (g.dsHold || 0) || g.speech.busy || g.speech.queue.length);
  }

  /**
   * Eine Liste vorlesen, Satz für Satz mit beiden Stimmen im Wechsel (der Eigentümer, 23.12.2026: „Es wäre schön, wenn das
   * Sprachstudio die 5 Jobs der aktuellen Fahrt vorliest.“ – StreamPart fiveVorlesen). saetze: je Satz () => Text, gefragt,
   * wenn er dran ist (null: entfällt) · weiter: () => Text nach einer längeren Unterbrechung (LISTE.neu) · gilt(): solange
   * wahr, sonst ist die Liste hinfällig · fertig(): wenn der letzte Satz verklungen ist.
   * Der nächste Satz stellt sich erst an, wenn niemand mehr spricht: OMI kommt also zwischen zwei Sätzen zu Wort. In einer
   * Szene und im Funkloch wartet die Liste, und ein Satz, den eine Folge abbricht, kommt danach noch einmal ganz. Bis sie
   * durch ist, warten das übrige Studio (nur ein „Alter!“ nicht) und die Sprachdurchsagen (soon).
   */
  lies({ saetze, weiter, gilt, fertig }) {
    this.liste = { saetze, weiter, gilt, fertig, i: 0, ende: 0 };
  }

  /** Je Bild, solange eine Liste offen ist (lies): der nächste Satz, sobald niemand spricht. */
  liesWeiter() {
    const g = this.g;
    const L = this.liste;
    if (!L.gilt()) {
      this.liste = null;
      return;
    }
    if (this.stumm()) return;
    if (L.i >= L.saetze.length) {
      this.liste = null;
      // (die Stimmungsansage kommt nicht gleich hinterher)
      this.due = Math.max(this.due, 10);
      L.fertig?.();
      return;
    }
    // (gleich beginnt eine Folge: Der Satz käme nicht mehr zu Ende, er wartet bis nach ihr)
    if (g.folgeIn?.() < STUDIO_VOR_FOLGE) return;
    const i = L.i;
    const ende = L.ende;
    let bis;
    const wieder = i > 0 && g.t - L.ende > LISTE.neu;
    const satz = wieder ? L.weiter : L.saetze[i];
    const text = satz();
    if (!text) {
      L.i++;
      return;
    }
    let line = null;
    const dur = g.speech.say(text, this.voice(), {
      wortlaut: () => (g.funkloch > 0 || this.liste !== L || !L.gilt() ? null : satz()),
      // (der Gong nur, wo das Studio neu ansetzt, nicht vor jedem Satz)
      ...(i === 0 || wieder ? { gong: zweiklang(g.audio) } : {}),
      onStart: (d, t = text) => {
        if (!wieder) L.i = i + 1;
        line = g.ui.studio(t, d + 0.8);
      },
      // (schneller gesprochen als geschätzt: Der nächste wartet nicht länger als die Pause)
      onEnd: () => this.liste === L && this.satzBis === bis && (this.satzBis = Math.min(bis, g.t + LISTE.pause)),
      onDrop: () => {
        if (line) line.t = 0;
        L.i = i;
        L.ende = ende;
        if (this.satzBis === bis) this.satzBis = g.t;
      },
    });
    this.last = g.t;
    bis = g.t + dur + LISTE.pause;
    this.until = bis;
    L.ende = bis;
  }

  /**
   * Eine Durchsage, die immer kommt (STUDIO.keineGebote): mit Vorrang, nie veraltet in der Warteschlange, groß wie die
   * Navi-Durchsage. Gibt zurück, wie lange sie dauert (s, geschätzt) – spricht gerade jemand, kommt sie erst danach,
   * darum wartet der Abspann auf die Sprachausgabe selbst (Game.endNach; Audit 8, Befund SZ2, 16.12.2026).
   */
  announce(text) {
    const g = this.g;
    let line = null;
    // (scene: Sie spricht auch in einem Ladestopp oder am Automaten – lief das Bieterfenster dort ab, endet mit dem
    // Stream auch die Szene, und sie wartete sonst bis zum Abspann vergeblich, speech.js szene, Code-Audit 11 R28-S1)
    const dur = g.speech.say(text, this.voice(), { priority: true, stale: Infinity, scene: true, gong: zweiklang(g.audio), onStart: (d) => (line = g.ui.studioDurchsage(text, d + 1.5)), onDrop: () => line && (line.t = 0) });
    this.last = g.t;
    this.until = g.t + dur + 0.8;
    return dur;
  }

  /**
   * Ein Satz des Studios in einer Szene außer BrunnenTV: Er gehört zu ihr und darf in ihr beginnen (speech.js scene). Was
   * am Kaugummiautomaten erklärt wird und wann, weiß automatenrede.js. leise: ohne den Zweiklang (ihr erster Satz hatte
   * ihn schon). opts: wie speech.say. Gibt zurück, wie lange der Satz dauert (s, geschätzt).
   */
  inSzene(text, { leise = false, ...opts } = {}) {
    const g = this.g;
    const dur = g.speech.say(text, this.voice(), { scene: true, ...(leise ? {} : { gong: zweiklang(g.audio) }), ...opts });
    this.last = g.t;
    this.until = g.t + dur + 0.8;
    return dur;
  }

  /**
   * Ein Tipp aus dem Chat, den das Studio gleich vorliest (der Besitzer, 01.12.2026: „Zusätzlich soll das Sprachstudio
   * den Chat-Tipp vorlesen“ – der Kaugummiautomat vorn, game/kaugummi.js tickTipp). Er gilt nur kurz: Spricht gerade
   * jemand, wäre der Wagen vorbei, bis er dran ist – dann bleibt er im Chat; wartet er doch einmal (eine Stimme setzt
   * gleichzeitig ein), entfällt er nach TIPP_STALE Sekunden. In einer Szene (Folge, Ladestopp, Runde am Automaten) und
   * im Funkloch schweigt das Studio. wortlaut prüft unmittelbar vor dem Gong, ob der Tipp noch stimmt
   * und wie viel vom Satz noch hineinpasst.
   */
  tipp(text, wortlaut) {
    const g = this.g;
    if (g.funkloch > 0 || g.tv || g.charging || g.automat) return 0;
    // spricht gerade jemand (OMI, eine Durchsage, das Studio selbst), käme der Tipp zu spät: dann steht er nur im Chat
    if (g.t < g.voiceUntil + 0.3 || g.t < this.until || g.t < (g.dsHold || 0) || g.speech.busy || g.speech.queue.length) return 0;
    // und nie vor etwas, das das Studio ohnehin gleich sagen will (Stimmung, Lob, Gruß, Dank): Der Tipp schiebt nichts
    // auf, er passt nur in eine Lücke
    if (this.due < 10 || this.cheer || this.greet || this.extra) return 0;
    let line = null;
    const onStart = (d, satz = text) => {
      this.last = g.t;
      this.until = g.t + d + 0.8;
      line = g.ui.studio(satz, d + 0.8);
    };
    return g.speech.say(text, this.voice(), { stale: TIPP_STALE, wortlaut, gong: zweiklang(g.audio), onStart, onDrop: () => line && (line.t = 0) });
  }

  /**
   * Ein Hinweis auf etwas gleich am Straßenrand, den man wirklich hören soll (der Besitzer, 23.12.2026: „Das Studio soll
   * den Weihnachtsmarkt ansprechen und sagen, dass da noch eine Parklücke ist.“ – game/marktkauf.js ansage). Anders als
   * ein Tipp (tipp) wartet er, bis die anderen ausgeredet haben, höchstens stale Sekunden, und kommt dann vor allem, was
   * nicht eilt. wortlaut: der Satz, wenn er dran ist, oder null: Er stimmt nicht mehr und entfällt, noch vor seinem Gong.
   * los(Satz): Er beginnt; weg: Er kommt nicht mehr oder nicht zu Ende. In einer Szene und im Funkloch schweigt das
   * Studio. Gibt zurück, wie lange er dauert (s, geschätzt; 0: gar nicht, dann kommt weder los noch weg).
   */
  hinweis(text, { stale, wortlaut, los = null, weg = null }) {
    const g = this.g;
    if (g.funkloch > 0 || g.tv || g.charging || g.automat) return 0;
    let line = null;
    const onStart = (d, satz) => {
      this.last = g.t;
      this.until = g.t + d + 0.8;
      line = g.ui.studio(satz, d + 0.8);
      los?.(satz);
    };
    return g.speech.say(text, this.voice(), { priority: true, stale, wortlaut, gong: zweiklang(g.audio), onStart, onDrop: () => (line && (line.t = 0), weg?.()) });
  }

  /**
   * Die Ansage zu einem Lied im Autoradio (Bananensaft Boost, Push Don’t Blush) (Game.onRadio, data.js RADIO_ANSAGE): gleich, mit dem Gong der
   * Durchsagen, das Radio wird dabei leiser (voiceUntil). Wartet sie hinter anderen Stimmen, entfällt sie nach 8 Sekunden;
   * in einer Szene und im Funkloch schweigt das Studio. done: wenn sie fertig gesprochen ist oder entfällt (beim
   * Einschalten beginnt dann das Lied). Gibt zurück, wie lange sie dauert (s, 0: keine – done kommt dann nicht).
   */
  radio(text, done = null) {
    const g = this.g;
    if (g.funkloch > 0 || g.tv || g.charging || g.automat) return 0;
    let line = null;
    // Beim Umschalten nur die eigene Absenkung zurücknehmen. Eine andere Stimme
    // kann vorher schon gesprochen oder inzwischen länger reserviert haben.
    const vorher = g.voiceUntil;
    let bis;
    let fertig = false;
    const end = () => {
      if (fertig) return;
      fertig = true;
      done?.();
    };
    const dur = g.speech.say(text, this.voice(), {
      priority: true, stale: 8, wortlaut: () => (g.funkloch > 0 ? null : text), gong: zweiklang(g.audio),
      onStart: (d) => (line = g.ui.studio(text, d + 0.8)),
      onDrop: () => {
        if (line) line.t = 0;
        if (this.radioBis === bis) this.radioBis = 0;
        if (g.voiceUntil === bis) g.voiceUntil = vorher;
        end();
      },
      onEnd: end,
    });
    if (!dur) return 0;
    this.last = g.t;
    bis = g.t + dur + 0.8;
    this.radioBis = bis;
    g.voiceUntil = Math.max(g.voiceUntil, bis);
    return dur;
  }

  /**
   * Die Stimme des nächsten Studio-Satzes: abwechselnd die Frau (sprachstudio) und der Mann (sprachstudioM) – so hört
   * man beide (speech.js studioVoices). „Wir sind live.“ zu Beginn (scenes/start.js) spricht die Frau, danach der Mann.
   */
  voice() {
    const key = this.voices % 2 ? 'sprachstudioM' : 'sprachstudio';
    this.voices++;
    return key;
  }

  /**
   * Ein Satz aus der Liste, aber keiner der beiden zuletzt gesagten (key: je Liste ein Gedächtnis). roh: Feld, in das er
   * mit seinen Stichworten kommt (Game.fits).
   */
  fresh(list, key, roh = null) {
    const used = this.used[key] || (this.used[key] = []);
    // (nur Sätze, die gerade stimmen: FACTS – und davon einer, der nicht eben erst dran war; jeder höchstens alle
    // ANSAGE.sperre Sekunden. Ist keiner so lange her: ein fester Satz ohne Namen oder Betrag gar nicht – null, das Studio
    // schweigt lieber –, einer mit Namen (Dank, Gruß: Den Anlass gibt es wirklich) der, der am längsten her ist)
    const t = this.g.t;
    const when = (n) => this.gesagt.get(list[n]) ?? -Infinity;
    const fit = list.map((_, n) => n).filter((n) => this.g.fits(list[n]));
    const frisch = fit.filter((n) => !(t - when(n) < ANSAGE.sperre));
    let i;
    if (frisch.length) i = pick(frisch.filter((n) => !used.includes(n))) ?? pick(frisch);
    else {
      const vorlage = fit.filter((n) => list[n].includes('{'));
      if (!vorlage.length) return null;
      i = vorlage.reduce((a, b) => (when(b) < when(a) ? b : a));
    }
    used.push(i);
    if (used.length > Math.min(2, list.length - 1)) used.shift();
    this.gesagt.set(list[i], t);
    roh?.push(list[i]);
    return untag(list[i]);
  }
}

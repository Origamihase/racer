// Die Memes aus Wiki, Medien und Podcast (data-memes.js; der Besitzer, 27.11.2026: „Versuch alles zu verwenden“):
// reine Regeln, ohne Grafik und ohne DOM. Wie die Running Gags (gags.js) mit eigenem Zufall (mulberry32, je Stream neu
// gesät): Was hier geschieht, schreibt direkt in den Chat und zieht nie aus Math.random – so verläuft ein Stream mit
// den Memes so wie ohne sie. Geld bewegen nur die Memes, bei denen die Welt mitspielt (Walte am Brunnenplatz, der
// Übertragungswagen) oder der Spieler etwas tut; das Glücksrad nur im Spiel selbst (on, siehe Game).
import {
  MEME_CHAT, MEME_PAARE, ALTER_FRAGE, PI, LOL, ZOOM, FLEETBALL, GLUECKSRAD, WALTE, AMPEL, TOMBOLA, UEWAGEN,
  PIZZA, KNOELLCHEN, WISCHWASSER, ABBRUCH, INSELRADIO, FRAU_EBER, DURCHSAGE_ANTWORT, CENT_MEHR,
} from '../data-memes.js';
import { BOTS, BUSSGELD, viewerNameAt, fillTemplate } from '../data.js';
import { fmtCent, fmtEuro } from '../util.js';
import { folge } from '../zufall.js';
import { places } from '../map/graph.js';
import { FRIST } from './frist.js';
import { TAKT, taktFenster, bidSecs } from './navi.js';
import { RAD, RAD_ZEIT, RAD_STEHT, jeGeboten, radLauf, radWinkel, radStifte } from './gluecksrad.js';

export { RAD };

/**
 * Takt der Memes (Sekunden Stream): chat eine Zeile aus MEME_CHAT, paar ein Frage-Antwort-Paar, alter die Frage nach dem Alter (höchstens alterMax je Stream), lol der Lach-Schwall (nur ab
 * Stimmung lolLevel). In einer Szene (Folge, Ladestopp) wartet, was fällig ist, wait Sekunden. Mini Adam selbst
 * schreibt nie in den Chat (Besitzer, 08.12.2026: „Mini Adam sollte nicht in den Chat schreiben“).
 */
export const MEMES = {
  chat: [70, 140], paar: [600, 1100], alter: [700, 1300], alterMax: 2, lol: [360, 720], lolLevel: 2,
  wait: 6, pi: 0.4,
  // Frau Eber (FRAU_EBER): die Frage nach der schlimmsten Lehrerin nur in etwa jedem zwanzigsten Stream (eberChance;
  // Besitzer, 08.12.2026: „Bitte nicht jedes Mal. Alle 20 Streams genügt.“), dann höchstens eberMax mal; danach
  // schimpfen eberEcho Leute im Chat
  eber: [900, 2100], eberChance: 0.05, eberMax: 1, eberEcho: [2, 3],
};

/**
 * Wo ist Walte? (WALTE): in einer Folge mit der Wahrscheinlichkeit chance; der Chat fragt nach ask Sekunden, der
 * Hinweis kommt danach. Gefunden ist er, sobald die Drohnenansicht ihn zeigt (Game.onWalteSeen, main.js prüft das
 * Bild), dann spendet jemand reward Euro.
 */
export const WALTE_RULE = { chance: 0.35, ask: 2.5, reward: [2, 6] };

/**
 * Streamabbruch (ABBRUCH): frühestens after Sekunden Stream, je Prüfung (alle check Sekunden) mit chance, aber nur,
 * wenn die Laune im Chat wirklich schlecht ist (Stufe der Ökonomie höchstens level, also ganz unten); höchstens einmal
 * je Stream, mit dem Sammelziel goal (die anderen Sammelaktionen: 20 bis 50 €). Besitzer, 29.11.2026: „extrem teuer“,
 * „soo selten“ und „Die Laune muss wirklich schlecht sein. Mittlere Laune sollte den Stream nicht oder nur sehr viel
 * seltener abbrechen.“ Bei mittlerer und guter Laune startet er nie; in den simulierten Streams kommt er bei Trödlern
 * mit Dauerfrust ab und zu, bei zügigen und mittleren Fahrern gar nicht.
 */
export const ABBRUCH_RULE = { after: 7200, check: 600, chance: 0.05, level: 0, goal: 400 };

/**
 * Ein Cent mehr (CENT_MEHR): in etwa jedem chance-ten Stream, frühestens after Sekunden nach Streambeginn, beim ersten
 * Gebot, nach dem mindestens calm Sekunden kein Gebot kommt und dessen Ziel noch mindestens drive
 * Sekunden entfernt ist. Derselbe Bieter bietet delay Sekunden später noch einmal, für dasselbe Ziel, einen Cent mehr.
 */
export const CENT_RULE = { chance: 0.35, after: 600, calm: 30, drive: 120, delay: [9, 13] };

/** Knöllchen am Ladepark (KNOELLCHEN): nach so vielen Ladestopps je mit chance, höchstens einmal je Stream; der Zettel klemmt klemmt Sekunden. */
export const KNOELLCHEN_RULE = { chance: 0.3, klemmt: 30 };

/**
 * Wischwasser (WISCHWASSER): voll sind tank Wische; jeder Wisch des Wischers kostet einen. Leer, schmiert der
 * Wischer nur noch: der Chat merkt es (OMI sagt es einmal), bis der nächste Ladestopp nachfüllt.
 */
export const WISCH = { tank: 90 };

/**
 * Übertragungswagen (UEWAGEN): nur im Spiel selbst, auf der Autobahn, frühestens first Sekunden nach Streambeginn,
 * danach alle every; er steht ahead Meter voraus. Ab see Metern meldet ihn der Hinweis, und von da an zählt die Hupe.
 * Countdown-Ampel und Tombola-Zettel (layout.js plan.ampel): ab ampel Metern vor ihr kommentiert der Chat sie.
 */
export const WAGEN_RULE = { first: 540, every: [900, 1500], ahead: 1500, see: 260, ampel: 70 };

export class Memes {
  /** game: das Spiel; reset(seed) sät den Zufall neu. on = false schaltet alle ab (Prüfstände). */
  constructor(game) {
    this.g = game;
    this.on = true;
    // Was in Gebote, Geld und Stimmen eingreift (Glücksrad, Knöllchen, Lachen und Wischwasser in
    // Studio und OMI), läuft nur im Spiel selbst (main.js setzt live) – in den Prüfständen mit festem Zufall schreiben
    // die Memes nur in den Chat, und der Stream verläuft Zeile für Zeile wie ohne sie
    this.live = false;
    this.reset(1);
  }

  /** An? Die Memes gehören zu den Running Gags: Sind die aus (gags.on), schweigen auch sie. */
  get active() {
    return this.on && this.g.gags.on;
  }

  reset(seed) {
    this.rnd = folge((seed ^ 0x6d3e) >>> 0);
    const b = (a) => this.between(a[0], a[1]);
    this.T = { chat: b(MEMES.chat), paar: b(MEMES.paar), alter: b(MEMES.alter), lol: b(MEMES.lol), eber: b(MEMES.eber) };
    this.used = new Set();
    this.paareUsed = new Set();
    this.alterN = 0;
    this.eberN = 0;
    this.eberStream = this.rnd() < MEMES.eberChance;
    // Ein Cent mehr: in diesem Stream? schon gewesen?
    this.centStream = this.rnd() < CENT_RULE.chance;
    this.centDone = false;
    this.zooms = 0;
    this.fleetN = 0;
    this.fleetA = this.fleetB = ''; // die Sätze zum letzten Mal (trunk)
    // Glücksrad (gluecksrad.js): wann es wieder darf; der Lauf, solange es dreht (radLauf, dazu name, amount, orte), danach
    // noch kurz als radStand für die Einblendung; eine bezahlte Drehung, die noch aussteht ({ name, amount }), weil das
    // Rad nicht zu Ende kam; wie viele Räder standen
    this.radT = b(RAD.first);
    this.rad = null;
    this.radStand = null;
    this.radOffen = null;
    this.raeder = 0;
    // Walte in der laufenden Folge ({ found }) und wie oft er gefunden wurde
    this.walte = null;
    this.walteFound = 0;
    // Übertragungswagen am Rand ({ s, id, seen, honked }), Tombola-Zettel und Ampeln, die der Chat schon kommentiert hat
    this.wagen = null;
    this.wagenT = WAGEN_RULE.first;
    this.ampelT = 0;
    this.tvAuftritte = 0;
    this.seenProps = new Set();
    // Streamabbruch: nächste Prüfung, schon gestartet? (höchstens einmal je Stream)
    this.abbruchT = ABBRUCH_RULE.after;
    this.abbruch = false;
    this.knoellchen = 0;
    // Wischwasser: übrige Wische, gemeldet?
    this.wasser = WISCH.tank;
    this.wasserWarned = false;
    this.trierReached = false;
    this.inselradio = false;
    // das Knöllchen vom letzten Stream: weg (sein Abnehmen nach 30 s stand in der Warteschlange, die der Start leert)
    this.g?.cockpit?.setTicket?.(false);
  }

  // --- Streamabbruch ----------------------------------------------------------------------------------------------
  updateAbbruch() {
    const g = this.g;
    if (!this.live || this.abbruch || g.t < this.abbruchT || g.sammel || this.scene()) return;
    this.abbruchT = g.t + ABBRUCH_RULE.check;
    // (erst die Laune, dann der Würfel: Bei guter Laune bleibt der Zufall der Memes, wie er war)
    if (g.eco.level > ABBRUCH_RULE.level || !this.chance(ABBRUCH_RULE.chance)) return;
    if (g.startAbbruch?.()) this.abbruch = true;
  }

  /** Was Abrechnung und Abspann wissen (Game.end): Trier erreicht?, Glücksräder, Fernsehauftritte, Walte, Zooms. */
  report() {
    return { trier: this.trierReached, raeder: this.raeder, tv: this.tvAuftritte, walte: this.walteFound, zooms: this.zooms, abbruch: this.abbruch };
  }

  // --- Zufall ---------------------------------------------------------------------------------------------------
  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }

  chance(p) {
    return this.rnd() < p;
  }

  between(a, b) {
    return a + (b - a) * this.rnd();
  }

  name() {
    return viewerNameAt(Math.floor(this.rnd() * 997));
  }

  // --- Chat -----------------------------------------------------------------------------------------------------
  say(text, name = this.name(), opts = {}) {
    if (!text) return;
    this.g.gefallen?.(text); // (der Chat erzählt dasselbe nicht gleich noch einmal, erzaehlt.js)
    this.g.ui.chat({ name, text: fillTemplate(text), gag: true, ...opts });
  }

  /** James meldet etwas (wie in gags.js: direkt, ohne die Uhr des Chats zu schieben). */
  james(text) {
    const b = BOTS.james;
    this.g.ui.chat({ name: b.name, text, bot: 'james', icon: b.icon, gag: true });
  }

  /**
   * Eine Zeile aus pool, die gerade stimmt (FACTS) und je Stream noch nicht dran war; sonst ''. Auch keine Geschichte, die der
   * Chat eben erst in anderen Worten erzählt hat (erzaehlt.js). (Code-Audit 11 R83-A51, 31.12.2026, beim Mitlesen: Dass Adam in
   * San Francisco ein Kopfhörer in den Gully fiel, stand binnen sechs Minuten zweimal im Chat, einmal von hier)
   */
  fresh(pool, used = this.used) {
    const { g } = this;
    const fits = pool.filter((l) => !used.has(l) && g.fits(l) && !g.erzaehlt?.schon(l, g.chatNr));
    if (!fits.length) return '';
    const l = this.pick(fits);
    used.add(l);
    return l.charCodeAt(0) === 91 ? l.slice(l.indexOf(']') + 2) : l;
  }

  /** In einer Szene? (dort ruht das Geplauder der Memes) */
  scene() {
    return !!(this.g.tv || this.g.charging || this.g.automat);
  }

  /** Einmal je Bild (Game.update). */
  update(dt) {
    if (!this.active) return;
    const g = this.g;
    const T = this.T;
    for (const k in T) T[k] -= dt;
    const wait = (k) => (T[k] = MEMES.wait);
    if (T.chat <= 0) {
      // (in der Folge nur, was zu ihr gehört: die Zeilen mit [tv]; beim Laden gar nichts)
      if (g.charging) wait('chat');
      else {
        T.chat = this.between(...MEMES.chat);
        this.say(this.fresh(g.tv ? MEME_CHAT.filter((l) => l.startsWith('[tv]')) : MEME_CHAT));
      }
    }
    if (T.paar <= 0) {
      if (this.scene() && !g.charging) wait('paar');
      else {
        T.paar = this.between(...MEMES.paar);
        this.pair();
      }
    }
    if (T.alter <= 0) {
      if (this.scene() || this.alterN >= MEMES.alterMax) wait('alter');
      else {
        T.alter = this.between(...MEMES.alter);
        this.askAge();
      }
    }
    if (T.eber <= 0) {
      if (this.scene() || !this.eberStream || this.eberN >= MEMES.eberMax) wait('eber');
      else {
        T.eber = this.between(...MEMES.eber);
        this.askEber();
      }
    }
    if (T.lol <= 0) {
      if (this.scene() || (g.eco?.level ?? 0) < MEMES.lolLevel || g.funkloch > 0) wait('lol');
      else {
        T.lol = this.between(...MEMES.lol);
        this.lol();
      }
    }
    this.updateRad();
    this.updateAbbruch();
    this.updateWagen();
    this.updateAmpel(dt);
  }

  /** Übertragungswagen einplanen (scenery.js 'uewagen'), melden, wenn er in Sicht kommt, und vorbeiziehen lassen. */
  updateWagen() {
    const g = this.g;
    const w = this.wagen;
    const p = g.player;
    if (w) {
      // die Autobahn verlassen, oder die Welt konnte ihn nicht aufstellen (oder hat neu begonnen): vergessen, ohne Kommentar
      if (g.offAutobahn || (w.id && (g.scenery?.blocked?.(w.id) || (g.scenery?.requests && !g.scenery.requests.some((q) => q.id === w.id))))) {
        g.ui.dropKey?.('uewagen');
        this.wagen = null;
      } else if (!w.seen && w.s - p.s < WAGEN_RULE.see && !this.scene()) {
        w.seen = true;
        g.ui.toast(fillTemplate(UEWAGEN.gesehen, { taste: g.hornKey ? g.hornKey() : 'Hupe' }), 'info', 'uewagen', null, FRIST.jetzt);
      } else if (p.s > w.s + 40) this.passWagen();
      return;
    }
    if (!this.live || g.offAutobahn || this.scene() || g.t < this.wagenT || !g.scenery?.landmarkSpot) return;
    this.wagenT = g.t + this.between(...WAGEN_RULE.every);
    const s = g.scenery.landmarkSpot(p.s + WAGEN_RULE.ahead);
    // keine Ausfahrt davor, die der Wagen nehmen könnte (wie bei Brunnen und Elsa am Rand)
    const nx = g.world?.trip?.()?.nextExit?.();
    if (nx && nx.dist < s - p.s + 200) return;
    this.wagen = { s, id: g.scenery.request('uewagen', s), seen: false, honked: false };
  }

  /** Countdown-Ampel mit Tombola-Zettel am Brunnenplatz des Orts (layout.js plan.ampel): der Chat entdeckt sie. */
  updateAmpel(dt) {
    const g = this.g;
    if ((this.ampelT -= dt) > 0) return;
    this.ampelT = 0.5;
    const trip = g.world?.trip?.();
    const sec = trip && trip.section;
    if (!sec || sec.kind !== 'stadt' || !g.world.town) return;
    const town = g.world.town();
    const a = town && town.sec === sec && town.plan && town.plan.ampel;
    if (!a) return;
    const d = sec.s0 + a.u - trip.s;
    if (d < 0 || d > WAGEN_RULE.ampel) return;
    const key = sec.place + '@' + sec.s0;
    this.sight('ampel', 'ampel:' + key);
    g.later(this.between(2.5, 4), () => this.sight('tombola', 'tombola:' + key));
  }

  /** Ein Frage-Antwort-Paar (MEME_PAARE): die Zeilen nacheinander, von verschiedenen Leuten. */
  pair() {
    const fits = MEME_PAARE.filter((p) => !this.paareUsed.has(p) && this.g.fits(p[0]));
    if (!fits.length) return;
    const p = this.pick(fits);
    this.paareUsed.add(p);
    p.forEach((line, i) => {
      const text = line.charCodeAt(0) === 91 ? line.slice(line.indexOf(']') + 2) : line;
      const name = this.name();
      this.g.later(i * this.between(1.4, 2.4), () => this.say(text, name));
    });
  }

  /** Wie alt bist du? – „Moment, ich rechne kurz 🙂“ (ALTER_FRAGE). */
  askAge() {
    this.alterN++;
    const A = ALTER_FRAGE;
    this.say(this.pick(A.frage));
    const answer = this.pick(A.antwort);
    const answerName = this.name();
    const echo = this.pick(A.echo);
    const name = this.name();
    this.g.later(this.between(1.8, 3), () => {
      this.say(answer, answerName);
      this.g.later(this.between(1.2, 2), () => this.say(echo, name));
    });
  }

  /**
   * Frau Eber (FRAU_EBER): Einer fragt nach der schlimmsten Lehrerin, ein anderer antwortet mit Adams Satz aus Malta
   * (Mini Adam schreibt nicht in den Chat), und der Chat schimpft – jeder mit einer anderen Geschichte, keine Zeile zweimal.
   */
  askEber() {
    this.eberN++;
    const E = FRAU_EBER;
    this.say(this.pick(E.frage));
    const answer = this.pick(E.antwort);
    const answerName = this.name();
    const pool = E.echo.slice();
    const n = Math.round(this.between(...MEMES.eberEcho));
    const echos = [];
    for (let i = 0; i < n && pool.length; i++) echos.push([pool.splice(Math.floor(this.rnd() * pool.length), 1)[0], this.name(), this.between(1.3, 2.6)]);
    this.g.later(this.between(1.8, 3), () => {
      this.say(answer, answerName);
      let t = 0;
      for (const [text, name, dt] of echos) this.g.later((t += dt), () => this.say(text, name));
    });
  }

  /** Der Chat antwortet auf eine Durchsage mit Adams Worten von damals (DURCHSAGE_ANTWORT; dur: so lange spricht sie). */
  durchsageAntwort(key, dur) {
    const list = DURCHSAGE_ANTWORT[key];
    if (!this.active || !list) return;
    const text = this.pick(list);
    const name = this.name();
    this.g.later(dur + this.between(0.6, 1.4), () => this.say(text, name));
  }

  /** Der Lach-Schwall (LOL): der Chat schreibt LOL, kurz das Lachen vom Band, das Sprachstudio meldet es. */
  lol() {
    const g = this.g;
    const lines = LOL.lol.slice();
    const n = 4 + Math.floor(this.rnd() * 3);
    for (let i = 0; i < n; i++) {
      const text = lines.splice(Math.floor(this.rnd() * lines.length), 1)[0] || 'LOL';
      const name = this.name();
      g.later(i * this.between(0.18, 0.4), () => this.say(text, name));
    }
    g.later(0.9, () => g.audio.sitcomLaugh?.());
    // (jeder Satz höchstens alle ANSAGE.sperre Sekunden: Lacht der Chat öfter, lacht er ohne Meldung)
    const said = this.live ? g.studio.fresh(LOL.studio, 'lol') : null;
    if (said) g.studio.remember(said, 15);
  }

  // --- Anlässe aus dem Spiel ----------------------------------------------------------------------------------------
  /** Der Sync-Code (synccode.js): Manchmal schreibt einer statt der Zahl Pi. */
  numbers(delay) {
    if (!this.active || !this.chance(MEMES.pi)) return;
    const name = this.name();
    const echo = this.pick(PI.echo);
    const echoName = this.name();
    this.g.later(delay, () => {
      this.say(PI.zahl, name);
      this.g.later(this.between(1, 1.8), () => this.say(echo, echoName));
    });
  }

  /** Ein Zoom (Kamera gewechselt, Kofferraum-Kamera an): Der Chat zählt mit (ZOOM). */
  zoom() {
    if (!this.active) return;
    this.zooms++;
    // (nicht jeder Zoom wird gezählt – aber der erste und jeder runde immer)
    if (this.zooms === 1 || this.zooms % 5 === 0 || this.chance(0.55)) this.say(fillTemplate(this.pick(ZOOM), { n: this.zooms }));
  }

  /** Die Kofferraum-Kamera ist an (Aktion „Kofferraum öffnen“): das Fleetball-Set liegt darin (FLEETBALL). */
  trunk() {
    if (!this.active) return;
    this.zoom();
    this.fleetN++;
    const F = FLEETBALL;
    if (this.fleetN > 1 && !this.chance(0.5)) return;
    // (nicht die Sätze vom letzten Mal: Zwei Spenden können den Kofferraum kurz nacheinander öffnen. Der simulierte
    // Stream fand „Fleetball-Set gesichtet!“ zweimal in 12 s, wiederholung-test mit Rüttel 2)
    const a = (this.fleetA = this.pick(F.chat.filter((l) => l !== this.fleetA)));
    const b = (this.fleetB = this.pick(F.streit.filter((l) => l !== this.fleetB)));
    const nb = this.name();
    this.g.later(1.4, () => this.say(a));
    this.g.later(this.between(2.6, 3.6), () => this.say(b, nb));
  }

  /**
   * Ein Raid (stream.js raid), wer: sein Stichwort (grosse.js RAIDER id). Manchmal fällt dem Chat etwas zu ihm ein: Bei
   * König Knolli wird der Tigerangriff geprobt, bei Scarbex geht es um die Radtouren.
   */
  raid(wer) {
    if (!this.active || !this.chance(0.5)) return;
    this.g.later(this.between(4.5, 6), () => this.say(this.fresh(MEME_CHAT.filter((l) => l.startsWith(`[${wer}]`)))));
  }

  /**
   * Ein Gebot steht eine Weile (ziel.js changeNavi, nach der Navi-Durchsage): Einmal je Stream (CENT_RULE) bietet
   * derselbe Bieter kurz darauf noch einmal, für dasselbe Ziel, einen Cent mehr (Game.centMehr). Nur im Spiel selbst:
   * Es bewegt Geld und Stimmen.
   */
  bid(bidder, t, calm) {
    const g = this.g;
    if (!this.active || !this.live || !this.centStream || this.centDone || g.t < CENT_RULE.after) return;
    if (calm < CENT_RULE.calm || g.navi.driveSecs() < CENT_RULE.drive) return;
    this.centDone = true;
    g.later(this.between(...CENT_RULE.delay), () => g.centMehr?.(bidder, t));
  }

  /** Nach dem Cent mehr (Game.centMehr): Der Chat staunt, das Sprachstudio liest Adams Worte vor. */
  centMehr(t) {
    const g = this.g;
    const lines = CENT_MEHR.chat.map((l) => fillTemplate(l, { ort: t.name }));
    const n = 2 + Math.floor(this.rnd() * 2);
    for (let i = 0; i < n; i++) {
      const k = Math.floor(this.rnd() * lines.length);
      const l = lines.splice(k, 1)[0];
      g.later(1.6 + i * this.between(0.9, 1.6), () => this.say(l));
    }
    // Ein späteres „Der Chat lacht“ soll Adams Zitat nicht aus der Warteschlange verdrängen.
    g.studio.remember(CENT_MEHR.studio, 45, 1.75);
  }

  /** Ein Navi-Ziel ist erreicht (ziel.js onArrive): Trier merkt sich der Abspann. */
  arrive(t, key) {
    if (!this.active) return;
    const g = this.g;
    if (key === 'Trier') this.trierReached = true;
    // in Nordfriesland grüßt das Inselradio (06.02.2020 Sylt: Interview bei Radio Nordfriesland), je Stream einmal
    const p = places[t.place];
    if (p && p.cc === 'DE' && p.lat > 54.3 && p.lon < 9.4 && !this.inselradio) {
      this.inselradio = true;
      g.later(this.between(8, 11), () => {
        g.ui.toast(`📻 ${INSELRADIO.name}: ${INSELRADIO.gruss}`, 'info', 'radio');
        const lines = INSELRADIO.chat.slice();
        for (let i = 0; i < 2; i++) {
          const text = lines.splice(Math.floor(this.rnd() * lines.length), 1)[0];
          g.later(1.5 + i * this.between(1, 2), () => this.say(text));
        }
      });
    }
  }

  /** Eine Folge BrunnenTV ist vorbei: Walte bleibt versteckt, wenn keiner ihn fand. */
  folgeEnde() {
    if (!this.active) return;
    if (this.walte && !this.walte.found) this.say(this.pick(WALTE.weg));
    this.walte = null;
  }

  /** Eine Folge beginnt: Steht Walte heute versteckt am Platz? (true: main.js stellt ihn auf) */
  folgeStart() {
    if (!this.active || !this.chance(WALTE_RULE.chance)) return false;
    this.walte = { found: false };
    this.g.later(WALTE_RULE.ask, () => this.walte && this.say(this.pick(WALTE.frage)));
    this.g.later(WALTE_RULE.ask + 1.5, () => this.walte && !this.walte.found && this.g.ui.toast(fillTemplate(WALTE.tipp, { taste: this.g.hornKey ? this.g.hornKey() : 'Hupe' }), 'info', 'walte', null, FRIST.jetzt));
    return true;
  }

  /** Die Drohne zeigt Walte (main.js): gefunden! Jubel und eine kleine Spende. */
  walteSeen() {
    const w = this.walte;
    if (!w || w.found) return;
    w.found = true;
    this.walteFound++;
    const g = this.g;
    g.ui.dropKey?.('walte');
    this.say(this.pick(WALTE.gefunden));
    const name = this.name();
    const amount = Math.round(this.between(...WALTE_RULE.reward));
    g.laterGeld(1.2, amount, () => g.donate(name, amount, 'Walte gefunden', { line: fillTemplate(WALTE.james, { name, betrag: fmtCent(amount) }) }));
  }

  /** Ein Ladestopp beginnt (akku.js): Pizzaautomat (defekt), Wischwasser nachfüllen, Physalis am Obststand. */
  chargeStart() {
    if (!this.active) return;
    const g = this.g;
    g.later(this.between(5, 8), () => this.say(this.pick(PIZZA)));
    if (this.wasser < WISCH.tank) {
      const leer = this.wasser <= 0;
      this.wasser = WISCH.tank;
      this.wasserWarned = false;
      g.windshield?.setSmear?.(0);
      if (leer) {
        g.later(3, () => g.ui.toast(WISCHWASSER.voll, 'good', 'wasser'));
        g.later(4, () => this.say(this.pick(WISCHWASSER.jubel)));
      }
    }
  }

  /** Ein Ladestopp ist vorbei: Selten klemmt ein Knöllchen unter dem Wischer (KNOELLCHEN, Verwarngeld). */
  chargeEnd() {
    if (!this.active || !this.live || this.knoellchen > 0 || !this.chance(KNOELLCHEN_RULE.chance)) return;
    const g = this.g;
    this.knoellchen++;
    // Angesagt und gebucht wird erst, wenn der Zettel unter dem Wischer liegt (Audit 10 W3: Läuft der Wischer, wartet
    // er, bis der parkt – vorher kamen Toast und Verwarngeld, und man sah keinen Zettel). Ohne Cockpit (Attrappen der
    // Prüfstände: setTicket sagt nicht true, „ich rufe zurück“) gleich.
    let ohneZettel = false;
    const liegt = () => {
      if (!this.active) return;
      const bis = g.t + KNOELLCHEN_RULE.klemmt;
      g.later(2, () => {
        g.ui.toast(fillTemplate(KNOELLCHEN.toast, { betrag: fmtEuro(BUSSGELD.verwarn) }), 'warn', 'knoellchen');
        g.fine(BUSSGELD.verwarn, 'Verwarngeld');
        // Mini Adam sagt, wofür der Zettel ist: sobald niemand spricht. Kommt er nicht dazu (Funkloch, Szene), versucht er
        // es wieder. Beginnen darf er nur, solange der Zettel klemmt (Durchsicht von Codex, 24.12.2026: Mit Funkloch und
        // besetzter Leitung kam der Satz 15 s, nachdem der Zettel weg war, und auch, wenn ihn der Wischer schon weghatte).
        const satz = fillTemplate(KNOELLCHEN.adam, { euro: BUSSGELD.verwarn });
        const gilt = () => g.t < bis && (ohneZettel || g.cockpit.ticketState === 'liegt');
        const ruf = () => g.adamRuf(satz, null, 0, () => gilt() && g.later(1, ruf), undefined, gilt);
        ruf();
        this.say(this.pick(KNOELLCHEN.chat));
      });
      // (nach einer Weile weht es weg)
      g.later(KNOELLCHEN_RULE.klemmt, () => g.cockpit?.setTicket?.(false));
    };
    if (g.cockpit?.setTicket?.(true, liegt) !== true) {
      ohneZettel = true;
      liegt();
    }
  }

  /** Der Wischer hat gewischt (Game.onWiper): kostet Wischwasser; leer, schmiert er nur noch. */
  wiped() {
    if (!this.active || this.wasser <= 0) return;
    this.wasser--;
    if (this.wasser > 0) return;
    const g = this.g;
    g.windshield?.setSmear?.(1);
    if (this.wasserWarned) return;
    this.wasserWarned = true;
    if (this.live) g.say(WISCHWASSER.leer, 'worried', { priority: false });
    g.later(1.5, () => this.say(this.pick(WISCHWASSER.chat)));
  }

  /** Etwas am Weg (updateAmpel): die Countdown-Ampel oder der Tombola-Zettel an ihrem Mast – je Ort einmal. */
  sight(kind, key) {
    if (!this.active || this.seenProps.has(key) || this.scene()) return;
    this.seenProps.add(key);
    if (kind === 'ampel' && this.chance(0.6)) this.say(this.pick(AMPEL));
    else if (kind === 'tombola' && this.chance(0.4)) this.say(this.pick(TOMBOLA));
  }

  /**
   * Wartet ein Übertragungswagen auf die Hupe – eingeplant und noch nicht angehupt (nah: Sein Hinweis steht schon, die
   * Hupe gälte ihm)? Wie ein Brunnen am Rand geht er einem Wettangebot vor (wetten.js quiet, horn; Code-Audit 11 R47-D1).
   * (Code-Audit 11 R76-A9, 24.12.2026: „Hupen bringt Adam ins Fernsehen“ stand ab 260 m da, die Hupe galt erst ab 120.
   * Wer gleich hupte, kam nicht ins Fernsehen, und beim Vorbeifahren schrieb der Chat „Nicht gehupt? Kein Fernsehen“)
   */
  wagenOffen(nah = false) {
    const w = this.wagen;
    if (!this.active || !w || w.honked) return false;
    return !nah || w.seen;
  }

  /** Gehupt (Game.honk): Ist ein Übertragungswagen in Sicht, ist Mini Adam kurz im Fernsehen. */
  honk() {
    const w = this.wagen;
    const g = this.g;
    if (!this.wagenOffen(true)) return false;
    w.honked = true;
    this.tvAuftritte++;
    g.ui.dropKey?.('uewagen');
    const lines = UEWAGEN.tv.slice();
    for (let i = 0; i < 3; i++) {
      const text = lines.splice(Math.floor(this.rnd() * lines.length), 1)[0];
      const name = this.name();
      g.later(0.4 + i * this.between(0.5, 0.9), () => this.say(text, name));
    }
    g.thrill?.('greet', 'einen Auftritt im Fernsehen');
    return true;
  }

  /** Am Übertragungswagen vorbei. */
  passWagen() {
    if (this.wagen.seen && !this.wagen.honked) this.say(this.pick(UEWAGEN.vorbei));
    this.g.ui.dropKey?.('uewagen');
    this.wagen = null;
  }

  // --- Glücksrad --------------------------------------------------------------------------------------------------
  updateRad() {
    const g = this.g;
    if (this.rad) return void this.radDreht(this.rad);
    if (this.radStand && g.t >= (this.radStand.ab ?? this.radStand.steht + RAD_ZEIT.zeigen) + RAD_ZEIT.ab) this.radStand = null;
    if (!this.live || g.t < this.radT) return;
    const nv = g.navi;
    // (g.crossWas: Die Sperre einer Überfahrt fiel eben erst – ziel.js updateNavi läuft nach den Memes und setzt dann
    // auch dem Glücksrad die frische Pause drüben, Audit 11 R13-U1)
    if (!this.radFrei() || nv.opening || !nv.target || nv.bid < RAD.minBid || g.crossWas) return;
    // (der Eigentümer am 22.12.2026: „nicht vor 10 besuchten Brunnen (an unterschiedlichen Orten)“)
    if (nv.besuchteBrunnen() < RAD.brunnen) return;
    // (nicht mitten in einem Rennen, ziel.js rennenLaeuft: Bieter-Chaos; ein Bieterduell oder ein Großbieter nur, solange es
    // läuft – g.duel bleibt nach dem Duell bis zum Zuschlag gesetzt, ist es entschieden, darf das Rad in derselben Runde
    // wieder drehen: für Duelle dieselbe Regel wie für die Zwischenstopp-Abstimmung, ziel.js duellLaeuft. Entscheidung
    // des Eigentümers 19.12.2026, Code-Audit 11 R27-G-Antwort-a)
    // (Ein Rennen, das erst bevorsteht – bidPlan.first –, hält das Rad nicht auf: Es beginnt nach dem Rad, wheelTarget
    // lässt es stehen. Eine lange Pause bis zum nächsten Gebot auch nicht. Entscheidung des Eigentümers 19.12.2026,
    // Code-Audit 11 R29-G-Antwort-j; bis dahin hielten beide das Rad auf – seit dem Ziel-Takt fast immer, T.bid > 90 –
    // und in einer halben Stunde drehte kein Rad)
    // (nicht, solange das feste Gegengebot auf Siegen aussteht: ziel.js updateNavi, siegenGegen)
    if (g.rennenLaeuft() || g.siegenGegen) return;
    // (auch nicht, während der Chat über einen Zwischenstopp abstimmt: Das Ziel der Runde bleibt, bis er gewählt hat –
    // ziel.js zwischenTick, Code-Audit 11 R23-D2)
    if (g.zwVote) return;
    // (… und in einer ruhigen Pause nicht, solange in dieser Runde noch eine Zwischenstopp-Abstimmung kommen kann – das
    // Ziel des Rads bleibt bis zur Ankunft und ließ oft keinen Platz mehr für einen Umweg. Erst wenn der Zwischenstopp
    // gewürfelt ist oder nicht mehr kommen kann, dreht es auch dort, wie G-Antwort-j es will. Entscheidung des
    // Eigentümers 19.12.2026, Code-Audit 11 R30-G-Antwort-p: „das Rad in ruhigen Pausen seltener drehen lassen“; mit j
    // allein fielen die Zwischenstopps von 1,0 auf 0,5 je Stunde, tools/zwischenstopp-test.mjs)
    if (g.T.bid > RAD.ruhig && g.zwischenOffen()) return;
    // (erst, wenn OMI das Ziel angesagt hat – auction.said – und ausgeredet hat: Das Rad sucht schon ein neues, und ihre
    // Navi-Durchsage nannte sonst mittendrin noch das alte. Gesehen im gefilmten Spiel, 22.12.2026: „Das neue Ziel lautet
    // Bad Soden-Salmünster“, als das Rad schon vier Sekunden drehte)
    if ((g.auction.said && !g.auction.said.gesagt) || g.t < g.voiceUntil) return;
    // (nicht, wenn der Zuschlag nah ist – er käme, während es dreht –, und nicht kurz vor einer Ausfahrt des Navis)
    if (nv.driveSecs() < RAD.drive || g.taktRest() < TAKT.schluss + RAD.rest) return;
    const nx = nv.trip.nextExit?.();
    if (nx && nx.exit && nx.dist < RAD.ausfahrt * Math.max(g.player.speed, 10)) return;
    // (… und in der Ausfahrt zum Ziel selbst auch nicht mehr, ebenso wenig kurz vor den letzten 5 km: Dort fällt der
    // Zuschlag, und updateNavi setzt ihn erst nach den Memes. Ein Rad, das die Ausfahrt eben noch aufgehalten hatte, begann
    // genau in diesem Bild und brach im nächsten ab – der Zuschauer hatte gespendet und sah es nur aufblitzen, 22.12.2026)
    if (g.zuschlagNah(RAD.ausfahrt)) return;
    // Die Auswahl rechnet ein paar Wege nach: Geht es gerade nicht, sieht es erst nach RAD.warte Sekunden wieder nach.
    // Ebenso ohne Platz am Rand (ui.js radPlatz, null: etwa ein Blitzerfoto auf dem Chat-Feld) – was gewählt wird, soll
    // man sehen.
    this.radT = g.t + RAD.warte;
    if (g.ui.radPlatz?.() === null) return;
    const je = jeGeboten(g.save);
    const list = this.radOrte(je);
    if (list.length < RAD.felder[0]) return;
    this.radT = g.t + this.between(...RAD.every);
    // (eine Drehung, die schon bezahlt ist, kommt ohne neue Spende)
    const alt = this.radOffen;
    this.radOffen = null;
    const name = alt ? alt.name : this.name();
    const amount = alt ? alt.amount : Math.round(nv.bid * this.between(...RAD.share) * 100) / 100;
    if (!alt) this.radSpende(name, amount, list);
    // bis das Rad steht (und noch einen Augenblick danach), wartet das nächste Gebot
    g.T.bid = Math.max(g.T.bid, RAD_STEHT + RAD_ZEIT.gebot);
    this.rad = Object.assign(radLauf(list, Math.floor(this.rnd() * list.length), g.t, this.rnd), { name, amount, orte: je.size });
    this.radStand = null;
  }

  /**
   * Darf ein Rad drehen, und darf es weiterdrehen? In der offenen Auktion (ziel.js wheelTarget), nicht am Brunnen, nicht
   * mit einer Überfahrt vor sich, in keiner Szene (Folge, Ladestopp, Kaugummiautomat) und in keinem Funkloch: Dann ist
   * der Stream weg und mit ihm die Einblendung.
   */
  radFrei() {
    const g = this.g;
    return g.auction.phase === 'offen' && !g.navi.stopping && !g.navi.crossingLocked && !this.scene() && !(g.funkloch > 0);
  }

  /**
   * Die Orte auf dem Rad: zufällig aus allen, auf die je geboten wurde (je: gluecksrad.js jeGeboten), soweit die Bieter
   * sie gerade auch wählen könnten (ziel.js bidTargets: nicht das Ziel, in diesem Stream noch nicht besucht) und die
   * Fahrt dorthin in die Runde passt – nachgerechnet wie bei jedem Gebot (pickBidTarget). So kann jeder gewinnen.
   */
  radOrte(je) {
    const g = this.g;
    const nv = g.navi;
    const list0 = g.bidTargets();
    const hi = taktFenster(nv.budget).hi - TAKT.reserve;
    // (was schon nach der Schätzung der Karte zu weit ist, rechnet die Fahrt gar nicht erst nach)
    const D = nv.trip.distances();
    const pool = list0.filter((t) => t !== nv.target && je.has(places[t.place].key) && bidSecs(D.toPlace(t.place)) <= hi);
    const list = [];
    for (let k = 0; k < RAD.pruef && pool.length && list.length < RAD.felder[1]; k++) {
      const t = pool.splice(Math.floor(this.rnd() * pool.length), 1)[0];
      if (nv.trip.whatIf(t.place).secs <= hi) list.push(t);
    }
    return list;
  }

  /** Jemand spendet fürs Rad: Geld in die Kasse, James meldet es, der Chat freut sich. */
  radSpende(name, amount, list) {
    const g = this.g;
    g.donate(name, amount, 'das Glücksrad', { line: fillTemplate(GLUECKSRAD.james, { name, betrag: fmtCent(amount) }) });
    // („Bitte nicht Siegen“ nur, wenn Siegen auf dem Rad steht; zwei verschiedene Sätze: Code-Audit 11 R55-Z3 – aus fünf
    // zweimal gewürfelt, schrieben zwei Zuschauer in jedem fünften Rad dasselbe kurz nacheinander)
    const pool = list.some((t) => t.special === 'siegen') ? [...GLUECKSRAD.chat, GLUECKSRAD.siegen] : GLUECKSRAD.chat.slice();
    for (let i = 0; i < 2; i++) {
      const text = pool.splice(Math.floor(this.rnd() * pool.length), 1)[0];
      const n = this.name();
      g.later(0.6 + i * 0.9, () => this.say(text, n));
    }
  }

  /** Das Rad r dreht: Es klackt an jedem Stift, und wenn es steht, ist sein Ort das neue Ziel. */
  radDreht(r) {
    const g = this.g;
    if (!this.radFrei()) {
      // Die Runde ist vorbei, ehe das Rad stand (Zuschlag, Ankunft), eine Überfahrt steht inzwischen fest, eine Szene oder
      // ein Funkloch hat begonnen: Es hält an und ändert nichts. Bezahlt ist es – die Drehung kommt nach, sobald es
      // wieder geht.
      r.ab = g.t;
      this.rad = null;
      this.radStand = r;
      this.radOffen = { name: r.name, amount: r.amount };
      this.radT = g.t + RAD.warte;
      return;
    }
    const n = r.list.length;
    if (g.t < r.steht) {
      const k = radStifte(n, radWinkel(r, g.t));
      if (r.stift !== undefined && k > r.stift && g.t >= (r.klack ?? 0)) {
        g.audio.radKlack?.();
        r.klack = g.t + 0.045;
      }
      r.stift = k;
      return;
    }
    this.rad = null;
    this.radStand = r;
    this.radWin(r);
  }

  /** Das Rad steht: Sein Ort ist das neue Ziel – mit der Navi-Durchsage wie bei jedem Gebot (ziel.js wheelTarget). */
  radWin(r) {
    this.raeder++;
    this.g.wheelTarget(r.name, r.win);
    const text = fillTemplate(this.pick(GLUECKSRAD.danach), { ort: r.win.name });
    this.g.later(1.6, () => this.say(text));
  }
}

export { ABBRUCH, WISCHWASSER };

// Teil der Regie einer Fahrt (Game, game.js): Navi-Ziel: Ausfahrten, die Auktion ums Ziel, Ankunft, Halt am Brunnen,
// Rechnung und BrunnenTV.
// Die Methoden stehen hier, gehören aber zu Game – game.js hängt sie an (attachParts); this ist das Spiel.
import { CHAT, CREW, BOARD, HYMNE, VOICES, REISE_AKKU, damageCost, damageCount, fmtBetrag, ladeKosten, ladeBetrag, viewerName, viewerNameAt, fillTemplate, BRUNNEN_MEGAFON, BRUNNEN_NOMI, BRUNNEN_DEBATTE, SCHOENER_BRUNNEN, SCHOENNBRUN, STUDIO } from '../../data.js';
import { rand, chance, pick, mulberry32, fmtCent, fmtEuro, fmtNum, fmtKwh, fmtKonto, kontoMinus, fmtClock } from '../../util.js';
import { J, RUEBER } from '../trip.js';
import { FRIST } from '../frist.js';
import { ZUFRIEDEN } from '../satisfaction.js';
import { TV, SCHNITT } from '../../world/xxl/brunnentv.js';
import { addEpisode, albumOf, suche } from '../album.js';
import { episodeMemory } from '../gedaechtnis.js';
import { places } from '../../map/graph.js';
import { TAKT, taktFenster, FERNZIEL } from '../navi.js';
import { ZWISCHEN, ZWISCHEN_TEXT, zwischenOrte, zwischenUmweg } from '../zwischenstopp.js';
import { merkGebot } from '../gluecksrad.js';
import { DS } from '../durchsagen.js';
import { SYNC_CODE } from '../synccode.js';
import { fmtWaehrung, WAEHRUNG } from '../../map/ladepreis.js';
import { goalName } from '../../world/kit/layout.js';
import { aussprache, estimateSpeech, SATZ_PAUSE, SPEECH_SLACK, GONG } from '../../speech.js';
import { TROEDEL } from './stream.js';
import { ortsspende } from '../spendentexte.js';
import { folgeTexte, fuelle, ANTEIL, FAKT } from '../brunnentexte.js';
import { passtZumTag } from '../festzeit.js';
import { MEGAFON_AUSLAND } from '../../data-memes.js';
import { vorOrt } from '../../ortsform.js';
import { rubrikFor, ANTWORT_T, INTERVIEW, WUNSCHBRUNNEN, SPORT, WUENSCHE, WUNSCH, wunschTexte } from '../rubriken.js';
import { lichtAus, meter, wertungFor, WERTUNG_CHAT } from '../wertung.js';
import { EROEFFNUNG, FRAGE, FRAGE_ANTEIL, ANTWORT_CHAT, KAMERA, RUF_FRUEH } from '../eroeffnung.js';
import { ZUSTAND_TEXTE, zustandChat } from '../zustand.js';
import { FINALE, FINALE_AT, ERZAEHLUNG, FINALE_GRUSS, FINALE_CHAT, FINALE_LACHEN, LACHEN_NACH, FINALE_OMI, isFinale, sucheZeile, visT } from '../finale.js';

/**
 * Sätze, die von laufendem Wasser reden: An einem Brunnen, der aus, leer, gefroren oder kaputt ist, fallen sie weg –
 * auch, wer seine Strahlen und Fontänen rühmt (die zeigt er dann nicht; Audit 11, Befund R7-N2, 19.12.2026: „Bonjour
 * Genf! Was für ein Strahl!“ am Jet d’eau, der aus war, „Fontänen aus dem Boden!“ an Bodendüsen ohne Wasser) –, und wer
 * daraus trinken oder sich darin abkühlen will (R78-A18, 24.12.2026: „Nur gucken, nicht wieder draus trinken“ am leeren).
 */
const NASS = /trinken|abkühl|plätscher|💦|wasser|spritz|geglänzt|fontän|strahl|sprudel|sprüh|düse|speit|spuck|bögen|riesel|tropf|schäum|fließt/i;
// Sätze, die nur bei Sonnenschein stimmen (tvWetter) …
const SONNE = /in der Sonne|Schatten/;
// … und solche, in denen etwas trocken bleibt: Im Regen stimmt das nur unter einem Dach und für den Geldbeutel in München
const TROCKEN = /^(?!.*(?:Dach|Häuschen|Turm|Geldbeutel)).*trocken/i;

/** Kratzer von der Leitplanke bisher: jede Schramme (damage.js scraped; gezeichnet sind höchstens drei je Seite). */
export const scratchMarks = (damage) => damage.scraped || 0;
// Staffelfinale: so viele Sekunden länger als geschätzt wartet ein Satz der Erzählung höchstens auf den vorigen
const FIN_WAIT = 8;
// BrunnenTV am Navi-Ziel (Reise): Fahrplan der Folge in world/xxl/brunnentv.js (TV); das erste Gebot der nächsten
// Runde kommt frühestens TV.pause Sekunden, nachdem der Wagen fahren darf.
/** Das Ziel für OMI: „Frankoniabrunnen, Würzburg“ → „Frankoniabrunnen in Würzburg“ (ohne eigenen Namen „Brunnen in …“). */
export function fountainIn(t) {
  const tail = ', ' + t.name;
  const g = t.goal || 'Brunnen ' + vorOrt('in', t.name);
  return g.endsWith(tail) ? g.slice(0, -tail.length) + ' ' + vorOrt('in', t.name) : g;
}
/**
 * OMI und die nächste Ausfahrt (Game.exitCall): Sie nennt sie ab at Metern Straße vor der Gabelung (dem ersten
 * Vorwegweiser, signplan.js BOARD_D), bis late Meter davor; eine Ausfahrt, an der die Route vorbeiführt, höchstens alle
 * gap Sekunden. Dreht ein Gebot danach den Plan dort (bis trip.js J.lock davor plant die Fahrt den Zweig neu), sagt sie
 * die Ansage mit dem neuen Plan gleich noch einmal (Game.exitFix) – höchstens bis fix Meter davor: Dort beginnt der
 * Verzögerungsstreifen (trip.js J.decel), ein späterer Satz endete erst an der Gabelung.
 */
// stale: so viele Sekunden darf die Ansage warten (ein laufender Satz redet aus), dann stimmen die Meter nicht mehr
export const EXIT_CALL = { at: 1000, late: 700, gap: 90, stale: 4, fix: 250 };
/** OMIs Satz zur nächsten Ausfahrt (trip.nextExit): Name wie auf dem Schild, Meter in Worten, was die Route dort tut. */
export function exitLine(nx, tempoBerichtigung = 0) {
  const L = BOARD.exit;
  const d = Math.max(50, Math.round(nx.dist / 50) * 50) + ' Metern';
  // die Nummer der Ausfahrt wie im Kästchen der Tafel vor dem Namen („Nächste Ausfahrt: 6 Hanau in 1000 Metern.“)
  const head = fillTemplate(L[nx.kind], { name: nx.kind === 'ausfahrt' && nx.no ? nx.no + ' ' + nx.name : nx.name, d });
  if (nx.kind === 'ende' || (nx.plan !== 'exit' && nx.plan !== 'stay')) return head;
  // (Code-Audit 11 R72-A4: An 260 von 1.718 Gabelungen geht geradeaus eine andere Autobahn weiter. OMI blieb dort „auf der
  // A7“, während der Wagen noch auf der A5 fuhr)
  const richtung = nx.plan === 'exit' ? L.take : fillTemplate(nx.wechsel ? L.weiter : L.stay, { road: nx.road });
  const satz = head + ' ' + richtung;
  if (tempoBerichtigung <= 0) return satz;
  // Die Gabelung kennt der Fahrer schon. Nach dem Gong müssen noch der Satz und der Spurwechsel
  // hineinpassen. Am Kreuz Feuchtwangen/Crailsheim kam „Dort fahren wir ab.“ 42 m zu spät (#541).
  // „A67“ am Satzende wird zu „A siebenundsechzig“. Bis zum nächsten Bild
  // einen kleinen Spielraum lassen, auch wenn es geradeaus dieselbe Autobahn bleibt.
  const zeit = nx.dist / tempoBerichtigung - RUEBER - 0.05;
  const passt = (text) => estimateSpeech(aussprache(text), VOICES.board.rate) * SPEECH_SLACK <= zeit;
  if (passt(satz)) return satz;
  if (nx.plan === 'stay' && !passt(richtung)) return fillTemplate(L.weiterKurz, { road: nx.road });
  return richtung;
}
// Erste Runde: Fährt der Wagen schon im Zielort, wartet das nächste Gebot – höchstens so viele Sekunden nach der
// Einfahrt (wer dort parkt, statt zum Brunnen zu fahren, hält die Bieter nicht ewig auf)
export const TOWN_HOLD = 75;
/**
 * Die Auktion ums Navi-Ziel (der Eigentümer, 20.11.2026: „Gebote dürfen das Ziel nur bis 5 km vor der Ankunft ändern,
 * danach steht es fest.“): Ab lock Navi-Kilometern vor dem Brunnen fällt der Zuschlag (Game.zuschlag) – für den, der
 * vorn liegt; ein laufendes Bieterrennen endet dort, und bis zur Ankunft ruht die Uhr der Gebote. Nach jeder Folge
 * öffnet ein Bieterfenster von window Sekunden (Game.openWindow): Ob und wie schnell jemand bietet, hängt an der
 * Stimmung (economy.js windowBid); bietet niemand, ist der Stream vorbei (Game.streamOver). warn: so viele Sekunden
 * vor dem Ende des Fensters meldet sich der Chat.
 * Dazu die Ausfahrt (der Eigentümer am 19.12.2026, Gate 1 des Spielspaß-Audits, G4: „Das Ziel ist, dass das Ziel auch
 * erreicht werden kann.“ – „Wenn die Autobahnabfahrt, passend zum Ziel abgefahren wurde, soll das Ziel nicht mehr
 * überboten werden“): Ist der Wagen seit dem letzten Gebot auf der Autobahn gefahren und hat er sie an der Ausfahrt
 * verlassen, nach der die Route zum Ziel keine Autobahn mehr kennt, fällt der Zuschlag dort (abfahrtGenommen) – meist
 * lange vor den 5 km. Führt der Weg ohne Autobahn zum Ziel (Landstraße), bleibt es bei den 5 km.
 */
export const AUKTION = { lock: 5, window: 25, warn: 10 };
/**
 * Fernziel (navi.js FERNZIEL): Der Chat feiert es mit seinen Sprüchen über weite Ziele aus dem Archiv (alle Zeilen der
 * Töpfe mit dem Stichwort [weit], data-chat.js), OMI sagt nach der Navi-Durchsage, wann es dort ankommt ({ort}, {uhr}).
 * Entscheidung des Eigentümers 20.12.2026 (Karte „Welche Zeit soll OMI beim Fernziel nennen?“, Code-Audit 11 R35,
 * Frage 1): „Ankunft auf der Reiseuhr“ – dieselbe Minute wie das Kärtchen des Navis („Ankunft 04:30“, navview.js
 * drawBottom: Uhr plus Reisezeit des Rests, auf die Minute abgerundet; fernAnkunft). Vorher sagte OMI die Minuten echter
 * Fahrt („etwa 49 Minuten“), daneben stand auf der Reiseuhr eine Ankunft zehn Stunden später. Gesprochen als „gegen
 * 4:30 Uhr“: Stunde ohne führende Null, wie die Uhrzeiten der Chatzeilen („Um 3:20 Uhr im Zug …“) – so lesen die
 * Stimmen sie als „vier Uhr dreißig“ (nicht „null vier“); „halb fünf“ ginge nur mit gerundeter Minute und wiche dann
 * vom Kärtchen ab.
 */
const FERN_CHAT = [...new Set(Object.values(CHAT).filter(Array.isArray).flat().filter((l) => typeof l === 'string' && l.startsWith('[weit]')))];
const FERN_DURCHSAGE = 'Fernziel: {ort}. Ankunft gegen {uhr} Uhr. Wir gehen auf große Fahrt.';
/** Minute des Tages (0 … 1439), zu der das Navi die Ankunft am Ziel zeigt: Reiseuhr plus Reisezeit des Rests, abgerundet. */
export function fernAnkunft(clockMin, clockSecs) {
  return ((Math.floor(clockMin + clockSecs / 60) % 1440) + 1440) % 1440;
}
/** Die Minute des Tages gesprochen: „4:30“ (Stunde ohne führende Null). */
export const fernUhr = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
/**
 * BrunnenTV unterwegs (Game.wayOffer): Steht der Wagen in einem Ort auf dem Weg neben der Insel seines Brunnens –
 * höchstens before Meter vor bis after Meter hinter dem Halt, wo er am Ziel hält, auf seiner Spur (lane Meter
 * daneben) und langsamer als still m/s –, kann Mini Adam dort eine Folge machen (Taste B, Touch-Knopf). gifts: so
 * viele kleine Brunnenspenden gibt es dafür (economy.js wayGifts; am Ziel sind es mehr und größere Ortsspenden).
 * remind: Steht er länger da, kommt der Hinweis am Rand so viele Sekunden nach dem letzten wieder.
 */
export const WAY = { before: 6, after: 2, lane: 0.8, still: 0.3, gifts: 2, remind: 8 };
/**
 * Halt am Navi-Ziel: Anhalten muss der Spieler selbst (Wer fährt, plan/COMMON.md; das Fenster neben dem Brunnen ist
 * plan.js ZIEL_FENSTER). Der Rand hilft dabei (zielHinweis): tip Meter vor dem Zielpunkt einmal je Ziel; steht der Wagen
 * stand Sekunden still, aber nicht neben dem Brunnen (höchstens near Meter davor oder dahinter), sagt er, wie weit es
 * noch ist oder dass er zu weit ist – alle remind Sekunden wieder, solange er so steht.
 */
export const ZIEL_HALT = { tip: 250, stand: 0.8, near: 60, remind: 6 };
export const ZIEL_TEXT = {
  vorn: '⛲ Ziel in {m} m · neben dem Brunnen selbst anhalten',
  noch: '⛲ Noch {m} m bis neben den Brunnen',
  weit: '⛲ {m} m zu weit · im Stand die Bremse halten: rückwärts',
  spur: '⛲ In der eigenen Spur neben dem Brunnen halten',
};

export class ZielPart {
  // --- Navi ------------------------------------------------------------------------
  /** Kann ein Gebot OMIs gesagte Richtung noch ändern, oder steht ihre Berichtigung noch aus?
   * Der Countdown für Lava wartet die ganze Zeit, das Studio erst kurz vor der Entscheidung. */
  ausfahrtOffen(vorlauf = Infinity) {
    if (!this.exitSaidPlan) return false;
    const nx = this.world.trip().nextExit();
    if (!nx || nx.fork !== this.exitSaid || nx.kind === 'ende') return false;
    if (nx.dist >= J.lock) return nx.dist - J.lock <= vorlauf;
    return nx.dist >= J.decel && nx.plan !== this.exitSaidPlan;
  }

  /**
   * Fährt der Wagen in m Metern dort, wo OMIs Ansage der nächsten Ausfahrt noch nicht verbindlich ist, zwischen dem ersten
   * Vorwegweiser und der Gebotssperre? Ein Countdown für Lava dürfte da nicht beginnen (ausfahrtOffen).
   */
  vorAusfahrt(m) {
    const nx = this.world.trip().nextExit();
    return !!nx && nx.kind !== 'ende' && nx.dist - m <= EXIT_CALL.at + this.player.speed && nx.dist - m >= J.lock;
  }

  /** In den letzten acht Fahrsekunden vor der Gebotssperre kann ein neuer Stimmungsbericht
   * OMIs Berichtigung verdrängen. Beim Anhalten muss das Studio nicht auf die Weiterfahrt warten. */
  stimmungWartet() {
    return this.auction.phase === 'offen' && this.player.speed > 0 && this.ausfahrtOffen(8 * this.player.speed);
  }

  /**
   * OMI nennt die nächste Ausfahrt am ersten Vorwegweiser, wie das Schild am Rand: „Nächste Ausfahrt: Hanau-Nord in
   * 1000 Metern.“ – und sagt dazu, ob die Route dort abfährt oder auf der Autobahn bleibt. Ruhig (EXIT_CALL): Eine
   * Ausfahrt, an der die Route vorbeiführt, nennt sie höchstens alle EXIT_CALL.gap Sekunden; jede Gabelung einmal,
   * nie in einer Szene und nie in einen anderen Satz hinein (wer dann zu spät kommt, entfällt).
   */
  exitCall() {
    const nx = this.world.trip().nextExit();
    if (nx && nx.fork === this.exitSaid) {
      this.exitFix(nx);
      return;
    }
    if (!nx || nx.dist > EXIT_CALL.at) return;
    // (exitSaidPlan: der Plan, den sie zu dieser Gabelung gesagt hat – null, wenn sie sie still übergeht oder ihre
    // Ansage verfiel; gesetzt, wenn sie zu sprechen beginnt, exitSaying)
    this.exitSaidPlan = null;
    this.exitLaut = null;
    if (nx.dist < EXIT_CALL.late) {
      this.exitSaid = nx.fork;
      return;
    }
    if (this.charging || this.tv || this.automat || this.t < this.voiceUntil) return;
    if (!nx.exit && this.t - this.exitSaidT < EXIT_CALL.gap) {
      this.exitSaid = nx.fork;
      return;
    }
    this.exitSaid = nx.fork;
    this.exitSaidT = this.t;
    this.exitAsk(nx, EXIT_CALL.stale, false);
  }

  /**
   * Die genannte Gabelung voraus: Hat ein Gebot den Plan dort umgedreht, den OMI gesagt hat („Dort fahren wir ab.“ –
   * jetzt bleibt die Route auf der Autobahn, oder umgekehrt), sagt sie gleich dieselbe Ansage mit dem neuen Plan und den
   * Metern von dann. Sie wartet nicht, bis sie frei ist: Die Ansage des neuen Ziels kommt erst nach ihrem Gong und
   * dauert, bis die Gabelung fast da ist – unter den Sätzen mit Vorrang kommt zuerst, wer weniger Zeit hat (speech.js),
   * die Navi-Durchsage danach. Spricht gerade jemand anderes, redet er aus. (Audit 8, Befund N2, 16.12.2026: OMI merkte
   * sich nur die Gabelung, nicht ihren Plan – ein Gebot zwischen ihrer Ansage und J.lock drehte die Route, und ihr Satz
   * blieb falsch stehen. Wer nach Gehör fuhr, fuhr falsch.)
   * Die Richtigstellung darf warten, bis der Wagen bei EXIT_CALL.fix ist (ihre Frist), und lautet, wie es ist, wenn sie
   * beginnt (exitWording): Meter und Plan von dann; dreht ein Gebot den Plan bis dahin zurück, entfällt sie. Spricht
   * OMI noch den Satz, den sie berichtigt, redet sie ihn aus – es sei denn, die Richtigstellung begänne danach erst hinter
   * EXIT_CALL.fix: Dann endet er, und sie kommt an seine Stelle (speech.js ersetzt, exitZuSpaet). Geht sie trotzdem
   * verloren, kommt sie wieder, solange sie stimmt und die Gabelung weit genug vorn liegt. Dreht
   * sich der Plan erst nach EXIT_CALL.fix, kann keine Richtigstellung mehr vor der Gabelung enden: Dann nimmt OMI nur
   * zurück, was sie gerade noch Falsches sagt oder was noch im Untertitel steht (exitUnsay).
   * (Audit 9, N2, 16.12.2026: Die Richtigstellung trug die Frist der ersten Ansage, EXIT_CALL.stale, und den Wortlaut vom
   * Einreihen – hinter einer laufenden Durchsage, dem Sprachstudio, der Navi-Durchsage oder OMIs eigenem, nun falschem
   * Satz verfiel sie nach 4 s, exitSaidPlan nannte sie trotzdem gesagt, und sie kam nie wieder. Mit der Prüfung von
   * ansagen-test über 30 Saaten war OMIs letzter Satz an 40 von 278 Gabelungen falsch, deren Plan ein Gebot drehte.)
   */
  exitFix(nx) {
    const said = this.exitSaidPlan;
    if (!said || nx.plan === said || (nx.plan !== 'exit' && nx.plan !== 'stay') || nx.kind === 'ende') return;
    if (nx.dist < EXIT_CALL.fix) {
      this.exitUnsay();
      return;
    }
    // (eine Ansage zu dieser Gabelung ist eingereiht: Sie nimmt den Plan von dann)
    if (this.exitAsking && this.t < this.exitAsking.until) return;
    if (this.charging || this.tv || this.automat) return;
    this.exitSaidT = this.t;
    // Frist: bis der Wagen bei EXIT_CALL.fix ist (fährt er langsamer, kommt sie danach wieder, exitAsking.until)
    this.exitAsk(nx, Math.max(EXIT_CALL.stale, (nx.dist - EXIT_CALL.fix) / Math.max(this.player.speed, 1)), true);
  }

  /**
   * OMIs Ansage zur Gabelung nx.fork einreihen: die erste (fix false) oder eine Richtigstellung. Bis sie beginnt oder
   * entfällt – höchstens bis zu ihrer Frist stale, dann ist sie verfallen oder mit der Warteschlange verloren –, steht sie
   * in exitAsking, und exitFix reiht keine zweite ein. Sie lautet, wie es ist, wenn sie beginnt (exitWording); als
   * Richtigstellung beendet sie OMIs Satz zu dieser Gabelung (exitLaut), wenn sie sonst zu spät käme (exitZuSpaet).
   */
  exitAsk(nx, stale, fix) {
    const ask = { fork: nx.fork, until: this.t + stale + 1, plan: nx.plan, line: null, t0: 0, dur: 0 };
    ask.wortlaut = () => this.exitWording(ask, fix);
    const alt = fix ? this.exitLaut : null;
    this.exitAsking = ask;
    this.say(exitLine(nx), 'talk', {
      priority: false,
      vorn: true,
      stale,
      wortlaut: ask.wortlaut,
      // Beim Gasgeben sind die 250 m früher erreicht als beim Einreihen gedacht. Wenn OMI auf „Hey OMI“
      // antwortet, braucht sie für den Vorrang der Berichtigung die Zeit beim jetzigen Tempo (#541).
      restzeit: fix ? () => {
        const jetzt = this.world.trip().nextExit();
        return jetzt?.fork === ask.fork ? (jetzt.dist - EXIT_CALL.fix) / Math.max(1, this.player.speed) : Infinity;
      } : undefined,
      ersetzt: alt ? (cur) => cur.opts.wortlaut === alt.wortlaut && this.exitZuSpaet(alt) : undefined,
      gesagt: (text, line, d) => this.exitSaying(ask, line, d),
    });
  }

  /**
   * Redete OMI ihren Satz a zu Ende (geschätzte Dauer, echte Stimmen bis SPEECH_SLACK langsamer, dann die Pause der
   * Sprachausgabe und der Gong der Richtigstellung, der erst danach klingt: GONG.omi, Code-Audit 11 R32-Antwort-s), wäre
   * der Wagen schon bei EXIT_CALL.fix – keine Richtigstellung begänne mehr rechtzeitig.
   */
  exitZuSpaet(a) {
    const nx = this.world.trip().nextExit();
    if (!nx || nx.fork !== a.fork) return false;
    return a.t0 + a.dur * SPEECH_SLACK + SATZ_PAUSE + GONG.omi - this.t >= (nx.dist - EXIT_CALL.fix) / Math.max(this.player.speed, 1);
  }

  /**
   * Der Wortlaut der Ansage ask, wenn sie dran ist (speech.js wortlaut): mit den Metern und dem Plan von jetzt – oder
   * null, dann entfällt sie: Die Gabelung liegt nicht mehr vorn, oder die Richtigstellung (fix) hat nichts mehr zu
   * berichtigen oder käme zu spät (EXIT_CALL.fix).
   */
  exitWording(ask, fix) {
    const nx = this.world.trip().nextExit();
    let ok = nx && nx.fork === ask.fork && this.exitSaid === ask.fork;
    if (ok && fix) ok = nx.dist >= EXIT_CALL.fix && (nx.plan === 'exit' || nx.plan === 'stay') && nx.plan !== this.exitSaidPlan;
    if (!ok) {
      if (this.exitAsking === ask) this.exitAsking = null;
      return null;
    }
    ask.plan = nx.plan;
    return exitLine(nx, fix ? this.player.speed : 0);
  }

  /** Die Ansage ask beginnt (line: ihr Untertitel, d: ihre Dauer): Von nun an hat OMI ihren Plan dort gesagt. */
  exitSaying(ask, line, d) {
    if (this.exitAsking === ask) this.exitAsking = null;
    if (this.exitSaid !== ask.fork) return;
    this.exitSaidPlan = ask.plan;
    this.exitLaut = ask;
    Object.assign(ask, { line, t0: this.t, dur: d });
  }

  /**
   * OMIs letzter Satz zur Gabelung voraus stimmt nicht mehr, und keine Richtigstellung kann mehr vor ihr enden: Spricht
   * sie ihn noch, endet er; steht er noch im Untertitel, geht er (Audit 9, N2: nichts Falsches stehen lassen).
   */
  exitUnsay() {
    const a = this.exitLaut;
    if (!a) return;
    this.exitLaut = null;
    if (this.speech.current?.opts.wortlaut === a.wortlaut) this.speech.cancelCurrent(true);
    if (a.line && typeof a.line === 'object') a.line.t = 0;
  }

  updateNavi(dt) {
    const p = this.player;
    const nv = this.navi;
    const A = this.auction;
    // Erst wenn die Warnung an der Reihe ist, hat die Anzeige ihren Wortlaut abgefragt.
    const w = A.wendeHinweis;
    if (w) {
      if (w.t !== nv.target || w.n?.gone || !nv.wendetNoch()) {
        w.n?.drop?.();
        A.wendeHinweis = null;
      } else if (w.antwort && !w.n?.wortlaut) {
        w.antwort = false;
        this.later(1.5, () => nv.target === w.t && this.chat(this.chatLine(CHAT.ortWende)));
      }
    }
    if (nv.opening && !nv.changes) nv.vorrechnen();
    // Ein Gebot rechnet die Entfernungen über die ganze Karte aus, bewertet alle Orte und plant den neuen Weg. In einem Bild
    // stockte es (#549): Die ersten beiden Schritte kommen in die zwei Bilder davor, ihr Ergebnis merken sich trip und navi.
    // Im Bieterfenster würfelt die Kasse, wann es kommt: Dort stehen wenigstens die Entfernungen immer bereit.
    if (nv.trip) {
      if (this.T.bid > dt && this.T.bid <= 2 * dt) this.bidTargets(2 * dt);
      else if (A.phase === 'fenster' || (this.T.bid > dt && this.T.bid <= 3 * dt)) nv.trip.distances(nv.opening);
    }
    // (ein Zwischenstopp, zwischenstopp.js: Solange abgestimmt wird, ruhen die Gebote)
    this.zwischenTick();
    // 5 km vor dem Brunnen oder an der Ausfahrt zum Ziel fällt der Zuschlag: Ab da steht das Ziel fest, und bis zur
    // Ankunft ruht die Uhr der Gebote (AUKTION)
    if (A.phase === 'offen' && nv.target) {
      const sec = this.world.trip ? this.world.trip().section : null;
      if (sec && sec.kind === 'ab') A.abFor = nv.target;
      if (nv.km <= AUKTION.lock || this.taktRest() < TAKT.schluss) this.zuschlag();
      else if (this.abfahrtGenommen()) this.zuschlag(true);
    }
    // (eine Folge unterwegs ändert die Runde nicht: Solange sie läuft, kommt kein Gebot, und ein offenes Bieterfenster
    // wartet, bis sie vorbei ist)
    if (this.tv && this.tv.way) {
      if (A.phase === 'fenster') A.until += dt;
      this.T.bid = Math.max(this.T.bid, 1);
      return;
    }
    if (A.phase === 'fest' || A.phase === 'folge' || A.phase === 'aus') {
      this.T.bid = Math.max(this.T.bid, 1);
      return;
    }
    if (A.phase === 'fenster') {
      // (in einer Szene am Wegrand – Mitleidskauf, Automat, Ladestopp – läuft es nicht ab: Seine letzten warn Sekunden
      // warten, bis sie vorbei ist. Spieler-Probe 29.12.2026, #540: Mitten im Mitleidskauf hieß es „Der Stream ist vorbei“,
      // der Chat verabschiedete sich, und dann erst kaufte Mini Adam ein)
      const wartet = !!(this.charging || this.automat) && A.until - this.t <= AUKTION.warn + dt;
      if (wartet) A.until += dt;
      // das Bieterfenster nach der Folge: Navi-Zeile und roter Balken zählen mit, der Chat kurz vor Schluss auch
      const left = A.until - this.t;
      nv.window = Math.max(0, Math.ceil(left));
      if (!A.warned && !wartet && left <= AUKTION.warn) {
        A.warned = true;
        this.chat(this.chatLine(this.eco.level >= 2 ? CHAT.fensterBald : CHAT.fensterStill));
        this.gags.fail('fenster');
      }
      // ob jemand bietet, würfelt die Stream-Kasse je Schritt nach der Stimmung (economy.js windowBid) – die ersten
      // TV.pause Sekunden gehören James' Aufruf; bietet bis zum Ende niemand, ist der Stream vorbei (endless: dann
      // bietet doch noch jemand)
      const heard = this.t - (A.until - AUKTION.window) >= TV.pause;
      if ((heard && !wartet && this.eco.windowBid(dt)) || (left <= 0 && this.endless)) this.T.bid = 0;
      else if (left <= 0) {
        this.streamOver();
        return;
      } else this.T.bid = Math.max(this.T.bid, 1);
    }
    // (… und ist der Wagen dort schon im Zielort, wartet das nächste Gebot, bis er am Brunnen steht oder vorbeigerollt
    // ist: Die erste Runde soll an einem Brunnen enden, nicht zweihundert Meter davor – höchstens TOWN_HOLD lang)
    this.townT = nv.inTown ? this.townT + dt : 0;
    if (nv.opening && nv.inTown && this.townT < TOWN_HOLD) this.T.bid = Math.max(this.T.bid, 1);
    // (… und steht eine Überfahrt schon fest – der Wagen ist auf dem Weg zu ihrem Terminal oder schon darauf –, wartet
    // das nächste Gebot, bis er drüben ist: Es führte über sie, wohin es auch wollte, zu einem Ort diesseits hin und mit
    // der nächsten Überfahrt zurück (Durchsicht DA4, L1: Gebot auf Mainz am Frankfurter Flughafen, das Navi plante
    // 14.291 km über New York City). Nicht im Bieterfenster: Dort steht der Wagen nach der Folge oft noch am Brunnen –
    // auf einer Insel ohne Straße gleich vor dem Anleger –, und ohne Gebot endete der Stream; ein Ziel von der Insel
    // aus führt ohnehin über eine Überfahrt)
    // (… und läuft dabei ein Rennen – Bieterduell, Bieter-Chaos, Auftritt eines Großbieters –, endet es an der Überfahrt:
    // rennenEndet. Drüben beginnt das nächste Gebot dann erst nach der frischen Pause, gleich unten)
    if (A.phase === 'offen' && nv.crossingLocked && this.rennenLaeuft()) this.rennenEndet();
    if (A.phase === 'offen' && nv.crossingLocked) this.T.bid = Math.max(this.T.bid, 1);
    // (… und drüben angekommen, beginnt die Pause bis zum nächsten Gebot frisch: Das aufgestaute Gebot kam sonst eine
    // Sekunde nach dem Übergang, noch auf dem Ankunftsterminal, und führte bei einem Inselziel – Helgoland, Sylt,
    // Kapstadt – gleich wieder zurück, bevor der Wagen den Brunnen erreichte. Code-Audit 10, Entscheidung des
    // Eigentümers 18.12.2026: „Erst nach frischer Pause“)
    // Dieselbe Pause gilt für das Glücksrad, den anderen Weg zu einem neuen Ziel (memes.js updateRad): Wurde es in der
    // Sperre fällig, drehte es gleich am Übergang los und setzte vier Sekunden später, noch auf dem Ankunftsterminal,
    // ein Ziel zurück über die Überfahrt (Audit 11 R13-U1, 19.12.2026: Folkestone → Krakau, Birx, Mellieha)
    if (this.crossWas && !nv.crossingLocked && A.phase === 'offen') {
      this.T.bid = Math.max(this.T.bid, this.bidPlan.delay);
      this.memes.radT = Math.max(this.memes.radT, this.t + this.T.bid);
    }
    this.crossWas = !!nv.crossingLocked;
    // (hat der Hausmeister der Großfamilie seinen Auftritt, lafamila.js, wartet der Großbieter: Mittendrin ist der Chat knapp
    // drei Sekunden weg, und sein Gebot ginge unter)
    if (this.bidPlan.kind === 'bontana' && this.gags.famila.laeuft) this.T.bid = Math.max(this.T.bid, 1);
    if (this.T.bid <= 0) {
      const plan = this.bidPlan;
      const siegen = this.bidTargets().find((x) => x.special === 'siegen');
      // (nicht als erstes Gebot einer Runde: Die beginnt beim Zehner, auch wenn sie ohne Chaos beginnt, economy.js AUFTAKT)
      if (plan.kind === 'step' && !this.roundNew && siegen && nv.target !== siegen && chance(0.16)) {
        // Siegen wird geboten … und sofort überboten
        const n = viewerName();
        // Das Siegen-Gebot zählt wirklich: Das Navi stellt kurz auf Siegen um (Navi und James sagen dasselbe), die
        // Kasse bekommt den Zehner, und das Gegengebot liegt darüber.
        nv.overbid(p.s, n, this.eco.extraBid(), siegen);
        merkGebot(this.save, places[siegen.place].key);
        this.stats.naviChanges++;
        this.stats.topBid = Math.max(this.stats.topBid, nv.gebot);
        this.earn(nv.bid, 'Navi-Gebote', { silent: true });
        this.thank('bids', n, nv.bid);
        this.bot('james', `${n} bietet ${fmtEuro(nv.bid)} – neues Ziel: Siegen`);
        this.bidChip(n, siegen);
        this.chat(this.chatLine(['SIEGEN!', 'Siegen? 👀', 'Diesmal Siegen!']));
        // bis das Gegengebot da ist, ruht die Uhr
        this.T.bid = 99;
        // (solange das Gegengebot aussteht, beginnt keine Abstimmung über einen Zwischenstopp: zwischenTick)
        this.siegenGegen = true;
        // (Hält der Wagen in der Zwischenzeit am Brunnen von Siegen, gehört das nächste Gebot zur neuen Runde)
        // (… es sei denn, in der Zwischenzeit fiel der Zuschlag: Dann setzt sich Siegen durch)
        // (… oder steht inzwischen eine Überfahrt fest – siehe oben)
        // (… und hat Mini Adam inzwischen eine Folge unterwegs begonnen (Taste B), wartet das Gegengebot, bis sie vorbei
        // ist: Solange sie läuft, kommt kein Gebot, siehe oben. Audit 11 R12-B1, 19.12.2026: Es kam mitten in die Folge)
        const gegen = () => {
          if (this.roundNew || this.navi.stopping || this.auction.phase !== 'offen' || this.navi.crossingLocked) return void (this.siegenGegen = false);
          if (this.tv) this.later(0.5, gegen);
          else {
            this.siegenGegen = false;
            this.changeNavi(true);
          }
        };
        this.later(2.2, gegen);
      } else this.changeNavi(false);
    }
  }

  /**
   * Läuft ein Rennen (Bieterduell, Bieter-Chaos, Auftritt eines Großbieters)? Sein erstes Gebot fiel schon, und das nächste
   * geplante gehört noch dazu (bidPlan; mit first steht das Rennen erst bevor, wie beim Zuschlag, R20-D1).
   */
  rennenLaeuft() {
    const p = this.bidPlan;
    return !p.first && (p.kind === 'chaos' || p.kind === 'duel' || p.kind === 'bontana');
  }

  /**
   * Läuft ein Bieterduell oder der Auftritt eines Großbieters? Sein nächstes Gebot steht an (bidPlan) und ist nicht sein erstes.
   * Game.duel sagt das nicht: Es bleibt nach dem Duell bis zum Zuschlag gesetzt. Nur ein laufendes Duell sperrt die
   * Zwischenstopp-Abstimmung (zwischenTick) und das Glücksrad (memes.js updateRad); ist es entschieden, darf in
   * derselben Runde wieder abgestimmt werden und das Rad wieder drehen. Entscheidungen des Eigentümers 19.12.2026: G5 für
   * die Abstimmung (Code-Audit 11 R25-G5-Antwort-3), dieselbe Regel fürs Glücksrad (R27-G-Antwort-a; bis dahin drehte
   * nach einem entschiedenen Duell bis zum Zuschlag kein Rad mehr).
   */
  duellLaeuft() {
    const p = this.bidPlan;
    return (p.kind === 'duel' || p.kind === 'bontana') && !p.first;
  }

  /**
   * Ein Rennen endet an der Überfahrt (updateNavi, sobald sie feststeht): Der Rest seiner Gebote entfällt wie beim
   * Zuschlag (eco.cutRace), die beiden Ziele des Duells sind vergessen, und das nächste Gebot plant sich neu wie nach
   * dem Ende eines Rennens – drüben kommt es erst nach dieser Pause (die frische Pause in updateNavi). Wer vorn lag,
   * behält sein Ziel, und OMI sagt es gleich an wie am Ende jedes Rennens, mit Gewinner und Betrag (announceTarget:
   * dieselbe Navi-Durchsage, dieselbe Warteschlange; der Zuschlag später sagt sie nicht noch einmal, und war genau
   * dieses Ziel mit Bieter und Betrag schon angesagt, kommt sie wie beim Duell nicht doppelt). Entscheidung des
   * Eigentümers 19.12.2026, „OMI sagt Gewinner und Betrag“: „Wie am Ende eines Duells nennt OMI an der Überfahrt, wer
   * das Rennen mit welchem Betrag gewonnen hat.“ (Bis dahin endete das Rennen still, Audit 11 Antwort-12.)
   * Entscheidung des Eigentümers 19.12.2026, „Ja, drüben neu anfangen“: „Ein Duell oder Bieter-Chaos endet an der
   * Überfahrt; drüben beginnt die nächste Runde erst nach der gewohnten frischen Pause.“ Vorher ruhte das Rennen nur:
   * Drüben ging es nach seiner Pause von 1,3 bis 5,5 s weiter, noch auf dem Ankunftsterminal, und im Duell stellte das
   * Gebot des Herausforderers das Navi auf sein Ziel diesseits, zurück über die Überfahrt (Audit 11 R13-U-F1: Erlensee →
   * London, drüben Brüssel, London, Brüssel binnen 5 s).
   */
  rennenEndet() {
    const nv = this.navi;
    this.eco.cutRace();
    this.duel = null;
    // (das geplante Gebot des Rennens entfällt: Die Takt-Leiter steigt nicht um seine Stufe)
    this.bidPlan = this.eco.nextBid({ bid: nv.bid, drive: nv.driveSecs(), opening: nv.opening, entfaellt: true });
    this.T.bid = Math.max(this.T.bid, this.bidPlan.delay);
    if (nv.target) this.announceTarget(nv.target);
  }

  /**
   * Ein Zuschauer überbietet. Jedes Gebot wird bezahlt (zurück gibt es nichts) und landet in der Stream-Kasse;
   * wie viel draufgelegt wird und wann das nächste Gebot kommt, plant economy.js (bidPlan).
   */
  changeNavi(siegenOverbid) {
    const p = this.player;
    const nv = this.navi;
    const plan = this.bidPlan;
    const chaos = plan.kind === 'chaos';
    // neue Runde nach einer Ankunft: Es geht wieder beim ersten Zehner los (und das Bieterfenster ist zu)
    if (this.roundNew) {
      this.roundNew = false;
      nv.bid = 0;
    }
    if (this.auction.phase === 'fenster') {
      this.auction.phase = 'offen';
      nv.window = 0;
    }
    let bidder = viewerName();
    let target;
    // ganz selten ein Fernziel (navi.js FERNZIEL): ein hohes Gebot weit über den Takt hinaus, gleich mit Zuschlag
    const fern = (plan.kind === 'step' || plan.kind === 'big' || (chaos && plan.first)) && this.auction.phase === 'offen' && !nv.crossingLocked && nv.fernFrei() && chance(FERNZIEL.chance) ? nv.fernZiel() : null;
    if (fern) {
      target = fern.t;
      plan.increment = Math.max(plan.increment, pick(FERNZIEL.gebot) - nv.bid);
    } else if (plan.kind === 'duel' || plan.kind === 'bontana') {
      // Bieterduell: Zwei schaukeln sich hoch, jeder mit seinem Ziel – der Herausforderer und wer gerade vorn lag
      // (der Auftritt eines Großbieters, plan.kind 'bontana', läuft genauso, nur ist er der Herausforderer: BontanaBack
      // oder Scarbex, grosse.js)
      if (plan.first || !this.duel) {
        const holder = nv.bidder === 'Mini Adam' ? viewerName() : nv.bidder;
        if (plan.kind === 'bontana') bidder = this.grosse.bieter(plan.first).name;
        this.duel = { n: 0, who: [{ name: bidder, target: this.pickBidTarget() }, { name: holder, target: nv.target }] };
      }
      const d = this.duel.who[this.duel.n++ % 2];
      bidder = d.name;
      target = d.target;
    }
    // Fährt der Wagen schon durch den Zielort, nimmt ihm dieses Gebot das BrunnenTV vor der Nase weg
    const snatched = nv.inTown;
    const t = nv.overbid(p.s, bidder, plan.increment, target || this.pickBidTarget());
    // (der Spielstand merkt sich jeden Ort, auf den je geboten wurde: Aus ihnen wählt das Glücksrad)
    merkGebot(this.save, places[t.place].key);
    this.stats.naviChanges++;
    this.stats.topBid = Math.max(this.stats.topBid, nv.gebot);
    this.earn(nv.bid, 'Navi-Gebote');
    this.thank('bids', bidder, nv.bid);
    // (echte Orte heißen überall wie auf ihrer Ortstafel, auch wenn es eilt) – jedes Gebot im Chat und am Rand
    this.bot('james', `${bidder} bietet ${fmtEuro(nv.bid)} – neues Ziel: ${t.name}`);
    this.bidChip(bidder, t);
    if (siegenOverbid) this.later(0.8, () => this.chat(this.chatLine(['Siegen wurde überboten. Wie immer 😂', 'Nicht schon wieder Siegen verpasst', 'Klassiker'])));
    this.eco.cheer(chaos ? 'bidChaos' : plan.kind === 'big' || plan.kind === 'bontana' ? 'bidBig' : 'bid');
    // Echte Orte liegen Minuten auseinander – die Stream-Kasse plant die Ruhe danach mit der Fahrzeit des Navis
    const next = this.eco.nextBid({ bid: nv.bid, drive: nv.driveSecs(), opening: nv.opening });
    this.bidPlan = next;
    this.T.bid = next.delay;
    if (fern) {
      this.fernziel(t, bidder);
      return;
    }

    // Was der Chat dazu sagt
    if (chaos) {
      this.audio.tone(1174.7, 0.07, 'triangle', 0.035);
      if (plan.first) {
        // (nicht „Jeder legt einen Zehner drauf!“: Jedes siebte Gebot springt um 20 oder 30 €, CHAOS_JUMPS. Code-Audit 11
        // R82-A45, 31.12.2026, beim Mitlesen)
        this.ui.toast('🤑 Bieter-Chaos im Chat: Ein Gebot jagt das nächste!', 'info');
        this.burst(CHAT.zehnerChaos, 2, 2.5);
      } else if (chance(0.3)) this.chat(this.chatLine(CHAT.zehnerChaos));
    } else {
      this.audio.naviAlert();
      if (plan.kind === 'duel') {
        if (plan.first) {
          this.ui.toast(`🤑 Bieterduell: ${this.duel.who[0].name} gegen ${this.duel.who[1].name}`, 'info');
          this.burst(CHAT.bidDuel, 3, 3);
        } else if (chance(0.4)) this.chat(this.chatLine(CHAT.bidDuel));
        if (next.kind !== 'duel' || next.first) this.later(1.6, () => this.chat(this.chatLine(CHAT.bidDuelEnd)));
      } else if (plan.kind === 'bontana') this.bontanaChat(plan, bidder);
      else if (plan.kind === 'big') {
        this.ui.toast(`🤑 Großes Gebot: ${fmtEuro(nv.bid)} von ${bidder}`, 'good');
        this.burst(CHAT.zehnerGross, 3, 2.5);
      } else this.burst(CHAT.ortChanged, 2, 3);
    }
    if (snatched) this.later(1, () => this.burst(CHAT.brunnenWeg, 2, 2.5));
    // OMI und der Hinweis aufs neue Ziel kommen erst, wenn es kurz stehen bleibt – im Chaos und im Duell kämen sie
    // nicht hinterher
    if (next.delay > 6) {
      if (chaos) this.later(rand(2.5, 4), () => this.chat(this.chatLine(CHAT.bidCalm)));
      // Auch der Chat staunt erst dann über Siegen und Trier, und nicht, wenn sein Satz eben erst dastand. (Im Duell kommt
      // der Ort mit jedem zweiten Gebot wieder: „SIEGEN SETZT SICH DURCH?!“ stand dreimal in 16 Sekunden im Chat, und
      // zweimal war Siegen gleich wieder überboten. Rüttel-Probe, 22.12.2026)
      // Trier: 2021 zweimal angesteuert, nie erreicht (data-memes.js) – der Chat glaubt nicht daran
      const staunen = { siegen: ['SIEGEN SETZT SICH DURCH?! 😱'], trier: ['TRIER?! Das schaffen wir nie 😂', 'Jetzt der dritte Versuch nach Trier 🍷', 'Ich glaub es erst, wenn wir da sind'] }[t.special];
      if (staunen && !staunen.every((l) => this.eben(l))) this.later(1.4, () => this.chat(this.chatLine(staunen)));
      this.announceTarget(t, true, '', plan.increment >= 100);
      // das Ziel steht eine Weile (nicht beim Auftritt eines Großbieters): Einmal je Stream bietet derselbe Bieter gleich noch
      // einmal, einen Cent mehr (memes.js)
      if (plan.kind !== 'bontana') this.memes.bid(bidder, t, next.delay);
      this.onMood('curious', 1);
      this.zielHinweise(t, nv.wende, true);
    }
  }

  /**
   * Was außer der Navi-Durchsage zu einem neuen Ziel gehört, steht am Rand: der Hinweis zum Ort und „Bitte wenden“, wenn
   * die Fahrt zurückführt (wende). Dann wendet sie über die nächste Ausfahrt und ihre Rampen, und das muss der Spieler
   * fahren, darum eine Warnung. (Code-Audit 11 R78-A26, 24.12.2026: Bei einem Fernziel und bei jedem anderen, das OMI erst
   * mit dem Zuschlag ansagt, fehlte beides. Nach Sylt etwa stand das Interview bei Radio Nordfriesland nie da)
   */
  zielHinweise(t, wende, antwort = false) {
    const nv = this.navi;
    if (t.note) this.ui.toast('📍 ' + t.note, 'info', 'navi');
    if (!wende) return;
    const zeigen = () => {
      const text = '↩️ Navi: „Bitte wenden“ – über die nächste Ausfahrt';
      const wortlaut = () => nv.target === t && nv.wendetNoch() ? text : null;
      if (!wortlaut()) return;
      const n = this.ui.toast(text, 'warn', 'wende', null, { wortlaut });
      this.auction.wendeHinweis = { t, n, antwort };
    };
    // Bei einer nahen Ausfahrt die Warnung sofort einreihen, solange noch Zeit zum Einordnen bleibt.
    if (nv.trip.guidance().dist <= (3.5 + RUEBER) * Math.max(1, this.player.speed)) zeigen();
    else this.later(3.5, zeigen);
  }

  /**
   * Ein Fernziel ist geboten (navi.js FERNZIEL): Es wird besonders angekündigt und gefeiert – Fanfare und Zuschlag
   * gleich (das hohe Gebot kauft die ganze Fahrt), groß am Rand, James, der Chat mit seinen Sprüchen über weite Ziele
   * aus dem Archiv, und nach der Navi-Durchsage sagt OMI, wann es dort ankommt (Reiseuhr). Gefeiert wird auch die Ankunft (onArrive).
   */
  fernziel(t, bidder) {
    const nv = this.navi;
    nv.fernN++;
    this.fern = { t, bidder, bid: nv.bid };
    this.eco.cheer('bidBig');
    // (Rand und OMI nennen die Ankunft auf der Reiseuhr wie das Kärtchen des Navis: Entscheidung des Eigentümers
    // 20.12.2026, siehe FERN_DURCHSAGE)
    const an = fernAnkunft(this.clock, nv.clockSecs());
    this.ui.toast(`🌍 Fernziel! ${bidder} bietet ${fmtEuro(nv.bid)} für ${t.name} · Ankunft ${fmtClock(an)}`, 'good', 'fern', null, FRIST.neu);
    this.bot('james', `🌍 FERNZIEL! ${bidder} bietet ${fmtEuro(nv.bid)} für ${t.name}. Das ist kein Gebot, das ist eine Reise!`);
    this.audio.naviAlert();
    this.burst(FERN_CHAT, 4, 4);
    this.later(2.2, () => this.burst(CHAT.zehnerGross, 2, 2.5));
    this.zuschlag(false, true);
    // (lautet, wie es ist, wenn OMI spricht – nach einer Folge, die sie abbrach, mit der Ankunft, die das Navi dann
    // zeigt; steht ein anderes Ziel im Navi, entfällt sie. R29-Antwort-13, Game.say wortlaut)
    const wortlaut = () => {
      if (nv.target !== t || this.fern?.t !== t) return null;
      const s = nv.clockSecs();
      return fillTemplate(FERN_DURCHSAGE, { ort: t.name, uhr: fernUhr(Number.isFinite(s) ? fernAnkunft(this.clock, s) : an) });
    };
    this.say(fillTemplate(FERN_DURCHSAGE, { ort: t.name, uhr: fernUhr(an) }), 'happy', { navi: true, wortlaut });
    this.onMood('curious', 1);
  }

  /**
   * Die Ziele, auf die gerade geboten werden kann (je Ziel: name, optional weight, special, note): die echten Orte der
   * Karte, die die Fahrt von hier über Straßen erreicht – gewichtet nach Bekanntheit, Entfernung und Neuheit
   * (WorldNavi.candidates).
   */
  /** So viele Sekunden bleiben der Runde noch bis zum nächsten Brunnen (navi.js TAKT: round, in der ersten Runde erste). */
  taktRest() {
    return (this.navi.opening ? TAKT.erste : TAKT.round) - this.eco.sinceArrival;
  }

  bidTargets(vor = 0) {
    // (wie viel Zeit der Runde bleibt: seit der letzten Ankunft, am Anfang seit dem Start – navi.js TAKT round. vor: so viele
    // Sekunden vor dem Gebot fragt updateNavi. Die Auswahl gilt je 30 Sekunden Restzeit, und lag die Grenze genau zwischen
    // beiden Bildern, rechnete das Bild des Gebots doch noch einmal: ein Fund der Rüttel-Probe, 29.12.2026)
    this.navi.budget = this.taktRest() - vor;
    return this.navi.candidates();
  }

  /**
   * Wohin der nächste Bieter will (nie dorthin, wo es ohnehin gerade hingeht). Bliebe nichts zur Wahl, irgendein anderer
   * Ort der Karte außer dem Startort: Ein Gebot braucht ein Ziel.
   */
  pickBidTarget() {
    const nv = this.navi;
    let list = this.bidTargets();
    // Im Takt (navi.js TAKT): Die Karte schätzt die Fahrzeit nur (ohne den Weg aus dem Ort, ein Wenden, den Ladestopp);
    // ob das Ziel wirklich in die Zeit passt, die der Runde bleibt, rechnet die Fahrt selbst nach (trip.whatIf). Passt
    // es nicht (mit TAKT.reserve Sekunden Luft für Ladestopp und Ortsdurchfahrten), wählt der Chat ein anderes, höchstens
    // TAKT.pruef Mal; sonst das nächste der geprüften.
    if (!nv.opening && list.length) {
      const hi = taktFenster(nv.budget).hi - TAKT.reserve;
      let best = null;
      for (let i = 0; i < TAKT.pruef && list.length; i++) {
        const t = this.eco.pickTarget(list, nv.target);
        if (!t) break;
        const secs = nv.trip.whatIf(t.place).secs;
        if (secs <= hi) return t;
        if (isFinite(secs) && (!best || secs < best.secs)) best = { t, secs };
        list = list.filter((x) => x !== t);
      }
      if (best) return best.t;
    }
    return this.eco.pickTarget(list, nv.target) ?? nv.targets.find((t) => t !== nv.target && t.place !== nv.trip.home);
  }

  /**
   * Die Folge ist vorbei: Das Bieterfenster der neuen Runde geht auf. James eröffnet es, Navi-Zeile und roter Balken
   * zählen die Sekunden. Wann das erste Gebot kommt – oder ob keins –, würfelt die Stream-Kasse Schritt für Schritt
   * nach der Stimmung (updateNavi, economy.js windowBid); ohne Gebot endet der Stream (außer endless: Prüfstände).
   */
  openWindow() {
    const A = this.auction;
    A.phase = 'fenster';
    A.until = this.t + AUKTION.window;
    A.warned = false;
    this.navi.window = AUKTION.window;
    this.T.bid = Math.max(this.T.bid, 1);
    this.bot('james', `Neue Runde! Wohin geht es als Nächstes? Gebote ab 10 € – ihr habt ${AUKTION.window} Sekunden.`);
  }

  /**
   * Im Bieterfenster hat niemand geboten: Der Stream ist vorbei. James schreibt es, das Sprachstudio sagt es durch
   * (so wichtig wie die Navi-Durchsage zu einem neuen Ziel), der Chat verabschiedet sich, dann der Abspann mit dem
   * Grund 'stream' (wie nach der Werkstatt, menus.js REASONS) – erst, wenn die Durchsage zu Ende ist: Spricht gerade
   * jemand, wartet sie, bis er fertig ist (Game.endNach; Audit 8, Befund SZ2, 16.12.2026).
   */
  streamOver() {
    this.auction.phase = 'aus';
    this.navi.window = 0;
    this.bot('james', 'Keine Gebote mehr – niemand will weiter. Der Stream ist vorbei. Danke fürs Zuschauen! ❤');
    const dur = this.studio.announce(STUDIO.keineGebote);
    this.burst(CHAT.streamEnde, 3, 2.4);
    this.endNach('stream', STUDIO.keineGebote, Math.max(3.2, dur + 1.2));
  }

  /**
   * Das Glücksrad hat gewählt (memes.js): Wer gespendet hat, setzt das Ziel t – ohne Gebot (das führende bleibt, wie es
   * ist), aber mit allem, was zu einem neuen Ziel gehört: Navi-Durchsage, Hinweis zum Ort, „Bitte wenden“.
   * Das führende Gebot bleibt mit seinem Bieter und Betrag (samt einem Cent mehr): Navi-Zeile, Mittelbildschirm und der
   * Zuschlag nennen danach den letzten echten Bieter, nicht den Spender des Rads – der hat nie geboten. Die Durchsage
   * des Rads nennt den Spender ohne Betrag (er hat das Ziel umgestellt). Entscheidung des Eigentümers 19.12.2026 auf
   * Code-Audit 11 R26, Frage 1, „der letzte echte Bieter mit seinem Betrag“ (R27-G-Antwort-f; bis dahin hieß es danach
   * „Gebot 110 € von <Spender>“, „🔨 Zuschlag: <Spender> · 110 €“, „Zuschlag für <Spender>: 110 €!“). Ein Rad ohne
   * echten Bieter gibt es nicht: Es dreht nur in der offenen Auktion mit mindestens RAD.minBid, und offen wird sie nur
   * mit einem Gebot (changeNavi; nach dem Vorbeirollen läuft dieselbe Runde weiter, tickHalt).
   */
  wheelTarget(name, t) {
    const nv = this.navi;
    if (this.auction.phase !== 'offen' || nv.stopping || t === nv.target || nv.crossingLocked) return;
    const { bidder, cent } = nv;
    nv.overbid(this.player.s, bidder, 0, t);
    nv.cent = cent;
    // (kein Navi-Gebot: stats.naviChanges zählt die Gebote – Abspann „Navi-Gebote · höchstes“, Pause „Navi-Gebote“,
    // Job „25 Navi-Gebote überstehen“ – wie „Danke an · Navi-Gebote · N Gebote“ darunter. Code-Audit 11 R26-Z1,
    // 19.12.2026: Das Rad zählte mit, und der Abspann nannte nach jedem Rad ein Gebot mehr als die Liste der Bieter)
    this.ui.toast(`🎡 Glücksrad: ${t.name}`, 'good', 'auktion', null, FRIST.neu);
    this.audio.naviAlert();
    this.announceTarget(t, false, name);
    this.onMood('curious', 1);
    this.zielHinweise(t, nv.wende);
    // Ein Rennen, das erst bevorsteht (bidPlan.first: Bieterduell, Großbieter, Bieter-Chaos), bleibt geplant
    // und beginnt nach dem Rad, wenn seine Pause um ist (updateRad hielt sie mindestens bis zum Stehen an) – mit seinem
    // Auftakt, und wer vorn lag, verteidigt das Ziel des Rads. Entscheidung des Eigentümers 19.12.2026, Code-Audit 11
    // R29-G-Antwort-j („beginnt danach, entfällt nicht“). Ein neuer Plan ließe es ohne Auftakt weiterlaufen: economy.js
    // hat seine Gebote schon gezählt (bids.duel, bids.bontana), und ein alter g.duel stellte die Bieter.
    const plan = this.bidPlan;
    if (plan.first && (plan.kind === 'duel' || plan.kind === 'bontana' || plan.kind === 'chaos')) return;
    // sonst plant sich die nächste Bieterrunde neu: mit der Fahrzeit zum neuen Ziel (das geplante Gebot entfällt, es fiel
    // nie: Die Takt-Leiter steigt nicht um seine Stufe – Code-Audit 11 R22-D1)
    this.bidPlan = this.eco.nextBid({ bid: nv.bid, drive: nv.driveSecs(), opening: nv.opening, entfaellt: true });
    this.T.bid = this.bidPlan.delay;
  }

  /**
   * Ein Cent mehr (data-memes.js CENT_MEHR; Twitch-Clip vom 08.11.2025, „von Bulgarien zu Bulgarien“): Wer vorn liegt,
   * bietet für sein eigenes Ziel noch einmal, einen Cent mehr. Das Gebot wird bezahlt wie jedes andere, James meldet
   * es, die Navi-Durchsage kommt ein zweites Mal mit demselben Ziel, der Chat staunt, das Sprachstudio liest Adams
   * Worte vor. Nur, wenn sich seitdem nichts geändert hat (dasselbe Ziel, derselbe Bieter, die Auktion offen).
   * In einer Folge BrunnenTV entfällt er, ebenso während einer Zwischenstopp-Abstimmung (zwVote): „Solange abgestimmt
   * wird, ruhen die Gebote“ (Entscheidung des Eigentümers 19.12.2026, G5, auf Code-Audit 11 R24, Frage 1 –
   * R26-G5-Antwort-4; bis dahin bot derselbe Bieter mitten in der Abstimmung einen Cent mehr, mit James' Gebotszeile,
   * Kasse und einer zweiten Navi-Durchsage). Ebenso, solange das Glücksrad dreht (memes.rad): Es sucht gerade ein neues
   * Ziel, die Navi-Durchsage nannte sonst mittendrin noch einmal das alte. Er kommt nicht nach: einmal je Stream, und
   * dieser ist verbraucht.
   */
  centMehr(bidder, t) {
    const nv = this.navi;
    if (this.auction.phase !== 'offen' || nv.stopping || nv.target !== t || nv.bidder !== bidder || nv.cent || this.tv || this.zwVote || this.memes.rad) return false;
    nv.cent = 0.01;
    const b = nv.gebot;
    nv.changes++;
    merkGebot(this.save, places[t.place].key);
    this.stats.naviChanges++;
    // Das höchste Gebot des Streams (Statistik im Abspann) zählt den Cent mit: War der Cent mehr das höchste, steht dort
    // „90,01 €“ wie in der Liste der Bieter darunter. (Der Eigentümer, 19.12.2026, auf Audit 11 R15, Frage 2: „Ja, mit
    // Cent“)
    this.stats.topBid = Math.max(this.stats.topBid, b);
    this.earn(b, 'Navi-Gebote');
    this.thank('bids', bidder, b);
    this.bot('james', `${bidder} bietet ${fmtEuro(b, 2)} – neues Ziel: ${t.name}`);
    this.bidChip(bidder, t);
    this.audio.naviAlert();
    this.auction.said = null;
    this.announceTarget(t);
    this.memes.centMehr(t);
    return true;
  }

  /** Das Gebot am Rand (oben, als Hinweis der Auktion – ein neues ersetzt das alte): wer vorn liegt, wie viel, wohin. */
  bidChip(bidder, t) {
    const nv = this.navi;
    this.gebotT = this.t;
    this.ui.toast(`🔨 ${bidder} bietet ${nv.gebotText} → ${t.name}`, 'info', 'auktion');
  }

  /**
   * Ein neues Ziel steht (das letzte Gebot eines Rennens, ein Rennen endet an der Überfahrt – rennenEndet –, ein
   * einzelnes ruhiges Gebot oder der Zuschlag): die
   * Navi-Durchsage – Gong, OMI sagt, wer das Ziel geändert hat, für wie viel und wohin („Das Naviziel wurde von
   * Dachs umgestellt für 40 €. Das neue Ziel lautet Würzburg.“), großer Untertitel unten (Besitzer, 26.11.2026: „muss auf jeden Fall abgespielt werden und wenn
   * die Durchsage kommt, ist es ein großes Ding“; sie ersetzt „Ferngesteuert von“ im Navi). Sie geht nie verloren: in
   * einer Szene wartet sie bis zu deren Ende (say, heldSay), in der Warteschlange veraltet sie nicht. Die Navi-Zeile
   * zeigt das Ziel hervorgehoben.
   * Ort und Wende haben eigene Schlüssel, damit die Warnung einen noch wartenden Ortshinweis nicht verdrängt.
   * Dieselbe Durchsage kommt nicht zweimal (das letzte Gebot eines Rennens und der Zuschlag darauf): auction.said merkt
   * sich Ziel, Bieter und Betrag. Endet ein Rennen beim Ziel, das schon angesagt war, aber mit anderem Bieter oder
   * Betrag, sagt OMI es noch einmal an – mit dem Gewinner und seinem Gebot, im selben Wortlaut wie beim Cent mehr
   * (Entscheidung des Eigentümers 19.12.2026: „Ja, mit neuem Bieter und Betrag“; bis dahin merkte sich said nur das
   * Ziel, und die letzte Durchsage nannte den alten Bieter und Betrag. Audit 11 R12, Frage F1).
   */
  announceTarget(t, betrag = true, rad = '', sprung = false) {
    const nv = this.navi;
    const s = this.auction.said;
    if (s && s.t === t && s.wer === nv.bidder && s.gebot === nv.gebot) return;
    // (gesagt: OMI spricht die Durchsage schon – erst dann warnt sie für dieses Ziel noch einmal früh, akku.js
    // journeyBattery, Code-Audit 11 R18-D1)
    // (said merkt sich das führende Gebot, auch nach dem Glücksrad: Der Zuschlag darauf sagt das Ziel nicht noch einmal
    // an – mit dem letzten echten Bieter und seinem Betrag für ein Ziel, das er nie geboten hat. R27-G-Antwort-f)
    const said = (this.auction.said = { t, wer: nv.bidder, gebot: nv.gebot, gesagt: false });
    this.naviSaidT = this.t;
    // (der echte Wortlaut von 2024 mit Betrag; das Glücksrad setzt ein Ziel ohne Gebot, betrag = false: Umgestellt hat
    // es sein Spender, rad)
    const wer = rad || nv.bidder;
    const text = !wer ? BOARD.neuesZielChat : betrag && nv.bid > 0 ? BOARD.neuesZiel : BOARD.neuesZielOhneBetrag;
    // (sie gilt, solange dieses Ziel im Navi steht und sie die letzte Durchsage dazu ist – nach einer Folge, die sie
    // abbrach, oder einer Szene, in der sie wartete, entfällt sie sonst: Ein neues Ziel oder ein neuer Bieter hat seine
    // eigene. Regel des Eigentümers 19.12.2026, „Es ist wichtig, dass die Ansagen zur aktuellen Situation passen“,
    // Code-Audit 11 R29-Antwort-13; bis dahin kam nach der Folge die Durchsage eines Ziels, das längst überboten war)
    const satz = fillTemplate(text, { wer, betrag: fmtEuro(nv.gebot, nv.gebot % 1 ? 2 : 0), ort: t.name });
    // (steuert das Navi erst einen Zwischenstopp an, bleibt t das Ziel der Runde, nv.haupt: Die Durchsage gilt weiter –
    // OMI sagt beides, das Ziel der Runde und den Zwischenstopp. Entscheidung des Eigentümers 20.12.2026, Code-Audit 11
    // R32-Antwort-t: zwischenWahl ruft zuschlag und gleich danach zwischenZiel, und die eben bestellte Durchsage
    // entfiel, weil jetzt der Zwischenstopp im Navi stand)
    const wortlaut = () => ((nv.target === t || nv.haupt === t) && this.auction.said === said ? satz : null);
    this.say(satz, 'happy', {
      navi: true, wortlaut, gesagt: () => (said.gesagt = true),
      nachSatz: sprung ? () => this.oha.merke('gebot', wortlaut) : null,
    });
    this.ui.naviNews();
    // das Münchner Herz (data.js CREW): einmal je Stream, wenn München im Navi steht
    if (t.name === 'München' && !this.herzMuenchen) {
      this.herzMuenchen = true;
      this.later(CREW.herzAfter, () => this.chat(CREW.herzMuenchen, CREW.heart));
    }
  }

  /**
   * Der Zuschlag (AUKTION.lock Navi-Kilometer vor dem Brunnen): Wer jetzt vorn liegt, bekommt das Ziel. Ein laufendes
   * Rennen (Chaos, Duell, Großbieter) endet hier, der Rest seiner Gebote entfällt. Kurze Fanfare, oben am Rand der
   * Gewinner mit Betrag, James und der Chat feiern ihn; stand das Ziel noch nicht angesagt, sagt OMI es jetzt.
   */
  /**
   * Hat der Wagen die Ausfahrt zum Ziel genommen (AUKTION)? Er war seit dem Gebot auf diesem Ziel auf der Autobahn
   * (auction.abFor), ist jetzt nicht mehr auf ihr, und der geplante Weg bis zum Brunnen führt nicht mehr auf eine.
   */
  abfahrtGenommen() {
    const nv = this.navi;
    const trip = this.world.trip ? this.world.trip() : null;
    if (!trip || this.auction.abFor !== nv.target || !trip.section || trip.section.kind === 'ab') return false;
    const P = trip.plan();
    if (!P.done) return false;
    for (const L of P.legs) if (L.s1 > trip.s && L.sec.kind === 'ab') return false;
    return true;
  }

  /**
   * Fällt der Zuschlag gleich, weil der Wagen eben in die Ausfahrt zum Ziel fuhr oder in den nächsten secs Sekunden (im
   * Tempo, das das Navi annimmt) auf 5 km am Brunnen ist? Das Glücksrad beginnt dann nicht mehr (memes.js updateRad).
   */
  zuschlagNah(secs) {
    const { trip, km } = this.navi;
    return this.abfahrtGenommen() || km - trip.reach(trip.voraus(secs)).km <= AUKTION.lock;
  }

  zuschlag(abfahrt = false, fern = false) {
    const nv = this.navi;
    const t = nv.target;
    const plan = this.bidPlan;
    // (ein Rennen läuft nur, wenn sein erstes Gebot schon fiel: bidPlan ist das nächste Gebot – mit first steht das
    // Rennen erst bevor, kein Gebot davon war zu sehen, und James sagte „Das Rennen ist entschieden“ über keins.
    // Code-Audit 11 R20-D1, 19.12.2026: 10 von 29 Zuschlägen in 8 Streams, alle vor dem ersten Gebot des Rennens)
    const angesetzt = this.eco.cutRace();
    // (ein Fernziel beendet nie ein Rennen: Es kommt nur aus einem ruhigen oder großen Gebot oder als erstes Gebot eines
    // Chaos, das damit gar nicht erst beginnt – kein „Bieter-Chaos“ am Rand, die übrigen Gebote entfallen. Code-Audit 11
    // R25-M3, 19.12.2026: Seit dem Ziel-Takt besteht eine Runde fast nur aus Chaos und Zuschlag, und James schrieb bei
    // praktisch jedem Fernziel „Das Rennen ist entschieden.“)
    const race = !fern && !plan.first && (angesetzt || ((plan.kind === 'chaos' || plan.kind === 'duel' || plan.kind === 'bontana') && !plan.last));
    this.auction.phase = 'fest';
    this.duel = null;
    this.audio.zuschlag();
    const who = nv.bidder;
    const zu = nv.gebotText;
    // (beim Fernziel steht der große Hinweis schon am Rand: fernziel)
    if (!fern) this.ui.toast(`🔨 Zuschlag: ${who} · ${zu} · ${t.name}`, 'good', 'auktion', null, FRIST.neu);
    // (nach dem Gedankenstrich geht der Satz klein weiter: „Die Ausfahrt ist genommen – das Ziel steht fest“; Code-Audit
    // 11 R25-M2, 19.12.2026: dort stand „– Das Ziel“)
    const strich = abfahrt || fern;
    this.bot('james', `Zuschlag für ${who}: ${zu}!` + (race ? ' Das Rennen ist entschieden.' : '') + (abfahrt ? ' Die Ausfahrt ist genommen –' : '') + (fern ? ' Ein Fernziel bekommt den Zuschlag sofort –' : '') + ` ${strich ? 'das' : 'Das'} Ziel steht fest: ${t.goal || t.name}.`);
    this.later(0.8, () => this.burst(CHAT.zuschlag, 2, 2.5));
    // (aus dem Discord: „des spiel istgut“ – „und macht süchtig xd“, discordfans.js)
    this.discord?.moment('zuschlag', 2.5);
    // (hat OMI das Ziel noch nicht angesagt, gehört auch der Rest erst jetzt dazu)
    const neu = this.auction.said?.t !== t;
    this.announceTarget(t);
    if (neu) this.zielHinweise(t, nv.wendetNoch());
  }

  /** Die Ortsspenden am erreichten Ziel t (Beträge gifts), eine nach der anderen; was dabeisteht: spendentexte.js. */
  ortsspenden(t, gifts) {
    const texte = this.spendentexte.ortsspenden(places[t.place]?.key, gifts.length);
    gifts.forEach((v, i) => this.laterGeld(1.8 + i * 1.1 + rand(0, 0.6), v, () => {
      const name = viewerName();
      this.donate(name, v, 'Ortsspende', { label: 'Ortsspenden', line: ortsspende(name, v, texte[i]) });
    }));
  }

  onArrive(e) {
    const p = this.player;
    const t = e.target;
    this.stats.naviReached++;
    // (OMI sagt hier nichts: Gleich beginnt die Folge, und die hat genau einen Satz von ihr, TV.nomi)
    this.onMood('cheer', 1);
    this.audio.jingle();
    // an jedem erreichten Navi-Ziel wird ein Karosserie-Punkt repariert (mit Pflaster)
    if (p.repair(1)) {
      this.ui.damage();
      this.later(2.2, () => this.ui.toast('🩹 ' + this.schadenSatz('repair'), 'good'));
    }
    // die Ankunft sagt die Navi-Zeile an („Ziel erreicht: …“)
    this.ui.naviNews();
    this.burst(CHAT.ortReached, 4, 3);
    // Fürs Ankommen selbst gibt es nichts – aber der Chat feiert es mit einem Schwung Ortsspenden (Siegen: doppelt)
    const round = this.eco.round;
    // (ein Fernziel, navi.js FERNZIEL: doppelte Ortsspenden wie in Siegen, und James dankt dem Bieter – Konfetti gibt es
    // wie an jedem Ziel nur mit der gekauften Kanone, gleich unten)
    const fern = this.fern && this.fern.t === t ? this.fern : null;
    if (fern) this.fernAngekommen(fern);
    const gifts = this.eco.arrive({ double: t.special === 'siegen' || !!fern });
    // Die Runde wird abgerechnet – ihre Einnahmen (samt dieser Ortsspenden) und die Werkstatt-Rechnung; der Chat urteilt
    // über die ganze Runde (satisfaction.js arrive) und sagt es, wenn es deutlich war
    this.settleRound(round, gifts);
    // (der Ton passt zur Laune: ein mürrischer Chat lobt nicht, ein glücklicher drängelt nicht)
    const dz = this.zufrieden.arrive();
    const zv = this.zufrieden.value;
    // eine vertrödelte Runde: Der Chat sagt es nach dem Jubel
    if (this.zufrieden.q < TROEDEL.round) this.later(3.4, () => this.troedeln('runde'));
    if (dz >= 9 && zv > ZUFRIEDEN.grumpy) this.later(2.6, () => this.chat(this.chatLine(CHAT.flott)));
    else if (dz <= -3 && zv < ZUFRIEDEN.happy) this.later(2.6, () => this.chat(this.chatLine(CHAT.schneller)));
    // bis hier steht die letzte Ortsspende spätestens im Chat (ein „5 Cent“-Angebot zum Ziel kommt erst danach)
    this.cent5.arrivedT = this.t + 2.4 + (gifts.length - 1) * 1.1;
    this.ortsspenden(t, gifts);
    // (erst, wenn die erste dasteht: Sie kommt nach 1,8 bis 2,4 Sekunden. Audit 11 R82-A32, 31.12.2026: Der Chat rief an
    // jedem Ziel „Ortsspende! Und wer legt 2 € fürs Bananenmuseum Sierksdorf drauf?“, und dann kam James mit der ersten)
    this.later(3, () => this.chat(this.chatLine(CHAT.ortsspende)));
    // danach beginnt eine neue Bieterrunde beim ersten Zehner
    this.duel = null;
    this.auction.phase = 'folge';
    this.roundNew = true;
    this.bidPlan = this.eco.nextBid({ bid: 0 });
    this.T.bid = this.bidPlan.delay;
    if (this.up.konfetti) {
      this.cockpit.addConfetti(70);
      this.audio.confetti();
      this.later(1, () => this.chat('KONFETTI! 🎉'));
    }
    // Mini Adam bedankt sich im Chat; Trier merkt sich der Abspann (memes.js)
    this.memes.arrive(t, places[t.place] ? places[t.place].key : '');
    switch (t.special) {
      case 'gifhorn':
        // (im Ort fährt kein Verkehr, also auch kein Streifenwagen vor: dort grüßt der Chat)
        this.burst(CHAT.gifhornOrt, 3, 2.5);
        break;
      case 'elsa':
        this.burst(CHAT.elsaKassel, 3, 2);
        break;
      case 'malte':
        this.burst(['Walte Walte Walte Walte', 'WALTE!', 'WaLTE', 'Walte ist eingestiegen ✔️'], 5, 3);
        break;
      case 'siegen':
        this.burst(['SIEGEN!!! Es ist tatsächlich passiert 😱', 'Geschichte wurde geschrieben', 'Doppelte Ortsspenden für Siegen!'], 3, 2);
        break;
      case 'bude':
        this.burst(['Diesmal die richtige Bude! 🌭', 'Falsche Bude? 😂', 'Currywurst!'], 3, 2);
        break;
      case 'trier':
        this.burst(['TRIER!!! Wir sind wirklich in Trier 😱🍷', 'Nach Schlössertour und Moseltour: endlich!', 'Das muss ins Wiki! 📝', 'Porta Nigra, wir kommen 🏛️'], 4, 2);
        break;
      case 'holger':
        this.burst(['HOLGER! HOLGER! 📣', 'Hat jemand Rollstuhl-Holger gesehen? 👀', 'Holger, wir sind da! Endlich abgeholt 🙌'], 3, 2.2);
        break;
      default:
        break;
    }
  }

  /**
   * Angekommen am Fernziel (fernziel): Es wird gefeiert, mit der Uhrzeit auf der Reiseuhr wie in der Ankündigung.
   * (Code-Audit 11 R78-A20, 24.12.2026: Dort stand „Ankunft 16:20“, und um 16:27 hieß es „nach 31 Minuten“, denn das waren
   * echte. Auf der Reiseuhr waren es Stunden)
   */
  fernAngekommen(fern) {
    this.fern = null;
    this.ui.toast(`🌍 Fernziel erreicht: ${fern.t.name} um ${fmtClock(this.clock)} · doppelte Ortsspenden`, 'good', 'fern');
    this.later(0.6, () => this.bot('james', `🌍 Fernziel erreicht: ${fern.t.name}! Danke an ${fern.bidder} für ${fmtEuro(fern.bid)}. Heute gibt es doppelte Ortsspenden!`));
    this.burst(CHAT.ortReached, 3, 4);
  }

  /**
   * Am Ortsschild des Navi-Ziels (onTrip): Manchmal kauft jemand die SkylineTV-Hymne als Sprachdurchsage (data.js
   * HYMNE, ereignisse.js hymne) – „Wir sind in … und wir streamen in Full HD!“. Je Ort höchstens einmal im Stream.
   */
  hymneAmZiel(place) {
    if (this.hymneOrte.has(place)) return;
    this.hymneOrte.add(place);
    if (this.ds.rnd() < HYMNE.chance) this.hymne(places[place].name);
  }

  /** An der Ausfahrt zum Navi-Ziel vorbeigefahren (onTrip): Das verstimmt den Chat. */
  missedTarget() {
    this.eco.cheer('missedTarget');
    this.burst(CHAT.missedTarget, 3, 2.5);
  }

  /**
   * Ereignisse der Fahrt (trip.js, main.js reicht sie von der Welt durch): Dort liegen Ankunft, Ausfahrten und
   * Abzweige in der Strecke. Am Zielpunkt des Brunnenplatzes ('arrive') soll der Wagen halten – anhalten muss der
   * Spieler selbst (zielHinweis); erreicht ist das Navi-Ziel, wenn er neben dem Brunnen steht ('rest', plan.js
   * ZIEL_FENSTER) – dann wird gefeiert (onArrive jubelt selbst), und BrunnenTV beginnt.
   * Mini Adams Mimik reagiert auch sonst (neuer Weg: Blick aufs Navi), und wer an der geplanten Ausfahrt vorbeifährt,
   * verstimmt den Chat.
   */
  onTrip(e) {
    if (!this.running) return;
    if (e.type === 'arrive') {
      this.navi.stop(e.place);
      this.halt = { sec: e.sec };
    } else if (e.type === 'pass') this.navi.visit(e.place);
    else if (e.type === 'rest') {
      // (nur, solange das Spiel auf diesen Halt wartet: ein Gebot kann das Ziel eben noch geändert haben)
      if (this.navi.stopping && this.halt) this.arriveAtFountain();
    } else if (e.type === 'charge') this.akku.start(e);
    else if (e.type === 'enter' && e.sec.kind === 'stadt' && this.navi.target && e.sec.place === this.navi.target.place) this.hymneAmZiel(e.sec.place);
    // (auf dem Zubringer zum Terminal und noch einmal an seinem Anfang, falls dort eben eine andere Durchsage wartete)
    else if (e.type === 'enter' && e.sec.transitTo !== undefined) this.hymneAnBord();
    // (drüben liegt der Ort von vorher nicht mehr gleich hinter dem Wagen: dsHier)
    else if (e.type === 'transit') this.ds.ort = '';
    else if (e.type === 'fork') {
      if (e.taken === 'exit') this.auction.wendeHinweis?.n?.drop?.();
      // anders gefahren als angesagt: Die Fahrt plant von dort neu, und OMI sagt es (am geplanten Ladestopp vorbei:
      // der Stopp ist weg, die nächste Warnung bietet den nächsten Park an)
      // (gleich als Nächstes: Zehn Sekunden später steht der neue Weg längst im Navi)
      if (e.wrong && e.stop) {
        this.akku.warned = 0;
        this.akku.ohnePlan(REISE_AKKU.missed, 15, REISE_AKKU.suche);
      } else if (e.wrong) this.say('Route wird neu berechnet.', 'think', { priority: false, vorn: true, stale: 8 });
      // ein Umweg mit Ziel: Der Chat stöhnt, und die Zeit des Umwegs zählt (satisfaction.js)
      if (e.wrong && this.navi.target) this.zufrieden.detour();
      if (e.wrong && e.planned === 'exit') {
        this.missedTarget();
        this.gags.fail('ausfahrt');
        this.onMood('startled', 0.5);
      } else if (e.taken === 'exit') this.onMood('curious', 0.7);
    }
  }

  /**
   * Zwischen Zielpunkt und Halt am Brunnen warten die Bieter. Anhalten muss der Spieler selbst: Steht er neben dem
   * Brunnen, meldet die Welt 'rest' (onTrip). Rollt er vorbei – weiter, als er zurücksetzen darf (ZIEL_FENSTER.pass) –,
   * gibt die Welt den Halt auf: Dann war es keine Ankunft, der Chat neckt, und die Runde läuft mit dem nächsten Gebot
   * weiter (ohne neuen Start bei 10 €).
   */
  tickHalt() {
    this.T.bid = Math.max(this.T.bid, TV.pause);
    if (this.world.stopping()) return;
    this.halt = null;
    // (am Brunnen des Zwischenstopps vorbeigerollt: Es geht gleich weiter zum Ziel, der Zuschlag bleibt)
    if (this.zwischenHier()) {
      // (vorbei: Eine Wette auf diesen Brunnen ist verloren, wetten.js WETTEN.ziel)
      this.zwischen.vorbei = true;
      this.navi.visit(this.navi.stopping.place);
      this.navi.stopping = null;
      this.burst(CHAT.brunnenVorbei, 3, 2.5);
      this.zwischenWeiter(true);
      return;
    }
    this.navi.miss();
    // (fiel vorher der Zuschlag, endete dort ein Rennen – eco.cutRace, „Das Rennen ist entschieden“ –, und das schon
    // geplante nächste Gebot gehörte zu ihm: Es entfällt mit ihm, das nächste plant sich neu. Code-Audit 11 R22-D2,
    // 19.12.2026: Bis dahin fiel es nach dem Vorbeirollen doch – ein einzelnes Gebot des Duells, und der Chat schrieb
    // „Duell verloren?“ über ein Rennen, das James eben für entschieden erklärt hatte)
    if (this.auction.phase === 'fest' && ['chaos', 'duel', 'bontana'].includes(this.bidPlan.kind)) {
      this.bidPlan = this.eco.nextBid({ bid: this.navi.bid, opening: this.navi.opening, entfaellt: true });
    }
    this.auction.phase = 'offen';
    this.T.bid = rand(1.5, 3);
    this.burst(CHAT.brunnenVorbei, 3, 2.5);
  }

  /**
   * Hinweise am Rand zum Halt am Navi-Ziel (ZIEL_HALT): einmal vorweg, dass er selbst neben dem Brunnen anhalten muss,
   * und wenn er still steht, aber nicht neben dem Brunnen, wie weit es noch ist bzw. dass er zu weit ist. Die Welt
   * kennt das Fenster (haltAbstand, plan.js Arrival.abstand); ohne sie (Node-Prüfstände ohne Welt) gibt es keinen.
   */
  zielHinweis(dt) {
    const H = ZIEL_HALT;
    const scene = !this.running || this.over || this.tv || this.charging || this.automat;
    const a = !scene && this.world.haltAbstand ? this.world.haltAbstand() : null;
    const zum = a && a.place >= 0 && (this.navi.target || this.halt) ? a : null;
    if (!zum) {
      if (this.zielHint) this.ui.dropKey('zielHalt');
      this.zielHint = false;
      this.zielStand = 0;
      return;
    }
    const t = this.navi.target;
    if (t && zum.d < 0 && -zum.d <= H.tip && this.zielTipp !== t) {
      this.zielTipp = t;
      this.zielHint = true;
      this.ui.toast(fillTemplate(ZIEL_TEXT.vorn, { m: Math.max(10, Math.round(-zum.d / 10) * 10) }), 'info', 'zielHalt', null, FRIST.weg);
    }
    this.zielStand = Math.abs(this.player.speed) < 0.15 ? (this.zielStand || 0) + dt : 0;
    const daneben = Math.abs(zum.d) <= H.near && (zum.d !== 0 || !zum.lane);
    if (this.zielStand < H.stand || !daneben) return;
    if (this.zielHint && this.t - this.zielNoteT < H.remind) return;
    this.zielNoteT = this.t;
    this.zielHint = true;
    const m = Math.max(1, Math.round(Math.abs(zum.d)));
    this.ui.toast(zum.d < 0 ? fillTemplate(ZIEL_TEXT.noch, { m }) : zum.d > 0 ? fillTemplate(ZIEL_TEXT.weit, { m }) : ZIEL_TEXT.spur, 'info', 'zielHalt', null, FRIST.weg);
  }

  /** Der Wagen steht am Brunnen des Navi-Ziels: Ankunft feiern, dann BrunnenTV. */
  /**
   * Reise: Am Ziel wird die Runde abgerechnet (REPARATUR, data.js). Was sie eingebracht hat (samt der Ortsspenden, die
   * gleich kommen) und was die Werkstatt für ihre Rempler und Kratzer bekommt, steht kurz untereinander am oberen Rand
   * (payBill); ab hier zählt die nächste Runde.
   */
  settleRound(n, gifts) {
    const T = this.tally;
    const sum = gifts.reduce((a, v) => a + v, 0);
    const marks = scratchMarks(this.player.damage);
    const bill = { n, income: T.income + sum, hits: T.hits, marks: marks - T.marks, front: T.front, extra: T.extra, laden: T.laden, kwh: T.kwh };
    bill.amount = damageCost(bill.hits, bill.marks, bill.extra);
    // (die Ortsspenden dieser Ankunft buchen sich gleich noch, gehören aber zu dieser Runde)
    this.tally = { income: -sum, hits: 0, marks, front: 0, extra: 0, laden: 0, kwh: 0 };
    this.billDue = bill;
    this.later(3.2, () => this.payBill(bill));
  }

  /**
   * Schäden abbuchen, immer ganz (REPARATUR je Rempler und Kratzer): Die Stream-Kasse darf dafür ins Minus gehen. Die
   * Abrechnung führt sie unter „Schäden“ (mit der Zahl der Rempler und Kratzer im Abspann), am Guthaben steht der Abzug.
   */
  chargeDamage(hits, marks, extra = 0, front = 0) {
    const amount = damageCost(hits, marks, extra);
    if (amount <= 0) return 0;
    this.money -= amount;
    this.breakdown.Schäden = (this.breakdown.Schäden || 0) - amount;
    const D = this.damageBill;
    D.hits += hits;
    D.marks += marks;
    D.front += front;
    D.amount += amount;
    if (!this.over) this.ui.money(-amount, 'Schäden');
    return amount;
  }

  /**
   * Ladestrom abbuchen (Akku am Ende des Ladens; endet der Stream mitten darin, end mit den Prozent, die es bis dahin
   * waren): pct Prozent des Akkus zum Preis price des Ladeplatzes (map/ladepreis.js ladePreis: in Euro gebucht, im
   * Ausland umgerechnet), immer ganz und ohne Blick auf den Kontostand – auch tief im Minus (Besitzer, 25.11.2026:
   * „Egal wie der Kontostand ist, laden muss trotzdem gehen“). Abrechnung „Ladestrom“, die Runde führt ihn in ihrer
   * Zeile am Ziel, am Guthaben steht der Abzug; James bucht ihn im Chat (name: der Ladeplatz), und ab und zu witzelt
   * jemand darüber. quiet: ohne Chat (am Ende des Streams). Ergebnis { kwh, euro }.
   */
  payCharge(pct, { name = '', quiet = false, price }) {
    const { kwh, euro } = ladeKosten(pct, this.player.capacity, price.euro);
    if (euro <= 0) return { kwh: 0, euro: 0 };
    this.money -= euro;
    this.breakdown.Ladestrom = (this.breakdown.Ladestrom || 0) - euro;
    const L = this.ladeBill;
    // (der Abspann nennt den Preis, solange alle Stopps des Streams denselben hatten, sonst den Schnitt. „8,00 kr/kWh“
    // steht an Säulen in Norwegen und in Schweden: gleiche Zahl, anderes Geld)
    L.preis = L.n === 0 || (L.preis === price.label && L.cur === price.cur) ? price.label : '';
    L.cur = price.cur;
    L.n++;
    L.kwh += kwh;
    L.amount = Math.round((L.amount + euro) * 100) / 100;
    // (Audit 9, Befund ZA3: Jeder Stopp ist für sich auf den Cent gebucht. Geht „74,7 kWh à 0,52 €/kWh“ über mehrere
    // Stopps nicht mehr auf den Cent auf, nennt der Abspann den Schnitt, ladePreisText „Ø“, statt eine falsche Rechnung.)
    if (L.preis && price.cur === 'EUR' && ladeKosten(100, Math.round(L.kwh * 10) / 10, price.euro).euro !== L.amount) L.preis = '';
    this.tally.laden = (this.tally.laden || 0) + euro;
    this.tally.kwh = (this.tally.kwh || 0) + kwh;
    if (!this.over) this.ui.money(-euro, 'Ladestrom');
    if (quiet) return { kwh, euro };
    const left = kontoMinus(this.money) ? ` – die Stream-Kasse steht jetzt bei ${fmtKonto(this.money)}.` : ' – auf die Stream-Rechnung.';
    const where = name ? ` (${name})` : '';
    // im Ausland in der Währung der Säule und umgerechnet: „71,3 kWh × 0,72 CHF/kWh = 51,30 CHF ≈ 55,16 €“
    const sum = price.cur === 'EUR' ? fmtCent(euro) : `${fmtWaehrung(ladeBetrag(kwh, price.local, WAEHRUNG[price.cur].dec), price.cur)} ≈ ${fmtCent(euro)}`;
    this.later(0.8, () => this.bot('james', `Ladestrom${where}: ${fmtKwh(kwh)} × ${price.label} = ${sum}${left}`));
    if (chance(0.35)) this.later(2.2, () => this.chat(this.chatLine(CHAT.ladestrom)));
    return { kwh, euro };
  }

  /**
   * Die Werkstatt-Rechnung einer Runde (chargeDamage): Am Rand die Zeile der Runde – die Einnahmen, darunter in einer
   * eigenen Zeile „Schäden −325 € (2 Rempler · 1 Kratzer)“ –, am Guthaben der Abzug, James bucht, der Chat nimmt es
   * gelassen – und wer heil angekommen ist, wird gefeiert.
   */
  payBill(b) {
    if (this.billDue !== b) return;
    this.billDue = null;
    const paid = this.chargeDamage(b.hits, b.marks, b.extra, b.front);
    // Teile mit Klasse bleiben beisammen, umbrochen wird nur an den Trennern ohne Klasse (auf dem Handy hochkant) – und
    // nie vor einem „·“ (geschütztes Leerzeichen davor); die Schäden stehen in einer eigenen Zeile (schaden)
    const dot = '\u00a0· ';
    // (die Einnahmen auf den Cent, mit Cent nur, wo es welche gibt – geschrieben wie „höchstes“ im Abspann und die
    // Summen unter „Danke an“, fmtBetrag: „+347 €“, „+347,50 €“. Entscheidung des Eigentümers 19.12.2026 auf Code-Audit 11
    // R26, Frage 2 – R27-G-Antwort-g; bis dahin auf den Euro gerundet, „+347 €“ für 346,66 €)
    const income = Math.round(b.income * 100) / 100;
    const parts = [[`🧾 Runde ${b.n}`, 'runde'], [dot], [`Einnahmen +${fmtBetrag(income)}`, 'plus']];
    if (!paid) parts.push([dot], ['keine Schäden ✨', 'plus']);
    else parts.push([' '], [`Schäden −${fmtEuro(paid)} (${damageCount(b.hits, b.marks, b.front)})`, 'minus schaden']);
    // der Ladestrom der Runde (schon beim Laden gebucht, payCharge) in einer eigenen Zeile darunter
    if (b.laden > 0) parts.push([' '], [`Ladestrom −${fmtCent(b.laden)} (${fmtKwh(b.kwh)})`, 'minus schaden']);
    this.ui.toast(parts.map((x) => x[0]).join(''), paid ? 'info' : 'good', 'rechnung', parts);
    if (!paid) {
      if (chance(0.6)) this.later(1, () => this.chat(this.chatLine(CHAT.heil)));
      return;
    }
    const what = damageCount(b.hits, b.marks, b.front).replace(/ · ([^·]*)$/, ' und $1').replaceAll(' · ', ', ');
    const left = kontoMinus(this.money) ? ` – die Stream-Kasse steht jetzt bei ${fmtKonto(this.money)}.` : ' – bezahlt aus der Stream-Kasse.';
    this.bot('james', `Werkstatt-Rechnung für Runde ${b.n}: ${fmtEuro(paid)} für ${what}` + left);
    this.later(1.2, () => this.chat(this.chatLine(CHAT.reparatur)));
  }

  arriveAtFountain() {
    const sec = this.halt.sec;
    this.halt = null;
    if (this.zwischenHier()) return void this.zwischenFolge(sec);
    const t = this.navi.arrive();
    this.onArrive({ target: t });
    this.onMood('happy', 0.6);
    this.startBrunnenTV(t, sec);
  }

  /**
   * BrunnenTV. Die Regel des Eigentümers: „Wenn das Navi-Ziel (in einer Stadt) vor der nächsten Änderung erreicht
   * wurde, gibt es am Ziel BrunnenTV.“ Eine Ankunft gibt es nur am Brunnenplatz des aktuellen Ziels – steht der
   * Wagen dort, wurde es vor der nächsten Änderung erreicht: Jede Ankunft ist eine Folge. Weg nimmt sie nur ein
   * Gebot, das das Ziel ändert, bevor der Wagen am Brunnen steht (siehe changeNavi, snatched, und tickHalt).
   * Und seit dem 19.11.: „Wenn das Ziel erreicht wird, macht Mini Adam dort BrunnenTV aus dem Auto mit dem Megafon.“
   * Die Folge läuft nach dem Fahrplan TV (world/xxl/brunnentv.js, Sekunden ab dem Halt): Bauchbinde „BrunnenTV · Folge
   * N“, Mini Adam durchs Megafon zum Brunnen, der Chat jubelt, OMI sagt etwas, dann darf der Wagen weiter. main.js
   * zeigt dazu Fenster, Megafon und Kameras (onBrunnenTV({ n, place, name, goal, sec, fountain, town }): Folge, Ort,
   * Name des Ziels, Abschnitt, Brunnenplatz der Welt mit Lage und Haltepunkt, der Ort aus dem Stadtbaukasten); ohne
   * Szene (Node-Tests) läuft derselbe Fahrplan, der Wagen wartet an seinem Halt.
   */
  startBrunnenTV(t, sec, { way = false } = {}) {
    this.stats.brunnenTV++;
    // je Ortsdurchfahrt eine Folge: am Brunnen des Ziels gibt es danach keine zweite unterwegs (wayOffer)
    if (sec) this.wayDone.add(sec);
    if (places[t.place]) this.folgenOrte.add(places[t.place].key);
    // ins Album (album.js): Die Folge zählt über alle Streams, und so heißt sie auch in Bauchbinde und Abspann-Route
    const town = this.world.town(sec);
    const kinds = town && town.plan && Array.isArray(town.plan.fountains) ? town.plan.fountains.map((f) => f.kind) : [];
    // Herrn Schönnbruns Suche (zustand.js): Ist der Brunnen heute an, aus, leer, gefroren, kaputt oder hinter einem
    // Zaun? (So hat ihn die Welt gebaut.) Und ist das die erste Folge am Schönen Brunnen: das Staffelfinale (finale.js)?
    const zustand = (sec && this.world.zustand?.(sec)) || 'an';
    const finale = isFinale(albumOf(this.save), places[t.place]?.key);
    const entry = addEpisode(this.save, { place: t.place, t: this.streamT, clock: this.clock, kinds, way, zustand, finale });
    // (Folgen unterwegs zählen für den Job „Eine Folge BrunnenTV unterwegs“, fivejobs.js)
    if (way) this.stats.unterwegs = (this.stats.unterwegs || 0) + 1;
    const n = entry.n;
    // was diese Folge über ihren Brunnen weiß (brunnentexte.js: Figur, Stein, echter Brunnen, Steckbrief)
    // (mit eigenem Zufall je Folge, aus Folgennummer und Ort: was die Folge über ihren Brunnen sagt, ändert nichts an
    // dem, was der Zufall sonst im Stream bringt – Gebote, Verkehr, Chat –, und ein Lauf mit derselben Saat bleibt gleich)
    const texte = folgeTexte(t.place);
    const rng = mulberry32((Math.imul(n, 7919) ^ Math.imul(t.place + 1, 104729)) >>> 0);
    // manche Folgen haben eine Rubrik (rubriken.js: das Brunnen-Interview) – nie zwei gleiche hintereinander, im
    // Ausland nicht (dort grüßt er mit eigenem Gag); der Ruf „Schöner Brunnen!“ bleibt in jeder
    let rubrik = rubrikFor(n, rng, { last: this.tvLastRubrik, abroad: !!MEGAFON_AUSLAND[places[t.place]?.cc], force: this.forceRubrik });
    // (ein Wunsch wartet noch auf die nächste Runde: Bis er sich zeigt, wirft niemand die nächste Münze)
    if (rubrik === WUNSCHBRUNNEN && this.wunschOffen) rubrik = null;
    // (das Finale hat sein eigenes Format; an einem Brunnen, der nicht an ist, spricht die Folge über seinen Zustand, und in
    // Gifhorn hat der Hausmeister der Großfamilie das letzte Wort, lafamila.js: Eine Rubrik bräuchte OMIs Satz)
    if (finale) rubrik = FINALE;
    else if (zustand !== 'an' || this.gags.famila.dran(TV.nomi)) rubrik = null;
    this.tvLastRubrik = rubrik;
    // fin: die Erzählung des Finales (at: wo sie beginnt, x: ihre Länge, sobald sie zu Ende ist; step, next: der
    // nächste Satz und wann er frühestens kommt; cam, camT, camD: ihre Einstellung, seit wann, wie lange)
    const fin = finale ? { at: FINALE_AT(), x: null, step: 0, next: 0, cam: null, camT: 0, camD: 1 } : null;
    this.tv = { n, place: t.place, name: t.name, goal: t.goal || t.name, t0: this.t, said: 0, called: false, debate: entry.d || null, way, texte, rng, rubrik, zustand, finale, fin, wertungForce: finale ? 'vip' : null };
    // Spezialfolge, Sprachversion, Fanclub-Folge (parts/spezial.js, spezialfolgen.js)
    this.spezialStart(this.tv);
    // Herr Schönnbruns Wertung (wertung.js): steht mit dem Wetter beim Halt fest, damit die Folge einen Regenbogen von
    // Anfang an zeigen kann (scenes/tv.js); eigener Zufall aus Folge und Ort, der den der Folge nicht verschiebt
    this.tv.wertung = this.brunnenWertung(this.tv);
    // ab jetzt gehört die Sprachausgabe der Folge: Was spricht, endet höflich, alles andere wartet dahinter (speech.js)
    this.speech.episode?.(true);
    // (in Sendezeit wie die Kurve, Audit 9, Befund ZA2/ZT5)
    this.quote.tv.push({ t: this.airtime, n });
    this.routeMark('brunnen', way ? { n, place: t.place, way: true } : { n, place: t.place });
    // die Stammgäste zählen die Folge mit und erinnern sich an den Ort (stamm.js). Wie der Brunnen bei der letzten Folge
    // hier war, weiß das Album (z: aus, leer …; fehlt, wenn er lief)
    const damals = albumOf(this.save).list.filter((e) => e !== entry && e.p === entry.p).at(-1);
    this.stamm.episode(t.name, zustand === 'an' && !damals?.z);
    // … und das Sprachstudio, ob wir hier schon waren (gedaechtnis.js); es spricht nach der Folge
    const memo = episodeMemory(this.save, entry, t.name);
    if (memo) this.studio.remember(memo, 90);
    // versteckt sich heute Walte am Platz? (memes.js; main.js stellt ihn auf)
    const walte = this.memes.folgeStart();
    this.onBrunnenTV({ n, entry, place: t.place, name: t.name, goal: this.tv.goal, sec, fountain: this.world.square(sec), town, way, walte });
  }

  /**
   * BrunnenTV unterwegs: der Ort, in dem Mini Adam jetzt eine Folge machen könnte ({ sec, place }), oder null (siehe
   * WAY). Nicht im Ort des Navi-Ziels (dort gibt es die Folge des Ziels), nur einmal je Durchfahrt, nicht in einer
   * anderen Szene (Folge, Ladestopp, Halt am Ziel, Funkloch).
   */
  wayOffer() {
    if (!this.running || this.over || this.tv || this.charging || this.automat || this.halt || this.funkloch > 0 || !this.world.hold) return null;
    if (Math.abs(this.player.speed) > WAY.still) return null;
    const trip = this.world.trip();
    const sec = trip && trip.section;
    if (!sec || sec.kind !== 'stadt' || sec.start || !(sec.place >= 0) || sec.place === trip.target || this.wayDone.has(sec)) return null;
    if (this.world.stopping()) return null;
    const q = this.world.square(sec);
    if (!q || !q.stop) return null;
    const d = trip.s - q.stop.s;
    if (d < -WAY.before || d > WAY.after || Math.abs(this.player.x - q.stop.x) > WAY.lane) return null;
    return { sec, place: sec.place };
  }

  /**
   * Taste B / Knopf „BrunnenTV hier“: die Folge unterwegs, wenn wayOffer sie anbietet. Dieselbe Folge wie am Ziel –
   * Bauchbinde, Gruß, „Schöner Brunnen!“, Chat und OMI, Album und Abspann –, aber die Runde läuft weiter: Das Ziel
   * und die Gebote bleiben, abgerechnet wird nichts, kein Bieterfenster; dafür zwei kleine Brunnenspenden. Die Welt
   * hält den Wagen, bis die Folge vorbei ist.
   */
  wayEpisode() {
    const o = this.wayOffer();
    if (!o) return false;
    const p = places[o.place];
    this.world.hold(o.sec);
    this.ui.dropKey('brunnenHier');
    this.onMood('happy', 0.4);
    this.startBrunnenTV({ place: o.place, name: p.name, goal: goalName(p) }, o.sec, { way: true });
    const gifts = this.eco.wayGifts();
    gifts.forEach((v, i) => this.laterGeld(TV.chat + 1.6 + i * 1.3, v, () => {
      const name = viewerName();
      this.donate(name, v, 'Brunnenspende', { label: 'Brunnenspenden', line: `Brunnenspende von ${name}: ${fmtCent(v)}` });
    }));
    return true;
  }

  /** Eine Marke auf der Route des Streams (main.js trägt über onRouteMark ihre Lage auf der Karte nach). */
  routeMark(type, data) {
    this.onRouteMark(this.route.mark(type, data));
  }

  /** Sekunden seit dem Halt am Brunnen (Fahrplan der Folge). */
  brunnenT() {
    return this.tv ? this.t - this.tv.t0 : 0;
  }

  /**
   * Die sichtbare Zeit der Folge (Fahrplan TV: Kameras, Fenster, Megafon, Momente): wie brunnenT, nur steht sie im
   * Staffelfinale still, solange Herr Schönnbrun erzählt (finale.js visT).
   */
  tvVisT() {
    return this.tv ? visT(this.t - this.tv.t0, this.tv.fin) : 0;
  }

  /**
   * Die Einstellung der Erzählung im Staffelfinale, solange sie läuft: { name, u: Sekunden in ihr, d: ihre Länge }; sonst
   * null (dann gilt der Fahrplan der Folge).
   */
  finaleCam() {
    const f = this.tv && this.tv.fin;
    if (!f || f.x !== null || !f.cam || this.t - this.tv.t0 < f.at) return null;
    return { name: f.cam, u: this.t - this.tv.t0 - f.camT, d: f.camD };
  }

  /**
   * Staffelfinale (finale.js): Herr Schönnbrun erzählt Satz für Satz, jeder mit seiner Einstellung. Der nächste Satz
   * wartet, bis der vorige gesprochen ist (echte Stimmen sprechen langsamer als geschätzt, höchstens FIN_WAIT Sekunden
   * länger); nach dem letzten läuft die Folge weiter (x: so lange hat die Erzählung gedauert).
   */
  finaleTick(raw) {
    const tv = this.tv;
    const f = tv.fin;
    if (raw < f.next) return;
    const sp = this.speech;
    const busy = !!(sp && (sp.current || (Array.isArray(sp.queue) && sp.queue.some((q) => q.opts && q.opts.episode))));
    if (busy && raw < f.next + FIN_WAIT) return;
    if (f.step >= ERZAEHLUNG.length) {
      f.x = raw - f.at;
      return;
    }
    const s = ERZAEHLUNG[f.step++];
    const dur = this.speech.say(s.say, 'adam', { episode: true, onStart: (d) => this.ui.megafon(s.say, d + 0.6, '', SCHOENNBRUN.label) });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
    this.onMood('megafon', dur);
    f.cam = s.cam;
    f.camT = raw;
    f.camD = dur * SPEECH_SLACK + s.pause;
    f.next = raw + dur + s.pause;
    const R = tv.rng;
    if (s.chat === 'ja') {
      this.later(dur + 0.2, () => {
        this.chat(FINALE_CHAT.ja[0], viewerNameAt(Math.floor(R() * 9973)));
        this.burst(FINALE_CHAT.ja.slice(1), 6, 2.4);
      });
    } else if (s.chat === 'dabei') {
      this.later(dur + 0.3, () => this.chat(FINALE_CHAT.dabei[0], viewerNameAt(Math.floor(R() * 9973))));
      this.later(dur + 1.7, () => this.chat(FINALE_CHAT.dabei[1], viewerNameAt(Math.floor(R() * 9973))));
    } else if (s.chat === 'suche') {
      const line = sucheZeile(suche(albumOf(this.save)).z);
      if (line) this.later(dur + 0.3, () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
    }
  }

  /** Staffelfinale: Nach dem Ruf lacht Herr Schönnbrun lange (wie im Video), und der Chat lacht mit. */
  finaleLachen() {
    const L = FINALE_LACHEN;
    const dur = this.speech.say(L.say, 'adam', { episode: true, onStart: (d) => this.ui.megafon(L.text, d + 1, '', SCHOENNBRUN.label) });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
    this.later(0.5, () => this.burst(FINALE_CHAT.lachen, 4, 2.5));
  }

  /** Sätze ohne laufendes Wasser, wenn der Brunnen der Folge nicht an ist (NASS); sonst list. */
  tvTrocken(list) {
    const z = this.tv && this.tv.zustand;
    if (!z || z === 'an' || z === 'zaun') return list;
    const dry = list.filter((l) => !NASS.test(l));
    return dry.length ? dry : ['Schöner Brunnen!'];
  }

  /**
   * Sätze, die zum Wetter passen: ohne Sonne und Schatten (SONNE), wenn sie nicht scheint (wertung.js lichtAus) – „Vier in der
   * Mitte, zwei liegen in der Sonne“ sagte OMI in Rostock auch um 23 Uhr im Regen, „Ein Schattenplatz!“ rief Mini Adam in
   * Ulrichstein ebenso (Code-Audit 11 R80-A3, 30.12.2026) –, und ohne „bleibt trocken“ (TROCKEN), solange es regnet oder schneit:
   * In Céret sagte sie mitten im Schauer „Der Löwe darüber bleibt trocken“ (R80-A9). Kann leer sein, dann kommt der allgemeine Satz.
   */
  tvWetter(list) {
    const sonnig = lichtAus(this.weather, this.clock).key === 'sonne';
    const nass = this.weather.level > 0.2;
    return list.filter((l) => (sonnig || !SONNE.test(l)) && !(nass && TROCKEN.test(l)));
  }

  /**
   * Solange die Folge läuft, wartet die nächste Bieterrunde; ihre Momente kommen je einmal zu ihrer Zeit, und sie endet
   * erst bei TV.end – überspringen lässt sie sich nicht (brunnentv.js), der Ruf „Schöner Brunnen!“ kommt in jeder Folge.
   */
  tickBrunnenTV() {
    const tv = this.tv;
    this.T.bid = Math.max(this.T.bid, TV.pause);
    // (im Staffelfinale steht die sichtbare Zeit still, solange Herr Schönnbrun erzählt: finaleTick)
    if (tv.fin && tv.fin.x === null && this.t - tv.t0 >= tv.fin.at) this.finaleTick(this.t - tv.t0);
    const t = visT(this.t - tv.t0, tv.fin);
    const moments = [
      [TV.card, () => {
        this.ui.brunnenTV(tv.n, tv.name, this.tvLabel(tv), tv.sprache && tv.sprache.logo);
        // Mini Adam moderiert als Herr Schönnbrun: dessen Hymne eröffnet die Folge
        this.audio.schoennbrunHymne();
      }],
      [TV.line, () => this.brunnenMegafon(tv)],
      [TV.chat, () => {
        // (am trockenen Brunnen ohne Spritzer: Code-Audit 11 R77-A4)
        this.chat(this.tvTrocken(['BRUNNENTV! 💦', 'BRUNNENTV! 📢'])[0]);
        this.burst(tv.rubrik === SPORT ? CHAT.brunnenTV.filter((l) => !l.includes('📢')) : this.tvTrocken(CHAT.brunnenTV), 4, 3);
        this.gags.tvGreet();
        // eine Spezialfolge, Sprachversion oder Fanclub-Folge hat ihren eigenen Chat (parts/spezial.js)
        if (this.spezialChat(tv)) {
          if (tv.debate) this.later(3.2, () => this.chat(this.chatLine(BRUNNEN_DEBATTE[tv.debate])));
          return;
        }
        // der Chat sieht, was für ein Brunnen das ist (Figur, echter Brunnen): eine Zeile mitten im Jubel
        const T = tv.texte;
        const R = tv.rng;
        // (im Staffelfinale weiß der Chat, wo er ist; an einem Brunnen, der nicht an ist, sieht er den Zustand)
        if (tv.finale) {
          const line = FINALE_CHAT.start[Math.floor(R() * FINALE_CHAT.start.length)];
          this.later(1.2 + R(), () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
          return;
        }
        const Z = ZUSTAND_TEXTE[tv.zustand];
        if (Z) {
          const line = fuelle(this.tvFresh(zustandChat(tv.zustand, tv.name), R, (this.tvChatSeen ??= [])), T || {}, tv.n);
          this.later(1.2 + R(), () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
          if (tv.debate) this.later(3.2, () => this.chat(this.chatLine(BRUNNEN_DEBATTE[tv.debate])));
          return;
        }
        // (im Interview freut sich der Chat aufs Format statt über die Figur, und niemand weiß etwas über den Ort)
        if (tv.rubrik === INTERVIEW) {
          const line = INTERVIEW.chatFrage[Math.floor(R() * INTERVIEW.chatFrage.length)];
          this.later(1.2 + R(), () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
          if (tv.debate) this.later(3.2, () => this.chat(this.chatLine(BRUNNEN_DEBATTE[tv.debate])));
          return;
        }
        // (BrunnenTV Sport: Der Chat feuert an)
        if (tv.rubrik === SPORT) {
          const line = SPORT.chat[Math.floor(R() * SPORT.chat.length)];
          this.later(1.2 + R(), () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
          return;
        }
        // (im Wunschbrunnen wirft ein Zuschauer die Münze und wünscht sich etwas, das das Spiel erfüllen kann)
        if (tv.rubrik === WUNSCHBRUNNEN) {
          this.wunschStart(tv);
          return;
        }
        if (T && T.chat.length) {
          const line = fuelle(this.tvFresh(T.blick?.length ? T.blick : T.chat, R, (this.tvChatSeen ??= [])), T, tv.n);
          this.later(1.2 + R(), () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
        }
        // passt eine Streitfrage des Wikis (Trinkbrunnen, Kanal, Alsterfontäne), kommt sie nach dem Jubel
        if (tv.debate) this.later(3.2, () => this.chat(this.chatLine(BRUNNEN_DEBATTE[tv.debate])));
        // … und ab und zu weiß ein Zuschauer etwas über den Ort (bei berühmten Brunnen immer, wenn es am Tag des Streams
        // stimmt: festzeit.js). In Rex verrät erst OMI, wo der Brunnen sonst steht.
        else if (T && T.fakt && !T.omiPointe && (T.echt || R() < FAKT.chance) && passtZumTag(T.fakt.t ?? T.fakt, this.streamT, this.jahreszeit)) {
          const line = this.brunnenFakt(T, R);
          this.later(5.6, () => this.chat(line, viewerNameAt(Math.floor(R() * 9973))));
        }
      }],
      [TV.call, () => {
        this.brunnenCall();
        // hat Mini Adam gefragt, was das für ein Brunnen ist, antwortet der Chat mit seinem Ruf (eroeffnung.js) – an einem
        // Brunnen, der nicht an ist, ohne Wasser (tvTrocken; Code-Audit 11 R37-B2: „Ein schöner! 💦“ am zugefrorenen)
        if (tv.fragte) {
          const antwort = this.tvTrocken(ANTWORT_CHAT);
          this.later(1.8, () => this.chat(antwort[Math.floor(tv.rng() * antwort.length)], viewerNameAt(Math.floor(tv.rng() * 9973))));
        }
      }],
      // die Karte der Wertung am Rand (Note und Stufe erscheinen mit dem Fazit)
      [TV.karte, () => this.ui.wertung?.(tv.wertung, TV.fazit - TV.karte)],
      [TV.fazit, () => this.brunnenFazit(tv)],
      [TV.call + LACHEN_NACH, () => tv.finale && this.finaleLachen()],
      [ANTWORT_T, () => (tv.rubrik === INTERVIEW ? this.brunnenAntwort(tv) : tv.rubrik === SPORT ? this.sportAntwort(tv) : tv.wunsch && this.wunschMuenze(tv))],
      [TV.nomi, () => {
        // (in Gifhorn hat der Hausmeister der Großfamilie das letzte Wort, lafamila.js; eine Rubrik hat die Folge dann nicht)
        if (!tv.rubrik && this.gags.famila.nachRuf()) return;
        this.say(tv.frage ? this.interviewOmi(tv) : tv.wunsch ? this.wunschOmi(tv) : tv.reporter ? this.sportOmi(tv) : this.brunnenOmi(tv), 'love', { priority: false, scene: true });
      }],
    ];
    // (in Reihenfolge ihrer Zeit: das Lachen nach dem Ruf liegt zwischen den übrigen)
    moments.sort((a, b) => a[0] - b[0]);
    while (tv.said < moments.length && t >= moments[tv.said][0]) moments[tv.said++][1]();
    if (t >= TV.end) this.endBrunnenTV();
  }

  /**
   * Mini Adam eröffnet die Folge durchs Megafon, mit seiner tiefen Stimme (VOICES.adam): zuerst die feste Eröffnung
   * („Willkommen bei BrunnenTV!“, eroeffnung.js; eine Spezialfolge oder Sprachversion setzt tv.eroeffnung), dann ein
   * zweiter Satz – oft die Frage „Was ist das für ein Brunnen?“, die sein Ruf beantwortet, sonst sein Gruß an diesen
   * Brunnen (Figur, Name, echter Brunnen), die Zeile einer Rubrik oder der Gag im Ausland. Beide stehen unten im Bild
   * wie ein Megafon-Wunsch, nur mit Herrn Schönnbrun statt eines Käufers – als der moderiert Mini Adam die Folge
   * (SCHOENNBRUN.label; die Bauchbinde darüber nennt ihn auch). Beide zusammen sind zu TV.gruss zu Ende (sein Ruf kommt erst nach dem Fazit, TV.call):
   * Mit langem Ortsnamen bleiben die kürzeren Sätze.
   */
  brunnenMegafon(tv) {
    // Staffelfinale: statt des Grußes der erste Satz des Videos; seine Erzählung folgt (finaleTick)
    if (tv.finale) {
      this.audio.megafon();
      const dur = this.speech.say(FINALE_GRUSS, 'adam', { episode: true, onStart: (d) => this.ui.megafon(FINALE_GRUSS, d + 0.6, '', SCHOENNBRUN.label) });
      this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
      this.onMood('megafon', dur);
      return;
    }
    // (echte Stimmen sprechen oft langsamer als geschätzt: Die Sätze lassen dem Ruf Luft)
    const est = (l) => estimateSpeech(l, VOICES.adam.rate);
    // (auch eine langsame Stimme ist vor dem Ruf fertig)
    const room = (TV.gruss - TV.line - 0.3) / SPEECH_SLACK;
    const R = tv.rng;
    const eroeffnung = tv.eroeffnung || EROEFFNUNG[Math.floor(R() * EROEFFNUNG.length)];
    const left = room - est(eroeffnung);
    // (sein Ruf „Schöner Brunnen!“ kommt erst am Schluss: Die Eröffnung nimmt ihn nicht vorweg, RUF_FRUEH)
    const fit = (list) => list.filter((l) => est(l) <= left && !RUF_FRUEH.test(l));
    // (in Polen grüßt er auf Polnisch, in Frankreich nur verlegen: Podcast, Polnisch statt Französisch – data-memes.js;
    // dieser Gag geht dem Gruß an den Brunnen vor)
    const abroad = MEGAFON_AUSLAND[places[tv.place]?.cc];
    // (der allgemeine Gruß wird immer gezogen wie früher – so bleibt der Zufall des Streams derselbe –, gesagt wird er
    // nur noch im Ausland und als Ersatz; „BrunnenTV“ hat die Eröffnung schon gesagt)
    const all = (abroad || BRUNNEN_MEGAFON).map((l) => fillTemplate(l, { ort: tv.name }));
    const fits = fit(all);
    const generic = fits.length ? pick(fits) : null;
    const T = tv.texte;
    const ohneTV = (list) => list.filter((l) => !l.includes('BrunnenTV'));
    // (an einem Brunnen, der nicht an ist, nichts über laufendes Wasser: tvTrocken; „Ein Schattenplatz!“ nur bei Sonne: tvWetter;
    // „Frohe Ostern!“ nur an Ostern)
    const own = T && !abroad ? fit(ohneTV(this.tvWetter(this.tvTrocken(T.mega)).filter((l) => passtZumTag(l, this.streamT, this.jahreszeit)).map((l) => fuelle(l, T, tv.n)))) : [];
    const frage = fit(FRAGE);
    let text = null;
    // an einem Brunnen, der nicht an ist: meist ein Gruß zu seinem Zustand (zustand.js, wie in BrunnenTV)
    const zust = ZUSTAND_TEXTE[tv.zustand] ? fit(ohneTV(ZUSTAND_TEXTE[tv.zustand].mega)) : [];
    if (zust.length && R() < 0.85) text = this.tvFresh(zust, R);
    else if (tv.rubrik === INTERVIEW) {
      // im Interview die Frage an den Brunnen (eine, die vor dem Ruf zu Ende ist)
      const fragen = INTERVIEW.fragen.filter((f) => fit([fuelle(f.q, T || {}, tv.n)]).length);
      if (fragen.length) {
        const q = this.tvFresh(fragen.map((f) => f.q), R);
        tv.frage = fragen.find((f) => f.q === q);
        text = fuelle(q, T || {}, tv.n);
      }
    } else if (tv.rubrik === SPORT) {
      // BrunnenTV Sport: Statt des Grußes fragt der Sportreporter (mit eigener Stimme, SPORT.stimme)
      const fragen = fit(SPORT.fragen);
      if (fragen.length) {
        text = this.tvFresh(fragen, R);
        tv.reporter = true;
      }
    } else if (tv.rubrik === WUNSCHBRUNNEN) {
      // im Wunschbrunnen der Aufruf, eine Münze zu werfen
      const aufruf = fit(WUNSCHBRUNNEN.aufruf);
      if (aufruf.length) text = this.tvFresh(aufruf, R);
    } else if (abroad) text = generic;
    else if (own.length && R() >= FRAGE_ANTEIL && R() < (T.echt ? 0.9 : ANTEIL.mega)) text = this.tvFresh(own, R);
    if (!text && frage.length) {
      text = frage[Math.floor(R() * frage.length)];
      tv.fragte = true;
    }
    if (!text) text = ohneTV(fit(all))[0] ?? null;
    // eine Spezialfolge, Sprachversion oder Fanclub-Folge grüßt mit ihrem eigenen zweiten Satz (parts/spezial.js)
    const besonders = this.spezialGruss(tv, fit);
    if (besonders) {
      text = besonders;
      tv.reporter = false;
      // (die Frage „Was ist das für ein Brunnen?“ ist dann nicht gestellt: Der Chat antwortet nicht darauf – Audit 11,
      // Befund R7-N3, 19.12.2026)
      tv.fragte = false;
    }
    // Die Kamera gehört nur auf den Brunnen (eroeffnung.js KAMERA): Manchmal bleibt sie zu lange bei Mini Adam, dann
    // ist sein zweiter Satz die Regel (in Polen immer: BrunnenTV Polska); sonst schneidet sie nach der Eröffnung
    // (die Regel ziehen nur Folgen ohne Rubrik, Zustand und Spezialfolge – ihr eigener Zufall, ein Zug)
    const KR = mulberry32((Math.imul(tv.n, 2246822519) ^ Math.imul(tv.place + 3, 3266489917)) >>> 0);
    const plain = !besonders && !tv.rubrik && tv.zustand === 'an' && tv.n > 1;
    const regel = fit(KAMERA.mega);
    // (in Polen nur, wenn sein zweiter Satz wirklich die Regel auf Polnisch ist: In einer Spezial- oder Fanclub-Folge
    // grüßt er mit deren Satz, und die Kamera blieb ohne Regel bei ihm – Audit 11, Befund R7-N1, 19.12.2026)
    if (tv.sprache?.kamera && besonders && tv.sprache.gruss.includes(besonders)) tv.kamera = true;
    else if (plain && regel.length && KR() < KAMERA.anteil) {
      tv.kamera = true;
      text = regel[Math.floor(KR() * regel.length)];
      tv.fragte = false;
    }
    // Kamera-Gag: Die Kamera bleibt bei Mini Adam, bis er die Regel sagt – von Anfang an bis zum spätesten Schnitt, die
    // Regel zieht ihn nur vor. (Audit 10, Befund S3, 18.12.2026: Ohne Schnitt endet die Einstellung am Fenster seit
    // PR 241 schon bei TV.cams.fenster, 3,4 s; die Regel beginnt erst nach der Eröffnung, ab 3,6 s – das Bild war schon
    // beim Brunnen und sprang für den Schnitt mitten in der Regel zurück auf Mini Adam.)
    if (tv.kamera) tv.schnitt = SCHNITT[1];
    if (tv.rubrik !== SPORT) this.audio.megafon();
    // Sätze der Folge (episode): Was sonst noch reden wollte, wartet dahinter; der zweite kommt nach dem ersten, jeder
    // mit seinem Untertitel. Die Kamera am Fenster schneidet auf den Brunnen (tv.schnitt, scenes/tv.js): nach der
    // Eröffnung, oder mitten in der Regel, wenn sie zu lange geblieben ist
    const sag = (line, onStart, voice = 'adam', name = SCHOENNBRUN.name) => this.speech.say(line, voice, { episode: true, onStart: (d) => (this.folgeZeile(tv, line, d + 1, name), onStart?.(d)) });
    let dur = sag(eroeffnung, (d) => {
      // (nur kurz – der Besitzer am 17.12.2026: „Zeige Mini Adam mit dem Megafon nur kurz.“: am Ende der Eröffnung,
      // spätestens nach KAMERA.kurz Sekunden davon)
      if (!tv.kamera && this.tv === tv) tv.schnitt = this.brunnenT() + Math.min(d + 0.15, KAMERA.kurz);
    });
    if (text) {
      dur += sag(
        text,
        () => {
          if (!tv.kamera || this.tv !== tv) return;
          tv.schnitt = Math.min(tv.schnitt ?? SCHNITT[1], this.brunnenT() + KAMERA.nach);
          // (in Polen ruft der Chat BrunnenTV Polska, spezialChat; sonst die Regel)
          if (!tv.sprache?.kamera) this.later(KAMERA.nach + 0.4, () => this.chat(KAMERA.chat[Math.floor(KR() * KAMERA.chat.length)], viewerNameAt(Math.floor(KR() * 9973))));
        },
        ...(tv.reporter ? [SPORT.stimme, SPORT.reporter] : []),
      );
    }
    tv.gruss = text ? [eroeffnung, text] : [eroeffnung];
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
    this.onMood('megafon', Math.min(dur, TV.lift.down[0] - TV.line));
  }

  /**
   * Herr Schönnbruns Wertung der Folge (wertung.js): Spritzhöhe, Strahlen, Symmetrie und Größe des Brunnens, wie er
   * gebaut ist, das Licht nach Wetter und Reiseuhr, ein Regenbogen in der Sonne (nach einem Schauer öfter), der Zustand des
   * Brunnens (tv.zustand, wenn die Folge einen hat), im Finale die Höchstwertung (tv.wertungForce).
   */
  brunnenWertung(tv) {
    const W = this.weather;
    const R = mulberry32((Math.imul(tv.n, 2654435761) ^ Math.imul(tv.place + 7, 40503)) >>> 0);
    const nachRegen = W.endT !== undefined && this.t - W.endT < 150;
    // (forceRegenbogen: Prüfbilder und Debug)
    return wertungFor(places[tv.place], { R, weather: W, clock: this.clock, zustand: tv.zustand ?? 'an', nachRegen, force: tv.wertungForce ?? null, bogen: this.forceRegenbogen ?? null });
  }

  /**
   * Nach dem Ruf (die Karte der Wertung steht schon am Rand, ui.wertung): Herr Schönnbruns Fazit durchs Megafon („Insgesamt mein
   * Fazit“, Mainz 2018; in einer Rubrik nur die Karte, dort antwortet der Brunnen), und der Chat reagiert auf Stufe,
   * Regenbogen, Regen und Fantasiemaß.
   */
  brunnenFazit(tv) {
    const w = tv.wertung || (tv.wertung = this.brunnenWertung(tv));
    const R = tv.rng;
    this.stats.wertung = Math.max(this.stats.wertung || 0, w.gesamt);
    if (!tv.rubrik) {
      const room = (TV.call - TV.fazit - 0.3) / SPEECH_SLACK;
      // (gleich danach kommt sein Ruf: ein Fazit ohne „Schöner Brunnen“, wenn es eins gibt)
      const kurz = w.fazit.filter((l) => estimateSpeech(l, VOICES.adam.rate) <= room);
      const fits = kurz.some((l) => !RUF_FRUEH.test(l)) ? kurz.filter((l) => !RUF_FRUEH.test(l)) : kurz;
      const line = fits.length ? fits[Math.floor(R() * fits.length)] : w.fazit.reduce((a, b) => (b.length < a.length ? b : a));
      this.audio.megafon();
      const dur = this.speech.say(line, 'adam', { episode: true, onStart: (d) => this.ui.megafon(line, d + 1, '', SCHOENNBRUN.label) });
      this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
      tv.fazit = line;
    }
    const C = WERTUNG_CHAT;
    const name = () => viewerNameAt(Math.floor(R() * 9973));
    const one = (list) => list[Math.floor(R() * list.length)];
    const stufe = w.zustand !== 'an' ? C.zustand : C[w.stufe.key];
    this.later(1.4, () => this.chat(one(stufe), name()));
    if (w.regenbogen) this.later(2.6, () => this.chat(one(w.gesamt >= 10 ? C.zuSchoen : C.regenbogen), name()));
    // (die Wertung kennt das Wetter vom Halt: Der Chat zeigt auf Regen oder Schnee nur, wenn er jetzt noch fällt)
    else if (w.zeilen.some((z) => z.name === 'Licht' && (z.wert === 'Regen' || z.wert === 'Schneefall'))) {
      this.later(2.6, () => {
        const jetzt = lichtAus(this.weather, this.clock).key;
        if (jetzt === 'regen' || jetzt === 'schnee') this.chat(one(C[jetzt]), name());
      });
    }
    else if (R() < 0.35) {
      const m = meter(w.fantasie);
      this.later(2.8, () => this.chat(one(C.fantasie).replace('{m}', m), name()));
    }
  }

  /**
   * Ein Satz aus list, der zuletzt nicht kam (seen: die letzten zwölf Sätze, Standard tvSeen – Grüße und OMI-Sätze der
   * Folgen; der Chat der Folgen hat tvChatSeen, das Megafon des Chats megafonSeen); kommt jeder schon vor, der am
   * längsten nicht gesagte (gezählt ab seinem letzten Mal: Ein Satz steht öfter darin, und ab dem ersten Mal gezählt
   * kam bei kleinen Vorräten immer derselbe, Code-Audit 11 R65-A5). R: der Zufall der Folge.
   */
  tvFresh(list, R, seen = (this.tvSeen ??= [])) {
    const fresh = list.filter((l) => !seen.includes(l));
    const from = fresh.length ? fresh : list;
    const text = fresh.length ? from[Math.floor(R() * from.length)] : list.reduce((a, b) => (seen.lastIndexOf(b) < seen.lastIndexOf(a) ? b : a));
    seen.push(text);
    if (seen.length > 12) seen.shift();
    return text;
  }

  /** OMIs Satz nach dem Ruf: meist über diesen Brunnen (Stein, Fassung, Figur, echter Brunnen), sonst ein allgemeiner. */
  brunnenOmi(tv) {
    // Staffelfinale und Brunnen, die nicht an sind: OMI sagt, was ist
    if (tv.finale) return FINALE_OMI;
    const besonders = this.spezialOmi(tv);
    if (besonders) return besonders;
    const Z = ZUSTAND_TEXTE[tv.zustand];
    if (Z) return fuelle(this.tvFresh(Z.omi, tv.rng), tv.texte || {}, fmtNum(tv.n));
    if (tv.texte?.omiPointe) return tv.texte.omiPointe;
    const generic = fillTemplate(pick(BRUNNEN_NOMI), { n: fmtNum(tv.n) });
    const T = tv.texte;
    const own = T ? this.tvWetter(T.omi).map((l) => fuelle(l, T, fmtNum(tv.n))) : [];
    return T?.omi.length && tv.rng() < (T.echt ? 0.9 : ANTEIL.omi) && own.length ? this.tvFresh(own, tv.rng) : generic;
  }

  /**
   * Interview (rubriken.js): Der Brunnen antwortet – er plätschert, der Untertitel schreibt es, und der Chat will
   * wissen, was er gesagt hat. Der Untertitel bleibt oben (top) bis kurz vor OMIs Übersetzung.
   */
  brunnenAntwort(tv) {
    if (!tv.frage) return;
    const R = tv.rng;
    const I = INTERVIEW;
    this.audio.brunnenBlubb?.();
    const line = this.ui.brunnenAntwort?.(I.blubb[Math.floor(R() * I.blubb.length)], TV.call - ANTWORT_T - 0.1, 'Der Brunnen antwortet');
    if (line && typeof line === 'object') line.top = true;
    const c = I.chatAntwort[Math.floor(R() * I.chatAntwort.length)];
    this.later(0.5, () => this.chat(c, viewerNameAt(Math.floor(R() * 9973))));
  }

  /**
   * Der Untertitel eines Satzes der Folge tv: Herr Schönnbrun spricht durchs Megafon. Bei BrunnenTV Sport läuft er um den
   * Brunnen (scenes/brunnenlauf.js), und das Megafon bleibt im Wagen: Dann steht dort nur, wer spricht (name).
   * (Code-Audit 11 R79-A3, 24.12.2026)
   */
  folgeZeile(tv, text, dur, name = SCHOENNBRUN.name) {
    if (tv?.rubrik === SPORT) return this.ui.adam(text, Math.max(3, dur), name);
    return this.ui.megafon(text, dur, '', SCHOENNBRUN.label);
  }

  /** BrunnenTV Sport (rubriken.js): Herr Schönnbrun antwortet dem Reporter an der Stelle seines Fazits, vor dem Ruf. */
  sportAntwort(tv) {
    if (!tv.reporter) return;
    const line = this.tvFresh(SPORT.antwort, tv.rng);
    const dur = this.speech.say(line, 'adam', { episode: true, onStart: (d) => this.folgeZeile(tv, line, d + 1) });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
  }

  /** BrunnenTV Sport: OMIs Satz nach der Antwort; danach feuert der Chat noch einmal an. */
  sportOmi(tv) {
    const R = tv.rng;
    const c = SPORT.chatNach[Math.floor(R() * SPORT.chatNach.length)];
    this.later(2.4, () => this.chat(c, viewerNameAt(Math.floor(R() * 9973))));
    return fuelle(this.tvFresh(SPORT.omi, R), tv.texte || {}, fmtNum(tv.n));
  }

  /** Interview: OMI übersetzt, was der Brunnen geantwortet hat; danach staunt der Chat. */
  interviewOmi(tv) {
    const R = tv.rng;
    const a = this.tvFresh(tv.frage.a, R);
    const c = INTERVIEW.chatNach[Math.floor(R() * INTERVIEW.chatNach.length)];
    this.later(2.4, () => this.chat(c, viewerNameAt(Math.floor(R() * 9973))));
    return fuelle(a, tv.texte || {}, fmtNum(tv.n));
  }

  /**
   * Wunschbrunnen (rubriken.js): Ein Zuschauer wirft die Münze und wünscht sich etwas, das gerade gehen kann (Regen nur,
   * wenn es nicht schon regnet und in dieser Stunde noch ein Schauer frei ist, regenFrei; ein Raid nur, wenn der letzte
   * eine Weile her ist). Ob er sich erfüllt, steht mit dem Zufall der Folge schon fest; wann, zeigt die nächste Runde
   * (endBrunnenTV, wunschTick).
   */
  wunschStart(tv) {
    const R = tv.rng;
    const W = WUNSCHBRUNNEN;
    const kinds = Object.keys(WUENSCHE).filter((k) => (k === 'regen' ? !this.weather.active && !(this.weather.front > 0) && this.regenFrei() : k === 'raid' ? this.raidWish() : true));
    const kind = kinds[Math.floor(R() * kinds.length)];
    const name = viewerNameAt(Math.floor(R() * 9973));
    // (ein Raid: von dem, der als Nächster vorbeikommt, König Knolli oder Scarbex – grosse.js)
    const gast = kind === 'raid' ? this.grosse.raider : null;
    // (bei Frost wünscht er sich Schnee)
    const schnee = kind === 'regen' && this.flockenHier() > 0.5;
    tv.wunsch = { kind, name, gast, schnee, ok: R() < WUNSCH.chance };
    const a = W.chatAufruf[Math.floor(R() * W.chatAufruf.length)];
    this.later(1.0 + R() * 0.5, () => this.chat(a, viewerNameAt(Math.floor(R() * 9973))));
    this.later(2.4, () => this.chat('🪙 Ich wünsche mir ' + wunschTexte(kind, gast, schnee).wunsch, name));
    if (tv.debate) this.later(3.6, () => this.chat(this.chatLine(BRUNNEN_DEBATTE[tv.debate])));
  }

  /**
   * Darf sich jemand einen Raid wünschen? Der Wunsch holt den nächsten Raid nur nach vorn (updateCrew), er kommt nie
   * zusätzlich: nur, wenn der nächste ohnehin bald fällig ist (WUNSCH.raidSoon), nicht vor dem frühesten
   * ersten Raid eines Streams und nicht kurz nach dem letzten.
   */
  raidWish() {
    const T = this.crewT;
    return !!T && !!this.grosse.raider && T.raid <= WUNSCH.raidSoon && this.t >= CREW.raid.first[0] * 60 && this.t - this.raidT > WUNSCH.raidGap;
  }

  /** Wunschbrunnen: Der Brunnen nimmt die Münze – es klingelt und plätschert, der Untertitel schreibt es. */
  wunschMuenze(tv) {
    const R = tv.rng;
    const W = WUNSCHBRUNNEN;
    this.audio.pling();
    this.audio.brunnenBlubb?.();
    const line = this.ui.brunnenAntwort?.(W.blubb[Math.floor(R() * W.blubb.length)], TV.call - ANTWORT_T - 0.1, 'Der Brunnen nimmt die Münze');
    if (line && typeof line === 'object') line.top = true;
  }

  /** Wunschbrunnen: OMI erklärt die Regel; danach drückt der Chat die Daumen. */
  wunschOmi(tv) {
    const R = tv.rng;
    const W = WUNSCHBRUNNEN;
    const c = W.chatNach[Math.floor(R() * W.chatNach.length)];
    this.later(2.4, () => this.chat(c, viewerNameAt(Math.floor(R() * 9973))));
    return fuelle(this.tvFresh(W.omi, R), tv.texte || {}, fmtNum(tv.n)).replace('{wunsch}', wunschTexte(tv.wunsch.kind, tv.wunsch.gast, tv.wunsch.schnee).kurz);
  }

  /**
   * Ist das Gewünschte da? Der Raid von dem, den sich jemand gewünscht hat (jeder raidet höchstens einmal, grosse.js), oder
   * der Schauer (beim Wunsch war es trocken, wunschStart). Der zählt erst, wenn etwas fällt, denn ob es Regen oder Schnee
   * wird, zeigt sich am ersten Tropfen: Zieht er auf, während es taut, wird aus dem gewünschten Schnee Regen.
   */
  wunschDa({ kind, gast, schnee = false }) {
    if (kind === 'raid') return !this.grosse.offen.includes(gast);
    const W = this.weather;
    return kind === 'regen' && W.active && W.level > 0 && this.schneit === schnee;
  }

  /**
   * Der offene Wunsch (aus der letzten Folge Wunschbrunnen) ist fällig: Er erfüllt sich wirklich im Spiel – ein Schauer
   * zieht auf (updateWeather), König Knolli oder Scarbex raidet (updateCrew), Geld regnet in die Kasse –, oder der Chat
   * merkt, dass nichts kam. Nie während einer Folge, beim Laden, im Funkloch oder beim Hausmeister der Großfamilie: dann
   * etwas später.
   *
   * Kommt das Gewünschte vorher von selbst, hat sich der Wunsch damit erfüllt, was auch immer das Los sagt. (Code-Audit 11
   * R78-A10, 24.12.2026: Eine gute Minute nach „Ich wünsche mir einen Raid von Scarbex!“ raidete Scarbex, und derselbe
   * Zuschauer schrieb eine halbe Minute später: „Meine Münze in Wiesbaden war wohl zu klein 😢“.)
   */
  wunschTick() {
    const w = this.wunschOffen;
    if (!w) return;
    if (!w.da && this.wunschDa(w)) {
      w.da = w.ok = true;
      w.at = this.t;
    }
    if (this.t < w.at) return;
    if (this.tv || this.charging || this.automat || this.funkloch > 0 || this.gags.famila.laeuft) {
      w.at = this.t + 5;
      return;
    }
    const { kind, rng: R } = w;
    const W = this.weather;
    if (kind === 'regen' && !w.da && !W.active) {
      // (es zieht gerade zu: abwarten, was fällt)
      if (W.front > 0) return;
      // Der Schauer wird bestellt, wenn noch einer frei ist (regenFrei) und jetzt das Gewünschte daraus würde. Erfüllt ist
      // der Wunsch mit dem ersten Tropfen, der ersten Flocke. (cool: steht nach dem Schauer wieder auf der langen Pause)
      if (w.ok && (w.bestellt ? W.cool <= 0 : this.regenFrei() && this.flockenHier() > 0.5 === !!w.schnee)) {
        w.bestellt = true;
        W.cool = 0;
        W.calm = Math.max(W.calm, 30);
        return;
      }
    }
    this.wunschOffen = null;
    const pickR = (list) => list[Math.floor(R() * list.length)];
    // (bleibt es trocken oder fällt das andere, merkt es der Chat)
    if (!w.ok || (kind === 'regen' && !w.da)) {
      this.chat(fillTemplate(pickR(WUNSCH.nicht), { ort: w.ort }), w.name);
      this.stats.wuensche = { ...(this.stats.wuensche || {}), nicht: ((this.stats.wuensche || {}).nicht || 0) + 1 };
      return;
    }
    const D = wunschTexte(kind, w.gast, w.schnee);
    if (kind === 'geld') {
      const [lo, hi] = WUNSCH.geld;
      const euro = lo + 5 * Math.floor(R() * ((hi - lo) / 5 + 1));
      this.donate(w.name, euro, 'den Wunschbrunnen');
    } else if (kind === 'raid' && !w.da) this.crewT.raid = 0;
    this.stats.wuensche = { ...(this.stats.wuensche || {}), [kind]: ((this.stats.wuensche || {})[kind] || 0) + 1 };
    this.ui.toast(`⛲ Wunsch erfüllt: ${D.kurz}`, 'good', 'wunsch');
    this.later(kind === 'regen' ? 4 : 2.5, () => {
      // („Es regnet!“ nur, solange es regnet: Kam der Schauer während einer Szene, ist er danach womöglich schon vorbei)
      if (kind !== 'regen' || this.wunschDa(w)) this.chat(pickR(D.erfuellt));
    });
    // (beim Schauer nach OMIs Ansage, dass es regnet oder schneit)
    this.later(kind === 'regen' ? 6 : 4, () => this.say(fillTemplate(pickR(WUNSCH.omi), { ort: w.ort, wunsch: D.kurz }), 'happy', { priority: false }));
  }

  /** Ein Zuschauer weiß etwas über den Ort: der berühmte Brunnen oder die Zeile seines Steckbriefs. */
  brunnenFakt(T, R) {
    const f = T.fakt;
    if (typeof f === 'string') return '📖 ' + f;
    return fuelle(f.tpl[Math.floor(R() * f.tpl.length)], T).replace('{t}', f.t);
  }

  /**
   * Der Ruf jeder Folge (SCHOENER_BRUNNEN): Mini Adam ruft „Schöner Brunnen!“ durchs Megafon, tief und langgezogen
   * (VOICES.brunnen); der Untertitel schreibt es, wie es klingt, und der Chat ruft es nach. Genau einmal je Folge.
   */
  brunnenCall() {
    const S = SCHOENER_BRUNNEN;
    const tv = this.tv;
    if (tv) tv.called = true;
    if (tv?.rubrik !== SPORT) this.audio.megafon();
    // ein Satz der Folge (episode): vor allem, was sonst wartet; der Gruß davor redet aus (die Folge
    // wird nie unterbrochen – brunnenMegafon wählt ihn so kurz, dass er vorher endet). Sein Untertitel kommt mit ihm
    // und bleibt oben, bis er abläuft (top), auch wenn derweil ein anderer Satz kommt
    const dur = this.speech.say(S.say, 'brunnen', {
      episode: true,
      onStart: (d) => {
        const line = this.folgeZeile(tv, S.text, d + 1.2);
        if (line && typeof line === 'object') line.top = true;
      },
    });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + 0.6);
    this.onMood('megafon', Math.min(dur, TV.lift.down[0] - TV.call));
    // die Zuschauer sind begeistert (CHEER.brunnenTV: Stimmung und ein Schub Zuschauer), und der Chat feiert die Folge
    this.eco.cheer('brunnenTV');
    this.hoehepunkt();
    if (this.tv) this.tv.viewers = this.viewers;
    this.later(0.6, () => {
      this.chat(S.chat[0]);
      this.burst(this.tvTrocken(S.chat.slice(1)), 3, 2.5);
    });
    this.later(3.4, () => this.burst(this.tvTrocken(CHAT.brunnenJubel), 4, 3));
    // der Fanclub ruft mit, der Stickstoffnebel vergeht (parts/spezial.js)
    this.spezialNachRuf(this.tv);
  }

  /** Die Folge ist vorbei: Bauchbinde weg, der Wagen darf weiter – durch den Ort zur nächsten Straße. */
  endBrunnenTV() {
    const way = this.tv && this.tv.way;
    this.zuwachs('BrunnenTV', this.tv?.viewers);
    // ein Wunsch aus dem Wunschbrunnen: In der nächsten Runde zeigt sich, ob er sich erfüllt (wunschTick)
    const wunsch = this.tv && this.tv.wunsch;
    if (wunsch) {
      const R = this.tv.rng;
      this.wunschOffen = { ...wunsch, ort: this.tv.name, rng: R, at: this.t + WUNSCH.delay[0] + R() * (WUNSCH.delay[1] - WUNSCH.delay[0]) };
    }
    this.tv = null;
    // (mit der Folge auch ihre Musik, audio.js MUSIK – Audit 9, Befund ZS4, 16.12.2026)
    this.audio.stopMusik?.();
    // (die Karte der Wertung geht mit der Folge: Danach fährt der Wagen, und der Rand gehört wieder dem Fahren)
    this.ui.wertung?.(null);
    this.memes.folgeEnde();
    // was hinter der Folge gewartet hat, spricht jetzt (Veraltetes entfällt)
    this.speech.episode?.(false);
    this.ui.brunnenTV(0);
    this.world.release();
    // (unterwegs läuft die Runde weiter: kein Bieterfenster; nach einem Zwischenstopp geht es zum Ziel der Runde)
    if (!way) this.openWindow();
    else if (this.zwischen && this.zwischen.folge) this.zwischenWeiter(false);
    this.sayHeld();
  }

  // --- Zwischenstopp (zwischenstopp.js, Spielspaß-Audit G5) ---------------------------------------------------------

  /**
   * Einmal je Runde: Ist das Ziel noch weit (ZWISCHEN.ab) und läuft die Runde schon eine Weile, würfelt das Spiel, ob
   * Mini Adam eine Abstimmung über einen Zwischenstopp ausruft – mit zwei oder drei Brunnen auf dem Weg
   * (zwischenOrte). Nicht in der ersten Runde, nicht in einem Bieterduell oder Bieter-Chaos, nicht vor einer
   * Überfahrt, nicht in einer Szene. Solange abgestimmt wird, ruhen die Gebote.
   */
  zwischenTick() {
    const nv = this.navi;
    const V = this.zwVote;
    if (V) {
      this.T.bid = Math.max(this.T.bid, 1);
      // (Entscheidung des Eigentümers 19.12.2026, G5: Eine Szene, die der Spieler beginnt – Folge unterwegs (B), Laden
      // (L), Kaugummiautomat (K) –, verwirft die Abstimmung nicht. Sie wartet, bis die Szene vorbei ist: Ein Ruf, den
      // Mini Adam noch nicht gesprochen hat, kommt danach (nachSzene, zwischenRuf mit seinen Prüfungen), eine
      // ausgerufene Abstimmung wird danach gewertet (zwischenWahl mit ihren Prüfungen). Hängen bleibt sie so nicht:
      // Jede Szene endet, und danach gilt dasselbe wie ohne Szene – Code-Audit 11 R24-D1, R25-G5-Antwort-1)
      if (this.tv || this.charging || this.automat) {
        // (szene: Die Abstimmung hat auf eine Szene gewartet – zwischenWahl prüft dann, ob der Umweg noch in die Runde
        // passt, R27-G-Antwort-i)
        V.szene = true;
        // (wartet der Ruf schon in der Sprachausgabe, nimmt das Spiel ihn dort heraus: Hinter der Szene verfiele er als
        // veraltet, oder er käme, und nach der Szene noch einmal)
        const ruf = V.ende === Infinity ? V.ruf : null;
        if (ruf) {
          V.ruf = null;
          V.nachSzene = true;
          this.speech.withdraw?.(ruf.text);
        }
        return;
      }
      if (V.nachSzene) {
        V.nachSzene = false;
        this.zwischenRuf(0);
      } else if (this.t >= V.ende) this.zwischenWahl();
      return;
    }
    if (this.zwischen || this.over || !this.running || nv.opening || !nv.target || nv.stopping || this.halt) return;
    if (this.tv || this.charging || this.automat || this.funkloch > 0 || this.zwEtappe === nv.etappe) return;
    const A = this.auction;
    // (nicht, solange ein Bieterduell oder ein Großbieter läuft: Sein nächstes Gebot steht an, bidPlan, und ist nicht sein
    // erstes. Entscheidung des Eigentümers 19.12.2026, G5: this.duel blockiert nur, solange das Duell läuft; ist es
    // entschieden, darf in derselben Runde wieder abgestimmt werden – this.duel bleibt bis zum Zuschlag gesetzt, und
    // bis dahin gab es nach einem Duell in der offenen Auktion keine Abstimmung mehr. R25-G5-Antwort-3)
    // (dieselbe Regel gilt für das Glücksrad: duellLaeuft)
    if (!(A.phase === 'fest' || (A.phase === 'offen' && !this.duellLaeuft() && this.bidPlan.kind !== 'chaos'))) return;
    // (… und nichts, was das Ziel gleich ändert: ein Glücksrad, das schon dreht, ein ausstehendes Gegengebot auf Siegen.
    // Code-Audit 11 R23-D2, 19.12.2026: Es stellte das Navi mitten in der Abstimmung um, und die endete ohne Ergebnis –
    // nachdem Mini Adam sie ausgerufen und der Chat abgestimmt hatte)
    if (A.phase === 'offen' && (this.memes.rad || this.siegenGegen)) return;
    if (nv.crossingLocked || this.eco.sinceArrival < ZWISCHEN.runde || nv.driveSecs() < ZWISCHEN.ab) return;
    // (kein Umweg mit knappem Akku oder vor einem geplanten Ladestopp: der Halt zum Laden geht vor)
    if (nv.trip.stop >= 0 || nv.trip.post >= 0 || this.player.battery < ZWISCHEN.akku) return;
    // (abgestimmt wird unterwegs, nicht im Stehen: Steht der Wagen, hält er oft gerade irgendwo an)
    if (this.player.speed < 8) return;
    // (die ganze Runde samt Umweg und Halt bleibt in ZWISCHEN.takt; reicht die Zeit für keinen Umweg, gibt es keinen)
    const umweg = Math.min(ZWISCHEN.umweg, this.zwischenRest());
    if (umweg < 30) return;
    this.zwEtappe = nv.etappe;
    if (!chance(ZWISCHEN.chance)) return;
    const opt = zwischenOrte(nv, nv.trip.distances(true), Math.random, nv.albumOrte, umweg);
    if (opt.length < 2) return;
    this.zwVote = { opt, haupt: nv.target, stimmen: opt.map(() => 0), letzte: -1, ende: Infinity, t0: this.t };
    // (die Gebote ruhen ab jetzt – auch eins, das in diesem Bild fällig war: R23-D2)
    this.T.bid = Math.max(this.T.bid, 1);
    this.zwischenRuf(0);
  }

  /**
   * Mini Adam ruft die Abstimmung aus (seine Stimme, wie den Sync-Code): sobald niemand spricht, höchstens
   * SYNC_CODE.warten Sekunden gewartet. Beginnt vorher eine Szene, wartet der Ruf, bis sie vorbei ist (nachSzene,
   * zwischenTick); fällt er sonst aus (ein anderes Ziel, ein Ladestopp, Funkloch, Halt am Ziel, zu lange gewartet,
   * nach einer Szene keine Zeit mehr für einen der Umwege), entfällt die Abstimmung still – ausgerufen war sie noch
   * nicht.
   */
  zwischenRuf(warten) {
    const V = this.zwVote;
    if (!V || this.over || V.nachSzene) return;
    const trip = this.navi.trip;
    if (this.tv || this.charging || this.automat) {
      V.nachSzene = true;
      return;
    }
    if (this.funkloch > 0 || this.halt || this.navi.target !== V.haupt || trip.stop >= 0 || trip.post >= 0) {
      this.zwVote = null;
      return;
    }
    // (hat der Ruf eine Szene abgewartet – etwa einen Ladestopp von ein paar Minuten – und passt danach keiner der Umwege
    // mehr in ZWISCHEN.takt, fiele die Abstimmung, was der Chat auch wählt, mit „keine Zeit mehr“ aus (zwischenWahl,
    // R27-G-Antwort-i): Sie entfällt still, ausgerufen war sie noch nicht – wie zwischenTick keine beginnt, wenn die Zeit
    // für keinen Umweg reicht. Code-Audit 11 R28-D1, 19.12.2026: Mini Adam rief sie nach der Szene aus, der Chat stimmte
    // ab, und eine halbe Minute später fiel sie aus)
    if (V.szene && V.opt.every((o) => Math.max(0, o.umweg) > this.zwischenRest())) {
      this.zwVote = null;
      return;
    }
    const laut = this.t < this.voiceUntil || this.t < this.studio.until || this.t < (this.dsHold || 0) || this.speech.busy || this.speech.queue.length;
    if (laut && warten < SYNC_CODE.warten) {
      this.later(1, () => this.zwischenRuf(warten + 1));
      return;
    }
    // (hat die Fahrt, während der Ruf wartete, eine Weiterfahrt festgelegt, die von einem der Brunnen wegführt, ist sein
    // Umweg jetzt länger, und passt er nicht mehr (wie bei zwischenTick: ZWISCHEN.umweg und die Zeit der Runde) – oder
    // legt sie die bis zur Wahl fest (zwischenFrei) –, steht der Brunnen nicht zur Wahl; bleibt keine Wahl, entfällt die
    // Abstimmung still, ausgerufen war sie noch nicht. Code-Audit 11 R39-Z1)
    // (ebenso ein Brunnen, dessen Umweg nach einer Szene nicht mehr in die Zeit der Runde passt – dieselbe Prüfung wie in
    // zwischenWahl: Gewönne er, fiele der Zwischenstopp nach der Abstimmung mit „keine Zeit mehr“ aus. Code-Audit 11
    // R40-D2: Keim 700, nach einer Szene blieben der Runde 154 s, Darmstadt mit 164 s Umweg stand neben Langen und
    // Pfungstadt (136 s) zur Wahl; die R28-D1-Prüfung oben griff nur, wenn keiner mehr passte)
    const rest = Math.min(ZWISCHEN.umweg, this.zwischenRest());
    const opt = V.opt.filter((o) => {
      const u = zwischenUmweg(this.navi, V.haupt, o.t);
      if (!u.frei || (u.secs > rest && (V.szene || u.secs > o.umweg + 1))) return false;
      o.umweg = u.secs;
      return true;
    });
    if (opt.length < 2) {
      this.zwVote = null;
      return;
    }
    if (opt.length < V.opt.length) {
      V.opt = opt;
      V.stimmen = opt.map(() => 0);
    }
    // (die Szene ist damit eingerechnet: Was jetzt ausgerufen wird, passt. Bliebe szene stehen, fiele die Abstimmung bei
    // der Wahl aus, sobald der Wagen in der halben Minute bis dahin ein paar Sekunden langsamer fährt, als das Navi rechnet
    // – 22.12.2026, Rüttel 1, Keim 702: „Zwischenstopp fällt aus: keine Zeit mehr“, nachdem der Chat abgestimmt hatte. Eine
    // Szene während der Abstimmung setzt es wieder, zwischenTick)
    V.szene = false;
    const [a, b, c] = V.opt.map((o) => o.t.name);
    const text = fillTemplate(ZWISCHEN_TEXT.ruf[V.opt.length > 2 ? 1 : 0], { a, b, c });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + 1.2);
    this.studio.hush();
    let line = null;
    // (der Ruf wartet in der Sprachausgabe oft hinter einem Satz; beginnt bis dahin eine Szene – Kaugummiautomat, Laden –,
    // entfällt dieser Satz: wortlaut null, dann onDrop. Code-Audit 11 R24-D1, 19.12.2026: onStart kehrte nur zurück –
    // Mini Adam rief in der Szene aus, niemand stimmte ab, und die Abstimmung blieb mit ende Infinity stehen: Bis zum
    // Ende des Streams ruhten die Gebote, nur das Bieterfenster bot noch, kein Glücksrad, kein Zwischenstopp mehr. Seit
    // der Entscheidung des Eigentümers 19.12.2026 (G5, R25-G5-Antwort-1) verwirft die Szene die Abstimmung nicht mehr:
    // Der Ruf kommt nach ihr, zwischenTick ruft ihn neu; entfällt er ohne Szene – zu lange gewartet (stale) –, entfällt
    // die Abstimmung wie bisher)
    // (ruf: dieser Ruf – nur er gilt, solange V.ruf auf ihn zeigt; zwischenTick nimmt ihn zu Beginn einer Szene heraus)
    const ruf = { text };
    V.ruf = ruf;
    const szene = () => this.tv || this.charging || this.automat;
    const frei = () => this.zwVote === V && V.ruf === ruf && !szene();
    const nachher = () => {
      if (this.zwVote !== V || V.ruf !== ruf || V.ende !== Infinity) return;
      V.ruf = null;
      if (szene()) V.nachSzene = true;
      else this.zwVote = null;
    };
    const dur = this.speech.say(text, 'adam', {
      priority: true,
      stale: SYNC_CODE.stale,
      wortlaut: () => (frei() ? text : null),
      onStart: (d) => {
        if (!frei()) return void nachher();
        this.voiceUntil = Math.max(this.voiceUntil, this.t + d + DS.quiet);
        line = this.ui.adam(text, d + 0.8);
        this.ui.toast('🗳️ Zwischenstopp? ' + V.opt.map((o, i) => `${i + 1} ${o.t.name}`).join(' · '), 'info', 'zwischen', null, FRIST.jetzt);
        this.zwischenStimmen(V, d);
      },
      onDrop: () => {
        if (line) line.t = 0;
        nachher();
      },
    });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + DS.quiet);
  }

  /**
   * Der Chat stimmt ab: nach der Verzögerung des Streams (SYNC_CODE.delay) schreiben ZWISCHEN.stimmen verschiedene
   * Zuschauer je eine Zahl, über ZWISCHEN.abstimmung Sekunden verteilt, nach dem Gewicht der Brunnen (Neues lockt mehr).
   */
  zwischenStimmen(V, d) {
    const n = Math.round(rand(ZWISCHEN.stimmen[0], ZWISCHEN.stimmen[1]));
    // (ein Liebling je Abstimmung: Der Chat ist sich selten ganz uneinig)
    const lieb = Math.floor(Math.random() * V.opt.length);
    const w = V.opt.map((o, i) => o.w * (i === lieb ? 1.8 : 1));
    const sum = w.reduce((a, b) => a + b, 0);
    const start = d + SYNC_CODE.delay[0] + rand(0, 1.5);
    const namen = new Set();
    for (let k = 0; k < n; k++) {
      let r = Math.random() * sum;
      let i = 0;
      while (i < w.length - 1 && (r -= w[i]) > 0) i++;
      let name = viewerName();
      for (let j = 0; j < 6 && namen.has(name); j++) name = viewerName();
      namen.add(name);
      const text = pick(ZWISCHEN_TEXT.stimme).replaceAll('{n}', String(i + 1));
      this.later(start + rand(0, ZWISCHEN.abstimmung), () => {
        if (this.zwVote !== V) return;
        V.stimmen[i]++;
        V.letzte = i;
        (V.zuletzt ??= {})[i] = V.nr = (V.nr || 0) + 1;
        this.chat(text, name);
      });
    }
    this.later(start + ZWISCHEN.abstimmung * 0.5, () => this.zwVote === V && this.chat(this.chatLine(ZWISCHEN_TEXT.chat)));
    V.ende = this.t + start + ZWISCHEN.abstimmung + 1;
  }

  /**
   * Die Abstimmung ist vorbei (nach einer Szene erst, wenn sie vorbei ist: zwischenTick): Der Brunnen mit den meisten
   * Stimmen wird Zwischenziel (bei Gleichstand entscheidet die letzte Nachricht). Lief die Auktion noch, fällt jetzt der
   * Zuschlag fürs Ziel der Runde; das Navi steuert erst den Brunnen an, OMI sagt beides. Fällt der Zwischenstopp aus
   * – der Wagen hält schon am Ziel, ein anderes Ziel steht im Navi, ein Ladestopp ist geplant, nach einer Szene passt der
   * Umweg nicht mehr in die Runde –, sagt es nur der Rand.
   */
  zwischenWahl() {
    const V = this.zwVote;
    this.zwVote = null;
    const nv = this.navi;
    if (!V || this.over) return;
    const max = Math.max(...V.stimmen);
    // (Entscheidung des Eigentümers 19.12.2026, G5: „Zwischenstopp fällt aus: Ladestopp geht vor“ – nur ein Hinweis am
    // Rand, gesprochen wird nichts. Bis dahin endete die ausgerufene Abstimmung still, nachdem der Chat abgestimmt hatte;
    // ein Ladestopp, eingeplant mit L, während abgestimmt wurde, blieb neben dem Umweg stehen, den zwischenTick vor einem
    // Ladestopp nie beginnt. R25-G5-Antwort-1)
    const trip = nv.trip;
    let aus = nv.stopping || this.halt || nv.etappe !== this.zwEtappe ? 'ziel' : nv.target !== V.haupt ? 'neu' : trip.stop >= 0 || trip.post >= 0 ? 'laden' : !(max > 0) ? 'still' : null;
    const top = V.stimmen.map((k, i) => (k === max ? i : -1)).filter((i) => i >= 0);
    const knapp = top.length > 1;
    // (von den Brunnen gleichauf der mit der spätesten Stimme. 30.12.2026: Galt die letzte Nachricht einem dritten, gewann
    // still der erste der Liste, und am Rand stand trotzdem „Die letzte Nachricht entscheidet“)
    const i = top.reduce((a, b) => ((V.zuletzt?.[b] || 0) > (V.zuletzt?.[a] || 0) ? b : a), top[0]);
    const o = V.opt[i];
    // (hat die Abstimmung eine Szene abgewartet – etwa einen Ladestopp von ein paar Minuten –, passt der Umweg samt Halt
    // vielleicht nicht mehr in ZWISCHEN.takt, so wie zwischenTick es zu Beginn verlangt hat: Dann fällt er aus.
    // Entscheidung des Eigentümers 19.12.2026, auf Code-Audit 11 R26, Frage 2 – R27-G-Antwort-i; bis dahin konnte die
    // Runde so über 20 Minuten dauern)
    // (der Umweg, wie die Fahrt jetzt steht: Hat sie seit dem Ruf doch eine Weiterfahrt festgelegt, die vom Brunnen
    // wegführt, ist er länger – dann gilt der längere, für die Zeit der Runde wie für die Frist der Wette; passt er nicht
    // mehr, wie beim Ruf, fällt der Zwischenstopp aus. Code-Audit 11 R39-Z1)
    const umweg = aus ? 0 : zwischenUmweg(nv, V.haupt, o.t).secs;
    if (!aus && umweg > Math.min(ZWISCHEN.umweg, this.zwischenRest()) && (V.szene || umweg > o.umweg + 1)) aus = 'zeit';
    if (aus) {
      this.ui.toast('🛑 ' + fillTemplate(ZWISCHEN_TEXT.aus, { grund: ZWISCHEN_TEXT.grund[aus] }), 'info', 'zwischen', null, FRIST.neu);
      return;
    }
    if (this.auction.phase === 'offen') this.zuschlag();
    // (eine Wette aufs Ziel der Runde läuft weiter, ihre Frist wächst um den Umweg – Entscheidung des Eigentümers
    // 19.12.2026, G5, R25-G5-Antwort-2. Der Umweg ist in Fahrsekunden des Navis gerechnet, zwischenOrte; eine Wette in
    // der Uhr des Spiels bekommt ihn im Maß der Uhr auf dem Weg zum Ziel, clockSecs je driveSecs. Den Halt nicht: Ihre
    // Uhr steht während des Halts und der Folge ohnehin – R27-G-Antwort-h. Ein Angebot darauf, das noch niemand
    // angenommen hat, verfällt – R27-G-Antwort-b)
    const fahrt = nv.driveSecs();
    const uhr = fahrt > 0 && Number.isFinite(fahrt) ? nv.clockSecs() / fahrt : 1;
    this.wetten.zwischenstopp(V.haupt, umweg, uhr);
    this.zwischen = { t: o.t, haupt: V.haupt, folge: false, t0: this.t, umweg };
    this.stats.zwischen = (this.stats.zwischen || 0) + 1;
    nv.zwischenZiel(o.t);
    this.ui.toast('🛑 ' + fillTemplate(!knapp ? ZWISCHEN_TEXT.ergebnis : V.letzte === i ? ZWISCHEN_TEXT.knapp : ZWISCHEN_TEXT.gleich, { ort: o.t.name, n: max }), 'good', 'zwischen', null, FRIST.neu);
    // (gilt, solange dieser Zwischenstopp vor dem Wagen liegt – R29-Antwort-13)
    const zw = this.zwischen;
    const omi = fillTemplate(ZWISCHEN_TEXT.omi, { ort: o.t.name, ziel: V.haupt.name });
    this.later(0.6, () => this.say(omi, 'happy', { navi: true, wortlaut: () => (this.zwischen === zw && !zw.folge && nv.target === o.t ? omi : null) }));
    this.ui.naviNews();
  }

  /**
   * So viele Sekunden bleiben der Runde noch für den Umweg eines Zwischenstopps: ZWISCHEN.takt ohne den Halt, die Zeit
   * seit der Ankunft und die Fahrt zum Ziel. Dieselbe Rechnung beim Beginn (zwischenTick), beim Ruf nach einer Szene
   * (zwischenRuf) und bei der Wahl nach einer Szene (zwischenWahl).
   */
  zwischenRest() {
    return ZWISCHEN.takt - ZWISCHEN.halt - this.eco.sinceArrival - this.navi.driveSecs();
  }

  /**
   * Kann in dieser Runde noch eine Zwischenstopp-Abstimmung kommen? Nicht in der ersten Runde, nicht, wenn sie schon
   * gewürfelt ist (zwEtappe) oder ein Zwischenstopp läuft, nicht, wenn das Ziel schon näher ist als ZWISCHEN.ab oder die
   * Zeit der Runde für keinen Umweg mehr reicht – beides wird nur knapper (die Bedingungen von zwischenTick, die nicht
   * vorübergehen). Das Glücksrad wartet in einer ruhigen Pause darauf (memes.js updateRad, R30-G-Antwort-p).
   */
  zwischenOffen() {
    const nv = this.navi;
    if (!nv.target || nv.opening || this.zwischen || this.zwEtappe === nv.etappe) return false;
    return nv.driveSecs() >= ZWISCHEN.ab && Math.min(ZWISCHEN.umweg, this.zwischenRest()) >= 30;
  }

  /** Hält der Wagen gerade am Brunnen des Zwischenstopps (statt am Ziel)? */
  zwischenHier() {
    const s = this.navi.stopping;
    return !!(this.zwischen && s && s.place === this.zwischen.t.place);
  }

  /** Am Brunnen des Zwischenstopps: Ortsspenden, dann eine Folge BrunnenTV; die Runde läuft weiter (way). */
  zwischenFolge(sec) {
    const z = this.zwischen;
    const t = this.navi.zwischenAn();
    z.folge = true;
    this.onMood('happy', 0.6);
    this.audio.jingle();
    this.ui.naviNews();
    this.burst(ZWISCHEN_TEXT.da, 2, 2.5);
    this.ortsspenden(t, this.eco.zwischenGifts(ZWISCHEN.gifts));
    this.startBrunnenTV(t, sec, { way: true });
  }

  /** Nach der Folge am Zwischenstopp (oder daran vorbei): weiter zum Ziel der Runde, OMI sagt es. */
  zwischenWeiter(verpasst) {
    this.zwischen = null;
    const t = this.navi.weiterZumZiel();
    if (!t) return;
    // (gilt, solange dieses Ziel im Navi steht – R29-Antwort-13)
    const text = fillTemplate(verpasst ? ZWISCHEN_TEXT.verpasst : ZWISCHEN_TEXT.weiter, { ziel: t.name });
    this.later(verpasst ? 1.5 : 0.4, () => this.say(text, 'happy', { navi: true, wortlaut: () => (this.navi.target === t && !this.zwischen ? text : null) }));
    this.ui.naviNews();
  }
}

// Eine Fahrt: Regie für alle Ereignisse (linke Spur, Navi-Gebote, Regen, Blitzer, Polizei Gifhorn,
// Sprachdurchsagen, Rahmen, Funkloch, Zuschauer, Spenden, Jobs) und die Abrechnung am Ende.
// Geld kommt nur vom Publikum: Die Stream-Kasse und die heimliche Chat-Stimmung rechnet economy.js.
// Hier stehen Aufbau, Schritt, Hilfen und Ende; die Themen Spur und Wetter, Ziel, Ereignisse und Stream stehen in parts/
// und hängen ihre Methoden an Game an (attachParts, unten). Der Akku ist eine eigene Klasse (akku.js, this.akku).
import { GONG } from '../speech.js';
import { START_MINUTEN, dunklesDisplay, istSpaet } from './tageszeit.js';
import {
  CHAT, BOTS, BOARD, JOB_TEMPLATES, REPARATUR, CREW, INCOME, viewerName, viewerNameAt, fillTemplate, alterReaction, betragSpruch, fmtBetrag, PARTYPEOPLE,
  frontalCost, damageCost, BUSSGELD, RADIO_LINES, RADIO_ANSAGE, CHAT_CITIES, VERHAFTET, upgradeStufen,
} from '../data.js';
import { berufFor } from '../data-berufe.js';
import { clamp, rand, chance, pick, shuffle, fmtCent, fmtEuro, fmtClock, hashString } from '../util.js';
import { zufallKeim, folge } from '../zufall.js';
import { Player } from './player.js';
import { FRIST } from './frist.js';
import { SAMMLUNG, SAMMLUNG_PAAR, SAMMLUNG_CHAT } from '../data-sammlung.js';
import { damageLine } from './damage.js';
import { WorldNavi } from './navi.js';
import { Economy, PACE } from './economy.js';
import { Satisfaction } from './satisfaction.js';
import { RouteLog } from './routelog.js';
import { WaveRule, WAVE, chatGap } from './wave.js';
import { StreamGags } from './gags.js';
import { Memes } from './memes.js';
import { Oha } from './oha.js';
import { Freund } from './freund.js';
import { Stammgaeste } from './stamm.js';
import { DiscordFans } from './discordfans.js';
import { Grosse } from './grosse.js';
import { KleineStreamer } from './kleine.js';
import { Spendentexte } from './spendentexte.js';
import { Wetten } from './wetten.js';
import { Lava } from './lava.js';
import { Linksfahrt } from './linksfahrt.js';
import { ausfuehren } from './aktion.js';
import { Kaugummi } from './kaugummi.js';
import { Marktkauf } from './marktkauf.js';
import { Baustelle, BAUSTELLE } from './baustelle.js';
import { BAU_LEN } from '../world/baustelle-plan.js';
import { Verkehrsmuster } from './muster.js';
import { GELESEN_MAX, SPUR } from '../save.js';
import { startMemory, stempelStream, rekordMemory, GEDAECHTNIS } from './gedaechtnis.js';
import { Akku } from './akku.js';
import { Studio, ANSAGE } from './studio.js';
import { Durchsagen, DS } from './durchsagen.js';
import { SpurWetterPart } from './parts/spur-wetter.js';
import { ZielPart, scratchMarks, WAY } from './parts/ziel.js';
import { EreignissePart, ELEFANT, FACTS, FUNKLOCH, TROEDELT } from './parts/ereignisse.js';
import { SYNC_CODE, syncCode, syncAntwort } from './synccode.js';
import { waehleJobs, FIVE_JOBS } from './fivejobs.js';
import { StreamPart, LAGE_SHARE, QUOTE_DT, STILL, TROEDEL, untag } from './parts/stream.js';
import { SpezialPart } from './parts/spezial.js';
import { kalender, schneedecke } from '../world/jahreszeit.js';
import { gradUnterwegs } from '../world/temperatur.js';
import { aussenTemp, flockenBei, imRegen, tempAm, SOMMER_TEMP } from './zustand.js';
import { reportError, rufe } from '../ui/errorbox.js';
import { hinweisTaste } from '../ui/controls.js';
// (Konstanten der Teile, wie bisher auch über game.js erreichbar)
export { AKKU_CARD, akkuLevel } from './akku.js';
export { fountainIn, EXIT_CALL, exitLine, TOWN_HOLD, AUKTION, WAY } from './parts/ziel.js';
export { ELEFANT, FACTS, RADAR, REKORD_AIR } from './parts/ereignisse.js';
export { QUOTE_DT, STILL, TROEDEL, untag } from './parts/stream.js';

/**
 * Gelungene Manöver spüren (der Eigentümer, 27.11.2026: „ein Feedback für ein gutes Manöver fehlt“ – ohne Zischen):
 * Jedes haarscharfe Überholen gibt einen kurzen Impuls (Gamepad, Handy: rumble [Stärke, ms]), einen leisen hellen
 * Ton und eine Zeile im Chat, das Sprachstudio lobt es (mit Abstand). Kommen serie Manöver innerhalb von window
 * Sekunden, ist es eine Serie: Der Chat rastet aus, der Rand oben sagt es, und das Studio lobt sie immer. Eine neue
 * Höchstgeschwindigkeit ab praiseKmh lobt es auch.
 */
/** So viele Sekunden darf Mini Adams Megafon (Taste H) warten, bis ein laufender Satz fertig ist; danach entfällt es. */
export const MEGAFON_STALE = 5;
// (GONG: wie lange OMIs Gong ihrem Satz vorausgeht – steht bei der Sprachausgabe, die ihn spielt, speech.js)
export { GONG };
export const MANOEUVRE = { window: 25, serie: 3, rumble: [0.45, 110], second: 0.35, praiseKmh: 220 };
/**
 * Ein Stream, der von selbst endet (Game.endNach), wartet auf seinen Abschiedssatz: alle poll Sekunden nachsehen, ob er
 * gesagt ist, dann noch pause Sekunden bis zum Abspann; höchstens max Sekunden länger als geplant.
 */
export const ENDE_NACH = { poll: 0.2, pause: 1.2, max: 30 };
/** So viele Sekunden darf OMIs Satz zu einer zu schnellen Kurve warten: Dann ist der Wagen hindurch („Bremsen hilft!“). */
const KURVE_STALE = 5;
/** So viele Sekunden nach dem Start erinnert das Sprachstudio an frühere Streams (nach Gruß und ersten Geboten). */
const MEMORY_AT = 40;
/**
 * Bei welchem Tempo (km/h) ein Grund der Stimmung noch stimmt (causeTrue): „langsam“ und „Trödeladam“ nur unter dem ersten
 * Wert (economy.js PACE.slowBelow, ab dort gilt Fahren nicht mehr als langsam), „Tempo“ nur ab dem zweiten. Beide sind
 * gleich: Was dem Chat zu langsam ist, lobt er nicht als Tempo. (Beim Mitlesen, 24.12.2026: Bei 109 km/h auf der Autobahn
 * hieß es „Sie mögen es, wenn der Tacho arbeitet.“ und drei Minuten später, immer noch bei 109: „Sie gähnen und wollen Tempo.“)
 */
export const TEMPO_GRUND = { langsam: PACE.slowBelow, tempo: PACE.slowBelow };
/** So viele Sekunden braucht der Wagen vom Zielpunkt bis zum Stehen am Brunnen und dem Beginn der Folge (folgeIn). */
export const FOLGE_ANHALTEN = 3;
/**
 * Der Chat mischt seine Zeilen (chatLine): War jeder Satz eines Vorrats in diesem Stream dran, kommt einer aus dem Anteil
 * CHAT_ALT, der am längsten zurückliegt, und keiner der letzten CHAT_EBEN Sätze.
 */
const CHAT_ALT = 0.4;
const CHAT_EBEN = 14;
/** Das Merkmal einer Chatzeile im Spielstand (save.chatspuren): SPUR Zeichen, einmal berechnet. */
const spuren = new Map();
const spur = (line) => {
  let m = spuren.get(line);
  if (m === undefined) spuren.set(line, m = (hashString(line) % 36 ** SPUR).toString(36).padStart(SPUR, '0'));
  return m;
};
/** Die Sätze aus dem Anteil CHAT_ALT, der am längsten zurückliegt (wann: als wievielter der Satz kam). */
const aelteste = (saetze, wann) => saetze.sort((a, b) => wann(a) - wann(b)).slice(0, Math.ceil(saetze.length * CHAT_ALT));
/** Eine Randbemerkung zu einem Betrag (nebenbei) kommt frühestens nach so vielen Sekunden wieder. */
const NEBENBEI_RUHE = 900;
/**
 * Martinshorn (Game.sirenLevel): hinter dem Wagen erst auf behind Metern zu hören – dort ist die Polizei im Spiegel, in
 * der Rückfahrkamera und aus der Drohne zu sehen –, vor ihm bis ahead Meter. Vorher fuhr sie hörbar 170 m hinter ihm,
 * wo niemand sie sah (Testfahrt 11.12.2026).
 */
export const SIRENE = { behind: 90, ahead: 260 };
/** Lautstärke des Martinshorns (0 … 1) bei ds Metern von der Polizei zum Wagen (positiv: sie ist vorn). */
export function sirenAt(ds) {
  return clamp(1 - (ds < 0 ? -ds / SIRENE.behind : ds / SIRENE.ahead), 0, 1);
}
const ZAHLWORT = ['null', 'eins', 'zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'];

/**
 * Ein Bild im Abspann (main.js 'ending'/'over'): Der Tesla rollt mit halber Bremse aus, der Verkehr fährt weiter.
 * Rempler zählen nicht mehr, aber durch einen Wagen fährt der Tesla auch nicht: Jede Berührung trennt Player.collide
 * wie in der Fahrt, nur ohne Karosserie-Punkt. (Audit 10, V3: Nach der Verhaftung hält der Streifenwagen mit 6 m/s²
 * an – traffic.js halt –, der Tesla bremst hier bei Nässe nur mit 3,9 m/s²; ab rund 140 km/h fuhr er im Regen in den
 * Streifenwagen hinein und durch ihn hindurch, vor der Orbit-Kamera des Abspanns.)
 */
export const ABSPANN_STOP = { steer: 0, throttle: 0, brake: 0.5, horn: false, wiper: false, megafon: false };
export function abspannFahrt(dt, t, p, traffic, wet) {
  p.update(dt, ABSPANN_STOP, { wet });
  for (const e of traffic.update(dt, t, p, { difficulty: 0.2, leftOpen: false, rain: wet })) if (e.type === 'crash') p.collide(e, false);
}

/**
 * Rempler des Gegenverkehrs abseits der Autobahn (world/xxl/gegenverkehr.js, ein Bild; main/fahrt.js xxlStep): In der
 * Fahrt zählen sie (zaehlt: Game.onCrash), sonst – im Abspann – trennt sie Player.collide wie abspannFahrt den Verkehr
 * der Autobahn, ohne Karosserie-Punkt. (Audit 11, R9-V1, 19.12.2026: Außerhalb der Fahrt wurden sie verworfen; endete
 * der Stream, während der Tesla in der Gegenspur rollte – Streamabbruch beim Überholen, der letzte Rempler seitlich an
 * einem Entgegenkommenden –, fuhr er mit der halben Bremse des Abspanns 4,4 m in den nächsten hinein und blieb dort
 * stecken, vor der Orbit-Kamera.)
 */
export function gegenRempler(game, p, events, zaehlt) {
  for (const e of events) {
    if (e.type !== 'crash') continue;
    if (zaehlt) game.onCrash(e);
    else p.collide(e, false);
  }
}

/**
 * Der Chat zum Autoradio (Game.onRadio), Sekunden: nach so lange antwortet er auf den Sender, höchstens so lange wartet er auf
 * dessen Empfang (ein Lied beginnt erst nach seiner Ansage), und so lange schweigt er danach.
 */
export const RADIO_CHAT = { nach: 1.2, warten: 45, pause: 8 };
/** OMIs letzter Satz, wenn niemand mehr bietet: „Gute Nacht“ nur, wenn die Reiseuhr Nacht zeigt. */
const ABSCHIED = { tag: 'Tschüss, Chat!', nacht: 'Gute Nacht, Chat!' };

export class Game {
  /**
   * @param {object} ctx traffic, scenery, windshield, cockpit, audio, speech, ui, fx, pickups;
   *   world: { trip(): die Fahrt über die echte Karte (trip.js), stopping(): bremst der Wagen gerade zum Halt am Brunnen
   *   des Ziels?, release(): der Wagen am Brunnen darf weiterfahren, square(sec) und town(sec): Brunnenplatz und Ort
   *   einer Ortsdurchfahrt für die BrunnenTV-Szene, gate(sec, k): die Bezahlschranke eines Orts stellen (gags.js; fehlt
   *   sie, gibt es keine), hausmeister(sec, haltung): Der Hausmeister der Großfamilie fuchtelt ('wild') oder winkt ('nett';
   *   lafamila.js; fehlt es, bleibt er still) }. Geboten wird auf echte Orte (WorldNavi): Jedes Gebot setzt das
   *   Ziel der Fahrt, das Navi im Auto zeigt sie (src/map), und die Ankunft meldet onTrip am Brunnenplatz.
   *   touchUI: Das Bild zeigt Touch-Knöpfe (Handy, Tablet), der Hinweis zum Ladestopp nennt dann den Knopf.
   */
  constructor(ctx) {
    Object.assign(this, ctx);
    // wer in diesem Stream schon etwas geschrieben hat (neuerName, parts/stream.js). Gags, Memes und Schilderjagd schreiben
    // an chat und bot vorbei, durch ui.chat gehen alle Zeilen: Darum zählt es der Weg dorthin
    this.schrieb = new Set();
    // … und wann die Zuschauer zuletzt geschrieben haben: die Zeiten ihrer letzten Zeilen (chatStill, parts/stream.js)
    this.zeilen = [];
    const { ui } = this;
    this.ui = Object.assign(Object.create(ui), {
      chat: (m) => {
        this.schrieb.add(m.name);
        ui.chat?.(m);
        // (erst danach zählt sie mit: „Chat wie leergefegt“ meint die Zeilen vor ihr)
        if (!m.bot && this.zeilen.push(this.t) > STILL.zeilen + 1) this.zeilen.shift();
      },
    });
    this.folgeInFn = () => this.folgeIn();
    this.player = new Player();
    this.navi = new WorldNavi(this.world);
    // Stream-Kasse samt heimlicher Chat-Stimmung, und was sie in jedem Schritt vom Fahren wissen will
    this.eco = new Economy();
    // die sichtbare Zufriedenheit des Chats (wie zügig es von Ziel zu Ziel geht; satisfaction.js)
    this.zufrieden = new Satisfaction();
    this.tally = { income: 0, hits: 0, marks: 0, front: 0, extra: 0, laden: 0, kwh: 0 };
    this.ecoIn = { kmh: 0, limit: false, stuck: false, leftOpen: false, inLeft: false, funkloch: false };
    // der Zufall des Chats (start würfelt ihn je Stream neu): welche Zeile kommt, ändert nichts am übrigen Stream
    this.chatRnd = Math.random;
    this.ortReset();
    this.seenAhead = new WeakSet();
    this.seenBehind = new WeakSet();
    this.running = false;
    this.over = null;
    // ein Stream ohne Ende: Bietet im Fenster nach einer Folge niemand, geht es trotzdem weiter (Prüfstände über Stunden)
    this.endless = false;
    // abseits der Autobahn ruhen Ereignisse, die nur dort Sinn ergeben (setzt main.js jedes Bild)
    this.offAutobahn = false;
    // Mini Adams Mimik (main.js hängt sich ein): onMood(name, Stärke 0 … 1) bei Spenden, Schreck, Rempler, Ziel …
    this.onMood = () => {};
    // wann Mini Adam winkt (wave.js): Intro, Fußgänger am Gehweg, „Wink mal!“ im Chat, nach einem Rempler
    this.waves = new WaveRule();
    // die Running Gags aus dem Stream des Eigentümers (gags.js): mit eigenem Zufall, damit der Stream sonst gleich verläuft
    this.gags = new StreamGags(this);
    // die Memes aus Wiki, Medien und Podcast (memes.js): ebenso mit eigenem Zufall; Glücksrad, Knöllchen und Co. nur im
    // Spiel selbst (main.js setzt memes.live)
    this.memes = new Memes(this);
    // die Stammzuschauer mit Gedächtnis (stamm.js): eigener Zufall, ihr Gedächtnis steht im Spielstand (save.stamm)
    this.stamm = new Stammgaeste(this);
    // die Discord-Fans (discordfans.js): echte Leute aus dem SkylineTV-Discord, eigener Zufall
    this.discord = new DiscordFans(this);
    // die großen Streamer (grosse.js): wer als Nächster raidet und wer als Nächster groß bietet
    this.grosse = new Grosse();
    // … und die kleinen, die öfter mit ihren wenigen Leuten vorbeischauen (kleine.js): eigener Zufall
    this.kleine = new KleineStreamer(this);
    // was Zuschauer zu ihrer Spende schreiben (spendentexte.js): eigener Zufall
    this.spendentexte = new Spendentexte();
    this.oha = new Oha(this);
    this.freund = new Freund(this);
    this.wetten = new Wetten(this);
    // „Der Boden ist Lava“ (lava.js): mit eigenem Zufall
    this.lava = new Lava(this);
    // Linksverkehr (linksfahrt.js): Mini Adams erste Fahrt links in einem Stream
    this.linksfahrt = new Linksfahrt(this);
    // die Kaugummiautomaten-Sidequest (kaugummi.js): eigener Zufall, das Kaugummi-Heft steht im Spielstand
    this.kaugummi = new Kaugummi(this);
    // der Einkauf an der Parklücke, am Weihnachtsmarkt oder im Laden (marktkauf.js): einparken, Mini Adam steigt aus
    this.markt = new Marktkauf(this);
    // eine Runde am Automaten ist fertig (main.js speichert das Heft)
    this.onKaugummi = () => {};
    this.bau = new Baustelle(this);
    this.muster = new Verkehrsmuster(this);
    // „You had 5 Jobs“ (fivejobs.js): Frist, Kanalpunkte-Wette, eigener Zufall (rnd, je Stream neu gesät in start)
    this.five = { rnd: Math.random };
    // die Sprachdurchsagen der Zuschauer: Stapel, Momente und eigener Zufall je Stream (durchsagen.js)
    this.ds = new Durchsagen(this);
    // Akku und Ladestopps (akku.js): eigener Zustand, liest vom Spiel nur AKKU_HOST
    this.akku = new Akku(this);
    // das Sprachstudio (studio.js): eigener Zustand, liest vom Spiel nur STUDIO_HOST
    this.studio = new Studio(this);
    // BrunnenTV am Navi-Ziel: Hier hängt sich die Szene ein (siehe startBrunnenTV)
    this.onBrunnenTV = () => {};
    // Ladestopp im Park: Hier hängt sich die Szene ein (siehe akku.js start)
    this.onCharge = () => {};
    // Reise: eine Marke der Route des Streams (Folge, Ladestopp); main.js trägt ihre Lage auf der Karte nach
    this.onRouteMark = () => {};
    // ein kurzer Impuls am Gamepad oder Handy (main.js: input.rumble) – Stärke 0 … 1, Dauer in ms
    this.onFeel = () => {};
    // die Fahrt ist von der Drohne aus zu sehen (main.js zeigeAnsicht), nicht aus dem Cockpit
    this.drohne = false;
  }

  /** Der laufende Ladestopp (akku.js start) oder null: Szenen, Ereignisse und Gags ruhen, solange er läuft. */
  get charging() {
    return this.akku.charging;
  }

  /**
   * Die laufende Szene, in der Mini Adam ausgestiegen ist (vieles ruht dann), oder null: die Runde am Kaugummiautomaten
   * (kaugummi.js) oder der Einkauf an der Parklücke (marktkauf.js).
   */
  get automat() {
    return this.kaugummi.run || this.markt.run;
  }

  /**
   * Leiser mit dem Autoradio (main.js radio.update, RADIO.duck): solange OMI oder das Sprachstudio sprechen oder
   * BrunnenTV läuft – nur im laufenden Stream. (Audit 8, Befund S3, 16.12.2026: Nach dem Ende steht die Spielzeit; der
   * Abschiedssatz OMIs hielt game.t < voiceUntil für immer wahr, und das Radio blieb im Abspann und im Titel leise)
   * (Audit 11 R4-Q4: Das Sprachstudio setzt für seine Sätze nur studio.until, nicht voiceUntil – unter Stimmungsansage,
   * Gruß, Dank, Lob, Tipp und „Keine Gebote“ blieb das Radio laut.)
   * (Audit 11 R5-U1: voiceUntil und studio.until schätzen das Ende ab dem Einreihen; wartete ein Satz hinter einem
   * anderen – OMI hinter dem Studio, die Ausfahrt hinter dem Wischer –, war sein Rest wieder laut. Darum auch, solange
   * die Sprachausgabe wirklich spricht: speech.busy.)
   * (Und nur, wenn man die Stimmen hört: Ohne sie laufen die Sätze als Untertitel weiter. Mit „Sprache“ aus, dem Regler
   * auf null oder ohne deutsche Stimme sackte die Musik trotzdem bei jedem Satz ab, 161-mal in 30 Minuten. 30.12.2026)
   */
  get radioDuck() {
    if (!this.running) return false;
    if (this.tv) return true;
    return this.speech.hoerbar !== false && (this.t < this.voiceUntil || this.t < this.studio.until || !!this.speech.busy);
  }

  /**
   * … und schweigt es gerade ganz? Der Hausmeister der Großfamilie löscht auch die Frequenz des Radios (lafamila.js), und bei Ed
   * Debbie’s spielt das Lokal seine eigene Musik (eddebevics.js).
   */
  get radioStumm() {
    return this.running && ((this.funkloch > 0 && this.funklochStumm) || this.markt.besuch.drin);
  }

  // ------------------------------------------------------------------------
  start(save) {
    // ein Lied, das noch auf seine Ansage wartet, beginnt jetzt (onRadio, radioFrei): Das Radio spielt in den neuen Stream
    // weiter (main.js startRun), die Ansage aber endet mit dem alten
    this.radioFrei();
    this.save = save;
    // (je Artikel höchstens die letzte Stufe, data.js upgradeStufen)
    const up = upgradeStufen(save.upgrades);
    this.up = up;
    const p = this.player;
    p.reset(up);
    this.t = 0;
    this.money = 0;
    this.breakdown = {};
    // Reise: was die laufende Runde eingebracht und gekostet hat (Rempler, Kratzspuren bis dahin; settleRound); front:
    // die frontalen unter den Remplern, extra: was sie mehr kosten als ein gewöhnlicher (data.js frontalCost); laden und
    // kwh: der Ladestrom der Runde (payCharge)
    this.tally = { income: 0, hits: 0, marks: 0, front: 0, extra: 0, laden: 0, kwh: 0 };
    // alle abgebuchten Schäden des Streams (Abrechnung im Abspann: „Schäden (N Rempler · M Kratzer)“) und die
    // Rechnung, die gerade unterwegs ist (payBill kommt 3,2 s nach der Ankunft; endet der Stream vorher, bucht end)
    this.damageBill = { hits: 0, marks: 0, front: 0, amount: 0 };
    this.billDue = null;
    // der Ladestrom des Streams (Abrechnung im Abspann: „Ladestrom (N Ladestopps · X kWh à 0,52 €/kWh)“, payCharge);
    // preis: der Preis der Säulen, solange alle Stopps denselben hatten, sonst leer
    this.ladeBill = { n: 0, kwh: 0, amount: 0, preis: '', cur: '' };
    this.viewersUpT = -1;
    this.over = null;
    this.running = true;
    this.queue = [];
    // Die Zeitwahl in der Pause darf weder die Uhr noch die laufende Sendezeit versetzen.
    this.startzeit = save.settings?.startzeit ?? START_MINUTEN;
    this.clock = this.startzeit;
    // Reise: Beginn des Streams (Datum im BrunnenTV-Album) und seine Route für den Abspann (routelog.js)
    // (die Uhr: im Spiel die echte; Prüfstände geben eine feste mit, ctx.uhr – Audit 4, Befund 3)
    this.streamT = this.uhr ? this.uhr() : Date.now();
    // (Prüfstände setzen stammSeed, damit jeder Lauf gleich ist; im Spiel würfelt alles je Stream neu)
    this.gags.reset(this.stammSeed ?? this.streamT);
    // eigener Zufall je Bereich (zufall.js: Verkehr, Bild und Klang) mit dem Keim des Streams
    zufallKeim(((this.stammSeed ?? this.streamT) ^ 0x7a6f) >>> 0);
    // Herrn Schönnbruns Suche (zustand.js): In welchem Zustand die Brunnen heute sind, würfelt die Welt je Durchfahrt
    // mit dem Keim des Streams; zugefroren sind sie nur bei Frost (im Winter, Außentemperatur im Ort 0 °C oder kälter,
    // wie das Cockpit sie dort zeigt: world/temperatur.js)
    const salt = ((this.stammSeed ?? this.streamT) ^ 0x2b7e) >>> 0;
    // Diese Wahl bleibt bis zur nächsten Fahrt fest, auch wenn sie in der Pause geändert wird.
    this.jahreszeit = save.settings?.jahreszeit ?? 'datum';
    this.kalender = kalender(this.streamT, this.jahreszeit, salt);
    this.weltT = this.kalender.datum;
    this.aussen = aussenTemp(this.weltT, salt, this.kalender);
    this.world.setZustand?.({ salt, aussen: this.aussen, kalender: this.kalender });
    this.memes.reset(this.stammSeed ?? this.streamT);
    this.raidT = -1e9; // wann zuletzt ein Großer raidete (FACTS.raid; wer: grosse.raidVon)
    this.streamNr = save.stats?.runs || 0; // für den Wechsel der Fundstücke (main/fahrt.js, data-andenken.js)
    this.grosse.reset(this.streamNr);
    this.kleine.reset();
    this.wunschOffen = null; // ein Wunsch aus dem Wunschbrunnen, der sich noch erfüllen kann (Game.wunschTick)
    this.tvLastRubrik = null;
    // das Gedächtnis der Folgen gehört zum Stream wie tvLastRubrik: das Besondere der Folge davor (spezial.js) und die
    // zuletzt gesagten Sätze der Folgen und ihres Chats (ziel.js tvFresh). (Audit 8, Befund S5, 16.12.2026: Sie
    // überlebten Game.start, ein zweiter Stream in derselben Seite wählte darum anders als derselbe nach dem Neuladen.
    // Ein ausgefallenes Jubiläum steht dagegen im Spielstand, save.jubelOffen: Es kommt in der nächsten Folge, auch
    // nach dem Neuladen)
    this.tvLastBesonderes = null;
    this.tvSeen = [];
    this.tvChatSeen = [];
    this.megafonSeen = []; // die Wünsche fürs Megafon, die der Chat zuletzt gekauft hat (ereignisse.js liveAktion)
    // das Autoradio: Jede Fahrt beginnt mit ihm aus (main.js startRun), und wann der Chat zuletzt darauf reagiert hat
    // (onRadio, Spielzeit). (Audit 8, Befund S2, 16.12.2026: radioT überlebte Game.start, der Chat schwieg im nächsten
    // Stream so lange zu jedem Senderwechsel, wie der vorige gedauert hatte)
    this.radioId = null;
    this.radioT = -99;
    // (und die Ansage des Liedes, die beim Umschalten endet: onRadio – sonst zöge der nächste Stream eine Ansage zurück,
    // die längst gesprochen ist)
    this.radioIntro = null;
    // (das Umschalten, zu dem die Ansagen gehören – onRadio; radio.tuned zählt über alle Streams weiter)
    this.radioTuned = 0;
    // (radioFrei hat ein wartendes Lied oben schon freigegeben)
    this.radioDone = null;
    this.funklochN = 0; // wie viele Funklöcher bisher (OMIs Satz dazu wechselt: BOARD.funkloch)
    this.frogSeen = false; // der Rand hat das Frosch-Flackern in diesem Stream schon erklärt (ereignisse.js)
    // „Hey OMI“ (ereignisse.js heyOmi): die wievielte Bitte, und was OMI seitdem heizt (bis zum Ende des Streams)
    this.heyOmiN = 0;
    // die SkylineTV-Hymne am Ortsschild (ziel.js hymneAmZiel): an welchen Zielorten schon gewürfelt
    this.hymneOrte = new Set();
    this.verenaHerz = false; // das Live-Herz (stream.js updateCrew, src/verena.js) hat in diesem Stream geschrieben
    this.herzMuenchen = false; // das Münchner Herz (ziel.js announceTarget) hat in diesem Stream geschrieben
    this.heizung = { temp: false, sitz: false, beifahrer: false };
    // (Prüfstände setzen stammSeed, damit jeder Lauf gleich ist; im Spiel würfeln die Stammgäste je Stream neu. Die
    // Klammern: Audit 9, Befund N3, 16.12.2026 – ohne sie galt ^ 0x5a17 nur der Uhr, und mit stammSeed würfelten die
    // Stammgäste dieselbe Folge wie die Gags; im Spiel bleibt der Keim derselbe)
    this.stamm.reset((this.stammSeed ?? this.streamT) ^ 0x5a17);
    this.discord.reset((this.stammSeed ?? this.streamT) ^ 0xd15c);
    this.spendentexte.reset();
    this.oha.reset(this.stammSeed ?? this.streamT);
    this.freund.reset(this.stammSeed ?? this.streamT);
    // Spontan-Wetten (wetten.js): ebenso mit eigenem Zufall
    this.wetten.reset((this.stammSeed ?? this.streamT) ^ 0x3e77);
    this.lava.reset((this.stammSeed ?? this.streamT) ^ 0x1a7a);
    this.linksfahrt.reset();
    this.kaugummi.reset((this.stammSeed ?? this.streamT) ^ 0x6b75);
    this.markt.reset((this.stammSeed ?? this.streamT) ^ 0x3a7b);
    this.ui.wette(null);
    this.bau.reset((this.stammSeed ?? this.streamT) ^ 0xba57);
    this.muster.reset((this.stammSeed ?? this.streamT) ^ 0x7a11);
    // das Gedächtnis des Sprachstudios (gedaechtnis.js): nach der Begrüßung erinnert es an frühere Streams, und fällt
    // der Streckenrekord aller Streams, sagt es das einmal
    const memo = startMemory(save);
    // (… und merkt sich danach diesen Stream als den letzten: Beim nächsten Start nennt es nur dessen Folgen)
    stempelStream(save, this.streamT);
    this.later(MEMORY_AT, () => this.studio.remember(memo));
    // die Sammlung (data-sammlung.js): Einmal je Stream schreibt jemand etwas zu einem Stück, das schon in der Vitrine
    // steht – stehen Kaktus und Papagei beide darin, unterhalten sie sich
    const mine = SAMMLUNG.filter((x) => up[x.id]);
    if (mine.length) {
      const paar = SAMMLUNG_PAAR.ids.every((id) => up[id]);
      const lines = paar && chance(0.4) ? SAMMLUNG_PAAR.chat : pick(mine).chat;
      this.later(rand(SAMMLUNG_CHAT.from, SAMMLUNG_CHAT.to), () => this.chat(this.chatLine(lines)));
    }
    this.rekordSaid = !((save.best?.reise || 0) >= GEDAECHTNIS.rekordKm * 1000);
    this.route = new RouteLog();
    this.travel = null; // Fahrt, Stelle und Kilometerzähler beim letzten Schritt (travelStep)
    this.eco.reset(up);
    this.zufrieden.reset();
    // wann die Leute des Streams das nächste Mal vorbeischauen (Sekunden; updateCrew)
    const M = (r) => rand(r[0], r[1]) * 60;
    this.crewT = { raid: M(CREW.raid.first), knolli: Infinity, scarbex: Infinity, mod: M(CREW.modEvery), discord: M(CREW.discordEvery), heart: M(CREW.heartEvery) };
    this.viewers = this.eco.viewers;
    this.peakViewers = 240;
    // Einschaltquote (QUOTE_DT): Zuschauer je Schritt mit ihrer Sendezeit (a) und die Folgen mit ihrer Sendezeit, für
    // die Kurve im Abspann. (Audit 9, Befund ZA2/ZT5, 16.12.2026: Die Kurve lief in Spielsekunden – im selben Abspann
    // „Sendezeit 8 h 50 min“, die Achse darüber endete bei „1:15 h“. Die Sendezeit ist die Reiseuhr, airtime.)
    // (max: die höchste Zahl seit dem letzten Wert – jeder Wert ist die Spitze seines Schritts, so trifft die Kurve die
    // Zuschauer-Spitze der Statistik daneben. Code-Audit 11 R26-Z2, 19.12.2026: Ein Wert je Schritt verfehlte sie, und der
    // Abspann nannte an der Kurve „Spitze 29.439“, in der Statistik „Zuschauer-Spitze 29.617“)
    this.quote = { dt: QUOTE_DT, v: [], a: [], tv: [], next: 0, max: 0 };
    // die Zuschauerzahl der letzten halben Minute, je Sekunde ein Eintrag (stream.js merkeZuschauer): Steht sie gerade?
    this.pegel = [];
    this.recordShown = false;
    this.lastHorn = -99;
    // die haarscharfen Manöver der letzten MANOEUVRE.window Sekunden (Spielzeit), für die Serie
    this.manoeuvres = [];
    // wann OMI zuletzt „zu schnell für die Kurve“ und den Rückwärtsgang gesagt hat und der Chat ihn kommentiert hat
    // (Spielzeit: die beginnt in jedem Stream bei 0)
    this.understeerSaid = this.reverseSaid = this.reverseChat = -99;
    this.megafonCd = 0;
    this.chatT = 1.5;
    // welcher Satz als wievielter aus einem Vorrat kam (chatLine)
    this.chatWann = new Map();
    this.chatNr = 0;
    // … und was in den Streams davor im Chat stand, das älteste zuerst (save.chatspuren): Merkmal → als wievielter
    this.chatFrueher = new Map(((save.chatspuren || '').match(new RegExp(`.{${SPUR}}`, 'g')) || []).map((m, i) => [m, i]));
    // Welche Zeile der Chat aus einem Vorrat nimmt, würfelt sein eigener Zufall: So verschiebt eine neue Zeile in
    // data-chat.js nicht alles, was danach im Stream geschieht (Prüfstände; Michaels Wunsch nach 5000 Zeilen, 08.12.)
    this.chatRnd = folge(((this.stammSeed ?? this.streamT) ^ 0xc4a7) >>> 0);
    // Ob jemand zu einem Betrag etwas nebenbei sagt, würfelt wieder ein eigener: Der des Chats steht nach jeder Zeile
    // aus dem Ortsgedächtnis woanders, dann schrieb der Chat mal eine Zeile mehr, mal eine weniger (ortschat-test,
    // 22.12.2026). nebenbeiT: wann welcher Satz so kam
    this.nebenbeiRnd = folge(((this.stammSeed ?? this.streamT) ^ 0x5e1b) >>> 0);
    this.nebenbeiT = new Map();
    this.ortReset();
    this.waves.reset();
    this.waveChatN = 0;
    this.waveChatT = chatGap(0);
    // wann zuletzt eine Gutschrift aufgeblitzt ist, die Leitplanke gekratzt hat, OMI das Navi angesagt hat, jemand
    // geboten hat (bidChip)
    this.popT = -9;
    this.scrapeT = -9;
    this.naviSaidT = -99;
    this.gebotT = -99;
    this.geschenkt = 0; // so viele Abos verschenkte der Letzte (FACTS mehrabos)
    this.spende = { name: '', betrag: 0, t: -99, nachgezogen: false }; // die letzte Spende (FACTS grosszuegig, nachgezogen)
    // die nächste Ausfahrt (exitCall): die Gabelung, die OMI zuletzt genannt hat, wann und mit welchem Plan (exitFix)
    this.exitSaid = null;
    this.exitSaidT = -99;
    this.exitSaidPlan = null;
    // (eine Ansage dazu ist eingereiht und noch nicht begonnen, exitAsk; die zuletzt begonnene, exitSaying)
    this.exitAsking = null;
    this.exitLaut = null;
    // Verkehr aus Sicht des Chats: hängt Mini Adam hinter jemandem fest? (siehe watchTraffic)
    this.trafficT = 0;
    this.stuck = false;
    this.stauT = -99; // wann er das zuletzt tat (FACTS zuegig)
    this.vorbeiT = -99; // wann zuletzt jemand an ihm vorbeizog (FACTS vorn)
    this.stuckChatT = 0;
    // Stimmen: bis wann OMI oder eine Durchsage zu hören ist (Spielzeit; das Sprachstudio: studio.until)
    this.voiceUntil = 0;
    this.dsHold = 0; // bis dahin hält eine Durchsage außer der Reihe die Lücke vor dem Sprachstudio frei (extraDurchsage)
    this.sammel = null;
    this.ehrenrunde = false; // bezahlt, und die Polizei Gifhorn war noch nicht da (finishSammel)
    this.sammelAlt = null; // die zuletzt gestartete Sammelaktion: Die nächste ist eine andere
    this.duel = null;
    this.fern = null; // das Fernziel dieses Streams, solange es angesteuert wird (ziel.js fernziel)
    // Zwischenstopp (zwischenstopp.js): die laufende Abstimmung, der gewählte Brunnen, und in welcher Etappe zuletzt
    // gewürfelt wurde (einmal je Runde)
    this.zwVote = null;
    this.zwischen = null;
    this.zwEtappe = -1;
    // für den Abspann: die größte Spende, wer wie viel gespendet und geboten hat (Summe und Anzahl je Name), wer wie
    // viele Abos verschenkt hat, wer neu VIP geworden ist und wer mit wie vielen Leuten geraidet hat (abos: wer ein
    // eigenes Abo abgeschlossen oder verlängert hat – das tut jeder nur einmal je Stream, stream.js einmalig)
    this.fans = { gifts: {}, vips: [], abos: [], donors: {}, bids: {}, raids: {} };
    // … und wer geschrieben und wer sich als neu vorgestellt hat (neuerName)
    this.schrieb.clear();
    this.zeilen = [];
    this.neue = [];
    this.stats = {
      leftLaneTime: 0, naviReached: 0, nearMisses: 0, maxSpeedKmh: 0, bananas: 0, cleanDistance: 0, naviChanges: 0,
      maxViewers: 0, distance: 0, blitzerClean: 0, rainDistance: 0, crashes: 0, koriander: 0, fines: 0,
      wipes: 0, twitches: 0, photos: 0, donations: 0, subs: 0, vips: 0, topBid: 0, overtakes: 0, brunnenTV: 0,
      stopsPlanned: 0, parkCharges: 0, unterwegs: 0,
    };
    // laufende BrunnenTV-Folge am Navi-Ziel (oder unterwegs, tv.way) oder null; wayDone: Ortsdurchfahrten (Abschnitte),
    // in denen es schon eine Folge unterwegs gab
    this.tv = null;
    // (mit der Folge auch ihre Musik, audio.js MUSIK: Neustart mitten im Wasserspiel – Audit 9, Befund ZS4, 16.12.2026)
    this.audio.stopMusik?.();
    this.wayDone = new WeakSet();
    // Orte (places[].key), aus denen in diesem Stream schon eine Folge kam (FACTS vorfolge)
    this.folgenOrte = new Set();
    this.wayHint = false;
    this.wayNoteT = 0;
    // Akku: Ladestopp, Verbrauch, Warnungen, Akku-Karte, Hinweis an der Ladesäule, Zuckerschub (akku.js reset)
    this.akku.reset();
    // was OMI in einer Szene sagen wollte und erst danach sagt ([Satz, Stimmung], say)
    this.heldSay = [];
    // zwischen Zielpunkt und Halt am Brunnen: { sec: Ortsdurchfahrt } (anhalten muss der Spieler selbst)
    this.halt = null;
    // Hinweise dazu am Rand (ziel.js zielHinweis): steht einer, Ziel des Tipps vorweg, so lange steht er still, zuletzt um
    this.zielHint = false;
    this.zielTipp = null;
    this.zielStand = 0;
    this.zielNoteT = 0;
    // Für jeden der fünf Jobs hat jemand im Chat eine Spende versprochen – und einer für alle zusammen. Drei der fünf
    // muss Mini Adam angehen (fivejobs.js AKTIV_JOBS), alle im selben Stream; der Chat wettet Kanalpunkte
    const pledges = this.eco.pledges(5);
    const wahl = waehleJobs(JOB_TEMPLATES, ((this.stammSeed ?? this.streamT) ^ 0x5f10b5) >>> 0);
    this.jobs = wahl.map((j, i) => ({ ...j, done: false, failed: false, progress: 0, pledger: viewerName(), pledge: pledges.list[i] }));
    this.allJobs = { pledger: viewerName(), pledge: pledges.all };
    this.allJobsPaid = false;
    // (eigener Zufall für Wette und Chat des Formats: Der übrige Stream bleibt derselbe)
    const fiveSeed = ((this.stammSeed ?? this.streamT) ^ 0x5f10b6) >>> 0;
    Object.assign(this.five, { offen: false, ruf: null, dank: null, ja: 0, over: false, missT: -Infinity, missN: 0, zaehlt: 0, meckern: false });
    this.five.rnd = folge(fiveSeed);

    // Linke Spur (dur: so lange bleibt sie nach einer Freischaltung offen · freq: Faktor für die Pause danach – so
    // gewählt, dass sie mit dem Shop-Artikel länger offen ist und trotzdem etwas öfter freigeschaltet wird)
    const ls = up.linksspur || 0;
    this.left = { open: false, timer: 0, dur: 60 + 10 * ls, next: rand(22, 30), warned: false, glow: 0, rg: 0, grace: 0, freq: 1 - 0.3 * ls, idle: 0, teased: 0, donor: '' };
    // Wetter: der erste Schauer kommt erst nach einem trockenen Start (cool, siehe updateWeather)
    this.weather = { level: 0, target: 0, active: false, dur: 0, cool: rand(100, 140), announced: false, twitches: 0, laughT: 0, sky: 0, front: 0, next: 0, calm: 0, crashes: 0, starts: [], flocken: 0 };
    // Ereignis-Uhren (Sekunden) und Strecken-Marken (Meter); das erste Navi-Gebot plant die Stream-Kasse (siehe unten)
    // (die beiden Uhren des Sprachstudios laufen bei ihm, studio.js countdown; gewürfelt werden sie hier zwischen den
    // anderen, damit der Zufall des Streams derselbe bleibt)
    const { studio, greet, ...T } = {
      bid: 0, durchsage: rand(28, 40), rahmen: rand(70, 100), funkloch: rand(FUNKLOCH.first[0], FUNKLOCH.first[1]), frog: rand(240, 360),
      trunk: rand(120, 200), police: rand(200, 300), wiperChat: 0, sammel: rand(75, 110),
      studio: rand(26, 34), greet: rand(100, 170), cent5: rand(100, 160),
    };
    this.T = T;
    this.studio.reset(studio, greet);
    // „5 Cent, wenn du …“: welche Angebote in diesem Stream schon kamen (keins doppelt), wer zuletzt geboten hat, wie
    // lange die Straße schon geradeaus läuft (Meter) und wann zuletzt ein Ziel erreicht wurde (für Angebote zur Lage)
    this.cent5 = { used: new Set(), name: '', straightS: 0, arrivedT: -99, lage: chance(LAGE_SHARE) };
    this.S = { blitzer: rand(3000, 3800), elefant: rand(ELEFANT.first[0], ELEFANT.first[1]), landmark: rand(1400, 2000), koriander: rand(2200, 2800) };
    this.elefantT = 0;
    this.blitzer = null;
    // Blitzer im Ort und auf der Landstraße (roadCameras): schon passierte und schon angesagte, wo der Wagen zuletzt
    // war, vor welchem der Radarwarner gerade warnt
    this.cam = { seen: new Set(), warned: new Set(), prev: null, alarm: null };
    this.landmark = null;
    this.funkloch = 0;
    this.funklochT = -99; // wann das letzte Funkloch begann (FACTS.netz)
    this.froschT = -99; // … und wann das Bild zuletzt grün flackerte (flackern)
    this.funklochStumm = false; // das Autoradio schweigt mit (bildWeg, radioStumm)
    this.funklochDanach = null; // was kommt, wenn das Bild wieder da ist (sonst funklochVorbei)
    this.said = { t: -99, voice: null, end: -99 }; // die letzte Sprachdurchsage (FACTS.durchsage), end: wann sie endet
    this.policeCar = null;
    this.polizeiN = 0; // so oft kam die Polizei Gifhorn schon (FACTS polizeiwieder)
    this.sirenLevel = 0; // Die Startszene spielt schon Ton, bevor das erste update der Fahrt läuft.
    // wer die Polizei Gifhorn rammt, wird verhaftet (arrest); Prüfstände, die endlos durchfahren (tools/dauerfahrt.mjs,
    // wie dort maxHits), schalten es ab
    this.verhaftbar = true;
    this.shoulderWarned = false;
    // Trödeladam (TROEDEL): Sekunden im Stand, unter dem Tempo des Navis und rechts trödelnd, seit wann er überhaupt so
    // langsam rollt (Stichwort troedelt), wann der Chat ihn zuletzt so nannte und wie oft (n, für den Titel im Abspann);
    // gerufen: Heute hieß er im Chat schon irgendwann so (chat, Stichwort flink)
    this.troedel = { standT: 0, slowT: 0, rechtsT: 0, seit: 0, lastT: -99, n: 0, gerufen: false };
    this.lastHugo = Math.floor(this.startzeit / 60);

    this.scenery.reset();
    // (der Chat weiß, wo Mini Adam in früheren Streams schon BrunnenTV gemacht hat: das Album, navi.js ETAPPEN)
    this.navi.reset(save.album);
    // die erste Bieterrunde: Kaum läuft der Stream, hagelt es Gebote
    this.bidPlan = this.eco.nextBid({ bid: this.navi.bid });
    this.T.bid = this.bidPlan.delay;
    this.roundNew = false;
    this.townT = 0; // Sekunden im Zielort der ersten Runde (updateNavi)
    this.crossWas = false; // stand im letzten Bild eine Überfahrt fest (updateNavi: frische Pause drüben)
    this.siegenGegen = false; // ein Gegengebot auf das Siegen-Gebot steht aus (updateNavi; zwischenTick wartet darauf)
    // Auktion (AUKTION): offen – Gebote ändern das Ziel · fest – Zuschlag erteilt, bis zur Ankunft ändert sich nichts
    // · folge – am Brunnen · fenster – nach der Folge, bis zum ersten Gebot oder bis until · aus – niemand hat
    // geboten, der Stream endet; said: was OMI zuletzt angesagt hat – Ziel, Bieter und Betrag, und ob die Durchsage
    // schon begonnen hat ({ t, wer, gebot, gesagt }, ziel.js announceTarget)
    this.auction = { phase: 'offen', said: null, until: 0, warned: false };
    // Die erste Autobahn füllt xxlStart, sobald ihre Grenzen feststehen.
    // Hier gälten noch die der vorigen Fahrt und wir würden alle Wagen zweimal würfeln.
    this.traffic.reset();
    this.pickups.reset();
    this.speech.stopAll();
    this.windshield.clear();
    this.windshield.setRain(0);
    this.windshield.setFirmware(up.wischer || 0);
    this.windshield.setAuto(true);
    this.windshield.onEvent = (type) => this.onWiper(type);
    this.cockpit.clearConfetti();
    this.cockpit.setElsa(!!up.elsa);
    this.cockpit.setRadar(this.hasRadar);
    this.ui.reset?.();
    this.ui.jobs(this.jobs, this.fiveStand());
    this.bot('hugo', 'Der Stream läuft! Viel Spaß beim Zuschauen.');
    // Mini Adam sagt nach „Wir sind live.“ „Partypeople!“ (main.js streamStart): Der Chat grüßt zurück – nie vor seinem
    // Gruß (greetFirst: main.js meldet ihn mit greet; wer vorher dran wäre, wartet in helloHeld)
    this.helloSaid = !this.greetFirst;
    this.helloHeld = [];
    shuffle(PARTYPEOPLE.chat).slice(0, 4).forEach((line, i) => this.later(0.6 + i * 0.6 + rand(0, 0.3), () => this.helloChat(line)));
    // gleich nach „Partypeople!“ der Sync-Code (synccode.js): Im Spiel ruft Mini Adam ihn mit seinem Gruß aus (main.js
    // streamStart, syncStart), in den Prüfständen ohne Gruß kommen nur die Antworten des Chats
    this.sync = { codes: [], plan: null, start: null };
    // wann OMI welchen oft fälligen Satz zuletzt sagte (sayFrisch)
    this.omiGesagt = new Map();
    if (!this.greetFirst) this.later(1, () => this.syncChat(syncCode(this.sync.codes), 1.5));
    this.later(3.4, () => this.chat('Wohin fahren wir heute?'));
    // das erste Ziel sucht der Chat erst aus
    this.later(3.2, () => this.bot('james', 'Die Gebote sind eröffnet: Wohin soll die Reise gehen? Ab 10 € seid ihr dabei.'));
    // die Challenges des Abends: Wer was verspricht, steht im Chat; Mini Adam ruft „Five Jobs“ aus, die Frist beginnt
    // (fivejobs.js, StreamPart fiveRuf)
    this.jobs.forEach((j, i) => this.later(10 + i * 11 + rand(0, 5), () => {
      if (!j.done && !j.failed) this.chat(fillTemplate(pick(CHAT.pledge), { wenn: j.wenn, betrag: fmtBetrag(j.pledge) }), j.pledger);
    }));
    this.later(68, () => {
      if (!this.allJobsPaid && !this.five.over) this.chat(`Und wenn du alle fünf Jobs schaffst, lege ich ${fmtBetrag(this.allJobs.pledge)} drauf! 🏆`, this.allJobs.pledger);
    });
    this.later(FIVE_JOBS.ruf, () => this.fiveRuf());
    // der Stapel der Sprachdurchsagen mit eigenem Zufall (gesät aus dem des Streams: in den Prüfständen wiederholbar)
    this.ds.reset(Math.floor(Math.random() * 4294967296));
  }

  /** Eine Antwort des Chats auf Mini Adams Gruß: gleich, wenn er gegrüßt hat, sonst gleich nach seinem Gruß (greet). */
  helloChat(line) {
    if (this.helloSaid) this.chat(line);
    else this.helloHeld.push(line);
  }

  /**
   * main.js: Mini Adams „Partypeople! Gebt mir eine …“ beginnt (nach „Wir sind live.“, dur: wie lange er spricht) – der
   * Chat grüßt zurück, und nach dem Delay des Streams kommt der Sync-Code (syncStart). still: so viele Sekunden steht die
   * Spielzeit von jetzt an noch still (der Rest der Startszene, scenes/start.js) – der Delay zählt ab seinem Satz.
   */
  greet(dur = 2, still = 0) {
    this.helloSaid = true;
    this.helloHeld.forEach((line, i) => this.later(0.6 + 0.6 * i, () => this.chat(line)));
    this.helloHeld.length = 0;
    if (this.sync?.start) {
      this.syncChat(this.sync.start, dur - still);
      this.sync.start = null;
    }
  }

  /**
   * Was Mini Adam zu Beginn des Streams sagt (main.js streamStart): „Partypeople!“ und gleich danach der Sync-Code (der
   * Eigentümer, 19.12.2026: „Partypeople, Gebt mir eine 3482.“) – die Zahl würfelt das Spiel, damit der Chat sie kennt.
   */
  syncStart() {
    const code = syncCode(this.sync.codes);
    this.sync.start = code;
    return `${PARTYPEOPLE.say} ${fillTemplate(SYNC_CODE.say, { code })}`;
  }

  /**
   * Nach einem Funkloch ruft Mini Adam den Sync-Code aus (seine Stimme, Untertitel wie sein Gruß), und der Chat
   * antwortet mit dem Delay des Streams. In einer Szene (Folge, Ladestopp, Automat) entfällt er: Dort spricht nur sie.
   */
  syncRuf(warten = 0) {
    if (this.tv || this.charging || this.automat || this.funkloch > 0) return;
    // (spricht gerade jemand, hält eine Sprachdurchsage die Lücke frei oder klingt eine nach – DS.quiet –, wartet er, bis Ruhe ist,
    // höchstens SYNC_CODE.warten Sekunden; bis 19.12.2026 fiel sein Ruf mit Vorrang gleich hinter das Ende einer
    // Durchsage, gefunden vom Prüfstand testlauf6)
    const laut = this.t < this.voiceUntil || this.t < this.studio.until || this.t < (this.dsHold || 0) || this.speech.busy || this.speech.queue.length;
    // (bremst der Wagen am Brunnen zum Halt, wartet er ebenso – gleich beginnt dort die Folge: Sein Ruf ginge in ihren
    // Anfang über, und der Chat schriebe die Zahl mitten in die Folge; danach entfällt er wie in jeder Szene. Rollt der
    // Wagen am Brunnen vorbei, ruft er. Wie Studio, Durchsagen und Aktionen; Code-Audit 11 R21-D1, 19.12.2026: in zwei
    // von vier simulierten Streams rief er 3 s vor „Willkommen bei BrunnenTV“, alle Antworten kamen in der Folge)
    const halt = !!(this.halt || this.navi.stopping);
    if ((laut || halt) && warten < SYNC_CODE.warten) {
      this.later(1, () => this.syncRuf(warten + 1));
      return;
    }
    if (halt) return;
    const code = syncCode(this.sync.codes);
    const text = fillTemplate(SYNC_CODE.say, { code });
    let line = null;
    // (wie jede Stimme: Das Sprachstudio fängt nichts Neues an, eine Sprachdurchsage wartet, das Radio wird leise)
    this.voiceUntil = Math.max(this.voiceUntil, this.t + 1.2);
    this.studio.hush();
    // (wartet der Ruf in der Sprachausgabe hinter einem Satz, und bis dahin beginnt eine Szene – Kaugummiautomat,
    // Laden –, entfällt er: wortlaut null. Code-Audit 11 R25-M1, 19.12.2026: onStart kehrte nur zurück, der Satz lief
    // trotzdem – Mini Adam rief den Code ohne Untertitel in die Szene, und niemand schrieb ihn zurück; wie R24-D1)
    const frei = () => !this.tv && !this.charging && !this.automat;
    const dur = this.speech.say(text, 'adam', {
      priority: true,
      stale: SYNC_CODE.stale,
      ziffernEinzeln: true,
      wortlaut: () => (frei() ? text : null),
      onStart: (d) => {
        if (!frei()) return;
        this.voiceUntil = Math.max(this.voiceUntil, this.t + d + DS.quiet);
        line = this.ui.adam(text, d + 0.8);
        this.syncChat(code, d);
      },
      onDrop: () => line && (line.t = 0),
    });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + dur + DS.quiet);
  }

  /** Der Chat schreibt den Code zurück (synccode.js syncAntwort); after: bis Mini Adam die Zahl ausgesprochen hat. */
  syncChat(code, after) {
    const S = this.sync;
    const prev = S.codes.length ? S.codes[S.codes.length - 1] : null;
    S.codes.push(code);
    S.plan = { t: this.t, code, after, antworten: syncAntwort(this, code, after, prev) };
  }

  /** Titelbildschirm: Der Wagen steht am Supercharger (die Welt stellt ihn hin), kein Stream-Trubel. */
  startTitle() {
    this.running = false;
    this.over = null;
    // die Szene, in der der Stream vielleicht endete (Folge, Halt, Ladestopp), und OMIs Stimme sind vorbei (Audit 8,
    // Befund S3, 16.12.2026: Nach dem Ende läuft die Spielzeit nicht mehr; voiceUntil aus dem Abschiedssatz und eine
    // Folge, in der der Stream endete, hielten das Autoradio im Abspann und im Titel für immer leise, radioDuck)
    this.tv = null;
    // (mit der Folge auch ihre Musik, audio.js MUSIK – Audit 9, Befund ZS4, 16.12.2026)
    this.audio.stopMusik?.();
    this.halt = null;
    this.voiceUntil = 0;
    this.akku.charging = null;
    this.player.reset({});
    this.weather = { level: 0, target: 0, active: false, dur: 0, cool: 0, announced: false, sky: 0, front: 0, next: 0, calm: 0, crashes: 0, starts: [], flocken: 0 };
    this.left = { open: false, timer: 0, glow: 0 };
    this.sirenLevel = 0;
    // nach einer Regenfahrt: Scheibe trocken, Wischer still (auch kein Fehlalarm im Titelbild)
    this.windshield.setRain(0);
    this.windshield.setAuto(false);
    this.windshield.clear();
    this.scenery.reset();
    this.navi.reset();
    this.traffic.reset();
    this.pickups.reset();
  }

  // --- Hilfen --------------------------------------------------------------
  later(delay, fn) {
    this.queue.push({ at: this.t + delay, fn });
  }

  /**
   * Geld, das schon feststeht (euro), kommt mit seiner Zeile etwas später – die Ortsspenden der Runde, eine gewonnene
   * Wette, ein gehaltenes Versprechen: Endet der Stream vorher, bucht end() es noch (zahltAus), und der Zwischenstand
   * (interim) zählt es mit. (Code-Audit 11 R26-Z3, 19.12.2026: Nach end() läuft die Warteschlange nicht mehr – die
   * Rundenzeile hatte „Einnahmen +3.034 €“ samt Ortsspenden gezeigt, der Rand „Wette gewonnen! … zahlt 10 €“, der
   * Abspann buchte sie nie.)
   * Ebenso ein Abzug, den das Bild schon gezeigt hat (euro negativ): das Bußgeld nach dem Blitz (ereignisse.js
   * passCamera). (Code-Audit 11 R37-G1, 20.12.2026: Blitz, Klick und „Geblitzt“ im Chat, das Bußgeld kam 0,6 s später
   * über later – „Stream beenden“ aus der Pause gleich nach dem Blitz oder der letzte Rempler dahinter, und der Abspann
   * buchte keine 100 € Bußgeld, der Zwischenstand ebenso.)
   */
  laterGeld(delay, euro, fn) {
    this.queue.push({ at: this.t + delay, fn, geld: euro });
  }

  /** Was laterGeld noch bucht (Euro; ein Abzug zählt negativ). */
  get geldOffen() {
    let sum = 0;
    for (const q of this.queue) if (q.geld) sum += q.geld;
    return sum;
  }

  /** Das Geld der Warteschlange jetzt buchen (end): jede Zahlung kommt dran, auch wenn eine davor wirft. */
  zahltAus() {
    for (let k = 0; k < 4 && this.queue.some((q) => q.geld); k++) {
      const due = this.queue.filter((q) => q.geld);
      this.queue = this.queue.filter((q) => !q.geld);
      for (const q of due) {
        try {
          q.fn();
        } catch (e) {
          reportError(e, 'Bild');
        }
      }
    }
  }

  chat(text, name = viewerName(), opts = {}) {
    if (!text) return; // (kein Satz des Vorrats passte gerade: chatLine)
    // (auch beim Plaudern, nicht nur aus dem Anlass in stream.js troedeln: Code-Audit 11 R69-A11, 23.12.2026: „Kein
    // Trödel-Adam heute 😎“ stand sechs Minuten nach „Trödel-Adam 🐌“ im Chat)
    if (/trödel/i.test(text) && !/^kein /i.test(text)) this.troedel.gerufen = true;
    // Mitglieder des 1. FC Brunnen-Fanclubs tragen ihr Abzeichen (parts/spezial.js)
    if (!opts.badge && !opts.bot) {
      const badge = this.fanclubBadge(name);
      if (badge) opts = { ...opts, badge };
    }
    this.gefallen(text);
    if (this.ui.chat) this.ui.chat({ name, text: fillTemplate(text), ...opts });
  }

  /** Diese Worte waren eben zu lesen oder zu hören (Chat, Sprachdurchsage, eine Szene): Der Chat bringt sie nicht bald noch einmal. */
  gefallen(text) {
    this.erzaehlt.merke(text, this.chatNr);
  }

  /**
   * Mini Adam winkt – nur aus einem Anlass der Regel (wave.js WAVE.why). o.look: Blickziel (zum Gehweg hin),
   * o.passage: die Ortsdurchfahrt (gehsteig). Ergebnis: Stärke des Grußes, 0 wenn er jetzt nicht winkt.
   */
  waveAt(why, o = null) {
    const k = this.waves.ask(why, this.t, o && o.passage);
    if (k > 0) this.onMood('wave', k, o);
    return k;
  }

  bot(key, text) {
    const b = BOTS[key];
    this.ui.chat({ name: b.name, text, bot: key, icon: b.icon });
    // haben die Bots viel zu melden, plaudert der Chat etwas weniger – so bleibt er lesbar
    this.chatT += 0.9;
  }

  /**
   * Eine Zeile aus dem Vorrat. Jeder Satz kommt einmal dran, bevor sich einer wiederholt, und danach einer von denen, die
   * am längsten nicht im Chat standen – zweimal derselbe Satz untereinander sähe nach einem Fehler aus. Kurze Rufe („F“)
   * dürfen sich häufen, die merkt sich der Chat nicht. Was in den letzten Streams schon dran war, wartet, solange der
   * Vorrat etwas anderes hat (save.chatspuren), ebenso ein Zitat, das eben mit anderen Worten drumherum fiel (erzaehlt.js).
   * (22.12.2026: Vorher merkte er sich nur die letzten 14 Sätze. Von rund 440 Randbemerkungen in einer Stunde waren nur
   * rund 300 verschieden, einzelne kamen bis zu sechsmal. 29.12.2026: Jeder Stream begann ohne Gedächtnis. Wer zwei zu
   * zwölf Minuten hintereinander spielte, las im zweiten jeden vierten Satz noch einmal, bei über 4000 im Vorrat.)
   */
  chatLine(pool, ruhe = 0) {
    // (nur Sätze, die gerade stimmen: FACTS. Danach zählt der Satz, wie er im Chat steht: Derselbe kann in zwei Vorräten
    // unter verschiedenen Stichwörtern stehen. Rüttel-Probe, 22.12.2026: „Falsche Bude? 😂“ kam als Randbemerkung und zwei
    // Sekunden später noch einmal zur Ankunft)
    const fits = pool.some((l) => l.charCodeAt(0) === 91) ? pool.filter((l) => this.fits(l)).map(untag) : pool;
    if (!fits.length) return '';
    const rnd = this.chatRnd;
    let line = fits[Math.floor(rnd() * fits.length)];
    if (line.length > 3) {
      const wann = this.chatWann;
      // ruhe: nur Sätze, seit denen der Chat so viele andere aus den Vorräten nahm (sonst keiner: ''). Erst hier, nach dem
      // Wurf: Einen kurzen Ruf merkt sich der Chat nicht, er wäre immer frisch. War der übrige Vorrat eben dran, blieb
      // nur er übrig, und wer trödelte, las bis zu 20-mal in einer Minute „zzz“ (22.12.2026, von Codex gefunden)
      const saetze = fits.filter((l) => l.length > 3 && !(ruhe && this.chatNr - wann.get(l) < ruhe));
      if (!saetze.length) return '';
      const heuteNeu = saetze.filter((l) => !wann.has(l));
      let dran = heuteNeu;
      if (dran.length) {
        const alt = this.chatFrueher;
        const neu = alt.size ? dran.filter((l) => !alt.has(spur(l))) : dran;
        dran = neu.length ? neu : aelteste([...dran], (l) => alt.get(spur(l)));
      } else {
        dran = aelteste(saetze, (l) => wann.get(l));
        // (keiner der letzten 14 Sätze, solange ein anderer passt)
        const frisch = dran.filter((l) => !this.eben(l));
        if (frisch.length) dran = frisch;
      }
      // Fiel sein Zitat eben erst, mit anderen Worten drumherum, kommt ohne neuen Wurf ein anderer Satz: einer, der heute noch
      // nicht dran war, sonst einer, der lange zurückliegt. Hat der Vorrat nichts anderes, bleibt es bei ihm (mit ruhe: keiner)
      const wurf = rnd();
      const lange = saetze.filter((l) => wann.has(l) && !this.eben(l));
      line = this.andererSatz(dran, wurf) || this.andererSatz(heuteNeu, wurf)
        || this.andererSatz(aelteste([...lange], (l) => wann.get(l)), wurf) || this.andererSatz(lange, wurf)
        || (ruhe ? '' : dran[Math.floor(wurf * dran.length)]);
      if (!line) return '';
      wann.set(line, ++this.chatNr);
      this.merkeZeile(spur(line));
    }
    // (auch die Stadt eines Grußes würfelt der Zufall des Chats: fillTemplate fände sonst eine Lücke und würfelte selbst)
    return line.replace(/\{city\}/g, () => CHAT_CITIES[Math.floor(rnd() * CHAT_CITIES.length)]);
  }

  /** Ab der Stelle wurf (0 bis 1) der nächste aus saetze, dessen Zitat nicht eben erst in anderen Worten fiel (erzaehlt.js); sonst ''. */
  andererSatz(saetze, wurf) {
    const ab = Math.floor(wurf * saetze.length);
    for (let k = 0; k < saetze.length; k++) {
      const l = saetze[(ab + k) % saetze.length];
      if (!this.erzaehlt.schon(l, this.chatNr, this.chatWann.get(l))) return l;
    }
    return '';
  }

  /** Eine Zeile steht im Chat: Ihr Merkmal m kommt ans Ende von save.chatspuren (wie Durchsagen.merke). */
  merkeZeile(m) {
    if (!this.save) return;
    const alt = this.save.chatspuren || '';
    // (in Schritten von SPUR suchen: Dieselben Zeichen können auch über einer Grenze stehen)
    let i = alt.indexOf(m);
    while (i % SPUR > 0) i = alt.indexOf(m, i + 1);
    this.save.chatspuren = ((i < 0 ? alt : alt.slice(0, i) + alt.slice(i + SPUR)) + m).slice(-GELESEN_MAX * SPUR);
  }

  /** Stand der Satz eben erst im Chat, unter den letzten CHAT_EBEN, die er aus einem Vorrat nahm? */
  eben(line) {
    return this.chatNr - (this.chatWann.get(untag(line)) ?? -Infinity) < CHAT_EBEN;
  }

  /** Gilt jedes Stichwort, mit dem der Satz beginnt? (FACTS; ohne Stichwort immer) */
  fits(line) {
    if (line.charCodeAt(0) !== 91) return true;
    for (const k of line.slice(1, line.indexOf(']')).split(' ')) if (!FACTS[k](this)) return false;
    return true;
  }

  /**
   * Die Straße unter dem Wagen (trip.js: ab Autobahn, land Landstraße, stadt Ortsdurchfahrt, zub Zubringer, conn
   * Verbindungsfahrbahn am Kreuz, ramp, auf, park, term); ohne Fahrt über die Karte: ab.
   */
  roadKind() {
    const tr = this.world.trip ? this.world.trip() : null;
    return tr && tr.section ? tr.section.kind : 'ab';
  }

  /**
   * Stimmt der Anlass noch, den das Sprachstudio nennen will (economy.js why)? „Gleich sind wir da“ nur kurz vor dem
   * Ziel, „der Vordermann“ nur, solange einer vor uns herzuckelt, „das Funkloch“ nur kurz nach einem.
   */
  causeTrue(k) {
    if (k === 'nah') return !!this.navi.target && this.navi.driveSecs() < 120;
    // was übers Tempo urteilt, stimmt nur, solange er wirklich so fährt: Die Stimmung erinnert sich an langsame Minuten
    // noch, wenn er längst wieder 200 fährt (der Eigentümer, 19.12.2026: „Bei meiner Testfahrt kamen oft Meldungen, dass
    // man zu langsam fährt, obwohl wir schon wieder mit 200km/h unterwegs waren.“) Und nur, wenn er schneller dürfte und
    // könnte: nicht im Ort mit 50, nicht in der Baustelle mit 80, nicht hinter einem Lkw (Code-Audit 11 R69-A2, 23.12.2026)
    if (k === 'langsam' || k === 'troedel') return Math.abs(this.player.kmh) < TEMPO_GRUND.langsam && !this.stuck && !this.haeltLimit();
    if (k === 'tempo') return Math.abs(this.player.kmh) >= TEMPO_GRUND.tempo;
    if (k === 'stau') return !!this.stuck;
    if (k === 'funkloch') return this.t - this.funklochT < 90;
    // (sauber: nicht gleich nach einem Kratzer, economy.js cheer, auch wenn der Satz noch wartet. Und mit einem Wagen, der
    // schon etwas abbekommen hat, erst nach drei sauberen Minuten, FACTS wiedersauber: Vorher nennt das Studio lieber
    // einen anderen Grund)
    if (k === 'sauber') return this.eco.causes.up.sauber > 0 && (FACTS.unfallfrei(this) || FACTS.wiedersauber(this));
    return true;
  }

  /**
   * In wie vielen Sekunden beginnt etwa eine Folge BrunnenTV (Infinity: keine in Sicht)? Die Sprachausgabe lässt einen
   * Satz, der bis dahin nicht fertig wäre, warten (speech.js FOLGE_HALTEN): Am Zielpunkt des Brunnenplatzes (halt) hält
   * der Wagen gleich, davor rechnet das Navi die Meter bis dorthin (eta) und dazu das Anhalten (FOLGE_ANHALTEN).
   */
  folgeIn() {
    if (!this.running || this.over || this.charging || this.automat) return Infinity;
    if (this.tv) return 0;
    if (this.halt || this.navi.stopping) return FOLGE_ANHALTEN;
    return this.navi.eta(Math.abs(this.player.speed)) + FOLGE_ANHALTEN;
  }

  /**
   * BontanaBack oder Scarbex eskaliert (Reise, economy.js BONTANA; wer dran ist: grosse.js): Sein Auftritt steht am
   * Rand, der Chat dreht durch, er selbst grüßt kurz, wer vorn lag, hält tapfer dagegen – und nach seinem letzten Gebot
   * steht die Summe am Rand. James meldet jedes Gebot wie immer.
   */
  bontanaChat(plan, bidder) {
    const nv = this.navi;
    const wer = this.grosse.bieter();
    const him = bidder === wer.name;
    if (plan.first) {
      this.ui.toast(`🔥 ${wer.name} steigt ein: ${fmtEuro(nv.bid)}!`, 'good', 'bontana');
      this.burst(wer.rein, 3, 2.5);
      this.later(1.1, () => this.chat(this.chatLine(wer.selbst), wer.name));
    } else if (him && plan.last) {
      this.ui.toast(`🔥 ${wer.name} ESKALIERT: ${fmtEuro(nv.bid)} für ${nv.target.name}!`, 'good', 'bontana');
      // sein Schlusswort, dann ist der Chat außer sich
      this.later(0.9, () => this.chat(this.chatLine(wer.schluss), wer.name));
      this.burst(wer.ende, 4, 3);
    } else if (him) this.burst(wer.rein, 2, 2);
    else if (chance(0.7)) this.later(0.6, () => this.chat(this.chatLine(wer.konter)));
  }

  /** Mehrere Chatzeilen kurz nacheinander. gilt: Bedingung, die jede Zeile noch einmal prüft, wenn sie dran ist. */
  burst(pool, n = 3, spread = 2.5, gilt = null) {
    const list = typeof pool === 'function' ? null : pool;
    for (let i = 0; i < n; i++) {
      this.later(rand(0.1, spread), () => (!gilt || gilt()) && this.chat(list ? this.chatLine(list) : pool()));
    }
  }

  /**
   * OMI spricht (mit Gong, Untertitel und Augen-Animation). navi: die Navi-Durchsage zu einem neuen Ziel (ziel.js
   * announceTarget) – eigener Gong, großer Untertitel, veraltet nie in der Warteschlange. priority: wichtig – vor den
   * anderen in der Warteschlange, und in einer Szene wartet es bis nach ihr (sayHeld); false: Geplauder, entfällt in
   * einer Szene. vorn: nur jetzt wichtig (eine Ausfahrt in 750 Metern, ein Blitzer) – vor den anderen, aber nie nach
   * einer Szene. stale: so viele Sekunden darf der Satz warten, sonst verfällt er (speech.js STALE). wortlaut: der
   * Satz, wie er lautet, wenn er dran ist, oder null: er entfällt; ersetzt: er berichtigt den Satz, für den das wahr ist,
   * und beendet ihn, falls der noch spricht (beides speech.js); gesagt(text, Untertitel, Dauer): er beginnt. onStart:
   * wenn sie den Satz wirklich spricht (auch erst nach einer Szene, sayHeld, oder noch einmal nach einer Folge, die ihn
   * abbrach); onDrop: wenn er nicht zu Ende gesprochen wird (verfallen, von einer Folge abgebrochen) – so erscheint,
   * was zum Satz gehört (das Angebot „Ladestopp einplanen“ am Rand), mit ihm und geht mit ihm. gleich: Er antwortet auf den
   * Satz, der gerade endet, und kommt vor allem, was schon wartet (speech.js).
   */
  say(text, mood = 'talk', { priority = true, scene = false, navi = false, vorn = false, gleich = false, stale, restzeit, wortlaut, ersetzt, gesagt, onStart, onDrop, nachSatz } = {}) {
    // eine Szene (Ladestopp, BrunnenTV) hat genau einen Satz OMIs, ihren eigenen (scene): Zufälliges Geplauder
    // (priority false) entfällt dort, Wichtiges wartet bis zum Ende der Szene (sayHeld)
    // (… solange der Stream läuft: Nach dem Ende – end, ihr Abschied – endet keine Szene mehr, der Ladestopp läuft in den
    // Abspann, und der Satz käme nie. Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R30-Antwort-q: Endet der
    // Stream in einem Ladestopp oder wird Mini Adam dort verhaftet, verabschiedet OMI sich wie am Kaugummiautomaten)
    const halten = () => !scene && this.running && (this.charging || this.tv || this.automat);
    if (halten()) {
      if (priority && !this.heldSay.some((h) => h[0] === text)) this.heldSay.push([text, mood, navi, { onStart, onDrop, wortlaut, ersetzt, gesagt }]);
      return;
    }
    // Gilt der Satz schon jetzt nicht mehr (wortlaut null – meist einer, der eine Szene abgewartet hat, sayHeld: die
    // Navi-Durchsage zu einem Ziel, das inzwischen überboten ist, die Akku-Warnung nach dem Laden), entfällt er hier,
    // vor Gong und Miene, wie er in speech.js pump entfiele (onDrop). Code-Audit 11 R30-D1, 19.12.2026: Seit
    // R29-Antwort-13 prüfte erst die Sprachausgabe nach dem Gong – nach einem Ladestopp kam der große Navi-Gong, und
    // kein Satz folgte (Keim 905: Gebot auf Augsburg, Ladestopp, das Glücksrad stellte auf Karlsruhe)
    if (wortlaut && !rufe(wortlaut, 'Sprache')) {
      rufe(onDrop, 'Sprache');
      return;
    }
    // Gong (Navi-Gong oder OMIs Glocke) und Miene kommen erst, wenn der Satz in der Sprachausgabe dran ist, direkt vor
    // ihm (speech.js gong): erst der Gong, GONG Sekunden später der Satz. (Entscheidung des Eigentümers 20.12.2026,
    // Code-Audit 11 R32-Antwort-s: Bis dahin klang der Gong hier beim Sagen, und der Satz stellte sich erst danach an –
    // wartete er hinter einem anderen und galt dann nicht mehr (wortlaut, ein Gebot im Rennen), blieb ein Gong ohne Satz.)
    const nomi = this.cockpit.nomi;
    const sec = this.running ? (navi ? GONG.navi : GONG.omi) : 0;
    let line = null;
    // onEnd läuft auch nach einem Abbruch. Nur auf die ganze, unverändert gültige Ansage reagieren.
    let ganz = true;
    const dur = this.speech.say(text, 'board', {
      onEnd: (fertig = true) => { if (ganz && fertig) nachSatz?.(); },
      priority: priority || vorn,
      episode: scene && !!this.tv,
      // (ihr Satz im Ladestopp gehört zur Szene: Er darf dort beginnen, anderes wartet – speech.js szene)
      ...(scene ? { scene: true } : {}),
      ...(navi ? { stale: Infinity } : stale !== undefined ? { stale } : {}),
      ...(gleich ? { gleich } : {}),
      ...(restzeit ? { restzeit } : {}),
      ...(wortlaut ? { wortlaut } : {}),
      ...(ersetzt ? { ersetzt } : {}),
      gong: {
        sec,
        ton: () => {
          if (navi) this.audio.naviGong();
          else this.audio.nomiChime();
          nomi.setMood(mood, 3.2);
          // OMI hat das Wort: Das Sprachstudio sagt nichts Neues mehr, bis sie fertig ist
          this.voiceUntil = Math.max(this.voiceUntil, this.t + sec + 1.2);
          this.studio.hush();
        },
        // (auf der Spielzeit, wie bisher: Die Pause hält den Gong an)
        warte: (s, fertig) => this.later(s, fertig),
        // (beginnt zwischen Gong und Satz eine Szene, gilt dasselbe wie oben: Wichtiges wartet bis nach ihr, Geplauder
        // entfällt. Bis 08.12.2026 sprach OMI dann in die Folge hinein, etwa „Regen erkannt“ zu „Willkommen bei
        // BrunnenTV“; gefunden von der Gegenprobe der CI-Prüfung)
        weiter: () => {
          if (!halten()) return true;
          if (priority && !this.heldSay.some((h) => h[0] === text)) this.heldSay.push([text, mood, navi, { onStart, onDrop, wortlaut, ersetzt, gesagt }]);
          return false;
        },
      },
      // ihr Satz in einer Folge BrunnenTV gehört zur Folge (episode: der Reihe nach, nie unterbrochen); ihr Untertitel
      // steht, sobald sie wirklich spricht, und geht mit, wenn der Satz entfällt
      onStart: (d, said = text) => {
        nomi.speak(d);
        this.voiceUntil = Math.max(this.voiceUntil, this.t + d + 0.8);
        line = navi ? this.ui.naviDurchsage(said, d + 1.5) : this.ui.nomi(said, d + 0.8);
        gesagt?.(said, line, d);
        onStart?.(d);
      },
      onDrop: () => {
        // (erst der Aufrufer – sein Angebot am Rand geht mit dem Satz, akku.js –, dann der Untertitel)
        ganz = false;
        onDrop?.();
        if (line) line.t = 0;
      },
    });
    // OMI hat das Wort: Das Sprachstudio sagt nichts Neues mehr, bis sie fertig ist (ein Satz, den es gerade spricht,
    // redet aus – OMI kommt gleich danach, speech.js say)
    if (dur > 0) {
      this.voiceUntil = Math.max(this.voiceUntil, this.t + 1.2);
      this.studio.hush();
    }
  }

  /**
   * OMI sagt einen Satz, der oft käme, höchstens alle ANSAGE.sperre Sekunden (studio.js ANSAGE: „so oft soll keine
   * Ansage wiederholt werden“). kern: woran sie ihn wiedererkennt, wenn Zahlen darin wechseln (die Vorlage). Gibt
   * zurück, ob sie ihn sagt; sonst sagt der Aufrufer es leiser (Gong, Rand).
   */
  sayFrisch(text, mood, opts, kern = text) {
    const t = this.omiGesagt.get(kern);
    if (t !== undefined && this.t - t < ANSAGE.sperre) return false;
    this.omiGesagt.set(kern, this.t);
    this.say(text, mood, opts);
    return true;
  }

  /**
   * OMIs Satz zu einem Rempler, zu einer zu schnellen Kurve oder zu einem Pflaster (damage.js): keiner, den sie in den
   * letzten ANSAGE.sperre Sekunden gesagt hat, sonst der, der am längsten her ist; mit schweigen dann lieber keiner (null).
   * (Code-Audit 11 R64-A9, 22.12.2026: Sie zog blind aus drei Sätzen. Nach dem dritten Rempler kam in jeder dritten
   * Fahrt derselbe wie nach dem zweiten, und wer jede Kurve zu schnell nahm, hörte alle 25 Sekunden einen von drei
   * Hinweisen. R75-A2, 24.12.2026: „Der Tesla sammelt Andenken, jetzt auch rechts“ sagte sie auch, wenn die rechte Seite
   * schon verschrammt war.)
   */
  schadenSatz(kind, zone, schweigen = false) {
    // (zone ist die Seite der Simulation, der Schaden sitzt an der Seite des Wagens: Player.wagenSeite. Pflaster und
    // Kratzer zählen mit: Auf eine Stelle, die schon ein Pflaster trägt, passt kein „jetzt auch“)
    const D = this.player.damage;
    const z = this.player.wagenSeite(zone);
    const stufe = (D.zones[z] || 0) + D.patches.filter((x) => x.zone === z).length + (D.scratches[z] > 0 ? 1 : 0);
    return damageLine(kind, zone, Math.random, { gesagt: this.omiGesagt, t: this.t, sperre: ANSAGE.sperre, schweigen }, stufe);
  }

  /**
   * Sagt der Sprachausgabe, ob gerade eine Szene außer BrunnenTV läuft (Ladestopp, Kaugummiautomat; die Folge hat
   * speech.episode): Dann beginnt dort nur ein Satz der Szene, was schon wartete, kommt danach oder verfällt (speech.js
   * szene; Code-Audit 11 R28-S1). In jedem Bild (update) und gleich beim Beginn und Ende einer Szene.
   */
  szeneTon() {
    this.speech.szene?.(!!(this.charging || this.automat));
  }

  /** Nach einer Szene: was OMI darin Wichtiges sagen wollte (say hielt es zurück), der Reihe nach. */
  sayHeld() {
    this.heldSay.forEach(([text, mood, navi, cb], i) => this.later(0.5 + 3.5 * i, () => this.say(text, mood, { navi, ...cb })));
    this.heldSay.length = 0;
  }

  /**
   * Gang gewechselt (Player.shift): ein kurzer Ton; R sagt OMI an (höchstens alle 20 s, sonst nur der Ton), und auf
   * der Autobahn freut sich der Chat (höchstens alle 30 s).
   */
  onGear(gear) {
    this.audio.gear(gear);
    if (gear !== 'R') return;
    if (this.t > (this.reverseSaid ?? -99) + 20) {
      this.reverseSaid = this.t;
      this.later(0.3, () => this.say(BOARD.reverse, 'talk', { priority: false, wortlaut: () => (this.player.gear === 'R' ? BOARD.reverse : null) }));
    }
    if (!this.offAutobahn && this.t > (this.reverseChat ?? -99) + 30) {
      this.reverseChat = this.t;
      this.burst(CHAT.rueckwaerts, 2, 3);
    }
  }

  /** Ist der Radarwarner aus dem Shop an Bord? Nur dann wird vor einem Blitzer gewarnt (siehe „Blitzer“ in update). */
  get hasRadar() {
    return !!this.up?.radar;
  }

  /** Warnt der Radarwarner gerade? Von seiner Ansage bis zum Blitzer – und nie, wenn die Fahrt vorbei ist. */
  get radarAlarm() {
    const b = this.blitzer;
    return this.running && ((!!b && b.announced && !b.checked) || !!this.cam.alarm);
  }

  /** Einnahme verbuchen. label: Zeile der Abrechnung (siehe INCOME) · silent: ohne Einblendung am Guthaben */
  earn(amount, label, { silent = false } = {}) {
    if (amount <= 0) return 0;
    this.money += amount;
    this.breakdown[label] = (this.breakdown[label] || 0) + amount;
    this.tally.income += amount;
    if (!silent) {
      this.popT = this.t;
      this.ui.money(amount, INCOME[label] || label);
    }
    return amount;
  }

  /**
   * Bußgeld oder Verwarngeld abbuchen, immer ganz (Besitzer, 25.11.2026: „Ich möchte, dass Schäden, Bußgelder etc das
   * Guthaben ins Minus ziehen kann.“): Die Stream-Kasse darf dafür ins Minus gehen, am Guthaben und in der Abrechnung
   * steht der ganze Betrag.
   */
  fine(amount, label) {
    if (!(amount > 0)) return;
    this.money -= amount;
    this.breakdown[label] = (this.breakdown[label] || 0) - amount;
    this.stats.fines += amount;
    this.ui.money(-amount, label);
    this.audio.bad();
  }

  /**
   * Jemand gibt Geld: Finanz-Bot James sagt es an, die Kasse klingelt.
   * what: wofür · label: Zeile der Abrechnung · line: eigener Satz für James statt „… hat … gespendet!“
   */
  donate(name, amount, what, { label = 'Spenden', line } = {}) {
    this.earn(amount, label);
    this.bot('james', line || `${name} hat ${fmtCent(amount)} ${what ? 'für »' + what + '« ' : ''}gespendet!`);
    this.audio.pling();
    this.stats.donations++;
    const vor = this.spende;
    this.spende = { name, betrag: amount, t: this.t, nachgezogen: amount === vor.betrag && name !== vor.name && this.t - vor.t < 60 };
    this.thank('donors', name, amount);
    // die Alter-Skala: Ab 100 € ruft der ganze Chat, darunter kommentiert er nur ab und zu (sonst wird es ein Sprechchor –
    // bei bester Laune kommen Mittelalter im Minutentakt)
    const alter = alterReaction(amount);
    if (alter && amount >= 100) {
      this.burst(alter, 3, 1.8);
      // … und einem fällt dazu ein Alter-Moment aus den Streams ein
      this.nebenbei(CHAT.alter100, 0.7, 2.8);
    } else if (alter && chance(amount >= 50 ? 0.35 : amount >= 20 ? 0.4 : 0.15)) this.later(0.6, () => this.chat(this.chatLine(alter)));
    // genau 4 €: Ab diesem Betrag gibt es im Stream eine Dankeseinblendung – das wissen die Stammgäste
    else if (amount === 4 && chance(0.5)) this.later(0.7, () => this.chat(this.chatLine(CHAT.einblendung)));
    // … und zu 13,37 € fällt dem Chat das Zahlenschloss in Konstanz ein
    else this.nebenbei(betragSpruch(amount), 0.4, 0.7);
    this.eco.donated(amount);
    this.onMood('donation', clamp(amount / 20, 0.25, 1));
    // eine richtig große Spende gibt das Sprachstudio gern weiter (studio.js donated)
    this.studio.donated(name, amount);
    // … und die Zuschauer danken in einer Sprachdurchsage mit (nicht für die Durchsage selbst)
    if (amount >= DS.big && what !== 'Sprachdurchsage') this.dsMoment('spende', name);
    return amount;
  }

  /**
   * Mit der Wahrscheinlichkeit anteil schreibt jemand nach at Sekunden etwas aus dem Vorrat, das eine Viertelstunde lang
   * keiner mehr schrieb. Der Würfel dafür ist ein eigener (nebenbeiRnd), Satz und Name kommen aus dem Zufall des Chats:
   * Der übrige Stream bleibt, wie er war.
   */
  nebenbei(pool, anteil, at) {
    const frisch = pool ? pool.filter((l) => this.t - (this.nebenbeiT.get(l) ?? -Infinity) >= NEBENBEI_RUHE) : [];
    if (!frisch.length || this.nebenbeiRnd() >= anteil) return;
    const satz = frisch[Math.floor(this.chatRnd() * frisch.length)];
    this.nebenbeiT.set(satz, this.t);
    this.later(at, () => this.chat(this.chatLine([satz]), viewerNameAt(Math.floor(this.chatRnd() * 9973))));
  }

  /**
   * Ein schöner Moment (haarscharf überholt, Brunnen gegrüßt, brav am Blitzer vorbei …): Das hebt die Stimmung,
   * und manchmal lässt ein begeisterter Zuschauer dafür eine Kleinigkeit springen. Einen festen Lohn gibt es nie.
   */
  thrill(kind, what) {
    const v = this.eco.thrill(kind);
    if (v) this.laterGeld(rand(0.9, 2), v, () => this.donate(viewerName(), v, what));
  }

  // ------------------------------------------------------------------------
  /**
   * @param {number} dt
   * @param {{steer:number, throttle:number, brake:number, horn:boolean, wiper:boolean, megafon:boolean}} ctl
   */
  update(dt, ctl, camera) {
    if (!this.running) return;
    this.t += dt;
    // (ob ein Ladestopp oder der Kaugummiautomat läuft, weiß die Sprachausgabe in jedem Bild: szeneTon)
    this.szeneTon();
    // (die Sprachausgabe fragt, ob gleich eine Folge beginnt: folgeIn)
    if (this.speech && this.speech.folgeIn !== this.folgeInFn) this.speech.folgeIn = this.folgeInFn;
    const p = this.player;
    const st = this.stats;
    const W = this.weather;

    // geplante Kleinigkeiten
    if (this.queue.length) {
      const now = this.t;
      // erst nachsehen, ob etwas fällig ist: Die Liste ist fast nie leer, neue Listen braucht es nur dann
      let any = false;
      for (const q of this.queue) if (q.at <= now) any = true;
      if (any) {
        const due = this.queue.filter((q) => q.at <= now);
        // jede kommt dran, auch wenn eine davor wirft – sie geht aus der Liste, bevor sie läuft (Audit 9, Befund LF1,
        // 16.12.2026: Die übrigen dieses Bilds gingen verloren). Den ersten Fehler wirft es danach weiter wie bisher
        // (Fehlerkasten „Bild“, in den Prüfständen laut), jeden weiteren meldet es selbst.
        // Die übrigen fälligen bleiben bis dahin in der Liste: Endet der Stream in einer davon (endNach), bucht end() das
        // Geld der übrigen (zahltAus), und hier läuft es nicht noch einmal. (Code-Audit 11 R27-D1, 19.12.2026: Sie
        // standen schon außerhalb der Liste – eine gewonnene Wette, fällig im selben Bild wie das Ende, kam erst nach
        // dem Abspann in die Kasse, und der buchte sie nie.)
        let first = null;
        for (const q of due) {
          const i = this.queue.indexOf(q);
          if (i < 0) continue;
          this.queue.splice(i, 1);
          try {
            q.fn();
          } catch (e) {
            if (first) reportError(e, 'Bild');
            else first = { e };
          }
          // endNach hat die Fahrt abgerechnet und über zahltAus auch das übrige Geld gebucht. Kein
          // weiterer Auftrag und kein Schritt am Steuer mehr hinter dem Abspann (abspannzahlen-test).
          if (this.over) {
            p.events.length = 0; // sonst liest main.js die Rempler an der Leitplanke vom Bild davor noch einmal
            break;
          }
        }
        if (first) throw first.e;
        if (this.over) return;
      }
    }

    // --- Fahren ------------------------------------------------------------
    // die Baustelle (baustelle.js): Ihre Baken sind die Grenzen des Wagens in diesem Bild
    this.bau.update();
    const sBefore = p.s;
    // Krümmung und Steigung unter dem Wagen (Kurven-Paket, sonst 0); den Rückwärtsgang gibt es nur auf die eigenen
    // Eingaben des Spielers (ctl.reverse aus main.js) und nie in der Folge – am Brunnen darf er zurücksetzen, wenn er
    // zu weit gerollt ist (ZIEL_FENSTER)
    // Am Markt bewegt der Fahrplan den Wagen auch außerhalb der Fahrspur. Die normale Physik
    // würde ihn dabei am Bordstein abweisen und schon erfolgte Eingaben erneut auswerten.
    if (this.markt.run) p.events.length = 0;
    else p.update(dt, ctl, { wet: W.level, kappa: ctl.kappa || 0, grade: ctl.grade || 0, reverse: ctl.reverse === true && !this.tv });
    const ds = p.s - sBefore;
    for (const e of p.events) {
      if (e.type === 'rail') {
        this.oha.unfall();
        this.audio.scrape();
        // in der Baustelle war es eine Bake (baustelle.js rail): Die zählt der Chat selbst
        const bake = this.bau.rail(e);
        this.fx.shake(e.hard ? 0.5 : 0.2);
        // wer an der Leitplanke entlangschrammt, verstimmt den Chat nicht mit jedem Funken neu
        if (this.t - this.scrapeT > 1.5) {
          this.scrapeT = this.t;
          this.eco.cheer(e.hard ? 'scrapeHard' : 'scrape');
        }
        if (e.hard && !bake && chance(0.4)) this.chat(this.chatLine(CHAT.leitplanke));
      } else if (e.type === 'understeer' && this.t > (this.understeerSaid ?? -99) + 25) {
        // zu schnell für die Kurve: OMI sagt es freundlich (höchstens alle 25 s)
        this.understeerSaid = this.t;
        const satz = this.schadenSatz('understeer', null, true);
        if (satz) this.say(satz, 'worried', { priority: false, stale: KURVE_STALE });
      } else if (e.type === 'gear') this.onGear(e.gear);
      else if (e.type === 'reverseEnd') this.say(BOARD.reverseEnd, 'think', { priority: false, wortlaut: () => (p.gear === 'R' ? BOARD.reverseEnd : null) });
    }
    // Uhr und Strecken zählen Reisezeit und Reisemeter (travelStep): rückwärts und auf schon gefahrener Straße nichts
    const go = this.travelStep(dt);
    this.route.add(this.world.trip().section, go.m);
    const dm = go.m;
    st.distance = this.odometer;
    if (!this.rekordSaid && st.distance > this.save.best.reise) {
      this.rekordSaid = true;
      this.studio.remember(rekordMemory(this.save.best.reise));
    }
    st.maxSpeedKmh = Math.max(st.maxSpeedKmh, p.kmh);
    // neue Höchstgeschwindigkeit dieser Fahrt: Der Chat schaut auf den Tacho
    const mark = this.eco.speedMark(p.kmh);
    if (mark) {
      this.chat(fillTemplate(pick(CHAT.speedMark), { kmh: mark }));
      this.thrill('topSpeed', `${mark} km/h`);
      if (mark >= MANOEUVRE.praiseKmh) this.studio.praise('tempo', { kmh: mark });
    }
    st.cleanDistance += dm;
    if (W.level > 0.3) st.rainDistance += dm;
    // die Uhr ist die Reisezeit
    this.clock += go.secs / 60;
    this.megafonCd = Math.max(0, this.megafonCd - dt);
    // die Running Gags (gags.js) mit eigenem Zufall: Bezahlschranke, Verein, Paketsuche, Mitleidskauf …
    this.gags.update(dt);
    // die Memes aus Wiki, Medien und Podcast (memes.js): Chatzeilen, Glücksrad, Lach-Schwall …
    this.memes.update(dt);
    // Spontan-Wetten: ein Angebot am Rand, die laufende Wette in der Jobliste
    this.wetten.update(dt);
    this.lava.update();
    this.linksfahrt.update();
    // Kaugummiautomaten: der Hinweis am Rand, die laufende Runde
    const amAutomaten = this.kaugummi.hint;
    this.kaugummi.update();
    if (!amAutomaten && this.kaugummi.hint) this.ui.dropKey('ladestopp');
    // Mitleidskauf: Was der Spieler im Menü tippt, gilt noch für das Bild, das er dabei sieht, also bevor in diesem Schritt die
    // Abstimmung endet und zählt, was er bis dahin genommen hat (Codex am 26.12.2026: sonst zählte sein letzter Tipp nicht mehr)
    this.markt.waehle(ctl.kaufwahl);
    // Weihnachtsmarkt: der Hinweis auf die Parklücke, der laufende Einkauf
    this.markt.update(dt);
    // Verkehrsmuster (muster.js): Wohnmobil-Kolonne, Drängler, Schwertransport
    this.muster.update();

    // --- Eingaben ------------------------------------------------------------
    if (ctl.device) this.device = ctl.device;
    if (ctl.horn) this.honk();
    if (ctl.wiper) this.manualWiper();
    if (ctl.megafon) this.useMegafon();
    ausfuehren(this, ctl);
    // Laden ohne Plan: neben einer Ladesäule oder Bucht bietet es der Rand oben an (Aktionstaste, Knopf „Jetzt laden“)
    this.akku.offerHint();

    // --- Verkehr ---------------------------------------------------------------
    const tev = this.traffic.update(dt, this.t, p, {
      difficulty: clamp(p.s / 16000, 0, 1), leftOpen: this.left.open, rain: W.level, dim: W.sky || 0,
      rainTarget: W.front > 0 ? W.next : W.target,
    });
    for (const e of tev) {
      if (e.type === 'crash') this.onCrash(e);
      else if (e.type === 'nearMiss') this.onNearMiss(e);
      else if (e.type === 'passSchwer') this.muster.passed();
      else if (e.type === 'passPolice') {
        this.chat(this.chatLine(CHAT.polizeiVorbei));
      }
    }
    if (this.over) return;

    // Polizei (Martinshorn-Lautstärke)
    this.sirenLevel = 0;
    const pol = this.policeCar;
    if (pol) {
      if (!this.traffic.cars.includes(pol) || pol.weg) {
        this.policeCar = null;
        // Der Einsatz endet auch an der Ausfahrt (Traffic.hinaus). Hat die
        // bezahlte Streife nie aufgeholt, steht die Runde noch aus (#541).
        if (pol.ehrenrunde && !pol.gehoert) {
          this.ehrenrunde = true;
          this.sammelNachholen(() => this.rufeEhrenrunde(true));
        }
      } else {
        this.sirenLevel = sirenAt(pol.s - p.s);
        if (pol.ehrenrunde && this.sirenLevel > 0) pol.gehoert = true;
      }
    }

    this.updateLeftLane(dt);
    this.updateWeather(dt, ds);
    // der Ladestopp und danach der Zuckerschub des Bananensafts
    this.akku.tick();
    if (this.tv) this.tickBrunnenTV();
    // ein offener Wunsch aus dem Wunschbrunnen (rubriken.js) – und, ganz unabhängig davon, der Halt am Ziel (Audit 8,
    // Befund S4, 16.12.2026: Mit „else“ lief tickHalt nicht, solange ein Wunsch offen war, bis zu zwei Minuten; rollte der
    // Wagen am Brunnen des Ziels vorbei, blieben Halt und Auktion so lange stehen: keine Gebote, kein Laden mit L)
    if (this.wunschOffen) this.wunschTick();
    if (this.navi.stopping) this.tickHalt();
    // anhalten am Navi-Ziel muss der Spieler selbst: der Rand sagt, wo (ziel.js zielHinweis)
    this.zielHinweis(dt);
    this.updateNavi(dt);
    this.exitCall();
    this.studio.countdown(dt);
    this.updateEvents(dt, camera);
    this.updatePickups(dt, camera);
    this.updateViewers(dt);
    this.updateChat(dt, ctl.kappa || 0);
    this.studio.update();
    this.updateJobs();

    // Standstreifen
    if (p.shoulderTime > 1.2 && !this.shoulderWarned) {
      this.shoulderWarned = true;
      // (nur, solange der Wagen noch auf dem Standstreifen ist: wortlaut, R29-Antwort-13)
      this.say(BOARD.shoulder, 'worried', { wortlaut: () => (p.shoulderTime > 0 ? BOARD.shoulder : null) });
      this.burst(CHAT.shoulder, 2, 1.5);
    }
    if (p.shoulderTime > 4.5) {
      p.shoulderTime = 0;
      this.fine(BUSSGELD.verwarn, 'Verwarngeld');
      this.eco.cheer('fine');
      this.ui.toast(`🚓 Standstreifen: ${BUSSGELD.verwarn}\u00a0€ Verwarngeld`, 'bad');
      this.callPolice('STANDSTREIFEN? NEIN!');
    }
    if (p.shoulderTime <= 0) this.shoulderWarned = false;

    // Erst nach den Geboten und Ereignissen: Wird der Ort selbst zum Ziel, entfällt die Folge
    // unterwegs noch im selben Bild (Teplice, #541). Ein Tastendruck oben galt dem Bild davor.
    // BrunnenTV unterwegs: steht der Wagen neben einem Brunnen auf dem Weg, sagt es der Rand oben (Aktionstaste; auf dem
    // Handy steht dazu der Knopf „BrunnenTV hier“ bei den kleinen Knöpfen, main.js)
    // (ein Hinweis steht nur kurz da: wer länger steht, bekommt ihn alle WAY.remind Sekunden wieder)
    const offer = !!this.wayOffer();
    if (offer && (!this.wayHint || this.t - this.wayNoteT >= WAY.remind)) {
      this.wayNoteT = this.t;
      this.ui.dropKey('ladestopp');
      this.ui.toast('⛲ BrunnenTV hier: ' + (this.touchUI ? 'Knopf unten' : hinweisTaste('brunnen', this.device)), 'info', 'brunnenHier', null, FRIST.jetzt);
    } else if (!offer && this.wayHint) this.ui.dropKey('brunnenHier');
    this.wayHint = offer;

    // Akku: OMI nennt den nächsten Ladepark, der Mittelbildschirm zeigt die Akku-Karte (akku.js watch);
    // leer hält der Tempomat nichts mehr (Player.longStep): Der Wagen rollt aus, im Stand ist die Fahrt zu Ende – außer
    // neben einem Ladeplatz (Akku.chargeOffer): Dort lädt er noch, an der geplanten Säule und im Park von selbst, sonst
    // mit L. (Audit 9, Befund SG1, 16.12.2026: Laden beginnt erst im Stand, das Ende kam schon unter 1,5 m/s – wer mit
    // dem letzten Prozent an die Säule rollte, war mitten in ihrer Zone raus. Besitzer: Ein Stream endet am Navi-Ziel
    // ohne neues Gebot oder mit leerem Akku; wer leer noch an eine Ladung kommt, wird nicht beendet, wer nicht, schon.)
    this.akku.watch();
    // Erst am Stillstand entscheiden. Nach dem letzten Wegstück kommt trip.update
    // erst hinter diesem Aufruf und der Wagen kann gerade in die Zone rollen.
    if (p.empty && p.speed === 0 && ds === 0 && !this.akku.chargeOffer()) this.end('akku');
    this.oha.ruf();
    this.freund.update();
  }

  // --- Tasten ---------------------------------------------------------------------------
  /**
   * Mini Adam hat das Autoradio umgeschaltet (main.js, src/radio.js; id: Sender oder null für aus): Der Chat hört mit,
   * aber nicht bei jedem schnellen Weiterschalten (RADIO_CHAT).
   */
  onRadio(id, done = null, { ansage: ansagen = true, tuned } = {}) {
    // Die Lieder (Bananensaft Boost, Push Don’t Blush) sagt das Sprachstudio an, beim Einschalten und wenn das Lied zu Ende ist (nicht beim schnellen
    // Weiterschalten: läuft nach der kurzen Pause schon etwas anderes, entfällt die Ansage). done: Die Ansage beim
    // Einschalten ist vorbei oder entfällt – erst dann beginnt das Lied (main.js radio.release)
    // tuned: radio.tuned dieses Umschaltens (main.js). Jede Ansage gehört zu genau einem Umschalten des Radios, nicht zum
    // zuletzt genannten Namen (radioId): Die Abschlussansage und die Ansage des nächsten Liedes gehören zum selben Ende
    // (sonst fiel die Abschlussansage weg, wenn das Lied in der Pause endete – das nächste nahm ihr radioId), und ein
    // Aufruf aus einem älteren Umschalten – done einer Ansage, die das Umschalten gerade zurückzieht – schaltet nichts
    // mehr (sonst sagte das Studio nach „Radio aus“ während der Abschlussansage Push Don’t Blush an, und radioId stand
    // wieder darauf). (Audit 10, Befunde S1 und S4, 18.12.2026)
    if (tuned != null && tuned < this.radioTuned) return void done?.();
    const n = (this.radioTuned = tuned ?? this.radioTuned + 1);
    this.radioId = id;
    // die Ansage des Liedes, von dem gerade weggeschaltet wurde, gilt nicht mehr: Sie endet (sonst kam nach der Ansage
    // zu Push Don’t Blush das Lied, auf das inzwischen umgeschaltet war, und dessen eigene Ansage verfiel dahinter)
    if (this.radioIntro) {
      const alt = this.radioIntro;
      this.radioIntro = null;
      this.speech.withdraw(alt);
    }
    // (ansagen false: in der Pause umgeschaltet, das Lied läuft schon – keine Ansage hinterher über das Lied)
    const ansage = ansagen ? RADIO_ANSAGE[id] : null;
    if (ansage) {
      // done kommt genau einmal, auch wenn stopAll die Ansage später noch abmeldet.
      // Beim Streamwechsel entfällt auch die nächste Ansage. Ihre Verzögerung
      // in game.later würde sonst mit dem alten Stream verloren gehen (#541).
      const fertig = (streamVorbei = false) => {
        if (this.radioDone === fertig) this.radioDone = null;
        const d = done;
        done = null;
        d?.(streamVorbei);
      };
      if (done) this.radioDone = fertig;
      this.later(0.6, () => {
        if (this.radioTuned !== n) return void fertig();
        const text = pick(ansage);
        if (!this.studio.radio(text, fertig)) fertig();
        else this.radioIntro = text;
        // (hört man die Ansage nicht, steht sie als Untertitel da, und das Lied beginnt gleich, statt bis zu 30 s stumm zu
        // warten. 30.12.2026)
        if (this.speech.hoerbar === false && !id.endsWith('Ende')) fertig();
      });
    } else done?.();
    // Der Chat antwortet auf den Sender, der dann läuft, und erst, wenn er zu hören ist. (30.12.2026: Er antwortete auf
    // den ersten Tastendruck. Wer weiterschaltete, las unter Bananensaft Boost „Ahh, JAM FM …“, und ohne Netz stand
    // „Endlich Musik zum Fahren“ neben „JAM FM: kein Empfang“.)
    const lines = RADIO_LINES[id || 'aus'];
    const spielt = () => !id || id.endsWith('Ende') || !this.radioSpielt || this.radioSpielt();
    const bis = this.t + RADIO_CHAT.warten;
    const antwort = () => {
      if (this.radioTuned !== n || this.t > bis) return;
      if (!spielt()) return void this.later(0.5, antwort);
      if (this.t - (this.radioT ?? -99) < RADIO_CHAT.pause) return;
      // (auch die Zeilen selbst kommen erst nach und nach: Wer dazwischen weiterschaltete, las noch zweimal den alten Sender)
      const gilt = () => {
        if (this.radioTuned !== n || !spielt()) return false;
        this.radioT = this.t;
        return true;
      };
      this.burst(lines, id ? 2 : 1, 2, gilt);
    };
    if (lines) this.later(RADIO_CHAT.nach, antwort);
  }

  /**
   * Ein Lied im Autoradio ist zu Ende (main.js radio.onChange, im Stream): erst die Abschlussansage, dann die Ansage des
   * nächsten Liedes (next, Sender-id oder null), dann beginnt es (release, wenn es auf seine Ansage wartet – sonst läuft es
   * schon: in der Pause geendet). tuned: radio.tuned nach dem Ende – beides gehört zu diesem einen Umschalten (onRadio).
   */
  onRadioEnde(song, next, { tuned, release = null } = {}) {
    if (next && release) this.onRadio(song + 'Ende', (vorbei) => vorbei ? release() : this.onRadio(next, release, { tuned }), { tuned });
    else {
      this.onRadio(song + 'Ende', null, { tuned });
      if (next) this.onRadio(next, null, { ansage: false, tuned });
    }
  }

  /** Die Ansage beim Einschalten entfällt (Streamende, Neustart): Das wartende Lied beginnt (onRadio done). */
  radioFrei() {
    this.radioDone?.(true);
  }

  /**
   * Die Fernsteuerung aus dem Chat löst den Ton aus. Nur Mini Adams eigene Hupe zählt als Eingabe. Dem Hausmeister von La
   * Famila ist es gleich, wer da hupt.
   */
  honk(byChat = false) {
    this.audio.horn();
    if (byChat) {
      if (this.gags.fernHupe()) return;
    } else {
      this.lastHorn = this.t;
      // Wetten am Automaten und am Straßenrand, Gruß an den reisenden Brunnen oder den Übertragungswagen, ein Schild mit
      // Deppenapostroph gefunden.
      if (this.kaugummi.horn()) return;
      if (this.wetten.horn()) return;
      if (this.muster.horn()) return;
      if (this.memes.honk()) return;
      if (this.gags.honk()) return;
    }
    this.onMood('startled', 0.45);
    // (die gekaufte Hupe schreibt selbst „Bimmel hurra! 📯“, ereignisse.js AKTIONEN hupe – dann nicht noch einer
    // dasselbe eine halbe Sekunde davor. Code-Audit 11 R55-Z3, 20.12.2026, Simulator Keim 9)
    if (chance(0.12)) this.chat(this.chatLine(byChat ? CHAT.hupe : [...CHAT.hupe, ...CHAT.hupeSelbst]));
  }

  /** Taste H: Das Megafon gehört zur Ausstattung (kein Shop-Artikel mehr), es lädt nur nach jeder Durchsage nach. */
  useMegafon() {
    if (this.megafonCd > 0) {
      this.ui.toast(`📢 Megafon lädt noch (${Math.ceil(this.megafonCd)} s)`, 'info', 'megafon', null, FRIST.antwort);
      return;
    }
    this.megafonCd = 15;
    this.audio.megafon();
    const n = this.traffic.megafon(this.player);
    // (gehört zum Moment: vor allen ohne Vorrang, und kommt es nicht binnen MEGAFON_STALE Sekunden dran, entfällt es –
    // dann sind die Autos ohnehin schon zur Seite gefahren)
    this.speech.say('Achtung, Achtung! Bitte machen Sie die Spur frei!', 'adam', { priority: true, stale: MEGAFON_STALE });
    this.voiceUntil = Math.max(this.voiceUntil, this.t + 4);
    this.eco.cheer('megafon');
    this.onMood('megafon', 2.6);
    this.ui.toast(n ? `📢 ${n} Fahrzeug${n > 1 ? 'e machen' : ' macht'} Platz` : '📢 Durchsage!', 'info', 'megafon', null, FRIST.antwort);
    this.chat(this.chatLine(CHAT.megafon));
  }

  // --- Unfälle -------------------------------------------------------------------------------
  onCrash(e) {
    const p = this.player;
    if (!p.collide(e)) return;
    this.gags.fail('rempler');
    this.oha.unfall();
    this.stats.crashes++;
    this.tally.hits++;
    // (solange die Jobs laufen: eine schriftliche Missbilligung am Rand, fivejobs.js)
    this.fiveMissbilligung();
    // frontal in den Gegenverkehr: teurer, je schneller beide aufeinander zu fuhren (Rechnung bei der Ankunft)
    const front = !!(e.car.oncoming && e.headOn);
    if (front) {
      this.tally.front++;
      this.tally.extra += frontalCost(e.closing * 3.6) - REPARATUR.bump;
    }
    this.stats.cleanDistance = 0;
    this.eco.cheer('crash', front ? 1.5 : 1);
    // Ton und Kopfruck nehmen die Seite am Wagen, OMIs Satz unten die der Simulation (seiten() tauscht sie fürs Bild):
    // Player.wagenSeite (Audit 9, Befund FP2)
    this.audio.crash(e.wagen, e.power);
    this.fx.shake(1, e.wagen);
    // frontal erschrickt Mini Adam (der verlegene Gruß danach folgt der Regel in wave.js wie nach jedem Rempler)
    this.onMood(front ? 'startled' : 'ouch', 1);
    this.cockpit.nomi.setMood('dizzy', 3);
    const left = p.maxHits - p.hits;
    this.ui.damage();
    // OMI tröstet (nie über Verletzungen): erster Rempler, weitere, der letzte Punkt; frontal mit eigenen Sätzen (den
    // letzten Punkt sagt dann der Rand)
    // die Polizei Gifhorn gerammt: Festnahme, der Stream endet sofort (arrest) – auch mit Karosserie-Punkten übrig.
    // Nur wenn Mini Adam sie gerammt hat: Fährt sie ihm ins Heck (Player.collide, e.angefahren), ist es ein Rempler
    // wie jeder. (Audit 10, V1: Im Rechtsfahrgebot überholt sie ihn rechts; wer der Aufforderung folgte und nach rechts
    // zog, wurde verhaftet, obwohl sie ihm hinten drauffuhr.)
    if (e.car.behavior === 'polizei' && this.verhaftbar && !e.angefahren) {
      this.arrest(e.car);
      return;
    }
    const kind = front ? 'frontal' : left === 1 ? 'last' : p.hits === 1 ? 'first' : 'more';
    if (left > 0) this.later(0.6, () => this.say(this.schadenSatz(kind, e.zone), left === 1 || front ? 'worried' : 'talk', { priority: false }));
    this.burst(front ? CHAT.frontal : CHAT.crash, 3, 2);
    this.dsMoment('rempler');
    if (left <= 0) {
      // (den verlegenen Gruß nach dem letzten Rempler gibt es im Abspann: main.js)
      this.end('werkstatt');
      return;
    }
    // nach dem Schreck ein kleiner, verlegener Gruß in die Kamera (wave.js)
    this.later(WAVE.afterCrash, () => this.waveAt('unfall'));
    const what = front ? '🧸 Frontal-Rempler!' : '🧸 Rempler!';
    this.ui.toast(left === 1 ? `${what} Nur noch ein Karosserie-Punkt!` : `${what} Noch ${left} Karosserie-Punkte`, 'bad');
  }

  /**
   * Mini Adam hat die Polizei Gifhorn gerammt (der Eigentümer, 17.12.2026: „Wenn man ein Polizeiauto rammt, sollte man
   * von der Polizei Gifhorn verhaftet werden. Der Stream endet dann sofort.“). Der Streifenwagen hält mit Blaulicht an
   * (traffic.js halt), der Chat schreibt noch, dann endet der Stream ('verhaftet'); den Rempler bezahlt die Abrechnung
   * wie jeden. Im Abspann folgt das Gespräch mit der Stadtpolizei (data.js STADTPOLIZEI).
   */
  arrest(car) {
    car.halt = true;
    // (nach end() läuft keine Uhr der Fahrt mehr: der Chat schreibt gleich, nicht über later)
    for (const line of shuffle(CHAT.verhaftet).slice(0, 3)) this.chat(line);
    // der Schaden am Streifenwagen ist ein Rempler wie jeder (end bucht ihn unter „Schäden“), dazu die saftige Strafe
    this.fine(BUSSGELD.polizei, 'Strafe Polizei Gifhorn');
    this.end('verhaftet');
  }

  /** Haarscharf überholt (MANOEUVRE): Impuls, Ton, Chat und Lob – und nach mehreren kurz hintereinander die Serie. */
  onNearMiss(e) {
    const M = MANOEUVRE;
    this.stats.nearMisses++;
    const list = (this.manoeuvres = this.manoeuvres.filter((t) => this.t - t < M.window));
    list.push(this.t);
    const n = list.length;
    this.thrill('nearMiss', 'dieses Manöver');
    this.onMood('startled', 0.75);
    this.oha.merke('knapp');
    this.onFeel(Math.min(1, M.rumble[0] + 0.12 * (n - 1)), M.rumble[1]);
    this.audio.clip(n);
    if (n >= M.serie && n % M.serie === 0) {
      // eine Serie: einmal je volle serie Manöver (3, 6, 9 …), danach zählt sie weiter
      this.thrill('nearMissSerie', `${n} Manöver am Stück`);
      this.ui.toast(`🔥 ${n}× haarscharf in Folge!`, 'good', 'serie');
      if (n === M.serie) this.chat('HATTRICK 🎩🎩🎩');
      this.burst(CHAT.nearMissSerie, n === M.serie ? 3 : 4, 2.2);
      this.studio.praise('serie', { n: ZAHLWORT[n] || String(n) });
      this.onMood('proud', 0.8);
      return;
    }
    this.chat(this.chatLine(CHAT.nearMiss));
    if (chance(M.second)) this.later(rand(0.5, 1.3), () => this.chat(this.chatLine(CHAT.nearMiss)));
    this.studio.praise('knapp');
  }

  // --- Ende ------------------------------------------------------------------------------------
  /**
   * Der Stream endet von selbst ('stream': niemand bietet mehr, 'abbruch': der Streamabbruch) mit einem Abschiedssatz
   * text (die Durchsage, OMI): nach sek Sekunden – spricht der Satz da noch oder wartet er in der Sprachausgabe, erst
   * ENDE_NACH.pause Sekunden nach seinem Ende (speech.pending), höchstens ENDE_NACH.max Sekunden länger. end() bricht
   * mit speech.stopAll() ab, was dann noch spricht (Audit 8, Befund SZ2, 16.12.2026: Der Abspann kam nach der
   * geschätzten Dauer. Sprach gerade jemand, stellte sich der Satz hinten an und wurde mitten im Satz abgeschnitten;
   * echte Stimmen sind zudem langsamer als geschätzt). Spricht der Satz gar nicht (ohne Sprachausgabe, in einer Szene
   * zurückgehalten, verworfen), bleibt es bei sek.
   */
  endNach(reason, text, sek) {
    const A = this.auction;
    const bis = this.t + sek + ENDE_NACH.max;
    const sieh = (sprach) => {
      // (nur in diesem Stream: Game.start legt eine neue Auktion an)
      if (!this.running || this.auction !== A) return;
      if (this.t < bis && this.speech.pending?.(text)) this.later(ENDE_NACH.poll, () => sieh(true));
      else if (sprach && this.t < bis) this.later(ENDE_NACH.pause, () => sieh(false));
      else this.end(reason);
    };
    this.later(sek, () => sieh(false));
  }

  end(reason) {
    if (this.over) return;
    this.running = false;
    // Five Jobs: Mit dem Stream endet die Frist – was offen ist, ist gescheitert
    this.fiveEnde();
    const p = this.player;
    // was noch offen ist, geht nicht verloren: die Rechnung, die gerade unterwegs war, und die Schäden der laufenden
    // Runde (auch der letzte Rempler vor der Werkstatt) stehen mit in der Abrechnung
    const B = this.billDue;
    if (B) this.chargeDamage(B.hits, B.marks, B.extra, B.front);
    this.billDue = null;
    const T = this.tally;
    this.chargeDamage(T.hits, scratchMarks(p.damage) - T.marks, T.extra, T.front);
    T.hits = T.front = T.extra = 0;
    T.marks = scratchMarks(p.damage);
    // mitten im Laden beendet: der Strom, der bis dahin geflossen ist
    this.akku.cutShort();
    // mitten am Kaugummiautomaten: Bezahlt ist, was gezogen ist
    this.kaugummi.cutShort();
    this.markt.cutShort();
    // Geld, das schon feststeht und nur auf seine Zeile wartet (laterGeld), kommt noch in die Kasse
    this.zahltAus();
    const km = p.s / 1000; // der Beruf des Tages richtet sich nach den Metern der Straße (keine Zahl auf dem Schirm)
    this.over = {
      reason,
      distance: this.odometer,
      // die Route des Streams (genommene Abschnitte, Folgen, Ladestopps; die Summe ist der Kilometerzähler)
      route: this.route.finish(this.odometer),
      air: this.airtime,
      // die Einschaltquote des Streams (Kurve im Abspann)
      quote: { dt: this.quote.dt, v: [...this.quote.v, Math.round(Math.max(this.quote.max, this.viewers))], a: [...this.quote.a, Math.round(this.airtime)], tv: this.quote.tv.slice(), t: this.airtime },
      // (mit Vorzeichen: Die Schäden können mehr kosten, als der Stream eingebracht hat)
      money: Math.round(this.money * 100) / 100,
      breakdown: { ...this.breakdown },
      damage: { ...this.damageBill },
      laden: { ...this.ladeBill },
      jobs: this.jobs.map((j) => ({ text: j.text, done: j.done, failed: !!j.failed, pledge: j.pledge, pledger: j.pledger })),
      fiveJobs: { wette: this.five.offen, alle: this.jobs.every((j) => j.done), ja: Math.round(this.five.ja), missbilligungen: this.five.missN },
      fans: this.supporters(),
      stats: { ...this.stats },
      peakViewers: Math.round(this.peakViewers),
      // was die Running Gags zur Abrechnung beitragen (gags.js report: der Verein …)
      gags: this.gags.report(),
      // … und die Memes (memes.js report: Trier erreicht, Fernsehauftritte, Walte, Zooms)
      memes: this.memes.report(),
      // … und die Kaugummiautomaten (kaugummi.js report: Runden, Ziehungen, Scambetrug, Ausgaben)
      kaugummi: this.kaugummi.report(),
      // wie oft der Chat ihn Trödeladam / Trödel Mini Adam rief; ab TROEDEL.titel trägt der Abspann den Titel
      troedel: { n: this.troedel.n, titel: this.troedel.n >= TROEDEL.titel },
      beruf: berufFor(km),
      clock: fmtClock(this.clock),
    };
    // ein Blitz, der gerade leuchtet, geht aus: passCamera schaltet ihn erst 0,15 s danach über later ab, und nach dem
    // Ende läuft keine Uhr der Fahrt mehr (Code-Audit 11 R45-P1, 20.12.2026: Endete der Stream in diesem Moment – der
    // letzte Rempler am Blitzer, Esc und „Stream beenden“ –, leuchtete die Blitzlinse neben dem Wagen den ganzen Abspann)
    this.scenery?.flashBlitzer?.(false);
    this.world?.flashCamera?.(false);
    this.speech.stopAll();
    this.radioFrei();
    // (die Musik einer Folge, in der der Stream endet, spielt nicht in den Abspann – Audit 9, Befund ZS4, 16.12.2026)
    this.audio.stopMusik?.();
    if (reason === 'akku') this.say('Akku leer. Die Stream-Technik verabschiedet sich.', 'sleep');
    else if (reason === 'werkstatt') this.say('Bitte einen Werkstatttermin vereinbaren.', 'dizzy');
    else if (reason === 'stream') this.say(istSpaet(this.clock) ? ABSCHIED.nacht : ABSCHIED.tag, 'sleep');
    else if (reason === 'verhaftet') {
      // OMI sagt, was los ist; danach die echte Sprachdurchsage aus dem Live-Bereich (Fräulein Kassandra)
      this.say(VERHAFTET.omi, 'worried');
      this.speech.say(VERHAFTET.durchsage, 'kassandra', { priority: true });
    }
    if (reason !== 'quit') this.onMood(reason === 'werkstatt' || reason === 'verhaftet' ? 'ouch' : 'sleepy', 1);
  }

  /**
   * Der laufende Stream, wie end() ihn jetzt abrechnen würde (für den Zwischenstand im Spielstand, save.js
   * settleStream): Geld abzüglich der Schäden, die noch nicht gebucht sind (die Rechnung unterwegs und die laufende
   * Runde), Strecke, Zuschauerspitze, erreichte Ziele und Rempler. Ändert nichts am Spiel.
   */
  interim() {
    const cost = (hits, marks, extra) => Math.max(0, damageCost(hits, marks, extra));
    let open = cost(this.tally.hits, scratchMarks(this.player.damage) - this.tally.marks, this.tally.extra);
    if (this.billDue) open += cost(this.billDue.hits, this.billDue.marks, this.billDue.extra);
    // der Strom eines laufenden Ladestopps (end bucht ihn so, Akku.cutShort)
    open += this.akku.openCharge();
    // … und die Wette am Kaugummiautomaten, die die laufende Ziehung entscheidet (end bucht sie so, Kaugummi.cutShort)
    open -= this.kaugummi.offenGeld();
    return {
      // (… und dazu das Geld, das schon feststeht und end noch bucht: laterGeld)
      money: Math.round((this.money - open + this.geldOffen) * 100) / 100,
      distance: this.odometer,
      peakViewers: Math.round(this.peakViewers),
      naviReached: this.stats.naviReached,
      crashes: this.stats.crashes,
    };
  }

  /** Für den Abspann mitschreiben: kind donors, bids (v: Betrag) oder raids (v: Leute) – Summe und Anzahl je Name. */
  thank(kind, name, v) {
    if (!name) return;
    const e = this.fans[kind][name] || (this.fans[kind][name] = { sum: 0, n: 0 });
    // auf den Cent gerundet: Hunderte Spenden zu 1,99 € summieren sich sonst zu 397,99999 €
    e.sum = Math.round((e.sum + v) * 100) / 100;
    e.n++;
  }

  /**
   * Wem der Abspann dankt – wie im echten SkylineTV-Abspann, der die Unterstützenden nach Art aufteilt: die größte
   * Spende, alle Spender und Bieter (höchste Summe zuerst), die Abo-Verschenker (meiste Abos zuerst), die neuen VIPs
   * und die Raids. Jeder Name, der in diesem Stream etwas gegeben hat, steht darin (src/ui/abspann.js gruppiert). Dazu
   * der Verein des Streams mit seinen Mitgliedern (gags.js; null, solange er nicht gegründet ist).
   */
  supporters() {
    const F = this.fans;
    const gifters = Object.entries(F.gifts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
    const list = (m) => Object.entries(m).sort((a, b) => b[1].sum - a[1].sum).map(([name, e]) => ({ name, sum: e.sum, n: e.n }));
    return { donors: list(F.donors), bidders: list(F.bids), gifters, vips: [...new Set(F.vips)], raids: list(F.raids), verein: this.gags.report().verein };
  }

  /**
   * Die Uhr ist die Reisezeit, der Zwilling des Kilometerzählers: Je Schritt gewinnt sie dessen Sekunden
   * mal so viele Reisemeter, wie die Fahrt dort je Meter Straße zählt (auf echter Straße und im Stand 1). Mit 130 km/h
   * schafft der Wagen so überall 130 Reisekilometer je Stunde der Uhr, und wer im Tempo des Navis fährt, sieht die
   * Ankunftszeit stillstehen (Uhr + Reisezeit des Rests, trip.reach().clock). Die Fahrt rückt erst nach game.update
   * vor (src/main.js): gezählt wird darum der Schritt davor, mit dessen Zeit. Liefert { secs: Sekunden der Uhr,
   * m: Reisemeter } dieses Schritts.
   */
  travelStep(dt) {
    const trip = this.world.trip();
    const was = this.travel && this.travel.trip === trip ? this.travel : null;
    const ds = was ? trip.s - was.s : 0;
    const m = was ? (trip.km - was.km) * 1000 : 0;
    // rückwärts und auf schon gefahrener Straße (keine neuen Reisemeter) läuft die Uhr wie im Stand
    const secs = !was ? 0 : ds > 1e-6 && m > 0 ? (was.dt * m) / ds : was.dt;
    this.travel = { trip, s: trip.s, km: trip.km, dt };
    return { secs, m };
  }

  /** Die gefahrene Strecke auf jedem Schirm (Meter): der Kilometerzähler der Fahrt (Reisemeter). */
  get odometer() {
    return this.world.trip().km * 1000;
  }

  /** Sendezeit in Sekunden: die Reisezeit seit dem Start. */
  get airtime() {
    return (this.clock - (this.startzeit ?? START_MINUTEN)) * 60;
  }

  /**
   * Das Tempolimit, das hier gilt (km/h wie der Tacho, auch wo die Schilder mph zeigen), oder null: in der Blitzer-Zone
   * 120, in der Baustelle 80, sonst das der Straße (Ort 50, Rampe 80, Landstraße 100).
   * (Audit 8, Befund N3, 16.12.2026: Die Baustelle stellt ihr eigenes Schild auf, BAUSTELLE.limit Meter vor der
   * Verengung, und 20 m hinter ihrem Ende das Ende-Schild (baustelle.js maybeStart) – der Bildschirm zeigte dazwischen
   * nur das Limit der Straße, auf der Autobahn also keins. Jetzt gilt die 80 genau zwischen ihren beiden Schildern.)
   */
  limitHier() {
    const p = this.player;
    const Z = this.bau.zone;
    const bau = !!Z && p.s > Z.s0 - BAUSTELLE.limit && p.s < Z.s0 + BAU_LEN + 20;
    return this.blitzer && p.s > this.blitzer.limitS && p.s < this.blitzer.endS ? 120 : bau ? BAUSTELLE.zone : p.limits.posted || null;
  }

  /** Fährt er so schnell, wie es hier erlaubt ist (oder fast so, TROEDELT.anteil)? Dann wirft ihm niemand sein Tempo vor. */
  haeltLimit() {
    const limit = this.limitHier();
    return !!limit && Math.abs(this.player.kmh) >= TROEDELT.anteil * limit;
  }

  /** Rollt er gerade so langsam, dass es Trödeln wäre (TROEDELT) – weder im Stau noch mit dem Tempo, das hier gilt? */
  rolltLangsam() {
    const v = this.player.kmh;
    return v >= TROEDELT.min && v < TROEDELT.kmh && !this.stuck && !this.haeltLimit();
  }

  /** Trockene Luft an der Straße, in Grad und ungerundet. Ohne Kalender behalten Prüfstände ihren vorgegebenen Wert. */
  gradHier() {
    if (this.kalender) {
      const trip = this.world.trip();
      if (trip?.position) return gradUnterwegs(this.kalender, trip);
    }
    const basis = this.aussen ?? SOMMER_TEMP;
    const ort = basis < SOMMER_TEMP ? this.world.trip().position?.() : null;
    return ort ? tempAm(basis, ort.lat, ort.lon) : basis;
  }

  /** An der Straße gilt die Temperatur des Orts, im Regen etwas weniger. */
  aussenHier() {
    return Math.round(imRegen(this.gradHier(), this.weather.level));
  }

  /** So viel des Schauers fällt hier gerade als Schnee (0 … 1). */
  flockenHier() {
    return flockenBei(this.gradHier());
  }

  /** Ist, was gerade fällt (oder gleich aufzieht), Schnee? Danach richten sich Ansagen, Chat und Wertung. */
  get schneit() {
    return this.weather.flocken > 0.5;
  }

  /** Schnee auf dem Boden folgt dem Tag, nicht der kurzen Abkühlung durch einen Schauer. */
  schneeHier() {
    const trip = this.world.trip();
    return this.kalender && trip?.position ? schneedecke(gradUnterwegs(this.kalender, trip)) : 0;
  }

  /** Mittelbildschirm und Pausenkarte folgen derselben Uhr und demselben Wetter. */
  get darkDisplay() {
    return this.weather.level > 0.45 || dunklesDisplay(this.clock);
  }

  /** Daten für den Mittelbildschirm. */
  screenState() {
    const p = this.player;
    const W = this.weather;
    const limit = this.limitHier();
    return {
      dark: this.darkDisplay,
      battery: p.battery,
      gear: p.gear,
      speedKmh: p.kmh,
      limit,
      playerX: p.x,
      leftLane: this.left.open ? this.left.timer : 0,
      cars: this.traffic.nearby(p, 125),
      s: p.s,
      navi: this.navi.screen(p.s, this.clock, p.speed),
      clock: fmtClock(this.clock),
      temp: this.aussenHier(),
      funkloch: this.funkloch > 0 ? 1 : 0,
      wiperOn: W.level > 0.05,
      heizung: this.heizung,
      damage: p.damage,
      lowBattery: this.akku.card(),
      // die Konfetti-Kiste der Kofferraum-Kamera (screen.js drawTrunkCam) gibt es nur mit gekaufter Konfetti-Kanone
      konfetti: !!this.up?.konfetti,
    };
  }
}

/** Die Teile der Regie (src/game/parts/) hängen ihre Methoden an Game an: aufgeteilt nach Thema, ein Spielobjekt. */
function attachParts(cls, parts) {
  for (const part of parts) {
    for (const key of Object.getOwnPropertyNames(part.prototype)) {
      if (key === 'constructor') continue;
      if (Object.prototype.hasOwnProperty.call(cls.prototype, key)) throw new Error(`Game.${key} doppelt (${part.name})`);
      Object.defineProperty(cls.prototype, key, Object.getOwnPropertyDescriptor(part.prototype, key));
    }
  }
}
attachParts(Game, [SpurWetterPart, ZielPart, EreignissePart, StreamPart, SpezialPart]);

// Das Stream-Overlay über dem Spiel: LIVE-Anzeige, Zuschauer, Strecke, Guthaben, Akku, Karosserie-Punkte, Chat mit
// Bots, die Streifen oben (Navi, Hinweise) und unten (Untertitel, BrunnenTV), Rahmen und Blitzerfotos. Wo was wohnt
// und welches Rechteck dabei frei bleibt, steht in sicht.js: Über der Bildmitte liegt nichts, solange gefahren wird.
import { fmtNum, fmtCent, fmtEuro, fmtClock, clamp, tachoKmh, fmtKonto, kontoMinus, kontoStand } from '../util.js';
import { seiten, SPIEGEL } from '../map/linksverkehr.js';
import { nameColor, nameBreak, wortBreak, BOTS, SCHOENNBRUN } from '../data.js';
import { DamageBadge, CruiseBadge } from './drive-hud.js';
import { emojisJetzt } from './emoji.js';
import { drawTurnIcon } from '../map/symbols.js';
import { fmtOdo, fmtKm } from '../map/navroute.js';
import { NARROW_MID, infoWidth, overlap, cockpitParts, portraitNarrow, droneHud, freeView, touchTop, facecamWidth, FC_MIN_W, chatWidth, chatBottom, radFlaechen, radPlatz, wertungPlatz, tafelMasse } from './sicht.js';
import { DroneHud } from './drone-hud.js';
import { Gluecksrad } from './gluecksrad.js';
import { AutomatenTafel } from './automatentafel.js';
import { KaufTafel } from './kauftafel.js';
import { schoennbrunBadge } from './schoennbrun.js';
import { zufall } from '../zufall.js';
import { vorOrt } from '../ortsform.js';

// eigener Zufall (zufall.js): was nur das Bild oder den Klang ausschmückt, zieht nicht aus Math.random
const OPTIK = zufall('optik');

/** Zufriedenheit des Chats sichtbar im Chat-Kopf? Nein: Die Chat-Stimmung gehört nicht ins HUD (Besitzer, 17.11.). */

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

const RAHMEN_EMOJI = {
  rosen: '🌹', cocktail: '🍹', pommes: '🍟', burger: '🍔', candy: '🍬', chips: '🥔', kuerbis: '🎃',
};

const COARSE = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : { matches: false };
// Facecam: Eckradius wie in style.css (.facecam); kleinste sinnvolle Breite: sicht.js FC_MIN_W; Seitenverhältnis 16 : 9
const FC_RADIUS = 12;

// Hinweise im oberen Streifen: einer nach dem anderen. Was der Spieler beachten muss (Art 'bad' und 'warn'), kommt
// vor allem anderen, dann, was nur jetzt gilt (frist, game/frist.js: ein Angebot, eine Taste, eine Entfernung), dann
// Gebote, Raids und Grüße. Wartet etwas, bleibt der gezeigte nur noch so lange stehen, wie man zum Lesen braucht (hurry
// Sekunden; einer, der erst später zu lesen ist, hold Sekunden: die Mysterybox springt erst nach dem Wackeln auf); vor
// Dringendem und vor dem, was sofort kommen muss, noch kürzer (yield). Ein wartender Hinweis, der zu alt geworden ist,
// entfällt (er beschriebe etwas, das längst vorbei ist), ebenso der älteste ohne Frist, wenn mehr als vier davon warten;
// Dringendes entfällt nie.
const NOTICE = { read: 3.6, hurry: 2.4, yield: 1.2, stale: 8, waiting: 4 };
const urgent = (n) => n.kind === 'bad' || n.kind === 'warn';
const rang = (n) => (urgent(n) ? 3 : n.sofort ? 2 : n.frist ? 1 : 0);
/** Bei gewöhnlichen Hinweisen mit Frist kommt zuerst, was zuerst verfällt. Bei Gleichstand zählt die Ankunft. */
const gehtVor = (a, b) => {
  if (rang(a) !== rang(b)) return rang(a) > rang(b);
  return rang(a) === 1 && a.frist - a.wait < b.frist - b.wait;
};
const einreihen = (liste, n) => {
  let i = liste.length;
  while (i > 0 && gehtVor(n, liste[i - 1])) i--;
  liste.splice(i, 0, n);
};
/** So lange steht der Hinweis n, wenn als Nächster next wartet (oder keiner). */
const standzeit = (n, next) => {
  // (ein Angebot bis zum Ende seiner Frist: Sie lief schon, während es wartete)
  const voll = n.steht ? n.frist - n.wait : n.t;
  if (!next || (n.steht && rang(next) < rang(n))) return voll;
  const vor = rang(next) > rang(n);
  if (vor && urgent(next)) return Math.min(voll, NOTICE.yield);
  return Math.min(voll, Math.max(vor && next.sofort ? NOTICE.yield : NOTICE.hurry, n.hold));
};
const FUNKLOCH = 'Verbindung verloren – alle Handynetze werden neu gebündelt …';
// So lange steht die Navi-Zeile nach einem neuen Ziel oder einer Ankunft hervorgehoben da
const NEWS = 3.6;
// Bis zu dieser Länge ist ein Satz ohne Kopfzeile „kurz“: Neben ihm bleibt die Bauchbinde von BrunnenTV stehen
const SHORT_LINE = 32;
// So viele Sekunden steht ein Untertitel noch, wenn die Stimme fertig ist (zuSatz)
export const NACHKLANG = 0.8;
/** Navi-Zeile auf dem Weg zum Brunnen eines Zwischenstopps: statt des Gebots (Entscheidung des Eigentümers 20.12.2026). */
export const ZWISCHEN_ZEILE = 'Zwischenstopp';

/**
 * Die Navi-Zeile ohne Ziel („Ziel erreicht: … – warte auf das nächste Gebot …“) in ihren zwei Hälften samt dem, was
 * in einer Reihe zwischen ihnen steht: Wo sie nicht in eine Reihe passt, steht die zweite Hälfte darunter, statt
 * abgeschnitten zu werden.
 */
export function splitWait(line) {
  // geteilt an der ersten Stelle mit „ – “ oder einem Leerzeichen hinter „?“ (Audit 9, Befund LF5, 16.12.2026: ohne
  // Rückblick im Ausdruck – den kennt Safari erst ab 16.4, und ein Ausdruck, den ein Browser nicht versteht, verwirft
  // dort das ganze Spiel. Teilt genau wie der alte Ausdruck mit Rückblick: tools/mindestbrowser-test.mjs vergleicht
  // beide)
  const m = /^(.*?)(?:(.)( – )|(\?)( ))(.+)$/.exec(line);
  return m ? [m[1] + (m[2] ?? m[4]), m[6], m[3] ? '\u00a0– ' : '\u00a0'] : [line, '', ''];
}

// Ein Rahmen-Streifen zeigt nur so viele Teile, wie ganz hineinpassen – sonst sind sie an den Enden angeschnitten
/**
 * Die Felder des HUD, denen die Schrift eines Rahmens ausweicht (UI.rahmenFrei), und wie oft sie nachsieht (Sekunden).
 * (Auch Tacho und Karte der Drohnenansicht, drone-hud: Quer liegen sie in der Spalte des Chats über dem rechten
 * Streifen – Code-Audit 11 R33-D1, 20.12.2026: In 1366 × 768, 1280 × 720, 1024 × 600 und 667 × 375 stand „© Keine
 * Rechte“ unter ihnen, zu lesen war ein „R“ über dem Tacho.)
 */
const RAHMEN_DECKT = '.hud .hud-info, .hud .navi-line, .hud .top-row > *, .hud .notice > *, .hud .chat, .hud .wertung, .hud .bottom-strip > *, .hud .hint-card, .hud .photo, .hud .facecam, .hud .drone-hud, .hud .gluecksrad, .hud .kg-tafel, .touch button, .touch .tc-hint, #bildrate';
const RAHMEN_FREI_DT = 0.25;

function fitStrip(strip) {
  const first = strip.firstElementChild;
  if (!first) return;
  const column = strip.classList.contains('strip-left') || strip.classList.contains('strip-right');
  const room = column ? strip.clientHeight : strip.clientWidth;
  const size = column ? first.offsetHeight : first.offsetWidth;
  if (!room || !size) return;
  const n = Math.max(1, Math.floor(room / (size * 1.12)));
  while (strip.childElementCount > n) strip.lastElementChild.remove();
}

/**
 * Die Zahl des Tachos im HUD für ui.update (main.js), oder null. Während der Fahrt (drive, charge): die Zahl des
 * Mittelbildschirms, solange er zeichnet (Cockpit oder Kärtchen der Drohne: im selben Bild dieselbe Zahl), sonst null –
 * dann rechnet das HUD sie aus dem Spiel. Im Ausklang nach dem Stream-Ende ('ending', 2,6 s bis zum Abspann) bleibt das
 * HUD sichtbar, bekommt aber kein Spiel mehr; der Tacho zeigt dort das echte Tempo des ausrollenden Wagens, bis er steht.
 * (Der Eigentümer, 19.12.2026, auf Audit 11 R15, Frage 1: „Ja, Tempo läuft weiter“ – „In den 2,6 s Ausrollen vor dem
 * Abspann zeigt der Tacho das echte Tempo, bis der Wagen steht.“ Es stand vorher beim Tempo des letzten Fahrbilds:
 * „124 km/h“, während der Wagen mit 57, dann 6 km/h ausrollte.) Uhr, Zuschauer, Kasse und Kilometer bleiben beim Stand
 * am Ende des Streams stehen: Der Stream ist aus, die Kasse ist schon ins Guthaben gebucht.
 */
export function hudTacho(state, screen, kmh) {
  if (state === 'drive' || state === 'charge') return screen.live || screen.hudOut ? screen.kmh : null;
  return state === 'ending' ? tachoKmh(kmh) : null;
}

export class UI {
  constructor(root, screen = null) {
    this.screen = screen;
    this.root = root;
    this.hud = el('div', 'hud hidden', root);
    this.hud.id = 'hud';
    // --- oben links: Stream-Infos ---
    const info = el('div', 'hud-info', this.hud);
    this.infoEl = info;
    const live = el('div', 'live-row', info);
    this.liveBadge = el('span', 'live-badge', live, '● LIVE');
    this.viewersEl = el('span', 'viewers', live, '👁 0');
    this.timeEl = el('span', 'streamtime', live, '');
    this.timeText = ''; // was die Uhr der Reise zuletzt gezeigt hat (nur bei einer neuen Minute wird geschrieben)
    const rows = el('div', 'stat-rows', info);
    const row = (icon, label) => {
      const r = el('div', 'stat', rows);
      el('span', 'stat-icon', r, icon);
      const v = el('span', 'stat-val', r, '');
      if (label) el('span', 'stat-label', r, label);
      return v;
    };
    this.distEl = row('📏', '');
    this.recordEl = el('span', 'stat-sub', this.distEl.parentNode, '');
    this.speedEl = row('🚗', '');
    this.moneyRow = row('💶', 'Guthaben');
    // Gutschriften erscheinen genau dort, wo sonst „Guthaben“ steht, damit nichts aus dem Feld ragt
    const moneyStat = this.moneyRow.parentNode;
    this.moneySlot = el('span', 'money-slot', moneyStat);
    this.moneySlot.appendChild(moneyStat.querySelector('.stat-label'));
    this.moneyPops = el('span', 'money-pops', this.moneySlot);
    this.batteryEl = row('🔋', '');
    this.batteryBar = el('span', 'battery-bar', this.batteryEl.parentNode);
    this.batteryFill = el('span', 'battery-fill', this.batteryBar);
    this.damageEl = row('🧸', '');
    // Wagen von oben mit farbigen Zonen und den übrigen Punkten; Tempomat-Schild neben dem Tempo (src/ui/drive-hud.js)
    this.dmgBadge = new DamageBadge(this.damageEl.parentNode, this.damageEl);
    this.cruiseBadge = new CruiseBadge(this.speedEl.parentNode);
    this.jobsEl = el('div', 'jobs-mini', info);
    // die laufende Spontan-Wette (game/wetten.js) unter den Jobs: Text, Restzeit, Stand
    this.wetteEl = el('div', 'wette-mini', info);

    // --- Streifen oben, zwischen Info-Feld und Chat: was das Navi sagt, darunter ein Hinweis nach dem anderen ---
    const strip = el('div', 'top-strip', this.hud);
    this.topStrip = strip;
    // Ziel und Entfernung in einer Reihe, das Gebot dahinter: wird es eng, rückt das Gebot in eine zweite Reihe, dann
    // kürzt sich der Zielname
    this.naviEl = el('div', 'navi-line', strip);
    const first = el('span', 'navi-first', this.naviEl);
    this.naviTarget = el('span', 'navi-target', first, '');
    this.naviKm = el('span', 'navi-km', first, '');
    this.naviBid = el('span', 'navi-bid', this.naviEl, '');
    const second = el('div', 'top-row', strip);
    // Navi-Ansage für Ansichten ohne Mittelbildschirm (Drohne, schmale Formate): Pfeil, Entfernung, Ausfahrt
    this.turnEl = el('div', 'navi-turn', second);
    this.turnLine = el('span', 'navi-turn-line', this.turnEl);
    this.turnIcon = el('canvas', 'navi-turn-icon', this.turnLine);
    this.turnIcon.width = this.turnIcon.height = 56;
    this.turnDist = el('b', 'navi-turn-dist', this.turnLine, '');
    // die Nummer der Ausfahrt im Kästchen wie auf den Tafeln (leer: keine)
    this.turnNo = el('span', 'exit-no', this.turnLine, '');
    this.turnText = el('span', 'navi-turn-text', this.turnLine, '');
    // die nächste Ausfahrt, auch wenn die Route geradeaus bleibt: ein blaues Schild wie am Straßenrand (ins.next)
    this.turnNext = el('span', 'navi-next', this.turnEl);
    el('i', '', this.turnNext, 'Nächste Ausfahrt');
    this.turnNextNo = el('span', 'exit-no', this.turnNext, '');
    this.turnNextText = el('b', '', this.turnNext, '');
    // (die Entfernung für sich: wird es eng, kürzt sich der Name, die Meter bleiben stehen)
    this.turnNextDist = el('span', 'navi-next-d', this.turnNext, '');
    this.leftLaneEl = el('div', 'leftlane hidden', second);
    this.leftLaneText = el('div', 'leftlane-text', this.leftLaneEl, '');
    const bar = el('div', 'leftlane-bar', this.leftLaneEl);
    this.leftLaneFill = el('div', 'leftlane-fill', bar);
    // Handy hochkant ragt der Mittelbildschirm rechts aus dem Bild und mit ihm die Akku-Karte: Dann steht hier eine
    // kleine Kopie (showAkkuCard, style.css .screen-cut .akku-mini) – Batterie, Stufe, Prozent und der Ladepark
    this.akkuEl = el('div', 'akku-mini', second);
    this.akkuFill = el('i', '', el('span', 'akku-mini-icon', this.akkuEl));
    this.akkuTitle = el('b', 'akku-mini-title', this.akkuEl, '');
    this.akkuPark = el('span', 'akku-mini-park', this.akkuEl, '');
    this.noticeEl = el('div', 'notice', strip);

    // --- rechts: Chat ---
    this.chatEl = el('div', 'chat', this.hud);
    // (die Zuschauerzahl steht nur oben links am 👁: eine Zahl, an einer Stelle – der Eigentümer, 20.11.2026; die
    // Stimmung des Chats zeigt das HUD nie, sie wirkt nur: Geld, Zuschauer, Ton)
    const head = el('div', 'chat-head', this.chatEl);
    el('span', '', head, 'Live-Chat');
    this.chatList = el('div', 'chat-list', this.chatEl);
    // Tacho und Navi-Karte der Drohnenansicht, in der Spalte des Chats (ui/drone-hud.js; main.js schaltet es ein)
    this.droneHud = new DroneHud(this.hud);
    // das Glücksrad, das seltene (ui/gluecksrad.js): am linken Rand oder an Stelle des Chats (radPlatz)
    this.gluecksrad = new Gluecksrad(this.hud);
    // die Tafel am Kaugummiautomaten: Frage, Tipp, Schale und Ausgang (ui/automatentafel.js)
    this.automatentafel = new AutomatenTafel(this.hud);
    // … und an derselben Stelle das Menü beim Mitleidskauf: was es gibt und was der Chat will (ui/kauftafel.js)
    this.kauftafel = new KaufTafel(this.hud);

    // Funkloch: Der Stream ist weg – das steht dort, wo er fehlt, im Chat-Feld an Stelle der Nachrichten
    this.funklochEl = el('div', 'funkloch hidden', this.chatEl);
    el('span', 'funkloch-icon', this.funklochEl, '📡');
    this.funklochText = el('span', 'funkloch-text', this.funklochEl, FUNKLOCH);

    // --- Streifen unten: BrunnenTV als Bauchbinde, daneben der Untertitel – OMI, das Sprachstudio, die
    // Sprachdurchsage und der Megafon-Wunsch sprechen alle hier, einer nach dem anderen, jeder mit seinem Zeichen
    // (OMIs Augen, Kopfhörer, Mikrofon mit Stimme und Spender, Megafon) ---
    const bottom = el('div', 'bottom-strip', this.hud);
    // (Herrn Schönnbruns Wertung, nur in der Folge: hochkant steht sie in diesem Streifen, sonst holt style.css sie an
    // den rechten Rand – wertung)
    this.wertungEl = el('div', 'wertung hidden', bottom);
    // (die Bauchbinde: das Logo von Herrn Schönnbrun, „BrunnenTV mit Herrn Schönnbrun“, darunter Folge und Ort)
    this.tvEl = el('div', 'brunnentv hidden', bottom);
    this.tvEl.appendChild(schoennbrunBadge(document, 'brunnentv-badge', 46));
    const tv = el('div', 'brunnentv-words', this.tvEl);
    const logo = el('div', 'brunnentv-logo', tv);
    // (der Name der Sendung: in einer Sprachversion ihr eigener, „FountainTV“ – game/spezialfolgen.js)
    this.tvLogo = el('span', '', logo, 'BrunnenTV');
    // (ein Leerzeichen zwischen beiden: Auf kleinen Handys quer bricht „mit Herrn Schönnbrun“ dort in die zweite Zeile
    // um, style.css .brunnentv-logo. Ohne lag zwischen den beiden Teilen keine Stelle zum Umbrechen, und in 667 × 375
    // und 640 × 360 mit Touch ragte der Schriftzug rechts aus der Bauchbinde – Code-Audit 11 R38-R1)
    logo.append(' ');
    el('span', 'brunnentv-host', logo, SCHOENNBRUN.host);
    const line = el('div', 'brunnentv-line', tv);
    this.tvEpisode = el('span', 'brunnentv-episode', line, '');
    this.tvPlace = el('span', 'brunnentv-place', line, '');
    // (die Rubrik der Folge, wenn sie eine hat: rubriken.js)
    this.tvRubrik = el('span', 'brunnentv-rubrik', line, '');
    this.subEl = el('div', 'sub-bar hidden', bottom);
    const eyes = el('span', 'sub-sign nomi-eyes', this.subEl);
    el('i', '', eyes);
    el('i', '', eyes);
    el('span', 'sub-sign studio-icon', this.subEl, '🎧');
    el('span', 'sub-sign durchsage-icon', this.subEl, '🎙️');
    el('span', 'sub-sign megafon-icon', this.subEl, '📢');
    el('span', 'sub-sign adam-icon', this.subEl, '🎤');
    el('span', 'sub-sign navi-icon', this.subEl, '📡');
    el('span', 'sub-sign quelle-icon', this.subEl, '💧');
    const words = el('span', 'sub-words', this.subEl);
    this.subLabel = el('span', 'sub-label', words, '');
    this.subText = el('span', 'sub-text', words, '');
    this.cameraHint = el('div', 'camera-hint hidden', bottom, '');
    // „So steuerst du“ beim ersten Start (drive-hint.js füllt und leert die Karte)
    this.hintEl = el('div', 'hint-card hidden', this.hud);
    this.photoEl = el('div', 'photo hidden', this.hud);
    this.rahmenEl = el('div', 'rahmen-layer', this.hud);
    // --- unten links: Facecam. Hier nur Rahmen und Namensschild; das Bild zeichnet WebGL genau in dieses Rechteck
    // (facecam.js, nach dem Cockpit), es liegt also unter allen HUD-Elementen und weicht ihnen deshalb aus ---
    this.facecamEl = el('div', 'facecam', this.hud);
    const tag = el('div', 'facecam-tag', this.facecamEl);
    el('i', 'facecam-dot', tag);
    el('span', '', tag, 'Mini Adam');
    this.facecamOn = true;
    // Lage in CSS-Pixeln (x, y, w, h) und Deckkraft; target: wohin sie gleitet (null = ausblenden); fcBox: was
    // placeFacecam zurückgibt (gerundet, mit Eckradius r)
    this.fc = { x: 0, y: 0, w: 0, h: 0, alpha: 0, target: null, check: 0 };
    this.fcBox = null;
    this.facecamAway = false;

    this.chatOn = true;
    this.chatRect = null;
    this.lastHud = 0;
    // Hinweise: der gezeigte und die wartenden; Untertitel: wer gerade spricht und wen er unterbrochen hat
    this.notice = null;
    this.notices = [];
    this.lines = [];
    this.spricht = null;
    this.newsT = 0;
    this.photoT = 0;
    // Gutschrift neben dem Guthaben und Name der Kamera: Restzeit in Spielzeit (update zählt herunter, in der Pause nicht)
    this.moneyT = 0;
    this.camT = 0;
    this.chatNeu = false; // eine neue Zeile im Chat (trimChat), eine neue Gutschrift (fitMoneyPop): messen() holt es nach
    this.popNeu = false;
    this.rahmenList = [];
    this.photos = [];
    this.beweise = [];
    this.selfies = [];
    // die Animationen des HUD, die die Pause angehalten hat (anhalten)
    this.angehalten = [];

    // Der obere Streifen liegt zwischen den Feldern links und rechts. Ist dort kein Platz (Handy hochkant), steht er
    // unter den Feldern, statt sie zu überdecken.
    if (typeof ResizeObserver !== 'undefined') {
      // Das Kürzen einer langen Nachricht kann den beobachteten Chat selbst verkleinern.
      // Erst im nächsten Bild kürzen, sonst meldet WebKit eine Schleife im ResizeObserver.
      let geplant = false;
      const ro = new ResizeObserver(() => {
        this.layout();
        if (geplant) return;
        geplant = true;
        requestAnimationFrame(() => {
          geplant = false;
          this.trimChat();
        });
      });
      ro.observe(info);
      ro.observe(this.chatEl);
    }
    window.addEventListener('resize', () => this.layout());
  }

  /**
   * Der Streifen oben nach der echten Größe von Info-Feld und Chat (--left, --mid, --top): zwischen den beiden
   * Feldern, und wo dort kein Platz ist, unter ihnen. Links zählt die Höchstbreite des Info-Felds, damit der Streifen
   * nicht wandert, wenn dort eine Zahl länger wird.
   */
  layout() {
    const a = this.infoEl.getBoundingClientRect();
    const chat = this.chatOn && this.chatEl.getBoundingClientRect();
    const hasChat = !!(chat && chat.width);
    // wo der Chat gerade steht (null, wenn er nicht zu sehen ist) – dahinter bleibt die REC-Lampe im Cockpit aus
    this.chatRect = hasChat ? chat : null;
    if (!a.width) return; // HUD gerade unsichtbar
    const W = window.innerWidth;
    // (ist der Chat ausgeschaltet und dreht das Glücksrad in seinem Feld, macht der Streifen ihm so lange Platz)
    const rad = !hasChat && this.gluecksrad.imChat;
    let left = Math.max(a.right, 14 + infoWidth(W, window.innerHeight)) + 14;
    let mid = (hasChat ? chat.left - 14 : rad ? W - 28 - chatWidth(W, window.innerHeight) : W - left) - left;
    let top = 14;
    // (hochkant bis PORTRAIT_W immer: Tablets hätten sonst eine schmale Säule zwischen den Feldern)
    const narrow = mid < NARROW_MID || portraitNarrow(W, window.innerHeight);
    if (narrow) {
      left = 14;
      mid = W - 28;
      // unter beiden Feldern; beim Chat zählt seine Höchsthöhe, damit der Streifen nicht mit jeder Nachricht springt
      top = Math.max(a.bottom, hasChat ? chat.top + (parseFloat(getComputedStyle(this.chatEl).maxHeight) || chat.height) : rad ? chatBottom(window.innerHeight) : 0) + 10;
    }
    const st = this.hud.style;
    st.setProperty('--left', Math.round(left) + 'px');
    st.setProperty('--mid', Math.round(mid) + 'px');
    this.stripTop0 = Math.round(top);
    this.hud.classList.toggle('hud-narrow', narrow);
    this.placeStrip();
    this.droneHud.place(droneHud(W, window.innerHeight, { touch: COARSE.matches, narrow }), window.devicePixelRatio || 1);
    // ragt der Mittelbildschirm rechts aus dem Bild? (sicht.js cockpitParts; Handy hochkant) – dann die Akku-Kopie
    this.hud.classList.toggle('screen-cut', cockpitParts(W, window.innerHeight).screen.right > W);
    // wo in der Folge BrunnenTV die Karte der Wertung steht (style.css .wertung)
    const platz = wertungPlatz(W, window.innerHeight, narrow);
    for (const p of ['ecke', 'streifen']) this.hud.classList.toggle('wertung-' + p, platz === p);
    // … und die Tafel am Kaugummiautomaten (style.css .kg-tafel; auf dem Handy rückt auch die Pause über sie, darum --kg… an
    // der Wurzel): ihre Maße, und wie weit rechts neben und unter ihrer Kante der Rand des Fensters ist
    const K = tafelMasse(W, window.innerHeight, narrow);
    for (const p of ['ecke', 'streifen']) this.hud.classList.toggle('tafel-' + p, K.platz === p);
    for (const [k, v] of Object.entries({ x: K.left, y: K.top, b: K.width, h: K.height, rechts: W - K.left, unten: window.innerHeight - K.top })) this.root.style.setProperty('--kg-' + k, v + 'px');
    // Auf kleinen Handys quer steht die Zeile zwischen den Feldern. Maßgeblich für
    // den Umbruch vor dem Gebot ist dann die Breite, die ihr dort tatsächlich bleibt.
    this.naviMax = Math.min(760, narrow ? this.topStrip.offsetWidth || mid : mid);
    this.fitStrips(true);
  }

  /** Auf diesem Platz stehen auch Blitzerfoto, Beweisfoto und Selfie. */
  hintPlatzOben() {
    return COARSE.matches || this.hud.classList.contains('hud-narrow');
  }

  /**
   * Liegt „So steuerst du“ (oder ein Tipp) gerade oben auf dem Chat-Feld? Mit Touch immer, mit Tastatur, wo der Streifen
   * unter den Feldern steht: Unten links ist dort kein Platz – hochkant wuchs die Karte über den Untertitel (Audit 11,
   * Befund B7), im halben Fenster eines kleinen Laptops (683 × 625) auf die Navi-Zeile (R64-A5).
   */
  hintOben() {
    return !this.hintEl.classList.contains('hidden') && this.hintPlatzOben();
  }

  /**
   * Der obere Streifen (--top): steht er unter den Feldern (hud-narrow) und liegt dort die Karte „So steuerst du“ auf
   * dem Chat-Feld, rückt er unter die Karte, solange sie steht – sie deckte sonst die Navi-Zeile zu (Audit 11, Befund
   * B7: iPhone hochkant las man nur „Wohin geht“). Ergebnis: ob sich --top geändert hat.
   */
  placeStrip() {
    let top = this.stripTop0 ?? 14;
    const hint = this.hintEl;
    if (this.hud.classList.contains('hud-narrow') && this.hintOben() && hint.offsetHeight) top = Math.max(top, Math.round(hint.offsetTop + hint.offsetHeight + 10));
    const v = top + 'px';
    if (this.hud.style.getPropertyValue('--top') === v) return false;
    this.hud.style.setProperty('--top', v);
    return true;
  }

  /**
   * Freie Sicht für die beiden Streifen (sicht.js freeView, Besitzer 09.12.2026: „Während der Fahrt soll nichts in die
   * Bildschirmmitte.“): Ragt der obere Streifen unter seinen Rand oder der Untertitel über seinen – lange Sätze, eine
   * breite Schrift, ein schmales Fenster –, wird ihre Schrift in Stufen kleiner (style.css .eng, .enger), bis sie
   * passen; ebenso die Karte „So steuerst du“, wenn sie unten links an das Info-Feld stößt. Gemessen wird nur, wenn
   * sich etwas geändert hat (Text, Fenster, Ansicht, Rahmen). In einer Szene (BrunnenTV, Ladestopp: der Wagen steht)
   * bleibt der Untertitel, wie er ist.
   */
  fitStrips(force = false) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const top = this.topStrip;
    const bottom = this.subEl.parentNode;
    const rahmen = this.rahmenEl.firstElementChild;
    const view = W + 'x' + H + '|' + document.body.className + '|' + this.hud.className;
    const topKey = () => view + '|' + top.textContent + '|' + this.leftLaneEl.className + '|' + this.turnEl.className.replace(/ zwei| knapp/g, '');
    const keyTop = topKey();
    const keySub = view + '|' + this.subEl.className.replace(/ enger?/g, '') + '|' + this.subEl.textContent + '|' + bottom.className + '|' + (rahmen ? rahmen.className : '');
    const hint = this.hintEl;
    const keyHint = hint.classList.contains('hidden') ? '' : view + '|' + hint.className.replace(/ enger?/g, '') + '|' + hint.textContent + '|' + this.infoEl.textContent;
    if (!force && keyTop === this.fitTopKey && keySub === this.fitSubKey && keyHint === this.fitHintKey) return;
    let free = null;
    const frei = () => (free = free || freeView(W, H, { touch: COARSE.matches, narrow: this.hud.classList.contains('hud-narrow') }));
    // (Lage aus offsetTop und offsetHeight: Das Einfliegen eines Hinweises oder Untertitels verschiebt sie nicht)
    const stufen = (box, over, klassen = ['eng', 'enger']) => {
      box.classList.remove(...klassen);
      for (const c of klassen) {
        if (!over()) return;
        box.classList.add(c);
      }
    };
    // „So steuerst du“ unten links (der Facecam-Platz): Ist das Info-Feld darüber zu hoch, fällt erst die Unterzeile
    // weg, dann die Überschrift. Liegt sie auf dem Chat-Feld (Touch, hochkant) und der Streifen oben steht unter den
    // Feldern, rückt er unter die Karte (placeStrip); ebenso, bis die Navi-Zeile darunter über der freien Sicht bleibt
    // (Audit 11, Befund B7). Danach den Streifen neu messen.
    let hintMoved = false;
    let subMoved = false;
    if (force || keyHint !== this.fitHintKey) {
      this.fitHintKey = keyHint;
      const oben = this.hintOben();
      const unter = oben && this.hud.classList.contains('hud-narrow');
      stufen(hint, () => {
        if (!hint.offsetHeight) return false;
        // Auf dem Handy quer stehen die kleinen Knöpfe unter der Karte, auch wenn die Navi-Zeile darunter passt.
        if (COARSE.matches && W > H && hint.offsetTop + hint.offsetHeight > H - touchTop(W, H)) return true;
        if (unter) return hint.offsetTop + hint.offsetHeight + 10 + this.naviEl.offsetHeight + 4 > frei().top;
        if (oben) return false;
        const info = this.infoEl.getBoundingClientRect();
        return hint.offsetLeft < info.right && hint.offsetTop < info.bottom + 6;
      });
      hintMoved = this.placeStrip();
      // unten links: Der Untertitel bleibt neben der Karte (in niedrigen Fenstern ist sie breiter als der Platz der
      // Facecam, den der Streifen unten frei lässt – 667 × 375 lag OMIs Gruß halb unter ihr; Audit 11, Befund B7)
      const alt = bottom.style.maxWidth;
      bottom.style.maxWidth = '';
      if (!oben && hint.offsetHeight && typeof getComputedStyle === 'function') {
        const max = W - 2 * (hint.offsetLeft + hint.offsetWidth + 10);
        if (max < (parseFloat(getComputedStyle(bottom).maxWidth) || W)) bottom.style.maxWidth = Math.max(0, Math.round(max)) + 'px';
      }
      subMoved = bottom.style.maxWidth !== alt;
    }
    if (force || hintMoved || keyTop !== this.fitTopKey) {
      const ort = this.naviTarget;
      if (this.naviOrt && ort.textContent === this.naviOrt) ort.textContent = '📍 ' + this.naviOrt;
      stufen(top, () => {
        this.turnReihen();
        const y = top.getBoundingClientRect().top;
        let unten = 0;
        for (const e of top.querySelectorAll('.navi-line, .top-row > *, .notice > *')) if (e.offsetHeight) unten = Math.max(unten, y + e.offsetTop + e.offsetHeight);
        return unten > frei().top;
      }, ['eng', 'enger', 'ohne-gebot', 'ohne-next']);
      // Bei 500 × 320 darf der Ort zunächst umbrechen. Erzwingt ein Hinweis die
      // einzeilige Form, soll neben den Kilometern mehr stehen als „📍 …“.
      if (this.naviOrt && ort.clientWidth && ort.scrollWidth > ort.clientWidth + 1) ort.textContent = this.naviOrt;
      this.fitTopKey = this.naviOrt ? topKey() : keyTop;
      this.turnReihen();
    }
    if (force || subMoved || keySub !== this.fitSubKey) {
      this.fitSubKey = keySub;
      const szene = bottom.classList.contains('tv') || this.hud.classList.contains('subs');
      stufen(this.subEl, () => !szene && this.subEl.offsetHeight > 0 && bottom.getBoundingClientRect().top + this.subEl.offsetTop < frei().bottom);
    }
  }

  /**
   * Die nächste Ausfahrt neben der Ansage oder in einer Reihe darunter (style.css .navi-turn.zwei): Passt beides nicht
   * nebeneinander, bricht der Browser um (flex-wrap), und der Kasten wird so schmal wie seine breitere Reihe. Reicht
   * auch die eigene Reihe nicht für den Namen, weicht ihm die Überschrift (.knapp: das blaue Schild mit der Nummer sagt
   * auch ohne sie, was es ist).
   */
  turnReihen() {
    const { turnEl, turnLine: line, turnNext: next, turnNextText: name } = this;
    turnEl.classList.remove('zwei', 'knapp');
    if (!next.offsetHeight || next.offsetTop < line.offsetTop + line.offsetHeight) return;
    turnEl.classList.add('zwei');
    if (name.scrollWidth > name.clientWidth + 1) turnEl.classList.add('knapp');
  }

  /**
   * Die Akku-Karte des Mittelbildschirms (Akku.card, screen.js drawLowBattery) als kleine Kopie in der
   * zweiten Reihe oben – zu sehen nur, wo der Mittelbildschirm aus dem Bild ragt (style.css .screen-cut). b: null = keine.
   */
  showAkkuCard(b) {
    this.akkuEl.classList.toggle('on', !!b);
    if (!b) return;
    this.akkuEl.classList.toggle('crit', b.lvl > 1);
    this.akkuEl.style.opacity = b.alpha.toFixed(2);
    const pct = clamp(b.pct, 0, 100);
    this.akkuFill.style.width = (b.lvl < 3 ? Math.max(8, pct) : 0) + '%';
    const title = ['', 'Akku fast leer', 'Akku kritisch', 'Akku leer'][b.lvl] + ' · ' + Math.round(pct) + ' %';
    const park = b.lvl === 3 ? 'Der Wagen rollt aus' : b.park ? b.park + ' · ' + fmtKm(b.km) : 'Nächste Ladesäule ansteuern';
    if (this.akkuTitle.textContent !== title) this.akkuTitle.textContent = title;
    if (this.akkuPark.textContent !== park) this.akkuPark.textContent = park;
  }

  /** Navi-Ansage der Fahrt (NavModel.instruction()) oder null; sichtbar nur ohne Mittelbildschirm (style.css). */
  setTurn(ins) {
    const on = !!ins && ins.turn !== 'none';
    this.turnEl.classList.toggle('on', on);
    if (!on) return;
    // neu gemalt bei neuer Art der Ansage – und beim Wechsel der Fahrseite: drawTurnIcon spiegelt Ausfahrt und
    // Einfädeln im Linksverkehr (Audit 11 R8-J1: hinter dem Eurotunnel fädelte der Pfeil „Auffahrt M20“ noch von
    // rechts ein, weil die Ansage schon vor dem Kippen der Welt merge war)
    const kind = ins.turn + (SPIEGEL.on ? '|links' : '');
    if (this.turnKind !== kind) {
      this.turnKind = kind;
      const c = this.turnIcon.getContext('2d');
      c.clearRect(0, 0, 56, 56);
      c.fillStyle = '#2f6fe4';
      c.beginPath();
      c.arc(28, 28, 28, 0, Math.PI * 2);
      c.fill();
      drawTurnIcon(c, ins.turn, 28, 28, 40, '#ffffff');
    }
    // die Entfernung in den Worten des Mittelbildschirms (ins.say); weit vor einer Ausfahrt (ins.calm) steht sie ruhig
    // hinter dem Namen – die Zahl vorn gehört den Metern, die ab dem ersten Vorwegweiser herunterzählen
    const dist = ins.dist > 0 && ins.turn !== 'straight' && ins.turn !== 'merge' && !ins.calm ? ins.say : '';
    // (die Zahl bleibt bei ihrer Einheit: „in 91“ stand auf kleinen Handys am Ende der Reihe, „km“ allein in der nächsten)
    const text = wortBreak(ins.calm && ins.say ? `${ins.head} · in\u00a0${ins.say.replaceAll(' ', '\u00a0')}` : ins.head);
    const no = ins.turn === 'exit' && ins.no ? String(ins.no) : '';
    if (this.turnDist.textContent !== dist) this.turnDist.textContent = dist;
    if (this.turnNo.textContent !== no) this.turnNo.textContent = no;
    if (this.turnText.textContent !== text) this.turnText.textContent = text;
    // die nächste Ausfahrt – nicht, solange die Ansage selbst sie nennt
    const nx = ins.next && ins.next.fork !== ins.fork ? ins.next : null;
    const next = nx ? nx.name : '';
    const nextDist = nx ? '· ' + nx.say : '';
    this.turnNext.classList.toggle('on', !!nx);
    // (die Überschrift in OMIs Worten, BOARD.exit: Ein Dreieck, eine Verzweigung und das Autobahnende sind keine Ausfahrt)
    this.turnNext.firstChild.textContent = nx && nx.kind !== 'ausfahrt' ? 'Als Nächstes' : 'Nächste Ausfahrt';
    const nextNo = nx && nx.no ? String(nx.no) : '';
    if (this.turnNextNo.textContent !== nextNo) this.turnNextNo.textContent = nextNo;
    if (this.turnNextText.textContent !== next) this.turnNextText.textContent = next;
    if (this.turnNextDist.textContent !== nextDist) this.turnNextDist.textContent = nextDist;
  }

  /** v: HUD an oder aus; subs (bei v = false): von allem nur der Untertitel-Streifen (Startszene der Reise). */
  show(v, subs = false) {
    this.hud.classList.toggle('hidden', !v && !subs);
    this.hud.classList.toggle('subs', !v && subs);
    // gleich mit den echten Maßen der Felder (der ResizeObserver meldet sich erst nach dem nächsten Bild)
    if (v) this.layout();
  }

  /** Einstellung „Facecam“ (an/aus) */
  setFacecam(on) {
    this.facecamOn = on;
  }

  /** Der Rahmen „Bildhälfte abdecken“ deckt gerade die linke Bildhälfte zu (dort steht die Facecam). */
  leftCovered() {
    for (const { el: rahmen } of this.rahmenList) if (rahmen.querySelector('.half-left')) return true;
    return false;
  }

  /** So weit (CSS-Pixel) schieben Rahmen-Streifen, Briefmarkenrand und Pappkartons die linke Spalte von links und unten nach innen. */
  linkerRand(H) {
    const vh = H / 100;
    let left = 14;
    let bottom = 14;
    for (const { el: r } of this.rahmenList) {
      if (r.querySelector('.strip-left') && !r.classList.contains('corner-only')) {
        left = Math.max(left, 7.5 * vh + 10);
        bottom = Math.max(bottom, 7.5 * vh + 10);
      }
      if (r.querySelector('.stamp-frame')) {
        left = Math.max(left, 4.2 * vh + 22);
        bottom = Math.max(bottom, 4.2 * vh + 22);
      }
      if (r.querySelector('.boxes')) bottom = Math.max(bottom, 15 * vh + 8);
    }
    return { left, bottom };
  }

  /**
   * Wo die Facecam hin soll (CSS-Pixel) – unten links über der Türverkleidung des Cockpits, etwa 22 % der Bildbreite.
   * Rahmen-Streifen und Briefmarkenrand schieben sie nach innen, Pappkartons nach oben, auf Tablets steht sie über den
   * Touch-Knöpfen; nach oben begrenzt sie das Info-Feld (dann wird sie kleiner). null: kein Platz (Handy hochkant,
   * kleine Handys quer). blocked: ein anderes HUD-Element liegt gerade darauf, oder der Rahmen „Bildhälfte abdecken“
   * deckt die linke Hälfte zu (covered) – dann blendet sie so lange aus (sie ist das Unwichtigste im Bild).
   */
  facecamTarget() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    // wo es sie gibt und wie breit sie höchstens ist, rechnet sicht.js facecamWidth – dieselbe Zahl, mit der die freie
    // Sicht ihre Spalte frei hält (Code-Audit 11 R7-O2: niedrige, breite Fenster mit Tastatur zeigten sie, die freie
    // Sicht rechnete ohne sie). Keine auf Touch hochkant und quer bis 500 px, hochkant bis PORTRAIT_W auch mit Tastatur
    // (R6-L2); hochkant wie style.css (orientation: portrait), auch ein quadratisches Fenster (R7-O1: Touch 1024 × 1024
    // legte Knöpfe und den breiten Untertitel hochkant, die Facecam aber wie quer – unter jedem Satz)
    let w = facecamWidth(W, H, COARSE.matches);
    if (!w) return null;
    let { left, bottom } = this.linkerRand(H);
    const covered = this.leftCovered(); // für ein paar Sekunden
    // (rechts endet sie, wo die Spalte endet, die die freie Sicht ihr lässt – 14 px + facecamWidth: Schiebt ein
    // Rahmen-Streifen sie nach innen, wird sie schmaler. Vorher rückte sie mit voller Breite nach rechts, in 1366 × 768
    // unter Rosen-, Lego- oder Briefmarken-Rahmen 26 bis 40 px in die freie Sicht; Code-Audit 11, R24-S1)
    w = Math.min(w, 14 + w - left);
    // Touch-Knöpfe in der linken Spalte (Tablet quer): darüber
    for (const b of document.querySelectorAll('.touch button')) {
      const r = b.getBoundingClientRect();
      if (r.width && r.left < left + w) bottom = Math.max(bottom, H - r.top + 10);
    }
    const info = this.infoEl.getBoundingClientRect();
    const top = info.width && info.left < left + w ? info.bottom + 12 : 14;
    let h = (w * 9) / 16;
    if (H - bottom - h < top) {
      h = H - bottom - top;
      w = (h * 16) / 9;
    }
    if (w < FC_MIN_W) return null;
    const box = { left, top: H - bottom - h, right: left + w, bottom: H - bottom };
    // was darauf liegen könnte: der Hinweis des ersten Starts (er steht an ihrem Platz), der Streifen unten, das
    // Blitzerfoto, ein Rahmen-Hinweis
    let blocked = covered;
    const parts = [this.hintEl, this.photoEl, ...this.subEl.parentNode.children, ...this.rahmenEl.querySelectorAll('.rahmen-caption')];
    for (const e of parts) {
      if (e.classList.contains('hidden')) continue;
      const r = e.getBoundingClientRect();
      if (r.width && r.height && overlap(r, box, 6)) blocked = true;
    }
    return { x: left, y: box.top, w, h, blocked, covered };
  }

  /**
   * Pro Bild vor dem Rendern (main.js): Facecam einblenden, wenn want (Cockpit-Ansicht in der Fahrt) und die
   * Einstellung an ist, sanft an ihren Platz gleiten lassen und den Rahmen dorthin setzen. Rückgabe: Lage und
   * Deckkraft fürs WebGL-Bild ({ x, y, w, h, r, alpha } in CSS-Pixeln) oder null, wenn nichts zu zeichnen ist.
   */
  placeFacecam(dt, want) {
    const f = this.fc;
    const on = want && this.facecamOn && !this.hud.classList.contains('hidden') && !this.hud.classList.contains('subs') && this.hud.style.display !== 'none';
    // neue Fenstergröße (auch in der Pause): sofort neu einpassen, ohne Gleiten
    const resized = f.vw !== window.innerWidth || f.vh !== window.innerHeight;
    f.vw = window.innerWidth;
    f.vh = window.innerHeight;
    // Lage neu bestimmen: 10× pro Sekunde (liest Elementgrößen) und sofort beim Einblenden, ebenso in dem Bild, in dem
    // die abgedeckte linke Bildhälfte wieder frei ist. Kamerawechsel, Ende der Fahrt oder Einstellung aus: sofort weg
    // (das WebGL-Bild gibt es dann ohnehin nicht mehr)
    f.check -= dt;
    if (!on) {
      f.target = null;
      f.alpha = 0;
    } else if (resized || f.check <= 0 || !f.target || (f.target.covered && !this.leftCovered())) {
      f.check = 0.1;
      f.target = this.facecamTarget();
    }
    // (für die Qualität „Auto“, main.js adaptResolution: Die Facecam gehört in dieses Bild, ist aber gerade nicht zu
    // sehen, weil das HUD aus ist oder etwas auf ihrem Platz liegt. Hat sie in diesem Fenster gar keinen Platz, fehlt
    // sie nicht: Dann ist das Bild ohne sie das volle)
    this.facecamAway = want && this.facecamOn && (!on || (!!f.target && f.target.blocked));
    // unter der abgedeckten Bildhälfte gilt für das Bild dasselbe wie ohne Platz
    const t = f.target && !f.target.covered ? f.target : null;
    const show = t && !t.blocked ? 1 : 0;
    if (!t && resized) f.alpha = 0;
    if (t) {
      if (f.alpha <= 0.001 || resized) {
        // taucht auf: gleich am Ziel, nur ein kleines Stück von unten herein (neue Fenstergröße: genau ans Ziel)
        Object.assign(f, { x: t.x, y: t.y + (resized ? 0 : 10), w: t.w, h: t.h });
      }
      const k = 1 - Math.exp(-dt * 9);
      f.x += (t.x - f.x) * k;
      f.y += (t.y - f.y) * k;
      f.w += (t.w - f.w) * k;
      f.h += (t.h - f.h) * k;
    }
    // ein: 0,4 s, aus (ein HUD-Element liegt darauf): 0,25 s; ohne Zeit, etwa in der Pause, bleibt alles stehen
    f.alpha = clamp(f.alpha + (show ? dt / 0.4 : -dt / 0.25), 0, 1);
    // Rahmen und WebGL-Bild bekommen dieselben (auf 0,1 px gerundeten) Werte
    const st = this.facecamEl.style;
    const css = (k, v) => {
      if (st[k] !== v) st[k] = v;
    };
    css('display', f.alpha > 0 ? 'block' : 'none');
    if (!(f.alpha > 0)) return null;
    const b = this.fcBox || (this.fcBox = { r: FC_RADIUS });
    const r10 = (v) => Math.round(v * 10) / 10;
    b.x = r10(f.x);
    b.y = r10(f.y);
    b.w = r10(f.w);
    b.h = r10(f.h);
    b.alpha = Math.round(f.alpha * 1000) / 1000;
    css('left', b.x + 'px');
    css('top', b.y + 'px');
    css('width', b.w + 'px');
    css('height', b.h + 'px');
    css('opacity', String(b.alpha));
    return b;
  }

  /**
   * Wo das Glücksrad Platz hat (sicht.js radPlatz: links zwischen Info-Feld und Facecam, sonst im Feld des Chats), an den
   * echten Feldern gemessen. alt: sein Platz im letzten Bild – er bleibt, solange er noch passt, damit das Rad nicht
   * springt. null: gerade nirgends (das HUD ist aus, „Bildhälfte abdecken“ liegt über der linken Spalte, ein Tipp oder ein
   * Blitzerfoto auf dem Chat-Feld).
   */
  radPlatz(alt = null) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const info = this.infoEl.getBoundingClientRect();
    if (!info.width) return null;
    const touch = COARSE.matches;
    const narrow = this.hud.classList.contains('hud-narrow');
    const { left, bottom } = this.linkerRand(H);
    // unten endet die Spalte über der Facecam (ihr Platz bleibt frei, auch wenn sie gerade ausweicht), sonst über den
    // Touch-Knöpfen, die in sie hineinragen
    let unten = H - bottom;
    if (this.fc.target) unten = Math.min(unten, this.fc.target.y);
    const rechts = freeView(W, H, { touch, narrow }).left - 14;
    for (const b of document.querySelectorAll('.touch button')) {
      const r = b.getBoundingClientRect();
      if (r.width && r.left < rechts) unten = Math.min(unten, r.top);
    }
    const drohne = this.droneHud.el.classList.contains('on') && this.droneHud.el.classList.contains('over-chat');
    const chatTop = drohne ? (droneHud(W, H, { touch, narrow }).chatTop ?? 14) : 14;
    const F = radFlaechen(W, H, { touch, narrow, info: info.bottom, links: left, unten, chatTop });
    if (this.leftCovered()) F.links = null;
    for (const e of [this.hintEl, this.photoEl]) {
      if (e.classList.contains('hidden')) continue;
      const r = e.getBoundingClientRect();
      for (const k of ['links', 'chat']) if (F[k] && r.width && overlap(r, F[k])) F[k] = null;
    }
    if (alt) {
      const f = F[alt.ort];
      if (f && alt.left >= f.left - 1 && alt.top >= f.top - 1 && alt.left + alt.width <= f.right + 1 && alt.top + alt.height <= f.bottom + 1) return alt;
    }
    return radPlatz(F, H);
  }

  /** Das Glücksrad in diesem Bild (memes.js: es dreht, oder es stand eben); in einer Szene und im Funkloch ist es weg. */
  tickRad(dt, g) {
    const R = this.gluecksrad;
    const m = g && g.memes;
    const lauf = m && !m.scene() && !(g.funkloch > 0) ? m.rad || m.radStand : null;
    const vorher = R.imChat;
    R.update(lauf, g ? g.t : 0, dt, (alt) => this.radPlatz(alt));
    if (R.imChat === vorher) return;
    // im Feld des Chats: Der ist so lange weg, und ohne Chat macht ihm der obere Streifen Platz
    this.hud.classList.toggle('rad-im-chat', R.imChat);
    if (!this.chatOn) this.layout();
  }

  setChat(on) {
    this.chatOn = on;
    this.chatEl.classList.toggle('hidden', !on);
    this.layout();
  }

  reset() {
    this.chatList.textContent = '';
    this.noticeEl.textContent = '';
    this.rahmenEl.textContent = '';
    this.clearMoneyPop();
    this.notice = null;
    this.notices = [];
    this.lines = [];
    this.rahmenList = [];
    this.photos = [];
    this.beweise = [];
    this.selfies = [];
    this.jobsDone = null;
    this.subEl.classList.add('hidden');
    this.brunnenTV(0);
    // (Audit 8, Befund C2, 16.12.2026: Herrn Schönnbruns Karte ging nur mit dem Ende der Folge (endBrunnenTV) – endete
    // der Stream mitten in der Folge, stand sie im nächsten am Rand, bis dessen erste Folge vorbei war)
    this.wertung(null);
    this.automatentafel.reset();
    this.kauftafel.reset();
    this.hud.classList.remove('kauf-satz');
    this.photoEl.classList.add('hidden');
    this.hintEl.classList.add('hidden');
    // Funkloch-Anzeige samt „● LIVE“-Schild zurück (eine Fahrt kann mitten im Funkloch enden)
    this.funkloch(false);
    this.newsT = this.photoT = 0;
    const rad = this.gluecksrad.imChat;
    this.gluecksrad.reset();
    this.hud.classList.remove('rad-im-chat');
    if (rad && !this.chatOn) this.layout(); // (der obere Streifen nimmt sich den Platz zurück: tickRad)
  }

  // --- Chat -------------------------------------------------------------------
  chat({ name, text, bot, icon, badge }) {
    const m = el('div', 'msg' + (bot ? ' bot bot-' + bot : ''), this.chatList);
    // Leerzeichen zwischen den Teilen, sonst bricht ein schmaler Chat mitten im Namen um
    if (bot) {
      el('span', 'bot-icon', m, icon || BOTS[bot]?.icon || '🤖');
      const n = el('span', 'name', m, name);
      n.style.color = '#ffd76a';
      m.append(' ');
      el('span', 'bot-tag', m, 'BOT');
    } else {
      // Abzeichen vor dem Namen (die Mods der Reise: MOD)
      if (badge) {
        el('span', 'mod-tag', m, badge);
        m.append(' ');
      }
      const n = el('span', 'name', m, nameBreak(name));
      n.style.color = nameColor(name);
    }
    m.append(' ');
    el('span', 'text', m, text);
    while (this.chatList.childElementCount > 36) this.chatList.firstElementChild.remove();
    this.chatNeu = true;
  }

  /**
   * Neueste Nachricht unten, und nur ganze Nachrichten zeigen: was oben aus dem Chat geschoben wird, verschwindet
   * ganz, statt angeschnitten unter der Kopfzeile zu hängen.
   */
  trimChat() {
    emojisJetzt();
    const list = this.chatList;
    list.scrollTop = list.scrollHeight;
    if (!list.clientHeight) return;
    // Die neueste verschwindet nie: Ist sie allein schon höher als das Fenster (Handy quer zeigt zwei Zeilen, die
    // Ansagen von James brauchen oft drei), wird sie auf die Zeilen gekürzt, die hineinpassen – sonst bliebe der
    // Chat leer. Jedes Mal neu gemessen, weil sich das Fenster beim Drehen des Handys ändert.
    const last = list.lastElementChild;
    if (last) {
      last.classList.remove('cut');
      const cs = getComputedStyle(list);
      const room = list.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (last.offsetHeight > room + 0.5) {
        last.classList.add('cut');
        last.style.webkitLineClamp = Math.max(1, Math.floor(room / parseFloat(getComputedStyle(last).lineHeight)));
      }
      list.scrollTop = list.scrollHeight;
    }
    const top = list.getBoundingClientRect().top - 0.5;
    for (const m of list.children) m.classList.toggle('gone', m.getBoundingClientRect().top < top);
  }

  // --- Hinweise (Streifen oben) --------------------------------------------------------
  /**
   * Ein Hinweis: eine kleine Reihe unter der Navi-Zeile, einer nach dem anderen (Reihenfolge und Dauer: NOTICE).
   * kind: info | good | warn | bad · key: Ein neuer Hinweis mit demselben Schlüssel ersetzt den alten sofort, auch den
   * gerade gezeigten – für Meldungen, die ein Zustand sind und keine Schlange (etwa was das Navi zum Ziel sagt).
   * frist: Er gilt nur jetzt (game/frist.js FRIST), geht darum vor und wartet höchstens so viele Sekunden. sofort: Er löst
   * den gezeigten so schnell ab wie Dringendes. steht: Er ist ein Angebot und steht bis zum Ende der Frist; verdrängt ihn
   * vorher etwas, kommt er danach wieder. wortlaut: Text vor dem ersten Anzeigen noch einmal bestimmen
   * (etwa den Abstand zum Automaten). Bei null entfällt der Hinweis.
   * Rückgabe: { drop() } nimmt ihn vorzeitig weg, ob er wartet oder steht; t ist, wie lange er steht, hold, wie lange
   * ihn nur Dringendes ablöst (beides lässt sich setzen), gone, ob er schon weg ist.
   */
  toast(text, kind = 'info', key = '', parts = null, { frist = 0, sofort = false, steht = false, wortlaut = null } = {}) {
    const n = { text, kind, key, parts, frist, sofort, steht, wortlaut, t: NOTICE.read, hold: 0, age: 0, wait: 0, gone: false, drop: () => this.dropNotice(n) };
    if (key) this.dropKey(key);
    einreihen(this.notices, n);
    // zu viele wartende Tipps: der älteste entfällt
    const tips = this.notices.filter((x) => !rang(x));
    if (tips.length > NOTICE.waiting) this.dropNotice(tips[0]);
    if (!this.notice) this.nextNotice();
    return n;
  }

  /** Nimmt einen Hinweis weg, ob er noch wartet oder schon steht. */
  dropNotice(n) {
    n.gone = true;
    const i = this.notices.indexOf(n);
    if (i >= 0) this.notices.splice(i, 1);
    if (this.notice === n) this.nextNotice();
  }

  /** Steht oben gerade ein Hinweis, oder wartet einer? (Die Mysterybox kommt erst, wenn dort nichts steht.) */
  noticeBusy() {
    return !!this.notice || this.notices.length > 0;
  }

  /** Nimmt alle Hinweise mit diesem Schlüssel weg. */
  dropKey(key) {
    for (const n of this.notices.filter((x) => x.key === key)) this.dropNotice(n);
    if (this.notice && this.notice.key === key) this.dropNotice(this.notice);
  }

  nextNotice(aktuell = null) {
    // Verfällt der nächste Hinweis, zählt wieder die Lesezeit vor seinem Nachfolger.
    // Ohne Nachfolger bleibt der aktuelle Hinweis für seine volle Zeit stehen.
    while (this.notices[0]?.wortlaut) {
      const tipp = this.notices[0];
      const text = tipp.wortlaut();
      if (text != null) {
        tipp.text = text;
        tipp.wortlaut = null;
        break;
      }
      this.notices.shift().gone = true;
      if (aktuell && aktuell.age < standzeit(aktuell, this.notices[0])) return;
    }
    const n = (this.notice = this.notices.shift() || null);
    this.noticeEl.textContent = '';
    if (!n) return;
    if (!n.parts) {
      el('div', 'toast toast-' + n.kind, this.noticeEl, n.text);
      return;
    }
    // in Teilen: [Text, Klasse] – etwa Einnahmen grün und Reparatur rot (Zeile der Runde, game.js payBill). Teile mit
    // Klasse bleiben beisammen (nowrap), die ohne sind Text zwischen ihnen: Nur dort darf die Zeile umbrechen.
    const box = el('div', 'toast toast-' + n.kind, this.noticeEl);
    for (const [text, cls] of n.parts) {
      if (cls) el('span', cls, box, text);
      else box.append(text);
    }
    // ist schon ein Teil allein breiter als der Kasten (kleines Handy), darf jeder umbrechen, statt herauszuragen
    if (box.scrollWidth > box.clientWidth) box.classList.add('teilbar');
  }

  tickNotices(dt) {
    for (const n of this.notices) n.wait += dt;
    // ein wartender Hinweis, der zu alt geworden ist, entfällt (meist wartet keiner: dann keine neue Liste je Bild)
    if (this.notices.length) this.notices = this.notices.filter((n) => urgent(n) || n.wait < (n.frist || NOTICE.stale) || ((n.gone = true), false));
    const n = this.notice;
    if (!n) return;
    // Hochkant nimmt der Untertitel im Kaufmenü kurz den Platz der Hinweise ein.
    // Lesezeit zählt nur sichtbar, Fristen laufen auch am Tresen weiter.
    if (this.hud.classList.contains('kauf-satz')) {
      if (n.frist && !urgent(n)) {
        n.wait += dt;
        if (n.wait + n.age >= n.frist) n.drop();
      }
      return;
    }
    n.age += dt;
    if (n.age < standzeit(n, this.notices[0])) return;
    this.nextNotice(n);
    if (this.notice === n) return;
    if (n.steht && n.wait + n.age < n.frist) {
      // Der wartende Hinweis ist jetzt dran. Erst danach das Angebot einreihen, auch wenn es früher abläuft.
      n.wait += n.age;
      n.age = 0;
      einreihen(this.notices, n);
      return;
    }
    n.gone = true;
  }

  /**
   * Das Navi hat ein neues Ziel, oder der Wagen ist angekommen: Die Navi-Zeile sagt es selbst und steht dafür kurz
   * hervorgehoben da. Sie zeigt immer das Ziel, das gerade gilt – ein neueres ersetzt das alte also sofort, und was
   * das Navi zum alten Ziel noch zu sagen hatte (Schlüssel 'navi'), verschwindet mit ihm.
   */
  naviNews() {
    this.newsT = NEWS;
    this.dropKey('navi');
    this.lastHud = 0;
  }

  // --- Untertitel (Streifen unten) ----------------------------------------------------
  /**
   * Jemand spricht: who = nomi | studio | durchsage | megafon, label = Zeile über dem Satz. Ein Untertitel kommt mit
   * seinem Satz aus der Warteschlange der Sprachausgabe (speech.js onStart) und geht mit ihm, wenn der abgebrochen
   * wird oder entfällt (onDrop, t = 0): Was dasteht, ist gesagt oder wird gerade gesagt. Der Neueste hat das Wort;
   * läuft die Zeit eines älteren noch (sein Nachklang), steht der danach wieder da.
   */
  /** Ein Untertitel für dur Sekunden; gibt die Zeile zurück (t = 0 nimmt sie wieder weg). */
  speak(who, text, dur, label = '') {
    const l = { who, text, label, t: dur, spricht: this.spricht };
    this.lines.push(l);
    this.showLine();
    return l;
  }

  /**
   * zeigen ruft speak für einen Satz der Sprachausgabe (speech.js beginne): Sein Untertitel steht mindestens, solange
   * spricht() gilt, und danach noch NACHKLANG Sekunden. Seine Dauer ist nur geschätzt. Netzstimmen beginnen bis zu fünf
   * Sekunden später und lesen mitunter langsamer. (Code-Audit 11 R73-A1, 24.12.2026: Der Untertitel „… Das neue Ziel lautet
   * Leuna.“ verschwand, bevor OMI den Ort gesagt hatte.)
   */
  zuSatz(zeigen, spricht) {
    this.spricht = spricht;
    try {
      zeigen();
    } finally {
      this.spricht = null;
    }
  }

  /** Die Restzeit der Untertitel (update). Solange eine Stimme spricht, bleibt ihrer stehen (zuSatz); t = 0 nimmt jeden weg. */
  tickLines(dt) {
    if (!this.lines.length) return;
    for (const l of this.lines) l.t = l.t > 0 && l.spricht?.() ? Math.max(l.t - dt, NACHKLANG) : l.t - dt;
    this.lines = this.lines.filter((l) => l.t > 0);
    this.showLine();
  }

  showLine() {
    // der jüngste Satz – außer einer mit top (der Ruf einer Folge BrunnenTV) lebt noch: der bleibt oben
    let l = this.lines[this.lines.length - 1];
    for (let i = this.lines.length - 1; i >= 0; i--) {
      if (this.lines[i].top) {
        l = this.lines[i];
        break;
      }
    }
    this.subEl.classList.toggle('hidden', !l);
    if (!l || l === this.line) return;
    this.line = l;
    this.subEl.className = 'sub-bar sub-' + l.who + (!l.label && l.text.length <= SHORT_LINE ? ' short' : '');
    this.subLabel.textContent = l.label;
    this.subText.textContent = l.text;
    // (ob er passt, misst update am Ende jedes Bilds: fitStrips)
  }

  /** Die Navi-Durchsage zu einem neuen Ziel (game.js say navi): OMIs Satz, groß und rot wie früher der Bieterbalken. */
  naviDurchsage(text, dur) {
    return this.speak('navi', text, Math.max(4, dur), 'Navi-Durchsage');
  }

  nomi(text, dur = 3) {
    return this.speak('nomi', text, Math.max(2.2, dur));
  }

  /** Mini Adam sagt selbst etwas, ohne Megafon (der Gruß zu Beginn jedes Streams): Mikrofon und sein Name (oder name). */
  adam(text, dur = 3, name = 'Mini Adam') {
    return this.speak('adam', '»' + text + '«', Math.max(2.2, dur), name);
  }

  /** Eine Durchsage des Sprachstudios, so groß wie die Navi-Durchsage (studio.js announce: „Keine Gebote mehr“). */
  studioDurchsage(text, dur) {
    return this.speak('navi', text, Math.max(4, dur), 'Sprachstudio');
  }

  /** Das Sprachstudio spricht: derselbe Untertitel-Platz wie bei OMI, aber klar als Sprachstudio erkennbar. */
  studio(text, dur = 3) {
    return this.speak('studio', text, Math.max(2.2, dur), 'Sprachstudio');
  }

  money(amount, label) {
    // eine Gutschrift auf einmal an Stelle von „Guthaben“; die nächste löst die vorige ab
    this.moneyPops.textContent = '';
    const p = el('span', 'money-pop ' + (amount >= 0 ? 'plus' : 'minus'), this.moneyPops, (amount >= 0 ? '+' : '−') + fmtCent(Math.abs(amount)));
    if (label) el('small', '', p, label);
    this.popAmount = amount;
    this.popNeu = true;
    this.moneySlot.classList.add('popping');
    // 1,9 s Spielzeit wie Foto und Rahmen: In der Pause bleibt sie stehen (Audit 9, Befund ZT7, 16.12.2026: mit
    // setTimeout lief die Gutschrift einer Spende kurz vor der Pause hinter dem Pausenmenü ab)
    this.moneyT = 1.9;
  }

  /**
   * Die stehende Gutschrift bleibt im Feld neben dem Guthaben: Passt sie nicht, fällt erst der Grund weg, dann bei
   * einem runden Betrag die Cent („+1.000 €“ – auf der Reise ist das Guthaben schnell fünfstellig und ein Gebot bis
   * 3.000 € hoch), zuletzt wird sie kleiner. Geprüft auch, wenn das Guthaben danach eine Stelle länger wird.
   */
  fitMoneyPop() {
    const p = this.moneyPops.firstChild;
    const fits = () => p.offsetWidth <= this.moneySlot.clientWidth;
    if (!p || fits()) return;
    const label = p.querySelector('small');
    if (label) {
      label.remove();
      if (fits()) return;
    }
    const v = Math.abs(this.popAmount);
    if (Number.isInteger(v)) {
      p.firstChild.nodeValue = (this.popAmount >= 0 ? '+' : '−') + fmtEuro(v);
      if (fits()) return;
    }
    p.classList.add('tight');
  }

  /**
   * Das Guthaben im HUD (Euro, mit Vorzeichen): in der Fahrt aus update, nach dem Ende einmal mit dem gebuchten Guthaben
   * (main.js finishRun). (Code-Audit 11 R57-A1, 20.12.2026: Im Ausklang bekommt das HUD kein Spiel mehr, und das Guthaben
   * blieb beim letzten Fahrbild stehen – vor dem, was end() noch bucht: die Schäden der laufenden Runde, der Strom eines
   * Ladestopps, das schon angesagte Geld. Werkstatt nach drei Remplern: „1.215,64 €“ im HUD, daneben „−1.350,00 €“,
   * im Abspann gleich danach „−134,36 €“.)
   */
  konto(konto) {
    const money = fmtKonto(konto);
    if (money === this.moneyRow.textContent) return;
    this.moneyRow.textContent = money;
    this.moneyRow.classList.toggle('minus', kontoMinus(konto));
    // ein längeres Guthaben lässt einer stehenden Gutschrift weniger Platz
    if (this.moneyPops.firstChild) this.popNeu = true;
  }

  /**
   * Neue Chatzeilen und Gutschriften messen, einmal am Ende jedes Bilds. Wer mitten im Bild misst, lässt den Browser die
   * ganze Anzeige sofort neu anordnen, und nach dem nächsten Text noch einmal: Bei einem Gebot (Gutschrift, James, Chat)
   * geschah das drei- bis fünfmal und kostete mehr als das Gebot selbst (#549). So reicht das eine Mal, das fürs Zeichnen
   * ohnehin nötig ist.
   */
  messen() {
    if (this.popNeu) this.fitMoneyPop();
    if (this.chatNeu) this.trimChat();
    this.popNeu = this.chatNeu = false;
  }

  clearMoneyPop() {
    this.moneyT = 0;
    this.moneyPops.textContent = '';
    this.moneySlot.classList.remove('popping');
  }

  /**
   * Pause (on) oder weiter: Die Bewegungen des HUD, die enden (CSS-Animationen mit Dauer: Gutschrift, Elsa und die
   * übrigen Rahmen, die Mysterybox, die vor ihrem Pling aufspringt), stehen wie ihre Restzeit in Spielzeit (update, in
   * der Pause mit 0) – sonst liefen sie auf der Wanduhr hinter dem Pausenmenü zu Ende. Was in der Pause erst beginnt
   * (der Hinweis zum Radio) und was nie endet (LIVE, Blinken), läuft weiter. (Code-Audit 11 R52-P1, 20.12.2026: Nach
   * 3 s Pause war die Gutschrift schon ausgeblendet, die gekaufte Elsa über den Bildschirm geflogen und die Mysterybox
   * offen – nach „Weiter“ standen ein leeres Feld statt „Guthaben“ und ein leerer Elsa-Rahmen noch ihre Restzeit da.)
   */
  anhalten(on) {
    if (on) {
      const alle = typeof this.hud.getAnimations === 'function' ? this.hud.getAnimations({ subtree: true }) : [];
      for (const a of alle) {
        if (a.playState !== 'running' || this.angehalten.includes(a)) continue;
        const ende = a.effect && typeof a.effect.getComputedTiming === 'function' ? a.effect.getComputedTiming().endTime : Infinity;
        if (!Number.isFinite(ende)) continue;
        a.pause();
        this.angehalten.push(a);
      }
      return;
    }
    if (!this.angehalten.length) return;
    // (nur, was noch angehalten ist: Ein Element, das in der Pause wegging, hat seine Animation verloren – play() finge
    // sie von vorn an)
    for (const a of this.angehalten) if (a.playState === 'paused') a.play();
    this.angehalten = [];
  }

  /** Eine gekaufte Sprachdurchsage: Mikrofon, Stimme und Spender über dem vorgelesenen Satz. */
  durchsage(voiceLabel, text, dur, buyer) {
    return this.speak('durchsage', '»' + text + '«', clamp(dur, 3, 14), `${voiceLabel} · Sprachdurchsage von ${buyer}`);
  }

  /**
   * Durchsage durchs Megafon: ein Wunsch, den der Wagen gerade ausruft (buyer), oder mit label Mini Adam selbst
   * (BrunnenTV) – auch das ist gesprochen und steht deshalb hier.
   */
  megafon(text, dur, buyer, label = 'Megafon-Wunsch von ' + buyer) {
    return this.speak('megafon', '»' + text + '«', clamp(dur, 3, 14), label);
  }

  /**
   * BrunnenTV am Navi-Ziel: die Bauchbinde der Folge n aus dem Ort name, unten im Bild wie im Fernsehen –
   * der Brunnen in der Bildmitte bleibt zu sehen. Solange die Folge läuft, trägt der Streifen .tv: Die Bauchbinde
   * steht dann über dem Untertitel (hochkant unter ihm, style.css .wertung-streifen), statt zu warten, bis keiner mehr
   * spricht (in der Folge spricht fast immer jemand). n = 0 blendet sie aus.
   */
  brunnenTV(n, name = '', rubrik = '', logo = '') {
    this.tvEl.classList.toggle('hidden', !n);
    this.tvEl.parentElement.classList.toggle('tv', !!n);
    if (!n) return;
    this.tvLogo.textContent = logo || 'BrunnenTV';
    this.tvEpisode.textContent = 'Folge ' + fmtNum(n);
    this.tvPlace.textContent = 'Heute ' + vorOrt('aus', name);
    this.tvRubrik.textContent = rubrik;
    this.tvEl.classList.remove('pop');
    void this.tvEl.offsetWidth;
    this.tvEl.classList.add('pop');
  }

  /**
   * Herr Schönnbruns Wertung (game/wertung.js) am rechten Rand unter dem Chat, in kleinen Fenstern in der Ecke unten
   * rechts oder hochkant über dem Untertitel (sicht.js wertungPlatz), solange die Folge läuft (der Wagen steht): Zeile
   * für Zeile Spritzhöhe, Strahlen, Symmetrie, Licht, Regenbogen, Gold, Breite und Tiefe der Anlage, nach titelIn
   * Sekunden die Gesamtwertung „x von 10“ und die Stufe. w = null blendet sie aus.
   */
  wertung(w, titelIn = 1.4) {
    const box = this.wertungEl;
    box.textContent = '';
    box.classList.toggle('hidden', !w);
    if (!w) return;
    const head = el('div', 'wertung-head', box);
    el('span', 'wertung-logo', head, '⛲ Herr Schönnbruns Wertung');
    const list = el('div', 'wertung-rows', box);
    w.zeilen.forEach((z, i) => {
      const row = el('div', 'wertung-row' + (z.name === 'Regenbogen' && w.regenbogen ? ' bogen' : ''), list);
      row.style.animationDelay = (0.15 + i * 0.22).toFixed(2) + 's';
      el('span', 'wertung-icon', row, z.icon);
      el('span', 'wertung-name', row, z.name);
      el('span', 'wertung-wert', row, z.wert);
      if (z.punkte !== null) {
        const bar = el('span', 'wertung-bar', row);
        el('i', '', bar).style.width = Math.round(z.punkte * 10) + '%';
      }
    });
    const foot = el('div', 'wertung-fazit' + (w.stufe.key === 'vip' && w.zustand === 'an' ? ' vip' : ''), box);
    foot.style.animationDelay = Math.max(0.15 + w.zeilen.length * 0.22, titelIn).toFixed(2) + 's';
    el('span', 'wertung-note', foot, `${w.gesamt} von 10`);
    el('span', 'wertung-titel', foot, w.titel);
    return box;
  }

  /** Rubriken (rubriken.js): Der Brunnen antwortet oder nimmt die Münze – er plätschert, der Untertitel schreibt es. */
  brunnenAntwort(text, dur, label = 'Der Brunnen antwortet') {
    return this.speak('quelle', text, Math.max(1.2, dur), label);
  }

  /** Funkloch: Der Stream ist weg. Das (text) steht im Chat-Feld, wo er fehlt – ist der Chat abgeschaltet, als Hinweis. */
  funkloch(on, text = FUNKLOCH) {
    this.funklochText.textContent = text;
    this.funklochEl.classList.toggle('hidden', !on);
    this.chatEl.classList.toggle('funk', on);
    this.liveBadge.classList.toggle('offline', on);
    this.liveBadge.textContent = on ? '● OFFLINE' : '● LIVE';
    if (on && !this.chatOn) this.toast('📡 ' + text, 'info', 'funk');
    else this.dropKey('funk');
  }

  damage() {
    this.damageEl.parentNode.classList.remove('shake');
    void this.damageEl.offsetWidth;
    this.damageEl.parentNode.classList.add('shake');
  }

  /**
   * Die Jobliste am Rand. stand (fivejobs.js, StreamPart fiveStand): wette (Mini Adam hat das Format ausgerufen),
   * Kanalpunkte auf „Ja“ in Prozent, over (entschieden: alle geschafft oder der Stream ist vorbei), alle.
   */
  jobs(list, stand = null) {
    this.jobsEl.textContent = '';
    const all = list.length > 0 && list.every((j) => j.done);
    const kopf = el('div', 'jobs-kopf', this.jobsEl);
    el('span', 'jobs-title' + (all ? ' all' : ''), kopf, all ? '🏆 Alle 5 Jobs erledigt!' : 'You had 5 Jobs');
    this.jobsUhrEl = el('span', 'jobs-uhr', kopf);
    this.jobsUhr(stand);
    for (const j of list) {
      const fresh = j.done && this.jobFresh && this.jobFresh.text === j.text;
      const r = el('div', 'job' + (j.done ? ' done' : j.failed ? ' failed' : '') + (fresh ? ' fresh' : ''), this.jobsEl);
      el('span', 'job-box', r, j.done ? '✔' : j.failed ? '✗' : '');
      el('span', 'job-text', r, seiten(j.text)); // („linke Spur“ ist im Linksverkehr im Bild die rechte)
      if (!j.done && j.progress > 0) {
        const b = el('span', 'job-bar', r);
        el('span', 'job-fill', b).style.width = Math.round(j.progress * 100) + '%';
      }
    }
  }

  /**
   * Die Kanalpunkte-Wette im Kopf der Jobliste, in derselben Zeile wie die Überschrift (stand wie bei jobs; ohne ihn
   * oder vor Mini Adams Ausruf bleibt sie leer): „🎲 38 %“ – der Anteil der Kanalpunkte, die auf „Ja“ stehen; ist sie
   * entschieden, „🎲 Ja“ (alle fünf geschafft) oder „🎲 Nein“. Eine Uhr gibt es nicht: Die Frist ist der Stream.
   */
  jobsUhr(stand) {
    if (!this.jobsUhrEl) return;
    const wette = !stand || !stand.wette ? '' : !stand.over ? `🎲 ${stand.ja} %` : stand.alle ? '🎲 Ja' : '🎲 Nein';
    this.jobsUhrEl.textContent = wette;
    this.jobsUhrEl.title = wette ? `Kanalpunkte-Wette: Schafft Mini Adam alle 5 Jobs in diesem Stream? ${stand.ja} % auf „Ja“` : '';
  }

  /**
   * Die laufende Spontan-Wette (row: { text, progress 0..1, left: Sekunden oder null, bis: ihre Frist auf der Reiseuhr,
   * dann sind es deren Sekunden }) oder keine (null). Kurz vor Schluss leuchtet die Restzeit.
   */
  wette(row) {
    const e = this.wetteEl;
    e.textContent = '';
    e.classList.toggle('on', !!row);
    if (!row) return;
    const top = el('div', 'wette-top', e);
    el('span', 'wette-text', top, row.text);
    if (row.left !== null) el('span', 'wette-left' + (row.left <= (row.bis ? 60 : 10) ? ' eng' : ''), top, row.bis || `${row.left} s`);
    const b = el('span', 'job-bar wette-bar', e);
    el('span', 'job-fill', b).style.width = Math.round(row.progress * 100) + '%';
  }

  /**
   * Ein Job ist erledigt (ohne text: alle fünf). Das steht in der Jobliste: Die Zeile leuchtet kurz, sind alle
   * erledigt, sagt es ihre Überschrift. Wo die Liste nicht zu sehen ist (Handy), kommt stattdessen ein Hinweis.
   */
  jobDone(text) {
    if (text) this.jobFresh = { text, t: 4 };
    if (!this.jobsEl.offsetParent) this.toast(text ? `✅ Job erledigt: ${seiten(text)}` : '🏆 Alle 5 Jobs erledigt!', 'good');
  }

  /** Rahmen-Einblendung (wie im Live-Bereich gekauft). */
  rahmen(r, buyer) {
    // einer zur Zeit: Ein neuer Rahmen löst einen ab, der noch im Bild ist (zwei Abdeckungen gibt es nie zugleich)
    for (const old of this.rahmenList) old.el.remove();
    this.rahmenList.length = 0;
    const layer = el('div', 'rahmen rahmen-' + r.id, this.rahmenEl);
    const caption = el('div', 'rahmen-caption', layer, `${wortBreak(r.name)} · ${fmtCent(r.price)} von ${nameBreak(buyer)}`);
    caption.title = r.name;
    const emoji = RAHMEN_EMOJI[r.id];
    if (emoji) {
      const n = 22;
      for (const side of ['top', 'bottom', 'left', 'right']) {
        const strip = el('div', 'strip strip-' + side, layer);
        for (let i = 0; i < n; i++) el('span', '', strip, emoji);
      }
      if (r.id === 'kuerbis') layer.classList.add('corner-only');
    } else if (r.id === 'pappkarton') {
      const pile = el('div', 'boxes', layer);
      for (let i = 0; i < 26; i++) {
        const b = el('span', 'box', pile, '');
        b.style.left = (i % 13) * 7.8 + (i >= 13 ? 3.5 : 0) + '%';
        b.style.bottom = (i >= 13 ? 11 : 0) + OPTIK.random() * 2 + '%';
        b.style.transform = `rotate(${(OPTIK.random() - 0.5) * 16}deg)`;
        b.style.animationDelay = (i * 0.05).toFixed(2) + 's';
      }
    } else if (r.id === 'haelfte') {
      const side = OPTIK.random() < 0.5 ? 'left' : 'right';
      el('div', 'half half-' + side, layer, 'Bildhälfte abgedeckt');
    } else if (r.id === 'elsa') {
      el('div', 'elsa-fly', layer, '');
    } else if (r.id === 'lego') {
      for (const side of ['top', 'bottom', 'left', 'right']) {
        const strip = el('div', 'strip lego strip-' + side, layer);
        for (let i = 0; i < 18; i++) el('span', 'brick b' + (i % 4), strip, '');
      }
    } else if (r.id === 'briefmarken') {
      el('div', 'stamp-frame', layer, '');
    } else if (r.id === 'keinerechte') {
      for (const side of ['top', 'bottom', 'left', 'right']) {
        const strip = el('div', 'strip norights strip-' + side, layer);
        const n = side === 'top' || side === 'bottom' ? 6 : 3;
        for (let i = 0; i < n; i++) el('span', '', strip, '© Keine Rechte');
      }
    }
    // Lego-Steine dehnen sich selbst auf die Streifenlänge, der Kürbis steht allein in der Ecke
    if (!layer.classList.contains('corner-only')) for (const s of layer.querySelectorAll('.strip:not(.lego)')) fitStrip(s);
    this.rahmenList.push({ el: layer, t: r.dur });
    this.rahmenFrei();
  }

  /**
   * Die Schrift eines Rahmens („© Keine Rechte“) weicht dem HUD aus: Ein Schriftzug, den ein Feld des HUD (Info-Feld,
   * Navi-Zeile, Live-Chat, Wertung, Untertitel, Facecam, die Knöpfe auf dem Handy …, RAHMEN_DECKT) auch nur teilweise
   * verdecken würde, steht
   * nicht da – der Streifen bleibt dort schwarz. In jedem Bild nachgesehen, höchstens alle RAHMEN_FREI_DT Sekunden: Der
   * Chat wächst, die Navi-Zeile ändert ihren Text. (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11
   * R32-Antwort-v, auf R30-welt Frage 2: Navi-Zeile und Live-Chat lagen über dem oberen Streifen, zu lesen war
   * „Keine Recht“.)
   */
  rahmenFrei() {
    this.rahmenFreiT = RAHMEN_FREI_DT;
    const spans = this.rahmenEl.querySelectorAll('.strip.norights > span');
    if (!spans.length) return;
    const boxes = [];
    for (const e of document.querySelectorAll(RAHMEN_DECKT)) {
      if (e.closest('.hidden') || this.rahmenEl.contains(e)) continue;
      const b = e.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) boxes.push(b);
    }
    for (const s of spans) {
      s.classList.remove('verdeckt');
      const r = s.getBoundingClientRect();
      s.classList.toggle('verdeckt', boxes.some((b) => b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top));
    }
  }

  /**
   * Ein Foto als Polaroid einblenden (dataUrl null: nur die Karte) und in seine Reihe legen: Der Abspann zeigt die letzten
   * drei; ältere (je 30–40 KB) nicht den ganzen Stream lang aufheben. foto: { url, alt, … }, was der Abspann dazu braucht.
   */
  polaroid(reihe, foto, cap, sub) {
    this.photoEl.textContent = '';
    if (foto.url) {
      const img = el('img', '', this.photoEl);
      img.src = foto.url;
      img.alt = foto.alt;
      reihe.push(foto);
      if (reihe.length > 3) reihe.shift();
    }
    el('div', 'photo-cap', this.photoEl, cap);
    el('div', 'photo-sub', this.photoEl, sub);
    this.photoEl.classList.remove('hidden');
    this.photoT = 6;
  }

  /** Das Blitzerfoto. */
  photo(url, kmh, clock) {
    this.polaroid(this.photos, { url, alt: 'Blitzerfoto', kmh, clock }, `📸 ${kmh} km/h · ${clock} Uhr`, 'Das Foto kommt in einen Rahmen.');
  }

  /** Das Beweisfoto von einem gefundenen Schild (main/beweisfoto.js): titel, was gefunden ist, und wo. */
  beweisfoto(url, titel, ort) {
    // (eine Zeile von höchstens 31 Zeichen, wie unter dem Blitzerfoto: „Bad Homburg vor der Höhe“ steht allein da)
    const wo = 'Gefunden ' + vorOrt('in', ort);
    this.polaroid(this.beweise, { url, alt: titel, ort }, '📸 ' + titel, wo.length > 31 ? ort : wo);
  }

  /** Das Selfie vor der Großfamilie (main/selfie.js): titel und eine Zeile darunter. */
  selfie(url, titel, zeile, ort) {
    this.polaroid(this.selfies, { url, alt: titel, ort }, '🤳 ' + titel, zeile);
  }

  cameraLabel(text) {
    this.cameraHint.textContent = text;
    this.cameraHint.classList.remove('hidden');
    // 1,6 s Spielzeit, in der Pause steht sie (Audit 9, Befund ZT7)
    this.camT = 1.6;
  }

  // --- pro Bild ------------------------------------------------------------------------
  /** Die ganze Sekunde wechselt im selben Bild wie im Auto. Die Freigabe selbst bestimmt immer das Spiel. */
  zeigeSpur(g, rest) {
    this.spurAngezeigt = rest;
    // linke Spur: Der Balken erscheint mit der Freischaltung und zählt herunter; in den letzten zehn Sekunden warnt er
    const L = g.left;
    this.leftLaneEl.classList.toggle('hidden', !L.open);
    if (L.open) {
      const inLane = g.player.inLeftLane;
      const warn = L.timer < 10;
      const secs = rest + ' s';
      const lt = this.leftLaneText;
      const sign = warn ? '⏳ ' : '⬅️ ';
      const brief = sign + (inLane ? 'Links · ' : 'Spur frei · ') + secs;
      // der Balken bleibt einzeilig: Teilt er die Reihe mit der Navi-Ansage oder passt der Satz nicht hinein (schmaler
      // Balken auf dem Handy), steht nur das Wichtigste da
      const shared = this.turnEl.offsetWidth > 0;
      this.leftLaneEl.classList.toggle('chip', shared);
      const text = seiten(shared ? brief : sign + (inLane ? 'Du fährst links · noch ' : 'Linke Spur frei · noch ') + secs);
      if (lt.textContent !== text) lt.textContent = text;
      if (!shared && lt.scrollWidth > lt.clientWidth + 1) lt.textContent = seiten(brief);
      this.leftLaneEl.classList.toggle('active', inLane);
      this.leftLaneEl.classList.toggle('warn', warn);
    }
  }

  /** Tempo im HUD (ganze km/h, siehe tachoKmh); nur bei einer neuen Zahl in den DOM. */
  showKmh(kmh) {
    if (kmh === this.kmhShown) return;
    this.kmhShown = kmh;
    this.speedEl.textContent = kmh + ' km/h';
  }

  /**
   * g: das laufende Spiel (sonst null); tacho: die Zahl des Tachos, wie sie main.js mit hudTacho bestimmt (null: das HUD
   * rechnet sie selbst aus g, oder sie bleibt stehen).
   */
  update(dt, g, tacho = null) {
    this.stelle(dt, g, tacho);
    this.messen();
  }

  stelle(dt, g, tacho) {
    // Zeitgesteuerte Elemente
    this.tickNotices(dt);
    this.tickLines(dt);
    if (this.newsT > 0) this.newsT -= dt;
    if (this.jobFresh && (this.jobFresh.t -= dt) <= 0) {
      this.jobFresh = null;
      this.jobsEl.querySelector('.job.fresh')?.classList.remove('fresh');
    }
    if (this.photoT > 0) {
      this.photoT -= dt;
      if (this.photoT <= 0) this.photoEl.classList.add('hidden');
    }
    if (this.moneyT > 0 && (this.moneyT -= dt) <= 0) this.clearMoneyPop();
    if (this.camT > 0 && (this.camT -= dt) <= 0) this.cameraHint.classList.add('hidden');
    for (const r of this.rahmenList) {
      r.t -= dt;
      if (r.t < 0.6) r.el.classList.add('out');
      if (r.t <= 0) r.el.remove();
    }
    if (this.rahmenList.length) this.rahmenList = this.rahmenList.filter((r) => r.t > 0);
    if (this.rahmenList.length && (this.rahmenFreiT -= dt) <= 0) this.rahmenFrei();
    this.tickRad(dt, g);
    this.automatentafel.update(g?.kaugummi?.tafel() ?? null);
    const kauf = g?.markt?.tafel() ?? null;
    this.kauftafel.update(kauf);
    // Am Tresen liegen die Waren unmittelbar über der Tafel. Erlebnisse (eigene Texte) haben keine Auslage.
    const oben = !!kauf && !kauf.texte && this.lines.length > 0 && this.hud.classList.contains('tafel-streifen');
    if (oben !== this.hud.classList.contains('kauf-satz')) {
      this.hud.classList.toggle('kauf-satz', oben);
      this.layout(); // Das Infofeld rückt mit, seine Unterkante bestimmt den Platz des Satzes.
    }

    // Die Uhr der Reise neben LIVE: dieselbe wie auf dem Mittelbildschirm (Game.clock) – an ihr hängen die Ankunftszeit und „Sendezeit … (bis … Uhr)“ am Ende. Sie springt in jedem Bild
    // mit um, nicht erst mit den übrigen Zahlen: Auf geraffter Straße läuft sie schnell, und zwei Uhren, die eine
    // Zehntelsekunde lang verschiedene Minuten zeigen, fallen auf.
    if (g) {
      const uhr = fmtClock(g.clock) + '\u202fUhr';
      if (uhr !== this.timeText) this.timeEl.textContent = this.timeText = uhr;
    }
    // Tempo: Zeichnet der Mittelbildschirm (tacho = seine Zahl), wechselt es im selben Bild wie dort; im Ausklang nach
    // dem Stream (ohne g) ist tacho das Tempo des ausrollenden Wagens (hudTacho)
    if (tacho !== null) this.showKmh(tacho);
    // Zahlen nur 10× pro Sekunde
    this.lastHud -= dt;
    if (g?.left) {
      const s = this.screen;
      const sek = s && (s.live || s.hudOut) ? s.spurSek : null;
      const rest = g.left.open ? sek ?? Math.ceil(g.left.timer) : 0;
      if (this.lastHud <= 0 || rest !== this.spurAngezeigt) this.zeigeSpur(g, rest);
    }
    if (this.lastHud > 0 || !g) {
      this.fitStrips();
      return;
    }
    this.lastHud = 0.1;
    const p = g.player;
    this.viewersEl.textContent = '👁 ' + fmtNum(Math.round(g.viewers));
    // nach dem Höhepunkt einer Szene (Game.hoehepunkt) leuchtet die Zahl, solange sie steigt
    this.viewersEl.classList.toggle('up', g.viewersUpT > g.t);
    // der Kilometerzähler der Fahrt in Reisekilometern, mit dem Rekord (Game.odometer)
    const odo = g.odometer;
    const strecke = (m) => fmtOdo(m / 1000);
    this.distEl.textContent = strecke(odo);
    const best = g.save.best.reise || 0;
    this.recordEl.textContent = odo > best && best > 0 ? '🏆 neuer Rekord!' : best > 0 ? 'Rekord ' + strecke(best) : '';
    this.recordEl.classList.toggle('record', odo > best && best > 0);
    if (tacho === null) this.showKmh(tachoKmh(p.kmh));
    // Guthaben: das gespeicherte aus den Streams davor (save.wallet) und die Kasse dieses Streams zusammen, so viel hätte
    // Mini Adam, endete der Stream jetzt (am Ende bucht main.js die Kasse ins gespeicherte; dann zeigt das HUD nichts
    // mehr an). Schäden, Bußgelder und Ladestrom können es ins Minus bringen: dann mit Minuszeichen in der Farbe der Abzüge
    this.konto(kontoStand(g.save.wallet, g.money));
    // Rekuperation lädt gerade (Gas losgelassen, game/player.js REGEN): ein Blitz hinter der Zahl, der Balken leuchtet auf
    const regen = p.regenA > 0.3 && !p.empty;
    this.batteryEl.textContent = Math.round(p.battery) + (regen ? ' % ⚡' : ' %');
    this.batteryFill.style.width = clamp(p.battery, 0, 100) + '%';
    this.batteryFill.className = 'battery-fill' + (p.battery < 15 ? ' low' : p.battery < 30 ? ' mid' : '') + (regen ? ' regen' : '');
    if (g.akku) this.showAkkuCard(g.akku.card());
    this.dmgBadge.update(p.damage);
    this.cruiseBadge.update(p);
    if (g.left.open) this.leftLaneFill.style.width = clamp(g.left.timer / (g.left.dur || 60), 0, 1) * 100 + '%';
    // Navi-Zeile: Ziel, Entfernung, Gebot und Bieter. Das Ziel ist ein echter Ort, die Entfernung steht da wie auf dem
    // Kärtchen im Auto (nv.distance), und zwischen Ankunft und erstem Gebot sagt die Zeile das.
    // Ein neues Ziel und die Ankunft sagt sie selbst an (naviNews) – so hängt die Nachricht nie hinter dem Navi her.
    const nv = g.navi;
    const news = this.newsT > 0;
    const t = nv.shown;
    // („Neues Ziel“ nur für das Ziel, das das Navi gerade ansteuert: Am Brunnen eines Zwischenstopps nennt die Zeile das
    // Ziel der Runde, haupt – das ist nicht neu. Code-Audit 11 R35-N1: Seit R30-W1 hieß es dort mit der Ankunft am
    // Brunnen 3,6 s lang „📍 Neues Ziel: <Ziel der Runde>“, während die Folge begann.)
    const pin = news && t === nv.target ? '📍 Neues Ziel: ' : '📍 ';
    let target;
    let short = '';
    let km = '';
    let bid;
    let join = '\u00a0· ';
    if (t) {
      target = pin + (t.goal ?? t.name);
      // (geboten wird in Zehnern: ganze Euro, „Gebot 1.250 € von …“; nach einem Cent mehr mit Cent wie auf dem
      // Mittelbildschirm: navi.gebotText)
      bid = `Gebot ${nv.gebotText} von ${nv.bidder}`;
      // (auf dem Weg zum Brunnen eines Zwischenstopps steht statt des Gebots „Zwischenstopp“: Den Brunnen hat der Chat
      // gewählt, das Gebot gilt dem Ziel der Runde – „📍 Engelsbrunnen, Fulda · 164 km · Gebot 330,01 € von vera.y“ las
      // sich, als hätte vera.y für Fulda geboten. Entscheidung des Eigentümers 20.12.2026 zu Code-Audit 11 R35, Frage 2:
      // „‚Zwischenstopp‘ statt Gebot“. Am Brunnen selbst nennt die Zeile wieder das Ziel der Runde samt Gebot, R30-W1.)
      if (g.zwischen && t === g.zwischen.t && t === nv.target) bid = ZWISCHEN_ZEILE;
      // (das Ziel ist ein Brunnen, „Frankoniabrunnen, Würzburg“; wo das nicht passt, steht nur der Ort da – mit seinem
      // ganzen Namen: „Frankfurt“ ist nicht „Frankfurt (Oder)“)
      [km, short] = [nv.distance, pin + t.name];
    } else {
      [target, bid, join] = splitWait(nv.waitLine);
      if (nv.reached) short = '📍 Ziel erreicht: ' + nv.reached.name;
    }
    this.naviEl.classList.toggle('news', news);
    const line = target + '|' + km + '|' + bid + '|' + this.naviMax;
    if (line !== this.naviShown) {
      this.naviShown = line;
      this.naviEl.classList.remove('wrap');
      this.naviTarget.textContent = target;
      this.naviKm.textContent = km && '\u00a0· ' + km;
      this.naviBid.textContent = bid && join + bid;
      // passt die ganze Zeile nicht zwischen Info-Feld und Chat, rückt ihre zweite Hälfte (das Gebot) in eine zweite
      // Reihe; reicht die erste dann immer noch nicht für den Zielnamen, steht sein kurzer da (wie auf den
      // Schilderbrücken) – erst danach wird gekürzt (…), und die Entfernung bleibt immer stehen
      const max = (this.naviMax || 760) - 30;
      const first = () => this.naviTarget.scrollWidth + this.naviKm.scrollWidth;
      if (bid && first() + this.naviBid.scrollWidth > max) {
        this.naviEl.classList.add('wrap');
        this.naviBid.textContent = bid;
        if (short && first() > max) this.naviTarget.textContent = short;
        // (ein neues Ziel zeigt auch der goldene Rahmen an: Bleibt neben „Neues Ziel:“ kein Platz für den Namen, steht nur
        // er da. Auf Handys quer hieß es sonst 3,6 s lang „📍 Neues Ziel: … · 7.035 km“, Code-Audit 11 R84-A193)
        if (news && t && first() > max) this.naviTarget.textContent = '📍 ' + t.name;
      }
      this.naviOrt = t && this.naviTarget.textContent === '📍 ' + t.name ? t.name : '';
    }
    this.fitStrips();
  }
}

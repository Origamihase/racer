// Spielstand im Browser (localStorage). Alles in try/catch, falls Speicher gesperrt ist.
import { START_MINUTEN } from './game/tageszeit.js';
import { JAHRESZEITEN } from './world/jahreszeit.js';
import { cleanStamm } from './game/stamm.js';
import { cleanHeft } from './game/kaugummiheft.js';
import { cleanFanclub } from './game/spezialfolgen.js';
const KEY = 'mini-adam-tesla-navi-v1';
/** Schlüssel des Spielstands (main.js hört auf Änderungen aus anderen Tabs). */
export const SAVE_KEY = KEY;
/**
 * Zwei Tabs (Audit 3, Befund 7): Jeder Zwischenstand trägt die Kennung seines Tabs (tab) und seine Zeit (at, ms), dazu
 * den Beginn seines Streams (since, ms): Startet ein Tab einen Stream, endet der ältere in einem anderen Tab, nie der
 * neuere. Ob die Seite eines Zwischenstands noch läuft, sagt eine Web-Locks-Sperre je Tab (src/main/tabs.js); nur ohne
 * Web Locks (Safari vor 15.4) gilt die alte Zeitregel: Ist er jünger als PENDING_LIVE_MS, läuft der Stream in jenem Tab
 * noch (livePending). gone: Die Seite hat ihn beim Verlassen geschrieben (pagehide), sie läuft nicht mehr.
 */
export const PENDING_LIVE_MS = 45000;

/**
 * Was ein anderer Tab von einem Stream schon gebucht hat (Audit 9, Befunde ZS1/ZT1, ZS6/ZT3, 16.12.2026): Wer einen
 * fremden Zwischenstand bucht (settlePending), merkt sich hier je Stream (tab, since) die gebuchten Summen. Jede spätere
 * Buchung desselben Streams – der Tab selbst am Ende, oder ein weiterer Tab mit dessen späterem Zwischenstand – bucht
 * nur noch den Rest, und der Stream zählt einmal. So zählt kein Euro und kein Meter doppelt, wer auch immer zuerst
 * bucht und in welcher Reihenfolge die Tabs davon erfahren. Seit der Folge zu Audit 9 (17.12.2026) steht auch jeder
 * fertig gebuchte Stream hier (fin). Für abgeschlossene, abgemeldete und alte
 * Buchungen behält trimSettled je die jüngsten SETTLED_MAX. Für noch offene Seiten gilt OFFEN_MAX.
 */
export const SETTLED_MAX = 8;
const OFFEN_MAX = 500;

/** So viele zuletzt gehörte Durchsagen merkt sich der Spielstand (gehoert, rund 3 KB): etwa fünf Streams. */
export const GEHOERT_MAX = 400;

/**
 * So viele zuletzt geschriebene Chatzeilen merkt sich der Spielstand (chatspuren, je SPUR Zeichen, zusammen 12,5 KB): etwa
 * eine Stunde Chat. Mit vier Zeichen hatten vier Paare unter den rund 4.600 Sätzen dasselbe Merkmal: Stand der eine im Chat,
 * galt der andere auch als gesagt (Codex, 29.12.2026). Das Feld mit vier Zeichen hieß gelesen und fällt weg.
 */
export const GELESEN_MAX = 2500;
export const SPUR = 5;
/** So viele Gäste eines Erlebnisses merkt sich der Spielstand je Liste (gaesteDran): mehr, als es Discord-Fans gibt (data-discord.js DISCORD_NAMEN). */
export const GAESTE_MAX = 200;

export const DEFAULT_SAVE = {
  wallet: 0,
  upgrades: {},
  best: { earned: 0, viewers: 0, reise: 0 }, // reise: Rekord der Strecke eines Streams in Reisemetern
  stats: { runs: 0, naviReached: 0, crashes: 0, reiseKm: 0 },
  settings: { sound: true, speech: true, chat: true, facecam: true, quality: 'auto', jahreszeit: 'datum', startzeit: START_MINUTEN, volume: 0.8, radioVolume: 0.5, speechVolume: 1, effectsVolume: 1 },
  // besuchte Orte der großen Karte: Wiki-Name → Zahl der Besuche
  visits: {},
  // Orte, auf die je geboten wurde: Schlüssel des Orts → Zahl der Gebote, über alle Streams (game/gluecksrad.js: Aus ihnen
  // wählt das Glücksrad)
  geboten: {},
  // das gekaufte Megafon ist erstattet (refundMegafon): so viele Euro, einmal; 0: nichts erstattet
  megafonRefund: 0,
  // so viele erstattete Euro sagt der Titel noch an, bis zum ersten Besuch im Shop (megafonNoteSeen); 0: nichts
  megafonNote: 0,
  // BrunnenTV-Album der Reise (src/game/album.js): n = Nummer der letzten Folge, list = die Folgen (die jüngsten
  // ALBUM_MAX), orte, ziele und z = was die ganze Reise zählt (ALBUM_SUMME); die Bilder dazu stehen unter eigenem
  // Schlüssel (storePicture)
  album: { n: 0, list: [], orte: {}, ziele: {}, z: {} },
  // der laufende Stream, wie die Abrechnung ihn zuletzt gebucht hätte (interimStream, alle paar Sekunden und beim
  // Verlassen der Seite): Endet die Seite mitten im Stream (Tab zu, Absturz, Handy-Akku), bucht ihn der nächste Start
  // (settlePending); null: kein Stream offen
  pending: null,
  // gebuchte Streams (SETTLED_MAX): von anderen Tabs teilweise gebuchte (ihr Zwischenstand, at: seine Zeit) und fertig
  // abgerechnete (fin) – [{ tab, since, money, distance, naviReached, crashes, at?, lk?, gone?, fin? }]
  settled: [],
  // so viel änderte der zuletzt abgebrochene Stream am Guthaben (settlePending), bis zur nächsten Fahrt sagt es der Titel;
  // null: nichts
  streamNote: null,
  // Startort des letzten Streams (Schlüssel des Orts, game/starts.js); null: noch keiner (der erste beginnt in Erlensee)
  start: null,
  // Startort des nächsten Streams, schon gezogen oder auf der Karte gewählt (der Titel zeigt den Wagen dort); null: wird gezogen
  startNext: null,
  // Startorte, die in dieser Runde schon dran waren (erst wenn alle durch sind, kommt einer wieder)
  startsUsed: [],
  // Stammzuschauer (game/stamm.js): je Name Streams, Abo-Monate, gemeinsame Folgen, Orte und Brunnen
  stamm: {},
  // das Kaugummi-Heft (game/kaugummiheft.js): Ziehungen, Scambetrüge, Runden, Farben je Kammer, Automaten je Ort, Wetten
  kaugummi: { z: 0, s: 0, r: 0, w: 0, d: 0, f: {}, o: {}, v: {}, g: {} },
  // der 1. FC Brunnen-Fanclub (game/spezialfolgen.js): m Mitglieder, seit Folge (0: noch nicht gegründet), die letzten
  // Namen (sie tragen im Chat ihr Abzeichen)
  fanclub: { m: 0, seit: 0, namen: [] },
  // ein Jubiläum von BrunnenTV fiel aus (Brunnen ohne Wasser, Staffelfinale) und kommt in der nächsten Folge
  // (game/parts/spezial.js; Audit 8, Befund S5, 16.12.2026: vorher nur am Spiel, nach dem Neuladen verloren)
  jubelOffen: false,
  // Der Spieler hat schon einmal zum Mitleidskauf eingeparkt und dort im Menü etwas ausgesucht (game/marktkauf.js): Dann erklärt
  // das Sprachstudio beides nicht mehr (der Eigentümer, 27.12.2026)
  kannEinparken: false,
  kenntKaufmenue: false,
  // Wie oft er jedes Erlebnis schon hatte (data-erlebnisse.js, game/erlebnis.js): Beim nächsten Besuch geschieht etwas anderes
  erlebnisse: {},
  // Welche Fans schon zu Gast waren (Anzeigenamen; game/erlebnis.js), runde: in dieser Runde, zuletzt: beim letzten Besuch. In Speyer bekommt
  // jeder einmal einen Glückskeks, bevor jemand den zweiten bekommt. Zwei Tabs: Es gilt der Stand dessen, der ihn zuletzt geändert hat
  // (mergeSave, wie jedes einfache Feld)
  gaesteDran: { runde: [], zuletzt: [] },
  // Beginn des zuletzt begonnenen Streams (ms, Game.streamT; gedaechtnis.js stempelStream) – wie album.js addEpisode ihn
  // an jede seiner Folgen schreibt: So weiß das Sprachstudio beim nächsten Start, welche Folgen der letzte Stream hatte
  // (Audit 11 R5-K1, 19.12.2026); null: unbekannt (ein Stand von vorher – das Studio sagt dann nichts dazu). Zwei Tabs:
  // Hat einer ihn geändert, gilt seiner (mergeSave, wie jedes einfache Feld) – beide Streams sind dann ein letzter.
  letzterStream: null,
  // die zuletzt gehörten Sprachdurchsagen, die jüngste am Ende (game/durchsagen.js merkmal, höchstens GEHOERT_MAX): So
  // kommt auch im nächsten Stream zuerst, was lange nicht dran war. Zwei Tabs: Es gilt die Liste dessen, der sie zuletzt
  // geändert hat (mergeSave, wie jedes einfache Feld)
  gehoert: [],
  // die zuletzt geschriebenen Chatzeilen aus den Vorräten, die jüngste am Ende (Game.chatLine; je Zeile ein Merkmal von SPUR
  // Zeichen, höchstens GELESEN_MAX): So schreibt der Chat auch im nächsten Stream zuerst, was lange nicht dran war. Zwei
  // Tabs wie bei gehoert
  chatspuren: '',
  // Buchführung der Tabs (src/main/tabs.js; Folge zu Audit 9, 17.12.2026): era – die Zeit des Spielstands seit dem
  // letzten Zurücksetzen (resetSave gibt ihm eine neue Kennung; was ein Tab davor geändert hat, trägt er danach nicht
  // mehr nach); gone – die Zeiten, die Zurücksetzen abgelöst hat (die jüngste zuerst, höchstens GONE_MAX): Ein Stand
  // aus einer davon kommt von einem Tab, der das Zurücksetzen noch nicht kannte; vv – je Tab, wie viele seiner
  // Änderungen in diesem Stand stecken und bei welchem n er zuletzt eine schrieb ({ [tab]: [k, n] }); n – wie viele
  // Schreibvorgänge mit neuem Inhalt zu diesem Stand führten
  era: '',
  gone: [],
  vv: {},
  n: 0,
};

/** Ein gespeicherter Teil-Spielstand (best, stats, …) – oder nichts, wenn dort etwas anderes steht als ein Objekt. */
const part = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** Eine Liste von Gästen (gaesteDran): nur Namen, höchstens GAESTE_MAX. */
const cleanGaeste = (v) => (Array.isArray(v) ? v.filter((n) => typeof n === 'string' && n.length <= 60).slice(-GAESTE_MAX) : []);

/**
 * Zähler und Rekorde aus dem Speicher (Audit 11, Befund B2, 19.12.2026): Vorher wurden stats, best, visits und upgrades
 * nur als Objekt übernommen – stand dort ein Text (von Hand geändert, ein fremdes Werkzeug), verkettete der nächste
 * Stream statt zu addieren („5“ Streams + 1 = „51“), und der Text blieb im Spielstand. Jetzt gilt nur eine endliche
 * Zahl ≥ 0; ein Text, der eine ist („5“), als diese Zahl (nichts geht verloren), bei Zählern true als 1. Sonst gilt
 * bei den bekannten Feldern (def) der Standard; ein anderer Schlüssel fällt weg, wenn alle Werte Zähler sind (counters:
 * Besuche, Käufe), sonst bleibt er, wie er ist (ein neuerer Stand des Spiels hat ihn geschrieben).
 */
// (Zähler sind ganze Zahlen – Audit 11 R11-S2, 19.12.2026: Eine Stufe 1,5 stand im Shop als „undefined“ und ließ sich
// nicht kaufen, 2,5 Streams ließen das Sprachstudio beim Start werfen, und kein Stream begann. ganz: so abgerundet.)
const zahl = (v, stufe = false, ganz = false) => {
  const x = typeof v === 'string' && v.trim() !== '' ? Number(v) : stufe && v === true ? 1 : v;
  return Number.isFinite(x) && x >= 0 ? (ganz ? Math.floor(x) : x) : null;
};
/** Die Zähler in stats (ganze Zahlen; reiseKm nicht). */
const GANZ = new Set(['runs', 'naviReached', 'crashes']);
function cleanZahlen(raw, def, counters = false) {
  const out = { ...def };
  for (const [k, v] of Object.entries(part(raw))) {
    const x = zahl(v, counters, counters || (def === DEFAULT_SAVE.stats && GANZ.has(k)));
    if (x !== null) out[k] = x;
    else if (!(k in def) && !counters) out[k] = v;
  }
  return out;
}

/**
 * Felder aus der Zeit der klassischen Autobahn, die niemand mehr liest: der gewählte Modus, ob der Kameraschwenk
 * zum Start schon lief, Rekord und Kilometer der endlosen Strecke (best.distance, stats.totalKm) und die alten
 * Spur-Euro. Sie fallen beim Laden still weg (beim nächsten Speichern sind sie fort); Guthaben, Käufe, Album,
 * besuchte Orte, Einstellungen und die übrigen Rekorde bleiben.
 */
const RETIRED = { top: ['mode', 'seenIntro', 'edBesuche'], best: ['distance'], stats: ['totalKm', 'leftLaneEuro'] };

/**
 * Die Einstellungen aus dem Speicher: Jede bekannte Einstellung muss den richtigen Typ und einen erlaubten Wert haben
 * (sonst gilt der Standard, etwa bei volume: "laut" oder quality: 7). Unbekannte bleiben erhalten; die Fahr-Einstellungen
 * prüft driveSettings (src/ui/drive-settings.js) selbst.
 */
const SETTING_OK = {
  sound: (v) => typeof v === 'boolean',
  speech: (v) => typeof v === 'boolean',
  chat: (v) => typeof v === 'boolean',
  facecam: (v) => typeof v === 'boolean',
  jahreszeit: (v) => JAHRESZEITEN.includes(v),
  startzeit: (v) => Number.isInteger(v) && v >= 0 && v < 1440 && v % 60 === 0,
  quality: (v) => ['auto', 'hoch', 'mittel', 'niedrig'].includes(v),
  volume: (v) => Number.isFinite(v) && v >= 0 && v <= 1,
  radioVolume: (v) => Number.isFinite(v) && v >= 0 && v <= 1,
  speechVolume: (v) => Number.isFinite(v) && v >= 0 && v <= 1,
  effectsVolume: (v) => Number.isFinite(v) && v >= 0 && v <= 1,
};
export function cleanSettings(raw) {
  const s = { ...DEFAULT_SAVE.settings, ...part(raw) };
  for (const [k, ok] of Object.entries(SETTING_OK)) if (!ok(s[k])) s[k] = DEFAULT_SAVE.settings[k];
  return s;
}

/**
 * Ein Spielstand, der sich nicht lesen ließ (Audit 4, Befund 7): Früher begann das Spiel dann leer, und das nächste
 * Speichern überschrieb den alten für immer. Jetzt liegt sein Text vorher unter BROKEN_KEY, und der Titel sagt es
 * in dieser Sitzung (saveRescued). Eine ältere Kopie dort wird nicht überschrieben: Die erste ist die wertvollste.
 * Jeder weitere unlesbare Stand kommt unter BROKEN_KEY_NEU (der jüngste ersetzt dort den vorigen), und der Titel nennt
 * den Schlüssel, unter dem die Kopie wirklich liegt (Audit 11, Befund B6, 19.12.2026: Er nannte immer BROKEN_KEY, wo
 * nur die erste Kopie lag, und der zweite unlesbare Stand wurde gleich überschrieben). Nimmt der Speicher die Kopie
 * nicht (voll), weichen erst Bilder des Albums wie in storeSave; nimmt er sie dann noch nicht, sagt der Titel genau das.
 */
export const BROKEN_KEY = KEY + '-kaputt';
export const BROKEN_KEY_NEU = KEY + '-kaputt-2';
/** null: In dieser Sitzung war kein Spielstand unlesbar; sonst { key }: dort liegt seine Kopie (null: keine, Speicher voll). */
let rescued = null;
/** Wurde beim Laden in dieser Sitzung ein unlesbarer Spielstand gefunden, und wo liegt seine Kopie? (siehe rescued) */
export const saveRescued = () => rescued;
const lies = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return undefined;
  }
};
function rescue(raw) {
  // (schon gesichert – dieselbe Seite lädt ihn noch einmal, oder sie konnte seither nicht speichern)
  // Nur eine nachweislich leere erste Ablage ist frei. Bei Lesefehler die erste Kopie schützen.
  rescued = null;
  const erste = lies(BROKEN_KEY);
  if (erste === raw) return (rescued = { key: BROKEN_KEY });
  const zweite = lies(BROKEN_KEY_NEU);
  if (zweite === raw) return (rescued = { key: BROKEN_KEY_NEU });
  if (erste !== null && zweite === undefined) return false;
  const key = erste === null ? BROKEN_KEY : BROKEN_KEY_NEU;
  for (let tries = 0; ; tries++) {
    try {
      localStorage.setItem(key, raw);
      if (lies(key) !== raw) return false;
      return (rescued = { key });
    } catch (e) {
      // Nur bei Platzmangel dürfen Fotos weichen oder ein neuer Spielstand ohne Kopie beginnen.
      if (e?.name !== 'QuotaExceededError') return false;
      if (tries > 3 || !trimPictures()) return (rescued = { key: null });
    }
  }
}

/** Text des Spielstands, null bei leerem Speicher. Vor dem Schreiben muss Tabs einen Lesefehler davon unterscheiden. */
export function savedText(beiFehler = null) {
  try {
    return localStorage.getItem(KEY);
  } catch (e) {
    return beiFehler;
  }
}

/** Den Spielstand aus seinem Text lesen (wie loadSave), oder null, wenn er nicht lesbar ist. */
export function parseSave(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Spielstand ist kein Objekt');
    // Ältere Spielstände kennen manche Felder noch nicht (visits, best.reise, album): Sie bekommen den Standard. Felder,
    // die dieser Stand nicht kennt (ein neuerer hat sie geschrieben), bleiben erhalten und werden wieder mitgespeichert
    // – nur die der klassischen Autobahn nicht (RETIRED).
    const data = parsed;
    const save = {
      ...structuredClone(DEFAULT_SAVE),
      ...data,
      // (das Guthaben wird addiert, auch eins im Minus: Steht dort keine Zahl, begänne die Kasse lieber bei null als bei
      // „12,5“ + 3)
      wallet: Number.isFinite(data.wallet) ? data.wallet : DEFAULT_SAVE.wallet,
      best: cleanZahlen(data.best, DEFAULT_SAVE.best),
      stats: cleanZahlen(data.stats, DEFAULT_SAVE.stats),
      settings: cleanSettings(data.settings),
      upgrades: cleanZahlen(data.upgrades, {}, true),
      visits: cleanZahlen(data.visits, {}, true),
      geboten: cleanZahlen(data.geboten, {}, true),
      megafonRefund: zahl(data.megafonRefund) ?? DEFAULT_SAVE.megafonRefund,
      megafonNote: zahl(data.megafonNote) ?? DEFAULT_SAVE.megafonNote,
      album: cleanAlbum(data.album),
      pending: cleanStream(data.pending),
      settled: leseBelege(data),
      streamNote: cleanNote(data.streamNote),
      start: typeof data.start === 'string' ? data.start : null,
      startNext: typeof data.startNext === 'string' ? data.startNext : null,
      startsUsed: Array.isArray(data.startsUsed) ? data.startsUsed.filter((k) => typeof k === 'string').slice(-500) : [],
      stamm: cleanStamm(data.stamm),
      kaugummi: cleanHeft(data.kaugummi),
      fanclub: cleanFanclub(data.fanclub),
      // (ältere Stände kennen es nicht: kein Jubiläum offen; alles außer true ebenso)
      jubelOffen: data.jubelOffen === true,
      kannEinparken: data.kannEinparken === true,
      kenntKaufmenue: data.kenntKaufmenue === true,
      // (edBesuche: So hieß der Zähler für Ed Debbie’s am 28.12.2026)
      erlebnisse: cleanZahlen({ ...(Number.isInteger(data.edBesuche) && data.edBesuche > 0 && { edDebevics: data.edBesuche }), ...part(data.erlebnisse) }, {}, true),
      // (ältere Stände kennen sie nicht: Noch niemand war da)
      gaesteDran: { runde: cleanGaeste(part(data.gaesteDran).runde), zuletzt: cleanGaeste(part(data.gaesteDran).zuletzt) },
      // (ältere Stände kennen sie nicht: Noch keine war zu hören)
      gehoert: Array.isArray(data.gehoert) ? data.gehoert.filter((k) => typeof k === 'string' && k.length <= 8).slice(-GEHOERT_MAX) : [],
      // (ältere Stände kennen sie nicht: Noch keine stand im Chat)
      chatspuren: typeof data.chatspuren === 'string' && data.chatspuren.length % SPUR === 0 && /^[0-9a-z]*$/.test(data.chatspuren) ? data.chatspuren.slice(-GELESEN_MAX * SPUR) : '',
      // (ältere Stände kennen ihn nicht, ebenso alles außer einer Zahl: unbekannt)
      letzterStream: Number.isFinite(data.letzterStream) ? Math.round(data.letzterStream) : null,
      // (steht keine Buchführung da, schrieb ein Stand des Spiels vor dem 17.12.2026 – oder dessen Zurücksetzen: era und
      // vv null, src/main/tabs.js beginnt dann eine eigene Zeit)
      era: typeof data.era === 'string' ? data.era : null,
      gone: Array.isArray(data.gone) ? data.gone.filter((e) => typeof e === 'string').slice(0, GONE_MAX) : [],
      vv: cleanVv(data.vv),
      n: Number.isInteger(data.n) && data.n >= 0 ? data.n : 0,
    };
    delete save.settledV2;
    for (const k of RETIRED.top) delete save[k];
    for (const k of RETIRED.best) delete save.best[k];
    for (const k of RETIRED.stats) delete save.stats[k];
    return save;
  } catch (e) {
    return null;
  }
}

/** Auch einen erst beim Nachlesen gefundenen beschädigten Spielstand vor dem nächsten Schreiben sichern.
 * false sperrt das Schreiben bis zum nächsten Versuch, null erlaubt einen neuen Stand. */
export function readStored(raw) {
  if (!raw) return null;
  const save = parseSave(raw);
  if (!save && !rescue(raw)) return false;
  return save;
}

export function loadSave() {
  return readStored(savedText()) || structuredClone(DEFAULT_SAVE);
}

// --- Abrechnung eines Streams -----------------------------------------------------------------------------------------
const num = (v) => (Number.isFinite(v) ? v : 0);

/**
 * Ein Stream für die Abrechnung: { money (Euro, mit Vorzeichen), distance (Reisemeter), peakViewers, naviReached,
 * crashes } – oder null, wenn dort nichts Brauchbares steht (Geld und Strecke müssen Zahlen sein).
 */
export function cleanStream(raw) {
  if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.money) || !Number.isFinite(raw.distance)) return null;
  return {
    money: Math.round(raw.money * 100) / 100,
    distance: Math.max(0, raw.distance),
    peakViewers: Math.max(0, num(raw.peakViewers)),
    naviReached: Math.max(0, Math.round(num(raw.naviReached))),
    crashes: Math.max(0, Math.round(num(raw.crashes))),
    ...(typeof raw.tab === 'string' && raw.tab.length <= 24 ? { tab: raw.tab } : {}),
    ...(Number.isFinite(raw.at) ? { at: raw.at } : {}),
    ...(Number.isFinite(raw.since) ? { since: raw.since } : {}),
    ...(raw.gone === true ? { gone: true } : {}),
    // (lk: sein Tab hält die Sperre, src/main/tabs.js – ein Tab des Spiels vor dem 18.12.2026 schreibt es nicht)
    ...(raw.lk === 1 ? { lk: 1 } : {}),
  };
}

/**
 * Nur ohne Web Locks (src/main/tabs.js): Steht ein Zwischenstand eines anderen Tabs da, der noch läuft (jünger als
 * PENDING_LIVE_MS, und seine Seite hat ihn nicht beim Verlassen geschrieben)? (Audit 9, Befund ZT8, 16.12.2026: Ein
 * Zwischenstand „aus der Zukunft“ – die Uhr wurde seither zurückgestellt – galt als laufend, bis die Uhr ihn eingeholt
 * hatte; sein Alter sagt dann nichts mehr, er wird gebucht.)
 */
export function livePending(save, tab, now = Date.now()) {
  const p = save.pending;
  if (!p || !p.tab || p.tab === tab || p.gone || !Number.isFinite(p.at)) return false;
  const age = now - p.at;
  return age >= 0 && age < PENDING_LIVE_MS;
}
const cleanNote = (raw) => (raw && typeof raw === 'object' && Number.isFinite(raw.money) && Number.isFinite(raw.distance) ? { money: raw.money, distance: raw.distance } : null);

/** Ein Eintrag in settled: was von Stream s gebucht ist (at: Zeit seines Zwischenstands; fin: fertig gebucht). */
const settledEntry = (s, fin = false) => ({
  tab: s.tab,
  since: s.since,
  money: s.money,
  distance: s.distance,
  naviReached: s.naviReached,
  crashes: s.crashes,
  ...(Number.isFinite(s.at) ? { at: s.at } : {}),
  // lk kennzeichnet einen Zwischenstand aus dem Spiel mit Teilbuchungen. Auch ohne Web Locks kann
  // die Seite aus dem Zurück-Cache wiederkommen. fin und gone lösen den offenen Beleg ab.
  ...(fin ? { fin: true } : s.gone ? { gone: true } : s.lk === 1 ? { lk: 1 } : {}),
});

/** Nach acht Neuladungen oder Seitenwechseln in B fehlte beim Fortsetzen in A der Beleg für die schon
 * bezahlte Fahrt (#543). Eigene Plätze für offene Seiten, auch für den Zurück-Cache. Beim harten Schließen
 * ohne Abmeldung bleiben solche Belege liegen, daher auch dort nur die jüngsten OFFEN_MAX behalten.
 */
function belegGruppen(list) {
  return [
    [list.filter((e) => e.fin), SETTLED_MAX],
    [list.filter((e) => e.gone), SETTLED_MAX],
    [list.filter((e) => !e.fin && !e.gone && !e.lk), SETTLED_MAX],
    [list.filter((e) => e.lk), OFFEN_MAX],
  ];
}

function trimSettled(list) {
  if (list.length <= SETTLED_MAX) return list;
  const keep = new Set(belegGruppen(list).flatMap(([gruppe, max]) => gruppe.slice(-max)));
  return list.filter((e) => keep.has(e));
}

/** Die gemerkten Buchungen (settled): nur brauchbare Einträge, nach denselben Regeln wie beim Buchen. */
export function cleanSettled(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const e of raw) {
    const s = cleanStream(e);
    if (s && s.tab && Number.isFinite(s.since)) out.push(settledEntry(s, e.fin === true));
  }
  return trimSettled(out);
}

const belegId = (e) => e.tab + '|' + e.since;

// Ältere Tabs schreiben höchstens acht Teilbuchungen zurück, ohne lk und gone. Sie reichen ihnen
// unbekannte Felder durch. Darum liegt die vollständige Liste nur im Speicherformat zusätzlich zum
// kurzen Ausschnitt für diese Tabs. Im Spiel gibt es weiterhin genau eine Liste und je Fahrt einen Beleg.
function mitBelegen(save) {
  if (!Array.isArray(save.settled) || !save.settled.some((e) => e?.lk || e?.gone)) return save;
  const list = cleanSettled(save.settled);
  const teil = list.filter((e) => !e.fin).slice(-SETTLED_MAX);
  return { ...save, settled: list.filter((e) => e.fin || teil.includes(e)), settledV2: list };
}

function leseBelege(data) {
  const alt = cleanSettled(data.settled);
  if (!Array.isArray(data.settledV2)) return alt;
  const alle = new Map(cleanSettled(data.settledV2).map((e) => [belegId(e), e]));
  // Ein alter Tab kann inzwischen selbst eine Fahrt gebucht oder beendet haben.
  for (const e of alt) {
    const k = belegId(e);
    const b = alle.get(k);
    if (b && !e.fin) {
      if (b.fin || spaeter(b, e)) continue;
      if (b.lk && !e.gone) e.lk = 1;
    }
    if (gleich(b, e)) continue;
    alle.delete(k);
    alle.set(k, e);
  }
  return trimSettled([...alle.values()]);
}

/** Was von Stream s (tab, since) schon gebucht ist (settled), sonst null. */
function settledPart(save, s) {
  if (!s.tab || !Number.isFinite(s.since) || !Array.isArray(save.settled)) return null;
  return save.settled.find((e) => e && e.tab === s.tab && e.since === s.since) || null;
}

/** Merken, was von Stream s gebucht ist (ersetzt seinen Eintrag; fin: fertig gebucht). */
function markSettled(save, s, fin = false) {
  const list = cleanSettled(save.settled).filter((e) => !(e.tab === s.tab && e.since === s.since));
  list.push(settledEntry(s, fin));
  save.settled = trimSettled(list);
}

/**
 * Ist der Zwischenstand x desselben Streams später als y? Der mit der längeren Strecke – sie wächst im Stream nur –,
 * gleich weit der mit der späteren Zeit. (Nicht zuerst nach der Zeit: Nach einer zurückgestellten Uhr hieß sonst der
 * frühere der spätere, ZT8; Folge zu Audit 9, 17.12.2026.)
 */
function spaeter(x, y) {
  if (x.distance !== y.distance) return x.distance > y.distance;
  // Zwei Zwischenstände in derselben Millisekunde. Die Abmeldung der Seite gilt endgültig.
  if (x.at === y.at) return x.gone === true && !y.gone;
  return Number.isFinite(x.at) && Number.isFinite(y.at) && x.at > y.at;
}

/**
 * Stream s buchen – nur, was davon noch nicht gebucht ist (settledPart): Geld, Strecke, Ziele und Rempler als Rest,
 * die Rekorde mit dem ganzen Stream, und der Stream zählt nur beim ersten Mal. Ein Zwischenstand, der früher ist als
 * das schon Gebuchte (ein Tab schrieb ihn aus einer alten Kopie des Speichers zurück), bringt nichts (alt) – er buchte
 * sonst rückwärts, und was der Stream danach noch brachte, zählte doppelt (tabs-test, 17.12.2026). Die Abrechnung am
 * Ende (final) gilt immer. Ergebnis: { newRecord, best, done, alt }.
 */
function book(save, s, final = false) {
  const done = settledPart(save, s);
  const best = save.best.reise || 0;
  // (fertig gebucht – sein Tab hat ihn abgerechnet: Ein Zwischenstand, der danach noch auftaucht, bringt nichts mehr)
  if (done && done.fin) return { newRecord: false, best, done };
  if (done && !final && spaeter(done, s)) return { newRecord: false, best, done, alt: true };
  const newRecord = s.distance > best && s.distance > 50;
  save.wallet = Math.round((save.wallet + s.money - (done ? done.money : 0)) * 100) / 100;
  save.best.reise = Math.max(best, s.distance);
  save.best.earned = Math.max(save.best.earned || 0, s.money);
  save.best.viewers = Math.max(save.best.viewers || 0, s.peakViewers);
  if (!done) save.stats.runs = (save.stats.runs || 0) + 1;
  save.stats.reiseKm = (save.stats.reiseKm || 0) + Math.max(0, s.distance - (done ? done.distance : 0)) / 1000;
  save.stats.naviReached = (save.stats.naviReached || 0) + Math.max(0, s.naviReached - (done ? done.naviReached : 0));
  save.stats.crashes = (save.stats.crashes || 0) + Math.max(0, s.crashes - (done ? done.crashes : 0));
  return { newRecord, best: save.best.reise, done };
}

/**
 * Einen Stream ins Guthaben, die Rekorde und die Statistik buchen (am Ende jedes Streams, und für einen abgebrochenen
 * beim nächsten Start). Ein Stream im Minus (Schäden, Bußgelder, Ladestrom) geht ganz vom Guthaben ab, auch unter null
 * (Besitzer, 25.11.2026: „Ich möchte, dass Schäden, Bußgelder etc das Guthaben ins Minus ziehen kann.“): Die Schulden
 * bleiben stehen, bis spätere Streams sie abtragen. Der offene Zwischenstand ist danach erledigt. Hat ein anderer Tab
 * schon einen Teil des Streams gebucht (settled), kommt nur der Rest dazu, und der Stream ist damit fertig gebucht.
 * Ergebnis: { newRecord, best } (Rekord der Strecke in Reisemetern).
 */
export function settleStream(save, r) {
  const s = cleanStream(r);
  // (der Zwischenstand eines anderen Tabs bleibt stehen: Sein Stream läuft noch, oder ihn bucht der nächste Start)
  const p = save.pending;
  if (!(p && p.tab && r && p.tab !== r.tab)) save.pending = null;
  if (!s) return { newRecord: false, best: save.best.reise || 0 };
  const { newRecord, best, done } = book(save, s, true);
  // fertig gebucht: Das merkt sich settled (fin), auch wenn kein anderer Tab einen Teil gebucht hatte – ein Zwischenstand
  // dieses Streams, der danach noch auftaucht, bringt nichts mehr, und haben zwei Tabs ihn im selben Augenblick gebucht,
  // zählt er beim Zusammenführen einmal (mergeSave; Folge zu Audit 9, 17.12.2026)
  if (s.tab && Number.isFinite(s.since) && !(done && done.fin)) markSettled(save, s, true);
  return { newRecord, best };
}

/** Kennung eines alten Zwischenstands ohne eigene (settlePending; echte Kennungen haben zehn Zeichen). */
export const ALT_TAB = 'alt';
const altBeginn = (c) => {
  const text = JSON.stringify([c.money, c.distance, c.peakViewers, c.naviReached, c.crashes]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/**
 * Den offenen Zwischenstand buchen: beim Laden (die Seite endete mitten im Stream), sobald die Seite eines anderen Tabs
 * nicht mehr läuft, und bevor ein Tab ihn mit seinem eigenen überschreibt (src/main/tabs.js). Bucht sein Stream später
 * noch einmal – sein Tab lief doch noch, oder er schreibt danach einen neueren Zwischenstand –, kommt nur der Rest dazu
 * (settled). Der Titel sagt bis zur nächsten Fahrt, was er gebracht hat (streamNote; note = false: nicht, etwa während
 * hier ein eigener Stream läuft). Ergebnis: der gebuchte Stream oder null.
 */
export function settlePending(save, { note = true } = {}) {
  const s = save.pending;
  if (!s) return null;
  save.pending = null;
  const before = save.wallet;
  const c0 = cleanStream(s);
  if (!c0) return null;
  // Ein alter Zwischenstand ohne Kennung (vor Audit 3) oder ohne Beginn bekommt vor dem Buchen eine feste – aus seinem
  // Inhalt, so kommt jeder Tab, der ihn liest, auf dieselbe: Er kommt in settled wie jeder andere und zählt einmal, auch
  // wenn zwei Tabs ihn im selben Augenblick buchen (Audit 10, Befund Z1, 18.12.2026: Ohne (tab, since) merkte sich
  // keiner die Buchung, und das Zusammenführen legte die zweite als Änderung auf die erste – doppelt im Guthaben).
  // (Beginn: seine Zeit, ohne sie eine Zahl aus Geld, Strecke und Zählern – zwei verschiedene alte Zwischenstände
  // bekommen so nicht dieselbe, und der zweite buchte nur den Rest nach dem ersten)
  const c = c0.tab && Number.isFinite(c0.since) ? c0 : { ...c0, tab: c0.tab || ALT_TAB, since: Number.isFinite(c0.at) ? c0.at : altBeginn(c0) };
  const { done, alt } = book(save, c);
  // (sein Stream ist schon fertig gebucht, oder ein späterer Zwischenstand: nichts zu sagen)
  if ((done && done.fin) || alt) return null;
  markSettled(save, c);
  // (der Hinweis nennt, was sich am Guthaben getan hat – ein Minus ganz, auch unter null)
  if (note) save.streamNote = { money: Math.round((save.wallet - before) * 100) / 100, distance: c.distance };
  return s;
}

// Das Megafon gehört zur Ausstattung und ist kein Shop-Artikel mehr. Wer es gekauft hat, bekommt den Preis einmal
// zurück; der Artikel verschwindet aus den Upgrades, und megafonRefund merkt sich die Erstattung.
export const MEGAFON_PRICE = 450;

/** Das gekaufte Megafon einmal erstatten (beim Laden): Ergebnis der erstattete Betrag, sonst 0. */
export function refundMegafon(save) {
  if (save.megafonRefund || !save.upgrades.megafon) return 0;
  delete save.upgrades.megafon;
  save.wallet = Math.round((save.wallet + MEGAFON_PRICE) * 100) / 100;
  save.megafonRefund = MEGAFON_PRICE;
  save.megafonNote = MEGAFON_PRICE;
  return MEGAFON_PRICE;
}

/** Erster Besuch im Shop: die Zeile zur Erstattung verschwindet vom Titel. Ergebnis die Euro, die sie nannte, sonst 0. */
export function megafonNoteSeen(save) {
  const euro = save.megafonNote || 0;
  save.megafonNote = 0;
  return euro;
}

// --- BrunnenTV-Album --------------------------------------------------------------------------------------------------
/** So viele Folgen behält das Album (rund 90 Zeichen je Folge); darüber gehen die ältesten, gezählt wird weiter. */
export const ALBUM_MAX = 1000;
/** Ein Eintrag, mit dem das Album etwas anfangen kann (alles andere fällt beim Laden heraus). */
const validEntry = (e) => !!e && typeof e === 'object' && Number.isInteger(e.n) && e.n > 0 && typeof e.p === 'string' && e.p.length > 0;

/**
 * Was das Album über die ganze Reise zählt, auch über ALBUM_MAX hinaus (Audit 11, Befund L1, 19.12.2026): orte – Folgen
 * je Ortsschlüssel; ziele – davon die am Navi-Ziel (ohne w, für die Bieter: navi.js earlier); z – Folgen je Zustand des
 * Brunnens (an, aus, leer, gefroren, kaputt, zaun; Herrn Schönnbruns Suche). Vorher las alles, was für die ganze Reise
 * gilt, nur die Liste, und ab Folge 1001 fielen früh besuchte Brunnen wieder aus der Zählung: „noch 180 Brunnen fehlen“
 * nach „alle Brunnen besucht 🎉“, die Bieter hielten sie für neu, Herrn Schönnbruns Bilanz verlor die alten Zustände.
 * addEpisode zählt mit (countEpisode); ein Album ohne (vor dem 19.12.2026) bekommt sie beim Laden aus seiner Liste
 * (cleanAlbum) – was dort schon gekürzt war, kennt keiner mehr. Zwei Tabs führen sie zusammen wie die Besuche (mergeSave).
 */
export const ALBUM_SUMME = ['orte', 'ziele', 'z'];
const zustandOf = (e) => (typeof e.z === 'string' && e.z ? e.z : 'an');

/** Eine neue Folge e in der Zusammenfassung des Albums a zählen (album.js addEpisode). */
export function countEpisode(a, e) {
  const plus = (f, k) => (a[f][k] = (a[f][k] || 0) + 1);
  plus('orte', e.p);
  if (!e.w) plus('ziele', e.p);
  plus('z', zustandOf(e));
}

/**
 * Gespeichertes Album aufräumen: nur gültige Einträge, nach Folge geordnet, jede Folge einmal, höchstens ALBUM_MAX;
 * n ist mindestens die höchste Folge der Liste; die Zusammenfassung (ALBUM_SUMME) nur ganze Zahlen > 0 und je Schlüssel
 * mindestens, was die Liste zählt (fehlt sie, kommt sie so aus der Liste). Felder, die dieser Stand nicht kennt, bleiben
 * erhalten.
 */
export function cleanAlbum(raw) {
  const a = part(raw);
  const seen = new Set();
  const list = (Array.isArray(a.list) ? a.list : [])
    .filter(validEntry)
    .sort((x, y) => x.n - y.n)
    .filter((e) => !seen.has(e.n) && seen.add(e.n))
    .slice(-ALBUM_MAX);
  const top = list.length ? list[list.length - 1].n : 0;
  const aus = { orte: {}, ziele: {}, z: {} };
  for (const e of list) countEpisode(aus, e);
  const summe = {};
  for (const f of ALBUM_SUMME) {
    const s = {};
    for (const [k, v] of Object.entries(part(a[f]))) if (Number.isInteger(v) && v > 0) s[k] = v;
    for (const [k, v] of Object.entries(aus[f])) if (!(s[k] >= v)) s[k] = v;
    summe[f] = s;
  }
  return { ...a, n: Number.isInteger(a.n) && a.n >= top ? a.n : top, list, ...summe };
}

// Bilder der Folgen (Standbilder der Brunnen-Kamera als data:-Adresse) unter eigenem Schlüssel: Der Spielstand wird
// bei jedem Besuch, Kauf und jeder Einstellung geschrieben und bleibt so klein; und ist der Speicher voll, scheitert
// nur ein Bild, nie Guthaben und Rekorde. { "<Folge>": "data:image/webp;base64,…" }
export const PIC_KEY = KEY + '-bilder';
/** Höchstens so viele Zeichen je Bild … */
export const PIC_MAX = 40000;
/** … und für alle Bilder zusammen (rund 1,5 MB): Darüber gehen die Bilder der ältesten Folgen. */
export const PIC_BUDGET = 1500000;

/**
 * Ein Bild des Albums: nur die Rasterformate, die das Spiel selbst kodiert (main.js encodePicture: WebP, sonst JPEG; PNG
 * für ältere Stände), als data:-Adresse mit base64. Kein SVG und nichts anderes (Gemini-Prüfauftrag 29.11.2026: vorher
 * genügte „data:image/“).
 */
export const PICTURE_TYPES = ['image/webp', 'image/jpeg', 'image/png'];
export const isPicture = (v) => typeof v === 'string' && PICTURE_TYPES.some((t) => v.startsWith(`data:${t};base64,`));

/** Alle gespeicherten Bilder: Map Folge → data:-Adresse (leer, wenn nichts da oder der Speicher gesperrt ist). */
export function loadPictures() {
  return readPictures() || new Map();
}

// Ein Lesefehler ist kein leeres Album. Beim Anzeigen reichen die Karten, beim Schreiben müssen die Bilder bleiben.
function readPictures() {
  let text;
  try {
    text = localStorage.getItem(PIC_KEY);
  } catch (e) {
    return null;
  }
  const out = new Map();
  try {
    const raw = part(JSON.parse(text || '{}'));
    for (const [k, v] of Object.entries(raw)) if (isPicture(v)) out.set(+k, v);
  } catch (e) {
    /* keine Bilder: das Album zeichnet seine Karten */
  }
  return out;
}

/**
 * Das Bild der Folge n speichern. Was über PIC_BUDGET geht, nimmt die ältesten Bilder mit; wirft der Speicher (voll),
 * gehen weitere alte. Passt nicht einmal das neue allein, bleibt alles, wie es war. Ergebnis: true, wenn das Bild
 * gespeichert ist (sonst zeigt das Album für diese Folge die gezeichnete Karte).
 */
export function storePicture(n, url, entry) {
  if (!Number.isInteger(n) || !isPicture(url) || url.length > PIC_MAX) return false;
  // Die Folge steht schon vor der Aufnahme im Speicher (scenes/tv.js hookTv). Während das Bild kodiert wird,
  // kann auch ein anderer Tab zurücksetzen. Dann beginnt die Zählung von vorn. Unmittelbar vor dem Schreiben
  // im gespeicherten Album nachsehen, ob Nummer, Stream, Ort und Minute der Reise noch zusammengehören.
  if (entry && !parseSave(savedText())?.album.list.some((e) => e.n === n && e.t === entry.t && e.p === entry.p && e.u === entry.u)) return false;
  const pics = readPictures() || readPictures();
  if (!pics) return false;
  pics.set(n, url);
  const keys = [...pics.keys()].sort((a, b) => a - b);
  let total = 0;
  for (const k of keys) total += pics.get(k).length;
  while (total > PIC_BUDGET && keys.length) {
    const k = keys.shift();
    total -= pics.get(k).length;
    pics.delete(k);
  }
  for (;;) {
    try {
      localStorage.setItem(PIC_KEY, JSON.stringify(Object.fromEntries(pics)));
      return pics.has(n);
    } catch (e) {
      const old = keys.findIndex((k) => k !== n);
      if (old < 0) return false;
      pics.delete(keys.splice(old, 1)[0]);
    }
  }
}

/** Platz schaffen: die ältere Hälfte der Bilder löschen. Ergebnis: ob es etwas zu löschen gab. */
function trimPictures() {
  const pics = loadPictures();
  if (!pics.size) return false;
  const keys = [...pics.keys()].sort((a, b) => a - b);
  for (const k of keys.slice(0, Math.ceil(keys.length / 2))) pics.delete(k);
  try {
    if (pics.size) localStorage.setItem(PIC_KEY, JSON.stringify(Object.fromEntries(pics)));
    else localStorage.removeItem(PIC_KEY);
  } catch (e) {
    return false;
  }
  return true;
}

// --- Zwei Tabs schreiben zugleich ---------------------------------------------------------------------------------------
// (Folge zu Code-Audit 9, 17.12.2026) localStorage kennt kein „schreiben, nur wenn unverändert“: Jeder Tab hält eine
// eigene Kopie des Speichers, die der Browser erst einen Augenblick nach dem Schreiben eines anderen Tabs nachführt. In
// diesem Augenblick schreibt ein Tab womöglich über einen Stand, den er noch nicht kennt – etwa über die Buchung, mit
// der ein anderer Tab gerade seinen Stream abgerechnet hat (browser-smoke „Zwei Tabs“ unter Last: „vorher 0 + 40, jetzt
// 0“). Darum merkt sich jeder Tab, was er selbst geändert hat (saveDelta), und jeder Stand trägt, wie viele Änderungen
// jedes Tabs in ihm stecken (vv): Fehlt dem gelesenen Stand eine, trägt sie der Tab, der sie gemacht hat, nach
// (applyDelta) und schreibt sie zurück – nur er, so zählt keine doppelt, wie viele Tabs auch offen sind
// (src/main/tabs.js). Erst so wurden es auch drei und mehr Tabs: Ein Tab, der den gelesenen Stand mit dem verglich, auf
// dem er seiner Meinung nach beruhte, und den Unterschied auf ihn legte, zählte doppelt, was er nur über einen dritten
// kannte (Durchsicht der Folge, 17.12.2026: ein Besuch in Fulda zweimal, eine Weste zweimal bezahlt).

/**
 * So viele Schreibvorgänge mit neuem Inhalt (n) bleibt der Eintrag eines Tabs in vv stehen, nachdem er zuletzt etwas
 * geändert hat; so lange trägt er eine Änderung nach, die einem gelesenen Stand fehlt. (Ein Stand, der eine Änderung
 * verlor, kommt nach Millisekunden an – nach so vielen Schreibvorgängen keiner mehr.)
 */
export const VV_SPAN = 64;
/** So viele abgelöste Zeiten merkt sich ein Spielstand (gone): mehr Zurücksetzen, während ein Tab schläft, gibt es nicht. */
export const GONE_MAX = 8;

/** Die Buchführung vv eines gelesenen Stands ({ [tab]: [k, n] }), oder null, wenn dort keine steht. */
export function cleanVv(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const [t, e] of Object.entries(raw)) {
    if (t && Array.isArray(e) && Number.isInteger(e[0]) && e[0] > 0 && Number.isInteger(e[1]) && e[1] >= 0) out[t] = [e[0], e[1]];
  }
  return out;
}

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const kopie = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/** Zwei Werte des Spielstands gleich (Objekte nach Inhalt, gleich in welcher Reihenfolge ihre Schlüssel stehen)? */
function gleich(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => gleich(x, b[i]));
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => gleich(a[k], b[k]));
}

/**
 * Felder, die nicht zum Inhalt gehören: den Zwischenstand und die Einstellungen regelt jeder Tab selbst, die
 * Schreibkennung und die Buchführung schreibt storeSave (tabs.js). era gehört zum Inhalt, ändert sich aber nur beim
 * Zurücksetzen (saveDelta).
 */
const EIGEN = new Set(['pending', 'settings', 'wid', 'vv', 'n']);

/** Felder aus Zählern je Schlüssel: Zwei Tabs führen sie als Unterschied zusammen (mergeSave, zaehler). */
const ZAEHLER = new Set(['stats', 'visits', 'geboten', 'upgrades', 'stamm', 'kaugummi', 'erlebnisse']);

/** Derselbe Zwischenstand (Stream, Zahlen, Zeit)? */
export const samePending = (a, b) => gleich(cleanStream(a), cleanStream(b));

/** Haben zwei Stände denselben Inhalt (ohne Zwischenstand, Einstellungen, Schreibkennung und Buchführung)? */
export function sameSave(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if (!EIGEN.has(k) && !gleich(a[k], b[k])) return false;
  return true;
}

/**
 * Zähler zusammenführen: Zahlen als Unterschied (drüben + hier − vorher: Was beide gezählt haben, zählt beides), Objekte
 * je Schlüssel, alles andere ganz – hat diese Seite es geändert, gilt ihres. Hat sie einen Schlüssel gelöscht (das
 * erstattete Megafon in upgrades, ein gelöschter Spielstand), ist er weg.
 */
function zaehler(b, o, t) {
  if (gleich(o, b)) return t;
  if (o === undefined) return undefined;
  if (Number.isFinite(o) && (Number.isFinite(b) || b === undefined)) return num(t) + o - num(b);
  if (isObj(o) && (isObj(b) || b === undefined)) {
    const out = isObj(t) ? { ...t } : {};
    const B = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(B), ...Object.keys(o)])) {
      if (gleich(o[k], B[k])) continue;
      const v = zaehler(B[k], o[k], out[k]);
      if (v === undefined) delete out[k];
      else out[k] = v;
    }
    return out;
  }
  return kopie(o);
}

/**
 * settled zusammenführen (mergeSave): Je Stream, dessen Eintrag ours seit base geändert hat, gilt der vollständigere von
 * ours und theirs (fertig gebucht, sonst der spätere Zwischenstand: spaeter) – und Guthaben und Statistik zählen ihn einmal, so
 * viel, wie dieser Eintrag sagt: Was ours seither gebucht hat (o − b), steckt schon im Unterschied der Zähler; dazu kommt,
 * was der Eintrag mehr sagt als der von theirs (e − t), abzüglich dessen (Folge zu Audit 9, 17.12.2026: Haben zwei Tabs
 * denselben Stream im selben Augenblick gebucht, stand er sonst zweimal im Guthaben; trug ein Tab seine Abrechnung, die
 * nur den Rest nach der Teilbuchung eines dritten Tabs buchte, auf einen Stand ohne diese Teilbuchung nach, fehlte sie).
 * Fehlt der Eintrag in theirs, kannte theirs den Stream nicht – außer er ist dort aus der Liste gefallen (trimSettled:
 * die Liste einer Art ist voll, und jeder darin ist jünger). Eine Teilbuchung aus base kann in theirs mittlerweile
 * als verlassen oder fertig gebucht gelten und aus der entsprechenden Liste gefallen sein. Dann gilt sie als
 * unverändert. Das setzt voraus, dass der andere Tab vor acht jüngeren Buchungen die Teilbuchung gelesen hat.
 */
function settledMerge(B, ours, theirs, out) {
  const vorher = new Map(cleanSettled(B.settled).map((e) => [belegId(e), e]));
  const hier = new Map(cleanSettled(ours.settled).map((e) => [belegId(e), e]));
  const list = cleanSettled(out.settled);
  const drueben = new Map(list.map((e) => [belegId(e), e]));
  const null0 = { money: 0, distance: 0, naviReached: 0, crashes: 0 };
  const gefallen = (b) => belegGruppen(list).some(([art, max]) => art.length >= max && art.every((x) => x.since > b.since));
  for (const [k, o] of hier) {
    const b = vorher.get(k);
    if (gleich(o, b)) continue;
    const t = drueben.get(k) || (b && gefallen(b) ? b : null);
    const e = !t || o.fin ? o : t.fin ? t : spaeter(t, o) ? t : o;
    const T = t || null0;
    const V = b || null0;
    const mehr = (f) => e[f] - T[f] - (o[f] - V[f]);
    out.wallet = Math.round((num(out.wallet) + mehr('money')) * 100) / 100;
    const st = (out.stats = { ...part(out.stats) });
    st.reiseKm = num(st.reiseKm) + mehr('distance') / 1000;
    st.naviReached = num(st.naviReached) + mehr('naviReached');
    st.crashes = num(st.crashes) + mehr('crashes');
    // (gezählt ist er, wo es einen Eintrag gibt: ours zählte ihn, wenn base ihn nicht kannte, theirs, wenn es ihn kennt)
    st.runs = num(st.runs) + (b ? 1 : 0) - (t ? 1 : 0);
    const i = list.findIndex((x) => belegId(x) === k);
    // Wie markSettled den erneuerten Beleg hinten einordnen. Bliebe er an der alten Stelle,
    // fiele gerade die neue Abrechnung aus einer vollen Gruppe heraus. Ein alter oder bereits
    // enthaltener Zwischenstand behält dagegen seinen Platz.
    if (i >= 0 && gleich(list[i], e)) continue;
    if (i >= 0) list.splice(i, 1);
    list.push(e);
  }
  out.settled = trimSettled(list);
}

/**
 * Drei Stände zusammenführen: Was ours seit base geändert hat, kommt auf theirs (applyDelta: eine Änderung, die ein Tab
 * gemacht hat und die dem gelesenen Stand fehlt; base und ours dürfen dann nur die geänderten Teile tragen). Guthaben
 * und Zähler als Unterschied (wallet und ZAEHLER – darin Zahlen als Unterschied, Listen wie die Orte eines Stammgasts
 * ganz), Rekorde als Höchstwert (best), die Folgen des Albums und die gebuchten Streams (settled) als Vereinigung, jedes
 * andere Feld ganz: Hat ours es geändert, gilt seins. pending, settings, wid, vv und n regelt tabs.js (hier: die von
 * theirs), era das Zurücksetzen (applyDelta). Ergebnis: ein neuer Stand; base, ours und theirs bleiben, wie sie sind.
 */
export function mergeSave(base, ours, theirs) {
  const out = kopie(theirs);
  const B = base || {};
  for (const k of new Set([...Object.keys(B), ...Object.keys(ours)])) {
    if (EIGEN.has(k) || k === 'era' || gleich(ours[k], B[k])) continue;
    if (k === 'wallet') {
      // (das Megafon erstattet nur einer, refundMegafon: Haben es beide Seiten seit base erstattet, zählt es einmal)
      const beide = num(ours.megafonRefund) > num(B.megafonRefund) && num(theirs.megafonRefund) > num(B.megafonRefund);
      out.wallet = Math.round((num(out.wallet) + num(ours.wallet) - num(B.wallet) - (beide ? num(ours.megafonRefund) - num(B.megafonRefund) : 0)) * 100) / 100;
    }
    else if (ZAEHLER.has(k)) {
      const v = zaehler(B[k], ours[k], out[k]);
      if (v === undefined) delete out[k];
      else out[k] = v;
    }
    else if (k === 'best') {
      // je Rekord der höhere
      const b = part(B.best);
      const o = part(ours.best);
      const t = (out.best = { ...part(out.best) });
      for (const r of new Set([...Object.keys(b), ...Object.keys(o)])) {
        if (gleich(o[r], b[r])) continue;
        if (Number.isFinite(o[r]) && (Number.isFinite(t[r]) || t[r] === undefined)) t[r] = Math.max(num(t[r]), o[r]);
        else if (r in o) t[r] = kopie(o[r]);
        else delete t[r];
      }
    } else if (k === 'album') {
      // je Folge (nach ihrer Nummer): die dieser Seite, wenn sie sie seit base angelegt oder geändert hat (etwa die
      // Erklärung bei der Folge in Valletta, spezial.js), sonst die von drüben
      const a = cleanAlbum(out.album);
      const o = cleanAlbum(ours.album);
      const b = cleanAlbum(B.album);
      const vorher = new Map(b.list.map((e) => [e.n, e]));
      const mein = new Map(o.list.filter((e) => !gleich(e, vorher.get(e.n))).map((e) => [e.n, kopie(e)]));
      const list = a.list.map((e) => mein.get(e.n) || e);
      for (const [n, e] of mein) if (!a.list.some((x) => x.n === n)) list.push(e);
      const fin = gleich(o.fin, b.fin) ? {} : { fin: kopie(o.fin) };
      // (die Zusammenfassung der ganzen Reise als Zähler, wie die Besuche – aus den Teilen, wie sie dastehen: Eine
      // Änderung, saveDelta, trägt nur die geänderten Schlüssel, und aus deren Liste neu gezählt käme anderes heraus)
      const summe = {};
      for (const f of ALBUM_SUMME) {
        const v = zaehler(part(B.album)[f], part(ours.album)[f], a[f]);
        summe[f] = isObj(v) ? v : a[f];
      }
      out.album = cleanAlbum({ ...a, ...fin, ...summe, n: Math.max(a.n, o.n), list });
    } else if (k === 'settled') settledMerge(B, ours, theirs, out);
    else if (ours[k] === undefined) delete out[k];
    else out[k] = kopie(ours[k]);
  }
  return out;
}

/** Teile, die mergeSave je Schlüssel zusammenführt: Eine Änderung (saveDelta) trägt davon nur die geänderten Schlüssel. */
const JE_SCHLUESSEL = new Set([...ZAEHLER, 'best']);

/**
 * Was ein Tab am Spielstand geändert hat, von prev zu cur (src/main/tabs.js merkt es sich, bis kein Stand mehr kommen
 * kann, dem es fehlt): { reset, era, P, C } – era: die Zeit des Spielstands, in der die Änderung geschah; P und C: die
 * geänderten Felder vorher und nachher, von Guthaben, Zählern und Rekorden nur die geänderten Schlüssel, vom Album nur
 * die geänderten Folgen (so bleibt die Änderung klein). reset: Der Spielstand wurde zurückgesetzt (eine neue era), C ist
 * der ganze neue Inhalt. Ohne Zwischenstand, Einstellungen und Buchführung. Ergebnis null: nichts geändert.
 */
export function saveDelta(prev, cur) {
  const era = typeof prev.era === 'string' ? prev.era : '';
  if ((typeof cur.era === 'string' ? cur.era : '') !== era) {
    const C = {};
    for (const k of Object.keys(cur)) if (!EIGEN.has(k)) C[k] = kopie(cur[k]);
    return { reset: true, era, P: {}, C };
  }
  const P = {};
  const C = {};
  for (const k of new Set([...Object.keys(prev), ...Object.keys(cur)])) {
    if (EIGEN.has(k) || k === 'era' || gleich(prev[k], cur[k])) continue;
    const p = prev[k];
    const c = cur[k];
    if (JE_SCHLUESSEL.has(k) && isObj(p) && isObj(c)) {
      const pp = (P[k] = {});
      const cc = (C[k] = {});
      for (const t of new Set([...Object.keys(p), ...Object.keys(c)])) {
        if (gleich(p[t], c[t])) continue;
        if (p[t] !== undefined) pp[t] = kopie(p[t]);
        if (c[t] !== undefined) cc[t] = kopie(c[t]);
      }
    } else if (k === 'album' && isObj(p) && isObj(c)) {
      const pa = cleanAlbum(p);
      const ca = cleanAlbum(c);
      const vorher = new Map(pa.list.map((e) => [e.n, e]));
      const neu = ca.list.filter((e) => !gleich(e, vorher.get(e.n)));
      const fin = !gleich(pa.fin, ca.fin);
      P[k] = { n: pa.n, list: neu.filter((e) => vorher.has(e.n)).map((e) => kopie(vorher.get(e.n))), ...(fin && pa.fin !== undefined ? { fin: kopie(pa.fin) } : {}) };
      C[k] = { n: ca.n, list: neu.map(kopie), ...(fin && ca.fin !== undefined ? { fin: kopie(ca.fin) } : {}) };
      // (von der Zusammenfassung nur die geänderten Schlüssel, wie bei den Zählern)
      for (const f of ALBUM_SUMME) {
        const pp = (P[k][f] = {});
        const cc = (C[k][f] = {});
        for (const t of new Set([...Object.keys(pa[f]), ...Object.keys(ca[f])])) {
          if (pa[f][t] === ca[f][t]) continue;
          if (pa[f][t] !== undefined) pp[t] = pa[f][t];
          if (ca[f][t] !== undefined) cc[t] = ca[f][t];
        }
      }
    } else {
      if (p !== undefined) P[k] = kopie(p);
      if (c !== undefined) C[k] = kopie(c);
    }
  }
  return Object.keys(P).length || Object.keys(C).length ? { reset: false, era, P, C } : null;
}

/**
 * Eine Änderung d (saveDelta) auf den Stand acc legen: Was sie geändert hat, kommt dazu (mergeSave); ein Zurücksetzen
 * ersetzt den ganzen Inhalt. Ergebnis: ein neuer Stand (Zwischenstand, Einstellungen und Buchführung die von acc).
 */
export function applyDelta(d, acc) {
  if (!d.reset) return mergeSave(d.P, d.C, acc);
  const out = {};
  for (const k of Object.keys(acc)) if (EIGEN.has(k)) out[k] = kopie(acc[k]);
  return Object.assign(out, kopie(d.C));
}

/**
 * Jeder Schreibvorgang trägt eine eigene Kennung (wid; Audit 9, Befunde ZS1/ZS6, 16.12.2026): Steht im Speicher eine
 * andere als im Spielstand einer Seite, hat seither ein anderer Tab geschrieben – src/main/tabs.js liest dann neu, bevor
 * es bucht oder den Zwischenstand schreibt, auch wenn das storage-Ereignis jenes Tabs noch nicht angekommen ist. (Ohne
 * Math.random: Prüfstände zählen dessen Würfe.)
 */
let writer = '';
let writes = 0;
function writeId() {
  if (!writer) {
    const c = globalThis.crypto;
    writer = c && c.getRandomValues ? [...c.getRandomValues(new Uint32Array(2))].map((n) => n.toString(36)).join('') : Date.now().toString(36);
  }
  return writer + '.' + ++writes;
}

/**
 * Den Spielstand schreiben, mit neuer Schreibkennung (wid) und der Buchführung buch ({ vv, n }: src/main/tabs.js).
 * Ergebnis: der geschriebene Text, oder false, wenn der Speicher ihn nicht nahm (der Spielstand behält dann Kennung und
 * Buchführung, die er hatte).
 */
export function storeSave(save, buch = null) {
  const alt = { wid: save.wid, vv: save.vv, n: save.n };
  save.wid = writeId();
  if (buch) {
    save.vv = buch.vv;
    save.n = buch.n;
  }
  const json = JSON.stringify(mitBelegen(save));
  // Ist der Speicher voll, weichen erst Bilder des Albums: Guthaben und Rekorde gehen vor
  for (let tries = 0; ; tries++) {
    try {
      localStorage.setItem(KEY, json);
      return json;
    } catch (e) {
      if (tries > 3 || !trimPictures()) {
        for (const k of Object.keys(alt)) {
          if (alt[k] === undefined) delete save[k];
          else save[k] = alt[k];
        }
        return false;
      }
    }
  }
}

/**
 * Den Spielstand zurücksetzen: die Bilder des Albums löschen; Ergebnis der neue, leere Stand mit einer neuen Zeit (era),
 * den der Aufrufer schreibt (main.js über src/main/tabs.js): Was ein anderer Tab vorher geändert hat und dem Stand im
 * Speicher noch fehlt, trägt er nicht mehr nach – Gelöschtes kommt nicht zurück. Der alte Stand bleibt bis dahin im
 * Speicher stehen: Ein anderer Tab, der im Augenblick dazwischen liest, fände sonst keinen (Durchsicht der Folge zu
 * Audit 9, 17.12.2026: Er hielt den leeren für den Nachfolger seines Stands und schrieb sein Guthaben als Minus zurück).
 * prev: der Stand davor – seine Zeit kommt in gone. Schreibt danach ein Tab, der das Zurücksetzen noch nicht kannte,
 * einen Stand dieser Zeit, wissen alle anderen, dass er überholt ist (zweite Durchsicht, 17.12.2026: Ein dritter Tab
 * übernahm ihn und verlor, was er nach dem Zurücksetzen getan hatte, bis zu einem ganzen Stream).
 */
export function resetSave(prev = null) {
  try {
    localStorage.removeItem(PIC_KEY);
  } catch (e) {
    /* egal */
  }
  const fresh = structuredClone(DEFAULT_SAVE);
  fresh.era = writeId();
  if (prev && typeof prev.era === 'string') fresh.gone = [prev.era, ...(Array.isArray(prev.gone) ? prev.gone : [])].filter((e) => typeof e === 'string').slice(0, GONE_MAX);
  return fresh;
}

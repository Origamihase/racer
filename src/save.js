// Spielstand im Browser (localStorage). Alles in try/catch, falls Speicher gesperrt ist.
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
 * bucht und in welcher Reihenfolge die Tabs davon erfahren. Höchstens SETTLED_MAX (die ältesten gehen: Deren Tabs
 * laufen längst nicht mehr).
 */
export const SETTLED_MAX = 8;

export const DEFAULT_SAVE = {
  wallet: 0,
  upgrades: {},
  best: { earned: 0, viewers: 0, reise: 0 }, // reise: Rekord der Strecke eines Streams in Reisemetern
  stats: { runs: 0, naviReached: 0, crashes: 0, reiseKm: 0 },
  settings: { sound: true, speech: true, chat: true, facecam: true, quality: 'auto', volume: 0.8, radioVolume: 0.5, speechVolume: 1, effectsVolume: 1 },
  // besuchte Orte der großen Karte: Wiki-Name → Zahl der Besuche
  visits: {},
  // das gekaufte Megafon ist erstattet (refundMegafon): so viele Euro, einmal; 0: nichts erstattet
  megafonRefund: 0,
  // so viele erstattete Euro sagt der Titel noch an, bis zum ersten Besuch im Shop (megafonNoteSeen); 0: nichts
  megafonNote: 0,
  // BrunnenTV-Album der Reise (src/game/album.js): n = Nummer der letzten Folge, list = die Folgen; die Bilder dazu
  // stehen unter eigenem Schlüssel (storePicture)
  album: { n: 0, list: [] },
  // der laufende Stream, wie die Abrechnung ihn zuletzt gebucht hätte (interimStream, alle paar Sekunden und beim
  // Verlassen der Seite): Endet die Seite mitten im Stream (Tab zu, Absturz, Handy-Akku), bucht ihn der nächste Start
  // (settlePending); null: kein Stream offen
  pending: null,
  // Streams anderer Tabs, von denen ein Teil schon gebucht ist (SETTLED_MAX): [{ tab, since, money, distance,
  // naviReached, crashes }]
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
  // Stammzuschauer (game/stamm.js): je Name Streams, Abo-Monate, gemeinsame Folgen und Orte
  stamm: {},
  // das Kaugummi-Heft (game/kaugummiheft.js): Ziehungen, Scambetrüge, Runden, Farben je Kammer, Automaten je Ort
  kaugummi: { z: 0, s: 0, r: 0, w: 0, d: 0, f: {}, o: {} },
  // der 1. FC Brunnen-Fanclub (game/spezialfolgen.js): m Mitglieder, seit Folge (0: noch nicht gegründet), die letzten
  // Namen (sie tragen im Chat ihr Abzeichen)
  fanclub: { m: 0, seit: 0, namen: [] },
  // ein Jubiläum von BrunnenTV fiel aus (Brunnen ohne Wasser, Staffelfinale) und kommt in der nächsten Folge
  // (game/parts/spezial.js; Audit 8, Befund S5, 16.12.2026: vorher nur am Spiel, nach dem Neuladen verloren)
  jubelOffen: false,
};

/** Ein gespeicherter Teil-Spielstand (best, stats, …) – oder nichts, wenn dort etwas anderes steht als ein Objekt. */
const part = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/**
 * Felder aus der Zeit der klassischen Autobahn, die niemand mehr liest: der gewählte Modus, ob der Kameraschwenk
 * zum Start schon lief, Rekord und Kilometer der endlosen Strecke (best.distance, stats.totalKm) und die alten
 * Spur-Euro. Sie fallen beim Laden still weg (beim nächsten Speichern sind sie fort); Guthaben, Käufe, Album,
 * besuchte Orte, Einstellungen und die übrigen Rekorde bleiben.
 */
const RETIRED = { top: ['mode', 'seenIntro'], best: ['distance'], stats: ['totalKm', 'leftLaneEuro'] };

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
 */
export const BROKEN_KEY = KEY + '-kaputt';
let rescued = false;
/** Wurde beim Laden in dieser Sitzung ein unlesbarer Spielstand gesichert? */
export const saveRescued = () => rescued;
function rescue(raw) {
  try {
    if (!localStorage.getItem(BROKEN_KEY)) localStorage.setItem(BROKEN_KEY, raw);
    rescued = true;
  } catch (e) {
    /* kein Platz: dann bleibt es wie früher */
  }
}

export function loadSave() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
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
      best: { ...DEFAULT_SAVE.best, ...part(data.best) },
      stats: { ...DEFAULT_SAVE.stats, ...part(data.stats) },
      settings: cleanSettings(data.settings),
      upgrades: { ...part(data.upgrades) },
      visits: { ...part(data.visits) },
      album: cleanAlbum(data.album),
      pending: cleanStream(data.pending),
      settled: cleanSettled(data.settled),
      streamNote: cleanNote(data.streamNote),
      start: typeof data.start === 'string' ? data.start : null,
      startNext: typeof data.startNext === 'string' ? data.startNext : null,
      startsUsed: Array.isArray(data.startsUsed) ? data.startsUsed.filter((k) => typeof k === 'string').slice(-500) : [],
      stamm: cleanStamm(data.stamm),
      kaugummi: cleanHeft(data.kaugummi),
      fanclub: cleanFanclub(data.fanclub),
      // (ältere Stände kennen es nicht: kein Jubiläum offen; alles außer true ebenso)
      jubelOffen: data.jubelOffen === true,
    };
    for (const k of RETIRED.top) delete save[k];
    for (const k of RETIRED.best) delete save.best[k];
    for (const k of RETIRED.stats) delete save.stats[k];
    return save;
  } catch (e) {
    if (raw) rescue(raw);
    return structuredClone(DEFAULT_SAVE);
  }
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

/** Die gemerkten Teilbuchungen (settled): nur brauchbare Einträge, die letzten SETTLED_MAX. */
export function cleanSettled(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const e of raw) {
    const s = cleanStream(e);
    if (s && s.tab && Number.isFinite(s.since)) out.push({ tab: s.tab, since: s.since, money: s.money, distance: s.distance, naviReached: s.naviReached, crashes: s.crashes });
  }
  return out.slice(-SETTLED_MAX);
}

/** Was von Stream s (tab, since) schon gebucht ist (settled), sonst null. */
function settledPart(save, s) {
  if (!s.tab || !Number.isFinite(s.since) || !Array.isArray(save.settled)) return null;
  return save.settled.find((e) => e && e.tab === s.tab && e.since === s.since) || null;
}

/**
 * Stream s buchen – nur, was davon noch nicht gebucht ist (settledPart): Geld, Strecke, Ziele und Rempler als Rest,
 * die Rekorde mit dem ganzen Stream, und der Stream zählt nur beim ersten Mal. Ergebnis: { newRecord, best, done }.
 */
function book(save, s) {
  const done = settledPart(save, s);
  const best = save.best.reise || 0;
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
  const { newRecord, best, done } = book(save, s);
  if (done) save.settled = save.settled.filter((e) => e !== done);
  return { newRecord, best };
}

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
  const c = cleanStream(s);
  if (!c) return null;
  book(save, c);
  if (c.tab && Number.isFinite(c.since)) {
    const list = cleanSettled(save.settled).filter((e) => !(e.tab === c.tab && e.since === c.since));
    list.push({ tab: c.tab, since: c.since, money: c.money, distance: c.distance, naviReached: c.naviReached, crashes: c.crashes });
    save.settled = list.slice(-SETTLED_MAX);
  }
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
 * Gespeichertes Album aufräumen: nur gültige Einträge, nach Folge geordnet, jede Folge einmal, höchstens ALBUM_MAX;
 * n ist mindestens die höchste Folge der Liste. Felder, die dieser Stand nicht kennt, bleiben erhalten.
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
  return { ...a, n: Number.isInteger(a.n) && a.n >= top ? a.n : top, list };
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
  const out = new Map();
  try {
    const raw = part(JSON.parse(localStorage.getItem(PIC_KEY) || '{}'));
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
export function storePicture(n, url) {
  if (!Number.isInteger(n) || !isPicture(url) || url.length > PIC_MAX) return false;
  const pics = loadPictures();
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

export function storeSave(save) {
  const before = save.wid;
  save.wid = writeId();
  const json = JSON.stringify(save);
  // Ist der Speicher voll, weichen erst Bilder des Albums: Guthaben und Rekorde gehen vor
  for (let tries = 0; ; tries++) {
    try {
      localStorage.setItem(KEY, json);
      return true;
    } catch (e) {
      if (tries > 3 || !trimPictures()) {
        // (nicht geschrieben: Die Kennung bleibt die des Stands im Speicher)
        save.wid = before;
        return false;
      }
    }
  }
}

export function resetSave() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(PIC_KEY);
  } catch (e) {
    /* egal */
  }
  return structuredClone(DEFAULT_SAVE);
}

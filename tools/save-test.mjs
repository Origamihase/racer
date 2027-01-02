// Prüft ohne Browser, was beim Laden der Seite als Erstes entschieden wird:
// - Spielstand (src/save.js gegen einen Ersatz für localStorage): Alte Stände laden – einer vom Stand „main“ (ohne
//   visits, best.reise), einer dieses Zweigs aus der Zeit mit zwei Modi (klassische Autobahn und Reise, mit Album),
//   einer mit Feldern, die niemand kennt (was sie enthalten, übersteht Laden und Speichern), kaputte und ein
//   gesperrter Speicher. Von der klassischen Autobahn bleibt nichts: Ihre Rekorde und Felder fallen still weg,
//   Guthaben, Käufe, Album, besuchte Orte und Einstellungen bleiben.
// - Kartendaten (src/map/credits.js): Die Hinweise der Höhenquellen passen zu den Ländern, die die Karte berührt;
//   GeoNames, ESA WorldCover und OpenStreetMap (Flüsse, ODbL) stehen mit Link, Lizenz und Nachweis darin.
// node tools/save-test.mjs
let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// --- Ersatz für localStorage -------------------------------------------------------------------------------------------
const KEY = 'mini-adam-tesla-navi-v1';
const box = new Map();
let locked = false;
// voll: setItem wirft für jeden Schlüssel, der damit mehr Platz bräuchte (QuotaExceededError)
let full = false;
globalThis.localStorage = {
  getItem: (k) => {
    if (locked) throw new Error('gesperrt');
    return box.has(k) ? box.get(k) : null;
  },
  setItem: (k, v) => {
    if (locked) throw new Error('gesperrt');
    if (full && String(v).length > (box.has(k) ? box.get(k).length : 0)) throw new DOMException('Speicher voll', 'QuotaExceededError');
    box.set(k, String(v));
  },
  removeItem: (k) => {
    if (locked) throw new Error('gesperrt');
    box.delete(k);
  },
};
const { DEFAULT_SAVE, loadSave, storeSave, resetSave, settleStream, settlePending, saveRescued, BROKEN_KEY, BROKEN_KEY_NEU, livePending, PENDING_LIVE_MS, SETTLED_MAX, mergeSave, sameSave, saveDelta, applyDelta, cleanVv, parseSave, PIC_KEY, MEGAFON_PRICE, refundMegafon, GONE_MAX, GAESTE_MAX } = await import('../src/save.js');
const { DISCORD_NAMEN } = await import('../src/data-discord.js');
const put = (v) => box.set(KEY, typeof v === 'string' ? v : JSON.stringify(v));
/** Felder der klassischen Autobahn, die kein geladener Stand mehr trägt (save.js RETIRED). */
const RETIRED = { top: ['mode', 'seenIntro'], best: ['distance'], stats: ['totalKm', 'leftLaneEuro'] };
const retired = (s) => [...RETIRED.top.filter((k) => k in s), ...RETIRED.best.filter((k) => k in s.best).map((k) => 'best.' + k), ...RETIRED.stats.filter((k) => k in s.stats).map((k) => 'stats.' + k)];
/** Hat der Stand alles, was das Spiel ohne Nachfragen liest – und nichts mehr von der klassischen Autobahn? */
function whole(s, what) {
  ok(typeof s.wallet === 'number' && isFinite(s.wallet), `${what}: Guthaben ${s.wallet}`);
  for (const k of ['upgrades', 'best', 'stats', 'settings', 'visits']) ok(s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]), `${what}: ${k} fehlt oder ist kein Objekt`);
  for (const [k, v] of Object.entries(DEFAULT_SAVE.best)) ok(typeof s.best[k] === typeof v, `${what}: best.${k}`);
  for (const [k, v] of Object.entries(DEFAULT_SAVE.stats)) ok(typeof s.stats[k] === typeof v, `${what}: stats.${k}`);
  for (const [k, v] of Object.entries(DEFAULT_SAVE.settings)) ok(typeof s.settings[k] === typeof v, `${what}: settings.${k}`);
  ok(!retired(s).length, `${what}: trägt noch ${retired(s).join(', ')}`);
}

// --- Spielstand ----------------------------------------------------------------------------------------------------------
// leer: der Standard, und zwar jedes Mal ein eigener (wer ihn ändert, ändert nicht die Vorlage)
{
  const a = loadSave();
  ok(same(a, DEFAULT_SAVE), 'Ohne Spielstand kommt nicht der Standard');
  a.best.reise = 5;
  a.visits.Hanau = 1;
  ok(DEFAULT_SAVE.best.reise === 0 && !('Hanau' in DEFAULT_SAVE.visits) && loadSave().best.reise === 0, 'Der Standard-Spielstand wird geteilt statt kopiert');
}
// Stand „main“ (nur die klassische Autobahn): ohne visits, best.reise, stats.reiseKm, settings.facecam – dafür mit
// Rekord und Kilometern der endlosen Strecke, dem alten stats.leftLaneEuro und seenIntro
const MAIN = {
  wallet: 137.42, upgrades: { starlink: 1, wischer: 2 }, best: { distance: 48211.5, earned: 96.3, viewers: 1804 },
  stats: { runs: 12, totalKm: 301.7, naviReached: 31, crashes: 9, leftLaneEuro: 12.5 },
  settings: { sound: false, speech: true, chat: true, quality: 'mittel', volume: 0.35 }, seenIntro: true,
};
{
  put(MAIN);
  const s = loadSave();
  whole(s, 'Stand von main');
  ok(s.wallet === 137.42 && same(s.upgrades, MAIN.upgrades) && s.best.earned === 96.3 && s.best.viewers === 1804, 'Stand von main: Guthaben, Upgrades oder Rekorde gingen verloren');
  ok(s.stats.runs === 12 && s.stats.naviReached === 31 && s.stats.crashes === 9, 'Stand von main: Statistik ging verloren');
  ok(s.settings.sound === false && s.settings.quality === 'mittel' && s.settings.volume === 0.35 && s.settings.facecam === true, 'Stand von main: Einstellungen gingen verloren');
  ok(s.best.reise === 0 && s.stats.reiseKm === 0 && same(s.visits, {}) && same(s.album, DEFAULT_SAVE.album), 'Stand von main: Die neuen Felder haben nicht ihren Standard');
  ok(storeSave(s) && retired(JSON.parse(box.get(KEY))).length === 0, 'Stand von main: Nach dem Speichern stehen die klassischen Felder noch im Speicher');
}
// Stand dieses Zweigs aus der Zeit mit zwei Modi (zuletzt klassisch gespielt): klassischer Rekord und Kilometer neben
// Reise-Rekord, Reisekilometern, besuchten Orten, Album und dem erstatteten Megafon
const ALBUM = { n: 3, list: [{ n: 1, p: 'Hanau', k: 'fountainBowls', t: 1763650000000, u: 1104 }, { n: 3, p: 'Würzburg', k: 'fountainGrand', t: 1763660000000, u: 1180, d: 'kiliani' }] };
const AUSBAU = {
  ...MAIN, mode: 'klassik', best: { ...MAIN.best, reise: 187400 }, stats: { runs: 14, totalKm: 301.7, naviReached: 35, crashes: 9, reiseKm: 412.6 },
  settings: { ...MAIN.settings, facecam: false }, visits: { Hanau: 3, 'Frankfurt am Main': 1 }, album: ALBUM, megafonRefund: 450,
};
{
  put(AUSBAU);
  const s = loadSave();
  whole(s, 'Stand des Zweigs');
  ok(s.wallet === 137.42 && same(s.upgrades, MAIN.upgrades) && same({ n: s.album.n, list: s.album.list }, ALBUM) && s.megafonRefund === 450, 'Stand des Zweigs: Guthaben, Käufe, Album oder die Erstattung gingen verloren');
  // (ein Album von vor dem 19.12.2026 bekommt seine Zusammenfassung aus der Liste: Audit 11, Befund L1)
  ok(same(s.album.orte, { Hanau: 1, Würzburg: 1 }) && same(s.album.ziele, s.album.orte) && same(s.album.z, { an: 2 }), `Stand des Zweigs: Zusammenfassung des Albums ${JSON.stringify({ orte: s.album.orte, ziele: s.album.ziele, z: s.album.z })}`);
  ok(s.best.reise === 187400 && s.best.earned === 96.3 && s.best.viewers === 1804 && s.stats.reiseKm === 412.6 && s.stats.runs === 14 && same(s.visits, AUSBAU.visits) && s.settings.facecam === false && s.settings.volume === 0.35, 'Stand des Zweigs: Rekorde, Kilometer, Orte oder Einstellungen gingen verloren');
  ok(storeSave(s) && same(loadSave(), s), 'Gespeichert und geladen ist nicht mehr derselbe Stand');
  ok(retired(JSON.parse(box.get(KEY))).length === 0, 'Stand des Zweigs: Nach dem Speichern stehen die klassischen Felder noch im Speicher');
}
// Felder, die niemand kennt: oben, in den Teilen und geschachtelt – ihr Inhalt übersteht Laden und Speichern
{
  const future = {
    ...AUSBAU, sammlung: [{ n: 1, ort: 'Hanau', bild: 'data:…' }], akku: { kwh: 75, laden: [1, 2, 3] }, flag: false, zahl: 0, text: '',
    best: { ...AUSBAU.best, etappe: 303.2 }, stats: { ...AUSBAU.stats, tanken: 4 }, settings: { ...AUSBAU.settings, hud: 'klein' },
  };
  put(future);
  const s = loadSave();
  whole(s, 'Stand mit unbekannten Feldern');
  ok(storeSave(s), 'Speichern schlägt fehl');
  const again = JSON.parse(box.get(KEY));
  for (const k of ['sammlung', 'akku', 'flag', 'zahl', 'text']) ok(same(again[k], future[k]), `Unbekanntes Feld „${k}“ übersteht Laden und Speichern nicht`);
  ok(again.best.etappe === 303.2 && again.stats.tanken === 4 && again.settings.hud === 'klein', 'Unbekannte Felder in best, stats oder settings gehen verloren');
  ok(same(loadSave(), s), 'Zweites Laden ergibt einen anderen Stand');
}
// kaputt: kein JSON, kein Objekt, falsche Arten in den Feldern – das Spiel bekommt immer einen ganzen Stand
for (const [what, raw] of [
  ['abgeschnitten', '{"wallet":12,"best":{"dist'], ['leer', ''], ['null', 'null'], ['Zahl', '42'], ['Text', '"hallo"'], ['Liste', '[1,2,3]'],
  ['Teile sind keine Objekte', JSON.stringify({ wallet: '12,5', upgrades: 3, best: 'weit', stats: [1, 2], settings: null, visits: 'Hanau' })],
]) {
  put(raw);
  const s = loadSave();
  whole(s, 'kaputter Stand (' + what + ')');
  ok(storeSave(s) && same(loadSave(), s), `kaputter Stand (${what}): nach dem Speichern lädt etwas anderes`);
}
{
  put(JSON.stringify({ ...MAIN, wallet: 'viel' }));
  const s = loadSave();
  ok(s.wallet === 0 && s.best.earned === MAIN.best.earned, 'Ein Guthaben, das keine Zahl ist, wird nicht zu 0 – oder reißt den Rest mit');
}
// Einstellungen mit falschem Typ oder Wert: nur diese fallen auf den Standard, die übrigen und unbekannte bleiben
{
  const settings = { sound: 'ja', speech: false, chat: 1, facecam: false, quality: 7, volume: 'laut', steerSens: 0.4, hud: 'klein' };
  put(JSON.stringify({ ...MAIN, settings }));
  const s = loadSave().settings;
  const d = DEFAULT_SAVE.settings;
  ok(s.sound === d.sound && s.chat === d.chat && s.quality === d.quality && s.volume === d.volume, `Kaputte Einstellungen bleiben stehen: ${JSON.stringify(s)}`);
  ok(s.speech === false && s.facecam === false && s.steerSens === 0.4 && s.hud === 'klein', `Gültige oder unbekannte Einstellungen gehen verloren: ${JSON.stringify(s)}`);
  for (const [volume, keep] of [[0, true], [1, true], [0.35, true], [-0.1, false], [1.5, false], [null, false], [NaN, false]]) {
    put(JSON.stringify({ ...MAIN, settings: { ...MAIN.settings, volume } }));
    const v = loadSave().settings.volume;
    ok(keep ? v === volume : v === d.volume, `Lautstärke ${volume}: geladen ${v}`);
  }
  for (const quality of ['auto', 'hoch', 'mittel', 'niedrig']) {
    put(JSON.stringify({ ...MAIN, settings: { ...MAIN.settings, quality } }));
    ok(loadSave().settings.quality === quality, `Qualität ${quality} geht verloren`);
  }
}
// ein ausgefallenes Jubiläum von BrunnenTV (save.jubelOffen, game/parts/spezial.js; Audit 8, Befund S5, 16.12.2026):
// Ältere Stände kennen es nicht – keins offen; true übersteht Laden und Speichern, alles andere heißt: keins
{
  put(MAIN);
  ok(loadSave().jubelOffen === false, `Stand ohne jubelOffen: geladen ${loadSave().jubelOffen}`);
  put({ ...MAIN, jubelOffen: true });
  const s = loadSave();
  ok(s.jubelOffen === true && storeSave(s) && loadSave().jubelOffen === true, 'Ein offenes Jubiläum übersteht Laden und Speichern nicht');
  for (const v of ['ja', 'true', 1, null, {}, [true]]) {
    put({ ...MAIN, jubelOffen: v });
    ok(loadSave().jubelOffen === false, `jubelOffen ${JSON.stringify(v)}: geladen ${JSON.stringify(loadSave().jubelOffen)}`);
  }
}
// Was der Spieler beim Mitleidskauf schon kann (kannEinparken, kenntKaufmenue: game/marktkauf.js, 27.12.2026): Ältere Stände kennen
// es nicht, dann erklärt es das Studio noch einmal; true übersteht Laden und Speichern, alles andere heißt: noch nicht
for (const k of ['kannEinparken', 'kenntKaufmenue']) {
  put(MAIN);
  ok(loadSave()[k] === false, `Stand ohne ${k}: geladen ${loadSave()[k]}`);
  put({ ...MAIN, [k]: true });
  const s = loadSave();
  ok(s[k] === true && storeSave(s) && loadSave()[k] === true, `${k} übersteht Laden und Speichern nicht`);
  for (const v of ['ja', 1, null, {}]) {
    put({ ...MAIN, [k]: v });
    ok(loadSave()[k] === false, `${k} ${JSON.stringify(v)}: geladen ${JSON.stringify(loadSave()[k])}`);
  }
}
// Der wievielte Besuch eines Erlebnisses der nächste ist (game/erlebnis.js, 28.12.2026): eine ganze Zahl, sonst der erste
for (const [war, ist] of [[undefined, 0], [2, 2], [-1, 0], [1.5, 1], ['3', 3], ['x', 0], [null, 0]]) {
  const { erlebnisse } = parseSave(JSON.stringify({ ...DEFAULT_SAVE, erlebnisse: { kinderauto: war } }));
  ok((erlebnisse.kinderauto ?? 0) === ist, `erlebnisse.kinderauto ${war} wird ${erlebnisse.kinderauto} statt ${ist}`);
}
// (am 28.12.2026 hieß der Zähler für Ed Debbie’s noch edBesuche)
ok(parseSave(JSON.stringify({ ...DEFAULT_SAVE, erlebnisse: undefined, edBesuche: 2 })).erlebnisse.edDebevics === 2, 'edBesuche geht beim Laden verloren');
// (gefunden von Codex am 28.12.2026: Ein beschädigter Zähler warf den ganzen Spielstand weg)
{
  const s = parseSave(JSON.stringify({ wallet: 123.45, stats: { runs: 55 }, edBesuche: { toString: 0 } }));
  ok(s?.wallet === 123.45 && s.stats.runs === 55 && !s.erlebnisse.edDebevics, 'Ein beschädigter alter Zähler verwirft den übrigen Spielstand');
  for (const kaputt of [true, 1.5, -2, 'zwei']) ok(!parseSave(JSON.stringify({ ...DEFAULT_SAVE, erlebnisse: undefined, edBesuche: kaputt })).erlebnisse.edDebevics, `edBesuche ${kaputt} zählt als Besuch`);
}
for (const kaputt of [null, 3, 'kinderauto', [2]]) {
  const { erlebnisse } = parseSave(JSON.stringify({ ...DEFAULT_SAVE, erlebnisse: kaputt }));
  ok(Object.keys(erlebnisse).length === 0, `erlebnisse ${JSON.stringify(kaputt)} wird ${JSON.stringify(erlebnisse)}`);
}
// Wer als Gast eines Erlebnisses schon da war (game/erlebnis.js nachDemBesuch, #657): Es übersteht Laden und Speichern, sonst käme nach jedem Start derselbe
{
  const s = loadSave();
  const war = { runde: ['Becca', 'Sven', '🎄 ⭐zinnia⭐ 🎄'], zuletzt: ['Sven', '🎄 ⭐zinnia⭐ 🎄'] };
  s.gaesteDran = war;
  ok(storeSave(s) && same(loadSave().gaesteDran, war), `gaesteDran übersteht Laden und Speichern nicht: ${JSON.stringify(loadSave().gaesteDran)}`);
  ok(GAESTE_MAX > DISCORD_NAMEN.length, `gaesteDran fasst nur ${GAESTE_MAX} von ${DISCORD_NAMEN.length} Gästen: Dann käme mancher zweimal, bevor alle da waren`);
  for (const [war, ist] of [[undefined, 0], [null, 0], [7, 0], ['Becca', 0], [[1, 'Becca', null, 'x'.repeat(61)], 1], [Array(GAESTE_MAX + 5).fill('Sven'), GAESTE_MAX]]) {
    for (const feld of ['runde', 'zuletzt']) {
      const { gaesteDran: G } = parseSave(JSON.stringify({ ...DEFAULT_SAVE, gaesteDran: { runde: [], zuletzt: [], [feld]: war } }));
      ok(G.runde.length === (feld === 'runde' ? ist : 0) && G.zuletzt.length === (feld === 'zuletzt' ? ist : 0), `gaesteDran.${feld} ${JSON.stringify(war)?.slice(0, 40)}: ${JSON.stringify(G).slice(0, 60)}`);
    }
  }
  for (const kaputt of [undefined, null, 3, 'Becca', ['Becca']]) ok(same(parseSave(JSON.stringify({ ...DEFAULT_SAVE, gaesteDran: kaputt })).gaesteDran, { runde: [], zuletzt: [] }), `gaesteDran ${JSON.stringify(kaputt)} beginnt nicht von vorn`);
}
// der Beginn des letzten Streams (save.letzterStream, gedaechtnis.js; Audit 11 R5-K1, 19.12.2026): Ältere Stände kennen
// ihn nicht – unbekannt (null; das Studio nennt dann keine Folgen „vom letzten Mal“); eine Zahl übersteht Laden und
// Speichern, alles andere heißt: unbekannt. Zwei Tabs: Wer ihn geändert hat, dessen gilt – auch über saveDelta.
{
  put(MAIN);
  ok(loadSave().letzterStream === null, `Stand ohne letzterStream: geladen ${loadSave().letzterStream}`);
  ok(DEFAULT_SAVE.letzterStream === null && resetSave().letzterStream === null, 'Neuer Spielstand kennt einen letzten Stream');
  put({ ...MAIN, letzterStream: 1766140000000 });
  const s = loadSave();
  ok(s.letzterStream === 1766140000000 && storeSave(s) && loadSave().letzterStream === 1766140000000, 'Der letzte Stream übersteht Laden und Speichern nicht');
  for (const v of ['1766140000000', true, {}, [5], NaN]) {
    put({ ...MAIN, letzterStream: v });
    ok(loadSave().letzterStream === null, `letzterStream ${JSON.stringify(v)}: geladen ${JSON.stringify(loadSave().letzterStream)}`);
  }
  const b = { ...structuredClone(DEFAULT_SAVE), letzterStream: 100 };
  const o = { ...b, letzterStream: 200 };
  const t = { ...b, wallet: 5 };
  for (const [m, wie] of [[mergeSave(b, o, t), 'mergeSave'], [applyDelta(saveDelta(b, o), t), 'saveDelta']]) {
    ok(m.letzterStream === 200 && m.wallet === 5, `${wie}: letzter Stream dieser Seite geht verloren (${m.letzterStream}, ${m.wallet})`);
  }
  ok(mergeSave(b, { ...b, wallet: 7 }, { ...b, letzterStream: 300 }).letzterStream === 300, 'mergeSave: letzter Stream von drüben geht verloren');
}
// gesperrter Speicher: Standard laden, Speichern meldet false, nichts wirft
{
  locked = true;
  let s = null;
  let stored = true;
  try {
    s = loadSave();
    stored = storeSave(s);
    resetSave();
  } catch (e) {
    ok(false, 'Gesperrter Speicher wirft: ' + e.message);
  }
  ok(s && same(s, DEFAULT_SAVE) && stored === false, 'Gesperrter Speicher: kein Standard-Stand oder Speichern meldet Erfolg');
  locked = false;
  put(AUSBAU);
  box.set(PIC_KEY, '{}');
  // (der alte Stand bleibt stehen, bis der Aufrufer den neuen schreibt: Ein anderer Tab, der dazwischen liest, fände
  // sonst keinen; die Bilder sind fort; der neue Stand beginnt eine neue Zeit, era)
  const neu = resetSave();
  ok(same({ ...neu, era: '' }, DEFAULT_SAVE) && typeof neu.era === 'string' && neu.era !== '' && resetSave().era !== neu.era && box.get(KEY) === JSON.stringify(AUSBAU) && !box.has(PIC_KEY), `Zurücksetzen: ${JSON.stringify({ era: neu.era, alt: box.has(KEY), bilder: box.has(PIC_KEY) })}`);
  // (die Zeit davor kommt in gone, die jüngste zuerst, höchstens GONE_MAX: Ein Stand aus ihr ist überholt – zweite
  // Durchsicht der Folge zu Audit 9, 17.12.2026)
  const vorher = { ...DEFAULT_SAVE, era: 'e3', gone: ['e2', 'e1'] };
  const danach = resetSave(vorher);
  ok(same(danach.gone, ['e3', 'e2', 'e1']) && danach.era !== 'e3' && same(vorher.gone, ['e2', 'e1']) && vorher.era === 'e3', `Zurücksetzen merkt die abgelöste Zeit: ${JSON.stringify({ gone: danach.gone, vorher: vorher.gone })}`);
  let kette = { ...DEFAULT_SAVE, era: 'x0' };
  let zuletzt = '';
  for (let i = 0; i < GONE_MAX + 3; i++) {
    zuletzt = kette.era;
    kette = resetSave(kette);
  }
  ok(kette.gone.length === GONE_MAX && kette.gone[0] === zuletzt && new Set(kette.gone).size === GONE_MAX && !kette.gone.includes('x0') && !kette.gone.includes(kette.era), `gone nach ${GONE_MAX + 3} Zurücksetzen: ${JSON.stringify(kette.gone)}`);
  ok(same(resetSave({ ...DEFAULT_SAVE, era: null }).gone, []) && same(resetSave().gone, []) && same(resetSave({ era: 'e9', gone: 'kaputt' }).gone, ['e9']), 'Zurücksetzen ohne lesbare Zeit davor merkt eine');
}

// --- Zwischenstand eines Streams: Endet die Seite mitten im Stream, bucht ihn der nächste Start ----------------------
{
  box.clear();
  const a = loadSave();
  a.wallet = 100;
  a.best.reise = 5000;
  // ein Stream läuft, der Zwischenstand steht im Speicher; dann geht die Seite zu
  a.pending = { money: 42.5, distance: 12000, peakViewers: 900, naviReached: 2, crashes: 1 };
  storeSave(a);
  const b = loadSave();
  ok(same(b.pending, a.pending), 'Der Zwischenstand übersteht Speichern und Laden nicht');
  const got = settlePending(b);
  ok(got && got.money === 42.5, 'settlePending liefert den gebuchten Stream nicht');
  ok(b.pending === null, 'Nach dem Buchen steht der Zwischenstand noch da');
  ok(b.wallet === 142.5 && b.best.reise === 12000 && b.stats.runs === 1 && b.stats.naviReached === 2 && b.stats.crashes === 1 && b.best.viewers === 900, `Gebucht wird falsch: ${JSON.stringify({ w: b.wallet, best: b.best, stats: b.stats })}`);
  ok(Math.abs(b.stats.reiseKm - 12) < 1e-9, 'Reisekilometer des abgebrochenen Streams fehlen');
  ok(same(b.streamNote, { money: 42.5, distance: 12000 }), 'Der Titel erfährt nicht, was der abgebrochene Stream gebracht hat');
  ok(settlePending(b) === null && b.wallet === 142.5, 'Ein Zwischenstand wird zweimal gebucht');
  storeSave(b);
  const c = loadSave();
  ok(c.pending === null && same(c.streamNote, b.streamNote), 'Hinweis oder erledigter Zwischenstand gehen beim Speichern verloren');
  // ein abgebrochener Stream im Minus: Der Titel nennt, was wirklich vom Guthaben abging – ganz, auch unter null
  const m = loadSave();
  m.wallet = 120;
  m.pending = { money: -325, distance: 23400, peakViewers: 1, naviReached: 0, crashes: 3 };
  settlePending(m);
  ok(m.wallet === -205 && same(m.streamNote, { money: -325, distance: 23400 }), `Abbruch im Minus: Guthaben ${m.wallet}, Hinweis ${JSON.stringify(m.streamNote)}`);
  // ein Stream im Minus (Schäden, Bußgelder): Das Guthaben geht unter null, und die Schulden bleiben stehen
  const d = loadSave();
  d.wallet = 10;
  settleStream(d, { money: -325, distance: 800, peakViewers: 300, naviReached: 0, crashes: 3 });
  ok(d.wallet === -315, `Stream im Minus: Guthaben ${d.wallet} statt −315`);
  // der Rekord zählt erst ab 50 Reisemetern
  const e = loadSave();
  e.best.reise = 0;
  ok(settleStream(e, { money: 0, distance: 40, peakViewers: 0, naviReached: 0, crashes: 0 }).newRecord === false, 'Ein Stream von 40 m ist ein neuer Rekord');
  ok(settleStream(e, { money: 0, distance: 9000, peakViewers: 0, naviReached: 0, crashes: 0 }).newRecord === true, 'Ein Stream von 9 km ist kein neuer Rekord');
  // kaputte Zwischenstände: nichts wird gebucht, nichts wirft
  for (const bad of [{ money: 'viel', distance: 1 }, { money: 5 }, [], 7, 'x', { money: NaN, distance: 3 }]) {
    put({ ...DEFAULT_SAVE, wallet: 7, pending: bad });
    const f = loadSave();
    ok(f.pending === null, `Kaputter Zwischenstand ${JSON.stringify(bad)} wird nicht verworfen`);
    ok(settlePending(f) === null && f.wallet === 7, `Kaputter Zwischenstand ${JSON.stringify(bad)} ändert das Guthaben`);
  }
  put({ ...DEFAULT_SAVE, streamNote: { money: 'x' } });
  ok(loadSave().streamNote === null, 'Kaputter Titel-Hinweis wird nicht verworfen');
  console.log('Zwischenstand: Buchen nach Abbruch, Minus, Rekordgrenze und kaputte Stände geprüft');
}

// --- Zwei Tabs: Teilbuchungen, Zeitregel, Schreibkennung (Audit 9, Befunde ZS1/ZS6/ZT8, 16.12.2026) ---------------------
// Bucht ein Tab den Zwischenstand eines anderen, merkt er es sich (settled): Jede spätere Buchung desselben Streams bringt
// nur den Rest, und er zählt einmal. Die Zeitregel (nur ohne Web Locks) hält einen Zwischenstand aus der Zukunft (die
// Uhr wurde zurückgestellt) oder einen beim Verlassen geschriebenen (gone) nicht für laufend. Jedes Speichern trägt eine
// neue Kennung (wid). Die Abläufe mit Tabs, Sperren und Ereignissen prüft tools/tabs-test.mjs.
{
  box.clear();
  const s = loadSave();
  s.wallet = 10;
  const zs = (money, distance, navi, crashes, extra = {}) => ({ money, distance, peakViewers: 50, naviReached: navi, crashes, tab: 'a', at: 1, since: 1000, ...extra });
  s.pending = zs(30, 400, 1, 0);
  settlePending(s, { note: false });
  ok(s.wallet === 40 && s.stats.runs === 1 && s.streamNote === null && s.pending === null && same(s.settled, [{ tab: 'a', since: 1000, money: 30, distance: 400, naviReached: 1, crashes: 0, at: 1 }]), `Fremder Zwischenstand gebucht: ${JSON.stringify({ w: s.wallet, runs: s.stats.runs, note: s.streamNote, settled: s.settled })}`);
  // derselbe Stream, ein späterer Zwischenstand: nur der Rest
  s.pending = zs(50, 900, 2, 1, { at: 2 });
  settlePending(s);
  ok(s.wallet === 60 && s.stats.runs === 1 && Math.abs(s.stats.reiseKm - 0.9) < 1e-9 && s.stats.naviReached === 2 && s.stats.crashes === 1 && same(s.streamNote, { money: 20, distance: 900 }) && s.settled.length === 1 && s.settled[0].money === 50, `Späterer Zwischenstand desselben Streams: ${JSON.stringify({ w: s.wallet, runs: s.stats.runs, km: s.stats.reiseKm, note: s.streamNote, settled: s.settled })}`);
  // sein Tab rechnet am Ende ab: wieder nur der Rest, die Marke sagt jetzt „fertig gebucht“ (fin), der Rekord zählt den
  // ganzen Stream
  settleStream(s, zs(70, 1000, 2, 1));
  const fin = s.settled.length === 1 && s.settled[0].fin === true && s.settled[0].money === 70 && s.settled[0].distance === 1000;
  ok(s.wallet === 80 && s.stats.runs === 1 && Math.abs(s.stats.reiseKm - 1) < 1e-9 && s.stats.naviReached === 2 && fin && s.best.reise === 1000 && s.best.earned === 70, `Abrechnung nach einer Teilbuchung: ${JSON.stringify({ w: s.wallet, runs: s.stats.runs, km: s.stats.reiseKm, settled: s.settled, best: s.best })}`);
  // (Folge zu Audit 9, 17.12.2026) ein Zwischenstand des fertig gebuchten Streams, der danach noch auftaucht (ein anderer
  // Tab schrieb ihn im selben Augenblick), bringt nichts mehr, auch keinen Hinweis im Titel
  s.pending = zs(90, 1100, 3, 2, { at: 3 });
  ok(settlePending(s) === null && s.wallet === 80 && s.stats.runs === 1 && Math.abs(s.stats.reiseKm - 1) < 1e-9 && s.stats.naviReached === 2 && s.pending === null && same(s.streamNote, { money: 20, distance: 900 }), `Später Zwischenstand eines fertig gebuchten Streams: ${JSON.stringify({ w: s.wallet, runs: s.stats.runs, note: s.streamNote })}`);
  // ein neuer Stream desselben Tabs (anderes since) zählt neu, ganz – auch er ist danach als fertig gebucht gemerkt
  settleStream(s, zs(5, 100, 0, 0, { since: 2000 }));
  ok(s.wallet === 85 && s.stats.runs === 2 && s.settled.length === 2 && s.settled[1].since === 2000 && s.settled[1].fin === true, `Neuer Stream desselben Tabs: ${s.wallet} €, ${s.stats.runs} Streams, ${JSON.stringify(s.settled)}`);
  // ohne Kennung des Tabs (Prüfstände, alte Aufrufe) merkt sich die Abrechnung nichts
  const ohne = loadSave();
  settleStream(ohne, { money: 3, distance: 10 });
  ok(ohne.wallet === 3 && !ohne.settled.length, `Abrechnung ohne Kennung: ${JSON.stringify(ohne.settled)}`);
  // Speichern und Laden: Marken bleiben, kaputte fallen weg, höchstens SETTLED_MAX (die jüngsten)
  const viele = Array.from({ length: SETTLED_MAX + 4 }, (_, i) => ({ tab: 't' + i, since: i, money: i, distance: i, naviReached: 0, crashes: 0 }));
  put({ ...DEFAULT_SAVE, settled: [{ tab: 7, since: 1, money: 1, distance: 1 }, 'x', null, { tab: 'y', money: 1, distance: 1 }, ...viele] });
  const l = loadSave();
  ok(l.settled.length === SETTLED_MAX && l.settled.every((e) => typeof e.tab === 'string' && Number.isFinite(e.since)) && l.settled.at(-1).tab === 't' + (SETTLED_MAX + 3), `Marken nach dem Laden: ${JSON.stringify(l.settled.map((e) => e.tab))}`);
  put({ ...DEFAULT_SAVE, settled: 'kaputt' });
  ok(same(loadSave().settled, []), 'Kaputte Marken werden nicht verworfen');
  // je Art die jüngsten SETTLED_MAX (trimSettled): Viele Neustarts verdrängen nicht die Teilbuchung eines Tabs, der
  // eingefroren noch läuft – endet er Stunden später, bringt er nur den Rest
  const eis = loadSave();
  eis.pending = zs(30, 400, 1, 0, { tab: 'eis', since: 7 });
  settlePending(eis, { note: false });
  for (let i = 0; i < SETTLED_MAX + 3; i++) settleStream(eis, zs(1, 10, 0, 0, { tab: 'neu', since: 100 + i }));
  const teilEis = eis.settled.find((e) => e.tab === 'eis');
  ok(eis.settled.filter((e) => e.fin).length === SETTLED_MAX && teilEis && !teilEis.fin && eis.settled.at(-1).since === 100 + SETTLED_MAX + 2, `Viele fertige Streams verdrängen eine Teilbuchung: ${JSON.stringify(eis.settled.map((e) => e.tab + '/' + e.since + (e.fin ? 'F' : '')))}`);
  const w0 = eis.wallet;
  settleStream(eis, zs(45, 600, 1, 0, { tab: 'eis', since: 7 }));
  ok(eis.wallet === w0 + 15 && eis.stats.runs === SETTLED_MAX + 4, `Der eingefrorene Tab endet danach: ${eis.wallet - w0} € statt 15, ${eis.stats.runs} Streams`);
  put({ ...DEFAULT_SAVE, settled: [{ tab: 'p', since: 1, money: 1, distance: 1, naviReached: 0, crashes: 0 }, ...viele.map((e) => ({ ...e, fin: true }))] });
  const lf = loadSave();
  ok(lf.settled.length === SETTLED_MAX + 1 && lf.settled[0].tab === 'p' && lf.settled.at(-1).tab === 't' + (SETTLED_MAX + 3), `Laden: je Art die jüngsten: ${JSON.stringify(lf.settled.map((e) => e.tab))}`);
  // … und andersherum: Nach SETTLED_MAX abgebrochenen Streams (F5, Absturz: ihre Teilbuchung wird nie fertig) bleibt
  // der nächste fertig gebuchte stehen (Durchsicht der Folge zu Audit 9: Er fiel gleich wieder heraus, und bucht ein
  // anderer Tab im selben Augenblick dessen Zwischenstand, zählte der Stream doppelt)
  const voll = loadSave();
  for (let i = 0; i < SETTLED_MAX; i++) {
    voll.pending = zs(1, 10, 1, 0, { tab: 'f5-' + i, since: 200 + i });
    settlePending(voll, { note: false });
  }
  settleStream(voll, zs(50, 100, 0, 0, { tab: 'jetzt', since: 300 }));
  const jetzt = voll.settled.find((e) => e.tab === 'jetzt');
  ok(jetzt && jetzt.fin && voll.settled.filter((e) => !e.fin).length === SETTLED_MAX, `Volle Liste der Teilbuchungen: ${JSON.stringify(voll.settled.map((e) => e.tab + (e.fin ? 'F' : '')))}`);
  // #543: Ein Neustart schließt die alte Seite endgültig (gone). Die Buchungen dieser Seiten dürfen weder
  // die eines eingefrorenen Tabs noch fertige Abrechnungen verdrängen. Beim nächsten Laden gilt dasselbe.
  const gemischt = structuredClone(DEFAULT_SAVE);
  gemischt.pending = zs(30, 400, 1, 0);
  settlePending(gemischt);
  settleStream(gemischt, zs(4, 100, 0, 0, { tab: 'fertig' }));
  for (let i = 0; i < SETTLED_MAX + 2; i++) {
    gemischt.pending = zs(1, 10, 0, 0, { tab: 'neu' + i, since: 2000 + i, gone: true });
    settlePending(gemischt);
  }
  put(gemischt);
  const neu = loadSave();
  const verlassen = neu.settled.filter((e) => e.gone);
  ok(verlassen.length === SETTLED_MAX && verlassen[0].tab === 'neu2', 'Beim Laden bleiben die letzten Buchungen verlassener Seiten nicht getrennt erhalten');
  ok(neu.settled.some((e) => e.tab === 'fertig' && e.fin), 'Nach dem Neuladen fehlt die fertige Buchung');
  settleStream(neu, zs(32, 500, 1, 0));
  ok(neu.wallet === gemischt.wallet + 2 && neu.stats.runs === gemischt.stats.runs, 'Nach vielen Neuladungen zählt die Fahrt des eingefrorenen Tabs doppelt');
  // Der Zurück-Cache kann viele noch nicht abgemeldete Seiten enthalten. Auch weit jenseits
  // der Listenlänge muss nach Neuladen und Fortsetzen der jeweils richtige Rest bleiben.
  const offen = structuredClone(DEFAULT_SAVE);
  const anzahl = 8 * SETTLED_MAX + 1;
  const seite = (i) => zs(i % 2 ? -3 : 7, 1000, 1, 0, { tab: 'seite' + i, since: 5000 + i, at: 6000 + i, lk: 1 });
  for (let i = 0; i < anzahl; i++) {
    offen.pending = seite(i);
    settlePending(offen);
  }
  put(offen);
  const zurueck = loadSave();
  ok(zurueck.settled.length === anzahl && zurueck.stats.runs === anzahl, 'Offene Teilbuchungen sind beim Buchen oder Laden verschwunden');
  const vorher = structuredClone(zurueck);
  for (let i = 0; i < anzahl; i++) {
    const p = seite(i);
    if (i % 2) {
      zurueck.pending = { ...p, gone: true };
      settlePending(zurueck);
    } else settleStream(zurueck, { ...p, money: p.money + 1 });
  }
  ok(zurueck.wallet === vorher.wallet + Math.ceil(anzahl / 2) && zurueck.stats.runs === anzahl && zurueck.stats.reiseKm === anzahl && zurueck.stats.naviReached === anzahl, 'Nach der Rückkehr wurden Geld oder Zähler doppelt gebucht');
  ok(zurueck.settled.length === 2 * SETTLED_MAX && zurueck.settled.every((e) => !e.lk && (e.fin || e.gone)), 'Die abgemeldeten und fertigen Seiten belegen noch Plätze für offene Teilbuchungen');
  // #543: Hart geschlossene Seiten ohne pagehide dürfen den Spielstand nicht unbegrenzt vergrößern.
  // Nur die Belege haben eine Grenze. Geld, Zahl der Streams und die übrigen Gruppen bleiben erhalten.
  const hart = structuredClone(zurueck);
  const anfang = hart.wallet;
  for (let i = 0; i < 502; i++) {
    hart.pending = seite(anzahl + i);
    settlePending(hart);
  }
  const letzte = hart.settled.filter((x) => x.lk);
  ok(letzte.length === 500 && letzte[0].tab === seite(anzahl + 2).tab && letzte.at(-1).tab === seite(anzahl + 501).tab, 'Nicht die letzten 500 offenen Belege erhalten');
  ok(hart.settled.length === 500 + 2 * SETTLED_MAX && hart.wallet === anfang + 251 * 4 && hart.stats.runs === anzahl + 502, 'Beleggrenze verändert Geld, Streamzahl oder abgeschlossene Buchungen');
  const kopie = parseSave(JSON.stringify(hart));
  ok(kopie && same(kopie.settled, hart.settled) && kopie.wallet === hart.wallet, 'Belege an der Obergrenze nicht wieder lesbar');
  const rand = seite(anzahl + 2);
  settleStream(kopie, { ...rand, money: rand.money + 2 });
  ok(kopie.wallet === hart.wallet + 2 && kopie.stats.runs === hart.stats.runs, 'Am ältesten erhaltenen Beleg wird mehr als der Rest gebucht');
  // Der alte Leser darf höchstens seine acht Teilbuchungen und acht Abrechnungen sehen.
  // Auch eine beschädigte zweite Liste darf den kurzen Ausschnitt nicht unlesbar machen.
  const text = JSON.parse(storeSave({ ...hart, settled: [null, ...hart.settled, { lk: 1 }] }));
  ok(text.settled.length === 2 * SETTLED_MAX && text.settledV2?.length === hart.settled.length, 'Fehlerhafte Belege im Speicherformat');
  const kurz = parseSave(JSON.stringify({ ...text, settledV2: [null, { lk: 1 }] }));
  ok(kurz && same(kurz.settled, text.settled), 'Rückfall auf die kurze Liste misslungen');
  // #543: Der Stand vor dieser Änderung vergisst beim Speichern alle bis auf acht Teilbuchungen
  // und ihre Kennzeichen, auch wenn dort nur ein Ortsbesuch dazukam. Unbekannte Felder gibt er weiter.
  for (const sign of [-1, 1]) {
    const s = structuredClone(hart);
    const alt = JSON.parse(storeSave(s));
    const teil = alt.settled.filter((e) => !e.fin).slice(-SETTLED_MAX);
    alt.settled = alt.settled.filter((e) => e.fin || teil.includes(e)).map(({ lk, gone, ...e }) => e);
    alt.visits.Mannheim = 1;
    put(alt);
    const wieder = loadSave();
    ok(same(wieder.settled, s.settled) && wieder.visits.Mannheim === 1, 'Ein älterer Tab hat beim Speichern offene Belege verdrängt');
    settleStream(wieder, { ...rand, money: rand.money + sign });
    ok(wieder.wallet === s.wallet + sign && wieder.stats.runs === s.stats.runs && wieder.stats.reiseKm === s.stats.reiseKm, 'Ältester Tab nach Versionswechsel doppelt gebucht');
    // Auch ein neuerer Zwischenstand und die Abrechnung aus dem alten Tab müssen gelten.
    const gestern = alt.settled.at(-1);
    const neu = { ...gestern, money: gestern.money + sign, distance: gestern.distance + 100, at: gestern.at + 1 };
    alt.settled[alt.settled.length - 1] = neu;
    alt.wallet += sign;
    alt.stats.reiseKm += 0.1;
    put(alt);
    const neuer = loadSave();
    settleStream(neuer, { ...neu, money: neu.money + sign });
    ok(neuer.wallet === s.wallet + 2 * sign && neuer.stats.runs === s.stats.runs, 'Neuere Teilbuchung aus dem alten Tab verworfen');
    neu.fin = true;
    put(alt);
    const fertig = loadSave();
    settleStream(fertig, gestern);
    ok(fertig.wallet === s.wallet + sign && fertig.stats.runs === s.stats.runs, 'Abrechnung des alten Tabs wieder geöffnet');
  }
  // die Zeitregel
  const mit = (at, extra = {}) => ({ ...DEFAULT_SAVE, pending: zs(1, 1, 0, 0, { tab: 'b', at, since: at, ...extra }) });
  ok(livePending(mit(1000), 'a', 1000 + PENDING_LIVE_MS - 1) && !livePending(mit(1000), 'a', 1000 + PENDING_LIVE_MS), 'Zeitregel: Ein Zwischenstand gilt nicht 45 s lang als laufend');
  ok(!livePending(mit(1000), 'a', 1000 - 60_000), 'Zeitregel: Ein Zwischenstand aus der Zukunft (Uhr zurückgestellt) gilt als laufend');
  ok(!livePending(mit(1000, { gone: true }), 'a', 1001), 'Zeitregel: Ein beim Verlassen geschriebener Zwischenstand gilt als laufend');
  ok(!livePending(mit(1000), 'b', 1001), 'Zeitregel: Der eigene Zwischenstand gilt als der eines anderen Tabs');
  put(mit(5, { gone: true }));
  ok(loadSave().pending.gone === true, 'gone übersteht das Laden nicht');
  put(mit(5, { gone: 'ja' }));
  ok(!('gone' in loadSave().pending), 'gone, das nicht true ist, bleibt stehen');
  // die Schreibkennung: neu bei jedem Speichern, im Speicher dieselbe wie im Spielstand
  box.clear();
  const k = loadSave();
  storeSave(k);
  const k1 = k.wid;
  storeSave(k);
  ok(typeof k1 === 'string' && k1 && k.wid !== k1 && loadSave().wid === k.wid, `Schreibkennung: ${k1} → ${k.wid}, im Speicher ${loadSave().wid}`);
  locked = true;
  const k2 = k.wid;
  ok(!storeSave(k) && k.wid === k2, 'Schreibkennung: Ein gescheitertes Speichern ändert sie');
  locked = false;
  console.log('Zwei Tabs: Teilbuchungen, Zeitregel und Schreibkennung geprüft');
}

// --- Kartendaten: die Hinweise der Höhenquellen gegen die Karte ---------------------------------------------------------
const { nodes } = await import('../src/map/graph.js');
const { MAP_SOURCES, TERRAIN_NOTICES } = await import('../src/map/credits.js');
const { startMemory } = await import('../src/game/gedaechtnis.js');
{
  const cc = new Set(nodes.map((n) => n.cc));
  const north = Math.max(...nodes.map((n) => n.lat));
  for (const n of TERRAIN_NOTICES) {
    const w = n.where;
    ok(!w || (w.cc ? cc.has(w.cc) : north > w.north), `Der Hinweis „${n.text.slice(0, 40)}…“ gilt für ein Gebiet, das die Karte nicht (mehr) berührt`);
    ok(n.text.length > 20 && /terrain data/.test(n.text), `Hinweis ohne Wortlaut: ${n.text}`);
  }
  // umgekehrt: Länder mit eigenem Hinweis, die die Karte berührt, stehen in der Liste – bekannt sind alle, für die die
  // Quelle einen eigenen Hinweis führt (die Karte reicht bis Vancouver und Monterrey)
  const KNOWN = { AT: 'Austria', AU: 'Australia', CA: 'Canada', GB: 'United Kingdom', MX: 'Mexico', NO: 'Norway', NZ: 'New Zealand' };
  for (const [c, name] of Object.entries(KNOWN)) ok(!cc.has(c) || TERRAIN_NOTICES.some((n) => n.where && n.where.cc === c && n.text.startsWith(name)), `Die Karte hat Straßen in ${name}, der Hinweis fehlt`);
  ok(north <= 60 || TERRAIN_NOTICES.some((n) => n.where && n.where.north === 60 && n.text.startsWith('ArcticDEM')), `Die Karte reicht bis ${north.toFixed(1)}° Nord, der Hinweis ArcticDEM fehlt`);
  for (const lead of ['Europe', 'Global ETOPO1', 'United States 3DEP']) ok(TERRAIN_NOTICES.some((n) => n.text.startsWith(lead)), `Hinweis „${lead} …“ fehlt`);
  ok(MAP_SOURCES.some((q) => q.name === 'GeoNames' && /geonames\.org/.test(q.url) && q.license === 'CC BY 4.0' && /creativecommons\.org\/licenses\/by\/4\.0/.test(q.licenseUrl) && q.changed), 'GeoNames ohne Link, Lizenz oder Hinweis auf die Anpassung');
  ok(MAP_SOURCES.some((q) => q.name === 'Natural Earth' && /naturalearthdata\.com/.test(q.url)) && MAP_SOURCES.some((q) => q.name === 'Terrain Tiles'), 'Natural Earth oder Terrain Tiles fehlen');
  ok(MAP_SOURCES.some((q) => q.name === 'OpenStreetMap' && /openstreetmap\.org\/copyright/.test(q.url) && /© OpenStreetMap-Mitwirkende/.test(q.by) && q.license === 'ODbL' && /opendatacommons\.org\/licenses\/odbl/.test(q.licenseUrl)), 'OpenStreetMap (Flüsse) ohne Nachweis, Link oder ODbL');
  ok(MAP_SOURCES.some((q) => /WorldCover/.test(q.name) && q.license === 'CC BY 4.0' && /creativecommons/.test(q.licenseUrl) && /Copernicus Sentinel/.test(q.by) && q.changed), 'ESA WorldCover ohne Nachweis, Lizenz oder Hinweis auf die Anpassung');
  // Satellitenbilder der Bodenfarben (24.12.2026): der vorgegebene Satz, das Jahr der Bilder und die Lizenz
  ok(MAP_SOURCES.some((q) => q.name === 'Sentinel-2' && q.by === 'Contains modified Copernicus Sentinel data 2019–2021' && /^https:/.test(q.licenseUrl) && q.changed), 'Sentinel-2 ohne Nachweis, Lizenz oder Hinweis auf die Änderung');
  // BSD-Lizenz der Sterndaten (23.12.2026): Copyright, die drei Bedingungen und der Haftungsausschluss gehören im Wortlaut dazu
  const sterne = MAP_SOURCES.find((q) => q.name === 'd3-celestial');
  ok(sterne?.licenseText?.[0].startsWith(sterne.by) && ['Redistribution and use in source and binary forms', '1. Redistributions of source code', '2. Redistributions in binary form', '3. Neither the name', 'THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS'].every((a) => sterne.licenseText.some((z) => z.startsWith(a))), 'd3-celestial (Sterne am Nachthimmel) ohne Copyright, Bedingungen oder Haftungsausschluss der BSD-Lizenz');
  console.log(`Kartendaten: ${TERRAIN_NOTICES.length} Hinweise der Höhenquellen passen zur Karte (${cc.size} Länder, nördlichster Knoten ${north.toFixed(1)}°)`);
}

// Unlesbarer Spielstand (Audit 4, Befund 7): Er wird gesichert, bevor das Spiel neu beginnt, und eine ältere Sicherung
// bleibt; ein Stand, der kein Objekt ist, zählt ebenso als unlesbar
{
  box.delete(BROKEN_KEY);
  const kaputt = '{"wallet": 12345, "album": {"n": 3, "li';
  put(kaputt);
  const s = loadSave();
  ok(s.wallet === 0 && box.get(BROKEN_KEY) === kaputt && saveRescued(), 'Unlesbarer Spielstand: nicht gesichert');
  storeSave(s);
  ok(box.get(BROKEN_KEY) === kaputt, 'Unlesbarer Spielstand: Sicherung nach dem Speichern weg');
  put('[1, 2, 3]');
  loadSave();
  ok(box.get(BROKEN_KEY) === kaputt, 'Unlesbarer Spielstand: die erste Sicherung wurde überschrieben');
  box.delete(BROKEN_KEY);
  put('42');
  loadSave();
  ok(box.get(BROKEN_KEY) === '42', 'Spielstand, der kein Objekt ist: nicht gesichert');
  box.delete(BROKEN_KEY);
  box.delete(KEY);
}
// Bei einem Zugriffsfehler gilt die erste Sicherung nicht als freier Platz. Auch das erste Nachlesen
// durch Tabs kann einen beschädigten Stand finden, wenn main.js ihn vorher noch nicht lesen konnte.
{
  const { Tabs } = await import('../src/main/tabs.js');
  const alt = '{"wallet": 77.77, "album": {"n": 3, "li';
  const defekt = '{"wallet": 118.25, "album": {"n": 5, "li';
  for (const wann of [0, 1, 2]) for (const fall of ['frei', 'Sicherung gesperrt', 'erstes Lesen scheitert', 'erst nach dem Laden lesbar']) {
    box.clear();
    put(wann ? { wallet: 300 } : defekt);
    box.set(BROKEN_KEY, alt);
    const lesen = localStorage.getItem;
    let n = 0;
    localStorage.getItem = (key) => {
      if (key === BROKEN_KEY && fall === 'Sicherung gesperrt') throw new Error('Zugriff gesperrt');
      if (key === KEY) {
        n++;
        if ((fall === 'erstes Lesen scheitert' && n === 1) || (fall === 'erst nach dem Laden lesbar' && n <= 4)) throw new Error('Zugriff gesperrt');
      }
      return lesen(key);
    };
    const s = loadSave();
    if (wann === 1) put(defekt);
    let settings = null;
    const tabs = new Tabs(s, { id: 'a', locks: null, hooks: { settings: () => settings, open: () => false } });
    if (wann === 2) put(defekt);
    tabs.write(() => tabs.recover());
    settings = s.settings;
    tabs.write(() => (s.visits.Mainz = 1));
    localStorage.getItem = lesen;
    ok(box.get(BROKEN_KEY) === alt, `Erste Sicherung überschrieben bei ${wann}, ${fall}`);
    ok(box.get(BROKEN_KEY_NEU) === defekt && saveRescued()?.key === BROKEN_KEY_NEU, `Zweite Sicherung fehlt bei ${wann}, ${fall}`);
  }
  box.clear();
}
// Der beschädigte Text muss bis zur bestätigten Sicherung stehen bleiben. Auch ein erneuter
// Versuch mit unverändertem Text muss die Sperre aufheben können (Tabs.stale).
{
  const { Tabs } = await import('../src/main/tabs.js');
  const { SPIELSTAND_GESICHERT } = await import('../src/data.js');
  for (const spaet of [false, true]) for (const sperre of ['beide', 'zweite', 'schreiben', 'nicht übernommen', 'nicht bestätigt']) {
    box.clear();
    const a = '{"erste":';
    const b = '{"zweite":';
    const text = '{"stream":"' + sperre;
    const was = sperre + (spaet ? ' beim Nachlesen' : ' beim Start');
    put(spaet ? { wallet: 40 } : text);
    box.set(BROKEN_KEY, a);
    box.set(BROKEN_KEY_NEU, b);
    box.set(PIC_KEY, JSON.stringify({ 1: 'data:image/png;base64,AAAA' }));
    let versuche = 0;
    const { getItem, setItem } = localStorage;
    localStorage.getItem = (key) => {
      if ((key === BROKEN_KEY && sperre === 'beide') || (key === BROKEN_KEY_NEU && (['beide', 'zweite'].includes(sperre) || (sperre === 'nicht bestätigt' && versuche)))) throw new Error('Zugriff gesperrt');
      return getItem(key);
    };
    localStorage.setItem = (key, v) => {
      if (key === BROKEN_KEY || key === BROKEN_KEY_NEU) {
        versuche++;
        if (sperre === 'schreiben') throw new Error('Zugriff gesperrt');
        if (sperre === 'nicht übernommen') return;
      }
      setItem(key, v);
    };
    const s = loadSave();
    const tabs = new Tabs(s, { id: 'a', locks: null, hooks: { settings: () => s.settings, open: () => false } });
    if (spaet) put(text);
    tabs.write(() => (s.visits.Mainz = 1));
    ok(tabs.failed && box.get(KEY) === text, 'Defekter Stand vor Sicherung ersetzt bei ' + was);
    ok(box.get(BROKEN_KEY) === a && box.has(PIC_KEY), 'Erste Sicherung oder Foto fehlt bei ' + was);
    ok(box.get(BROKEN_KEY_NEU) === (sperre === 'nicht bestätigt' ? text : b), 'Zweite Sicherung verändert bei ' + was);
    if (sperre === 'beide' || sperre === 'zweite') ok(!versuche, 'Eine gesperrte Ablage beschrieben bei ' + was);
    localStorage.getItem = getItem;
    localStorage.setItem = setItem;
    tabs.write(() => (s.visits.Hanau = 2));
    const key = saveRescued()?.key;
    ok(key === BROKEN_KEY_NEU && box.get(key) === text && SPIELSTAND_GESICHERT(key).includes('„' + key + '“'), 'Falsche Sicherung im Titel bei ' + was);
    const stand = loadSave();
    ok(!tabs.failed && stand.visits.Mainz === 1 && stand.visits.Hanau === 2, 'Änderungen nach der Freigabe fehlen bei ' + was);
  }
  box.clear();
}
// Zweiter unlesbarer Spielstand (Audit 11, Befund B6, 19.12.2026): Der Titel nannte immer BROKEN_KEY, dort lag aber nur
// die erste Kopie, und der neue unlesbare Stand wurde gleich überschrieben. Jetzt liegt jeder unlesbare Stand danach im
// Speicher – die erste Kopie unter BROKEN_KEY, die jüngste unter BROKEN_KEY_NEU –, der Titel nennt den Schlüssel, unter
// dem die Kopie dieser Sitzung liegt, und ist der Speicher zu voll für eine Kopie, sagt er das.
{
  const { SPIELSTAND_GESICHERT } = await import('../src/data.js');
  box.clear();
  const texte = ['{"wallet": 111, "li', '{"wallet": 222, "li', '[3]'];
  const keys = [];
  for (const t of texte) {
    put(t);
    const s = loadSave();
    keys.push(saveRescued() && saveRescued().key);
    ok(s.wallet === 0 && saveRescued() && box.get(saveRescued().key) === t, `Unlesbarer Stand ${t}: Die Kopie liegt nicht unter dem Schlüssel, den der Titel nennt (${JSON.stringify(saveRescued())})`);
    ok(SPIELSTAND_GESICHERT(saveRescued().key).includes(`„${saveRescued().key}“`), `Unlesbarer Stand ${t}: Der Titel nennt nicht den Schlüssel der Kopie`);
    // (wie main.js gleich nach dem Laden: der neue Stand überschreibt den unlesbaren)
    ok(storeSave(s), 'Speichern nach einem unlesbaren Stand schlägt fehl');
    // derselbe Text noch einmal geladen (die Seite lädt neu, bevor sie speichern konnte): keine neue Kopie
    put(t);
    loadSave();
    ok(saveRescued().key === keys.at(-1), `Unlesbarer Stand ${t} zweimal geladen: Kopie unter ${saveRescued().key} statt ${keys.at(-1)}`);
    storeSave(s);
  }
  ok(same(keys, [BROKEN_KEY, BROKEN_KEY_NEU, BROKEN_KEY_NEU]) && box.get(BROKEN_KEY) === texte[0] && box.get(BROKEN_KEY_NEU) === texte[2], `Drei unlesbare Stände nacheinander: ${JSON.stringify({ keys, erste: box.get(BROKEN_KEY), neu: box.get(BROKEN_KEY_NEU) })} – die erste und die jüngste Kopie bleiben`);
  // Speicher voll: erst weichen Bilder des Albums, dann die Wahrheit im Titel
  box.clear();
  put('{"wallet": 333, "li');
  box.set(PIC_KEY, JSON.stringify({ 1: 'data:image/webp;base64,' + 'A'.repeat(100), 2: 'data:image/webp;base64,' + 'B'.repeat(100) }));
  full = true;
  const pics0 = box.get(PIC_KEY).length;
  loadSave();
  // (der Speicher nimmt hier nichts, was Platz braucht: Bilder weichen, die Kopie geht trotzdem nicht hinein)
  ok(saveRescued() && saveRescued().key === null && !box.has(BROKEN_KEY) && (!box.has(PIC_KEY) || box.get(PIC_KEY).length < pics0), `Speicher voll: ${JSON.stringify({ rescued: saveRescued(), bilder: box.has(PIC_KEY) })}`);
  ok(/nicht sichern/.test(SPIELSTAND_GESICHERT(null)) && !/liegt im Browser/.test(SPIELSTAND_GESICHERT(null)), `Speicher voll: Der Titel sagt ${SPIELSTAND_GESICHERT(null)}`);
  full = false;
  box.clear();
}

// --- Zwei Tabs schreiben zugleich: Änderungen je Tab, Buchführung, Zusammenführen (Folge zu Audit 9, 17.12.2026) -----
// tabs.js liest einen Stand, den ein anderer Tab geschrieben hat, und führt ihn mit dem eigenen zusammen (mergeSave):
// Was diese Seite seit dem gemeinsamen Stand geändert hat, kommt dazu – je Feld nach seiner Art. Die Abläufe mit Tabs,
// verspäteten Kopien des Speichers und Ereignissen prüft tools/tabs-test.mjs.
{
  box.clear();
  const ur = loadSave();
  Object.assign(ur, { wallet: 100, upgrades: { megafon: 1, radar: 1 }, visits: { Hanau: 2 }, stats: { ...ur.stats, runs: 3, reiseKm: 10 }, best: { earned: 50, viewers: 20, reise: 5000 } });
  ur.album = { n: 2, list: [{ n: 1, p: 'Hanau', k: 'a', t: 1, u: 1 }, { n: 2, p: 'Fulda', k: 'b', t: 2, u: 2 }] };
  ur.stamm = { Ann: { n: 2, m: 1, b: 0, towns: ['Hanau'] } };
  ur.kaugummi = { z: 1, s: 0, r: 1, w: 0, d: 0, f: { rot: 1 }, o: {} };
  const kopie = () => JSON.parse(JSON.stringify(ur));
  // hier: ein Kauf, ein Besuch, eine neue Folge, ein Stammgast mehr gezählt, eine Kaugummi-Runde, das Megafon erstattet
  // (drüben steht es noch)
  const hier = kopie();
  hier.wallet -= 40;
  hier.upgrades.radar = 2;
  hier.visits.Hanau = 3;
  hier.visits.Kassel = 1;
  hier.album.n = 3;
  hier.album.list.push({ n: 3, p: 'Kassel', k: 'c', t: 3, u: 3 });
  // (und die 1. Folge bekommt hier ihre Erklärung, wie spezial.js bei der Folge in Valletta)
  hier.album.list[0].v = 1;
  hier.stamm.Ann.n = 3;
  hier.kaugummi.z = 2;
  hier.kaugummi.f.blau = 1;
  refundMegafon(hier);
  // drüben: ein Stream gebucht (Guthaben, Statistik, Rekord), derselbe Ort besucht, die 2. Folge bekommt ihre Erklärung
  const drueben = kopie();
  settleStream(drueben, { money: 25.5, distance: 7000, peakViewers: 30, naviReached: 2, crashes: 1, tab: 'b', since: 9 });
  drueben.visits.Hanau = 4;
  drueben.album.list[1].v = 1;
  drueben.startNext = 'Fulda';
  const m = mergeSave(ur, hier, drueben);
  ok(m.wallet === 100 - 40 + MEGAFON_PRICE + 25.5, `Zusammengeführt: Guthaben ${m.wallet}`);
  ok(same(m.upgrades, { radar: 2 }) && same(m.visits, { Hanau: 5, Kassel: 1 }), `Zusammengeführt: Käufe ${JSON.stringify(m.upgrades)}, Besuche ${JSON.stringify(m.visits)}`);
  ok(m.stats.runs === 4 && Math.abs(m.stats.reiseKm - 17) < 1e-9 && m.stats.naviReached === 2 && m.best.reise === 7000 && m.best.earned === 50, `Zusammengeführt: Statistik ${JSON.stringify(m.stats)}, Rekorde ${JSON.stringify(m.best)}`);
  ok(m.album.n === 3 && m.album.list.map((e) => e.n + (e.v ? 'v' : '')).join() === '1v,2v,3', `Zusammengeführt: Album ${JSON.stringify(m.album)}`);
  ok(m.stamm.Ann.n === 3 && m.kaugummi.z === 2 && same(m.kaugummi.f, { rot: 1, blau: 1 }) && m.megafonRefund === MEGAFON_PRICE && m.startNext === 'Fulda', `Zusammengeführt: Stammgast ${JSON.stringify(m.stamm)}, Heft ${JSON.stringify(m.kaugummi)}, Erstattung ${m.megafonRefund}, Startort ${m.startNext}`);
  ok(m.settled.length === 1 && m.settled[0].fin === true && m.settled[0].tab === 'b', `Zusammengeführt: gebucht ${JSON.stringify(m.settled)}`);
  ok(same(ur, JSON.parse(JSON.stringify(ur))) && hier.wallet === 100 - 40 + MEGAFON_PRICE && drueben.wallet === 125.5, 'mergeSave ändert einen der drei Stände');
  // nichts geändert: drüben bleibt, wie es ist; Zwischenstand, Einstellungen und Kennungen gehören nicht zum Inhalt
  ok(same(mergeSave(ur, kopie(), drueben), drueben), 'Ohne eigene Änderung ist das Ergebnis nicht der Stand von drüben');
  ok(sameSave({ ...drueben, pending: { money: 1, distance: 1 }, settings: { sound: false }, wid: 'x', vv: { x: [1, 1] }, n: 5 }, drueben) && !sameSave(m, drueben), 'sameSave vergleicht den Zwischenstand, die Einstellungen, die Kennung oder die Buchführung mit');
  ok(!sameSave({ ...drueben, era: 'neu' }, drueben), 'sameSave übersieht ein Zurücksetzen (era)');
  // beide erstatten das Megafon (zwei Tabs laden denselben alten Stand im selben Augenblick): einmal
  const zwei = kopie();
  refundMegafon(zwei);
  const r = mergeSave(ur, hier, zwei);
  ok(r.wallet === 100 - 40 + MEGAFON_PRICE && !('megafon' in r.upgrades), `Megafon zweimal erstattet: ${r.wallet} €, ${JSON.stringify(r.upgrades)}`);

  // die Zusammenfassung des Albums (Audit 11, Befund L1): Zähler wie die Besuche, auch wenn die Liste gekürzt ist – je
  // Seite eine neue Folge in Hanau, wo die Liste nur noch eine von fünf kennt; über saveDelta und applyDelta wie in tabs.js
  {
    const { addEpisode } = await import('../src/game/album.js');
    const { places } = await import('../src/map/graph.js');
    const hanau = places.findIndex((p) => p.key === 'Hanau');
    const b0 = parseSave(JSON.stringify({ ...DEFAULT_SAVE, album: { n: 50, list: [{ n: 50, p: 'Hanau', k: 'a', t: 1, u: 1 }], orte: { Hanau: 5, Fulda: 2 }, ziele: { Hanau: 4, Fulda: 2 }, z: { an: 6, aus: 1 } } }));
    const o = parseSave(JSON.stringify(b0));
    const t = parseSave(JSON.stringify(b0));
    addEpisode(o, { place: hanau, t: 2, clock: 1, zustand: 'aus' });
    addEpisode(t, { place: hanau, t: 3, clock: 1, way: true });
    const want = { orte: { Hanau: 7, Fulda: 2 }, ziele: { Hanau: 5, Fulda: 2 }, z: { an: 7, aus: 2 } };
    const sum = (a) => ({ orte: a.orte, ziele: a.ziele, z: a.z });
    const sortiert = (x) => JSON.stringify(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).sort())])));
    const m1 = mergeSave(b0, o, t);
    const m2 = applyDelta(saveDelta(b0, o), t);
    ok(sortiert(sum(m1.album)) === sortiert(want) && sortiert(sum(m2.album)) === sortiert(want), `Zusammenfassung des Albums zusammengeführt: ${JSON.stringify(sum(m1.album))} / über saveDelta ${JSON.stringify(sum(m2.album))} statt ${JSON.stringify(want)}`);
    // (eine Änderung ohne neue Folge – die Erklärung bei der Folge in Valletta – zählt nichts dazu)
    const v = parseSave(JSON.stringify(b0));
    v.album.list[0].v = 1;
    const m3 = applyDelta(saveDelta(b0, v), t);
    ok(sortiert(sum(m3.album)) === sortiert(sum(t.album)) && m3.album.list.find((e) => e.n === 50).v === 1, `Erklärung bei einer Folge ändert die Zusammenfassung: ${JSON.stringify(sum(m3.album))}`);
  }

  // derselbe Stream auf beiden Seiten gebucht: einmal, mit dem vollständigeren Stand
  const zs =(money, distance, at, extra = {}) => ({ money, distance, peakViewers: 9, naviReached: 1, crashes: 0, tab: 'a', since: 50, at, ...extra });
  const basis = kopie();
  // a) hier rechnet sein Tab den Stream ab (fertig), drüben bucht ein anderer Tab im selben Augenblick dessen Zwischenstand
  const fertig = JSON.parse(JSON.stringify(basis));
  settleStream(fertig, zs(70, 1000, 5));
  const teil = JSON.parse(JSON.stringify(basis));
  teil.pending = zs(30, 400, 3);
  settlePending(teil, { note: false });
  for (const [o, t, was] of [[fertig, teil, 'abgerechnet gegen Zwischenstand'], [teil, fertig, 'Zwischenstand gegen abgerechnet']]) {
    const e = mergeSave(basis, o, t);
    ok(e.wallet === 170 && e.stats.runs === 4 && Math.abs(e.stats.reiseKm - 11) < 1e-9 && e.stats.naviReached === 1 && e.settled.length === 1 && e.settled[0].fin, `Ein Stream auf beiden Seiten gebucht (${was}): ${e.wallet} €, ${e.stats.runs} Streams, ${e.stats.reiseKm} km, ${JSON.stringify(e.settled)}`);
  }
  // b) zwei Tabs buchen verschiedene Zwischenstände desselben Streams: der spätere zählt
  const frueh = JSON.parse(JSON.stringify(basis));
  frueh.pending = zs(30, 400, 3);
  settlePending(frueh, { note: false });
  const spaet = JSON.parse(JSON.stringify(basis));
  spaet.pending = zs(20, 600, 4);
  settlePending(spaet, { note: false });
  for (const [o, t] of [[frueh, spaet], [spaet, frueh]]) {
    const e = mergeSave(basis, o, t);
    ok(e.wallet === 120 && e.stats.runs === 4 && Math.abs(e.stats.reiseKm - 10.6) < 1e-9 && e.settled[0].money === 20, `Zwei Zwischenstände desselben Streams: ${e.wallet} €, ${e.stats.runs} Streams, ${JSON.stringify(e.settled)}`);
  }
  // c) schon vorher zum Teil gebucht: Beide bauen darauf auf, der Stream zählt weiter einmal
  const vorher = JSON.parse(JSON.stringify(basis));
  vorher.pending = zs(10, 200, 1);
  settlePending(vorher, { note: false });
  const v1 = JSON.parse(JSON.stringify(vorher));
  settleStream(v1, zs(70, 1000, 5));
  const v2 = JSON.parse(JSON.stringify(vorher));
  v2.pending = zs(30, 400, 3);
  settlePending(v2, { note: false });
  const e = mergeSave(vorher, v2, v1);
  ok(e.wallet === 170 && e.stats.runs === 4 && Math.abs(e.stats.reiseKm - 11) < 1e-9 && e.settled[0].fin, `Nach einer Teilbuchung auf beiden Seiten gebucht: ${e.wallet} €, ${e.stats.runs} Streams, ${JSON.stringify(e.settled)}`);

  // ein Stream, den ein dritter Tab zum Teil gebucht hatte – und dessen Buchung verloren ging (ein vierter schrieb im
  // selben Augenblick): Sein Tab trägt seine Abrechnung, die nur den Rest buchte, auf einen Stand ohne die Teilbuchung
  // nach – dort zählt der ganze Stream; trägt der dritte danach seine Teilbuchung nach, zählt sie nicht noch einmal
  // (tabs-test fand es: der Rest fehlte)
  {
    const ohneTeil = JSON.parse(JSON.stringify(basis));
    const mitTeil = JSON.parse(JSON.stringify(basis));
    mitTeil.pending = zs(30, 400, 3);
    settlePending(mitTeil, { note: false });
    const abgerechnet = JSON.parse(JSON.stringify(mitTeil));
    settleStream(abgerechnet, zs(70, 1000, 5));
    const rest = saveDelta(mitTeil, abgerechnet);
    const teilbuchung = saveDelta(basis, mitTeil);
    const a1 = applyDelta(rest, ohneTeil);
    ok(a1.wallet === 170 && a1.stats.runs === 4 && Math.abs(a1.stats.reiseKm - 11) < 1e-9, `Abrechnung (Rest) auf einen Stand ohne die Teilbuchung: ${a1.wallet} €, ${a1.stats.runs} Streams, ${a1.stats.reiseKm} km`);
    const a2 = applyDelta(teilbuchung, a1);
    ok(a2.wallet === 170 && a2.stats.runs === 4 && Math.abs(a2.stats.reiseKm - 11) < 1e-9 && a2.settled.length === 1 && a2.settled[0].fin, `… und die Teilbuchung danach: ${a2.wallet} €, ${a2.stats.runs} Streams, ${JSON.stringify(a2.settled)}`);
    const b1 = applyDelta(rest, applyDelta(teilbuchung, ohneTeil));
    ok(b1.wallet === 170 && b1.stats.runs === 4 && b1.settled[0].fin, `Teilbuchung zuerst, dann der Rest: ${b1.wallet} €, ${b1.stats.runs} Streams`);
  }
  // Gleiche Strecke und Zeit bei pagehide und visibilitychange. Auch wenn der andere Tab erst später
  // von der Buchung erfährt, muss die Abmeldung in beiden Reihenfolgen erhalten bleiben.
  const abgemeldet = structuredClone(basis);
  abgemeldet.pending = zs(30, 400, 3, { gone: true });
  settlePending(abgemeldet, { note: false });
  for (const [o, t] of [[abgemeldet, teil], [teil, abgemeldet]]) {
    const m = applyDelta(saveDelta(basis, o), t);
    ok(m.wallet === teil.wallet && m.settled.length === 1 && m.settled[0].gone, 'Beim Zusammenführen geht die Abmeldung eines Tabs verloren');
  }
  // #543: Der älteste Zwischenstand ist die neueste Abrechnung. Beim Nachtragen über
  // saveDelta muss der Beleg wie beim direkten Buchen ans Ende der schon vollen Gruppe.
  for (const [gone, sign] of [[false, 1], [false, -1], [true, 1], [true, -1]]) {
    const start = structuredClone(DEFAULT_SAVE);
    const alt = zs(sign * 20, 1352, 23, { lk: 1 });
    start.pending = alt;
    settlePending(start);
    const buchen = (s, p) => {
      if (gone) {
        s.pending = { ...p, gone: true };
        settlePending(s);
      } else settleStream(s, p);
    };
    for (let i = 0; i < SETTLED_MAX; i++) buchen(start, zs(1, 1000, 40 + i, { tab: 'b' + i, since: 60 + i, lk: 1 }));
    const direkt = structuredClone(start);
    buchen(direkt, zs(sign * 22, 1700, 777, { lk: 1 }));
    const delta = saveDelta(start, direkt);
    const nachtrag = applyDelta(delta, start);
    ok(JSON.stringify(nachtrag.settled) === JSON.stringify(direkt.settled), 'Der neueste Beleg fehlt nach dem Zusammenführen oder steht an der falschen Stelle');
    nachtrag.pending = alt;
    settlePending(nachtrag);
    ok(nachtrag.wallet === SETTLED_MAX + sign * 22 && nachtrag.stats.runs === SETTLED_MAX + 1, 'Ein später eintreffender Zwischenstand zählt nach dem Zusammenführen doppelt');
  }
  // ein Eintrag, der drüben aus der vollen Liste gefallen ist (SETTLED_MAX neuere Teilbuchungen): Der Tab, der den Stream
  // abrechnete, trägt den Rest nach (er lag lange eingefroren) – drüben zählt der Stream schon, seine Teilbuchung stand
  // dort, bevor sie fiel: Nur der Rest kommt dazu, und der Stream zählt nicht noch einmal
  for (const gone of [false, true]) {
    const mitTeil = JSON.parse(JSON.stringify(basis));
    mitTeil.pending = zs(30, 400, 3);
    settlePending(mitTeil, { note: false });
    const abgerechnet = JSON.parse(JSON.stringify(mitTeil));
    settleStream(abgerechnet, zs(70, 1000, 5));
    const rest = saveDelta(mitTeil, abgerechnet);
    const danach = JSON.parse(JSON.stringify(mitTeil));
    if (gone) {
      danach.pending = zs(30, 400, 4, { gone });
      settlePending(danach, { note: false });
    }
    for (let i = 0; i < SETTLED_MAX; i++) {
      danach.pending = zs(5, 10, 1, { tab: 'neu' + i, since: 60 + i, gone });
      settlePending(danach, { note: false });
    }
    ok(!danach.settled.some((x) => x.tab === 'a'), 'Gefallen: Die Teilbuchung steht noch in der Liste – der Fall prüft nichts');
    const g = applyDelta(rest, danach);
    ok(g.wallet === danach.wallet + 40 && g.stats.runs === danach.stats.runs && Math.abs(g.stats.reiseKm - danach.stats.reiseKm - 0.6) < 1e-9, `Rest eines Streams, dessen Teilbuchung drüben aus der vollen Liste fiel: ${g.wallet - danach.wallet} € statt 40, ${g.stats.runs - danach.stats.runs} Streams mehr statt 0`);
  }
  // ein älterer Zwischenstand, den ein Tab aus einer alten Kopie des Speichers zurückschrieb, bucht nicht rückwärts: Ist
  // schon ein späterer gebucht, bringt er nichts (sonst fehlte sein Geld, und die Strecke zählte am Ende doppelt)
  {
    const sp = JSON.parse(JSON.stringify(basis));
    sp.pending = zs(38, 281, 20);
    settlePending(sp, { note: false });
    const w1 = sp.wallet;
    sp.pending = zs(0, 0, 10);
    ok(settlePending(sp, { note: false }) === null && sp.wallet === w1 && sp.settled[0].money === 38 && sp.stats.runs === 4 && Math.abs(sp.stats.reiseKm - 10.281) < 1e-9, `Älterer Zwischenstand nach dem späteren gebucht: ${sp.wallet - w1} €, ${JSON.stringify(sp.settled)}`);
    settleStream(sp, zs(45, 400, 30));
    ok(sp.wallet === w1 + 7 && Math.abs(sp.stats.reiseKm - 10.4) < 1e-9 && sp.stats.naviReached === 1 && sp.settled[0].fin, `… und danach abgerechnet: ${sp.wallet - w1} € statt 7, ${sp.stats.reiseKm} km`);
  }
  // der spätere Zwischenstand ist der mit der längeren Strecke, auch wenn die Uhr inzwischen zurückgestellt wurde (ZT8:
  // sonst galt der frühere, und der Stream zählte nur bis dorthin)
  {
    const frueher = JSON.parse(JSON.stringify(basis));
    frueher.pending = zs(33, 300, 9000);
    settlePending(frueher, { note: false });
    const spaeter = JSON.parse(JSON.stringify(basis));
    spaeter.pending = zs(64, 600, 100);
    settlePending(spaeter, { note: false });
    for (const [o, t] of [[frueher, spaeter], [spaeter, frueher]]) {
      const e2 = mergeSave(basis, o, t);
      ok(e2.wallet === 164 && e2.settled[0].money === 64, `Uhr zurückgestellt zwischen zwei Zwischenständen: ${e2.wallet} €, ${JSON.stringify(e2.settled)}`);
    }
  }

  // Änderungen eines Tabs (saveDelta): nur die geänderten Teile – von Zählern die geänderten Schlüssel, vom Album die
  // geänderten Folgen –, und auf einen anderen Stand gelegt (applyDelta) wie mergeSave
  {
    const vor = kopie();
    const nach = kopie();
    nach.wallet -= 40;
    nach.upgrades.radar = 2;
    nach.visits.Kassel = 1;
    nach.album.n = 3;
    nach.album.list.push({ n: 3, p: 'Kassel', k: 'c', t: 3, u: 3 });
    nach.pending = { money: 1, distance: 1 };
    nach.settings = { ...nach.settings, sound: false };
    const d = saveDelta(vor, nach);
    ok(d && !d.reset && same(Object.keys(d.C).sort(), ['album', 'upgrades', 'visits', 'wallet']) && same(d.C.visits, { Kassel: 1 }) && same(d.P.visits, {}) && same(d.C.upgrades, { radar: 2 }) && d.C.album.list.length === 1 && d.P.album.list.length === 0 && d.C.album.n === 3, `Änderung eines Tabs: ${JSON.stringify(d)}`);
    ok(saveDelta(vor, kopie()) === null && saveDelta(vor, { ...kopie(), pending: { money: 1, distance: 1 }, wid: 'w', vv: { a: [1, 1] }, n: 3 }) === null, 'Ohne Änderung des Inhalts gibt es trotzdem eine');
    const anders = kopie();
    anders.wallet = 500;
    anders.visits.Hanau = 9;
    anders.album.list[1].v = 1;
    anders.pending = { money: 7, distance: 7, tab: 'x' };
    const g = applyDelta(d, anders);
    ok(g.wallet === 460 && same(g.visits, { Hanau: 9, Kassel: 1 }) && same(g.upgrades, { megafon: 1, radar: 2 }) && g.album.n === 3 && g.album.list.map((e) => e.n + (e.v ? 'v' : '')).join() === '1,2v,3' && same(g.pending, anders.pending), `Änderung auf einen anderen Stand gelegt: ${JSON.stringify({ w: g.wallet, v: g.visits, u: g.upgrades, a: g.album, p: g.pending })}`);
    ok(anders.wallet === 500 && vor.wallet === 100, 'applyDelta ändert einen der Stände');
    // ein gelöschter Schlüssel (das erstattete Megafon) bleibt gelöscht
    const erstattet = kopie();
    refundMegafon(erstattet);
    const h = applyDelta(saveDelta(vor, erstattet), anders);
    ok(!('megafon' in h.upgrades) && h.upgrades.radar === 1 && h.wallet === 500 + MEGAFON_PRICE && h.megafonRefund === MEGAFON_PRICE, `Erstattung auf einen anderen Stand gelegt: ${JSON.stringify(h.upgrades)}, ${h.wallet} €`);
    // Zurücksetzen: eine neue era, der ganze neue Inhalt; Zwischenstand, Einstellungen und Buchführung bleiben die des
    // Stands, auf den es kommt
    const leer = resetSave();
    const z = saveDelta(vor, leer);
    ok(z && z.reset && z.era === '' && z.C.era === leer.era && !('pending' in z.C) && !('vv' in z.C), `Zurücksetzen als Änderung: ${JSON.stringify(z && { reset: z.reset, era: z.era, keys: Object.keys(z.C) })}`);
    const r2 = applyDelta(z, { ...anders, vv: { a: [2, 7] }, n: 7, wid: 'w7' });
    ok(r2.wallet === 0 && same(r2.visits, {}) && r2.album.n === 0 && r2.era === leer.era && same(r2.pending, anders.pending) && same(r2.vv, { a: [2, 7] }) && r2.n === 7, `Zurücksetzen auf einen anderen Stand gelegt: ${JSON.stringify({ w: r2.wallet, era: r2.era, vv: r2.vv, n: r2.n })}`);
  }

  // Buchführung (vv, n): storeSave schreibt sie mit einer neuen Schreibkennung; ein gescheitertes Speichern lässt beides,
  // wie es war; ein Stand ohne Buchführung (vor dem 17.12.2026 geschrieben) liest sich als vv und era null
  box.clear();
  const l = loadSave();
  ok(same(l.vv, {}) && l.n === 0 && l.era === '' && same(l.gone, []), `Buchführung eines neuen Spielstands: ${JSON.stringify({ vv: l.vv, n: l.n, era: l.era, gone: l.gone })}`);
  const json = storeSave(l, { vv: { a: [2, 5] }, n: 5 });
  const gelesen = loadSave();
  ok(typeof json === 'string' && JSON.parse(json).wid === l.wid && same(gelesen.vv, { a: [2, 5] }) && gelesen.n === 5 && gelesen.wid === l.wid, `Buchführung nach dem Speichern: ${json}`);
  locked = true;
  const wid = l.wid;
  ok(storeSave(l, { vv: { b: [1, 6] }, n: 6 }) === false && l.wid === wid && same(l.vv, { a: [2, 5] }) && l.n === 5, 'Gescheitertes Speichern ändert Kennung oder Buchführung');
  locked = false;
  put({ ...DEFAULT_SAVE, vv: undefined, era: undefined, gone: undefined, n: undefined, wallet: 3 });
  const alt = loadSave();
  ok(alt.vv === null && alt.era === null && same(alt.gone, []) && alt.n === 0 && alt.wallet === 3, `Stand ohne Buchführung: ${JSON.stringify({ vv: alt.vv, era: alt.era, gone: alt.gone, n: alt.n })}`);
  put({ ...DEFAULT_SAVE, gone: ['a', 7, null, 'b', ...Array.from({ length: GONE_MAX + 4 }, (_, i) => 'g' + i)] });
  const g = loadSave();
  ok(same(g.gone.slice(0, 3), ['a', 'b', 'g0']) && g.gone.length === GONE_MAX, `parseSave liest gone: ${JSON.stringify(g.gone)}`);
  put({ ...DEFAULT_SAVE, gone: 'kaputt' });
  ok(same(loadSave().gone, []), 'parseSave liest ein unbrauchbares gone');
  ok(same(cleanVv({ a: [1, 2], b: [0, 1], c: 'x', d: [2.5, 1], e: [3, -1], '': [1, 1] }), { a: [1, 2] }) && cleanVv([1]) === null && cleanVv(null) === null, 'cleanVv lässt Unbrauchbares stehen');
  ok(parseSave('{"wallet":') === null && parseSave('7') === null, 'parseSave liest Unlesbares');
  box.clear();
}

// Falsche Typen in Zählern und Rekorden (Audit 11, Befund B2, 19.12.2026): „5“ Streams + 1 wurde „51“, und der Text
// blieb im Spielstand. Für die ganze Art: jede Zahl im Standard-Spielstand (außer den Einstellungen, die SETTING_OK
// prüft) und je ein Besuch und ein Kauf, mit Text, null, negativ, true, Objekt, Liste – nach parseSave, einem Stream
// (settleStream), Speichern und Laden steht dort eine endliche Zahl, ≥ 0 außer dem Guthaben. Ein Text, der eine Zahl
// ist („5“), gilt als diese Zahl (von Hand geändert: nichts geht verloren).
{
  const pfade = [];
  const walk = (o, pre) => {
    for (const [k, v] of Object.entries(o)) {
      if (pre.length === 0 && k === 'settings') continue;
      if (typeof v === 'number') pfade.push([...pre, k]);
      else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, [...pre, k]);
    }
  };
  walk(DEFAULT_SAVE, []);
  pfade.push(['visits', 'Hanau'], ['upgrades', 'radar']);
  ok(pfade.length >= 12 && pfade.some((p) => p.join('.') === 'stats.runs'), `Zahlen des Standard-Spielstands: ${pfade.map((p) => p.join('.'))}`);
  const lies = (s, p) => p.reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), s);
  const setze = (s, p, v) => {
    let o = s;
    for (const k of p.slice(0, -1)) o = o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {};
    o[p[p.length - 1]] = v;
  };
  const schlecht = [];
  for (const p of pfade) {
    // (2,5 und „2.5“: Ein Zähler ist eine ganze Zahl – Audit 11 R11-S2, 19.12.2026: Stufe 1,5 im Shop „undefined“, 2,5
    // Streams ließen das Sprachstudio beim Start werfen)
    for (const v of ['viel', '5', '', null, -3, true, {}, [2], 'Infinity', 2.5, '2.5']) {
      const roh = structuredClone(DEFAULT_SAVE);
      roh.stats.runs = 4;
      roh.visits.Kassel = 1;
      setze(roh, p, v);
      const s = parseSave(JSON.stringify(roh));
      if (!s) {
        schlecht.push(`${p.join('.')}=${JSON.stringify(v)}: nicht lesbar`);
        continue;
      }
      settleStream(s, { money: 10, distance: 12000, peakViewers: 500, naviReached: 1, crashes: 1, tab: 't', since: 1 });
      const nach = parseSave(JSON.stringify(s));
      const x = lies(nach, p);
      const def = lies(DEFAULT_SAVE, p);
      const gut = (p[0] === 'visits' || p[0] === 'upgrades') && def === undefined ? x === undefined || (Number.isFinite(x) && x >= 0) : Number.isFinite(x) && (p[0] === 'wallet' || x >= 0);
      if (!gut) schlecht.push(`${p.join('.')}=${JSON.stringify(v)} → ${JSON.stringify(x)}`);
      // (Zähler: Streams, Ziele, Rempler, Besuche, Kaufstufen, Folgen, Kaugummi-Heft, Fanclub, Schreibvorgänge)
      const zaehlt = ['stats.runs', 'stats.naviReached', 'stats.crashes', 'album.n', 'n'].includes(p.join('.')) || ['visits', 'upgrades', 'kaugummi', 'fanclub'].includes(p[0]);
      if (zaehlt && x !== undefined && !Number.isInteger(x)) schlecht.push(`${p.join('.')}=${JSON.stringify(v)} → ${JSON.stringify(x)} (keine ganze Zahl)`);
      try {
        startMemory(nach);
      } catch (e) {
        schlecht.push(`${p.join('.')}=${JSON.stringify(v)}: das Sprachstudio wirft beim Start (${e.message})`);
      }
      // (ein Text mit einer Zahl gilt als die Zahl: „5“ bleibt 5, und ein Stream zählt dazu)
      if (v === '5' && p.join('.') === 'stats.runs' && nach.stats.runs !== 6) schlecht.push(`stats.runs „5“ + 1 Stream = ${JSON.stringify(nach.stats.runs)}`);
      if (v === '5' && p.join('.') === 'visits.Hanau' && nach.visits.Hanau !== 5) schlecht.push(`visits.Hanau „5“ → ${JSON.stringify(nach.visits.Hanau)}`);
      if (nach.stats.runs !== (p.join('.') === 'stats.runs' ? (v === '5' ? 6 : v === 2.5 || v === '2.5' ? 3 : 1) : 5) || nach.visits.Kassel !== 1) schlecht.push(`${p.join('.')}=${JSON.stringify(v)} reißt Nachbarn mit: runs ${JSON.stringify(nach.stats.runs)}, Kassel ${JSON.stringify(nach.visits.Kassel)}`);
    }
  }
  ok(!schlecht.length, `Falsche Typen in Zählern und Rekorden bleiben stehen (${schlecht.length}): ${schlecht.slice(0, 200).join('; ')}`);
  // (gültige Zahlen und unbekannte Felder bleiben, wie sie sind)
  const gut = parseSave(JSON.stringify({ ...DEFAULT_SAVE, stats: { runs: 7, reiseKm: 12.5, naviReached: 3, crashes: 0, tanken: 4 }, best: { earned: 96.3, viewers: 1804, reise: 48211.5, etappe: 303.2 }, visits: { Hanau: 2 }, upgrades: { radar: 1 } }));
  ok(gut.stats.runs === 7 && gut.stats.reiseKm === 12.5 && gut.stats.tanken === 4 && gut.best.etappe === 303.2 && gut.best.reise === 48211.5 && gut.visits.Hanau === 2 && gut.upgrades.radar === 1, `Gültige Zähler und Rekorde gehen verloren: ${JSON.stringify({ stats: gut.stats, best: gut.best })}`);
}

console.log(`Spielstand: ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');

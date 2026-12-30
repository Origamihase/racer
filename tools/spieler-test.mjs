// Der Dauertest (tools/spieler-probe.mjs) selbst: Er darf nicht grün sein, wenn er weniger fuhr als verlangt oder ein Cent fehlt.
// Codex am 29.12.2026 beim Prüfen von #540: Lag der Tab verborgen, zählte ein angefangenes Stück voll (1.020 statt 1.200
// Schritte), nach 41 Meldungen über gesperrte Abrufe hörte er auf und war grün, ebenso mit --minuten 0, und ein Cent Unterschied
// in der Kasse ging durch.
//
//   node tools/spieler-test.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { wegenSperre } from './lib/konsole.mjs';
import { parseSave } from '../src/save.js';
import { centgleich, ganz, nachNeuladen, nachtPlan, SPIELER, spieler, startMinuten, zeilen } from './lib/spieler.mjs';

let fails = 0;
const ok = (gut, text) => { console.log(`  ${gut ? '✓' : '✗'} ${text}`); if (!gut) fails++; };

console.log('1. Der Spieler in einer nachgestellten Seite');
/** Die Seite, soweit der Spieler sie am Titel anfasst. */
function seite({ money = 0, breakdown = {} } = {}) {
  const nichts = () => {};
  const M = {
    state: 'title', paused: false, ui: {}, orte: [], tv: {}, stop: {}, markt: {}, kaugummi: {}, xxl: {}, traffic: { cars: [] },
    menus: { open: true, current: null }, renderer: { info: { memory: { geometries: 1, textures: 1 }, programs: [] } }, save: { wallet: 0 },
    game: { player: { s: 0, x: 0, speed: 0, battery: 50 }, odometer: 0, viewers: 1, running: true, over: null, money, breakdown, start: nichts, bau: { steer: nichts }, markt: {}, kaugummi: {} },
    schritte: 0,
    step() { M.schritte++; },
  };
  globalThis.window = { __MA: M, __UHR: { vor: nichts }, dispatchEvent: nichts };
  globalThis.document = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, getElementsByTagName: () => [] };
  spieler([SPIELER.gemuetlich, 1]);
  return { M, S: globalThis.window.__SPIELER };
}
{
  const { M, S } = seite();
  let versteckt = 0;
  const vor = S.vor;
  S.vor = (dt) => { vor(dt); if (M.schritte === 19 || M.schritte === 199) S.verborgen = 3; };
  let stuecke = 0;
  for (; stuecke < 6; stuecke++) await ganz(200, async (n) => S.spiele(n, 1 / 20, true), async () => { versteckt++; S.verborgen = 0; });
  ok(M.schritte === 1200 && versteckt === 2 && Math.abs(S.t - 60) < 1e-6, `zweimal liegt der Tab verborgen, eine Minute sind trotzdem 1200 Schritte (${M.schritte}, ${S.t.toFixed(2)} s)`);
  const haengt = await ganz(10, async () => ({ schritte: 0 }), async () => {}).then(() => false, () => true);
  ok(haengt, 'fährt der Spieler gar nicht mehr, endet die Probe mit einem Fehler');
}
{
  const kasse = (money, breakdown) => {
    const { S } = seite({ money, breakdown });
    S.spiele(20, 1 / 20, false);
    return S.maengel.filter((m) => m.art === 'Geld').length > 0;
  };
  const gut = [[1, { spenden: 1 }], [0.3, { a: 0.1, b: 0.2 }], [201, { a: 200.99, b: 0.01 }]].filter((x) => kasse(...x));
  const falsch = [[1, { spenden: 1.01 }], [1.01, { spenden: 1 }], [NaN, { spenden: 1 }], [1, { spenden: NaN }], [Infinity, { spenden: Infinity }]].filter((x) => !kasse(...x));
  ok(!gut.length && !falsch.length, `die Kasse ist auf den Cent die Summe ihrer Posten (zu Unrecht gemeldet: ${JSON.stringify(gut)}, übersehen: ${JSON.stringify(falsch)})`);
  ok(centgleich(139.22, 32.22 + 107) && !centgleich(201.01, 201) && !centgleich(NaN, NaN) && !centgleich(undefined, 1) && [null, false, '0', [], ''].every((x) => !centgleich(x, 0) && !centgleich(0, x) && !centgleich(x, x)), 'nach dem Neuladen zählt jeder Cent, und was keine Zahl ist, sind keine 0 €');
}

{
  // Codex, 29.12.2026: Ging der ganze Zwischenstand verloren, rechnete die Probe mit 0 € offen und blieb grün
  const vor = { wallet: 200, offen: 1, gemerkt: 1, streams: 2, visits: 5 };
  const nach = { wallet: 201, streams: 3, visits: 5, offen: false };
  const gut = [[vor, nach], [{ ...vor, offen: 0, gemerkt: 0 }, { ...nach, wallet: 200 }], [{ ...vor, offen: -3.2, gemerkt: -3.2 }, { ...nach, wallet: 196.8 }], [vor, { ...nach, visits: 6 }]].filter((x) => nachNeuladen(...x).length);
  const falsch = Object.entries({
    'nichts gemerkt': [{ ...vor, gemerkt: undefined }, { ...nach, wallet: 200, streams: 2 }],
    'alter Stand gemerkt': [{ ...vor, gemerkt: 0.45 }, { ...nach, wallet: 200.45 }],
    'ein Cent fehlt': [vor, { ...nach, wallet: 200.99 }],
    'Betrag ist keine Zahl': [{ ...vor, offen: NaN, gemerkt: NaN }, { ...nach, wallet: 200 }],
    'Stream nicht gezählt': [vor, { ...nach, streams: 2 }],
    'Stream doppelt gezählt': [vor, { ...nach, streams: 4 }],
    'Ort vergessen': [vor, { ...nach, visits: 4 }],
    'Stream noch offen': [vor, { ...nach, offen: true }],
  }).filter(([, x]) => !nachNeuladen(...x).length).map(([was]) => was);
  ok(!gut.length && !falsch.length, `nach dem Neuladen stimmen Guthaben, Zahl der Streams und Orte (zu Unrecht gemeldet: ${JSON.stringify(gut)}, übersehen: ${falsch.join(', ') || 'nichts'})`);
}
{
  // … und jede Startzeit lag kurz nach Mitternacht, weil die Stunde als Minuten ankam
  const stunden = Array.from({ length: 24 }, (_, h) => h).filter((h) => [h, String(h)].some((u) => startMinuten(u) !== h * 60 || parseSave(JSON.stringify({ settings: { startzeit: startMinuten(u) } })).settings.startzeit !== h * 60));
  const muell = [24, -1, 7.5, '', 'abend', '21:00', true, null, undefined, NaN].filter((u) => startMinuten(u) !== null);
  ok(!stunden.length && !muell.length, `--uhr ist eine volle Stunde, das Spiel fängt dann an und merkt sie sich (falsch: ${[...stunden, ...muell].join(', ') || 'keine'})`);
}

{
  // Codex, 29.12.2026: Nach dem Neuladen zählte der Spieler wieder von vorn, und im Buch stand 0:00:05 statt 0:02:05
  const r = { buch: [[5, 'Zustand', 'drive']], leer: ['Klick x'], texte: [[5.4, 'chat', 'Hallo']], maengel: [{ art: 'Text', t: 5, wo: 'chat', text: 'undefined' }] };
  const an = (ab) => JSON.stringify(Object.values(zeilen(r, ab)).flat());
  const soll = (zeit, s) => JSON.stringify([`${zeit}  Zustand  drive`, '        ohne Folge: Klick x', `${zeit}  chat: Hallo`, `Text (${s} s, chat): undefined`]);
  ok(an(0) === soll('0:00:05', 5) && an(120) === soll('0:02:05', 125) && an(7200) === soll('2:00:05', 7205), `Buch, Texte und Fehler nennen die Zeit seit Beginn des Laufs, auch nach dem Neuladen (${an(120)})`);
}
{
  // … und jeder Spieler spielte nachts je Gerät immer zu denselben drei Stunden
  const nummer = (tag) => {
    const d = new Date(tag * 864e5);
    return (d.getUTCFullYear() - 2000) * 1000 + tag - Date.UTC(d.getUTCFullYear(), 0, 0) / 864e5;
  };
  const start = Date.UTC(2026, 11, 15) / 864e5;
  const luecken = [];
  for (let s = 0; s < 740; s += 20) {
    const da = new Set();
    for (let k = 0; k < 48; k++) for (let i = 0; i < 4; i++) da.add([i, nachtPlan(nummer(start + s + k), i).handy, nachtPlan(nummer(start + s + k), i).uhr].join());
    if (da.size !== 192) luecken.push(`${nummer(start + s)}: ${da.size}`);
  }
  // ab Neujahr und ab dem 1. Juli: Bis zum 29.12.2026 zählte Jahr und Tag statt der Nacht, über Neujahr kam mancher Tag doppelt
  const tage = [start + 17, start + 198].flatMap((ab) => [0, 1, 2, 3].map((i) => new Set(Array.from({ length: 365 }, (_, k) => nachtPlan(nummer(ab + k), i).datum)).size));
  ok(!luecken.length && tage.every((n) => n === 365), `in 48 Nächten spielt jeder zu jeder Stunde am Rechner und am Handy, in einem Jahr an jedem Tag (${luecken.slice(0, 3).join(', ') || 'keine Lücke'}, ${tage.join(' ')} Tage)`);
}

console.log('2. Meldungen der Konsole');
{
  const m = (text, url = '') => ({ text: () => text, location: () => ({ url }) });
  const radio = 'https://radio.example/stream.mp3';
  const gesperrt = new Set([radio]);
  ok(wegenSperre(m('Failed to load resource: net::ERR_FAILED', radio), gesperrt) && wegenSperre(m(`Fetch API cannot load ${radio} due to access control checks.`), gesperrt), 'ein Abruf, den die Probe sperrt, zählt nicht als Fehler');
  ok(!wegenSperre(m('Failed to load resource: net::ERR_FILE_NOT_FOUND', 'file:///docs/audio/lied.mp3'), gesperrt) && !wegenSperre(m('Failed to load resource: net::ERR_FAILED', ''), gesperrt) && !wegenSperre(m('TypeError: x is undefined'), gesperrt), 'eine fehlende Datei des Spiels und jeder andere Fehler zählen');
}

console.log('3. Aufruf');
{
  const probe = fileURLToPath(new URL('./spieler-probe.mjs', import.meta.url));
  const falsch = [['--minuten', '0'], ['--minuten', 'xxx'], ['--minuten', '-5'], ['--minuten', 'Infinity'], ['--nacht', 'heute'], ['--minuten', '1', '--uhr', '24'], ['--minuten', '1', '--uhr', 'abends']].filter((args) => {
    const r = spawnSync(process.execPath, [probe, ...args], { encoding: 'utf8', timeout: 20_000 });
    return r.status !== 2 || !/brauchen eine Zahl|braucht eine volle Stunde/.test(r.stderr);
  });
  ok(!falsch.length, `ohne brauchbare Dauer oder Zahl der Nacht startet er gar nicht erst (${falsch.map((a) => a.join(' ')).join(', ') || 'alle abgelehnt'})`);
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);

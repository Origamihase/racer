// Prüft den Radarwarner ohne Grafik: das echte Spiel (Game) mit Mitspielern, die mitschreiben; die Fahrt steht dabei
// am Start (die Blitzer stellt das Spiel an die Stelle p.s der Straße).
// Die Regel: Einen Blitzer kündigt niemand an – außer dem Radarwarner aus dem Shop. Blitz, Bußgeld, Foto,
// Statistik und Stream-Kasse sind mit ihm und ohne ihn dieselben.
// node tools/radar-test.mjs
// - Ohne Radarwarner, zu schnell: Bis zum Blitzer fällt nirgends ein Wort über ihn (Sprache, Untertitel, Hinweise,
//   Chat, Navi), kein Piepen, kein Lämpchen – und dann blitzt es wie immer: Foto, Bußgeld (BUSSGELD.blitzer), Statistik, Chat.
// - Ohne Radarwarner, brav: keine Ansage; „Nicht geblitzt“ zählt und wird gelobt.
// - Mit Radarwarner: genau eine Ansage je Blitzer, vor dem Tempo-120-Schild – erst piept das Kästchen, dann kommen
//   OMIs Gong und ihr Satz; das Lämpchen blinkt vom Piepen bis zum Blitzer; wer zu schnell ist, wird trotzdem
//   geblitzt. Zwei Blitzer: zwei Ansagen.
// - Nach einem Blitz stichelt der Chat in etwa jedem zweiten Stream: ohne Radarwarner mit einem Wink zum Shop, mit
//   ihm erst recht – höchstens eine Zeile je Blitz, nie vor dem Foto, nie nach einer braven Vorbeifahrt.
// - Derselbe Stream mit und ohne Radarwarner: Blitze, Fotos, Bußgeld und Blitzer-Statistik stimmen überein, und der
//   Radarwarner bucht nichts. (Nicht die ganze Kasse: siehe unten bei „Derselbe Stream“.)
// - Der Artikel: steht im Shop, hat eine Stufe, übersteht Speichern und Laden; alte Spielstände laden unverändert.
// - Der Piepser (src/audio.js, mit einem mitschreibenden Audio-Kontext): hoch, lang genug und stark genug, um bei
//   130 km/h über Motor, Abrollen und Wind zu liegen, die er kurz leiser macht; OMIs Gong kommt danach.
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { AdditiveBlending } from 'three';
import { buildRadar } from '../src/cockpit/radar.js';
import { Game } from '../src/game/game.js';
import { Trip } from '../src/game/trip.js';
import { BOARD, CHAT, SHOP, UPGRADE_LIMITS, BUSSGELD, DURCHSAGEN, DURCHSAGEN_REGEN } from '../src/data.js';
import { loadSave, storeSave } from '../src/save.js';

const DT = 1 / 30;
// so viele Meter vor dem Tempo-120-Schild schlägt der Radarwarner an (wie OMIs Hinweis bisher)
const AHEAD = 180;
let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Der erste helle Schein dauert ab der Warnung eine Sechstelsekunde, unabhängig vom vorigen
// Schritt. Bei 5 Bildern/s sieht man erst den vierten von vier Schritten zu je 50 ms.
{
  const radar = buildRadar({});
  const schein = radar.group.children.find((m) => m.material.blending === AdditiveBlending);
  let start = 6;
  for (const hz of [20, 30, 60, 120]) {
    radar.update(false, start - 1 / hz);
    ok(!schein.visible, 'Der Radarwarner leuchtet schon vor der Warnung rot');
    for (let i = 0; i < hz; i++) {
      radar.update(true, start + i / hz);
      // Auf der genauen Grenze kann die Rundung für eine der beiden Seiten entscheiden.
      if (i && (6 * i) % hz === 0) continue;
      const hell = Math.floor(6 * i / hz) % 2 === 0;
      ok(schein.visible === hell, `Radarwarner bei ${hz} Hz nach ${Math.round(1000 * i / hz)} ms: Schein sollte ${hell ? 'an' : 'aus'} sein`);
    }
    start += 2.25;
  }
}

// Zufall mit festem Startwert, damit jeder Lauf denselben Stream fährt
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Mitspieler, die es ohne Grafik nicht gibt: nehmen alles an und schreiben mit ------------------------------------
const NONE = [];
/**
 * Ein Mitspieler namens who: Was das Spiel ihm sagt, landet in log ({ who, call, args, s, t }: Stelle der Straße und
 * Spielzeit des Aufrufs). base: Eigenschaften und Antworten, die das Spiel von ihm braucht.
 */
function witness(who, log, now, base = {}) {
  const note = (call, args) => log.push({ who, call, args, ...now() });
  const answers = {};
  for (const [k, v] of Object.entries(base)) {
    answers[k] = typeof v === 'function' ? (...args) => (note(k, args), v(...args)) : v;
  }
  return new Proxy(answers, {
    get: (t, k) => {
      if (k in t || typeof k !== 'string') return t[k];
      return (...args) => note(k, args);
    },
  });
}

/** Alles, was in einem Aufruf an Text steckt (auch in Objekten wie der Chat-Zeile), als eine Zeile. */
const textOf = (e) => JSON.stringify(e.args) || '';
// „Blitzsauber!“ kam im Chat 73 m vor der Kamera (Rüttel 1). Eine Warnung im selben Satz zählt weiterhin.
const WARNING = /blitz(?!sauber)|radar|tempolimit/i;
ok(!WARNING.test('Blitzsauber!'), 'Ein Lob gilt als Blitzerwarnung');
for (const wort of ['Blitz', 'Blitzer', 'geblitzt', 'Radar', 'Tempolimit']) {
  ok(WARNING.test('Blitzsauber! Achtung, ' + wort), `Vorwarnung mit „${wort}“ nach einem Lob übersehen`);
}
// Keine Vorwarnung ist der Job des Abends „An einem Blitzer vorbei, ohne geblitzt zu werden“: Die Job-Liste nennt ihn, das
// Sprachstudio liest ihn vor (seit 23.12.2026; Rüttel-Probe, Verschiebung 6), und wer dafür eine Spende versprochen hat,
// schreibt es kurz nach dem Start in den Chat – wo auch immer ein Blitzer steht
const JOB_CALLS = new Set(['jobs', 'jobDone']);
// Nach einem Foto darf eine Durchsage zum Stichwort „geblitzt“ darüber spotten, auch wenn sie erst kurz vor dem nächsten
// Blitzer spricht (bis zu DS.moment Sekunden später): Sie meint das Foto, nicht den Blitzer, der kommt
const NACH_FOTO = [...DURCHSAGEN, ...DURCHSAGEN_REGEN].filter((d) => d.when && d.when.split(' ').includes('geblitzt')).map((d) => d.text);
const nachFoto = (r, e) => calls(r, 'fx', 'flash').some((f) => f.t < e.t) && NACH_FOTO.some((t) => textOf(e).includes(JSON.stringify(t).slice(1, -1)));
const jobTalk = (game, e) => JOB_CALLS.has(e.call) || (e.call === 'chat' && game.jobs.some((j) => e.args[0].name === j.pledger && e.args[0].text.includes(j.wenn)))
  || ((e.call === 'say' || e.call === 'studio') && game.jobs.some((j) => textOf(e).includes(j.sag)));

/**
 * Ein Stream bis hinter die Tempo-120-Zone des letzten Blitzers.
 * radar: Stufe des Artikels im Spielstand · kmh: so schnell fährt der Wagen die ganze Zeit · cameras: so viele Blitzer.
 * Liefert das Spiel, das Protokoll, die Zonen ({ limitS, camS, endS, bornS }) und wann das Lämpchen an war.
 */
function stream({ radar = 0, kmh, cameras = 1, seed = 7, exitAt = null, leaveAt = null, steps = 40000, landmark = false, blocked = null, endeImBlitz = null }) {
  Math.random = mulberry32(seed);
  const log = [];
  let game = null;
  const now = () => ({ s: game ? game.player.s : 0, t: game ? game.t : 0 });
  let ids = 0;
  const trip = new Trip({ rng: Math.random });
  game = new Game({
    uhr: PRUEF_UHR,
    traffic: witness('traffic', log, now, { cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: witness('scenery', log, now, { request: () => ++ids, landmarkSpot: (s) => s, placed: () => null, blocked: blocked || (() => false) }),
    road: witness('road', log, now),
    sky: witness('sky', log, now),
    rain: witness('rain', log, now),
    windshield: witness('windshield', log, now, { firmware: 0, manual: () => 'wipe' }),
    cockpit: witness('cockpit', log, now, { nomi: witness('nomi', log, now) }),
    audio: witness('audio', log, now),
    // (ohne Warteschlange; ein Satz OMIs mit Gong, opts.gong, beginnt nach seinem Gong: ton, sec Sekunden, weiter)
    speech: witness('speech', log, now, {
      say: (t, v, o) => {
        const g = o && o.gong;
        const sprich = () => o && o.onStart && o.onStart(2.5);
        if (!g) sprich();
        else {
          g.ton?.();
          const weiter = () => (!g.weiter || g.weiter() !== false) && sprich();
          if (g.sec > 0) game.later(g.sec, weiter);
          else weiter();
        }
        return 2.5;
      },
      busy: false,
      queue: NONE,
      current: null,
    }),
    ui: witness('ui', log, now),
    fx: witness('fx', log, now),
    pickups: witness('pickups', log, now, { update: () => NONE }),
    world: { trip: () => trip, stopping: () => false, release: () => {}, square: () => null, town: () => null },
  });
  game.start({ upgrades: radar ? { radar } : {}, best: {} });
  // Brunnen oder Elsa gleich am Anfang bestellen
  if (landmark) game.S.landmark = 0;
  // eine Ausfahrt bei exitAt (Meter der Straße): Das Navi meldet sie, bis der Wagen dort ist
  if (exitAt !== null) trip.nextExit = () => (game.player.s < exitAt ? { dist: exitAt - game.player.s, kind: 'ausfahrt' } : null);
  // die Stimmung der Stream-Kasse mitschreiben (cheer), ohne sie zu ändern
  const cheer = game.eco.cheer.bind(game.eco);
  game.eco.cheer = (key, ...rest) => {
    log.push({ who: 'eco', call: 'cheer', args: [key], ...now() });
    return cheer(key, ...rest);
  };
  const p = game.player;
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  const zones = [];
  const lamp = [];
  let zone = null;
  let lit = false;
  let limitShown = 0;
  // genug Geld in der Kasse, damit das Bußgeld ganz abgebucht werden kann
  game.money = 100;
  for (let i = 0; i < steps && zones.length <= cameras; i++) {
    // ab leaveAt hat der Wagen die Autobahn verlassen (main.js: offAutobahn)
    if (leaveAt !== null) game.offAutobahn = p.s > leaveAt;
    // der nächste Blitzer kommt gleich (sonst erst nach drei Kilometern)
    if (!game.blitzer && !zone && zones.length < cameras) game.S.blitzer = Math.min(game.S.blitzer, p.s + 50);
    p.speed = kmh / 3.6;
    p.battery = 100;
    game.update(DT, ctl, null);
    // endeImBlitz: Der Stream endet im Bild, in dem der Blitzer aufleuchtet (Grund wie Game.end)
    if (endeImBlitz && log.some((e) => e.who === 'scenery' && e.call === 'flashBlitzer' && e.args[0] === true)) game.end(endeImBlitz);
    if (game.over) break;
    const b = game.blitzer;
    if (b && !zone) {
      zone = { limitS: b.limitS, camS: b.camS, endS: b.endS, bornS: p.s };
      zones.push(zone);
    }
    if (!b && zone) {
      zone = null;
      if (zones.length === cameras) break;
    }
    // die 120 auf dem Bildschirm des Autos: zwischen den beiden Schildern, mit und ohne Radarwarner
    if (b && p.s > b.limitS && p.s < b.endS && game.screenState().limit === 120) limitShown++;
    if (!!game.radarAlarm !== lit) {
      lit = !lit;
      if (lit) lamp.push({ on: p.s, off: null });
      else lamp[lamp.length - 1].off = p.s;
    }
  }
  return { game, log, zones, lamp, limitShown, step: (kmh / 3.6) * DT };
}

const calls = (r, who, call) => r.log.filter((e) => e.who === who && e.call === call);
const spoken = (r) => calls(r, 'speech', 'say').filter((e) => e.args[0] === BOARD.blitzer);
const subtitled = (r) => calls(r, 'ui', 'nomi').filter((e) => e.args[0] === BOARD.blitzer);
const flashes = (r) => calls(r, 'fx', 'flash').length;

/** Der Blitzer steht in der Welt, mit seinen beiden Schildern – mit und ohne Radarwarner. */
function world(r, what) {
  ok(r.game.over === null, `${what}: Der Stream endet von selbst`);
  for (const z of r.zones) {
    const req = calls(r, 'scenery', 'request').filter((e) => e.s === z.bornS);
    ok(req.some((e) => e.args[0] === 'speed' && e.args[1] === z.limitS && e.args[2].limit === 120), `${what}: kein Tempo-120-Schild bei ${z.limitS}`);
    ok(req.some((e) => e.args[0] === 'blitzer' && e.args[1] === z.camS), `${what}: kein Blitzer bei ${z.camS}`);
    ok(req.some((e) => e.args[0] === 'speed' && e.args[1] === z.endS && e.args[2].limit === 'ende'), `${what}: kein Ende-Schild bei ${z.endS}`);
    ok(Math.abs(z.limitS - z.bornS - 520) < 1e-6 && Math.abs(z.camS - z.bornS - 1120) < 1e-6 && Math.abs(z.endS - z.bornS - 1300) < 1e-6, `${what}: Die Zone hat andere Maße`);
  }
  ok(r.limitShown > 0, `${what}: Der Bildschirm des Autos zeigt in der Zone keine 120`);
}

/** Niemand kündigt den Blitzer an: kein Wort, kein Ton, kein Lämpchen – bis er hinter dem Wagen liegt. */
function unannounced(r, what) {
  ok(spoken(r).length === 0 && subtitled(r).length === 0, `${what}: OMI sagt den Blitzer an`);
  ok(calls(r, 'audio', 'radar').length === 0, `${what}: Es piept`);
  ok(r.lamp.length === 0, `${what}: Das Lämpchen geht an`);
  for (const z of r.zones) {
    for (const e of r.log) {
      if (e.s < z.bornS || e.s >= z.camS || jobTalk(r.game, e) || nachFoto(r, e)) continue;
      if (e.who !== 'ui' && e.who !== 'speech' && e.who !== 'audio' && e.who !== 'cockpit' && e.who !== 'nomi') continue;
      ok(!WARNING.test(e.call) && !WARNING.test(textOf(e)), `${what}: Vorwarnung ${e.who}.${e.call}(${textOf(e)}) ${(z.camS - e.s).toFixed(0)} m vor dem Blitzer`);
    }
  }
}

/** Geblitzt wie immer: Blitz, Foto, Bußgeld (BUSSGELD.blitzer), Statistik, drei Chat-Zeilen, die Kasse freut sich über das Foto. */
function flashed(r, what, kmh) {
  const g = r.game;
  const n = r.zones.length;
  ok(flashes(r) === n && calls(r, 'audio', 'flash').length === n, `${what}: ${flashes(r)} Blitze statt ${n}`);
  ok(calls(r, 'scenery', 'flashBlitzer').length === 2 * n, `${what}: Der Blitzer am Straßenrand leuchtet nicht auf und wieder ab`);
  ok(g.stats.photos === n && g.stats.blitzerClean === 0, `${what}: Statistik ${g.stats.photos} Fotos, ${g.stats.blitzerClean}-mal brav`);
  ok(g.stats.fines === BUSSGELD.blitzer * n && g.breakdown['Bußgeld'] === -BUSSGELD.blitzer * n, `${what}: Bußgeld ${g.stats.fines} € statt ${BUSSGELD.blitzer * n} €`);
  const fines = calls(r, 'ui', 'money').filter((e) => e.args[1] === 'Bußgeld');
  ok(fines.length === n && fines.every((e) => e.args[0] === -BUSSGELD.blitzer), `${what}: Das Bußgeld wird nicht je Blitz einmal mit −${BUSSGELD.blitzer} € gezeigt`);
  const photos = calls(r, 'ui', 'photo');
  ok(photos.length === n && photos.every((e) => Math.abs(e.args[0] - kmh) <= 2 && /^\d\d:\d\d$/.test(e.args[1])), `${what}: Foto fehlt oder trägt falsche Daten (${textOf(photos[0] || { args: [] })})`);
  ok(calls(r, 'eco', 'cheer').filter((e) => e.args[0] === 'blitzerFlash').length === n, `${what}: Der Chat freut sich nicht über das Foto`);
  r.zones.forEach((z, i) => {
    const flash = calls(r, 'fx', 'flash')[i];
    ok(flash && flash.s > z.camS && flash.s <= z.camS + r.step + 1e-6, `${what}: Es blitzt nicht am Blitzer`);
    const lines = calls(r, 'ui', 'chat').filter((e) => e.s > z.camS && e.s < z.endS && CHAT.blitzer.includes(e.args[0].text));
    ok(lines.length === 3, `${what}: ${lines.length} Chat-Zeilen zum Foto statt 3`);
  });
  ok(calls(r, 'ui', 'toast').every((e) => !/Nicht geblitzt/.test(e.args[0])), `${what}: Lob trotz Blitz`);
}

/** Brav vorbei: kein Blitz, kein Bußgeld, dafür zählt es und wird gelobt. */
function clean(r, what) {
  const g = r.game;
  const n = r.zones.length;
  ok(flashes(r) === 0 && calls(r, 'ui', 'photo').length === 0 && g.stats.photos === 0, `${what}: geblitzt`);
  ok(g.stats.fines === 0 && !('Bußgeld' in g.breakdown), `${what}: Bußgeld ohne Blitz`);
  ok(g.stats.blitzerClean === n, `${what}: ${g.stats.blitzerClean}-mal brav gezählt statt ${n}-mal`);
  const praise = calls(r, 'ui', 'toast').filter((e) => e.args[0] === '📸 Nicht geblitzt – vorbildlich!' && e.args[1] === 'good');
  ok(praise.length === n, `${what}: Das Lob kommt ${praise.length}-mal statt ${n}-mal`);
  r.zones.forEach((z, i) => ok(praise[i] && praise[i].s > z.camS && praise[i].s <= z.camS + r.step + 1e-6, `${what}: Das Lob kommt nicht am Blitzer`));
}

/**
 * Der Radarwarner sagt jeden Blitzer genau einmal an, vor dem Schild: Das Kästchen piept, dann kommen OMIs Gong und
 * ihr Satz; sein Lämpchen blinkt vom Piepen bis zum Blitzer.
 */
function announced(r, what) {
  const n = r.zones.length;
  const said = spoken(r);
  const subs = subtitled(r);
  const beeps = calls(r, 'audio', 'radar');
  const gongs = calls(r, 'audio', 'nomiChime');
  ok(said.length === n && subs.length === n, `${what}: ${said.length} Ansagen, ${subs.length} Untertitel statt je ${n}`);
  ok(beeps.length === n, `${what}: Es piept ${beeps.length}-mal statt ${n}-mal`);
  ok(r.lamp.length === n, `${what}: Das Lämpchen war ${r.lamp.length}-mal an statt ${n}-mal`);
  r.zones.forEach((z, i) => {
    const from = z.limitS - AHEAD;
    const e = said[i];
    ok(e && e.args[1] === 'board' && e.s > from && e.s < z.limitS, `${what}: Ansage ${i + 1} nicht zwischen ${from} und dem Schild bei ${z.limitS} (${e ? e.s.toFixed(1) : 'fehlt'})`);
    const beep = beeps[i];
    ok(beep && beep.s > from && beep.s <= from + r.step + 1e-6, `${what}: Das Piepen kommt nicht ${AHEAD} m vor dem Schild (${beep ? beep.s.toFixed(1) : 'fehlt'} statt ${from})`);
    // die Reihenfolge fürs Ohr: Piepen, dann OMIs Gong, dann ihr Satz (sein Untertitel: Er beginnt) – alles binnen gut
    // einer Sekunde (der Gong klingt erst, wenn der Satz dran ist, Code-Audit 11 R32-Antwort-s)
    const sub = subs[i];
    const gong = beep && sub && gongs.find((x) => x.t > beep.t && x.t < sub.t);
    ok(!!gong && gong.t - beep.t >= 0.4 && sub.t - beep.t < 1.2, `${what}: Piepen, Gong und Satz kommen nicht in dieser Reihenfolge`);
    const l = r.lamp[i];
    ok(l && beep && l.on === beep.s, `${what}: Das Lämpchen geht nicht mit dem Piepen an (${l ? l.on.toFixed(1) : 'nie'} statt ${from})`);
    ok(l && l.off !== null && l.off > z.camS && l.off <= z.camS + r.step + 1e-6, `${what}: Das Lämpchen geht nicht am Blitzer aus (${l ? l.off : 'nie'})`);
  });
}

/**
 * Derselbe Stream ohne (a) und mit Radarwarner (b): Was am Blitzer geschieht, ist dasselbe, und der Radarwarner bucht
 * nichts. Nicht verglichen werden die ganze Kasse, Zuschauer und Jobs: Wann das Sprachstudio spricht, hängt an OMIs
 * Sätzen, auch an der Warnung des Radarwarners. Das Studio würfelt dann etwas später, der Zufall läuft auseinander, und
 * Spenden fallen anders. Bis zur CI-Prüfung vom 08.12.2026 (Befund 1) verglich die Probe alles auf den Cent und lief
 * nur mit eigens gesuchten Startwerten durch; jede Änderung an Stimmung oder Ansagen konnte sie kippen.
 */
function gleich(a, b, what) {
  const BLITZ = ['photos', 'fines', 'blitzerClean'];
  ok(BLITZ.every((k) => a.game.stats[k] === b.game.stats[k]), `${what}: Blitzer-Statistik ohne ${JSON.stringify(BLITZ.map((k) => a.game.stats[k]))}, mit ${JSON.stringify(BLITZ.map((k) => b.game.stats[k]))}`);
  ok(a.game.breakdown['Bußgeld'] === b.game.breakdown['Bußgeld'], `${what}: Bußgeld ohne ${a.game.breakdown['Bußgeld']} €, mit ${b.game.breakdown['Bußgeld']} €`);
  ok(flashes(a) === flashes(b) && calls(a, 'ui', 'photo').length === calls(b, 'ui', 'photo').length, `${what}: Blitze oder Fotos weichen ab`);
  ok(same(a.zones, b.zones), `${what}: Die Blitzer stehen woanders`);
  // jede Buchung mit Radarwarner gibt es auch ohne ihn (keine Gebühr, kein Abo für den Artikel)
  const ohne = new Set(calls(a, 'ui', 'money').map((e) => e.args[1]));
  const neu = calls(b, 'ui', 'money').map((e) => e.args[1]).filter((l) => !ohne.has(l) && /radar|warn|blitz/i.test(l));
  ok(neu.length === 0, `${what}: Mit Radarwarner wird gebucht: ${neu.join(', ')}`);
  const job = (r) => r.game.jobs.filter((j) => j.stat === 'blitzerClean').map((j) => [j.done, j.progress]);
  ok(same(job(a), job(b)), `${what}: Der Blitzer-Job zählt mit Radarwarner anders`);
}

// --- 1. Ohne Radarwarner, mit 150 am Blitzer vorbei ---------------------------------------------------------------------
const fastPlain = stream({ kmh: 150 });
world(fastPlain, 'ohne, 150');
unannounced(fastPlain, 'ohne, 150');
flashed(fastPlain, 'ohne, 150', 150);

// --- 2. Ohne Radarwarner, mit 110 -----------------------------------------------------------------------------------------
const slowPlain = stream({ kmh: 110 });
world(slowPlain, 'ohne, 110');
unannounced(slowPlain, 'ohne, 110');
clean(slowPlain, 'ohne, 110');

// --- 3. Mit Radarwarner ---------------------------------------------------------------------------------------------------
const fastRadar = stream({ radar: 1, kmh: 150 });
world(fastRadar, 'mit, 150');
announced(fastRadar, 'mit, 150');
flashed(fastRadar, 'mit, 150', 150);
const slowRadar = stream({ radar: 1, kmh: 110 });
world(slowRadar, 'mit, 110');
announced(slowRadar, 'mit, 110');
clean(slowRadar, 'mit, 110');
// Die Grenze bleibt, wo sie war: 126 km/h gehen durch, darüber blitzt es
ok(flashes(stream({ radar: 1, kmh: 125 })) === 0 && flashes(stream({ kmh: 125 })) === 0, 'Mit 125 km/h wird geblitzt');
ok(flashes(stream({ radar: 1, kmh: 128 })) === 1 && flashes(stream({ kmh: 128 })) === 1, 'Mit 128 km/h wird nicht geblitzt');

// --- 4. Zwei Blitzer in einem Stream ----------------------------------------------------------------------------------------
const twoRadar = stream({ radar: 1, kmh: 150, cameras: 2, seed: 10 });
ok(twoRadar.zones.length === 2 && twoRadar.zones[1].bornS > twoRadar.zones[0].endS, 'Der zweite Blitzer kommt nicht');
world(twoRadar, 'mit, zwei Blitzer');
announced(twoRadar, 'mit, zwei Blitzer');
flashed(twoRadar, 'mit, zwei Blitzer', 150);
const twoPlain = stream({ kmh: 150, cameras: 2, seed: 10 });
unannounced(twoPlain, 'ohne, zwei Blitzer');
flashed(twoPlain, 'ohne, zwei Blitzer', 150);

// --- 5. Nach einem Blitz stichelt der Chat ab und zu ------------------------------------------------------------------------
{
  const teases = (r) => calls(r, 'ui', 'chat').filter((e) => CHAT.radarFehlt.includes(e.args[0].text) || CHAT.radarTrotz.includes(e.args[0].text));
  const SEEDS = 40;
  let teased = 0;
  let teasedBoxed = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const plain = stream({ kmh: 150, seed });
    const boxed = stream({ radar: 1, kmh: 150, seed });
    const a = teases(plain);
    const b = teases(boxed);
    ok(a.length <= 1 && b.length <= 1, `Stichelei, Stream ${seed}: ohne Radarwarner ${a.length} Zeilen, mit ihm ${b.length} (höchstens eine)`);
    ok(a.every((e) => CHAT.radarFehlt.includes(e.args[0].text)), `Stichelei, Stream ${seed}: ohne Radarwarner steht „${a[0]?.args[0].text}“ im Chat`);
    ok(b.every((e) => CHAT.radarTrotz.includes(e.args[0].text)), `Stichelei, Stream ${seed}: mit Radarwarner steht „${b[0]?.args[0].text}“ im Chat`);
    // erst wenn das Foto da ist – vor dem Blitzer wäre sie eine Vorwarnung
    for (const [r, list] of [[plain, a], [boxed, b]]) {
      const photo = calls(r, 'ui', 'photo')[0];
      ok(list.every((e) => photo && e.t > photo.t + 1 && e.s > r.zones[0].camS), `Stichelei, Stream ${seed}: Sie kommt nicht nach dem Foto`);
    }
    gleich(plain, boxed, `Stichelei, Stream ${seed}`);
    teased += a.length;
    teasedBoxed += b.length;
  }
  // (Wurf mit 50 %: 20 bis 80 % von 40 Streams verfehlt er in einem von 25.000 Fällen; „nie“ oder „immer“ fällt auf. Bis zum
  // 22.12.2026 waren es 25 bis 75 %, das verfehlt er in jedem 1.500. Fall, und gewürfelt wird hier zweimal je Lauf)
  ok(teased >= SEEDS * 0.2 && teased <= SEEDS * 0.8, `Der Chat stichelt ohne Radarwarner in ${teased} von ${SEEDS} Streams – gedacht ist etwa jeder zweite`);
  ok(teasedBoxed >= SEEDS * 0.2 && teasedBoxed <= SEEDS * 0.8, `Der Chat stichelt mit Radarwarner in ${teasedBoxed} von ${SEEDS} Streams – gedacht ist etwa jeder zweite`);
  // brav vorbei: niemand stichelt
  ok(teases(slowPlain).length === 0 && teases(slowRadar).length === 0, 'Der Chat stichelt, obwohl es nicht geblitzt hat');
}

// --- Derselbe Stream mit und ohne Radarwarner: Blitze, Fotos, Bußgeld, Blitzer-Statistik ---------------------------------
for (const [a, b, what] of [[fastPlain, fastRadar, '150'], [slowPlain, slowRadar, '110'], [twoPlain, twoRadar, 'zwei Blitzer']]) gleich(a, b, what);
// Der Job „An einem Blitzer vorbei, ohne geblitzt zu werden“ zählt wie immer (stat blitzerClean)
ok(slowPlain.game.stats.blitzerClean === 1 && slowRadar.game.stats.blitzerClean === 1 && fastRadar.game.stats.blitzerClean === 0, 'Der Blitzer-Job zählt anders');

// --- 7. Ausfahrt: Ein Blitzer gilt nur auf der Autobahn, auf der er steht -------------------------------------------------
{
  // a) Eine Ausfahrt liegt vor dem Ende der Zone: kein Blitzer, solange sie näher ist; danach kommt er wie sonst
  const near = stream({ radar: 1, kmh: 150, exitAt: 900 });
  ok(near.zones.length === 1 && near.zones[0].bornS >= 900, `Ausfahrt nah: Blitzer bestellt bei ${near.zones[0] && near.zones[0].bornS.toFixed(0)} m, vor der Ausfahrt bei 900 m`);
  ok(near.zones.every((z) => z.endS + 100 <= 900 || z.bornS >= 900), 'Ausfahrt nah: Die Zone reicht über die Ausfahrt');
  flashed(near, 'Ausfahrt nah, hinter ihr', 150);
  // b) Der Wagen verlässt die Autobahn in der Zone, bevor der Radarwarner anschlägt: kein Blitz, kein Bußgeld, keine
  //    Ansage, kein Lämpchen, die 120 verschwindet – und Brunnen oder Elsa, die schon
  //    bestellt waren, werden weder gemeldet noch gegrüßt
  const off = stream({ radar: 1, kmh: 150, leaveAt: 300, steps: 30 * 120, landmark: true });
  const g = off.game;
  ok(off.zones.length === 1 && off.zones[0].bornS < 300, `Ausfahrt mitten in der Zone: ${off.zones.length} Zonen`);
  ok(!g.blitzer, 'Ausfahrt mitten in der Zone: Der Blitzer bleibt nach der Ausfahrt bestehen');
  ok(flashes(off) === 0 && g.stats.photos === 0 && g.stats.fines === 0, 'Ausfahrt mitten in der Zone: Es blitzt abseits der Autobahn');
  ok(spoken(off).length === 0 && calls(off, 'audio', 'radar').length === 0 && off.lamp.length === 0, 'Ausfahrt mitten in der Zone: Der Radarwarner meldet einen Blitzer, der nicht mehr am Weg steht');
  ok(g.screenState().limit !== 120, 'Ausfahrt mitten in der Zone: Der Bildschirm hält die 120');
  ok(calls(off, 'scenery', 'request').some((e) => e.args[0] === 'brunnen' || e.args[0] === 'elsa'), 'Ausfahrt: Brunnen oder Elsa wurden gar nicht bestellt');
  ok(!g.landmark && calls(off, 'ui', 'toast').every((e) => !/Ein Brunnen!|Elsa!/.test(e.args[0])), 'Ausfahrt: Brunnen oder Elsa werden abseits der Autobahn gemeldet');
  // c) Die Welt kann Blitzer oder Brunnen nicht aufstellen (sie fielen auf eine Rampe: scenery.blocked): Es gibt sie
  //    nicht – kein Blitz, keine Ansage, keine 120, keine Meldung
  const lost = stream({ radar: 1, kmh: 150, steps: 30 * 120, landmark: true, blocked: () => true });
  const h = lost.game;
  ok(flashes(lost) === 0 && h.stats.fines === 0 && spoken(lost).length === 0 && lost.limitShown === 0, 'Blitzer, den die Welt nicht aufstellen kann: Es blitzt, piept oder zeigt 120');
  ok(calls(lost, 'ui', 'toast').every((e) => !/Ein Brunnen!|Elsa!/.test(e.args[0])), 'Brunnen oder Elsa, die die Welt nicht aufstellen kann, werden gemeldet');
  console.log(`  Ausfahrt: Blitzer erst hinter der Ausfahrt bestellt (bei ${near.zones[0] && near.zones[0].bornS.toFixed(0)} m), nach dem Verlassen der Autobahn verworfen`);
}

// --- 8. Der Stream endet mitten im Blitz ----------------------------------------------------------------------------------
// Code-Audit 11 R45-P1: passCamera schaltet die Blitzlinse 0,15 s nach dem Blitz über later wieder ab – nach dem Ende
// läuft keine Uhr der Fahrt mehr. Endete der Stream in diesem Moment (der letzte Rempler am Blitzer, Esc und „Stream
// beenden“, die Verhaftung), leuchtete die Linse den ganzen Abspann. Die Klasse: Was ein Blitz anschaltet, ist nach
// Game.end aus – am Blitzer der Autobahn (scenery.flashBlitzer) und an denen im Ort und auf der Landstraße
// (world.flashCamera).
{
  const an = (log, who, call) => {
    const l = log.filter((e) => e.who === who && e.call === call);
    return l.length > 0 && l[l.length - 1].args[0] === true;
  };
  for (const grund of ['quit', 'werkstatt', 'verhaftet']) {
    const r = stream({ kmh: 150, endeImBlitz: grund });
    ok(r.game.over && r.game.over.reason === grund && calls(r, 'scenery', 'flashBlitzer').some((e) => e.args[0] === true), `Ende im Blitz (${grund}): Der Prüfstand blitzt nicht oder endet nicht`);
    ok(!an(r.log, 'scenery', 'flashBlitzer'), `Ende im Blitz (${grund}): Die Blitzlinse an der Autobahn leuchtet nach dem Ende weiter`);
    // derselbe Blitz an einem Blitzer im Ort (roadCameras: world.flashCamera)
    const s = stream({ kmh: 60, steps: 30 });
    const g = s.game;
    g.world.flashCamera = (on) => s.log.push({ who: 'world', call: 'flashCamera', args: [on], s: g.player.s, t: g.t });
    g.passCamera(true, (on) => g.world.flashCamera(on), 50);
    g.end(grund);
    ok(calls(s, 'world', 'flashCamera').some((e) => e.args[0] === true) && !an(s.log, 'world', 'flashCamera'), `Ende im Blitz (${grund}): Die Blitzlinse im Ort leuchtet nach dem Ende weiter`);
  }
}

// --- 6. Der Artikel und der Spielstand ---------------------------------------------------------------------------------------
{
  const i = SHOP.findIndex((x) => x.id === 'radar');
  const it = SHOP[i];
  ok(!!it, 'Der Shop hat keinen Radarwarner');
  // (früher stand er hinter dem Megafon; das gehört jetzt zur Ausstattung, und der Radarwarner führt die Rubrik an)
  ok(it && it.cat === 'Spaß' && SHOP[i - 1].cat !== it.cat, 'Der Radarwarner steht nicht vorn in der Rubrik Spaß');
  ok(it && same(it.prices, [250]) && UPGRADE_LIMITS.radar === 1, 'Der Radarwarner hat nicht genau eine Stufe für 250 €');
  ok(it && it.name === 'Radarwarner' && it.icon && it.desc.length > 20 && typeof it.effect(1) === 'string', 'Dem Artikel fehlen Name, Zeichen, Beschreibung oder Wirkung');
  ok(new Set(SHOP.map((x) => x.id)).size === SHOP.length, 'Zwei Artikel teilen sich eine Kennung');

  // Ersatz für localStorage
  const box = new Map();
  globalThis.localStorage = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  const KEY = 'mini-adam-tesla-navi-v1';
  // ein alter Spielstand kennt den Artikel nicht: Er lädt unverändert, und niemand warnt
  const old = { wallet: 300, upgrades: { elsa: 1, vmax: 2 }, best: { distance: 12000, earned: 80, viewers: 900 }, stats: { runs: 4, totalKm: 51, naviReached: 3, crashes: 1 } };
  box.set(KEY, JSON.stringify(old));
  const a = loadSave();
  ok(same(a.upgrades, old.upgrades) && a.wallet === 300 && !('radar' in a.upgrades), 'Ein alter Spielstand lädt nicht unverändert');
  const g0 = stream({ kmh: 150 }).game;
  g0.start(a);
  ok(g0.hasRadar === false, 'Ein alter Spielstand hat plötzlich einen Radarwarner');
  // kaufen (wie buy in main.js: Stufe + 1, Guthaben − Preis), speichern, neu laden
  a.upgrades.radar = (a.upgrades.radar || 0) + 1;
  a.wallet -= it.prices[0];
  ok(storeSave(a), 'Speichern schlägt fehl');
  const b = loadSave();
  ok(b.upgrades.radar === 1 && b.wallet === 50 && b.upgrades.elsa === 1 && b.upgrades.vmax === 2, 'Der gekaufte Radarwarner übersteht das Neuladen nicht');
  g0.start(b);
  ok(g0.hasRadar === true, 'Der gekaufte Radarwarner warnt nach dem Neuladen nicht');
  ok(b.upgrades.radar >= UPGRADE_LIMITS.radar, 'Der Shop böte den gekauften Radarwarner noch einmal an');
  // ein Stand mit einer Stufe, die es nicht gibt: Der Spielstand bleibt, wie er ist, und der Artikel gilt als gekauft
  // (Spiel: warnt genau wie mit Stufe 1 · Shop: „Ausgebaut“, nichts zu kaufen)
  box.set(KEY, JSON.stringify({ ...old, upgrades: { radar: 5 } }));
  const c = loadSave();
  ok(c.upgrades.radar >= UPGRADE_LIMITS.radar, 'Stufe 5 gilt im Shop nicht als ausgebaut');
  const five = stream({ radar: c.upgrades.radar, kmh: 150 });
  ok(five.game.hasRadar === true && spoken(five).length === 1 && same(five.game.stats, fastRadar.game.stats) && five.game.money === fastRadar.game.money, 'Stufe 5 verhält sich anders als Stufe 1');
}

// ---------- der Piepser selbst (src/audio.js) ----------
// Ein Audio-Kontext zum Mitschreiben: jeder Knoten merkt sich seine Verbindungen und Zeitverläufe. Gerechnet wird mit
// der Stärke am Ausgang (Lautstärke mal Effektivwert der Wellenform) bei 130 km/h und halbem Strom: Der Piepser liegt
// über 2 kHz, weit über Abrollen und Wind (bei gut 1 kHz); jeder Ton hält seine volle Stärke mindestens 50 ms; er ist
// mindestens so stark wie alle Fahrgeräusche zusammen, die er dabei auf weniger als die Hälfte drückt, und danach
// klingen sie wieder wie vorher; OMIs Gong kommt erst, wenn er fertig ist.
let beepInfo;
{
  const { Audio, RADAR_BEEP } = await import('../src/audio.js');
  const RMS = { sine: Math.SQRT1_2, square: 1, triangle: 1 / Math.sqrt(3), sawtooth: 1 / Math.sqrt(3) };
  class Param {
    constructor(v = 0) {
      this.value = v;
      this.ev = [];
    }
    setValueAtTime(v, t) {
      this.ev.push(['set', v, t]);
      return this;
    }
    linearRampToValueAtTime(v, t) {
      this.ev.push(['lin', v, t]);
      return this;
    }
    exponentialRampToValueAtTime(v, t) {
      this.ev.push(['exp', v, t]);
      return this;
    }
    setTargetAtTime(v, t, tc) {
      this.ev.push(['target', v, t, tc]);
      return this;
    }
    /** Wert zur Zeit t (Rampen zwischen den Punkten; setTarget zählt ab seiner Startzeit als erreicht). */
    at(t) {
      let v = this.value;
      let tv = -Infinity;
      for (const [k, x, te] of this.ev) {
        if (te > t) {
          if (k === 'lin') return v + ((x - v) * (t - tv)) / (te - tv);
          if (k === 'exp') return v * (x / v) ** ((t - tv) / (te - tv));
          return v;
        }
        v = x;
        tv = te;
      }
      return v;
    }
  }
  const made = [];
  const node = (kind, extra = {}) => {
    const n = { kind, out: [], t0: 0, t1: Infinity, connect(o) { this.out.push(o); return o; }, start(t = 0) { this.t0 = t; }, stop(t) { this.t1 = t; }, ...extra };
    made.push(n);
    return n;
  };
  class Ctx {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = node('dest');
      this.state = 'running';
    }
    createGain() { return node('gain', { gain: new Param(1) }); }
    createDynamicsCompressor() { return node('comp', { threshold: new Param(), ratio: new Param() }); }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { return node('noise'); }
    createOscillator() { return node('osc', { type: 'sine', frequency: new Param(440) }); }
    createBiquadFilter() { return node('filter', { type: 'lowpass', frequency: new Param(350), Q: new Param(1) }); }
  }
  globalThis.window = { AudioContext: Ctx };
  const au = new Audio();
  au.init();
  ok(au.ready, 'Audio: startet nicht');
  const ctx = au.ctx;
  const v = 130 / 3.6;
  const drive = (t) => {
    ctx.currentTime = t;
    au.update(1 / 60, { speed: v, throttle: 0.5, rain: 0, sirenLevel: 0 });
  };
  // die Fahrgeräusche (Stärke am Ausgang, ihr Ziel zur Zeit t); Rauschen hat den Effektivwert eines Sinus
  const amb = (t) => au.motor.gain.at(t) * RMS.sawtooth + au.whineGain.gain.at(t) * RMS.sine + au.roadGain.gain.at(t) * RMS.sine + au.windGain.gain.at(t) * RMS.sine;
  drive(10);
  const before = amb(10);
  const n0 = made.length;
  au.radar();
  const beeps = made.slice(n0).filter((n) => n.kind === 'osc').map((o) => ({ o, g: o.out[0] }));
  for (let t = 10; t <= 10.7; t += 1 / 60) drive(t);
  const during = amb(10.3);
  for (let t = 10.7; t <= 12; t += 1 / 60) drive(t);
  const after = amb(12);
  const B = RADAR_BEEP;
  ok(beeps.length === B.n * B.freq.length, `Radarwarner: ${beeps.length} Töne`);
  let first = Infinity;
  let last = 0;
  let minHold = Infinity;
  let peak = 0;
  for (const { o, g } of beeps) {
    const f = o.frequency.at(o.t0);
    ok(f >= 2000 && f >= 2 * (200 + v * 22) && f >= 2 * (500 + v * 14), `Radarwarner: Ton bei ${f} Hz geht in Abrollen und Wind unter`);
    ok(g.out[0] === au.sfx, 'Radarwarner: Ton nicht über die Geräusche (sfx)');
    // wie lange steht der Ton auf mindestens 90 % seiner Spitze?
    let top = 0;
    let hold = 0;
    let t0 = Infinity;
    // (zu hören nur, solange der Ton läuft: von start bis stop)
    for (let t = o.t0; t < o.t1; t += 0.0005) {
      const x = g.gain.at(t);
      top = Math.max(top, x);
      if (x > 1e-4) {
        t0 = Math.min(t0, t);
        last = Math.max(last, t);
      }
    }
    for (let t = o.t0; t < o.t1; t += 0.0005) if (g.gain.at(t) >= 0.9 * top) hold += 0.0005;
    first = Math.min(first, t0);
    minHold = Math.min(minHold, hold);
    peak = Math.max(peak, top * RMS[o.type]);
  }
  ok(minHold >= 0.05, `Radarwarner: ein Ton hält seine Stärke nur ${(minHold * 1000).toFixed(0)} ms`);
  ok(peak >= during && peak >= 0.05, `Radarwarner: Stärke ${peak.toFixed(3)} gegen Fahrgeräusche ${during.toFixed(3)}`);
  ok(during <= 0.5 * before, `Radarwarner: Die Fahrgeräusche werden nicht leiser (${during.toFixed(3)} statt ${before.toFixed(3)})`);
  ok(Math.abs(after - before) < 1e-3 * before, `Radarwarner: Die Fahrgeräusche kommen nicht zurück (${after.toFixed(3)} statt ${before.toFixed(3)})`);
  ok(peak <= 0.12, `Radarwarner: zu laut (${peak.toFixed(3)}, die Hupe hat rund 0,08)`);
  const { RADAR } = await import('../src/game/game.js');
  ok(RADAR && RADAR.lead >= last - first + 0.05, `Radarwarner: OMIs Gong (nach ${RADAR && RADAR.lead} s) fällt in den Piepser (${(last - first).toFixed(2)} s)`);
  beepInfo = `; Piepser ${B.n}×${B.freq.length} Töne ${B.freq.join('/')} Hz, je ${(minHold * 1000).toFixed(0)} ms voll, Stärke ${peak.toFixed(3)} über Fahrgeräuschen ${during.toFixed(3)} (sonst ${before.toFixed(3)})`;
  // Ein Audio-Kontext, der das Aufwecken verweigert (Autoplay-Sperre, geschlossener Kontext): kein unbehandeltes
  // Versprechen – im Spiel öffnete es den Fehlerkasten (src/ui/errorbox.js hört auf unhandledrejection)
  {
    const lose = [];
    const merk = (e) => lose.push(e);
    process.on('unhandledRejection', merk);
    const stumm = new Audio();
    stumm.ctx = { state: 'suspended', resume: () => Promise.reject(new Error('verweigert')), suspend: () => Promise.reject(new Error('verweigert')) };
    stumm.init();
    stumm.resume();
    stumm.ctx.state = 'running';
    stumm.suspend();
    await new Promise((r) => setTimeout(r, 20));
    process.off('unhandledRejection', merk);
    ok(!lose.length, `Audio: Ein verweigertes Aufwecken bleibt unbehandelt (${lose.length}×)`);
  }
  delete globalThis.window;
}

if (fails) {
  console.error(`radar-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`radar-test: ok (${checks} Prüfungen: ohne Radarwarner keine Vorwarnung, mit ihm eine je Blitzer; Blitz, Bußgeld und Foto wie immer, der Radarwarner bucht nichts${beepInfo})`);

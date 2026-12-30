// Start vor dem ersten Kilometer, Reiseuhr über Mitternacht und Umschaltung bei Regen.
import assert from 'node:assert/strict';
import { makeStream } from './stream-sim.mjs';
import { START_MINUTEN, sonnenzeiten, stelleBreite, istSpaet, istHell, istNacht, istPrimetime, tageslicht, dunklesDisplay, wirdDunkel } from '../src/game/tageszeit.js';
import { cleanSettings } from '../src/save.js';
import { fmtStreamDate } from '../src/game/album.js';
import { fmtClock } from '../src/util.js';
import { stelleTag } from '../src/game/festzeit.js';
import { lichtAus } from '../src/game/wertung.js';
import { CHAT, DURCHSAGEN, SCHOENNBRUN } from '../src/data.js';
import { ORT_DURCHSAGEN } from '../src/data-orte-durchsagen.js';
import { ABBRUCH, MEME_CHAT } from '../src/data-memes.js';
import { folgeTexte } from '../src/game/brunnentexte.js';
import { places } from '../src/map/graph.js';
import { jedesKleid } from './lib/festkleider.mjs';

// Die Startzeit gehört zum Stream. Auch nach einer Änderung des gespeicherten Werts
// folgt der Tag im Album weiterhin derselben fortlaufenden Reiseuhr.
{
  const { game } = makeStream({ seed: 7 });
  const tag = new Date(2026, 11, 31, 12).getTime();
  for (const wert of [undefined, null, '', '0', false, -60, 59, 600.5, 1440, Infinity, NaN]) {
    assert.equal(cleanSettings({ startzeit: wert }).startzeit, 600);
  }
  for (let h = 0; h < 24; h++) {
    const settings = cleanSettings({ startzeit: h * 60 });
    game.start({ settings, wallet: 0, upgrades: {}, best: {} });
    settings.startzeit = (h + 1) % 24 * 60;
    assert.equal(game.clock, h * 60);
    assert.equal(game.airtime, 0);
    assert.equal(game.screenState().clock, String(h).padStart(2, '0') + ':00');
    assert.equal(fmtStreamDate(tag, game.clock), '31.12.2026');
    game.clock += 60;
    assert.equal(game.airtime, 3600);
    assert.equal(fmtStreamDate(tag, game.clock), h === 23 ? '01.01.2027' : '31.12.2026');
  }
}

const { game: g } = makeStream({ seed: 7 });
const screen = () => g.screenState();
assert.equal(START_MINUTEN, 600);
assert.equal(g.clock, 600);
assert.equal(g.airtime, 0);
assert.equal(screen().clock, '10:00');
assert.equal(screen().dark, false);
g.weather.level = 0.8;
assert.equal(screen().dark, true);
g.weather.level = 0;
for (const [minute, nacht, dunkel] of [[299, true, true], [300, false, true], [359, false, true],
  [360, false, false], [1139, false, false], [1140, false, true], [1199, false, true], [1200, true, true],
  [1439, true, true], [1440, true, true], [1740, false, true], [2040, false, false]]) {
  g.clock = minute + 1440;
  assert.equal(istNacht(g.clock), nacht);
  assert.equal(dunklesDisplay(g.clock), dunkel);
  assert.equal(screen().dark, dunkel);
  assert.equal(screen().clock, fmtClock(minute));
  assert.equal(g.airtime, (g.clock - 600) * 60);
}
assert.deepEqual(tageslicht(600), { gold: 0, nacht: 0, lampen: 0 });
assert.deepEqual(tageslicht(1140).gold, 1);
assert.deepEqual(tageslicht(1200), { gold: 0, nacht: 1, lampen: 1 });
const save = {};
for (let min = 0; min < 1440; min++) {
  const phase = tageslicht(min, save);
  assert.equal(save, phase);
  assert.deepEqual(phase, tageslicht(min + 1440));
  for (const [k,v] of Object.entries(phase)) {
    assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.abs(tageslicht(min + 1)[k] - v) < 0.034);
  }
  if (istNacht(min)) assert.equal(phase.nacht, 1);
}
// Dunkel wird es genau, solange draußen das Licht geht, und nur abends; die beste Sendezeit geht von 20 bis 23 Uhr. Die
// Stichworte dazu folgen der Reiseuhr, auch am zweiten Tag. (Code-Audit 11 R70-A7, 23.12.2026: „Es wird echt schnell
// dunkel, wir müssen uns beeilen“ und „Primetime!“ schrieb der Chat um halb vier Uhr nachts)
{
  const gilt = { dunkelt: 0, primetime: 0, hell: 0 };
  for (let min = 0; min < 2880; min++) {
    const { nacht } = tageslicht(min);
    const abend = min % 1440 >= 720;
    assert.equal(wirdDunkel(min), abend && nacht > 0 && nacht < 1, `wirdDunkel um ${fmtClock(min)}`);
    assert.equal(istPrimetime(min), min % 1440 >= 1200 && min % 1440 < 1380, `istPrimetime um ${fmtClock(min)}`);
    g.clock = min;
    // (hell: Am Himmel steht mehr Tag als Nacht. Dann ist nie Nacht, auch nicht für spaet)
    assert.equal(istHell(min), nacht < 0.5, `istHell um ${fmtClock(min)}`);
    assert.ok(!(istHell(min) && istNacht(min)), `um ${fmtClock(min)} ist es hell und Nacht`);
    for (const k of Object.keys(gilt)) gilt[k] += g.fits(`[${k}] x`) ? 1 : 0;
    assert.equal(g.fits('[dunkelt] x'), wirdDunkel(min), `[dunkelt] um ${fmtClock(min)}`);
    assert.equal(g.fits('[primetime] x'), istPrimetime(min), `[primetime] um ${fmtClock(min)}`);
  }
  assert.deepEqual(gilt, { dunkelt: 2 * 69, primetime: 2 * 180, hell: 2 * 829 });
}
// Seit dem Start um 10 Uhr läuft fast jede Fahrt am Tag. Wer dann „Guten Abend“, „Gute Nacht“ oder „spät“ sagt, redet
// an der Reiseuhr vorbei (Durchsicht vom 21.12.2026). Solche Zeilen tragen [spaet] oder stehen als Zitat in „…“.
{
  const ABENDS = /guten abend|gute nacht|guten morgen|schon spät|ins bett|dunkel und kalt|helllicht/i;
  const ohneZitat = (l) => l.replace(/„[^“]*“/g, '');
  const alle = [];
  const sammle = (v, pfad) => {
    if (typeof v === 'string') alle.push([pfad, v]);
    else if (Array.isArray(v)) v.forEach((x) => sammle(x, pfad));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) sammle(x, `${pfad}.${k}`);
  };
  sammle(CHAT, 'CHAT');
  sammle(SCHOENNBRUN, 'SCHOENNBRUN');
  sammle(ABBRUCH, 'ABBRUCH');
  for (const p of jedesKleid(places)) {
    const { mega, chat, omi } = folgeTexte(p);
    sammle({ mega, chat, omi }, p.name);
  }
  assert.ok(alle.length > 5000, `nur ${alle.length} Zeilen gefunden`);
  // (Claudias Satz zum vollen Streamabbruch hat für den Tag eine eigene Fassung, unten geprüft)
  const falsch = alle.filter(([pfad, l]) => pfad !== 'ABBRUCH.voll' && !/^\[[^\]]*\bspaet\b/.test(l) && ABENDS.test(ohneZitat(l)));
  assert.deepEqual(falsch, [], 'Zeilen vom Abend ohne [spaet]');
  // … und umgekehrt: Einen Regenbogen gibt es nur in der Sonne, und nachts sieht niemand eine schöne Aussicht. (Code-Audit 11
  // R71-A8, 23.12.2026: „Hoffentlich kommt ein Regenbogen“ und „Schöne Aussicht!“ schrieb der Chat auch um halb drei nachts)
  const AM_TAG = /\bRegenbogen\b|\b(schöne|diese|die) Aussicht\b|\bschönen Ausblick\b/i;
  const amTag = alle.filter(([, l]) => AM_TAG.test(l));
  assert.ok(amTag.length >= 5, `nur ${amTag.length} Zeilen vom Tag gefunden`);
  assert.deepEqual(amTag.filter(([, l]) => !/^\[[^\]]*\bhell\b/.test(l)), [], 'Zeilen vom Tag ohne [hell]');
  // … und dunkel ist es draußen nicht um acht, sondern wenn die Sonne weg ist. (Code-Audit 11 R80-A6, 30.12.2026: „Alles dunkel
  // draußen“, „Mond in Full HD“ und „Auf der Landstraße ist es so dunkel“ kamen im Juli zwei Stunden vor der Dämmerung)
  sammle(MEME_CHAT, 'MEME_CHAT');
  for (const [pfad, liste] of [['DURCHSAGEN', DURCHSAGEN], ...Object.entries(ORT_DURCHSAGEN)]) for (const d of liste) alle.push([pfad, `[${d.when ?? ''}] ${d.text}`]);
  const DUNKEL = /\b(so|ganz|alles|schon|nass und) dunkel\b|(^|\] )(Dunkel (und kalt|ist)|Nachtfahrt|Mond (in|am)|Licht an, Mini Adam|Hier ist ja Licht)\b|\bLaternen? (geht )?aus\b/i;
  const imDunkeln = alle.filter(([pfad, l]) => pfad !== 'ABBRUCH.voll' && DUNKEL.test(ohneZitat(l)));
  assert.ok(imDunkeln.length >= 11, `nur ${imDunkeln.length} Zeilen aus der Dunkelheit gefunden`);
  assert.deepEqual(imDunkeln.filter(([, l]) => !/^\[[^\]]*\bdunkel\b/.test(l)), [], 'Zeilen aus der Dunkelheit ohne [dunkel]');
  for (const [clock, gruss, voll] of [[600, 'Tschüss, Chat!', ABBRUCH.vollTag], [1320, 'Gute Nacht, Chat!', ABBRUCH.voll]]) {
    const { game, log } = makeStream({ seed: 7 });
    game.clock = clock;
    game.finishSammel({ id: 'abbruch', name: ABBRUCH.name }, 500);
    assert.ok(log.chat.some((c) => c.text === voll), `Streamabbruch um ${fmtClock(clock)}`);
    game.end('stream');
    assert.ok(log.say.some((s) => s.text === gruss), `Streamende um ${fmtClock(clock)}: ${log.say.at(-1)?.text}`);
  }
  console.log(`${alle.length} Zeilen passen zur Reiseuhr.`);
}
console.log('10-Uhr-Start, Sendezeit, Anzeige, Nacht, Mitternacht und alle 1440 Minuten geprüft.');

// Am Heiligabend in Kassel ist es um 17 Uhr dunkel, aber noch viel zu früh für den Abschied.
stelleBreite(51.3);
stelleTag(+new Date(2026, 11, 24, 12));
assert.ok(istNacht(17 * 60), 'Um 17 Uhr am 24. Dezember ist der Himmel in Hessen noch hell.');
g.clock = 17 * 60;
assert.ok(screen().dark && !g.fits('[spaet] x') && !g.fits('[hell] x') && !g.fits('[primetime] x'));
assert.equal(lichtAus(null, g.clock).key, 'nacht');
g.clock -= 30;
assert.ok(g.fits('[dunkelt] x'));
// (dunkel folgt der Sonne, spaet der Uhr: im Dezember um fünf nur das eine, im Juli um neun nur das andere, R80-A6)
g.clock += 30;
assert.ok(g.fits('[dunkel] x') && !g.fits('[spaet dunkel] x'));
stelleTag(+new Date(2027, 6, 10, 12));
for (const [min, spaet, dunkel] of [[19 * 60 + 59, false, false], [21 * 60, true, false], [22 * 60 + 30, true, true], [26 * 60, true, true]]) {
  g.clock = min;
  assert.deepEqual([g.fits('[spaet] x'), g.fits('[dunkel] x')], [spaet, dunkel], `10. Juli, ${fmtClock(min)}`);
}
stelleTag(+new Date(2026, 11, 24, 12));
g.clock = 16 * 60 + 30;
stelleBreite(-33.9);
assert.ok(!screen().dark && g.fits('[hell] x'));
assert.equal(lichtAus(null, g.clock).key, 'sonne');
assert.ok(!istSpaet(1199) && istSpaet(1200) && istSpaet(1500) && !istSpaet(1740));

// Vergleich mit den Zeiten aus #474, in Minuten. Oslo im Juni hat rechnerisch weniger als
// drei Stunden Nacht. Erst im Spiel wird beidseits der Sonnenmitternacht verlängert.
const tage = [[11, 24], [2, 20], [5, 21]].map(([m, d]) => +new Date(2026, m, d, 12));
// Abschiede richten sich auch bei einem dunklen Winternachmittag oder einem hellen Sommerabend
// nach der Reiseuhr. Sowohl Claudias Chatzeile als auch OMIs Abschied wirklich auslösen.
for (const [tag, stunde, gruss, voll] of [
  [tage[0], 17, 'Tschüss, Chat!', ABBRUCH.vollTag],
  [tage[2], 21, 'Gute Nacht, Chat!', ABBRUCH.voll],
]) {
  const { game, log } = makeStream({ seed: 7 });
  stelleTag(tag);
  stelleBreite(51.3);
  game.clock = stunde * 60;
  assert.notEqual(istSpaet(game.clock), istNacht(game.clock));
  game.finishSammel({ id: 'abbruch', name: ABBRUCH.name }, 500);
  assert.ok(log.chat.some((c) => c.text === voll), `Streamabbruch um ${stunde} Uhr`);
  game.end('stream');
  assert.ok(log.say.some((s) => s.text === gruss), `Streamende um ${stunde} Uhr. OMI sagt „${log.say.at(-1)?.text}“`);
}
for (const [breite, zeiten] of [
  [51.3, [[1016, 463], [1133, 346], [1345, 254]]],
  [59.9, [[974, 505], [1141, 338], [1468, 131]]],
  [25.8, [[1080, 399], [1124, 355], [1238, 361]]],
  [-33.9, [[1201, 278], [1131, 348], [1124, 475]]],
]) {
  stelleBreite(breite);
  for (const [i, [bis, ab]] of zeiten.entries()) {
    stelleTag(tage[i]);
    const { morgen, abend } = sonnenzeiten(tage[i], breite);
    assert.ok(Math.abs(morgen - ab) <= 15 && Math.abs(abend - bis) <= 15, `${breite}°, Tag ${i}  ${morgen}–${abend}`);
    const [frueh, spaet] = abend > 1440 ? [170, 1430] : [morgen, abend];
    assert.ok(istNacht(frueh - 0.1) && !istNacht(frueh + 0.1));
    assert.ok(!istNacht(spaet - 0.1) && istNacht(spaet + 0.1));
  }
}
// Auch bei Polartag, Polarnacht und über Mitternacht fährt das Licht sanft über alle Zwischenwerte.
for (const breite of [-33.9, 0, 51.3, 59.9, 78]) {
  stelleBreite(breite);
  for (let tag = 1; tag <= 365; tag++) {
    stelleTag(+new Date(2026, 0, tag, 12));
    let dunkel = 0;
    const a = tageslicht(0), b = {};
    for (let min = 1; min <= 1440; min++) {
      tageslicht(min, b);
      if (istNacht(min)) dunkel++;
      if (!(Math.abs(a.nacht - b.nacht) < 0.034 && Math.abs(a.gold - b.gold) < 0.034 && Math.abs(a.lampen - b.lampen) < 0.034)) {
        assert.fail(`Lichtsprung bei ${breite}°, Tag ${tag}, Minute ${min}`);
      }
      Object.assign(a, b);
    }
    assert.ok(dunkel >= 180 && dunkel <= 1080, `${dunkel} Minuten Nacht bei ${breite}°, Tag ${tag}`);
  }
}
stelleTag(null);
console.log('Sonnenzeiten und Übergänge an 365 Tagen für fünf Breiten geprüft.');

// Herr Schönnbruns Wertung (src/game/wertung.js) und die feste Eröffnung (src/game/eroeffnung.js): Die Maße in
// src/game/brunnenmasse.js passen zu den gebauten Brunnen (tools/brunnen-messen.mjs --pruefen), jede Stufe der Skala
// kommt vor, ein Regenbogen nur in der Sonne und nur, wo Wasser spritzt, Zustände deckeln die Wertung, das Finale
// erzwingt den VIP-Brunnen, und jeder Satz passt in seinen Platz der Folge.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { places } from '../src/map/graph.js';
import { kleidKey, passOf } from '../src/world/kit/brunnenpass.js';
import { ZielPart } from '../src/game/parts/ziel.js';
import { MASSE } from '../src/game/brunnenmasse.js';
import { STUFEN, ZUSTAND, WERTUNG_CHAT, wertungFor, lichtAus, spritzPunkte, stufeZu, symmetrie, meter } from '../src/game/wertung.js';
import { EROEFFNUNG, FRAGE, ANTWORT_CHAT } from '../src/game/eroeffnung.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { VOICES } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';
import { mulberry32 } from '../src/util.js';
import { abweichung, messfehler } from './lib/brunnenmasse-vergleich.mjs';
import { jedesKleid } from './lib/festkleider.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.error('FEHLER: ' + msg);
  }
};
const SLACK = 1.35;
const rate = VOICES.adam.rate;

// Eine alte Maßzeile muss beim Aufruf aus diesem Prüfstand genauso lesbar sein wie direkt.
{
  const a = '"Bacharach": [0.15]';
  const b = '"Bacharach": [0.14]';
  const text = abweichung('Titel\n' + a + '\nx', 'Titel\n' + b + '\ny');
  ok(text === `Zeile 2\nGespeichert  ${JSON.stringify(a)}\nGemessen     ${JSON.stringify(b)}`, 'Erste Abweichung fehlt im Messbericht');
  ok(messfehler({ stdout: Buffer.alloc(0), stderr: Buffer.from(text + '\n') }) === text, 'Leere Standardausgabe verschluckt den Messbericht');
  ok(messfehler({ stderr: Buffer.from(' '), stdout: Buffer.from(text) }) === text, 'Messbericht auf der Standardausgabe fehlt');
  ok(messfehler(new Error('Abbruch')) === 'Abbruch', 'Fehlermeldung ohne Ausgabe fehlt');
  ok(!abweichung(a, a) && abweichung(a, a + '\n').includes('(Dateiende)') && abweichung(a + '\n', a).includes('(Dateiende)'), 'Abweichung am Dateiende falsch erkannt');
}

// 1. die Maße stimmen mit den gebauten Brunnen überein
try {
  execFileSync(process.execPath, ['tools/brunnen-messen.mjs', '--pruefen'], { stdio: 'pipe' });
  ok(true, '');
} catch (e) {
  ok(false, 'Prüfung der Brunnenmaße fehlgeschlagen.\n' + messfehler(e).slice(0, 400));
}

// Wo Namen oder Kommentare eine Zahl nennen, müssen auch genau so viele Strahlen im Modell ankommen.
// In Bergen steht eine Mittelfontäne im Kranz aus zwanzig Düsen, in Malmö fällt das Wasser an jeder der fünf Fontänen in sieben Strahlen. Ein Ziehbrunnen kommt ganz ohne aus.
for (const [ort, n] of Object.entries({ Langen: 4, Céret: 9, Essen: 4, Warder: 1, Luxemburg: 3, Bergen: 21, Amsterdam: 42, Malmö: 35, Aschaffenburg: 0, Friedrichstadt: 0 })) {
  ok(MASSE[ort]?.[1] === n, `${ort}: die Vorlage hat ${n} Strahlen, gemessen wurden ${MASSE[ort]?.[1]}`);
}

// Kübel, Bänke und Tauben daneben machen einen Brunnen nicht schief (23.12.2026: Der Wallace-Brunnen in Paris mit seinen vier
// Figuren rundum galt als „ganz eigen“, weil ein Blumenkübel neben ihm steht). Diese sieben haben ein rundes oder
// spiegelgleiches Vorbild; mit Beiwerk gemessen hieß in keinem davon das Ergebnis so.
for (const ort of ['Paris', 'Heidelberg', 'Würzburg', 'Koblenz', 'Freiburg im Breisgau', 'Aachen', 'Lüneburg']) {
  const wort = symmetrie(...MASSE[ort].slice(8, 10)).text;
  ok(wort === 'rundum symmetrisch' || wort === 'spiegelgleich', `${ort}: Der Brunnen gilt als „${wort}“, gemessen wurde wohl das Beiwerk daneben mit`);
}

// 2. Sätze passen in die Folge: Eröffnung + zweiter Satz vor der Wertung (TV.gruss), Fazit vor dem Ruf am Schluss
const gruss = (TV.gruss - TV.line - 0.3) / SLACK;
for (const e of EROEFFNUNG) for (const f of FRAGE) ok(estimateSpeech(e, rate) + estimateSpeech(f, rate) <= gruss, `Eröffnung + Frage zu lang: „${e} ${f}“`);
ok(EROEFFNUNG.every((e) => /willkommen/i.test(e) && /BrunnenTV/.test(e)), 'jede Eröffnung heißt bei BrunnenTV willkommen');
ok(ANTWORT_CHAT.every((l) => /Schöner Brunnen|ein schöner/i.test(l)), 'Chat-Antwort ohne „Schöner Brunnen“');
const fazitRaum = (TV.call - TV.fazit - 0.3) / SLACK;
for (const s of STUFEN) for (const l of s.fazit) ok(estimateSpeech(l, rate) <= fazitRaum, `Fazit zu lang: „${l}“`);
for (const z of Object.values(ZUSTAND)) for (const l of z.fazit) ok(estimateSpeech(l, rate) <= fazitRaum, `Fazit (Zustand) zu lang: „${l}“`);
ok(TV.gruss <= TV.fazit && TV.karte < TV.fazit && TV.fazit < TV.call && TV.call < TV.nomi && TV.nomi < TV.end, 'Ablauf der Folge: Gruß, Karte, Fazit, Ruf, NOMI, Ende');
for (const [k, l] of Object.entries(WERTUNG_CHAT)) ok(l.length >= 2, `Chat zur Wertung „${k}“ hat zu wenige Zeilen`);

// 3. Skala: aufsteigend, jede Stufe kommt auf der Karte vor
ok(STUFEN.every((s, i) => i === 0 || s.bis > STUFEN[i - 1].bis) && STUFEN.at(-1).bis === 10, 'Stufen nicht aufsteigend bis 10');
ok(STUFEN[0].key === 'subtil' && STUFEN.find((s) => s.key === 'edel') && STUFEN.at(-1).key === 'vip', 'Skala reicht nicht von subtil über edel bis VIP');
for (let g = 1; g <= 10; g++) ok(stufeZu(g).bis >= g, `Gesamt ${g} ohne Stufe`);
ok(meter(44.5) === '44,5 m' && meter(2) === '2 m', 'Meterangabe mit Komma und festem Leerzeichen');
ok(spritzPunkte(0) === 1 && spritzPunkte(30) === 10 && spritzPunkte(1) < spritzPunkte(4), 'Spritzpunkte');

const SONNE = { level: 0, sky: 0 };
const REGEN = { level: 0.6, sky: 1 };
ok(lichtAus(SONNE).key === 'sonne' && lichtAus(REGEN).key === 'regen' && lichtAus({ level: 0, sky: 0.5 }).key === 'wolken', 'Licht aus dem Wetter');
// Genfs hoher Strahl liefert in klarer Sonne bei R = 0 immer einen Regenbogen. Abends und nachts
// muss ihn die Reiseuhr ausschließen, auch nach Mitternacht und bei der echten Übergabe der Folge.
const genf = places.findIndex((p) => p.key === 'Genf');
for (const [stunde, licht, bogen] of [
  [10, 'Schönes Licht!', true], [19, 'Warmes Licht', true], [19.75, 'Dämmerung', false],
  [22, 'Nacht', false], [25, 'Nacht', false], [29.25, 'Dämmerung', false], [31, 'Schönes Licht!', true],
]) {
  const clock = stunde * 60;
  const w = wertungFor(places[genf], { clock, weather: SONNE, R: () => 0 });
  ok(w.regenbogen === bogen, `Regenbogen um ${stunde} Uhr`);
  const folge = ZielPart.prototype.brunnenWertung.call({ clock, weather: SONNE, t: 0 }, { place: genf, n: 1 });
  ok(folge.zeilen.some((z) => z.name === 'Licht' && z.wert === licht), `BrunnenTV um ${stunde} Uhr ohne ${licht}`);
}
const zaehl = {};
let bogenSonne = 0;
for (const p of jedesKleid(places)) {
  const i = places.indexOf(p);
  const pass = passOf(p);
  const masse = MASSE[kleidKey(p.key, pass)];
  ok(masse, `${kleidKey(p.key, pass)}: ein Brunnen ohne Maße`);
  if (!masse) continue;
  const [top, n, breite, tiefe] = masse;
  const an = wertungFor(p, { R: mulberry32(i) });
  ok(an.spritz === top && an.strahlen === n, `${p.name}: falsches Wasserbild`);
  ok(an.zeilen.some((z) => z.wert === `${meter(breite)} × ${meter(tiefe)}`), `${p.name}: Maße der Anlage fehlen`);
  ok(an.zeilen.some((z) => z.name === 'Gold') === (!!pass.fig && pass.mat === 'gold'), `${p.name}: Gold falsch bewertet`);
  if (pass.form?.boegen) ok(n === pass.form.boegen + 1, `${p.name}: Bögen plus Mitteldüse`);
  if (pass.form?.faeden) ok(n === pass.form.faeden * 3 + (pass.fig ? 0 : 1), `${p.name}: obere und untere Wasserfäden`);
  for (const [zustand, z] of Object.entries(ZUSTAND)) {
    const w = wertungFor(p, { zustand, R: mulberry32(i) });
    ok(w.strahlen === (z.strahlen ? n : 0) && w.spritz === (z.strahlen ? top : 0), `${p.name}: Wasser bei Zustand ${zustand}`);
  }
  for (let k = 0; k < 4; k++) {
    const R = mulberry32(i * 31 + k);
    const w = wertungFor(p, { R, weather: SONNE });
    zaehl[w.stufe.key] = (zaehl[w.stufe.key] || 0) + 1;
    ok(w.gesamt >= 1 && w.gesamt <= 10 && w.gesamt <= w.stufe.bis, `${p.name}: Gesamt ${w.gesamt} passt nicht zur Stufe ${w.stufe.key}`);
    ok(w.zeilen.every((z) => z.wert && !/undefined|NaN/.test(z.wert)), `${p.name}: leere Zeile`);
    if (w.regenbogen) {
      bogenSonne++;
      ok(w.spritz >= 1.5, `${p.name}: Regenbogen ohne Sprühnebel`);
    }
    // 4. Regen und Wolken: kein Regenbogen
    const r = wertungFor(p, { R: mulberry32(i * 31 + k), weather: REGEN, nachRegen: true });
    ok(!r.regenbogen, `${p.name}: Regenbogen im Regen`);
    ok(r.zeilen.find((z) => z.name === 'Licht').wert === 'Regen', `${p.name}: Licht im Regen`);
  }
}
for (const s of STUFEN.slice(1)) ok(zaehl[s.key] > 0 || s.key === 'subtil', `Stufe ${s.key} kommt in der Sonne nie vor`);
ok((zaehl.vip || 0) < places.length * 4 * 0.12, `VIP-Brunnen zu häufig: ${zaehl.vip}`);
ok(bogenSonne > 0, 'in der Sonne nie ein Regenbogen');

// 5. Zustände deckeln die Wertung, ausgeschaltete Brunnen spritzen nicht und haben keinen Regenbogen
const hanau = places.find((p) => p.name === 'Hanau');
const trocken = wertungFor(hanau, { R: mulberry32(5), weather: SONNE, zustand: 'an', bogen: true });
ok(trocken.strahlen === 0 && trocken.spritz === 0 && !trocken.regenbogen, 'Hanau: Regenbogen oder Strahl am Ziehbrunnen');
const gelnhausen = places.find((p) => p.name === 'Gelnhausen');
const nass = wertungFor(gelnhausen, { R: mulberry32(5), weather: SONNE, zustand: 'an', bogen: true });
ok(nass.strahlen === 1 && nass.spritz > 0 && nass.regenbogen, 'Gelnhausen: kein Strahl oder Regenbogen in der Szenen-Probe');
for (const [k, z] of Object.entries(ZUSTAND)) {
  const w = wertungFor(gelnhausen, { R: mulberry32(5), weather: SONNE, zustand: k, bogen: true });
  ok(w.gesamt <= z.deckel && w.titel === z.titel && w.zustand === k, `Zustand ${k}: Wertung nicht gedeckelt`);
  if (!z.strahlen) ok(w.spritz === 0 && !w.regenbogen && w.zeilen[0].wert === 'kein Strahl', `Zustand ${k}: Brunnen spritzt trotzdem`);
}

// 6. das Finale erzwingt den wahrhaftigen VIP-Brunnen, auch im Regen
const nbg = places.find((p) => p.name === 'Nürnberg');
const vip = wertungFor(nbg, { R: mulberry32(1), weather: REGEN, force: 'vip' });
ok(vip.stufe.key === 'vip' && vip.gesamt === 10 && vip.titel === 'Ein wahrhaftiger VIP-Brunnen', 'force vip');

// 7. Die Sicht-Probe misst die Karte mit den Zeilen und Werten, die das Spiel wirklich zeigt (Code-Audit 11 R58-D4)
const sicht = readFileSync(new URL('./sicht-check.js', import.meta.url), 'utf8');
const gemessen = new Set();
for (const p of places) for (const zustand of ['an', 'aus']) for (const z of wertungFor(p, { R: mulberry32(1), weather: SONNE, zustand }).zeilen) gemessen.add(z.name === 'Symmetrie' ? z.wert : z.name);
for (const t of gemessen) ok(sicht.includes(`'${t}'`), `sicht-check.js misst die Wertung ohne „${t}“`);

// 8. „Dieser Regen ist auch ein schöner Brunnen“ kommt gut zwei Sekunden nach dem Fazit und zeigt auf den Regen, den man
// dann sieht: Hört er während der Folge auf, entfällt der Satz (Hinweis aus dem Chat-Thread, 22.12.2026)
for (const danach of [0.8, 0]) {
  const chat = [];
  const spaeter = [];
  const g = Object.assign(Object.create(ZielPart.prototype), { stats: {}, t: 100, clock: 720, weather: { level: 0.8, sky: 1 }, later: (dt, f) => spaeter.push(f), chat: (l) => chat.push(l) });
  g.brunnenFazit({ n: 3, place: hanau.i, rng: mulberry32(3), rubrik: 'interview', zustand: 'an' });
  g.weather.level = danach;
  for (const f of spaeter) f();
  const kam = chat.some((l) => WERTUNG_CHAT.regen.includes(l));
  ok(chat.length > 0 && kam === danach > 0, `Regen ${danach > 0 ? 'hält an' : 'hat aufgehört'}: „${chat.join(' / ')}“`);
}

console.log(`wertung: ${checks - fails}/${checks} Prüfungen ok · Stufen in der Sonne: ${STUFEN.map((s) => `${s.key} ${zaehl[s.key] || 0}`).join(', ')} · Regenbögen ${bogenSonne}`);
if (fails) process.exit(1);

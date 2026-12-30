// Rubriken von BrunnenTV (src/game/rubriken.js), zur Probe das Brunnen-Interview: Jede Frage passt vor den Ruf, jede
// Übersetzung ist so kurz wie OMIs längster Bordsatz, an jedem Ort der Karte, und kein Platzhalter bleibt stehen. Im
// simulierten Stream läuft jede Interview-Folge in der richtigen Reihenfolge – Frage, „Schöner Brunnen!“, der Brunnen
// plätschert, OMI übersetzt –, und der Ruf „Schöner Brunnen!“ kommt in jeder Folge, mit Rubrik wie ohne (der Besitzer,
// 27.11.2026: „sonst ist es kein BrunnenTV“).
import { RUF_FRUEH } from '../src/game/eroeffnung.js';
import { places } from '../src/map/graph.js';
import { folgeTexte, fuelle } from '../src/game/brunnentexte.js';
import { INTERVIEW, WUNSCHBRUNNEN, SPORT, WUENSCHE, WUNSCH, RUBRIKEN, ANTWORT_T, rubrikFor, wunschTexte } from '../src/game/rubriken.js';
import { RAIDER } from '../src/game/grosse.js';
import { WETTEN } from '../src/game/wetten.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { REGEN } from '../src/game/parts/spur-wetter.js';
import { VOICES, SCHOENER_BRUNNEN, SCHOENNBRUN, fillTemplate } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';
import { mulberry32 } from '../src/util.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { hupeFrei } from './lib/hupe.mjs';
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

// --- Texte an jedem Ort --------------------------------------------------------------------------------------------
const room = (TV.gruss - TV.line - 0.3) / 1.35;
const fits = (l) => estimateSpeech(l, VOICES.adam.rate) <= room;
let minFragen = Infinity;
for (const p of jedesKleid(places)) {
  const T = folgeTexte(p);
  const fragen = INTERVIEW.fragen.filter((f) => fits(fuelle(f.q, T, 1)));
  minFragen = Math.min(minFragen, fragen.length);
  ok(fragen.length >= 6, `${p.name}: nur ${fragen.length} Fragen passen vor den Ruf`);
  for (const f of INTERVIEW.fragen) {
    for (const a of f.a) {
      const t = fuelle(a, T, '9.999');
      ok(t.length <= 91, `${p.name}: Übersetzung zu lang (${t.length}): ${t}`);
      ok(!/[{}]/.test(t), `${p.name}: Platzhalter übrig: ${t}`);
      ok(t.startsWith('Übersetzung: „') && t.endsWith('“'), `Übersetzung nicht als Zitat: ${t}`);
    }
    ok(!/[{}]/.test(fuelle(f.q, T, 1)), `${p.name}: Platzhalter in der Frage: ${f.q}`);
  }
}
for (const f of INTERVIEW.fragen) ok(f.a.length >= 2 && f.q.endsWith('?'), `Frage ohne zwei Antworten oder Fragezeichen: ${f.q}`);
ok(new Set(INTERVIEW.fragen.map((f) => f.q)).size === INTERVIEW.fragen.length, 'eine Frage doppelt');
for (const k of ['blubb', 'chatFrage', 'chatAntwort', 'chatNach']) ok(INTERVIEW[k].length >= 3 && INTERVIEW[k].every((l) => l.length <= 48), `${k}: zu wenige oder zu lange Zeilen`);
ok(ANTWORT_T > TV.gruss && ANTWORT_T < TV.call - 2, `Antwort des Brunnens bei ${ANTWORT_T} s liegt nicht zwischen Frage und Ruf`);
// keine Rubrik ersetzt den Ruf: Er steht in keiner ihrer Zeilen
for (const r of RUBRIKEN) ok(!JSON.stringify(r).includes(SCHOENER_BRUNNEN.say), `${r.key}: Ruf in der Rubrik selbst`);
// Wunschbrunnen: Aufrufe vor dem Ruf, OMIs Sätze mit dem längsten Wunsch und einem langen Ort unter 91 Zeichen
{
  const W = WUNSCHBRUNNEN;
  for (const l of W.aufruf) ok(fits(l), `Aufruf zu lang für die Zeit vor dem Ruf: ${l}`);
  // (einen Raid wünscht man sich von dem, der als Nächster vorbeikommt: die Texte mit jedem, der raidet)
  const wuensche = Object.keys(WUENSCHE).flatMap((k) => (k === 'raid' ? RAIDER : [null]).map((gast) => ({ k: gast ? `${k} (${gast.name})` : k, ...wunschTexte(k, gast) })));
  const kurz = wuensche.map((w) => w.kurz).reduce((a, b) => (b.length > a.length ? b : a));
  const ort = 'x'.repeat(28);
  for (const l of [...W.omi, ...WUNSCH.omi]) {
    const t = l.replace('{wunsch}', kurz).replaceAll('{ort}', ort);
    ok(t.length <= 91 && !/[{}]/.test(t), `Wunschbrunnen: OMI zu lang oder mit Platzhalter (${t.length}): ${t}`);
  }
  for (const w of wuensche) ok(w.erfuellt.length >= 2 && w.wunsch.length <= 44 && w.kurz.length <= 30 && ![w.wunsch, w.kurz, ...w.erfuellt].some((l) => /[{}]/.test(l)), `Wunsch ${w.k}: Zeilen fehlen, zu lang oder mit Platzhalter`);
  for (const k of ['blubb', 'chatAufruf', 'chatNach']) ok(W[k].length >= 3 && W[k].every((l) => l.length <= 48), `Wunschbrunnen ${k}: zu wenige oder zu lange Zeilen`);
  ok(WUNSCH.nicht.every((l) => l.replace('{ort}', ort).length <= 80), 'Wunschbrunnen: Zeile „nicht erfüllt“ zu lang');
  ok(WUNSCH.chance > 0.3 && WUNSCH.chance < 0.9, 'Wunschbrunnen: erfüllt sich immer oder nie');
}
// BrunnenTV Sport (Magdeburg 2018): Fragen vor dem Ruf, die echte Antwort, OMI kurz, an jedem Ort
{
  ok(SPORT.fragen.filter(fits).length >= 3, `BrunnenTV Sport: nur ${SPORT.fragen.filter(fits).length} Fragen passen vor den Ruf`);
  ok(SPORT.antwort.includes('Training, Training, Training.'), 'BrunnenTV Sport: Adams Antwort fehlt');
  ok(estimateSpeech(SPORT.antwort[0], VOICES.adam.rate) * 1.2 <= TV.nomi - ANTWORT_T, 'BrunnenTV Sport: Antwort reicht bis in OMIs Satz');
  ok(VOICES[SPORT.stimme] && !['adam', 'brunnen', 'schoennbrun', 'board'].includes(SPORT.stimme), `BrunnenTV Sport: Reporter mit Stimme ${SPORT.stimme}`);
  for (const p of places) {
    const T = folgeTexte(p);
    for (const l of SPORT.omi) {
      const t = fuelle(l, T, '9.999');
      ok(t.length <= 91 && !/[{}]/.test(t), `${p.name}: BrunnenTV Sport, OMI zu lang oder Platzhalter (${t.length}): ${t}`);
    }
  }
  for (const k of ['chat', 'chatNach']) ok(SPORT[k].length >= 3 && SPORT[k].every((l) => l.length <= 48), `BrunnenTV Sport ${k}: zu wenige oder zu lange Zeilen`);
}
console.log(`  Texte: ${INTERVIEW.fragen.length} Fragen (an jedem Ort mindestens ${minFragen} passend), Übersetzungen ≤ 91 Zeichen`);

// --- Wann eine Folge ein Interview ist -----------------------------------------------------------------------------
{
  const R = mulberry32(7);
  ok(rubrikFor(1, R) === null, 'erste Folge mit Rubrik');
  ok(rubrikFor(5, () => 0, { abroad: true }) === null, 'Rubrik im Ausland');
  ok(rubrikFor(5, () => 0, { last: INTERVIEW }) === null, 'zweimal hintereinander Interview');
  ok(rubrikFor(5, () => 0) === INTERVIEW && rubrikFor(5, () => INTERVIEW.chance + 0.01) === WUNSCHBRUNNEN && rubrikFor(5, () => 0.99) === null, 'Rubrik nicht nach dem Zufall der Folge');
  ok(rubrikFor(1, R, { force: 'interview' }) === INTERVIEW && rubrikFor(1, R, { force: 'wunsch' }) === WUNSCHBRUNNEN && rubrikFor(1, R, { force: 'sport' }) === SPORT, 'erzwungene Rubrik fehlt');
  ok(rubrikFor(5, () => INTERVIEW.chance + WUNSCHBRUNNEN.chance + 0.01) === SPORT, 'BrunnenTV Sport nicht nach dem Zufall der Folge');
  const n = { interview: 0, wunsch: 0, sport: 0 };
  let last = null;
  let twice = 0;
  for (let i = 0; i < 4000; i++) {
    const r = rubrikFor(2 + i, R, { last });
    if (r && r === last) twice++;
    if (r) n[r.key]++;
    last = r;
  }
  ok(twice === 0, 'Rubrik zweimal hintereinander');
  ok(n.interview > 500 && n.interview < 1000 && n.wunsch > 350 && n.wunsch < 800 && n.sport > 220 && n.sport < 560, `Anteil der Rubriken: ${JSON.stringify(n)} von 4000`);
  console.log(`  Anteil: Interview ${((n.interview / 40)).toFixed(0)} %, Wunschbrunnen ${((n.wunsch / 40)).toFixed(0)} %, BrunnenTV Sport ${((n.sport / 40)).toFixed(0)} % der Folgen (ab Folge 2, nie zweimal dieselbe hintereinander)`);
}

// --- Im simulierten Stream -----------------------------------------------------------------------------------------
// (force: n Folgen mit dieser Rubrik. An einem Brunnen, der aus, leer oder gefroren ist, und im Staffelfinale entfällt sie
// auch erzwungen; mit Verschiebung 11 waren es so nur drei Folgen BrunnenTV Sport. Rüttel-Probe, 22.12.2026)
function episodes(sim, n, force = null, secs = 4800) {
  const out = [];
  let tv = null;
  for (let t = 0; t < secs && out.filter((e) => !force || e.rubrik?.key === force).length < n; t += 0.5) {
    sim.step(0.5);
    if (sim.game.tv && !tv) tv = { t0: sim.game.tv.t0, t1: Infinity, rubrik: sim.game.tv.rubrik, frage: null, finale: !!sim.game.tv.finale };
    if (sim.game.tv && tv) {
      tv.frage = sim.game.tv.frage || tv.frage;
      tv.reporter = sim.game.tv.reporter || tv.reporter;
    }
    if (!sim.game.tv && tv) {
      tv.t1 = sim.game.t;
      out.push(tv);
      tv = null;
    }
  }
  return out;
}
{
  let inter = 0;
  let sport = 0;
  for (const [seed, force] of [[3, 'interview'], [8, 'interview'], [4, null], [11, null], [6, 'sport'], [12, 'sport']]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const { game, log } = sim;
    game.forceRubrik = force;
    // (was ohne Megafon gesprochen wird, das Knacken des Megafons und woraus der Chat jubelt, steht nicht im Protokoll)
    const ohne = [];
    const knackt = [];
    const jubel = [];
    const mit = (ziel, name, liste, was) => {
      const f = ziel[name].bind(ziel);
      ziel[name] = (...a) => (liste.push({ t: game.t, ...was(...a) }), f(...a));
    };
    mit(game.ui, 'adam', ohne, (text, dur, name) => ({ text, name }));
    mit(game.audio, 'megafon', knackt, () => ({}));
    mit(game, 'burst', jubel, (pool) => ({ pool }));
    const eps = episodes(sim, force ? 2 : 4, force);
    ok(eps.length >= 2, `Seed ${seed}: nur ${eps.length} Folgen`);
    for (const e of eps) {
      // (das Staffelfinale am Schönen Brunnen hat seine eigene Folge: Herr Schönnbrun erzählt und fragt „Ist das ein
      // schöner Brunnen?“, die Zeit der Folge steht dabei still – finale.js, geprüft in brunnen-, journey- und
      // spezialfolgen-test. Seit dem Ziel-Takt vom 19.12.2026 erreicht Keim 11 Nürnberg in dieser Probe.)
      if (e.finale) continue;
      const inside = (t) => t >= e.t0 && t <= e.t1 + 0.01;
      const at = (x) => x.t - e.t0;
      const says = log.say.filter((x) => inside(x.t));
      const call = says.filter((x) => x.text === SCHOENER_BRUNNEN.say);
      ok(call.length === 1 && Math.abs(at(call[0]) - TV.call) < 0.6, `Seed ${seed}, Folge um ${e.t0.toFixed(0)} s: Ruf „Schöner Brunnen!“ ${call.length}×`);
      // der Ruf kommt am Schluss (Besitzer, 08.12.2026): Vorher sagt niemand in der Folge „Schöner Brunnen“
      const frueh = call.length ? log.say.filter((x) => inside(x.t) && x.t < call[0].t && RUF_FRUEH.test(x.text)) : [];
      ok(!frueh.length, `Seed ${seed}: „Schöner Brunnen“ vor dem Ruf: ${frueh.map((x) => x.text).join(' | ')}`);
      const tvRow = log.tv.find((x) => x.n && Math.abs(x.t - e.t0 - TV.card) < 0.6);
      // (ohne Rubrik steht dort nichts oder eine Spezialfolge, Fanclub-Folge, Sprachversion: spezialfolgen-test)
      ok(tvRow && (e.rubrik ? tvRow.rubrik === `${e.rubrik.icon} ${e.rubrik.name}` : !RUBRIKEN.some((r) => tvRow.rubrik.includes(r.name))), `Seed ${seed}: Bauchbinde ohne Rubrik ${JSON.stringify(tvRow)}`);
      // Bei BrunnenTV Sport läuft er um den Brunnen, das Megafon bleibt im Wagen (scenes/brunnenlauf.js; Code-Audit 11
      // R79-A3): Der Untertitel nennt nur, wer spricht, nichts knackt, und der Chat ruft nicht „Fenster runter, Megafon raus“
      const mega = log.speak.filter((x) => inside(x.t) && x.who === 'megafon').length;
      const klick = knackt.filter((x) => inside(x.t)).length;
      const namen = ohne.filter((x) => inside(x.t)).map((x) => x.name);
      // (gleich beim Halt feiert der Chat noch die Ankunft)
      const ruftMegafon = jubel.some((x) => inside(x.t) && at(x) > 1 && Array.isArray(x.pool) && x.pool.some((l) => l.includes('📢')));
      if (e.rubrik === SPORT) ok(!mega && !klick && !ruftMegafon && String(namen) === String([SCHOENNBRUN.name, SPORT.reporter, SCHOENNBRUN.name, SCHOENNBRUN.name]), `Seed ${seed}: BrunnenTV Sport mit Megafon (${mega} Sätze, ${klick}× Knacken, Chat ${ruftMegafon}) oder falschen Namen: ${namen}`);
      else ok(mega >= 2 && klick >= 2 && ruftMegafon, `Seed ${seed}: Folge ohne Megafon (${mega} Sätze, ${klick}× Knacken, Chat ${ruftMegafon})`);
      if (e.rubrik === WUNSCHBRUNNEN) continue;
      if (e.rubrik === SPORT) {
        // der Reporter fragt (mit seiner Stimme), Herr Schönnbrun antwortet, dann kommt der Ruf (am Schluss), dann OMI
        sport++;
        ok(e.reporter, `Seed ${seed}: BrunnenTV Sport ohne Reporter`);
        const q = says.find((x) => SPORT.fragen.includes(x.text));
        ok(q && q.voice === SPORT.stimme && at(q) < TV.call, `Seed ${seed}: Reporterfrage fehlt, falsche Stimme oder nach dem Ruf ${JSON.stringify(q)}`);
        const a = says.find((x) => SPORT.antwort.includes(x.text));
        ok(a && a.voice === 'adam' && at(a) > TV.gruss && call.length && a.t < call[0].t, `Seed ${seed}: Antwort „Training, Training, Training“ fehlt oder nicht zwischen Frage und Ruf`);
        const omi = says.filter((x) => x.voice === 'board' && inside(x.t) && at(x) >= TV.nomi - 0.1);
        ok(omi.length === 1 && /BrunnenTV Sport|Sportmarathon/.test(omi[0].text), `Seed ${seed}: OMI ohne Sport-Satz ${JSON.stringify(omi.map((x) => x.text))}`);
        continue;
      }
      if (e.rubrik !== INTERVIEW) {
        ok(!log.speak.some((x) => inside(x.t) && x.who === 'quelle'), `Seed ${seed}: Brunnen antwortet ohne Interview`);
        continue;
      }
      inter++;
      ok(!!e.frage, `Seed ${seed}: Interview ohne Frage`);
      const q = says.find((x) => e.frage && x.text.startsWith(e.frage.q.split('{')[0]));
      ok(q && at(q) < TV.gruss && at(q) >= TV.line - 0.1, `Seed ${seed}: Frage nicht am Anfang (${q ? at(q).toFixed(2) : 'fehlt'})`);
      const blubb = log.speak.filter((x) => inside(x.t) && x.who === 'quelle');
      ok(blubb.length === 1 && Math.abs(at(blubb[0]) - ANTWORT_T) < 0.6 && INTERVIEW.blubb.includes(blubb[0].text), `Seed ${seed}: Antwort des Brunnens ${blubb.length}×`);
      const omi = says.filter((x) => x.text.startsWith('Übersetzung:'));
      ok(omi.length === 1 && at(omi[0]) >= TV.nomi - 0.1, `Seed ${seed}: OMI übersetzt ${omi.length}× (${omi.map(at).join(', ')})`);
      ok(q && call.length && blubb.length && omi.length && q.t < blubb[0].t && blubb[0].t < call[0].t && call[0].t < omi[0].t, `Seed ${seed}: Reihenfolge Frage, Plätschern, Ruf, Übersetzung`);
    }
  }
  ok(inter >= 4, `nur ${inter} Interview-Folgen im Stream`);
  ok(sport >= 4, `nur ${sport} Folgen BrunnenTV Sport im Stream`);
  console.log(`  Stream: ${inter} Interview-Folgen in der Reihenfolge Frage, „Schöner Brunnen!“, Plätschern, Übersetzung`);
}

// --- Wunschbrunnen im simulierten Stream: Ablauf der Folge, und der Wunsch erfüllt sich wirklich (oder nicht) ------
{
  const res = { regen: 0, raid: 0, geld: 0, nicht: 0 };
  let folgen = 0;
  for (const seed of [3, 5, 9, 12, 21, 30]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const { game, log } = sim;
    game.forceRubrik = 'wunsch';
    // (kommt das Gewünschte von selbst, erfüllt sich der Wunsch sofort, was auch immer das Los sagt: Abschnitt darunter)
    const selbst = [];
    const { wunschDa } = game;
    game.wunschDa = (w) => wunschDa.call(game, w) && selbst.push(game.t) > 0;
    // (das Ende auf das Bild genau, nicht auf den halben Schritt der Probe: Regnet es da schon, erfüllt sich der Wunsch im
    // selben Bild. Von Codex im gemeinsamen Lauf #468 gefunden, Keim 21, Kehrig)
    let ende = 0;
    const { endBrunnenTV } = game;
    game.endBrunnenTV = () => {
      ende = game.t;
      endBrunnenTV.call(game);
    };
    const eps = [];
    let tv = null;
    const rain = [];
    for (let t = 0; t < 2400 && eps.length < 4; t += 0.5) {
      sim.step(0.5);
      if (game.weather.active) rain.push(game.t);
      if (game.tv && !tv) tv = { t0: game.tv.t0, t1: Infinity, rubrik: game.tv.rubrik, ort: game.tv.name };
      if (game.tv && tv && game.tv.wunsch) tv.wunsch = game.tv.wunsch;
      if (!game.tv && tv) {
        tv.t1 = ende;
        eps.push(tv);
        tv = null;
      }
    }
    // noch etwas weiterfahren, damit sich der letzte Wunsch zeigt
    for (let t = 0; t < 200; t += 0.5) {
      sim.step(0.5);
      if (game.weather.active) rain.push(game.t);
    }
    for (const e of eps) {
      // (das Staffelfinale am Schönen Brunnen hat seine eigene Folge: Herr Schönnbrun erzählt und fragt „Ist das ein
      // schöner Brunnen?“, die Zeit der Folge steht dabei still – finale.js, geprüft in brunnen-, journey- und
      // spezialfolgen-test. Seit dem Ziel-Takt vom 19.12.2026 erreicht Keim 11 Nürnberg in dieser Probe.)
      if (e.finale) continue;
      const inside = (t) => t >= e.t0 && t <= e.t1 + 0.01;
      const at = (x) => x.t - e.t0;
      const says = log.say.filter((x) => inside(x.t));
      const call = says.filter((x) => x.text === SCHOENER_BRUNNEN.say);
      ok(call.length === 1, `Wunschbrunnen, Seed ${seed}: Ruf „Schöner Brunnen!“ ${call.length}×`);
      if (e.rubrik !== WUNSCHBRUNNEN) continue;
      folgen++;
      ok(!!e.wunsch && WUENSCHE[e.wunsch.kind], `Seed ${seed}: Wunschbrunnen ohne Wunsch`);
      if (!e.wunsch) continue;
      const aufruf = says.find((x) => WUNSCHBRUNNEN.aufruf.includes(x.text));
      ok(aufruf && at(aufruf) < TV.call, `Seed ${seed}: Aufruf nicht vor dem Ruf`);
      const wish = log.chat.find((m) => inside(m.t) && m.name === e.wunsch.name && m.text === '🪙 Ich wünsche mir ' + wunschTexte(e.wunsch.kind, e.wunsch.gast).wunsch);
      ok(wish && at(wish) < TV.call, `Seed ${seed}: Wunsch nicht im Chat vor dem Ruf`);
      const muenze = log.speak.filter((x) => inside(x.t) && x.who === 'quelle');
      ok(muenze.length === 1 && muenze[0].label === 'Der Brunnen nimmt die Münze' && Math.abs(at(muenze[0]) - ANTWORT_T) < 0.6, `Seed ${seed}: Münze ${muenze.length}×`);
      const omi = says.filter((x) => at(x) >= TV.nomi - 0.1 && WUNSCHBRUNNEN.omi.some((l) => x.text.startsWith(l.split('{')[0].slice(0, 12))));
      ok(omi.length === 1, `Seed ${seed}: OMI erklärt den Wunschbrunnen ${omi.length}×`);
      // die nächste Runde: erfüllt (Hinweis am Rand und die Sache selbst) oder nicht (der Wünschende sagt es im Chat)
      const end = e.t1 + WUNSCH.delay[1] + 60;
      const done = log.toast.find((x) => x.key === 'wunsch' && x.t >= e.t1 && x.t < end);
      const nicht = log.chat.find((m) => m.t >= e.t1 && m.t < end && m.name === e.wunsch.name && WUNSCH.nicht.some((l) => m.text === fillTemplate(l, { ort: e.ort })));
      ok(!!done !== !!nicht, `Seed ${seed}: Wunsch weder erfüllt noch abgesagt (oder beides)`);
      // (ein ausgeloster Regen bleibt aus, wenn die Stunde ihre Schauer schon hatte: regenFrei, gebaut in taktgeber)
      const schauer = nicht ? rain.filter((t, i) => (!i || t - rain[i - 1] > 1) && t <= nicht.t && nicht.t - t < 3600).length : 0;
      const voll = e.wunsch.kind === 'regen' && schauer >= REGEN.stunde;
      const da = !!done && selbst.includes(done.t);
      ok(!!done === e.wunsch.ok || da || (voll && !done), `Seed ${seed}: Wunsch erfüllt ${!!done}, ausgelost ${e.wunsch.ok}`);
      if (nicht) res.nicht++;
      if (!done) continue;
      ok(da || done.t - e.t1 >= WUNSCH.delay[0] - 0.5, `Seed ${seed}: Wunsch zu früh erfüllt (${(done.t - e.t1).toFixed(0)} s)`);
      const kind = Object.keys(WUENSCHE).find((k) => done.text.endsWith(wunschTexte(k, e.wunsch.gast).kurz));
      res[kind]++;
      // (was von selbst kam, kam schon davor: Der Hinweis zum Wunsch folgt ihm)
      const ab = da ? e.t0 : done.t;
      if (kind === 'regen') ok(rain.some((t) => t > ab && t < done.t + 20), `Seed ${seed}: Regen gewünscht, aber kein Schauer`);
      if (kind === 'raid') ok(log.toast.some((x) => x.key === 'raid' && x.t >= ab && x.t < done.t + 10 && x.text.includes(`Raid von ${e.wunsch.gast.name}:`)), `Seed ${seed}: Raid von ${e.wunsch.gast.name} gewünscht, aber keiner kam`);
      if (kind === 'geld') ok(log.chat.some((m) => m.bot === 'james' && m.t >= done.t - 0.1 && m.t < done.t + 2 && /Wunschbrunnen/.test(m.text)), `Seed ${seed}: Geldregen ohne Spende`);
    }
  }
  ok(folgen >= 10, `nur ${folgen} Folgen Wunschbrunnen`);
  ok(res.nicht >= 1 && res.regen + res.raid + res.geld >= 4, `Wünsche: ${JSON.stringify(res)}`);
  console.log(`  Wunschbrunnen: ${folgen} Folgen, erfüllt ${res.regen}× Regen, ${res.raid}× Raid, ${res.geld}× Geldregen, ${res.nicht}× nicht`);
}

// --- Kommt das Gewünschte von selbst, hat sich der Wunsch erfüllt ------------------------------------------------
// (Code-Audit 11 R78-A10, 24.12.2026: Eine gute Minute nach „Ich wünsche mir einen Raid von Scarbex!“ raidete Scarbex, und
// derselbe Zuschauer schrieb eine halbe Minute später: „Meine Münze in Wiesbaden war wohl zu klein 😢“. Gebaut, nicht
// gesucht: ein Wunsch, der erst in zwei Minuten fällig wäre, mit jedem Los, und nach zehn Sekunden kommt die Sache selbst)
{
  for (const kind of ['raid', 'regen']) {
    for (const los of [true, false]) {
      for (const stumm of [false, true]) {
        const lage = `${kind}, Los ${los}${stumm ? ', im Funkloch' : ''}`;
        const sim = makeStream({ driver: DRIVERS.zuegig, seed: 3, endless: true });
        const { game: g, log } = sim;
        const W = g.weather;
        // (kein Raid und kein Schauer außer dem einen)
        let bestellt = false;
        const still = () => {
          if (!bestellt || g.raidT >= bestellt) g.crewT.raid = Math.max(g.crewT.raid, 400);
          if (!bestellt || W.starts.at(-1) >= bestellt) W.cool = Math.max(W.cool, 400);
        };
        const frei = () => !(g.tv || g.charging || g.automat || g.funkloch > 0 || g.gags.famila.laeuft || W.active || W.front > 0) && g.folgeIn() > 60;
        for (let t = 0; t < 900 && !(t > 60 && frei()); t += 0.5) {
          still();
          sim.step(0.5);
        }
        ok(frei(), `Wunsch von selbst (${lage}): kein ruhiger Augenblick`);
        const gast = kind === 'raid' ? g.grosse.raider : null;
        const D = wunschTexte(kind, gast);
        const t0 = g.t;
        g.wunschOffen = { kind, name: 'Testerin', gast, ok: los, ort: 'Fulda', rng: mulberry32(5), at: t0 + 120 };
        for (let t = 0; t < 10; t += 0.5) {
          still();
          sim.step(0.5);
        }
        ok(!log.toast.some((x) => x.key === 'wunsch' && x.t >= t0) && !!g.wunschOffen, `Wunsch von selbst (${lage}): schon beantwortet, bevor etwas kam`);
        const da = (bestellt = g.t);
        // im Funkloch raidet niemand, und ein Schauer kann ganz darin vergehen
        if (kind === 'raid') {
          if (stumm) g.funkloch = 8;
          g.crewT.raid = 0;
        } else {
          // (das Funkloch beginnt vor dem ersten Tropfen: Mit ihm erfüllt sich der Wunsch)
          if (stumm) g.funkloch = 12;
          Object.assign(W, { front: 0.5, next: 0.8 });
          sim.step(1);
          if (stumm) W.dur = 4;
        }
        for (let t = 0; t < 170; t += 0.5) {
          still();
          sim.step(0.5);
        }
        const toast = log.toast.filter((x) => x.key === 'wunsch' && x.t >= t0);
        const chat = log.chat.filter((m) => m.t >= t0);
        ok(toast.length === 1 && toast[0].text.endsWith(D.kurz) && toast[0].t - da < (stumm ? 20 : 1), `Wunsch von selbst (${lage}): am Rand ${JSON.stringify(toast.map((x) => [x.text, +(x.t - da).toFixed(1)]))}`);
        ok(!chat.some((m) => m.name === 'Testerin' && WUNSCH.nicht.some((l) => m.text === fillTemplate(l, { ort: 'Fulda' }))), `Wunsch von selbst (${lage}): „nicht erfüllt“, obwohl es kam`);
        ok(!chat.some((m) => m.bot === 'james' && /Wunschbrunnen/.test(m.text)), `Wunsch von selbst (${lage}): dazu noch Geld`);
        ok(kind === 'raid' ? g.raidT > da && log.toast.filter((x) => x.key === 'raid' && x.t >= t0 && x.text.includes(gast.name)).length === 1 : W.starts.filter((t) => t > da).length === 1, `Wunsch von selbst (${lage}): die Sache selbst kam nicht genau einmal`);
        ok(log.say.filter((x) => x.t >= t0 && WUNSCH.omi.some((l) => x.text === fillTemplate(l, { ort: 'Fulda', wunsch: D.kurz }))).length === 1, `Wunsch von selbst (${lage}): OMI sagt es nicht genau einmal`);
        // („Es regnet!“ sagt nur jemand, solange es regnet)
        const jubel = chat.filter((m) => D.erfuellt.includes(m.text)).length;
        ok(jubel === (kind === 'regen' && stumm ? 0 : 1), `Wunsch von selbst (${lage}): ${jubel}× Jubel im Chat`);
      }
    }
  }
  console.log('  Wunschbrunnen: Raid und Regen, die von selbst kommen, erfüllen den Wunsch, mit jedem Los und auch im Funkloch');
}

// --- Der Brunnen steht „auf Sylt“ und „in der SkylineTV-LIVE-Stadt“ ------------------------------------------------
// (Rüttel-Probe, 23.12.2026: Hier setzte das Spiel den Ort von Hand ein, „Der Wunschbrunnen in Sylt hat wohl geschlafen“.
// Gebaut, nicht gesucht: ein Wunsch aus jedem dieser Orte, erfüllt und nicht erfüllt, jede Zeile einmal)
{
  const sim = makeStream({ driver: DRIVERS.zuegig, seed: 3, endless: true });
  const g = sim.game;
  const ruhig = () => !(g.tv || g.charging || g.automat || g.funkloch > 0 || g.gags.famila.laeuft);
  sim.step(30);
  for (let t = 0; t < 300 && !ruhig(); t += 0.5) sim.step(0.5);
  ok(ruhig(), 'Wunsch mit Ort: in 300 s kein ruhiger Augenblick');
  const { chat, say, later } = g;
  const saetze = (erfuellt, ort, wurf) => {
    const da = [];
    Object.assign(g, { chat: (text) => da.push(text), say: (text) => da.push(text), later: (_, f) => f() });
    g.wunschOffen = { kind: 'geld', name: 'Testerin', ok: erfuellt, ort, rng: () => wurf, at: g.t };
    g.wunschTick();
    Object.assign(g, { chat, say, later });
    return da;
  };
  for (const [ort, wo] of [['Sylt', 'auf Sylt'], ['SkylineTV-LIVE-Stadt', 'in der SkylineTV-LIVE-Stadt'], ['Fulda', 'in Fulda']]) {
    for (const [erfuellt, zeilen] of [[true, WUNSCH.omi], [false, WUNSCH.nicht]]) {
      zeilen.forEach((l, i) => {
        const soll = l.replace('in {ort}', wo).replace('{ort}', ort).replace('{wunsch}', wunschTexte('geld', null).kurz);
        const da = saetze(erfuellt, ort, (i + 0.5) / zeilen.length);
        ok(da.includes(soll), `Wunschbrunnen: „${soll}“ fehlt, gesagt: ${da.join(' | ')}`);
      });
    }
  }
  console.log('  Wunschbrunnen auf Sylt, in der SkylineTV-LIVE-Stadt und in Fulda: jede Zeile mit dem richtigen Vorwort');
}

// --- Rubrik in einer Sprachversion: keine, auch keine halbe ------------------------------------------------------
{
  // (gebaut, nicht gesucht: Wunschbrunnen erzwungen, die Folge direkt in Flensburg, Amsterdam und Chicago – Danske,
  // Niederlande, FountainTV. Ihr Gruß ersetzt den Aufruf zur Münze, also hat die Folge keine Rubrik. Bis 08.12.2026
  // blieb sie halb: Bauchbinde Wunschbrunnen, aber kein Aufruf und kein Wunsch; rubriken fand es erst, als eine fremde
  // Änderung den Zufall verschob)
  for (const key of ['Flensburg', 'Amsterdam', 'Chicago']) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: true });
    const { game, log } = sim;
    game.forceRubrik = 'wunsch';
    sim.step(5);
    const place = places.findIndex((p) => p.key === key);
    const t0 = game.t;
    game.startBrunnenTV({ place, name: places[place].name, goal: places[place].name }, null, { way: true });
    const tv = game.tv;
    for (let t = 0; t < 30 && game.tv; t += 0.5) sim.step(0.5);
    const aufruf = log.say.some((x) => x.t >= t0 && WUNSCHBRUNNEN.aufruf.includes(x.text));
    const wunsch = log.chat.some((m) => m.t >= t0 && m.text.startsWith('🪙 Ich wünsche mir'));
    ok(tv && tv.sprache && !tv.rubrik && !tv.wunsch && !aufruf && !wunsch, `${key}: Sprachversion ${tv && tv.sprache ? tv.sprache.key : '–'} mit Rubrik ${tv && tv.rubrik ? tv.rubrik.key : '–'}, Aufruf ${aufruf}, Wunsch ${wunsch}`);
    ok(log.say.filter((x) => x.t >= t0 && x.text === SCHOENER_BRUNNEN.say).length === 1, `${key}: Ruf „Schöner Brunnen!“ fehlt`);
  }
  console.log('  Sprachversionen (Flensburg, Amsterdam, Chicago): keine Rubrik, auch keine halbe');
}

// --- Der Halt am Ziel gibt nach, sobald die Welt ihn aufgibt – was nebenher auch läuft -----------------------------
// (Audit 8, Befund S4, 16.12.2026: Solange ein Wunsch aus dem Wunschbrunnen offen war, lief tickHalt nicht – game.js
// „if (wunschOffen) wunschTick(); else if (navi.stopping) tickHalt();“. Rollte der Wagen in dieser Zeit am Brunnen des
// Ziels vorbei, blieben Halt und Auktion bis zu zwei Minuten stehen: keine Gebote, kein Laden hier. Geprüft wird der
// Halt neben allem, was Game.update in derselben Runde abarbeitet und das lange offen bleibt)
{
  const wunsch = (g) => (g.wunschOffen = { kind: 'geld', name: 'Testerin', ok: true, ort: 'Fulda', rng: mulberry32(1), at: g.t + WUNSCH.delay[1] });
  const lagen = {
    nichts: () => {},
    'offener Wunsch': wunsch,
    'offener Wunsch im Funkloch': (g) => {
      wunsch(g);
      g.funkloch = 20;
    },
    'laufende Wette': (g) => {
      g.wetten.offer = { kind: 'haarscharf', w: WETTEN.haarscharf.make(g, () => 0), name: 'Testerin', text: 'haarscharf', until: g.t + 12 };
      hupeFrei(g);
      g.wetten.horn();
    },
    'Regenschauer': (g) => Object.assign(g.weather, { level: 0.8, target: 0.8, active: true, dur: 120 }),
  };
  const zeiten = [];
  for (const [lage, setze] of Object.entries(lagen)) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed: 3, endless: true });
    const g = sim.game;
    for (let t = 0; t < 900 && !(g.auction.phase === 'fest' && g.navi.target); t += 0.5) sim.step(0.5);
    ok(g.auction.phase === 'fest' && !!g.navi.target, `Halt neben „${lage}“: kein Ziel mit Zuschlag in 900 s`);
    if (!g.navi.target) continue;
    // der Wagen kommt am Zielpunkt an (die Welt meldet 'arrive', der Halt beginnt) …
    g.onTrip({ type: 'arrive', place: g.navi.target.place, sec: sim.trip.section });
    setze(g);
    ok(!!g.halt && !!g.navi.stopping && (lage !== 'laufende Wette' || !!g.wetten.bet), `Halt neben „${lage}“: Ankunft ohne Halt oder ohne die Lage`);
    // … und rollt am Brunnen vorbei: Die Welt gibt den Halt auf
    g.world.stopping = () => false;
    const t0 = g.t;
    for (let i = 0; i < 150 * 30 && g.halt; i++) sim.step(sim.DT);
    const nach = g.t - t0;
    ok(!g.halt && nach < 0.1 && g.auction.phase === 'offen', `Halt neben „${lage}“: aufgegeben nach ${g.halt ? 'mehr als 150' : nach.toFixed(2)} s, Auktion „${g.auction.phase}“`);
    zeiten.push(`${lage} ${nach.toFixed(2)} s`);
  }
  console.log(`  Halt am Ziel aufgegeben, sobald die Welt ihn aufgibt: ${zeiten.join(', ')}`);
}

console.log(fails ? `rubriken-test: ${fails} Fehler (${checks} Prüfungen)` : `rubriken-test: alles gut (${checks} Prüfungen)`);
if (fails) process.exit(1);

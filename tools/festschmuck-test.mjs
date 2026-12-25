// Festschmuck an den Brunnen nur in seiner Zeit. Der Besitzer am 24.12.2026: „Zu Weihnachten seh ich viele Sachen für
// Ostern“ und „Osterdeko soll es zu Ostern geben. Weihnachtsdeko zu Weihnachten.“ Vier Brunnen trugen das ganze Jahr ihre
// Osterkrone, im Zürcher Brunnen schwammen immer die Rosen der Osterwoche, in Sosberg leuchteten im Juli die Lichterbögen
// vom Advent. Der Pass eines solchen Brunnens hat deshalb ein Festkleid (world/kit/brunnenpass.js fest), das nur in seiner
// Zeit gilt (game/festzeit.js).
//
//   1. Kalender: zwei Wochen vor bis zwei Wochen nach Ostern, erster Advent bis 6. Januar, sonst nichts. Die Tage, an denen
//      die Vorlagen fotografiert wurden, liegen darin. Das Stichwort advent der Chatzeilen und Durchsagen gilt genauso lang.
//   2. Pass: außerhalb der Feste trägt keiner der 427 Brunnen Festschmuck, in seiner Zeit jeder seinen. Name und Figur
//      wechseln, Art und Stein bleiben.
//   3. Modell: unter dem Schmuck steht derselbe Brunnen, mit demselben Becken und demselben Wasser.
//   4. Texte: Ohne Schmuck redet am Brunnen niemand von Ostern oder Advent, und im einen Fest keiner vom anderen.
//   5. Das Spiel stellt die Festzeit vor jeder Fahrt und im Titel ein, bevor die Orte gebaut werden.
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { fountainName } = await import('../src/world/kit/layout.js');
const { ORTSBRUNNEN } = await import('../src/world/kit/brunnen-katalog.js');
const { REAL, allPasses, kleidKey, passOf } = await import('../src/world/kit/brunnenpass.js');
const { ersterAdvent, heute, istZeit, ostersonntag, stelleTag } = await import('../src/game/festzeit.js');
const { folgeTexte } = await import('../src/game/brunnentexte.js');
const { FACTS } = await import('../src/game/parts/ereignisse.js');
const { FESTE, jedesKleid, stelleFest } = await import('./lib/festkleider.mjs');

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 40) console.log('FEHLER: ' + msg);
  }
};
const ort = (key) => places.find((p) => p.key === key);

// --- 1. Kalender ------------------------------------------------------------------------------------------------------
const TAG = 24 * 3600 * 1000;
/** Was zur Zeit t (ms) gilt: '', 'ostern', 'advent', 'mai' oder 'ostern mai'. */
const zeitAm = (t) => {
  stelleTag(t);
  return ['ostern', 'advent', 'mai'].filter((zeit) => istZeit(zeit)).join(' ');
};
for (let jahr = 2020; jahr <= 2045; jahr++) {
  const am = (d, tage = 0) => zeitAm(new Date(d.getFullYear(), d.getMonth(), d.getDate() + tage, 7).getTime());
  const soll = (d, zeit, was) => ok(am(d) === zeit, `${d.getDate()}.${d.getMonth() + 1}.${jahr}: ${was}, Zeit „${am(d)}“ statt „${zeit}“`);
  const ostern = ostersonntag(jahr);
  for (let tage = -20; tage <= 20; tage++) ok(am(ostern, tage).includes('ostern') === Math.abs(tage) <= 14, `${jahr}: ${tage} Tage nach Ostern ${Math.abs(tage) <= 14 ? 'hängt kein' : 'hängt noch'} Osterschmuck`);
  const advent = ersterAdvent(jahr);
  ok(am(advent) === 'advent' && am(advent, -1) === '', `${jahr}: Der Adventsschmuck beginnt nicht am ersten Advent`);
  for (const [m, t] of [[0, 1], [0, 6], [11, 24], [11, 31]]) soll(new Date(jahr, m, t), 'advent', 'Weihnachtszeit');
  for (const [m, t] of [[0, 7], [1, 14], [5, 1], [6, 1], [9, 31]]) soll(new Date(jahr, m, t), '', 'kein Fest');
  // (der Maibaum vom 30. April bis zum 31. Mai; Ostern kann bis in den Mai reichen)
  for (const [m, t, da] of [[3, 29, false], [3, 30, true], [4, 1, true], [4, 31, true], [5, 1, false]]) ok(am(new Date(jahr, m, t)).includes('mai') === da, `${t}.${m + 1}.${jahr}: Maizeit falsch`);
  // (zu jeder Uhrzeit desselben Tags dasselbe, und genau so lange darf der Chat von Weihnachtsbäumen reden: Stichwort advent)
  for (let t = new Date(jahr, 0, 1, 0, 1).getTime(); t < new Date(jahr, 11, 31).getTime(); t += TAG) {
    ok(zeitAm(t) === zeitAm(t + 0.95 * TAG) || new Date(t).getDate() !== new Date(t + 0.95 * TAG).getDate(), `${new Date(t).toDateString()}: Die Festzeit wechselt mitten am Tag`);
    ok(FACTS.advent({ streamT: t }) === zeitAm(t).includes('advent'), `${new Date(t).toDateString()}: Das Stichwort advent und der Weihnachtsschmuck gelten nicht gleich lang`);
  }
}
ok(zeitAm(new Date(2038, 4, 1, 11).getTime()) === 'ostern mai', 'Am 1. Mai 2038 ist Osterzeit und Maizeit zugleich');
ok(heute() === new Date(2038, 4, 1, 11).getTime() && istZeit(undefined), 'heute() gibt nicht den gestellten Tag, oder was das ganze Jahr steht, fehlt');
ok(zeitAm(null) === '' && heute() === null && istZeit(undefined), 'Ohne Tag ist etwas Festliches da');
// (woher die Tage sind, steht in plan/BRUNNEN.md)
const VORLAGEN = { Hilpoltstein: ['2011-04-16'], Birx: ['2022-04-15', '2022-04-16'], Auerswalde: ['2025-04-07'], Zürich: ['2026-03-31', '2026-04-07'], Sosberg: ['2021-11-29'] };
for (const [key, tage] of Object.entries(VORLAGEN)) {
  for (const d of tage) {
    stelleTag(new Date(`${d}T12:00`).getTime());
    ok(passOf(ort(key)).fest === REAL[key].fest.zeit, `${key}: Am ${d}, als die Vorlage geschmückt war, hängt im Spiel kein Schmuck`);
  }
}
stelleFest('');

// --- 2. Pass ----------------------------------------------------------------------------------------------------------
// Figuren und Baupläne, die selbst Festschmuck sind
const FESTLICH = /^(oster|lichter)/;
const mitFest = Object.entries(REAL).filter(([, r]) => r.fest).map(([key]) => key);
ok(mitFest.length >= 6 && mitFest.every((key) => FESTE.includes(REAL[key].fest.zeit)), `Brunnen mit Festkleid: ${mitFest}`);
for (const p of places) {
  const pass = passOf(p);
  ok(!pass.fest && !FESTLICH.test(pass.fig ?? ''), `${p.name}: ${pass.fig} steht das ganze Jahr dort`);
}
for (const key of mitFest) {
  const { bau, fest } = ORTSBRUNNEN[key] ?? {};
  ok(!bau || (fest.bau.typ === bau.typ && ['eier', 'krone', 'lichter'].some((k) => fest.bau[k] && !bau[k])), `${key}: Der Bauplan für das ganze Jahr ist nicht der ohne den Schmuck`);
}
for (const zeit of ['', ...FESTE]) {
  stelleFest(zeit);
  const da = places.filter((p) => passOf(p).fest).map((p) => p.key).sort();
  const soll = mitFest.filter((key) => REAL[key].fest.zeit === zeit).sort();
  ok(da.join() === soll.join(), `Festzeit „${zeit}“: geschmückt sind ${da.join(', ') || 'keine'} statt ${soll.join(', ') || 'keine'}`);
  ok(places.every((p) => allPasses().get(p.key) === passOf(p)), `Festzeit „${zeit}“: allPasses und passOf nennen verschiedene Kleider`);
}
stelleFest('');

// --- 3. Modell --------------------------------------------------------------------------------------------------------
const kit = createCityKit(W).fountains;
const ecken = (g, bis = Infinity) => {
  const out = new Set();
  for (const k of ['fixed', 'gloss', 'tint', 'roof']) {
    const P = g[k]?.attributes.position.array ?? [];
    for (let i = 0; i < P.length; i += 3) if (P[i + 1] < bis) out.add([P[i], P[i + 1], P[i + 2]].map((x) => Math.round(x * 500)).join());
  }
  return out;
};
const BECKEN = 0.6; // so hoch reicht bei allen sechs das Becken, der Trog oder der Ring
for (const p of jedesKleid(places, 'fest')) {
  const fest = passOf(p);
  const id = kleidKey(p.name, fest);
  stelleFest('');
  const pass = passOf(p);
  ok(fest.kind === pass.kind && fest.stone === pass.stone && fest.extra === pass.extra, `${id}: andere Art, anderer Stein oder Aufbau als ohne Schmuck`);
  ok(fest.name !== pass.name, `${id}: heißt mit und ohne Schmuck gleich`);
  const [a, b] = [kit.ortsbrunnen(pass, p.key), kit.ortsbrunnen(fest, p.key)];
  ok(a !== b, `${id}: Beide Kleider teilen sich einen Baustein, der Schmuck bliebe hängen`);
  const [ga, gb] = [kit.geo(a), kit.geo(b)];
  ok(ga.info.r === gb.info.r && ga.info.water === gb.info.water && !!ga.info.oneSided === !!gb.info.oneSided && ga.info.h <= gb.info.h, `${id}: anderes Maß als ohne Schmuck`);
  ok(Buffer.compare(Buffer.from(ga.water.attributes.position.array.buffer), Buffer.from(gb.water.attributes.position.array.buffer)) === 0, `${id}: Das Wasser läuft anders als ohne Schmuck`);
  const [unten, ohne, voll] = [ecken(ga, BECKEN), ecken(ga), ecken(gb)];
  const fehlt = [...unten].filter((e) => !voll.has(e)).length;
  ok(unten.size > 40 && !fehlt, `${id}: ${fehlt} von ${unten.size} Ecken des Beckens fehlen unter dem Schmuck`);
  const schmuck = [...voll].filter((e) => !ohne.has(e)).length;
  ok(schmuck > 150, `${id}: nur ${schmuck} Ecken Schmuck`);
}

// --- 4. Texte ---------------------------------------------------------------------------------------------------------
const WORT = { ostern: /\boster|\beier|\bei\b/i, advent: /advent|weihnacht|lichterb/i };
const saetze = (p) => {
  const T = folgeTexte(p);
  return [T.brunnen, fountainName(p), ...T.mega, ...T.chat, ...T.omi, ...T.blick, T.fakt?.t ?? T.fakt].filter(Boolean);
};
const falsch = (p, zeit) => saetze(p).filter((l) => FESTE.some((f) => f !== zeit && WORT[f].test(l)));
for (const zeit of ['', ...FESTE]) {
  stelleFest(zeit);
  for (const p of places) {
    const l = falsch(p, zeit);
    ok(!l.length, `${p.name}, Festzeit „${zeit}“: „${l[0]}“ gehört in eine andere Zeit`);
  }
}
for (const p of jedesKleid(places, 'fest')) {
  const fest = passOf(p).fest;
  const dann = saetze(p);
  stelleFest('');
  const sonst = saetze(p);
  const name = REAL[p.key].fest.name;
  ok(dann.includes(name) && !sonst.some((l) => l.includes(name)), `${p.name}: „${name}“ heißt der Brunnen nicht nur in seiner Zeit`);
  ok(!dann.some((l) => l.includes(REAL[p.key].name)), `${p.name}: Im Festschmuck heißt der Brunnen „${REAL[p.key].name}“`);
  // (Gegenprobe: Mit dem Schmuck zur falschen Zeit fände die Prüfung oben etwas; Rosen haben kein Wort)
  stelleFest(fest);
  if (p.key !== 'Zürich') ok(falsch(p, '').length > 0, `${p.name}: Die Prüfung erkennt die Sätze zum Schmuck nicht`);
}
stelleFest('');

// --- 5. Das Spiel -----------------------------------------------------------------------------------------------------
{
  const fahrt = readFileSync(new URL('../src/main/fahrt.js', import.meta.url), 'utf8');
  const start = fahrt.slice(fahrt.indexOf('export function xxlStart'));
  const stelle = start.indexOf('stelleTag(jetzt, wahl);');
  const vorher = start.slice(0, stelle);
  ok(vorher.includes('const jetzt = title ? Date.now() : game.streamT;') && vorher.includes('const wahl = title ? m.settings?.jahreszeit : game.jahreszeit;'), 'Datum und Jahreszeit müssen sich im Stream nach seinem Beginn richten');
  ok(stelle > 0 && stelle < start.indexOf('xxl.reset('), 'xxlStart (main/fahrt.js) stellt die Festzeit nicht vor dem Bau der Orte ein');
  const heisst = (key, ...d) => {
    stelleTag(new Date(...d).getTime());
    return fountainName(ort(key));
  };
  ok(heisst('Hilpoltstein', 2026, 11, 24, 11) === 'Brunnenmännlein' && heisst('Hilpoltstein', 2027, 2, 28, 11) === 'Osterkrone' && heisst('Hilpoltstein', 2027, 6, 1) === 'Brunnenmännlein', 'Hilpoltstein: Osterkrone nicht nur zu Ostern');
  ok(heisst('Sosberg', 2026, 11, 24, 11) === 'Sosberger Adventsbrunnen' && heisst('Sosberg', 2027, 2, 28, 11) === 'Sosberger Dorfbrunnen' && heisst('Sosberg', 2027, 6, 1) === 'Sosberger Dorfbrunnen', 'Sosberg: Lichterbögen nicht nur im Advent');
  stelleFest('');
}

console.log(`Festschmuck: ${mitFest.length} Brunnen mit Festkleid (${mitFest.map((key) => `${key} ${REAL[key].fest.zeit}`).join(', ')}), ${places.length} Orte in ${FESTE.length + 1} Zeiten`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);

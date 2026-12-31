// Jede Folge spricht über ihren Brunnen (src/game/brunnentexte.js): An jedem Ort der Karte gibt es Grüße, die vor dem
// Ruf „Schöner Brunnen!“ zu Ende gesprochen sind, OMI-Sätze, die so kurz sind wie ihr längster Bordsatz, Chatzeilen
// zur Figur, und kein Platzhalter bleibt stehen. Jede Figur des Brunnenpasses und jeder berühmte Brunnen hat Sätze.
import { places } from '../src/map/graph.js';
import { FIGUR, ECHT, FAKT, ART, STEIN_OMI, STOFF, STOFF_EXTRA, folgeTexte, fuelle } from '../src/game/brunnentexte.js';
import { FIG_NAMES, REAL, STONES, RULES, NOT_ABROAD, allPasses, kleidKey, passOf, regelText } from '../src/world/kit/brunnenpass.js';
import * as BRUNNENTEXTE from '../src/game/brunnentexte.js';
import * as RUBRIKEN from '../src/game/rubriken.js';
import * as SPEZIALFOLGEN from '../src/game/spezialfolgen.js';
import { SPECIAL, profileOf } from '../src/world/kit/layout.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { VOICES } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';
import { ZielPart } from '../src/game/parts/ziel.js';
import { ostersonntag, ersterAdvent, passtZumTag } from '../src/game/festzeit.js';
import { ORT_DURCHSAGEN } from '../src/data-orte-durchsagen.js';
import { mulberry32 } from '../src/util.js';
import { existsSync } from 'node:fs';
import { jedesKleid } from './lib/festkleider.mjs';
import { installDom } from './lib/fakedom.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.error('FEHLER: ' + msg);
  }
};
// wie Game.brunnenMegafon: so lang darf ein Gruß sein (Sprechzeit mit Luft für langsame Stimmen)
const room = (TV.gruss - TV.line - 0.3) / 1.35;
const OMI_MAX = 91;

for (const f of Object.keys(FIG_NAMES)) ok(FIGUR[f] && FIGUR[f].mega.length >= 3 && FIGUR[f].chat.length >= 3 && FIGUR[f].omi.length >= 2, `Figur ${f}: zu wenige Sätze`);
for (const k of [...Object.keys(REAL), ...Object.keys(SPECIAL)]) ok(ECHT[k] && ECHT[k].mega.length >= 2 && ECHT[k].omi.length >= 1 && ECHT[k].fakt, `berühmter Brunnen ${k}: keine eigenen Sätze`);
for (const [f, t] of Object.entries(FIGUR)) for (const l of t.mega) ok(estimateSpeech(l, VOICES.adam.rate) <= room, `Gruß der Figur ${f} zu lang: „${l}“`);

// Was gesagt wird, passt zu dem, was man sieht (der Besitzer am 01.12.2026: „Die gezeigten Brunnen werden bei BrunnenTV
// auch falsch beschrieben. Was gesagt wird passt nicht zu dem was man sieht.“): Jede Art, die auf der Karte vorkommt,
// hat Sätze über das, was sie zeigt; was nur in einer Fassung stimmt (golden, Bronze, Stein), steht nicht in den
// allgemeinen Sätzen einer Figur, sondern unter fassung; jeder Brunnen weiß, woraus er ist (Interview).
for (const k of new Set([...allPasses().values()].map((p) => p.kind))) ok(ART[k] && ART[k].mega.length >= 1 && ART[k].chat.length >= 1 && ART[k].omi.length >= 1, `Brunnenart ${k}: keine Sätze über das, was sie zeigt`);
for (const [k, t] of Object.entries(ART)) for (const l of t.mega) ok(estimateSpeech(l, VOICES.adam.rate) <= room, `Gruß der Art ${k} zu lang: „${l}“`);
const FASSUNG_WORT = /gold|bronze|metall|aus stein|patina/i;
for (const [f, t] of Object.entries(FIGUR)) for (const l of [...t.mega, ...t.chat, ...t.omi]) ok(!FASSUNG_WORT.test(l), `Figur ${f}: „${l}“ stimmt nur in einer Fassung (gehört unter fassung)`);
for (const [f, t] of Object.entries(FIGUR)) for (const [mat, x] of Object.entries(t.fassung ?? {})) for (const l of [...(x.mega ?? []), ...(x.chat ?? []), ...(x.omi ?? [])]) ok(!/bronze|aus stein/i.test(l) || mat !== 'gold', `Figur ${f}, Fassung ${mat}: „${l}“`);
ok(Object.keys(STOFF).every((k) => ART[k]), 'Werkstoff für eine unbekannte Art');
{
  const ffm = places.find((p) => p.name === 'Frankfurt am Main');
  ok(passOf(ffm).figOpt?.binde === false, 'Frankfurter Justitia: Das Original trägt keine Augenbinde, und ECHT sagt das');
}

let minOwn = Infinity;
let minAt = '';
let withFakt = 0;
const kinds = new Map();
for (const p of jedesKleid(places)) {
  const T = folgeTexte(p);
  // (kein Vergleich mit genau diesem Ort: „Wie in Paris 😍“ schrieb der Chat vor dem Wallace-Brunnen in Paris. Code-Audit 11
  // R83-A64, 31.12.2026)
  for (const l of [...T.mega, ...T.chat, ...T.omi, ...(T.blick ?? [])]) ok(!/\bwie (in|am|auf|aus) /i.test(l) || !l.includes(p.name), `${p.name}: „${l}“ vergleicht den Ort mit sich selbst`);
  const mega = T.mega.map((l) => fuelle(l, T, 7)).filter((l) => estimateSpeech(l, VOICES.adam.rate) <= room);
  if (mega.length < minOwn) (minOwn = mega.length), (minAt = p.name);
  ok(mega.length >= 3, `${p.name}: nur ${mega.length} eigene Grüße passen vor den Ruf`);
  ok(T.omi.length >= 3 && T.chat.length >= 3, `${p.name}: zu wenige eigene Sätze (OMI ${T.omi.length}, Chat ${T.chat.length})`);
  for (const l of [...T.mega, ...T.omi, ...T.chat].map((x) => fuelle(x, T, 12))) ok(!/[{}]/.test(l), `${p.name}: Platzhalter übrig in „${l}“`);
  for (const l of T.omi.map((x) => fuelle(x, T, '9.999'))) ok(l.length <= OMI_MAX, `${p.name}: OMI-Satz mit ${l.length} Zeichen: „${l}“`);
  ok(T.stoff, `${p.name}: weiß nicht, woraus der Brunnen ist`);
  const pass = passOf(p);
  ok(T.blick.length > 0 && T.blick.every((l) => T.chat.includes(l)), `${p.name}: kein passender Kommentar zum Brunnen`);
  const echt = ECHT[kleidKey(p.key, pass)];
  if (pass.real) ok(T.blick.every((l) => echt.chat.includes(l)), `${p.name}: fremde Beschreibung des Vorbilds`);
  if (pass.extra === 'ortsmodell') {
    ok(T.stoff === (pass.stoff ?? STONES[pass.stone].name), `${p.name}: Baustoff passt nicht zum Modell`);
    ok(T.omi.includes(echt.omi[0]) && T.fakt === echt.fakt, `${p.name}: Beschreibung oder Fakt zum Vorbild fehlt`);
  }
  if (pass.form?.boegen) ok(T.omi.some((l) => l.includes(pass.form.boegen + ' Bögen')), `${p.name}: falsche Zahl von Bögen`);
  if (pass.form?.faeden) ok(T.omi.some((l) => l.includes(pass.form.faeden + ' Wasserfäden')), `${p.name}: falsche Zahl von Wasserfäden`);
  if (STOFF_EXTRA[pass.extra]) ok(T.stoff === STOFF_EXTRA[pass.extra], `${p.name}: falsches Material`);
  if (T.fakt) withFakt++;
  for (const l of mega) kinds.set(l, (kinds.get(l) ?? 0) + 1);
}
// In Rex gehört die Pointe OMI. Der Chat spricht nur über den Pavillon.
const rex = folgeTexte(places.find((p) => p.key === 'Rex'));
ok(!rex.chat.some((l) => /Was macht denn|Petersberg/.test(l)), 'Rex: der Chat verrät die Pointe');
ok(rex.fakt.includes('Blumenmauer') && rex.fakt.includes('Kernort Petersberg'), 'Rex: der Standort des Originals fehlt');
ok(FAKT.chance > 0 && FAKT.chance < 1, 'Anteil der Ortszeilen');

// Vom „Stein“ des Brunnens spricht OMI nur, wo er aus Stein ist. (Code-Audit 12, 29.12.2026: Am eisernen Pumpbrunnen in
// Lahnstein sagte OMI „Ich habe den Stein gescannt: Gusseisen.“)
for (const p of places) {
  const T = folgeTexte(p);
  if (T.omi.some((l) => STEIN_OMI.includes(l))) ok(!/eisen|holz|metall|stahl|bronze|beton|bambus|glas|pflaster/i.test(T.stoff), `${p.name}: OMI scannt den Stein, der Brunnen ist aus ${T.stoff}`);
}

// Der Stein im Satz (Audit 11 R13-C1, 19.12.2026: OMI sagte „Dieser Brunnen ist aus Gelber Sandstein“, das Interview
// „Aus Roter Sandstein.“ – der Stein stand immer groß und im Nominativ): Jeder Satz mit {stein} (Folge, Rubriken,
// Spezialfolgen), gefüllt mit jedem Stein und Werkstoff – nach „aus“ steht er im Dativ („aus gelbem Sandstein“), und
// ein Stein, dessen Name klein beginnt („roter Sandstein“, „rosa Granit“), steht nur am Satzanfang groß.
{
  const saetze = new Set();
  const sammle = (o, tiefe = 0) => {
    if (typeof o === 'string') {
      if (o.includes('{stein}')) saetze.add(o);
    } else if (o && typeof o === 'object' && tiefe < 6) for (const v of Object.values(o)) sammle(v, tiefe + 1);
  };
  sammle([BRUNNENTEXTE, RUBRIKEN, SPEZIALFOLGEN].map((m) => ({ ...m })));
  ok(saetze.size >= 5, `Sätze mit {stein}: nur ${saetze.size} gefunden`);
  const steine = [...new Set([...Object.values(STONES).map((s) => s.name), ...Object.values(STOFF), ...Object.values(STOFF_EXTRA), ...Object.values(REAL).map((p) => p.stoff).filter(Boolean)])];
  const fehler = (l, s) => {
    if (/\b[Aa]us [a-zäöüß]{2,}er [A-ZÄÖÜ]/.test(l)) return 'nach „aus“ nicht im Dativ';
    const gross = s[0].toUpperCase() + s.slice(1);
    if (gross === s) return '';
    for (let i = l.indexOf(gross); i >= 0; i = l.indexOf(gross, i + 1)) if (!/(^|[.!?:„]\s*)$/.test(l.slice(0, i))) return 'mitten im Satz groß';
    return '';
  };
  // (Gegenprobe: so sah es vorher aus)
  ok(fehler('Dieser Brunnen ist aus Gelber Sandstein.', 'gelber Sandstein') && fehler('Außen Roter Sandstein, innen weich.', 'roter Sandstein') && !fehler('Aus rotem Sandstein.', 'roter Sandstein'), 'Gegenprobe: Die Prüfung des Steins im Satz erkennt die alten Fehler nicht');
  for (const l of saetze) for (const s of steine) {
    const f = fuelle(l, { stoff: s, brunnen: 'Brunnen', ort: 'Fulda' }, 3);
    ok(!fehler(f, s), `Stein im Satz ${fehler(f, s)}: „${f}“`);
  }
}
// Die Figur folgt dem, was der Steckbrief über den Ort sagt (brunnenpass.js RULES): Ein Wortteil zählt nicht, wo das
// Wort etwas anderes meint (Audit 11 R44-P2: Narbonne bekam für seinen „Erzbischofspalast“ einen Bergmannsbrunnen mit
// „Glück auf!“ – im Ausland, wo der Bergmann sonst nie steht). Jedes Wort jedes Steckbriefs, das eine Regel trifft,
// wird gegen die bekannten falschen Freunde geprüft, und jede deutsche Figur im Ausland (NOT_ABROAD) braucht ein Wort,
// das keiner ist.
const FALSCHE_FREUNDE = [
  /^Erzbisch/, /^Kupfer(dach|dächer|türm)/,
  // (Code-Audit 11 R45-D1: Glas als Bauweise, der Autohof, Burg Stahleck, die Waldenser, Hochhäuser)
  /^Glas(bau|türm|erker)/, /^Autohof/, /^Stahleck/, /^Waldenser/, /^Art-déco-Türme/,
];
// … und Wendungen, deren Wort anderswo stimmt (die Berge, der Main, der König), hier aber nicht: Keine Regel trifft das
// Wort in ihnen (R45-D1; was nur der Text davor ausnimmt, nimmt regelText heraus – R46-D1)
const FALSCHE_STELLEN = [['südlich von Bergen', 'Bergen'], ['Main Street', 'Main'], ['Königin der Hanse', 'Königin'], ['Art-déco-Türme', 'Türme']];
for (const [st, w] of FALSCHE_STELLEN) {
  for (const [re] of RULES) for (const m of regelText(st).matchAll(new RegExp(re.source, 'g'))) ok(m.index !== st.indexOf(w), `„${w}“ in „${st}“ zählt als Hinweis für eine Brunnenfigur`);
}
// (… und die Regeln selbst ohne Rückblick (?<!…): Den kennt Safari erst ab 16.4, das Spiel läuft ab 16.0 – R46-D1)
for (const [re] of RULES) ok(!/\(\?<[=!]/.test(re.source), `Regel der Brunnenfigur mit Rückblick (Safari bis 16.3 lädt das Spiel nicht): /${re.source}/`);
// Jedes Wort, das heute eine Regel trifft, ist von Hand angesehen (Code-Audit 11 R45-D1): Ein neues – aus einem neuen
// oder geänderten Steckbrief, oder weil eine Regel ein Wort dazubekommt – fällt hier auf und will angesehen werden.
// Ist es ein falscher Freund, gehört es in FALSCHE_FREUNDE und die Regel nimmt es aus; sonst hierher.
const GEPRUEFT = new Set([
  '(Oder)', 'Alpen', 'Alpenstadt', 'Autos', 'Autostadt', 'Bäder', 'Bäderarchitektur', 'Balthasar-Schloss',
  'Bauernhöfe', 'Bauernhöfen', 'Bergbaudorf', 'Bergbaumuseum', 'Bergbaustadt', 'Berge', 'Bergen', 'Bergstadt',
  'Börde', 'Brüder-Grimm-Stadt', 'Burg', 'Burgenstadt', 'Burgplatz', 'Burgruine', 'Burgstadt', 'Chemiestadt',
  'Chemiestandort', 'Dom', 'Dom-', 'Donau', 'Dorf', 'Eifeldorf', 'Elbe', 'Erzgebirgsvorland-Dorf',
  'Fachwerk-Marktplatz', 'Fastnacht', 'Festung', 'Festungsstadt', 'Fluss', 'Flusskieseln', 'Fulda', 'Fuldaer',
  'Fürstbischöfliche', 'Fürsten', 'Glasbläser', 'Goitzsche-See', 'Hafen', 'Hafen-', 'Hafenort', 'Hafenstadt',
  'Hanse', 'Hansestadt', 'Harz', 'Harzdorf', 'Harzrand', 'Havel', 'Heilbad', 'Höfe', 'Höfen', 'Hunsrückdorf',
  'Hunsrückstadt', 'Industrieort', 'Industriestadt', 'Inn-Salzach-Häuser', 'Inseln', 'Inselstädtchen', 'Jagdschloss',
  'Kaiser-Wilhelm-Brücke', 'Kaiserburg', 'Kaiserdom', 'Kaiserlicher', 'Kaiserpfalz', 'Kaiserstadt', 'Karneval',
  'Kathedrale', 'Kinzigtal', 'Kirchen', 'Kloster', 'Klosterstadt', 'Königswinkel', 'Krämerbrücke', 'Kurbad',
  'Kurhaus', 'Kurort', 'Kurpark', 'Kurstadt', 'Lahn', 'Lahn-Dill-Bergland', 'Lahneck', 'Lahnmündung', 'Leuchtturm',
  'Main', 'Markt', 'Marktgemeinde', 'Markthal', 'Marktkirche', 'Marktplatz', 'Mas-Höfen', 'Meer', 'Messestadt',
  'Mosel', 'Moselstädtchen', 'Neckar', 'Nordseebad', 'Nordseeheilbad', 'Obstwiesen', 'Odenwalddorf', 'Oderstadt',
  'Ostseebad', 'Pader-Quellen', 'Quellen-', 'Rathaus', 'Rathausfassade', 'Reichsstadt', 'Renaissance-Rathaus',
  'Residenz', 'Residenzschloss', 'Residenzstadt', 'Revier', 'Rhein', 'Rheinebene-Gemeinde', 'Rheinfels', 'Rheingau',
  'Rheinisches', 'Rheinkieselpflaster', 'Rheinknie', 'Rheinstadt', 'Rheinstädtchen', 'Rheinufer', 'Rhön', 'Rhöndorf',
  'Rhönstädtchen', 'Ruhrgebiet', 'Ruhrgebietsstadt', 'Ruhrmetropole', 'Salinen', 'Salzstadt', 'Schloss',
  'Schlossgarten', 'Schlosspark', 'Schlossplatz', 'Schlossruine', 'Schlossstadt', 'Schönenberg-Wallfahrtskirche',
  'Schwarzwald', 'Schwarzwalds', 'See', 'Sekt-', 'Sole-', 'Soleheilbad', 'Spessart', 'Spessart-Kurstadt',
  'Spessart-Therme', 'Spreewaldrand', 'Stadtmauer', 'Stadtmauertürmen', 'Stahlwerk', 'Stiftsruine', 'Strand',
  'Strandhäusern', 'Strandkörben', 'Strandpromenade', 'Taunus', 'Textilstadt', 'Thermalort', 'Tore', 'Türme',
  'Türmen', 'Uferpromenade', 'Universitäts-', 'Universitätsstadt', 'Vogelsberg', 'VW-Werk', 'Wald', 'Waldeck',
  'Waldecker', 'Waldgemeinde', 'Wallfahrt', 'Wallfahrtskirche', 'Wallfahrtsstadt', 'Wein-', 'Weinbau', 'Weinberge',
  'Weinbergen', 'Weinhändlervillen', 'Weinort', 'Weinstädtchen', 'Weinterrassen', 'Weserbergland', 'Weserdeich',
  'Weserrenaissance', 'Weserstadt', 'Zeche', 'Zechensiedlungen', 'Zechenstadt', 'Zitadelle',
]);
const wortBei = (t, i) => t.slice(t.lastIndexOf(' ', i) + 1).split(/[\s,.:;]/)[0];
const treffer = (t, figur) => {
  const out = [];
  for (const [re, figs] of RULES) {
    if (figur && !figs[figur]) continue;
    for (const m of t.matchAll(new RegExp(re.source, 'g'))) out.push(wortBei(t, m.index));
  }
  return out;
};
for (const p of places) {
  const t = regelText(profileOf(p).note);
  for (const w of treffer(t)) {
    ok(!FALSCHE_FREUNDE.some((re) => re.test(w)), `${p.name}: „${w}“ zählt als Hinweis für eine Brunnenfigur`);
    ok(GEPRUEFT.has(w), `${p.name}: „${w}“ trifft eine Regel der Brunnenfigur und ist nicht angesehen (GEPRUEFT oder FALSCHE_FREUNDE)`);
  }
  const fig = passOf(p).fig;
  if (p.cc !== 'DE' && NOT_ABROAD.has(fig)) ok(treffer(t, fig).some((w) => !FALSCHE_FREUNDE.some((re) => re.test(w))), `${p.name}: ${fig} im Ausland ohne Grund im Steckbrief („${t}“)`);
}
// Festtagswünsche nur in ihrer Zeit (Code-Audit 11 R61-I, 22.12.2026: „Frohe Ostern, Hilpoltstein!“ rief Mini Adam das
// ganze Jahr, auch am 22. Dezember; die Durchsage aus Weimar wünschte im Sommer „Fröhliche Weihnachten“): der Kalender
// gegen bekannte Jahre, dann der Gruß selbst (Game.brunnenMegafon) an jedem Brunnen mit einem solchen Satz, an einem Tag
// in und an Tagen außerhalb der Zeit. Und jeder Festtagswunsch, der irgendwo in den Texten der Folgen steht, hat eine Zeit.
{
  const tag = (d) => `${d.getDate()}.${d.getMonth() + 1}.`;
  for (const [j, o, a] of [[2024, '31.3.', '1.12.'], [2025, '20.4.', '30.11.'], [2026, '5.4.', '29.11.'], [2027, '28.3.', '28.11.'], [2028, '16.4.', '3.12.'], [2038, '25.4.', '28.11.']]) {
    ok(tag(ostersonntag(j)) === o && tag(ersterAdvent(j)) === a, `${j}: Ostern ${tag(ostersonntag(j))} statt ${o}, erster Advent ${tag(ersterAdvent(j))} statt ${a}`);
  }
  const WUNSCH = /(froh|fröhlich|schön|gesegnet)\w* (ostern|advent|weihnacht|fest|pfingst|feiertag|neues)|guten rutsch|prosit neujahr/i;
  const tage = { ostern: new Date(2027, 2, 28, 15), advent: new Date(2026, 11, 22, 9), sommer: new Date(2026, 6, 1, 12), silvester: new Date(2026, 11, 31, 20) };
  const wann = (l) => Object.keys(tage).filter((k) => passtZumTag(l, tage[k].getTime())).join(' ');
  const zeit = (l) => (/ostern/i.test(l) ? 'ostern' : /advent/i.test(l) ? 'advent' : '?');
  const spiel = (p, T, t) => {
    const gesagt = new Set();
    for (let n = 2; n < 160; n++) {
      const g = Object.create(ZielPart.prototype);
      Object.assign(g, { t: 0, streamT: t, clock: 12 * 60, weather: { level: 0, sky: 0 }, voiceUntil: 0, tvSeen: [], ui: { megafon() {} }, audio: { megafon() {} }, onMood() {}, later() {}, spezialGruss: () => null, speech: { say: (l) => (gesagt.add(l), 2) } });
      g.tv = { n, place: places.indexOf(p), name: p.name, texte: T, zustand: 'an', rng: mulberry32(n * 7919) };
      g.brunnenMegafon(g.tv);
    }
    return gesagt;
  };
  let wuensche = 0;
  for (const p of jedesKleid(places)) {
    const T = folgeTexte(p);
    const mega = T.mega.filter((l) => WUNSCH.test(l));
    for (const l of [...T.chat, ...T.omi]) ok(!WUNSCH.test(l), `${p.name}: Der Chat oder OMI wünscht ein Fest, das hat keine Zeit: „${l}“`);
    if (!mega.length) continue;
    wuensche++;
    for (const l of mega) ok(wann(l) === zeit(l), `${p.name}: „${l}“ passt ${wann(l) || 'nie'} statt ${zeit(l)}`);
    for (const k of Object.keys(tage)) {
      const da = [...spiel(p, T, tage[k].getTime())].filter((l) => WUNSCH.test(l));
      const soll = mega.filter((l) => zeit(l) === k).map((l) => fuelle(l, T, 7));
      ok(da.length === soll.length && soll.every((l) => da.includes(l)), `${p.name}, ${tag(tage[k])}: wünscht ${da.length ? '„' + da.join('“, „') + '“' : 'nichts'} statt ${soll.length ? '„' + soll.join('“, „') + '“' : 'nichts'}`);
    }
  }
  ok(wuensche >= 5, `Festtagswünsche: nur an ${wuensche} Brunnen gefunden`);
  // … und was ein Zuschauer über den Brunnen weiß, stimmt am Tag des Streams (Code-Audit 11 R67-A8, 23.12.2026: „Auf dem
  // Haarlemmerplein bleibt der Brunnen mittwochs aus.“ stand auch mittwochs im Chat, neben dem laufenden Brunnen). Im Spiel
  // läuft jeder Brunnen, der an ist, jeden Tag: Nennt seine Zeile einen Ruhetag, fehlt sie genau an ihm (Game.tickBrunnenTV,
  // eine Woche lang).
  const TAGE = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
  const jubel = (p, T, t) => {
    const zeilen = [];
    const g = Object.create(ZielPart.prototype);
    Object.assign(g, { t: TV.chat, streamT: t, T: { bid: 0 }, ui: { brunnenTV() {} }, audio: { schoennbrunHymne() {} }, gags: { tvGreet() {} }, brunnenMegafon() {}, tvLabel: () => '', burst() {}, spezialChat: () => false, later: (_, fn) => fn(), chat: (l) => zeilen.push(l) });
    g.tv = { t0: 0, said: 0, n: 2, place: places.indexOf(p), name: p.name, texte: T, zustand: 'an', rng: mulberry32(7919) };
    g.tickBrunnenTV();
    return zeilen;
  };
  let ruhetage = 0;
  for (const p of places) {
    const T = folgeTexte(p);
    const fakt = T.fakt && (T.fakt.t ?? T.fakt);
    const frei = TAGE.findIndex((d) => new RegExp(`\\b${d}s\\b`, 'i').test(fakt || ''));
    if (frei < 0) continue;
    ruhetage++;
    for (let d = 20; d < 27; d++) {
      const t = new Date(2026, 11, d, 18);
      const da = jubel(p, T, t.getTime()).some((l) => l.includes(fakt));
      ok(da === (t.getDay() !== frei), `${p.name}, ${TAGE[t.getDay()]}: „${fakt}“ ${da ? 'steht' : 'fehlt'} im Chat`);
    }
  }
  ok(ruhetage >= 1, 'Kein Brunnen mit Ruhetag gefunden – sucht der Prüfstand noch?');
  // (eine Sprachdurchsage kommt das ganze Jahr: Sie wünscht kein Fest – über eines reden darf sie)
  for (const [ort, list] of Object.entries(ORT_DURCHSAGEN)) for (const d of list) ok(!/(?:froh|fröhlich)\w* (?:ostern|advent|weihnachten)[.!,]/i.test(d.text), `Durchsage aus ${ort} wünscht ein Fest: „${d.text}“`);
}
// Im Winter blühen in kalten Orten weiße Christrosen statt der Sommerblumen (world/kit/winterblumen.js). Wer die Farbe der Blüten
// nennt, hat dann unrecht (Audit 11 R79-A5, 24.12.2026: „Die roten Blüten unter den Säulen“ in Bad Vilbel). Monaco mit seinem
// Kranz und Schneverdingen mit seiner Heide formen ihre Blumen selbst, die bleiben das ganze Jahr.
{
  const FARBE = '(?:rot|gelb|rosa|violett|lila|blau|orange|pink)';
  const BLUME = '(?:blüte|blume|rose|geranie|strauß)';
  const nennt = (l) => l.split(/[.!?:]/).some((s) => new RegExp(`${FARBE}\\w* \\w*${BLUME}|${BLUME}.* ${FARBE}`, 'i').test(s));
  ok(nennt('Die roten Blüten unter den Säulen 🌺') && nennt('Die kleinen Blüten am Rand leuchten violett.') && !nennt('So viel Farbe über dem roten Stein. Sogar der Pfeiler trägt Blumen.'), 'Gegenprobe: Farbe der Blüten');
  installDom();
  const { createCityKit } = await import('../src/world/kit/city.js');
  const { W } = await import('../src/curve.js');
  const bau = createCityKit(W).fountains;
  let winterlich = 0;
  for (const p of places) {
    const pass = passOf(p);
    const def = bau.ortsbrunnen(pass, p.key) ?? pass.kind;
    bau.hold(def);
    if (bau.geo(def, false, true) !== bau.geo(def)) {
      winterlich++;
      const T = folgeTexte(p);
      for (const l of [...T.mega, ...T.chat, ...T.omi]) ok(!nennt(l), `${p.name}: „${l}“ stimmt im Winter nicht, dann blühen dort Christrosen`);
    }
    bau.unref(def);
  }
  // (der Winterschmuck kommt mit einem anderen PR; bis zum 29.12.2026 waren es 24, die Vorbilder in Aachen, Bern und anderen
  // Städten zeigen auf den Fotos keine Blumenkästen)
  if (existsSync(new URL('../src/world/kit/winterblumen.js', import.meta.url))) ok(winterlich >= 15, `Nur ${winterlich} Brunnen mit Winterblumen gefunden`);
}
console.log(`Brunnentexte: ${Object.keys(FIGUR).length} Figuren, ${Object.keys(ECHT).length} berühmte Brunnen; an jedem der ${places.length} Orte mindestens ${minOwn} eigene Grüße (${minAt}), ${kinds.size} verschiedene Grüße insgesamt, ${withFakt} Orte mit Wissen für den Chat`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);

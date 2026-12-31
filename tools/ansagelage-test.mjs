// Was gesagt wird, stimmt in diesem Augenblick – nachgemessen an der Lage selbst, nicht an den Stichworten. (Der Eigentümer,
// 24.12.2026: „Das Sprachstudio meldet „kein Kratzer“, aber das Auto hat definitiv Kratzer abbekommen. Bitte prüfe nochmal,
// ob die Durchsagen wirklich zur aktuellen Situation passen.“)
// ansagen-test liest die Texte: Wer etwas über den Moment behauptet, braucht ein Stichwort dafür. Dieser Prüfstand fährt
// ganze Streams mit Remplern, Leitplanken und Reparaturen und misst nach:
// - Was kommen dürfte: Alle paar Sekunden Fahrt gilt jede Behauptung, deren Satz das Spiel jetzt sagen dürfte. Das sind die
//   Sätze, die jederzeit drankommen können: Stimmung, Gründe und Lob des Sprachstudios, die Durchsagen, der Chat.
// - Was kam: jeder gesprochene Satz und jede Chatzeile in dem Augenblick, in dem sie kam.
// - Was das Sprachstudio aus dem Chat zitiert oder zählt, steht dort auch (STUDIO_ZITATE).
// Aufruf: node tools/ansagelage-test.mjs [--zeig] (--zeig nennt zu jeder Behauptung die Sätze, die sie aufstellen)
import { Speech } from '../src/speech.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, STUDIO, STUDIO_ZITATE } from '../src/data.js';
import { STAPEL } from '../src/game/durchsagen.js';
import { CAUSE_MIN } from '../src/game/economy.js';
import { places } from '../src/map/graph.js';
import { untag } from '../src/game/game.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 16) console.error('FEHLER: ' + msg);
}
const uhr = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** Der Satz ohne Stichworte und ohne Zitate: In „…“ steht, was jemand früher gesagt hat, in »…«, was einer zu seiner Spende schreibt. */
const eigen = (text) => untag(text).replace(/„[^“]*“/g, '„“').replace(/»[^«]*«/g, '»«');

/** Eine halbe Spur der Autobahn (m): So weit neben der rechten Spur fährt er noch auf ihr. */
const HALBE_SPUR = 1.9;
// Was ein Satz behaupten kann, und woran es sich messen lässt (L: die Lage, von miss mitgeschrieben; x: der Satz mit
// seiner Durchsage). Fällt eine neue Behauptung ein: hier eine Zeile dazu.
const BEHAUPTET = [
  // (die Wette „ohne Kratzer und Rempler“ meint die nächsten Minuten, die saubere Fahrt „durch die Baustelle“ nur diese)
  ['Der Wagen hat nichts abbekommen', /\b(kein(e|en)?|ohne( eine| einen)?) (Kratzer|Schrammen?|Beulen?|Dellen?|Rempler)\b(?! und Rempler)|\balles heil\b(?!\?)|\bsaubere Fahrt\b(?! durch die Baustelle)|\bunfallfrei\b|\bLack wie neu\b/i,
    (L) => L.beruehrt === null],
  ['Seit dem letzten Kratzer fährt er schon länger sauber', /\bkein neuer Kratzer\b|\bseit der letzten Schramme\b/i, (L) => L.beruehrt !== null && L.sauber >= 178],
  ['Eben hat er jemanden gerempelt', /^Der Rempler hat\b|\bAbstand zu den anderen\b|\bDie Werkstatt lässt grüßen\b/, (L) => L.t - L.gerempelt <= 60],
  ['Die letzte Minute fuhr er sauber', /\bfährt wie ein Profi\b/, (L) => L.sauber >= 58],
  ['Er fährt nicht auf der rechten Spur', /\bBitte rechts fahren\b|\bwürde jetzt schön rechts fahren\b/, (L) => L.ab && L.x < L.rechts - HALBE_SPUR + 0.1],
  ['Er fährt auf der rechten Spur', /\bschön rechts bleiben\b|\bMini Adam fährt rechts\b/, (L) => L.ab && Math.abs(L.x - L.rechts) < HALBE_SPUR],
  ['Die linke Spur ist frei', /\blinke Spur( ist)? frei\b(?!\?)/i, (L) => L.ab && L.links],
  ['Er ist auf der Autobahn', /^Autobahn und\b|\bAuf der Autobahn und\b|\bLeitplanke\b/, (L) => L.ab],
  ['Es regnet', /\b(bei|in) diesem Regen\b|\bEs regnet\.|\bDer Regen macht\b/, (L) => L.regen > 0.3],
  ['Es regnet nicht', /\bheiter bis\b/, (L) => L.regen <= 0.3],
  ['Der Akku ist fast leer', /(?<!\bIst der )\bAkku (fast )?leer\b|\bAkku geht zur Neige\b/, (L) => L.akku < 25],
  ['Siegen ist nicht das Ziel', /\bwollen nach Siegen\b|\bSiegen bieten\b|\bZiel ist bitte Siegen\b/, (L) => L.ziel !== 'Siegen'],
  ['Er fährt langsam', /\bHandbremse\b|\bSchneckenrennen\b|\bBlaulicht zwanzig\b|\bDampflok\b|\bin dem Tempo weitermachen\b/, (L) => L.kmh < 100],
  // (flott heißt: Dem Chat ist es nicht zu langsam, er murrt unter 125 – oder er fährt fast, was hier erlaubt ist)
  ['Er fährt flott', /\bTempo gefällt\b|\bder Tacho arbeitet\b|^So flott\b|\bSo flott darf\b|^Flott!|\bLäuft flott\b|\bzack zack\b/, (L) => L.kmh >= 125 || (L.limit && L.kmh >= 0.8 * L.limit)],
  // (FACTS netz zählt die Minute ab dem Anfang des Funklochs, hier zählt sein Ende)
  ['Das Bild ist seit einer Weile stabil', /(?<!\bwieder in |\bMinuten )\bFull HD\b/, (L) => L.t - L.bildweg >= 45],
  ['Eben war das Bild weg', /\bDas Funkloch hat\b|\bhatten kurz kein Bild\b|\bBeim Funkloch haben\b/, (L) => L.t - L.bildweg < 100],
  ['Das Ziel ist gleich da', /\bZiel ist ganz nah\b|\bGleich sind wir da\b|\bKurz vor dem Ziel\b|\bist ganz nah\. Herr\b/, (L) => L.secs < 125],
  ['Das Ziel ist noch weit', /\bist es noch weit\b/, (L) => L.secs > 300 && L.secs < Infinity],
  ['Eben lief eine Folge', /^Die Folge BrunnenTV wirkt\b|\bnoch vom schönen Brunnen\b|^BrunnenTV hat sie\b|\bnachprüfen, ob das ein valider Brunnen war\b/, (L) => L.t - L.folge < 130],
  ['Er ist in diesem Ort', /\bWillkommen in \p{Lu}|\bDa sind wir\b|\bbegegnen uns gleich\b/u, (L, x) => !x.d?.ort || L.ort === x.d.ort],
];
const IM_ORT = BEHAUPTET.length - 1;

// Die Vorräte, die jederzeit drankommen können: { text (mit Stichworten), d (die Durchsage), dir und grund (hoch oder
// runter, und der Anlass des Studios) }
const VORRAT = [
  ...[...STUDIO.levels.flat(), ...STUDIO.short.flat(), ...STUDIO.turn.up, ...STUDIO.turn.down, ...Object.values(STUDIO.praise).flat()].map((text) => ({ text })),
  ...['up', 'down'].flatMap((dir) => Object.entries(STUDIO.why[dir]).flatMap(([grund, l]) => l.map((text) => ({ text, dir, grund })))),
  ...STAPEL.map((d) => ({ text: d.text, d })),
  ...['ambient', 'cheerful', 'restless', 'flott', 'schneller', 'meme', 'clean', 'heil', 'leitplanke'].flatMap((k) => CHAT[k].map((text) => ({ text }))),
];
const SAETZE = BEHAUPTET.map(([, re]) => VORRAT.filter((s) => re.test(eigen(s.text))));
/** Die Durchsage zu einem gesprochenen Satz (ohne Platzhalter). */
const DURCHSAGE = new Map(STAPEL.map((d) => [d.text, d]));
if (process.argv.includes('--zeig')) BEHAUPTET.forEach(([was], i) => console.log(`${was}:\n${SAETZE[i].map((x) => `    ${x.text}${x.d?.when ? ` (${x.d.when})` : ''}`).join('\n')}`));

const zahl = BEHAUPTET.map(() => ({ wahr: 0, falsch: 0, duerfte: 0, kam: 0 }));
let kassen = 0;
let zitiert = 0;
/** Zu jedem Stück aus dem Chat, das der Satz des Studios zitiert, die Zeilen, die dort stehen müssen. */
const zitatIn = (text) => STUDIO_ZITATE.filter(([stueck]) => text.includes(stueck)).map(([, ...zeilen]) => zeilen);

/**
 * Ein Stream von min Minuten; was geschieht: [Minute, 'rempler' | 'leitplanke' | 'siegen'], je sobald der Wagen fährt.
 * leer: von dieser bis zu dieser Minute ist der Akku fast leer. ort: in welchem Ort er beginnt (Index, sonst Erlensee).
 */
function fahre(driver, seed, min, geschieht, leer, ort) {
  const S = makeStream({ driver: DRIVERS[driver], seed, endless: true, live: true, ...(ort === undefined ? {} : { start: places[ort].node, place: ort }) });
  const { game: g, p, trip } = S;
  const L = { t: 0, beruehrt: null, sauber: 0, gerempelt: -Infinity, bildweg: -Infinity, folge: -Infinity };
  const wo = () => `${driver} ${seed}, ${uhr(g.t)}`;
  // was ihn trifft, von wem auch immer
  for (const art of ['hit', 'scrape']) {
    const alt = p.damage[art];
    p.damage[art] = function (...a) {
      L.beruehrt = g.t;
      L.sauber = 0;
      if (art === 'hit') L.gerempelt = g.t;
      return alt.apply(this, a);
    };
  }
  /** Die Lage in diesem Augenblick, vom Wagen, der Straße, dem Wetter und dem Navi abgelesen. */
  const miss = () => {
    const sec = trip.section;
    L.t = g.t;
    L.kmh = p.kmh;
    L.limit = g.limitHier();
    L.ab = sec.kind === 'ab';
    L.ort = sec.kind === 'stadt' ? places[sec.place]?.name ?? '' : '';
    L.x = p.x;
    L.rechts = Math.max(...p.lanes.filter((x) => x !== p.limits.extraLane));
    L.links = !!g.left.open;
    L.regen = g.weather.level;
    L.akku = p.battery;
    L.ziel = g.navi.target?.name ?? null;
    L.secs = g.navi.target ? g.navi.driveSecs() : Infinity;
    L.geld = g.money;
    if (g.funkloch > 0) L.bildweg = g.t;
    if (g.tv) L.folge = g.t;
  };
  const kam = (wer, text) => {
    miss();
    BEHAUPTET.forEach(([was, re, gilt], i) => {
      if (!re.test(eigen(text))) return;
      zahl[i].kam++;
      ok(gilt(L, { text, d: DURCHSAGE.get(text) }), `${wo()}: ${wer} „${text}“, aber es stimmt nicht: ${was}`);
    });
  };
  const kasse = (text) => {
    // Beim Start des Studios zählt der Betrag auf der Anzeige, auch nach einer Satzpause.
    const summe = /Kassensturz|Zwischenstand|meldet: .* Stream-Kasse|liegen in der Stream-Kasse/.test(text) && /([\d.]+)\s€/.exec(text);
    if (!summe) return;
    kassen++;
    const n = +summe[1].replace(/\./g, '');
    ok(n === Math.floor(g.money), `${wo()}: Studio „${text}“, in der Kasse sind ${g.money.toFixed(2)} €`);
  };
  const { say } = g.speech;
  g.speech.say = (text, stimme, o) => (kam(stimme, text), say(text, stimme, o));
  const { chat, studio } = g.ui;
  const geschrieben = [];
  g.ui.chat = (m) => (kam('Chat', m.text), geschrieben.push({ t: g.t, text: m.text }), chat(m));
  const zitate = [];
  g.ui.studio = (text, d) => (kasse(text), zitate.push(...zitatIn(text).map((z) => ({ t: g.t, text, z }))), studio?.(text, d));
  const offen = geschieht.map(([m, art]) => ({ t: m * 60, art }));
  for (let s = 0; s < min * 60 && S.step(1); s++) {
    if (p.kmh >= 3) L.sauber++;
    if (offen.length && g.t >= offen[0].t && !g.tv && !g.charging && !g.automat && p.kmh > 30) {
      const { art } = offen.shift();
      if (art === 'rempler') g.onCrash({ type: 'crash', car: { s: p.s + 4.6, len: 4.4, w: 1.9, speed: Math.max(0, p.speed - 4), behavior: 'normal' }, ds: 4.6, dx: 0, lonOverlap: 0.4, latOverlap: 1.5 });
      else if (art === 'siegen') g.navi.overbid(trip.s, 'Prüfstand', 900, g.navi.targets.find((t) => t.special === 'siegen'));
      else {
        // (wie an einer Bake, baustelle.js touch)
        p.damage.scrape('right');
        g.eco.cheer('scrape');
      }
    }
    // (die Simulation lädt den Akku nach jedem Bild wieder voll)
    p.battery = leer && g.t >= leer[0] * 60 && g.t < leer[1] * 60 ? 18 : 100;
    miss();
    if (s % 5) continue;
    BEHAUPTET.forEach(([was, , gilt], i) => {
      let allgemein = null;
      for (const x of SAETZE[i]) {
        const wahr = gilt(L, x);
        allgemein ??= wahr;
        if (!(x.d ? g.dsFits(x.d) : g.fits(x.text)) || (x.grund && !(g.eco.causes[x.dir][x.grund] >= CAUSE_MIN && g.causeTrue(x.grund)))) continue;
        zahl[i].duerfte++;
        ok(wahr, `${wo()}: „${untag(x.text)}“ dürfte jetzt kommen, aber es stimmt nicht: ${was}`);
      }
      zahl[i][allgemein ? 'wahr' : 'falsch']++;
    });
  }
  // (ein Satz ganz am Ende: Seine Zeilen kämen erst nach dem Stream)
  for (const { t, text, z } of zitate) {
    if (t > g.t - 5) continue;
    zitiert++;
    const da = geschrieben.filter((c) => c.t >= t && c.t <= t + 5).map((c) => c.text);
    ok(z.every((l) => da.includes(l)), `${driver} ${seed}, ${uhr(t)}: Sprachstudio „${text}“, aber im Chat steht nicht „${z.find((l) => !da.includes(l))}“`);
  }
  return L;
}

const STREAMS = [
  ['mittel', 31, 40, [[9, 'leitplanke'], [21, 'rempler'], [33, 'rempler']]],
  ['zuegig', 32, 40, [[12, 'siegen'], [14, 'rempler'], [22, 'rempler'], [28, 'leitplanke']], [30, 36]],
  ['gemuetlich', 33, 40, [[17, 'leitplanke'], [30, 'rempler']]],
  ['troedler', 34, 25, [[10, 'rempler'], [18, 'leitplanke']], [5, 9]],
];
for (const [driver, seed, min, geschieht, leer] of STREAMS) {
  const L = fahre(driver, seed, min, geschieht, leer);
  ok(L.beruehrt !== null, `${driver} ${seed}: kein Kratzer in diesem Stream – prüft der Abschnitt noch?`);
}
// … und in jedem Ort, von dem eine Durchsage sagt, dass er gerade dort ist: ein paar Minuten, von dort aus
for (const name of new Set(SAETZE[IM_ORT].map((x) => x.d.ort))) fahre('mittel', 35, 3, [], undefined, places.findIndex((p) => p.name === name));
BEHAUPTET.forEach(([was], i) => {
  const z = zahl[i];
  ok(SAETZE[i].length >= 1 && z.wahr >= 5 && z.falsch >= 5 && z.duerfte >= 5, `„${was}“: ${SAETZE[i].length} Sätze, ${z.wahr} Mal wahr, ${z.falsch} Mal falsch, ${z.duerfte} Mal erlaubt – prüft der Abschnitt noch?`);
  console.log(`  ${was}: ${SAETZE[i].length} Sätze, in ${z.wahr + z.falsch} Augenblicken ${z.duerfte} Mal erlaubt, ${z.kam} Mal gekommen`);
});
// In der Satzpause ist das Studio frei, aber der Gong wartet noch. Ändert sich
// der Betrag, müssen Stimme und Untertitel gemeinsam nachziehen oder ganz schweigen.
for (const [betrag, warte] of [[2112.91, 0], [2000, 0], [1999, 0], [2012.91, 31]]) {
  const { game: g } = makeStream({ seed: 20 });
  Object.assign(g, { t: 100, money: 2012.91, voiceUntil: 0, dsHold: 0 });
  g.studio.reset(50, 60);
  g.studio.mark = 2000;
  let gong = 0;
  const titel = [];
  g.audio.tone = () => gong++;
  g.ui.studio = (s) => (titel.push(s), {});
  const sp = g.speech = new Speech();
  sp.say('Probe.', 'adam');
  sp.current.fertig();
  g.studio.update();
  ok(sp.queue.length === 1 && !gong, 'Kassensturz wartet nicht auf die Satzpause');
  g.t += warte;
  g.money = betrag;
  clearTimeout(sp.satzPause);
  sp.satzPause = null;
  sp.pump();
  const text = sp.current?.text;
  const zahl = Number(/([\d.]+)\s€/.exec(text)?.[1]?.replaceAll('.', ''));
  const passt = betrag >= 2000 && !warte ? titel.length === 1 && text === titel[0] && zahl === Math.floor(betrag) && gong === 2 : !text && !titel.length && !gong;
  ok(passt && !sp.queue.length, `Kasse nach ${warte} s bei ${betrag} €: „${text}“, Titel ${titel}, ${gong} Töne`);
  sp.stopAll();
}
ok(kassen >= 3, `nur ${kassen} Mal ein Kassensturz – prüft der Abschnitt noch?`);

// --- was das Sprachstudio aus dem Chat zitiert oder zählt, steht dort auch --------------------------------------------------
// (Code-Audit 11 R82-A47, 31.12.2026, beim Mitlesen: „Einer jubelt sogar: Bimmel hurra!“, und niemand hatte das geschrieben. In
// 16 Streams zu 24 Minuten nachgezählt: siebenmal von sieben, „Mehrere wollen schon einen Clip.“ neunmal von zehn)
{
  const saetze = [];
  const sammle = (x) => (typeof x === 'string' ? saetze.push(x) : x && typeof x === 'object' && Object.values(x).forEach(sammle));
  sammle(STUDIO);
  // Wer so redet, gibt wieder, was gerade im Chat steht. (Trödeladam ruft der Chat selbst, davon kommt der Anlass, und „Würde
  // ich den Chat nach einer Zahl fragen“ fragt niemanden)
  const WIEDERGABE = /\b([Ee]iner(?! Zahl)|[Jj]emand|Mehrere|Zwei|Die Ersten)\b.*\b(schreibt|fragt|fragen|gefragt|jubelt|schlägt|verteilt|wollen|empfehlen)\b|\bschreibt einer\b|\b(schreiben|sagen) sie\b|\bsteht gerade öfter\b|\bHerzen\b|\bHerz-Counter rastet aus\b|\bGroßbuchstaben\b|\bklatschen sie\b|\bgeklatscht\b|\bAusrufezeichen\b|\bin Zeitlupe\b|\bNeue sind im Chat\b|\bausrichten:/;
  const wieder = saetze.filter((l) => WIEDERGABE.test(l) && !/Trödel/.test(l));
  for (const l of wieder) ok(zitatIn(l).length, `Das Sprachstudio gibt den Chat wieder („${untag(l)}“), aber STUDIO_ZITATE hat dazu keine Zeile`);
  ok(wieder.length >= 30, `nur ${wieder.length} Sätze geben den Chat wieder – sucht der Abschnitt noch?`);
  // … und gesprochen: Je Satz stehen gleich danach seine Zeilen da, jede von einem, der in diesem Stream noch nichts schrieb
  const { game: g, log, step } = makeStream({ driver: DRIVERS.mittel, seed: 36, endless: true, live: true });
  step(20);
  for (const [stueck, ...zeilen] of STUDIO_ZITATE) {
    const roh = saetze.find((l) => l.includes(stueck));
    ok(roh, `STUDIO_ZITATE: Kein Satz des Studios sagt „${stueck}“`);
    for (const l of zeilen) ok([...l].length <= 95 && !l.startsWith('['), `STUDIO_ZITATE: „${l}“ ist zu lang oder hat ein Stichwort`);
    if (!roh) continue;
    const satz = untag(roh).replace('{kmh}', '212').replace('{n}', 'Vier');
    let n0 = -1;
    const studio = g.ui.studio;
    g.ui.studio = (text, d) => (text === satz && (n0 = log.chat.length), studio?.(text, d));
    for (let i = 0; i < 400 && n0 < 0; i++) {
      if (!g.studio.cheer) g.studio.remember(satz, 30, 9);
      step(0.5);
    }
    const vorher = new Set(log.chat.slice(0, Math.max(0, n0)).map((c) => c.name));
    step(4);
    g.ui.studio = studio;
    g.studio.cheer = null;
    const da = n0 < 0 ? [] : log.chat.slice(n0);
    const von = zeilen.map((l) => da.find((c) => c.text === l)?.name);
    ok(n0 >= 0 && von.every(Boolean), `Das Studio sagt „${satz}“, im Chat fehlt: ${zeilen.filter((_, i) => !von[i]).join(' · ')}`);
    ok(new Set(von).size === von.length && !von.some((n) => vorher.has(n)), `„${satz}“: Die Zeilen schrieb nicht je ein anderer, von dem noch nichts kam (${von.join(', ')})`);
  }
  ok(zitiert >= 10, `nur ${zitiert} solche Sätze in den Streams oben – prüft der Abschnitt noch?`);
  console.log(`  Der Chat, wie ihn das Sprachstudio wiedergibt: ${wieder.length} Sätze, ${zitiert} Mal in den Streams gekommen`);
}

if (fails) {
  console.error(`ansagelage-test: ${fails} von ${checks} Prüfungen falsch`);
  process.exit(1);
}
console.log(`ansagelage-test: alles gut (${checks} Prüfungen, ${kassen} Kassenstürze)`);

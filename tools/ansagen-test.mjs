// Prüft die Ansagen, den Chat und die Auktion der Reise ohne Grafik (die zweite Testfahrt des Eigentümers, 20.11.2026):
// - OMI: Der Boardcomputer heißt überall, wo Spieler ihn lesen oder hören, OMI (Texte, Stimmen, Menüs, README, INSIDER,
//   Ladekarte); intern darf er nomi heißen.
// - Streamstart: Nach „Wir sind live.“ sagt Mini Adam „Partypeople!“ in seiner Stimme, der Chat grüßt zurück, die
//   Stimmung ist gut; wer zügig zum Ziel fährt, hebt sie deutlich, wer trödelt, senkt sie (simulierte Streams,
//   tools/stream-sim.mjs).
// - Auktion: Gebote ändern das Ziel nur bis AUKTION.lock Navi-Kilometer vor dem Brunnen, dann fällt der Zuschlag (am
//   Rand, mit Gewinner und Betrag); jedes Gebot steht im Chat und am Rand, jedes neue Ziel, sobald es steht, sagt OMI
//   mit Brunnen und Ort an – mit Bieter und Betrag, auch wenn ein Bieterduell beim schon angesagten Ziel endet.
// - Streamende: Nach jeder Folge öffnet ein Bieterfenster; ob jemand bietet, hängt an der Stimmung, und bietet niemand,
//   ist der Stream vorbei (Abspann 'stream').
// - Zuschauer: Während der Fahrt zeigt das HUD nur die Zahl am 👁 (kein Gesicht, kein Balken, keine Kurve, keine
//   zweite Zahl im Chat-Kopf); der Abspann zeigt die Einschaltquote als Kurve (ui/quotechart.js).
// - Reihenfolge und Stimme: In einer BrunnenTV-Folge spricht OMI genau einmal, Sprachstudio und Durchsagen warten bis
//   danach; was Mini Adam durchs Megafon sagt, sagt er mit seiner Stimme, nie mit OMIs.
// - Trödeladam: Wer lange steht, lange langsam fährt oder eine Runde vertrödelt, den nennt der Chat so – mit Abstand,
//   nur wenn es stimmt, und es kostet ein wenig Stimmung; wer zügig fährt, hört es nie.
// - Ansagen stimmen: Wer im Chat, in einer Durchsage oder im Sprachstudio etwas über den Moment behauptet (Autobahn,
//   Funkloch, Tempo, Regen, Ziel, Gebote), trägt dafür ein Stichwort (game.js FACTS) und kommt nur, wenn es gilt;
//   Funklöcher kommen nie mitten in einer Szene, die linke Spur endet an der Ausfahrt.
// - Neue im Chat: Wer neu ist, stellt sich selbst vor, das Sprachstudio begrüßt nur, wer sich so gemeldet hat, und ein
//   anderer Zuschauer heißt ihn willkommen.
// - Running Gags: mindestens 40 neue Chat-Zeilen aus den stärksten Memes des Streams, jede mit ihrem Anlass (Stichwort
//   oder Ereignis), nichts aus der Sperrliste der Recherche.
// - Handy hochkant: Wo der Mittelbildschirm rechts aus dem Bild ragt, steht seine Akku-Karte als kleine Kopie oben in
//   der zweiten Reihe (statt des Spur-Balkens), sonst nirgends.
import { mainSource, gameSource } from './lib/main-source.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import * as DATA from '../src/data.js';
import { ORT_DURCHSAGEN } from '../src/data-orte-durchsagen.js';
import { ALL as ALLGEMEIN, zurLage } from '../src/game/durchsagen.js';
import { MEME_CHAT } from '../src/data-memes.js';
import { ZUFRIEDEN } from '../src/game/satisfaction.js';
import { SPORT } from '../src/game/rubriken.js';
import { MOOD_START, Economy, CHEER } from '../src/game/economy.js';
import { AUKTION, QUOTE_DT, STILL, TROEDEL, FACTS, REKORD_AIR, untag, fountainIn } from '../src/game/game.js';
import { GRAD_REIN } from '../src/game/parts/stream.js';
import { drawQuote } from '../src/ui/quotechart.js';
import { Speech } from '../src/speech.js';
import { UI } from '../src/ui/ui.js';
import { cockpitParts, HOMES } from '../src/ui/sicht.js';
import { makeStream, DRIVERS, mulberry32 } from './stream-sim.mjs';
import { STUDIO_HOST } from '../src/game/studio.js';
import { checkHost } from './lib/host.mjs';
import { RAIDER } from '../src/game/grosse.js';
import { seitenTausch } from '../src/map/linksverkehr.js';
import { places } from '../src/map/graph.js';
import { fmtEuro } from '../src/util.js';

let fails = 0;
let checks = 0;
const seen = new Map();
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  const n = (seen.get(msg.slice(0, 40)) || 0) + 1;
  seen.set(msg.slice(0, 40), n);
  if (n <= 3) console.error('FEHLER: ' + msg);
}
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
/** So nennt eine Zeile den Rekord vom 06.02.2021 (REKORD_AIR). */
const REKORD_2021 = /\b14 Stunden 36\b|\bvierzehn Stunden (und )?sechsunddreißig\b/;

// --- OMI --------------------------------------------------------------------------------------------------------
{
  // jeder Text aus data.js (Chat, Ansagen, Stimmen, Shop, Abspann …), auch in Listen und Objekten
  const texts = [];
  const walk = (v, depth = 0) => {
    if (depth > 6 || v === null) return;
    if (typeof v === 'string') texts.push(v);
    else if (typeof v === 'function' && v.length === 0) {
      try {
        const r = v();
        if (typeof r === 'string') texts.push(r);
      } catch (e) {
        /* Funktionen mit Pflichtangaben prüft der Quelltext unten */
      }
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, depth + 1));
    else if (typeof v === 'object') Object.values(v).forEach((x) => walk(x, depth + 1));
  };
  walk(DATA);
  ok(texts.length > 1000, `nur ${texts.length} Texte in data.js gefunden`);
  for (const t of texts) ok(!/NOMI/.test(t), `data.js nennt NOMI: „${t.slice(0, 80)}“`);
  // der Moderator heißt im Spiel Walte (Crew-Liste des Eigentümers), nirgends Malte (intern darf er 'malte' heißen)
  for (const t of texts) ok(!/Malte/.test(t), `data.js nennt Malte statt Walte: „${t.slice(0, 80)}“`);
  // Zeichenketten im Quelltext von Spiel, Oberfläche und Cockpit (Kommentare dürfen den alten Namen tragen)
  const files = [
    'src/data.js', 'src/game/game.js', 'src/game/akku.js', 'src/game/parts/spur-wetter.js',
    'src/game/parts/ziel.js', 'src/game/parts/ereignisse.js', 'src/game/parts/stream.js', 'src/ui/ui.js',
    'src/game/studio.js', 'src/ui/menus.js', 'src/ui/first-tips.js', 'src/ui/drive-hint.js', 'src/cockpit/screen.js', 'src/main.js',
    'src/main/bild.js', 'src/main/mimik.js', 'src/main/tipps.js', 'src/main/fahrt.js', 'src/main/pruefstand.js',
    'src/scenes/start.js', 'src/scenes/stop.js', 'src/scenes/tv.js', 'src/world/xxl/charge.js', 'src/game/damage.js',
  ];
  for (const f of files) {
    read(f).split('\n').forEach((line, i) => {
      const code = line.replace(/^\s*(\/\/|\*|\/\*).*$/, '').replace(/\/\/.*$/, '');
      const strings = code.match(/'[^']*'|`[^`]*`|"[^"]*"/g) || [];
      for (const s of strings) ok(!/NOMI/.test(s), `${f}:${i + 1} zeigt NOMI: ${s.slice(0, 80)}`);
      for (const s of strings) ok(!/Malte/.test(s), `${f}:${i + 1} zeigt Malte statt Walte: ${s.slice(0, 80)}`);
    });
  }
  for (const f of ['README.md', 'INSIDER.md', 'docs/index.html']) ok(!/NOMI|Malte/.test(read(f)), `${f} nennt NOMI oder Malte`);
  ok(DATA.VOICES.board.label === 'OMI', `Stimme des Boardcomputers heißt ${DATA.VOICES.board.label}`);
}

// --- Streamstart und Stimmung -------------------------------------------------------------------------------------
{
  ok(DATA.PARTYPEOPLE.say === 'Partypeople!', `Gruß zum Start: ${DATA.PARTYPEOPLE.say}`);
  ok(DATA.VOICES.adam.pitch < 0.6, 'Mini Adams Stimme ist tief');
  const main = mainSource();
  // erst „Wir sind live.“ (Sprachstudio), dann sein Gruß in seiner Stimme mit Untertitel, beides mit Vorrang der Reihe nach
  ok(/function streamStart\(\) \{[\s\S]*?speech\.say\(CHARGE_LINES\.live, game\.studio\.voice\(\), \{ priority: true[\s\S]*?speech\.say\(text, 'adam', \{\s*priority: true[\s\S]*?ui\.adam\(text, /.test(main), 'main.js: „Wir sind live.“ und danach der Gruß in Mini Adams Stimme mit Untertitel');
  ok(/if \(!chargeRun\.hello\) streamStart\(\)/.test(main), 'main.js: ohne Startszene beginnt der Stream beim Losfahren');
  // Zehn Startwerte: Wie stark die Stimmung in zwei, vier Minuten steigt oder fällt, hängt am Zufall (eine geschaffte
  // Sammelaktion hebt sie, eine Spende kommt früher). Je Startwert gilt nur die Richtung, die Stärke gilt für den
  // Schnitt. Bis zur CI-Prüfung vom 08.12.2026 (Befund 1) galten mit drei Startwerten feste Grenzen je Startwert, und
  // fast jede zweite unbeteiligte Änderung am Zufall kippte die Probe.
  const avg = { fast: 0, slow: 0, start: 0 };
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (const seed of seeds) {
    const fast = makeStream({ driver: DRIVERS.zuegig, seed });
    const e0 = fast.game.eco.peek();
    ok(e0.mood === MOOD_START && e0.level >= 3, `Seed ${seed}: Stimmung zum Start ${e0.mood} (Stufe ${e0.level}), soll gut sein`);
    ok(fast.game.zufrieden.value >= ZUFRIEDEN.happy, `Seed ${seed}: Zufriedenheit zum Start ${fast.game.zufrieden.value}`);
    fast.step(5);
    const back = fast.log.chat.filter((c) => DATA.PARTYPEOPLE.chat.includes(c.text));
    ok(back.length >= 3 && back.every((c) => c.t < 4), `Seed ${seed}: Der Chat grüßt ${back.length}× zurück`);
    fast.step(115);
    const m = fast.game.eco.peek().mood;
    ok(m > MOOD_START, `Seed ${seed}: zügig zum nahen Ziel hebt die Stimmung nicht (${m.toFixed(2)})`);
    ok(fast.game.zufrieden.value > ZUFRIEDEN.start + 1, `Seed ${seed}: zügig hebt die Zufriedenheit nicht (${fast.game.zufrieden.value.toFixed(1)})`);
    const slow = makeStream({ driver: DRIVERS.troedler, seed });
    // je Seed: Auf der Fahrt zum ersten Ziel sinkt sie deutlich unter den Start. Wo sie nach 240 s steht, hängt am
    // Zeitpunkt einzelner Ereignisse (eine geschaffte Folge BrunnenTV oder Sammelaktion hebt sie), deshalb gilt der Stand
    // nach 240 s im Schnitt aller Seeds (unten)
    let low = MOOD_START;
    let folge = false;
    for (let t = 0; t < 240; t++) {
      slow.step(1);
      folge = folge || !!slow.game.tv || !!slow.game.over;
      if (!folge) low = Math.min(low, slow.game.eco.peek().mood);
    }
    const ms = slow.game.eco.peek().mood;
    // je Seed: Bis zum ersten Ziel sinkt sie deutlich unter den Start (PR #170), und am Ende steht sie unter dem
    // zügigen Fahrer; wie tief nach 240 s, hängt am Zeitpunkt einzelner Ereignisse (eine geschaffte Sammelaktion oder
    // Folge hebt sie), deshalb gilt die Grenze unter dem Start nach 240 s für den Schnitt aller Seeds (unten)
    ok(low < MOOD_START - 0.1, `Seed ${seed}: Trödeln senkt die Stimmung nicht (bis zum ersten Ziel ${low.toFixed(2)})`);
    ok(ms < m, `Seed ${seed}: Trödeln endet nicht unter zügig (${ms.toFixed(2)} gegen ${m.toFixed(2)})`);
    avg.fast += m / seeds.length;
    avg.slow += ms / seeds.length;
  }
  ok(avg.fast > MOOD_START + 0.1, `zügig zum nahen Ziel hebt die Stimmung im Schnitt nicht deutlich (${avg.fast.toFixed(2)})`);
  ok(avg.slow < MOOD_START - 0.1, `Trödeln senkt die Stimmung im Schnitt nicht genug (${avg.slow.toFixed(2)})`);
  console.log(`  Stimmung: Start ${MOOD_START}, zügig nach 120 s ${avg.fast.toFixed(2)}, Trödler nach 240 s ${avg.slow.toFixed(2)}`);
}

// --- Auktion: 5-km-Regel, Zuschlag, Ansage des neuen Ziels --------------------------------------------------------
{
  ok(fountainIn({ name: 'Würzburg', goal: 'Marktbrunnen, Würzburg' }) === 'Marktbrunnen in Würzburg', 'fountainIn: Brunnen in Ort');
  ok(fountainIn({ name: 'Hanau', goal: 'Brunnen in Hanau' }) === 'Brunnen in Hanau', 'fountainIn: ohne eigenen Namen');
  const sum = { bids: 0, late: 0, zuschlag: 0, cut: 0, arrivals: 0, announced: 0, raus: 0, nachAusfahrt: 0 };
  // die Navi-Durchsage, die zum Zuschlag z („🔨 Zuschlag: Bieter · Betrag · Ort“) gehört
  const naviAnsage = (z, ort) => {
    const [wer, betrag] = (z ? z.text.slice('🔨 Zuschlag: '.length) : ' · ').split(' · ');
    return DATA.fillTemplate(DATA.BOARD.neuesZiel, { wer, betrag, ort });
  };
  // Vier Streams; kam darin kein Zuschlag an der Ausfahrt (abfahrtGenommen), laufen weitere, höchstens bis Keim 12, bis
  // einer kommt – alle Prüfungen gelten für jeden Stream. (Code-Audit 11, R22-A2, 19.12.2026: Ob der Zuschlag an der
  // Ausfahrt fällt oder vorher nach der Zeit oder 5 km vor dem Ziel, hängt am Zufall des Streams: In den Keimen 1–12
  // kam er unter RUETTEL 0 bis 3 in 4, 7, 5 und 8 Streams, unter RUETTEL=2 in keinem der ersten vier – die Untergrenze
  // „mindestens einer“ auf die vier war rot ohne Fehler im Spiel.)
  const laeufe = [['zuegig', 1], ['zuegig', 2], ['mittel', 3], ['mittel', 4]];
  const mehr = [['zuegig', 5], ['zuegig', 6], ['mittel', 7], ['mittel', 8], ['zuegig', 9], ['mittel', 10], ['zuegig', 11], ['mittel', 12]];
  for (let k = 0; k < laeufe.length; k++) {
    const [drv, seed] = laeufe[k];
    const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true });
    const { game, log } = sim;
    const nv = game.navi;
    const bids = [];
    const overbid = nv.overbid.bind(nv);
    // Die Ausfahrt zum Ziel (der Eigentümer am 19.12.2026: „Wenn die Autobahnabfahrt, passend zum Ziel abgefahren
    // wurde, soll das Ziel nicht mehr überboten werden“): Die Probe merkt selbst, ob der Wagen seit dem letzten Gebot auf
    // der Autobahn war und sie verlassen hat, ohne dass der Weg zum Ziel noch eine kennt – dann darf kein Gebot kommen.
    let abSeit = false;
    const raus = () => {
      const T = sim.trip;
      if (!abSeit || !nv.target || T.section.kind === 'ab') return false;
      const P = T.plan();
      return P.done && !P.legs.some((L) => L.s1 > T.s && L.sec.kind === 'ab');
    };
    nv.overbid = (s, bidder, inc, target) => {
      const km = nv.target ? nv.km : Infinity;
      bids.push({ t: game.t, km, phase: game.auction.phase, bidder, target, raus: raus() });
      abSeit = sim.trip.section.kind === 'ab';
      return overbid(s, bidder, inc, target);
    };
    let tv = null;
    const arrivals = [];
    // (25 Minuten: seit dem Ziel-Takt vom 19.12.2026 dauert die erste Runde im Schnitt 7 Minuten, jede weitere 10 bis 20)
    for (let t = 0; t < 1500 && sim.step(1); t++) {
      // (eine Folge unterwegs, etwa am Brunnen eines Zwischenstopps, ist keine Ankunft am Ziel der Runde)
      if (game.tv && !tv && !game.tv.way) arrivals.push({ t: game.t, name: game.tv.name });
      tv = game.tv;
      if (sim.trip.section.kind === 'ab') abSeit = true;
      if (raus()) sum.raus++;
    }
    sum.bids += bids.length;
    for (const b of bids) {
      ok(!b.raus, `${drv} ${seed}: Gebot um ${b.t.toFixed(0)} s, nachdem der Wagen die Ausfahrt zum Ziel genommen hatte`);
      if (b.raus) sum.nachAusfahrt++;
      if (!(b.km > AUKTION.lock) || b.phase !== 'offen') sum.late++;
      ok(b.km > AUKTION.lock && b.phase === 'offen', `${drv} ${seed}: Gebot bei ${b.km.toFixed(1)} km (${b.phase}) um ${b.t.toFixed(0)} s – nach dem Zuschlag`);
    }
    const chips = log.toast.filter((x) => x.key === 'auktion');
    const zs = chips.filter((x) => x.text.startsWith('🔨 Zuschlag: '));
    sum.zuschlag += zs.length;
    ok(chips.length - zs.length === bids.length, `${drv} ${seed}: ${bids.length} Gebote, aber ${chips.length - zs.length} am Rand`);
    const james = log.chat.filter((c) => /bietet .* – neues Ziel: /.test(c.text));
    ok(james.length === bids.length, `${drv} ${seed}: ${bids.length} Gebote, aber ${james.length} im Chat`);
    for (const z of zs) ok(/^🔨 Zuschlag: .+ · [\d.]+\s€ · .+$/.test(z.text) && z.at.target, `${drv} ${seed}: Zuschlag ohne Gewinner, Betrag oder Ziel: ${z.text}`);
    sum.cut += log.chat.filter((c) => c.text.includes('Das Rennen ist entschieden')).length;
    sum.ausfahrt = (sum.ausfahrt || 0) + log.chat.filter((c) => c.text.includes('Die Ausfahrt ist genommen')).length;
    // (nach dem Gedankenstrich geht der Satz klein weiter – Code-Audit 11 R25-M2: „Die Ausfahrt ist genommen – Das Ziel
    // steht fest“; dieselbe Regel im fernziel-test für „Ein Fernziel bekommt den Zuschlag sofort – …“)
    for (const c of log.chat) ok(!/\s–\s(Das|Der|Die|Den|Dem|Ein|Eine|Es|Er|Wir|Ich)\s/.test(c.text), `${drv} ${seed}: Großschreibung nach dem Gedankenstrich: ${c.text}`);
    if (k === laeufe.length - 1 && !sum.ausfahrt && mehr.length) laeufe.push(mehr.shift());
    // jede Ankunft: Vorher fiel der Zuschlag, und OMI hat genau dieses Ziel als neues Ziel angesagt
    for (const a of arrivals) {
      sum.arrivals++;
      const z = zs.filter((x) => x.t < a.t).pop();
      ok(z && z.text.endsWith(' · ' + a.name), `${drv} ${seed}: Ankunft in ${a.name} um ${a.t.toFixed(0)} s ohne Zuschlag dafür`);
      const said = log.speak.filter((x) => x.who === 'navi' && x.t < a.t && x.text.startsWith('Das Naviziel wurde vo')).pop();
      // … mit dem, der den Zuschlag bekam, und seinem Gebot – auch wenn ein Rennen bei dem Ziel endete, das schon
      // angesagt war (Entscheidung des Eigentümers 19.12.2026: „Ja, mit neuem Bieter und Betrag“)
      const ok2 = said && said.text === naviAnsage(z, a.name) && said.label === 'Navi-Durchsage';
      if (ok2) sum.announced++;
      ok(ok2, `${drv} ${seed}: Ankunft in ${a.name} nach „${z ? z.text : '–'}“, aber OMI sagte zuletzt „${said ? said.text : '–'}“`);
    }
  }
  ok(sum.zuschlag >= 6 && sum.arrivals >= 4 && sum.raus >= 60, `Auktion zu wenig geprüft: ${sum.zuschlag} Zuschläge, ${sum.arrivals} Ankünfte, ${sum.raus} s hinter der Ausfahrt zum Ziel`);
  ok(sum.ausfahrt >= 1, `Nur ${sum.ausfahrt} Zuschläge an der Ausfahrt in ${laeufe.length} Streams`);
  console.log(`  Auktion: ${laeufe.length} Streams, ${sum.bids} Gebote, alle mehr als ${AUKTION.lock} km vor dem Ziel (${sum.late} zu spät), ${sum.nachAusfahrt} nach der Ausfahrt zum Ziel (${sum.raus} s dahinter beobachtet) · ${sum.zuschlag} Zuschläge (${sum.ausfahrt} an der Ausfahrt, ${sum.cut} beendeten ein Rennen) · ${sum.arrivals} Ankünfte, ${sum.announced} mit der Navi-Durchsage „Das Naviziel wurde von … umgestellt für … Das neue Ziel lautet <Ort>.“`);
}

// --- Bieterduell endet beim Ziel, das schon angesagt war ------------------------------------------------------------
// Fordert jemand den, der vorn liegt, zum Duell heraus und behält der am Ende sein Ziel, hat das Ziel einen neuen
// Betrag (oder, wenn Mini Adam vorn lag, einen neuen Bieter): OMI sagt es noch einmal an, genau einmal, mit dem
// Gewinner und seinem Gebot, auch nicht ein zweites Mal beim Zuschlag (Entscheidung des Eigentümers 19.12.2026, „Ja,
// mit neuem Bieter und Betrag“; Audit 11 R12, Frage F1: bis dahin blieb die Durchsage mit dem alten Betrag die letzte).
// Gespielt mit dem echten changeNavi: ein Duell mit 2 bis 7 Geboten – bei gerader Zahl hat der Halter das letzte.
{
  let tried = 0;
  const done = [];
  for (let seed = 1; seed <= 12 && done.length < 6; seed++) {
    const n = 2 + (seed % 6);
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const { game, log } = sim;
    const nv = game.navi;
    // bis das erste Ziel angesagt ist und der Wagen frei fährt (kein Zuschlag, keine Szene, keine Überfahrt)
    const ansagen = () => log.speak.filter((x) => x.who === 'navi' && x.text.startsWith('Das Naviziel wurde vo'));
    const angesagt = () => ansagen().pop()?.text.endsWith(' Das neue Ziel lautet ' + nv.target.name + '.');
    const ready = () => game.auction.phase === 'offen' && nv.target && !nv.stopping && !nv.crossingLocked && !game.tv && !game.charging && nv.km > AUKTION.lock + 3 && game.t > game.naviSaidT + 8 && angesagt();
    for (let t = 0; t < 300 && !ready(); t++) sim.step(1);
    if (!ready()) continue;
    tried++;
    const held = nv.target;
    const vorher = ansagen().length;
    // das Duell: erst der Herausforderer, dann der Halter, im Wechsel; danach ein ruhiges Gebot (Pause über 6 s)
    game.bidPlan = { kind: 'duel', first: true, increment: 20, delay: 0 };
    game.eco.bids.duel = n - 1;
    game.eco.bids.chaos = 0;
    game.eco.bids.bontana = 0;
    for (let i = 0; i < n; i++) game.changeNavi(false);
    ok(game.bidPlan.delay > 6, `Duell (Seed ${seed}): nach dem letzten Gebot keine Ruhe (${game.bidPlan.delay.toFixed(1)} s)`);
    game.T.bid = 999;
    const t0 = game.t;
    sim.step(10);
    const wer = nv.bidder;
    const soll = DATA.fillTemplate(DATA.BOARD.neuesZiel, { wer, betrag: fmtEuro(nv.gebot), ort: nv.target.name });
    const neu = ansagen().slice(vorher);
    ok(neu.length === 1 && neu[0].text === soll && neu[0].t >= t0, `Duell (Seed ${seed}, ${n} Gebote, ${nv.target === held ? 'Halter behält ' : 'Herausforderer holt '}${nv.target.name}): OMI sagte ${neu.length}-mal an (${neu.map((x) => '„' + x.text + '“').join(', ') || '–'}), erwartet „${soll}“`);
    // der Zuschlag gleich danach: dieselbe Durchsage nicht noch einmal
    const bisher = ansagen().length;
    game.zuschlag();
    sim.step(6);
    ok(ansagen().length === bisher, `Duell (Seed ${seed}): Der Zuschlag sagte dasselbe Ziel noch einmal an`);
    done.push(`${n} Gebote, ${nv.target === held ? 'Halter' : 'Herausforderer'} ${wer} ${fmtEuro(nv.gebot)}`);
  }
  ok(tried >= 6 && done.some((d) => d.includes('Halter')) && done.some((d) => d.includes('Herausforderer')), `Duell beim angesagten Ziel zu wenig geprüft: ${tried} Streams (${done.join(' · ')})`);
  console.log(`  Duell beim angesagten Ziel: ${done.length} Duelle, jedes Ende mit der Durchsage von Gewinner und Betrag, keine doppelt (${done.join(' · ')})`);
}

// --- Glücksrad und Zuschlag: Es bleibt beim letzten echten Bieter ------------------------------------------------------
// Das Glücksrad setzt ein Ziel ohne Gebot; das führende Gebot bleibt mit seinem Bieter und Betrag. Navi-Zeile und
// Mittelbildschirm (navi.bidder, gebotText), der Zuschlag am Rand und bei James nennen danach den letzten echten Bieter
// mit seinem Betrag (samt einem Cent mehr), nie den Spender des Rads; OMI nennt den Spender nur in der Durchsage des
// Rads, ohne Betrag, und sagt beim Zuschlag nichts mehr an (Entscheidung des Eigentümers 19.12.2026 auf Code-Audit 11
// R26, Frage 1: „der letzte echte Bieter mit seinem Betrag“ – R27-G-Antwort-f; bis dahin „🔨 Zuschlag: <Spender> ·
// 110 €“, obwohl er nur fürs Rad gespendet hatte).
// Gebaut im echten Stream: Sobald ein Ziel angesagt ist und frei gefahren wird, dreht das echte Glücksrad (memes.js
// updateRad, bis zum Stehen vorgespult), in jedem zweiten Stream nach einem Cent mehr des Bieters; dann der Zuschlag.
{
  const { RAD, jeGeboten } = await import('../src/game/gluecksrad.js');
  const { vielfahrer, radFaellig, radLaeuftAus } = await import('./lib/gluecksrad.mjs');
  const done = [];
  let tried = 0;
  for (let seed = 21; seed <= 34 && done.length < 4; seed++) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const { game, log } = sim;
    const nv = game.navi;
    const m = game.memes;
    vielfahrer(game);
    const ansagen = () => log.speak.filter((x) => x.who === 'navi' && x.text.startsWith('Das Naviziel wurde vo'));
    // (und, wie das Rad es seit dem 22.12.2026 verlangt: nicht im Auftakt der Runde, nicht kurz vor dem Zuschlag, keine
    // Ausfahrt in den nächsten 1.500 m, genug Orte in der Auswahl)
    const ready = () => game.auction.phase === 'offen' && nv.target && !nv.stopping && !nv.crossingLocked && !game.crossWas && !game.tv && !game.charging && !game.automat && !game.zwVote && !game.siegenGegen
      && !nv.opening && !(game.funkloch > 0) && !game.duellLaeuft() && nv.bid >= RAD.minBid && nv.km > AUKTION.lock + 3 && nv.driveSecs() >= RAD.drive && game.taktRest() > 330 && !((nv.trip.nextExit() || {}).dist < 1500)
      && game.t > game.naviSaidT + 8 && m.radOrte(jeGeboten(game.save)).length >= RAD.felder[0];
    for (let t = 0; t < 900 && !ready(); t++) sim.step(1);
    if (!ready()) continue;
    tried++;
    // (bis zum Zuschlag bietet niemand mehr: kein Rennen, das nächste Gebot ruht – geprüft wird, was das Rad hinterlässt)
    game.eco.bids.chaos = 0;
    game.eco.bids.duel = 0;
    game.eco.bids.bontana = 0;
    game.bidPlan = { ...game.bidPlan, kind: 'step', first: false };
    game.T.bid = 999;
    const cent = done.length % 2 === 1;
    if (cent) {
      ok(game.centMehr(nv.bidder, nv.target), `Glücksrad (Keim ${seed}): kein Cent mehr möglich`);
      sim.step(9);
      if (!ready()) continue;
    }
    const wer = nv.bidder;
    const betrag = nv.gebotText;
    // (das Gebot des Bieters steht so bei James: „<wer> bietet <betrag> – neues Ziel: …“)
    const geboten = log.chat.filter((c) => c.bot === 'james' && / bietet .* – neues Ziel: /.test(c.text)).pop();
    ok(geboten && geboten.text.startsWith(`${wer} bietet ${betrag} – `), `Glücksrad (Keim ${seed}): Das führende Gebot ist nicht das letzte bei James (${wer} ${betrag}; James: ${geboten && geboten.text})`);
    // das echte Rad: fällig (das nächste Gebot nicht gleich), es beginnt, dann bis zum Stehen vorgespult
    game.T.bid = 30;
    m.live = true;
    const r = radFaellig(game);
    ok(!!r, `Glücksrad (Keim ${seed}): Das Rad beginnt nicht`);
    if (!r) continue;
    const spender = r.name;
    // (der Chat heißt immer wieder gleich: Spendet zufällig der Bieter selbst fürs Rad, unterscheidet hier nichts die zwei)
    if (spender === wer) continue;
    const vorher = ansagen().length;
    radLaeuftAus(game);
    m.updateRad();
    m.live = false;
    game.T.bid = 999;
    const ziel = nv.target;
    ok(ziel === r.win, `Glücksrad (Keim ${seed}): Das Rad setzte ${ziel && ziel.name} statt ${r.win.name} (Spender ${spender}, Bieter ${wer})`);
    // Navi-Zeile und Mittelbildschirm: der letzte echte Bieter mit seinem Betrag
    ok(nv.bidder === wer && nv.gebotText === betrag && nv.screen().bidder === wer && nv.screen().bid === betrag, `Glücksrad (Keim ${seed}): Navi nennt nach dem Rad „Gebot ${nv.gebotText} von ${nv.bidder}“ (Mittelbildschirm ${nv.screen().bidder}), zuletzt geboten hatte ${wer} ${betrag}`);
    sim.step(6);
    // OMI: die Durchsage des Rads mit dem Spender, ohne Betrag
    const radAnsage = DATA.fillTemplate(DATA.BOARD.neuesZielOhneBetrag, { wer: spender, ort: ziel.name });
    const neu = ansagen().slice(vorher);
    ok(neu.length === 1 && neu[0].text === radAnsage, `Glücksrad (Keim ${seed}): OMI sagte ${neu.map((x) => '„' + x.text + '“').join(', ') || 'nichts'}, erwartet „${radAnsage}“`);
    // der Zuschlag: am Rand und bei James der letzte echte Bieter mit seinem Betrag; OMI sagt nichts mehr an
    const t0 = game.t;
    const bisher = ansagen().length;
    game.zuschlag();
    sim.step(6);
    const z = log.toast.filter((x) => x.key === 'auktion' && x.t >= t0 && x.text.startsWith('🔨 Zuschlag: ')).pop();
    const j = log.chat.filter((c) => c.bot === 'james' && c.t >= t0 && c.text.startsWith('Zuschlag für ')).pop();
    ok(z && z.text === `🔨 Zuschlag: ${wer} · ${betrag} · ${ziel.name}`, `Glücksrad (Keim ${seed}): Zuschlag am Rand „${z && z.text}“, erwartet ${wer} · ${betrag}`);
    ok(j && j.text.startsWith(`Zuschlag für ${wer}: ${betrag}!`), `Glücksrad (Keim ${seed}): James „${j && j.text}“, erwartet „Zuschlag für ${wer}: ${betrag}!“`);
    ok(ansagen().length === bisher, `Glücksrad (Keim ${seed}): Der Zuschlag sagte noch einmal an: ${ansagen().slice(bisher).map((x) => x.text).join(' | ')}`);
    // nirgends (Rand, Chat, Sprache) steht der Spender als Bieter oder mit einem Gebot
    const alsBieter = [...log.toast, ...log.chat, ...log.speak].filter((x) => x.t >= t0 - 12 && x.text.includes(spender) && /Zuschlag|Gebot|bietet|umgestellt für/.test(x.text));
    ok(!alsBieter.length, `Glücksrad (Keim ${seed}): Der Spender ${spender} steht als Bieter da: ${alsBieter.map((x) => x.text).join(' | ')}`);
    done.push(`Keim ${seed}: Rad von ${spender} → ${ziel.name}, Zuschlag ${wer} ${betrag}`);
  }
  ok(done.length >= 4 && done.some((d) => /,\d\d\s€$/.test(d)), `Glücksrad und Zuschlag zu wenig geprüft: ${tried} Streams (${done.join(' · ')})`);
  console.log(`  Glücksrad und Zuschlag: ${done.join(' · ')}`);
}

// --- „Das Rennen ist entschieden“ nur über ein Rennen, das schon lief -----------------------------------------------
// Der Zuschlag beendet ein laufendes Rennen (Chaos, Duell, BontanaBack), und James sagt es. bidPlan ist das nächste
// Gebot: Steht ein Rennen erst bevor (first), war noch kein Gebot davon zu sehen – dann kein Wort von einem Rennen
// (Code-Audit 11 R20-D1, 19.12.2026: 10 von 29 Zuschlägen in 8 Streams sagten es, alle vor dem ersten Gebot des
// Rennens; seit dem Ziel-Takt fällt der Zuschlag oft lange nach dem letzten Gebot, auch beim Fernziel gleich nach ihm).
// Jede Art Rennen, bevorstehend und laufend, mit dem echten changeNavi und zuschlag; dazu jeder Zuschlag im Stream.
{
  const rennen = (g, n0) => g.log.chat.slice(n0).some((c) => /^Zuschlag für /.test(c.text) && c.text.includes('Das Rennen ist entschieden'));
  const faelle = [];
  for (const kind of ['duel', 'bontana', 'chaos']) {
    for (const lief of [false, true]) {
      const sim = makeStream({ driver: DRIVERS.zuegig, seed: 5, endless: true });
      const { game } = sim;
      const nv = game.navi;
      for (let t = 0; t < 300 && !(game.auction.phase === 'offen' && nv.target && !nv.crossingLocked && nv.km > AUKTION.lock + 3); t++) sim.step(1);
      game.eco.bids.duel = game.eco.bids.bontana = game.eco.bids.chaos = 0;
      // das erste Gebot des Rennens steht bevor (so plant es nextBid: first, die übrigen in eco.bids)
      game.bidPlan = { kind, first: true, increment: 20, delay: 0 };
      game.eco.bids[kind] = 3;
      // … und fällt (lief): danach plant nextBid sein zweites
      if (lief) game.changeNavi(false);
      const n0 = sim.log.chat.length;
      game.zuschlag();
      const r = rennen(sim, n0);
      faelle.push(`${kind} ${lief ? 'läuft' : 'bevor'}: ${r ? 'Rennen' : '–'}`);
      ok(r === lief, `Zuschlag, ${kind} ${lief ? 'nach seinem ersten Gebot' : 'vor seinem ersten Gebot'}: James ${r ? 'sagt' : 'sagt nicht'} „Das Rennen ist entschieden“`);
    }
  }
  // Im Stream: jeder Zuschlag, wie er fällt – und in jedem Stream einer, den die Prüfung selbst auslöst, sobald der
  // Stream (nextBid) zum ersten Mal ein Rennen ansetzt, dessen erstes Gebot noch nicht fiel. Wie oft der Zuschlag von
  // selbst in diesen Moment fällt, hängt am Zufall: nach dem Zusammenführen mit main (Taktgeber G2, 19.12.2026) in
  // diesen vier Streams 2 von 12 Zuschlägen, unter RUETTEL=1 bis 3 6, 4 und 4 – die Untergrenze 3 darauf schlug nach
  // einer unbeteiligten Änderung an (Code-Audit 11 R21-T1).
  // Der ausgelöste Fall dagegen kommt in jedem Stream, der ein Rennen ansetzt, mit dem echten Plan von nextBid samt
  // den Geboten in eco.bids, die cutRace mitzählt.
  const RENNEN = ['duel', 'bontana', 'chaos'];
  let n = 0;
  let bevor = 0;
  const ausgeloest = [];
  // (setzt ein Stream auch in einer Stunde kein Rennen an, kommt der nächste Keim dazu, bis vier es taten: Ob einer es
  // tut, hängt am Zufall der Gebote – mit PR 277 blieb Keim 7 ohne)
  for (const seed of [1, 2, 7, 8, 3, 4, 5, 6, 9, 10]) {
    if (ausgeloest.length >= 4) break;
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const g = sim.game;
    const z = g.zuschlag.bind(g);
    g.zuschlag = (...a) => {
      const first = !!g.bidPlan.first && RENNEN.includes(g.bidPlan.kind);
      const n0 = sim.log.chat.length;
      z(...a);
      n++;
      if (first) bevor++;
      if (first) ok(!rennen(sim, n0), `Keim ${seed}, ${g.t.toFixed(0)} s: Zuschlag vor dem ersten Gebot eines ${g.bidPlan.kind}, aber James sagt „Das Rennen ist entschieden“`);
    };
    let selbst = '';
    // (30 Minuten jeden Zuschlag; hat der Stream bis dahin kein Rennen angesetzt, fährt er weiter, bis er eins ansetzt –
    // unter RUETTEL=3 Keim 2)
    for (let t = 0; (t < 1800 || (!selbst && t < 3600)) && sim.step(1); t++) {
      if (selbst || g.auction.phase !== 'offen' || !g.navi.target || !g.bidPlan.first || !RENNEN.includes(g.bidPlan.kind)) continue;
      selbst = `Keim ${seed} ${g.bidPlan.kind} nach ${Math.round(g.t)} s`;
      const vor = bevor;
      g.zuschlag();
      ok(bevor === vor + 1, `Keim ${seed}: der ausgelöste Zuschlag zählt nicht als Zuschlag vor dem ersten Gebot`);
    }
    if (selbst) ausgeloest.push(selbst);
  }
  ok(ausgeloest.length === 4, `Rennen vor dem Zuschlag zu wenig geprüft: nur ${ausgeloest.length} Streams (von 10 Keimen) setzten in einer Stunde ein Rennen an (${ausgeloest.join(' · ')})`);
  console.log(`  „Das Rennen ist entschieden“: ${faelle.join(' · ')}; im Stream ${bevor} von ${n} Zuschlägen vor dem ersten Gebot eines Rennens geprüft, davon ausgelöst: ${ausgeloest.join(' · ')}`);
}

// --- Bieterfenster und Streamende --------------------------------------------------------------------------------
{
  const pct = (x) => (100 * x).toFixed(0) + ' %';
  const eco = new Economy({ seed: 5 });
  const none = (m) => {
    eco.poke(m);
    let n = 0;
    for (let i = 0; i < 2000; i++) {
      let bid = false;
      for (let t = 0; t < AUKTION.window && !bid; t += 1 / 30) bid = eco.windowBid(1 / 30);
      if (!bid) n++;
    }
    return n / 2000;
  };
  const [p8, p5, p3, p1] = [0.8, 0.5, 0.3, 0.1].map(none);
  ok(p8 < 0.03 && p5 > 0.05 && p5 < 0.14 && p3 > 0.15 && p1 > p3 && p3 > p5 && p5 > p8, `Bieterfenster: niemand bietet bei 0,8 ${pct(p8)}, 0,5 ${pct(p5)}, 0,3 ${pct(p3)}, 0,1 ${pct(p1)}`);
  {
    // (am Abspann selbst geprüft, nicht am Quelltext: Audit 3, Befund 10)
    const { renderAbspann, overAus } = await import('./lib/abspann.mjs');
    const a = renderAbspann(await overAus({ reason: 'stream' }));
    ok(a.nodes.some((n) => n.tag === 'h2' && n.textContent === 'Keine Gebote mehr'), `Abspann für das Streamende ohne Gebot: ${a.nodes.find((n) => n.tag === 'h2')?.textContent}`);
  }

  // nach der ersten Folge bietet niemand: Das Fenster läuft ab, James und der Chat verabschieden sich, OMI sagt Gute Nacht
  const sim = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: false });
  const { game, log } = sim;
  game.eco.windowBid = () => false;
  let opened = -1;
  let shown = '';
  let bar = '';
  let bidsAfter = 0;
  const overbid = game.navi.overbid.bind(game.navi);
  game.navi.overbid = (...a) => (opened >= 0 && bidsAfter++, overbid(...a));
  while (game.t < 900 && sim.step(0.5)) {
    if (game.auction.phase === 'fenster' && opened < 0) opened = game.t;
    if (opened >= 0 && !shown && game.t - opened > 6) [shown, bar] = [game.navi.waitLine, game.navi.screen().bar];
  }
  const after = (c) => c.t >= opened - 0.6;
  ok(game.over && game.over.reason === 'stream', `Ohne Gebot endet der Stream nicht (${game.over ? game.over.reason : 'läuft noch'})`);
  ok(opened > 0 && game.t - opened >= AUKTION.window && game.t - opened < AUKTION.window + 12, `Streamende ${(game.t - opened).toFixed(1)} s nach dem Öffnen des Fensters`);
  ok(/Gebote noch \d+ s/.test(shown) && /noch \d+ s für Gebote/.test(bar), `Navi-Zeile und Balken zählen das Fenster nicht: „${shown}“ / „${bar}“`);
  ok(bidsAfter === 0, `${bidsAfter} Gebote im Fenster, obwohl niemand bieten sollte`);
  ok(log.chat.some((c) => after(c) && c.text.startsWith('Neue Runde!')), 'James eröffnet das Bieterfenster nicht');
  ok(log.chat.some((c) => after(c) && (DATA.CHAT.fensterBald.includes(c.text) || DATA.CHAT.fensterStill.includes(c.text))), 'Der Chat meldet sich vor dem Ende des Fensters nicht');
  ok(log.chat.some((c) => after(c) && c.text.startsWith('Keine Gebote mehr')), 'James sagt das Streamende nicht an');
  ok(log.chat.some((c) => after(c) && DATA.CHAT.streamEnde.includes(c.text)), 'Der Chat verabschiedet sich nicht');
  // das Sprachstudio sagt es durch, groß wie die Navi-Durchsage (Besitzer, 29.11.2026), und der Abspann wartet darauf
  const durch = log.speak.find((x) => x.label === 'Sprachstudio-Durchsage' && x.text === DATA.STUDIO.keineGebote);
  ok(durch && game.t - durch.t >= DATA.STUDIO.keineGebote.length / 14, `Das Sprachstudio sagt „Keine Gebote mehr“ nicht durch, oder der Abspann kommt vorher (${durch && (game.t - durch.t).toFixed(1)} s)`);
  ok(log.speak.some((x) => x.who === 'nomi' && /^(Gute Nacht|Tschüss), Chat!$/.test(x.text)), 'OMI sagt zum Streamende nichts');

  // … und wenn jemand nach 7 s bietet, geht die Runde weiter
  const sim2 = makeStream({ driver: DRIVERS.zuegig, seed: 1 });
  sim2.game.eco.windowBid = () => sim2.game.t >= sim2.game.auction.until - AUKTION.window + 7;
  let open2 = -1;
  let bidT = -1;
  const ob2 = sim2.game.navi.overbid.bind(sim2.game.navi);
  sim2.game.navi.overbid = (...a) => (open2 >= 0 && bidT < 0 && (bidT = sim2.game.t), ob2(...a));
  while (sim2.game.t < 900 && sim2.step(0.5) && !(open2 >= 0 && sim2.game.t > open2 + AUKTION.window + 10)) {
    if (sim2.game.auction.phase === 'fenster' && open2 < 0) open2 = sim2.game.t;
  }
  ok(!sim2.game.over && bidT > 0 && Math.abs(bidT - open2 - 7) < 0.6 && sim2.game.navi.target && sim2.game.navi.window === 0, `Gebot im Fenster: nach ${(bidT - open2).toFixed(1)} s, Stream ${sim2.game.over ? 'vorbei' : 'läuft'}`);
  // … und in einer Szene am Wegrand wartet es: Der Stream endete mitten im Mitleidskauf (Spieler-Probe, 29.12.2026)
  for (const [szene, ab, dauer] of [['automat', 3, 40], ['automat', 20, 15], ['charging', 10, 60]]) {
    const s3 = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: false });
    const g3 = s3.game;
    let [offen, gefragt] = [-1, 0];
    const inSzene = () => offen >= 0 && g3.t > offen + ab && g3.t <= offen + ab + dauer;
    const echt = g3.updateNavi.bind(g3);
    // (nur für die Uhr der Gebote steht der Wagen in der Szene, der Rest des Spiels fährt weiter)
    g3.updateNavi = (...a) => {
      const eigen = Object.getOwnPropertyDescriptor(g3, szene);
      if (inSzene()) Object.defineProperty(g3, szene, { value: {}, configurable: true });
      echt(...a);
      if (inSzene()) eigen ? Object.defineProperty(g3, szene, eigen) : delete g3[szene];
    };
    g3.eco.windowBid = () => (inSzene() && g3.t > offen + AUKTION.window && gefragt++, false);
    while (g3.t < 1000 && s3.step(0.5)) if (g3.auction.phase === 'fenster' && offen < 0) offen = g3.t;
    const schluss = s3.log.chat.find((c) => c.t > offen && c.text.startsWith('Keine Gebote mehr'))?.t - offen;
    const letzte = s3.log.chat.find((c) => c.t > offen && (DATA.CHAT.fensterBald.includes(c.text) || DATA.CHAT.fensterStill.includes(c.text)))?.t - offen;
    const rest = Math.min(AUKTION.warn, AUKTION.window - ab);
    ok(Math.abs(schluss - (ab + dauer + rest)) < 1.5, `Bieterfenster, Szene ${szene} von Sekunde ${ab} an ${dauer} s: Der Stream endet nach ${schluss?.toFixed(1)} s statt nach ${ab + dauer + rest}`);
    ok(!gefragt && !(letzte > ab && letzte < ab + dauer), `Bieterfenster, Szene ${szene}: in der Szene ${gefragt} Mal gewürfelt, der Chat mahnt nach ${letzte?.toFixed(1)} s`);
  }
  console.log(`  Bieterfenster ${AUKTION.window} s: niemand bietet bei Stimmung 0,8 ${pct(p8)} · 0,5 ${pct(p5)} · 0,3 ${pct(p3)} · 0,1 ${pct(p1)}; ohne Gebot endet der Stream ${(game.t - opened).toFixed(1)} s nach dem Öffnen`);
}

// --- Eine Zuschauerzahl, die Einschaltquote im Abspann --------------------------------------------------------------
{
  const ui = read('src/ui/ui.js');
  ok(/'👁 ' \+ fmtNum\(Math\.round\(g\.viewers\)\)/.test(ui), 'HUD: Zuschauerzahl am 👁 fehlt');
  ok(!/chatCount|chat-count|chatMood|Zuschauer'/.test(ui), 'HUD: eine zweite Zuschauerzahl oder die Stimmung im Chat-Kopf');
  ok(!/chat-count|chat-mood/.test(read('docs/style.css')), 'style.css: Reste von Zuschauerzahl oder Stimmung im Chat-Kopf');
  const sim = makeStream({ driver: DRIVERS.zuegig, seed: 2 });
  sim.step(300);
  const q = sim.game.quote;
  ok(Math.abs(q.v.length - 300 / QUOTE_DT) <= 2 && q.v.every((v) => v > 0), `Einschaltquote: ${q.v.length} Werte in 300 s`);
  ok(q.tv.length === sim.game.stats.brunnenTV && q.tv.every((e) => e.t > 0 && e.n > 0), 'Einschaltquote: Folgen fehlen');
  sim.game.end('quit');
  const o = sim.game.over.quote;
  // (die Achse in Sendezeit wie die Abrechnung, je Wert seine Sendezeit; Audit 9, Befund ZA2/ZT5)
  ok(o && o.v.length === q.v.length + 1 && o.a.length === o.v.length && o.t === sim.game.airtime && o.t === sim.game.over.air, 'Abspann ohne Einschaltquote');
  // gezeichnet mit einer Leinwand zum Mitschreiben (Node hat keine): Kurve, Folgen, Spitze
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => calls.push([k, ...a])), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.Path2D = class {
    moveTo() {}
    lineTo() {}
    closePath() {}
  };
  const peak = drawQuote({ getContext: () => ctx }, o, 640, 170, 2);
  ok(peak.v === Math.max(...o.v), `Einschaltquote: Spitze ${peak.v}, höchster Wert ${Math.max(...o.v)}`);
  ok(calls.some((c) => c[0] === 'fillText' && /^Spitze /.test(c[1])) && calls.filter((c) => c[0] === 'arc').length >= o.tv.length + 1, 'Einschaltquote: Spitze oder Folgen nicht gezeichnet');
  // die Zeitachse: kurze Sendungen sekundengenau (sonst „0:00“ an beiden Enden), lange in Minuten und Stunden
  const axis = (t) => {
    calls.length = 0;
    drawQuote({ getContext: () => ctx }, { dt: QUOTE_DT, v: [240, 300, 410, 463], tv: [], t }, 640, 170, 2);
    return calls.filter((c) => c[0] === 'fillText' && /^\d/.test(c[1]) && c[3] === 170 - 8).map((c) => c[1]).join(' ');
  };
  const axes = [28, 83, 300, 1500, 4500].map(axis);
  ok(axes.join(' | ') === '0:00 0:28 | 0:00 1:23 | 0:00 5:00 | 0:00 13 min 25 min | 0:00 38 min 1:15 h', `Einschaltquote: Zeitachse ${axes.join(' | ')}`);
  {
    const { renderAbspann, overAus } = await import('./lib/abspann.mjs');
    const over = await overAus({ secs: 180 });
    const box = renderAbspann(over).nodes.find((n) => n.classList.contains('over-quote'));
    ok(over.quote.v.length > 1 && box && box.textContent.startsWith('Einschaltquote') && box.kids.some((k) => k.kids.some((c) => c.tag === 'canvas')), 'Abspann zeigt die Einschaltquote nicht');
  }
  console.log(`  Zuschauer: eine Zahl am 👁 · Einschaltquote ${o.v.length} Werte, Spitze ${peak.v}, ${o.tv.length} Folgen markiert · Zeitachse ${axes.join(' | ')}`);
}

// --- Reihenfolge und Stimme rund um BrunnenTV ---------------------------------------------------------------------
/**
 * Schreibt die Folgen eines Streams mit, wie die Sprachausgabe sie sieht: von speech.episode(true) bis
 * speech.episode(false) (parts/ziel.js), mit den Stellen in log.speak und log.say. Was davor im Log steht, sprach vor
 * der Folge, auch im selben Bild: Im Spiel endet so ein Satz beim Beginn der Folge höflich und kommt, wenn er wichtig
 * ist, nach ihr ganz wieder (speech.js episode, geprüft in laden2-test). (Rüttel-Probe 17.12.2026: Mit Verschiebung 1
 * begann OMIs „Regen erkannt“ mit Saat 5 im Bild, in dem die Folge begann, kurz vor ihr. Das Fenster nach der Uhr, ab
 * 0,05 s vor dem Ende des halben Sekundenschritts, in dem die Folge begann, zählte ihn mit.)
 */
function folgenMitschreiben(game, log, seed, episodes) {
  let tv = null;
  game.speech.episode = (on) => {
    if (on) tv = { seed, t0: game.t, an: !!game.tv, speak: log.speak.length, say: log.say.length };
    else if (tv) {
      episodes.push({ ...tv, t1: game.t, aus: !game.tv, speakEnd: log.speak.length, sayEnd: log.say.length });
      tv = null;
    }
  };
}
{
  const episodes = [];
  for (const seed of [1, 3, 5]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const { game, log } = sim;
    folgenMitschreiben(game, log, seed, episodes);
    for (let t = 0; t < 1500 && episodes.filter((e) => e.seed === seed).length < 2; t += 0.5) sim.step(0.5);
    for (const e of episodes.filter((x) => x.seed === seed)) {
      ok(e.an && e.aus, `Seed ${seed}, Folge um ${e.t0.toFixed(0)} s: Die Sprachausgabe hört Beginn oder Ende nicht mit der Folge`);
      const spoken = log.speak.slice(e.speak, e.speakEnd);
      const said = log.say.slice(e.say, e.sayEnd);
      const omi = spoken.filter((x) => x.who === 'nomi');
      ok(omi.length === 1, `Seed ${seed}, Folge um ${e.t0.toFixed(0)} s: OMI ${omi.length}× (${omi.map((x) => x.text).join(' | ')})`);
      ok(!spoken.some((x) => x.who === 'studio' || x.who === 'durchsage'), `Seed ${seed}, Folge um ${e.t0.toFixed(0)} s: ${spoken.filter((x) => x.who === 'studio' || x.who === 'durchsage').map((x) => x.who + ': ' + x.text).join(' | ')}`);
      // (einzige andere Stimme: der Sportreporter der Rubrik BrunnenTV Sport, rubriken.js SPORT)
      const reporter = (x) => SPORT.fragen.includes(x.text.replace(/^»|«$/g, ''));
      ok(spoken.filter((x) => x.who === 'megafon').every((x) => x.label === DATA.SCHOENNBRUN.label), `Seed ${seed}: ein fremder Megafon-Satz in der Folge`);
      ok(said.every((x) => ['adam', 'brunnen', 'board'].includes(x.voice) || (x.voice === SPORT.stimme && reporter(x))), `Seed ${seed}: in der Folge spricht ${said.map((x) => x.voice).join(', ')}`);
    }
    // was Mini Adam durchs Megafon sagt (Folge, Wunsch, Taste H), spricht er selbst
    const mega = new Set(log.speak.filter((x) => x.who === 'megafon').map((x) => x.text.replace(/^»|«$/g, '')));
    const voices = log.say.filter((x) => (mega.has(x.text) && !SPORT.fragen.includes(x.text)) || /^Achtung, Achtung! Bitte machen Sie die Spur frei!$/.test(x.text)).map((x) => x.voice);
    ok(voices.every((v) => v === 'adam' || v === 'brunnen'), `Seed ${seed}: Megafon mit den Stimmen ${[...new Set(voices)].join(', ')}`);
    ok(!log.speak.some((x) => x.text === 'Sie haben Ihr Ziel erreicht.'), `Seed ${seed}: OMI sagt beim Halt noch „Sie haben Ihr Ziel erreicht.“`);
  }
  ok(episodes.length >= 4, `Reihenfolge: nur ${episodes.length} Folgen geprüft`);
  // Gegenprobe zur Grenze: Ein Satz OMIs im Bild, in dem die Folge beginnt, zählt zur Folge, sobald sie begonnen hat,
  // davor nicht
  {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 1, endless: true });
    const { game, log } = sim;
    const eps = [];
    folgenMitschreiben(game, log, 1, eps);
    const mit = game.speech.episode;
    game.speech.episode = (on) => {
      if (on) game.ui.nomi('Gegenprobe davor');
      mit(on);
      if (on) game.ui.nomi('Gegenprobe danach');
    };
    for (let t = 0; t < 1500 && !eps.length; t += 0.5) sim.step(0.5);
    const omi = eps.length ? log.speak.slice(eps[0].speak, eps[0].speakEnd).filter((x) => x.who === 'nomi').map((x) => x.text) : [];
    ok(omi.includes('Gegenprobe danach') && !omi.includes('Gegenprobe davor'), `Gegenprobe: In der Folge stehen ${omi.join(' | ') || 'keine Sätze OMIs'}`);
  }
  // die Lage gebaut: Die drei Streams oben treffen sie nur mit Glück (ohne beide Sperren in Game.say, wo OMI in jede
  // Folge hinein spräche, blieben sie mit Verschiebung 0, 2 und 3 grün, 17.12.2026). OMI will kurz vor dem Beginn einer
  // Folge etwas sagen (ihr Gong klingt davor, der Satz selbst käme erst in der Folge: Game.say go) und mitten in der
  // Folge Wichtiges und Geplauder. In der Folge klingt ihr Gong nur zu ihrem eigenen Satz, und sie spricht nur ihn;
  // Wichtiges kommt nach der Folge (sayHeld), Geplauder entfällt.
  {
    const VOR = 'Prüfsatz kurz vor der Folge.';
    const IN = 'Prüfsatz in der Folge.';
    const PLAUDER = 'Prüfgeplauder in der Folge.';
    const lauf = (sagVor) => {
      const sim = makeStream({ driver: DRIVERS.mittel, seed: 1, endless: true });
      const { game, log } = sim;
      const eps = [];
      folgenMitschreiben(game, log, 1, eps);
      const mit = game.speech.episode;
      const gongs = [];
      let bild = 0;
      let beginn = -1;
      let drin = false;
      game.audio.nomiChime = () => gongs.push(drin);
      game.speech.episode = (on) => {
        mit(on);
        drin = on;
        if (!on || beginn >= 0) return;
        beginn = bild;
        if (sagVor < 0) return;
        game.say(IN, 'talk');
        game.say(PLAUDER, 'talk', { priority: false });
      };
      for (; bild < 1500 * 30 && !(eps.length && game.t > eps[0].t1 + 20); bild++) {
        if (bild === sagVor) game.say(VOR, 'talk');
        sim.step(1 / 30);
      }
      return { log, eps, beginn, gongs };
    };
    const a = lauf(-1);
    // (drei Bilder vor dem Beginn: Der Satz käme 0,35 s nach seinem Gong, also in der Folge)
    const b = lauf(a.beginn - 3);
    const e = b.eps[0];
    ok(e && a.beginn > 3 && b.beginn === a.beginn, `Prüfstand: Mit den Prüfsätzen beginnt die Folge nicht im selben Bild (${a.beginn} → ${b.beginn})`);
    if (e) {
      const omi = (from, to) => b.log.speak.slice(from, to).filter((x) => x.who === 'nomi').map((x) => x.text);
      const drin = omi(e.speak, e.speakEnd);
      const danach = omi(e.speakEnd);
      ok(drin.length === 1 && ![VOR, IN, PLAUDER].includes(drin[0]), `Gebaut: In der Folge spricht OMI ${drin.join(' | ')}`);
      ok(b.gongs.filter(Boolean).length === 1, `Gebaut: In der Folge klingt OMIs Gong ${b.gongs.filter(Boolean).length}×`);
      ok(danach.filter((x) => x === VOR).length === 1 && danach.filter((x) => x === IN).length === 1 && !danach.includes(PLAUDER), `Gebaut: Nach der Folge spricht OMI ${danach.join(' | ')}`);
    }
  }
  // Stimmen: OMI hat ihre, alle anderen eine andere (auch ohne tiefe Männerstimme auf dem Gerät)
  const sp = new Speech();
  sp.voices = [{ name: 'Google Deutsch', lang: 'de-DE' }, { name: 'Anna', lang: 'de-DE' }];
  const omi = sp.pickVoice('board');
  // (Mini Adam klingt nie wie OMI; die Stimme von BrunnenTV nimmt sonst niemand, Besitzer 08.12.2026 – mit nur zwei
  // Stimmen sprechen die anderen deshalb mit OMIs Stimme in ihrer eigenen Höhe, VOICES)
  ok(['adam', 'brunnen', 'schoennbrun'].every((k) => sp.pickVoice(k) !== omi), 'Mit zwei Stimmen klingt Mini Adam wie OMI');
  ok(['william', 'sprachstudio', 'sprachstudioM', 'kassandra'].every((k) => sp.pickVoice(k) !== sp.pickVoice('adam')), 'Mit zwei Stimmen spricht jemand mit der Stimme von BrunnenTV');
  sp.voices = [{ name: 'Anna', lang: 'de-DE' }];
  ok(sp.pickVoice('adam') === sp.voices[0], 'Mit einer Stimme bleibt Mini Adam stumm');
  console.log(`  Reihenfolge: ${episodes.length} Folgen, je genau ein Satz von OMI, Studio und Durchsagen danach; Megafon immer mit Mini Adams Stimme`);
}

// --- Trödeladam ------------------------------------------------------------------------------------------------------
{
  const T = DATA.CHAT.troedel;
  const why = new Map();
  for (const k of ['steht', 'langsam', 'runde', 'rechts']) for (const line of T[k]) why.set(untag(line), k);
  ok(Object.values(T).every((pool) => pool.length >= 5) && [...why.keys()].every((l) => /trödel/i.test(l)), 'Trödeladam: zu wenige Sätze, oder einer ohne den Namen');
  // „Trödel Mini Adam“ (der Eigentümer, 19.12.2026, „A + D“): der Name steht in jedem Anlass, die Sätze für die rechte
  // Spur tragen alle ihre Stichworte
  ok(['steht', 'langsam', 'runde', 'rechts', 'echo'].every((k) => T[k].some((l) => l.includes('Trödel Mini Adam'))), 'Trödel Mini Adam fehlt in einem Anlass');
  // (der mit der Aussicht dazu „hell“, siehe tageszeit-test)
  ok(T.rechts.every((l) => /^\[ab rechts troedelt( hell)?\] /.test(l)), 'Ein Satz zu „Trödel Mini Adam rechts“ ohne seine Stichworte');
  const sum = { troedler: 0, zuegig: 0, steht: 0, langsam: 0, rechts: 0, runde: 0, echo: 0, mins: 0 };
  // (Startwerte: Wer die Länge der BrunnenTV-Folge oder die Listen ändert, aus denen das Spiel würfelt, verschiebt, wann
  // der Trödler steht und wohin er fährt – mit Folgen von 12 s rief der Chat bei Startwert 3 nur einmal: Ein Funkloch
  // setzte die Standzeit 0,2 s vor dem Ruf zurück, und kein Ziel danach war langsam genug; seitdem Startwert 5)
  for (const seed of [1, 2, 5]) {
    for (const drv of ['troedler', 'zuegig']) {
      const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true });
      const { game, log } = sim;
      const arrivals = [];
      let tv = null;
      for (let t = 0; t < 900 && sim.step(1); t++) {
        if (game.tv && !tv) arrivals.push(game.t);
        tv = game.tv;
      }
      const calls = log.chat.filter((c) => why.has(c.text));
      sum[drv] += calls.length;
      if (drv === 'zuegig') {
        ok(calls.length === 0, `Seed ${seed}: Der zügige Fahrer heißt ${calls.length}× Trödeladam (${calls.map((c) => c.text).join(' | ')})`);
        continue;
      }
      sum.mins += game.t / 60;
      sum.echo += log.chat.filter((c) => T.echo.includes(c.text)).length;
      // (je Stream mindestens einmal; wie oft, hängt am Zufall: Funklöcher und Ladestopps setzen die Zeit zurück. Die
      // Menge gilt für alle drei zusammen, unten)
      ok(calls.length >= 1, `Seed ${seed}: Der Trödler hört in ${(game.t / 60).toFixed(0)} min nie Trödeladam`);
      ok(calls.length <= 2 + game.t / 150, `Seed ${seed}: ${calls.length}× Trödeladam in ${(game.t / 60).toFixed(0)} min ist zu oft`);
      ok(game.eco.causes.down.troedel > 0 || calls.length === 0, `Seed ${seed}: Trödeladam kostet keine Stimmung`);
      for (let i = 0; i < calls.length; i++) {
        const c = calls[i];
        const k = why.get(c.text);
        sum[k]++;
        if (i) ok(c.t - calls[i - 1].t >= TROEDEL.cool - 0.01, `Seed ${seed}: Trödeladam nach ${(c.t - calls[i - 1].t).toFixed(0)} s schon wieder`);
        // jeder Satz passt zum Moment: steht – der Wagen steht (keine Folge, kein Halt); langsam – er fährt zu einem
        // Ziel; runde – er ist gerade angekommen
        if (k === 'steht') ok(c.at.kmh < 3 && !c.at.tv && !c.at.stopping, `Seed ${seed}: „${c.text}“ bei ${c.at.kmh.toFixed(0)} km/h${c.at.tv ? ' in der Folge' : ''}`);
        if (k === 'langsam') ok(c.at.target && !c.at.tv && !c.at.stopping, `Seed ${seed}: „${c.text}“ ohne Fahrt zum Ziel`);
        if (k === 'runde') ok(arrivals.some((a) => c.t - a > 0 && c.t - a < 8), `Seed ${seed}: „${c.text}“ ohne Ankunft kurz davor (${c.t.toFixed(0)} s)`);
        if (k === 'rechts') ok(['ab', 'rechts', 'troedelt'].every((f) => c.at.facts.includes(f)) && !c.at.stuck, `Seed ${seed}: „${c.text}“, aber er fährt nicht rechts und trödelt (${c.at.facts.join(' ')})`);
      }
    }
  }
  // (wie oft der Trödler in den drei Streams lange steht, hängt am Zufall – Funklöcher und Ladestopps setzen die Zeit
  // zurück; bei einer von gut zwanzig unbeteiligten Änderungen am Zufall stand er nie lange genug. Darum steht der
  // Wagen hier einmal mit Absicht: CI-Prüfung vom 08.12.2026, Befund 1)
  {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 6, endless: true });
    const { game, log } = sim;
    sim.step(30);
    const t0 = game.t;
    let call = null;
    for (let t = 0; t < 120 && !call; t += 1 / 30) {
      game.player.speed = 0;
      sim.step(1 / 30);
      call = log.chat.find((c) => c.t > t0 && T.steht.includes(c.text)) || null;
    }
    ok(!!call && call.at.kmh < 3 && !call.at.tv && !call.at.stopping && call.t - t0 >= TROEDEL.stand, `Trödeladam: Der stehende Wagen hört ihn nicht (${call ? call.t - t0 : 'nie'})`);
    if (call) sum.steht++;
  }
  // … und hinter einem stehenden Auto trödelt er nicht, das ist Stau (Code-Audit 11 R67-A10, 23.12.2026: Dort hieß es nach
  // 14 Sekunden „Trödeladam parkt wie ein Profi 🅿️“): dieselbe Stelle auf der Autobahn, mit und ohne den Vordermann
  {
    const stehe = (vorn) => {
      const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
      const { game, log } = sim;
      for (let t = 0; t < 900 && (game.offAutobahn || game.roadKind() !== 'ab' || game.tv || game.halt); t += 0.5) sim.step(0.5);
      const p = game.player;
      const t0 = game.t;
      let auf = 0;
      for (let t = 0; t < 80; t += 1 / 30) {
        p.speed = 0;
        game.traffic.cars = vorn ? [{ s: p.s + 12, x: p.x, speed: 0, len: 4.6 }] : [];
        sim.step(1 / 30);
        if (!game.offAutobahn && game.roadKind() === 'ab') auf += 1 / 30;
      }
      const ruft = (pool) => log.chat.filter((c) => c.t > t0 && pool.includes(c.text)).length;
      return { auf, steht: ruft(T.steht), langsam: ruft(T.langsam) };
    };
    const [frei, stau] = [stehe(false), stehe(true)];
    ok(Math.min(frei.auf, stau.auf) > 70 && frei.steht === 1 && stau.steht + stau.langsam === 0, `Trödeladam: 80 Sekunden im Stand auf der Autobahn, allein ${frei.steht}×, hinter einem stehenden Auto ${stau.steht}× fürs Stehen und ${stau.langsam}× fürs Trödeln (${frei.auf.toFixed(0)} und ${stau.auf.toFixed(0)} s auf ihr)`);
  }
  // … und auch das übrige Geplauder wirft ihm dann kein Trödeln vor. (Hinweis von Codex, 23.12.2026: Hinter einem stehenden
  // Auto blieb der Zähler bei 0, aber „Trödeladam-Alarm!“, „Trödel-Adam 🐌“ und „Er trödelt“ standen trotzdem im Chat.) Ebenso
  // nicht, wo er so schnell fährt, wie es erlaubt ist (Baustelle 80, Ort 50), und nicht mit 196 km/h (R69-A1 bis A3).
  // Gefragt ist jede Zeile aus jedem Vorrat, die ihn so nennt oder ihn antreibt – und die Vorräte „Schneller!“ und „flott“
  // im Ganzen
  {
    const treibt = /^schneller[,!]|^dieses tempo\?|bisschen beschleunigen|auto neu, weil es zu langsam/i;
    const { game: g } = (() => {
      const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
      // (gelobt wird erst nach den ersten zweieinhalb Minuten, Stichwort start)
      for (let t = 0; t < 900 && (sim.game.fits('[start]') || sim.game.offAutobahn || sim.game.roadKind() !== 'ab' || sim.game.tv || sim.game.halt); t += 0.5) sim.step(0.5);
      return sim;
    })();
    const zeilen = [];
    const sammle = (v, weg) => {
      if (typeof v === 'string') (/trödel/i.test(v) || (!weg.startsWith('CHAT.schneller') && treibt.test(untag(v)))) && zeilen.push({ v, weg });
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (weg !== 'CHAT' || k !== 'troedel') sammle(x, `${weg}.${k}`);
    };
    sammle(DATA.CHAT, 'CHAT');
    const vorwurf = zeilen.filter((z) => !z.weg.startsWith('CHAT.flott'));
    const lob = zeilen.filter((z) => z.weg.startsWith('CHAT.flott'));
    const echt = g.limitHier;
    const p = g.player;
    // (seit: wie viele Sekunden er schon so langsam rollt, FACTS.troedelt)
    const lage = (kmh, limit = null, stau = false, seit = 60) => {
      p.speed = kmh / 3.6;
      g.stuck = stau;
      g.limitHier = () => limit;
      g.troedel.seit = seit;
      const griff = (wert) => {
        g.zufrieden.value = wert;
        return Array.from({ length: 120 }, () => g.zufriedenPool());
      };
      return {
        ruft: vorwurf.filter((z) => g.fits(z.v)).map((z) => z.v),
        draengelt: griff(10).filter((x) => x === DATA.CHAT.schneller).length,
        lobt: griff(90).filter((x) => x === DATA.CHAT.flott).length,
        grund: g.causeTrue('langsam'),
      };
    };
    const zahm = { 'im Stau (0 km/h)': lage(0, null, true), 'im Stau (45 km/h)': lage(45, null, true), 'in der Baustelle (78 von 80)': lage(78, 80), 'im Ort (48 von 50)': lage(48, 50), 'bei 196 km/h': lage(196) };
    for (const [wann, L] of Object.entries(zahm)) {
      ok(!L.ruft.length, `${wann}: Der Chat nennt ihn Trödeladam oder treibt ihn an: ${L.ruft.join(' · ')}`);
      ok(!L.draengelt && !L.grund, `${wann}: Der Chat ruft nach Tempo (${L.draengelt} von 120), das Sprachstudio nennt „langsam“: ${L.grund}`);
      ok(wann.startsWith('im Stau') ? !L.lobt : L.lobt > 5, `${wann}: Ein zufriedener Chat lobt das Tempo ${L.lobt}-mal von 120`);
    }
    const frei = lage(60);
    ok(vorwurf.length >= 8 && frei.ruft.length >= 8 && frei.draengelt > 5 && frei.grund, `Mit 60 km/h auf freier Autobahn: ${frei.ruft.length} von ${vorwurf.length} Zeilen, ${frei.draengelt}-mal „Schneller!“ – prüft der Abschnitt noch?`);
    // … und erst, wenn er schon eine Weile so rollt (R69-A9): nicht, wenn der Vordermann eben Platz gemacht hat
    const eben = lage(80, null, false, 2);
    const nichtFlott = eben.ruft.filter((l) => /troedelt/.test(l));
    ok(!nichtFlott.length && lage(80).ruft.length > eben.ruft.length, `Eben vom Vordermann freigekommen (80 km/h): ${nichtFlott.join(' · ')}`);
    // „Kein Trödel-Adam heute“ nur, solange ihn der Chat heute auch nicht so genannt hat, gleich aus welchem Anlass
    // (R69-A11), und nur, während er flott fährt (R70-A17)
    ok(!lob.some((z) => g.fits(z.v)), '„Kein Trödel-Adam heute“ gilt auch mit 80 km/h auf freier Autobahn');
    lage(196);
    const gerufen = g.troedel.gerufen;
    const heute = (text) => {
      g.troedel.gerufen = false;
      g.chat(untag(text));
      return lob.filter((z) => g.fits(z.v)).length;
    };
    const rufe = [...Object.values(DATA.CHAT.troedel).flat(), ...vorwurf.map((z) => z.v)].filter((l) => /trödel/i.test(l));
    const trotzdem = rufe.filter((l) => heute(l));
    const ohne = ['Läuft heute 👌', ...lob.map((z) => z.v)].map(heute);
    g.troedel.gerufen = gerufen;
    ok(lob.length > 0 && rufe.length > 30 && ohne.every((k) => k === lob.length) && !trotzdem.length, `„Kein Trödel-Adam heute“: ohne Ruf ${ohne.join(', ')} von ${lob.length}, trotz Ruf nach ${trotzdem.length} von ${rufe.length} Zeilen, etwa „${trotzdem[0]}“`);
    // Am Ziel einer langsamen Runde steht der Wagen am Brunnen: Dort ruft niemand mehr nach Tempo (R69-A4)
    lage(0);
    g.limitHier = echt;
    const tv = g.tv;
    g.tv = { n: 1 };
    const ruf = DATA.CHAT.schneller.filter((l) => /^(schneller|tempo|mehr tempo|gib gas|ein bisschen mehr tempo|weiter, weiter|abkürzung)/i.test(untag(l)));
    const daneben = ruf.filter((l) => g.fits(l));
    g.tv = tv;
    ok(ruf.length >= 10 && !daneben.length, `Am Brunnen ruft der Chat nach Tempo: ${daneben.map(untag).join(' · ')} (${ruf.length} geprüft)`);
  }
  // Kommt er vom Vordermann frei und beschleunigt, trödelt er in keinem Augenblick; fährt er so langsam weiter, nach
  // TROEDELT.dauer Sekunden schon (Code-Audit 11 R69-A9, 23.12.2026: Ein Wagen machte auf die Durchsage hin Platz, eine
  // Sekunde später schrieb der Chat „Trödel-Adam 🐌“)
  {
    const { TROEDELT } = await import('../src/game/parts/ereignisse.js');
    const frei = (weiter) => {
      const fahrer = { ...DRIVERS.mittel, cruise: 80 };
      const sim = makeStream({ driver: fahrer, seed: 7, endless: true });
      const { game: g } = sim;
      const auto = { s: 0, x: 0, speed: 80 / 3.6, len: 4.6 };
      for (let t = 0; t < 900 && (g.offAutobahn || g.roadKind() !== 'ab' || g.tv || g.halt || g.limitHier()); t += 0.5) sim.step(0.5);
      for (let t = 0; t < 20; t += 0.25) {
        Object.assign(auto, { s: g.player.s + 14, x: g.player.x, speed: g.player.speed });
        g.traffic.cars = [auto];
        sim.step(0.25);
      }
      const stau = g.stuck;
      g.traffic.cars = [];
      fahrer.cruise = weiter;
      const ab = [];
      for (let t = 0; t < 20; t += 0.25) {
        sim.step(0.25);
        if (g.fits('[troedelt]')) ab.push(t);
      }
      return { stau, ab: ab[0] ?? null, kmh: g.player.kmh };
    };
    const [los, lahm] = [frei(DRIVERS.mittel.cruise), frei(80)];
    ok(los.stau && los.ab === null && los.kmh > TROEDELT.kmh + 5, `Hinter einem Auto (festgehangen: ${los.stau}), dann frei und auf ${los.kmh.toFixed(0)} km/h beschleunigt: nach ${los.ab} s gilt er als Trödler`);
    ok(lahm.stau && lahm.ab !== null && Math.abs(lahm.ab - TROEDELT.dauer) < 1.5, `Hinter einem Auto, dann frei und weiter mit ${lahm.kmh.toFixed(0)} km/h: nach ${lahm.ab} s gilt er als Trödler, erwartet nach ${TROEDELT.dauer}`);
  }
  // Wer in der Baustelle die 80 hält, trödelt nicht: Es kostet keine gute Laune, und der Chat ruft ihn danach nicht so.
  // (Code-Audit 11 R69-A1, 23.12.2026: Das Navi rechnet auf der Autobahn mit 137 km/h. Jede Baustelle halbierte die
  // Stimmung, und wer davor und danach 110 fuhr, hieß an jeder Trödeladam.) Gegenprobe: Mit 50 darin kostet es
  {
    const durch = (seed, kmh) => {
      const sim = makeStream({ driver: { ...DRIVERS.gemuetlich }, seed, endless: true });
      const { game: g, log } = sim;
      let langsam = 0;
      const sway = g.eco.sway;
      g.eco.sway = function (d, grund) {
        if (grund === 'langsam') langsam += d;
        return sway.call(this, d, grund);
      };
      for (let t = 0; t < 1500 && !(g.bau.zoneLimit(g.player.s) < Infinity); t += 0.5) sim.step(0.5);
      const [t0, vorher] = [g.t, langsam];
      if (kmh) sim.driver.cruise = kmh;
      for (let t = 0; t < 120 && g.bau.zoneLimit(g.player.s) < Infinity; t += 0.5) sim.step(0.5);
      const r = { sek: g.t - t0, kostet: vorher - langsam };
      sim.driver.cruise = DRIVERS.gemuetlich.cruise;
      sim.step(60);
      return { ...r, rufe: log.chat.filter((c) => c.t > t0 && why.get(c.text) === 'langsam').length };
    };
    const brav = [1, 2, 4].map((seed) => durch(seed));
    const lahm = durch(1, 50);
    for (const b of brav) ok(b.sek > 30 && b.kostet < 0.08 && !b.rufe, `Baustelle mit den erlaubten 80 (${b.sek.toFixed(0)} s): kostet ${b.kostet.toFixed(2)} Stimmung als „langsam“, ${b.rufe}× Trödeladam`);
    ok(lahm.sek > 45 && lahm.kostet > 0.1, `Baustelle mit 50 (${lahm.sek.toFixed(0)} s) kostet nur ${lahm.kostet.toFixed(2)} – prüft der Abschnitt noch?`);
    console.log(`  Baustelle mit 80: kostet ${brav.map((b) => b.kostet.toFixed(3)).join(' / ')} Stimmung, mit 50: ${lahm.kostet.toFixed(2)}`);
  }
  // „Trödel Mini Adam“ rechts (TROEDEL.rechts): Er rollt auf der Autobahn ganz rechts mit 80 km/h – nach gut
  // TROEDEL.rechts Sekunden ruft ihn der Chat so; in der Mitte bei 80 und rechts bei 130 nicht. Und der Abspann trägt
  // den Titel, sobald ihn der Chat TROEDEL.titel-mal beim Trödeln erwischt hat
  {
    // (x: Spur von rechts gezählt, 0 = die rechteste befahrbare; erst fährt der Bot bis auf die Autobahn)
    const fahre = (spur, kmh, secs) => {
      const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
      const { game, log } = sim;
      for (let t = 0; t < 900 && (game.offAutobahn || game.roadKind() !== 'ab' || game.tv || game.halt); t += 0.5) sim.step(0.5);
      const p = game.player;
      const t0 = game.t;
      let auf = 0;
      for (let t = 0; t < secs; t += 1 / 30) {
        const lanes = p.lanes.filter((x) => x !== p.limits.extraLane).sort((a, b) => b - a);
        p.x = lanes[Math.min(spur, lanes.length - 1)];
        p.speed = kmh / 3.6;
        sim.step(1 / 30);
        if (!game.offAutobahn && game.roadKind() === 'ab') auf += 1 / 30;
      }
      const rufe = (k) => log.chat.filter((c) => c.t > t0 && why.get(c.text) === k);
      return { game, t0, auf, calls: rufe('rechts'), langsam: rufe('langsam') };
    };
    const r = fahre(0, 80, 40);
    ok(r.auf > 39 && r.calls.length === 1 && r.calls[0].t - r.t0 >= TROEDEL.rechts - 0.5, `Trödel Mini Adam rechts mit 80 km/h: ${r.calls.length} Rufe (${r.auf.toFixed(0)} s auf der Autobahn)`);
    ok(fahre(1, 80, 40).calls.length === 0, 'Trödel Mini Adam rechts, obwohl er eine Spur weiter links fährt');
    ok(fahre(0, 130, 40).calls.length === 0, 'Trödel Mini Adam rechts, obwohl er 130 km/h fährt');
    // (auf der mittleren Spur heißt er so, wenn er lange unter dem Tempo des Navis bleibt, TROEDEL.slowFor)
    const lang = fahre(1, 80, 95);
    ok(lang.langsam.length === 1 && lang.langsam[0].t - lang.t0 > TROEDEL.slowFor, `Trödeladam: anderthalb Minuten mit 80 km/h auf der mittleren Spur, und der Chat ruft ihn ${lang.langsam.length}×`);
    const abspann = (n) => {
      const g = makeStream({ driver: DRIVERS.mittel, seed: 7 }).game;
      g.troedel.n = n;
      g.end('ende');
      return g.over && g.over.troedel;
    };
    const ohne = abspann(TROEDEL.titel - 1);
    const mit = abspann(TROEDEL.titel);
    ok(ohne && !ohne.titel && mit && mit.titel && mit.n === TROEDEL.titel, `Abspann-Titel Trödel Mini Adam: ${JSON.stringify(ohne)} / ${JSON.stringify(mit)}`);
  }
  ok(sum.troedler >= 5, `Trödeladam: Der Trödler hört ihn in drei Streams zu 15 min nur ${sum.troedler}×`);
  ok(sum.steht > 0 && sum.langsam + sum.rechts > 0, `Trödeladam: zu wenig Anlässe geprüft (steht ${sum.steht}, langsam ${sum.langsam}, rechts ${sum.rechts})`);
  // eine vertrödelte Runde (Urteil am Ziel unter TROEDEL.round): Der Chat sagt es kurz nach der Ankunft, in der Folge
  {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 4, endless: true });
    const { game, log } = sim;
    const Z = game.zufrieden;
    const arrive = Z.arrive.bind(Z);
    Z.arrive = () => {
      const dz = arrive();
      Z.q = TROEDEL.round - 0.1;
      return dz;
    };
    let t0 = -1;
    for (let t = 0; t < 900 && t0 < 0 && sim.step(0.5); t += 0.5) if (game.tv) t0 = game.t;
    sim.step(8);
    const r = log.chat.filter((c) => c.t > t0 && T.runde.includes(c.text));
    ok(t0 > 0 && r.length === 1 && r[0].at.tv && r[0].t - t0 > 2.8 && r[0].t - t0 < 4.2, `Vertrödelte Runde: ${r.length} Sätze nach der Ankunft um ${t0.toFixed(0)} s`);
    sum.runde += r.length;
  }
  console.log(`  Trödeladam: der Trödler ${sum.troedler}× in ${sum.mins.toFixed(0)} min (steht ${sum.steht}, langsam ${sum.langsam}, rechts ${sum.rechts}, Runde ${sum.runde}; ${sum.echo} Echos aus dem Chat), der zügige Fahrer ${sum.zuegig}×`);
}

// --- Ansagen stimmen: Stichworte für Behauptungen über den Moment --------------------------------------------------
{
  const { CHAT, STUDIO, DURCHSAGEN } = DATA;
  // die Durchsicht (der Eigentümer: „Wir sind auf der Autobahn und streamen in Full HD“ im Ort, „Chatstimmung mau durch
  // Funkloch“ ohne Funkloch): Wer in den allgemeinen Vorräten so etwas sagt, braucht das Stichwort dazu
  const GLEICH = /\b[Gg]leich\b[^.!?]*\b(Brunnen|BrunnenTV|Folge)\b/;
  const RULES = [
    [/Autobahn|Rechts fahren|Raststätte|Überhol/, 'ab'],
    [/Full HD|Bild (ist|und|läuft|steht|so stabil|stabil)|[Ss]tabiles? Bild|so scharf|kein Funkloch/, 'netz'],
    // (nicht die Stadt Regensburg)
    [/Regen(?!sburg)|regnet/, 'regen'],
    [/langsam|Schnecke|Traktor|Pommes werden kalt|mehr Strom|Laster haben/, 'langsam'],
    [/10 € mehr|Navi-Ziel ändert|stabilisiert/, 'offen'],
    // (bieten darf nur jemand, solange das Ziel offen ist: Seit dem 19.12.2026 steht es nach dem Zuschlag noch minutenlang
    // fest. „Bis Valencia ist es noch weit. Da kann noch jemand Siegen bieten.“ kam vier Minuten danach, R71-A6)
    [/\bbietet schon wieder\b|\bnoch jemand\b.*\bbieten\b|\bjemand überbietet\b|\büberbieten lassen\b/, 'offen'],
    // (… und Siegen überbieten lassen kann er nur, wenn es im Navi steht: Die Durchsage kam auf dem Weg nach Detroit, R71-A10)
    [/\bSiegen (sofort )?überbieten\b/, 'siegen'],
    [/Wann sind wir da|bald da|noch an\?/, 'ziel'],
    // (gleich kommt eine Folge nur kurz vor dem Ziel: Seit dem 19.12.2026 liegen elf bis sechzehn Minuten zwischen zweien,
    // „Gleich kommt bestimmt ein Brunnen“ stand auch zehn Minuten davor im Chat, R70-A15)
    [GLEICH, 'nah'],
    // (der Rekord von 2021, 14 Stunden 36 Minuten Sendezeit, liegt noch vor uns; Audit 9, Befund ZA1)
    [REKORD_2021, 'rekord'],
    // (dunkel oder spät ist es erst abends: der Eigentümer, 19.12.2026, „Nur abends“ – „Auf der Landstraße ist es so
    // dunkel. Bitte jetzt keine Laternen-Superkraft!“ kam auf jeder Landstraße, auch um 18 Uhr Reiseuhr)
    [/\b(so|ganz|alles|schon) dunkel\b|\b[Ee]s ist (schon )?spät\b/i, 'spaet'],
    // (dunkel wird es nur in der Dämmerung, und die beste Sendezeit endet am Abend: „Es wird echt schnell dunkel, wir
    // müssen uns beeilen“ und „Primetime!“ standen um halb vier Uhr nachts im Chat, R70-A7)
    [/\bwird [^.!?]{0,20}dunkel\b/i, 'dunkelt'],
    [/\bPrimetime\b/, 'primetime'],
    // (wie lange dieser Stream schon läuft: lange gilt nach einer Stunde Sendezeit, stunden nach drei, R70-A8)
    [/^Stundenlang\b|\bseit ((zwei|drei) )?Stunden\b|\bin den ersten beiden Stunden\b|\bvier Stunden an\?/, 'stunden'],
    // (was am Straßenrand steht, wie er fährt, was er isst, welcher Mond und welche Jahreszeit: Code-Audit 11 R67-A4,
    // 23.12.2026, beim Lesen aller Plauderzeilen – „Lass es dir schmecken“ stand auf der Autobahn im Chat, „Der Winter
    // nimmt kein Ende?“ im Juli, „Mond in Full HD“ im Regen)
    [/^Leihrad|\bauf der Bank\?|^Alles zu\?/, 'ort'],
    [/^Alles leer hier/, 'land'],
    [/^Lass es dir schmecken/, 'laden'],
    [/^(Er|Mini Adam) trödelt\b/, 'troedelt'],
    [/\bder Winter\b.*\bkein Ende\b/i, 'winter'],
    [/^Mond in\b/, 'spaet'],
    [/^Mond in\b/, 'trocken'],
    [/^Navi will woandershin|\bumgeplant\?/, 'umgestellt'],
    // (Laternen brennen nur nachts und stehen im Ort: „Wer knipst hier die Laternen aus?“ fragte der Chat mittags, auch auf
    // der Autobahn, R70-A13)
    [/^Wer knipst .*Laternen/, 'spaet'],
    [/^Wer knipst .*Laternen/, 'ort'],
    // (still ist es im Chat nur, wenn wirklich kaum jemand schreibt, R70-A12)
    [/\bso still\b|\bschreibt kaum jemand\b|^Stille\b|^Chat (schweigt|schläft|wie leergefegt)\b|\bdespawnt\b/, 'still'],
    // (wie weit es noch ist, weiß keine feste Zeile)
    [/^Noch \d+ (km|Kilometer|Minuten)\b/, 'nie'],
    [/^Kreuzung voraus/, 'nie'],
    // (wohin jemand im Urlaub mit dem Wohnmobil fährt: nicht von Osaka oder Kapstadt aus, R70-A5)
    [/\balle an die (Nord|Ost)see\b|\bZiel: Gardasee\b/, 'europa'],
  ];
  // geprüft und für wahr befunden, obwohl ein Wort passt: Fragen und Witze, die nichts über den Moment behaupten
  const FREE = new Set([
    // (data-memes.js: ob die Porta Nigra zu sehen ist, nicht wie gut die Leitung ist)
    '[trier] Ich glaube erst an Trier, wenn die Porta Nigra im Bild ist',
    'Ist das Bild wirklich Full HD?', 'Sehr viel Liebe im Chat. Es regnet Herzen.', '[kassandra] Fräulein Kassandra, bitte langsamer lesen 😅',
    // (data-chat.js: Adam zitiert, oder etwas von früher – über den Moment sagen sie nichts)
    '„Komisch, dass sie das Argument mit Full HD nicht gelten lässt.“ 😅',
    'Adam isst „extrem langsam“ – darum gibt\'s keine XXL-Essenschallenges 🍽️',
    'Adams Passanten-Begrüßung 2017: „Hallo. Ich streame in Full HD.“ Kam nicht so an 😅',
    'Woher man Adam kennt? „Ich bin der Notar, der nie im Bild ist.“ 😂',
    '[lange] „So langsam komme ich an meine Grenzen, aber für euch ziehe ich weiter durch“ 💪',
    '[steht ort] „Hier wird nicht grün …“ Und der Chat verliert langsam die Geduld 🚦',
    '[faehrt] Schneller! Adam guckt eh alles in 1,5-fach. Danach reden ihm normale Menschen viel zu langsam ⏩',
    '[faehrt] Mehr Tempo! Adam lief 2017 im Regen 100 m in rund 13,79 s, das geht doch 🏃',
    '[land] Nur Landstraße? Adam behauptete mal: „Es gibt gar keine Autobahn ins Saarland“ 😂',
    // (data-orte-durchsagen.js: der Brunnen heißt so)
    'Psst. Der Schneckenbrunnen in Dreieich ist schneller als die Schranke.',
    // (data.js: „langsam sauer“ heißt allmählich; echte Durchsage, Malta 07.06.2018)
    'Hier spricht Meister Pünktlich. Halte endlich deine Zusage ein! Ich bin langsam sauer auf dich.',
    // (ein Zwiegespräch von früher, und der Bus in Kiel: Wie lange dieser Stream läuft, sagen sie nicht)
    '[lange] „Wie weit ist es zu diesem Laden, wo wir … schon seit zwei Stunden hingehen?“ – „Da.“ 😂',
    'Fahrplanauskunft: Der Bus in Kiel kommt gleich. Diese Durchsage läuft seit drei Stunden.',
  ]);
  // … und keine nennt eine Zahl von Stunden, die dieser Stream schon laufe („Vier Stunden Stream verquatscht“ schrieb der
  // Chat um elf Uhr vormittags, „27 Stunden am Stück. Und wir jammern nach einer“ nach zweiundzwanzig, R70-A8)
  const DAUER = /^(Schon )?(\d+|Zwei|Drei|Vier|Fünf) Stunden Stream\b(?! von)|\bwir [^.!?„]*\bnach (einer|zwei|drei|vier)( Stunden?)?\b/;
  const general = { ambient: CHAT.ambient, cheerful: CHAT.cheerful, restless: CHAT.restless, flott: CHAT.flott, schneller: CHAT.schneller, meme: CHAT.meme, memes: MEME_CHAT, levels: STUDIO.levels.flat(), short: STUDIO.short.flat(), kolonne: DATA.MUSTER_LINES.kolonne };
  const tags = (l) => (l.startsWith('[') ? l.slice(1, l.indexOf(']')).split(' ') : []);
  let audited = 0;
  for (const [name, pool] of Object.entries(general)) {
    for (const line of pool) {
      audited++;
      const t = tags(line);
      ok(t.every((k) => k in FACTS), `${name}: unbekanntes Stichwort in „${line}“`);
      for (const [re, key] of RULES) if (re.test(untag(line)) && !FREE.has(line)) ok(t.includes(key), `${name}: „${line}“ behauptet etwas (${key}) ohne Stichwort`);
      ok(!untag(line).split(/(?<=[.!?…]) /).some((satz) => DAUER.test(satz)), `${name}: „${line}“ behauptet, wie lange dieser Stream schon läuft`);
      // (frei ist die Bahn nur, wenn niemand vor ihm herzuckelt: Darauf achtet der Vorrat flott, stream.js zufriedenPool)
      if (name !== 'flott') ok(!/^Freie Bahn\b/.test(untag(line)), `${name}: „${line}“ kann auch im Stau kommen, sie gehört zu CHAT.flott`);
    }
  }
  // Angekommen (CHAT.ortReached): Bieten kann da niemand mehr, der Zuschlag fiel fünf Kilometer davor, und es kann die
  // erste Folge des Streams sein. (Code-Audit 11 R70-A11, 23.12.2026: „Schneller als der Chat bieten kann“ und „Gleich wieder
  // die BrunnenTV-Stimme“ schrieb der Chat an jedem Ziel)
  for (const line of CHAT.ortReached) ok(!/\bGebote?n?\b|\bbieten\b|\b([Gg]leich|[Ss]chon) wieder\b/.test(untag(line).replace(/„[^“]*“/g, '')), `ortReached: „${line}“ passt nicht zur Ankunft`);
  // Im Bieter-Chaos hat gerade der Letzte geboten, sein Ziel gilt (CHAT.bidCalm, ziel.js): „Keiner bietet“ stimmt da nicht,
  // nur „Keiner bietet mehr“. (Code-Audit 11 R71-A2, 23.12.2026: „Keiner bietet. „Ich zieh mich kurz zur Beratung zurück.““
  // stand vier Sekunden nach dem neunten Gebot in 25 Sekunden im Chat)
  for (const line of CHAT.bidCalm) ok(!/^(Keiner|Niemand) bietet\b(?! mehr)/.test(untag(line)), `bidCalm: „${line}“ kommt gleich nach einem Gebot`);
  // (und gewonnen ist da noch nichts, bis kurz vor dem Ziel darf jeder überbieten: Code-Audit 11 R83-A57, 31.12.2026: „Ein Ort hat
  // gewonnen!“ schrieb der Chat drei Sekunden nach dem letzten Gebot des Chaos)
  for (const line of CHAT.bidCalm) ok(!/\b(gewonnen|gewinnt|Zuschlag|verkauft|ersteigert)\b/.test(untag(line).replace(/„[^“]*“/g, '')), `bidCalm: „${line}“ behauptet einen Zuschlag, geboten werden darf aber noch`);
  // Was nicht in Anführungszeichen steht, sagt etwas über diesen Moment. (Code-Audit 11 R73-A4, 24.12.2026, beim Mitlesen
  // gefunden: Am Zielbrunnen stand „Angekommen! Und an einen Brunnen müssen wir auch noch denken“, in Sosberg „Heute
  // zweisprachig?“, bei über 40.000 Zuschauern „Regie, wie viele Zuschauer? 166.000? … ach, 166“ und zum grünen Flackern
  // des Froschs „Bild falsch rum?“. Und R78-A17: CHAT.rain ist der Vorrat für den ganzen Schauer, „Der erste Tropfen!“ und
  // „Wetter kippt.“ kamen auch nach einer Minute. Was den Beginn meldet, steht in rainStart)
  const eigen = (line) => untag(line).replace(/„[^“]*“/g, '„“');
  for (const [name, re] of [['ortReached', /\bmüssen wir\b/], ['brunnenTV', /\bzweisprachig\b/], ['frog', /\bfalsch rum\b|\bauf dem Kopf\b/],
    ['rain', /\b[Ee]rste[rn]? Tropfen\b|\bkippt\b|\bfängt es\b|\b[Ee]ben noch trocken\b|\bziehen auf\b/]]) {
    for (const line of CHAT[name]) ok(!re.test(eigen(line)), `${name}: „${line}“ passt nicht zum Moment`);
  }
  // … und das Bild lobt auch im Regen nur, wer eins hat. (ansagelage-test mit verschobenem Zufall, 24.12.2026: „Regen in
  // Full HD 🌧“ stand eine halbe Minute nach einem Funkloch im Chat)
  const bildImRegen = CHAT.rain.filter((l) => /\bFull HD\b/.test(eigen(l)));
  for (const line of bildImRegen) ok(tags(line).includes('netz'), `rain: „${line}“ lobt das Bild ohne netz`);
  ok(bildImRegen.length >= 2, `rain: nur ${bildImRegen.length} Zeilen loben das Bild – sucht der Prüfstand noch?`);
  // … und wie viele gerade zuschauen, nennt nur das Glotzometer ({n}): Jede andere Zahl ist mit ihrem Jahr, „früher“ oder
  // „ab“ von damals
  let glotz = 0;
  const zeilenAlle = Object.values(CHAT).filter(Array.isArray).flat();
  for (const line of zeilenAlle.filter((l) => tags(l).some((k) => k === 'glotz' || k === 'stabil') && /\d/.test(eigen(l)))) {
    glotz++;
    ok(/\b20\d\d\b|\bFrüher\b|\bAb \d+ Zuschauern\b/.test(eigen(line)), `„${line}“ nennt eine Zuschauerzahl, die nicht stimmt`);
  }
  ok(glotz >= 5, `Nur ${glotz} Zeilen zur Zuschauerzahl nennen eine Zahl – sucht der Prüfstand noch?`);
  // … auch in einem Zitat. (Code-Audit 11 R81-A22, 30.12.2026, beim Mitlesen: „Ich habe kein Erfolgsgeheimnis, deswegen sind
  // wir immer noch nur 300“ schrieb der Chat neben einem Glotzometer von 960, und „zwischen 200 und 300 Zuschauern“ bei
  // über 2.000. Ohne Jahr stehen hier nur die, in denen er etwas anderes zählt oder die immer stimmen)
  const ANDERS_GEZAEHLT = [/^\[glotz\] Adam-Brauch: /, /^\[ort\] Adam fragt ja vorher immer /, /^\[laden\] Snack\? /, /10, 12 Leute klatschen/, /zwei Leute klatschen/,
    /^Popcorn-Zeit! .*über 200 Leuten gleichzeitig zu essen/];
  const GEZAEHLT = /„[^“]*(\b\d[\d.]*|\bzwei|\bhunderte) (Zuschauern?|Leuten?|Party ?[Pp]eople)\b[^“]*“|„[^“]*\b(nur|wieder) \d[\d.]*“/;
  let gezaehlt = 0;
  for (const line of zeilenAlle.filter((l) => GEZAEHLT.test(l))) {
    gezaehlt++;
    ok(/\b20\d\d\b|\b[Ff]rüher\b|\bhieß es\b/.test(eigen(line)) || tags(line).some((k) => /^ueber\d/.test(k)) || ANDERS_GEZAEHLT.some((re) => re.test(line)),
      `„${line}“ zitiert eine Zuschauerzahl von damals ohne ihr Jahr, das Glotzometer zeigt eine andere`);
  }
  ok(gezaehlt >= 15, `Nur ${gezaehlt} Zitate mit einer Zuschauerzahl – sucht der Prüfstand noch?`);
  // … und „schon wieder“ heißt es erst beim zweiten Mal: mit einem Stichwort, das ein Vorher kennt, mit einem Jahr, oder der
  // Anlass selbst wiederholt sich (eine Serie knapper Manöver, das zuckende Wischblatt, das Netz nach dem Funkloch).
  // (Code-Audit 11 R81-A23, 30.12.2026: „Steht schon wieder“ kam beim ersten Halt, „Schon wieder wenden“ bei der ersten Wende)
  const VORHER = ['umgestellt', 'wieder', 'ziele', 'mehrabos', 'polizeiwieder', 'polizei3'];
  const WIEDERHOLT = ['nearMissSerie', 'wiper', 'funklochBack'];
  let nochmal = 0;
  for (const [name, list] of Object.entries(CHAT)) {
    for (const line of Array.isArray(list) ? list.filter((l) => /\bschon wieder\b/i.test(eigen(l))) : []) {
      nochmal++;
      ok(WIEDERHOLT.includes(name) || /\b20\d\d\b/.test(eigen(line)) || tags(line).some((k) => VORHER.includes(k)), `${name}: „${line}“ kann auch beim ersten Mal kommen`);
    }
  }
  ok(nochmal >= 10, `Nur ${nochmal} Zeilen mit „schon wieder“ – sucht der Prüfstand noch?`);
  // … und misst eine Zeile heute an einer Zahl von damals, trägt sie das Stichwort mit genau dieser Zahl. (R74-A1: „Ostern
  // 2024 haben über 7000 zugeguckt. Da geht noch was“ konnte auch bei 30.000 Zuschauern kommen, „sind es wieder nur 3.000“
  // kam bei 2.486)
  const MISST = [[/\bgeht noch was\b|\bknacken wir\b/i, 'unter'], [/\bheute mehr\b|\bwieder nur\b/i, 'ueber']];
  const gemessen = zeilenAlle.flatMap((line) => {
    const damals = (untag(line).match(/\b\d{1,3}(?:\.\d{3})+\b|\b\d{4,}\b/g) || []).map((z) => Number(z.replace(/\./g, ''))).find((z) => !(z > 1900 && z < 2100));
    return damals ? MISST.filter(([re]) => re.test(line)).map(([, wie]) => ({ line, wie, damals })) : [];
  });
  for (const { line, wie, damals } of gemessen) {
    ok(tags(line).includes(wie + damals), `„${line}“ misst heute an ${damals} Zuschauern, ohne Stichwort ${wie}${damals}`);
    for (const d of [-1, 1]) ok(FACTS[wie + damals]?.({ viewers: damals + d }) === (wie === 'ueber') === (d > 0), `Stichwort ${wie}${damals} stimmt bei ${damals + d} Zuschauern nicht`);
  }
  ok(gemessen.length >= 5, `Nur ${gemessen.length} Zeilen messen heute an damals – sucht der Prüfstand noch?`);
  // … und wer vom Wischer redet oder Mini Adam in den Wagen setzt, braucht das Stichwort wagen: Der Chat plaudert auch in
  // den Szenen, in denen das Bild etwas anderes zeigt. (Code-Audit 11 R73-A8, 24.12.2026: „Gut, dass Mini Adam im Auto
  // sitzt 😎“ konnte kommen, während er am Kaugummiautomaten draußen im Regen auf der Kiste stand)
  {
    const WAGEN = /\bWischer\b|^Wisch!|\bHände am Lenkrad\b|\bam Steuer!|\bMini Adam (im Auto|im Trockenen)\b|\bschon im Tesla\b|^Fenster zu!/;
    const sagt = ['ambient', 'cheerful', 'restless', 'meme', 'rain', 'rainStart', 'rainEnd'].flatMap((name) => CHAT[name].filter((l) => WAGEN.test(eigen(l))).map((l) => [name, l]));
    // cockpit setzt wagen voraus und schließt zusätzlich die Drohne und den Ladestopp aus.
    for (const [name, line] of sagt) ok(tags(line).some((k) => k === 'wagen' || k === 'cockpit'), `${name}: „${line}“ kommt auch, wenn das Bild den Wagen nicht zeigt (Stichwort [wagen] oder [cockpit] fehlt)`);
    ok(sagt.length >= 11, `Nur ${sagt.length} Zeilen reden vom Wischer oder von Mini Adam im Wagen – sucht der Prüfstand noch?`);
  }
  // Welche Tageszeit gerade ist, weiß keine Zeile ohne ihr Stichwort: Feierabend und heute Abend gibt es sonst nur am Ende
  // des Streams und bei kleinen Streamern, die nach ihrem eigenen Stream vorbeikommen. (Code-Audit 11 R71-A3, 23.12.2026:
  // „Feierabend? Adam-Plan 2017 …“ stand um zehn Uhr vormittags im Chat, „das läuft heute Abend in der Lokalzeit“ kam
  // auch nachts; R71-A14: „Bestes Foto des Abends!“ nach einem Blitzer am Vormittag)
  {
    const MEMES = await import('../src/data-memes.js');
    const UHR = /\bheute (Abend|Nacht|früh|Morgen|Mittag|Vormittag|Nachmittag)\b|^Feierabend\b|\bdes Abends\b/i;
    let mit = 0;
    const pruefe = (v, weg) => {
      if (typeof v === 'string') {
        if (!UHR.test(untag(v).replace(/„[^“]*“/g, '„“'))) return;
        mit++;
        ok(/\.(streamEnde|kleinHallo)$/.test(weg) || tags(v).some((k) => ['spaet', 'dunkelt', 'primetime'].includes(k)), `${weg}: „${v}“ behauptet eine Tageszeit ohne Stichwort`);
      } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) pruefe(x, Array.isArray(v) ? weg : `${weg}.${k}`);
    };
    for (const [weg, v] of Object.entries({ ...DATA, ...MEMES })) pruefe(v, weg);
    ok(mit >= 4, `Tageszeit: ${mit} Zeilen – prüft der Abschnitt noch?`);
  }
  // Das Navi will wenden (CHAT.ortWende): in welche Himmelsrichtung er gerade fuhr, weiß keine feste Zeile. Wer eine nennt,
  // erzählt von früher und sagt das zuerst. (Code-Audit 11 R70-A8, 23.12.2026: „Stundenlang nach Norden, und jetzt zurück.
  // Wie Ostern 2024 😂“ stand auch auf dem Weg nach Süden im Chat)
  for (const line of CHAT.ortWende) if (/\b(Norden|Süden|Osten|Westen)\b/.test(line)) ok(/^[^.!?]*\b20\d\d:/.test(untag(line)), `ortWende: „${line}“ behauptet, in welche Richtung er gerade fuhr`);
  // Wer zum Sprachstudio oder zu einer Durchsage eine Stimme beim Namen nennt, meint die, die eben sprach: Die Zeile
  // braucht ihr Stichwort (Code-Audit 11 R67-A2, 23.12.2026: „Karla spricht!“ stand nach einer Durchsage von Brüll-William
  // im Chat, „Das war bestimmt Brüll-William“ nach einer von Fräulein Kassandra) – außer sie erzählt von früher oder ruft
  // nach ihr.
  {
    const STIMMEN = [[/\bkarla\b/i, 'karla'], [/\bweronika\b/i, 'weronika'], [/\bkassandra\b/i, 'kassandra'], [/\bwilliam\b/i, 'william'], [/\bkevin\b/i, 'kevin']];
    const FREI = [/^441 Durchsagen hatte Fräulein Kassandra 2018/, /^„Kassandra, wie viele Zuschauer haben wir jetzt\?“/, /^Fräulein Kassandra, bitte den Unterhosen-Witz/];
    const alle = Object.values(CHAT).flat(3).filter((l) => typeof l === 'string');
    let genannt = 0;
    for (const line of new Set(alle)) {
      const t = tags(line);
      const text = untag(line);
      for (const [re, key] of STIMMEN) {
        if (t.includes(key)) genannt++;
        if (re.test(text) && t.some((k) => k === 'studio' || k === 'durchsage') && !FREI.some((f) => f.test(text))) ok(t.includes(key), `„${line}“ nennt eine Stimme, die vielleicht gar nicht sprach (Stichwort [${key}] fehlt)`);
      }
    }
    ok(genannt >= 8, `nur ${genannt} Chatzeilen zu einer Stimme – sucht der Prüfstand noch?`);
    // … und das Stichwort gilt 20 Sekunden lang, nur für sie
    const g = makeStream({ driver: DRIVERS.mittel, seed: 1 }).game;
    for (const [, sprach] of STIMMEN) {
      for (const her of [5, 25]) {
        g.said = { ...g.said, t: g.t - her, voice: sprach };
        const an = STIMMEN.map(([, k]) => k).filter((k) => k in FACTS && FACTS[k](g));
        ok(an.join() === (her < 20 && sprach in FACTS ? sprach : ''), `${her} s nach einer Durchsage von ${sprach} gilt „${an.join(', ')}“`);
      }
    }
  }
  // Lob auf flotte Runden (CHAT.flott): Was vom Tempo dieses Augenblicks schwärmt, kommt nur in flotter Fahrt (zuegig),
  // was Ziele zählt, erst ab dem zweiten (22.12.2026: „Wir kommen unterwegs nicht mehr zum Halten“ stand auch an der
  // Ladesäule und am Brunnen im Chat, „Schon wieder ein Ziel geschafft?!“ in der ersten Runde. Code-Audit 11 R70-A17,
  // 23.12.2026: „Flott! Höchsttempo!“ auch bei 73 km/h auf der Autobahn).
  {
    const LOB = [
      [/\b(zu|so) (flott|schnell)\b|^Flott!|\bläuft flott\b|\bfliegen\b|\bheben\b.*\bab\b|\bzum Halten\b|\bVollgas\b|\bkm\/h\b|\bGeschwindigkeit\b|tempo\b|\bkommt kaum hinterher\b|\bweiter!|^Freie Bahn!|\bzack zack\b|Trödel/i, 'zuegig'],
      [/\bZiel um Ziel\b|\bwieder ein Ziel\b/, 'ziele'],
      // (wer bieten soll, darf es noch: Audit 11 R82-A37)
      [/\bBieter\b/, 'offen'],
      [/\bBieter\b/, 'zuegig'],
    ];
    for (const line of CHAT.flott) for (const [re, key] of LOB) if (re.test(untag(line))) ok(tags(line).includes(key), `flott: „${line}“ behauptet etwas (${key}) ohne Stichwort`);
    // … und im Stream: keine davon am Brunnen oder an der Säule, kein Lob in den ersten 150 s, und keins aufs Tempo, solange
    // er langsam rollt (ab der zwölften Minute fährt er von neun Minuten je drei nur 75 km/h)
    const roh = new Map(CHAT.flott.map((l) => [untag(l), tags(l)]));
    let lobe = 0;
    let ohneZiel = 0;
    let lahm = 0;
    for (const seed of [21, 23, 24]) {
      const driver = { ...DRIVERS.zuegig };
      const S = makeStream({ driver, seed, endless: true, live: true, charge: true });
      const { game } = S;
      const chat = S.game.ui.chat;
      game.ui.chat = (m) => {
        const t = m.bot ? null : roh.get(m.text);
        if (t) {
          lobe++;
          if (game.stats.naviReached < 2) ohneZiel++;
          ok(game.t >= 150, `flott: „${m.text}“ nach ${game.t.toFixed(0)} s, da ist noch nichts gefahren`);
          if (game.rolltLangsam()) lahm++;
          ok(!t.includes('zuegig') || (!game.tv && !game.charging && game.player.kmh >= 3), `flott: „${m.text}“, der Wagen steht (${game.tv ? 'am Brunnen' : game.charging ? 'an der Säule' : 'am Rand'})`);
          ok(!LOB[0][0].test(m.text) || !game.rolltLangsam(), `flott: „${m.text}“ bei ${game.player.kmh.toFixed(0)} km/h (${S.trip.section.kind})`);
          ok(!t.includes('ziele') || game.stats.naviReached >= 2, `flott: „${m.text}“ nach ${game.stats.naviReached} Zielen`);
        }
        return chat.call(game.ui, m);
      };
      for (let k = 0; k < 2700; k++) {
        driver.cruise = k > 720 && (k - 720) % 540 < 180 ? 75 : DRIVERS.zuegig.cruise;
        S.step(1);
      }
    }
    ok(lobe > 60 && ohneZiel > 5 && lahm > 3, `flott: nur ${lobe} Zeilen im Stream, ${ohneZiel} vor dem zweiten Ziel, ${lahm}, während er langsam rollt – prüft der Abschnitt noch?`);
  }
  // (samt den eigenen Durchsagen der Orte, data-orte-durchsagen.js)
  for (const d of [...DURCHSAGEN, ...Object.values(ORT_DURCHSAGEN).flat()]) {
    audited++;
    const when = d.when ? d.when.split(' ') : [];
    ok(when.every((k) => k in FACTS), `Durchsage mit unbekanntem when: ${d.text}`);
    for (const [re, key] of RULES) if (re.test(d.text) && !FREE.has(d.text)) ok(when.includes(key), `Durchsage „${d.text}“ behauptet etwas (${key}) ohne when`);
    ok(!/Ich biete|Neues Ziel/.test(d.text), `Durchsage gibt ein Gebot vor, das es nicht gibt: ${d.text}`);
  }
  // Das Stichwort eines Orts gilt schon, wenn er erst im Navi steht, und ebenso auf der Durchfahrt zu einem anderen Ziel
  // (ereignisse.js hier): Eine Zeile damit sagt weder, dass der Wagen schon dort ist, noch, dass er dorthin will. (Code-Audit
  // 11 R71-A7, 23.12.2026: „Mini Adam, du bist ja in Hamburg!“ kam schon eine Viertelstunde vor Hamburg, „Trier im Navi!“ auch
  // auf der Durchfahrt nach Luxemburg)
  {
    const ORTE = Object.keys(FACTS).filter((k) => /=>\s*hier\(g, /.test(String(FACTS[k])));
    const DORT = /\bhier\b|\b(du bist|bist du|wir sind|sind wir|ihr seid)\b[^.!?]*\b(in|da|dort)\b|\b(geht|fahren|auf) nach\b|\bim Navi\b/i;
    let mit = 0;
    for (const z of [...Object.values(general).flat().map((l) => ({ text: untag(l), when: tags(l) })), ...DURCHSAGEN.map((d) => ({ text: d.text, when: d.when ? d.when.split(' ') : [] }))]) {
      if (!z.when.some((k) => ORTE.includes(k))) continue;
      mit++;
      ok(!DORT.test(z.text.replace(/„[^“]*“/g, '„“')), `„${z.text}“ [${z.when.join(' ')}] weiß nicht, ob der Wagen schon dort ist und ob er dorthin will`);
    }
    ok(ORTE.length >= 14 && mit >= 40, `Ortsstichworte: ${ORTE.length} Orte, ${mit} Zeilen – prüft der Abschnitt noch?`);
    // … Trier dagegen meint in jeder Zeile das Navi-Ziel (wie siegen und gifhorn)
    const an = (name) => places.findIndex((q) => q.name === name);
    const lage = (ziel, hier) => FACTS.trier({ navi: { target: { place: an(ziel), special: DATA.INSIDER_ORTE[ziel]?.special } }, world: { trip: () => ({ section: { kind: 'stadt', place: an(hier) } }) } });
    ok(an('Trier') >= 0 && lage('Trier', 'Koblenz') && !lage('Luxemburg', 'Trier'), `Stichwort trier: mit Trier als Ziel ${lage('Trier', 'Koblenz')}, auf der Durchfahrt nach Luxemburg ${lage('Luxemburg', 'Trier')}`);
  }
  // … und spaet an der Reiseuhr (game.clock, Start 10 Uhr): Die dunkle Landstraße kommt ab 20 Uhr bis zum Ende der Nacht
  // um 5 Uhr, vorher nicht (Eigentümer, 19.12.2026, „Nur abends“: „Sie kommt auf der Landstraße erst ab 20 Uhr Reiseuhr“)
  {
    const g = makeStream({ driver: DRIVERS.mittel, seed: 3 }).game;
    const dunkel = DURCHSAGEN.find((d) => /Landstraße ist es so dunkel/.test(d.text));
    g.roadKind = () => 'land';
    const um = (h, m) => ((g.clock = h * 60 + m), g.dsFits(dunkel));
    const uhr = [[18, 0], [19, 59], [20, 0], [23, 30], [24 + 4, 59], [24 + 5, 0]].map(([h, m]) => um(h, m));
    ok(dunkel && uhr.join() === 'false,false,true,true,true,false', `„Landstraße so dunkel“ um 18:00, 19:59, 20:00, 23:30, 4:59, 5:00 Reiseuhr: ${uhr.join(', ')} (erwartet nur ab 20 Uhr bis 5 Uhr)`);
    g.roadKind = () => 'ab';
    ok(!um(21, 0), '„Landstraße so dunkel“ um 21 Uhr auf der Autobahn');
  }
  // „Meine erste Spende!“ und „Ich bin gerade erst reingekommen“ lässt nur sagen, von wem in diesem Stream noch nichts kam
  // (Code-Audit 11 R71-A19, 23.12.2026: Der Käufer kam blind aus der Namensfolge, nach einer Stunde hatten 263 der 900
  // schon gespendet. Und R78-A5, 24.12.2026)
  {
    const neulinge = DURCHSAGEN.filter((d) => /\berste Spende\b|\b(eben|gerade|grade?) (erst )?(rein|dazu)gekommen\b|\b(bin neu|neu hier|zum ersten Mal (hier|dabei))\b/i.test(d.text));
    ok(neulinge.length === 2 && DURCHSAGEN.every((d) => neulinge.includes(d) === (d.when === 'neuling')), `Stichwort neuling: ${neulinge.map((d) => `„${d.text}“ (${d.when})`).join(', ')}`);
    for (const d of neulinge) {
      const g = makeStream({ driver: DRIVERS.mittel, seed: 3 }).game;
      // (von den ersten 40 Käufern der Folge kam schon etwas: eine Spende, ein Gebot oder ein Wort im Chat)
      g.ds.reset(5);
      const schon = Array.from({ length: 40 }, () => g.ds.buyer());
      schon.forEach((n, i) => (i % 3 === 0 ? g.schrieb.add(n) : (g.fans[i % 3 === 1 ? 'donors' : 'bids'][n] = { sum: 2, n: 1 })));
      g.ds.reset(5);
      const andere = g.dsKaeufer(DURCHSAGEN.find((x) => !x.when));
      const neu = schon.map((n, i) => (g.ds.reset(5), schon.slice(0, i).forEach(() => g.ds.buyer()), g.dsKaeufer(d)));
      ok(andere === schon[0] && neu.every((n) => !schon.includes(n)), `Käufer von „${d.text}“: ${neu.filter((n) => schon.includes(n)).length} von 40 waren schon da, sonst ${andere} (erwartet ${schon[0]})`);
      // … und springt sie für eine andere ein, die nicht mehr stimmt (deren Käufer steht fest), gilt es genauso
      const kauft = (name) => {
        Object.assign(g.ds, { pending: null, buyer: () => name, draw: () => ALLGEMEIN.findIndex((x) => !x.when) });
        g.T.durchsage = 0;
        g.updateDurchsagen();
        return g.ds.pending?.name === name && g.dsFits(d);
      };
      const ersatz = [kauft('Neuling1'), kauft(schon[0]), kauft('Neuling1')];
      g.ds.pending = null;
      ok(ersatz.join() === 'true,false,false' && g.dsFits(d), `„${d.text}“ als Ersatz: beim ersten Kauf ${ersatz[0]}, nach einem Wort im Chat ${ersatz[1]}, beim zweiten Kauf ${ersatz[2]}, noch ohne Käufer ${g.dsFits(d)}`);
    }
  }
  // „Zur Lage“, also gern vor den allgemeinen (DS.lage), kommt nur eine Durchsage, die von der Lage handelt. Ein Stichwort,
  // das nur ausschließt, wann sie falsch wäre, gilt fast immer: Damit käme sie in jedem Stream (Code-Audit 11 R78-A6,
  // 24.12.2026: „meine erste Spende!“ und „Nächstes Ziel ist bitte Siegen.“ in 27 von 28 Streams)
  {
    const g = makeStream({ driver: DRIVERS.mittel, seed: 3 }).game;
    const oft = new Map();
    for (let k = 0; k < 400; k++) {
      g.ds.reset(k);
      for (let n = 0; n < 20; n++) {
        const i = g.ds.draw((d) => !zurLage(d));
        oft.set(i, (oft.get(i) || 0) + 1);
      }
    }
    const mittel = (400 * 20) / oft.size;
    const nurOhne = ALLGEMEIN.map((d, i) => [d, i]).filter(([d]) => d.when && !zurLage(d));
    const zuOft = nurOhne.filter(([, i]) => !(oft.get(i) < 1.5 * mittel));
    ok(nurOhne.length >= 3 && !zuOft.length, `Durchsagen ohne Lage: ${zuOft.map(([d, i]) => `„${d.text}“ ${oft.get(i)} Mal in 400 Streams`).join(', ')} (im Mittel ${mittel.toFixed(0)})`);
  }
  // „Der alte Mini Adam würde …“ behauptet, dass er es jetzt nicht tut (Eigentümer, 01.12.2026: nie etwas, das er im
  // Spiel tut). Audit 11 R3: „… würde jetzt schön rechts fahren.“ kam auch auf der rechten Spur. Jede solche Zeile
  // braucht ein Stichwort, das den Gegensatz wahr macht, oder hier den Grund, warum er immer stimmt.
  const IMMER = {
    'Der alte Mini Adam würde Siegen sofort überbieten lassen.': 'Mini Adam lässt im Spiel nie selbst überbieten',
    'Der alte Mini Adam würde sich die ganze Bürstenliste bis zum Ende anhören.': 'die Bürstenfrau sagt ihre Liste im Spiel nie auf',
    'Der alte Mini Adam würde jetzt ein Fischbrötchen kaufen. Vorher fragt er nach dem Preis.': 'Mini Adam kauft im Spiel nie ein Fischbrötchen',
  };
  const GEGENSATZ = [[/rechts fahren/, 'nichtrechts']];
  for (const d of DURCHSAGEN.filter((x) => /alte Mini Adam würde/.test(x.text))) {
    audited++;
    const when = d.when ? d.when.split(' ') : [];
    ok(when.length || IMMER[d.text], `„${d.text}“ ohne Stichwort für den Gegensatz`);
    for (const [re, key] of GEGENSATZ) if (re.test(d.text)) ok(when.includes(key), `„${d.text}“ kommt auch, wenn er es gerade tut (ohne ${key})`);
  }
  // … und das Stichwort am echten Wagen: auf jeder der vier Spuren der Autobahn, in einer Baustelle mit gesperrten
  // rechten Spuren und neben einem Einfädelstreifen (der zählt nicht als rechte Spur)
  {
    const g = makeStream({ driver: DRIVERS.mittel, seed: 1 }).game;
    const p = g.player;
    const at = (x) => ((p.x = x), FACTS.nichtrechts(g));
    p.setLimits({ lanes: null, extraLane: null, left: -7.8, right: 10 });
    const vier = [-5.625, -1.875, 1.875, 5.625].map(at);
    ok(vier.join() === 'true,true,true,false', `nichtrechts auf den Spuren links … rechts: ${vier.join(', ')}`);
    p.setLimits({ lanes: [{ x: -5.625, dir: 1 }, { x: -1.875, dir: 1 }, { x: 1.875, dir: 1, closed: true }, { x: 5.625, dir: 1, closed: true }] });
    ok(!at(-1.875) && at(-5.625), `nichtrechts in der Baustelle (rechts gesperrt): ${at(-1.875)}, ${at(-5.625)}`);
    p.setLimits({ lanes: null, extraLane: 9.0 });
    ok(!at(5.625) && at(1.875), `nichtrechts neben dem Einfädelstreifen: ${at(5.625)}, ${at(1.875)}`);
    p.setLimits({ extraLane: null });
  }
  // Was eine Zeile als Tatsache über seine Fahrt sagt, braucht das Stichwort, das es wahr macht (der Eigentümer,
  // 19.12.2026, zur „Verkehrsmeldung: Ein Mini Adam fährt rechts. Die linke Spur kostet eine Spende.“: „Ich würde bei dem
  // Satz erwarten, dass Mini Adam wirklich auf der rechten Spur fährt und trödelt.“ – sie kam auch, wenn er links fuhr).
  // Alle Texte aus data.js samt Chat: Durchsagen mit when, Zeilen mit [Stichworten].
  {
    // (die linke Spur kostet nur dann etwas, wenn sie zu ist: Code-Audit 11 R68-A1, 23.12.2026, Kassandra sagte es, während
    // sie noch zehn Sekunden frei war; R70-A18, der Chat schrieb „links kostet extra“, neun Sekunden nachdem jemand sie
    // freigeschaltet hatte; R71-A12, Brüll-William schickte ihn nach rechts, zehn Sekunden nachdem der Chat ihm die linke
    // Spur bezahlt hatte. Die Rechnung der Werkstatt kommt erst am Ziel: „James meldet gleich die Rechnung“ hieß es zehn
    // Minuten vorher, R71-A13. Und nach 27 Stunden Sendezeit ist „27 Stunden am Stück. Und wir jammern jetzt schon“ so
    // falsch wie nach 25 „24 Stunden 23 Minuten lief der XXL-Stream 2025. Da geht noch was“, R71-A15. In Fulda steht der
    // Glühwein auch nicht im Juli bereit, R71-A18)
    const BEHAUPTET = [
      [/\bMini Adam fährt rechts\b|\bfährst (du )?rechts\b/, ['ab', 'rechts', 'troedelt']],
      [/\blink(e Spur|s) kostet\b/, ['linkszu']],
      [/(?<!würde jetzt )\b(schön|bitte) rechts (bleiben|fahren)\b/i, ['ab', 'linkszu']],
      [/\bgleich (die|eine) Rechnung\b/, ['nah']],
      [/\b2\d Stunden\b.*\b(noch was|jetzt schon)\b/, ['rekord']],
      [/\b(Glühwein|Punsch)\b.*\bsteht bereit\b|\bdiesmal\b.*\bWeihnachtsmarkt\b/i, ['advent']],
      // (das durchgestrichene Ortsschild steht am Ende des Orts, nicht mittendrin: Code-Audit 11 R78-A15, 24.12.2026)
      [/\bOrtsschild durchgestrichen\b/, ['ortsende']],
      // (die Pampa liegt nicht mitten in Mailand: Code-Audit 11 R73-A9, 24.12.2026)
      [/\bSelbst aus der Pampa\b/, ['land']],
      // (OMI, der Mittelbildschirm, die Hände am Lenkrad und der Wunsch nach der Drohne: nur, solange das Bild das Cockpit zeigt. Code-Audit 11
      // R74-A3, 24.12.2026)
      [/\bWann wieder Drohne\b|\bOMI guckt\b|\bRückfahrkamera an\b|\bHände am Lenkrad\b/, ['cockpit']],
      // (nach dem Lied fragt nur, wer eins hört: Code-Audit 11 R76-A2, 24.12.2026)
      [/\b(läuft|spielt)\b.*\bRadio\?/, ['radio']],
      // (der Chat bietet gerade – offen heißt nur, dass er darf: Code-Audit 11 R76-A6, 24.12.2026)
      [/\bbietet schon wieder\b|\bGebote laufen\b|^Neues Gebot\b|\bnicht retten vor Vorschlägen\b|\beng da oben\b/, ['offen', 'geboten']],
      [/^Keine Ideen\?/, ['offen', 'ungeboten']],
      // (den Anlass, unter dem das Sprachstudio das sagt, tragen auch gewöhnliches Überholen und die Leitplanke: Code-Audit
      // 11 R78-A12 und R78-A13, 24.12.2026)
      [/\b[Ss]o knapp überholt\b/, ['knapp']],
      [/^Der Rempler hat\b|\bAbstand zu den anderen\b|\btrotz Patzer\b/, ['rempler']],
      // (der Eigentümer, 24.12.2026: „Bitte prüfe nochmal, ob die Durchsagen wirklich zur aktuellen Situation passen.“ In
      // vier mitgelesenen Streams kamen „Bitte rechts fahren“, als er längst ganz rechts fuhr, „Die linke Spur ist frei!“
      // im Ort, „heiter bis Alter“ im Regen, „Akku leer, Laune voll!“ bei vollem Akku, „fährt wie ein Profi“ gleich nach
      // einem Rempler und die Leitplanke, wo keine steht. An der Lage selbst gemessen: ansagelage-test)
      [/^Bitte rechts fahren\b/, ['nichtrechts']],
      [/\bschön rechts bleiben\b/, ['rechts']],
      [/\bDie linke Spur ist frei\b|^Linke Spur frei, Chat dabei\b/, ['links', 'ab']],
      [/\bheiter bis\b/, ['trocken']],
      [/(?<!\bIst der )\bAkku (fast )?leer\b|\bAkku geht zur Neige\b/, ['akku']],
      [/\bfährt wie ein Profi\b/, ['sauber']],
      [/\bLeitplanke\b/, ['ab']],
      // (niemand überholt ihn: Code-Audit 11 R77-A1, 24.12.2026)
      [/\bzieht (keiner|niemand) mehr an uns vorbei\b|\buns überholt (keiner|niemand)\b|\b(keiner|niemand) überholt uns\b/i, ['vorn']],
      // (die Zuschauerzahl steht nicht, während sie steigt oder fällt: Code-Audit 11 R74-A1, 24.12.2026. Und R74-A2: „Der
      // Keller hat WLAN, alle bleiben dran“, sagte das Sprachstudio bei schlechtester Laune, und sie gingen)
      [/\bZuschauer(zahl)? (steht|hält|stabil)\b|^Zahl steht\b|\bwerden nicht weniger\b|\balle bleiben dran\b/i, ['stabil']],
      [REKORD_2021, ['rekord']],
      // (wie warm es ist, steht im Cockpit: „… im Plus – … ich meine nur die Temperaturen“ schrieb der Chat bei −2 °C, „Kalte
      // Füße?“ bei 19. Code-Audit 11 R80-A2, 30.12.2026)
      [/\bim Plus\b.*\bTemperaturen\b/, ['plusgrade']],
      [/^Hitzecheck\b|^Warm hier\?|^Mücken hier\?|^Fliegen auf der Scheibe\?|\bmit Schatten“\?|\bdie Füße abkühlen\b/, ['warm']],
      [/^Kalte Füße\?|\bkalt ist es\b|^Kalt(,| und) nass\b/, ['kalt']],
      // (und was am Himmel zu sehen ist: „… warum bei gutem Wetter so viele im Stream sind. Na, wegen dir! ☀️“ und „Mond am
      // Himmel?“ schrieb der Chat mitten im Schneetreiben, das erste auch um vier Uhr früh. Code-Audit 11 R80-A8, 30.12.2026,
      // in vierzig Winterfahrten mit Schneefall mitgelesen)
      [/\bbei gutem Wetter\b/, ['trocken', 'hell']],
      [/^Mond (am Himmel\?|in Full HD\b)/, ['spaet', 'dunkel', 'trocken']],
      // (das Radio läuft auch in der Stadt und beim Laden: Code-Audit 11 R80-A9, 30.12.2026)
      [/\bfür die Autobahn\b/, ['ab']],
      // („… hier für 50 Euro bekommen. Was ist hier los in Deutschland?“ schrieb der Chat in Vaduz, „Regen an, Regen aus“ im
      // ersten Regen. Code-Audit 11 R82-A44 und R82-A46, 31.12.2026, beim Mitlesen)
      [/\bhier\b.*\bin Deutschland\b/, ['deutschland']],
      // („Wäre Mini Adam Kanzler, gäbe es hier überall Vier K“, sagte Karla auf der Autobahn hinter Rom. Code-Audit 11 R83-A49,
      // 31.12.2026)
      [/\bKanzler\b.*\bhier\b/, ['deutschland']],
      // („Was ist denn los auf dem German Highway hier?“ schrieb der Chat zum Megafon in Barcelona, „Auf deutschen Autobahnen
      // liegen leider kaum Pilze“ auf der A-68 in Spanien. Code-Audit 11 R83-A55, 31.12.2026)
      [/\bGerman Highway\b|\b[Aa]uf deutschen Autobahnen\b/, ['ab', 'deutschland']],
      [/^Regen an, Regen aus\b/, ['wiederregen']],
      // („Boden ist Lava? Ja, dann gehe ich auf den Schnee.“ schrieb der Chat auch im Juli, und am Salzburger Dom fragte er
      // mittags „Zu dunkel?“. Code-Audit 11 R83-A59 und R83-A60, 31.12.2026)
      [/\bauf den Schnee\b/, ['schnee']],
      [/^Zu dunkel\?/, ['dunkel']],
    ];
    const sammle = (v, ziel, tief = 0) => {
      if (typeof v === 'string') ziel.push({ text: untag(v), when: v.startsWith('[') ? v.slice(1, v.indexOf(']')).split(' ') : [] });
      else if (Array.isArray(v)) v.forEach((x) => sammle(x, ziel, tief + 1));
      else if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && tief < 9) {
        if (typeof v.text === 'string' && 'voice' in v) ziel.push({ text: v.text, when: (v.when ?? v.anderswo ?? '').split(' ') });
        else Object.values(v).forEach((x) => sammle(x, ziel, tief + 1));
      }
      return ziel;
    };
    const zeilen = sammle(Object.values(DATA), []);
    // (und alle anderen Vorräte: Memes, Orte, Länder, Bauwerke, Läden, Baustelle, Lava … Bis zum 31.12.2026 sah der Prüfstand
    // nur data.js, und vier Zeilen draußen stimmten nicht: Code-Audit 11 R83-A58 bis R83-A61. Drei behaupten nichts über
    // jetzt: das Stück eines Namens, James über den Kratzer selbst und eine Erinnerung mit Jahr)
    const src = new URL('../src/', import.meta.url);
    const js = (ordner) => readdirSync(new URL(ordner, src)).filter((f) => f.endsWith('.js')).map((f) => ordner + f);
    const draussen = [];
    for (const f of [...js('').filter((f) => /^data-/.test(f)), ...js('game/')]) sammle(Object.values(await import(new URL(f, src))), draussen);
    ok(draussen.length > 10000, `Außerhalb von data.js nur ${draussen.length} Zeilen – sucht der Prüfstand noch?`);
    const alle = [...zeilen, ...draussen];
    const NICHT_JETZT = /^Leitplanke$|^Leitplanke \{wo\} gestreift|^Halsskov 2023: /;
    let behauptet = 0;
    for (const z of alle) {
      for (const [re, keys] of BEHAUPTET) {
        if (!re.test(z.text) || NICHT_JETZT.test(z.text)) continue;
        behauptet++;
        ok(keys.every((k) => z.when.includes(k)), `„${z.text}“ behauptet etwas über seine Fahrt ohne ${keys.filter((k) => !z.when.includes(k)).join(', ')}`);
      }
    }
    ok(behauptet >= 4, `Nur ${behauptet} Zeilen behaupten etwas über seine Fahrt – sucht der Prüfstand noch?`);
    for (const { text } of alle) {
      // Eine Messe ist nur ein paar Tage im Jahr: Keine Zeile ruft sie aus, als wäre sie heute (R83-A58: „Grüne Woche!“ in Berlin)
      ok(!/^(Grüne Woche|gamescom|Buchmesse|Oktoberfest|Wiesn|Kieler Woche|Dokomi|Volksfest|Kirmes)!/i.test(text), `„${text}“ ruft das ganze Jahr eine Messe aus`);
      // … und im Verkehr sitzt niemand sichtbar am Steuer (R83-A61: „Der Fahrer winkt! 😄“ nach dem Gruß an den Tieflader)
      ok(!/\bFahrer(in)? (winkt|grinst|lacht|nickt)\b/.test(text), `„${text}“, und am Steuer ist niemand zu sehen`);
    }
    // … und das Stichwort selbst, am echten Wetter: Es gilt, sobald der erste Regen vorbei ist (nach Schnee nicht)
    {
      const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 1 });
      const W = g.weather;
      const schauer = (schnee) => {
        Object.defineProperty(g, 'schneit', { value: schnee, configurable: true });
        Object.assign(W, { active: true, target: 1, level: 1, dur: 5 });
        const imRegen = !!FACTS.wiederregen?.(g);
        for (let i = 0; i < 60 && W.active; i++) g.updateWeather(0.1, 0);
        return imRegen;
      };
      const lage = [schauer(true), schauer(false), schauer(false)];
      ok(lage.join() === 'false,false,true', `wiederregen im Schnee, im ersten und im zweiten Regen: ${lage.join(', ')}`);
    }
    // … und wer in einem Zitat ohne Ort und Jahr vom Schnee redet, meint den vor der Tür: Er muss liegen. „Einmal im Schnee
    // eskalieren müssen wir doch“ schrieb der Chat im Winter auch bei zehn Grad. Fällt er gerade, hat CHAT.snow dieselben Sätze.
    // (Code-Audit 11 R80-A11, 30.12.2026)
    {
      const flocken = new Set([CHAT.snow, CHAT.snowStart, CHAT.snowEnd].flat().map(untag));
      const schnee = zeilen.filter((z) => !flocken.has(z.text) && /^„[^“]*\bSchnee\b/.test(z.text));
      for (const z of schnee) ok(z.when.includes('schnee') && z.when.includes('trocken'), `„${z.text}“ kommt auch ohne Schnee oder doppelt zum Schneefall`);
      ok(schnee.length >= 2, `Vom Schnee vor der Tür reden nur ${schnee.length} Zeilen – sucht der Prüfstand noch?`);
    }
    // … und was von einem Ort redet wie von weit weg oder „hier“ mit ihm vergleicht, kommt nicht, während er gerade dort ist:
    // Die Zeile braucht nicht und den Namen als Stichwort (nichtgifhorn). (Code-Audit 11 R80-A10, 30.12.2026: Beim Funkloch in
    // Gifhorn sagte OMI „In Gifhorn wollte ein Hausmeister alle Frequenzen löschen. Hier war er nicht.“)
    {
      const { places, findPlace } = await import('../src/map/graph.js');
      const stichwort = (n) => 'nicht' + n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]/g, '');
      const WEIT_WEG = ['[Ii]n {ort}\\b.*\\b[Hh]ier (war|übrigens)', '[Ff]ahrt? nach {ort}', 'nun in {ort}', 'für {ort} bestellt', '[Hh]offentlich (nicht|kein).*wie in {ort}', '^Wie in {ort}', 'wie am .*in {ort}', 'Also: {ort}!'];
      const orte = new Map(places.map((o) => [o.key, new RegExp(WEIT_WEG.map((m) => m.replace('{ort}', o.key.replace(/[.()]/g, '\\$&') + '(?![a-zäöüß])')).join('|'))]));
      const gefunden = new Set();
      for (const z of [...zeilen, ...MEME_CHAT.map((l) => ({ text: untag(l), when: tags(l) }))]) {
        const text = eigen(z.text);
        for (const [ort, re] of orte) {
          if (!text.includes(ort) || !re.test(text)) continue;
          gefunden.add(ort);
          ok(z.when.includes(stichwort(ort)), `„${z.text}“ kommt auch in ${ort} (ohne ${stichwort(ort)})`);
        }
      }
      ok(gefunden.size >= 8, `Wie von weit weg: nur ${[...gefunden].join(', ')} – sucht der Prüfstand noch?`);
      // … und das Stichwort selbst: nicht im Ort, nicht auf dem Weg dorthin, sonst überall. (nichtsiegen fragt nach den Geboten, R53-T1)
      const da = (ort, ziel) => ({ navi: { target: ziel ? { place: findPlace(ziel) } : null }, world: { trip: () => ({ section: ort ? { kind: 'stadt', place: findPlace(ort) } : { kind: 'ab' } }) } });
      for (const ort of gefunden) {
        if (ort === 'Siegen') continue;
        const gilt = [da(ort), da('', ort), da('', 'Fulda'), da('Fulda')].map((x) => FACTS[stichwort(ort)]?.(x));
        ok(gilt.join() === 'false,false,true,true', `${stichwort(ort)}: in ${ort}, auf dem Weg dorthin, unterwegs und in Fulda gilt es so: ${gilt.join(', ')}`);
      }
      // … und OMI am Funkloch, die ihre Sätze der Reihe nach nimmt
      const { game: g, step, log } = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
      const echt = FACTS.nichtgifhorn;
      const omi = DATA.BOARD.funkloch.map(untag);
      for (const dort of [true, false]) {
        FACTS.nichtgifhorn = () => !dort;
        const ab = log.say.length;
        const gesagt = () => new Set(log.say.slice(ab).map((x) => x.text).filter((x) => x.startsWith('[') || omi.includes(x)));
        const soll = omi.length - (dort ? 1 : 0);
        for (let i = 0; i < 60 && (i < 12 || gesagt().size < soll); i++) {
          g.T.funkloch = 0;
          step(9);
        }
        const saetze = [...gesagt()];
        ok(saetze.length === soll && saetze.some((x) => /Gifhorn/.test(x)) !== dort, `Funkloch ${dort ? 'in Gifhorn' : 'unterwegs'}: OMI sagt ${saetze.join(' | ')}`);
      }
      FACTS.nichtgifhorn = echt;
    }
    // … und wie der Wagen aussieht: kein Kratzer, alles heil, saubere Fahrt nur, wenn er in diesem Stream wirklich nichts
    // abbekommen hat, auch kein Pflaster; was vom letzten Kratzer erzählt, nur, wenn er einen hat. In „…“ steht, was
    // jemand früher gesagt hat. (Der Eigentümer, 24.12.2026: „Das Sprachstudio meldet „kein Kratzer“, aber das Auto hat
    // definitiv Kratzer abbekommen.“) Die Wette „ohne Kratzer und Rempler“ meint die nächsten Minuten, die saubere Fahrt
    // „durch die Baustelle“ nur diese, und „Alles heil?“ ist eine Frage
    const ANGESEHEN = [
      [/\b(kein(e|en)?|ohne( eine| einen)?) (Kratzer|Schrammen?|Beulen?|Dellen?|Rempler)\b(?! und Rempler)|\balles heil\b(?!\?)|\bsaubere Fahrt\b(?! durch die Baustelle)|\bunfallfrei\b|\bLack wie neu\b/i, 'unfallfrei'],
      [/\bkein neuer Kratzer\b|\bseit der letzten Schramme\b/i, 'wiedersauber'],
    ];
    for (const [re, key] of ANGESEHEN) {
      const z = zeilen.filter((x) => re.test(eigen(x.text)));
      for (const x of z) ok(x.when.includes(key), `„${x.text}“ sagt, wie der Wagen aussieht, ohne ${key}`);
      ok(z.length >= 2, `${key}: nur ${z.length} Zeilen – sucht der Prüfstand noch?`);
    }
    // Der Rekord liegt bei 14 Stunden 36 Minuten (REKORD_AIR). „Bis zum Rekord von vierzehn Stunden ist noch Zeit“ kam auch,
    // als der Stream schon länger lief (R68-A2). Und nach dem Regen kann es Nacht sein: keine Sonne (R68-A3).
    for (const z of zeilen) if (/\bRekord von\b.*\bStunden\b/.test(z.text)) ok(/Stunden (und )?(36|sechsunddreißig)\b/.test(z.text), `„${z.text}“ nennt den Rekord ohne seine Minuten`);
    // … und er ist von damals: Der XXL-Stream vom 03.07.2025 lief 24 Stunden 23 Minuten, auch das schreibt der Chat. In
    // derselben Stunde stand „Heute knacken wir den Rekord von 14 Stunden 36“ darunter (R70-A3)
    const damals = zeilen.filter((z) => REKORD_2021.test(z.text));
    ok(damals.length >= 3 && zeilen.some((z) => /24 Stunden 23 Minuten/.test(z.text)), `Rekord von 2021: ${damals.length} Zeilen – prüft der Abschnitt noch?`);
    for (const z of damals) ok(/\b2021\b|\bdamals\b/.test(z.text), `„${z.text}“ nennt einen Rekord, den der XXL-Stream von 2025 überboten hat, ohne Jahr`);
    for (const l of CHAT.rainEnd) ok(!/☀|🌞|\bSonne/.test(l), `„${l}“ kommt nach jedem Regen, auch nachts`);
    // … und die Stichworte am echten Wagen: rechts nur auf der rechtesten befahrbaren Spur (nicht auf dem
    // Einfädelstreifen), troedelt nur rollend unter TROEDELT.kmh und deutlich unter dem Limit, das hier gilt
    const g = makeStream({ driver: DRIVERS.mittel, seed: 1 }).game;
    const p = g.player;
    const rechts = (x) => ((p.x = x), !!FACTS.rechts?.(g));
    p.setLimits({ lanes: null, extraLane: null, left: -7.8, right: 10 });
    const vier = [-5.625, -1.875, 1.875, 5.625].map(rechts);
    ok(vier.join() === 'false,false,false,true', `rechts auf den Spuren links … rechts: ${vier.join(', ')}`);
    p.setLimits({ lanes: [{ x: -5.625, dir: 1 }, { x: -1.875, dir: 1 }, { x: 1.875, dir: 1, closed: true }, { x: 5.625, dir: 1, closed: true }] });
    ok(rechts(-1.875) && !rechts(-5.625), `rechts in der Baustelle (rechts gesperrt): ${rechts(-1.875)}, ${rechts(-5.625)}`);
    p.setLimits({ lanes: null, extraLane: 9.0 });
    ok(rechts(5.625) && !rechts(9.0), `rechts neben dem Einfädelstreifen: ${rechts(5.625)}, auf ihm ${rechts(9.0)}`);
    p.setLimits({ extraLane: null });
    const { TROEDELT } = await import('../src/game/parts/ereignisse.js');
    const echt = g.limitHier;
    // (schon lange genug: TROEDELT.dauer)
    g.troedel.seit = TROEDELT?.dauer ?? 0;
    const troedelt = (kmh, limit = null) => ((p.speed = kmh / 3.6), (g.limitHier = () => limit), !!FACTS.troedelt?.(g));
    const frei = [10, 29, 30, 60, 99, 100, 130].map((v) => troedelt(v));
    ok(TROEDELT && frei.join() === 'false,false,true,true,true,false,false', `troedelt ohne Limit bei 10, 29, 30, 60, 99, 100, 130 km/h: ${frei.join(', ')}`);
    const bau = [50, 63, 64, 80].map((v) => troedelt(v, 80));
    ok(bau.join() === 'true,true,false,false', `troedelt in der Baustelle (80) bei 50, 63, 64, 80 km/h: ${bau.join(', ')}`);
    g.limitHier = echt;
    // die Verkehrsmeldung selbst: nur rechts und trödelnd (in beiden Fahrseiten dasselbe Stichwort; im Linksverkehr tauscht
    // linksverkehr.js seiten die Wörter: „fährt links. Die rechte Spur …“)
    const vm = DURCHSAGEN.find((d) => /Verkehrsmeldung: Ein Mini Adam fährt rechts/.test(d.text));
    // (der Stream beginnt im Ort: die Straße unter dem Wagen hier als Autobahn)
    g.roadKind = () => 'ab';
    g.offAutobahn = false;
    const passt = (x, kmh) => ((p.x = x), (p.speed = kmh / 3.6), g.dsFits(vm));
    p.setLimits({ lanes: null, extraLane: null, left: -7.8, right: 10 });
    const lage = [[5.625, 80], [1.875, 80], [-5.625, 80], [5.625, 130], [5.625, 10]].map(([x, v]) => passt(x, v));
    ok(vm && lage.join() === 'true,false,false,false,false', `Verkehrsmeldung „fährt rechts“ rechts 80, Mitte 80, links 80, rechts 130, rechts 10 km/h: ${lage.join(', ')}`);
    ok(seitenTausch(vm.text).includes('fährt links. Die rechte Spur'), `Verkehrsmeldung im Linksverkehr: ${seitenTausch(vm.text)}`);
  }
  ok(!CHAT.crash.some((l) => /ist unterwegs/.test(l)), 'Nach dem Rempler kündigt der Chat die Polizei an, die nie kommt');
  // Stichworte nur in Vorräten, die über chatLine/fresh laufen (sonst stünde „[ab]“ im Chat)
  const src = gameSource() + mainSource();
  for (const [name, pool] of Object.entries(CHAT)) {
    if (!Array.isArray(pool) || !pool.some((l) => l.startsWith('['))) continue;
    ok(!new RegExp(`pick\\(CHAT\\.${name}\\)`).test(src), `CHAT.${name} hat Stichworte, wird aber mit pick() gezogen`);
  }
  // im Spiel: Jeder Satz mit Stichwort kam, als es galt; keiner zeigt seine Klammern; Funklöcher nie in einer Szene
  const tagOf = new Map();
  const add = (l) => tags(l).length && tagOf.set(untag(l), tags(l));
  Object.values(general).flat().forEach(add);
  for (const d of DURCHSAGEN) if (d.when) tagOf.set(d.text, d.when.split(' '));
  const holds = {
    ab: (at) => at.kind === 'ab',
    ort: (at) => at.kind === 'stadt',
    // (Audit 9, Befund DA1: ohne diesen Eintrag prüfte holdsAt das Stichwort land mit FACTS selbst)
    land: (at) => at.kind === 'land',
    regen: (at) => at.rain > 0.3,
    langsam: (at) => at.kmh >= 3 && at.kmh < 90,
    offen: (at) => at.phase === 'offen' && !!at.target,
    ziel: (at) => !!at.target,
    stau: (at) => at.stuck,
    netz: (at, t, log) => !at.funkloch && ![...log.funk.filter((f) => f.on), ...log.gruen].some((f) => f.t <= t && t - f.t <= 60),
    start: (at, t) => t < 150,
    // (in Sendezeit, der Reiseuhr wie Pause und Abspann; Audit 9, Befund ZA1)
    lange: (at) => at.air > 3600,
    rekord: (at) => at.air < REKORD_AIR,
    weit: (at) => at.secs > 600 && at.secs < Infinity,
    nah: (at) => at.secs < 60,
    steht: (at) => at.kmh < 3 && !at.tv && !at.charging,
    laden: (at) => at.charging,
    tv: (at) => at.tv,
    folge2: (at) => at.tv && at.n >= 2,
  };
  // (was der Simulator nicht selbst sieht – Sprachstudio, Durchsage, Akku, Wochentag –, prüft FACTS im Moment der Zeile)
  const holdsAt = (k, at, t, log) => (holds[k] ? holds[k](at, t, log) : at.facts.includes(k));
  // Der kurze Einstieg vor dem Grund passt zu jedem Grund: kein Gähnen oder Schlafen vor „Der Rempler hat sie
  // erschreckt.“ (Michael, 16.12.2026: „Wieso gähnt der Chat, wenn die Rempler sie erschrecken?“)
  // (ebenso der Satz zum Umschwung in die Mitte, STUDIO.turn: Auch hinter ihm kann der Grund folgen)
  for (const l of [...STUDIO.short.flat(), ...STUDIO.turn.up, ...STUDIO.turn.down]) ok(!/gähn|schläf|schlaf|langweil|ungeduld/i.test(l), `Einstieg vor dem Grund passt nicht zu jedem Anlass: ${l}`);
  // Der Anlass sagt, was geschah (Audit 11 R13-C2, 19.12.2026: Nach einer sauberen Baustelle sagte das Sprachstudio
  // „So knapp überholt, das lieben sie.“ – die Baustelle trug den Anlass der Überholmanöver): Die Sätze zu manoever
  // reden vom Überholen, also tragen ihn nur Ereignisse, bei denen jemand überholt wurde; und in den Streams unten
  // (ohne Verkehr, es überholt niemand) nennt das Studio nie Überholmanöver.
  const UEBERHOLT = new Set(['nearMiss', 'overtake', 'nearMissSerie']);
  ok(STUDIO.why.up.manoever.every((l) => /überhol/i.test(l)), 'Anlass manoever: Die Sätze reden nicht mehr (nur) vom Überholen – die Prüfung neu fassen');
  for (const [k, c] of Object.entries(CHEER)) ok(c[2] !== 'manoever' || UEBERHOLT.has(k), `Ereignis ${k} trägt den Anlass manoever („${STUDIO.why.up.manoever[1]}“), aber niemand wurde überholt`);
  // (und vom Zuschauerrekord spricht es nur nach einem: Bis zum 24.12.2026 trug jeder große Raid den Anlass, Code-Audit 11
  // R78-A11; ob ein Raid einer war, prüft grosse-test)
  for (const [k, c] of Object.entries(CHEER)) ok(c[2] !== 'rekord' || k === 'record', `Ereignis ${k} trägt den Anlass rekord („${STUDIO.why.up.rekord[0]}“)`);
  const manoever = new Set(STUDIO.why.up.manoever.map(untag));
  const nah = new Set(STUDIO.why.up.nah);
  const stau = new Set(STUDIO.why.down.stau);
  const lane = new Set([...CHAT.leftLaneTease, ...CHAT.leftLaneDonor]);
  const sum = { lines: 0, tagged: 0, keys: {}, funk: 0, durch: 0, studio: 0, meme: 0 };
  for (const [drv, seed] of [['mittel', 11], ['gemuetlich', 12], ['troedler', 13], ['zuegig', 14]]) {
    const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true });
    const { log } = sim;
    sim.step(900);
    const all = [...log.chat, ...log.speak];
    sum.lines += all.length;
    sum.meme += log.chat.filter((c) => CHAT.meme.some((l) => untag(l) === c.text)).length;
    ok(!all.some((x) => x.text.startsWith('[')), `${drv}: ein Satz zeigt seine Stichworte: ${(all.find((x) => x.text.startsWith('[')) || {}).text}`);
    for (const x of all) {
      const text = x.text;
      const t = tagOf.get(text);
      if (!t) continue;
      sum.tagged++;
      if (x.who === 'durchsage') sum.durch++;
      for (const k of t) {
        sum.keys[k] = (sum.keys[k] || 0) + 1;
        ok(holdsAt(k, x.at, x.t, log), `${drv} ${seed}: „${text}“ um ${x.t.toFixed(0)} s, aber ${k} gilt nicht (${x.at.kind}, ${x.at.kmh.toFixed(0)} km/h, ${x.at.phase})`);
      }
    }
    for (const f of log.funk.filter((f) => f.on)) {
      sum.funk++;
      ok(!f.at.tv && !f.at.charging && !f.at.stopping, `${drv} ${seed}: Funkloch um ${f.t.toFixed(0)} s mitten in einer Szene`);
      // „Beim Funkloch haben alle F geschrieben“, sagt das Sprachstudio danach (STUDIO.why.down.funkloch; Audit 11 R73-A2,
      // 24.12.2026: In vier von fünf mitgelesenen Funklöchern schrieb es niemand). Fällt das Bild anders aus (die Großfamilie hat
      // seinen eigenen Text), gilt das nicht
      const effs = log.chat.filter((c) => c.text === 'F' && c.t >= f.t && c.t <= f.t + 2).length;
      ok(f.text || effs >= 3, `${drv} ${seed}: Im Funkloch um ${f.t.toFixed(0)} s schreiben nur ${effs} F`);
    }
    for (const x of log.speak.filter((s) => s.who === 'studio')) {
      const parts = [...nah].filter((l) => x.text.endsWith(l));
      const jam = [...stau].filter((l) => x.text.endsWith(l));
      if (parts.length || jam.length) sum.studio++;
      ok(!parts.length || x.at.target, `${drv} ${seed}: Sprachstudio „${x.text}“ ohne Ziel im Navi`);
      ok(!jam.length || x.at.stuck, `${drv} ${seed}: Sprachstudio „${x.text}“, aber niemand vor uns`);
      ok(![...manoever].some((l) => x.text.endsWith(l)), `${drv} ${seed}: Sprachstudio „${x.text}“, aber ohne Verkehr überholt niemand`);
    }
    ok(!log.chat.some((c) => lane.has(c.text) && c.at.kind !== 'ab'), `${drv} ${seed}: Der Chat will die linke Spur abseits der Autobahn`);
  }
  ok(sum.tagged >= 20 && Object.keys(sum.keys).length >= 4, `Ansagen: zu wenige Sätze mit Stichwort geprüft (${sum.tagged}: ${JSON.stringify(sum.keys)})`);
  // Running Gags: jede Zeile mit Anlass, mindestens 40 neue (dazu die Ereignis-Zeilen), keine doppelt, nichts Gesperrtes
  const memes = CHAT.meme;
  const events = ['IST DAS LIVE?? 🤨', 'Funkloch vorbei. Tschüss, du Betrüger!', 'Nur Notrufe, zwei Striche 📵', 'Wer hat die Polizei Gifhorn gerufen? 😂', 'Wackel mal am Kabel'];
  ok(memes.length >= 40 && memes.every((l) => tags(l).length > 0), `Running Gags: ${memes.length} Zeilen, ${memes.filter((l) => !tags(l).length).length} ohne Anlass`);
  ok(events.every((l) => [CHAT.funklochBack, CHAT.funkloch, CHAT.police, CHAT.frog].some((p) => p.includes(l))), 'Running Gags: Ereignis-Zeilen fehlen');
  const others = Object.entries(CHAT).filter(([k, v]) => k !== 'meme' && Array.isArray(v)).flatMap(([, v]) => v.map(untag));
  ok(memes.every((l) => !others.includes(untag(l))) && new Set(memes).size === memes.length, 'Running Gags: eine Zeile gibt es schon');
  ok(!memes.concat(events).some((l) => /Rettich|Hüttler|Trier|Weil es so geil|Drachen|Emskirchen/i.test(l)), 'Running Gags: etwas aus der Sperrliste');
  ok(memes.concat(events).filter((l) => /Betrüger/.test(l)).every((l) => /Navi|Funkloch/.test(l)), 'Running Gags: „Tschüss du Betrüger“ nur gegen Dinge');
  console.log(`  Running Gags: ${memes.length} Zeilen mit Anlass (${[...new Set(memes.flatMap(tags))].length} Stichworte) und ${events.length} bei Ereignissen · im Spiel ${sum.meme} gezeigt, jede zur rechten Zeit`);
  console.log(`  Ansagen: ${audited} Sätze der allgemeinen Vorräte und Durchsagen durchgesehen · im Spiel ${sum.lines} Sätze, ${sum.tagged} mit Stichwort (${Object.entries(sum.keys).map(([k, n]) => k + ' ' + n).join(', ')}; ${sum.durch} Durchsagen), alle zur rechten Zeit · ${sum.funk} Funklöcher, keins in einer Szene · ${sum.studio} Studio-Anlässe „nah“/„Stau“ geprüft`);
}

// --- Stichworte der Straße: jedes gilt genau auf seiner Abschnittsart -------------------------------------------------
// (Audit 9, Befund DA1, 16.12.2026: [land] – „auf der Landstraße“ – fragte nach 'conn', der Verbindungsfahrbahn am
// Autobahnkreuz. Die [land]-Zeilen und die Landstraßen-Durchsagen kamen nur dort und auf keiner Landstraße; geprüft
// wurde das Stichwort nur gegen sich selbst, holdsAt oben fiel für land auf FACTS zurück.) Jedes Stichwort, das nach der
// Straße unter dem Wagen fragt (Game.roadKind), steht hier mit den Abschnittsarten der Fahrt (trip.js), die es meint –
// ein neues ohne Eintrag fällt auf. Es gilt auf genau diesen und auf keiner anderen: im Modell für jede Art, die trip.js
// baut, und in jeder Sekunde eines Streams ab Bacharach (Landstraße am Rhein, Orte, Autobahn, Kreuze).
{
  const STRASSE = { ab: ['ab'], ort: ['stadt'], land: ['land'] };
  const arten = [...new Set([...read('src/game/trip.js').matchAll(/this\.add\(path, '(\w+)'/g)].map((m) => m[1]))];
  ok(arten.length >= 8 && arten.includes('land') && arten.includes('conn'), `Stichworte der Straße: Abschnittsarten aus trip.js: ${arten.join(' ')}`);
  const fragt = Object.keys(FACTS).filter((k) => /roadKind\(|section\??\.kind/.test(String(FACTS[k])));
  ok(fragt.length && fragt.every((k) => k in STRASSE), `Stichworte der Straße: ${fragt.filter((k) => !(k in STRASSE)).join(', ')} fragt nach der Straße, steht aber nicht in der Tabelle`);
  for (const [k, soll] of Object.entries(STRASSE)) ok(fragt.includes(k) && soll.every((a) => arten.includes(a)), `Stichworte der Straße: ${k} meint ${soll.join('/')} – fragt nicht nach der Straße, oder trip.js baut die Art nicht`);
  // im Modell: das echte Game.roadKind über einer Fahrt, die gerade auf einem Abschnitt dieser Art ist
  const { Game } = await import('../src/game/game.js');
  for (const art of arten) {
    const g = { roadKind: Game.prototype.roadKind, offAutobahn: art !== 'ab', world: { trip: () => ({ section: { kind: art } }) } };
    for (const [k, soll] of Object.entries(STRASSE)) ok(FACTS[k](g) === soll.includes(art), `Stichwort der Straße im Modell: ${k} auf ${art} ist ${FACTS[k](g)}, gemeint ist ${soll.join('/')}`);
  }
  // im Stream: in jeder Sekunde, und jede gemeinte Art kommt vor
  const { places } = await import('../src/map/graph.js');
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 1, endless: true, start: places.find((p) => p.key === 'Bacharach').node });
  const wahr = Object.fromEntries(Object.keys(STRASSE).map((k) => [k, 0]));
  const befahren = new Set();
  // (mindestens 20 Minuten, dann weiter, bis jede gemeinte Art und jedes Stichwort vorkam – höchstens eine Stunde: Wann
  // die Fahrt das erste Kreuz nimmt, hängt an den Geboten. Seit den Geboten über Fähren, 17.12.2026, kam es mit Saat 1
  // erst nach 25 Minuten, und die feste Grenze von 20 Minuten meldete „prüft zu wenig“)
  const genug = () => Object.values(wahr).every((n) => n > 0) && ['ab', 'stadt', 'land', 'conn', 'zub'].every((a) => befahren.has(a));
  let i = 0;
  for (; i < 60 * 60 && !(i >= 20 * 60 && genug()) && sim.step(1); i++) {
    const art = sim.trip.section.kind;
    befahren.add(art);
    for (const [k, soll] of Object.entries(STRASSE)) {
      const ist = FACTS[k](sim.game);
      if (ist) wahr[k]++;
      ok(ist === soll.includes(art), `Stichwort der Straße im Stream: ${k} auf ${art} ist ${ist} (${sim.game.t.toFixed(0)} s ab Bacharach), gemeint ist ${soll.join('/')}`);
    }
  }
  ok(genug(), `Stichworte der Straße: der Stream ab Bacharach prüft auch nach ${Math.round(i / 60)} min zu wenig (befahren ${[...befahren].join(' ')}, wahr ${JSON.stringify(wahr)})`);
  console.log(`  Stichworte der Straße: ${Object.entries(STRASSE).map(([k, a]) => k + ' = ' + a.join('/')).join(', ')} – im Modell auf allen ${arten.length} Abschnittsarten, im Stream ab Bacharach ${Math.round(i / 60)} min (${[...befahren].join(' ')}; Sekunden wahr ${Object.entries(wahr).map(([k, n]) => k + ' ' + n).join(', ')})`);
}

// --- Stichwort europa: an jedem Ort der Karte, der in Europa liegt (samt Kanaren und Madeira), und an keinem anderen ---
// (Code-Audit 11 R70-A5, 23.12.2026: Über vier Wohnmobile schrieb der Chat auch in Japan und Südafrika „Die fahren
// bestimmt alle an die Nordsee“)
{
  const { places } = await import('../src/map/graph.js');
  const inEuropa = (p) => p.lat > 27 && p.lat < 72 && p.lon > -32 && p.lon < 33;
  const falsch = places.filter((p) => FACTS.europa({ world: { trip: () => ({ country: p.cc }) } }) !== inEuropa(p));
  ok(!falsch.length, `Stichwort europa stimmt nicht in ${falsch.map((p) => `${p.name} (${p.cc})`).slice(0, 6).join(', ')}`);
  const fern = places.filter((p) => !inEuropa(p)).length;
  ok(fern >= 30, `Stichwort europa: nur ${fern} Orte außerhalb – prüft der Abschnitt noch?`);
  console.log(`  Stichwort europa: ${places.length - fern} Orte darin, ${fern} außerhalb`);
}

// --- Stichwort netz: Das stabile Bild lobt nur, wer seit einer Minute eins sieht -------------------------------------
// (Code-Audit 11 R73-A7, 24.12.2026, beim Mitlesen: Zwei Sekunden nach „Voll professionell. Ruckel, leicht ruckel.“
// schrieb der Chat „Bild so stabil, man zweifelt fast“. Das Stichwort kannte nur das Funkloch, nicht den Frosch)
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const { game: g, log } = sim;
  // (von selbst stört hier nichts: kein Frosch, kein Funkloch, und der Chat sammelt nicht für den Frosch-Alarm)
  Object.assign(g.T, { frog: Infinity, funkloch: Infinity, sammel: Infinity });
  const stabil = () => g.fits('[netz] Bild stabil!');
  const stoert = {
    'ein Funkloch': () => g.bildWeg(2),
    'der Frosch von selbst': () => {
      g.T.frog = 0;
      sim.step(0.1);
      g.T.frog = Infinity;
    },
    'der gesammelte Frosch-Alarm': () => g.finishSammel({ id: 'frosch', name: 'Frosch-Alarm' }, 20),
  };
  sim.step(5);
  for (const [was, los] of Object.entries(stoert)) {
    const lage = [stabil()];
    los();
    lage.push(stabil());
    for (const sek of [55, 10]) {
      sim.step(sek);
      lage.push(stabil());
    }
    ok(lage.join() === 'true,false,false,true', `Stichwort netz: ${was}. Davor, gleich danach, nach 55 und nach 65 Sekunden gilt es so: ${lage.join(', ')}`);
  }
  ok(log.gruen.length === 2 && log.funk.filter((f) => f.on).length === 1, `Stichwort netz: ${log.gruen.length}-mal Grün und ${log.funk.filter((f) => f.on).length} Funklöcher statt zwei und einem`);
}

// --- Stichwort stabil: „Zuschauerzahl steht“ nur, wenn sie seit einer halben Minute steht --------------------------------
// (Code-Audit 11 R74-A1, 24.12.2026, beim Mitlesen: So etwas schrieb der Chat auch, während sie um ein Fünftel stieg. Die
// erste Fassung sah dafür in die Einschaltquote: Eine Sekunde mit 2.700 statt 3.500 kannte sie nicht (Durchsicht von Codex
// an PR 454), und nach einem großen Raid hielt sie minutenlang fünf Prozent weniger je halbe Minute für Stillstand)
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const { game: g } = sim;
  Object.assign(g.T, { frog: Infinity, funkloch: Infinity });
  // die Zuschauerzahl nach Plan: je Sekunde um den Anteil steigt mehr oder weniger
  let n = 3500;
  let steigt = 0;
  const rechne = g.eco.update;
  g.eco.update = (dt, d) => {
    const r = rechne.call(g.eco, dt, d);
    n *= 1 + steigt * dt;
    g.eco.viewers = n;
    return r;
  };
  const STEHT = new Set(Object.values(DATA.CHAT).filter(Array.isArray).flat().filter((l) => /^\[[^\]]*\bstabil\b/.test(l)).map(untag));
  const { ambient, cheerful, meme } = DATA.CHAT;
  const probe = (was, soll) => {
    ok(g.fits('[stabil] Zuschauerzahl steht.') === soll, `Stichwort stabil: ${was} gilt es ${soll ? 'nicht' : 'trotzdem'} (${g.pegel.map((p) => Math.round(p.erste)).join(' ')} · ${Math.round(g.viewers)})`);
    // (und so zieht es der Chat: Was er dabei über die Zahl sagt, stimmt)
    const sagt = [ambient, cheerful, meme].flatMap((pool) => pool.filter((l) => STEHT.has(untag(l)) && g.fits(l)));
    ok(soll ? sagt.length >= 8 : !sagt.length, `Stichwort stabil: ${was} passen ${sagt.length} von ${STEHT.size} Zeilen (${sagt.slice(0, 2).join(' · ')})`);
  };
  sim.step(20);
  probe('zwanzig Sekunden nach dem Start', false);
  sim.step(9);
  probe('29 Sekunden nach dem Start', false);
  sim.step(2);
  probe('bei 3.500 ohne Bewegung', true);
  // eine Sekunde lang ganz anders: Erst wenn das eine halbe Minute her ist, steht sie wieder
  for (const [was, anders] of [['Delle', 2700], ['Spitze', 4400]]) {
    n = anders;
    sim.step(1);
    n = 3500;
    let seit = 0;
    for (const [s, soll] of [[1, false], [4, false], [28, false], [32, true]]) {
      sim.step(s - seit);
      seit = s;
      probe(`${s} s nach einer ${was} von einer Sekunde`, soll);
    }
  }
  steigt = 0.004;
  sim.step(35);
  probe('bei einem Achtel mehr je halbe Minute', false);
  steigt = -0.004;
  sim.step(35);
  probe('bei einem Achtel weniger je halbe Minute', false);
  steigt = 0;
  sim.step(35);
  probe('eine halbe Minute danach', true);
  steigt = 0.0004;
  sim.step(35);
  probe('bei gut einem Prozent mehr je halbe Minute', true);
  // (so gehen die Leute eines großen Raids wieder)
  steigt = -0.0016;
  sim.step(35);
  probe('bei knapp fünf Prozent weniger je halbe Minute', false);
  steigt = 0;
  sim.step(35);
  probe('eine halbe Minute nach dem Raid', true);
  n *= 1.2;
  sim.step(1);
  probe('gleich nach einem Schub', false);
  sim.step(35);
  probe('eine halbe Minute nach dem Schub', true);
  g.bildWeg(3);
  probe('im Funkloch', false);
  ok(STEHT.size >= 11, `Stichwort stabil: nur ${STEHT.size} Zeilen – sucht der Prüfstand noch?`);
}

// --- Stichwort wagen: nur, wenn das Bild den Wagen zeigt und Mini Adam darin sitzt ------------------------------------
// (Code-Audit 11 R73-A8, 24.12.2026. An der Ladesäule bleibt er sitzen, das Popcorn fliegt durchs offene Fenster)
// Stichwort cockpit: nur, wenn das Bild das Cockpit zeigt. (R74-A3, 24.12.2026: „Wann wieder Drohne?“ schrieb der Chat
// auch, während der Spieler von der Drohne aus fuhr)
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const szenen = {
    'auf der Fahrt': [true, true, () => {}],
    'von der Drohne aus': [true, false, () => { g.drohne = true; }],
    'an der Ladesäule': [true, false, () => { g.akku.charging = { plan: {} }; }],
    'in einer Folge BrunnenTV': [false, false, () => { g.tv = { n: 1 }; }],
    'am Kaugummiautomaten': [false, false, () => { g.kaugummi.run = { phase: 'aus' }; }],
    'am Weihnachtsmarkt': [false, false, () => { g.markt.run = { phase: 'aus' }; }],
  };
  // (was der Chat in jeder Lage über den Regen sagt: 600 Züge aus den drei Vorräten)
  const { rain, rainStart, rainEnd } = DATA.CHAT;
  const markiert = new Set([...rain, ...rainStart, ...rainEnd].filter((l) => /^\[[^\]]*\bwagen\b/.test(l)).map(untag));
  g.weather.level = 0.8;
  ok(g.drohne === false, 'Stichwort cockpit: Ein neuer Stream beginnt nicht im Cockpit');
  for (const [wo, [gilt, innen, los]] of Object.entries(szenen)) {
    Object.assign(g, { tv: null, drohne: false });
    g.akku.charging = null;
    g.kaugummi.run = g.markt.run = null;
    los();
    ok(g.fits('[wagen] Der Wischer zuckt') === gilt, `Stichwort wagen: gilt ${wo} ${gilt ? 'nicht' : 'trotzdem'}`);
    ok(g.fits('[cockpit] Wann wieder Drohne?') === innen, `Stichwort cockpit: gilt ${wo} ${innen ? 'nicht' : 'trotzdem'}`);
    const zeilen = new Set([rain, rainStart, rainEnd].flatMap((pool) => Array.from({ length: 200 }, () => g.chatLine(pool))));
    const vomWagen = [...zeilen].filter((l) => markiert.has(l));
    ok(gilt ? vomWagen.length >= 5 : !vomWagen.length, `Regen ${wo}: ${vomWagen.length} Zeilen reden vom Wagen (${vomWagen.slice(0, 2).join(' · ')})`);
  }
  // … und main.js wechselt die Ansicht nur in zeigeAnsicht, wo das Spiel davon erfährt
  const wechsel = read('src/main.js').match(/(?<![.\w])view = [^\n]*?;/g) || [];
  ok(wechsel.join(' ') === "view = 'cockpit'; view = v;", `Ansicht: main.js wechselt sie am Spiel vorbei (${wechsel.join(' ')})`);
}

// --- Stichwort radio: nur, solange im Tesla etwas läuft · zuegig: nicht gleich hinter dem Stau -------------------------
// (Code-Audit 11 R76-A2 und A3, 24.12.2026, beim Mitlesen einer Fahrt nach Mainz: „Was läuft da im Radio?“ bei
// ausgeschaltetem Radio, und „Heute im Expresstempo 🚀“ fünf Sekunden hinter „vollwertiges Mitglied dieser Schlange“)
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const frage = '[radio] Was läuft da im Radio?';
  ok(!g.fits(frage), 'Stichwort radio: gilt, obwohl das Radio nie an war');
  for (const [an, stumm] of [[true, false], [true, true], [false, false]]) {
    g.radioSpielt = () => an;
    Object.assign(g, { funkloch: stumm ? 3 : 0, funklochStumm: stumm });
    ok(g.fits(frage) === (an && !stumm), `Stichwort radio: Radio ${an ? 'an' : 'aus'}${stumm ? ', aber stumm' : ''}, und es gilt ${an && !stumm ? 'nicht' : 'trotzdem'}`);
  }
  ok(/\bgame\.radioSpielt = \(\) => radio\.status === 'an';/.test(read('src/main.js')), 'main.js sagt dem Spiel nicht, ob im Autoradio etwas läuft');
  // (ein Wagen 20 m vor ihm, gleich schnell: Er hängt fest. Dann ist die Bahn frei)
  const p = g.player;
  Object.assign(g, { offAutobahn: false, roadKind: () => 'ab', funkloch: 0, t: 500 });
  const hin = (cars, tempo) => ((p.speed = tempo), (g.traffic.cars = cars), (g.trafficT = 0), g.watchTraffic(0.25));
  const flott = () => g.fits('[zuegig] Heute im Expresstempo 🚀');
  hin([], 36);
  ok(!g.stuck && flott(), 'Stichwort zuegig: gilt bei 130 km/h auf freier Bahn nicht');
  hin([{ s: p.s + 20, x: p.x, len: 5, speed: 30 }], 30);
  ok(g.stuck && !flott(), 'Stichwort zuegig: gilt, während er hinter jemandem festhängt');
  hin([], 36);
  const danach = [5, 15, 25].map((s) => ((g.t = 500 + s), flott()));
  ok(!g.stuck && danach.join() === 'false,false,true', `Stichwort zuegig: 5, 15 und 25 s nach dem Stau ${danach.join(', ')}`);
  // (flott ist, was dem Chat nicht zu langsam ist: Beim Mitlesen, 24.12.2026, schwärmte er bei 109 km/h und gähnte bei 109)
  const grenze = [108, 124, 126].map((kmh) => ((p.speed = kmh / 3.6), [flott(), g.causeTrue('langsam')].join('/')));
  ok(grenze.join(' ') === 'false/true false/true true/false', `Stichwort zuegig und der Grund langsam bei 108, 124 und 126 km/h: ${grenze.join(', ')}`);
}

// --- Stichwort linkszu: nur, wo die linke Spur aufgehen kann ---------------------------------------------------------------
// (Code-Audit 11 R81-A26, 30.12.2026, beim Mitlesen eines Streams nach Hannover: „Sonst fährt er ja immer rechts. Spendet mal
// die linke Spur 😏“ stand im Chat, mitten in der Gasse einer Baustelle. Dort sind die linken Spuren gesperrt)
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const { game: g } = sim;
  let [vorher, drin, danach] = [null, null, null];
  for (let i = 0; i < 40 * 60 * 2 && danach === null; i++) {
    sim.step(0.5);
    if (g.offAutobahn || g.left.open || g.player.inLeftLane) continue;
    const gilt = g.fits('[ab linkszu] Spendet mal die linke Spur');
    if (!g.bau.active) drin === null ? (vorher = gilt) : (danach = gilt);
    else if (g.bau.zone.entered) drin = (drin ?? false) || gilt;
  }
  ok(vorher === true && drin === false && danach === true, `Stichwort linkszu vor, in und hinter einer Baustelle: ${[vorher, drin, danach].join(', ')}`);
  // … und wer sonst von der linken Spur redet, weiß, ob sie offen ist (die Töpfe leftLane… kommen nur, wenn sie aufgeht oder zugeht)
  const reden = Object.entries(DATA.CHAT).flatMap(([topf, zeilen]) => (/^leftLane/.test(topf) || !Array.isArray(zeilen) ? [] : zeilen.filter((l) => /linke spur/i.test(l))));
  for (const l of reden) ok(/^\[[^\]]*\blinks(zu)?\b/.test(l), `„${l}“ kommt, ob die linke Spur offen ist oder nicht`);
  ok(reden.length >= 6, `nur ${reden.length} Zeilen reden von der linken Spur`);
}

// --- Stichwort vorn: nur, solange wirklich niemand vorbeizieht -----------------------------------------------------------
// (Code-Audit 11 R77-A1, 24.12.2026, beim Mitlesen einer Fahrt durch die Schweiz: „Jetzt zieht keiner mehr an uns vorbei.
// Das feiern sie.“ sagte das Sprachstudio bei 130 km/h, und dort überholen ihn gut zwei Wagen in der Minute)
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const p = g.player;
  Object.assign(g, { offAutobahn: false, roadKind: () => 'ab', t: 500 });
  p.speed = 36;
  const satz = DATA.STUDIO.why.up.tempo.find((l) => /zieht keiner mehr/.test(l));
  // ein Wagen auf der Spur neben ihm, ds Meter vor ihm (hinter ihm: negativ)
  const wagen = { s: 0, x: p.x - 3.75, len: 5, speed: 45 };
  g.traffic.cars = [wagen];
  const bei = (ds, nach = 0.25) => ((wagen.s = p.s + ds), (g.t += nach), (g.trafficT = 0), g.watchTraffic(0.25), g.fits(satz));
  const lage = [bei(-300), bei(-120), bei(-3), bei(3), bei(200), bei(700, 38), bei(900, 3)];
  ok(lage.join() === 'true,false,false,false,false,false,true', `Stichwort vorn: ein Schnellerer 300 m hinter ihm, 120 m, neben ihm, vorbei, 200 m voraus, 38 und 41 s später: ${lage.join(', ')}`);
  // … wer langsamer ist, holt nicht auf, und wen er selbst überholt, der zählt nicht
  wagen.speed = 30;
  const er = [bei(40, 60), bei(5), bei(-5), bei(-60)];
  ok(er.join() === 'true,true,true,true', `Stichwort vorn: Mini Adam überholt einen Langsameren: ${er.join(', ')}`);
  // … und auf der Landstraße fährt der Verkehr der Autobahn woanders weiter
  wagen.speed = 45;
  g.offAutobahn = true;
  ok(bei(-60), 'Stichwort vorn: gilt auf der Landstraße nicht, obwohl dort niemand überholt');
  // … außer, wer an ihrem Ende mit ihm hinausfuhr: Der holt auch dort auf (R78-A25, 24.12.2026, Hinweis von Codex)
  wagen.weg = true;
  const weg = [bei(-60), bei(-300)];
  ok(weg.join() === 'false,true', `Stichwort vorn: auf der Landstraße holt einer auf, der mit hinausfuhr, 60 und 300 m hinter ihm: ${weg.join(', ')}`);
}

// --- „5 Cent, wenn du dem Laster da vorne …“: nur, wenn einer vor ihm fährt ---------------------------------------------
// (Code-Audit 11 R79-A4, 24.12.2026, Hinweis der Projektleitung: Auf der Landstraße gab es das Angebot nie. Seit PR 446
// fahren dort auch Lkw vor ihm, die am Ende der Autobahn mit hinausgefahren sind)
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const p = g.player;
  const bei = (ab, ds, lkw) => {
    g.offAutobahn = !ab;
    g.traffic.cars = [{ s: p.s + ds, x: p.x, len: 14, speed: 24, truck: true, ...lkw }];
    return g.offerSituation() === 'laster';
  };
  const lage = [bei(true, 60), bei(true, 10), bei(true, 200), bei(true, -60), bei(true, 60, { x: p.x - 3.75 }), bei(true, 60, { truck: false })];
  ok(lage.join() === 'true,false,false,false,false,false', `Angebot zum Laster auf der Autobahn, 60 m, 10 m und 200 m voraus, dahinter, nebenan, Pkw: ${lage.join(', ')}`);
  const land = [bei(false, 60), bei(false, 60, { weg: true }), bei(false, 200, { weg: true })];
  ok(land.join() === 'false,true,false', `Angebot zum Laster auf der Landstraße, einer der Autobahn, einer, der mit hinausfuhr, der 200 m voraus: ${land.join(', ')}`);
}

// --- Stichwort geboten: nur in der Minute nach einem Gebot -------------------------------------------------------------
// (Code-Audit 11 R76-A6, 24.12.2026, beim Mitlesen einer Fahrt durch England: „Der Chat bietet schon wieder“, sagte eine
// Durchsage, und das letzte Gebot war sechs Minuten her)
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const { game: g, log } = sim;
  const lage = () => ['geboten', 'ungeboten'].filter((k) => g.fits(`[${k}] …`)).join();
  ok(lage() === 'ungeboten', 'Stichwort geboten: gilt, bevor jemand geboten hat');
  // jedes Gebot, das James im Chat meldet, stellt die Uhr neu
  let gebote = 0;
  let falsch = 0;
  for (let i = 0; i < 240; i++) {
    const [ab, seit] = [log.chat.length, g.t];
    sim.step(1);
    const neu = log.chat.slice(ab).filter((z) => z.bot === 'james' && / bietet .*neues Ziel: /.test(z.text));
    gebote += neu.length;
    if (neu.length ? g.gebotT !== neu.at(-1).t : g.gebotT > seit) falsch++;
  }
  ok(gebote >= 5 && !falsch, `Stichwort geboten: In ${falsch} von 240 Sekunden stimmt die Uhr der Gebote nicht (${gebote} Gebote)`);
  // … und was der Chat und die Durchsagen dann sagen könnten: 1.200 Züge aus den Vorräten, dazu jede Durchsage
  const pools = ['ambient', 'cheerful', 'meme', 'restless'];
  const DRANG = /bietet schon wieder|Gebote laufen|Neues Gebot|nicht retten vor Vorschlägen|konstruktiven Vorschlag/;
  g.auction.phase = 'offen';
  g.navi.target ??= g.navi.targets[0];
  for (const [sek, soll] of [[3, 'geboten'], [59, 'geboten'], [61, 'ungeboten'], [400, 'ungeboten']]) {
    g.gebotT = g.t - sek;
    ok(lage() === soll, `Stichwort geboten: ${sek} s nach dem letzten Gebot gilt „${lage()}“`);
    const sagt = [...pools.flatMap((k) => Array.from({ length: 300 }, () => g.chatLine(DATA.CHAT[k]))), ...DATA.DURCHSAGEN.filter((d) => g.dsFits(d)).map((d) => d.text)].filter((l) => DRANG.test(l));
    ok(soll === 'geboten' ? sagt.length : !sagt.length, `${sek} s nach dem letzten Gebot ${sagt.length ? `heißt es „${sagt[0]}“` : 'redet niemand vom Bieten'}`);
  }
}

// --- Linke Spur: frei nur, solange er sie auch nutzen kann -------------------------------------------------------------
// (Code-Audit 11 R76-A4, 24.12.2026: Eine Spende schaltete sie 46 m vor seiner Ausfahrt frei, 2 s später war sie wieder zu.
// Der Chat rief „LINKS IST FREI!!!“, während das Navi ihn nach rechts schickte, und urteilte danach „Schade um die schöne
// Spur 😅“. Wie weit es bis zur Ausfahrt ist, sagt Trip.bisAbfahrt: tools/trip-test.mjs)
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const L = g.left;
  g.offAutobahn = false;
  g.player.speed = 35; // 126 km/h
  const bei = (m, lage) => {
    g.world.trip().bisAbfahrt = () => m;
    Object.assign(L, { open: false, next: 0, timer: 40, warned: false, idle: 15, teased: 0 }, lage);
    g.updateLeftLane(0.1);
  };
  const auf = (m) => (bei(m, {}), L.open);
  const bitte = (m) => (bei(m, { open: true }), L.teased > 0);
  ok(![46, 1000, 1900].some(auf) && L.next > 0, `Linke Spur: geht ${[46, 1000, 1900].filter(auf).join(' und ')} m vor der Ausfahrt noch auf`);
  ok([2200, Infinity].every(auf), 'Linke Spur: geht nicht auf, obwohl er sie noch eine halbe Minute nutzen könnte');
  ok(![13, 990].some(bitte), `Linke Spur: Der Chat bittet ihn ${[13, 990].filter(bitte).join(' und ')} m vor der Ausfahrt noch nach links`);
  ok([1100, Infinity].every(bitte), 'Linke Spur: Der Chat bittet ihn auch weit vor der Ausfahrt nicht nach links');
}

// --- Stichwort still: nur, wenn im Chat wirklich kaum jemand schreibt ------------------------------------------------
// (Code-Audit 11 R70-A12, 23.12.2026, beim Mitlesen: „Im Chat ist es so still, dass man den Akku summen hört“ sagte das
// Sprachstudio, als in zehn Sekunden zwanzig Zeilen durchliefen, und der Chat nannte sich dabei „wie leergefegt“)
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 5 });
  const schreibt = (n, bot) => {
    for (let i = 0; i < n; i++) g.chat(`Zeile ${i}`, bot ? 'James' : `Zuschauer${i}`, bot ? { bot } : {});
  };
  const still = () => g.fits('[still] Chat schweigt.');
  // (was der miese Chat in dieser Lage über sich sagen könnte: 400 Züge aus dem Vorrat)
  const sagt = () => [...new Set(Array.from({ length: 400 }, () => g.chatLine(DATA.CHAT.restless)))].filter((l) => /leergefegt|schweigt|despawnt|schläft/.test(l));
  g.eco.level = 0;
  g.t = 100;
  schreibt(STILL.zeilen);
  schreibt(20, 'james');
  ok(still(), `Stichwort still: gilt nicht, obwohl die Zuschauer nur ${STILL.zeilen} Zeilen geschrieben haben`);
  ok(sagt().length, 'Im stillen Chat nennt sich keiner mehr leergefegt – prüft der Abschnitt noch?');
  schreibt(1);
  ok(!still(), `Stichwort still: gilt trotz ${STILL.zeilen + 1} Zeilen in ${STILL.sekunden} Sekunden`);
  ok(!sagt().length, `Der Chat nennt sich still, während er schreibt: ${sagt().join(' · ')}`);
  g.t += STILL.sekunden + 0.1;
  ok(still(), 'Stichwort still: gilt nicht wieder, wenn die letzten Zeilen lange her sind');
  schreibt(9);
  g.start(g.save);
  ok(still(), 'Stichwort still: Ein neuer Stream fängt mit den Zeilen des alten an');
  // Ansagen tragen es nie: Ihre Wahl hinge sonst an jeder Chatzeile (ereignisse.js FACTS)
  const ansagen = [];
  const sammle = (o) => (typeof o === 'string' ? ansagen.push(o) : o && typeof o === 'object' && Object.values(o).forEach(sammle));
  sammle(DATA.STUDIO);
  ok(ansagen.length > 100 && !ansagen.some((l) => /^\[[^\]]*\bstill\b/.test(l)) && !DATA.DURCHSAGEN.some((d) => /\bstill\b/.test(d.when || '')), 'Eine Ansage trägt das Stichwort still');
}

// --- Handy hochkant: die Akku-Karte als kleine Kopie am Rand ---------------------------------------------------------
{
  const cut = (W, H) => cockpitParts(W, H).screen.right > W;
  ok(cut(390, 844) && cut(360, 780) && cut(412, 915) && !cut(1280, 720) && !cut(844, 390) && !cut(1920, 1080), 'Mittelbildschirm: Er ragt nicht genau hochkant aus dem Bild');
  const ui = read('src/ui/ui.js');
  const css = read('docs/style.css');
  ok(/toggle\('screen-cut', cockpitParts\(W, window\.innerHeight\)\.screen\.right > W\)/.test(ui) && /this\.showAkkuCard\(g\.akku\.card\(\)\)/.test(ui), 'ui.js: Akku-Kopie nicht an Mittelbildschirm und Akku-Karte gebunden');
  ok(/\.akku-mini \{ display: none;/.test(css) && /\.screen-cut \.akku-mini\.on \{ display: flex; \}/.test(css) && /\.top-row:has\(\.akku-mini\.on\) \.navi-turn \{ display: none; \}/.test(css) && HOMES.akku, 'style.css/sicht.js: Akku-Kopie nicht nur bei abgeschnittenem Mittelbildschirm oder ohne Platz');
  // derselbe Inhalt wie die Karte des Mittelbildschirms (Akku.card): Stufe, Prozent, Ladepark
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 6 });
  sim.step(20);
  const g = sim.game;
  const box = () => ({ on: new Set(), style: {}, textContent: '', classList: { toggle(c, v) { if (v) this.self.on.add(c); else this.self.on.delete(c); } } });
  const f = { akkuEl: box(), akkuFill: box(), akkuTitle: box(), akkuPark: box() };
  f.akkuEl.classList.self = f.akkuEl;
  const seen = [];
  for (const pct of [50, 9.4, 4.2, 0]) {
    g.player.battery = pct;
    g.t += 0.5;
    g.akku.lowBattery();
    const b = g.akku.card();
    UI.prototype.showAkkuCard.call(f, b);
    seen.push(f.akkuEl.on.has('on') ? f.akkuTitle.textContent + ' | ' + f.akkuPark.textContent : '–');
  }
  ok(seen[0] === '–' && /^Akku fast leer · 9 % \| /.test(seen[1]) && /^Akku kritisch · 4 % \| /.test(seen[2]) && seen[3] === 'Akku leer · 0 % | Der Wagen rollt aus', `Akku-Kopie: ${seen.join(' / ')}`);
  console.log(`  Handy hochkant: Akku-Kopie oben, sobald der Mittelbildschirm aus dem Bild ragt (390 × 844: rechts bei ${cockpitParts(390, 844).screen.right.toFixed(0)} px) · ${seen.slice(1).join(' / ')}`);
}

// --- Warteschlange und Pause der Sprachausgabe (src/speech.js) -------------------------------------------------------
{
  const sp = new Speech();
  // Sätze mit Vorrang hinter einem laufenden kommen in ihrer Reihenfolge, wie ihre Untertitel
  for (const t of ['Regen erkannt.', 'Neues Ziel: Hanau.', 'Akku fast leer.']) sp.say(t, 'board', { priority: true });
  ok(sp.current.text === 'Regen erkannt.' && sp.queue.map((q) => q.text).join('|') === 'Neues Ziel: Hanau.|Akku fast leer.', `Vorrang: ${sp.queue.map((q) => q.text).join(' | ')} warten (neuester zuerst?)`);
  // OMI fällt niemandem ins Wort und wirft keine wartende Durchsage hinaus (Besitzer, 09.12.2026): Sie stellt sich davor;
  // eine Durchsage, die zu lange gewartet hat, verfällt und meldet das; eine, die gar nicht hineinkommt, hat Dauer 0
  sp.stopAll();
  let dropped = 0;
  let cut = 0;
  sp.say('Sprachstudio spricht.', 'sprachstudio', { onDrop: () => cut++ });
  ok(sp.say('Eine Durchsage.', 'kassandra', { onDrop: () => dropped++ }) > 0, 'Durchsage kommt nicht in die Warteschlange');
  sp.say('OMI sagt etwas.', 'board', { priority: true });
  ok(!cut && sp.current?.text === 'Sprachstudio spricht.' && sp.queue.map((q) => q.text).join('|') === 'OMI sagt etwas.|Eine Durchsage.', `OMI drängelt: ${cut}× abgebrochen, wartend ${sp.queue.map((q) => q.text).join(' | ')}`);
  sp.queue.find((q) => q.text === 'Eine Durchsage.').at -= 60_000;
  sp.prune();
  ok(dropped === 1 && !sp.queue.some((q) => q.text === 'Eine Durchsage.'), `Veraltete Durchsage: onDrop ${dropped}×`);
  sp.stopAll();
  for (let i = 0; i < 4; i++) sp.say(`Satz ${i}.`, 'kassandra');
  ok(sp.say('Einer zu viel.', 'kassandra') === 0, 'Ein Satz über der vollen Warteschlange meldet eine Dauer');
  // die Pause hält den laufenden Satz an (auch sein Sicherheitsnetz); Neustart aus der Pause hebt sie auf
  sp.stopAll();
  sp.say('Kurz.', 'board');
  sp.pause(true);
  await new Promise((r) => setTimeout(r, 1600));
  ok(sp.current?.text === 'Kurz.' && sp.busy, 'Während der Pause gilt der Satz als fertig');
  sp.say('Danach.', 'board');
  sp.stopAll();
  ok(!sp.paused && !sp.queue.length && !sp.current, 'stopAll aus der Pause: Sprachausgabe bleibt angehalten');
  sp.say('Neuer Stream.', 'board');
  ok(sp.current?.text === 'Neuer Stream.', 'Nach stopAll aus der Pause spricht niemand');
  sp.stopAll();
  console.log('  Sprachausgabe: Vorrang in Reihenfolge, niemand fällt ins Wort, veraltete Durchsage gemeldet, Pause hält den Satz an, Neustart hebt sie auf');
}

// Nach dem Stopp, Neustart oder Ende des Streams: geplante Ansagen, Abspann im Ladestopp, Zeiten des neuen Streams
{
  const main = mainSource();
  ok(/if \(!game\.charging \|\| game\.over\) \{/.test(main), 'main.js: Endet der Stream im Ladestopp, bleibt die Szene stehen (stopTick)');
  ok(/function toTitle\(\) \{[^}]*liveOff\(\);/.test(main) && /state = 'ending';\n\s*stateT = 0;\n\s*liveOff\(\);/.test(main), 'main.js: „Wir sind live.“ kommt noch nach dem Ende');
  const sim = makeStream({ driver: DRIVERS.zuegig, seed: 3 });
  const g = sim.game;
  g.understeerSaid = g.reverseSaid = g.reverseChat = 7200;
  Object.assign(g.studio, { voices: 5, last: 7000, until: 7200, mark: 3000, extra: { kind: 'total', until: 7300 } });
  g.start(g.save);
  ok(g.understeerSaid === -99 && g.reverseSaid === -99 && g.reverseChat === -99, 'Game.start: Sperrzeiten der Ansagen aus dem vorigen Stream bleiben');
  const S = g.studio;
  ok(S.voices === 0 && S.last === -99 && S.until === 0 && S.mark === 500 && !S.extra && S.due >= 26 && S.due <= 34 && S.greetIn >= 100 && S.greetIn <= 170 && !('studio' in g.T), 'Game.start: Das Sprachstudio behält den vorigen Stream');
}

// --- Neue im Chat ----------------------------------------------------------------------------------------------------
// (Code-Audit 11 R66-A11, 23.12.2026, beim Mitlesen eines Streams an Heiligabend gefunden: „Willkommen! Dein Vater kennt
// Adam bestimmt auch 😂“ schrieb der Neue selbst, und gleich danach sagte das Sprachstudio, gerade er sei neu im Chat)
{
  const { newViewer, willkommen } = DATA.CHAT;
  // so klingt, wer einen anderen begrüßt: „Willkommen“, „Neu hier?“ – oder er zitiert Adam, den der Neue nicht kennt
  const begruesst = (l) => /willkommen|„[^“]{25,}“|^neu(?: hier)?[^!.?]*\?|^erstes mal\?|neue partypeople/i.test(untag(l));
  const fremd = newViewer.filter(begruesst);
  ok(!fremd.length, `Neue im Chat: ${fremd.length} Zeilen begrüßen jemanden, statt sich vorzustellen: ${fremd.slice(0, 3).join(' · ')}`);
  const anteil = willkommen.filter(begruesst).length / willkommen.length;
  ok(anteil > 0.8, `Neue im Chat: Nur ${Math.round(anteil * 100)} % der Begrüßungen klingen wie eine, sieht die Prüfung sie noch?`);
  ok(newViewer.length >= 20 && willkommen.length >= 40, `Neue im Chat: ${newViewer.length} Vorstellungen, ${willkommen.length} Begrüßungen`);
  // (eine Vorlage als Muster: Der erste Platzhalter ist die Gruppe 1, Stadt oder Name)
  const muster = (l) => new RegExp('^' + untag(l).replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/, '(.+)').replace(/\{\w+\}/g, '\\1') + '$');
  const passt = (liste, text) => liste.map((m) => m.exec(text)).find(Boolean);
  const [neu, zurueck, gruss] = [newViewer, willkommen, DATA.STUDIO.greet].map((x) => x.map(muster));
  let vorgestellt = 0;
  let begruesstVomStudio = 0;
  // (zwei Streams, und weitere, bis es genug sind: Das Studio begrüßt im Mittel vier Neue in einer halben Stunde, mit
  // verschobenem Zufall waren es in zweien zusammen einmal nur drei)
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    if (seed > 2 && vorgestellt >= 10 && begruesstVomStudio >= 4) break;
    const S = makeStream({ seed, driver: DRIVERS.mittel });
    S.step(30 * 60);
    const { chat, say } = S.log;
    const gemeldet = chat.filter((c) => passt(neu, c.text));
    vorgestellt += gemeldet.length;
    for (const c of gemeldet) {
      if (c.t > S.game.t - 10) continue;
      const a = chat.find((x) => x.t > c.t && x.t <= c.t + 8 && passt(zurueck, x.text));
      ok(a && a.name !== c.name, `Saat ${seed}, ${c.t.toFixed(0)} s: „${c.text}“ (${c.name}), ${a ? `${a.name} antwortet: „${a.text}“` : 'niemand antwortet'}`);
    }
    for (const s of say) {
      const m = s.voice === 'sprachstudio' && passt(gruss, s.text);
      if (!m) continue;
      begruesstVomStudio++;
      ok(gemeldet.some((c) => c.name === m[1] && c.t <= s.t && s.t - c.t <= 60), `Saat ${seed}, ${s.t.toFixed(0)} s: Das Sprachstudio begrüßt ${m[1]}, vorgestellt hat sich so niemand`);
    }
  }
  ok(vorgestellt >= 10 && begruesstVomStudio >= 4, `Neue im Chat: ${vorgestellt} stellten sich vor, ${begruesstVomStudio} begrüßte das Sprachstudio – prüft der Abschnitt noch?`);
  // (beim Plaudern sagt das nur, wer als neuer Name schreibt: Game.updateChat, GRAD_REIN)
  {
    const NEU = /\bbin (neu|eben erst|gra?de? (erst )?(rein|dazu|hier))\b|\b(eben|gerade|gra?de?) (erst )?(eingeschaltet|reingekommen|dazugekommen)\b|\bneu hier\b(?! ?\?)|\berste[rs]? (stream|mal) (für mich|hier|dabei)\b|\bzum ersten mal (hier|dabei|im chat)\b/i;
    const sagt = (v) => (typeof v === 'string' ? (NEU.test(untag(v).replace(/„[^“]*“/g, '')) ? [untag(v)] : []) : v && typeof v === 'object' ? Object.values(v).flatMap(sagt) : []);
    const { ambient, ...sonst } = DATA.CHAT;
    const beiPlaudern = sagt(ambient);
    ok(beiPlaudern.length === 3 && beiPlaudern.every((l) => GRAD_REIN.test(l)), `Neue im Chat: Beim Plaudern sagen es ${beiPlaudern.join(' · ')}`);
    ok(sagt(newViewer).length >= 7, `Neue im Chat: Nur ${sagt(newViewer).length} Vorstellungen klingen neu, sieht die Prüfung sie noch?`);
    const woanders = Object.entries({ ...sonst, MEME_CHAT }).flatMap(([k, v]) => (k === 'newViewer' || k === 'willkommen' ? [] : sagt(v).map((l) => `${k}: ${l}`)));
    ok(!woanders.length, `Neue im Chat: „bin neu“ schreibt ein gewürfelter Name: ${woanders.join(' · ')}`);
  }
  // … und wer sich vorstellt oder mit einem Raid dazukommt, war in diesem Stream noch nicht da: kein Wort im Chat (auch nicht
  // in einem Gag, der am Spiel vorbei schreibt), keine Spende, kein Gebot, kein Abo. Umgekehrt verlängert er kein Abo, „schon
  // 7 Monate dabei“ – auch kein Stammgast in seinem ersten Stream, der eben „Zum ersten Mal hier“ schrieb. (Code-Audit 11
  // R70-A4, 23.12.2026, beim Mitlesen: „heimlich im buero ist zum ersten Mal dabei“, sechs Minuten nach seiner Spende. Und
  // R76-A1, 24.12.2026: „Willkommen, kakao mit sahne“, zwei Minuten nach der Spende von Kakao_mit_Sahne – auf Twitch ist das
  // dieselbe Person, also zählt hier Groß- und Kleinschreibung nicht)
  {
    const klein = (n) => n.toLowerCase();
    const S = makeStream({ seed: 3, driver: DRIVERS.mittel, endless: true });
    const { game: g, log } = S;
    S.step(40 * 60);
    const F = g.fans;
    const da = () => new Set([...log.chat.map((c) => c.name), ...F.vips, ...F.abos, ...[F.donors, F.bids, F.gifts].flatMap((m) => Object.keys(m))].map(klein));
    const vorher = da();
    const dabei = (liste) => liste.filter((n) => vorher.has(klein(n)));
    const neue = [];
    for (let i = 0; i < 300; i++) {
      Object.assign(g.studio, { greetIn: 0, greet: null });
      const n = log.chat.length;
      g.studio.update();
      const c = log.chat.slice(n).find((x) => passt(neu, x.text));
      if (c) neue.push(c.name);
    }
    ok(neue.length === 300 && new Set(neue.map(klein)).size === 300, `Neue im Chat: ${neue.length} von 300 stellten sich vor, ${new Set(neue.map(klein)).size} verschiedene`);
    ok(klein(g.einmalig('kakao_mit_sahne', ['Kakao_mit_Sahne'])) !== 'kakao_mit_sahne', 'einmalig: kakao_mit_sahne gilt neben Kakao_mit_Sahne als neu');
    // (und wer beim Plaudern sagt, er sei „grad erst rein“, R78-A5: 300 Sätze, dazu ebenso viele andere, die jeder schreibt)
    const plaudert = (satz) => {
      g.plauderei = () => satz;
      g.ortChat = () => '';
      const n = log.chat.length;
      for (let i = 0; i < 300; i++) {
        g.chatT = 0;
        g.updateChat(0.001);
      }
      delete g.plauderei;
      delete g.ortChat;
      return log.chat.slice(n).filter((c) => c.text === satz).map((c) => c.name);
    };
    const reingekommen = DATA.CHAT.ambient.filter((l) => GRAD_REIN.test(l)).map((l) => plaudert(untag(l)));
    ok(reingekommen.every((l) => l.length === 300 && !dabei(l).length), `Neue im Chat: „grad erst rein“ schrieben ${reingekommen.map((l) => `${dabei(l).length} von ${l.length}`).join(', ')}, die längst da waren (${dabei(reingekommen.flat()).slice(0, 4).join(', ')})`);
    ok(dabei(plaudert('Elsa ❤🐟')).length > 50, 'Neue im Chat: Auch sonst plaudern nur Neue');
    ok(vorher.size > 500 && !dabei(neue).length, `Neue im Chat: ${dabei(neue).length} von 300 waren nach 40 Minuten längst da (${dabei(neue).slice(0, 4).join(', ')})`);
    // (die Raids: Ihre Leute kommen aus dem Chat eines anderen)
    const leute = [...DATA.CREW_LINES.kleinLeute, ...RAIDER.flatMap((r) => r.leute)].map(muster);
    const n = log.chat.length;
    for (let i = 0; i < RAIDER.length; i++) g.raid();
    for (let i = 0; i < 160; i++) g.kleine.raid();
    S.step(12);
    const mit = log.chat.slice(n).filter((c) => !c.bot && passt(leute, c.text)).map((c) => c.name);
    ok(mit.length > 150 && !dabei(mit).length, `Raid: ${dabei(mit).length} von ${mit.length} Leuten waren längst da (${dabei(mit).slice(0, 4).join(', ')})`);
    // (Abos: 300 Verlängerungen, dazu die Stammgäste im ersten und im zweiten Stream)
    const k = log.chat.length;
    for (let i = 0; i < 300; i++) g.onStream({ type: 'sub', kind: 'resub', months: 7, tier: 1, amount: 4.99 });
    const treu = log.chat.slice(k).filter((c) => c.bot === 'james').map((c) => /^(\S+) verlängert das Abo/.exec(c.text)?.[1]).filter(Boolean);
    const eben = new Set([...neue, ...mit].map(klein));
    const beides = treu.filter((x) => eben.has(klein(x)));
    ok(treu.length > 250 && !beides.length, `Abos: ${beides.length} von ${treu.length} Verlängerungen kommen von jemandem, der eben erst dazukam (${beides.slice(0, 4).join(', ')})`);
    const zieht = () => Array.from({ length: 60 }, () => g.stamm.resub()).filter(Boolean).length;
    const erst = zieht();
    for (const s of g.stamm.here) g.stamm.entry(s.name).n = 2;
    ok(erst === 0 && zieht() > 10, `Stammgäste: ${erst} von 60 Verlängerungen im ersten Stream`);
    console.log(`  Neue im Chat: nach 40 Minuten waren ${vorher.size} da, keiner der 300 Neuen und der ${mit.length} Leute aus Raids ist darunter, und keiner von ihnen verlängert sein Abo (${treu.length} Verlängerungen)`);
  }
  console.log(`  Neue im Chat: ${vorgestellt} in 60 Minuten stellen sich vor, einer antwortet jedem, ${begruesstVomStudio} begrüßt das Sprachstudio (${newViewer.length} Vorstellungen, ${willkommen.length} Begrüßungen)`);
}

// --- Bei einem späten Gebot braucht OMI Platz für die Berichtigung (#541) ---------------------------------------------
// Nur der Stimmungsbericht wartet. Die Grenze gehört noch zur offenen Strecke (Trip.rePlan).
{
  const { J } = await import('../src/game/trip.js');
  const v = 50;
  for (const [lage, wartet] of [
    ['acht Sekunden', true], ['an der Grenze', true], ['Berichtigung offen', true],
    ['weiter weg', false], ['steht', false], ['rückwärts', false], ['Zuschlag', false],
    ['nichts gesagt', false], ['andere Gabelung', false], ['Autobahnende', false],
    ['verbindlich', false], ['Dank', false],
  ]) {
    const { game: g, trip, p } = makeStream({ seed: 12 });
    g.t = 100;
    g.auction.phase = lage === 'Zuschlag' ? 'fest' : 'offen';
    p.speed = lage === 'steht' ? 0 : lage === 'rückwärts' ? -1 : v;
    const nx = { fork: {}, kind: 'ausfahrt', plan: 'exit', dist: J.lock + v * 8 };
    if (lage === 'weiter weg') nx.dist++;
    if (lage === 'an der Grenze' || p.speed <= 0) nx.dist = J.lock;
    if (lage === 'verbindlich' || lage === 'Berichtigung offen') nx.dist = J.lock - 1;
    if (lage === 'Berichtigung offen') nx.plan = 'stay';
    if (lage === 'Autobahnende') nx.kind = 'ende';
    trip.nextExit = () => nx;
    g.exitSaid = lage === 'andere Gabelung' ? {} : nx.fork;
    g.exitSaidPlan = lage === 'nichts gesagt' ? null : 'exit';
    const studio = g.studio;
    studio.reset(0, 100);
    if (lage === 'Dank') studio.extra = { kind: 'alter', amount: 111.11, name: 'Test', until: g.t + 30 };
    const saetze = [];
    g.speech.say = (text) => (saetze.push(text), 5);
    studio.update();
    ok(saetze.length === (wartet ? 0 : 1), `Studio vor der Ausfahrt (${lage}): ${saetze.length} Sätze`);
    if (lage === 'Dank') ok(saetze[0]?.includes('Test'), 'Dank vor der Ausfahrt durch die Stimmung verdrängt');
    if (!wartet) continue;
    ok(studio.due <= 0, 'Aufgeschobene Stimmung gilt als gelesen');
    nx.dist = J.lock - 1;
    g.exitSaidPlan = nx.plan;
    studio.update();
    ok(saetze.length === 1 && studio.due > 0, `Stimmung nach der Entscheidung (${lage}) fehlt`);
  }
}

// --- Schnittstelle des Sprachstudios ---------------------------------------------------------------------------------
// Die Klasse Studio (src/game/studio.js) liest vom Spiel nur, was STUDIO_HOST nennt – und die Liste nennt nichts Überflüssiges.
{
  const used = checkHost('game/studio.js', STUDIO_HOST, ok);
  console.log(`  Studio-Schnittstelle: ${used.size} Namen des Spiels (${[...used].sort().join(', ')})`);
}

// --- Hängende Sprachausgabe ------------------------------------------------------------------------------------------
// Meldet die Sprachausgabe einen Satz nie fertig (Netzstimmen in Chrome), bricht das Sicherheitsnetz ihn ab: Der nächste
// Satz spricht, statt sich stumm hinter den hängenden zu stellen und später mit allen anderen auf einmal zu kommen.
{
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, perf: performance.now, window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  const clock = { t: 0, timers: [], id: 0 };
  globalThis.setTimeout = (fn, ms = 0) => {
    clock.timers.push({ id: ++clock.id, at: clock.t + ms, fn });
    return clock.id;
  };
  globalThis.clearTimeout = (id) => (clock.timers = clock.timers.filter((x) => x.id !== id));
  Date.now = () => clock.t;
  // (und die monotone Uhr: Mit ihr misst die Sprachausgabe ihre Zeitspannen, speech.js)
  performance.now = Date.now;
  // Chrome mit hängender Stimme: speak() stellt an, nichts endet; erst cancel() leert die Schlange
  const engine = {
    queue: [],
    spoken: [],
    cancels: 0,
    getVoices: () => [{ name: 'Google Deutsch', lang: 'de-DE' }],
    speak(u) {
      this.queue.push(u);
      if (this.queue.length === 1 && !this.hung) this.spoken.push(u.text);
    },
    cancel() {
      this.cancels++;
      this.queue = [];
      this.hung = false;
    },
    pause() {},
    resume() {},
  };
  engine.hung = true;
  globalThis.window = { speechSynthesis: engine };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  try {
    const sp = new Speech();
    sp.say('Erster Satz, der hängen bleibt.', 'board');
    sp.say('Zweiter Satz.', 'board');
    for (let ms = 0; ms < 30000; ms += 50) {
      clock.t = ms;
      for (const x of clock.timers.filter((q) => q.at <= ms).sort((a, b) => a.at - b.at)) {
        clock.timers = clock.timers.filter((q) => q !== x);
        x.fn();
      }
    }
    ok(engine.cancels >= 1, 'Hängende Sprachausgabe: Das Sicherheitsnetz bricht den Satz nicht ab');
    ok(engine.spoken.includes('Zweiter Satz.') && engine.queue.length <= 1, `Hängende Sprachausgabe: Der zweite Satz spricht nicht (gesprochen ${JSON.stringify(engine.spoken)}, ${engine.queue.length} in der Schlange)`);
  } finally {
    Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout, window: saved.window, SpeechSynthesisUtterance: saved.utt });
    Date.now = saved.now;
    performance.now = saved.perf;
  }
}

// --- Pause: Die Wartezeit der Sätze steht still ----------------------------------------------------------------------
// (Audit 8, Befund UT-3, 16.12.2026: Die Frist eines wartenden Satzes lief auf der Wanduhr weiter, auch in der Pause –
// danach verfielen die Ausfahrt (Frist 4 s), der Blitzer (3 s), nach längerer Pause auch OMI mit Vorrang und das Studio.)
// Was vor der Pause zeitnah gekommen wäre, kommt nach „Weiter“; was in der Pause dazukam, wartet erst ab dann. Wer
// außerhalb der Pause zu lange wartet, verfällt weiter.
{
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, perf: performance.now };
  const clock = { t: 0, timers: [], id: 0 };
  globalThis.setTimeout = (fn, ms = 0) => {
    clock.timers.push({ id: ++clock.id, at: clock.t + ms, fn });
    return clock.id;
  };
  globalThis.clearTimeout = (id) => (clock.timers = clock.timers.filter((x) => x.id !== id));
  Date.now = () => clock.t;
  // (und die monotone Uhr: Mit ihr misst die Sprachausgabe ihre Zeitspannen, speech.js)
  performance.now = Date.now;
  const run = (ms) => {
    for (const end = clock.t + ms; clock.t < end; ) {
      clock.t += 50;
      for (const x of clock.timers.filter((q) => q.at <= clock.t).sort((a, b) => a.at - b.at)) {
        clock.timers = clock.timers.filter((q) => q !== x);
        x.fn();
      }
    }
  };
  try {
    const sp = new Speech();
    const log = [];
    const say = (text, opts = {}) => sp.say(text, 'board', { ...opts, onStart: () => log.push('spricht: ' + text), onDrop: () => log.push('verfällt: ' + text) });
    const wartend = [
      ['Blitzer voraus.', { priority: true, stale: 3 }],
      ['Ausfahrt rechts.', { priority: true, stale: 4 }],
      ['Akku bei zwanzig Prozent.', { priority: true }],
      ['Das Sprachstudio grüßt.', {}],
    ];
    for (const lang of [30_000, 300_000]) {
      log.length = 0;
      say('Los.');
      for (const [text, o] of wartend) say(text, o);
      run(400);
      sp.pause(true);
      run(100);
      say('Während der Pause dazu.');
      run(lang);
      sp.pause(false);
      run(30_000);
      const fehlt = [...wartend.map(([t]) => t), 'Während der Pause dazu.'].filter((t) => !log.includes('spricht: ' + t));
      ok(!fehlt.length && !log.some((l) => l.startsWith('verfällt')), `Nach ${lang / 1000} s Pause verfällt, was zeitnah gekommen wäre: ${log.join(' / ')}`);
    }
    // Auch beim Einordnen zählt die Zeit in der Pause nicht. Der Blitzer (3 s) hat nach dem
    // Fortsetzen weniger Zeit als die Akkumeldung, egal wie lange das Menü offen war.
    for (const ms of [0, 500, 30_000, 300_000]) {
      log.length = 0;
      say('Los.');
      say('Akku bei zwanzig Prozent. Nächster Ladestopp in sieben Kilometern. Einplanen?', { priority: true });
      run(400);
      sp.pause(true);
      run(ms);
      say('Blitzer voraus.', { priority: true, stale: 3 });
      sp.pause(false);
      run(30_000);
      ok(log[1] === 'spricht: Blitzer voraus.' && log[2]?.startsWith('spricht: Akku'), `Reihenfolge nach ${ms} ms Pause: ${log.join(' / ')}`);
    }
    // ohne Pause verfällt die Ausfahrt weiter, wenn sie zu lange wartet (hinter einem langen Satz), auch wenn
    // zwischendurch eine Pause war
    log.length = 0;
    say('Ein langer Satz, der weit über die Frist der Ausfahrt hinaus spricht und spricht und spricht und spricht.');
    say('Ausfahrt rechts.', { priority: true, stale: 4 });
    run(1000);
    sp.pause(true);
    run(60_000);
    sp.pause(false);
    run(30_000);
    ok(log.includes('verfällt: Ausfahrt rechts.') && !log.includes('spricht: Ausfahrt rechts.'), `Eine Ausfahrt, die außerhalb der Pause zu lange wartet, kommt doch: ${log.join(' / ')}`);
    sp.stopAll();
  } finally {
    Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout });
    Date.now = saved.now;
    performance.now = saved.perf;
  }
  console.log('  Pause: Die Frist der wartenden Sätze steht still (Blitzer, Ausfahrt, OMI, Studio nach 30 s und 5 min Pause); ohne Pause verfällt die Ausfahrt weiter');
}

// --- Ein Stream, der von selbst endet, lässt seinen Abschiedssatz ausreden ----------------------------------------------
// (Audit 8, Befund SZ2, 16.12.2026: Der Abspann kam nach der geschätzten Dauer – „Keine Gebote mehr“ dur + 1,2 s nach
// dem Einreihen, beim Streamabbruch 7 s nach der vollen Sammelaktion. Sprach gerade jemand, stellte sich der Satz
// hinten an, und end() brach ihn mit speech.stopAll() mitten im Satz ab; OMIs „Für heute ist Schluss“ auch ohne andere
// Stimmen.) Echte Sprachausgabe (src/speech.js) mit einer Uhr im Spieltakt, für beide Enden ('stream', 'abbruch') und
// was in dem Moment spricht: niemand, ein langer Satz, ein langer und einer mit Vorrang dahinter, eine Stimme, die
// 1,3-mal so lange braucht wie geschätzt (Chrome, nachgebaut); und die Sprache wird ausgeschaltet (stopAll), während er
// noch wartet – dann endet der Stream trotzdem, wie geplant.
{
  const { ABBRUCH } = await import('../src/data-memes.js');
  const { estimateSpeech } = await import('../src/speech.js');
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, perf: performance.now, window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  const clock = { t: 1e6, timers: [], id: 0 };
  const tick = (ms) => {
    const end = clock.t + ms;
    for (;;) {
      const due = clock.timers.filter((q) => q.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      clock.t = Math.max(clock.t, due.at);
      clock.timers = clock.timers.filter((q) => q !== due);
      due.fn();
    }
    clock.t = end;
  };
  globalThis.setTimeout = (fn, ms = 0) => {
    clock.timers.push({ id: ++clock.id, at: clock.t + ms, fn });
    return clock.id;
  };
  globalThis.clearTimeout = (id) => (clock.timers = clock.timers.filter((x) => x.id !== id));
  Date.now = () => clock.t;
  // (und die monotone Uhr: Mit ihr misst die Sprachausgabe ihre Zeitspannen, speech.js)
  performance.now = Date.now;
  // Chrome mit einer Stimme, die langsamer spricht als geschätzt
  const langsam = () => {
    globalThis.window = {
      speechSynthesis: {
        getVoices: () => [{ name: 'Anna', lang: 'de-DE' }],
        speak(u) {
          this.u = u;
          u.timer = setTimeout(() => u.onend?.(), estimateSpeech(u.text, u.rate) * 1300);
        },
        cancel() {
          if (this.u) clearTimeout(this.u.timer);
        },
        pause() {},
        resume() {},
      },
    };
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  };
  const LANG = 'Herzlich willkommen im Chat! Schön, dass du da bist, mach es dir gemütlich, wir fahren gleich weiter zum nächsten Brunnen.';
  const VORRANG = 'Achtung, Blitzer voraus. Bitte das Tempo beachten.';
  const lagen = ['niemand', 'langer Satz', 'langer Satz, Vorrang wartet', 'langsame Stimme', 'Sprache aus'];
  const zeilen = [];
  try {
    for (const reason of ['stream', 'abbruch']) {
      const text = reason === 'stream' ? DATA.STUDIO.keineGebote : ABBRUCH.omi;
      for (const lage of lagen) {
        if (lage === 'langsame Stimme') langsam();
        const sp = new Speech();
        const sim = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: false });
        const g = sim.game;
        g.speech = sp;
        g.eco.windowBid = () => false;
        const D = { start: [], end: [], drop: [], dur: 0 };
        const say = sp.say.bind(sp);
        sp.say = (t, v, o = {}) => {
          if (t !== text) return say(t, v, o);
          return (D.dur = say(t, v, { ...o, onStart: (d) => (D.start.push(g.t), o.onStart?.(d)), onEnd: () => (D.end.push(g.t), o.onEnd?.()), onDrop: () => (D.drop.push(g.t), o.onDrop?.()) }));
        };
        let endT = -1;
        const end = g.end.bind(g);
        g.end = (r) => (endT < 0 && (endT = g.t), end(r));
        let t0 = -1;
        const frame = () => {
          sim.step(sim.DT);
          tick(sim.DT * 1000);
        };
        // der Moment: das Bieterfenster läuft ab bzw. die Sammelaktion ist voll – was dann spricht (sonst nichts)
        const lageSetzen = () => {
          sp.stopAll();
          if (lage !== 'niemand') sp.say(LANG, 'sprachstudio');
          if (lage === 'langer Satz, Vorrang wartet') sp.say(VORRANG, 'board', { priority: true });
        };
        if (reason === 'stream') {
          for (let i = 0; i < 900 * 30 && t0 < 0 && !g.over; i++) {
            if (g.auction.phase === 'fenster' && g.auction.until - g.t < 2 * sim.DT) {
              lageSetzen();
              t0 = g.t;
            }
            frame();
          }
        } else {
          for (let i = 0; i < 40 * 30; i++) frame();
          lageSetzen();
          t0 = g.t;
          g.finishSammel({ id: 'abbruch', name: ABBRUCH.name }, 500);
        }
        // (die Sprache wird ausgeschaltet, während der Abschiedssatz noch hinter dem langen wartet: main.js applySettings)
        let aus = false;
        for (let i = 0; i < 120 * 30 && !g.over; i++) {
          frame();
          if (lage === 'Sprache aus' && !aus && D.dur && !D.start.length) {
            aus = true;
            sp.enabled = false;
            sp.stopAll();
          }
        }
        tick(100);
        const name = `${reason} (${lage})`;
        const nach = endT - (D.end.at(-1) ?? NaN);
        if (lage === 'Sprache aus') {
          // (geplant: „Keine Gebote mehr“ nach ihrer geschätzten Dauer, der Streamabbruch nach 7 s)
          const plan = reason === 'stream' ? Math.max(3.2, D.dur + 1.2) : 7;
          ok(aus && g.over && g.over.reason === reason && !D.start.length && endT - t0 <= plan + 0.5, `${name}: Der Stream endet nicht wie geplant, als der Satz verworfen ist (Ende ${endT < 0 ? 'nie' : (endT - t0).toFixed(1) + ' s danach'}, geplant ${plan.toFixed(1)} s)`);
        } else {
          const gesprochen = D.end.length && D.start.length ? D.end.at(-1) - D.start.at(-1) : 0;
          const soll = D.dur * (lage === 'langsame Stimme' ? 1.3 : 1);
          ok(g.over && g.over.reason === reason && D.start.length && !D.drop.length && gesprochen >= soll - 0.1 && nach >= 1.1 && nach <= 2, `${name}: Der Abschiedssatz wird abgeschnitten – gesprochen ${gesprochen.toFixed(1)} von ${soll.toFixed(1)} s, Abspann ${nach.toFixed(1)} s nach seinem Ende${D.drop.length ? ', abgebrochen' : ''}`);
        }
        zeilen.push(`${name} ${endT < 0 ? '–' : (endT - t0).toFixed(1) + ' s'}`);
        globalThis.window = saved.window;
        globalThis.SpeechSynthesisUtterance = saved.utt;
      }
    }
  } finally {
    Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout, window: saved.window, SpeechSynthesisUtterance: saved.utt });
    Date.now = saved.now;
    performance.now = saved.perf;
  }
  // … und hängt die Sprachausgabe, wartet der Abspann höchstens ENDE_NACH.max Sekunden länger als geplant
  {
    const { ENDE_NACH } = await import('../src/game/game.js');
    const sim = makeStream({ driver: DRIVERS.zuegig, seed: 1 });
    const g = sim.game;
    sim.step(5);
    g.speech.pending = () => true;
    const t0 = g.t;
    g.streamOver();
    while (!g.over && g.t - t0 < 120) sim.step(sim.DT);
    const plan = Math.max(3.2, Math.max(1.2, DATA.STUDIO.keineGebote.length / 14) + 1.2) + ENDE_NACH.max;
    ok(g.over && g.over.reason === 'stream' && Math.abs(g.t - t0 - plan) < 0.3, `Hängende Sprachausgabe: Abspann ${g.over ? (g.t - t0).toFixed(1) + ' s' : 'nie'} nach dem Fenster, Obergrenze ${plan.toFixed(1)} s`);
  }
  console.log(`  Streamende: Der Abschiedssatz spricht aus, dann der Abspann (${zeilen.join(', ')})`);
}

// --- Nach dem letzten Wort der Berichtigung noch hinüberkommen (#541) -----------------------------------------------
// Aus 300 Fahrten mit Gebot kurz vor J.lock. Die Meter zählen nach dem Warten und dem Gong, bei Beginn des Satzes.
{
  const { RUEBER } = await import('../src/game/trip.js');
  const { exitLine, EXIT_CALL } = await import('../src/game/parts/ziel.js');
  const { estimateSpeech, aussprache } = await import('../src/speech.js');
  const { game: g, trip, p } = makeStream({ seed: 388 });
  const fork = {};
  g.exitSaid = fork;
  for (const [name, plan, road, wechsel, kmh, dist, kurz] of [
    ['Kreuz Feuchtwangen/Crailsheim', 'exit', 'A6', false, 200, 256, 'Dort fahren wir ab.'],
    ['Danzig', 'stay', 'S7', true, 215, 260, 'Geradeaus, S7.'],
    ['Barcelona', 'stay', 'AP-7', true, 218, 259, 'Geradeaus, AP-7.'],
    ['Kreuz Meckenheim', 'stay', 'A61', true, 261, 389, 'Geradeaus, A61.'],
    ['Dreieck Drammetal', 'stay', 'A7', false, 180, 274, 'Geradeaus, A7.'],
    ['Dreieck Drammetal', 'stay', 'A7', false, 180, 310, 'Wir bleiben auf der A7.'],
    // „A siebenundsechzig“ dauert deutlich länger als die drei Zeichen auf dem Schild.
    ['Dreieck Rüsselsheim', 'stay', 'A67', false, 215, 360, 'Geradeaus, A67.'],
    ['Dreieck Rüsselsheim', 'stay', 'A67', true, 215, 360, 'Geradeaus, A67.'],
    ['Dreieck Ahlhorner Heide', 'stay', 'A1', true, 233, 480, 'Geradeaus weiter auf die A1.'],
  ]) {
    const nx = { fork, name, plan, road, wechsel, dist, kind: name === 'Danzig' ? 'ausfahrt' : 'kreuz', no: 5 };
    trip.nextExit = () => nx;
    const ask = { fork };
    p.speed = kmh / 3.6;
    g.exitSaidPlan = plan === 'stay' ? 'exit' : 'stay';
    const voll = exitLine(nx);
    const text = g.exitWording(ask, true);
    ok(text === kurz && ask.plan === plan, name + ': Berichtigung „' + text + '“');
    ok(dist / p.speed - estimateSpeech(text, DATA.VOICES.board.rate) >= RUEBER, name + ': Nach „' + text + '“ fehlt Zeit zum Einordnen');
    if (road === 'A67') {
      const rest = dist / p.speed - 1.35 * estimateSpeech(aussprache(text), DATA.VOICES.board.rate);
      ok(rest >= RUEBER, name + ': Nach der gesprochenen Nummer bleiben nur ' + rest.toFixed(2) + ' s');
    }
    ok(g.exitWording(ask, false) === voll && voll.includes(name), name + ': Erstansage gekürzt');
    p.speed = 10;
    ok(g.exitWording(ask, true) === voll, name + ': Berichtigung auch bei genügend Zeit gekürzt');
    nx.dist = EXIT_CALL.fix - 1;
    ok(g.exitWording(ask, true) === null, name + ': Berichtigung nach Beginn des Verzögerungsstreifens');
  }
}

// --- OMIs Ausfahrt-Ansage nach einem Gebot ----------------------------------------------------------------------------
// (Audit 8, Befund N2, 16.12.2026) OMI nennt die nächste Ausfahrt am ersten Vorwegweiser samt Plan („Dort fahren wir
// ab.“ / „Wir bleiben auf der A66.“). Ein Gebot bis J.lock davor plant den Zweig neu; drehte es den Plan dort, blieb ihr
// Satz falsch stehen – wer nach Gehör fuhr, fuhr falsch. Die ganze Art an echten Streams mit echter Sprachausgabe
// (src/speech.js mit einer Uhr im Spieltakt: Was zu lange wartet, entfällt): Nach jeder Ansage kommt ein Gebot wie im
// Spiel (changeNavi: James, Ansage des neuen Ziels) zu einem zufälligen Moment zwischen ihr und J.lock, wo es geht auf
// ein Ziel, das den Plan dort dreht; dazu die Gebote des Spiels selbst (oft ein Bieterduell, das den Plan immer wieder
// dreht). (Audit 9, N2, 16.12.2026: Die Prüfung lief über die Saaten 11–13 und verlangte nur, dass OMIs letzter
// begonnener Satz stimmt. Auf dem Stand 4158259 fiel sie schon für die Saaten 11 und 12 durch, über die Saaten 1–17 für
// 12 – die Richtigstellung verfiel hinter einem laufenden Satz und kam nie wieder –, und dreht ein Gebot den Plan erst
// hinter EXIT_CALL.fix, kann OMI nichts mehr richtigstellen. Seitdem über 18 Saaten und genauer:)
// - Jede Ansage OMIs beginnt mit dem Plan, den die Route in diesem Moment dort hat (Wortlaut beim Beginn).
// - An jeder Gabelung, über die der Wagen fährt, passt das Letzte, was OMI über sie gesagt hat (begonnen und nicht
//   zurückgenommen), zum Plan der Route dort – außer keine Richtigstellung konnte mehr vor EXIT_CALL.fix beginnen
//   (exitWording: danach entfällt sie): Die Route drehte sich zuletzt so spät, dass der Wagen nach OMIs Gong (GONG.omi,
//   speech.js) schon hinter EXIT_CALL.fix war (spaet), oder beim Drehen sprach eine andere Stimme, und nach ihrem
//   Satz, der Pause danach (SATZ_PAUSE, speech.js; niemand fällt einem anderen ins Wort) und OMIs Gong, der erst dann
//   klingt (GONG.omi; Code-Audit 11 R32-Antwort-s), war er es (besetzt). Das gilt auch für den Rest einer
//   bereits laufenden Satzpause.
//   (Code-Audit 11, R22-A1, 19.12.2026: Bis dahin galt nur die Drehung hinter EXIT_CALL.fix selbst als zu spät, und die
//   andere Stimme musste bis dorthin sprechen. Unter RUETTEL=1 drehte die Route bei Bad Orb 258 m davor – 0,35 s Gong
//   später war der Wagen bei 244 m –, unter RUETTEL=2 endete das Sprachstudio vor Schlüchtern bei 256 m, die Pause
//   danach endete bei 248 m. Beides ist die Regel des Spiels, die Prüfung war rot.)
// - Hinter EXIT_CALL.fix spricht OMI keinen Satz zu der Gabelung weiter, der nicht mehr stimmt, und keiner steht mehr
//   im Untertitel.
{
  const vorher = fails;
  const { J } = await import('../src/game/trip.js');
  const { routeTo } = await import('../src/map/graph.js');
  const { EXIT_CALL } = await import('../src/game/parts/ziel.js');
  const { SATZ_PAUSE, GONG } = await import('../src/speech.js');
  ok(EXIT_CALL.fix === J.decel && EXIT_CALL.fix < J.lock && EXIT_CALL.late > J.lock, `Ausfahrt-Ansage: EXIT_CALL.fix ${EXIT_CALL.fix} m ist nicht der Beginn des Verzögerungsstreifens (J.decel ${J.decel}) vor J.lock ${J.lock}`);
  const T = DATA.BOARD.exit;
  const planIn = (text) => (text.includes(T.take) ? 'exit' : [T.stay, T.weiter, T.weiterKurz].some((t) => text.includes(t.split('{')[0])) ? 'stay' : null);
  const ANSAGE = /^(Nächste Ausfahrt|Als Nächstes): /;
  // gesagt: Gabelungen mit einem Satz OMIs, gedreht: davon drehte die Route dort einmal gegen ihn, korrigiert: und sie
  // sagte es; spaet: die Route drehte sich zuletzt so spät, dass nach dem Gong keine Richtigstellung mehr vor
  // EXIT_CALL.fix beginnen konnte, besetzt: beim Drehen sprach eine andere Stimme, und nach ihrem Satz und der Pause
  // danach konnte keine mehr beginnen; ersetzt: ihr laufender Satz endete für die Richtigstellung, zurueck: hinter
  // EXIT_CALL.fix endete er
  const N = { gesagt: 0, gebote: 0, gedreht: 0, korrigiert: 0, spaet: 0, besetzt: 0, ersetzt: 0, zurueck: 0 };
  const falsch = [];
  let saaten = 0;
  // (hier ohne Zwischenstopp, game/zwischenstopp.js: Der Stand setzt die Gebote selbst an die Gabelungen, und eine
  // Abstimmung legte das Ziel vorher fest; den Zwischenstopp prüft tools/zwischenstopp-test.mjs)
  const { ZWISCHEN } = await import('../src/game/zwischenstopp.js');
  const zwChance = ZWISCHEN.chance;
  ZWISCHEN.chance = 0;
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, perf: performance.now };
  const clock = { t: 1e6, timers: [], id: 0 };
  const tick = (ms) => {
    const end = clock.t + ms;
    for (;;) {
      const due = clock.timers.filter((q) => q.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      clock.t = Math.max(clock.t, due.at);
      clock.timers = clock.timers.filter((q) => q !== due);
      due.fn();
    }
    clock.t = end;
  };
  globalThis.setTimeout = (fn, ms = 0) => {
    clock.timers.push({ id: ++clock.id, at: clock.t + ms, fn });
    return clock.id;
  };
  globalThis.clearTimeout = (id) => (clock.timers = clock.timers.filter((x) => x.id !== id));
  Date.now = () => clock.t;
  // (und die monotone Uhr: Mit ihr misst die Sprachausgabe ihre Zeitspannen, speech.js)
  performance.now = Date.now;
  try {
    // Während der Satzpause spricht schon niemand mehr. Der Gong wartet trotzdem ihren Rest ab.
    // Bei Friedrichsdorf (Rüttel 4, Saat 13) waren es noch 188 ms, als die Route bei 270 m drehte.
    const restpause = (sp) => {
      const pause = clock.timers.find((q) => q.id === sp.satzPause);
      return pause ? Math.min(SATZ_PAUSE, Math.max(0, (pause.at - clock.t) / 1000)) : 0;
    };
    // Mindestens 18 Streams. Späte Änderungen und Ersetzungen zählen wir wie bisher. Die seltene
    // Rücknahme einer noch laufenden Ansage prüfen wir danach in beiden Richtungen eigens.
    for (let seed = 1; seed <= 18 || (seed <= 36 && !(N.spaet && N.ersetzt)); seed++) {
      saaten++;
      const S = makeStream({ seed, endless: true, driver: DRIVERS.mittel });
      const g = S.game;
      const trip = S.trip;
      const sp = new Speech();
      g.speech = sp;
      // (Untertitel als Zeilen wie in ui.js speak, mit ihrem Beginn: Bricht ein begonnener Satz ab, setzt onDrop t = 0;
      // zu sehen ist die jüngste, deren Zeit noch läuft, ui.js showLine)
      let zeile = null;
      let zeilen = [];
      for (const k of ['nomi', 'naviDurchsage', 'studio', 'studioDurchsage', 'megafon', 'durchsage', 'adam']) g.ui[k] = (text, d) => (zeilen.push((zeile = { text, t: d, ab: g.t })), zeile);
      const rnd = mulberry32(seed * 7919);
      // je Gabelung: OMIs Sätze dazu (Plan, Wortlaut, Meter davor, zu Ende oder zurückgenommen, Untertitel), wie sich der
      // Plan der Route dort drehte (und wer da gerade sprach), wo das Gebot des Prüfstands kommt (null: gekommen)
      const saetze = new Map();
      // Nach dem Gong kann eine Berichtigung nur noch aus der Richtung bestehen.
      // Auch dann gehört sie zur Ausfahrt und zählt nicht als andere Stimme.
      const ansagen = new Set();
      const drehungen = new Map();
      const drehte = new Set();
      const gebot = new Map();
      const say0 = sp.say.bind(sp);
      sp.say = (text, voice, o = {}) => {
        const nx = ANSAGE.test(text) && trip.nextExit();
        if (!nx) return say0(text, voice, o);
        ansagen.add(o.wortlaut);
        const s = { fork: nx.fork, title: nx.title, plan: null, text, d: 0, ende: false, weg: false, sub: null };
        const start = (d, wort = text) => {
          Object.assign(s, { plan: planIn(wort), text: wort, d: nx.fork.s - trip.s });
          saetze.set(s.fork, [...(saetze.get(s.fork) || []), s]);
          const nun = trip.nextExit();
          if (nun && nun.fork === s.fork && (nun.plan === 'exit' || nun.plan === 'stay') && nun.plan !== s.plan) falsch.push(`Saat ${seed}, ${s.title}: OMI beginnt „${wort}“, die Route ${nun.plan === 'exit' ? 'fährt dort schon ab' : 'bleibt dort schon'} (${nun.dist.toFixed(0)} m davor)`);
          zeile = null;
          o.onStart?.(d, wort);
          s.sub = zeile;
        };
        const drop = () => {
          if (s.plan !== null && !s.ende && !s.weg) {
            s.weg = true;
            const nun = trip.nextExit();
            N[nun && nun.fork === s.fork && nun.dist >= EXIT_CALL.fix ? 'ersetzt' : 'zurueck']++;
          }
          o.onDrop?.();
        };
        const end = () => {
          s.ende = true;
          o.onEnd?.();
        };
        return say0(text, voice, { ...o, onStart: start, onDrop: drop, onEnd: end });
      };
      const onTrip0 = g.onTrip.bind(g);
      g.onTrip = (e) => {
        const L = e.type === 'fork' && e.planned ? (saetze.get(e.fork) || []).filter((x) => !x.weg) : [];
        const s = L[L.length - 1];
        if (s && s.plan) {
          N.gesagt++;
          const d = drehte.has(e.fork);
          if (d) N.gedreht++;
          const w = (drehungen.get(e.fork) || []).at(-1);
          if (s.plan === e.planned) {
            if (d) N.korrigiert++;
          } else if (w && w.dist < EXIT_CALL.fix) N.spaet++;
          // (frueh null: Der Wagen war an der Gabelung, bevor eine Richtigstellung beginnen konnte)
          else if (w && (!w.frueh || w.frueh.dist < EXIT_CALL.fix)) N[w.frueh?.wegen ?? (w.andere || w.rest ? 'besetzt' : 'spaet')]++;
          else falsch.push(`Saat ${seed}, ${s.title}: OMI zuletzt „${s.text}“ (${s.d.toFixed(0)} m davor), die Route ${e.planned === 'exit' ? 'fährt ab' : 'bleibt'} (gedreht ${w ? w.dist.toFixed(0) + ' m davor' + (w.andere ? ', da sprach ' + w.andere : '') + ', eine Richtigstellung konnte ' + w.frueh.dist.toFixed(0) + ' m davor beginnen' : 'nie'})`);
        }
        return onTrip0(e);
      };
      for (let i = 0; i < 1500 * 30 && !g.over; i++) {
        // wie sich der Plan an der nächsten Gabelung dreht: wann, wo, und ob gerade eine andere Stimme spricht (keine
        // Ansage OMIs dazu); wo der Wagen ist, wenn eine Richtigstellung frühestens beginnen kann (frueh): GONG.omi nach
        // der Drehung und dem Rest der Satzpause. Spricht eine andere Stimme, SATZ_PAUSE und GONG.omi nach
        // ihrem Satz (ende). Der Gong klingt erst, wenn die Richtigstellung dran ist (speech.js). Je ein Schritt
        // früher, so genau sieht die Prüfung den Moment der Drehung und des Satzendes.
        const nx0 = trip.nextExit();
        if (nx0) {
          const W = drehungen.get(nx0.fork) || [];
          let w = W.at(-1);
          if (!w || w.plan !== nx0.plan) {
            const cur = sp.current;
            w = { plan: nx0.plan, dist: nx0.dist, t: g.t, cur, rest: restpause(sp), andere: cur && !ansagen.has(cur.opts.wortlaut) ? cur.voiceKey : null, ende: null, frueh: null };
            drehungen.set(nx0.fork, [...W, w]);
          }
          if (w.andere && w.ende === null && sp.current !== w.cur) w.ende = g.t;
          if (!w.frueh) {
            const gong = w.t + GONG.omi;
            const frei = !w.andere ? gong + w.rest : w.ende === null ? Infinity : w.ende + SATZ_PAUSE + GONG.omi;
            if (g.t >= Math.max(gong, frei) - S.DT) w.frueh = { dist: nx0.dist, wegen: frei > gong ? 'besetzt' : 'spaet' };
          }
          // hinter EXIT_CALL.fix: kein Satz OMIs zu dieser Gabelung, der nicht mehr stimmt, spricht weiter oder steht noch
          // im Untertitel (ein Schritt Spielraum: exitFix nimmt ihn im nächsten zurück)
          if (nx0.dist < EXIT_CALL.fix && (nx0.plan === 'exit' || nx0.plan === 'stay')) {
            zeilen = zeilen.filter((z) => z.t > 0 && g.t < z.ab + z.t);
            for (const s of saetze.get(nx0.fork) || []) {
              if (s.plan === nx0.plan || s.weg) continue;
              const spricht = !s.ende && sp.current?.text === s.text;
              const steht = !!s.sub && zeilen.at(-1) === s.sub;
              s.falschT = spricht || steht ? (s.falschT ?? 0) + 1 : 0;
              if (s.falschT === 3) falsch.push(`Saat ${seed}, ${s.title}: ${nx0.dist.toFixed(0)} m vor der Gabelung ${spricht ? 'spricht' : 'zeigt'} OMI noch „${s.text}“, die Route ${nx0.plan === 'exit' ? 'fährt ab' : 'bleibt'}`);
            }
          }
        }
        const nx = trip.nextExit();
        const s = nx && (saetze.get(nx.fork) || []).at(-1);
        if (s && s.plan) {
          if (!gebot.has(nx.fork)) gebot.set(nx.fork, J.lock + 5 + rnd() * Math.max(0, s.d - J.lock - 5));
          const at = gebot.get(nx.fork);
          if (at !== null && nx.dist <= at) {
            gebot.set(nx.fork, null);
            if (g.auction.phase === 'offen' && !g.navi.stopping && !g.tv && !g.charging && !g.automat && (nx.plan === 'exit' || nx.plan === 'stay')) {
              const dreht = (c) => {
                const sh = Object.create(trip);
                sh.policy = routeTo(c.place, true);
                return Number.isFinite(sh.policy.cost[trip.state()]) && sh.planFor(nx.fork) !== nx.plan;
              };
              const t = g.bidTargets().find((c) => c !== g.navi.target && c.place !== trip.home && dreht(c));
              if (t) {
                g.pickBidTarget = () => t;
                g.bidPlan = { kind: 'step', increment: 10 };
                g.changeNavi(false);
                delete g.pickBidTarget;
                N.gebote++;
              }
            }
          }
          const nun = trip.nextExit();
          if (nun && nun.fork === nx.fork && (nun.plan === 'exit' || nun.plan === 'stay') && nun.plan !== s.plan && nun.kind !== 'ende') drehte.add(nx.fork);
        }
        S.step(S.DT);
        tick(S.DT * 1000);
      }
    }
    // Richtungswechsel bei 270 m und 40 m/s. Von hier bis zur Grenze bleiben 0,5 s.
    // 0,19 s Satzpause plus 0,35 s Gong passen nicht hinein, 0,05 s plus Gong schon.
    for (const ms of [60, 200, 300]) {
      clock.timers.length = 0;
      const { game: g, trip, p } = makeStream({ seed: 1 });
      const sp = new Speech();
      g.speech = sp;
      const nx = { fork: {}, name: 'Friedrichsdorf', kind: 'ausfahrt', plan: 'stay', exit: false, dist: 270, road: 'A5' };
      trip.nextExit = () => nx;
      g.later = (s, fn) => setTimeout(fn, 1000 * s);
      g.ui.nomi = (text, t) => ({ text, t });
      p.speed = 40;
      g.exitSaid = nx.fork;
      g.exitSaidPlan = 'exit';
      sp.say('Dort fahren wir ab.', 'board', { dauer: 1 });
      tick(1000 + ms);
      const rest = restpause(sp);
      const zeit = (nx.dist - EXIT_CALL.fix) / p.speed;
      const rechtzeitig = rest + GONG.omi <= zeit;
      g.exitCall();
      for (let i = 0; i < 21; i++) {
        nx.dist -= p.speed / 30;
        g.t += 1 / 30;
        tick(1000 / 30);
      }
      const gesagt = g.exitSaidPlan === 'stay';
      ok(rechtzeitig === (ms >= 200) && gesagt === rechtzeitig, `Ausfahrt-Ansage: ${ms} ms nach dem Satz, Restpause ${rest} s, rechtzeitig ${rechtzeitig}, berichtigt ${gesagt}`);
      if (ms === 60) ok(!gesagt && GONG.omi <= zeit, 'Ohne die Restpause würde der Prüfstand bei 60 ms eine unmögliche Berichtigung verlangen');
      if (ms === 200) ok(gesagt && SATZ_PAUSE + GONG.omi > zeit, 'Mit der vollen Pause würde der Prüfstand bei 200 ms eine mögliche Berichtigung übersehen');
      sp.stopAll();
    }
    // #541, Rüttel 5. Mit der kurzen Berichtigung kam die Rücknahme in 36 Streams kein einziges Mal
    // mehr vor. Das Studio spricht beim Vorwegweiser noch. Der Satz beginnt nach dem Gong, im
    // Verzögerungsstreifen läuft er noch. Nur wenn die Richtung kippt, muss er samt Untertitel weg.
    for (const dreht of [false, true]) {
      clock.timers.length = 0;
      const { game: g, trip, p } = makeStream({ seed: 1 });
      const sp = new Speech();
      g.speech = sp;
      const nx = { fork: {}, name: 'Kreuz Feuchtwangen/Crailsheim', kind: 'kreuz', plan: 'exit', exit: true, dist: EXIT_CALL.late, road: 'A6' };
      trip.nextExit = () => nx;
      g.later = (s, fn) => setTimeout(fn, 1000 * s);
      g.ui.nomi = (text, t) => ({ text, t });
      p.speed = 261 / 3.6;
      sp.say('Der Chat hat Spaß. Mehrere wollen schon einen Clip.', 'sprachstudio', { dauer: 2.8 });
      g.exitCall();
      for (let i = 0; i < 300 && nx.dist >= EXIT_CALL.fix; i++) {
        nx.dist -= p.speed / 30;
        g.t += 1 / 30;
        tick(1000 / 30);
      }
      const alt = sp.current;
      const zeile = g.exitLaut?.line;
      ok(nx.dist < EXIT_CALL.fix && alt && !alt.imGong && alt.text.includes(T.take) && zeile?.text === alt.text && zeile.t > 0, 'Ausfahrt-Ansage: Satz und Untertitel fehlen vor der Rücknahme');
      if (dreht) Object.assign(nx, { plan: 'stay', exit: false });
      g.exitCall();
      if (dreht) ok(!sp.current && zeile?.t === 0, 'Ausfahrt-Ansage: alter Satz oder Untertitel nach der Rücknahme noch da');
      else ok(sp.current === alt && zeile?.t > 0, 'Ausfahrt-Ansage: gültige Richtung zurückgenommen');
      sp.stopAll();
    }
    // Rüttel 4, Saat 13 (31.12.2026): „Hey OMI, mir ist richtig kalt“ endet, die Richtigstellung wartet schon, und OMI
    // antwortet (gleich). Reicht die Zeit für beide, antwortet sie zuerst. Reicht sie nicht, geht die Ausfahrt vor. Und auch,
    // wenn die Route erst kippt, während die Antwort noch wartet.
    // 507 m, noch 3,6 s von der Bitte um Sitzheizung (#541). Bei gleichbleibenden 144 km/h ist noch Zeit
    // für „Kein Problem.“. Mit Vollgas blieb danach „Dort fahren wir ab“ stehen. Bei 800 m reicht es auch mit Gas.
    for (const [dist, spaeter, gas] of [[420, false], [420, true], [800, false], [800, true], [507, false, false], [507, false, true], [800, false, true]]) {
      clock.timers.length = 0;
      const { game: g, trip, p } = makeStream({ seed: 1 });
      const sp = new Speech();
      g.speech = sp;
      const nx = { fork: {}, name: 'Darmstadt', kind: 'ausfahrt', plan: 'stay', exit: false, dist, road: 'A5' };
      trip.nextExit = () => nx;
      g.later = (s, fn) => setTimeout(fn, 1000 * s);
      g.ui.nomi = (text, t) => ({ text, t });
      p.speed = 40;
      g.exitSaid = nx.fork;
      g.exitSaidPlan = 'exit';
      const sitz = gas !== undefined;
      const ANTWORT = DATA.HEY_OMI[sitz ? 1 : 0].omi;
      const folge = [];
      const pump0 = sp.beginne.bind(sp);
      sp.beginne = (item, ...rest) => (folge.push(item.text), pump0(item, ...rest));
      const antwort = () => g.say(ANTWORT, 'happy', { gleich: true, stale: Infinity });
      const dauer = sp.say(sitz ? DATA.HEY_OMI[1].bitte : 'Hey OMI, mir ist richtig kalt.', 'kassandra', {
        dauer: sitz ? undefined : 1, onEnd: () => (spaeter ? (antwort(), g.exitCall()) : antwort()),
      });
      if (sitz) tick(1000 * (dauer - 3.6));
      const start = p.s;
      p.lawful = false;
      if (!spaeter) g.exitCall();
      for (let i = 0; i < 30 * 16; i++) {
        if (gas) p.longStep(1, 0, false, 0, 1 / 30);
        nx.dist = Math.max(1, gas ? dist - (p.s - start) : nx.dist - p.speed / 30);
        g.t += 1 / 30;
        if (sitz) g.exitCall();
        tick(1000 / 30);
      }
      const [a, b] = [folge.indexOf(ANTWORT), folge.findIndex((t) => t.includes(T.stay.split('{')[0]) || t.includes(T.weiterKurz.split('{')[0]))];
      const zuerstAntwort = dist === 800 || (sitz && !gas);
      ok(a > 0 && b > 0 && g.exitSaidPlan === 'stay' && (a < b) === zuerstAntwort, `Ausfahrt-Ansage: ${dist} m vor der Ausfahrt nach „Hey OMI“${spaeter ? ' (Route kippt danach)' : ''}${gas ? ' (Vollgas)' : ''}: ${folge.join(' | ')}`);
      sp.stopAll();
    }
  } finally {
    Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout });
    Date.now = saved.now;
    performance.now = saved.perf;
    ZWISCHEN.chance = zwChance;
  }
  ok(!falsch.length, `Ausfahrt-Ansage: ${falsch.length}× sagt OMI an einer Gabelung, was die Route nicht tut:\n    ${falsch.slice(0, 8).join('\n    ')}`);
  // (zu wenig Stoff, oder die Ausnahmen nehmen überhand: Dann prüft der Stand nicht mehr, wofür er da ist)
  ok(N.gesagt >= 120 && N.gebote >= 100 && N.gedreht >= 100 && N.korrigiert >= 90 && N.spaet >= 1 && N.ersetzt >= 1, `Ausfahrt-Ansage: Prüfstand prüft zu wenig (${JSON.stringify(N)})`);
  // (Gemessen in sieben Läufen: 5 bis 12 %, im Schnitt 10 % von rund 140 Gabelungen, ein Standardfehler sind 2,5 %.
  // Bis zum 22.12.2026 waren 15 % erlaubt, das hätte der Zufall allein in jeder zehnten Nacht überschritten)
  ok(N.spaet + N.besetzt <= 0.25 * N.gedreht, `Ausfahrt-Ansage: An ${N.spaet + N.besetzt} von ${N.gedreht} gedrehten Gabelungen ging keine Richtigstellung mehr (${JSON.stringify(N)})`);
  if (fails === vorher) console.log(`  Ausfahrt-Ansage: ${saaten} Saaten, ${N.gesagt} angesagte Gabelungen, ${N.gebote} Gebote dazwischen, ${N.gedreht}× drehte die Route, ${N.korrigiert}× sagte OMI den neuen Plan (${N.ersetzt}× endete ihr Satz dafür früher); ${N.spaet}× drehte sie sich so spät, dass nach dem Gong keine Richtigstellung mehr vor ${EXIT_CALL.fix} m beginnen konnte (${N.zurueck}× nahm OMI ihren Satz dort zurück), ${N.besetzt}× sprach beim Drehen eine andere Stimme, bis keine mehr beginnen konnte`);
}

// --- Stichwort [wende]: gilt genau, solange das Navi wenden will ------------------------------------------------------
// (Code-Audit 11 R55-X1, 20.12.2026: Das Stichwort fragte navi.wende, gesetzt beim Gebot – nach der Wende blieb es bis
// zur Ankunft wahr. Im Fall unten wendete die Route über Würzburg, und auf den 72 Reisekilometern zurück nach
// Aschaffenburg durfte der Chat noch „Navi will wenden? Tschüss du Betrüger 😤“ schreiben.) Geprüft wird gegen die
// Ansage des Navis (NavModel.instruction().wende: „… rechts abfahren und wenden“), in jedem Schritt einer Fahrt mit
// Wende bis zur Ankunft – vorher, auf der Rampe und danach.
{
  const { Trip, J } = await import('../src/game/trip.js');
  const { WorldNavi } = await import('../src/game/navi.js');
  const { NavModel } = await import('../src/map/navroute.js');
  const { places } = await import('../src/map/graph.js');
  const trip = new Trip({});
  const nv = new WorldNavi({ trip: () => trip });
  const nav = new NavModel(trip);
  const g = { navi: nv, world: { trip: () => trip } };
  let x = J.L0;
  const move = () => {
    const s = trip.s + 5;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - sec.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const p = trip.profile(s);
    x = Math.min(Math.max(x, p.xmin), p.xmax);
    return trip.update(s, x);
  };
  // auf der Autobahn, die nächste Gabelung weiter als J.lockNode voraus (dort plant ein neues Ziel noch neu)
  const gabel = () => trip.cur.sections.map((c) => c.fork).find((f) => f && !f.taken && f.s > trip.s);
  for (let i = 0; i < 20000 && !(trip.section.kind === 'ab' && trip.s > 6000 && gabel() && gabel().s - trip.s > J.lockNode); i++) move();
  const ziel = places.find((p) => trip.whatIf(p.i).wende && trip.whatIf(p.i).km < 200);
  ok(!!ziel, 'Stichwort [wende]: kein Ziel hinter dem Wagen gefunden');
  if (ziel) {
    nv.zielSetzen(nv.targets[ziel.i]);
    const n = { schritte: 0, wende: 0, danach: 0, falsch: [] };
    let gewendet = false;
    for (let i = 0; i < 60000 && trip.target >= 0; i++) {
      const soll = !!nav.instruction().wende;
      const ist = FACTS.wende(g);
      n.schritte++;
      if (soll) n.wende++;
      if (gewendet && !soll) n.danach++;
      if (ist !== soll && n.falsch.length < 3) n.falsch.push(`${trip.km.toFixed(1)} km auf ${trip.section.kind}: Stichwort ${ist}, Ansage ${soll ? 'wenden' : 'nicht wenden'}`);
      for (const e of move()) if (e.type === 'fork' && e.taken === 'exit') gewendet = true;
    }
    ok(!n.falsch.length, `Stichwort [wende] passt nicht zur Ansage des Navis (Ziel ${ziel.name}): ${n.falsch.join('; ')}`);
    ok(n.wende > 50 && n.danach > 500, `Stichwort [wende]: Prüfung zu dünn (${JSON.stringify({ ...n, falsch: n.falsch.length })})`);
  }
}

console.log(`ansagen-test: ${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

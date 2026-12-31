// Prüfstand: Was der Chat zu einem Ereignis ruft, behauptet nur, was dieses Ereignis hergibt.
// Klasse: Eine Zeile nennt etwas anderes als das, worauf sie antwortet. (22.12.2026: Zum Burger-Rahmen rief der Chat
// „Pommes-Rahmen!“, zur fliegenden Elsa „Schöner Rahmen 😂“, nach haarscharfem Überholen „Vollbremsung!“ und beim ersten
// Wenden „Schon wieder wenden“.)
//   1. Bildrahmen (data.js RAHMEN), die Vorräte: Jeder hat mindestens zwei eigene Zeilen, sie nennen keinen anderen, und
//      der Vorrat für alle nennt keinen beim Namen.
//   2. Bildrahmen im Stream: Zu jedem kommt zwei Sekunden später genau eine Zeile, aus seinem Vorrat oder dem für alle,
//      zu Elsa und dem Kürbis nur eine eigene (sie sind keine Rahmen ums Bild).
//   3. Andere Ereignisse: Was sie nicht hergeben, steht in ihrem Vorrat nicht (ZU_VIEL), oder nur mit Stichwort. Dazu
//      gestellt: das erste und ein späteres Gebot, ein verschenktes Abo und viele, der erste bis vierte Streifenwagen,
//      kleine und große Spenden.
//   node tools/ereignis-test.mjs
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, CREW_LINES, RAHMEN } from '../src/data.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// --- 1. Bildrahmen: die Vorräte -----------------------------------------------------------------------------------
const NENNT = {
  rosen: /rosen/i, cocktail: /cocktail/i, pommes: /pommes|french fries/i, pappkarton: /karton/i, haelfte: /hälfte|halbes bild/i,
  elsa: /\belsa/i, burger: /burger/i, candy: /candy|süßigkeit|bonbon/i, lego: /baustein|bauklötz/i, briefmarken: /briefmarke/i,
  chips: /chips/i, keinerechte: /\brechte\b/i, kuerbis: /kürbis/i,
};
{
  for (const r of RAHMEN) {
    const eigen = CHAT[r.chat];
    ok(NENNT[r.id], `${r.name}: Der Prüfstand kennt diesen Rahmen nicht (NENNT)`);
    ok(Array.isArray(eigen) && eigen.length >= 2, `${r.name}: nur ${eigen?.length ?? 'kein Topf'} eigene Zeilen (${r.chat})`);
    for (const l of eigen ?? []) {
      const fremd = Object.keys(NENNT).filter((id) => id !== r.id && NENNT[id].test(l));
      ok(!fremd.length, `${r.name}: „${l}“ nennt einen anderen Rahmen (${fremd})`);
      ok(!CHAT.rahmen.includes(l), `${r.name}: „${l}“ steht auch im Vorrat für alle`);
    }
  }
  ok(new Set(RAHMEN.map((r) => r.chat)).size === RAHMEN.length, 'zwei Rahmen teilen sich einen Topf');
  // („Nächstes Mal bitte Elsa …“ wünscht sich etwas, statt etwas im Bild zu nennen)
  const beimNamen = CHAT.rahmen.filter((l) => !/^Nächstes Mal/.test(l) && Object.values(NENNT).some((re) => re.test(l)));
  ok(!beimNamen.length, `Zeilen für jeden Rahmen nennen einen bestimmten (${beimNamen.join(' · ')})`);
}

// --- 2. Bildrahmen im Stream --------------------------------------------------------------------------------------
{
  const alle = new Set([...CHAT.rahmen, ...RAHMEN.flatMap((r) => CHAT[r.chat] ?? [])]);
  let gezeigt = 0;
  let eigene = 0;
  const falsch = [];
  const gesehen = new Set();
  for (const seed of [51, 52, 53]) {
    const S = makeStream({ seed, endless: true, live: true, driver: DRIVERS.mittel });
    const g = S.game;
    const rahmen = [];
    const zeige = g.ui.rahmen;
    g.ui.rahmen = (r, name) => {
      rahmen.push({ t: g.t, r, n: 0 });
      gesehen.add(r.id);
      return zeige?.call(g.ui, r, name);
    };
    S.step(3600);
    for (const l of S.log.chat) {
      if (l.bot || !alle.has(l.text)) continue;
      const zu = rahmen.findLast((x) => l.t >= x.t && l.t - x.t < 4);
      const passt = zu && (CHAT[zu.r.chat].includes(l.text) || (!zu.r.nurEigen && CHAT.rahmen.includes(l.text)));
      if (!passt) falsch.push(`Keim ${seed}, ${Math.round(l.t)} s, ${zu ? zu.r.name : 'kein Rahmen'}: „${l.text}“`);
      else {
        zu.n++;
        if (CHAT[zu.r.chat].includes(l.text)) eigene++;
      }
    }
    gezeigt += rahmen.length;
    const stumm = rahmen.filter((x) => x.n !== 1 && x.t < g.t - 4);
    ok(!stumm.length, `Keim ${seed}: ${stumm.length} von ${rahmen.length} Rahmen bekamen nicht genau eine Zeile (${stumm[0]?.r.name}: ${stumm[0]?.n})`);
  }
  ok(!falsch.length, `im Stream: ${falsch.length} Zeilen passen nicht zum Rahmen im Bild (${falsch.slice(0, 3).join(' · ')})`);
  ok(gezeigt >= 60 && gesehen.size === RAHMEN.length, `im Stream: nur ${gezeigt} Rahmen, ${gesehen.size} von ${RAHMEN.length} Arten – prüft der Abschnitt noch?`);
  ok(eigene >= 0.45 * gezeigt, `im Stream: nur ${eigene} von ${gezeigt} Rahmen bekamen eine eigene Zeile`);
  console.log(`Im Stream: ${gezeigt} Rahmen, ${eigene} mit einer Zeile nur zu diesem`);
}

// --- 3. andere Ereignisse -----------------------------------------------------------------------------------------
// was nur ohne jeden Rempler und Kratzer stimmt, und was nur, wenn das Gebot ein anderes Ziel ablöste
// (kein Kratzer … auch am Ziel: Die Runde hat nichts gekostet, der Wagen kann aber von vorher Kratzer haben. Der
// Eigentümer, 24.12.2026: „Das Sprachstudio meldet „kein Kratzer“, aber das Auto hat definitiv Kratzer abbekommen.“)
const HEIL = /wie neu|unfallfrei|\bheute\b|hält wort|wort gehalten|\b(kein(e|en)?|ohne( eine| einen)?) (kratzer|schrammen?|beulen?|rempler)\b/i;
const ABGELOEST = /überboten|schon wieder|getauscht|umgeplant|woandershin|grätscht rein|ziel weg|gewöhnt man sich/i;
// was nur stimmt, wenn jemand mehrere Abos auf einmal verschenkt
const VIELE = /abo-regen|abos (verschenkt|verteilen)|(sub|geschenk)-(abos|geschenke)|geschenke!|sub-?bombe|hypetrain|alles einzeln|subs auf einmal/i;
// was nur zu einer großen Spende passt, und was nur, wenn eben ein anderer genauso viel gab
const GROSS = /großzügig|zu viel geld|zu viel ist|ihr reich|ihr übertreibt|sprachlos|\b1[05]00 €/i;
const NACHGEZOGEN = /gab einfach genauso viel/i;
// Je Topf: was das Ereignis nicht hergibt – oder nur unter einer Bedingung (nur: das Stichwort, das dann davor stehen muss)
const ZU_VIEL = [
  // haarscharf überholt: niemand hat gebremst, Radler gibt es im Verkehr nicht, und eine Kreuzung ist da auch keine
  { topf: 'nearMiss', re: /vollbrems|am radler vorbei|vorfahrt genommen/i },
  // Zuschauerrekord: Es ist keine Zeit und kein Kilometer, und wie viele gerade zuschauen, weiß die Zeile nicht
  { topf: 'record', re: /^rekordzeit|^\d[\d.]* zuschauer!/i },
  // es fängt an zu regnen: Ob dabei die Sonne scheint, weiß die Zeile nicht (nachts auch einmal nicht)
  { topf: 'rainStart', re: /bei sonne|sonnenschein/i },
  // das Navi will wenden: vielleicht zum ersten Mal
  { topf: 'ortWende', re: /^(schon )?wieder wenden/i },
  // ein einziges Abo (die vielen auf einmal haben subGift)
  { topf: 'sub', re: /bei so vielen subs/i },
  // … aber auch verschenkt wird oft nur eins, und vielleicht das erste des Streams (R81-A19)
  { topf: 'subGift', re: VIELE, nur: 'mehrabos' },
  { topf: 'subGift', re: /fünf subs/i, nur: 'abos5' },
  { topf: 'subGift', re: /^schon wieder/i },
  // die Polizei Gifhorn kommt vielleicht zum ersten Mal, und immer auf der Autobahn (R81-A20)
  { topf: 'police', re: /dritte polizei/i, nur: 'polizei3' },
  { topf: 'police', re: /quote der streifenwagen|schon wieder/i, nur: 'polizeiwieder' },
  { topf: 'police', re: /^polizei auf den straßenbahnschienen/i },
  // Bei wenig Tempo kann sie schon vor der dritten Chatzeile vorbei sein.
  { topf: 'police', re: /Gifhorn kommt!|da kommt sie ja schon/i, nur: 'polizeikommt' },
  { topf: 'police', re: /\bfährt\b.*\bvorbei\b/i },
  // vielleicht das erste Popcorn des Streams, und ein großes Gebot kann genau 100 € sein (R81-A20)
  { topf: 'popcorn', re: /^schon wieder/i },
  { topf: 'zehnerGross', re: /^über 100 €/i },
  // jede Spende: Name und Betrag kennt die Zeile nicht
  { topf: 'thanks', re: /^spender namens/i },
  // … und eine kleine ist weder großzügig noch eine Eskalation, und meist gab keiner eben „genauso viel“ (R83-A54)
  { topf: 'thanks', re: GROSS, nur: 'grosszuegig' },
  { topf: 'thanks', re: /eskalation/i, nur: 'party' },
  { topf: 'thanks', re: NACHGEZOGEN, nur: 'nachgezogen' },
  // im Geplauder: Einen Hypetrain gibt es nur, wenn jemand Abos verschenkt (R83-A53)
  ...['ambient', 'meme', 'cheerful', 'restless'].map((topf) => ({ topf, re: /hypetrain/i })),
  // Frontalzusammenstoß: In England und auf Malta ist die richtige Seite die linke
  { topf: 'frontal', re: /^(rechts|links) fahren/i },
  // er klebt am Vordermann: Eine linke Spur gibt es nur auf der Autobahn, und vielleicht ist sie schon frei – oder er
  // klebt auf ihr
  { topf: 'stuck', re: /linke spur/i, nur: 'ab linkszu' },
  { topf: 'stuck', re: /linke spur freischalten/i },
  { topf: 'restless', re: /linke spur freischalten/i, nur: 'ab linkszu' },
  // sie ist frei, und er bleibt rechts: Um die Freigabe bittet da keiner mehr (Code-Audit 11 R67-A5, 23.12.2026)
  { topf: 'leftLaneTease', re: /spendet|schaltet|freischalt/i },
  // im Duell bieten zwei, und jedes Gebot legt mindestens zehn Euro drauf (R67-A6); geboten wird auch auf Inseln
  { topf: 'bidDuel', re: /^bieterduell (um cents|im cent)/i },
  { topf: 'bidDuelEnd', re: /^einer gegen alle/i },
  { topf: 'zehnerChaos', re: /^keine inseln/i },
  // … und das Chaos beginnt mit dem ersten Gebot der Runde (R81-A21)
  { topf: 'zehnerChaos', re: /überboten|schon wieder/i, nur: 'umgestellt' },
  // … und wie viel jemand drauflegt, wechselt: im Chaos meist zehn, gegen einen Großbieter auch zwanzig oder fünfzig Euro
  // (R82-A38)
  { topf: 'zehnerChaos', re: /^zehner drauf|\+ ?\d+ €/i, nur: 'zehner' },
  { topf: 'bontanaKonter', re: /\+ ?\d+ €/, nur: 'zehner' },
  { topf: 'zehnerGross', re: /dreistellig/i, nur: 'dreistellig' },
  // eine volle Minute ohne Kratzer: Davor kann es gekracht haben (R67-A7)
  { topf: 'clean', re: HEIL, nur: 'unfallfrei' },
  // ein Gebot: Das erste einer Runde löst kein Ziel ab (R67-A9)
  { topf: 'ortChanged', re: ABGELOEST, nur: 'umgestellt' },
  // eine Sammelaktion endet mit dem Stream
  { topf: 'sammel', re: /ziel darf auch über mehrere/i },
  // am Brunnen vorbeigerollt ist Mini Adam, nicht der Chat
  { topf: 'brunnenVorbei', re: /chat hat sich/i },
  // der Stream endet auch am Vormittag
  { topf: 'streamEnde', re: /\bpennen\b|gute nacht|\bschlafen\b/i, nur: 'spaet' },
  // ohne Ziel kommt er nirgends an
  { topf: 'schneller', re: /wollen ankommen|sind wir da/i, nur: 'ziel' },
  // nach dem hundertsten Zucken zählt der Chat weiter
  { topf: 'wiperCount', re: /\bbei 100\b/i },
  // eine Runde ohne Rechnung: Davor kann es heute gekracht haben (R67-A7), und er steht vielleicht zum ersten Mal
  { topf: 'heil', re: new RegExp(`${HEIL.source}|felgen sind heil`, 'i'), nur: 'unfallfrei' },
  { topf: 'troedel.steht', re: /schon wieder/i },
];
for (const { topf, re, nur } of ZU_VIEL) {
  const l = topf.split('.').reduce((o, k) => o[k], CHAT).filter((x) => re.test(x.replace(/^\[[^\]]*\] /, '')) && !(nur && new RegExp(`^\\[[^\\]]*\\b${nur}\\b`).test(x)));
  ok(!l.length, `${topf}: „${l[0]}“ behauptet mehr, als das Ereignis hergibt${nur ? ` (Stichwort [${nur}] fehlt)` : ''}`);
}
{
  // … und die Stichworte wirken auch dort: „Wir kleben am Vordermann“ kam bis zum 22.12.2026 ohne ihre Prüfung
  const S = makeStream({ seed: 5, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  S.step(60);
  const kind = g.roadKind;
  try {
    g.roadKind = () => 'land';
    const t = Array.from({ length: 60 }, () => g.chatLine(CHAT.stuck));
    ok(t.every((x) => x && !/linke spur|^\[/i.test(x)), `auf der Landstraße ruft der Chat „${t.find((x) => /linke spur|^\[/i.test(x))}“`);
    // … und auf der Autobahn nach der linken Spur nur, solange sie zu ist und er nicht auf ihr fährt
    g.roadKind = () => 'ab';
    g.offAutobahn = false;
    g.player.setLimits({ lanes: null, extraLane: null, left: -7.8, right: 10 });
    for (const [x, offen, soll] of [[5.625, false, true], [-1.875, false, true], [-5.625, false, false], [-5.625, true, false], [1.875, true, false]]) {
      g.player.x = x;
      g.left.open = offen;
      const ruft = Array.from({ length: 60 }, () => g.chatLine(CHAT.stuck)).some((l) => /linke spur/i.test(l));
      ok(ruft === soll, `„Jetzt bräuchten wir die linke Spur“ ${ruft ? 'kommt' : 'fehlt'} bei x = ${x}, linke Spur ${offen ? 'frei' : 'zu'}`);
    }
  } finally {
    g.roadKind = kind;
  }
}
{
  // … und „Lack wie neu“ nur, solange der Wagen ganz heil ist: nicht mit Beule, nicht mit Kratzer, nicht mit Pflaster
  const lobt = (g) => Array.from({ length: 200 }, () => g.chatLine(CHAT.clean)).filter((l) => HEIL.test(l)).length;
  const neu = () => makeStream({ seed: 5, endless: true, driver: DRIVERS.mittel }).game;
  const a = neu();
  const b = neu();
  const heil = lobt(a);
  a.player.damage.hit('front');
  const beule = lobt(a);
  const punkte = a.player.repair(1);
  const pflaster = lobt(a);
  b.player.damage.scrape('left');
  const kratzer = lobt(b);
  ok(heil > 20 && punkte === 1 && !beule && !pflaster && !kratzer, `Lob auf den heilen Wagen (von 200 Zeilen): heil ${heil}, mit Beule ${beule}, mit Pflaster ${pflaster}, mit Kratzer ${kratzer}`);
}
{
  // … und die Mods finden die Stimmung nur gut, wenn der Chat es ist: in den Stufen, in denen er auch selbst jubelt (über
  // „entspannt“). Sie schreiben alle paar Minuten, in jeder Laune (Code-Audit 11 R69-A8, 23.12.2026: „Gute Stimmung hier
  // heute 😊“ kam auch, während das Sprachstudio meldete „Der Chat schmollt.“)
  const g = makeStream({ seed: 5, endless: true, driver: DRIVERS.mittel }).game;
  const n = [0, 1, 2, 3, 4].map((stufe) => {
    g.eco.level = stufe;
    const l = Array.from({ length: 200 }, () => g.chatLine(CREW_LINES.mod));
    ok(l.every((x) => x && !x.startsWith('[')), `Stufe ${stufe}: Die Mods schreiben „${l.find((x) => !x || x.startsWith('['))}“`);
    return l.filter((x) => /gute (stimmung|laune)|gut drauf/i.test(x)).length;
  });
  ok(!n[0] && !n[1] && !n[2] && n[3] > 5 && n[4] > 5, `„Gute Stimmung hier heute“ von den Mods, von 200 Zeilen je Stufe der Laune: ${n.join(', ')}`);
}
{
  // … und „Überboten!“ nur, wenn das Gebot ein anderes Ziel ablöst: abwechselnd das erste Gebot einer Runde (das Navi hat
  // kein Ziel) und eins, das ein Ziel ablöst, und was der Chat in den Sekunden danach schreibt. (Gestellt: In einer Stunde
  // Stream kamen nach den ersten Geboten null bis vier Zeilen, die Verschiebungen 2 und 3 waren rot, 23.12.2026)
  const topf = new Set(CHAT.ortChanged.map((l) => l.replace(/^\[[^\]]*\] /, '')));
  const S = makeStream({ seed: 21, endless: true, driver: DRIVERS.zuegig, live: true, charge: true });
  S.step(60);
  const lagen = [true, false].map((erstes) => ({ erstes, zeilen: 0, wechsel: [] }));
  for (let i = 0; i < 60; i++) {
    const lage = lagen[i % 2];
    const { game: G, log } = S;
    if (lage.erstes) G.navi.target = null;
    G.bidPlan = { ...G.bidPlan, kind: 'step', increment: 10, first: false };
    G.changeNavi();
    G.T.bid = Infinity; // (bis der Chat fertig ist, bietet niemand sonst)
    const ab = log.chat.length;
    S.step(3.2);
    for (const l of log.chat.slice(ab)) {
      if (l.bot || !topf.has(l.text)) continue;
      lage.zeilen++;
      if (ABGELOEST.test(l.text)) lage.wechsel.push(l.text);
    }
  }
  const [erste, spaeter] = lagen;
  ok(!erste.wechsel.length, `das erste Gebot einer Runde löst kein Ziel ab, aber: ${erste.wechsel.map((l) => `„${l}“`).join(' · ')}`);
  ok(erste.zeilen >= 20 && spaeter.zeilen >= 20 && spaeter.wechsel.length >= 3, `je 30 Gebote: ${erste.zeilen} Zeilen nach ersten, ${spaeter.zeilen} nach späteren, ${spaeter.wechsel.length} davon vom Wechsel – prüft der Abschnitt noch?`);
  // … und beide Lagen am Stichwort selbst
  const g = makeStream({ seed: 5, endless: true, driver: DRIVERS.mittel }).game;
  for (const da of [false, true]) {
    g.navi.umgestellt = da;
    const l = Array.from({ length: 200 }, () => g.chatLine(CHAT.ortChanged)).filter((x) => ABGELOEST.test(x));
    ok(da ? l.length > 20 : !l.length, `${da ? 'Das Gebot löst ein Ziel ab' : 'Das erste Gebot einer Runde'}: ${l.length} von 200 Zeilen reden vom Wechsel`);
  }
}

{
  // … und verschenkte Abos und die Polizei gestellt: eins, drei, fünf und zwanzig Abos, und der erste bis vierte
  // Streifenwagen (R81-A19 und A20)
  const ohne = (l) => l.replace(/^\[[^\]]*\] /, '');
  const S = makeStream({ seed: 22, endless: true, driver: DRIVERS.zuegig, live: true, charge: true });
  S.step(60);
  const { game: G, log } = S;
  // (nur die gestellten Geschenke und Streifenwagen: Im Verkehr des Simulators gibt es keine Polizei, und sie käme sonst
  // auch von selbst)
  const echt = G.onStream.bind(G);
  G.onStream = (e) => (e.type === 'sub' ? undefined : echt(e));
  const ruf = () => {
    G.traffic.police = () => ({ s: 0 });
    const kam = G.callPolice('PROBE');
    G.traffic.police = () => null;
    return kam;
  };
  const rufe = (topf, tu) => {
    const alle = new Set(CHAT[topf].map(ohne));
    const ab = log.chat.length;
    tu();
    S.step(2.8);
    return log.chat.slice(ab).filter((l) => !l.bot && alle.has(l.text)).map((l) => l.text);
  };
  const abos = new Map([1, 3, 5, 20].map((n) => [n, []]));
  const wagen = new Map([1, 2, 3, 4].map((n) => [n, []]));
  for (let i = 0; i < 40; i++) {
    for (const [n, l] of abos) l.push(...rufe('subGift', () => echt({ type: 'sub', kind: 'gift', count: n, amount: 5 * n })));
    G.polizeiN = 0;
    for (const [n, l] of wagen) l.push(...rufe('police', () => ok(ruf() && G.polizeiN === n, `Streifenwagen ${n}: Der Zähler steht auf ${G.polizeiN}`)));
  }
  const mit = (l, re) => l.filter((x) => re.test(x)).length;
  for (const [n, l] of abos) {
    ok(l.length >= 40, `${n} verschenkte Abos, 40-mal: nur ${l.length} Zeilen – prüft der Abschnitt noch?`);
    ok(n > 1 ? mit(l, VIELE) >= 5 : !mit(l, VIELE), `${n} verschenkte Abos: ${mit(l, VIELE)} von ${l.length} Zeilen reden von mehreren (${l.find((x) => VIELE.test(x))})`);
    ok(n === 5 || !mit(l, /fünf subs/i), `${n} verschenkte Abos: „${l.find((x) => /fünf subs/i.test(x))}“`);
  }
  for (const [n, l] of wagen) {
    ok(l.length >= 80, `Streifenwagen ${n}, 40-mal: nur ${l.length} Zeilen – prüft der Abschnitt noch?`);
    ok(n === 3 || !mit(l, /dritte polizei/i), `Streifenwagen ${n}: „${l.find((x) => /dritte polizei/i.test(x))}“`);
    ok(n > 1 || !mit(l, /quote der/i), `Streifenwagen ${n}: „${l.find((x) => /quote der/i.test(x))}“`);
  }
  console.log(`Gestellt: je 40-mal 1, 3, 5 und 20 verschenkte Abos (${[...abos.values()].map((l) => mit(l, VIELE)).join(', ')} Zeilen von mehreren), dazu der erste bis vierte Streifenwagen`);
  // … und jedes Stichwort für sich: Kommt es dran, wenn es gilt?
  for (const [topf, re, feld, gilt] of [['subGift', /fünf subs/i, 'geschenkt', [5]], ['police', /dritte polizei/i, 'polizeiN', [3]], ['police', /quote der/i, 'polizeiN', [2, 3, 4, 5]]]) {
    for (let n = 1; n <= 5; n++) {
      G[feld] = n;
      const da = Array.from({ length: 200 }, () => G.chatLine(CHAT[topf])).some((x) => re.test(x));
      ok(da === gilt.includes(n), `${topf}, ${feld} ${n}: ${re} ${da ? 'kommt' : 'fehlt'}`);
    }
  }
  const ankuendigungen = CHAT.police.filter((x) => /Gifhorn kommt!|da kommt sie ja schon/i.test(x));
  ok(ankuendigungen.length === 2, 'Prüft der Abschnitt noch beide Ankündigungen der Polizei?');
  for (const ab of [-20, 0, 0.1, null]) {
    G.policeCar = ab === null ? null : { len: 5, s: G.player.s + (G.player.len + 5) / 2 + ab };
    for (const zeile of ankuendigungen) ok(G.fits(zeile) === (ab !== null && ab <= 0), `Polizei bei Abstand ${ab}: ${zeile}`);
  }
  // … auch die Zahlen zum Gebot: wie viel der Letzte drauflegte und wie hoch es steht (R82-A38)
  const nv = G.navi;
  for (const [topf, re, vor, mehr, gilt] of [
    ['bontanaKonter', /\+10 €/, 330, 10, true], ['bontanaKonter', /\+10 €/, 330, 50, false],
    ['zehnerChaos', /\+10 €/, 20, 10, true], ['zehnerChaos', /\+10 €/, 20, 30, false],
    ['zehnerGross', /dreistellig/i, 60, 150, true], ['zehnerGross', /dreistellig/i, 1500, 150, false],
  ]) {
    nv.bid = vor;
    nv.overbid(G.player.s, 'Prüfstand', mehr, nv.targets[0]);
    const da = Array.from({ length: 200 }, () => G.chatLine(CHAT[topf])).some((x) => re.test(x));
    ok(da === gilt, `${topf}, von ${vor} auf ${nv.bid} €: ${re} ${da ? 'kommt' : 'fehlt'}`);
  }
  // … und der Hinweis zum Bieter-Chaos: Jedes siebte Gebot darin springt um 20 oder 30 €. „Jeder legt einen Zehner drauf!“ stand
  // da, und acht Sekunden später bot jemand 30 € mehr (R82-A45, 31.12.2026, beim Mitlesen)
  const chaos = readFileSync(new URL('../src/game/parts/ziel.js', import.meta.url), 'utf8').match(/toast\('([^']*Bieter-Chaos[^']*)'/)?.[1] ?? '';
  ok(chaos && !/zehner|10 €|zehn euro/i.test(chaos), `Der Hinweis zum Bieter-Chaos verspricht lauter Zehner: „${chaos}“`);
}

{
  // … und Spenden gestellt. (R83-A54, 31.12.2026, beim Mitlesen: Zu 1,50 € schrieb einer „Spendeneskalation! Extra ein Raum
  // dafür vorbereitet“, während das Sprachstudio meldete „Der Chat brummelt“. Von 1.526 Spenden in vier Streams waren 729
  // unter 20 €, und nach jeder vierten dankt der Chat, egal wie viel es war)
  const { game: G } = makeStream({ seed: 23, endless: true, driver: DRIVERS.mittel, live: true });
  const dankt = (re) => Array.from({ length: 400 }, () => G.chatLine(CHAT.thanks)).filter((l) => re.test(l)).length;
  for (const { was, gaben, pause = 5, gross, nach } of [
    { was: '1,50 €', gaben: [['Ada', 1.5]], gross: false, nach: false },
    { was: '19,99 €', gaben: [['Ada', 19.99]], gross: false, nach: false },
    { was: '20 €', gaben: [['Ada', 20]], gross: true, nach: false },
    { was: '5 € und von einem anderen auch', gaben: [['Ada', 5], ['Ben', 5]], gross: false, nach: true },
    { was: '5 € und von einem anderen 7', gaben: [['Ada', 5], ['Ben', 7]], gross: false, nach: false },
    { was: 'zweimal 5 € vom selben', gaben: [['Ada', 5], ['Ada', 5]], gross: false, nach: false },
    { was: '5 € und drei Minuten später noch einmal', gaben: [['Ada', 5], ['Ben', 5]], pause: 180, gross: false, nach: false },
    { was: '50 € und dann 2', gaben: [['Ada', 50], ['Ben', 2]], gross: false, nach: false },
  ]) {
    for (const [wer, betrag] of gaben) {
      G.t += pause;
      G.donate(wer, betrag, '');
    }
    const [g, n] = [dankt(GROSS), dankt(NACHGEZOGEN)];
    ok(gross ? g > 5 : !g, `Spende ${was}: ${g} von 400 Zeilen danken für eine große`);
    ok(nach ? n > 0 : !n, `Spende ${was}: ${n} von 400 Zeilen sagen „gab einfach genauso viel“`);
  }
  for (const stufe of [0, 1, 2, 3, 4]) {
    G.eco.level = stufe;
    const n = dankt(/eskalation/i);
    ok(stufe === 4 ? n > 0 : !n, `Laune ${stufe}: ${n} von 400 Zeilen danken mit „Spendeneskalation!“`);
  }
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Chat zu Ereignissen: in Ordnung');

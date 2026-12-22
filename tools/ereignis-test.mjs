// Prüfstand: Was der Chat zu einem Ereignis ruft, behauptet nur, was dieses Ereignis hergibt.
// Klasse: Eine Zeile nennt etwas anderes als das, worauf sie antwortet. (22.12.2026: Zum Burger-Rahmen rief der Chat
// „Pommes-Rahmen!“, zur fliegenden Elsa „Schöner Rahmen 😂“, nach haarscharfem Überholen „Vollbremsung!“ und beim ersten
// Wenden „Schon wieder wenden“.)
//   1. Bildrahmen (data.js RAHMEN), die Vorräte: Jeder hat mindestens zwei eigene Zeilen, sie nennen keinen anderen, und
//      der Vorrat für alle nennt keinen beim Namen.
//   2. Bildrahmen im Stream: Zu jedem kommt zwei Sekunden später genau eine Zeile, aus seinem Vorrat oder dem für alle,
//      zu Elsa und dem Kürbis nur eine eigene (sie sind keine Rahmen ums Bild).
//   3. Andere Ereignisse: Was sie nicht hergeben, steht in ihrem Vorrat nicht (ZU_VIEL), oder nur mit Stichwort.
//   node tools/ereignis-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, RAHMEN } from '../src/data.js';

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
  // jede Spende: Name und Betrag kennt die Zeile nicht
  { topf: 'thanks', re: /^spender namens/i },
  // Frontalzusammenstoß: In England und auf Malta ist die richtige Seite die linke
  { topf: 'frontal', re: /^(rechts|links) fahren/i },
  // er klebt am Vordermann: Eine linke Spur gibt es nur auf der Autobahn, und vielleicht ist sie schon frei – oder er
  // klebt auf ihr
  { topf: 'stuck', re: /linke spur/i, nur: 'ab linkszu' },
  { topf: 'stuck', re: /linke spur freischalten/i },
];
for (const { topf, re, nur } of ZU_VIEL) {
  const l = CHAT[topf].filter((x) => re.test(x.replace(/^\[[^\]]*\] /, '')) && !(nur && new RegExp(`^\\[[^\\]]*\\b${nur}\\b`).test(x)));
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

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Chat zu Ereignissen: in Ordnung');

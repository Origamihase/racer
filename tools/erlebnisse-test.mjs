// Die Erlebnisse an der Parklücke (data-erlebnisse.js; der Eigentümer, 28.12.2026: „Wenn aber eine Stadt eine besondere Erinnerung
// bietet, soll dieses Erlebnis eingebaut werden.“). Geprüft wird jedes auf dieselbe Weise:
//
//   1. Texte: Jeder Satz und jede Zeile im Chat hat eine Stelle in einem Video, lässt sich vorlesen und passt in den Untertitel. Wer
//      spricht, hat eine Stimme und einen Namen. „…“ steht nur um etwas, das wirklich gefallen ist, keine Zeile kommt zweimal.
//   2. Ablauf: Jeder Besuch mit jeder Entscheidung und jeder Art von Stimme. Jeder Satz fällt einmal und der Reihe nach, der Chat
//      schreibt nach dem Satz, auf den er sich bezieht, bezahlt wird, was dort steht, und nichts erinnert an einen Mitleidskauf.
//      Ohne Geld geht es nicht los, und endet der Stream mittendrin, ist auch die Musik aus.
//   3. Bild: Wer spricht, ist zu sehen, im Fenster wie auf dem Handy, und nichts steht davor. Was jemand in der Hand hält oder
//      worum es geht, auch, und beim Aussuchen verdeckt die Tafel am Rand ihn nicht. Nachts fällt das Licht der Szene auf das
//      Gesicht, das zur Kamera schaut, und was er in der Hand hält, liegt auch darin.
// Ed Debbie’s in Chicago prüft eddebevics-test genauer, hier zählen davon nur die Texte.
// node tools/erlebnisse-test.mjs [Schlüssel]   (ohne: alle)
import { pruefeAugen } from './lib/augenhoehe.mjs';
import { LAGEN, abschnitt, city, druck, mitUhr, neben, spiel, vorlesbar } from './lib/parkluecke.mjs';

const THREE = await import('three');
const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf } = await import('../src/world/xxl/plan.js');
const { ERLEBNISSE, ERLEBNIS_ORTE, KULISSE, OHNE_MITLEIDSKAUF } = await import('../src/data-erlebnisse.js');
const { LADEN_ORTE } = await import('../src/data-platzladen.js');
const { TAKT, enden, hoechstens, nachDemBesuch, naechsteGaeste } = await import('../src/game/erlebnis.js');
const { KAUF, KAUF_TEXT } = await import('../src/game/marktkauf.js');
const { FINES, VOICES } = await import('../src/data.js');
const { ORTE_CHAT } = await import('../src/data-orte-chat.js').then((d) => ({ ORTE_CHAT: JSON.stringify(d) }));
const { Speech } = await import('../src/speech.js');
const { waehle } = await import('../src/game/kaufwahl.js');
const { mulberry32 } = await import('../src/util.js');
const { gradAmOrt } = await import('../src/world/temperatur.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { tafelFrei } = await import('../src/ui/sicht.js');
const { m } = await import('../src/scenes/context.js');
const { mkBegin, mkPlace, mkStop } = await import('../src/scenes/marktkauf.js');
const { SZENEN, erlebnisLicht } = await import('../src/scenes/erlebnis.js');
const { GESTURES, MOODS, Mimic } = await import('../src/models/adamMimic.js');
const { ERLEBNIS_BAU } = await import('../src/world/xxl/erlebnisse.js');
const { KASSE } = await import('../src/world/kit/kasse.js');
const { KINDERLENKRAD } = await import('../src/world/kit/lafamila.js');
const { BAD } = await import('../src/world/kit/baellebad.js');
const { ANZEIGE, BALLEN, RING } = await import('../src/world/kit/bullenring.js');
const { zeilenbreite } = await import('../src/world/kit/leuchtschrift.js');
const { LOKALE } = await import('../src/world/kit/platzladen-plan.js');
const { MARKT_ORTE, marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { KORB, WIESE, brenner, himmelsBallon } = await import('../src/world/kit/ballon.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { RINDE, weichheit } = await import('../src/curve.js');
const { KISTE } = await import('../src/world/xxl/ballon.js');
const { ZETTEL } = await import('../src/data-erlebnis-kekse.js');
const { THEKE: KEKSTHEKE, TONNE, WAND } = await import('../src/world/kit/kekse.js');
const { KARTON } = await import('../src/world/xxl/kekse.js');
const { SCHILD, schildMass } = await import('../src/world/xxl/keksgaeste.js');
const { BAUM, CAFE, KISSEN, REGALE, STUEHLE, THEKE, TISCH } = await import('../src/world/kit/katzencafe.js');

// Welche Mienen die Szenen bei Mini Adam bestellen, die es nicht gibt (adamMimic.js MOODS), mit dem Satz dazu. setMood tut dann nichts
// (Code-Audit 11 R84-A224, 2.1.2027: „sad“ gab es nicht. In 15 Schritten von sechs Erlebnissen lächelte er weiter, auch zu „Schade,
// das ist dann leider eine Niete.“)
const ohneMiene = new Map();
const { setMood } = Mimic.prototype;
Mimic.prototype.setMood = function bestellt(name, ...rest) {
  const R = m.game?.markt?.run;
  if (!Object.hasOwn(MOODS, name)) ohneMiene.set(`${name} (${R?.laden}, ${R?.schritt?.tut})`, R?.schritt?.t ?? '');
  return setMood.call(this, name, ...rest);
};

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    if (fehler <= 60) console.log('FEHLER: ' + msg);
  }
};
const nur = process.argv[2];
// (sonst prüfte ein Schreibfehler nichts und meldete „0 Fehler“ – gefunden von Codex, 28.12.2026)
if (nur && !Object.hasOwn(ERLEBNISSE, nur)) {
  console.log(`FEHLER: Ein Erlebnis „${nur}“ gibt es nicht. Es gibt: ${Object.keys(ERLEBNISSE).join(', ')}`);
  process.exit(1);
}
const ALLE = Object.entries(ERLEBNISSE).filter(([key]) => !nur || key === nur);

// --- 1. Texte --------------------------------------------------------------------------------------------------------
// Ein Video (oder das Wiki) mit der Stelle darin; aus diesen beiden darf nichts ins Spiel
const belegt = (q) => /^([\w-]{11}\?t=\d{1,5}|wiki:\S+)( |$)/.test(q ?? '') || q?.startsWith('https://');
const TABU = /fssRLdvwYOA|qbkuRuKslQg/;
ok(Object.keys(ERLEBNIS_ORTE).every((k) => places.some((p) => p.key === k) && ERLEBNISSE[ERLEBNIS_ORTE[k]] && !LADEN_ORTE[k]) && Object.keys(ERLEBNISSE).every((e) => Object.values(ERLEBNIS_ORTE).includes(e)), `Orte: ${JSON.stringify(ERLEBNIS_ORTE)}`);
ok([...Object.keys(KULISSE), ...OHNE_MITLEIDSKAUF].every((k) => ERLEBNIS_ORTE[k]), 'Kulisse oder Verzicht in einem Ort ohne Erlebnis');
// ({gast} ist der Name eines Fans: Der Satz muss auch mit dem längsten noch in den Untertitel passen)
const mitGast = (E, t) => t?.replace('{gast}', [...(E.gaeste?.namen ?? [''])].sort((a, b) => b.length - a.length)[0]);
for (const [key, E] of ALLE) {
  const shots = SZENEN[key].shots;
  const zeilen = [];
  const teile = [...Object.entries(E.akte), ...Object.entries(E.wahlen).flatMap(([n, w]) => enden(w).map((d, i) => [`${n} ${i + 1}`, { schritte: d.danach, chat: d.chat }]))];
  // (was in „…“ steht, ist zitiert: aus der Szene oder aus dem Video, das dabei steht. Aus der Szene darf es gekürzt sein)
  for (const [name, { schritte, chat }] of teile) {
    const wo = `${key}, ${name}`;
    for (const s of schritte) {
      ok(shots[s.bild], `${wo}: Die Einstellung ${s.bild} gibt es nicht`);
      ok(s.t ? VOICES[s.w] && (s.w === 'adam' || E.leute[s.w]) && vorlesbar(mitGast(E, s.t)) && belegt(s.q) && !TABU.test(s.q) : s.dauer > 0, `${wo}: „${s.t}“ (${s.t?.length} Zeichen, ${s.w}, ${s.q}) lässt sich nicht vorlesen oder hat keinen Beleg`);
      ok(s.zu === undefined || (s.zu === 'chat' && s.w === 'adam'), `${wo}: „${s.t}“ sagt ${s.w} zu ${s.zu}`);
      ok(!s.zahlt || (s.zahlt.euro && s.zahlt.t.length <= 62), `${wo}: ${JSON.stringify(s.zahlt)}`);
    }
    ok(schritte.filter((s) => s.chat).length === 1 && chat.length >= 1 && chat.length <= TAKT.chat.length, `${wo}: ${chat.length} Zeilen im Chat, sie beginnen bei ${schritte.filter((s) => s.chat).length} Schritten`);
    for (const c of chat) {
      zeilen.push(c.t);
      ok(c.t.length <= 92 && belegt(c.q) && !TABU.test(c.q), `${wo}: Der Chat schreibt „${c.t}“ (${c.t.length} Zeichen, ${c.q})`);
      ok(!ORTE_CHAT.includes(JSON.stringify(c.t).slice(1, -1)), `${wo}: „${c.t}“ steht schon beim Ortsgedächtnis`);
    }
  }
  const doppelt = zeilen.filter((t, i) => zeilen.indexOf(t) !== i);
  ok(key === 'edDebevics' || !doppelt.length, `${key}: zweimal im Chat: ${doppelt}`);
  const namen = Object.keys(E.akte);
  ok(E.besuche.length >= 2 && namen.every((n) => E.besuche.some((b) => b.includes(n)) || E.gaeste?.akte.includes(n)), `${key}: Besuche ${JSON.stringify(E.besuche)}`);
  ok(E.besuche.every((b, i) => b.filter((n) => typeof n === 'string' && !E.besuche[(i + 1) % E.besuche.length].includes(n)).length >= 2), `${key}: Zwei Besuche hintereinander sind sich zu ähnlich`);
  if (E.gaeste) {
    const { namen: fans, je, akte } = E.gaeste;
    ok(new Set(fans).size === fans.length && new Set(akte).size === akte.length && akte.length > 2 * je && fans.length > 2 * je, `${key}: ${fans.length} Gäste, ${akte.length} Akte für sie`);
    ok(E.besuche.every((b) => Array.from({ length: je }, (_, i) => i).every((i) => b.filter((x) => x.gast === i).length === 1)), `${key}: Nicht bei jedem Besuch kommen ${je} Gäste`);
    ok(akte.every((a) => E.akte[a].schritte.filter((s) => s.t?.includes('{gast}')).length === 1 && E.akte[a].schritte.every((s) => !s.t || s.w === 'adam')), `${key}: Einem Gast fehlt sein Name, oder jemand anderes als Mini Adam spricht mit ihm`);
    ok(namen.every((n) => akte.includes(n) || !JSON.stringify(E.akte[n]).includes('{gast}')) && !JSON.stringify(E.wahlen).includes('{gast}'), `${key}: {gast} steht in einem Akt ohne Gast`);
  }
  ok(hoechstens(E) === 0 || (FINES.includes(E.posten) && E.arm?.length <= 62), `${key}: bis ${hoechstens(E)} €, Abrechnung ${E.posten}`);
  for (const [n, w] of Object.entries(E.wahlen)) {
    ok(w.dinge.length >= 2 && w.dinge.length <= 3 && w.ohne && w.kopf && w.wo && w.frage.length <= 32 && (key === 'edDebevics' || (w.nichts && w.dinge.every((d) => d.was.length <= 28))), `${key}: Die Tafel ${n}: ${w.frage}, ${w.dinge.map((d) => d.was)}`);
  }
  for (const t of E.studio) ok(t.length <= 95 && /Parklücke/.test(t) && !/Mitleid/.test(t), `${key}, Sprachstudio: „${t}“ (${t.length} Zeichen)`);
}

// Die Gäste wechseln sich ab (der Eigentümer, 29.12.2026: „Die Leute sollen sich abwechseln.“). Aneinandergehängt ist jede Runde genau einmal die
// ganze Liste, auch wenn sie mitten in einem Besuch endet (39 Namen, zwei je Besuch). Das zählt hier die Folge selbst, ohne die Regel aus dem Spiel:
// Eine erste Fassung zählte den letzten Gast einer Runde schon für die nächste, und der Prüfstand rechnete genauso (Codex am PR #660).
const niemand = () => ({ runde: [], zuletzt: [] });
for (const [key, E] of ALLE.filter(([, e]) => e.gaeste)) {
  const { namen, je } = E.gaeste;
  const anzahlen = [namen, namen.slice(1), [...namen, 'Neu 1'], [...namen, 'Neu 1', 'Neu 2']];
  for (const liste of anzahlen) for (let saat = 1; saat <= 25; saat++) {
    const wo = `${key}, ${liste.length} Gäste, Saat ${saat}`;
    const random = mulberry32(saat);
    let dran = niemand();
    const folge = [];
    for (let n = 0; n * je < 6 * liste.length; n++) {
      const kommt = naechsteGaeste(liste, dran, je, random);
      const letzte = folge.slice(-je);
      ok(kommt.length === je && new Set(kommt).size === je && kommt.every((x) => liste.includes(x) && !letzte.includes(x)), `${wo}, Besuch ${n + 1}: ${kommt} nach ${letzte}`);
      folge.push(...kommt);
      dran = nachDemBesuch(liste, dran, kommt);
    }
    for (let i = 0; i + liste.length <= folge.length; i += liste.length) ok(new Set(folge.slice(i, i + liste.length)).size === liste.length, `${wo}: Runde ${i / liste.length + 1} hat nicht genau einen Keks für jeden`);
  }
  // Wer mitten in einer Runde neu auf die Liste kommt, ist noch in ihr dran. Wer von der Liste verschwindet, hält sie nicht auf.
  for (let saat = 1; saat <= 25; saat++) {
    const random = mulberry32(saat);
    let dran = niemand();
    const besuche = (liste, n) => Array.from({ length: n }, () => {
      const kommt = naechsteGaeste(liste, dran, je, random);
      dran = nachDemBesuch(liste, dran, kommt);
      return kommt;
    }).flat();
    const vorher = besuche(namen, 5);
    const mit = [...namen, 'Neu im Discord'];
    const rest = besuche(mit, Math.ceil((mit.length - vorher.length) / je)).slice(0, mit.length - vorher.length);
    ok(new Set([...vorher, ...rest]).size === mit.length, `${key}, Saat ${saat}: Mit einem neuen Namen auf der Liste kommt nicht jeder genau einmal dran`);
    const wenige = namen.slice(0, 7);
    ok(besuche(wenige, 14).every((x) => wenige.includes(x)), `${key}, Saat ${saat}: Mit einer kürzeren Liste kommt jemand, der nicht mehr darauf steht`);
    dran = { runde: [...namen], zuletzt: namen.slice(-je) };
    ok(besuche(namen, 1).every((x) => namen.includes(x)), `${key}, Saat ${saat}: Waren alle schon da, kommt niemand mehr`);
  }
  const erste = new Set(Array.from({ length: 40 }, (_, i) => naechsteGaeste(namen, niemand(), je, mulberry32(i * 77 + 5))[0]));
  ok(erste.size > 12, `${key}: Die Ersten sind fast immer dieselben (${[...erste]})`);
}

// Glühwein gibt es nur, solange der Weihnachtsmarkt steht (Code-Audit 11 R80-A4, 30.12.2026)
for (const [key, E] of ALLE) {
  const immer = [...Object.values(E.akte).flatMap((a) => a.schritte), ...Object.values(E.wahlen).flatMap((w) => [...w.dinge, w.ohne].flatMap((d) => d.danach))];
  const falsch = immer.filter((s) => /glühwein|weihnachtsmarkt/i.test(s.t ?? '')).map((s) => s.t);
  ok(!falsch.length, `${key}: Das ganze Jahr über heißt es dort „${falsch}“`);
}

// --- 2. Ablauf -------------------------------------------------------------------------------------------------------
const NEUE = ALLE.filter(([key]) => key !== 'edDebevics');
const ortVon = (key) => places.find((p) => ERLEBNIS_ORTE[p.key] === key);
/** Was in einem Besuch der Reihe nach geschieht: nimmt – je Entscheidung die Nummer, null: keine, gaeste – die Namen der Gäste, markt – es ist Weihnachtsmarktzeit. */
function drehbuch(E, n, nimmt, gaeste, markt) {
  const teile = [];
  for (const x of E.besuche[n % E.besuche.length]) {
    if (typeof x === 'string') teile.push(E.akte[x]);
    else if (x.gast !== undefined) {
      const { schritte, chat } = E.akte[E.gaeste.akte[(n * E.gaeste.je + x.gast) % E.gaeste.akte.length]];
      teile.push({ schritte: schritte.map((s) => (s.t ? { ...s, t: s.t.replace('{gast}', () => gaeste[x.gast]) } : s)), chat });
    }
    else {
      const w = E.wahlen[x.wahl];
      const d = nimmt === null ? (markt && w.ohneMarkt) || w.ohne : w.dinge[nimmt];
      teile.push({ schritte: d.danach, chat: d.chat });
    }
  }
  return teile;
}
const dauern = new Map();
/** Tage, an denen ein Weihnachtsmarkt steht (markt), und solche ohne. Wer in den Einstellungen eine Jahreszeit wählt (wahl), hat keinen. */
const MARKTTAGE = [
  { name: '10. Juli', t: new Date(2026, 6, 10, 18).getTime(), markt: false },
  { name: '31. Oktober', t: new Date(2026, 9, 31, 18).getTime(), markt: false },
  { name: '1. November', t: new Date(2026, 10, 1, 18).getTime(), markt: true },
  { name: '6. Januar', t: new Date(2027, 0, 6, 18).getTime(), markt: true },
  { name: '7. Januar', t: new Date(2027, 0, 7, 18).getTime(), markt: false },
  { name: '10. Dezember im Sommer', t: new Date(2026, 11, 10, 18).getTime(), wahl: 'sommer', markt: false },
];
function besuch(key, E, [lage, tempo, stumm, vorher], n, nimmt, start, tag = null) {
  const wo = `${key}, Besuch ${n + 1}, ${lage}, Entscheidung ${nimmt === null ? 'keine' : nimmt + 1}${tag ? `, ${tag.name}` : ''}`;
  const sec = abschnitt(ortVon(key), start);
  const plan = townPlan(city, sec);
  mitUhr(({ lauf, stimme }) => {
    if (tempo) stimme(tempo, stumm);
    const speech = new Speech();
    const S = spiel([sec], () => plan, { speech, money: 100 });
    const { g, log, trip } = S;
    const toene = [];
    g.audio = new Proxy(g.audio, { get: (t, k) => (k in t ? t[k] : (...a) => toene.push([k, ...a])) });
    g.save.erlebnisse = { [key]: n };
    if (tag) Object.assign(g, { streamT: tag.t, jahreszeit: tag.wahl ?? 'datum' });
    const b = buchtOf(sec);
    trip.s = (b.s0 + b.s1) / 2 + 3;
    g.player.x = 9;
    S.step(0.05, (q) => lauf(q.t));
    ok(log.toast.some((x) => x.text.includes(E.name)) && !log.toast.some((x) => /Mitleid/.test(x.text)), `${wo}: Am Rand steht ${log.toast.map((x) => x.text)}`);
    if (vorher) speech.say(vorher, 'kassandra', {});
    ok(druck(S) === 'einparken' && g.markt.run?.besuch === E, `${wo}: Die Aktionstaste beginnt kein Erlebnis`);
    const beginn = {};
    let tafel = 0;
    S.step(260, (q) => {
      lauf(q.t);
      const R = q.markt.run;
      if (!R) {
        beginn.weg ??= q.t;
        return;
      }
      beginn[R.phase] ??= R.phaseT;
      ok(!!q.markt.tafel() === (R.phase === 'wahl'), `${wo}: Die Tafel am Rand steht in ${R.phase} ${q.markt.tafel() ? 'da' : 'nicht da'}`);
      if (R.phase === 'wahl' && !R.gibt) {
        tafel++;
        if (nimmt !== null && q.t - R.phaseT > 2) waehle(R.wahl, { ding: nimmt });
      }
    });
    speech.stopAll();
    ok(beginn.weg && !g.markt.besuch.drin && tafel > 0 === E.besuche[n % E.besuche.length].some((x) => x.wahl), `${wo}: Der Besuch endet nicht, Tafel ${tafel}`);
    const D = drehbuch(E, n, nimmt, g.save.gaesteDran?.zuletzt, tag?.markt);
    const soll = D.flatMap((a) => a.schritte).filter((s) => s.t);
    ok(log.adam.map((x) => x.text).join('|') === soll.map((s) => s.t).join('|') && log.adam.every((x, i) => x.name === (soll[i].w === 'adam' ? 'Mini Adam' : E.leute[soll[i].w])), `${wo}: ${log.adam.map((x) => `${x.name}: ${x.text}`).join(' | ')}`);
    ok(log.adam.every((x, i) => !i || x.t >= log.adam[i - 1].t + log.adam[i - 1].dur - KAUF.pause - 0.06), `${wo}: Zwei Sätze überlappen sich`);
    const chat = D.flatMap((a) => a.chat.map((c) => c.t));
    ok(chat.every((t) => log.chat.filter((x) => x.text === t).length === 1) && log.chat.length === chat.length, `${wo}: Es fehlt ${chat.filter((t) => !log.chat.some((x) => x.text === t))}, zu viel ist ${log.chat.filter((x) => !chat.includes(x.text)).map((x) => x.text)}`);
    ok(!log.studio.some((x) => x.text === KAUF_TEXT.menue), `${wo}: Das Studio erklärt das Menü des Mitleidskaufs`);
    for (const akt of D) {
      const anlass = akt.schritte.find((s) => s.chat);
      if (!anlass?.t) continue;
      const ab = log.adam.find((x) => x.text === anlass.t)?.t;
      akt.chat.forEach(({ t }, k) => {
        const zeit = log.chat.find((x) => x.text === t)?.t;
        ok(zeit >= ab + TAKT.chat[k] - 1e-6 && zeit <= ab + TAKT.chat[k] + 0.051, `${wo}: Reaktion auf „${anlass.t}“ um ${zeit?.toFixed(2)}, erwartet ${(ab + TAKT.chat[k]).toFixed(2)} s`);
      });
    }
    // die Kasse: genau das, was am Rand steht, in einer Zeile der Abrechnung
    const kauf = D.flatMap((a) => a.schritte).filter((s) => s.zahlt).map((s) => s.zahlt);
    const summe = kauf.reduce((x, z) => x + z.euro, 0);
    ok(Math.abs(100 - g.money - summe) < 1e-9 && (g.breakdown[E.posten] ?? 0) === (summe ? -summe : 0) && !g.breakdown.Mitleidskäufe && !g.gags.mitleid.n && g.save.erlebnisse[key] === n + 1, `${wo}: ${100 - g.money} € statt ${summe}, Abrechnung ${JSON.stringify(g.breakdown)}, ${g.save.erlebnisse[key]} Besuche`);
    ok(log.toast.filter((x) => x.key === 'mitleid').map((x) => x.text).join('|') === kauf.map((z) => z.t).join('|'), `${wo}: Am Rand steht ${log.toast.filter((x) => x.key === 'mitleid').map((x) => x.text)}`);
    // Musik und Geräusche: Was er einschaltet, ist danach aus
    // (das Klingeln der Kasse zählt parkluecke.mjs schon bei den Zahlungen)
    const tonSoll = D.flatMap((a) => a.schritte).filter((s) => s.ton && s.ton[0] !== 'kasse').map((s) => s.ton.join());
    ok(toene.map((x) => x.join()).filter((x) => tonSoll.includes(x)).length >= tonSoll.length && toene.at(-1)?.[0] === 'stopMusik', `${wo}: Töne ${toene.join(' | ')}`);
    ok(log.welt.filter((x) => x[0] === 'hold').length === 1 && log.welt.filter((x) => x === 'release').length === 1 && g.player.gear === 'D', `${wo}: Der Wagen steht danach noch`);
    ok(!log.toast.some((x) => x.key === 'marktkauf' && x.t > beginn.weg), `${wo}: Nach dem Besuch lädt der Rand noch einmal ein`);
    dauern.set(`${key} ${lage}`, Math.max(dauern.get(`${key} ${lage}`) ?? 0, beginn.ein - beginn.aus));
  });
}
for (const [key, E] of NEUE) {
  for (const [i, lage] of LAGEN.entries()) {
    // (mit Gästen, bis jeder ihrer Akte einmal dran war)
    for (let n = 0; n < Math.max(E.besuche.length, Math.ceil((E.gaeste?.akte.length ?? 0) / (E.gaeste?.je ?? 1))); n++) {
      const viele = Math.max(...Object.values(E.wahlen).map((w) => w.dinge.length));
      for (let k = 0; k <= viele; k++) if (!i || (k + n + i) % 3 === 0) besuch(key, E, lage, n, k === viele ? null : k, !!(n % 2));
    }
  }
  // (Code-Audit 11 R80-A4, 30.12.2026: In Speyer empfahl der Glückskeks auch im Juli die Schlange zum Glühweinstand)
  E.besuche.forEach((b, n) => {
    if (b.some((x) => E.wahlen[x.wahl]?.ohneMarkt)) for (const tag of MARKTTAGE) besuch(key, E, LAGEN[0], n, null, false, tag);
  });
  const sec = abschnitt(ortVon(key), false);
  const plan = townPlan(city, sec);
  const b = buchtOf(sec);
  const mitte = (b.s0 + b.s1) / 2;
  if (hoechstens(E)) {
    const S = neben(sec, plan, mitte, 9, { money: hoechstens(E) - 1 });
    S.step(0.3);
    ok(!S.g.markt.bereit && S.log.toast.some((x) => x.text === E.arm) && druck(S) !== 'einparken' && !S.g.markt.run, `${key}, mit ${hoechstens(E) - 1} €: ${S.log.toast.map((x) => x.text)}`);
  }
  // Der Stream endet mittendrin: Musik aus, der Wagen steht wieder auf der Straße
  const S = neben(sec, plan, mitte, 9, {});
  const toene = [];
  S.g.audio = new Proxy(S.g.audio, { get: (t, k) => (k in t ? t[k] : () => toene.push(k)) });
  S.step(0.1);
  druck(S);
  const laut = new Set(Object.values(E.akte).flatMap((a) => a.schritte).filter((s) => s.ton && s.ton[0] !== 'stopMusik').map((s) => s.ton[0]));
  for (let k = 0; k < 4000 && !laut.has(toene.at(-1)); k++) S.step(0.05);
  ok(S.g.markt.besuch.drin, `${key}: Kein Ton in diesem Besuch: ${toene}`);
  S.g.markt.cutShort();
  ok(toene.at(-1) === 'stopMusik' && S.g.player.x === 9, `${key}, Abbruch: ${toene}, x ${S.g.player.x}`);
}
for (const [wer, s] of dauern) ok(s > 35 && s < (/geschätzte/.test(wer) ? 95 : 130), `${wer}: ${s.toFixed(0)} s`);

// --- 3. Bild ---------------------------------------------------------------------------------------------------------
/**
 * Was die Prüfung von einer Szene wissen muss: festes(plan) – was im Weg stehen kann, als [Baustein, Matrix], koepfe(ort) – je Stimme
 * der Kopf (Gruppe und Punkt darin), dinge(suche) – je tut, was dabei zu sehen sein muss, haelt(suche) – je tut, was er dabei in der rechten Hand hält, dazu(ort, adam, tut, was) – was nur hier gilt (immer: dasselbe
 * in jedem Zwanzigstel einer Sekunde), blicke – je tut die Zeitpunkte, zu denen hingesehen wird (sonst nach 0,4 und 1,5 s),
 * wahl – die bei der Auswahl.
 */
const BILD = {
  kinderauto: {
    festes: (plan) => {
      const it = plan.items.find((q) => q.name === 'laFamila');
      return [['laFamila', new THREE.Matrix4().makeRotationY(it.ry).setPosition(it.x, 0, it.z)]];
    },
    koepfe: (ort) => ({ kundin: [ort.kundin.fig, 1.42], partypeople: [ort.leute[0].fig, 1.5], partypeople2: [ort.leute[1].fig, 1.55] }),
    dinge: (suche) => ({ karte: suche('LIVE-Kreditkarte'), guthaben: suche('Guthabenkarte'), muenzen: suche('Ein Euro'), euro: suche('Ein Euro'), wahl: suche('Ein Euro'), pfand: suche('Ein Euro'), wartet: suche('Ein Euro') }),
    dazu: amKinderlenkrad,
  },
  wassermassage: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzMassage', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ mitarbeiterin: [ort.sie.fig, 1.45] }),
    dinge: (suche) => ({ karte: suche('LIVE-Kreditkarte'), empoert: suche('Zerknülltes Papier') }),
    dazu: folieDicht,
    immer: strahlenEnden,
    bleibt: ['mitarbeiterin'],
  },
  kasse2: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzKasse', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ kunde: [ort.er.fig, 1.48] }),
    dinge: (suche) => ({ pomelo: suche('Pomelo'), gurke: suche('Gurke'), dose: suche('Makrelenfilet'), treue: suche('Treuepunkte'), wein: suche('Wein'), schuettet: suche('Münzberg'), pause: suche('PAUSE'), sagt: suche('Mikrofon'), rechnet: suche('Getränkekasten') }),
    dazu: warenOrdnung,
    bleibt: ['kunde'],
  },
  baellebad: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzBaellebad', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ baellemeister: [ort.meister.fig, 1.5], kunde: [ort.gast.fig, 1.5] }),
    dinge: () => ({}),
    dazu: baelleOrdnung,
    bleibt: ['baellemeister', 'kunde'],
  },
  katzencafe: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzKatzencafe', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ katzenwirt: [ort.wirt.fig, 1.55] }),
    dinge: (suche) => ({
      besetzt: suche('Katze rot'), bittet: suche('Katze rot'), raeumt: suche('Katze rot'), schnuppert: suche('Katze rot'), erklaert: suche('Katze rot'), gebueckt: suche('Katze rot'), strahlt: suche('Katze rot'), klaut: suche('Katze rot'),
      kommtRunter: suche('Katze schwarz'), frisst: suche('Katze grau'), aua: suche('Katze grau'), gurkeLiegt: suche('gurke'), gurkeSchlaeft: suche('Katze grau'), yogaKatze: suche('Katze grau'), spiegelt: suche('Katze grau'), wagenKatze: suche('Katze tiger'),
      serviert: suche('tasse'), heimlich: suche('tasse'), pause: suche('dose'), wagenRollt: suche('Kinderwagen'),
    }),
    haelt: (suche) => ({ lockt: suche('happen'), naechste: suche('happen'), kommtRunter: suche('happen'), frisst: suche('happen'), klaut: suche('happen') }),
    dazu: katzenOrdnung,
    // (eine Katze darf ihm vor dem Bauch sitzen, aber nicht vor den Augen)
    davor: (ort) => Object.values(ort.katzen).map((k) => k.root),
    // (nach gut drei Sekunden hebt er bei der ersten Wahl den Kopf am höchsten: auch von Codex)
    wahl: [0.4, 1.38, 1.5, 3.25],
    // (gleich am Anfang hat er das Leckerli schon in der Hand, und mitten in „Dankeschön.“ springt die graue Katze: beides von Codex gefunden, 30.12.2026)
    blicke: { gebueckt: [0.1, 0.4, 1.5], lockt: [0.1, 0.4, 1.5], naechste: [0.1, 0.4, 1.5], setztSich: [0.4, 1.35, 1.5] },
    bleibt: ['katzenwirt'],
  },
  bulle: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzBullenring', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ cowboy: [ort.cowboy.fig, 1.6] }),
    dinge: (suche) => ({
      begruesst: suche('Hut amerika'), hut: suche('Hut amerika'), dankt: suche('Hut amerika'), wirftHut: suche('Hut amerika'),
      mustert: suche('Kopf'), klopft: suche('Kopf'), klammert: suche('Kopf'), huepft: suche('Rumpf'), haengt: suche('Rumpf'), breit: suche('Kopf'), erschrickt: suche('Kopf'),
      stapel: suche('stapel'), unterschreibt: suche('stift'), suchtHut: suche('Hut neutral'), zuschaut: suche('Cowboy'),
    }),
    dazu: bullenOrdnung,
    // (der Kopf mit den Hörnern darf ihm vor dem Bauch sein, aber nicht vor den Augen)
    davor: (ort) => [ort.bulle.root],
    bleibt: ['cowboy'],
  },
  ballon: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzBallon', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ pilot: [ort.pilot.fig, 1.55] }),
    dinge: (suche) => ({
      haelt: suche('handy'), telefon: suche('handy'), spricht: suche('handy'), zeigtDose: suche('Ballon am Himmel: dose'), beruhigt: suche('Ballon am Himmel: dose'), staunt: suche('Ballon am Himmel: schrauber'),
      bittet: suche('falsch'), nimmt: suche('falsch'), falsch: suche('falsch'), feuerDa: suche('feuerzeug'), feuer: suche('feuerzeug'), eimerDa: suche('eimer'), guss: suche('eimer'), erde: suche('erde'), erdeDrauf: suche('erde'), ueberreicht: suche('urkunde'), ehre: suche('urkunde'),
    }),
    haelt: (suche) => ({ haelt: suche('handy'), telefon: suche('handy'), spricht: suche('handy') }),
    dazu: ballonOrdnung,
    immer: ballonFaehrt,
    // (Rand, Riemen und Gestell des Korbs dürfen vor seinem Bauch sein, aber nicht vor den Augen)
    davor: (ort) => [ort.fahrt],
    bleibt: ['pilot'],
  },
  glueckskekse: {
    festes: (plan) => {
      const { x, z, ry } = plan.markt.huetten[0];
      return [['platzKekse', new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)]];
    },
    koepfe: (ort) => ({ keksfan: [ort.leute.keksfan.fig, 1.46], keksherr: [ort.leute.keksherr.fig, 1.39], keksfrau: [ort.leute.keksfrau.fig, 1.42], gast1: [ort.leute.gast1.fig, 1.44], gast2: [ort.leute.gast2.fig, 1.44] }),
    dinge: (suche) => {
      const zettel = () => Object.keys(ZETTEL).map((n) => suche(`Zettel: ${n}`)()).find((o) => o.visible);
      return {
        zeigtKeks: suche('keks'), zeigtZettel: suche('brett'), sucht: suche('brett'), wahl: suche('brett'), fragtBild: suche('handy'), foto: suche('handy'), prueftAkku: suche('handy'), liest: zettel, haeltWeg: zettel, liestVor: zettel, liestSelbst: zettel,
        nimmtLetzten: suche('keks'), gibtHund: suche('knochen'), traegtKarton: suche('karton'), platt: suche('karton'), liebtTonne: suche('karton'),
      };
    },
    dazu: keksOrdnung,
    immer: pappeUnterDenFuessen,
    bleibt: ['keksfan', 'keksherr', 'keksfrau', 'gast1', 'gast2'],
  },
};
/**
 * Im Kinderauto liegt jede Hand auf ihrer Seite am Kranz des Lenkrads (außer eine zeigt den Euro oder er jubelt gerade), und kein Arm verschwindet im
 * Bauch. Bis zum 29.12.2026 kreuzten sich die Arme: Man sah zwei Stummel an den Schultern und beide Hände vor dem Bauch.
 */
function amKinderlenkrad(ort, adam, tut, was, jubelt) {
  if (!['sitzt', 'faehrt', 'stockt', 'aus', 'euro', 'wahl'].includes(tut)) return;
  const { x, y, kipp, r } = KINDERLENKRAD;
  const mitte = new THREE.Vector3(x, y, 0);
  const achse = new THREE.Vector3(-Math.sin(kipp), Math.cos(kipp), 0);
  for (const [name, seite] of [['armL', -1], ['armR', 1]]) {
    const knochen = adam.getObjectByName(name).skeleton.bones;
    const [ellbogen, hand] = knochen.slice(1).map((o) => adam.worldToLocal(o.getWorldPosition(new THREE.Vector3())));
    ok(ellbogen.x * seite > 0.13, `${was}: Der Ellbogen von ${name} steckt im Bauch (${(ellbogen.x * seite * 100).toFixed(0)} cm neben der Mitte)`);
    if ((seite < 0 && (tut === 'euro' || tut === 'wahl')) || (seite > 0 && jubelt)) continue;
    const p = ort.auto.worldToLocal(knochen[2].getWorldPosition(new THREE.Vector3())).sub(mitte);
    const hoch = p.dot(achse);
    const vomKranz = Math.hypot(hoch, Math.sqrt(Math.max(0, p.lengthSq() - hoch * hoch)) - r);
    ok(hand.x * seite > 0.05 && vomKranz < 0.05, `${was}: Die Hand von ${name} ist ${(vomKranz * 100).toFixed(1)} cm neben dem Kranz des Lenkrads, ${(hand.x * seite * 100).toFixed(0)} cm auf ihrer Seite`);
  }
}
/**
 * Unter der Folie bleibt er trocken: Nichts von ihm schaut hindurch, auch wenn der Strahl sie eindrückt oder die Füße strampeln, und kein
 * Bogen fährt aus der Maschine heraus oder steht mit den Füßen in der Folie. Das Wasser bleibt oben: Jeder Strahl endet auf der Folie
 * (nicht darunter und nicht darüber, auch jeder der doppelten bei voller Stärke), und die Tropfen spritzen von ihr weg.
 */
function folieDicht(ort, adam, tut, was) {
  const folie = ort.group.getObjectByName('Folie');
  if (!['sanft', 'stark', 'ruecken', 'fuesse', 'kitzelt', 'maeher'].includes(tut)) return;
  // (oben und unten je ein Netz: das obere zählt)
  const beide = folie.geometry.attributes.position.array;
  const array = beide.subarray(0, beide.length / 2);
  const spalten = array.filter((v, i) => i % 3 === 0 && v === array[0]).length;
  const reihen = array.length / 3 / spalten;
  const [x0, x1, z0, z1] = [array[0], array.at(-3), array[2], array.at(-1)];
  let hoch = -9;
  const p = new THREE.Vector3();
  adam.traverse((o) => {
    if (!o.isMesh || !/torso|leg/i.test(o.name)) return;
    const orte = o.geometry.attributes.position;
    for (let i = 0; i < orte.count; i += 3) {
      folie.worldToLocal(o.localToWorld(p.fromBufferAttribute(orte, i)));
      if (p.x < x0 + 0.02 || p.x > x1 || p.z < z0 || p.z > z1) continue;
      const [a, b] = [Math.round(((p.x - x0) / (x1 - x0)) * (reihen - 1)), Math.round(((p.z - z0) / (z1 - z0)) * (spalten - 1))];
      hoch = Math.max(hoch, p.y - array[(a * spalten + b) * 3 + 1]);
    }
  });
  ok(hoch > -9 && hoch < 0.004, `${was}: Mini Adam schaut ${(hoch * 100).toFixed(1)} cm durch die Folie`);
  const boegen = ort.group.children.flatMap((g) => g.children).filter((o) => o.name === 'Düsen' && o.visible);
  ok(boegen.length === (tut === 'maeher' ? 2 : 1) && boegen.every((o) => o.position.x > x0 && o.position.x < x1), `${was}: Bögen bei ${boegen.map((o) => o.position.x.toFixed(2))}`);
  // (die Füße der Bögen stehen neben ihm: Unter der Folie schaute sonst eine Ecke hervor)
  let tief = 9;
  for (const bogen of boegen) {
    bogen.getObjectByName('Bogen').traverse((o) => {
      for (let i = 0; i < (o.geometry?.attributes.position.count ?? 0); i++) {
        folie.worldToLocal(o.localToWorld(p.fromBufferAttribute(o.geometry.attributes.position, i)));
        const [a, b] = [Math.round(((p.x - x0) / (x1 - x0)) * (reihen - 1)), Math.round(((p.z - z0) / (z1 - z0)) * (spalten - 1))];
        if (p.y < 0.1 && a >= 0 && a < reihen && b >= 0 && b < spalten) tief = Math.min(tief, p.y - array[(a * spalten + b) * 3 + 1]);
      }
    });
  }
  ok(tief > 0 && tief < 9, `${was}: Ein Bogen steht ${(-tief * 100).toFixed(1)} cm unter der Folie`);
  // (zwischen den Ecken des Netzes liegt die Folie gerade: Es zählt die höchste oder die tiefste Ecke im Umkreis von weit Maschen)
  const ueber = (o, wie, weit = 0) => {
    folie.worldToLocal(o.localToWorld(p));
    const [a, b] = [((p.x - x0) / (x1 - x0)) * (reihen - 1), ((p.z - z0) / (z1 - z0)) * (spalten - 1)];
    if (a < 0 || a > reihen - 1 || b < 0 || b > spalten - 1) return null;
    const h = [];
    for (let i = Math.max(0, Math.floor(a) - weit); i <= Math.min(reihen - 1, Math.ceil(a) + weit); i++) {
      for (let k = Math.max(0, Math.floor(b) - weit); k <= Math.min(spalten - 1, Math.ceil(b) + weit); k++) h.push(array[(i * spalten + k) * 3 + 1]);
    }
    return p.y - wie(...h);
  };
  const tropfen = { alle: 0, tief: 0 };
  for (const bogen of boegen) {
    for (const w of bogen.children.filter((o) => /^Wasser/.test(o.name) && o.visible)) {
      for (const o of w.children) {
        if (o.name === 'Spritzer') {
          o.traverse((q) => {
            const { position, aFlow, uv } = q.geometry?.attributes ?? {};
            for (let i = 0; i < (position?.count ?? 0); i += 6) {
              for (let k = 0; k <= 1; k += 0.125) {
                const s = k * uv.getX(i);
                p.set(aFlow.getX(i) * s, 0.012 + aFlow.getY(i) * s - 4.905 * s * s, aFlow.getZ(i) * s);
                const u = ueber(q, Math.min, 1);
                tropfen.alle++;
                if (u !== null && u < -0.02) tropfen.tief++;
              }
            }
          });
        }
      }
    }
  }
  strahlenEnden(ort, was);
  // (fliegt einer gegen den Buckel daneben, ist er dahinter nicht zu sehen: Das darf nur selten sein)
  ok(tropfen.alle > 0 && tropfen.tief < tropfen.alle * 0.12, `${was}: ${tropfen.tief} von ${tropfen.alle} Tropfen fliegen unter die Folie`);
}
/**
 * Jeder einzelne Strahl endet auf der Folie, höchstens 1 mm darunter und 3 mm darüber, gemessen am Dreieck, das man dort sieht. (28.12.2026:
 * Bei voller Stärke waren es zwei je Düse, gemessen wurde dazwischen, und die äußersten Düsen steckten selbst in der Folie.)
 */
function strahlenEnden(ort, was) {
  const folie = ort.group.getObjectByName('Folie');
  const { array } = folie.geometry.attributes.position;
  const ecken = folie.geometry.index.array;
  const wasser = ort.group.children.flatMap((g) => g.children).filter((o) => o.name === 'Düsen' && o.visible).flatMap((o) => o.children.filter((w) => /^Wasser/.test(w.name) && w.visible));
  if (!wasser.length) return;
  const p = new THREE.Vector3();
  let [drunter, drueber] = [9, -9];
  for (const w of wasser) {
    const strahlen = w.children.filter((o) => o.name === 'Strahl');
    ok(strahlen.length === (w.name === 'Wasser stark' ? 14 : 4), `${was}: ${strahlen.length} Strahlen am Bogen`);
    for (const s of strahlen) {
      folie.worldToLocal(s.localToWorld(p.set(0, 0, 0)));
      let hoch = -9;
      for (let i = 0; i < ecken.length; i += 3) {
        const a = ecken[i] * 3;
        if (Math.abs(array[a] - p.x) > 0.2 || Math.abs(array[a + 2] - p.z) > 0.2) continue;
        const [b, c] = [ecken[i + 1] * 3, ecken[i + 2] * 3];
        const [ax, az, bx, bz, cx, cz] = [array[a], array[a + 2], array[b], array[b + 2], array[c], array[c + 2]];
        const n = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (!n) continue;
        const u = ((bz - cz) * (p.x - cx) + (cx - bx) * (p.z - cz)) / n;
        const v = ((cz - az) * (p.x - cx) + (ax - cx) * (p.z - cz)) / n;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) hoch = Math.max(hoch, u * array[a + 1] + v * array[b + 1] + (1 - u - v) * array[c + 1]);
      }
      drunter = Math.min(drunter, p.y - hoch);
      drueber = Math.max(drueber, p.y - hoch);
    }
  }
  ok(drunter > -0.001 && drueber < 0.003, `${was}: Strahlen enden ${(-drunter * 100).toFixed(1)} cm unter bis ${(drueber * 100).toFixed(1)} cm über der Folie`);
}
/**
 * An der Kasse liegt alles, wie es liegen kann: Keine Ware steckt im Tresen, in der Kasse oder in einer anderen, sobald sie zur Ruhe
 * gekommen ist. Der Kassenbon wächst beim Storno bis auf den Boden und führt nie durch den Tresen.
 */
function warenOrdnung(ort, adam, tut, was) {
  const p = new THREE.Vector3();
  const ruht = [];
  ort.group.traverse((o) => {
    if (!['Milch', 'Brot', 'Nudeln', 'Pomelo', 'Gurke', 'Makrelenfilet', 'Wein', 'Wasserflasche', 'Getränkekasten', 'Warentrenner'].includes(o.name) || !o.visible) return;
    o.updateMatrixWorld(true);
    // (im Rahmen des Markts: die Ecken des Dings von oben gesehen)
    const kasten = new THREE.Box3();
    o.traverse((q) => {
      if (q.geometry) kasten.union(new THREE.Box3().setFromBufferAttribute(q.geometry.attributes.position));
    });
    const ecken = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, c]) => {
      ort.group.worldToLocal(o.localToWorld(p.set(a ? kasten.max.x : kasten.min.x, 0, c ? kasten.max.z : kasten.min.z)));
      return [p.x, p.z];
    });
    const unten = o.position.y;
    const wer = { name: o.name, ecken, unten, oben: unten + kasten.max.y };
    const drauf = ecken.some(([x, z]) => x > KASSE.x0 && x < KASSE.x1 && z > KASSE.z - KASSE.t / 2 && z < KASSE.z + KASSE.t / 2);
    ok(!drauf || unten > KASSE.oben - 0.012 || tut === 'weg', `${was}: ${o.name} steckt ${((KASSE.oben - unten) * 100).toFixed(1)} cm im Tresen`);
    // (in der Hand kippt manches)
    if (Math.abs(o.rotation.x) < 0.01 && !(tut === 'weg' && o.name === 'Wein')) ruht.push(wer);
  });
  // die Kasse mit Bildschirm und Drucker steht fest
  ruht.push({ name: 'Kasse', ecken: [[-0.86, -0.14], [-0.6, -0.14], [-0.6, 0.06], [-0.86, 0.06]], unten: KASSE.oben, oben: 9 }, { name: 'Drucker', ecken: [[-1.0, -0.13], [-0.86, -0.13], [-0.86, 0.04], [-1.0, 0.04]], unten: KASSE.oben, oben: KASSE.oben + 0.12 });
  if (['legt', 'scannt', 'rast', 'makrele', 'einsortiert'].includes(tut) || / nach (0|1\.[0-3])/.test(was)) return;
  for (const [i, a] of ruht.entries()) {
    for (const b of ruht.slice(0, i)) {
      const hoch = Math.min(a.oben, b.oben) - Math.max(a.unten, b.unten);
      const tief = Math.min(hoch, ueberlappt(a.ecken, b.ecken));
      ok(tief < 0.025, `${was}: ${a.name} steckt ${(tief * 100).toFixed(1)} cm in ${b.name}`);
    }
  }
  const bon = ort.group.getObjectByName('Kassenbon').geometry.attributes.position.array;
  let innen = 0;
  let unten = 9;
  for (let i = 0; i < bon.length; i += 3) {
    unten = Math.min(unten, bon[i + 1]);
    if (bon[i + 1] < KASSE.oben - 0.002 && bon[i + 1] > KASSE.boden && bon[i + 2] < KASSE.z + KASSE.t / 2) innen++;
  }
  ok(!innen && unten > KASSE.boden, `${was}: Der Kassenbon führt durch den Tresen (${innen} Ecken) oder den Boden (${unten.toFixed(2)} m)`);
}
const genaeht = new WeakSet();
/**
 * Die Katzen in München sind Stoffkatzen (Eigentümer, 28.12.2026: „Sie sollten wirklich süße Stoffkatzen werden.“): jedes Stück aus dem Plüsch
 * der Menschen mit Flor und Nähten, ein großer Kopf auf einem kleinen Körper, in jeder Haltung mit den Pfoten am Boden, und sitzend heben
 * sie eine Pfote.
 */
function stoffkatzen(ort) {
  if (genaeht.has(ort)) return;
  genaeht.add(ort);
  const v = new THREE.Vector3();
  for (const [name, k] of Object.entries(ort.katzen)) {
    const vorher = k.wie;
    /** Von wo bis wo (Höhe über ihrem Boden) alles reicht, was zu sehen ist; nur: der Kopf, sonst alles, ohne: ohne ihn. */
    const hoehe = (nur) => {
      let [lo, hi] = [Infinity, -Infinity];
      k.root.updateWorldMatrix(true, true);
      const heim = k.root.matrixWorld.clone().invert();
      const geh = (o, amKopf) => {
        if (!o.visible) return;
        const kopf = amKopf || o === k.kopf;
        const p = o.isMesh && (nur === undefined || nur === kopf) ? o.geometry.attributes.position : null;
        for (let i = 0; p && i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(heim);
          [lo, hi] = [Math.min(lo, v.y), Math.max(hi, v.y)];
        }
        for (const c of o.children) geh(c, kopf);
      };
      geh(k.root, false);
      return [lo, hi];
    };
    k.root.traverse((o) => {
      if (o.isMesh) ok(o.material === ort.core.pluesch && o.geometry.attributes.cwStoff && o.geometry.attributes.cwNaht, `Katzencafé: An der Katze ${name} ist etwas nicht aus Plüsch`);
    });
    for (const wie of ['sitzt', 'liegt', 'steht']) {
      k.haltung(wie);
      k.stelle();
      const [lo] = hoehe();
      ok(Math.abs(lo) < 0.012, `Katzencafé: Die Katze ${name} ${wie} ${(lo * 100).toFixed(1)} cm über dem Boden`);
    }
    k.haltung('sitzt');
    k.stelle();
    const [ganz, kopf, ohne] = [hoehe(), hoehe(true), hoehe(false)];
    ok(kopf[1] - kopf[0] > 0.5 * ganz[1], `Katzencafé: Der Kopf der Katze ${name} ist nur ${(((kopf[1] - kopf[0]) / ganz[1]) * 100).toFixed(0)} % so hoch wie sie`);
    k.stelle({ pfote: 1 });
    ok(hoehe(false)[1] > ohne[1] + 0.02, `Katzencafé: Die Katze ${name} hebt ihre Pfote nicht`);
    k.haltung(vorher);
    k.stelle();
  }
}
/**
 * Im Katzencafé steht jede Katze auf etwas (außer sie springt, wird getragen oder liegt im Kinderwagen), keine steckt in einer anderen
 * oder in Mini Adam, und auf seiner Schulter liegt sie an ihm.
 */
function katzenOrdnung(ort, adam, tut, was) {
  stoffkatzen(ort);
  const da = Object.entries(ort.katzen).filter(([, k]) => k.root.visible).map(([name, k]) => ({ name, wie: k.wie, p: k.root.position }));
  const flaechen = [CAFE.boden, TISCH.y, THEKE.y, KISSEN.y, BAUM.y, STUEHLE[0].y, ...REGALE.map((r) => r.y)];
  const getragen = ['uebergabe', 'gebueckt', 'beruhigt', 'fragtNach', 'richtetAuf', 'strahlt'].includes(tut) ? 'rot' : /^wagen/.test(tut) ? 'tiger' : null;
  const [ax, ay, az] = adam.position.toArray();
  for (const [i, { name, wie, p }] of da.entries()) {
    if (name === getragen || wie === 'steht') continue;
    const luft = Math.min(...flaechen.map((y) => Math.abs(p.y - y)));
    ok(luft < 0.02, `${was}: Die Katze ${name} schwebt ${(luft * 100).toFixed(0)} cm`);
    ok(Math.hypot(p.x - ax, p.z - az) > 0.27 || p.y > ay + 1 || p.y + 0.4 < ay, `${was}: Die Katze ${name} steckt in Mini Adam`);
    for (const { name: n, p: q } of da.slice(i + 1)) ok(n === getragen || p.distanceTo(q) > 0.27, `${was}: Die Katzen ${name} und ${n} stecken ineinander`);
  }
  if (['gebueckt', 'beruhigt', 'fragtNach', 'strahlt'].includes(tut)) {
    const hals = adam.localToWorld(new THREE.Vector3(0, 0.5, 0));
    ort.group.worldToLocal(hals);
    const weit = hals.distanceTo(ort.katzen.rot.root.position);
    ok(weit > 0.12 && weit < 0.32, `${was}: Die Katze liegt ${(weit * 100).toFixed(0)} cm neben seinem Hals`);
    // (ihr Kopf ist groß: Er liegt neben seinem, nicht darin)
    const [seiner, ihrer] = [adam.getObjectByName('head').localToWorld(new THREE.Vector3(0, 0.12, 0)), ort.katzen.rot.kopf.localToWorld(new THREE.Vector3(0, 0.06, 0.02))];
    ok(seiner.distanceTo(ihrer) > 0.27, `${was}: Der Kopf der Katze steckt in seinem (${(seiner.distanceTo(ihrer) * 100).toFixed(0)} cm)`);
  }
}
/**
 * Beim Bullenreiten hat jeder Hut genau einen Platz: Auf jedem Kopf sitzt höchstens einer, der fliegende landet auf dem Bullen und bleibt dort bis zum
 * nächsten Besuch. Wer oben sitzt, sitzt auf der Decke und nicht im Bullen, und wer gefallen ist, liegt auf der Matte im Ring.
 */
function bullenOrdnung(ort, adam, tut, was) {
  const ziffern = ort.group.children.filter((o) => o.name === 'Ziffer').map((o) => {
    o.geometry.computeBoundingBox();
    return o.geometry.boundingBox.clone().translate(o.position);
  });
  const { b, sec } = ANZEIGE;
  const luft = ANZEIGE.x + sec.x - zeilenbreite('SEC', sec.h) / 2 - 0.1 * sec.h - Math.max(...ziffern.map((k) => k.max.x));
  const rand = Math.min(b / 2 - sec.x - zeilenbreite('SEC', sec.h) / 2 - 0.1 * sec.h, Math.min(...ziffern.map((k) => k.min.x)) - ANZEIGE.x + b / 2);
  ok(ziffern.length === 14 && luft > 0.03 && rand > 0.01, `${was}: Anzeige: ${ziffern.length} Striche, zwischen Ziffer und „SEC“ ${(luft * 100).toFixed(1)} cm, zum Rand ${(rand * 100).toFixed(1)} cm`);
  const huete = Object.entries(ort.huete).filter(([, h]) => h.visible);
  const kopf = adam.getObjectByName('head');
  const auf = { adam: huete.filter(([, h]) => h.parent === kopf), bulle: huete.filter(([, h]) => h.parent === ort.bulle.kopf), cowboy: huete.filter(([n]) => ort.traegt(n) === 'cowboy') };
  ok(auf.adam.length <= 1 && auf.bulle.length <= 1 && auf.cowboy.length === 1, `${was}: Hüte ${JSON.stringify(Object.fromEntries(Object.entries(auf).map(([w, l]) => [w, l.map(([n]) => n)])))}`);
  const ohne = ['dankt', 'hand', 'erklaert', 'stolz', 'breit', 'ohneHut', 'staunt', 'einsicht', 'unschluessig'].includes(tut);
  ok(ohne ? auf.bulle.length === 1 && !auf.adam.length : tut === 'sturz' || tut === 'setztAuf' || tut === 'wirftHut' || auf.adam.length === 1, `${was}: Auf Mini Adams Kopf ${auf.adam.length}, auf dem des Bullen ${auf.bulle.length} Hüte`);
  const sitz = ort.bulle.leib.worldToLocal(adam.localToWorld(new THREE.Vector3(0, 0.155, 0)));
  if (['sucht', 'klammert', 'huepft', 'freihaendig', 'langsam', 'haengt', 'ueberrascht'].includes(tut)) {
    const r = Math.hypot(sitz.x, sitz.y);
    ok(r > 0.24 && r < 0.6 && Math.abs(sitz.z) < 0.3, `${was}: Er sitzt ${r.toFixed(2)} m über der Mitte des Bullen, ${sitz.z.toFixed(2)} m vor ihr`);
  }
  if (tut === 'dankt') {
    const p = adam.position;
    const kopfda = ort.group.worldToLocal(kopf.localToWorld(new THREE.Vector3(0, 0.15, 0)));
    for (const [wer, q] of [['Rumpf', p], ['Kopf', kopfda]]) ok(Math.hypot(q.x - RING.x, q.z - RING.z) < RING.r && q.y > RING.matte && q.y < 0.6, `${was}: Sein ${wer} liegt nicht auf der Matte (${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)})`);
  }
  if (tut === 'unterschreibt') {
    const q = ort.sachen.stift.position;
    ok(Math.abs(q.y - RING.boden - BALLEN.h) < 0.03 && Math.abs(q.x - BALLEN.x) < BALLEN.b / 2 && Math.abs(q.z - BALLEN.z) < BALLEN.t / 2, `${was}: Der Stift schreibt nicht auf dem Heuballen`);
  }
}
const tiefster = new THREE.Vector3();
/** Die tiefste Stelle des Korbs über der Wiese (m). */
function korbUnten(ort) {
  const korb = ort.fahrt.children.find((o) => o.name === 'korb');
  let tief = 99;
  korb.traverse((o) => {
    const p = o.geometry?.attributes.position;
    for (let i = 0; p && i < p.count; i += 7) tief = Math.min(tief, ort.group.worldToLocal(o.localToWorld(tiefster.fromBufferAttribute(p, i))).y - WIESE.boden);
  });
  return tief;
}
/** Der Korb sinkt nie in die Wiese ein, und von Bild zu Bild fährt er, ohne zu springen (nur beim Schnitt ist er gleich woanders). */
const zuletzt = { ort: null, was: '', hoch: 0 };
function ballonFaehrt(ort, was) {
  const { y } = ort.fahrt.position;
  const satz = was.replace(/ nach .*/, '');
  if (zuletzt.ort === ort && zuletzt.was === satz) ok(Math.abs(y - zuletzt.hoch) < 0.3, `${was}: Der Ballon springt ${(y - zuletzt.hoch).toFixed(2)} m`);
  Object.assign(zuletzt, { ort, was: satz, hoch: y });
  if (y < 1) ok(korbUnten(ort) > -0.012, `${was}: Der Korb steckt ${(-korbUnten(ort) * 100).toFixed(1)} cm in der Wiese`);
}
/**
 * Die Zuckerdose am Himmel, bei Tag und bei Nacht: Von vorn und ein Stück von der Seite verschwindet kein Strich von „ZUCKER“ in der Wand, und
 * jeder Henkel steckt mit beiden Enden darin (Durchsicht von Codex, 29.12.2026: Ein weißer Streifen ging durch das Wort, die Henkel schwebten).
 */
function doseGanz(nacht) {
  const was = `Die Zuckerdose bei ${nacht ? 'Nacht' : 'Tag'}`;
  const b = new Bau({ fade: 1, low: 1 });
  const T = nacht ? b.L : b.F;
  const striche = [];
  const staebe = [];
  const { quad, rod } = T;
  T.quad = (...a) => {
    if (b.at.tief) striche.push(a.slice(0, 4).map((p) => new THREE.Vector3(...p).applyMatrix4(b.m)));
    return quad.apply(T, a);
  };
  T.rod = (...a) => {
    if (a[2] === 0.2) staebe.push(a.slice(0, 2));
    return rod.apply(T, a);
  };
  // (nur die Buchstaben entstehen in einem eigenen Rahmen)
  const { at } = b;
  b.at = (...a) => {
    b.at.tief = true;
    at.apply(b, a);
    b.at.tief = false;
  };
  himmelsBallon('dose', nacht)(b);
  const flaechen = Object.values(b.done({})).filter((g) => g?.isBufferGeometry).map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
  const erste = (von, nach) => new THREE.Raycaster(von, nach.clone().sub(von).normalize()).intersectObjects(flaechen)[0]?.distance ?? Infinity;
  ok(striche.length === 29, `${was}: ${striche.length} Striche in ZUCKER`);
  for (const seite of [-0.15, 0, 0.15]) {
    const von = new THREE.Vector3(55 * Math.sin(seite), 0, 55 * Math.cos(seite));
    let weg = 0;
    for (const [p, q, r, t] of striche) {
      for (let i = 0; i < 25; i++) {
        const [u, v] = [0.04 + 0.23 * (i % 5), 0.04 + 0.23 * Math.floor(i / 5)];
        const ziel = p.clone().lerp(q, u).lerp(t.clone().lerp(r, u), v);
        if (erste(von, ziel) < von.distanceTo(ziel) - 0.005) weg++;
      }
    }
    ok(!weg, `${was}, ${seite} rad von der Seite: ${weg} von ${striche.length * 25} Punkten der Schrift stecken in der Wand`);
  }
  // (die Wand ist rund: Gemessen wird neben dem Henkel, auf der Höhe seines Endes)
  const oft = staebe.flat().map(String);
  const enden = staebe.flat().filter((p) => oft.filter((x) => x === String(p)).length === 1);
  ok(enden.length === 4, `${was}: ${enden.length} Enden an den Henkeln`);
  for (const [x, y] of enden) {
    const wand = 60 - erste(new THREE.Vector3(60 * Math.sin(0.4), y, 60 * Math.cos(0.4)), new THREE.Vector3(0, y, 0));
    ok(Math.abs(x) < wand - 0.1, `${was}: Ein Henkel endet ${(Math.abs(x) - wand).toFixed(2)} m neben der Wand`);
  }
}
/**
 * Stangen aus mehreren geraden Stücken klaffen außen am Knick, dort sieht man hindurch (im Bild vom 29.12.2026 an den Stangen des Korbs). In
 * jedem Knick über 3° zwischen zwei Stücken, die dicker als 2 cm sind, steckt deshalb eine Kugel, mindestens so dick wie sie.
 */
function knickeZu(was, baue) {
  const b = new Bau({ fade: 1, low: 1 });
  const wo = (p) => new THREE.Vector3(...p).applyMatrix4(b.m);
  const staebe = [];
  const kugeln = [];
  for (const T of [b.F, b.L]) {
    const { rod, ball } = T;
    T.rod = (p, q, r, ...a) => {
      staebe.push([wo(p), wo(q), r]);
      return rod.call(T, p, q, r, ...a);
    };
    T.ball = (x, y, z, r, ...a) => {
      kugeln.push([wo([x, y, z]), r]);
      return ball.call(T, x, y, z, r, ...a);
    };
  }
  baue(b);
  let knicke = 0;
  let offen = 0;
  for (const [i, [p, q, r]] of staebe.entries()) {
    for (const [p2, q2, r2] of staebe.slice(i + 1)) {
      if (r !== r2 || r < 0.01 || q.distanceTo(p2) > 1e-6) continue;
      if (q.clone().sub(p).angleTo(q2.clone().sub(p2)) < 0.05) continue;
      knicke++;
      if (!kugeln.some(([o, rk]) => rk >= r - 1e-6 && o.distanceTo(q) < 1e-6)) offen++;
    }
  }
  ok(knicke > 0 && !offen, `${was}: ${offen} von ${knicke} Knicken klaffen`);
}
/** Der Stand in Speyer ist aus Brettern, und in den Fugen schaut nichts durch: weder das Haus dahinter noch der Himmel (29.12.2026). */
function fugenZu() {
  const { tint, fixed, gloss } = city.street.geo('platzKekse');
  const stand = [tint, fixed, gloss].filter(Boolean).map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  for (const [was, { x, z, w }, y] of [['Rückwand', WAND, 1.1], ['Rückwand', WAND, 2.3], ['Theke', KEKSTHEKE, 0.12]]) {
    let offen = 0;
    for (let u = 0.02 - w / 2; u < w / 2 - 0.02; u += 0.004) {
      const strahlen = new THREE.Raycaster(new THREE.Vector3(x + u, y, z - 1), new THREE.Vector3(0, 0, 1), 0, 1.6);
      if (!strahlen.intersectObjects(stand).length) offen++;
    }
    ok(!offen, `${was} am Stand in Speyer, ${y} m hoch: An ${offen} Stellen sieht man hindurch`);
  }
}
/** Auf der Wiese in Warstein stehen überall Halme: Die schmalen Dreiecke zu den runden Ecken waren glatt und liefen als Streifen durchs Gras. */
function wieseGanz() {
  for (const lod of [false, true]) {
    const { tint, fixed, gloss } = city.street.geo('platzBallon', lod);
    let glatt = 0;
    let halme = 0;
    for (const { attributes: { position: P, normal: N, cwForm: V } } of [tint, fixed, gloss].filter(Boolean)) {
      for (let i = 0; i < P.count; i += 3) {
        const oben = [0, 1, 2].every((k) => Math.abs(P.getY(i + k) - WIESE.boden) < 1e-4 && N.getY(i + k) > 0.99);
        if (!oben) continue;
        const [A, B, C] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(P, i + k));
        const flaeche = B.sub(A).cross(C.sub(A)).length() / 2;
        if (weichheit(V.getX(i)) === RINDE) halme += flaeche;
        else glatt += flaeche;
      }
    }
    const was = `Die Wiese in Warstein${lod ? ' aus der Ferne' : ''}`;
    ok(halme > 0.95 * WIESE.w * WIESE.d, `${was}: Halme nur auf ${halme.toFixed(1)} m²`);
    ok(glatt < 0.02, `${was}: ${glatt.toFixed(2)} m² sind glatt`);
  }
}
if (NEUE.some(([key]) => key === 'glueckskekse')) fugenZu();
if (NEUE.some(([key]) => key === 'ballon')) {
  wieseGanz();
  for (const nacht of [false, true]) doseGanz(nacht);
  knickeZu('Gestell des Korbs', brenner);
  for (const n of ['dose', 'schrauber']) knickeZu(`Am Himmel: ${n}`, himmelsBallon(n, false));
}

/**
 * In Warstein fährt der Ballon wirklich: Oben ist er über den Dächern, am Boden steht er auf der Wiese. Mini Adam steht dabei auf der Kiste und
 * der Pilot auf der Platte, keiner steckt im anderen oder im Rand. Die Erde liegt auf der Mütze, und was er in der Hand hat, ist auch dort.
 */
function ballonOrdnung(ort, adam, tut, was) {
  const oben = ['haelt', 'guckt', 'fragtHuepfen', 'winktAb', 'huepft', 'rappt', 'verbeugt', 'geniesst', 'zeigtDose', 'beruhigt', 'staunt'].includes(tut);
  const amBoden = ['begruesst', 'wartet', 'klettert', 'heiss', 'eng', 'gut', 'bittet', 'nimmt', 'falsch', 'hilfe', 'keinBock', 'feuer', 'guss', 'erde', 'ehre', 'spricht'].includes(tut);
  const hoch = ort.fahrt.position.y - WIESE.boden;
  ok(!oben || (hoch > 22 && hoch < 26), `${was}: Der Ballon ist ${hoch.toFixed(1)} m hoch`);
  ok(!amBoden || Math.abs(korbUnten(ort)) < 0.012, `${was}: Der Korb steht ${(korbUnten(ort) * 100).toFixed(1)} cm über der Wiese`);
  const imKorb = (o, y = 0) => ort.fahrt.worldToLocal(o.localToWorld(new THREE.Vector3(0, y, 0)));
  const drin = oben || ['heiss', 'eng', 'steigt', 'ruhig', 'sinkt', 'zaehlt', 'hebtNochmal', 'butterweich', 'dachte', 'gut'].includes(tut);
  const p = imKorb(adam);
  const q = imKorb(ort.pilot.fig);
  if (drin) {
    ok(Math.abs(p.x) < KORB.w / 2 - 0.2 && Math.abs(p.z) < KORB.d / 2 - 0.1, `${was}: Mini Adam steht im Rand des Korbs (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`);
    ok(tut === 'huepft' || Math.abs(p.y - KORB.platte - KISTE.h) < 0.1, `${was}: Mini Adam schwebt ${((p.y - KORB.platte - KISTE.h) * 100).toFixed(0)} cm über seiner Kiste`);
    ok(Math.abs(q.y - KORB.platte) < 0.02 && Math.abs(q.x) < KORB.w / 2 - 0.2, `${was}: Der Pilot steht nicht im Korb (${q.toArray().map((x) => x.toFixed(2))})`);
  } else if (tut !== 'klettert') {
    ok(Math.abs(p.x) > KORB.w / 2 + 0.15 || Math.abs(p.z) > KORB.d / 2 + 0.15, `${was}: Mini Adam steckt im Korb`);
  }
  ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.5, `${was}: Mini Adam und der Pilot stecken ineinander (${Math.hypot(p.x - q.x, p.z - q.z).toFixed(2)} m)`);
  const kopf = adam.getObjectByName('head');
  // (der Pilot ist größer: Redet Mini Adam mit ihm, schaut er zu ihm hoch, nicht auf seine Schuhe)
  if (['fragtHuepfen', 'erklaert', 'keinBock'].includes(tut) && / nach 1\.[5-9]/.test(was)) ok(kopf.rotation.x < 0.05, `${was}: Mini Adam schaut auf die Schuhe des Piloten (${kopf.rotation.x.toFixed(2)})`);
  if (tut === 'erdeDrauf') {
    const e = kopf.worldToLocal(ort.sachen.erde.getWorldPosition(new THREE.Vector3()));
    ok(ort.sachen.erde.visible && e.y > 0.3 && e.y < 0.36 && Math.hypot(e.x, e.z) < 0.05, `${was}: Die Erde liegt nicht auf der Mütze (${e.toArray().map((x) => x.toFixed(2))})`);
  }
  for (const [n, wann] of [['handy', ['haelt', 'spricht']], ['falsch', ['falsch', 'hilfe']], ['urkunde', ['ehre']]]) {
    if (!wann.includes(tut)) continue;
    const d = adam.worldToLocal(ort.sachen[n].getWorldPosition(new THREE.Vector3()));
    ok(ort.sachen[n].visible && d.length() < 0.85 && d.z > 0.15, `${was}: ${n} ist nicht in seiner Hand (${d.toArray().map((x) => x.toFixed(2))})`);
  }
}
/** Er tritt die Pappe wirklich platt: Seine Füße sind auf ihr oder darüber, nie darin, und höher wird sie nicht mehr. */
function pappeUnterDenFuessen(ort, was) {
  if (!was.includes('trete ich natürlich vorher die Pappe platt')) return;
  const { karton } = ort.sachen;
  const adam = ort.group.children.find((o) => o.name === SZENEN.glueckskekse.name).children[0];
  const oben = karton.scale.y * KARTON.h;
  if (Math.hypot(adam.position.x - karton.position.x, adam.position.z - karton.position.z) < 0.25) ok(adam.position.y > oben - 0.02, `${was}: Mini Adam steckt ${((oben - adam.position.y) * 100).toFixed(0)} cm im Karton`);
  ok(zuletzt.was !== was.replace(/ nach .*/, '') || oben < zuletzt.hoch + 1e-6, `${was}: Der Karton wird wieder höher`);
  Object.assign(zuletzt, { ort, was: was.replace(/ nach .*/, ''), hoch: oben });
}
/**
 * In Speyer steht auf dem Zettel genau das, was vorgelesen wird, und er schaut in die Kamera. Es gibt immer nur einen davon und höchstens
 * einen ganzen Keks. An dem für einen Gast aus dem Discord hängt sein Namensschild, in der Kamera zu lesen, bis er wieder geht, und nur seines. Niemand steckt in der Theke, in der Tonne oder in jemand anderem, und wer liest, hat den Zettel zwischen den Händen.
 */
function keksOrdnung(ort, adam, tut, was) {
  const { sachen: D, leute } = ort;
  const p = new THREE.Vector3();
  const seit = +/nach ([\d.]+) s/.exec(was)[1];
  const da = Object.entries(D.zettel).filter(([, o]) => o.visible);
  ok(da.length < 2, `${was}: ${da.length} Zettel auf einmal`);
  ok(!(D.keks.visible && D.haelfte1.visible), `${was}: Der Keks ist ganz und zerbrochen`);
  if (['liest', 'liestVor', 'liestSelbst'].includes(tut) && seit > 1) {
    const [name, o] = da[0] ?? [];
    const satz = was.match(/„(.*)“/)[1];
    ok(name && ZETTEL[name].join(' ') === satz.toUpperCase(), `${was}: Auf dem Zettel steht „${name && ZETTEL[name].join(' ')}“`);
    if (o) {
      const n = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
      const zu = p.setFromMatrixPosition(m.camera.matrixWorld).sub(o.getWorldPosition(new THREE.Vector3())).normalize();
      ok(Math.abs(n.dot(zu)) > 0.8, `${was}: Der Zettel schaut an der Kamera vorbei (${n.dot(zu).toFixed(2)})`);
      ok(D.haelfte1.visible && D.haelfte2.visible, `${was}: Die Hälften des Kekses fehlen`);
      const wer = tut === 'liestSelbst' ? adam : Object.values(leute).filter((L) => L.fig.visible).map((L) => L.fig).sort((a, b) => a.position.distanceTo(o.position) - b.position.distanceTo(o.position))[0];
      const d = wer.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
      ok(d.z > 0.2 && d.z < 0.62 && Math.abs(d.x) < 0.3, `${was}: Der Zettel ist nicht vor dem, der ihn hält (${d.toArray().map((x) => x.toFixed(2))})`);
    }
  }
  const { gast } = m.game.markt.run.schritt;
  const { gaeste } = m.game.markt.run;
  ok(gaeste.every(({ name }, i) => leute[`gast${i + 1}`].fig.name === 'Gast: ' + name), `${was}: Am Stand sind ${leute.gast1.fig.name} und ${leute.gast2.fig.name}`);
  const schilder = [leute.gast1.schild, leute.gast2.schild];
  const da2 = schilder.filter((o) => o.visible);
  if (tut !== 'gibtName' || seit < 0.3 || seit > 0.6) ok(da2.length === +(gast !== undefined && (tut !== 'gibtName' || seit > 0.4)) && da2.every((o) => o === schilder[gast]), `${was}: Zu sehen sind die Schilder ${da2.map((o) => o.name)}`);
  // (die Schnur liegt nur um den ganzen Keks)
  ok(D.schlinge.visible === (da2.length > 0 && D.keks.visible), `${was}: Die Schnur um den Keks ist ${D.schlinge.visible ? 'zu sehen' : 'weg'}`);
  if (da2.length && !(tut === 'haeltWeg' || tut === 'gibtName')) {
    const [o] = da2;
    const n = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
    const mitte = new THREE.Vector3(0, -0.18, 0).applyMatrix4(o.matrixWorld);
    ok(n.dot(p.setFromMatrixPosition(m.camera.matrixWorld).sub(mitte).normalize()) > 0.45, `${was}: Das Namensschild schaut an der Kamera vorbei`);
    // (alle vier Ecken)
    const { w } = schildMass(gaeste[gast].name);
    for (const [x, y] of [-1, 1].flatMap((s) => [SCHILD.oben, SCHILD.oben + SCHILD.h].map((tief) => [(s * w) / 2, -tief]))) {
      const e = new THREE.Vector3(x, y, 0).applyMatrix4(o.matrixWorld).project(m.camera);
      ok(Math.abs(e.x) < 0.99 && Math.abs(e.y) < 0.99 && e.z < 1, `${was}: Eine Ecke des Namensschilds ist nicht im Bild (${e.x.toFixed(2)}, ${e.y.toFixed(2)})`);
    }
  }
  const wer = [['Mini Adam', adam, 0.15], ...Object.entries(leute).filter(([, L]) => L.fig.visible).map(([n, L]) => [n, L.fig, 0.16])];
  for (const [i, [n, o, r]] of wer.entries()) {
    for (const [ding, { x, z, w, d }] of [['Theke', KEKSTHEKE], ['Tonne', TONNE]]) {
      const [dx, dz] = [Math.abs(o.position.x - x) - w / 2, Math.abs(o.position.z - z) - d / 2];
      ok(Math.max(dx, dz) > r - 0.02, `${was}: ${n} steckt in der ${ding} (${dx.toFixed(2)}, ${dz.toFixed(2)})`);
    }
    for (const [n2, o2] of wer.slice(i + 1)) ok(Math.hypot(o.position.x - o2.position.x, o.position.z - o2.position.z) > 0.42, `${was}: ${n} und ${n2} stecken ineinander`);
  }
}
/**
 * Im Bällebad bleibt jeder Ball in seinem Becken (nur im Flug ist er höher), keiner steckt in jemandem, und die Bälle schließen sich: Nirgends
 * ist ein Loch, durch das man den Boden sieht. Sortiert liegt in jeder Ecke nur eine Farbe, die fünfte in der Mitte.
 */
function baelleOrdnung(ort, adam, tut, was) {
  const orte = ort.baelle.orte();
  const oben = orte.filter((b) => !b.lage);
  const { r } = BAD;
  const drin = orte.filter(({ becken, ort: [x, , z] }) => {
    const B = BAD[becken];
    return x > B.x0 + r - 1e-3 && x < B.x1 - r + 1e-3 && z > B.z0 + r - 1e-3 && z < B.z1 - r + 1e-3;
  });
  const fliegt = ['springt', 'dreht', 'gastSpringt', 'schiesstHoch', 'steigt'].includes(tut);
  ok(fliegt || drin.length === orte.length, `${was}: ${orte.length - drin.length} Bälle liegen außerhalb ihres Beckens`);
  if (fliegt || / nach 0\./.test(was)) return;
  const hoch = Math.max(...oben.map((b) => b.ort[1] - BAD[b.becken].y));
  ok(hoch < 0.16, `${was}: Ein Ball schwebt ${(hoch * 100).toFixed(0)} cm über den anderen`);
  const p = new THREE.Vector3();
  const wer = [adam.getObjectByName('torso') ?? adam, ort.meister.fig, ort.gast.fig].map((o) => ort.group.worldToLocal(o.getWorldPosition(p)).toArray());
  // (von oben gesehen: So nah kommt einem kein Ball, der auf der Oberfläche liegt)
  for (const [i, [kx, ky, kz]] of wer.entries()) {
    const B = [BAD.gross, BAD.klein].find((q) => kx > q.x0 && kx < q.x1 && kz > q.z0 && kz < q.z1);
    if (!B || ky > B.y - 0.1 || (i === 0 && ky < -0.15) || tut === 'sortiert') continue;
    const nah = Math.min(...oben.map((b) => Math.hypot(b.ort[0] - kx, b.ort[2] - kz)));
    ok(nah > 0.12 && nah < 0.34, `${was}: Der nächste Ball ist ${(nah * 100).toFixed(0)} cm neben der Mitte von ${['Mini Adam', 'Bällemeister', 'Gast'][i]}`);
  }
  // (beim Sortieren rollt erst die obere Lage, dann die untere: Es zählt, dass überall eine von beiden liegt)
  const deckt = tut === 'sortiert' ? orte : oben;
  let loch = 0;
  for (const B of [BAD.gross, BAD.klein]) {
    for (let x = B.x0 + r; x < B.x1 - r; x += 0.05) {
      for (let z = B.z0 + r; z < B.z1 - r; z += 0.05) {
        if (wer.some(([kx, , kz]) => Math.hypot(x - kx, z - kz) < 0.45)) continue;
        loch = Math.max(loch, Math.min(...deckt.map((b) => Math.hypot(b.ort[0] - x, b.ort[2] - z))));
      }
    }
  }
  ok(loch < 0.095, `${was}: Zwischen den Bällen klafft ein Loch, ${(loch * 100).toFixed(1)} cm bis zum nächsten`);
  if (!['zweifelt', 'zaehlt'].includes(tut)) return;
  const { x0, x1, z0, z1 } = BAD.gross;
  const farben = [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2 + 0.05, (z0 + z1) / 2]].map(([x, z]) => {
    const hier = oben.filter((b) => b.becken === 'gross' && Math.hypot(b.ort[0] - x, b.ort[2] - z) < 0.4);
    return new Set(hier.map((b) => b.farbe));
  });
  ok(farben.every((f, i) => f.size === 1 || i === 4) && new Set(farben.slice(0, 4).map((f) => [...f][0])).size === 4 && farben[4].has(4), `${was}: In den Ecken und der Mitte liegen ${farben.map((f) => [...f].join('+'))}`);
}
/** So weit überlappen sich zwei Vierecke (von oben gesehen), 0: gar nicht. */
function ueberlappt(a, b) {
  let weit = 9;
  for (const v of [a, b]) {
    for (let i = 0; i < 2; i++) {
      const [dx, dz] = [v[i + 1][0] - v[i][0], v[i + 1][1] - v[i][1]];
      const l = Math.hypot(dx, dz);
      const [A, B] = [a, b].map((e) => e.map(([x, z]) => (x * dx + z * dz) / l));
      weit = Math.min(weit, Math.max(0, Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B))));
    }
  }
  return weit;
}
const FENSTER = [
  ['Fenster', 1920, 1080], ['kleines Fenster', 1280, 720], ['Handy hochkant', 390, 844], ['Handy quer', 844, 390], ['Tablet', 820, 1180],
  ['langes Handy', 390, 920], ['Handy mit Leiste', 400, 700], ['schmales Handy', 360, 800], ['kurzes Handy', 375, 553], ['sehr kurzes Handy', 320, 512], ['Quadrat', 512, 512], ['kleines Handy quer', 568, 320], ['Tablet quer', 1024, 768], ['fast ein Quadrat', 513, 512],
  ['Handy quer mit Leiste', 667, 375], ['Fenster der Szenen-Probe', 640, 360],
];
/** Fenster, in denen neben der Tafel gar nichts frei bleibt (geteilter Bildschirm): Die Kamera steht trotzdem in der Nähe. */
const ZU_KLEIN = [
  [390, 463], [390, 464], [390, 465], [390, 480], [320, 400],
  // Bei 529 × 240 reicht die Rechnung genau bis zum Info-Feld. Daneben bleibt ein Pixel oder gar keiner.
  [528, 240], [529, 240], [529, 242], [530, 240], [535, 248], [321, 320],
];
/** Nur für die Wahl: Fenster, in denen neben der Tafel eine schmale Spalte oder ein niedriger Streifen bleibt. Mini Adam gehört hinein. */
const WAHL_ENG = [['schmale Spalte', 800, 768], ['Streifen', 600, 360], ['niedriger Streifen', 560, 345], ['sehr niedriger Streifen', 520, 300], ['Streifen neben der Tafel', 631, 362],
  ['Streifen neben dem Info-Feld', 630, 375], ['kleinstes Fenster', 360, 300], ['kleines Fenster', 375, 320], ['kleines niedriges Fenster', 375, 309], ['kleinstes niedriges Fenster', 360, 302]];
const strahl = new THREE.Raycaster();
const auge = new THREE.Vector3();
/**
 * Wie viel vom Licht der Szene (die Leuchte des Wagens, scenes/erlebnis.js kamera) nachts auf ein Gesicht fällt, das zur Kamera schaut, sonst
 * null. Gerechnet wie im Shader: Kegel mit weichem Rand, Abnahme mit der Entfernung, Winkel zum Gesicht. Bis zum 29.12.2026 stand Mini Adam im
 * Bällebad vor dem Anlauf und bei der Auswahl im Dunkeln, der Kunde dort und Mini Adam vor der Massage auch (alle 0,00, sonst überall über 0,55).
 */
function lichtAuf(p, kopf) {
  const { distance = 2.2, angle = 0.62, userData: { woanders: von }, target } = m.tesla.cabinLight;
  const vorn = new THREE.Vector3(0, 0, 1).applyQuaternion(kopf.getWorldQuaternion(new THREE.Quaternion()));
  const zurKamera = auge.setFromMatrixPosition(m.camera.matrixWorld).clone().sub(p).normalize();
  if (vorn.dot(zurKamera) < 0.35) return null;
  const strahlt = p.clone().sub(von);
  const weg = strahlt.length();
  strahlt.normalize();
  const kegel = THREE.MathUtils.smoothstep(target.userData.woanders.clone().sub(von).normalize().dot(strahlt), Math.cos(angle), Math.cos(angle * 0.4));
  const fern = weg ** -1.5 * Math.max(0, 1 - (weg / distance) ** 4) ** 2;
  return erlebnisLicht(1) * kegel * fern * Math.max(0, -strahlt.dot(vorn.add(zurKamera).normalize()));
}
/** So weit ist ein Ding von Mini Adams rechtem Handgelenk weg (m). */
function vonDerHand(adam, ding) {
  const hand = adam.getObjectByName('armL').skeleton.bones[2].getWorldPosition(new THREE.Vector3());
  let weit = Infinity;
  ding.traverse((o) => {
    for (let i = 0, a = o.geometry?.attributes.position; i < (a?.count ?? 0); i++) weit = Math.min(weit, new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).distanceTo(hand));
  });
  return weit;
}
globalThis.window = {};
let schoten = 0;
// In Orten mit Weihnachtsmarkt (Gifhorn, Speyer) noch einmal zur Marktzeit, am ersten Tag und mitten im Winter: Steht dort ein anderes
// Haus an der Lücke, passt die Szene nicht hinein. Der Markt, der Ortsplan und die Temperatur kommen aus demselben Kalender wie im Spiel
// (Hinweis von Codex, 29.12.2026: Bis dahin stand der Markt, gebaut wurde aber wie am 10. Oktober).
const TAGE = [[2026, 9, 10], [2027, 10, 1], [2026, 11, 29]].map((d) => new Date(...d, 12).getTime());
ok(marktzeit(TAGE[1], 'datum') && marktzeit(TAGE[2], 'datum') && !marktzeit(TAGE[0], 'datum') && !marktzeit(new Date(2027, 0, 7, 12).getTime(), 'datum'), 'Die Tage liegen nicht in der Marktzeit und davor');
const ZEITEN = NEUE.flatMap(([key, E]) => TAGE.slice(0, MARKT_ORTE[ortVon(key).key] ? 3 : 1).map((tag) => [key, E, tag]));
ok(nur || new Set(ZEITEN.map((z) => z[2])).size === 3, 'Kein Erlebnis im Advent geprüft');
for (const [key, E, tag] of ZEITEN) {
  const place = ortVon(key);
  const sec = abschnitt(place, false);
  const zeit = marktzeit(tag, 'datum');
  const tage = kalender(tag, 'datum', 0);
  stelleTag(tag, 'datum');
  const plan = townPlan(city, sec, zeit, tage);
  const grad = gradAmOrt(tage, place);
  ok(!!plan.markt.laden === !zeit && (!LOKALE[key] || plan.markt.huetten[0].name === LOKALE[key].name), `${key}${zeit ? ' im Advent' : ''}: An der Lücke steht ${plan.markt.huetten[0]?.name}`);
  const gruppe = new THREE.Group();
  gruppe.position.z = buchtOf(sec).s0 + 7.6 - sec.s0;
  const it = plan.markt.huetten[0];
  let ort;
  for (const teil = ERLEBNIS_BAU[key](city, plan, it, grad, tage); !ort; ) {
    const { done, value } = teil.next();
    if (done) ort = value;
  }
  gruppe.add(ort.group);
  gruppe.updateMatrixWorld(true);
  const raum = [];
  const fest = (geo, matrix) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.attributes.position);
    if (geo.index) g.setIndex(geo.index);
    const netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    netz.matrixWorld.copy(matrix);
    raum.push(netz);
  };
  const B0 = BILD[key];
  for (const [name, mat] of B0.festes(plan)) for (const geo of Object.values(city.kitOf(name).geo(name))) if (geo?.attributes) fest(geo, gruppe.matrixWorld.clone().multiply(mat));
  const verdeckt = (p) => {
    auge.setFromMatrixPosition(m.camera.matrixWorld);
    strahl.set(auge, p.clone().sub(auge).normalize());
    strahl.near = 0.02;
    strahl.far = auge.distanceTo(p) - 0.1;
    return strahl.intersectObjects(raum, false).length > 0;
  };
  /** Von Nase und Augen verdeckt höchstens eins jemand, der gerade davor sitzt. */
  const gesicht = (kopf) => {
    const vorn = B0.davor?.(ort).filter((o) => o.visible) ?? [];
    auge.setFromMatrixPosition(m.camera.matrixWorld);
    return [[0, 0.17, 0.2], [-0.075, 0.24, 0.16], [0.075, 0.24, 0.16]].filter((o) => {
      const p = kopf.localToWorld(new THREE.Vector3(...o));
      strahl.set(auge, p.clone().sub(auge).normalize());
      strahl.near = 0.02;
      strahl.far = auge.distanceTo(p) - 0.05;
      return strahl.intersectObjects(vorn, true).length === 0;
    }).length > 1;
  };
  const gesehen = new Set();
  const viele = Math.max(...Object.values(E.wahlen).map((w) => w.dinge.length));
  // Jeder Besuch mit jeder Entscheidung (bis zum 29.12.2026 nur jeder zweite Fall: Beim Wettrennen im Bällebad, beim Yoga und beim Kinderwagen im
  // Katzencafé fehlte auf dem Handy hochkant, wer spricht), mit Gästen kommt so auch jeder ihrer Akte an jede Stelle. Im Advent genügt jeder einmal.
  const [zahl, faelle] = [E.besuche.length, E.besuche.length * (viele + 1)];
  for (let lauf = 0; lauf < (tag === TAGE[0] || E.gaeste ? faelle : Math.max(zahl, viele + 1)); lauf++) {
    const nr = E.gaeste || tag !== TAGE[0] ? lauf % (viele + 1) : Math.floor(lauf / zahl);
    const nimmt = nr === viele ? null : nr;
    const S = neben(sec, plan, buchtOf(sec).s0 + 7.6, 9, {});
    const { g } = S;
    g.save.erlebnisse = { [key]: lauf };
    g.streamT = tag;
    g.audio = new Proxy(g.audio, { get: (t, k) => (k in t ? t[k] : () => {}) });
    Object.assign(m, { game: Object.assign(g, { over: null }), xxl: { town: () => ({ plan, group: gruppe }), towns: { erlebnis: () => ort } } });
    m.fxState.fade = 0;
    S.step(0.1);
    druck(S);
    const R = g.markt.run;
    ok(R && mkBegin(R), `${key}: Die Szene beginnt nicht`);
    const rahmen = ort.group.children.find((o) => o.name === SZENEN[key].name);
    const adam = rahmen.children.find((o) => /adam/i.test(o.name)) ?? rahmen.children[0];
    // (er liegt auch mal: Es zählt sein Kopf, nicht, wie hoch er sonst ist)
    const kopfAdam = adam.getObjectByName('head');
    const suche = (name) => () => {
      let da = null;
      ort.group.traverse((o) => {
        if (o.name === name && (!da || !da.visible)) da = o;
      });
      return da;
    };
    const dinge = B0.dinge(suche);
    const haelt = B0.haelt?.(suche) ?? {};
    const koepfe = B0.koepfe(ort);
    let vorher = '';
    let geschaut = 0;
    for (let k = 0; k < 5000 && g.markt.run === R && R.phase !== 'ausparken'; k++) {
      S.step(0.05);
      if (g.markt.run !== R) break;
      if (R.phase === 'wahl' && !R.gibt && nimmt !== null && g.t - R.phaseT > 3) waehle(R.wahl, { ding: nimmt });
      m.worldT = g.t;
      ort.update?.(g.t, 0, true);
      const erzaehlt = R.phase === 'besuch' || R.phase === 'danach';
      const seit = g.t - (erzaehlt ? R.seit : R.phaseT);
      const schluessel = `${R.phase}${R.i}.${R.k}`;
      // je Schritt zweimal hinsehen: gleich am Anfang und kurz bevor der nächste kommt (nach 1,5 s)
      // (bei der Wahl dreimal: Dort bewegt er den Kopf, und knapp vor dem letzten Blick stand er im Bällebad am höchsten)
      const zeiten = R.phase === 'wahl' ? B0.wahl ?? [0.4, 1.38, 1.5] : B0.blicke?.[R.schritt?.tut] ?? [0.4, 1.5];
      const wann = schluessel === vorher && seit > zeiten[geschaut] ? geschaut + 1 : 0;
      if (schluessel !== vorher) [vorher, geschaut] = [schluessel, 0];
      if (!wann || !(erzaehlt || R.phase === 'wahl')) {
        Object.assign(window, { innerWidth: 1920, innerHeight: 1080 });
        m.camera.aspect = 16 / 9;
        mkPlace(0.05);
        if (B0.immer && erzaehlt) {
          ort.group.updateMatrixWorld(true);
          B0.immer(ort, `${key}, Besuch ${lauf + 1}, „${R.schritt.t ?? R.schritt.tut}“ nach ${seit.toFixed(2)} s`);
        }
        continue;
      }
      geschaut = wann;
      if (B0.dazu && erzaehlt) {
        mkPlace(0);
        ort.group.updateMatrixWorld(true);
        B0.dazu(ort, adam, R.schritt.tut, `${key}, Besuch ${lauf + 1}, „${R.schritt.t ?? R.schritt.tut}“ nach ${seit.toFixed(1)} s`, R.schritt.bild === 'allein' && seit < GESTURES.cheer);
      }
      const s = erzaehlt ? R.schritt : null;
      for (const [wo, B, H] of R.phase === 'wahl' ? [...FENSTER, ...WAHL_ENG] : FENSTER) {
        Object.assign(window, { innerWidth: B, innerHeight: H });
        m.camera.aspect = B / H;
        const { inside } = mkPlace(0);
        m.camera.updateMatrixWorld(true);
        gruppe.updateMatrixWorld(true);
        schoten++;
        const was = `${key}, Besuch ${lauf + 1}, ${R.phase} ${s ? `„${s.t ?? s.tut}“ (${s.bild})` : ''} nach ${seit.toFixed(1)} s, ${wo}`;
        ok(!inside, `${was}: Die Kamera sitzt im Wagen`);
        const F = R.phase === 'wahl' ? tafelFrei(B, H) : { left: 0, right: B, top: 0, bottom: H };
        const zeigt = (name, p, rand = 8) => {
          const q = p.clone().project(m.camera);
          const [x, y] = q.z < 1 ? [((q.x + 1) / 2) * B, ((1 - q.y) / 2) * H] : [NaN, NaN];
          ok(x > F.left + rand && x < F.right - rand && y > F.top + rand && y < F.bottom - rand, `${was}: ${name} ist nicht im Bild (${x.toFixed(0)}, ${y.toFixed(0)} von ${F.left.toFixed(0)}–${F.right.toFixed(0)}, ${F.top.toFixed(0)}–${F.bottom.toFixed(0)})`);
          ok(!verdeckt(p), `${was}: Vor ${name} steht etwas`);
          gesehen.add(name);
        };
        const kopf = (w) => (w === 'adam' ? kopfAdam.localToWorld(new THREE.Vector3(0, 0.2, 0.08)) : koepfe[w][0].localToWorld(new THREE.Vector3(0, koepfe[w][1], 0.08)));
        if (s?.t) {
          // (der ganze Kopf, von der Seite gut 24 cm breit, nicht nur seine Mitte)
          const k = kopf(s.w);
          zeigt(s.w, k, Math.max(8, (0.12 / k.distanceTo(m.camera.position)) * (H / 2) * m.camera.projectionMatrix.elements[5]));
          ok(s.w === 'adam' || koepfe[s.w][0].visible, `${was}: ${s.w} ist nicht da`);
        }
        if (s?.w === 'adam') pruefeAugen(ok, was, kopfAdam, m.camera, B, H);
        if (R.phase === 'wahl') zeigt('adam', kopf('adam'), F.bottom - F.top < 60 ? 4 : 8);
        if (R.phase === 'wahl' || s?.w === 'adam') ok(gesicht(kopfAdam), `${was}: Mini Adams Gesicht ist verdeckt`);
        if (wo === FENSTER[0][0] && (s?.t || R.phase === 'wahl')) {
          const w = s?.w ?? 'adam';
          const hell = lichtAuf(kopf(w), w === 'adam' ? kopfAdam : koepfe[w][0]);
          ok(hell === null || hell > 0.4, `${was}: Nachts liegt das Gesicht von ${w} im Dunkeln (${hell?.toFixed(2)})`);
        }
        const inHand = wo === FENSTER[0][0] && haelt[s?.tut]?.();
        if (inHand?.visible) ok(vonDerHand(adam, inHand) < 0.09, `${was}: ${inHand.name} schwebt ${(vonDerHand(adam, inHand) * 100).toFixed(0)} cm neben seiner Hand`);
        const ding = dinge[s?.tut ?? R.phase];
        if (ding && wann === zeiten.length) {
          const o = ding();
          ok(o?.visible, `${was}: ${o?.name ?? 'Das Ding'} fehlt`);
          if (o) zeigt(o.name, new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), 4);
        }
      }
      for (const [B, H] of R.phase === 'wahl' ? ZU_KLEIN : []) {
        Object.assign(window, { innerWidth: B, innerHeight: H });
        m.camera.aspect = B / H;
        mkPlace(0);
        m.camera.updateMatrixWorld(true);
        gruppe.updateMatrixWorld(true);
        const weit = auge.setFromMatrixPosition(m.camera.matrixWorld).distanceTo(kopfAdam.getWorldPosition(new THREE.Vector3()));
        ok(weit < 9, `${key}, Besuch ${lauf + 1}, wahl nach ${seit.toFixed(1)} s, ${B} × ${H}: Die Kamera steht ${weit} m weit weg`);
      }
    }
    mkStop();
    ok(!ort.group.children.includes(rahmen) && !Object.entries(koepfe).some(([w, [o]]) => o.visible !== !!B0.bleibt?.includes(w)), `${key}: Nach dem Besuch bleibt jemand stehen`);
  }
  ok(Object.keys(E.leute).every((w) => gesehen.has(w)) && gesehen.has('adam'), `${key}: gesehen ${[...gesehen]}`);
}

ok(!ohneMiene.size, `Diese Mienen gibt es nicht, Mini Adam schaut dort wie immer: ${[...ohneMiene].map(([n, t]) => `${n} „${t}“`).join(', ')}`);
console.log(`Erlebnisse: ${ALLE.map(([key]) => key).join(', ')}; ${[...dauern].map(([w, s]) => `${w} ${s.toFixed(0)} s`).join(', ')}; ${schoten} Bilder angesehen`);
console.log(`erlebnisse-test: ${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);

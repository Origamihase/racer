// Abschnitte rütteln: ein Prüfstand, in dem jeder Abschnitt für sich immer wieder läuft, jedes Mal mit einer anderen
// Verschiebung (lib/ruettel.mjs). Vor dem Prüfstand geladen, tools/ruettel.mjs setzt es:
//   RUETTEL=4 RUETTEL_ABSCHNITTE=60 NODE_OPTIONS=--import=./tools/lib/abschnitte.mjs node tools/fivejobs-test.mjs
// (mit RUETTEL_ZEILE=139 dazu nur der Abschnitt, der dort beginnt: schnell, um einen Umbau nachzuprüfen)
// Erst laufen alle Abschnitte einmal der Reihe nach mit der Verschiebung 4, danach 60 Sekunden lang immer der, der bisher
// am wenigsten Zeit hatte, mit seiner nächsten. Ein Abschnitt ist eine Klammer oder Schleife der obersten Ebene, in der
// etwas geprüft wird. Umfasst eine Klammer nur mehrere davon und tut sonst nichts, zählt jeder darin für sich.
// Welche Zeilen der Zweig geändert hat, sagt RUETTEL_GEAENDERT=[[139,180]]: Abschnitte darin bekommen zehnmal so viel Zeit.
// In einem langen Prüfstand mit einem neuen Abschnitt, oder wenn viele zusammen laufen, käme er sonst kaum an die Reihe.
// Warum: Ein ganzer Prüfstand braucht oft eine Minute, das meiste davon ein, zwei lange Abschnitte. Eine Lage, die in jedem
// zwanzigsten Stream kippt, steckt aber meist in einem kurzen. In der Zeit, in der der Prüfstand einmal ganz läuft, läuft
// ein kurzer Abschnitt hundertmal. Am 23.12.2026 fand das in 25 Minuten, was sechs Nächte nicht gefunden hatten: Der Dank
// für die Kanalpunkte (fivejobs) kam in jedem zwanzigsten Stream erst nach dem Ende der Prüfung (Issue 236).
// Rot ist ein Lauf, nach dem der Prüfstand mehr Fehler zählt als davor, oder der mit einer Ausnahme endet.
// Was hier rot ist, gilt noch nicht: Mancher Abschnitt verträgt kein zweites Mal (er zählt in einer Liste des Moduls
// weiter, oder ein Stapel ist leer). Deshalb lässt tools/ruettel.mjs danach den ganzen Prüfstand mit derselben
// Verschiebung laufen, und nur was dann auch rot ist, zählt. Und was außerhalb der Abschnitte steht, wiederholt nur er:
// Braucht ein Prüfstand dort ein Drittel seiner Zeit, bleibt ein Drittel der 60 Sekunden für ganze Läufe.
import { writeSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { getHeapStatistics, setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import * as espree from 'espree';
import { verschiebeUm } from './ruettel.mjs';

/** So oft läuft ein Abschnitt höchstens (weniger braucht nur der Prüfstand dieser Suche, geaendert-test.mjs) … */
export const HOECHSTENS = Number(process.env.RUETTEL_HOECHSTENS ?? 300);
/** … und nach so vielen roten Verschiebungen ist er genug wiederholt. */
export const GENUG = 3;
/** So viel mehr Zeit als die anderen bekommt ein Abschnitt, den der Zweig ändert. */
const GEAENDERT = 10;
/** Weniger Sekunden zum Wiederholen lohnen den Start eines Prüfstands nicht. */
const MINDESTENS = 10;
/** Die echte Uhr: Viele Prüfstände stellen performance.now. */
const echteUhr = performance.now.bind(performance);
/**
 * Wird der Speicher knapp, auch nachdem aufgeräumt ist? Mancher Prüfstand hält fest, was er bei jedem Lauf baut (sparsam:
 * nach 500 Wiederholungen zwei Gigabyte). Er räumte danach nur noch auf, kam nicht zum Ende, und sein Ergebnis fehlte.
 * (heap_size_limit zählt den Platz für junge Objekte mit, je nach Node 48 bis 192 MB: Die Grenze gilt ab etwa 600 MB.)
 */
function speicherVoll() {
  const voll = () => {
    const h = getHeapStatistics();
    return h.used_heap_size > 0.7 * h.heap_size_limit;
  };
  if (!voll()) return false;
  setFlagsFromString('--expose-gc');
  runInNewContext('gc')();
  return voll();
}

const ABSCHNITT = /^(?:BlockStatement|For\w*Statement|WhileStatement|DoWhileStatement|IfStatement|LabeledStatement|TryStatement)$/;

/** Steht der Name n als eigenes Wort in t, und danach das, was `dann` beschreibt? */
const kommtVor = (t, n, dann = '(?![\\w$])') => new RegExp(`(?<![\\w$.])${n.replace(/\$/g, '\\$')}${dann}`).test(t);

/**
 * Der Quelltext eines Prüfstands, in dem jeder Abschnitt als Funktion an globalThis.__abschnitt geht. Die Zeilen bleiben,
 * wo sie sind. Das Urteil am Ende (process.exit) entfällt, danach kommen die Wiederholungen (globalThis.__wiederholen).
 * Ganz vorn erfährt globalThis.__beginn, was am Ende die Fehler zählt (fails, fehler …). zahl: wie viele Abschnitte es sind.
 */
export function zerlege(quelle) {
  const baum = espree.parse(quelle, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true });
  const text = (k) => quelle.slice(...k.range);
  const erklaert = (k) => /Declaration$/.test(k.type);
  const variablen = baum.body.filter((k) => k.type === 'VariableDeclaration').flatMap((k) => k.declarations);
  // das Urteil: if (fails) { … process.exit(1); }, process.exit(fails ? 1 : 0) oder process.exitCode = …
  const endet = (k) => /^(?:If|Expression)Statement$/.test(k.type) && /\bprocess\.exit(?:Code)?\b/.test(text(k));
  // … oder assert.equal(fehler.length, 0, …). Was darin die Fehler zählt; mit < stehen dort nur Fälle („zu wenige geprüft“)
  const urteil = baum.body.filter((k) => endet(k) || /^assert\.equal\(\w+\.length, 0\b/.test(text(k))).map((k) => quelle.slice(...(k.test ?? k).range)).join(' ');
  const zaehler = variablen.map((d) => d.id.name).filter((n) => n && kommtVor(urteil, n) && !kommtVor(urteil, n, ' <'));
  // was prüft: ok(…), check(…), assert, wer selbst einen Fehler zählt, und jede Funktion der obersten Ebene, die eins davon tut
  const funktionen = new Map();
  for (const k of baum.body) if (k.type === 'FunctionDeclaration') funktionen.set(k.id.name, text(k));
  for (const d of variablen) if (/FunctionExpression$/.test(d.init?.type)) funktionen.set(d.id.name, text(d.init));
  const pruefer = new Set(['ok', 'check', 'assert']);
  const prueftText = (t) => kommtVor(t, 'assert', '\\.\\w+\\(') || [...pruefer].some((n) => kommtVor(t, n, '\\('))
    || zaehler.some((n) => kommtVor(t, n, '(?:\\+\\+| \\+= |\\.push\\()'));
  for (let vorher = 0; vorher < pruefer.size; ) {
    vorher = pruefer.size;
    for (const [name, t] of funktionen) if (prueftText(t)) pruefer.add(name);
  }
  const prueft = (k) => prueftText(text(k));

  const teile = [];
  let bis = 0;
  let zahl = 0;
  const ersetze = (k, neu) => {
    teile.push(quelle.slice(bis, k.range[0]), neu);
    bis = k.range[1];
  };
  const geh = (koerper) => {
    for (const k of koerper) {
      if (erklaert(k)) continue;
      if (endet(k) && !prueft(k)) ersetze(k, `;${text(k).replace(/[^\n]/g, '')}`);
      else if (ABSCHNITT.test(k.type) && prueft(k)) {
        // (stellt die Klammer dazwischen etwas ein, etwa die Uhr, gehört alles darin zusammen)
        const innen = k.type === 'BlockStatement' ? k.body.filter((x) => !erklaert(x) && !/^console\.log\(/.test(text(x))) : [];
        if (innen.length >= 2 && innen.every((x) => ABSCHNITT.test(x.type) && prueft(x))) geh(k.body);
        else {
          zahl++;
          ersetze(k, `await globalThis.__abschnitt(${k.loc.start.line}, ${k.loc.end.line}, async () => { ${text(k)} });`);
        }
      }
    }
  };
  const anfang = baum.body[0]?.range[0] ?? 0;
  ersetze({ range: [anfang, anfang] }, `globalThis.__beginn(() => [${zaehler.map((n) => `() => ${n}`).join(', ')}]); `);
  geh(baum.body);
  return { text: `${teile.join('')}${quelle.slice(bis)}\nawait globalThis.__wiederholen();\n`, zahl, zaehler };
}

/**
 * Wie viele Sekunden jeder Prüfstand zum Wiederholen bekommt, wenn `rest` Sekunden auf so vielen Kernen übrig sind. `dauer`:
 * wie lange jeder braucht, wenn er einmal ganz läuft (das muss vorher hineinpassen). Reicht es nicht für alle, fallen die
 * längsten weg: Sie kämen ohnehin zu keiner Wiederholung.
 */
export function verteile(rest, kerne, dauer) {
  const liste = [...dauer].sort((a, b) => a[1] - b[1]);
  for (; liste.length; liste.pop()) {
    const ganz = liste.reduce((s, [, d]) => s + d, 0);
    const jeder = Math.min(rest - liste.at(-1)[1], (rest * Math.min(kerne, liste.length) - ganz) / liste.length);
    if (jeder >= MINDESTENS) return { namen: liste.map(([name]) => name), sekunden: Math.floor(jeder) };
  }
  return { namen: [], sekunden: 0 };
}

/**
 * Lässt die Abschnitte laufen: jeden einmal an seinem Platz (abschnitt), danach `sekunden` lang immer den mit der
 * wenigsten Zeit (wiederholen), jeden Lauf mit der nächsten Verschiebung ab k0.
 * zaehler: liest, was die Fehler zählt, eine Zahl oder eine Liste (zerlege). jetzt: erfährt vor jedem Lauf, welcher
 * Abschnitt mit welcher Verschiebung beginnt, und danach, dass er vorbei ist (von: 0). nur: allein der Abschnitt, der in
 * dieser Zeile beginnt. geaendert: die Bereiche [von, bis] der geänderten Zeilen.
 */
export function wiederholer(k0, melde, { uhr = echteUhr, zaehler = () => [], jetzt = () => {}, nur = 0, geaendert = [] } = {}) {
  const alle = [];
  const gezaehlt = []; // je Zähler, was in den Abschnitten dazukam
  // (was der Prüfstand erst weiter unten erklärt, zählt noch nichts)
  const stand = () => zaehler().map((lies) => {
    try {
      return lies();
    } catch {
      return 0;
    }
  });
  const zahl = (x) => Number(x?.length ?? x) || 0;
  const einmal = async (a) => {
    const k = k0 + a.laeufe++;
    jetzt({ k, von: a.von, bis: a.bis });
    verschiebeUm(k);
    const echt = { log: console.log, error: console.error, warn: console.warn };
    let was = null;
    const hoere = (...worte) => {
      const zeile = worte.join(' ').trim();
      if (/FEHLER|FAIL|✗|✘/.test(zeile)) was ??= zeile;
    };
    const vorher = stand().map(zahl);
    let geworfen = null;
    Object.assign(console, { log: hoere, error: hoere, warn: hoere });
    const beginn = uhr();
    try {
      await a.fn();
    } catch (e) {
      geworfen = `${e?.stack || e}`.split('\n').slice(0, 2).join(' ');
    } finally {
      Object.assign(console, echt);
    }
    a.ms += uhr() - beginn;
    jetzt({ k: k0, von: 0, bis: 0 });
    const nachher = stand();
    const mehr = nachher.filter((x, i) => zahl(x) > vorher[i]);
    nachher.forEach((x, i) => (gezaehlt[i] = (gezaehlt[i] ?? 0) + zahl(x) - vorher[i]));
    if (geworfen || mehr.length) {
      a.rot++;
      melde({ k, von: a.von, bis: a.bis, was: geworfen ?? was ?? `${mehr.find(Array.isArray)?.at(-1) ?? 'ohne Meldung'}` });
    }
  };
  return {
    /** Millisekunden in den Abschnitten bisher. */
    zeit: () => alle.reduce((s, a) => s + a.ms, 0),
    async abschnitt(von, bis, fn) {
      if (nur && von !== nur) return;
      const a = { von, bis, fn, laeufe: 0, ms: 0, rot: 0, geaendert: geaendert.some(([erste, letzte]) => erste <= bis && letzte >= von) };
      alle.push(a);
      await einmal(a);
    },
    /** Nach dem ersten Durchgang: Zählt der Prüfstand Fehler, die in keinem Abschnitt dazukamen, meldet es auch die. */
    ausserhalb() {
      // (läuft nur ein Abschnitt, fehlt dem, was danach kommt, was die übrigen gebaut und gezählt hätten: Am 23.12.2026 war
      // das bei 43 von 221 einzeln gelaufenen Abschnitten rot, und keiner dieser Prüfstände war es ganz)
      if (nur) return;
      const jetzt = stand().map(zahl);
      if (jetzt.some((n, i) => n > (gezaehlt[i] ?? 0))) melde({ k: k0, von: 0, bis: 0, was: 'außerhalb der Abschnitte' });
    },
    async wiederholen(sekunden) {
      const ende = uhr() + sekunden * 1000;
      const zeit = (a) => (a.geaendert ? a.ms / GEAENDERT : a.ms);
      while (!speicherVoll()) {
        const rest = ende - uhr();
        // (nur, was noch ganz hineinpasst, gerechnet mit dem, was er bisher im Mittel brauchte)
        const [a] = alle.filter((x) => x.laeufe < HOECHSTENS && x.rot < GENUG && x.ms / x.laeufe <= rest).sort((x, y) => zeit(x) - zeit(y));
        if (!a) break;
        await einmal(a);
      }
      return alle;
    },
  };
}

// --- als Vorspann eines Prüfstands -------------------------------------------------------------------------------------
if (process.env.RUETTEL_ABSCHNITTE && process.argv[1]) {
  const sekunden = Number(process.env.RUETTEL_ABSCHNITTE);
  const k0 = Math.max(1, Math.floor(Number(process.env.RUETTEL) || 0));
  const nur = Number(process.env.RUETTEL_ZEILE) || 0;
  const geaendert = JSON.parse(process.env.RUETTEL_GEAENDERT ?? '[]');
  // (ein Prüfstand, der selbst Node startet, soll sein Kind ganz gewöhnlich laufen lassen)
  for (const n of ['RUETTEL', 'RUETTEL_ABSCHNITTE', 'RUETTEL_ZEILE', 'RUETTEL_GEAENDERT', 'NODE_OPTIONS']) delete process.env[n];
  const ziel = pathToFileURL(process.argv[1]).href;
  registerHooks({
    load(url, kontext, weiter) {
      const modul = weiter(url, kontext);
      return url === ziel ? { ...modul, source: zerlege(String(modul.source instanceof Uint8Array ? Buffer.from(modul.source) : modul.source)).text } : modul;
    },
  });
  // (jede Meldung sofort: Bleibt ein Abschnitt hängen, beendet ihn tools/ruettel.mjs von außen. Was er davor fand, gilt, und
  // wo er hing, steht in der letzten Zeile „jetzt“. Nicht mit process.stdout.write: Liest gerade keiner und das Rohr ist
  // voll, landet die Zeile und jede danach in einem Puffer, der sich erst in einer Pause leert. Hier folgt aber Lauf auf
  // Lauf, und process.exit verwirft ihn. Gefunden von Codex, 23.12.2026. Jetzt wartet der Lauf, bis wieder Platz ist)
  const schlaf = new Int32Array(new SharedArrayBuffer(4));
  const schreib = (zeile) => {
    for (let rest = Buffer.from(zeile); rest.length; ) {
      try {
        rest = rest.subarray(writeSync(1, rest));
      } catch (e) {
        if (e.code !== 'EAGAIN') throw e;
        Atomics.wait(schlaf, 0, 0, 1);
      }
    }
  };
  let zaehler = () => [];
  let beginn = 0;
  const w = wiederholer(k0, (r) => schreib(`rot ${JSON.stringify(r)}\n`), {
    zaehler: () => zaehler(), jetzt: (r) => schreib(`jetzt ${JSON.stringify(r)}\n`), nur, geaendert,
  });
  globalThis.__beginn = (z) => {
    zaehler = z;
    beginn = echteUhr();
  };
  globalThis.__abschnitt = w.abschnitt;
  globalThis.__wiederholen = async () => {
    w.ausserhalb();
    // (die Abschnitte bekommen den Teil der Zeit, den sie im ersten Durchgang brauchten; der Rest bleibt für ganze Läufe)
    const alle = await w.wiederholen(sekunden * w.zeit() / (echteUhr() - beginn));
    schreib(`fertig ${JSON.stringify(alle.map((a) => [a.von, a.laeufe, +a.geaendert]))}\n`);
    process.exit(0);
  };
}

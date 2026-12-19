// Prüfstand tools/lib/langsam.mjs (Browser-Proben mit seltenen Bildern): Das Init-Skript bremseBilder lässt die Seite nur
// seltener Bilder bekommen – sonst sieht sie nichts anders. Was es an window ersetzt, ersetzt es mit seinem Gegenstück:
// Ein abgesagtes Bild kommt nicht, eine Schleife, die sich absagt, steht. (Code-Audit 11 R19-D2, 19.12.2026: Es ersetzte
// nur requestAnimationFrame und gab die Nummer eines Zeitgebers zurück; cancelAnimationFrame lief ins Leere – die
// Schleife der Karte, mapscreen.js stop, lief in jeder Probe mit langsam.mjs nach dem Schließen weiter, je Öffnen eine
// mehr.) Ohne Browser: an einem nachgebauten window mit Spieluhr.
//   node tools/langsam-test.mjs
import { bremseBilder } from './lib/langsam.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// was eine Seite bestellen und wieder absagen kann
const PAARE = [
  ['requestAnimationFrame', 'cancelAnimationFrame'],
  ['setTimeout', 'clearTimeout'],
  ['setInterval', 'clearInterval'],
  ['requestIdleCallback', 'cancelIdleCallback'],
  ['requestVideoFrameCallback', 'cancelVideoFrameCallback'],
];

/** Ein window mit Spieluhr: Zeitgeber und Bilder (alle 16 ms) laufen nur mit vor(ms). */
function welt() {
  let uhr = 0;
  let nr = 0;
  const zeitgeber = new Map();
  const bilder = new Map();
  let naechstesBild = 16;
  const win = {
    setTimeout: (f, ms = 0) => (zeitgeber.set(++nr, { at: uhr + ms, f }), nr),
    clearTimeout: (id) => zeitgeber.delete(id),
    setInterval: () => 0,
    clearInterval() {},
    requestIdleCallback: () => 0,
    cancelIdleCallback() {},
    requestVideoFrameCallback: () => 0,
    cancelVideoFrameCallback() {},
    requestAnimationFrame: (f) => (bilder.set(++nr, f), nr),
    cancelAnimationFrame: (id) => bilder.delete(id),
  };
  const vor = (ms) => {
    const ende = uhr + ms;
    for (;;) {
      const t = [...zeitgeber.entries()].sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      const z = t && t[1].at <= ende ? t[1].at : Infinity;
      if (naechstesBild <= ende && naechstesBild <= z) {
        uhr = naechstesBild;
        naechstesBild += 16;
        const jetzt = [...bilder.entries()];
        bilder.clear();
        for (const [, f] of jetzt) f(uhr);
        continue;
      }
      if (z === Infinity) break;
      uhr = z;
      zeitgeber.delete(t[0]);
      t[1].f();
    }
    uhr = ende;
  };
  return { win, vor, uhr: () => uhr };
}

/** bremseBilder(ms) im window w ausführen (die Seite sieht window und die Zeitgeber als globale Namen). */
function bremsen(w, ms) {
  const alt = { window: globalThis.window, st: globalThis.setTimeout, ct: globalThis.clearTimeout };
  const vorher = Object.fromEntries(Object.entries(w.win));
  globalThis.window = w.win;
  globalThis.setTimeout = (...a) => w.win.setTimeout(...a);
  globalThis.clearTimeout = (...a) => w.win.clearTimeout(...a);
  try {
    bremseBilder(ms);
  } finally {
    // (die Zeitgeber bleiben die der Welt: Das Skript ruft sie auch später über die globalen Namen)
    globalThis.window = alt.window;
  }
  const zurueck = () => Object.assign(globalThis, { setTimeout: alt.st, clearTimeout: alt.ct });
  return { ersetzt: Object.keys(vorher).filter((k) => w.win[k] !== vorher[k]), zurueck };
}

const MS = 1200;
{
  const w = welt();
  const { ersetzt, zurueck } = bremsen(w, MS);
  try {
    ok(ersetzt.includes('requestAnimationFrame'), 'bremseBilder ersetzt requestAnimationFrame nicht – die Proben bekämen so viele Bilder wie sonst');
    // jedes Paar ganz oder gar nicht
    for (const [hin, weg] of PAARE) {
      ok(ersetzt.includes(hin) === ersetzt.includes(weg), `bremseBilder ersetzt ${ersetzt.includes(hin) ? hin : weg} ohne ${ersetzt.includes(hin) ? weg : hin}`);
    }
    const { win, vor } = w;
    // ein Bild kommt, aber erst nach MS, mit der Zeit des Bilds
    let kam = null;
    const a = win.requestAnimationFrame((t) => (kam = t));
    vor(MS - 1);
    ok(kam === null, `Ein Bild kam vor ${MS} ms`);
    vor(40);
    ok(typeof kam === 'number' && kam >= MS, `Ein Bild kam nicht nach ${MS} ms (${kam})`);
    // Nummern: verschieden und nie 0 (0 heißt in den Seiten „keins bestellt“, mapscreen.js)
    const ids = [a, win.requestAnimationFrame(() => {}), win.requestAnimationFrame(() => {})];
    ok(ids.every((i) => typeof i === 'number' && i > 0) && new Set(ids).size === ids.length, `Nummern der Bilder: ${ids.join(', ')}`);
    vor(MS + 40);
    // abgesagt, solange es wartet: kommt nicht
    let lief = 0;
    win.cancelAnimationFrame(win.requestAnimationFrame(() => lief++));
    vor(MS + 40);
    ok(lief === 0, 'Ein Bild, das während der Wartezeit abgesagt wurde, kam doch');
    // abgesagt, nachdem die Wartezeit um ist, aber vor dem Bild: kommt nicht
    const b = win.requestAnimationFrame(() => lief++);
    vor(MS);
    win.cancelAnimationFrame(b);
    vor(40);
    ok(lief === 0, 'Ein Bild, das nach der Wartezeit und vor dem Bild abgesagt wurde, kam doch');
    // absagen, was schon kam oder nie bestellt war: nichts
    win.cancelAnimationFrame(a);
    win.cancelAnimationFrame(9999);
    // eine Schleife wie die der Karte (mapscreen.js frame/stop): Nach stop steht sie, auch nach erneutem Start nur eine
    let n = 0;
    const karte = { raf: 0 };
    const frame = () => {
      n++;
      karte.raf = win.requestAnimationFrame(frame);
    };
    const stop = () => {
      win.cancelAnimationFrame(karte.raf);
      karte.raf = 0;
    };
    for (let i = 0; i < 3; i++) {
      karte.raf = win.requestAnimationFrame(frame);
      vor(3 * MS + 100);
      stop();
    }
    const bei = n;
    vor(5 * MS);
    ok(n === bei, `Die Schleife der Karte läuft nach stop weiter: ${n - bei} Bilder in ${5 * MS} ms`);
    karte.raf = win.requestAnimationFrame(frame);
    const s0 = n;
    vor(4 * MS + 100);
    ok(n - s0 === 4, `Eine Schleife nach dreimal Öffnen und Schließen: ${n - s0} Bilder in ${4 * MS + 100} ms, erwartet 4`);
  } finally {
    zurueck();
  }
}

console.log(`langsam-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);

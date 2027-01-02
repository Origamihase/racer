// Der Lader in docs/index.html, der game.js holt: Reißt die Verbindung dabei ab, versucht er es selbst noch einmal und sagt
// sonst, was hilft. node tools/lader-test.mjs
//
// Anlass (Audit 11, R84-A213, 2.1.2027): game.js ist gepackt fast 5 MB groß. Riss die Verbindung dabei ab, stand auf dem
// Ladebild für immer „Das Spiel konnte nicht geladen werden (game.js fehlt).“ Firefox meldet ein abgerissenes Skript sogar als
// geladen und kann es dann nicht lesen; dort riet das Ladebild, den Browser auf den neuesten Stand zu bringen (im echten
// Firefox 162 und in Chromium nachgestellt, mit einem Server, der mitten in der Datei auflegt).
//
// Riss style.css ab, lief das Spiel sogar an, aber ohne jede Gestaltung: Alles stand als Text untereinander.
//
// Hier läuft das echte Skript der Seite in einer nachgebauten: Uhr, Zeitgeber, Ereignisse und ein Netz, das nach Plan
// - abreißt (error), wie Chrome und Safari es melden,
// - ein unlesbares Skript liefert (load ohne ma:run): abgerissen in Firefox, oder ein zu alter Browser,
// - ein Skript liefert, das gleich wirft (ma:run ohne ma:main),
// - oder das Spiel (ma:run und ma:main).
// Ein abgerissenes style.css melden beide Browser mit error, und keine seiner Regeln gilt (so gemessen).
import { readFileSync } from 'node:fs';

let fehler = 0;
let n = 0;
const ok = (gut, was) => {
  n++;
  if (gut) return;
  fehler++;
  if (fehler <= 20) console.log('FEHLER:', was);
};

const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
const skripte = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.includes("s.src = 'game.js'"));
ok(skripte.length === 1, `index.html: ${skripte.length} Skripte holen game.js, erwartet eins`);
const ANFANG = (html.match(/class="load-status"[^>]*>([^<]+)</) || [])[1];
ok(!!ANFANG, 'index.html: das Ladebild hat keinen Text');
const STIL = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8').split('}')[0]; // der erste Block: :root
// wie die CI: die Nummer des Stands hinter dem Namen (Prüfstand ci-test)
const LADER = skripte[0].replace("s.src = 'game.js';", "s.src = 'game.js?v=probe';");

/**
 * Eine Seite: netz(nr) sagt, was die nr-te Anfrage nach game.js liefert und nach wie vielen ms ({ was, ms }), stil(nr), ob
 * die nr-te Anfrage nach style.css ankommt (die erste stellt die Seite selbst, bevor der Lader läuft).
 */
function seite({ netz, stil = () => true, protokoll = 'https:', sichtbar = true }) {
  let t = 0;
  let nr = 0;
  const wartend = [];
  const marken = [];
  const hoerer = { seite: {}, dokument: {} };
  const feld = { textContent: ANFANG, attr: {}, setAttribute: (k, v) => (feld.attr[k] = v), getAttribute: (k) => feld.attr[k] ?? null, removeAttribute: (k) => delete feld.attr[k] };
  const S = { feld, marken, anfragen: [], offen: 0, hoechstens: 0, stile: 1, gestaltet: stil(1), nackt: false };
  const spaeter = (fn, ms) => wartend.push({ fn, t: t + ms, nr: nr++ });
  // das Blatt der Seite: wird es durch eine Kopie ersetzt, holt der Browser style.css neu
  let blatt = null;
  const neuesBlatt = () => ({
    cloneNode: neuesBlatt,
    parentNode: {
      replaceChild: (neu, alt) => {
        ok(alt === blatt, 'ersetzt wird ein Blatt, das nicht mehr in der Seite steht');
        blatt = neu;
        S.offen++;
        S.hoechstens = Math.max(S.hoechstens, S.offen);
        const da = stil(++S.stile);
        spaeter(() => {
          S.offen--;
          if (da) S.gestaltet = true;
          (da ? neu.onload : neu.onerror)();
        }, 150);
      },
    },
  });
  blatt = neuesBlatt();
  const document = {
    visibilityState: sichtbar ? 'visible' : 'hidden',
    documentElement: {},
    querySelector: (s) => (s === '.load-status' ? feld : s === 'link[rel="stylesheet"]' ? blatt : null),
    createElement: () => ({}),
    addEventListener: (e, fn) => (hoerer.dokument[e] = [...(hoerer.dokument[e] || []), fn]),
    body: {
      appendChild: (s) => {
        S.anfragen.push({ t, src: s.src });
        if (!S.gestaltet) S.nackt = true;
        S.offen++;
        S.hoechstens = Math.max(S.hoechstens, S.offen);
        const { was, ms = 200 } = netz(S.anfragen.length);
        if (was === 'hängt') return;
        spaeter(() => {
          S.offen--;
          if (was === 'reißt ab') return s.onerror();
          if (was !== 'unlesbar') marken.push('ma:run');
          if (was === 'meldet') feld.attr['data-fehler'] = '1';
          if (was === 'meldet') feld.textContent = 'aus dem Fehlerkasten';
          if (was === 'läuft') marken.push('ma:main');
          s.onload();
        }, ms);
      },
    },
  };
  const performance = { mark: (m) => marken.push(m), getEntriesByName: (m) => marken.filter((x) => x === m) };
  const self = { performance };
  new Function('document', 'self', 'performance', 'getComputedStyle', 'requestAnimationFrame', 'setTimeout', 'addEventListener', 'location', LADER)(
    document,
    self,
    performance,
    () => ({ getPropertyValue: (name) => (S.gestaltet && STIL.includes(`\n  ${name}:`) ? 'da' : '') }),
    (fn) => sichtbar && spaeter(fn, 16),
    spaeter,
    (e, fn) => (hoerer.seite[e] = [...(hoerer.seite[e] || []), fn]),
    { protocol: protokoll },
  );
  S.bis = (ziel) => {
    for (;;) {
      wartend.sort((a, b) => a.t - b.t || a.nr - b.nr);
      if (!wartend.length || wartend[0].t > ziel) break;
      const w = wartend.shift();
      t = w.t;
      w.fn();
    }
    t = ziel;
  };
  S.netzDa = () => (hoerer.seite.online || []).forEach((fn) => fn());
  S.tab = (da) => {
    document.visibilityState = da ? 'visible' : 'hidden';
    (hoerer.dokument.visibilitychange || []).forEach((fn) => fn());
  };
  S.fehler = () => !!feld.attr['data-fehler'];
  S.laeuft = () => marken.includes('ma:main');
  return S;
}
const nach = (...folge) => (nr) => ({ was: folge[Math.min(nr, folge.length) - 1] });

// --- alles gut: eine Anfrage, das Ladebild bleibt, wie es ist
{
  const s = seite({ netz: nach('läuft') });
  s.bis(60000);
  ok(s.anfragen.length === 1 && s.laeuft() && !s.fehler() && s.feld.textContent === ANFANG, `gutes Netz: ${s.anfragen.length} Anfragen, „${s.feld.textContent}“`);
  ok(s.anfragen[0].src === 'game.js?v=probe', `geholt wird ${s.anfragen[0].src}, nicht die Datei mit der Nummer ihres Stands`);
  s.netzDa();
  s.tab(false);
  s.bis(120000);
  ok(s.anfragen.length === 1, 'das Spiel läuft, und der Lader holt es noch einmal');
}
// --- ein Abriss, dann geht es: Es sagt, was los ist, und danach steht wieder der Text des Ladebilds
for (const [was, oft] of [['reißt ab', 1], ['reißt ab', 2], ['reißt ab', 3], ['unlesbar', 1], ['unlesbar', 2]]) {
  const s = seite({ netz: nach(...Array(oft).fill(was), 'läuft') });
  s.bis(400);
  ok(/Verbindung/.test(s.feld.textContent) && !s.fehler(), `${was}: Das Ladebild sagt „${s.feld.textContent}“`);
  s.bis(60000);
  ok(s.laeuft() && s.anfragen.length === oft + 1 && !s.fehler() && s.feld.textContent === ANFANG, `${oft}-mal ${was}, dann gut: läuft ${s.laeuft()}, ${s.anfragen.length} Anfragen, „${s.feld.textContent}“`);
  ok(s.anfragen.every((a) => a.src === 'game.js?v=probe'), 'ein neuer Versuch holt eine andere Datei');
  ok(s.anfragen.every((a, i) => !i || a.t - s.anfragen[i - 1].t >= 2000), 'ein neuer Versuch kommt ohne Pause');
}
// --- style.css reißt ab: Das Spiel kommt erst, wenn die Seite wieder gestaltet ist, auch wenn danach noch game.js abreißt
for (const [blatt, oft] of [[1, 0], [2, 0], [3, 0], [1, 1], [2, 2]]) {
  const s = seite({ netz: nach(...Array(oft).fill('reißt ab'), 'läuft'), stil: (nr) => nr > blatt });
  s.bis(60000);
  ok(s.laeuft() && !s.nackt && s.gestaltet && !s.fehler() && s.feld.textContent === ANFANG, `style.css ${blatt}-mal ab, game.js ${oft}-mal: läuft ${s.laeuft()}, ${s.nackt ? 'ohne Gestaltung, ' : ''}„${s.feld.textContent}“`);
  ok(s.stile === blatt + 1 && s.anfragen.length === oft + 1, `style.css ${blatt}-mal ab, game.js ${oft}-mal: ${s.stile} und ${s.anfragen.length} Anfragen`);
}
{
  let da = false;
  const s = seite({ netz: nach('läuft'), stil: () => da });
  s.bis(20000);
  ok(s.fehler() && /Internetverbindung/.test(s.feld.textContent) && !s.anfragen.length, `style.css kommt nie: ${s.anfragen.length} Anfragen nach game.js, „${s.feld.textContent}“`);
  da = true;
  s.netzDa();
  s.bis(30000);
  ok(s.laeuft() && !s.nackt && !s.fehler(), `style.css kommt wieder: läuft ${s.laeuft()}`);
  // von der eigenen Platte fragt der Lader nicht nach der Gestaltung
  const p = seite({ netz: nach('läuft'), stil: () => false, protokoll: 'file:' });
  p.bis(1000);
  ok(p.laeuft() && p.stile === 1, 'von der Platte geöffnet, holt der Lader style.css neu');
}
// --- das Netz bleibt weg: nach spätestens 20 s sagt das Ladebild, was hilft, und kommt das Netz wieder, lädt es von selbst
{
  let da = false;
  const s = seite({ netz: () => ({ was: da ? 'läuft' : 'reißt ab' }) });
  s.bis(20000);
  ok(s.fehler() && /Internetverbindung/.test(s.feld.textContent) && /neu laden/.test(s.feld.textContent), `ohne Netz: „${s.feld.textContent}“`);
  ok(s.anfragen.length === 4, `ohne Netz: ${s.anfragen.length} Anfragen, erwartet 4`);
  const vorher = s.anfragen.length;
  s.bis(300000);
  ok(s.anfragen.length === vorher, 'ohne Netz fragt der Lader endlos weiter');
  da = true;
  s.netzDa();
  s.bis(310000);
  ok(s.laeuft() && !s.fehler() && s.feld.textContent === ANFANG, `das Netz ist wieder da: läuft ${s.laeuft()}, „${s.feld.textContent}“`);
}
// --- der Browser ist zu alt: nach spätestens 10 s der Rat, ihn zu erneuern. Hat das Skript schon begonnen, läuft es kein
// zweites Mal, und was der Fehlerkasten gemeldet hat, bleibt stehen
{
  const s = seite({ netz: nach('unlesbar') });
  s.bis(10000);
  ok(s.fehler() && /startet in diesem Browser nicht/.test(s.feld.textContent), `zu alter Browser: „${s.feld.textContent}“`);
  s.netzDa();
  s.bis(60000);
  ok(s.anfragen.length === 3, `zu alter Browser: ${s.anfragen.length} Anfragen, erwartet 3`);
  const w = seite({ netz: nach('wirft') });
  w.bis(400);
  ok(w.fehler() && /startet in diesem Browser nicht/.test(w.feld.textContent), `das Skript wirft: „${w.feld.textContent}“`);
  w.bis(60000);
  ok(w.anfragen.length === 1, `das Skript hat schon begonnen und läuft ${w.anfragen.length}-mal`);
  const m = seite({ netz: nach('meldet') });
  m.bis(60000);
  ok(m.anfragen.length === 1 && m.feld.textContent === 'aus dem Fehlerkasten', `der Lader überschreibt den Fehlerkasten: „${m.feld.textContent}“`);
}
// --- von der eigenen Platte (file:): Dort fehlt die Datei wirklich, sie entsteht erst mit npm run build
{
  const s = seite({ netz: nach('reißt ab'), protokoll: 'file:' });
  s.bis(400);
  ok(s.fehler() && /game\.js fehlt/.test(s.feld.textContent), `Datei fehlt: „${s.feld.textContent}“`);
  s.bis(60000);
  ok(s.anfragen.length === 1, `Datei fehlt: ${s.anfragen.length} Anfragen`);
  const u = seite({ netz: nach('unlesbar'), protokoll: 'file:' });
  u.bis(400);
  ok(u.fehler() && /startet in diesem Browser nicht/.test(u.feld.textContent), `Datei unlesbar: „${u.feld.textContent}“`);
}
// --- im Hintergrund geöffnet: lädt gleich; ein Tabwechsel in der Wartezeit versucht es sofort
{
  const s = seite({ netz: nach('reißt ab', 'läuft'), sichtbar: false });
  ok(s.anfragen.length === 1, 'im Hintergrund geöffnet, lädt die Seite nicht gleich');
  s.bis(500);
  s.tab(true);
  s.tab(false);
  ok(s.anfragen.length === 2, 'ein verdeckter Tab wartet mit dem neuen Versuch');
  s.bis(60000);
  ok(s.laeuft() && s.anfragen.length === 2, `verdeckter Tab: ${s.anfragen.length} Anfragen`);
}
// --- gewürfelt: nie zwei Anfragen zugleich, nie noch eine nach dem Start, und am Ende läuft es oder es steht da, was hilft
let keim = 20270102;
const zufall = () => (keim = (Math.imul(keim, 48271) + 11) & 0x7fffffff) / 0x80000000;
for (let i = 0; i < 4000; i++) {
  const arten = ['reißt ab', 'reißt ab', 'unlesbar', 'läuft', 'läuft', 'wirft'];
  const heil = zufall() < 0.6;
  const s = seite({ netz: () => ({ was: arten[Math.floor(zufall() * arten.length)], ms: 20 + zufall() * 9000 }), stil: () => heil || zufall() < 0.5, sichtbar: zufall() < 0.8 });
  let t = 0;
  let anfragenBeimStart = null;
  for (let k = 0; k < 12; k++) {
    t += zufall() * 4000;
    s.bis(t);
    if (s.laeuft() && anfragenBeimStart === null) anfragenBeimStart = s.anfragen.length;
    const z = zufall();
    if (z < 0.25) s.netzDa();
    else if (z < 0.4) s.tab(false);
    else if (z < 0.55) s.tab(true);
  }
  s.bis(t + 120000);
  if (s.laeuft() && anfragenBeimStart === null) anfragenBeimStart = s.anfragen.length;
  ok(s.hoechstens <= 1, `Lauf ${i}: ${s.hoechstens} Anfragen zugleich`);
  ok(!s.nackt, `Lauf ${i}: Das Spiel kommt ohne Gestaltung`);
  ok(anfragenBeimStart === null || s.anfragen.length === anfragenBeimStart, `Lauf ${i}: Das Spiel läuft und wird noch einmal geholt`);
  ok(s.laeuft() ? !s.fehler() : s.fehler(), `Lauf ${i}: weder Spiel noch Meldung, „${s.feld.textContent}“`);
}

if (fehler) {
  console.log(`lader-test: ${fehler} von ${n} Prüfungen rot`);
  process.exit(1);
}
console.log(`lader-test: alles grün (${n} Prüfungen, 4000 gewürfelte Ladezeiten)`);

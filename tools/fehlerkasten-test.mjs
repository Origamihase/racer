// Kein catch-Block im Spiel schluckt einen Fehler still (Code-Audit 8, Befund UT-7, 16.12.2026): node tools/fehlerkasten-test.mjs
//
// Anlass: safeScreen (src/main.js) fing jeden Fehler des Mittelbildschirms ab und zeigte die Werte des Titels (voller
// Akku, 10:00, 17 °C) – ohne Zeile im Fehlerkasten (src/ui/errorbox.js, Audit 3, Befund 5) und ohne Meldung in der
// Konsole. Der Spieler sah nur falsche Werte, und keine Testfahrt bemerkte den Fehler.
// Die Klasse: ein catch-Block, der einen Fehler still verschluckt. Diese Prüfung liest jeden catch-Block in src/
// (espree): Er meldet den Fehler (reportError, console.…), wirft ihn weiter (throw) – oder steht in STILL mit dem Grund,
// warum Schweigen dort richtig ist. Fast immer ist es eine Schnittstelle des Browsers, die fehlen oder verweigern darf
// (Speicher, Sprache, Vollbild, Rütteln …). Ein neuer stiller catch-Block fällt hier durch, bis jemand entscheidet:
// melden oder mit Grund in STILL. (Versprechen mit .catch(…) prüft sie nicht: Im Spiel gehören alle zu Schnittstellen
// des Browsers – play, suspend, resume, Vollbild, Rütteln –, und ein unbehandeltes meldet errorbox.js selbst.)
import { readFileSync } from 'node:fs';
import * as espree from 'espree';
import { dateien } from './lib/quelltexte.mjs';
import { Knoten } from './lib/fakedom.mjs';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

/**
 * Stille catch-Blöcke mit Grund: [Datei, Kennung, Grund]. Die Kennung ist ein Stück des try-Blocks (Leerraum zu einem
 * Zeichen zusammengezogen) und trifft in ihrer Datei genau einen. Mit * markiert: Der try-Block umschließt auch Code des
 * Spiels, dessen Fehler dort ebenso verschwänden – offen, siehe Bericht des Code-Audits 8 (fix-spiel-ui.md).
 */
const STILL = [
  ['src/audio.js', 'this.wololoEl = this.makeClip()', 'Browser: ohne <audio> bleibt das Wololo stumm'],
  ['src/audio.js', '{ el.currentTime = 0; }', 'Browser: Klang noch nicht geladen, er beginnt ohnehin vorn'],
  ['src/audio.js', 'this.ctx?.close?.()', 'Browser: ein halb aufgebauter Audio-Kontext ist schon zu; der Fehler davor ist gemeldet (Audit 11, B3)'],
  ['src/input.js', '{ return navigator.getGamepads?.() ?? []; }', 'Browser: Eine Einbettung darf das Gamepad sperren. Wie bei fehlender API bleiben Tastatur und Touch spielbar. menues-test prüft Ausfall und Rückkehr.'],
  ['src/input.js', 'vibrationActuator', 'Browser: Rütteln ist Beiwerk'],
  ['src/lesbar.js', "c.getContext('2d', { willReadFrequently: true })", 'Browser: ohne Leinwand ist auch keine lesbar – sie gilt als gesperrt, und niemand liest Farben zurück'],
  ['src/main/aufwaermen.js', 'renderer.compile(compScene, compCam)', 'Aufwärmen ist Beiwerk: Was hier nicht übersetzt, übersetzt das erste Bild, und ein Fehler dort geht an reportError (frame)'],
  ['src/main/bild.js', 'canvas.toBlob(', 'Browser: kein Bild aus der Zeichenfläche, das Album zeichnet seine Karte'],
  ['src/main/bild.js', 'const url = canvas.toDataURL(type, q);', 'Browser: kein Bild aus der Zeichenfläche (sofort, beim Verlassen der Seite), das Album zeichnet seine Karte'],
  ['src/map/warp.js', "getContext('webgl2', opt)", '* Browser: ohne WebGL zeichnet die Karte ohne Warp (der try-Block umschließt auch new Warp)'],
  ['src/radio.js', '{ el.currentTime = 0; }', 'Browser: Lied noch nicht geladen'],
  ['src/radio.js', '{ this.el.currentTime = 0; }', 'Browser: Lied noch nicht geladen'],
  ['src/save.js', 'localStorage.setItem(key, raw);', 'Speicher voll: erst weichen Bilder (trimPictures), dann sagt der Titel, dass keine Kopie gesichert ist (saveRescued, key null)'],
  ['src/save.js', 'return localStorage.getItem(key);', 'Speicher gesperrt: keine Kopie eines unlesbaren Spielstands zu lesen'],
  ['src/save.js', 'return localStorage.getItem(KEY);', 'Speicher gesperrt: kein Spielstand zu lesen (savedText null), das Spiel beginnt mit dem Standard'],
  ['src/save.js', 'const parsed = JSON.parse(raw);', 'Spielstand unlesbar: parseSave gibt null, loadSave sichert ihn unter BROKEN_KEY, der Titel sagt es (saveRescued)'],
  ['src/save.js', 'localStorage.getItem(PIC_KEY)', 'Speicher gesperrt: keine Fotos überschreiben, das Album zeichnet die Karten'],
  ['src/save.js', "JSON.parse(text || '{}')", 'Beschädigte Bildersammlung: Platz für neue Fotos, für frühere Folgen zeichnet das Album die Karten'],
  ['src/save.js', 'return pics.has(n);', 'Speicher voll: Die ältesten Bilder weichen'],
  ['src/save.js', 'else localStorage.removeItem(PIC_KEY)', 'Speicher gesperrt oder voll: Bilder bleiben, wie sie sind'],
  ['src/save.js', 'localStorage.setItem(KEY, json)', 'Speicher voll: erst weichen Bilder (trimPictures), dann gibt storeSave false zurück'],
  ['src/save.js', '{ localStorage.removeItem(PIC_KEY); }', 'Speicher gesperrt: keine Bilder zu löschen (resetSave)'],
  ['src/speech.js', 'window.speechSynthesis.cancel()', 'Browser: Sprachausgabe verweigert'],
  ['src/speech.js', 'new SpeechSynthesisUtterance(gesagt)', '* Browser: ohne Stimme weiter als Untertitel (der try-Block umschließt auch pickVoice, pitchFor, arm)'],
  ['src/speech.js', "new SpeechSynthesisUtterance('')", 'Browser: Sprachausgabe verweigert die Freigabe (unlock) – die nächste Geste versucht es wieder'],
  ['src/ui/drive-hint.js', 'localStorage.getItem(SEEN)', 'Speicher gesperrt (privates Fenster): einmal je Sitzung'],
  ['src/ui/first-tips.js', 'return localStorage.getItem(KEY)', 'Speicher gesperrt: Tipps gelten für die Sitzung, gespeicherte Tipps bleiben erhalten'],
  ['src/ui/first-tips.js', 'localStorage.setItem(KEY, tips.stored)', 'Speicher gesperrt: Tipps nur für diese Sitzung'],
  ['src/ui/fullscreen.js', 'requestFullscreen', 'Browser: Vollbild verweigert'],
  ['src/ui/mapscreen.js', 'trip.reach().km', '* Karte: ist der Weg nicht zu rechnen, fehlt nur die Zeile „Weg“ (der try-Block umschließt die Wegberechnung des Spiels; ohne Weg steht dort „Kein Weg“)'],
  ['src/ui/touch.js', 'z.setPointerCapture(e.pointerId)', 'Browser: ältere ohne setPointerCapture'],
  ['src/ui/touch.js', 'b.setPointerCapture(e.pointerId)', 'Browser: ältere ohne setPointerCapture'],
];
// (zwei Stellen in touch.js mit demselben try-Block: Die Kennung zählt dort zweimal)
const ANZAHL = { 'src/ui/touch.js|b.setPointerCapture(e.pointerId)': 2 };

function walk(n, f) {
  if (!n || typeof n.type !== 'string') return;
  f(n);
  for (const k in n) {
    const v = n[k];
    if (Array.isArray(v)) v.forEach((c) => walk(c, f));
    else if (v && typeof v.type === 'string') walk(v, f);
  }
}

/** Meldet der catch-Block den Fehler (reportError, console.…) oder wirft er ihn weiter? */
function meldet(handler) {
  let ja = false;
  walk(handler.body, (n) => {
    if (n.type === 'ThrowStatement') ja = true;
    if (n.type === 'CallExpression') {
      const c = n.callee;
      if (c.type === 'Identifier' && c.name === 'reportError') ja = true;
      if (c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'console') ja = true;
    }
  });
  return ja;
}

/** Alle catch-Blöcke einer Quelle: [{ zeile, still, versuch (der try-Block, Leerraum zusammengezogen) }] */
function catchBloecke(code) {
  const ast = espree.parse(code, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true });
  const out = [];
  walk(ast, (n) => {
    if (n.type !== 'TryStatement' || !n.handler) return;
    out.push({ zeile: n.handler.loc.start.line, still: !meldet(n.handler), versuch: code.slice(n.block.range[0], n.block.range[1]).replace(/\s+/g, ' ') });
  });
  return out;
}

/** Stille catch-Blöcke ohne Eintrag in STILL (und Einträge, die nicht genau so oft treffen wie erwartet). */
function pruefeDateien(quellen) {
  const fremd = [];
  const treffer = new Map();
  let alle = 0;
  let stille = 0;
  for (const [datei, code] of quellen) {
    for (const b of catchBloecke(code)) {
      alle++;
      if (!b.still) continue;
      stille++;
      const passt = STILL.filter(([d, k]) => d === datei && b.versuch.includes(k));
      if (passt.length !== 1) fremd.push(`${datei}:${b.zeile} ${passt.length ? `trifft ${passt.length} Einträge in STILL` : 'schluckt den Fehler still'}: try ${b.versuch.slice(0, 90)}…`);
      for (const [d, k] of passt) treffer.set(d + '|' + k, (treffer.get(d + '|' + k) || 0) + 1);
    }
  }
  return { fremd, treffer, alle, stille };
}

// ---------- 1. die Regel selbst ----------
{
  const b = (code) => catchBloecke(code)[0];
  // der Fehler vom 16.12.2026: safeScreen vor der Korrektur
  ok(b('try { st = game.running || game.over ? game.screenState() : idleScreen(); } catch (e) { st = idleScreen(); }').still, 'Regel: der stille Ersatz von safeScreen (Audit 8, UT-7) gilt als gemeldet');
  ok(!b("try { x(); } catch (e) { reportError(e, 'Bildschirm'); y = 1; }").still, 'Regel: reportError gilt nicht als Meldung');
  ok(!b("try { x(); } catch (e) { console.warn('kaputt', e); }").still, 'Regel: console.warn gilt nicht als Meldung');
  ok(!b('try { x(); } catch (e) { if (e !== PAUSE) throw e; y = null; }').still, 'Regel: Weiterwerfen gilt nicht als Meldung');
  ok(b('try { x(); } catch {}').still && b('try { x(); } catch (e) { /* egal */ }').still, 'Regel: ein leerer catch-Block gilt als gemeldet');
  ok(!b("try { x(); } catch (e) { setTimeout(() => reportError(e, 'Später')); }").still, 'Regel: reportError in einem Rückruf gilt nicht als Meldung');
  // ein neuer stiller Block in einer Datei mit Einträgen: fällt durch, auch neben bekannten
  const neu = pruefeDateien([['src/radio.js', 'try { el.currentTime = 0; } catch {}\ntry { this.el.currentTime = 0; } catch {}\ntry { tune(); } catch {}']]);
  ok(neu.fremd.length === 1 && /src\/radio\.js:3 schluckt/.test(neu.fremd[0]), `Regel: ein neuer stiller catch-Block neben bekannten fällt nicht auf (${neu.fremd.join(' | ')})`);
  // die Kennung gilt nur in ihrer Datei
  ok(pruefeDateien([['src/game/game.js', 'try { el.currentTime = 0; } catch {}']]).fremd.length === 1, 'Regel: eine Kennung aus STILL gilt auch in einer anderen Datei');
}

// ---------- 2. das Spiel ----------
const quellen = dateien('src').map((f) => [f, readFileSync(new URL('../' + f, import.meta.url), 'utf8')]);
const { fremd, treffer, alle, stille } = pruefeDateien(quellen);
ok(quellen.length > 100 && alle >= 25, `nur ${quellen.length} Dateien mit ${alle} catch-Blöcken gelesen`);
for (const f of fremd) ok(false, `${f} – melden (reportError, console.…), weiterwerfen oder mit Grund in STILL (tools/fehlerkasten-test.mjs)`);
for (const [d, k, grund] of STILL) {
  const n = treffer.get(d + '|' + k) || 0;
  const soll = ANZAHL[d + '|' + k] || 1;
  ok(n === soll, `STILL: „${k}“ in ${d} trifft ${n} stille catch-Blöcke statt ${soll} (${grund}) – veraltet oder zu ungenau`);
}
// der Befund selbst: safeScreen meldet den Fehler
const main = quellen.find(([f]) => f === 'src/main.js')[1];
const safe = catchBloecke(main).find((b) => b.versuch.includes('game.screenState()'));
ok(safe && !safe.still, 'src/main.js safeScreen: Ein Fehler des Mittelbildschirms geht nicht an den Fehlerkasten (Audit 8, UT-7)');

// ---------- 3. der Kasten selbst: wegklicken und Konsole ----------
// (Code-Audit 9, Befund LF2, 16.12.2026) Das × löschte mit dem Kasten auch sein Gedächtnis: Ein Fehler, der in jedem Bild
// wiederkommt (der Normalfall in der Spielschleife), stellte ihn im nächsten Bild wieder auf – er ließ sich nicht
// wegklicken. Und ab der fünften verschiedenen Meldung (MAX = 4) merkte er sich keine mehr: Jede Wiederholung stand neu
// in der Konsole, in jedem Bild. Die Klasse: Eine Meldung, die der Kasten kennt, zeigt ihn nicht wieder und steht genau
// einmal in der Konsole; erst eine neue zeigt ihn wieder. Geprüft am echten Modul mit einem kleinen DOM, das klicken kann.
{
  class Klick extends Knoten {
    addEventListener(art, f) {
      (this.hoerer ||= []).push([art, f]);
    }

    click() {
      for (const [art, f] of this.hoerer || []) if (art === 'click') f();
    }
  }
  const body = new Klick('body');
  const status = new Klick('p');
  status.textContent = 'OMI wird geweckt …';
  globalThis.document = { body, createElement: (t) => new Klick(t), querySelector: (sel) => (sel === '#loading:not(.menue) .load-status' ? status : body.querySelector(sel)) };
  const { reportError } = await import('../src/ui/errorbox.js');
  // (gezählt wird, was der Kasten in die Konsole schreibt – „[Bild]“ und der Fehler –, alles andere geht durch)
  const konsole = console.error;
  let n = 0;
  console.error = (...a) => (a[0] === '[Bild]' ? n++ : konsole(...a));
  const kasten = () => body.querySelector('.errbox');
  const zeilen = () => (kasten() ? kasten().querySelectorAll('.errbox-row').map((r) => r.textContent.slice(0, 20)) : []);
  const melde = (m, mal = 100) => {
    for (let i = 0; i < mal; i++) reportError(new Error(m), 'Bild');
  };
  try {
    melde('A');
    ok(zeilen().length === 1 && /^Bild: A ×100/.test(zeilen()[0]) && n === 1, `ein Fehler 100-mal: Zeilen ${JSON.stringify(zeilen())}, ${n} Einträge in der Konsole`);
    ok(/Meldung steht unten links/.test(status.textContent), `das Ladebild sagt nicht, dass es nicht weitergeht: ${status.textContent}`);
    kasten().querySelector('.errbox-close').click();
    ok(!kasten(), 'der Kasten ist nach dem × noch da');
    melde('A');
    ok(!kasten() && n === 1, `nach dem × derselbe Fehler 100-mal: Kasten ${kasten() ? 'wieder da' : 'weg'}, ${n} Einträge in der Konsole statt 1`);
    melde('B', 1);
    ok(zeilen().length === 1 && /^Bild: B/.test(zeilen()[0]) && n === 2, `eine neue Meldung zeigt den Kasten wieder, mit ihr allein: ${JSON.stringify(zeilen())}, ${n} Einträge in der Konsole`);
    melde('A');
    ok(JSON.stringify(zeilen().map((z) => z.slice(0, 7))) === '["Bild: B"]', `die weggeklickte Meldung steht wieder im Kasten: ${JSON.stringify(zeilen())}`);
    n = 0;
    for (let i = 0; i < 100; i++) for (const m of 'CDEFGH') reportError(new Error(m), 'Bild');
    ok(n === 6, `6 verschiedene Meldungen je 100-mal: ${n} Einträge in der Konsole statt 6`);
    ok(zeilen().length === 4 && /^Bild: E/.test(zeilen()[3]), `der Kasten zeigt ${JSON.stringify(zeilen())} statt höchstens 4 Zeilen (B, C, D, E)`);
  } finally {
    console.error = konsole;
    delete globalThis.document;
  }
  console.log('3. Fehlerkasten: lässt sich wegklicken, auch wenn der Fehler in jedem Bild wiederkommt; je Meldung ein Eintrag in der Konsole');
}

// Auch die völlig anonyme Meldung kann von einer echten Ausnahme stammen.
{
  const handler = {};
  const location = { protocol: 'https:' };
  const konsole = console.error;
  const meldungen = [];
  globalThis.window = { location, addEventListener: (art, f) => { handler[art] = f; } };
  console.error = (...a) => meldungen.push(a);
  try {
    await import('../src/ui/errorbox.js?fenster');
    const anonym = { message: 'Script error.', filename: '', lineno: 0, colno: 0, error: null };
    for (const protocol of ['https:', 'http:', 'file:', 'data:']) {
      location.protocol = protocol;
      for (const zusatz of [{}, { filename: 'game.js' }, { lineno: 1 }, { colno: 1 }, { error: new Error('Defekt') }, { message: 'Script error' }, { message: 'Daten fehlen' }]) {
        meldungen.length = 0;
        handler.error({ ...anonym, ...zusatz });
        ok(meldungen.length === 1, `Skriptfehler bei ${protocol} und ${JSON.stringify(zusatz)}: ${meldungen.length} Meldungen`);
      }
    }
    location.protocol = 'https:';
    meldungen.length = 0;
    for (const message of ['ResizeObserver loop completed with undelivered notifications.', 'ResizeObserver loop limit exceeded']) handler.error({ message });
    ok(!meldungen.length, 'Eine verschobene Größenmeldung erreicht den Fehlerkasten');
    // Ohne WebGL steht auf dem Schirm schon, was zu tun ist (main.js). (30.12.2026: Daneben lag noch „Skript: Error
    // creating WebGL context“)
    handler.error({ message: 'Uncaught Error', error: Object.assign(new Error('Error creating WebGL context.'), { gemeldet: true }) });
    ok(!meldungen.length, 'Ohne WebGL: Zur Tafel kommt noch der Fehlerkasten');
    ok(/WebGL konnte nicht gestartet werden[^\n]*\n[^\n]*\n\s*if \(e instanceof Error\) e\.gemeldet = true;\n\s*throw e;/.test(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')), 'main.js: Der Fehler ohne WebGL ist nicht als gemeldet markiert');
    handler.error({ message: 'ResizeObserver loop limit exceeded', error: new Error('Defekt') });
    handler.error({ message: 'Fehler vor ResizeObserver loop' });
    handler.unhandledrejection({ reason: 'Script error.' });
    ok(meldungen.length === 3 && meldungen[2][0] === '[Ablauf]', 'Echte Ausnahme oder abgelehntes Promise fehlt');
  } finally {
    console.error = konsole;
    delete globalThis.window;
  }
}

console.log(`fehlerkasten-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen; ${alle} catch-Blöcke in ${quellen.length} Dateien, ${stille} davon still)`);
process.exit(fails ? 1 : 0);

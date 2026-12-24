// Nur lokal. Fünf frische Starts mit festem Spieltag und Keim, bis zur Welt der Titelfahrt.
// Die Kopie kehrt unmittelbar vor dem Aufwärmen der Shader zurück. Kein Eingriff in docs/.
// Die Zeit zwischen den Marken ist gemessen. Die Aufteilung pro Datei ist eine Stichprobe,
// keine Addition von Aufrufdauern. In jedem Intervall zählt nur die innerste Funktion.
import { parse } from 'espree';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { SourceMap } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { options } from '../build.mjs';

const marken = ['ma:main', 'ma:init', 'ma:world'];

// Zusätzliche Marken ordnen auch Zeiten ohne JS-Stapel (z. B. Grafiktreiber) einem
// Schritt zu. Sie überlappen die Stichprobentabelle, niemals die Summen addieren.
function mitSchritten(s) {
  const ast = parse(s, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true });
  const boot = ast.body.find((n) => n.type === 'FunctionDeclaration' && n.id.name === 'boot');
  const zwischen = (liste, anfang, ende) => {
    const start = s.indexOf("performance.mark('ma:" + anfang + "')");
    const stop = ende ? s.indexOf("performance.mark('ma:" + ende + "')") : s.length;
    return liste.filter((n) => n.range[0] > start && n.range[0] < stop && n.type !== 'FunctionDeclaration');
  };
  const stellen = [...zwischen(ast.body, 'main'), ...zwischen(boot.body.body, 'init', 'world')];
  for (const n of stellen.sort((a, b) => b.range[0] - a.range[0])) {
    const i = n.range[0];
    const titel = n.loc.start.line + ' ' + s.slice(i, n.range[1]).split('\n')[0].replace(/[|`]/g, ' ').slice(0, 68);
    s = s.slice(0, i) + 'performance.mark(' + JSON.stringify('teil:' + titel) + ');' + s.slice(i);
  }
  // Nach dem letzten synchronen Schritt wartet das Spiel noch auf die
  // Landschaft. Diese Lücke gehört nicht zur letzten Anweisung in main.js.
  return s + "\nperformance.mark('teil:Warten zwischen Modulende und ma:init');\n";
}

function schritte(marks) {
  const teile = marks.filter(([name]) => marken.includes(name) || name.startsWith('teil:'));
  const r = new Map();
  for (const [i, [name, t]] of teile.entries()) {
    if (name.startsWith('teil:')) r.set(name.slice(5), teile[i + 1][1] - t);
  }
  return r;
}

async function bauen(dir) {
  const marker = "performance.mark('ma:world');";
  const result = await build({
    ...options, write: false, logLevel: 'silent', sourcemap: 'external', sourcesContent: false,
    plugins: [{
      name: 'bis-zur-welt',
      setup(b) {
        b.onLoad({ filter: /[/\\]src[/\\]main\.js$/ }, ({ path }) => {
          const s = readFileSync(path, 'utf8');
          assert.equal(s.split(marker).length, 2, 'Ende der Messung prüfen');
          return { contents: mitSchritten(s).replace(marker, marker + '\n  if (window.__bisZurWelt) return;') };
        });
      },
    }],
  });
  const karte = JSON.parse(result.outputFiles.find((f) => f.path.endsWith('.map')).text);
  writeFileSync(join(dir, 'game.js'), result.outputFiles.find((f) => f.path.endsWith('/game.js') || f.path.endsWith('\\game.js')).contents);
  for (const f of ['index.html', 'style.css', 'omi.svg']) copyFileSync(join('docs', f), join(dir, f));
  return new SourceMap(karte);
}

function aufteilen(profil, zeiten, start, karte) {
  const ort = new Map();
  for (const { id, callFrame: f } of profil.nodes) {
    let name = f.functionName.startsWith('(') ? f.functionName : '(Browser oder ohne Zuordnung)';
    if (f.url.endsWith('/game.js') && f.lineNumber >= 0 && f.columnNumber >= 0) {
      const stelle = karte.findEntry(f.lineNumber, f.columnNumber);
      if (stelle?.originalSource) name = stelle.originalSource.replace(/^.*node_modules\//, 'node_modules/').replace(/^\.\.\//, '');
    }
    ort.set(id, name);
  }
  const kosten = new Map();
  // Profil in Mikrosekunden auf der monotonen Uhr, User Timing in ms seit NavigationStart.
  let t = (profil.startTime - start * 1e6) / 1000;
  for (const [i, id] of profil.samples.entries()) {
    const vorher = t;
    t += profil.timeDeltas[i] / 1000;
    for (let j = 0; j < 2; j++) {
      const dauer = Math.min(t, zeiten[j + 1]) - Math.max(vorher, zeiten[j]);
      if (dauer <= 0) continue;
      const name = ort.get(id);
      if (!kosten.has(name)) kosten.set(name, [0, 0]);
      kosten.get(name)[j] += dauer;
    }
  }
  for (let j = 0; j < 2; j++) {
    const summe = [...kosten.values()].reduce((s, z) => s + z[j], 0);
    assert.ok(Math.abs(summe - (zeiten[j + 1] - zeiten[j])) < 2, 'Zeitachsen stimmen nicht überein');
  }
  return kosten;
}

async function start(browser, dir, karte) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, timezoneId: 'Europe/Berlin' });
  try {
    const page = await ctx.newPage();
    const fehler = [];
    page.on('pageerror', (e) => fehler.push(e.message));
    await page.addInitScript(() => {
      window.__bisZurWelt = true;
      let seed = 5;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      Date.now = () => Date.UTC(2026, 11, 24, 12);
    });
    const c = await ctx.newCDPSession(page);
    await c.send('Performance.enable');
    await c.send('Profiler.enable');
    await c.send('Profiler.setSamplingInterval', { interval: 1000 });
    await c.send('Profiler.start');
    await page.goto(pathToFileURL(join(dir, 'index.html')).href, { waitUntil: 'commit' });
    await page.waitForFunction(() => performance.getEntriesByName('ma:world').length, null, { polling: 100, timeout: 120000 });
    const { profile } = await c.send('Profiler.stop');
    const { metrics } = await c.send('Performance.getMetrics');
    const nullpunkt = metrics.find((m) => m.name === 'NavigationStart').value;
    const marks = await page.evaluate(() => performance.getEntriesByType('mark').map(({ name, startTime }) => [name, startTime]));
    const zeit = new Map(marks);
    assert.deepEqual(fehler, []);
    assert.ok(!zeit.has('ma:compiled'));
    const t = marken.map((m) => zeit.get(m));
    assert.ok(t[2] > t[1] && t[1] > t[0]);
    return { teile: schritte(marks), ms: [t[1] - t[0], t[2] - t[1]], kosten: aufteilen(profile, t, nullpunkt, karte) };
  } finally {
    await ctx.close();
  }
}

const dir = mkdtempSync(join(tmpdir(), 'startkosten-'));
try {
  const karte = await bauen(dir);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const laeufe = [];
  try {
    for (let i = 0; i < 5; i++) {
      const r = await start(browser, dir, karte);
      laeufe.push(r);
      console.error('Start', i + 1, r.ms.map(Math.round), 'ms');
    }
  } finally {
    await browser.close();
  }
  const mittel = (werte) => [0, 1].map((i) => werte.reduce((a, z) => a + z[i], 0) / werte.length);
  const namen = new Set(laeufe.flatMap((l) => [...l.kosten.keys()]));
  const zeilen = Array.from(namen, (name) => [name, ...mittel(laeufe.map((l) => l.kosten.get(name) || [0, 0]))]);
  zeilen.sort((a, b) => b[1] + b[2] - a[1] - a[2]);
  const tabelle = [['Gesamt', ...mittel(laeufe.map((l) => l.ms))], ...zeilen];
  console.log('| Modul | main bis init (ms) | init bis world (ms) |\n| --- | ---: | ---: |');
  for (const [name, a, b] of tabelle) console.log('| ' + name + ' | ' + a.toFixed(1) + ' | ' + b.toFixed(1) + ' |');
  console.log('\n| Anweisung in main.js | Zeit einschließlich aufgerufener Module (ms) |\n| --- | ---: |');
  const teile = [...laeufe[0].teile.keys()].map((name) => {
    const dauer = laeufe.reduce((a, l) => a + l.teile.get(name), 0);
    assert.ok(Number.isFinite(dauer));
    return [name, dauer / laeufe.length];
  });
  for (const [name, ms] of teile.sort((a, b) => b[1] - a[1])) {
    if (ms >= 1) console.log('| `' + name + '` | ' + ms.toFixed(1) + ' |');
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// Prüfstand „Weltuhr in der Pause“ (Code-Audit 9, Befund ZT7, 16.12.2026). simT läuft in jedem Schritt, auch in der
// Pause; die Welt wird in der Pause nicht fortgeschrieben, las danach aber die absolute simT: Gehende eines Orts standen
// nach „Weiter“ an einer anderen Stelle ihres Wegs, OMIs Gong kam mitten in der Pause, Glitch-Bild, Frosch-Flackern und die
// Gutschrift einer Spende liefen hinter dem Pausenmenü ab. Neu zählt die Weltuhr worldT (main.js) nur die Schritte, in
// denen die Welt fortgeschrieben wird.
// Geprüft wird die ganze Art:
// - main.js: Im Block der Welt (if (!frozen)) liest nichts eine Uhr, die in der Pause weiterläuft (simT, stateT, die
//   Wanduhr); worldT wächst nur dort. Jede übrige Stelle mit simT steht in ERLAUBT, mit Grund (Kamera, Titel, Abspann,
//   Himmel). OMIs Gruß, Glitch und Frosch gehen nach der Weltuhr.
// - die Teile aus main.js (src/main/*.js ohne bild.js, das Bilder zeichnet) und die Szenen (src/scenes/*.js): m.simT nur
//   für die Kamera (placeCamera, die schwebende Titelkamera) – Orte, Gegenverkehr, Figuren und Mimik auf m.worldT.
// - das HUD (src/ui/ui.js) zählt in Spielzeit (ui.update, in der Pause mit 0), nicht mit setTimeout/setInterval: am
//   echten HUD Gutschrift und Kameraname durch 10 s Pause (Wanduhr läuft) und danach bis zum Ablauf.
//   node tools/weltuhr-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { mainSource } from './lib/main-source.mjs';
import { installHud } from './lib/fakedom.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
};

const src = new URL('../src/', import.meta.url);
const read = (f) => readFileSync(new URL(f, src), 'utf8');
/** Quelltext ohne Kommentare (Zeilen bleiben, Strings bleiben). */
const ohneKommentare = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, (k) => k.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((z) => z.replace(/(^|[^:'"`\\])\/\/.*$/, '$1'))
    .join('\n');
/** Ende des Blocks, dessen { bei i steht (Klammern in Strings und Template-Strings zählen nicht). */
function blockEnde(s, i) {
  let tiefe = 0;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (c === "'" || c === '"' || c === '`') {
      for (k++; k < s.length && s[k] !== c; k++) if (s[k] === '\\') k++;
      continue;
    }
    if (c === '{') tiefe++;
    if (c === '}' && --tiefe === 0) return k;
  }
  return -1;
}

// --- 1. main.js -------------------------------------------------------------------------------------------------------
console.log('1. main.js: die Welt liest die Weltuhr');
const main = ohneKommentare(read('main.js'));
{
  const kopf = main.indexOf('const frozen = paused;\n  if (!frozen) {');
  const auf = kopf < 0 ? -1 : main.indexOf('{', kopf);
  const zu = auf < 0 ? -1 : blockEnde(main, auf);
  ok(zu > auf, 'main.js: Block der Welt (const frozen = paused; if (!frozen) { … }) nicht gefunden');
  const welt = zu > auf ? main.slice(auf, zu) : '';
  const zeilen = welt.split('\n');
  // (ein Prüfstand, der nichts findet, prüft nichts: Der Block schreibt die Welt mit ihren Zeitnehmern fort)
  ok(/xxlStep\(/.test(welt) && /road\.update\(/.test(welt) && /tesla\.adam\.animate\(/.test(welt) && /cockpit\.update\(/.test(welt), 'main.js: Block der Welt ohne xxlStep, road, Figur oder Cockpit – Schnitt falsch');
  for (const uhr of [/\bsimT\b/, /\bstateT\b/, /performance\.now\(/, /Date\.now\(/]) {
    const hier = zeilen.filter((z) => uhr.test(z)).map((z) => z.trim());
    ok(hier.length === 0, `main.js: Die Welt liest ${uhr.source} – eine Uhr, die in der Pause weiterläuft: ${hier.join(' | ')}`);
  }
  const plus = [...main.matchAll(/\bworldT\s*(\+=|=(?!=))/g)];
  ok(/^let worldT = 0;$/m.test(main), 'main.js: keine Weltuhr (let worldT = 0;)');
  ok(plus.length === 2 && plus.filter((x) => x[1] === '+=').length === 1, `main.js: worldT wird ${plus.filter((x) => x[1] === '+=').length}-mal hochgezählt und ${plus.filter((x) => x[1] !== '+=').length}-mal gesetzt statt einmal je (let, += dt im Block der Welt)`);
  ok(/^\s*worldT \+= dt;$/m.test(welt), 'main.js: worldT wächst nicht im Block der Welt');
  ok(/get worldT\(\) \{\s*return worldT;\s*\}/.test(main), 'main.js: Szenen und Teile sehen die Weltuhr nicht (get worldT im Kontext)');
  // OMIs Gruß und die Effekte der Welt
  ok(/if \(worldT >= chargeRun\.greetT\) chargeGreet\(\);/.test(main), 'main.js: OMIs Gruß geht nicht nach der Weltuhr');
  const ms = mainSource();
  const gruss = [...ms.matchAll(/greetT = ([^;]+);/g)].map((x) => x[1]);
  ok(gruss.length >= 2 && gruss.every((x) => x === 'Infinity' || /^worldT \+ /.test(x)), `greetT wird nicht auf der Weltuhr gestellt: ${gruss.join(' | ')}`);
  ok(/const worldDt = frozen \? 0 : dt;/.test(main), 'main.js: kein Schritt der Weltuhr für die Effekte (worldDt)');
  for (const fx of ['glitch', 'green']) {
    const ab = [...main.matchAll(new RegExp(`fxState\\.${fx} = Math\\.max\\(0, fxState\\.${fx} - (\\w+)\\);`, 'g'))].map((x) => x[1]);
    ok(ab.length === 1 && ab[0] === 'worldDt', `main.js: fxState.${fx} klingt mit ${ab.join(', ') || '–'} ab statt mit worldDt (läuft in der Pause ab)`);
  }
  ok(/U\.uTime\.value = worldT;/.test(main) && /Math\.sin\(worldT \* 40\)/.test(main), 'main.js: Glitch-Bänder (uTime, uGlitch) laufen nicht auf der Weltuhr');
  // übrige Stellen mit simT: nur Kamera, Titel, Abspann (dort gibt es keine Pause) und der Himmel (eigener Thread)
  const ERLAUBT = [
    [/^simT \+= dt;$/, 'die Uhr selbst'],
    [/^let simT = 0;$/, 'die Uhr selbst'],
    [/^get simT\(\) \{$/, 'Kontext (Kamera der Szenen)'],
    [/^return simT;$/, 'Kontext (Kamera der Szenen)'],
    [/cockpit\.placeCamera\(camera, carMatrix, simT, /, 'Kamera: Wackeln und Atmen des Kopfs, auch in der Pause'],
    [/^adamLook = Math\.sin\(simT \* 0\.4\) \* 0\.6;$/, 'Titel (keine Pause): Blick der Figur'],
    [/^abspannFahrt\(dt, simT, p, traffic, /, 'Abspann (keine Pause): Tesla und Verkehr (game.js abspannFahrt)'],
    [/^pickups\.update\(dt, simT, p, camera, false\);$/, 'Abspann (keine Pause)'],
    [/^sky\.update\(frozen \? 0 : dt, camera, s, simT, skyView\);$/, 'Himmel: Windräder und Sonne gehören anderen Threads (Audit 9: für andere Threads)'],
  ];
  const stellen = main.split('\n').map((z) => z.trim()).filter((z) => /\bsimT\b/.test(z));
  const fremd = stellen.filter((z) => !ERLAUBT.some(([re]) => re.test(z)));
  // Jede Ausnahme muss mindestens eine Stelle erklären, die ohne sie auffiele.
  for (const [re, grund] of ERLAUBT) {
    const noetig = stellen.some((z) => re.test(z) && !ERLAUBT.some(([andere]) => andere !== re && andere.test(z)));
    ok(noetig, `ERLAUBT: ${re} ohne eigenen Treffer (${grund})`);
  }
  ok(fremd.length === 0, `main.js: simT an einer Stelle ohne Grund in ERLAUBT (Welt? dann worldT): ${fremd.join(' | ')}`);
}

// --- 2. Teile aus main.js und Szenen ------------------------------------------------------------------------------------
console.log('2. src/main/*.js und src/scenes/*.js: simT nur für die Kamera');
{
  // die schwebende Titelkamera (scenes/start.js chargeTitle) und jede Kamera über placeCamera
  const KAMERA = [/\.placeCamera\(m\.camera, m\.carMatrix, m\.simT, /, /^const pos = m\.tmpV\.set\(k\.pos\[0\] \+ 0\.5 \* Math\.sin\(m\.simT \* 0\.21\)/];
  let gelesen = 0;
  for (const dir of ['main', 'scenes']) {
    for (const f of readdirSync(new URL(dir + '/', src)).filter((x) => x.endsWith('.js'))) {
      // bild.js zeichnet die Bilder (Takt der Facecam, Rauschen): Darstellung, keine Welt
      if (dir === 'main' && f === 'bild.js') continue;
      const code = ohneKommentare(read(`${dir}/${f}`));
      gelesen++;
      const fremd = code
        .split('\n')
        .map((z) => z.trim())
        .filter((z) => /\bsimT\b/.test(z) && !KAMERA.some((re) => re.test(z)));
      ok(fremd.length === 0, `${dir}/${f}: simT außerhalb der Kamera (Welt, Figur, Mimik: m.worldT): ${fremd.join(' | ')}`);
    }
  }
  ok(gelesen >= 10, `nur ${gelesen} Dateien gelesen`);
  const fahrt = ohneKommentare(read('main/fahrt.js'));
  ok(/xxl\.update\(p\.s, p\.x, w, p\.speed, worldT, flocken\);/.test(fahrt) && /m\.gegen\.update\(dt, xxl\.trip, p, xxl\.shear, worldT\);/.test(fahrt), 'main/fahrt.js: Orte und Gegenverkehr bekommen nicht die Weltuhr');
  ok(/r\.adam\.animate\(m\.worldT, /.test(read('scenes/kaugummi.js')), 'scenes/kaugummi.js: die Figur der Ziehung rechnet nicht auf der Weltuhr');
  ok(/\badam\.animate\(m\.worldT, /.test(read('scenes/marktkauf.js')), 'scenes/marktkauf.js: die Figur am Weihnachtsmarkt rechnet nicht auf der Weltuhr');
}

// --- 3. HUD: Gutschrift und Kameraname in Spielzeit ---------------------------------------------------------------------
console.log('3. HUD: Gutschrift und Kameraname stehen in der Pause');
{
  const ui = read('ui/ui.js');
  const wand = ohneKommentare(ui)
    .split('\n')
    .filter((z) => /\b(setTimeout|setInterval)\(/.test(z))
    .map((z) => z.trim());
  ok(wand.length === 0, `ui/ui.js: Zeitgeber der Wanduhr (laufen in der Pause ab): ${wand.join(' | ')}`);

  // eine Wanduhr zum Vorstellen: setTimeout läuft, wenn die Prüfung die Zeit vorstellt
  const wartend = [];
  let wandMs = 0;
  const echt = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  globalThis.setTimeout = (f, ms = 0) => (wartend.push({ f, at: wandMs + ms, id: wartend.length + 1 }), wartend.length);
  globalThis.clearTimeout = (id) => {
    const w = wartend.find((x) => x.id === id);
    if (w) w.f = null;
  };
  const vorstellen = (ms) => {
    wandMs += ms;
    for (const w of wartend) if (w.f && w.at <= wandMs) [w.f, w.f = null][0]();
  };
  try {
    installHud();
    const { UI } = await import('../src/ui/ui.js');
    const hud = new UI(document.createElement('div'));
    const gutschrift = () => hud.moneySlot.classList.contains('popping') && hud.moneyPops.children.length === 1;
    const kamera = () => !hud.cameraHint.classList.contains('hidden');
    hud.money(1500, 'Spende');
    hud.cameraLabel('🎥 Drohne');
    ok(gutschrift() && kamera(), 'HUD: Gutschrift oder Kameraname erscheinen nicht');
    // 0,5 s Fahrt, dann 10 s Pause: main.js ruft ui.update in der Pause mit 0, die Wanduhr läuft weiter
    for (let i = 0; i < 30; i++) {
      vorstellen(1000 / 60);
      hud.update(1 / 60, null);
    }
    for (let i = 0; i < 600; i++) {
      vorstellen(1000 / 60);
      hud.update(0, null);
    }
    ok(gutschrift(), 'HUD: Die Gutschrift läuft in der Pause ab (10 s Pause, 0,5 s nach ihr)');
    ok(kamera(), 'HUD: Der Name der Kamera läuft in der Pause ab (10 s Pause, 0,5 s nach ihm)');
    // nach „Weiter“: die Restzeit in Spielzeit (Kamera 1,6 s, Gutschrift 1,9 s)
    let kameraWeg = -1;
    let gutschriftWeg = -1;
    for (let i = 1; i <= 120; i++) {
      vorstellen(1000 / 60);
      hud.update(1 / 60, null);
      if (kameraWeg < 0 && !kamera()) kameraWeg = 0.5 + i / 60;
      if (gutschriftWeg < 0 && !gutschrift()) gutschriftWeg = 0.5 + i / 60;
    }
    ok(Math.abs(kameraWeg - 1.6) <= 2 / 60, `HUD: Kameraname nach ${kameraWeg.toFixed(2)} s Spielzeit weg statt nach 1,6 s`);
    ok(Math.abs(gutschriftWeg - 1.9) <= 2 / 60, `HUD: Gutschrift nach ${gutschriftWeg.toFixed(2)} s Spielzeit weg statt nach 1,9 s`);
    // eine neue Gutschrift löst die vorige ab und zählt neu; reset räumt sie ab
    hud.money(200, 'Spende');
    for (let i = 0; i < 60; i++) hud.update(1 / 60, null);
    hud.money(-300, 'Ladestrom');
    for (let i = 0; i < 60; i++) hud.update(1 / 60, null);
    ok(gutschrift() && hud.moneyPops.textContent.includes('300'), `HUD: die zweite Gutschrift steht nicht ihre ganze Zeit (${hud.moneyPops.textContent})`);
    hud.reset();
    ok(!gutschrift(), 'HUD: reset lässt die Gutschrift stehen');
    console.log(`  mit 10 s Pause nach 0,5 s: Kameraname nach ${kameraWeg.toFixed(2)} s, Gutschrift nach ${gutschriftWeg.toFixed(2)} s Spielzeit weg`);
  } finally {
    Object.assign(globalThis, echt);
  }
}

// --- 4. HUD: CSS-Animationen, die enden, stehen in der Pause ------------------------------------------------------------
// (Code-Audit 11 R52-P1, 20.12.2026: Die Restzeit von Gutschrift, Rahmen und Mysterybox stand in der Pause, ihre
// CSS-Animation lief auf der Wanduhr weiter – nach 3 s Pause war die Gutschrift ausgeblendet, die gekaufte Elsa über den
// Bildschirm geflogen, die Box vor ihrem Pling offen; danach standen ein leeres Feld und ein leerer Rahmen da.)
console.log('4. HUD: Animationen mit Ende stehen in der Pause, alles andere läuft');
{
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  const hud = new UI(document.createElement('div'));
  ok(typeof hud.anhalten === 'function', 'HUD: kein ui.anhalten – die CSS-Animationen des HUD laufen in der Pause weiter');
  if (typeof hud.anhalten === 'function') {
    // Attrappen wie der Browser (Web Animations): playState, pause(), play(), effect.getComputedTiming().endTime
    const anim = (name, endTime, playState = 'running') => ({
      name, playState, gespielt: 0,
      effect: { getComputedTiming: () => ({ endTime }) },
      pause() {
        this.playState = 'paused';
      },
      play() {
        this.gespielt++;
        this.playState = 'running';
      },
    });
    const gutschrift = anim('moneypop', 1900);
    const elsa = anim('elsafly', 6000);
    const box = anim('mystery-in', 2050);
    const live = anim('livepulse', Infinity);
    const vorbei = anim('toastin', 300, 'finished');
    const weg = anim('rahmenin', 500);
    let gefragt = null;
    hud.hud.getAnimations = (o) => ((gefragt = o), [gutschrift, elsa, box, live, vorbei, weg]);
    hud.anhalten(true);
    ok(gefragt && gefragt.subtree === true, 'HUD: anhalten fragt nicht alle Animationen unter dem HUD (subtree)');
    for (const a of [gutschrift, elsa, box, weg]) ok(a.playState === 'paused', `HUD: ${a.name} (endet) läuft in der Pause weiter`);
    ok(live.playState === 'running', 'HUD: eine Animation ohne Ende (LIVE) wird angehalten');
    ok(vorbei.playState === 'finished', 'HUD: eine beendete Animation wird angefasst');
    // in der Pause: ein Hinweis beginnt (Radio) – er läuft; ein Rahmen geht weg (seine Animation ist dann 'idle')
    const neu = anim('toastin', 300);
    hud.hud.getAnimations = () => [gutschrift, elsa, box, live, vorbei, weg, neu];
    weg.playState = 'idle';
    ok(neu.playState === 'running', 'HUD: was in der Pause beginnt, steht');
    // weiter (main.js ruft das in jedem Schritt ohne Pause): genau die angehaltenen, die es noch gibt, laufen weiter
    hud.anhalten(false);
    hud.anhalten(false);
    for (const a of [gutschrift, elsa, box]) ok(a.playState === 'running' && a.gespielt === 1, `HUD: ${a.name} läuft nach „Weiter“ nicht genau einmal weiter (${a.playState}, ${a.gespielt}×)`);
    ok(weg.gespielt === 0 && weg.playState === 'idle', 'HUD: eine Animation, deren Element in der Pause wegging, beginnt nach „Weiter“ von vorn');
    ok(live.gespielt === 0 && neu.gespielt === 0, 'HUD: „Weiter“ fasst Animationen an, die die Pause nicht angehalten hat');
    // ohne Web Animations (alte Browser, Prüfstände): nichts wirft
    delete hud.hud.getAnimations;
    let wirft = null;
    try {
      hud.anhalten(true);
      hud.anhalten(false);
    } catch (e) {
      wirft = e;
    }
    ok(!wirft, `HUD: anhalten wirft ohne getAnimations: ${wirft && wirft.message}`);
  }
  // main.js: Die Pause hält sie an (jeder Weg in die Pause geht über pause() – Taste, Tab verborgen, Vollbild, Grafik),
  // jeder Schritt ohne Pause lässt sie weiterlaufen (Weiter, Neustart, Ende aus der Pause)
  const kopf = main.indexOf('function pause() {');
  const zu = kopf < 0 ? -1 : blockEnde(main, main.indexOf('{', kopf));
  const pauseFn = zu > kopf ? main.slice(kopf, zu) : '';
  ok(/\bpaused = true;[\s\S]*\bui\.anhalten\(true\);/.test(pauseFn), 'main.js: pause() hält die Animationen des HUD nicht an (ui.anhalten(true))');
  ok((main.match(/ui\.anhalten\(true\)/g) || []).length === 1, 'main.js: ui.anhalten(true) außerhalb von pause()');
  ok(/^\s*if \(!paused\) ui\.anhalten\(false\);$/m.test(main), 'main.js: kein Schritt lässt die Animationen des HUD nach der Pause weiterlaufen (if (!paused) ui.anhalten(false);)');
}

if (fails) {
  console.error(`weltuhr-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN`);
  process.exit(1);
}
console.log(`weltuhr-test: alles gut (${checks} Prüfungen)`);

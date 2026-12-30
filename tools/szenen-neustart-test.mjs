// Prüfstand „Neustart mitten in einer Szene“ (Code-Audit 9, Befund ZS2, 16.12.2026). „↻ Neustart“ aus der Pause und
// der Weg zurück in den Titel beenden eine laufende Szene – Ladestopp, BrunnenTV, Kaugummiautomat, Weihnachtsmarkt – ohne
// ihre Übergabe; abgeräumt wird sie in main/fahrt.js xxlStart. Danach muss jedes Feld ihrer Lauf-Objekte (stopRun, tvRun,
// kgRun, mkRun) so sein wie nach dem Laden, sonst sieht der nächste Stream etwas von der alten Szene. Gefunden hatte das Audit stopRun.rev:
// „Neustart“, während der Wagen rückwärts in die Bucht setzte, und Rückfahrlicht und Rückfahrkamera blieben im nächsten
// Stream in D an.
// Geprüft wird die ganze Art, nicht nur rev: Jedes Feld bekommt vor dem Neustart einen anderen Wert (wie mitten in der
// Szene), dann läuft das echte xxlStart (mit Attrappen für Welt, Verkehr und Wagen), für einen Stream und für den Titel.
// Ausnahmen nur in BLEIBT, mit Grund: gebaute Teile, die jede Szene wieder benutzt – sie müssen aber vom alten Ort
// abgenommen sein (der Ort ist abgebaut; daran hängend hielten sie ihn im Speicher), und nichts der Szene bleibt zu sehen
// (Fenster, Ladeklappe, Megafon, Figur im Auto).
//   node tools/szenen-neustart-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
globalThis.window = globalThis.window || globalThis;
const THREE = await import('three');
const { setSceneContext } = await import('../src/scenes/context.js');
const { Trip } = await import('../src/game/trip.js');
const { xxlStart } = await import('../src/main/fahrt.js');
const { stopRun } = await import('../src/scenes/stop.js');
const { tvRun } = await import('../src/scenes/tv.js');
const { kgRun } = await import('../src/scenes/kaugummi.js');
const { mkRun } = await import('../src/scenes/marktkauf.js');
const { kartenzahlung } = await import('../src/models/kartenzahlung.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
};

const RUNS = { stopRun, tvRun, kgRun, mkRun };
/** Was nach dem Neustart mit Absicht nicht wie nach dem Laden ist, mit Grund. */
const BLEIBT = {
  stopRun: {
    pop: 'die Popcorn-Maschine, beim ersten Stopp gebaut, jeder weitere hängt sie an seine Säule (abgenommen: geprüft)',
    aim: 'Vektor, stopBegin schreibt ihn', along: 'Vektor, stopBegin schreibt ihn', q: 'Lage des Wagens, stopBegin schreibt sie',
    from: 'Vektor, stopBegin schreibt ihn', fromLook: 'Vektor, stopBegin schreibt ihn', cam: 'Vektor, stopPlace schreibt ihn', look: 'Vektor, stopBegin schreibt ihn',
  },
  tvRun: {
    plan: 'mit Absicht: die nächste Folge wählt andere Kamerafahrten als diese (tvPlan bekommt den alten Plan)',
    prop: 'das Megafon in der Hand, bei der ersten Folge gebaut (versteckt: geprüft)',
    f: 'Vektor, tvBegin schreibt ihn', from: 'Vektor, tvBegin schreibt ihn', fromLook: 'Vektor, tvBegin schreibt ihn', pose: 'Kamera-Lage, tvPlace schreibt sie',
  },
  kgRun: {
    adam: 'die Figur am Automaten, bei der ersten Runde gebaut (abgenommen: geprüft)',
    karton: 'der Karton, bei der ersten Runde gebaut (abgenommen: geprüft)',
  },
  mkRun: {
    rahmen: 'was die Szene an die Hütte stellt, beim ersten Einkauf gebaut (abgenommen: geprüft)',
    adam: 'die Figur, hängt im Rahmen', karton: 'hängt im Rahmen', kiste: 'hängt im Rahmen',
    karte: 'die Karte an der Hand (versteckt: geprüft)', leser: 'hängt im Rahmen (abgenommen: geprüft)',
    licht: 'am Lesegerät (wieder orange: geprüft)', von: 'Matrix, nimm schreibt sie, wenn ihm jemand die Ware reicht',
  },
};

/** Stand eines Felds zum Vergleich: Zahl, Text, Wahrheitswert, null – Objekte als JSON (gebaute Dinge nur als Art). */
const plain = (v) => v === null || typeof v !== 'object' || Object.getPrototypeOf(v) === Object.prototype || Array.isArray(v);
const stand = (v) => (v === undefined ? 'undefined' : plain(v) ? JSON.stringify(v) : `<${v.constructor.name}>`);

const noop = () => {};
// eine Attrappe, die jeden Aufruf annimmt (der Rest der Welt und alte Verweise der Szene)
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && k !== 'then' && k !== 'toJSON' ? noop : undefined) });
const seen = { window: [], port: [], megafonSitz: 0 };
const tesla = loose({
  adam: { root: new THREE.Group() },
  cabinLight: { userData: {}, target: { userData: {} } },
  setWindow: (k) => seen.window.push(k),
  seatMegaphone: () => seen.megafonSitz++,
});
const xxl = loose({
  // keine Autobahn in Sicht (view null), wie im Ort: Diese Probe prüft die Szenen, den Verkehr prüft gegenverkehr-test
  trip: null, arrival: {}, signs: null, towns: {}, view: null, shear: new Map(), zonesChanged: false,
  reset(start, place) {
    this.trip = new Trip({ start, place });
  },
  town: () => null,
  limitsFor: (o) => o,
});
const fxState = { fade: 0 };
setSceneContext({
  fxState, xxl, traffic: loose(), gegen: loose(), pickups: loose(), popStand: loose(), scenery: loose(), tesla,
  game: { player: loose({ s: 0, x: 0, speed: 0, setLimits: noop }), dropRoadside: noop }, startId: 'Erlensee', DEBUG: false,
});
// nach dem Laden: main.js zeigt den Titel (xxlStart(true)) – das ist der Stand, mit dem jeder Stream beginnen soll
xxlStart(true);
const LADEN = Object.fromEntries(Object.entries(RUNS).map(([n, r]) => [n, Object.fromEntries(Object.keys(r).map((k) => [k, stand(r[k])]))]));
const LADEN_WERT = Object.fromEntries(Object.entries(RUNS).map(([n, r]) => [n, { ...r }]));

// Beim Start prüfen, bevor die Probe selbst Felder mit Attrappen belegt und dabei anlegen könnte.
for (const [name, felder] of Object.entries(BLEIBT)) {
  ok(Object.hasOwn(LADEN, name), `BLEIBT: unbekannte Szene ${name}`);
  for (const k of Object.keys(felder)) ok(Object.hasOwn(LADEN[name] || {}, k), `BLEIBT: ${name}.${k} fehlt schon nach dem Laden`);
}

/** Auch die Ausnahmen in BLEIBT auf einen anderen Wert als nach dem Laden, wie mitten in der Szene; gebaute Teile an einen alten Ort. */
function mitten(name, alterOrt) {
  const r = RUNS[name];
  for (const k of Object.keys(r)) {
    const v = LADEN_WERT[name][k];
    if (typeof v === 'boolean') r[k] = !v;
    else if (typeof v === 'number') r[k] = v + 7.25;
    else if (typeof v === 'string') r[k] = v === 'D' ? 'R' : v + '·alt';
    else if (k === 'port') r[k] = { set: (a, b) => seen.port.push([a, b]) };
    else r[k] = loose({ alt: name + '.' + k });
    ok(stand(r[k]) !== LADEN[name][k], `${name}.${k}: lässt sich für die Prüfung nicht verstellen`);
  }
  // gebaute Teile, die die Szene am Ort aufgehängt hat
  if (name === 'stopRun') r.pop = { update: noop, group: alterOrt.add(new THREE.Group()).children.at(-1) };
  if (name === 'tvRun') r.prop = { visible: true };
  if (name === 'kgRun') {
    r.kugeln = [1, 2].map(() => alterOrt.add(new THREE.Group()).children.at(-1));
    r.adam = { root: alterOrt.add(new THREE.Group()).children.at(-1) };
    r.karton = alterOrt.add(new THREE.Group()).children.at(-1);
  }
  if (name === 'mkRun') {
    r.rahmen = alterOrt.add(new THREE.Group()).children.at(-1);
    Object.assign(r, kartenzahlung(new THREE.MeshBasicMaterial()));
    r.rahmen.add(r.leser);
    r.karte.visible = true;
    r.licht.material.color.setHex(0x36ff86);
    r.fans = { visible: false };
    r.auslage = [1, 2].map(() => ({ ding: alterOrt.add(new THREE.Group()).children.at(-1) }));
    tesla.cabinLight.userData.woanders = tesla.cabinLight.target.userData.woanders = new THREE.Vector3();
  }
}

for (const title of [false, true]) {
  const wo = title ? 'Titel' : 'Neustart';
  for (const name of Object.keys(RUNS)) {
    const alterOrt = new THREE.Group();
    seen.window.length = seen.port.length = 0;
    seen.megafonSitz = 0;
    tesla.adam.root.visible = name !== 'kgRun' && name !== 'mkRun';
    mitten(name, alterOrt);
    const vorher = { ...RUNS[name] };
    const { fans, karte, leser, licht } = mkRun;
    fxState.fade = 1;
    xxlStart(title);
    if (name === 'tvRun') ok(fxState.fade === 0, `${wo} mitten in BrunnenTV: Die Blende bleibt schwarz`);
    const r = RUNS[name];
    for (const k of Object.keys(r)) {
      if (Object.hasOwn(BLEIBT[name], k)) {
        ok(r[k] === vorher[k], `${wo}: ${name}.${k} wird zurückgesetzt und gehört nicht mehr in BLEIBT`);
        continue;
      }
      ok(stand(r[k]) === LADEN[name][k], `${wo} mitten in ${name}: ${name}.${k} ist ${stand(r[k])} statt ${LADEN[name][k]} wie nach dem Laden`);
    }
    // nichts von der alten Szene bleibt zu sehen oder hängt am abgebauten Ort
    ok(alterOrt.children.length === 0, `${wo} mitten in ${name}: ${alterOrt.children.length} gebaute Teile hängen noch am alten Ort`);
    ok(seen.window.at(-1) === 0, `${wo} mitten in ${name}: das Fahrerfenster bleibt offen`);
    if (name === 'stopRun') ok(JSON.stringify(seen.port.at(-1)) === '[0,0]', `${wo} mitten im Ladestopp: die Ladeklappe bleibt offen (${JSON.stringify(seen.port)})`);
    if (name === 'tvRun') ok(!tvRun.prop.visible && seen.megafonSitz > 0, `${wo} mitten in BrunnenTV: das Megafon bleibt in der Hand`);
    if (name === 'kgRun') ok(tesla.adam.root.visible, `${wo} am Kaugummiautomaten: Mini Adam fehlt im Auto`);
    if (name === 'mkRun') {
      ok(mkRun.karte === karte && !karte.visible, `${wo} beim Einkauf: Karte bleibt in der Hand sichtbar`);
      ok(mkRun.leser === leser && leser.parent === mkRun.rahmen && !mkRun.rahmen.parent, `${wo} beim Einkauf: Lesegerät am alten Ort`);
      ok(mkRun.licht === licht && licht.parent === leser && licht.material.color.getHex() === 0xffad37, `${wo} beim Einkauf: Lesegerät bestätigt noch die alte Zahlung`);
    }
    if (name === 'mkRun') ok(tesla.adam.root.visible && fans.visible && !tesla.cabinLight.userData.woanders && !tesla.cabinLight.target.userData.woanders, `${wo} am Weihnachtsmarkt: Mini Adam fehlt im Auto, die Fangruppe am Brunnen, oder die Innenraumleuchte leuchtet noch an der Hütte`);
  }
}
// die Gegenprobe: ein Feld, das xxlStart nicht zurücksetzt, wird gefunden (die Prüfung oben ist nicht leer)
{
  const keep = Object.getOwnPropertyDescriptor(stopRun, 'rev');
  Object.defineProperty(stopRun, 'rev', { get: () => true, set: noop, configurable: true, enumerable: true });
  const vorher = fails;
  const log = console.error;
  console.error = noop;
  mitten('stopRun', new THREE.Group());
  xxlStart(false);
  const gefunden = stand(stopRun.rev) !== LADEN.stopRun.rev;
  console.error = log;
  Object.defineProperty(stopRun, 'rev', keep);
  stopRun.rev = false;
  ok(gefunden, 'Gegenprobe: ein steckengebliebenes stopRun.rev fällt nicht auf');
  fails = vorher + (gefunden ? 0 : 1);
}

// Stream endet von außen: Endet der Stream mitten in einer Szene („Stream beenden“, ein anderer Tab beginnt einen Stream – Game.end,
// nicht in game.update), hat das Spiel seinen Teil schon beendet (game.automat, game.charging, game.tv), die Szene aber
// noch nicht: Erst ihr Tick (stopTick, tvTick, kgTick, mkTick) räumt sie ab, und den ruft main.js in ihrem Zweig der Fahrt.
// Öffnet sich der Zweig nur mit dem Zustand des Spiels, läuft er dann nie mehr, und die Szene bleibt im Abspann stehen
// (Code-Audit 11 R14-Z1: Der Zweig des Kaugummiautomaten fragte nur game.automat – Mini Adam blieb nach „Stream
// beenden“ am Automaten, der Wagen rollte im Abspann ohne ihn davon). Darum: Jeder Zweig, der einen Szenen-Tick ruft,
// öffnet sich (auch) mit dem Lauf-Objekt der Szene.
{
  const { readFileSync } = await import('node:fs');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const [run, tick] of [['stopRun', 'stopTick'], ['tvRun', 'tvTick'], ['kgRun', 'kgTick'], ['mkRun', 'mkTick']]) {
    const at = main.indexOf(`        ${tick}();`);
    ok(at > 0, `main.js: ${tick}() steht nicht im Zweig der Fahrt`);
    if (at < 0) continue;
    // der Kopf des Zweigs: das letzte „if (“ eine Ebene höher davor
    const kopf = main.slice(0, at).match(/\n {6}if \(([^\n]*)\) \{\n(?![\s\S]*\n {6}if \()/);
    ok(kopf && kopf[1].includes(`${run}.on`), `main.js: Der Zweig mit ${tick}() öffnet sich mit „${kopf ? kopf[1] : '?'}“, nicht mit ${run}.on – endet der Stream von außen, bleibt die Szene im Abspann stehen`);
  }
}

// … und in der Startszene (Code-Audit 11 R46-D3, 20.12.2026): Sie gehört zum Zustand 'charge', nicht zur Fahrt, und lief
// nach dem Ende weiter – „Wir sind live.“, Mini Adams Sync-Code und OMIs Gruß an einen gebuchten Stream, dann „Tipp: …“.
// Endet der Stream in ihr, ist sie gleich vorbei (chargeStep), niemand geht mehr live (streamStart), und toDrive zeigt
// weder HUD noch Tipps.
{
  const { readFileSync } = await import('node:fs');
  const start = readFileSync(new URL('../src/scenes/start.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const schritt = /export function chargeStep\(dt\) \{\n([\s\S]*?)\n\}/.exec(start)?.[1] ?? '';
  const vorher = schritt.slice(0, schritt.indexOf('const t = m.stateT'));
  ok(/if \(m\.game\.over[^\n]*\) \{[\s\S]*liveOff\(\);[\s\S]*m\.stateT = S\.end;/.test(vorher), 'scenes/start.js chargeStep: Endet der Stream in der Startszene, ist sie nicht gleich vorbei (liveOff, stateT = SCENE.end)');
  for (const [wo, text] of [['chargeStep', schritt], ['toDrive', /\nfunction toDrive\(\) \{\n([\s\S]*?)\n\}/.exec(main)?.[1] ?? '']]) {
    for (const z of text.split('\n').filter((l) => /streamStart\(\)/.test(l))) ok(/game\.over/.test(z) || wo === 'toDrive', `${wo}: „${z.trim()}“ beginnt den Stream auch nach seinem Ende`);
  }
  const td = /\nfunction toDrive\(\) \{\n([\s\S]*?)\n\}/.exec(main)?.[1] ?? '';
  ok(td && td.indexOf('if (game.over) return;') >= 0 && td.indexOf('if (game.over) return;') < td.indexOf('ui.show(true)'), 'main.js toDrive: Nach dem Ende des Streams gehen HUD, Beginn des Streams und Tipps trotzdem an');
}

const felder = Object.entries(RUNS).map(([n, r]) => `${n} ${Object.keys(r).length - Object.keys(BLEIBT[n]).length} von ${Object.keys(r).length}`).join(', ');
console.log(fails ? `szenen-neustart-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `szenen-neustart-test: alles gut (${checks} Prüfungen; nach Neustart und Titel wie nach dem Laden: ${felder} Feldern)`);
process.exit(fails ? 1 : 0);

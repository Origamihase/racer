// Prüft die Menüs ohne Browser. Steuerung (src/ui/controls.js): Jede belegte Taste, jeder belegte Gamepad-Knopf und
// jeder Touch-Knopf steht in der Übersicht bei seiner Aktion, und dort steht nichts, was nirgends belegt ist; die
// Tasten der Tipps der ersten Minuten und von „So steuerst du“ sind echte Belegungen; das Gamepad löst die Aktionen
// seiner Tabelle wirklich aus; die Übersicht ist auch aus der Pause erreichbar. Feedback: ein Link zu GitHub im Titel
// und in der Pause, und das Spiel selbst sendet nichts. Abspann: Jeder, der in einem simulierten Stream gespendet,
// geboten, Abos verschenkt hat, VIP wurde oder geraidet hat, steht unter „Danke an“ mit seiner Summe.
// node tools/menues-test.mjs
import { mainSource } from './lib/main-source.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTIONS, PAD_BUTTONS, PAD_DRIVE, Input, menuPadState, padRoll, GLOBAL_KEYS } from '../src/input.js';
import { AKTIONEN, TOUCH_BUTTONS, TOUCH_LABELS } from '../src/ui/touch.js';
import { FULLSCREEN_KEY } from '../src/ui/fullscreen.js';
import { controlRows, keyName, padName, touchOf, deviceKey } from '../src/ui/controls.js';
import { TIPS, ORDER } from '../src/ui/first-tips.js';
import { hintRows } from '../src/ui/drive-hint.js';
import { FEEDBACK } from '../src/ui/menus.js';
import { thanksGroups } from '../src/ui/abspann.js';
import { fmtBetrag, CREW, INCOME } from '../src/data.js';
import { RAIDER } from '../src/game/grosse.js';
import { LAFAMILA_TEXT } from '../src/data-lafamila.js';
import { fmtNum } from '../src/util.js';
import { fmtOdo } from '../src/map/navroute.js';
import { places } from '../src/map/graph.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// ---------- Steuerung ----------
const rows = controlRows();
const rowOf = (action) => rows.filter((r) => r.id.split('/').includes(action));
// eine Zelle kann ein Paar nennen („← →“, „A D“): einzeln vergleichen
const chips = (list) => list.flatMap((k) => k.split(' '));

// jede Taste der Tastatur bei ihrer Aktion
for (const [code, action] of Object.entries(ACTIONS)) {
  const rs = rowOf(action);
  ok(rs.length > 0, `Taste ${code} (${action}): keine Zeile`);
  for (const r of rs) ok(chips(r.keys).includes(keyName(code)), `Taste ${code}: fehlt in „${r.text}“ (${r.keys.join(' | ')})`);
}
ok(rowOf('fullscreen').some((r) => r.keys.includes(keyName(FULLSCREEN_KEY))), `Vollbild-Taste ${FULLSCREEN_KEY} fehlt`);
// jeder Gamepad-Knopf bei seiner Aktion, dazu Stick, Trigger und Steuerkreuz der Fahrt
for (const [i, action] of Object.entries(PAD_BUTTONS)) {
  const rs = rowOf(action);
  ok(rs.length > 0, `Knopf ${i} (${action}): keine Zeile`);
  for (const r of rs) ok(r.pad.includes(padName(+i)), `Knopf ${i}: ${padName(+i)} fehlt in „${r.text}“ (${r.pad.join(' | ')})`);
}
for (const k of ['gas', 'brake']) {
  for (const i of PAD_DRIVE[k]) ok(rowOf(k)[0].pad.includes(padName(i)), `${k}: Knopf ${padName(i)} fehlt`);
}
ok(chips(rowOf('left')[0].pad).includes(padName(PAD_DRIVE.left).split(' ')[1]) && chips(rowOf('right')[0].pad).includes(padName(PAD_DRIVE.right).split(' ')[1]), 'Lenken: Steuerkreuz fehlt');
ok(rowOf('left')[0].pad.some((p) => /Stick/.test(p)), 'Lenken: Stick fehlt');
ok(padName(PAD_DRIVE.left) === '✚ ←' && padName(PAD_DRIVE.right) === '✚ →' && padName(PAD_DRIVE.gas[0]) === 'RT' && padName(PAD_DRIVE.brake[0]) === 'LT', 'Gamepad-Namen der Fahrt stimmen nicht');
// jeder Touch-Knopf bei seiner Aktion, dazu Lenken und Pedale
for (const t of TOUCH_BUTTONS) {
  const rs = rowOf(t.action);
  ok(rs.length > 0, `Touch ${t.label}: keine Zeile`);
  if (t.action === 'aktion') {
    for (const a of Object.keys(AKTIONEN)) ok(rows.some((r) => r.touch.includes(touchOf(a))), 'Aktionstaste fehlt für ' + a);
    continue;
  }
  for (const r of rs) ok(r.touch.includes(touchOf(t.action)), `Touch ${t.label}: fehlt in „${r.text}“`);
}
ok(rowOf('left')[0].touch.includes(TOUCH_LABELS.drag) && chips(rowOf('left')[0].touch).includes(TOUCH_LABELS.left) && chips(rowOf('right')[0].touch).includes(TOUCH_LABELS.right), 'Touch-Lenken fehlt');
ok(rowOf('gas')[0].touch.includes(TOUCH_LABELS.gas) && rowOf('brake')[0].touch.includes(TOUCH_LABELS.brake), 'Touch-Pedale fehlen');

// nichts, was nirgends belegt ist: jede Kappe ist eine Taste der Tabelle, ein Knopf der Tabelle oder ein Touch-Knopf
const realKeys = new Set([...Object.keys(ACTIONS), FULLSCREEN_KEY].map(keyName));
const realPad = new Set([...Object.keys(PAD_BUTTONS).map((i) => padName(+i)), ...PAD_DRIVE.gas.map(padName), ...PAD_DRIVE.brake.map(padName), '✚', '←', '→', '↑', '↓']);
if (PAD_DRIVE.stick === 0 || PAD_DRIVE.stick === 2) realPad.add(PAD_DRIVE.stick === 0 ? 'Linker Stick' : 'Rechter Stick');
// Touch: die Knöpfe der Liste, Lenken und Pedale und Dinge, die es im Spiel wirklich gibt (Quelle geprüft)
const realTouch = new Set([...TOUCH_BUTTONS.map((t) => touchOf(t.action)), ...Object.keys(AKTIONEN).map(touchOf), ...Object.values(TOUCH_LABELS), '⛶ im Menü', '✕ am Tipp', '📻 im Menü', 'Ware antippen']);
ok(/radioLabel\(\), 'radio'/.test(src('src/ui/menus.js')), 'Radio-Knopf 📻 in der Pause fehlt');
ok(/radioKnopf\(menu\)/.test(src('src/ui/menus.js')), 'Radio-Knopf 📻 im Titel fehlt');
// fullscreenchange schreibt nur die Vollbild-Knöpfe um, nicht das Radio daneben (sonst zweimal „Vollbild beenden“, 27.11.)
ok(/onFullscreenChange\([\s\S]{0,300}querySelectorAll\('\.fs-btn\[data-action="vollbild"\]'\)/.test(src('src/ui/menus.js')), 'Vollbild-Wechsel benennt auch das Radio um');
ok(/⛶/.test(src('src/ui/fullscreen.js')) && /fs-btn/.test(src('src/ui/menus.js')), 'Vollbild-Knopf ⛶ im Menü fehlt');
// auch im Abspann (Akku leer, Stream vorbei): neben „Nochmal fahren“, „Shop“ und „Hauptmenü“
ok(/render_over[\s\S]*?over-menu[\s\S]{0,600}?'vollbild', 'fs-btn'[\s\S]*?this\.routeBlock/.test(src('src/ui/menus.js')), 'Vollbild-Knopf im Abspann fehlt');
ok(/hint-close', card, '✕'/.test(src('src/ui/drive-hint.js')), 'das ✕ am Tipp fehlt');
// keine Szene lässt sich überspringen, auch die Startszene nicht (16.12.2026): kein Tipp aufs Bild, keine Zeile in der Steuerung
ok(!/renderer\.domElement\.addEventListener\('pointerdown'[\s\S]{0,120}anyKey = true/.test(mainSource()), 'ein Tipp aufs Bild überspringt wieder eine Szene');
ok(!rows.some((r) => r.id === 'skip' || /überspring/i.test(r.text + (r.note || ''))), 'Steuerung nennt wieder „Szene überspringen“');
for (const r of rows) {
  ok(r.text && r.text.length <= 40, `„${r.text}“: Text fehlt oder ist zu lang`);
  ok(!r.note || r.note.length <= 160, `„${r.text}“: Erklärung zu lang für das Handy`);
  ok(r.keys.length + r.pad.length + r.touch.length > 0, `„${r.text}“: auf keinem Gerät belegt`);
  for (const k of r.keys) ok(chips([k]).every((c) => realKeys.has(c)), `„${r.text}“: Taste ${k} ist nicht belegt`);
  for (const k of r.pad) ok(chips([k]).every((c) => realPad.has(c)) || realPad.has(k), `„${r.text}“: Knopf ${k} ist nicht belegt`);
  for (const k of r.touch) ok(realTouch.has(k) || chips([k]).every((c) => realTouch.has(c)), `„${r.text}“: Touch ${k} gibt es nicht`);
}
ok(new Set(rows.map((r) => r.id)).size === rows.length, 'zwei Zeilen mit derselben id');
// alle Aktionen der Tabellen kommen vor (auch die nur am Gamepad oder nur auf Touch)
for (const a of new Set([...Object.values(ACTIONS), ...Object.values(PAD_BUTTONS), ...TOUCH_BUTTONS.map((t) => t.action)])) ok(rowOf(a).length > 0, `Aktion ${a} fehlt`);

// die Tipps der ersten Minuten und „So steuerst du“ nennen nur echte Belegungen
const DEV = { keyboard: 'keys', gamepad: 'pad', touch: 'touch' };
for (const id of ORDER) {
  const action = TIPS[id].action;
  for (const device of Object.keys(DEV)) {
    for (const [k] of TIPS[id].rows(device)) {
      for (const c of k) ok(action && rowOf(action)[0][DEV[device]].includes(c), `Tipp ${id} (${device}): ${c} ist nicht die Belegung`);
    }
    if (action && device !== 'touch') ok(TIPS[id].rows(device)[0][0][0] === deviceKey(action, device), `Tipp ${id} (${device}): nicht die erste Belegung`);
  }
}
ok(TIPS.laden.rows('gamepad')[0][0][0] === padName(5) && padName(5) === 'RB', 'Laden-Tipp am Gamepad: nicht RB');
ok(TIPS.brunnen.rows('gamepad')[0][0][0] === padName(5) && padName(5) === 'RB', 'BrunnenTV-Tipp am Gamepad: nicht RB');
for (const device of ['keyboard', 'gamepad']) {
  const real = device === 'keyboard' ? realKeys : new Set([...realPad, 'Stick']);
  for (const ds of [{}, { tipLane: true }]) {
    for (const [k, , , ...more] of hintRows(device, ds)) {
      for (const c of [k, ...more.map((m) => m[0])].flat()) ok(c === '/' || c === 'oder' || real.has(c), `So steuerst du (${device}): ${c} ist nicht belegt`);
    }
  }
}

// das Gamepad löst die Aktionen seiner Tabelle aus (Standard-Belegung, ein Pad, ein Druck je Knopf)
{
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  const pad = { index: 0, connected: true, timestamp: 0, axes: [0, 0, 0, 0], buttons };
  Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => [pad], configurable: true });
  const input = new Input();
  let t = 1000;
  for (const [i, action] of Object.entries(PAD_BUTTONS)) {
    buttons[i].pressed = true;
    input.poll((t += 16));
    ok(input.take(action) && input.anyKey, `Knopf ${padName(+i)}: löst ${action} nicht aus`);
    input.anyKey = false;
    input.poll((t += 16));
    ok(!input.take(action), `Knopf ${padName(+i)}: gehalten löst ${action} zweimal aus`);
    buttons[i].pressed = false;
    input.poll((t += 16));
  }
  // ein Knopf ohne Aktion zählt trotzdem als Taste (überspringt eine Szene)
  buttons[10].pressed = true;
  input.poll((t += 16));
  ok(input.anyKey, 'L3: zählt nicht als Taste');
  buttons[10].pressed = false;
  buttons[PAD_DRIVE.gas[0]].value = 1;
  input.poll((t += 16));
  ok(input.throttle === 1, 'RT gibt keinen Strom');
  buttons[PAD_DRIVE.gas[0]].value = 0;
  // Die Farbwette verwertet genau eine frische Kante, nie das Halten einer Richtung.
  for (const dir of ['left', 'right']) {
    buttons[PAD_DRIVE[dir]].pressed = true;
    input.poll((t += 16));
    ok(input.take(dir), 'Steuerkreuz ' + dir + ' fehlt beim Tipp');
    input.poll((t += 16));
    ok(!input.take(dir), 'Steuerkreuz ' + dir + ' löst beim Halten noch einmal aus');
    buttons[PAD_DRIVE[dir]].pressed = false;
    input.poll((t += 16));
  }
  // Steuerkreuz gehalten, dann das Pad getrennt: die Lenkung lässt los (es kommt kein Loslassen mehr vom Pad)
  buttons[PAD_DRIVE.left].pressed = true;
  input.poll((t += 16));
  input.poll((t += 16));
  ok(input.steer === -1, 'Steuerkreuz links lenkt nicht');
  pad.connected = false;
  input.poll((t += 16));
  input.poll((t += 16));
  ok(input.steer === 0 && !Object.keys(input.padSteer).length, `Pad getrennt bei gehaltenem Steuerkreuz: lenkt weiter (${input.steer})`);
  // wieder verbunden, Steuerkreuz noch gehalten: lenkt wieder; releaseAll lässt es los, gehalten lenkt es danach weiter
  pad.connected = true;
  input.poll((t += 16));
  input.poll((t += 16));
  ok(input.steer === -1, 'Pad wieder verbunden: Steuerkreuz lenkt nicht');
  input.releaseAll(t);
  ok(!Object.keys(input.padSteer).length, 'releaseAll: Steuerkreuz bleibt gemerkt');
  buttons[PAD_DRIVE.left].pressed = false;
  input.poll((t += 16));
  input.poll(t + 16);
  ok(input.steer === 0, 'Steuerkreuz losgelassen: lenkt weiter');
  delete globalThis.navigator.getGamepads;
}
// Gamepad im Menü: jedes verbundene Pad zählt, wie in der Fahrt (Audit 11 R9-I1, 19.12.2026: pollMenuPad las nur das
// erste Pad der Liste – mit einem zweiten Pad oder einem Gerät, das sich als Gamepad meldet, auf Platz 0 kam das Pad
// nicht durch Titel und Pause). Jede Taste des Menüs am zweiten von drei Pads (das erste ruht, das dritte ist getrennt)
{
  const mk = (index, connected = true) => ({ index, connected, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
  const FELD = { up: [12, 1, -0.9], down: [13, 1, 0.9], left: [14, 0, -0.9], right: [15, 0, 0.9], a: [0], b: [1], start: [9] };
  for (const [k, [knopf, achse, wert]] of Object.entries(FELD)) {
    for (const weg of ['knopf', 'stick']) {
      if (weg === 'stick' && achse === undefined) continue;
      const pads = [mk(0), mk(1), mk(2, false)];
      if (weg === 'knopf') pads[1].buttons[knopf].pressed = true;
      else pads[1].axes[achse] = wert;
      const st = menuPadState(pads);
      ok(st[k] && Object.keys(FELD).every((j) => j === k || !st[j]), `Menü-Gamepad: ${k} (${weg}) am zweiten Pad ergibt ${JSON.stringify(st)}`);
      // das getrennte Pad zählt nicht
      const tot = [mk(0), mk(1, false)];
      if (weg === 'knopf') tot[1].buttons[knopf].pressed = true;
      else tot[1].axes[achse] = wert;
      ok(!menuPadState(tot)[k], `Menü-Gamepad: ${k} (${weg}) eines getrennten Pads zählt`);
    }
  }
  const pads = [mk(0), null, mk(2)];
  pads[0].axes[3] = 0.3;
  pads[2].axes[3] = -0.8;
  ok(menuPadState(pads).ry === -0.8 && menuPadState([]).ry === 0, 'Menü-Gamepad: der rechte Stick des zweiten Pads scrollt nicht');
  // Die Karte rollt in einer Sekunde gleich weit, ob der Schirm 30, 60, 144 oder 240 Bilder zeigt (Code-Audit 11 R69-F1) –
  // auch bei leicht gekipptem Stick, wenn der Browser nur ganze Pixel nimmt
  const { Menus } = await import('../src/ui/menus.js');
  for (const ry of [0.3, -0.8, 1, 0.2]) {
    const weit = [30, 60, 144, 240].map((hz) => {
      let top = 5000;
      const card = { get scrollTop() { return top; }, set scrollTop(v) { top = Math.round(v); } };
      const menu = { current: 'over', screens: { over: { querySelector: () => card } }, rollRest: 0 };
      for (let i = 0; i < hz; i++) Menus.prototype.scroll.call(menu, padRoll(ry, 1 / hz));
      return top - 5000;
    });
    const soll = Math.abs(ry) > 0.25 ? Math.sign(ry) * (Math.abs(ry) - 0.25) * 1440 : 0;
    ok(weit.every((w) => Math.abs(w - soll) <= 1), `Rechter Stick auf ${ry}: Die Karte rollt je Sekunde ${weit.join(' / ')} Pixel (30 / 60 / 144 / 240 Bilder)`);
  }
  ok(!/function pollMenuPad[^]*?\n}\n/.exec(mainSource())?.[0].includes('for ('), 'main.js pollMenuPad: liest die Pads außerhalb von menuPadState');
  ok(mainSource().includes('const now = menuPadState(input.pads, input.ruhe);') && !mainSource().includes('getGamepads'), 'Menü und Fahrt müssen dieselbe Gamepad-Abfrage verwenden');
}
// Geräte, deren Belegung der Browser nicht kennt (mapping ''). Chrome zeigt sie der Seite schon, wenn eine Achse weit weg von
// der Mitte steht, also ohne dass jemand sie anfasst. (Code-Audit 11 R84-A211, 02.01.2027: Ein Lenkrad rollte mit seiner
// losgelassenen Bremse jede lange Karte ans Ende, ein Ganghebel im ersten Gang gab Strom, und eine Maus, die sich unter Linux
// als Joystick meldet, lenkte für immer nach links.)
{
  const geraet = (mapping, axes, n, unten = [], id = 'Gerät', index = 0) => ({ id, index, connected: true, mapping, timestamp: 0, axes, buttons: Array.from({ length: n }, (_, i) => ({ pressed: unten.includes(i), value: +unten.includes(i) })) });
  const druecke = (pad, i, an) => (pad.buttons[i] = { pressed: an, value: +an });
  const mit = (...pads) => {
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
    const input = new Input();
    let t = 1000;
    const lauf = (n = 2) => {
      let r;
      for (let i = 0; i < n; i++) {
        input.poll((t += 16));
        const m = menuPadState(input.pads, input.ruhe);
        r = { lenkt: input.steer, strom: input.throttle, bremst: input.brake, rollt: padRoll(m.ry, 1 / 60), menue: ['up', 'down', 'left', 'right'].filter((k) => m[k]).join(' '), a: m.a, geraet: input.lastDevice, neu: [...input.pressed].join(' '), abbruch: input.steerCancelled };
        input.endFrame();
      }
      return r;
    };
    return Object.assign(lauf, { pads, input });
  };
  const ruhig = (r) => !r.lenkt && !r.strom && !r.bremst && !r.rollt && !r.menue;
  try {
    // ein Lenkrad: Achse 0 das Rad, 1 bis 3 Kupplung, Strom und Bremse, losgelassen am Anschlag; 12 bis 17 die Gänge
    for (const los of [1, -1]) {
      for (const gang of [[], [12], [13], [14], [15], [17]]) {
        const rad = geraet('', [0.01, los, los, los], 25, gang);
        const lauf = mit(rad);
        const wo = `Lenkrad, Pedale losgelassen auf ${los}, ${gang.length ? 'Ganghebel auf Knopf ' + gang : 'Leerlauf'}`;
        let r = lauf(60);
        ok(ruhig(r), `${wo}: fährt oder blättert von allein (${JSON.stringify(r)})`);
        // (einmal auf die Bremse und wieder herunter: Danach rollt die Karte immer noch nicht)
        for (const k of [0.5, 0, -0.5, -1, 0, 1]) {
          rad.axes[3] = los * k;
          r = lauf();
        }
        ok(ruhig(r), `${wo}: Nach einem Tritt auf die Bremse rollt die Karte (${JSON.stringify(r)})`);
        rad.axes[0] = -0.7;
        r = lauf();
        ok(r.lenkt < -0.2 && !r.strom && !r.bremst, `${wo}: Das Rad lenkt nicht (${JSON.stringify(r)})`);
      }
    }
    // eine Maus oder Tastatur, die sich als Joystick meldet: alle Achsen für immer am Rand
    for (const rand of [-1, 1, -0.9921]) {
      const r = mit(geraet('', Array(6).fill(rand), 8))(60);
      ok(ruhig(r) && r.geraet !== 'gamepad', `Falscher Joystick, Achsen auf ${rand}: fährt oder blättert von allein (${JSON.stringify(r)})`);
    }
    // ein echtes Gamepad ohne bekannte Belegung: Wer es mit gekipptem Stick oder gedrücktem Steuerkreuz anschließt, lässt
    // einmal los, dann lenkt es. Seine anderen Knöpfe gelten gleich
    const pad = geraet('', [0.8, 0.8, 0, 0], 16, [0, PAD_DRIVE.left]);
    const lauf = mit(pad);
    let r = lauf();
    ok(ruhig(r) && r.a, `Gamepad ohne Belegung, beim Anschließen gedrückt: ${JSON.stringify(r)}`);
    pad.axes.fill(0);
    druecke(pad, PAD_DRIVE.left, false);
    ok(ruhig(lauf()), 'Gamepad ohne Belegung, losgelassen: fährt oder blättert');
    pad.axes[0] = 0.8;
    pad.axes[1] = -0.8;
    r = lauf();
    ok(r.lenkt > 0.3 && r.menue === 'up right', `Gamepad ohne Belegung: Der Stick wirkt nicht (${JSON.stringify(r)})`);
    for (const [i, soll] of [[PAD_DRIVE.left, 'lenkt'], [PAD_DRIVE.gas[0], 'strom'], [PAD_DRIVE.brake[0], 'bremst']]) {
      druecke(pad, i, true);
      r = lauf();
      ok(Math.abs(r[soll]) === 1, `Gamepad ohne Belegung: Knopf ${i} wirkt nicht (${JSON.stringify(r)})`);
      druecke(pad, i, false);
      lauf();
    }
    // In Ruhe ist nur, was auch den Wagen in Ruhe lässt: Steht das Rad oder ein Abzug beim Anschließen auf einem Viertel des Wegs,
    // geschieht nichts. Einmal losgelassen, wirkt beides genau wie mit bekannter Belegung. (Codex, 2.1.2027: Es fuhr los)
    const teil = (g, was, an) => (was === 'lenkt' ? (g.axes[0] = an) : (g.buttons[PAD_DRIVE[was === 'strom' ? 'gas' : 'brake'][0]] = { pressed: false, value: an }));
    for (const [was, wege] of [['lenkt', [0.13, 0.25, -0.29]], ['strom', [0.06, 0.25, 0.49]], ['bremst', [0.06, 0.25, 0.49]]]) {
      for (const weg of wege) {
        const g = geraet('', [0, 0, 0, 0], 16);
        teil(g, was, weg);
        const gang = mit(g);
        ok(ruhig(gang(60)), `Gerät ohne Belegung, beim Anschließen auf ${weg}: ${was} von allein`);
        teil(g, was, 0);
        ok(ruhig(gang()), `Gerät ohne Belegung, ${was} losgelassen`);
        teil(g, was, weg);
        const bekannt = geraet('standard', [0, 0, 0, 0], 16);
        const ist = gang()[was];
        teil(bekannt, was, weg);
        const soll = mit(bekannt)()[was];
        ok(soll !== 0 && ist === soll, `Gerät ohne Belegung, ${was} nach dem Loslassen auf ${weg}: ${ist} statt ${soll}`);
      }
    }
    // Ein anderes Gerät auf demselben Platz, getauscht, ohne dass ein Bild dazwischen den Platz leer sah: Es erbt nichts vom alten,
    // und was das alte noch hielt, ist los. Ein zweites Pad merkt davon nichts. (Codex, 2.1.2027: Es lenkte und gab Strom)
    for (const platz of [0, 1, 3]) {
      for (const seite of [-1, 1]) {
        const alt = geraet('', [0, 0, 0, 0], 16, [], 'altes Gerät', platz);
        const gang = mit(alt);
        gang();
        druecke(alt, PAD_DRIVE.left, true);
        druecke(alt, 0, true);
        ok(gang().lenkt === -1, `Platz ${platz}: Das Steuerkreuz des alten Geräts lenkt nicht`);
        const neu = geraet('', [seite, seite, 0, 0], 16, [0, PAD_DRIVE.gas[0], PAD_DRIVE.right], 'neues Gerät', platz);
        gang.pads[0] = neu;
        r = gang(1);
        ok(ruhig(r) && r.abbruch && r.neu === 'horn', `Platz ${platz}, getauscht: Das neue Gerät erbt etwas vom alten (${JSON.stringify(r)})`);
        ok(ruhig(gang(30)), `Platz ${platz}, getauscht: Das neue Gerät fährt danach von allein`);
        neu.axes.fill(0);
        for (const i of [0, PAD_DRIVE.gas[0], PAD_DRIVE.right]) druecke(neu, i, false);
        gang();
        neu.axes[0] = seite;
        druecke(neu, PAD_DRIVE.gas[0], true);
        r = gang();
        ok(r.lenkt === seite && r.strom === 1, `Platz ${platz}, getauscht: Das neue Gerät wirkt nach dem Loslassen nicht (${JSON.stringify(r)})`);
      }
      const zweites = geraet('standard', [0, 0, 0, 0], 17, [PAD_DRIVE.right, PAD_DRIVE.gas[0]], 'zweites Pad', platz + 1);
      const gang = mit(geraet('', [0, 0, 0, 0], 16, [], 'altes Gerät', platz), zweites);
      r = gang();
      ok(r.lenkt === 1 && r.strom === 1, 'Das zweite Pad wirkt nicht');
      gang.pads[0] = geraet('', [-1, 0, 0, 0], 16, [], 'neues Gerät', platz);
      r = gang(1);
      ok(r.lenkt === 1 && r.strom === 1 && !r.abbruch && !r.neu, `Platz ${platz}, getauscht: Das zweite Pad lässt los (${JSON.stringify(r)})`);
    }
    // mit bekannter Belegung gilt alles sofort, auch der rechte Stick
    r = mit(geraet('standard', [0.8, 0, 0, 1], 17, [PAD_DRIVE.gas[0]]))();
    ok(r.lenkt > 0.3 && r.strom === 1 && r.rollt > 0 && r.geraet === 'gamepad', `Gamepad mit Standardbelegung: wirkt nicht sofort (${JSON.stringify(r)})`);
  } finally {
    delete navigator.getGamepads;
  }
}
// Ein gesperrtes Gamepad darf weder die Fahrt noch das Menü anhalten. Fällt die Abfrage während der Fahrt
// aus, muss ein gehaltener Knopf loslassen. Die Tastatur bleibt bedienbar.
{
  const input = new Input();
  const pad = { index: 0, connected: true, axes: [], buttons: [] };
  pad.buttons[PAD_DRIVE.left] = { pressed: true };
  let calls = 0;
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value() {
    if (++calls === 1) return [pad];
    if (calls === 2) throw new DOMException('Gerät nicht verfügbar', 'InvalidStateError');
    if (calls === 3) return [pad];
    throw new DOMException('Gamepad gesperrt', 'SecurityError');
  } });
  try {
    input.onKey({ code: 'KeyW', preventDefault() {} }, true);
    for (const left of [true, false, true, false, false]) {
      input.poll();
      ok(input.steer === (left ? -1 : 0) && menuPadState(input.pads).left === left, 'Gamepad fehlt oder bleibt im Menü oder am Steuer hängen');
      ok(input.throttle === 1, 'Gamepad-Fehler unterbricht die Tastatur');
    }
    ok(calls === 4, 'Gamepad trotz dauerhafter Sperre jedes Bild erneut abgefragt');
  } finally {
    delete navigator.getGamepads;
  }
}
// Back schaltet die Tipps der ersten Minuten ab wie Enter (main.js: take('confirm')); die Übersicht, „So steuerst du“
// und der Tipp in der Steuerung nennen den Knopf
ok(deviceKey('confirm', 'gamepad') === 'Back' && rowOf('confirm')[0].pad.includes('Back'), 'Gamepad: kein Knopf schaltet die Tipps ab');
ok(/firstTips\.cur && input\.take\('confirm'\)\) tipsOff\(\)/.test(mainSource()), 'Tipps: confirm schaltet sie nicht ab');
ok(/deviceKey\('confirm', device\)/.test(src('src/ui/drive-hint.js')), 'So steuerst du: nennt die Taste zum Abschalten nicht');
ok(/\(am Gamepad \$\{padOf\('confirm'\)\[0\]\}\) oder ✕ schaltet sie ab/.test(src('src/ui/menus.js')), 'Steuerung: Tipp nennt Back nicht');

// die Übersicht ist im Titel und in der Pause zu erreichen
{
  const m = src('src/ui/menus.js');
  const block = (name) => m.slice(m.indexOf(`  render_${name}(`), m.indexOf('\n  }\n', m.indexOf(`  render_${name}(`)));
  ok(/'controls'\)/.test(block('title')), 'Titel: Knopf Steuerung fehlt');
  ok(/'controls'\)/.test(block('pause')), 'Pause: Knopf Steuerung fehlt');
  // „Steuerung“ und „So steuerst du“ erklären das Tippen gleich, bei beiden Einstellungen von „Spurwechsel per Tipp“.
  // (30.12.2026: Mit „Ein“ stand in der Steuerung weiter „Kurz tippen: ein Stück zur Seite, halten: Spur wechseln“)
  for (const tipLane of [false, true]) {
    const note = controlRows({ tipLane }).find((r) => r.id === 'left/right').note;
    const tipp = hintRows('keyboard', { tipLane, laneAssist: 'sanft' }).flat(2).join(' ');
    for (const t of tipLane ? ['tippen: eine Spur weiter', 'halten: frei lenken'] : ['tippen: ein Stück zur Seite', 'halten: Spur wechseln']) ok(note.includes(t) && tipp.includes(t), `Spurwechsel per Tipp ${tipLane ? 'ein' : 'aus'}: „${t}“ fehlt in der Steuerung („${note}“) oder in „So steuerst du“`);
  }
  // Das Navi-Ziel („Heinzelmännchenbrunnen, Köln“) lag am Handy in halber Breite auf der Zahl daneben (30.12.2026): Es
  // bekommt eine ganze Zeile, und keine Kachel lässt ihren Text hinaus
  ok(/k === 'Navi-Ziel' \? 'sum breit' : 'sum'/.test(block('pause')) && /\.sum\.breit \{ grid-column: 1 \/ -1; \}/.test(src('docs/style.css')) && /^\.sum \{[^}]*min-width: 0;[^}]*overflow-wrap: anywhere;/m.test(src('docs/style.css')), 'Pause: Das Navi-Ziel hat am Handy keine ganze Zeile, oder eine Kachel lässt ihren Text hinaus');
  ok(/controlRows\(driveSettings\(/.test(block('controls')), 'Steuerung: Zeilen nicht aus controls.js, oder ohne die Fahr-Einstellungen');
}

// ---------- Belegung der Tastatur (AZERTY, Dvorak) ----------
// (Audit 9, Befund BR7, 16.12.2026: Die Aktionen hängen an der physischen Taste (e.code), beschriftet waren sie mit dem
// Namen der US-Taste – auf AZERTY stand „W“ an der Taste, auf der Z steht, „M“ am Komma. Mit der Belegung des Systems
// (navigator.keyboard.getLayoutMap, Chrome und Edge) trägt jede Buchstabentaste in Übersicht, Tipps, „So steuerst du“,
// Hilfe und Titelhinweis ihr Zeichen; ohne Belegung bleiben die US-Namen. Die ganze Art: jede belegte Buchstabentaste,
// jede Zeile, der Titelhinweis am echten render_title, und kein Text der Oberfläche nennt eine Taste fest.)
{
  const ctl = await import('../src/ui/controls.js');
  const { node, all } = await import('./lib/fakedom.mjs');
  const { Menus } = await import('../src/ui/menus.js');
  const { DEFAULT_SAVE } = await import('../src/save.js');
  const US = Object.fromEntries([...Object.keys(ACTIONS), FULLSCREEN_KEY].map((c) => [c, keyName(c)]));
  const AZERTY = { KeyQ: 'a', KeyW: 'z', KeyE: 'e', KeyR: 'r', KeyA: 'q', KeyS: 's', KeyD: 'd', KeyF: 'f', KeyH: 'h', KeyK: 'k', KeyL: 'l', KeyM: ',', KeyZ: 'w', KeyX: 'x', KeyC: 'c', KeyV: 'v', KeyB: 'b', KeyP: 'p', Semicolon: 'm', Digit1: '&', Space: ' ' };
  const DVORAK = { KeyQ: "'", KeyW: ',', KeyE: '.', KeyR: 'p', KeyA: 'a', KeyS: 'o', KeyD: 'e', KeyF: 'u', KeyH: 'd', KeyK: 't', KeyL: 'n', KeyM: 'm', KeyZ: ';', KeyX: 'q', KeyC: 'j', KeyV: 'k', KeyB: 'x', KeyP: 'l', Semicolon: 's', Space: ' ' };
  const BUCHSTABEN = Object.keys(US).filter((c) => /^Key[A-Z]$/.test(c));
  const setL = typeof ctl.setKeyLayout === 'function' ? ctl.setKeyLayout : null;
  ok(setL && typeof ctl.loadKeyLayout === 'function', 'controls.js: keine Belegung der Tastatur (setKeyLayout, loadKeyLayout)');
  // der Hinweis am unteren Rand des Titels, am echten render_title (mit Vollbild)
  const titelHinweis = () => {
    const keep = globalThis.document;
    globalThis.document = { createElement: node, fullscreenEnabled: true, documentElement: { requestFullscreen() {} } };
    try {
      const s = node('div');
      Object.create(Menus.prototype).render_title(s, structuredClone(DEFAULT_SAVE));
      return all(s).find((n) => n.className === 'title-hint')?.textContent ?? '';
    } finally {
      globalThis.document = keep;
    }
  };
  for (const [name, L] of [['AZERTY', AZERTY], ['Dvorak', DVORAK]]) {
    setL?.(new Map(Object.entries(L)));
    for (const c of BUCHSTABEN) ok(ctl.keyName(c) === L[c].toUpperCase(), `${name}: ${c} heißt „${ctl.keyName(c)}“ statt „${L[c].toUpperCase()}“`);
    for (const c of Object.keys(US).filter((x) => !BUCHSTABEN.includes(x))) ok(ctl.keyName(c) === US[c], `${name}: ${c} heißt „${ctl.keyName(c)}“ statt „${US[c]}“`);
    const rs = ctl.controlRows();
    for (const [c, a] of Object.entries(ACTIONS)) {
      const r = rs.filter((x) => x.id.split('/').includes(a));
      ok(r.length > 0 && r.every((x) => chips(x.keys).includes(ctl.keyName(c))), `${name}: Übersicht „${r.map((x) => x.text).join(', ')}“ nennt ${c} nicht als „${ctl.keyName(c)}“ (${r.map((x) => x.keys.join(' | ')).join(' / ')})`);
      ok(ctl.deviceKey(a, 'keyboard') === ctl.keysOf(a)[0], `${name}: Tipp zu ${a} nennt „${ctl.deviceKey(a, 'keyboard')}“`);
    }
    // „So steuerst du“ mit Tastatur (drive-hint.js hintRows): jede Tastenkappe ist der Name einer Taste, die die Aktion
    // ihrer Zeile auslöst, in dieser Belegung (Code-Audit 11 R29-E3, 19.12.2026: dort standen die US-Namen fest – auf
    // AZERTY „A D“ und „W“, während der Titel „ZQSD“ sagte)
    {
      const { hintRows } = await import('../src/ui/drive-hint.js');
      const AKTION = { lenken: ['left', 'right'], Strom: ['gas'], Bremse: ['brake'], Kamera: ['camera'], Pause: ['pause'], Hupe: ['horn'] };
      let kappen = 0;
      for (const ds of [{ tipLane: false }, { tipLane: true }]) {
        for (const [k, text, , ...more] of hintRows('keyboard', ds)) {
          for (const [kk, tt] of [[k, text], ...more]) {
            const akt = AKTION[tt];
            const namen = new Set(Object.keys(ACTIONS).filter((c) => akt?.includes(ACTIONS[c])).map(ctl.keyName));
            for (const kap of kk.filter((x) => x !== '/' && x !== 'oder')) {
              kappen++;
              ok(akt && namen.has(kap), `${name}: „So steuerst du“, Zeile „${tt}“: Taste „${kap}“ löst ${akt ? akt.join('/') : 'nichts Bekanntes'} nicht aus (dort: ${[...namen].join(' ')})`);
            }
          }
        }
      }
      ok(kappen >= 20, `„So steuerst du“: nur ${kappen} Tastenkappen geprüft`);
    }
    const hinweis = titelHinweis();
    // (vier Buchstaben am Stück wie „WASD“, sonst mit Abstand: „, A O E“)
    const vier = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((c) => L[c].toUpperCase());
    const fahren = vier.join(vier.every((k) => /^\p{L}$/u.test(k)) ? '' : ' ');
    ok(hinweis.includes(`Pfeiltasten oder ${fahren}: fahren`) && hinweis.includes(`${L.KeyF.toUpperCase()}: Vollbild`), `${name}: Titelhinweis „${hinweis}“ (erwartet ${fahren} und ${L.KeyF.toUpperCase()})`);
  }
  // unbrauchbare Einträge (leer, Leerzeichen, tote Taste) und ohne Belegung: die US-Namen
  setL?.(new Map(Object.entries({ KeyW: '', KeyA: ' ', KeyS: 'Dead', KeyD: 'dd' })));
  ok(['KeyW', 'KeyA', 'KeyS', 'KeyD'].every((c) => ctl.keyName(c) === US[c]), `unbrauchbare Belegung: ${['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(ctl.keyName).join(' ')}`);
  setL?.(null);
  ok(Object.keys(US).every((c) => ctl.keyName(c) === US[c]) && titelHinweis().includes('Pfeiltasten oder WASD: fahren') && titelHinweis().includes('F: Vollbild'), `ohne Belegung: ${Object.keys(US).map(ctl.keyName).join(' ')} · „${titelHinweis()}“`);
  // laden: mit der Schnittstelle (dann then), ohne sie, mit Absage und mit Wurf – nie ein Fehler
  if (setL) {
    const keepNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const nav = (keyboard) => Object.defineProperty(globalThis, 'navigator', { value: { keyboard }, configurable: true, writable: true });
    let geladen = 0;
    nav({ getLayoutMap: () => Promise.resolve(new Map(Object.entries(AZERTY))) });
    ctl.loadKeyLayout(() => geladen++);
    await new Promise((r) => setTimeout(r, 0));
    ok(geladen === 1 && ctl.keyName('KeyW') === 'Z', `loadKeyLayout: then ${geladen}-mal, KeyW heißt „${ctl.keyName('KeyW')}“`);
    setL(null);
    let fehler = null;
    try {
      nav(undefined);
      ctl.loadKeyLayout(() => geladen++);
      nav({ getLayoutMap: () => Promise.reject(new Error('SecurityError')) });
      ctl.loadKeyLayout(() => geladen++);
      nav({ getLayoutMap: () => { throw new Error('SecurityError'); } });
      ctl.loadKeyLayout(() => geladen++);
      await new Promise((r) => setTimeout(r, 0));
    } catch (e) {
      fehler = e;
    }
    ok(!fehler && geladen === 1 && ctl.keyName('KeyW') === 'W', `loadKeyLayout ohne Schnittstelle, mit Absage oder Wurf: ${fehler && fehler.message}, then ${geladen}-mal, KeyW „${ctl.keyName('KeyW')}“`);
    if (keepNav) Object.defineProperty(globalThis, 'navigator', keepNav);
    else delete globalThis.navigator;
  }
  ok(/^loadKeyLayout\(\(\) => \{\s*if \(menus\.current === 'title' \|\| menus\.current === 'controls'\) menus\.refresh\(menus\.current\);\s*\}\);$/m.test(src('src/main.js')), 'main.js: lädt die Belegung nicht (loadKeyLayout) oder zeichnet Titel und Steuerung danach nicht neu');
  // kein Text der Oberfläche nennt eine Taste fest („WASD“, „F: …“, „M = …“): Tasten kommen aus controls.js
  const fest = [];
  for (const dir of ['src/', 'src/ui/', 'src/game/', 'src/game/parts/', 'src/main/', 'src/scenes/']) {
    for (const f of readdirSync(new URL('../' + dir, import.meta.url)).filter((x) => x.endsWith('.js'))) {
      const code = src(dir + f).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((z) => z.replace(/(^|[^:'"`\\])\/\/.*$/, '$1'));
      code.forEach((z, i) => {
        // (auch „Taste L“ und „dann K“ in Hinweisen am Rand: Code-Audit 11 R40-E1 – sie gehören zu controls.js hinweisTaste;
        // und „V Kamera“ im kurzen Tipp beim Losfahren, R40-E2 – drive-hint.js kurzTipp)
        for (const m of z.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) if (/\bWASD\b|(^|[\s·(„])[A-Z](?:: | = )|\b(?:Taste|dann|Jedes) [A-Z](?![\p{L}\d])|(^|[\s·(„])[A-Z] (?:lenken|Strom|Bremse|Kamera|Pause|Hupe|Chat|Ton|Radio|Megafon|BrunnenTV|Laden)\b/u.test(m[2])) fest.push(`${dir}${f}:${i + 1} „${m[2].slice(0, 70)}“`);
      });
    }
  }
  ok(fest.length === 0, `Taste fest im Text (statt keyName/keysOf): ${fest.join(' · ')}`);
}

// ---------- Hinweise am Rand nennen die Taste des Geräts (Code-Audit 11 R40-E1, 20.12.2026) ----------
// „⛲ BrunnenTV hier: Taste B“, „🔌 Ladesäule: Jetzt laden mit Taste L“ und „🔌 Ladestopp einplanen: Taste L“ standen
// fest da – auch am Gamepad (dessen B schaltet die Kamera um; BrunnenTV ist RB, Laden LB) und auf Dvorak (dort heißen die
// Tasten X und N). Am echten Spiel (stream-sim): Jeder dieser Hinweise nennt mit „Taste …“ bzw. am Gamepad „Knopf …“
// eine, die am Gerät des Spielers die Aktion auslöst. (Die Hinweise am Kaugummiautomaten prüft kaugummi-test 7c.)
{
  const { setKeyLayout } = await import('../src/ui/controls.js');
  const DVORAK = { KeyE: '.', KeyB: 'x', KeyL: 'n', KeyK: 't' };
  const namen = (action, device) =>
    device === 'gamepad'
      ? Object.keys(PAD_BUTTONS).filter((i) => PAD_BUTTONS[i] === action).map((i) => 'Knopf ' + padName(+i))
      : Object.keys(ACTIONS).filter((c) => ACTIONS[c] === action).map((c) => 'Taste ' + keyName(c));
  let n = 0;
  for (const [lay, L] of [['US', null], ['Dvorak', DVORAK]]) {
    setKeyLayout(L && new Map(Object.entries(L)));
    for (const device of [undefined, 'keyboard', 'gamepad']) {
      const wo = `${lay}, ${device || 'ohne Gerät'}`;
      const sim = makeStream({ seed: 3 });
      sim.step(2);
      const g = sim.game;
      g.device = device;
      // neben einem Brunnen auf dem Weg und einer Ladesäule (Game.wayOffer, Akku.chargeOffer)
      g.wayOffer = () => ({});
      sim.log.toast.length = 0;
      sim.step(0.2);
      g.wayOffer = () => null;
      g.akku.chargeOffer = () => true;
      sim.step(0.2);
      g.akku.chargeOffer = () => null;
      sim.step(0.2);
      // OMIs Akku-Warnung mit dem Angebot „Ladestopp einplanen“ (wie stopp-test: Akku 22 %, ein Park voraus)
      const park = { name: 'Ladepark Testhausen', km: 12, m: 2000, realM: 300, park: 1, post: -1, planned: false };
      const trip = { scale: 1, km: 0, stop: -1, post: -1, version: 0, restsAhead: (k) => [park].slice(0, k), pastTarget: () => null };
      g.world.trip = () => trip;
      g.player.battery = 22;
      g.akku.warned = 0;
      g.akku.meter.next = 0;
      g.akku.journeyBattery();
      g.t += 1;
      for (const q of g.queue.splice(0)) q.fn();
      for (const [key, action, vor] of [['brunnenHier', 'aktion', '⛲ BrunnenTV hier: '], ['ladenHier', 'aktion', '🔌 Ladesäule: Jetzt laden mit '], ['ladestopp', 'aktion', '🔌 Ladestopp einplanen: ']]) {
        const t = sim.log.toast.find((x) => x.key === key);
        const soll = namen(action, device).map((k) => vor + k);
        n++;
        ok(t && soll.includes(t.text), `${wo}: Hinweis „${t ? t.text : '–'}“ (erwartet ${soll.join(' oder ')})`);
      }
    }
  }
  setKeyLayout(null);
  ok(n === 18, `Hinweise am Rand: nur ${n} geprüft`);
}

// ---------- Der kurze Tipp beim Losfahren nennt die Tasten des Geräts (Code-Audit 11 R40-E2, 20.12.2026) ----------
// Nach dem ersten Start zeigt main.js toDrive statt „So steuerst du“ einen kurzen Tipp; dort stand „V Kamera“ fest – am
// Gamepad schaltet B die Kamera, auf Dvorak heißt die Taste K. Jede Kappe des Tipps löst am Gerät aus, was daneben steht.
{
  const { kurzTipp } = await import('../src/ui/drive-hint.js');
  const { setKeyLayout } = await import('../src/ui/controls.js');
  const AZ = { KeyV: 'v', KeyW: 'z', KeyA: 'q' };
  const DV = { KeyV: 'k', KeyW: ',', KeyA: 'a' };
  const AKT = { lenken: ['left', 'right'], Strom: ['gas'], Bremse: ['brake'], Kamera: ['camera'] };
  const padKappen = (a) => [...Object.keys(PAD_BUTTONS).filter((i) => PAD_BUTTONS[i] === a), ...Object.entries(PAD_DRIVE).filter(([k]) => k === a).flatMap(([, v]) => [].concat(v))].map((i) => padName(+i).replace(/^✚ /, ''));
  let geprueft = 0;
  for (const [lay, L] of [['US', null], ['AZERTY', AZ], ['Dvorak', DV]]) {
    setKeyLayout(L && new Map(Object.entries(L)));
    for (const device of ['keyboard', 'gamepad']) {
      const t = typeof kurzTipp === 'function' ? kurzTipp(device) : '';
      const teile = t.replace(/^Tipp: /, '').split(' · ');
      ok(teile.length === 4, `${lay}, ${device}: kurzer Tipp „${t}“`);
      for (const teil of teile) {
        const w = teil.split(' ');
        const wort = w.pop();
        const namen = new Set(AKT[wort]?.flatMap((a) => (device === 'gamepad' ? padKappen(a) : Object.keys(ACTIONS).filter((c) => ACTIONS[c] === a).map(keyName))));
        for (const kap of w) {
          geprueft++;
          ok(namen.has(kap), `${lay}, ${device}: kurzer Tipp „${teil}“ – ${kap} löst ${wort} nicht aus (dort: ${[...namen].join(' ')})`);
        }
      }
    }
  }
  setKeyLayout(null);
  ok(geprueft >= 24, `kurzer Tipp: nur ${geprueft} Kappen geprüft`);
  ok(/kurzTipp\(input\.lastDevice\)/.test(src('src/main.js')), 'main.js toDrive: der kurze Tipp kommt nicht aus kurzTipp(input.lastDevice)');
}

// ---------- Feedback ----------
// ein Link zu einem neuen Issue auf GitHub (neuer Tab, noopener, nichts angehängt) im Titel und in der Pause; das Spiel
// selbst sendet nichts – im ganzen Quelltext gibt es keinen Weg ins Netz
{
  const m = src('src/ui/menus.js');
  ok(FEEDBACK.url === 'https://github.com/Origamihase/racer/issues/new', `Feedback: falsche Adresse ${FEEDBACK.url}`);
  // (der erste Teil steht immer da, der zweite, wo Platz ist: in der Pause und im Titel quer auf dem Handy)
  const hinweis = FEEDBACK.hint + FEEDBACK.mehr;
  ok(/GitHub/.test(FEEDBACK.hint) && /sendet nichts/.test(hinweis) && hinweis.length <= 50, `Feedback: Hinweis „${hinweis}“`);
  const fn = m.slice(m.indexOf('function feedbackLink('), m.indexOf('\n}\n', m.indexOf('function feedbackLink(')));
  ok(/a\.href = FEEDBACK\.url;/.test(fn) && /a\.target = '_blank';/.test(fn) && /a\.rel = 'noopener';/.test(fn), 'Feedback: kein Link in neuem Tab mit noopener');
  ok(/el\('a', 'btn feedback'/.test(fn), 'Feedback: kein .btn (Tastatur und Gamepad erreichen ihn nicht)');
  const block = (name) => m.slice(m.indexOf(`  render_${name}(`), m.indexOf('\n  }\n', m.indexOf(`  render_${name}(`)));
  ok(/feedbackLink\(/.test(block('title')), 'Titel: Feedback fehlt');
  ok(/feedbackLink\(/.test(block('pause')), 'Pause: Feedback fehlt');
  ok(/e\.code === 'Space' && document\.activeElement\.tagName === 'A'/.test(m), 'Leertaste öffnet den Link nicht');
  const net = /\bfetch\(|sendBeacon|XMLHttpRequest|WebSocket|EventSource|window\.open\(|navigator\.share/;
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(d, f.name)) : f.name.endsWith('.js') ? [join(d, f.name)] : []));
  const files = walk(fileURLToPath(new URL('../src', import.meta.url)));
  // Ausnahmen auf Wunsch des Besitzers: die eigene Startseite zum Update (unten) und src/verena.js fragt in ruhigen Momenten, ob Verena auf Twitch live ist –
  // ein GET an eine feste Adresse, ohne Cookies, ohne Herkunft, ohne Inhalt. Es geht nichts vom Spieler hinaus.
  const VERENA_JS = join('src', 'verena.js');
  const UPDATE_JS = join('src', 'ui', 'update.js');
  const talk = files.filter((f) => net.test(readFileSync(f, 'utf8')) && !f.endsWith(VERENA_JS) && !f.endsWith(UPDATE_JS));
  ok(files.length > 50 && !talk.length, `das Spiel spricht mit dem Netz: ${talk.join(', ')}`);
  const v = src('src/verena.js');
  const rufe = [...v.matchAll(/\bfetch\(([^)]*)\)/g)].map((x) => x[1]);
  ok(rufe.length === 1 && /^VERENA\.url, \{ cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ab\?\.signal \}$/.test(rufe[0]),
    `verena.js: Weg ins Netz nur als GET an VERENA.url ohne Cookies und Herkunft (${rufe.join(' · ')})`);
  ok(!/sendBeacon|XMLHttpRequest|WebSocket|EventSource|window\.open\(|navigator\.share|method:|body:/.test(v), 'verena.js: sendet mehr als eine Frage');
}

// ---------- „Beta“ im Titel (24.12.2026): Nur nach Bestätigung die eigene Seite frisch holen ----------
{
  const { pruefeUpdate, versionsText } = await import('../src/ui/update.js');
  const code = src('src/ui/update.js');
  ok((code.match(/\bfetch\(/g) || []).length === 1 && !/sendBeacon|XMLHttpRequest|WebSocket|EventSource|window\.open\(|navigator\.share|method:|body:/.test(code), 'Update: nur ein GET zur eigenen Seite');
  const vorher = { location: globalThis.location, fetch: globalThis.fetch, setTimeout: globalThis.setTimeout };
  const url = 'https://spiel.invalid/racer/index.html?debug';
  const seite = src('docs/index.html');
  const marke = (v) => seite.replace("s.src = 'game.js'", "s.src = 'game.js?v=" + v + "'").replace('href="style.css"', 'href="style.css?v=' + v + '"');
  const alt = 'abcd123';
  const neu = '123abcd';
  const stand = alt + ' 2026-12-24T11:29:00Z';
  ok(versionsText('dev', stand) === 'Unbekannt' && versionsText('', stand) === 'Unbekannt', 'Unbekannte Version trägt ein Datum');
  ok(versionsText(neu, stand) === neu && versionsText(alt, alt + ' kaputt') === alt, 'Versionsvergleich mit falschem Zeitpunkt');
  try {
    globalThis.location = new URL(url);
    globalThis.fetch = async () => ({ status: 200, text: async () => marke(alt).replace('<html ', '<html data-stand="' + stand + '" ') });
    const bekannt = await pruefeUpdate(new AbortController(), alt);
    ok(bekannt.stand === stand && versionsText(alt, bekannt.stand).endsWith('\u00a0Uhr'), 'Online-Zeitpunkt fehlt im Vergleich');
    ok((await pruefeUpdate(new AbortController(), 'dev')).status === 'neu', 'Unbekannte lokale Version: Update fehlt');
    for (const [fall, inhalt, status, soll] of [
      ['neu', marke(neu), 200, 'neu'], ['gleich', marke(alt), 200, 'gleich'], ['ohne Marke', seite, 200, 'neu'],
      ['kein Netz', null, 0, 'fehler'], ['Dienst ausgefallen', marke(neu), 503, 'fehler'], ['Teillieferung', marke(neu), 206, 'fehler'],
      ['Anmeldeseite', '<html>Bitte einloggen</html>', 200, 'fehler'], ['gemischter Stand', marke(neu).replace(neu, alt), 200, 'fehler'],
      ['Zeit abgelaufen', marke(neu), 200, 'fehler'],
    ]) {
      let n = 0;
      const ab = new AbortController();
      if (fall === 'Zeit abgelaufen') globalThis.setTimeout = (fn, ms) => {
        ok(ms === 8000, 'Update: Frist ist nicht acht Sekunden');
        fn();
      };
      globalThis.fetch = async (wo, opts) => {
        n++;
        ok(wo === url && opts.cache === 'reload' && opts.mode === 'same-origin' && opts.credentials === 'omit' && opts.referrerPolicy === 'no-referrer' && opts.redirect === 'error'
          && opts.signal === ab.signal && !opts.method && !opts.body, 'Update: falsche Adresse, Abruf aus dem Cache oder Daten mitgeschickt');
        if (inhalt === null) throw new Error('offline');
        return { status, text: async () => inhalt };
      };
      const { status: ist, online } = await pruefeUpdate(ab, alt);
      ok(online === (soll === 'fehler' ? null : fall === 'ohne Marke' ? '' : fall === 'gleich' ? alt : neu), 'Update: falsche Online-Version bei ' + fall);
      ok(n === 1 && ist === soll, `Update, ${fall}: ${n} Abrufe, ${ist} statt ${soll}`);
    }
  } finally {
    Object.assign(globalThis, vorher);
    if (!vorher.location) delete globalThis.location;
  }
}

// ---------- Vollbild und Esc ----------
// Esc im Vollbild gehört dem Browser (er beendet das Vollbild): Im Spiel ist derselbe Druck weder Pause noch „Zurück“,
// auch wenn der Browser die Taste erst kurz danach meldet. Jeder Wechsel kommt einmal (Safari meldet ihn doppelt) und
// sagt, wer ihn auslöste: Knopf und F (own) oder der Browser – dann hält main.js die Fahrt an, einmal.
{
  const fs = await import('../src/ui/fullscreen.js');
  let t = 1000;
  Object.defineProperty(globalThis.performance, 'now', { value: () => t * 1000, configurable: true });
  const on = {};
  const fire = () => ['fullscreenchange', 'webkitfullscreenchange'].forEach((k) => (on[k] || []).forEach((f) => f()));
  const doc = {
    fullscreenEnabled: true,
    fullscreenElement: null,
    documentElement: {
      requestFullscreen: () => ((doc.fullscreenElement = doc.documentElement), fire(), Promise.resolve()),
    },
    exitFullscreen: () => ((doc.fullscreenElement = null), fire(), Promise.resolve()),
    addEventListener: (k, f) => (on[k] = on[k] || []).push(f),
  };
  globalThis.document = doc;
  const seen = [];
  fs.onFullscreenChange((ev) => seen.push(ev));
  const esc = { code: 'Escape', target: null, preventDefault() {} };
  fs.toggleFullscreen();
  ok(seen.length === 1 && seen[0].on && seen[0].own, `Vollbild per Knopf: ${JSON.stringify(seen)}`);
  ok(fs.escapeTaken(esc) && !fs.escapeTaken({ code: 'KeyP' }), 'Esc im Vollbild gehört nicht dem Browser (oder P auch)');
  const input = new Input();
  input.onKey(esc, true);
  ok(!input.take('pause') && !input.anyKey, 'Esc im Vollbild öffnet auch die Pause');
  // der Browser beendet es (Esc): gemeldet als seiner, die Taste zählt kurz danach noch zu ihm
  t += 5;
  doc.fullscreenElement = null;
  fire();
  ok(seen.length === 2 && !seen[1].on && !seen[1].own, `Esc beendet das Vollbild: ${JSON.stringify(seen[1])}`);
  input.onKey(esc, true);
  ok(!input.take('pause'), 'Esc, gleich nachdem der Browser das Vollbild beendet hat, öffnet die Pause');
  input.onKey({ ...esc, type: 'keyup' }, false);
  t += fs.ESC_GRACE + 0.01;
  input.onKey(esc, true);
  ok(input.take('pause'), 'Esc ohne Vollbild ist keine Pause mehr');
  input.onKey(esc, false);
  // Knopf hinein und wieder hinaus: beides vom Spiel, Esc ist gleich wieder die Pause
  fs.toggleFullscreen();
  t += 2;
  fs.toggleFullscreen();
  ok(seen.length === 4 && seen[2].own && seen[3].own && !seen[3].on, `Vollbild per Knopf aus: ${JSON.stringify(seen.slice(2))}`);
  ok(!fs.escapeTaken(esc), 'Esc nach dem Knopf „Vollbild beenden“ gehört noch dem Browser');
  // ein Wechsel, den der Browser verweigert, zählt nicht als eigener
  doc.documentElement.requestFullscreen = () => Promise.reject(new Error('verweigert'));
  fs.toggleFullscreen();
  await new Promise((r) => setTimeout(r, 0));
  doc.fullscreenElement = doc.documentElement;
  fire();
  ok(seen.length === 5 && seen[4].on && !seen[4].own, 'verweigerter Wechsel zählt als eigener');
  delete globalThis.performance.now;
  delete globalThis.document;
  // die Pause beim Verlassen durch den Browser (main.js), die Menüs lassen ihm sein Esc
  ok(/onFullscreenChange\(\(\{ on, own \}\) => \{\n  if \(!on && !own\) pause\(\);\n\}\);/.test(mainSource()), 'main.js hält die Fahrt nicht an, wenn der Browser das Vollbild beendet');
  ok(/onKey\(e\) \{\n    if \(!this\.current\) return;\n[^\n]*\n    if \(escapeTaken\(e\)\) return;/.test(src('src/ui/menus.js')), 'Menüs: Esc im Vollbild drückt „Zurück“');
  ok(/function pause\(\) \{\n  if \(state !== 'drive' \|\| paused \|\| game\.over\) return;/.test(mainSource()), 'pause() öffnet die Pause zweimal oder über einem beendeten Stream');
}

// ---------- Strg, Alt, ⌘ und Tastenwiederholungen ----------
// (Audit 9, Befunde BR1, BR5 und ZS5, 16.12.2026) Kurzbefehle mit Strg, Alt oder ⌘ gehören dem Browser: Mit ihnen löst
// keine Taste eine Spielaktion aus, lenkt, überspringt eine Szene oder nimmt dem Browser die Taste (preventDefault) – in
// der Fahrt (input.js), in den Menüs samt großer Karte (menus.js, mapscreen.js) und bei der Taste F (fullscreen.js).
// Und keine Wiederholung einer gehaltenen Taste wirkt wie ein neuer Druck: weder als Aktion noch als „jede Taste“
// (Startszene) noch in einem Menü als Klick, Zurück oder Weiterfahren. Jeder keydown-Hörer des Spiels steht unten in
// der Liste – ein neuer muss hier dazu (und dieselben Regeln einhalten).
{
  const { Menus, ONCE_KEYS } = await import('../src/ui/menus.js');
  const { MapScreen } = await import('../src/ui/mapscreen.js');
  const { bindFullscreenKey } = await import('../src/ui/fullscreen.js');
  const CODES = [...new Set([...Object.keys(ACTIONS), FULLSCREEN_KEY, 'KeyU', 'Digit1', 'Backspace', 'Tab', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'PageUp', 'PageDown', 'NumpadEnter', 'ShiftLeft', 'ControlLeft', 'AltLeft'])];
  const MODS = ['ctrlKey', 'altKey', 'metaKey'];
  const body = { tagName: 'BODY' };
  const key = (code, more = {}) => ({ code, key: code, timeStamp: 0, target: body, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...more });
  const keep = globalThis.document;
  globalThis.document = { activeElement: null };
  // (eine Uhr lange nach dem Vollbild oben: Esc gehört hier nicht mehr dem Browser, fullscreen.js ESC_GRACE)
  Object.defineProperty(globalThis.performance, 'now', { value: () => 1e9, configurable: true });
  // in der Fahrt (input.js): mit Strg, Alt oder ⌘ nichts – auch nicht für die Taste ohne Aktion (Strg+F, Alt+Tab)
  for (const code of CODES) {
    for (const mod of MODS) {
      const input = new Input();
      const e = key(code, { [mod]: true, ctrlKey: mod === 'ctrlKey' || code === 'ControlLeft', altKey: mod === 'altKey' || code === 'AltLeft' });
      input.onKey(e, true);
      const what = [input.anyKey && 'überspringt', input.keys.size && 'hält ' + [...input.keys], input.pressed.size && 'löst ' + [...input.pressed] + ' aus', input.sk.edges.length && 'lenkt', e.defaultPrevented && 'nimmt dem Browser die Taste'].filter(Boolean);
      ok(!what.length, `Fahrt: ${mod.replace('Key', '')}+${code} ${what.join(', ')}`);
    }
  }
  {
    // eine schon gehaltene Taste bleibt, wie sie ist, und lässt sich weiter loslassen; Shift stört nicht
    const input = new Input();
    input.onKey(key('KeyW'), true);
    input.onKey(key('KeyS', { ctrlKey: true }), true);
    ok(input.keys.has('gas') && !input.keys.has('brake'), `Strg+S, während W gehalten wird: ${[...input.keys]}`);
    input.onKey(key('KeyS', { ctrlKey: true }), false);
    input.onKey(key('KeyW', { ctrlKey: true }), false);
    ok(!input.keys.size, `W mit gedrückter Strg-Taste losgelassen: hält ${[...input.keys]}`);
    input.onKey(key('KeyD', { shiftKey: true }), true);
    ok(input.keys.has('right') && input.sk.dir === 1, 'Shift+D lenkt nicht');
  }
  // Wiederholungen: ohne vorheriges Drücken (die Taste war beim Fokuswechsel schon unten) und nach einem Druck
  for (const code of CODES) {
    const input = new Input();
    const r = key(code, { repeat: true });
    input.onKey(r, true);
    ok(!input.anyKey && !input.pressed.size && !input.keys.size, `Fahrt: Wiederholung von ${code} ohne Drücken wirkt (${input.anyKey ? 'überspringt ' : ''}${[...input.pressed, ...input.keys]})`);
    input.onKey(key(code), true);
    ok(input.anyKey, `Fahrt: ${code} zählt nicht als Taste`);
    input.endFrame();
    const r2 = key(code, { repeat: true });
    input.onKey(r2, true);
    ok(!input.anyKey && !input.pressed.size, `Fahrt: gehaltenes ${code} wirkt mit der Wiederholung noch einmal (${input.anyKey ? 'überspringt ' : ''}${[...input.pressed]})`);
    // die Fahrtasten bleiben auch beim Halten dem Browser genommen (kein Scrollen)
    const a = ACTIONS[code];
    if (['left', 'right', 'gas', 'brake', 'horn'].includes(a)) ok(r2.defaultPrevented, `Fahrt: Wiederholung von ${code} scrollt`);
    // und ebenso jeder Buchstabe, auf den das Spiel hört, auch an einem gewählten Knopf: Firefox öffnet mit „Beim Tippen
    // auf der Seite suchen“ sonst bei jedem X, H oder V die Suchleiste, und sie nimmt dem Wagen die Tastatur (Audit 11,
    // R84-A212, 2.1.2027). Esc, Enter und alles, worauf das Spiel nicht hört, behält der Browser
    const knopf = key(code, { target: { tagName: 'BUTTON', offsetParent: body } });
    new Input().onKey(knopf, true);
    if (a && code.startsWith('Key')) ok(r.defaultPrevented && r2.defaultPrevented && knopf.defaultPrevented, `Fahrt: ${code} bleibt dem Browser, Firefox öffnet damit die Suchleiste`);
    if (!a || a === 'confirm' || code === 'Escape') ok(!r.defaultPrevented && !r2.defaultPrevented && !knopf.defaultPrevented, `Fahrt: ${code} nimmt das Spiel dem Browser weg`);
  }
  // an einem gewählten Regler (die einzigen Eingabefelder des Spiels): Ton, Chat und Radio wirken wie überall, alles
  // andere behält der Regler (keine Spielaktion, nichts gehalten, kein preventDefault) – in einem Textfeld wirkt nichts
  // (Audit 11 R9-I4, 19.12.2026: M, C und R taten mit gewähltem Regler nichts). Die Tasten, die überall wirken, nimmt
  // main.js vor der Weiche der Zustände
  {
    const vorWeiche = mainSource().slice(mainSource().indexOf('  input.poll(t);'), mainSource().indexOf('  switch (state) {'));
    const ueberall = new Set([...vorWeiche.matchAll(/input\.take\('(\w+)'\)/g)].map((x) => x[1]));
    ok(ueberall.size === GLOBAL_KEYS.size && [...GLOBAL_KEYS].every((x) => ueberall.has(x)), `input.js GLOBAL_KEYS (${[...GLOBAL_KEYS]}) passt nicht zu den Tasten vor der Weiche in main.js (${[...ueberall]})`);
    for (const code of CODES) {
      for (const type of ['range', 'text']) {
        const input = new Input();
        const e = key(code, { target: { tagName: 'INPUT', type } });
        input.onKey(e, true);
        const soll = type === 'range' && GLOBAL_KEYS.has(ACTIONS[code]);
        const ist = input.pressed.has(ACTIONS[code]);
        ok(ist === soll && (input.keys.size > 0) === soll && e.defaultPrevented === soll && !input.sk.edges.length, `Regler (${type}): ${code} ${ist ? 'löst ' + ACTIONS[code] + ' aus' : 'wirkt nicht'}${e.defaultPrevented ? ', preventDefault' : ''}${input.sk.edges.length ? ', lenkt' : ''}`);
      }
    }
  }
  // in den Menüs (menus.js) samt großer Karte (mapscreen.js): Pause, Einstellungen und Karte mit gewähltem Ort
  const log = [];
  const btn = (name) => ({ tagName: 'BUTTON', name, focus() { globalThis.document.activeElement = this; log.push('Fokus ' + name); }, click() { log.push('Klick ' + name); } });
  const btns = [btn('Weiterfahren'), btn('Neustart'), btn('Einstellungen')];
  const screen = { querySelectorAll: () => btns, querySelector: () => btns[0] };
  const map = Object.create(MapScreen.prototype);
  Object.assign(map, { keys: new Set(), sel: -1, zoomBy: (f) => log.push('Zoom ' + f.toFixed(2)), select: (i) => { map.sel = i; log.push('Ort ' + i); } });
  const m = Object.create(Menus.prototype);
  Object.assign(m, { current: null, gedrueckt: new Set(), screens: { pause: screen, settings: screen, karte: screen }, mapScreen: map, h: { action: (x) => log.push('Aktion ' + x) }, back: () => log.push('Zurück') });
  // Wirkungen, die eine Wiederholung nicht haben darf: Aktion, Zurück, Klick (auch der des Browsers: Enter oder Leertaste
  // auf einem gewählten Knopf, solange nicht preventDefault), Ort der Karte ab- oder angewählt
  const once = (e, focused) => [...log.filter((x) => /^(Aktion|Zurück|Klick|Ort)/.test(x)), ...(focused && ['Enter', 'NumpadEnter', 'Space'].includes(e.code) && !e.defaultPrevented ? ['Klick des Browsers'] : [])];
  const press = (cur, e, { focus = null, sel = -1 } = {}) => {
    log.length = 0;
    m.current = cur;
    map.sel = sel;
    map.keys.clear();
    globalThis.document.activeElement = focus;
    if (focus) e.target = focus;
    m.onKey(e);
    return log.slice();
  };
  for (const cur of ['pause', 'settings', 'karte']) {
    for (const code of CODES) {
      for (const focus of [null, btns[1]]) {
        for (const mod of MODS) {
          const e = key(code, { [mod]: true });
          const did = press(cur, e, { focus, sel: 3 });
          ok(!did.length && !e.defaultPrevented && !map.keys.size, `Menü ${cur}: ${mod.replace('Key', '')}+${code} wirkt (${did.join(', ')}${e.defaultPrevented ? ', preventDefault' : ''})`);
        }
        const r = key(code, { repeat: true });
        press(cur, r, { focus, sel: 3 });
        const did = once(r, focus);
        ok(!did.length, `Menü ${cur}: gehaltenes ${code} wirkt mit der Wiederholung (${did.join(', ')})`);
      }
    }
  }
  // (die Prüfung ist nicht leer: der erste Druck wirkt, Pfeile und + wiederholen weiter)
  ok(press('pause', key('Escape')).includes('Aktion resume') && press('pause', key('KeyP')).includes('Aktion resume'), 'Pause: Esc oder P fährt nicht weiter');
  ok(press('settings', key('Escape')).includes('Zurück') && press('settings', key('Backspace')).includes('Zurück'), 'Einstellungen: Esc geht nicht zurück');
  ok(press('karte', key('Escape'), { sel: 3 }).includes('Ort -1'), 'Karte: Esc wählt den Ort nicht ab');
  // Ein Knopf neben der Reihe der Pfeiltasten – das × der Ortskarte, das des Fehlerkastens – bekommt Enter und Leertaste vom
  // Browser. (30.12.2026: Mit Tab angesteuert, klickte Enter dort „Karte schließen“, im Titel „Losfahren“)
  {
    const neben = (wo) => {
      const b = { ...btn('×'), closest: (w) => (w.startsWith('button') ? b : w === '.errbox' && wo === 'fehler' ? {} : null) };
      return b;
    };
    screen.contains = (n) => n?.wo === 'karte';
    for (const cur of ['pause', 'karte']) {
      for (const code of ['Enter', 'NumpadEnter', 'Space']) {
        for (const wo of ['karte', 'fehler', 'fremd']) {
          const b = neben(wo);
          b.wo = wo;
          const e = key(code);
          const did = press(cur, e, { focus: b }).filter((x) => x.startsWith('Klick'));
          if (wo !== 'fremd') ok(!did.length && !e.defaultPrevented, `Menü ${cur}: ${code} auf dem × (${wo === 'karte' ? 'Ortskarte' : 'Fehlerkasten'}) wirkt auf „${did.join(', ')}“`);
          else if (code !== 'Space') ok(did.length === 1, `Menü ${cur}: ${code} ohne Knopf des Menüs im Fokus klickt den ersten nicht mehr`);
        }
      }
    }
    delete screen.contains;
  }
  // Beide Enter-Tasten tun überall dasselbe. (Code-Audit 12, 29.12.2026: Das Enter des Ziffernblocks nahm die Zeile einer
  // Auswahlliste, klickte aber ohne gewählten Knopf nichts – der Titel sagt „Enter: Losfahren“ –, und in der Fahrt und den
  // Szenen fehlte es ganz: Die Tipps gingen damit nicht aus, die Kauftafel nahm keine Wahl)
  for (const code of ['Enter', 'NumpadEnter']) {
    ok(press('pause', key(code)).includes('Klick Weiterfahren'), `Pause: ${code} klickt nicht`);
    const input = new Input();
    input.onKey(key(code), true);
    ok(input.take('confirm'), `Fahrt: ${code} bestätigt nicht`);
  }
  ok(rowOf('confirm')[0].keys.filter((k) => k === 'Enter').length === 1, `Übersicht: Enter steht dort ${rowOf('confirm')[0].keys.join(', ')}`);
  // (… sofern die Taste im Menü gedrückt wurde)
  m.gedrueckt.clear();
  press('settings', key('ArrowDown'), { focus: btns[0] });
  ok(press('settings', key('ArrowDown', { repeat: true }), { focus: btns[0] }).includes('Fokus Neustart'), 'Menü: gehaltenes ↓ wandert nicht weiter');
  // Richtungstasten und Gamepad wählen den Nachbarn rundherum; ohne Wahl (Klick daneben, das erste Bild noch nicht da)
  // ↓ den ersten und ↑ den letzten Knopf (Code-Audit 11 R29-E2, 19.12.2026: ↑ ohne Wahl rechnete vom Index −1 aus und
  // wählte den vorletzten – im Titel „Feedback“ statt „Vollbild“, in den Einstellungen „Spielstand zurücksetzen“ statt
  // „← Zurück“). Jede Lage, jede Taste der Richtung, auch das Gamepad (pad), und nachbar für 1 bis 4 Knöpfe.
  {
    const namen = btns.map((b) => b.name);
    for (const fokus of [null, ...btns]) {
      const i = btns.indexOf(fokus);
      for (const [code, d] of [['ArrowDown', 1], ['KeyS', 1], ['ArrowRight', 1], ['KeyD', 1], ['ArrowUp', -1], ['KeyW', -1], ['ArrowLeft', -1], ['KeyA', -1]]) {
        m.gedrueckt.clear();
        const soll = 'Fokus ' + (i < 0 ? namen[d > 0 ? 0 : namen.length - 1] : namen[(i + d + namen.length) % namen.length]);
        for (const menue of ['pause', 'settings']) {
          // In den Einstellungen bleibt man mit ← → auf einem Einzelknopf in seiner Zeile.
          const quer = ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code);
          const ziel = menue === 'settings' && quer && fokus ? 'Fokus ' + fokus.name : soll;
          const ist = press(menue, key(code), { focus: fokus }).find((x) => x.startsWith('Fokus')) || 'nichts';
          ok(ist === ziel, `Menü ${menue}, gewählt ${fokus ? fokus.name : 'nichts'}: ${code} ergibt ${ist}, erwartet ${ziel}`);
        }
      }
      for (const d of [1, -1]) {
        log.length = 0;
        m.current = 'settings';
        globalThis.document.activeElement = fokus;
        m.pad(d, false, false);
        const soll = 'Fokus ' + (i < 0 ? namen[d > 0 ? 0 : namen.length - 1] : namen[(i + d + namen.length) % namen.length]);
        const ist = log.find((x) => x.startsWith('Fokus')) || 'nichts';
        ok(ist === soll, `Gamepad, gewählt ${fokus ? fokus.name : 'nichts'}: ${d > 0 ? '↓' : '↑'} ergibt ${ist}, erwartet ${soll}`);
      }
    }
    const { nachbar } = await import('../src/ui/menus.js');
    for (let n = 1; n <= 4; n++) {
      const l = Array.from({ length: n }, (_, k) => k);
      ok(nachbar(l, -1, 1) === 0 && nachbar(l, -1, -1) === n - 1 && l.every((k) => nachbar(l, k, 1) === (k + 1) % n && nachbar(l, k, -1) === (k + n - 1) % n), `nachbar mit ${n} Knöpfen rechnet falsch`);
    }
    ok(nachbar([], -1, 1) === undefined && nachbar([], 0, -1) === undefined, 'nachbar ohne Knöpfe');
  }
  // Ein ausgeblendeter Knopf (kein Layout-Kasten; er nimmt wie im Browser keinen Fokus) steht nicht in der Reihe: Pfeile
  // und Gamepad gehen über ihn hinweg (Code-Audit 11 R49-D1, 20.12.2026: In der großen Karte bis 600 px Breite sind die
  // Zoomknöpfe aus, solange eine Ortskarte offen ist – R48-T2 –, und das Gamepad blieb vor ihnen stehen: ↓ auf
  // „← Zurück“, ↑ auf „📍 Nächsten Stream hier starten“). Die Karte am Gamepad, die Tasten in einem Menü ohne Karte.
  {
    const zu = (name) => ({ tagName: 'BUTTON', name, getClientRects: () => [], focus() {}, click() {} });
    const da = (name) => ({ ...btn(name), getClientRects: () => [{}] });
    const reihe = [da('Zurück'), zu('+'), zu('−'), zu('⌖'), da('Startort')];
    const sc = { querySelectorAll: () => reihe, querySelector: () => reihe[0] };
    const alt = { ...m.screens };
    Object.assign(m.screens, { karte: sc, settings: sc });
    for (const [von, d, soll] of [[0, 1, 'Startort'], [4, -1, 'Zurück'], [4, 1, 'Zurück'], [0, -1, 'Startort']]) {
      log.length = 0;
      m.current = 'karte';
      globalThis.document.activeElement = reihe[von];
      m.pad(d, false, false);
      const ist = log.find((x) => x.startsWith('Fokus')) || 'nichts';
      ok(ist === 'Fokus ' + soll, `Karte mit ausgeblendeten Zoomknöpfen, gewählt ${reihe[von].name}: Gamepad ${d > 0 ? '↓' : '↑'} ergibt ${ist}, erwartet Fokus ${soll}`);
      m.gedrueckt.clear();
      const k = press('settings', key(d > 0 ? 'ArrowDown' : 'ArrowUp'), { focus: reihe[von] }).find((x) => x.startsWith('Fokus')) || 'nichts';
      ok(k === 'Fokus ' + soll, `Menü mit ausgeblendeten Knöpfen, gewählt ${reihe[von].name}: ${d > 0 ? '↓' : '↑'} ergibt ${k}, erwartet Fokus ${soll}`);
    }
    Object.assign(m.screens, alt);
  }
  press('karte', key('Equal'));
  press('karte', key('ArrowLeft'));
  ok(press('karte', key('Equal', { repeat: true })).some((x) => x.startsWith('Zoom')) && (press('karte', key('ArrowLeft', { repeat: true })), map.keys.has('ArrowLeft')), 'Karte: gehaltenes + oder ← wirkt nicht weiter');
  // Eine Taste, die schon vor dem Menü unten war (↑ oder W beim Streamende, ein Pfeil, während das Gamepad pausiert),
  // wirkt mit ihren Wiederholungen dort gar nicht: kein Fokus, keine Aktion, kein Zoom, nichts für den Browser (Audit 11
  // R9-I2, 19.12.2026: ↑ gehalten beim Streamende – der Fokus kreiste im Abspann durch die Knöpfe)
  for (const cur of ['pause', 'settings', 'karte']) {
    for (const code of CODES) {
      for (const focus of [null, btns[1]]) {
        m.gedrueckt.clear();
        const r = key(code, { repeat: true });
        const did = press(cur, r, { focus, sel: 3 });
        ok(!did.length && !map.keys.size && r.defaultPrevented, `Menü ${cur}: Wiederholung von ${code}, gedrückt vor dem Menü, wirkt (${did.join(', ') || (map.keys.size ? 'Karte hält ' + [...map.keys] : 'ohne preventDefault')})`);
      }
    }
  }
  // Am gewählten Regler (Lautstärken, Lenkempfindlichkeit) tut jede Taste der Richtung etwas: ↑ ↓ W S wählen den Knopf
  // davor oder danach, ← → verstellt der Browser, D und A verstellen ihn wie → und ← (Audit 11 R9-I3, 19.12.2026: D und
  // A gab onKey dem Browser, der am Regler nichts mit ihnen anfängt – die Tasten waren dort tot)
  {
    const range = { tagName: 'INPUT', type: 'range', value: '0.5', name: 'Regler', focus() { globalThis.document.activeElement = this; log.push('Fokus Regler'); }, stepUp() { this.value = String(+this.value + 0.05); }, stepDown() { this.value = String(+this.value - 0.05); }, dispatchEvent(ev) { log.push('Ereignis ' + ev.type); } };
    for (const [code, want] of [['ArrowUp', 'Fokus'], ['KeyW', 'Fokus'], ['ArrowDown', 'Fokus'], ['KeyS', 'Fokus'], ['ArrowLeft', 'Browser'], ['ArrowRight', 'Browser'], ['KeyA', -1], ['KeyD', 1]]) {
      range.value = '0.5';
      m.gedrueckt.clear();
      const e = key(code);
      const did = press('settings', e, { focus: range });
      const step = Math.round((+range.value - 0.5) / 0.05);
      const ist = did.some((x) => x.startsWith('Fokus')) ? 'Fokus' : step && did.includes('Ereignis input') && did.includes('Ereignis change') && e.defaultPrevented ? step : !e.defaultPrevented && !did.length ? 'Browser' : did.join(', ') || 'nichts';
      ok(ist === want, `Regler: ${code} ergibt ${ist}, erwartet ${want}`);
    }
  }
  // gedrückt im Menü, das dann zugeht (hide): im nächsten Menü wiederholt sie sich nicht hinein
  {
    const hm = Object.create(Menus.prototype);
    Object.assign(hm, { current: 'pause', gedrueckt: new Set(), screens: { pause: { classList: { add() {} } } }, root: { classList: { remove() {} } }, stack: [] });
    hm.gedrueckt.add('ArrowDown');
    hm.hide();
    ok(!hm.gedrueckt.size, 'Menü zu: gehaltene Tasten wiederholen sich ins nächste Menü');
  }
  ok(ONCE_KEYS instanceof Set && ['Escape', 'Backspace', 'KeyP', 'Enter', 'Space'].every((c) => ONCE_KEYS.has(c)), 'menus.js: ONCE_KEYS fehlt oder ist unvollständig');
  // Taste F (fullscreen.js): ohne Strg, Alt, ⌘ und ohne Wiederholung
  const keepWin = globalThis.window;
  let onF = null;
  let toggles = 0;
  globalThis.window = { addEventListener: (k, f) => k === 'keydown' && (onF = f) };
  globalThis.document = { fullscreenEnabled: true, fullscreenElement: null, documentElement: { requestFullscreen: () => (toggles++, Promise.resolve()) } };
  bindFullscreenKey();
  for (const more of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { repeat: true }]) onF(key(FULLSCREEN_KEY, more));
  ok(onF && toggles === 0, `Taste F: mit Strg, Alt, ⌘ oder als Wiederholung ${toggles}-mal Vollbild`);
  onF(key(FULLSCREEN_KEY));
  ok(toggles === 1, 'Taste F: kein Vollbild');
  // Die Bildrate fängt nur F8 ab, bevor die Startszene „jede Taste“ sieht.
  const { bildrate } = await import('../src/ui/bildrate.js');
  let onF8;
  let feld = null;
  let gestoppt = 0;
  globalThis.window = { addEventListener(name, fn, capture) { if (name === 'keydown' && capture) onF8 = fn; } };
  globalThis.document = { addEventListener() {}, createElement: () => ({ remove() { feld = null; } }) };
  bildrate({ appendChild(el) { feld = el; } }, { width: 1920, height: 1080 });
  const druck = (code, more = {}) => onF8(key(code, { stopImmediatePropagation() { gestoppt++; }, ...more }));
  for (const mod of [...MODS, 'shiftKey']) druck('F8', { [mod]: true });
  druck('KeyW');
  ok(!feld && !gestoppt, 'Bildrate fängt fremde Tasten oder Kurzbefehle ab');
  druck('F8');
  const zuerst = feld;
  druck('F8', { repeat: true });
  ok(zuerst && feld === zuerst && gestoppt === 2, 'F8: Wiederholung schaltet um oder geht an die Startszene');
  druck('F8');
  ok(!feld && gestoppt === 3, 'F8: zweiter Druck schaltet die Bildrate nicht aus');
  globalThis.window = keepWin;
  globalThis.document = keep;
  delete globalThis.performance.now;
  // jeder keydown-Hörer des Spiels ist oben geprüft
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(d, f.name)) : f.name.endsWith('.js') ? [join(d, f.name)] : []));
  const root = fileURLToPath(new URL('../src/', import.meta.url));
  const hears = walk(root).flatMap((f) => (readFileSync(f, 'utf8').match(/addEventListener\('keydown', [^\n]*/g) || []).map((l) => f.slice(root.length) + ': ' + l));
  const KNOWN = ["ui/bildrate.js: addEventListener('keydown', (e) => {", "input.js: addEventListener('keydown', (e) => this.onKey(e, true));", "ui/fullscreen.js: addEventListener('keydown', (e) => {", "ui/menus.js: addEventListener('keydown', (e) => this.onKey(e));"];
  // (main.js gibt Ton und Stimme in jeder Nutzer-Geste frei – `geste` für pointerdown, keydown, touchend und click, siehe
  // geste-test; die Schleife dort nennt 'keydown' nicht wörtlich und löst keine Spielaktion aus, Audit 9, BR2)
  ok(hears.length === KNOWN.length && hears.every((h) => KNOWN.includes(h)), `keydown-Hörer, die diese Prüfung nicht kennt: ${hears.filter((h) => !KNOWN.includes(h)).join(' | ') || '(einer fehlt)'}`);
}

// ---------- Abspann: „Danke an“ ----------
// Ein simulierter endloser Stream (das echte Spiel, tools/stream-sim.mjs): Mitgeschrieben wird von außen – jede Spende
// beim Aufruf, jedes Gebot an der Kasse, Abos, VIPs und Raids aus den Zeilen von James und den Hinweisen am Rand. Im
// Abspann steht jeder Name genau einmal in seiner Gruppe, mit seiner Summe oder Anzahl, und kein Name, der nichts gab.
let credits;
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 11, endless: true });
  const g = sim.game;
  const want = { spenden: new Map(), gebote: new Map(), abos: new Map(), vips: new Map(), raids: new Map() };
  const add = (m, name, v, n = 1) => {
    const e = m.get(name) || { sum: 0, n: 0 };
    e.sum = Math.round((e.sum + v) * 100) / 100;
    e.n += n;
    m.set(name, e);
  };
  const donate = g.donate;
  g.donate = function (name, amount, ...rest) {
    add(want.spenden, name, amount);
    return donate.call(this, name, amount, ...rest);
  };
  const earn = g.earn;
  g.earn = function (amount, label, ...rest) {
    if (label === 'Navi-Gebote') add(want.gebote, this.navi.bidder, amount);
    return earn.call(this, amount, label, ...rest);
  };
  for (let i = 0; i < 50 && sim.step(60); i++);
  for (const m of sim.log.chat) {
    if (m.bot !== 'james') continue;
    const gift = /^(.+) verschenkt (?:ein Abo|(\d+) Abos) an den Chat! 🎁$/.exec(m.text);
    if (gift) add(want.abos, gift[1], +(gift[2] || 1));
    const vip = /^Neuer VIP im Live-Bereich: (.+?) (?:– und legt|\()/.exec(m.text);
    if (vip) add(want.vips, vip[1], 0);
  }
  for (const t of sim.log.toast) {
    // (die großen mit ihrem Zeichen, die kleinen mit der Kamera, kleine.js)
    const raid = /^(👑|🚲|🎥) Raid von (.+): \+([\d.]+) Zuschauer$/u.exec(t.text);
    if (!raid) continue;
    add(want.raids, raid[2], +raid[3].replace(/\./g, ''));
    ok((raid[1] === CREW.klein.zeichen) === !RAIDER.some((w) => w.name === raid[2]), `Raid mit fremdem Zeichen: ${t.text}`);
  }
  const F = g.supporters();
  const groups = thanksGroups(F);
  const byId = Object.fromEntries(groups.map((x) => [x.id, x]));
  const what = {
    spenden: (e) => fmtBetrag(e.sum),
    gebote: (e) => fmtBetrag(e.sum),
    abos: (e) => fmtNum(e.sum),
    vips: () => '',
    raids: (e) => `${fmtNum(e.n)}\u00a0${e.n === 1 ? 'Raid' : 'Raids'}, ${fmtNum(e.sum)}\u00a0${e.sum === 1 ? 'Gast' : 'Gäste'}`,
  };
  for (const id of Object.keys(want)) {
    const grp = byId[id];
    const m = want[id];
    ok(m.size > 0, `Danke an: im simulierten Stream gab es keine ${id}`);
    ok(grp && grp.names.length === m.size, `Danke an, ${id}: ${grp ? grp.names.length : 0} Namen statt ${m.size}`);
    if (!grp) continue;
    const seen = new Map(grp.names.map((x) => [x.name, x.what]));
    ok(seen.size === grp.names.length, `Danke an, ${id}: ein Name steht zweimal`);
    let miss = 0;
    for (const [name, e] of m) {
      if (!seen.has(name)) ok(++miss > 3, `Danke an, ${id}: ${name} fehlt`);
      else ok(seen.get(name) === what[id](e), `Danke an, ${id}: ${name} mit ${seen.get(name)} statt ${what[id](e)}`);
    }
    ok(!miss, `Danke an, ${id}: ${miss} Namen fehlen`);
    for (const x of grp.names) ok(m.has(x.name), `Danke an, ${id}: ${x.name} hat nichts gegeben`);
    // höchste Summe zuerst
    ok(grp.names.every((x, i) => i === 0 || id === 'vips' || id === 'abos' || m.get(grp.names[i - 1].name).sum >= m.get(x.name).sum), `Danke an, ${id}: nicht nach Summe geordnet`);
  }
  const gross = byId.raids?.names.filter((x) => RAIDER.some((w) => w.name === x.name)).length;
  ok(gross >= 1 && byId.raids.names.length - gross >= 3, `Raids: ${gross} große und ${byId.raids?.names.length - gross} kleine Streamer in 50 Minuten`);
  ok(!('top' in F), 'keine eigene Zeile „Größte Spende“ mehr (Besitzer, 25.11.)');
  const sum = (m) => [...m.values()].reduce((a, e) => a + e.sum, 0);
  ok(byId.spenden.sub.endsWith(fmtBetrag(Math.round(sum(want.spenden) * 100) / 100)), `Spenden: Summe ${byId.spenden.sub}`);
  // Ein Wort, eine Bedeutung (der Eigentümer, 19.12.2026, auf Code-Audit 11, Runde 2, Frage 1: „kannst du gerne
  // machen“): Heißt eine Gruppe unter „Danke an“ oder ein Teil einer Zeile der Statistik wie eine Zeile der Abrechnung
  // (INCOME), zählt sie dasselbe wie diese Zeile. „Spenden“ ist in der Abrechnung nur der Chat; die Gruppe des Geldes
  // zählt jede Art, die Game.donate bucht (im simulierten Stream auch Sprachdurchsagen u. a.), ebenso st.donations.
  const zeilen = new Set(Object.keys(INCOME));
  const geld = (k) => Math.round((g.breakdown[k] || 0) * 100) / 100;
  ok(Math.round(sum(want.spenden) * 100) / 100 !== geld('Spenden'), `Danke an: Im simulierten Stream gab es nur Chat-Spenden (${geld('Spenden')}) – der Vergleich prüft nichts`);
  for (const grp of groups) {
    if (!zeilen.has(grp.title)) continue;
    ok(grp.sub.endsWith(fmtBetrag(geld(grp.title))), `Danke an: „${grp.title}“ heißt wie die Zeile der Abrechnung, zählt aber anderes (${grp.sub}, Abrechnung ${fmtBetrag(geld(grp.title))})`);
  }
  // der Abspann zeigt jede Gruppe ganz (kein „und N weitere“), danach als Letztes die Zeile des Gedenkens
  const m = src('src/ui/menus.js');
  const over = m.slice(m.indexOf('  render_over('), m.indexOf('\n  }\n', m.indexOf('  render_over(')));
  ok(/for \(const g of groups\)/.test(over) && /for \(const x of g\.names\)/.test(over) && !/weitere/.test(over), 'Abspann: nicht alle Namen');
  ok(/el\('p', 'gedenken', card, GEDENKEN\);\s*$/.test(over), 'Abspann: das Gedenken steht nicht am Ende');
  const statistik = [...over.matchAll(/line\('([^']+)', ([^;]+)\);/g)];
  const spendenZeile = statistik.find((x) => /st\.donations/.test(x[2]));
  ok(spendenZeile, 'Statistik: keine Zeile mit st.donations');
  if (spendenZeile) {
    const teile = spendenZeile[1].split(' · ');
    const wort = teile[spendenZeile[2].split(' · ').findIndex((x) => /st\.donations/.test(x))] ?? teile[0];
    ok(!zeilen.has(wort), `Statistik: „${wort}“ (st.donations, jede Art von Game.donate) heißt wie eine Zeile der Abrechnung`);
  }
  credits = `Danke an aus ${fmtNum(g.t / 60)} min Stream: ${groups.map((x) => `${x.title} ${x.names.length}`).join(', ')}`;
}

// ---------- Kleinigkeiten der Menüs und der Anzeige ----------
{
  const { Menus } = await import('../src/ui/menus.js');
  const { UI } = await import('../src/ui/ui.js');
  // Tipp der Steuerung: Die Stimmung des Chats steht nirgends (kein Gesicht oben im Chat)
  ok(!/Gesicht oben im Chat/.test(src('src/ui/menus.js')), 'Tipp nennt das Gesicht oben im Chat, das es nicht mehr gibt');
  // M oder C in den Einstellungen: Der Fokus bleibt auf genau dem Knopf einer Auswahl, nicht auf dem ersten der Reihe
  const asked = [];
  const screen = { contains: () => true, querySelector: (q) => (asked.push(q), q === '.card' ? null : { focus() {} }), querySelectorAll: (q) => (asked.push(q), [{ focus() {} }]) };
  const keep = globalThis.document;
  globalThis.document = { activeElement: { dataset: { key: 'kurve', value: 'stark' } } };
  Menus.prototype.refresh.call({ current: 'settings', screens: { settings: screen }, data: {}, h: {}, render_settings() {}, watchScroll() {} }, 'settings');
  ok(asked.includes('[data-key="kurve"][data-value="stark"]'), `Fokus nach refresh: ${asked.join(' ')}`);
  // … und auf genau dem Regler: Jeder Regler der Einstellungen trägt seinen Schlüssel, und der erste Knoten mit diesem
  // Schlüssel ist er selbst (Audit 11 R9-I4: Die Lautstärke-Regler hatten keinen – nach M, C oder R war der Fokus fort)
  {
    const { node, all } = await import('./lib/fakedom.mjs');
    globalThis.document = { createElement: node, fullscreenEnabled: false };
    const set = node('div');
    Menus.prototype.render_settings.call(Object.assign(Object.create(Menus.prototype), { h: { setting() {} } }), set, { sound: true, speech: true, chat: true, facecam: true, quality: 'auto', volume: 0.8, radioVolume: 0.5, speechVolume: 1, effectsVolume: 1, speechSupported: true });
    const knoten = all(set);
    const regler = knoten.filter((n) => n.tag === 'input' && n.type === 'range');
    ok(regler.length >= 5, `Einstellungen: nur ${regler.length} Regler gefunden`);
    for (const r of regler) ok(r.dataset.key && knoten.find((n) => n.dataset.key === r.dataset.key) === r, `Einstellungen: Regler ${r.dataset.key || '(ohne Schlüssel)'} ist nach refresh nicht wiederzufinden`);
    // Bildschirmleser und Sprachsteuerung nennen jeden Regler und jeden Schalter beim Namen, keinen wie einen anderen
    // (Audit 11 R65-A8: fünf Regler hießen nur „Schieberegler“, die Schalter nur „An“ oder „Aus“, im Shop jeder Knopf
    // nur nach seinem Preis)
    const laden = node('div');
    Menus.prototype.render_shop.call(Object.create(Menus.prototype), laden, { wallet: 350, upgrades: {} });
    for (const [wo, seite, soll] of [['Einstellungen', knoten, 25], ['Shop', all(laden), 20]]) {
      const teile = seite.filter((n) => n.tag === 'button' || (n.tag === 'input' && n.type === 'range'));
      const name = (n) => n.attrs['aria-label'] || n.textContent;
      const namen = teile.map(name);
      const doppelt = namen.filter((n, i) => namen.indexOf(n) !== i);
      ok(teile.length >= soll, `${wo}: nur ${teile.length} bedienbare Teile gefunden`);
      ok(namen.every((n) => /\p{L}{3}/u.test(n)) && !doppelt.length, `${wo}: ohne eigenen Namen: ${teile.filter((n) => !/\p{L}{3}/u.test(name(n))).map((n) => n.dataset.key).join(', ') || '–'}; doppelt: ${[...new Set(doppelt)].join(', ') || '–'}`);
      // der sichtbare Text steht im Namen, sonst hilft „Klick auf Hoch“ der Sprachsteuerung nichts
      for (const n of teile) ok(!n.textContent || name(n).includes(n.textContent), `${wo}: Der Knopf „${n.textContent}“ heißt „${name(n)}“`);
    }
    // … und eine Auswahl sagt, was gewählt ist, nicht nur mit Farbe
    const wahl = knoten.filter((n) => n.tag === 'button' && n.dataset.key);
    // Jede Stufe ist direkt wählbar. Aus steht links, nach rechts nimmt die Hilfe oder Stärke zu.
    const stufen = {
      laneAssist: ['Aus', 'Sanft', 'Ein'], curveAssist: ['Aus', 'Sanft', 'Stark'],
      regen: ['Niedrig', 'Standard'], quality: ['Niedrig', 'Mittel', 'Hoch', 'Auto'],
    };
    for (const k of ['sound', 'speech', 'chat', 'facecam', 'tipLane', 'cruise', 'vibration', 'tempoFeel']) stufen[k] = ['Aus', 'Ein'];
    for (const [k, soll] of Object.entries(stufen)) {
      const gruppe = wahl.filter((b) => b.dataset.key === k);
      ok(gruppe.map((b) => b.textContent).join('|') === soll.join('|'), `Einstellungen ${k}: erwartet ${soll.join(' – ')}`);
      ok(gruppe.filter((b) => b.attrs['aria-pressed'] === 'true').length === 1, `Einstellungen ${k}: nicht genau eine Auswahl`);
    }
    ok(wahl.length >= 12 && wahl.every((n) => n.attrs['aria-pressed'] === String(n.className.split(' ').includes('on'))), `Einstellungen: Auswahl ohne „gedrückt“: ${wahl.filter((n) => n.attrs['aria-pressed'] !== String(n.className.split(' ').includes('on'))).map((n) => n.textContent).join(', ')} (${wahl.length} Knöpfe)`);
    // Kontrastdesigns von Windows nehmen jede Hintergrundfarbe weg: Wer nur aus ihr besteht (Balken des HUD, Stufen im
    // Shop) oder nur mit ihr etwas sagt (gewählt), steht im Block forced-colors (Audit 11 R65-A9: Der Akku-Balken war leer)
    const kontrast = /@media \(forced-colors: active\) \{\n([\s\S]*?)\n\}/.exec(src('docs/style.css'))?.[1] ?? '';
    const frei = kontrast.split('\n').filter((z) => /forced-color-adjust: none/.test(z)).join(' ');
    const hud = src('src/ui/ui.js');
    // (Balken haben eine feste Höhe. Eine Mindesthöhe trägt Text wie die Untertitel, er bleibt dort lesbar)
    const balken = [...hud.matchAll(/el\('\w+', '([\w-]+-bar)[ \w-]*'/g)].map((m) => m[1]).filter((k) => new RegExp(`\\.${k} \\{(?:[^}]*[\\s;])?height: \\d+px`).test(src('docs/style.css')));
    ok(new Set(balken).size >= 4, `Balken im HUD: nur ${[...new Set(balken)].join(', ')} gefunden`);
    for (const k of [...new Set(balken), 'akku-mini-icon', 'load-bar', 'pip']) ok(new RegExp(`\\.${k}[ ,]`).test(frei), `Kontrastdesign: .${k} besteht nur aus seiner Hintergrundfarbe und ist dort leer`);
    for (const m of src('docs/style.css').matchAll(/^(\.[\w-]+ \.btn\.on) \{/gm)) ok(frei.includes(m[1]), `Kontrastdesign: „${m[1]}“ zeigt die Auswahl nur mit der Hintergrundfarbe`);
  }
  globalThis.document = keep;
  // derselbe Bildschirm zweimal beobachtet (Hinweise der Höhendaten auf und zu): ein Zuhörer, nicht zwei
  const RO = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  const fns = new Set();
  const card = { addEventListener: (k, f) => fns.add(f), removeEventListener: (k, f) => fns.delete(f), classList: { toggle() {} } };
  const about = { querySelector: () => card };
  const m = {};
  for (let i = 0; i < 3; i++) Menus.prototype.watchScroll.call(m, about);
  ok(fns.size === 1, `Über das Spiel: ${fns.size} Scroll-Zuhörer auf derselben Karte`);
  globalThis.ResizeObserver = RO;
  // Blitzerfotos: der Abspann zeigt drei, mehr hebt die Anzeige nicht auf
  const texte = [];
  const node = () => ({ classList: { add() {}, remove() {} }, appendChild() {}, set textContent(v) { if (v) texte.push(v); } });
  globalThis.document = { createElement: node };
  const u = Object.assign(Object.create(UI.prototype), { photos: [], beweise: [], selfies: [], photoEl: node() });
  for (let i = 0; i < 8; i++) u.photo('data:image/jpeg;base64,' + i, 130 + i, '18:0' + i);
  ok(u.photos.length === 3 && u.photos[2].kmh === 137, `Blitzerfotos aufgehoben: ${u.photos.length}`);
  // die Beweisfotos (main/beweisfoto.js) ebenso, in ihrer eigenen Reihe; jede Zeile darunter so kurz wie beim Blitzerfoto
  // (gemessen in 1280 bis 2560 px Breite: 31 Zeichen passen), auch bei „Krausnick (Tropical Islands)“
  texte.length = 0;
  for (const p of places) u.beweisfoto('data:image/jpeg;base64,' + p.i, 'Deppenapostroph 7/7', p.name);
  ok(u.photos.length === 3 && u.beweise.length === 3 && u.beweise[2].ort === places.at(-1).name, `Beweisfotos aufgehoben: ${u.beweise.length}`);
  ok(texte.length === 2 * places.length && places.every((p, i) => texte[2 * i] === '📸 Deppenapostroph 7/7' && texte[2 * i + 1].includes(p.name) && texte[2 * i + 1].length <= 31), `Beweisfoto: Die Zeile „${texte.filter((t) => t.length > 31)[0]}“ ist zu lang`);
  // (auf der Insel „auf“, nicht „in“, src/ortsform.js: „Gefunden in Sylt“ stand hier bis zum 22.12.2026, Code-Audit 11 R63-A4)
  const wo = (ort) => texte[2 * places.findIndex((p) => p.name === ort) + 1];
  ok(wo('Sylt') === 'Gefunden auf Sylt' && wo('Vatikanstadt') === 'Gefunden in der Vatikanstadt' && wo('Köln') === 'Gefunden in Köln', `Beweisfoto: „${wo('Sylt')}“, „${wo('Vatikanstadt')}“, „${wo('Köln')}“`);
  u.beweisfoto(null, 'Deppenleerzeichen', 'Bremen');
  ok(u.beweise.length === 3 && texte.at(-1) === 'Gefunden in Bremen', 'Beweisfoto: Ohne Bild gehört nichts in den Abspann');
  // das Selfie vor der Großfamilie (main/selfie.js) hat ebenfalls seine eigene Reihe, und seine Zeilen passen auf die Karte
  texte.length = 0;
  u.selfie('data:image/jpeg;base64,1', LAFAMILA_TEXT.selfie.titel, LAFAMILA_TEXT.selfie.zeile, 'Gifhorn');
  ok(u.selfies.length === 1 && u.selfies[0].ort === 'Gifhorn' && u.beweise.length === 3 && u.photos.length === 3, `Selfie: ${u.selfies.length} aufgehoben`);
  ok(texte.length === 2 && texte.every((t) => t.length <= 31), `Selfie: Die Zeilen passen nicht auf die Karte: ${texte.join(' | ')}`);
  globalThis.document = keep;
  // die Karte öffnet ohne Schwung, Flug oder Doppeltipp vom letzten Mal
  ok(/mount\(s, d\) \{[^}]*this\.vel = \[0, 0\];\s*this\.fly = null;\s*this\.zoom = null;\s*this\.lastTap = null;/.test(src('src/ui/mapscreen.js')), 'Karte: mount setzt Schwung und Flug nicht zurück');
}

// Rundenbilanz (Besitzer, 25.11.): die Einnahmen nur einmal (groß oben), eine Kachel für BrunnenTV-Folgen statt zwei
{
  const m = src('src/ui/menus.js');
  const route = m.slice(m.indexOf('  routeBlock(card, o) {'), m.indexOf('const draw = () =>', m.indexOf('  routeBlock(card, o) {')));
  ok(!/'eingenommen'/.test(route), 'Rundenbilanz: keine zweite Kachel „eingenommen“');
  ok(!/Brunnen besucht/.test(route), 'Rundenbilanz: keine Kachel „Brunnen besucht“ neben den BrunnenTV-Folgen');
  ok((route.match(/item\(/g) || []).length === 2, 'Rundenbilanz: zwei Kacheln (Folgen, Ladestopps)');
  ok(/over-money[\s\S]{0,120}signedCent\(o\.money\)/.test(m), 'Rundenbilanz: die Einnahmen stehen groß oben');
}
// … und am gezeigten Abspann (Audit 11 R2: die Strecke stand groß oben und als Kachel „gefahren“, die Zahl der Folgen in
// der Kachel und in der Statistik): Keine Zahl steht zweimal – die Strecke genau einmal, keine Statistikzeile heißt wie
// eine Kachel. Die Zeile „BrunnenTV · X Folgen mit Herrn Schönnbrun“ des Abspanns bleibt (Regel des Besitzers).
{
  const keep = globalThis.document;
  const keepRO = globalThis.ResizeObserver;
  globalThis.document = undefined;
  globalThis.ResizeObserver = undefined;
  const { renderAbspann, overAus } = await import('./lib/abspann.mjs');
  const over = await overAus({ seed: 5, secs: 90 });
  // eine Reise mit zwei Folgen an zwei Brunnen und einem Ladestopp
  over.stats.brunnenTV = 2;
  const route = structuredClone(over.route);
  route.marks.push({ type: 'brunnen', km: 1, place: 0 }, { type: 'brunnen', km: 2, place: 1 }, { type: 'laden', km: 3 });
  route.home = 0;
  const a = renderAbspann(over, { route });
  const blatt = a.nodes.filter((n) => !n.kids.some((k) => k.tag !== '#text')).map((n) => n.textContent.trim()).filter(Boolean);
  const km = fmtOdo(route.km);
  const kmMal = blatt.filter((t) => t === km).length;
  ok(kmMal === 1, `Abspann: die Strecke ${km} steht ${kmMal}-mal da (groß oben genügt)`);
  const kacheln = a.nodes.filter((n) => n.className === 'rt-k').map((n) => n.textContent);
  const grund = (t) => t.replace(/\s*\(.*$/, '').replace(/ an .*$/, '').replace(/(n|s)$/, '').toLowerCase();
  const doppelt = a.rows.filter((r) => kacheln.some((k) => grund(k) === grund(r[0])));
  ok(kacheln.length === 2 && !doppelt.length, `Abspann: Statistik wiederholt Kacheln (${kacheln.join(', ')}): ${doppelt.map((r) => r.join(' ')).join(' | ')}`);
  const tvZahl = a.nodes.filter((n) => n.className === 'rt-v' || n.className === 'num').map((n) => n.textContent).filter((t) => t === '2').length;
  ok(tvZahl === 1, `Abspann: die Zahl der Folgen steht ${tvZahl}-mal als Kachel oder Großzahl`);
  ok(/BrunnenTV2 Folgen mit Herrn Schönnbrun/.test(a.text), 'Abspann: die Zeile „2 Folgen mit Herrn Schönnbrun“ fehlt');
  // Pause ohne Grafik-Kontext (Audit 11, B5): Sie sagt, warum „Weiterfahren“ nicht geht, nach GRAFIK_WARTEN, dass
  // Neuladen hilft; mit Kontext steht nichts davon da (die Browser-Probe prüft es am echten Kontextverlust)
  {
    const { Menus, GRAFIK_WEG } = await import('../src/ui/menus.js');
    const { node, all } = await import('./lib/fakedom.mjs');
    const g = makeStream({ seed: 4 }).game;
    for (const zustand of [null, 'warten', 'neu']) {
      const menus = Object.assign(Object.create(Menus.prototype), { h: { grafikWeg: () => zustand } });
      const s = node('div');
      menus.render_pause(s, g);
      const n = all(s).find((x) => x.classList.contains('grafik-note'));
      ok(zustand ? n && n.textContent === GRAFIK_WEG[zustand] : !n, `Pause, Grafik ${zustand}: Hinweis ${n ? `„${n.textContent}“` : 'fehlt'}`);
    }
    ok(/neu laden/.test(GRAFIK_WEG.neu) && /grafikWeg: \(\) => \(ctxLost \?/.test(src('src/main.js')), 'main.js gibt dem Pausenmenü den Zustand der Grafik nicht (grafikWeg)');
    // Hinweise zu den Knöpfen (role=status) stehen in der Knopfzeile am Kartenende: Die klebt am unteren Rand der Karte
    // (style.css), was davor steht, lag auf dem Handy unter ihr oder unterhalb der Karte. (Audit 11 R12-D1, 19.12.2026:
    // Die Rückfrage „Stream wirklich beenden?“ und der Grafik-Hinweis waren in 360 × 740 bis 844 × 390 nicht zu sehen,
    // solange niemand herunterscrollte – nur „Nein“ und „Ja, Stream beenden“. Gemessen im Browser mit der CI-Schrift.)
    for (const zustand of [null, 'warten', 'neu']) {
      for (const rueckfrage of [null, { was: 'quit', armed: 0 }, { was: 'restart', armed: 0 }]) {
        const menus = Object.assign(Object.create(Menus.prototype), { h: { grafikWeg: () => zustand }, rueckfrage });
        const s = node('div');
        menus.render_pause(s, g);
        const card = all(s).find((x) => x.classList.contains('pause-card'));
        const ende = card && card.kids[card.kids.length - 1];
        const klebt = !!ende && ende.classList.contains('menu') && ende.classList.contains('row');
        const status = all(card).filter((x) => x.attrs?.role === 'status');
        const draussen = status.filter((x) => !klebt || !all(ende).includes(x)).map((x) => `„${x.textContent.slice(0, 40)}“`);
        ok(klebt && (zustand || rueckfrage ? status.length : true) && !draussen.length, `Pause, Grafik ${zustand}, Rückfrage ${rueckfrage ? rueckfrage.was : 'aus'}: Hinweis vor der klebenden Knopfzeile (auf dem Handy verdeckt): ${klebt ? draussen.join(', ') : 'die Karte endet nicht mit der Knopfzeile'}`);
      }
    }
    // (die CSS-Regeln der beiden Hinweise gelten in der Knopfzeile)
    const css = src('docs/style.css');
    ok(['grafik-note', 'pause-frage'].every((c) => css.includes(`.pause-card > .menu.row > .${c} {`) && !css.includes(`.pause-card > .${c} {`)), 'style.css: Regeln für .grafik-note/.pause-frage gelten nicht in der Knopfzeile der Pause');
  }
  // ohne Route (kein Abspann der Reise) steht die Zahl der Folgen in der Statistik
  ok(renderAbspann(over).rows.some((r) => r[0] === 'BrunnenTV-Folgen' && r[1] === '2'), 'Abspann ohne Route: Statistikzeile „BrunnenTV-Folgen“ fehlt');
  globalThis.document = keep;
  globalThis.ResizeObserver = keepRO;
}

// ---------- Rückfrage vor dem Löschen ----------
// (Audit 9, Befund ZS8, 16.12.2026: „Spielstand zurücksetzen“ fragte nach, aber ein Doppelklick – zwei click – oder
// Enter, etwas länger gehalten – der Browser klickt bei jeder Wiederholung –, bestätigte gleich mit, und alles war weg.)
// Die Ereignisse, wie Chromium sie schickt (tools/browser-smoke.mjs prüft es am echten Knopf): Maus detail 1, der zweite
// Klick eines Doppelklicks detail 2, Enter (beim Drücken und jeder Wiederholung) und Leertaste (beim Loslassen, nach
// keyup) detail 0 und echt, ein Klick aus dem Spiel (Gamepad) unecht.
{
  const { confirmClick, CONFIRM_PAUSE } = await import('../src/ui/menus.js');
  const maus = (n = 1) => ({ detail: n, isTrusted: true });
  const taste = { detail: 0, isTrusted: true };
  const pad = { detail: 0, isTrusted: false };
  const t0 = 10_000;
  // (losgelassen wurde zuletzt vor der Taste, mit der die Rückfrage kam)
  const vorher = t0 - 500;
  ok(!confirmClick(t0, maus(2), vorher, t0 + 40), 'Rückfrage: der zweite Klick eines Doppelklicks bestätigt');
  ok(!confirmClick(t0, maus(2), vorher, t0 + 2000), 'Rückfrage: ein langsamer Doppelklick (detail 2) bestätigt');
  ok(!confirmClick(t0, maus(), vorher, t0 + 50), 'Rückfrage: zwei Klicks 50 ms nacheinander bestätigen');
  ok(confirmClick(t0, maus(), vorher, t0 + 1000), 'Rückfrage: ein eigener Klick nach 1 s bestätigt nicht');
  for (const dt of [30, 500, CONFIRM_PAUSE + 1, 3000, 60_000]) ok(!confirmClick(t0, taste, vorher, t0 + dt), `Rückfrage: gehaltenes Enter bestätigt nach ${dt} ms`);
  ok(confirmClick(t0, taste, t0 + 200, t0 + 1200), 'Rückfrage: Enter losgelassen und nach 1,2 s neu gedrückt bestätigt nicht');
  ok(!confirmClick(t0, taste, t0 + 100, t0 + 300), 'Rückfrage: Enter losgelassen und gleich (300 ms) neu gedrückt bestätigt');
  ok(confirmClick(t0, taste, t0 + 1500, t0 + 1500), 'Rückfrage: die Leertaste (Klick beim Loslassen) bestätigt nicht');
  ok(!confirmClick(t0, pad, vorher, t0 + 200) && confirmClick(t0, pad, vorher, t0 + 1000), 'Rückfrage: Gamepad (A zweimal schnell / einmal nach 1 s) falsch');
  // im Menü: der Klick bringt sein Ereignis mit, der Beginn des Drucks zählt, und jede Rückfrage in src/ui fragt
  // confirmClick
  const m = src('src/ui/menus.js');
  ok(/this\.action\(b\.dataset\.action, b, e\);/.test(m), 'Menüs: der Klick gibt sein Ereignis nicht an action weiter');
  ok(m.includes("addEventListener('keyup',"), 'Menüs: das Loslassen der Leertaste fehlt');
  const ui = readdirSync(fileURLToPath(new URL('../src/ui/', import.meta.url))).filter((f) => f.endsWith('.js'));
  let fragen = 0;
  for (const f of ui) {
    const c = src('src/ui/' + f);
    const n = (c.match(/dataset\.confirm === '1'/g) || []).length;
    fragen += n;
    ok(!n || (c.match(/confirmClick\(Number\(b\.dataset\.armed\), e, this\.tastenStart, performance\.now\(\)\)/g) || []).length >= n, `src/ui/${f}: eine Rückfrage ohne confirmClick (${n})`);
  }
  ok(fragen >= 1, 'Rückfrage: keine gefunden – die Prüfung sieht sie nicht mehr');
}

// ---------- Ein Doppelklick kauft einmal ----------
// (Audit 11, Befund R7-M1, 19.12.2026: Nach einem Kauf zeichnet der Shop neu, an derselben Stelle steht der Knopf der
// nächsten Stufe – der zweite Klick eines Doppelklicks oder der zweite Tipp eines Doppeltipps kaufte sie mit.) Der echte
// Menus.action('buy') mit den Ereignissen, wie Chromium sie schickt (Probe im Browser: Doppelklick detail 1 und 2,
// Doppeltipp zweimal detail 1, Enter detail 0 echt, Gamepad unecht), für jeden Artikel mit mehr als einer Stufe und für
// den ersten der Sammlung: Eine Geste kauft genau eine Stufe, ein eigener Klick danach die nächste. Dazu: Außer
// action('buy') ruft nichts in src/ui den Kauf, und dort fragt er vorher nochKauf.
{
  const { Menus, KAUF_PAUSE } = await import('../src/ui/menus.js');
  const { SHOP } = await import('../src/data.js');
  const maus = (n, t) => ({ detail: n, isTrusted: true, timeStamp: t });
  const tipp = (t) => ({ detail: 1, isTrusted: true, timeStamp: t });
  const taste = (t) => ({ detail: 0, isTrusted: true, timeStamp: t });
  const pad = (t) => ({ detail: 0, isTrusted: false, timeStamp: t });
  const gesten = [
    ['Doppelklick', [maus(1, 0), maus(2, 90)], 1],
    ['langsamer Doppelklick', [maus(1, 0), maus(2, 480)], 1],
    ['Doppeltipp 150 ms', [tipp(0), tipp(150)], 1],
    ['Doppeltipp 300 ms', [tipp(0), tipp(300)], 1],
    ['Dreifachklick', [maus(1, 0), maus(2, 90), maus(3, 180)], 1],
    ['zwei eigene Klicks (1 s)', [maus(1, 0), maus(1, 1000)], 2],
    ['zwei Tipps (0,7 s)', [tipp(0), tipp(KAUF_PAUSE + 200)], 2],
    ['Enter zweimal (0,8 s)', [taste(0), taste(800)], 2],
    ['Gamepad A zweimal (0,6 s)', [pad(0), pad(KAUF_PAUSE + 100)], 2],
  ];
  const ids = [...SHOP.filter((x) => !x.sammel && x.prices.length > 1).map((x) => x.id), SHOP.find((x) => x.sammel).id];
  for (const id of ids) {
    for (const [name, evs, want] of gesten) {
      const menus = Object.create(Menus.prototype);
      let n = 0;
      menus.h = { buy: () => (n++, true), dataFor: () => ({}) };
      menus.screens = { shop: { querySelector: () => null } };
      menus.render_shop = menus.watchScroll = () => {};
      // (der Kauf gelingt immer; die Seite läuft schon eine Weile: Zeitstempel ab 5 s)
      for (const e of evs) menus.action('buy', { dataset: { id } }, { ...e, timeStamp: 5000 + e.timeStamp });
      ok(n === want, `Shop ${id}: ${name} kauft ${n}× statt ${want}×`);
    }
  }
  const ui = readdirSync(fileURLToPath(new URL('../src/ui/', import.meta.url))).filter((f) => f.endsWith('.js'));
  const calls = ui.flatMap((f) => [...src('src/ui/' + f).matchAll(/\.h\.buy\(/g)].map(() => f));
  const m = src('src/ui/menus.js');
  const buyCase = m.slice(m.indexOf("case 'buy': {"), m.indexOf('this.h.buy(', m.indexOf("case 'buy': {")));
  ok(calls.length === 1 && calls[0] === 'menus.js' && /if \(nochKauf\(e, this\.boughtAt, now\)\) break;/.test(buyCase), `Kauf ohne nochKauf: ${calls.join(', ')}`);
}

// ---------- Ein Doppelklick wechselt den Bildschirm einmal ----------
// (Audit 11, Befund R8-E1, 19.12.2026: Der erste Klick eines Doppelklicks wechselt den Bildschirm, der zweite trifft den
// Knopf, der jetzt unter dem Zeiger liegt – „← Zurück“ im Folgen-Album schloss die Pause gleich mit, „▶ Weiterfahren“.)
// Das echte Menü (new Menus, sein Klick-Hörer) im Seiten-DOM: Aus Titel und Pause jeder Knopf, der ein Untermenü öffnet,
// mit einem Klick; danach der zweite und dritte Klick des Doppelklicks (detail 2, 3, echt wie in Chromium – auch ein
// Doppeltipp, mit echten Zeitstempeln vermessen) auf jedem Knopf des neuen Bildschirms: Nichts darf geschehen. Ebenso
// zurück mit „← Zurück“ und dann jeder Knopf des alten. Ein eigener Klick danach, Enter (detail 0) und ein Doppelklick
// auf einen Knopf, der stehen bleibt (Radio), wirken weiter.
{
  const fd = await import('./lib/fakedom.mjs');
  const keep = { document: globalThis.document, window: globalThis.window, RO: globalThis.ResizeObserver, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, gcs: globalThis.getComputedStyle, ael: fd.Knoten.prototype.addEventListener };
  const body = fd.installHud();
  globalThis.document.addEventListener = () => {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  let klickHoerer = null;
  fd.Knoten.prototype.addEventListener = function (t, f) {
    if (t === 'click' && this.className === 'screens') klickHoerer = f;
  };
  try {
    const { Menus } = await import('../src/ui/menus.js');
    const { DEFAULT_SAVE } = await import('../src/save.js');
    const g = makeStream({ seed: 4 }).game;
    const save = structuredClone(DEFAULT_SAVE);
    const tat = [];
    const daten = (n) => ({ shop: { wallet: 5000, upgrades: {} }, settings: { ...save.settings, speechSupported: true }, title: save, pause: g, album: { save, pics: {}, tab: 'folgen' } })[n] ?? null;
    const h = {
      action: (a) => tat.push(a), buy: (id) => (tat.push('buy ' + id), true), setting: (k) => tat.push('setting ' + k), resetSave: () => tat.push('reset'),
      dataFor: daten, radioLabel: () => '📻 Radio', radioStand: () => radioStand,
    };
    let radioStand = { text: 'aus', an: false };
    const m = new Menus(body, h);
    ok(typeof klickHoerer === 'function', 'Menus: kein Klick-Hörer am Menü');
    let t = 10_000;
    // (wirkt ein Klick, der nichts tun darf, kann er hier Bildschirme öffnen, die ohne Browser nicht gehen: die Karte)
    const klick = (b, detail) => {
      try {
        klickHoerer({ target: { closest: () => b }, detail, isTrusted: true, timeStamp: (t += 120) });
      } catch (err) {
        tat.push(`${b.dataset.action} (${err.message})`);
      }
    };
    const knoepfe = (s) => fd.all(m.screens[s]).filter((n) => n.dataset?.action && !n.disabled);
    const UNTER = ['shop', 'settings', 'controls', 'about', 'album', 'update'];
    let gezaehlt = 0;
    for (const start of ['title', 'pause']) {
      m.show(start, daten(start));
      for (const ziel of knoepfe(start).map((b) => b.dataset.action).filter((a) => UNTER.includes(a))) {
        m.hide();
        m.show(start, daten(start));
        tat.length = 0;
        t += 2000;
        klick(knoepfe(start).find((b) => b.dataset.action === ziel), 1);
        ok(m.current === ziel, `${start} → ${ziel}: Bildschirm ${m.current}`);
        for (const b of knoepfe(ziel)) for (const d of [2, 3]) klick(b, d), gezaehlt++;
        ok(m.current === ziel && !tat.length, `${start} → ${ziel}, Doppelklick: Der zweite Klick wirkt im neuen Bildschirm (${tat.join(', ')}; jetzt ${m.current})`);
        tat.length = 0;
        t += 2000;
        klick(knoepfe(ziel).find((b) => b.dataset.action === 'back'), 1);
        ok(m.current === start, `${ziel} → Zurück: Bildschirm ${m.current} statt ${start}`);
        for (const b of knoepfe(start)) for (const d of [2, 3]) klick(b, d), gezaehlt++;
        ok(m.current === start && !tat.length, `${ziel} → Zurück nach ${start}, Doppelklick: Der zweite Klick wirkt (${tat.join(', ')}; jetzt ${m.current})`);
        // ein eigener Klick danach und Enter wirken
        const erster = knoepfe(start).find((b) => !UNTER.includes(b.dataset.action) && b.dataset.action !== 'karte');
        t += 2000;
        klick(erster, 0);
        t += 2000;
        klick(erster, 1);
        ok(tat.length === 2 && tat.every((a) => a === erster.dataset.action), `${start}: Enter und ein eigener Klick auf ${erster.dataset.action} wirken ${tat.length}× (${tat.join(', ')})`);
      }
    }
    ok(gezaehlt > 200, `Doppelklick-Prüfung: nur ${gezaehlt} Klicks`);
    // ein Knopf, der stehen bleibt: Ein Doppelklick aufs Radio schaltet zweimal weiter, in der Pause wie im Titel
    for (const wo of ['pause', 'title']) {
      m.hide();
      m.show(wo, daten(wo));
      tat.length = 0;
      t += 2000;
      const radio = knoepfe(wo).filter((b) => b.dataset.action === 'radio');
      ok(radio.length === 1, `${wo}: ${radio.length} Knöpfe fürs Radio`);
      klick(radio[0], 1);
      klick(radio[0], 2);
      ok(tat.join() === 'radio,radio', `${wo}: Doppelklick aufs Radio wirkt ${tat.length}× (${tat.join(', ')})`);
    }
    // Der Knopf „📻 Radio“ im Titel (der Eigentümer, 24.12.2026: „Das Hauptmenü (das bei Spielstart) könnte noch einen
    // Knopf für das Radio vertragen“) steht in der Liste vor „Feedback“ und sagt, was läuft: gleich beim Öffnen und nach
    // jedem Wechsel (Menus.radioZeile, gerufen aus radio.onChange, siehe radio-test). Blau nur, solange etwas läuft
    for (const [text, an] of [['aus', false], ['JAM FM · sucht …', true], ['JAM FM', true], ['JAM FM · kein Empfang', false], ['Bananensaft Boost', true], ['aus', false]]) {
      radioStand = { text, an };
      for (const wie of ['nach dem Wechsel', 'neu geöffnet']) {
        if (wie === 'neu geöffnet') {
          m.hide();
          m.show('title', save);
        } else m.radioZeile();
        const liste = m.screens.title.querySelectorAll('.title-card .menu .btn');
        const nr = liste.findIndex((b) => b.dataset.action === 'radio');
        const zeile = liste[nr]?.querySelectorAll('.radio-stand') ?? [];
        ok(nr > 0 && liste[nr + 1]?.classList.contains('feedback') && /^📻 Radio/.test(liste[nr].textContent), `Titel: „📻 Radio“ steht nicht vor „Feedback“ (${liste.map((b) => b.textContent).join(' · ')})`);
        ok(zeile.length === 1 && zeile[0].textContent === text && zeile[0].classList.contains('an') === an, `Titel, ${wie}: unter „Radio“ steht „${zeile[0]?.textContent}“ (${zeile[0]?.className}) statt „${text}“`);
      }
    }
  } finally {
    fd.Knoten.prototype.addEventListener = keep.ael;
    Object.assign(globalThis, { document: keep.document, window: keep.window, ResizeObserver: keep.RO, requestAnimationFrame: keep.raf, cancelAnimationFrame: keep.caf, getComputedStyle: keep.gcs });
  }
}

// ---------- Start am Gamepad: in der Pause und ihren Untermenüs weiterfahren ----------
// (Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R30-Antwort-r: Start in einem Untermenü der Pause –
// Karte, Folgen, Steuerung, Einstellungen – fährt gleich weiter wie Start in der Pause selbst. Bis dahin wirkte er dort
// wie A und klickte den gewählten Knopf, in den Einstellungen etwa „Geräusche An/Aus“.) Das echte Menü im Seiten-DOM:
// Aus der Pause jedes Untermenü mit seinem Knopf geöffnet, jeder seiner Knöpfe gewählt (und keiner), dann Start: nur
// „Weiterfahren“, nichts geklickt. In der Pause selbst wie B (eine offene Rückfrage nimmt er zurück); im Titel, im
// Abspann und in ihren Untermenüs wie A. main.js reicht den Start-Knopf so an die Menüs.
{
  const fd = await import('./lib/fakedom.mjs');
  const keep = { document: globalThis.document, window: globalThis.window, RO: globalThis.ResizeObserver, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, gcs: globalThis.getComputedStyle, ael: fd.Knoten.prototype.addEventListener, focus: fd.Knoten.prototype.focus, click: fd.Knoten.prototype.click, perf: Object.getOwnPropertyDescriptor(globalThis, 'performance') };
  const body = fd.installHud();
  globalThis.document.addEventListener = () => {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  let klickHoerer = null;
  fd.Knoten.prototype.addEventListener = function (t, f) {
    if (t === 'click' && this.className === 'screens') klickHoerer = f;
    if (t === 'input') this.eingabe = f;
  };
  fd.Knoten.prototype.focus = function () {
    globalThis.document.activeElement = this;
  };
  // (ein Klick des Gamepads – A – geht wie im Browser an den Klick-Hörer des Menüs, unecht)
  let jetzt = 2e9;
  fd.Knoten.prototype.click = function () {
    klickHoerer?.({ target: { closest: () => this }, detail: 0, isTrusted: false, timeStamp: jetzt });
  };
  Object.defineProperty(globalThis, 'performance', { value: { now: () => jetzt }, configurable: true, writable: true });
  try {
    const { Menus } = await import('../src/ui/menus.js');
    const { DEFAULT_SAVE } = await import('../src/save.js');
    const sim = makeStream({ seed: 4 });
    const g = sim.game;
    sim.step(5);
    const save = structuredClone(DEFAULT_SAVE);
    const tat = [];
    const daten = (n) => ({ shop: { wallet: 5000, upgrades: {} }, settings: { ...save.settings, speechSupported: true }, title: save, pause: g, over: g.over, album: { save, pics: {}, tab: 'folgen' } })[n] ?? null;
    const m = new Menus(body, {
      action: (a) => tat.push(a), buy: (id) => (tat.push('buy ' + id), true), resetSave: () => tat.push('reset'),
      setting: (k, v) => {
        save.settings[k] = v;
        tat.push('setting ' + k);
      },
      dataFor: daten, radioLabel: () => '📻 Radio',
    });
    // (die Karte braucht eine Zeichenfläche: Hier bleibt ihr Bildschirm leer)
    m.mapScreen = { mount: () => {}, stop: () => {}, onKey: () => false };
    const knoepfe = (s) => fd.all(m.screens[s]).filter((n) => (n.dataset?.action || n.type === 'range') && !n.disabled);
    const oeffne = (von, ziel) => {
      m.hide();
      m.show(von, daten(von));
      jetzt += 5000;
      const b = knoepfe(von).find((x) => x.dataset.action === ziel);
      if (b) klickHoerer({ target: { closest: () => b }, detail: 1, isTrusted: true, timeStamp: jetzt });
      jetzt += 5000;
      tat.length = 0;
      return m.current === ziel;
    };
    const PAUSE_UNTER = ['karte', 'album', 'controls', 'settings'];
    let n = 0;
    for (const ziel of PAUSE_UNTER) {
      ok(oeffne('pause', ziel), `Pause → ${ziel}: Bildschirm ${m.current}`);
      const wahl = [null, ...knoepfe(ziel)];
      for (let i = 0; i < wahl.length; i++) {
        oeffne('pause', ziel);
        const b = wahl[i] && knoepfe(ziel)[i - 1];
        globalThis.document.activeElement = b || null;
        m.pad(0, false, false, 0, true);
        n++;
        ok(tat.join() === 'resume', `Pause → ${ziel}, gewählt ${b ? b.dataset.action || b.type : 'nichts'}: Start wirkt ${tat.join(', ') || 'nichts'} statt Weiterfahren (Menü ${m.current})`);
      }
    }
    ok(n >= 12, `Start in den Untermenüs der Pause: nur ${n} Lagen`);
    console.log(`  Start in den Untermenüs der Pause: ${n} Lagen (${PAUSE_UNTER.join(', ')}, jeder Knopf gewählt und keiner)`);
    // in der Pause selbst wie B: weiterfahren, eine offene Rückfrage zurücknehmen
    m.hide();
    m.show('pause', g);
    tat.length = 0;
    m.pad(0, false, false, 0, true);
    ok(tat.join() === 'resume', `Pause: Start wirkt ${tat.join(', ') || 'nichts'} statt Weiterfahren`);
    m.frage('quit');
    tat.length = 0;
    m.pad(0, false, false, 0, true);
    ok(!tat.length && m.current === 'pause' && !m.rueckfrage, `Pause mit Rückfrage: Start wirkt ${tat.join(', ') || 'nichts'}, Rückfrage ${m.rueckfrage}`);
    // im Titel und seinen Untermenüs wie A: Der gewählte Knopf wirkt (die Einstellungen: der erste Schalter)
    ok(oeffne('title', 'settings'), `Titel → Einstellungen: Bildschirm ${m.current}`);
    const schalter = knoepfe('settings').find((x) => x.dataset.action === 'toggle');
    globalThis.document.activeElement = schalter;
    m.pad(0, false, false, 0, true);
    ok(schalter && tat.length === 1 && tat[0].startsWith('setting ') && m.current === 'settings', `Titel → Einstellungen: Start auf einem Schalter wirkt ${tat.join(', ') || 'nichts'} statt wie A`);
    // Aus/Ein sind feste Werte. Eine erneute Bestätigung schaltet den Ton nicht versehentlich wieder ein.
    const fokus = () => globalThis.document.activeElement;
    const karte = () => m.screens.settings.querySelector('.card');
    const auswahl = (k, v) => fokus()?.dataset.key === k && fokus()?.dataset.value === String(v);
    ok(save.settings.sound === false && auswahl('sound', false), 'Geräusche: Aus speichert keinen booleschen Wert oder verliert die Wahl');
    // Taste M schaltet denselben Schalter: Am Rand, in der Hilfe und in der README heißt er wie hier. (Code-Audit 11 R78-A31,
    // 24.12.2026: „🔇 Ton aus“ stand am Rand, und OMI sprach weiter. Die Stimmen haben ihren eigenen Schalter)
    const nameM = fokus().parentNode.getAttribute('aria-label');
    const randM = /input\.take\('mute'\)[^]*?ui\.toast\((settings\.sound \? [^,]+),/.exec(mainSource());
    const amRand = randM ? [true, false].map((sound) => new Function('settings', `return ${randM[1]};`)({ sound })) : [];
    const hilfeM = controlRows().find((r) => r.id === 'mute').text;
    const readmeM = /^\| (.+?) \| M \|/m.exec(readFileSync(new URL('../README.md', import.meta.url), 'utf8'))?.[1];
    ok(amRand.join() === `🔊 ${nameM} an,🔇 ${nameM} aus` && hilfeM.startsWith(nameM) && readmeM?.startsWith(nameM), `Taste M: am Rand „${amRand.join('“, „')}“, Hilfe „${hilfeM}“, README „${readmeM}“, der Schalter heißt „${nameM}“`);
    m.pad(0, true, false);
    ok(save.settings.sound === false && tat.length === 1, 'Ein zweites Mal Aus ändert die Einstellung');
    karte().scrollTop = 137;
    m.pad(0, false, false, 1);
    ok(auswahl('sound', true) && save.settings.sound === false, 'Gamepad: → soll Ein nur auswählen');
    m.pad(0, false, false, 1);
    ok(auswahl('sound', true), 'Gamepad: → springt am rechten Rand zurück zu Aus');
    m.pad(0, true, false);
    ok(save.settings.sound === true && auswahl('sound', true) && karte().scrollTop === 137, 'Gamepad: A übernimmt Ein nicht oder die Liste springt');
    const taste = (code) => m.onKey({ code, target: fokus(), preventDefault() {} });
    taste('ArrowDown');
    ok(auswahl('speech', true), '↓ wählt nicht die aktive Stufe der nächsten Zeile');
    taste('KeyA');
    ok(auswahl('speech', false), 'A bewegt sich nicht in der Zeile nach links');
    m.pad(1, false, false);
    ok(fokus()?.dataset.key === 'volume', 'Gamepad: ↓ bleibt in der Schalterleiste hängen');
    for (const r of knoepfe('settings').filter((x) => x.type === 'range')) {
      r.value = '0.35';
      r.eingabe?.();
      const zahl = r.parentNode.querySelector('.set-value');
      ok(save.settings[r.dataset.key] === 0.35 && zahl?.textContent === '35 %' && r.attrs['aria-valuetext'] === '35 %', `${r.dataset.key}: Spielstand, Anzeige und Bildschirmleser müssen den Regler wiedergeben`);
    }
    // Links/rechts wechseln nur innerhalb einer Zeile, auch am Ende der Liste.
    const zurueck = knoepfe('settings').find((b) => b.dataset.action === 'back');
    zurueck.focus();
    taste('ArrowLeft');
    ok(fokus() === zurueck, '← springt von Zurück auf Spielstand zurücksetzen');
    for (const [k, v] of [['laneAssist', 'an'], ['curveAssist', 'stark'], ['regen', 'niedrig'], ['quality', 'hoch']]) {
      knoepfe('settings').find((b) => b.dataset.key === k && b.dataset.value === v)?.click();
      ok(save.settings[k] === v && auswahl(k, v), `${k}: ${v} fehlt im Spielstand oder hat den Fokus verloren`);
    }
    const vorherigeWahl = save.settings.jahreszeit;
    const jahr = knoepfe('settings').find((b) => b.dataset.action === 'liste' && b.dataset.liste === 'jahr');
    const offen = () => jahr.getAttribute('aria-expanded') === 'true';
    const wahl = () => jahr.getAttribute('aria-activedescendant');
    taste('ArrowDown');
    ok(fokus() === jahr && !offen() && jahr.textContent === 'Nach dem Datum', 'Jahreszeit fehlt unter Grafik');
    jahr.click();
    taste('End');
    ok(offen() && wahl() === 'wahl-winter' && save.settings.jahreszeit === vorherigeWahl, 'Blättern soll die Wahl nur markieren');
    taste('Escape');
    ok(!offen() && m.current === 'settings' && fokus() === jahr && save.settings.jahreszeit === vorherigeWahl, 'Esc schließt mehr als die Jahreszeitenliste');
    m.pad(0, true, false);
    m.pad(1, false, false);
    ok(offen() && wahl() === 'wahl-fruehling', 'Gamepad: ↓ verlässt das Dropdown');
    m.pad(0, false, true);
    ok(!offen() && save.settings.jahreszeit === vorherigeWahl && fokus() === jahr, 'Gamepad: B verwirft die Markierung nicht');
    m.pad(0, true, false);
    m.pad(0, false, false, 1);
    m.pad(0, true, false);
    ok(save.settings.jahreszeit === 'fruehling' && jahr.textContent === 'Frühling' && !offen(), 'Gamepad: A übernimmt den Frühling nicht');
    jahr.click();
    taste('ArrowDown');
    taste('Enter');
    ok(save.settings.jahreszeit === 'sommer' && !offen(), 'Enter übernimmt den Sommer nicht');
    jahr.click();
    knoepfe('settings').find((x) => x.dataset.value === 'herbst').click();
    ok(save.settings.jahreszeit === 'herbst' && !offen(), 'Ein Klick übernimmt den Herbst nicht');
    jahr.click();
    taste('End');
    taste('Space');
    ok(save.settings.jahreszeit === 'winter' && !offen(), 'Leertaste übernimmt den Winter nicht');
    taste('ArrowUp');
    ok(auswahl('quality', 'hoch'), 'Nach dem Einklappen führt ↑ nicht zurück zur Grafik');
    const zeit = knoepfe('settings').find((b) => b.dataset.liste === 'zeit' && b.dataset.action === 'liste');
    const auf = () => zeit.getAttribute('aria-expanded') === 'true';
    taste('ArrowDown');
    taste('ArrowDown');
    ok(fokus() === zeit && zeit.textContent === '10:00 Uhr' && !auf(), 'Startzeit direkt nach der Jahreszeit, anfangs 10 Uhr');
    m.pad(0, true, false);
    for (let i = 0; i < 15; i++) m.pad(1, false, false);
    ok(auf() && zeit.getAttribute('aria-activedescendant') === 'zeit-1380', 'Ende der Liste am Gamepad unerreichbar');
    m.pad(0, true, false);
    ok(!auf() && save.settings.startzeit === 1380 && zeit.textContent === '23:00 Uhr', 'Gamepad übernimmt 23 Uhr nicht');
    zeit.click();
    taste('Home');
    taste('Enter');
    ok(!auf() && save.settings.startzeit === 0 && zeit.textContent === '00:00 Uhr', 'Mitternacht nicht auswählbar');
    zeit.click();
    jahr.click();
    ok(offen() && !auf(), 'Beide Listen gleichzeitig offen');
    zeit.click();
    ok(!offen() && auf(), 'Erneuter Wechsel öffnet beide Listen');
    taste('Escape');
    ok(!auf() && m.current === 'settings' && save.settings.startzeit === 0, 'Abbrechen verwirft Mitternacht');
    zeit.click();
    knoepfe('settings').find((b) => b.dataset.liste === 'zeit' && b.dataset.value === '600').click();
    ok(!auf() && save.settings.startzeit === 600, 'Start per Klick auf zehn zurücksetzen');
    m.hide();
    m.show('title', save);
    tat.length = 0;
    globalThis.document.activeElement = null;
    m.pad(0, false, false, 0, true);
    ok(tat.join() === 'start', `Titel: Start ohne Wahl wirkt ${tat.join(', ') || 'nichts'} statt „Losfahren“`);
    const vorher = globalThis.location;
    let geladen = 0;
    try {
      globalThis.location = { protocol: 'file:', reload: () => geladen++ };
      const beta = async () => {
        knoepfe('title').find((b) => b.dataset.action === 'update').focus();
        m.pad(0, true, false);
        await new Promise((weiter) => setImmediate(weiter));
        ok(m.current === 'update' && !geladen, 'Gamepad: Beta lädt ohne Rückfrage');
      };
      await beta();
      m.pad(0, false, true);
      ok(m.current === 'title' && !geladen, 'Gamepad: B bricht das Update nicht ab');
      await beta();
      globalThis.document.activeElement = null;
      m.pad(0, true, false);
      ok(m.current === 'title' && !geladen, 'Gamepad: ohne Wahl muss die Update-Frage schließen');
      await beta();
      knoepfe('update').find((b) => b.dataset.action === 'laden').focus();
      m.pad(0, true, false);
      m.pad(0, false, true);
      await new Promise((weiter) => setImmediate(weiter));
      ok(m.current === 'title' && !geladen, 'Gamepad: Update lädt trotz Abbruch');
      await beta();
      knoepfe('update').find((b) => b.dataset.action === 'laden').focus();
      m.pad(0, true, false);
      await new Promise((weiter) => setImmediate(weiter));
      ok(geladen === 1, 'Gamepad: erst die Bestätigung lädt die Seite genau einmal');
    } finally {
      if (vorher) globalThis.location = vorher;
      else delete globalThis.location;
    }
    // main.js: Start geht als eigener Knopf an die Menüs, nicht als A oder B
    const poll = /function pollMenuPad[^]*?\n}\n/.exec(mainSource())?.[0] || '';
    ok(/menus\.pad\(dir, edge\('a'\), edge\('b'\), side, edge\('start'\)\)/.test(poll), 'main.js pollMenuPad: reicht Start nicht als eigenen Knopf an menus.pad');
  } finally {
    fd.Knoten.prototype.addEventListener = keep.ael;
    if (keep.focus) fd.Knoten.prototype.focus = keep.focus;
    else delete fd.Knoten.prototype.focus;
    if (keep.click) fd.Knoten.prototype.click = keep.click;
    else delete fd.Knoten.prototype.click;
    Object.defineProperty(globalThis, 'performance', keep.perf);
    Object.assign(globalThis, { document: keep.document, window: keep.window, ResizeObserver: keep.RO, requestAnimationFrame: keep.raf, cancelAnimationFrame: keep.caf, getComputedStyle: keep.gcs });
  }
}

// ---------- „Stream beenden“ und „Neustart“ fragen nach ----------
// (Der Eigentümer, 19.12.2026, auf Code-Audit 11, Runde 2, Frage 2: „Ja, bitte. Mir ist das selbst einmal unabsichtlich
// passiert“ – „⏹ Stream beenden“ in der Pause beendete beim ersten Klick, auch mitten in einer Folge; zu „↻ Neustart“,
// der den laufenden Stream genauso abbricht: „ja, bitte“.) Das echte Menü im Seiten-DOM wie oben, für jeden Knopf der
// Pause, der den Stream beendet: Maus, Doppelklick, Doppeltipp, Tastatur (Enter mit und ohne Loslassen, Esc), Gamepad
// (A, B) – erst das Ja mit einem eigenen Klick wirkt, genau einmal; „Nein“ hat den Fokus und führt zurück. „Nochmal
// fahren“ im Abspann fragt nicht (der Stream ist schon zu Ende).
{
  const fd = await import('./lib/fakedom.mjs');
  const keep = { document: globalThis.document, window: globalThis.window, RO: globalThis.ResizeObserver, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, gcs: globalThis.getComputedStyle, ael: fd.Knoten.prototype.addEventListener, focus: fd.Knoten.prototype.focus, perf: Object.getOwnPropertyDescriptor(globalThis, 'performance') };
  const body = fd.installHud();
  globalThis.document.addEventListener = () => {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  let klickHoerer = null;
  fd.Knoten.prototype.addEventListener = function (t, f) {
    if (t === 'click' && this.className === 'screens') klickHoerer = f;
  };
  fd.Knoten.prototype.focus = function () {
    globalThis.document.activeElement = this;
  };
  // die Uhr der Menüs (performance.now: Zeit der Frage, confirmClick) – lange nach dem Vollbild oben (fullscreen.js
  // ESC_GRACE: sonst gehörte Esc noch dem Browser)
  let jetzt = 2e9;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => jetzt }, configurable: true, writable: true });
  try {
    const { Menus } = await import('../src/ui/menus.js');
    const g = makeStream({ seed: 4 }).game;
    const tat = [];
    const { DEFAULT_SAVE } = await import('../src/save.js');
    const tasten = {};
    globalThis.window.addEventListener = (name, f) => { tasten[name] = f; };
    const m = new Menus(body, { action: (a) => tat.push(a), resetSave: () => tat.push('reset'), dataFor: (n) => (n === 'pause' ? g : DEFAULT_SAVE.settings), radioLabel: () => '📻 Radio' });
    const knopf = (a) => fd.all(m.screens[m.current]).find((n) => n.dataset?.action === a && !n.disabled) || null;
    const klick = (a, detail, isTrusted = true) => {
      const b = knopf(a);
      if (b) klickHoerer({ target: { closest: () => b }, detail, isTrusted, timeStamp: jetzt });
      return !!b;
    };
    const taste = (code) => m.onKey({ code, repeat: false, target: {}, preventDefault() {} });
    const neu = () => {
      m.hide();
      m.show('pause', g);
      tat.length = 0;
      jetzt += 5000;
    };
    const sende = (art, code, mehr = {}) => tasten[art]({ code, target: globalThis.document.activeElement, preventDefault() {}, ...mehr });
    const RUECKFRAGEN = [
      ['quit', 'Stream beenden', 'Ja, Stream beenden', /Stream wirklich beenden\? Danach kommt der Abspann\./],
      ['restart', 'Neustart', 'Ja, neu starten', /Stream wirklich neu starten\?/],
    ];
    for (const [start, wort, jaWort, frageText] of RUECKFRAGEN) {
      const ja = start + 'ja';
      const nein = start + 'nein';
      // (die Frage steht statt der Knopfzeile: auch der andere Knopf, der den Stream beendet, ist weg)
      const frage = () => !!knopf(ja) && !!knopf(nein) && !knopf('quit') && !knopf('restart');
      // Maus: der erste Klick fragt, „Nein“ hat den Fokus
      neu();
      klick(start, 1);
      ok(!tat.length && frage(), `Pause: „${wort}“ beendet ohne Rückfrage (${tat.join(', ')})`);
      ok(globalThis.document.activeElement === knopf(nein), `Rückfrage: Fokus auf ${globalThis.document.activeElement?.dataset?.action} statt „Nein“`);
      // „Nein“ ist grün mit ▶, rot ist nur das Ja (Eigentümer, 24.12.2026)
      ok(knopf(nein).textContent === '▶ Nein' && knopf(nein).classList.contains('weiter') && !knopf(ja).classList.contains('weiter') && knopf(ja).classList.contains('danger'), `Rückfrage „${wort}“: „${knopf(nein).textContent}“ (${knopf(nein).className}) statt des grünen „▶ Nein“`);
      ok(frageText.test(fd.all(m.screens.pause).map((n) => n.own).join(' ')), 'Rückfrage: die Frage steht nicht da');
      // Doppelklick, Dreifachklick und Doppeltipp auf den Knopf: Der zweite Klick trifft „Ja“ – nichts geschieht
      for (const [name, folge] of [['Doppelklick', [[2, 90]]], ['Dreifachklick', [[2, 90], [3, 180]]], ['Doppeltipp', [[1, 150]]], ['Doppeltipp 0,6 s', [[1, 600]]]]) {
        neu();
        klick(start, 1);
        const t0 = jetzt;
        for (const [d, dt] of folge) {
          jetzt = t0 + dt;
          klick(ja, d);
        }
        ok(!tat.length && frage(), `${name} auf „${wort}“ beendet den Stream (${tat.join(', ')})`);
      }
      // ein eigener Klick auf „Ja“ nach 1 s wirkt, genau einmal
      neu();
      klick(start, 1);
      jetzt += 1000;
      klick(ja, 1);
      ok(tat.join() === start, `Maus: „${jaWort}“ nach 1 s: ${tat.join(', ') || 'nichts'}`);
      // Tastatur: Enter klickt (detail 0, echt) – gehalten nie, losgelassen und neu gedrückt ja; Esc nimmt die Frage zurück
      neu();
      knopf(start).focus();
      sende('keydown', 'Enter');
      klick(start, 0);
      jetzt += 1200;
      klick(ja, 0);
      ok(!tat.length && frage(), `Tastatur: gehaltenes Enter bestätigt (${tat.join(', ')})`);
      sende('keyup', 'Enter');
      knopf(ja).focus();
      sende('keydown', 'Enter');
      klick(ja, 0);
      ok(tat.join() === start, `Tastatur: Enter losgelassen und neu gedrückt bestätigt nicht (${tat.join(', ') || 'nichts'})`);
      sende('keyup', 'Enter');
      for (const code of ['Escape', 'Backspace', 'KeyP']) {
        neu();
        klick(start, 1);
        taste(code);
        ok(!tat.length && m.current === 'pause' && knopf(start) && !knopf(ja) && globalThis.document.activeElement === knopf(start), `Tastatur: ${code} in der Rückfrage – ${tat.join(', ') || 'nichts'}, Menü ${m.current}, Fokus ${globalThis.document.activeElement?.dataset?.action}`);
      }
      // „Nein“ führt zurück zur Knopfzeile, der Fokus auf dem Knopf, der gefragt hat
      neu();
      klick(start, 1);
      jetzt += 1000;
      klick(nein, 1);
      ok(!tat.length && knopf(start) && !knopf(ja) && globalThis.document.activeElement === knopf(start), `„Nein“: ${tat.join(', ') || 'nichts'}, Fokus ${globalThis.document.activeElement?.dataset?.action}`);
      // Gamepad: A klickt unecht – zweimal schnell nicht, nach 1 s ja; B nimmt die Frage zurück, die Pause bleibt
      neu();
      klick(start, 0, false);
      jetzt += 200;
      klick(ja, 0, false);
      ok(!tat.length && frage(), `Gamepad: A zweimal schnell beendet (${tat.join(', ')})`);
      m.pad(0, false, true);
      ok(!tat.length && knopf(start) && !knopf(ja), `Gamepad: B in der Rückfrage – ${tat.join(', ') || 'nichts'}`);
      klick(start, 0, false);
      jetzt += 1000;
      klick(ja, 0, false);
      ok(tat.join() === start, `Gamepad: A nach 1 s auf „Ja“: ${tat.join(', ') || 'nichts'}`);
      // eine neue Pause beginnt ohne die Frage
      neu();
      klick(start, 1);
      neu();
      ok(knopf(start) && !knopf(ja), 'Neue Pause: die Rückfrage steht noch da');
    }
    // Browser klicken bei Enter schon beim Drücken, bei der Leertaste erst beim Loslassen.
    // Auch nach einem Kurzbefehl kann der Klick noch kommen, in Firefox sogar ohne ctrlKey.
    for (const start of ['reset', 'quit', 'restart']) {
      const ja = start === 'reset' ? start : start + 'ja';
      const frag = (halten = false) => {
        neu();
        if (start === 'reset') m.show('settings', DEFAULT_SAVE.settings);
        knopf(start).focus();
        if (halten) sende('keydown', 'Space');
        klick(start, 1);
        knopf(ja).focus();
        jetzt += 1000;
      };
      for (const code of ['Enter', 'NumpadEnter', 'Space']) {
        for (const mod of [null, 'ctrlKey', 'metaKey', 'altKey']) {
          frag();
          if (mod) {
            // Eine fremde Taste darf den Klick nicht freigeben.
            sende('keydown', 'KeyX');
            sende('keyup', 'KeyX');
          }
          sende('keydown', code, mod ? { [mod]: true } : {});
          if (code === 'Space') sende('keyup', code);
          klick(ja, 0);
          if (code !== 'Space') sende('keyup', code);
          ok(tat.join() === (mod ? '' : start), `Rückfrage ${start} per Maus, dann ${mod || ''} ${code}: ${tat.join() || 'nichts'}`);
        }
      }
      frag(true);
      sende('keyup', 'Space');
      klick(ja, 0);
      ok(!tat.length, `Rückfrage ${start} durch eine schon vorher gehaltene Leertaste bestätigt`);
    }
    // das Grün des „Nein“, in Ruhe und gewählt (es hat gleich den Fokus): Grün überwiegt, weiße Schrift hebt sich 4,5 : 1 ab
    const gruen = [...src('docs/style.css').matchAll(/^\.btn\.primary\.weiter(?::hover, \.btn\.primary\.weiter:focus-visible)? \{ background: linear-gradient\(180deg, #(\w{6}), #(\w{6})\); \}$/gm)];
    ok(gruen.length === 2, `Rückfrage: ${gruen.length} statt 2 Regeln für das grüne „Nein“`);
    for (const hex of gruen.flatMap((g) => [g[1], g[2]])) {
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const [lr, lg, lb] = [r, g, b].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      const kontrast = 1.05 / (0.2126 * lr + 0.7152 * lg + 0.0722 * lb + 0.05);
      ok(g > 1.5 * r && g > 1.5 * b && kontrast >= 4.5, `Rückfrage: „Nein“ in #${hex} ist nicht grün oder schlecht lesbar (${kontrast.toFixed(2)} : 1)`);
    }
    // das rote Ja bleibt rot, auch unter der Maus und mit dem Fokus. Die Regel muss so genau sein wie .btn:hover:not([disabled]),
    // sonst gewinnt deren Grau
    const rot = /^\.btn\.danger:hover:not\(\[disabled\]\), \.btn\.danger:focus-visible \{ background: #(\w{2})(\w{2})(\w{2}); \}$/m.exec(src('docs/style.css'))?.slice(1).map((h) => parseInt(h, 16));
    ok(rot && rot[0] > 3 * rot[1] && rot[0] > 3 * rot[2], `Rückfrage: das „Ja“ ist gewählt nicht rot (${rot || 'keine Regel'})`);
    // die Klick-Probe im Browser wartet so lange wie confirmClick (sie lädt die Konstante nicht)
    const { CONFIRM_PAUSE, RUECKFRAGE } = await import('../src/ui/menus.js');
    const probe = src('tools/klick-probe.mjs');
    ok(probe.includes(`const CONFIRM_PAUSE = ${CONFIRM_PAUSE};`) && RUECKFRAGEN.every(([a]) => probe.includes(`mitRueckfrage('${a}'`)), 'klick-probe: „Stream beenden“ oder „Neustart“ ohne Rückfrage oder mit anderer CONFIRM_PAUSE');
    ok(Object.keys(RUECKFRAGE || {}).sort().join() === RUECKFRAGEN.map(([a]) => a).sort().join(), `Rückfragen in menus.js (${Object.keys(RUECKFRAGE || {}).join(', ')}) und im Test verschieden`);
    // kein Werkzeug klickt einen Knopf der Pause, der fragt, ohne die Frage zu beantworten (nur mitRueckfrage)
    for (const f of readdirSync(fileURLToPath(new URL('.', import.meta.url))).filter((n) => n.endsWith('.mjs'))) {
      const roh = RUECKFRAGEN.map(([a]) => a).filter((a) => src('tools/' + f).includes('.screen-pause [data-action="' + a + '"]'));
      ok(!roh.length, `tools/${f} klickt ${roh.join(', ')} in der Pause ohne die Rückfrage`);
    }
    // „Nochmal fahren“ im Abspann (auch restart) startet ohne Frage: Der Stream ist schon zu Ende
    const ende = makeStream({ seed: 5 }).game;
    ende.end('quit');
    m.hide();
    m.show('over', { ...ende.over, route: null, quote: null, wallet: 0, best: 0, newRecord: false, photos: [] });
    tat.length = 0;
    jetzt += 5000;
    const nochmal = fd.all(m.screens.over).find((n) => n.dataset?.action === 'restart');
    if (nochmal) klickHoerer({ target: { closest: () => nochmal }, detail: 1, isTrusted: true, timeStamp: jetzt });
    // endet der Stream, bevor Geld floss, steht über nichts auch keine Überschrift „Abrechnung“ (Code-Audit 11 R78-A24,
    // 24.12.2026), sonst steht sie über ihren Posten
    const kopf = () => fd.all(m.screens.over).some((n) => n.textContent === 'Abrechnung');
    const ohne = [Object.keys(ende.over.breakdown).length, kopf()];
    m.show('over', { ...ende.over, breakdown: { Spenden: 12 }, route: null, quote: null, wallet: 0, best: 0, newRecord: false, photos: [] });
    ok(ohne.join() === '0,false' && kopf(), `Abspann ohne einen Posten (${ohne[0]}): „Abrechnung“ steht ${ohne[1] ? 'da' : 'nicht da'}, mit einem Posten ${kopf() ? 'da' : 'nicht da'}`);
    ok(nochmal && tat.join() === 'restart' && !fd.all(m.screens.over).some((n) => /ja$|nein$/.test(n.dataset?.action || '')), `Abspann: „Nochmal fahren“ – ${tat.join(', ') || 'nichts'}`);
    m.show('pause', g);
    tat.length = 0;
    // ohne Frage wirkt Esc in der Pause wie immer (Weiterfahren)
    taste('Escape');
    ok(tat.join() === 'resume', `Esc in der Pause ohne Rückfrage: ${tat.join(', ') || 'nichts'}`);
  } finally {
    fd.Knoten.prototype.addEventListener = keep.ael;
    if (keep.focus) fd.Knoten.prototype.focus = keep.focus;
    else delete fd.Knoten.prototype.focus;
    Object.defineProperty(globalThis, 'performance', keep.perf);
    Object.assign(globalThis, { document: keep.document, window: keep.window, ResizeObserver: keep.RO, requestAnimationFrame: keep.raf, cancelAnimationFrame: keep.caf, getComputedStyle: keep.gcs });
  }
}

// ---------- Neu zeichnen behält den Fokus ----------
// (Audit 11 R13-D1, 19.12.2026: Ging die Grafik in der Pause verloren oder kam sie wieder, zeichnete main.js grafikHinweis
// die Pause neu (refresh) – der Fokus war fort, auch von „Nein“ der Rückfrage, und Gamepad A klickte den ersten Knopf: den
// Feedback-Link nach GitHub.) Das echte Menü im Seiten-DOM: In jedem Menü, das refresh neu zeichnet, und in der Pause mit
// und ohne Rückfrage, mit und ohne Hinweis zur Grafik, hat nach refresh jeder vorher gewählte Knopf wieder den Fokus
// (dieselbe Aktion, Taste, Wahl, derselbe Artikel); ohne Wahl klickt Gamepad A wie Enter den Hauptknopf, nie einen Link.
{
  const fd = await import('./lib/fakedom.mjs');
  const keep = { document: globalThis.document, window: globalThis.window, RO: globalThis.ResizeObserver, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, gcs: globalThis.getComputedStyle, ael: fd.Knoten.prototype.addEventListener, focus: fd.Knoten.prototype.focus, click: fd.Knoten.prototype.click, perf: Object.getOwnPropertyDescriptor(globalThis, 'performance') };
  const body = fd.installHud();
  globalThis.document.addEventListener = () => {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  fd.Knoten.prototype.addEventListener = () => {};
  fd.Knoten.prototype.focus = function () {
    globalThis.document.activeElement = this;
  };
  const geklickt = [];
  fd.Knoten.prototype.click = function () {
    geklickt.push(this);
  };
  let jetzt = 4e9;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => jetzt }, configurable: true, writable: true });
  try {
    const { Menus } = await import('../src/ui/menus.js');
    const { DEFAULT_SAVE } = await import('../src/save.js');
    const g = makeStream({ seed: 4 }).game;
    const save = structuredClone(DEFAULT_SAVE);
    const daten = (n) => ({ shop: { wallet: 5000, upgrades: {} }, settings: { ...save.settings, speechSupported: true }, title: save, pause: g, controls: null })[n] ?? null;
    let grafik = null;
    const m = new Menus(body, { action: () => {}, buy: () => true, setting: () => {}, resetSave: () => {}, dataFor: daten, radioLabel: () => '📻 Radio', grafikWeg: () => grafik });
    const sh = await import('../src/ui/speicherhinweis.js');
    const kennung = (b) => ['action', 'key', 'value', 'id'].map((k) => b.dataset?.[k] ?? '').join('|');
    // (tragen zwei Knöpfe dasselbe – „ⓘ“ und „✕ Schließen“ der Erklärung, beide speicherinfo –, zählt auch, der wievielte
    // es ist: Audit 11 R14-D1, 19.12.2026, der Fokus sprang bei offener Erklärung vom einen zum anderen)
    const name = (b, s) => (b ? kennung(b) + '#' + fd.all(s).filter((x) => x.classList?.contains('btn') && kennung(x) === kennung(b)).indexOf(b) : 'nichts');
    // die Menüs, die refresh von außen neu zeichnet (main.js), und die Pause in jedem Zustand
    const faelle = [['title'], ['shop'], ['controls'], ['settings'], ['pause'], ['pause', 'quit'], ['pause', 'restart']];
    let n = 0;
    let zwei = 0;
    // (… auch, wenn Speichern scheitert und die Erklärung hinter dem ⓘ offen ist)
    for (const speicher of [false, true])
    for (const [menu, was] of faelle) {
      for (const [vor, nach] of [[null, null], [null, 'warten'], ['warten', 'neu'], ['neu', null]]) {
        m.hide();
        grafik = vor;
        sh.speicherHinweis(speicher);
        m.show(menu, daten(menu));
        if (was) m.frage(was);
        if (speicher) m.speicherInfo(true);
        const s = m.screens[menu];
        if (speicher) zwei += fd.all(s).filter((x) => x.dataset?.action === 'speicherinfo').length === 2 ? 1 : 0;
        const knoepfe = () => fd.all(s).filter((x) => x.classList?.contains('btn') && !x.disabled);
        // (refresh zeichnet neu: jeden Knopf im frischen Bild suchen)
        for (let i = 0; i < knoepfe().length; i++) {
          const b = knoepfe()[i];
          const war = name(b, s);
          b.focus();
          grafik = nach;
          m.refresh(menu);
          grafik = vor;
          n++;
          ok(name(globalThis.document.activeElement, s) === war && s.contains(globalThis.document.activeElement), `${menu}${was ? ' (Rückfrage ' + was + ')' : ''}${speicher ? ', Erklärung hinter dem ⓘ offen' : ''}, Grafik ${vor} → ${nach}: Fokus auf „${war}“, nach refresh auf ${name(globalThis.document.activeElement, s)}`);
        }
      }
    }
    sh.speicherHinweis(false);
    ok(n > 120 && zwei >= 28, `refresh: nur ${n} Knöpfe geprüft, ${zwei}-mal ⓘ und „Schließen“ zugleich`);
    // ohne Wahl: Gamepad A wie Enter
    for (const [menu, was] of faelle) {
      m.hide();
      m.show(menu, daten(menu));
      if (was) m.frage(was);
      globalThis.document.activeElement = null;
      geklickt.length = 0;
      m.pad(0, true, false);
      const b = geklickt[0];
      const haupt = fd.all(m.screens[menu]).find((x) => x.classList?.contains('btn') && x.classList.contains('primary') && !x.disabled);
      ok(b && b.tag !== 'a' && (!haupt || b === haupt), `${menu}${was ? ' (Rückfrage ' + was + ')' : ''}: Gamepad A ohne Wahl klickt ${b ? `<${b.tag}> „${name(b, m.screens[menu])}“` : 'nichts'} statt des Hauptknopfs ${haupt ? name(haupt, m.screens[menu]) : '–'}`);
    }
  } finally {
    fd.Knoten.prototype.addEventListener = keep.ael;
    if (keep.focus) fd.Knoten.prototype.focus = keep.focus;
    else delete fd.Knoten.prototype.focus;
    if (keep.click) fd.Knoten.prototype.click = keep.click;
    else delete fd.Knoten.prototype.click;
    Object.defineProperty(globalThis, 'performance', keep.perf);
    Object.assign(globalThis, { document: keep.document, window: keep.window, ResizeObserver: keep.RO, requestAnimationFrame: keep.raf, cancelAnimationFrame: keep.caf, getComputedStyle: keep.gcs });
  }
}

// ---------- Das Bild nach dem Öffnen kommt erst nach der ersten Wahl ----------
// (Audit 11 R18-P2, 19.12.2026: show wählt den ersten Knopf im nächsten Bild – requestAnimationFrame. Auf dem Server der
// CI, SwiftShader, kam dieses Bild erst nach dem Klick aufs ⓘ und nahm „Schließen“ den Fokus; ebenso „Nein“ der
// Rückfrage und jeder Knopf, den Pfeil, Tab oder Klick vor dem Bild gewählt hatten. Kam vor dem Bild schon ein anderes
// Menü, wählte es einen Knopf im verborgenen.) Das echte Menü im Seiten-DOM, die Bilder in einer Warteschlange: In
// jedem Menü, mit und ohne Rückfrage und Erklärung hinter dem ⓘ, wählt vor dem Bild etwas einen Knopf (der Ablauf des
// Menüs oder jeder Knopf der Reihe nach) – nach dem Bild hat er den Fokus noch. Ohne Wahl hat danach der Hauptknopf den
// Fokus; nach zwei Menüs vor einem Bild einer des zweiten.
{
  const fd = await import('./lib/fakedom.mjs');
  const keep = { document: globalThis.document, window: globalThis.window, RO: globalThis.ResizeObserver, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, gcs: globalThis.getComputedStyle, ael: fd.Knoten.prototype.addEventListener, focus: fd.Knoten.prototype.focus, perf: Object.getOwnPropertyDescriptor(globalThis, 'performance') };
  const body = fd.installHud();
  globalThis.document.addEventListener = () => {};
  const bilder = [];
  globalThis.requestAnimationFrame = (f) => bilder.push(f);
  globalThis.cancelAnimationFrame = () => {};
  const bild = () => {
    for (const f of bilder.splice(0)) f(0);
  };
  fd.Knoten.prototype.addEventListener = () => {};
  fd.Knoten.prototype.focus = function () {
    globalThis.document.activeElement = this;
  };
  Object.defineProperty(globalThis, 'performance', { value: { now: () => 4e9 }, configurable: true, writable: true });
  try {
    const { Menus } = await import('../src/ui/menus.js');
    const { DEFAULT_SAVE } = await import('../src/save.js');
    const g = makeStream({ seed: 4 }).game;
    const save = structuredClone(DEFAULT_SAVE);
    const daten = (n) => ({ shop: { wallet: 5000, upgrades: {} }, settings: { ...save.settings, speechSupported: true }, title: save, pause: g, controls: null })[n] ?? null;
    const m = new Menus(body, { action: () => {}, buy: () => true, setting: () => {}, resetSave: () => {}, dataFor: daten, radioLabel: () => '📻 Radio', grafikWeg: () => null });
    const sh = await import('../src/ui/speicherhinweis.js');
    const kennung = (b) => (b ? ['action', 'key', 'value', 'id'].map((k) => b.dataset?.[k] ?? '').join('|') + ' „' + String(b.textContent || '').slice(0, 20) + '“' : 'nichts');
    const faelle = [['title'], ['shop'], ['controls'], ['settings'], ['about'], ['pause'], ['pause', 'quit'], ['pause', 'restart']];
    let n = 0;
    for (const speicher of [false, true])
    for (const [menu, was] of faelle) {
      const s = m.screens[menu];
      // der Ablauf des Menüs selbst: Rückfrage („Nein“), Erklärung hinter dem ⓘ („Schließen“)
      if (was || speicher) {
        m.hide();
        globalThis.document.activeElement = null;
        sh.speicherHinweis(speicher);
        m.show(menu, daten(menu));
        if (was) m.frage(was);
        if (speicher) m.speicherInfo(true);
        const vor = globalThis.document.activeElement;
        bild();
        n++;
        ok(vor && s.contains(vor) && globalThis.document.activeElement === vor, `${menu}${was ? ', Rückfrage ' + was : ''}${speicher ? ', Erklärung hinter dem ⓘ' : ''}: vor dem ersten Bild auf ${kennung(vor)}, danach auf ${kennung(globalThis.document.activeElement)}`);
      }
      // jeder Knopf, gewählt vor dem ersten Bild (Pfeil, Tab, Klick)
      for (let i = 0; ; i++) {
        m.hide();
        globalThis.document.activeElement = null;
        sh.speicherHinweis(speicher);
        m.show(menu, daten(menu));
        if (was) m.frage(was);
        const b = fd.all(s).filter((x) => x.classList?.contains('btn') && !x.disabled)[i];
        if (!b) break;
        b.focus();
        bild();
        n++;
        ok(globalThis.document.activeElement === b, `${menu}${was ? ', Rückfrage ' + was : ''}${speicher ? ', Speicher voll' : ''}: vor dem ersten Bild ${kennung(b)} gewählt, danach ${kennung(globalThis.document.activeElement)}`);
      }
      // ohne Wahl: der Hauptknopf (oder der erste)
      m.hide();
      globalThis.document.activeElement = null;
      sh.speicherHinweis(speicher);
      m.show(menu, daten(menu));
      bild();
      const haupt = fd.all(s).find((x) => x.classList?.contains('btn') && x.classList.contains('primary') && !x.disabled) || fd.all(s).find((x) => x.classList?.contains('btn') && !x.disabled);
      ok(globalThis.document.activeElement === haupt, `${menu}${speicher ? ', Speicher voll' : ''}: ohne Wahl nach dem ersten Bild auf ${kennung(globalThis.document.activeElement)} statt ${kennung(haupt)}`);
    }
    sh.speicherHinweis(false);
    ok(n > 100, `erstes Bild nach der Wahl: nur ${n} Fälle`);
    // zwei Menüs vor einem Bild (Pause, gleich darauf die Karte aus ihr): gewählt wird im zweiten
    m.hide();
    globalThis.document.activeElement = null;
    m.show('pause', g);
    m.push('settings', daten('settings'));
    const gewaehlt = [];
    const fokus = fd.Knoten.prototype.focus;
    fd.Knoten.prototype.focus = function () {
      gewaehlt.push(this);
      fokus.call(this);
    };
    bild();
    fd.Knoten.prototype.focus = fokus;
    const versteckt = gewaehlt.filter((x) => m.screens.pause.contains(x));
    ok(m.screens.settings.contains(globalThis.document.activeElement) && !versteckt.length, `Pause und gleich darauf Einstellungen vor einem Bild: Fokus auf ${kennung(globalThis.document.activeElement)}, ${versteckt.length}-mal einen Knopf der verborgenen Pause gewählt`);
    m.hide();
  } finally {
    fd.Knoten.prototype.addEventListener = keep.ael;
    if (keep.focus) fd.Knoten.prototype.focus = keep.focus;
    else delete fd.Knoten.prototype.focus;
    Object.defineProperty(globalThis, 'performance', keep.perf);
    Object.assign(globalThis, { document: keep.document, window: keep.window, ResizeObserver: keep.RO, requestAnimationFrame: keep.raf, cancelAnimationFrame: keep.caf, getComputedStyle: keep.gcs });
  }
}

// ---------- Speichern scheitert: in jedem Menü die Zeile mit ⓘ, in der Fahrt auf Touch kurz als Hinweis ----------
// (Code-Audit 11, Runde 2, Befund V2: Die Zeile „Spielstand wird nicht gespeichert“ stand fest unten rechts am Rand – auf
// Handy und Tablet über den Pedalen, OMIs Untertiteln und dem untersten Knopf der Pause. Der Eigentümer, 19.12.2026:
// „Menüs fest, Fahrt kurz als Toast“ und „Stelle in den Menüs auch ein kleines Infosymbol hinter der Meldung. Wenn man
// darauf klickt, soll dieser Fehler erklärt werden.“) Das echte Menü im Seiten-DOM: In jedem Menü steht die Zeile in der
// Karte (in der Knopfzeile am Kartenende, im Titel über den Knöpfen), das ⓘ ist ein Knopf der Reihe (Pfeile, Enter,
// Gamepad), öffnet die Erklärung und Esc, B oder „Schließen“ schließt sie – das Menü bleibt; ein Doppelklick aufs ⓘ öffnet
// nicht und schließt gleich wieder. Geht Speichern wieder, ist die Zeile im offenen Menü fort. Außerhalb der Menüs: am
// Desktop die Zeile am Rand, auf Touch nicht – dort höchstens ein Hinweis je Stream (speicherToast). Die Lage im Browser,
// in Hoch- und Querformaten mit Touch, prüft tools/browser-smoke.mjs, Schritt „Speicher voll“.
{
  const fd = await import('./lib/fakedom.mjs');
  const keep = { document: globalThis.document, window: globalThis.window, RO: globalThis.ResizeObserver, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame, gcs: globalThis.getComputedStyle, ael: fd.Knoten.prototype.addEventListener, focus: fd.Knoten.prototype.focus, perf: Object.getOwnPropertyDescriptor(globalThis, 'performance') };
  const body = fd.installHud();
  globalThis.document.addEventListener = () => {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  let klickHoerer = null;
  fd.Knoten.prototype.addEventListener = function (t, f) {
    if (t === 'click' && this.className === 'screens') klickHoerer = f;
  };
  fd.Knoten.prototype.focus = function () {
    globalThis.document.activeElement = this;
  };
  let jetzt = 3e9;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => jetzt }, configurable: true, writable: true });
  const sh = await import('../src/ui/speicherhinweis.js');
  try {
    const { Menus } = await import('../src/ui/menus.js');
    const { DEFAULT_SAVE } = await import('../src/save.js');
    const { SPIELSTAND_NICHT_GESPEICHERT, SPIELSTAND_NICHT_GESPEICHERT_KURZ, SPEICHER_ERKLAERUNG } = await import('../src/data.js');
    // (der Hinweis oben ist nicht länger als der längste, den die Prüfung der freien Sicht im Browser misst)
    const laengster = /der längste Hinweis des Spiels[^\n]*\n\s*clear\(\);\n\s*ui\.toast\('([^']+)'/.exec(src('tools/sicht-check.js'))[1];
    ok(typeof SPIELSTAND_NICHT_GESPEICHERT_KURZ === 'string' && [...SPIELSTAND_NICHT_GESPEICHERT_KURZ].length <= [...laengster].length, `Touch: Der Hinweis „${SPIELSTAND_NICHT_GESPEICHERT_KURZ}“ ist länger als der längste, den tools/sicht-check.js misst („${laengster}“)`);
    ok(typeof sh.speicherToast === 'function' && typeof sh.speicherAnzeige === 'function' && typeof sh.speicherZeile === 'function', 'speicherhinweis.js: kein speicherToast, speicherAnzeige oder speicherZeile – die Zeile steht überall fest unten rechts');
    const g = makeStream({ seed: 4 }).game;
    const save = structuredClone(DEFAULT_SAVE);
    const daten = (n) => ({ shop: { wallet: 5000, upgrades: {} }, settings: { ...save.settings, speechSupported: true }, title: save, pause: g, album: { save, pics: {}, tab: 'folgen' } })[n] ?? null;
    const tat = [];
    const m = new Menus(body, { action: (a) => tat.push(a), buy: () => true, setting: () => {}, resetSave: () => {}, dataFor: daten, radioLabel: () => '📻 Radio' });
    const scr = () => m.screens[m.current];
    const zeile = () => fd.all(scr()).find((n) => n.className === 'speicher-zeile') || null;
    const info = () => fd.all(scr()).find((n) => n.dataset?.action === 'speicherinfo' && /speicher-info/.test(n.className)) || null;
    const erklaerung = () => fd.all(m.root).filter((n) => n.className === 'speicher-erklaerung');
    const zu = () => fd.all(scr()).find((n) => /speicher-zu/.test(n.className)) || null;
    const fokus = () => globalThis.document.activeElement;
    const klick = (b, detail = 1, isTrusted = true) => b && klickHoerer({ target: { closest: () => b }, detail, isTrusted, timeStamp: (jetzt += 2000) });
    const taste = (code) => m.onKey({ code, repeat: false, target: fokus() || {}, preventDefault() {} });
    const ecke = () => fd.all(body).some((n) => n.className === 'speicher-hinweis');
    // (das Gamepad klickt mit element.click(): unecht, detail 0)
    fd.Knoten.prototype.click = function () {
      klick(this, 0, false);
    };
    sh.speicherHinweis(false);
    sh.speicherAnzeige?.({ touch: false });
    m.show('pause', g);
    ok(!zeile(), 'Speichern gelingt: trotzdem eine Zeile im Menü');
    sh.speicherHinweis(true);
    // (das offene Menü bekommt die Zeile gleich, ohne neu gezeichnet zu werden)
    ok(!!zeile() && !!info(), 'Speichern scheitert, während die Pause offen ist: keine Zeile mit ⓘ in der Pause');
    for (const name of ['title', 'pause', 'shop', 'settings', 'controls', 'about', 'album']) {
      m.hide();
      m.show(name, daten(name));
      const z = zeile();
      const card = fd.all(scr()).find((n) => /(^| )(card|title-card)( |$)/.test(n.className));
      const ende = card && card.lastElementChild;
      const knoepfeAb = card ? card.children.findIndex((n) => n.className === 'menu') : -1;
      const wo = !z ? 'keine' : name === 'title' ? (knoepfeAb > 0 && card.children[knoepfeAb - 1] === z ? 'über den Knöpfen' : 'falsch') : ende && /menu row/.test(ende.className) && ende.children[0] === z ? 'Knopfzeile' : 'falsch';
      ok(wo === (name === 'title' ? 'über den Knöpfen' : 'Knopfzeile'), `${name}: Zeile „Spielstand wird nicht gespeichert“ – ${wo} (im Titel über den Knöpfen, sonst oben in der Knopfzeile am Kartenende, die stehen bleibt)`);
      ok(!z || (z.textContent.includes(SPIELSTAND_NICHT_GESPEICHERT) && /(^| )btn( |$)/.test(info()?.className || '')), `${name}: Text oder ⓘ (ein Knopf der Reihe, Klasse btn) fehlt`);
      // mit den Pfeiltasten erreichbar (in der Reihe der Knöpfe, wie onKey sie liest)
      let erreicht = false;
      for (let i = 0; i < 80 && !erreicht; i++) {
        taste('ArrowDown');
        erreicht = fokus() === info();
      }
      ok(erreicht, `${name}: das ⓘ ist mit den Pfeiltasten nicht zu erreichen`);
      // Enter klickt den gewählten Knopf (der Browser: detail 0), die Erklärung öffnet sich im Menü, der Fokus auf „Schließen“
      tat.length = 0;
      if (erreicht) klick(fokus(), 0);
      ok(erklaerung().length === 1 && fokus() === zu() && m.current === name && !tat.length, `${name}: ⓘ öffnet die Erklärung nicht (${erklaerung().length}, Fokus ${fokus()?.className}, ${m.current}, ${tat.join()})`);
      const text = erklaerung()[0]?.textContent || '';
      ok(!!SPEICHER_ERKLAERUNG && SPEICHER_ERKLAERUNG.absaetze.every(([f, t]) => text.includes(f) && text.includes(t)), `${name}: Die Erklärung sagt nicht alles`);
      taste('Escape');
      ok(!erklaerung().length && m.current === name && fokus() === info() && !tat.length, `${name}: Esc schließt die Erklärung nicht oder schließt das Menü (${erklaerung().length}, ${m.current}, ${tat.join()})`);
    }
    // Gamepad: A öffnet, B schließt – die Pause bleibt
    m.hide();
    m.show('pause', g);
    info()?.focus();
    tat.length = 0;
    m.pad(0, true, false);
    ok(erklaerung().length === 1, 'Gamepad: A auf dem ⓘ öffnet die Erklärung nicht');
    m.pad(0, false, true);
    ok(!erklaerung().length && m.current === 'pause' && !tat.length, `Gamepad: B schließt die Erklärung nicht oder schließt die Pause (${tat.join()})`);
    // „Schließen“ mit der Maus; ein Doppelklick aufs ⓘ öffnet (der zweite Klick schließt nicht gleich wieder)
    klick(info(), 1);
    klick(zu(), 1);
    ok(!erklaerung().length && fokus() === info(), '„Schließen“ schließt die Erklärung nicht');
    klick(info(), 1);
    klick(info(), 2);
    ok(erklaerung().length === 1, 'Doppelklick aufs ⓘ: Die Erklärung ist gleich wieder zu');
    // ein Doppeltipp (Chromium: zweimal detail 1, 150 ms auseinander) ebenso; ein eigener Tipp danach schließt
    klick(zu(), 1);
    const tipp = (b, dt) => b && klickHoerer({ target: { closest: () => b }, detail: 1, isTrusted: true, timeStamp: (jetzt += dt) });
    tipp(info(), 2000);
    tipp(info(), 150);
    ok(erklaerung().length === 1, 'Doppeltipp aufs ⓘ: Die Erklärung ist gleich wieder zu');
    tipp(info(), 2000);
    ok(!erklaerung().length, 'ein eigener Tipp aufs ⓘ schließt die Erklärung nicht');
    tipp(info(), 2000);
    // ein anderes Menü beginnt ohne Erklärung
    m.action('settings', null);
    ok(!erklaerung().length && !!zeile(), `Einstellungen aus der Pause: Erklärung ${erklaerung().length}, Zeile ${!!zeile()}`);
    m.back();
    // Speichern gelingt wieder: Zeile und Erklärung sind im offenen Menü gleich fort
    klick(info(), 1);
    sh.speicherHinweis(false);
    ok(!zeile() && !erklaerung().length, 'Speichern gelingt wieder: Zeile oder Erklärung bleiben im offenen Menü');
    // außerhalb der Menüs: am Desktop die Zeile am Rand, auf Touch nicht – dort der Hinweis, höchstens einmal je Stream
    sh.speicherHinweis(true);
    ok(ecke(), 'Desktop: keine Zeile am Rand');
    sh.speicherAnzeige?.({ touch: true });
    ok(!ecke(), 'Touch: Die Zeile steht am Rand, über den Pedalen');
    const toasts = [];
    const t = (x) => toasts.push(x);
    sh.speicherToast?.(1, t);
    sh.speicherToast?.(1, t);
    sh.speicherHinweis(false);
    sh.speicherHinweis(true);
    sh.speicherToast?.(1, t);
    ok(toasts.length === 1 && toasts[0] === SPIELSTAND_NICHT_GESPEICHERT_KURZ, `Touch: ${toasts.length} Hinweise in einem Stream (einer: wenn Speichern beim Fahren zu scheitern beginnt)`);
    sh.speicherToast?.(2, t);
    ok(toasts.length === 2, 'Touch: Scheitert Speichern noch, kommt im neuen Stream kein Hinweis');
    sh.speicherHinweis(false);
    sh.speicherToast?.(3, t);
    ok(toasts.length === 2, 'Touch: ein Hinweis, obwohl Speichern gelingt');
    // main.js ruft ihn nur auf Touch, in der Fahrt, ohne Pause und Menü; style.css blendet die Zeile am Rand in den Menüs aus
    ok(/if \(IS_TOUCH && state === 'drive' && !paused && !menus\.open\) speicherToast\(tabs\.since,/.test(mainSource()), 'main.js: speicherToast nicht nur auf Touch in der Fahrt (oder nicht je Stream: tabs.since)');
    ok(/body:has\(\.screens\.active\) \.speicher-hinweis \{ display: none; \}/.test(src('docs/style.css')), 'style.css: Die Zeile am Rand steht auch in den Menüs (im Titel auf „Beta“)');
  } finally {
    sh.speicherHinweis?.(false);
    sh.speicherAnzeige?.({ touch: false, menu: null });
    delete fd.Knoten.prototype.click;
    fd.Knoten.prototype.addEventListener = keep.ael;
    if (keep.focus) fd.Knoten.prototype.focus = keep.focus;
    else delete fd.Knoten.prototype.focus;
    Object.defineProperty(globalThis, 'performance', keep.perf);
    Object.assign(globalThis, { document: keep.document, window: keep.window, ResizeObserver: keep.RO, requestAnimationFrame: keep.raf, cancelAnimationFrame: keep.caf, getComputedStyle: keep.gcs });
  }
}

console.log(fails ? `menues-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `menues-test: alles grün (${checks} Prüfungen: Steuerung aus ${rows.length} Zeilen, jede Belegung genannt; Feedback als Link zu GitHub; ${credits})`);
process.exit(fails ? 1 : 0);

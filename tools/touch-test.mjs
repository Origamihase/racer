// Prüfstand der Touch-Bedienung (npm test): die echten TouchControls (src/ui/touch.js) und die Knöpfe am Rand, wie
// main.js sie baut (TOUCH_BUTTONS über Input.bindTouch), auf einem kleinen DOM mit Ereignissen, die zu den Eltern
// aufsteigen. Reines Node, ohne Browser.
//
//   node tools/touch-test.mjs [--verbose]
import { readFileSync } from 'node:fs';
import { installHud, Knoten, all } from './lib/fakedom.mjs';
import { Input } from '../src/input.js';
import { Player } from '../src/game/player.js';
import { TouchControls, TOUCH_BUTTONS } from '../src/ui/touch.js';

const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8');
const VERBOSE = process.argv.includes('--verbose');
let checks = 0;
let fails = 0;
function check(name, ok, detail = '') {
  checks++;
  if (!ok) fails++;
  if (!ok || VERBOSE) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' – ' + detail : ''}`);
}
const section = (t) => console.log('\n' + t);

// --- DOM mit Ereignissen: addEventListener merkt sich die Hörer, fire() ruft sie am Ziel und an jedem Vorfahren ----
const P = Knoten.prototype;
P.addEventListener = function (type, fn) {
  (this.ls ||= {})[type] ||= [];
  this.ls[type].push(fn);
};
P.insertBefore = function (c, ref) {
  this.appendChild(c);
  if (ref) {
    this.kids.splice(this.kids.indexOf(c), 1);
    this.kids.splice(this.kids.indexOf(ref), 0, c);
  }
  return c;
};
P.setPointerCapture = P.releasePointerCapture = () => {};
function fire(target, type, props = {}) {
  const e = { type, target, timeStamp: 0, clientX: 0, clientY: 0, pointerId: 1, cancelable: true, defaultPrevented: false, ...props };
  e.preventDefault = () => (e.defaultPrevented = true);
  for (let n = target; n; n = n.parentNode) for (const fn of n.ls?.[type] || []) fn(e);
  return e;
}
const body = installHud({ width: 667, height: 375 });
document.addEventListener = () => {};

/** Eine Bedienung wie in main.js: .touch mit den Knöpfen am Rand, dann TouchControls. */
function build() {
  const input = new Input();
  const root = document.createElement('div');
  root.className = 'touch';
  for (const t of TOUCH_BUTTONS) {
    const b = document.createElement('button');
    b.className = t.cls;
    b.textContent = t.label;
    root.appendChild(b);
    input.bindTouch(b, t.action);
  }
  body.appendChild(root);
  const tc = new TouchControls(root, input);
  return { input, root, tc };
}

// --- 1. Kein click nach dem Loslassen (Audit 11, R6-H1) -----------------------------------------------------------
// Der click, den der Browser nach dem Loslassen an die Stelle des Fingers schickt, trifft, was jetzt dort liegt – nach
// dem Ende des Streams etwa „Hauptmenü“ oder „Nochmal“ im Abspann. preventDefault auf touchend verhindert ihn: Das muss
// für jedes Element der Touch-Bedienung gelten, in beiden Bedienungen (Wischen und Tasten).
section('1. touchend auf jedem Element der Touch-Bedienung ohne nachgeschickten click');
for (const mode of ['wischen', 'tasten']) {
  const { root, tc } = build();
  tc.configure({ touchMode: mode, cruise: false });
  const els = all(root).filter((n) => n.tag !== '#text');
  let n = 0;
  for (const el of els) {
    const e = fire(el, 'touchend');
    n++;
    check(`${mode}: touchend auf ${el.tag}.${el.className.split(' ').join('.')} verhindert den click`, e.defaultPrevented);
    check(mode + ': kein preventDefault nach einem nicht abbrechbaren Zug', !fire(el, 'touchend', { cancelable: false }).defaultPrevented);
  }
  check(`${mode}: Pedale, Lenkknöpfe, Lenkfläche und Knöpfe am Rand geprüft`, n >= TOUCH_BUTTONS.length + 6, `${n} Elemente`);
}

// --- 2. Ein Knopf ist erst los, wenn der letzte Finger sich hebt (Audit 11, R6-H3) ----------------------------------
// Zwei Finger auf demselben Pedal oder Lenkknopf: Hebt sich der erste, drückt der zweite weiter. Jede Art des Hebens
// (pointerup, pointercancel, lostpointercapture – die kommt nach pointerup noch einmal für denselben Finger), und
// nach dem Zurücksetzen (Pause, Drehen) hält kein Finger von vorher den Knopf.
section('2. Zwei Finger auf einem Knopf');
{
  const { input, tc } = build();
  tc.configure({ touchMode: 'tasten', cruise: false });
  const held = (k) => (k === 'left' ? input.sk.dir === -1 : k === 'right' ? input.sk.dir === 1 : input.touch[k]);
  const btn = { left: tc.left, right: tc.right, gas: tc.gas, brake: tc.brake };
  for (const [k, b] of Object.entries(btn)) {
    for (const lift of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      fire(b, 'pointerdown', { pointerId: 11 });
      fire(b, 'pointerdown', { pointerId: 12 });
      fire(b, lift, { pointerId: 11 });
      if (lift === 'pointerup') fire(b, 'lostpointercapture', { pointerId: 11 });
      check(`${k}: erster von zwei Fingern hebt sich (${lift}) – noch gedrückt`, held(k) && b.classList.contains('down'));
      fire(b, lift, { pointerId: 12 });
      check(`${k}: auch der zweite hebt sich (${lift}) – los`, !held(k) && !b.classList.contains('down'));
    }
    // Zurücksetzen mit einem Finger auf dem Knopf, danach drückt ein neuer: Das Heben des alten lässt ihn nicht los,
    // das des neuen schon
    fire(b, 'pointerdown', { pointerId: 21 });
    tc.reset();
    check(`${k}: Zurücksetzen lässt los`, !held(k));
    fire(b, 'pointerdown', { pointerId: 22 });
    fire(b, 'pointerup', { pointerId: 21 });
    check(`${k}: Finger von vor dem Zurücksetzen hebt sich – der neue drückt weiter`, held(k));
    fire(b, 'pointerup', { pointerId: 22 });
    check(`${k}: neuer Finger hebt sich – los`, !held(k));
  }
}

section('3. Ein kurzer Fingertipp erreicht den Wagen, ein abgebrochener Lenkdruck wechselt keine Spur');
Object.defineProperty(performance, 'now', { value: () => 1100 });
for (const mode of ['wischen', 'tasten']) {
  const { input, tc } = build();
  tc.configure({ touchMode: mode });
  input.lastPoll = 1000;
  const p = new Player();
  p.speed = p.cruiseSet = 25;
  fire(tc.brake, 'pointerdown', { timeStamp: 1010 });
  fire(tc.brake, 'pointerup', { timeStamp: 1030 });
  input.poll(1050);
  p.update(0.05, input);
  check(mode + ': Bremstipp zwischen zwei Bildern löst den Tempomaten und lässt wieder los', p.speed < 25 && p.cruiseSet === null && !p.pedalBrake);
  input.touch.lane = 1;
  tc.reset();
  input.poll(1100);
  check(mode + ': kein nachgeholter Wisch nach dem Zurücksetzen', !input.lane);
}
for (const art of ['pointerup', 'pointercancel', 'lostpointercapture', 'reset', 'blur']) {
  for (const schonGelenkt of [false, true]) {
    const { input, tc } = build();
    tc.configure({ touchMode: 'tasten' });
    const p = new Player();
    p.configure({ tip: true });
    p.x = p.lanes[1];
    p.speed = 25;
    input.lastPoll = 1000;
    fire(tc.left, 'pointerdown', { timeStamp: 1010 });
    if (schonGelenkt) {
      input.poll(1020);
      p.update(0.02, input);
      input.endFrame();
    }
    if (art === 'reset') tc.reset();
    else if (art === 'blur') input.releaseAll();
    else fire(tc.left, art, { timeStamp: 1030 });
    input.poll(1100);
    p.update(0.04, input);
    check(art + (schonGelenkt ? ' nach einem Schritt' : ' vor dem nächsten Schritt') + ': Spurwechsel nur bei echtem Tipp',
      p.laneChanging === (art === 'pointerup') && !p.ctrl.held);
  }
}

// --- 4. Szenen, in denen der Wagen steht (R64-A15) ----------------------------------------------------------------
// In einer Szene bleiben nur die Knöpfe, die dort etwas tun; am Kaugummiautomaten ist das ganze Bild die Taste (.tc-tipp).
// main.js nennt sie in jedem Bild: Losgelassen wird nur, wenn sie beginnt oder endet, sonst käme dort kein Finger durch.
section('4. Szenen: Beginn und Ende lassen los, dazwischen bleibt gedrückt, was gedrückt ist');
for (const [name, bleibt, dazu = []] of [['folge', ['pause', 'horn']], ['szene-automat', ['pause'], ['.tc-tipp']], ['szene-halt', ['pause']]]) {
  const { input, tc } = build();
  tc.configure({ touchMode: 'tasten' });
  const an = () => ['folge', 'szene-automat', 'szene-halt'].filter((k) => document.body.classList.contains(k)).join();
  tc.szene('');
  fire(tc.gas, 'pointerdown', { pointerId: 31 });
  tc.szene('');
  check(`${name}: Ohne Szene bleibt „Strom“ gedrückt`, input.touch.gas && an() === '');
  tc.szene(name);
  check(`${name}: Mit der Szene ist „Strom“ los`, !input.touch.gas && an() === name, `${input.touch.gas}, ${an()}`);
  fire(tc.gas, 'pointerdown', { pointerId: 32 });
  tc.szene(name);
  check(`${name}: Im nächsten Bild derselben Szene bleibt gedrückt, was ein Finger hält`, input.touch.gas);
  tc.szene('szene-halt');
  tc.szene('');
  check(`${name}: Nach der Szene ist alles los, und am body steht nichts mehr`, !input.touch.gas && an() === '', an());
  // style.css blendet genau die Knöpfe aus, die in der Szene nichts tun
  const regel = css.match(new RegExp(`body\\.${name} \\.touch > :not\\(([^)]*)\\)`))?.[1].split(/,\s*/).sort().join();
  const soll = [...bleibt.map((a) => '.' + TOUCH_BUTTONS.find((b) => b.action === a).cls.split(' ').at(-1)), ...dazu].sort().join();
  check(`${name}: style.css lässt ${soll} stehen`, regel === soll, regel);
}

// Am Kaugummiautomaten kommt es auf den Moment an: Jeder Finger, der das Bild irgendwo berührt, drückt gleich beim Aufsetzen,
// auch der zweite Daumen, während der erste noch liegt. Unter der Pause liegt die Fläche, und sonst gibt es sie nicht.
section('5. Beim Kurbeln ist das ganze Bild die Taste');
{
  const { input, root, tc } = build();
  tc.szene('szene-automat');
  for (const pointerId of [51, 52]) {
    const e = fire(tc.tipp, 'pointerdown', { pointerId });
    check(`Finger ${pointerId - 50} drückt beim Aufsetzen`, input.take('kaugummi') && !input.take('kaugummi') && e.defaultPrevented);
  }
  fire(tc.tipp, 'pointerup', { pointerId: 51 });
  check('das Loslassen drückt nicht noch einmal', !input.take('kaugummi'));
  const pause = root.kids.find((n) => n.className.includes('t-pause'));
  fire(pause, 'pointerdown', { pointerId: 53 });
  check('ein Tipp auf die Pause zieht nicht', input.take('pause') && !input.take('kaugummi'));
  check('die Fläche liegt unter allen anderen Knöpfen', root.kids[0] === tc.tipp);
  const regel = (kopf) => css.match(new RegExp(`(?:^|\\n)${kopf.replace(/\./g, '\\.')} \\{([^}]*)\\}`))?.[1] || '';
  check('sie füllt das Bild und ist sonst weg', /display: none; position: fixed; inset: 0; pointer-events: auto/.test(regel('.touch .tc-tipp')) && css.includes('body.szene-automat .touch .tc-tipp:not([hidden]) { display: block; }'));
}

console.log(`\n${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

// Vom Tastendruck über Input.poll bis zum Wagen. Uhr und Ereigniszeiten in ms, wie in main.js.
// Dasselbe Skript wird einmal am Stück und einmal in Schritten bis zu jeder Änderung gefahren.
import { Input, PAD_DRIVE } from '../src/input.js';
import { Player, PEDAL } from '../src/game/player.js';

let checks = 0;
let fails = 0;
function check(ok, text) {
  checks++;
  if (!ok) {
    fails++;
    console.error('FEHLER: ' + text);
  }
}

const start = 1000;
Object.defineProperty(performance, 'now', { value: () => start + 500 });
const key = (input, ms, code, down) => input.onKey({ code, timeStamp: start + ms, preventDefault() {} }, down);
function wagen() {
  const p = new Player();
  p.configure({ cruise: true });
  p.reset({});
  p.speed = p.cruiseSet = 25;
  return p;
}

function fahrt(events, steps) {
  const input = new Input();
  input.lastPoll = start;
  const p = wagen();
  for (const [ms, code, down] of events) key(input, ms, code, down);
  let prev = 0;
  const states = [];
  for (const ms of steps) {
    input.poll(start + ms);
    p.update((ms - prev) / 1000, input);
    states.push({ v: p.speed, cruise: p.cruiseSet, gas: p.gasHold, brake: p.brakeHold });
    input.endFrame();
    prev = ms;
  }
  return states;
}

for (const code of ['ArrowDown', 'KeyS', 'ArrowUp', 'KeyW']) {
  const bremse = code === 'ArrowDown' || code === 'KeyS';
  const events = [[10, code, true], [35, code, false]];
  const [ganz] = fahrt(events, [50]);
  const p = wagen();
  p.update(0.010, {});
  p.update(0.025, bremse ? { brake: 1, brakeKey: true } : { throttle: 1, gasKey: true });
  p.update(0.015, {});
  check(Math.abs(ganz.v - p.speed) < 1e-8, code + ': Tipp zwischen zwei Bildern wirkt nicht für die gedrückte Zeit');
  const gleich = bremse ? ganz.cruise === null : Math.abs(ganz.cruise - p.cruiseSet) < 1e-8;
  check(gleich && !ganz.gas && !ganz.brake, code + ': Tempomat oder Haltedauer nach dem Tipp falsch');
  const [vor, drin, nach] = fahrt(events, [5, 25, 50]);
  check(vor.v === 25 && vor.cruise === 25, code + ': Pedal wirkt schon vor dem Druck');
  check(Math.abs((bremse ? drin.brake : drin.gas) - 0.015) < 1e-9, code + ': Druck fehlt im mittleren Teilschritt');
  check(!nach.gas && !nach.brake && (bremse ? nach.cruise === null : nach.cruise > 25), code + ': Loslassen verpasst');
}
// Auch wenn die Browseruhr beide Kanten auf denselben Zeitpunkt rundet, schaltet Bremsen den Tempomaten aus.
check(fahrt([[20, 'KeyS', true], [20, 'KeyS', false]], [50])[0].cruise === null, 'Bremstipp mit gleichem Zeitstempel verloren');
// Überlappende Belegung und Lenken dürfen die Haltezeit nicht neu starten. Wer beide Pedale tritt, bremst.
{
  const [a, b, c] = fahrt([[5, 'KeyW', true], [10, 'KeyA', true], [15, 'ArrowUp', true], [20, 'KeyW', false],
    [35, 'KeyS', true], [55, 'KeyS', false], [65, 'ArrowUp', false]], [30, 50, 75]);
  check(Math.abs(a.gas - 0.025) < 1e-9 && Math.abs(b.gas - 0.045) < 1e-9, 'Haltedauer bei zwei Tasten für Strom');
  check(b.cruise === null && b.v < a.v && c.cruise !== null && !c.gas && !c.brake, 'Reihenfolge Strom, Bremse, Strom, los');
}

// Die kräftigere Eingabe je Pedal gewinnt auch während der Rampe der Taste, in beiden Richtungen.
for (const [pedal, code, feld] of [['brake', 'KeyS', 'pedalBrake'], ['gas', 'KeyW', 'throttle']]) {
  const buttons = [];
  const trigger = { value: 0.86 }; // 0,05 Totzone und 0,9 Weg in Input.poll ergeben 90 % Pedal
  buttons[PAD_DRIVE[pedal][0]] = trigger;
  const pad = { index: 0, connected: true, axes: [], buttons };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const input = new Input();
  input.lastPoll = start;
  const p = wagen();
  const vergleich = wagen();
  const dt = 0.02;
  key(input, 0, code, true);
  input.poll(start + 20);
  p.update(dt, input);
  vergleich.update(dt, pedal === 'gas' ? { throttle: 0.9 } : { brake: 0.9 });
  check(Math.abs(p[feld] - vergleich[feld]) < 1e-9, pedal + ': Taste schwächt den Trigger');
  trigger.value = 1;
  for (let i = 0; i < Math.ceil(Math.max(PEDAL.gasT, PEDAL.brakeT) / dt); i++) {
    input.poll(input.lastPoll + dt * 1000);
    p.update(dt, input);
  }
  trigger.value = 0;
  input.poll(input.lastPoll + dt * 1000);
  p.update(dt, input);
  check((pedal === 'gas' ? p.pedalGas : p.pedalBrake) === 1, pedal + ': gehaltener Tastendruck beginnt nach dem Loslassen des Triggers von vorn');
  delete navigator.getGamepads;
}

// Eine Pause verwirft noch nicht gefahrene Eingaben. Spätere Tipps zählen wieder.
{
  const input = new Input();
  const p = wagen();
  input.lastPoll = start;
  key(input, 5, 'KeyS', true);
  key(input, 10, 'KeyS', false);
  input.releaseAll();
  input.poll(start + 20);
  p.update(0.02, input);
  check(p.cruiseSet === 25 && p.speed === 25, 'Bremstipp aus dem Menü nachgeholt');
  key(input, 22, 'KeyS', true);
  key(input, 32, 'KeyS', false);
  input.poll(start + 40);
  p.update(0.02, input);
  check(p.cruiseSet === null && p.speed < 25, 'erster Bremstipp nach der Pause fehlt');
}
console.log(checks + ' Prüfungen, ' + fails + ' Fehler');
process.exitCode = fails ? 1 : 0;

// Tipps der ersten Minuten in der Fahrt (aus main.js gelöst): Die Regel steht in src/ui/first-tips.js (ohne DOM);
// hier sieht das Spiel nach, was gerade vor dem Wagen liegt, und zeigt den Tipp am Rand, auf der Karte von „So steuerst
// du“. Einmal je Spieler. Spiel, Welt, Verkehr, Eingabe und Oberfläche kommen über den Kontext m (scenes/context.js).
import { FirstTips, loadTips, storeTips } from '../ui/first-tips.js';
import { driveHintBusy, showTip } from '../ui/drive-hint.js';
import { squareOf } from '../world/xxl/plan.js';
import { chargeOf } from '../world/xxl/charge.js';
import { m } from '../scenes/context.js';

export const firstTips = new FirstTips(loadTips());
let tipT = 0; // Sekunden freier Fahrt in diesem Stream
const tipsOff = () => {
  firstTips.stop();
  storeTips(firstTips);
};

/** Die Tipps zählen ab dem Ende der Startszene (toDrive); keiner steht noch vom letzten Stream. */
export function restartTips() {
  firstTips.restart();
  tipT = 0;
}

/** Fährt vor dem Wagen auf seiner Spur jemand langsamer (20 bis 120 m voraus)? Dann hilft das Megafon. */
function slowCarAhead(p) {
  return m.traffic.cars.some((c) => {
    const ds = c.s - p.s;
    return ds > 20 && ds < 120 && Math.abs(c.x - p.x) < 1.8 && c.speed < p.speed - 3;
  });
}

/**
 * Was die Tipps der ersten Minuten vor sich sehen (first-tips.js): fountain – der Brunnen eines Orts auf dem Weg (nicht
 * der des Ziels, dort beginnt die Folge von selbst) liegt höchstens TIP_SEE.brunnen Meter voraus; post – die Ladesäule
 * eines Orts höchstens TIP_SEE.post Meter (ihr Schild steht 100 m davor).
 */
const TIP_SEE = { brunnen: 250, post: 160 };
const tipSeen = { fountain: false, post: false };
function tipSights() {
  const T = m.xxl.trip;
  tipSeen.fountain = tipSeen.post = false;
  for (const c of T.cur.sections) {
    if (c.s0 > T.s + TIP_SEE.brunnen) break;
    if (c.s1 < T.s || c.kind !== 'stadt' || c.start) continue;
    const q = c.place !== T.target ? squareOf(c) : null;
    if (q && q.s > T.s && q.s - T.s <= TIP_SEE.brunnen) tipSeen.fountain = true;
    const at = c.postS !== undefined && !c.charged ? c.s0 + chargeOf(c).u - T.s : -1;
    if (at > 0 && at <= TIP_SEE.post) tipSeen.post = true;
  }
  return tipSeen;
}

/** Jedes Bild der Fahrt: Tipps der ersten Minuten (camera: V in diesem Bild; ctl: die übrigen Eingaben). */
export function tipsTick(dt, ctl, camera) {
  if (firstTips.done && !firstTips.cur) return;
  const game = m.game;
  const input = m.input;
  const p = game.player;
  // frei: kein Halt am Brunnen oder an der Säule, keine Folge, und „So steuerst du“ hat den Platz geräumt
  const free = !game.charging && !game.tv && !game.automat && !game.markt.nebenLuecke && !game.wayHint && !game.kaugummi.hint && !game.akku.hint && !game.navi.stopping && !driveHintBusy();
  if (free) tipT += dt;
  if (camera) firstTips.did('camera');
  if (ctl.megafon) firstTips.did('megafon');
  if (ctl.aktion || ctl.ladestopp || ctl.brunnen || ctl.kaugummi) firstTips.did('aktion');
  const photo = m.ui.photoT > 0 && m.ui.hintPlatzOben();
  if (!photo && !firstTips.covered && firstTips.cur && input.take('confirm')) tipsOff();
  const ins = m.turnIns;
  const see = firstTips.seen.has('brunnen') && firstTips.seen.has('laden') ? tipSeen : tipSights();
  const ev = firstTips.update(dt, {
    free,
    photo,
    t: tipT,
    // die Ansage nennt ab dem 1000-m-Schild eine Ausfahrt, die noch nicht zu nah ist
    exit: !!ins && ins.turn === 'exit' && !ins.calm && ins.dist > 250,
    carAhead: !firstTips.seen.has('megafon') && slowCarAhead(p),
    stop: game.akku.stopOffer(),
    // Der erste Brunnen auf dem Weg kommt in Sicht (oder der Wagen steht schon daneben)
    fountain: see.fountain || game.wayHint,
    // Die erste Ladesäule kommt in Sicht, der Wagen steht neben einer (oder OMI warnt: stop)
    post: see.post || game.akku.hint,
  });
  if (!ev) return;
  showTip(m.ui, ev.show || null, input.lastDevice, tipsOff);
  if (ev.show) storeTips(firstTips);
}

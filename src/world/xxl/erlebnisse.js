// Die Erlebnisse an der Parklücke (data-erlebnisse.js), soweit sie zum Ort gehören: Innenräume, Schrift und die Leute, die beim
// Besuch mitspielen. Je Erlebnis eine Funktion, die in Raten baut (raten.js): (kit, plan des Orts, Eintrag in towns.js, Grad dort) =>
// { group – im Rahmen des Orts, update(t, u des Wagens), dispose() – gibt eigene Materialien frei, und was seine Szene sonst
// braucht (scenes/erlebnis.js reicht es ihr weiter) }. towns.js ruft sie in den Orten, die es haben
// (data-erlebnisse.js ERLEBNIS_ORTE), das ganze Jahr. gaeste: die Fans, die beim nächsten Besuch dort sind (game/erlebnis.js), sonst null.
import { edDebevicsRaten } from './eddebevics.js';
import { kinderautoRaten } from './kinderauto.js';
import { wassermassageRaten } from './wassermassage.js';
import { kasseRaten } from './kasse.js';
import { baellebadRaten } from './baellebad.js';
import { katzencafeRaten } from './katzencafe.js';
import { bullenringRaten } from './bullenring.js';
import { ballonRaten } from './ballon.js';
import { keksstandRaten } from './kekse.js';

export const ERLEBNIS_BAU = {
  edDebevics: (kit, plan) => edDebevicsRaten(kit, plan.markt.huetten[0]),
  kinderauto: kinderautoRaten,
  wassermassage: (kit, plan, it, grad) => wassermassageRaten(kit, plan.markt.huetten[0], grad),
  kasse2: (kit, plan, it, grad) => kasseRaten(kit, plan.markt.huetten[0], grad),
  baellebad: (kit, plan) => baellebadRaten(kit, plan.markt.huetten[0]),
  katzencafe: (kit, plan) => katzencafeRaten(kit, plan.markt.huetten[0]),
  bulle: (kit, plan) => bullenringRaten(kit, plan.markt.huetten[0]),
  ballon: (kit, plan, it, grad, kalender) => ballonRaten(kit, plan, kalender, grad),
  glueckskekse: (kit, plan, it, grad, kalender, gaeste) => keksstandRaten(kit, plan.markt.huetten[0], gaeste),
};

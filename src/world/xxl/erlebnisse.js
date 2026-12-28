// Die Erlebnisse an der Parklücke (data-erlebnisse.js), soweit sie zum Ort gehören: Innenräume, Schrift und die Leute, die beim
// Besuch mitspielen. Je Erlebnis eine Funktion, die in Raten baut (raten.js): (kit, plan des Orts, Eintrag in towns.js, Grad dort) =>
// { group – im Rahmen des Orts, update(t, u des Wagens), dispose() – gibt eigene Materialien frei, und was seine Szene sonst
// braucht (scenes/erlebnis.js reicht es ihr weiter) }. towns.js ruft sie in den Orten, die es haben
// (data-erlebnisse.js ERLEBNIS_ORTE), das ganze Jahr.
import { edDebevicsRaten } from './eddebevics.js';
import { kinderautoRaten } from './kinderauto.js';
import { wassermassageRaten } from './wassermassage.js';

export const ERLEBNIS_BAU = {
  edDebevics: (kit, plan) => edDebevicsRaten(kit, plan.markt.huetten[0]),
  kinderauto: kinderautoRaten,
  wassermassage: (kit, plan, it, grad) => wassermassageRaten(kit, plan.markt.huetten[0], grad),
};

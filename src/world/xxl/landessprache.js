// Sprache der Schilder an einer Stelle der Fahrt (aufschriften/sprachen.js, #589): die des Orts, in dem oder vor dem sie stehen,
// sonst die des Lands, in dem der nächste Knoten der Straße liegt. Gezeichnet wird in ihr, der Plan, das Navi und die
// Durchsagen bleiben deutsch.
import { nodes, places } from '../../map/graph.js';
import { spracheVon } from '../../aufschriften/sprachen.js';

/** Ort oder Knoten, nach dessen Land sich die Schilder von a richten: ein Abschnitt der Fahrt oder ein Eintrag aus signplan.js. */
export const landOf = (a) => places[a.place] ?? nodes[a.node] ?? null;
/** Ihre Sprache ('de', 'fr' …). */
export const spracheBei = (a) => spracheVon(landOf(a));

// Sprache der Schilder an einer Stelle der Fahrt (aufschriften/sprachen.js, #589): die des Orts, in dem oder vor dem sie stehen,
// sonst die des Lands, durch das die Straße dort führt: das des nächsten Knotens, auf einem Abschnitt mit Landesgrenze (game/trip.js
// border) bis dorthin noch das des vorigen. Gezeichnet wird in ihr, der Plan, das Navi und die
// Durchsagen bleiben deutsch.
import { deFrom, nodes, places } from '../../map/graph.js';
import { spracheVon } from '../../aufschriften/sprachen.js';

/** Der Knoten, in dessen Land die Stelle s des Abschnitts sec liegt (wie Trip.countryAt; Südtirol erkennt man nur am Knoten). */
export const landKnoten = (sec, s) => (s < sec.borderS ? deFrom(sec.de) : sec.node);
/**
 * Ort oder Knoten, nach dessen Land sich die Schilder von a richten: ein Abschnitt der Fahrt bei s oder ein Eintrag aus
 * signplan.js (land: der Knoten, in dessen Land er steht; node ist die Ausfahrt, zu der er führt).
 */
export const landOf = (a, s) => places[a.place] ?? nodes[a.land ?? landKnoten(a, s)] ?? null;
/** Ihre Sprache ('de', 'fr' …). */
export const spracheBei = (a, s) => spracheVon(landOf(a, s));

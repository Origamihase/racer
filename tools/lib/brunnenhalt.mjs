// Vom Start bis kurz vor den Platz abkürzen. Den Zielpunkt überquert der Wagen erst im Prüfstand:
// Trip meldet die Ankunft, Arrival öffnet das Haltefenster, das Spiel hält die Gebote an.
import { findPlace } from '../../src/map/graph.js';
import { autoTarget, limitsFor } from '../../src/world/xxl/plan.js';
import { makeStream } from '../stream-sim.mjs';

export function vorDemBrunnen(trip) {
  const ziel = findPlace('Hanau');
  trip.setTarget(ziel);
  for (let i = 0; i < 20000; i++) {
    const sec = trip.section;
    if (sec.kind === 'stadt' && sec.place === ziel && !sec.start && sec.spotS - trip.s < 20 && trip.s < sec.spotS) return sec;
    trip.update(trip.s + 5, autoTarget(trip));
  }
  throw Error('Den Brunnenplatz in Hanau nicht erreicht');
}

/** Am Zielpunkt in Fahrt. Mit schritt(Strom, Bremse) selbst anhalten, zurücksetzen oder vorbeifahren. */
export function amBrunnen() {
  const sim = makeStream({ seed: 1 });
  const { game: g, trip, p, arrival, DT } = sim;
  const sec = vorDemBrunnen(trip);
  g.navi.target = g.navi.targets[sec.place];
  g.auction.phase = 'fest'; // der Zuschlag fiel schon vor dem Ort
  p.s = p.sFar = trip.s;
  p.x = trip.x;
  p.speed = 6;
  p.lawful = false;
  const lim = {};
  function schritt(throttle, brake, taste) {
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    g.offAutobahn = trip.section.kind !== 'ab';
    g.update(DT, { steer: 0, throttle, brake, reverse: true, ...taste }, null);
    const evs = trip.update(p.s, p.x, p.speed);
    for (const e of evs) g.onTrip(e);
    const rest = arrival.update(trip, evs, p.speed, g.t);
    if (rest) g.onTrip(rest);
  }
  for (let i = 0; i < 150 && !g.halt; i++) schritt(0.25, 0);
  if (g.halt?.sec !== sec || trip.section !== sec || g.navi.stopping?.place !== sec.place || arrival.pending?.sec !== sec) throw Error('Ankunft in Hanau fehlt');
  return { ...sim, schritt, sec };
}

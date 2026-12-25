// An den Enden eines Straßenstücks zählen die echten Orte. Dazwischen reichen zwei Proben aus dem Geländeraster.
// Auch auf den stark verkürzten Straßen über Gebirgspässe sinkt die Anzeige so allmählich.
import { project } from '../map/graph.js';
import { heightAt, landscapeVersion } from '../map/landscape.js';
import { clamp, lerp } from '../util.js';
import { luft } from './jahreszeit.js';

export function gradAmOrt(k, p) {
  const { x, y } = project(p.lat, p.lon);
  return luft(k, p.lat, p.lon, heightAt(x, y));
}

const letzte = new WeakMap();

/** Temperatur vor dem Schauer. In der Stadt immer genau die des Brunnens und der Menschen am Platz. */
export function gradUnterwegs(k, trip) {
  const sec = trip.section;
  if (!sec?.len) return gradAmOrt(k, trip.position());
  const n = Math.max(1, Math.round(sec.len / 100));
  const f = clamp((trip.s - sec.s0) / sec.len, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  let probe = letzte.get(trip);
  if (probe?.sec !== sec || probe.i !== i || probe.tag !== k || probe.raster !== landscapeVersion()) {
    const an = (j) => gradAmOrt(k, trip.position(sec.s0 + sec.len * j / n));
    probe = { sec, i, tag: k, raster: landscapeVersion(), a: an(i), b: an(i + 1) };
    letzte.set(trip, probe);
  }
  return lerp(probe.a, probe.b, f - i);
}

// An den Enden eines Straßenstücks zählen die echten Orte. Dazwischen reichen zwei Proben aus dem Geländeraster.
// Auch auf den stark verkürzten Straßen über Gebirgspässe sinkt die Anzeige so allmählich.
import { project } from '../map/graph.js';
import { heightAt, landscapeVersion } from '../map/landscape.js';
import { clamp, lerp } from '../util.js';
import { luft, schneedecke } from './jahreszeit.js';

export function gradAmOrt(k, p) {
  const { x, y } = project(p.lat, p.lon);
  return luft(k, p.lat, p.lon, heightAt(x, y));
}

const proben = new WeakMap();

// Die Abstände sind entlang des Abschnitts fest. So liegen im Rückspiegel,
// vor dem Wagen und auf der Anzeige dieselben Temperaturen zugrunde.
function temperatur(k, trip, sec, s, raster) {
  const n = Math.max(1, Math.round(sec.len / 100));
  const f = clamp((s - sec.s0) / sec.len, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  let p = proben.get(sec);
  if (!p || p.tag !== k || p.raster !== raster) {
    p = { tag: k, raster, werte: [] };
    proben.set(sec, p);
  }
  const a = p.werte[i] ??= gradAmOrt(k, trip.position(sec.s0 + sec.len * i / n, sec));
  const b = p.werte[i + 1] ??= gradAmOrt(k, trip.position(sec.s0 + sec.len * (i + 1) / n, sec));
  return lerp(a, b, f - i);
}

/** Temperatur vor dem Schauer. In der Stadt immer genau die des Brunnens und der Menschen am Platz. */
export function gradUnterwegs(k, trip) {
  const sec = trip.section;
  if (!sec?.len) return gradAmOrt(k, trip.position());
  return temperatur(k, trip, sec, trip.s, landscapeVersion());
}

/** Schneedecke je Stützstelle der Straße. Im ersten Feld steht bereits die Lage der Tabelle.
 * Auf einer langen Strecke dieselben zwei Temperaturproben bis zum nächsten Hektometer verwenden. */
export function schneeEntlang(k, trip, s, tabelle) {
  const weg = k && trip?.cur;
  const start = s + tabelle.d0, raster = landscapeVersion();
  let sec;
  for (let j = 1; j < tabelle.n; j++) {
    const ort = start + j * tabelle.ds;
    if (weg && (!sec || ort >= sec.s0 + sec.len)) sec = weg.at(ort);
    tabelle.schnee(j, sec?.len ? schneedecke(temperatur(k, trip, sec, ort, raster)) : 0);
  }
}

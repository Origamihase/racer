// Erst nach installDom() importieren, wie die XXL-Welt in diesen Prüfständen.
import { places, townLen } from '../../src/map/graph.js';

// Derselbe Abschnitt wie im Spiel. Die Stadt behält die schon besuchten Orte bis zum nächsten Stream.
export function anfahrt(stadt, name, s0, start = false) {
  const p = places.find((z) => z.key === name);
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, start, s0, s1: s0 + len, spotS: start ? 0 : s0 + Math.round(len * 0.6) };
  stadt.need(sec, {});
  const it = [...stadt.items.values()].find((t) => t.sec === sec);
  if (!it.plan) stadt.lay(it, true);
  return it;
}

// Erst nach installDom() importieren, wie die XXL-Welt in diesen Prüfständen.
import { places, townLen } from '../../src/map/graph.js';

// Derselbe Abschnitt wie im Spiel. Die Stadt behält die schon besuchten Orte bis zum nächsten Stream.
function aufbauen(stadt, name, s0, start) {
  const p = places.find((z) => z.key === name);
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, start, s0, s1: s0 + len, spotS: start ? 0 : s0 + Math.round(len * 0.6) };
  stadt.need(sec, {});
  const it = [...stadt.items.values()].find((t) => t.sec === sec);
  if (!it.plan) stadt.lay(it, true);
  return it;
}

// Die Welt baut auch den Ort neben der Autobahn, bevor der Fahrer die Ausfahrt wählt.
// Ohne Rahmen bleibt die Grafik aus, die Ortsdurchfahrt läuft wie in der Fahrt über Towns.update.
export function vorbeifahren(stadt, name, s0) {
  aufbauen(stadt, name, s0, false);
  const autobahn = {};
  stadt.update(s0 + 1, new Map(), 0, 0, autobahn);
  stadt.begin();
  stadt.sweep();
}

export function anfahrt(stadt, name, s0, start = false) {
  const it = aufbauen(stadt, name, s0, start);
  stadt.update(s0 + 1, new Map(), 0, 0, it.path);
  return it;
}

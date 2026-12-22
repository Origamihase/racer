// Der Abspann, wie ihn das Spiel zeigt (Menus.render_over), ohne Browser: aus dem Ergebnis eines simulierten Streams
// (game.over, wie main.js finishRun es ergänzt). Für Prüfungen am Verhalten statt am Quelltext (Audit 3, Befund 10).
import { installDom, node, all } from './fakedom.mjs';

installDom();
const { Menus } = await import('../../src/ui/menus.js');

/** Rendert den Abspann für over (game.over) mit den Ergänzungen von main.js; liefert { text, nodes, rows }. */
export function renderAbspann(over, extra = {}) {
  const menus = Object.create(Menus.prototype);
  const s = node('div');
  menus.render_over(s, { ...over, route: null, newRecord: false, best: 0, wallet: 0, photos: [], ...extra });
  const nodes = all(s);
  // die Zeilen der Abrechnung und der Statistik: [Bezeichnung, Wert]
  const rows = nodes.filter((n) => n.className === 'bd' || n.className === 'bd minus').map((n) => n.kids.map((k) => k.textContent));
  return { text: s.textContent, nodes, rows };
}

/**
 * Ein kurzer simulierter Stream (tools/stream-sim.mjs), beendet mit reason: dessen game.over für renderAbspann. Mit bis
 * fährt er, bis bis(game) stimmt, höchstens secs Sekunden – und ohne von selbst zu enden: Bietet nach einer Folge niemand
 * mehr, wäre er sonst mitunter schon nach acht Minuten vorbei.
 */
export async function overAus({ seed = 3, secs = 120, bis = null, reason = 'quit', ...o } = {}) {
  const { makeStream, DRIVERS } = await import('../stream-sim.mjs');
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: !!bis, ...o });
  if (bis) while (!bis(sim.game) && sim.game.t < secs && sim.step(5));
  else sim.step(secs);
  if (!sim.game.over) sim.game.end(reason);
  return sim.game.over;
}

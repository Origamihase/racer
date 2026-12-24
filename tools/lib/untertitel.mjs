// Die Untertitel aus ui.js ohne DOM, für Prüfstände, in denen die echte Sprachausgabe läuft: ein Streifen, der sich
// merkt, was in ihm steht (subText, subLabel, lines). tick(dt) ist das Bild von ui.update. speech: Die Sprachausgabe
// meldet ihm, solange eine Stimme spricht, wie in main.js (zuSatz).
import { UI } from '../../src/ui/ui.js';

const METHODEN = ['speak', 'showLine', 'tickLines', 'zuSatz', 'megafon', 'nomi', 'studio', 'adam', 'durchsage', 'naviDurchsage'];

export function untertitel(speech) {
  const classList = { toggle() {}, add() {}, remove() {} };
  // (einzupassen gibt es ohne DOM nichts: fitStrips tut nichts)
  const sub = { lines: [], line: null, spricht: null, subEl: { classList, className: '' }, subLabel: { textContent: '' }, subText: { textContent: '' }, fitStrips() {} };
  for (const m of METHODEN) sub[m] = UI.prototype[m];
  sub.tick = (dt) => sub.tickLines(dt);
  speech.zuSatz = (zeigen, spricht) => sub.zuSatz(zeigen, spricht);
  return sub;
}

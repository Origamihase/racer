// Prüfstand „Bild eines Gebots“ (#549, 29.12.2026): In dem Bild, in dem ein Gebot kam, stockte die Fahrt. Darin lagen
// zusammen: die Entfernungen über die ganze Karte, die Bewertung aller Orte, die neue Route – und in der Anzeige maßen
// Gutschrift, Guthaben und jede Chatzeile für sich, wobei der Browser jedes Mal alles neu anordnete.
//   1. Die Rechnung: Im Bild eines Gebots rechnet trip.distances nichts neu und navi.candidates stellt keine Liste auf,
//      beides geschah in den zwei Bildern davor. Die Liste ist dieselbe wie frisch gerechnet, und ohne das Vorrechnen
//      kommen dieselben Gebote zur selben Zeit mit demselben Ziel.
//   2. Die Anzeige: Chat, Gutschrift, Guthaben und Untertitel messen nichts, wenn sie gerufen werden, sondern einmal am Ende von update.
// node tools/gebotsbild-test.mjs
import { installHud } from './lib/fakedom.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('  FEHLER: ' + msg);
};

// --- 1. Die Rechnung ---------------------------------------------------------------------------------------------------
const DT = 1 / 30;
/** Ein Stream mit dem Keim seed: seine Gebote [Zeit, Ziel, Betrag] und was in ihren Bildern gerechnet wurde. */
function stream(seed, sek, vorher) {
  const S = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
  const { game: g, trip: T } = S;
  const nv = g.navi;
  const gebote = [];
  const R = { gebote, weit: 0, liste: 0, anders: 0 };
  const gesehen = new WeakSet();
  let neueWeite = false; // in diesem Bild rechnete distances neu
  let neueListe = false;
  let fenster = false; // das Bild begann im Bieterfenster
  const distances = T.distances;
  T.distances = (road) => {
    const D = distances.call(T, road);
    if (!gesehen.has(D)) neueWeite = true;
    gesehen.add(D);
    return D;
  };
  const candidates = nv.candidates;
  nv.candidates = () => {
    const alt = nv.list;
    const l = candidates.call(nv);
    if (l !== alt) neueListe = true;
    return l;
  };
  const overbid = nv.overbid;
  nv.overbid = (...a) => {
    if (vorher) {
      R.weit += neueWeite;
      // (wann das erste Gebot im Bieterfenster kommt, würfelt die Kasse: Seine Liste kann nicht vorher da sein)
      R.liste += neueListe && !fenster;
      // dieselben Orte wie frisch gerechnet?
      const { list, listKey, listS } = nv;
      nv.listKey = '';
      const orte = (l) => l.map((t) => t.place).sort((x, y) => x - y).join();
      if (orte(candidates.call(nv)) !== orte(list)) R.anders++;
      Object.assign(nv, { list, listKey, listS });
    }
    const t = overbid.apply(nv, a);
    gebote.push([g.t.toFixed(2), t && t.name, nv.bid].join(' '));
    return t;
  };
  // ohne Vorrechnen: Bevor ein Gebot fällig ist, gibt es nichts
  if (!vorher) {
    const { bidTargets } = g;
    g.bidTargets = () => (g.T.bid > 0 ? [] : bidTargets.call(g));
  }
  for (let i = 0; i < sek / DT && !g.over; i++) {
    neueWeite = neueListe = false;
    fenster = g.auction.phase === 'fenster';
    S.step(DT);
  }
  return R;
}
let zahl = 0;
for (const seed of [2, 7]) {
  const mit = stream(seed, 420, true);
  zahl += mit.gebote.length;
  ok(mit.gebote.length >= 4, `Zufall ${seed}: nur ${mit.gebote.length} Gebote`);
  ok(mit.weit === 0, `Zufall ${seed}: bei ${mit.weit} von ${mit.gebote.length} Geboten rechnete ihr Bild die Entfernungen neu`);
  ok(mit.liste === 0, `Zufall ${seed}: bei ${mit.liste} von ${mit.gebote.length} Geboten stellte ihr Bild die Liste der Orte auf`);
  ok(mit.anders === 0, `Zufall ${seed}: bei ${mit.anders} Geboten war die Liste eine andere als frisch gerechnet`);
  const ohne = stream(seed, 420, false);
  ok(mit.gebote.join('|') === ohne.gebote.join('|'), `Zufall ${seed}: mit und ohne Vorrechnen andere Gebote:\n${mit.gebote.join(' | ')}\n${ohne.gebote.join(' | ')}`);
}

// --- 2. Die Anzeige ----------------------------------------------------------------------------------------------------
installHud();
const { UI } = await import('../src/ui/ui.js');
{
  const hud = new UI(document.createElement('div'));
  let chat = 0;
  let geld = 0;
  const { trimChat, fitMoneyPop } = hud;
  hud.trimChat = () => (chat++, trimChat.call(hud));
  hud.fitMoneyPop = () => (geld++, fitMoneyPop.call(hud));
  hud.money(20, 'Gebot');
  hud.konto(120);
  hud.chat({ name: 'James', text: 'Neues Ziel', bot: 'james' });
  hud.chat({ name: 'Anna', text: 'Ja!' });
  hud.chat({ name: 'Ben', text: 'Los!' });
  ok(chat === 0 && geld === 0, `Mitten im Bild gemessen: Chat ${chat}-mal, Gutschrift ${geld}-mal`);
  hud.update(DT, null);
  ok(chat === 1 && geld === 1, `Am Ende des Bilds gemessen: Chat ${chat}-mal, Gutschrift ${geld}-mal statt je einmal`);
  hud.update(DT, null);
  ok(chat === 1 && geld === 1, 'Ohne Neues gemessen');
  hud.chat({ name: 'Cem', text: 'Pause?' });
  hud.update(0, null);
  ok(chat === 2 && geld === 1, 'In der Pause bleibt eine neue Chatzeile ungemessen');
  // der Untertitel einer Durchsage: erst update passt seine Schrift ein, dann aber im selben Bild
  let streifen = 0;
  const { fitStrips } = hud;
  hud.fitStrips = (...a) => (streifen++, fitStrips.apply(hud, a));
  const alt = hud.fitSubKey;
  hud.naviDurchsage('Anna hat das Navi-Ziel geändert. Neues Ziel: Celle.', 4);
  ok(streifen === 0 && hud.fitSubKey === alt, `Untertitel mitten im Bild eingepasst (${streifen}-mal)`);
  hud.update(DT, null);
  ok(streifen === 1 && hud.fitSubKey !== alt, `Untertitel am Ende des Bilds ${streifen}-mal eingepasst`);
}

if (fails) {
  console.error(`gebotsbild-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`gebotsbild-test: alles grün (${checks} Prüfungen, ${zahl} Gebote: Entfernungen und Liste stehen vor ihrem Bild, dieselben Ziele wie frisch gerechnet; Chat und Gutschrift messen einmal je Bild)`);

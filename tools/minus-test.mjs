// Prüfstand „Minus“ (Besitzer, 25.11.2026: „Ich möchte, dass Schäden, Bußgelder etc das Guthaben ins Minus ziehen
// kann. Dann kann man nichts mehr im Shop kaufen, aber trotzdem noch spielen und auch laden.“):
// 1. Schulden sind echt: Bußgeld, Verwarngeld und Schäden werden auch im Minus ganz gebucht (Kasse, Abrechnung,
//    Einblendung), der Stream endet mit Vorzeichen, das Guthaben geht unter null und trägt die Schulden in den nächsten
//    Stream; ein Spielstand im Minus lädt; ein Stream mit Guthaben im Minus startet und läuft; Titel, Shop, Abspann,
//    Pause und HUD zeigen ein Minus mit Minuszeichen in der Farbe der Abzüge, nie als 0; das HUD zeigt als Guthaben das
//    gespeicherte und die Kasse des Streams zusammen.
// 2. Im Minus ist der Shop zu: der Grund steht oben, jeder Kauf-Knopf ist gesperrt, der Kauf in main.js wird abgelehnt –
//    und ist das Guthaben wieder im Plus, geht es wieder; nichts anderes gibt Guthaben aus.
// 3. Laden kostet Geld und geht immer: Bei 5 % Akku, −500 € Guthaben und tief im Minus in der Kasse beginnt der Ladestopp an
//    der eingeplanten Säule eines Orts und im Ladepark an der Autobahn, endet voll und bucht die geladenen kWh zum Preis
//    des Ladeplatzes (map/ladepreis.js; der Prüfstand ladepreis-test prüft die Preise selbst)
//    (Rand, James, Runde, Abrechnung, Abspann); übersprungen ebenso; endet der Stream mitten im Laden, zählt der Strom
//    bis dahin – einmal. Nichts im Laden fragt nach Geld.
// node tools/minus-test.mjs
import { readFileSync } from 'node:fs';
import { mainSource } from './lib/main-source.mjs';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// (eps: die Zeiten am Guthaben und am Rand dürfen 0,05 s abweichen – Code-Audit 11, R2-T1: ohne den Parameter fiel die
// Toleranz still weg)
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

// --- Ersatz für localStorage (wie save-test) ----------------------------------------------------------------------
const box = new Map();
globalThis.localStorage = {
  getItem: (k) => (box.has(k) ? box.get(k) : null),
  setItem: (k, v) => box.set(k, String(v)),
  removeItem: (k) => box.delete(k),
};

// --- ein kleines DOM für die Menüs: Knoten mit Klassen, Text und Kindern -------------------------------------------
function node(tag) {
  const n = { tag, kids: [], dataset: {}, style: {}, className: '', disabled: false, own: '' };
  const has = (c) => n.className.split(/\s+/).includes(c);
  n.classList = {
    contains: has,
    add: (c) => !has(c) && (n.className = (n.className + ' ' + c).trim()),
    remove: (c) => (n.className = n.className.split(/\s+/).filter((x) => x !== c).join(' ')),
    toggle: (c, on) => {
      const want = on === undefined ? !has(c) : !!on;
      if (want) n.classList.add(c);
      else n.classList.remove(c);
      return want;
    },
  };
  n.appendChild = (c) => (n.kids.push(c), c);
  n.append = (...cs) => cs.forEach((c) => n.kids.push(typeof c === 'string' ? { tag: '#text', own: c, kids: [] } : c));
  Object.defineProperty(n, 'textContent', {
    get: () => n.own + n.kids.map((c) => (c.tag === '#text' ? c.own : c.textContent)).join(''),
    set: (v) => {
      n.own = String(v);
      n.kids = [];
    },
  });
  n.querySelector = () => null;
  n.querySelectorAll = () => [];
  n.addEventListener = n.removeEventListener = n.setAttribute = () => {};
  return n;
}
const all = (n) => [n, ...n.kids.filter((c) => c.tag !== '#text').flatMap(all)];
globalThis.document = { createElement: node };
globalThis.ResizeObserver = class {
  observe() {}
  disconnect() {}
};

const { DEFAULT_SAVE, loadSave, storeSave, settleStream, settlePending } = await import('../src/save.js');
const { BUSSGELD, REPARATUR, STREAM_GEBUCHT, SHOP, UPGRADE_LIMITS, shopPrice, shopLocked, canBuy, SHOP_LOCK, ladeKosten, ladeCount, ladePreisText, FINES, INCOME } = await import('../src/data.js');
const { fmtKonto, kontoMinus, fmtKwh, fmtCent } = await import('../src/util.js');
const { Menus } = await import('../src/ui/menus.js');
const { makeStream, DRIVERS } = await import('./stream-sim.mjs');
const NB = ' ';

// --- 1a. Bußgeld, Verwarngeld und Schäden: im Minus ganz gebucht ----------------------------------------------------
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  const g = S.game;
  const pops = [];
  g.ui.money = (v, label) => pops.push({ v, label });
  S.step(4);
  ok(g.running && Math.abs(g.money) < 1e-9, `Start: Kasse ${g.money} statt 0`);
  // geblitzt gleich am Anfang (Kasse 0): der echte Weg über passCamera, das Foto kostet ganz
  // (in der Sekunde danach darf eine Spende kommen: die Einnahmen werden herausgerechnet)
  const income = () => Object.values(g.breakdown).filter((v) => v > 0).reduce((x, v) => x + v, 0);
  const at0 = g.money - income();
  g.passCamera(true, () => {}, 50);
  S.step(1);
  ok(near(g.money - income(), at0 - BUSSGELD.blitzer), `Blitzer bei 0 €: Kasse ${g.money} € (ohne Einnahmen ${g.money - income()})`);
  ok(near(g.breakdown.Bußgeld, -BUSSGELD.blitzer) && near(g.stats.fines, BUSSGELD.blitzer), `Blitzer bei 0 €: Abrechnung ${g.breakdown.Bußgeld}, Statistik ${g.stats.fines}`);
  ok(pops.some((x) => x.v === -BUSSGELD.blitzer && x.label === 'Bußgeld'), `Blitzer bei 0 €: Einblendung ${JSON.stringify(pops)}`);
  // tief im Minus: Verwarngeld (Standstreifen, echter Weg über update) und ein Blitzer, beide ganz
  const ein0 = income();
  g.money = -300;
  const v0 = g.breakdown.Verwarngeld || 0;
  g.player.shoulderTime = 5;
  S.step(0.1);
  ok(near(g.money - (income() - ein0), -300 - BUSSGELD.verwarn), `Verwarngeld bei −300 €: Kasse ${g.money} statt ${-300 - BUSSGELD.verwarn}`);
  ok(near(g.breakdown.Verwarngeld, v0 - BUSSGELD.verwarn), `Verwarngeld bei −300 €: Abrechnung ${g.breakdown.Verwarngeld}`);
  ok(pops.some((x) => x.v === -BUSSGELD.verwarn && x.label === 'Verwarngeld'), 'Verwarngeld bei −300 €: keine Einblendung des ganzen Betrags');
  g.money = -1000;
  g.fine(BUSSGELD.blitzer, 'Bußgeld');
  ok(near(g.money, -1000 - BUSSGELD.blitzer) && near(g.breakdown.Bußgeld, -2 * BUSSGELD.blitzer) && near(g.stats.fines, 2 * BUSSGELD.blitzer + BUSSGELD.verwarn), `Blitzer bei −1.000 €: Kasse ${g.money}, Abrechnung ${g.breakdown.Bußgeld}, Statistik ${g.stats.fines}`);
  // nie eine Gutschrift aus einem Bußgeld
  const keep = g.money;
  g.fine(0, 'Bußgeld');
  g.fine(-20, 'Bußgeld');
  ok(g.money === keep, 'Ein Bußgeld von 0 oder weniger ändert die Kasse');
  // Schäden im Minus: die ganze Rechnung, mit Einblendung
  g.money = -400;
  const paid = g.chargeDamage(1, 2, 0, 0);
  ok(paid === REPARATUR.bump + 2 * REPARATUR.mark && near(g.money, -400 - paid), `Schäden bei −400 €: ${paid} €, Kasse ${g.money}`);
  ok(pops.some((x) => x.v === -paid && x.label === 'Schäden'), 'Schäden bei −400 €: keine Einblendung des ganzen Betrags');
  // Einnahmen im Minus tragen die Schulden ab wie sonst
  const before = g.money;
  g.earn(250, 'Spenden');
  ok(near(g.money, before + 250), `Spende im Minus: Kasse ${g.money} statt ${before + 250}`);
  // der Stream endet mit Vorzeichen, und so geht er ins Guthaben
  g.end('quit');
  ok(g.over.money < 0 && near(g.over.money, Math.round(g.money * 100) / 100), `Abrechnung im Minus: ${g.over.money}`);
  const save = { ...structuredClone(DEFAULT_SAVE), wallet: 120 };
  settleStream(save, { money: g.over.money, distance: g.over.distance, peakViewers: g.over.peakViewers, naviReached: 0, crashes: 0 });
  ok(near(save.wallet, Math.round((120 + g.over.money) * 100) / 100) && save.wallet < 0, `Guthaben nach dem Stream im Minus: ${save.wallet}`);
}

// --- 1b. Schulden bleiben stehen: über mehrere Streams, beim Abbruch, im Speicher ----------------------------------
{
  const s = structuredClone(DEFAULT_SAVE);
  s.wallet = -300;
  const run = (money) => settleStream(s, { money, distance: 1000, peakViewers: 10, naviReached: 0, crashes: 0 });
  run(250);
  ok(s.wallet === -50, `−300 € + 250 €: ${s.wallet}`);
  run(-75.5);
  ok(s.wallet === -125.5, `−50 € − 75,50 €: ${s.wallet}`);
  run(200);
  ok(s.wallet === 74.5, `−125,50 € + 200 €: ${s.wallet}`);
  ok(s.stats.runs === 3 && s.best.earned === 250, `Statistik: ${s.stats.runs} Streams, bester ${s.best.earned}`);
  // ein abgebrochener Stream im Minus bei Guthaben im Minus: ganz gebucht, der Titel nennt den ganzen Betrag
  const t = structuredClone(DEFAULT_SAVE);
  t.wallet = -40;
  t.pending = { money: -410.25, distance: 5000, peakViewers: 3, naviReached: 0, crashes: 2 };
  settlePending(t);
  ok(t.wallet === -450.25 && t.streamNote.money === -410.25, `Abbruch im Minus: Guthaben ${t.wallet}, Hinweis ${JSON.stringify(t.streamNote)}`);
  const note = STREAM_GEBUCHT('5,0 km', fmtKonto(410.25), true);
  ok(!/Werkstatt/.test(note) && note.includes('−410,25') && note.includes('vom Guthaben'), `Titel-Hinweis im Minus: ${note}`);
  // ein Spielstand im Minus übersteht Speichern und Laden (und eine leere oder kaputte Zahl wird nicht zum Minus)
  box.clear();
  const a = loadSave();
  a.wallet = -512.34;
  storeSave(a);
  const b = loadSave();
  ok(b.wallet === -512.34, `Spielstand im Minus geladen: ${b.wallet}`);
  b.wallet = -0.01;
  storeSave(b);
  ok(loadSave().wallet === -0.01, 'Spielstand mit −0,01 € lädt nicht');
}

// --- 1c. Ein Stream mit Guthaben im Minus startet und läuft (kein Spielende, keine Sperre) ---------------------------
{
  const S = makeStream({ driver: DRIVERS.zuegig, seed: 5, endless: true, wallet: -500 });
  const g = S.game;
  ok(g.running && !g.over && g.save.wallet === -500, `Start im Minus: läuft ${g.running}, vorbei ${!!g.over}, Guthaben ${g.save.wallet}`);
  S.step(90);
  ok(g.running && !g.over && g.odometer > 500, `Stream im Minus nach 90 s: läuft ${g.running}, ${Math.round(g.odometer)} m`);
  ok(g.save.wallet === -500, 'Der Stream ändert das gespeicherte Guthaben vor seinem Ende');
  // nirgends prüft der Start das Guthaben: main.js (samt src/main/) liest es nur für Shop, Kauf und Abspann (und für das
  // HUD im Ausklang davor, finishRun: ui.konto – Code-Audit 11 R57-A1)
  const main = mainSource();
  const reads = main.split('\n').filter((l) => /save\.wallet/.test(l)).map((l) => l.trim());
  ok(reads.every((l) => /name === 'shop'|name === 'over'|wallet: save\.wallet|save\.wallet = Math\.round\(\(save\.wallet - price\)|save\.wallet < price|canBuy\(save\.wallet|^ui\.konto\(save\.wallet\);$/.test(l)), `main.js liest das Guthaben außerhalb von Shop und Abspann: ${reads.join(' | ')}`);
}

// --- 1d. Anzeige: Minuszeichen, Farbe der Abzüge, nie 0 ---------------------------------------------------------------
{
  ok(fmtKonto(-500) === `−500,00${NB}€` && fmtKonto(1234.5) === `1.234,50${NB}€`, `fmtKonto: ${fmtKonto(-500)} / ${fmtKonto(1234.5)}`);
  ok(fmtKonto(-0.001) === `0,00${NB}€` && !kontoMinus(-0.001) && kontoMinus(-0.01) && fmtKonto(-0.01) === `−0,01${NB}€`, `fmtKonto um null: ${fmtKonto(-0.001)} / ${fmtKonto(-0.01)}`);
  const menus = Object.create(Menus.prototype);
  // Titel
  const title = node('div');
  menus.render_title(title, { ...structuredClone(DEFAULT_SAVE), wallet: -512.34 });
  const tw = all(title).find((n) => /Guthaben$/.test(n.textContent) && n.tag === 'span');
  ok(tw && tw.textContent === `💶 −512,34${NB}€ Guthaben` && tw.classList.contains('minus'), `Titel: ${tw && tw.textContent} (${tw && tw.className})`);
  const title2 = node('div');
  menus.render_title(title2, { ...structuredClone(DEFAULT_SAVE), wallet: 80 });
  const tw2 = all(title2).find((n) => /Guthaben$/.test(n.textContent) && n.tag === 'span');
  ok(tw2 && tw2.textContent === `💶 80,00${NB}€ Guthaben` && !tw2.classList.contains('minus'), `Titel im Plus: ${tw2 && tw2.textContent}`);
  // Shop: das Guthaben oben
  const shop = node('div');
  menus.render_shop(shop, { wallet: -512.34, upgrades: {}, refund: 0 });
  const sw = all(shop).find((n) => n.classList.contains('wallet'));
  ok(sw && sw.textContent === `💶 −512,34${NB}€` && sw.classList.contains('minus'), `Shop: ${sw && sw.textContent} (${sw && sw.className})`);
  // Abspann: „Guthaben · jetzt −512,34 €“ in der Farbe der Abzüge, das Ergebnis des Streams mit Vorzeichen
  const S = makeStream({ seed: 2 });
  S.step(20);
  S.game.money = -230.5;
  S.game.end('quit');
  const over = node('div');
  menus.render_over(over, { ...S.game.over, route: null, quote: null, wallet: -512.34, best: 0, newRecord: false, photos: [] });
  const mon = all(over).find((n) => n.classList.contains('over-money'));
  const konto = mon && all(mon).find((n) => n.classList.contains('konto'));
  ok(mon && mon.classList.contains('minus') && /^−230,50/.test(all(mon).find((n) => n.classList.contains('num')).textContent), `Abspann: Ergebnis ${mon && mon.textContent}`);
  ok(konto && konto.textContent === `−512,34${NB}€` && konto.classList.contains('minus') && /Guthaben · jetzt −512,34/.test(mon.textContent), `Abspann: Guthaben ${mon && mon.textContent}`);
  // Pause: „Einnahmen dieser Fahrt“ im Minus mit Minuszeichen und der Klasse minus, im Plus ohne
  const P = makeStream({ seed: 4 });
  P.step(10);
  const sumOf = (money) => {
    P.game.money = money;
    const pause = node('div');
    menus.render_pause(pause, P.game);
    const it = all(pause).find((n) => n.classList.contains('sum') && /^Einnahmen dieser Fahrt/.test(n.textContent));
    return it && all(it).find((n) => n.classList.contains('v'));
  };
  const pv = sumOf(-90);
  ok(pv && pv.textContent === `−90,00${NB}€` && pv.classList.contains('minus'), `Pause im Minus: ${pv && pv.textContent} (${pv && pv.className})`);
  const pv2 = sumOf(42.5);
  ok(pv2 && pv2.textContent === `42,50${NB}€` && !pv2.classList.contains('minus'), `Pause im Plus: ${pv2 && pv2.textContent} (${pv2 && pv2.className})`);
  const pv3 = sumOf(-0.001);
  ok(pv3 && pv3.textContent === `0,00${NB}€` && !pv3.classList.contains('minus'), `Pause um null: ${pv3 && pv3.textContent}`);
  // HUD: das Guthaben, gespeichert und Kasse dieses Streams zusammen, mit fmtKonto und der Klasse minus; die Regeln dazu
  // stehen im Stylesheet
  const ui = src('src/ui/ui.js');
  // (die Zeile schreibt konto(v), in der Fahrt mit gespeichertem Guthaben und Kasse, R57-A1)
  ok(/this\.konto\(kontoStand\(g\.save\.wallet, g\.money\)\);/.test(ui) && /\n {2}konto\(konto\) \{\n\s+const money = fmtKonto\(konto\);[\s\S]{0,200}this\.moneyRow\.classList\.toggle\('minus', kontoMinus\(konto\)\)/.test(ui), 'HUD: Guthaben nicht gespeichert + Kasse, ohne fmtKonto oder ohne Klasse minus');
  ok(/state === 'drive' \|\| state === 'charge' \? game : null/.test(src('src/main.js')), 'HUD: rechnet nach dem Ende des Streams weiter (Kasse doppelt im Guthaben)');
  const css = src('docs/style.css');
  for (const rule of ['.stat-val.minus', '.title-stats .minus', '.wallet.minus', '.over-money .konto.minus', '.sum .v.minus']) ok(css.includes(rule), `style.css: Regel ${rule} fehlt`);
}

// --- 1f. Konto auf den Cent (Audit 11 R10-G1) -------------------------------------------------------------------------
// Die Kasse eines Streams ist eine Summe von Gleitkommazahlen (1 + 2 + 13,37 € sind 16,369999…): Was im Stream nach dem
// Konto entscheidet oder es nennt, nimmt es auf den Cent, wie das HUD es zeigt (kontoStand, kontoMinus) – sonst hieß es bei
// „0,00 €“ im HUD am Automaten „Im Minus“ und bei James „−0,00 €“.
{
  const { kontoStand } = await import('../src/util.js');
  const krumm = 1 + 2 + 13.37; // 16,369999999999997
  const ks = typeof kontoStand === 'function' ? kontoStand(-16.37, krumm) : 'fehlt';
  ok(-16.37 + krumm < 0 && ks === 0 && kontoStand(undefined, 2.5) === 2.5, `kontoStand(−16,37 €, 1 + 2 + 13,37 €): ${ks}`);
  // die ganze Art im Quelltext: keine Summe aus Guthaben und Kasse ohne kontoStand, kein Minus der Kasse ohne kontoMinus
  const files = ['src/ui/ui.js', 'src/ui/menus.js', 'src/game/game.js', 'src/game/kaugummi.js', 'src/game/gags.js', 'src/game/memes.js', 'src/game/studio.js', 'src/game/wetten.js', 'src/game/lava.js', 'src/game/akku.js', ...['ziel', 'stream', 'ereignisse', 'spur-wetter', 'spezial'].map((f) => `src/game/parts/${f}.js`)];
  for (const f of files) {
    const t = src(f);
    const roh = t.match(/wallet(\s*\|\|\s*0\))?\s*\+\s*(g|this|game)\.money\b|\b(g|this|game)\.money\s*<\s*(0\b|amount\b)/g) || [];
    ok(!roh.length, `${f}: Konto ungerundet verglichen oder summiert: ${roh.join(' | ')}`);
  }
  // James nach der Werkstatt-Rechnung, wenn die Kasse damit genau auf null steht: kein „−0,00 €“
  const S = makeStream({ seed: 5, endless: true });
  const g = S.game;
  S.step(2);
  const bills = [];
  g.bot = (who, text) => bills.push(text);
  g.money = REPARATUR.bump - 1e-12; // (der Rest einer langen Summe von Spenden)
  const b = { n: 1, income: 0, hits: 1, marks: 0, front: 0, extra: 0, laden: 0, kwh: 0 };
  g.billDue = b;
  g.payBill(b);
  const james = bills.find((x) => /Werkstatt-Rechnung/.test(x)) || '';
  ok(g.money < 0 && /bezahlt aus der Stream-Kasse\.$/.test(james) && !/−0,00/.test(james), `Werkstatt bei Kasse 0,00 €: ${james}`);
}

// --- 1e. Die alten Kappungen sind fort -----------------------------------------------------------------------------
{
  const game = src('src/game/game.js');
  ok(!/nichts zu holen/.test(game + src('src/game/parts/ziel.js') + src('src/save.js')), 'Der Satz „im Minus gibt es nichts zu holen“ steht noch im Code');
  ok(!/Math\.max\(this\.money, 0\)/.test(game), 'Game.fine kappt noch am Kassenstand');
  const deep = { ...DEFAULT_SAVE, wallet: 20, stats: { ...DEFAULT_SAVE.stats }, best: { ...DEFAULT_SAVE.best } };
  settleStream(deep, { money: -70.5, distance: 100 });
  ok(deep.wallet === -50.5, `settleStream kappt das Guthaben noch bei null: 20 € − 70,50 € → ${deep.wallet}`);
}

// --- 2. Im Minus ist der Shop zu ----------------------------------------------------------------------------------
{
  ok(shopLocked(-0.01) && shopLocked(-500) && !shopLocked(0) && !shopLocked(12), 'shopLocked: falsche Grenze');
  ok(!canBuy(-0.01, 0) && !canBuy(-500, 90) && !canBuy(89.99, 90) && canBuy(90, 90) && canBuy(5000, 1900), 'canBuy: falsche Grenze');
  // der Kauf aus main.js, so wie er dort steht (mit Ersatz für Ton, Speicher und Kosmetik)
  const main = src('src/main.js');
  const at = main.indexOf('  buy: (id');
  const body = main.slice(at + '  buy: '.length, main.indexOf('\n  },\n', at) + 4);
  ok(at > 0 && /if \(!canBuy\(save\.wallet, price\)\)/.test(body), 'main.js: der Kauf fragt nicht canBuy');
  const sounds = [];
  let weste;
  const save = { wallet: -500, upgrades: {} };
  let stored = 0;
  // (geschrieben wird über tabs: neu lesen, ändern, schreiben – main/tabs.js write)
  const tabs = { fresh: () => {}, write: (change) => (stored++, change ? change(save) : undefined) };
  const kaufFuer = (konto, seite, kosmetik) => new Function('SHOP', 'UPGRADE_LIMITS', 'shopPrice', 'canBuy', 'save', 'audio', 'tabs', 'applyCosmetics', 'return ' + body)(
    SHOP, UPGRADE_LIMITS, shopPrice, canBuy, konto, { bad: () => sounds.push('bad'), coin: () => sounds.push('coin') }, seite, kosmetik);
  const buy = kaufFuer(save, tabs, () => (weste = !!save.upgrades.weste));
  const cheap = SHOP.reduce((a, b) => (shopPrice(b, 0) < shopPrice(a, 0) ? b : a));
  ok(buy(cheap.id, 0) === false && save.wallet === -500 && !save.upgrades[cheap.id] && stored === 0 && sounds.pop() === 'bad', `Kauf bei −500 €: ${JSON.stringify(save)}`);
  save.wallet = -0.01;
  ok(buy('weste', 0) === false && save.wallet === -0.01 && !save.upgrades.weste, 'Kauf bei −0,01 €: nicht abgelehnt');
  // spätere Streams bringen das Guthaben ins Plus: Dann geht der Kauf wieder
  settleStream(Object.assign(save, { best: {}, stats: {} }), { money: 600.01, distance: 9000 });
  const price = shopPrice(cheap, 0);
  ok(save.wallet === 600 && buy(cheap.id, 0) === true && save.wallet === 600 - price && save.upgrades[cheap.id] === 1 && stored === 1 && sounds.pop() === 'coin', `Kauf im Plus: ${JSON.stringify({ w: save.wallet, u: save.upgrades })}`);
  // der Shop zeigt es: im Minus der Grund oben und alle Knöpfe gesperrt; im Plus wie immer
  const menus = Object.create(Menus.prototype);
  const shopAt = (wallet) => {
    const s = node('div');
    menus.render_shop(s, { wallet, upgrades: {}, refund: 0 });
    const nodes = all(s);
    return { lock: nodes.find((n) => n.classList.contains('shop-lock')), buys: nodes.filter((n) => n.tag === 'button' && n.dataset.action === 'buy') };
  };
  const minus = shopAt(-512.34);
  ok(minus.lock && minus.lock.textContent === SHOP_LOCK && /Guthaben im Minus/.test(SHOP_LOCK) && /ins Plus/.test(SHOP_LOCK), `Shop im Minus: Grund ${minus.lock && minus.lock.textContent}`);
  ok(minus.buys.length === SHOP.length && minus.buys.every((b) => b.disabled && b.classList.contains('poor') && /^🔒 Gesperrt · \d/.test(b.textContent)), `Shop im Minus: Knöpfe ${minus.buys.map((b) => b.textContent + (b.disabled ? '' : ' (frei)')).join(' | ')}`);
  // (genug für das teuerste Stück: seit der Sammlung, data-sammlung.js, sind das 42.000 €)
  const top = Math.max(...SHOP.map((x) => shopPrice(x, 0)));
  const plus = shopAt(top);
  ok(!plus.lock && plus.buys.every((b) => !b.disabled && /^Kaufen · /.test(b.textContent)), `Shop mit ${top} €: gesperrt`);
  const some = shopAt(150);
  ok(!some.lock && some.buys.some((b) => !b.disabled) && some.buys.some((b) => b.disabled && / · fehlt noch /.test(b.textContent)), 'Shop mit 150 €: „fehlt noch“ fehlt oder alles gesperrt');
  // Zwei Tabs im Shop (#540). Der andere kauft, nachdem der Knopf gezeichnet wurde. Seine Änderung kommt
  // entweder vor der Preisprüfung an oder erst beim Neulesen unmittelbar vor dem Abbuchen.
  const it = SHOP.find((x) => x.id === 'boost');
  const letzte = UPGRADE_LIMITS[it.id] - 1;
  for (const zeit of ['fresh', 'write']) for (const stufe of [0, letzte]) {
    const preis = shopPrice(it, stufe);
    for (const fall of ['anderer Kauf', 'genau passend', 'ein Cent zu wenig', 'im Minus']) {
      const fremd = fall === 'anderer Kauf';
      const passt = fall === 'genau passend';
      const geld = fremd ? 10000 : passt ? preis : fall === 'im Minus' ? -3 : preis - 0.01;
      const stand = (w, n) => Object.assign(save, { wallet: w, upgrades: { [it.id]: n } });
      stand(10000 + preis, stufe);
      const lesen = (t) => {
        if (zeit !== t) return;
        stand(geld, stufe + Number(fremd));
        if (fremd) save.upgrades.weste = 1;
      };
      tabs.fresh = () => lesen('fresh');
      tabs.write = (change) => {
        lesen('write');
        return change(save);
      };
      sounds.length = 0;
      weste = false;
      const shop = node('div');
      menus.screens = { shop };
      menus.boughtAt = -Infinity;
      menus.watchScroll = () => {};
      menus.h = { buy, dataFor: () => save };
      menus.render_shop(shop, save);
      const knopf = () => all(shop).find((b) => b.dataset?.action === 'buy' && b.dataset.id === it.id);
      const was = `Shop, ${zeit}, Stufe ${stufe}, ${fall}`;
      menus.action('buy', knopf(), { detail: 1, timeStamp: 5000 });
      const soll = stufe + Number(fremd || passt);
      ok(save.wallet === (passt ? 0 : geld) && save.upgrades[it.id] === soll, `${was}: ${save.wallet} €, Stufe ${save.upgrades[it.id]}`);
      ok(sounds.filter((s) => s === 'coin').length === Number(passt), `${was}: Kaufklang ${sounds}`);
      ok(weste === fremd, was + ": Die Weste des anderen Tabs fehlt oder taucht ohne Kauf auf");
      const neu = knopf();
      ok(soll > letzte ? !neu : Number(neu?.dataset.stufe) === soll && !!neu.disabled === !fremd, `${was}: falscher Knopf nach dem Kauf`);
    }
  }
  // Titel, Pause und Abspann führen in denselben Shop: Nur Titel und Abspann haben den Knopf, die Pause keinen
  // Hat eine andere Seite schon gezahlt, darf ein Lesefehler den Kauf nicht bis zum nächsten
  // Schreiben aufschieben. Wer von Anfang an lokal spielt, darf aber weiter einkaufen.
  {
    const { Tabs } = await import('../src/main/tabs.js');
    const { SAVE_KEY } = await import('../src/save.js');
    const lesen = localStorage.getItem;
    for (const art of ['im Shop', 'ab dem zweiten Lesen', 'immer lokal']) {
      const lokal = art === 'immer lokal';
      box.clear();
      const it = SHOP.find((v) => v.id === 'boost');
      const lvl = UPGRADE_LIMITS[it.id] - 1;
      const geld = shopPrice(it, lvl);
      storeSave({ ...structuredClone(DEFAULT_SAVE), wallet: geld, upgrades: { boost: lvl } });
      const sperre = (k) => {
        if (k === SAVE_KEY) throw new Error('Zugriff gesperrt');
        return lesen(k);
      };
      if (lokal) {
        box.clear();
        localStorage.getItem = sperre;
      }
      const stand = loadSave();
      if (art === 'ab dem zweiten Lesen') localStorage.getItem = sperre;
      const seite = new Tabs(stand, { id: 'a', locks: null, hooks: { open: () => false, settings: () => null } });
      if (lokal) stand.wallet = geld;
      else {
        const b = { ...structuredClone(stand), wallet: 0, upgrades: { boost: lvl + 1 } };
        storeSave(b);
      }
      localStorage.getItem = sperre;
      const kaufen = kaufFuer(stand, seite, () => {});
      sounds.length = 0;
      const gekauft = kaufen(it.id, lokal ? 0 : lvl);
      const ziel = lokal ? 1 : lvl;
      ok(gekauft === lokal && stand.upgrades.boost === ziel && sounds.includes('coin') === lokal && seite.failed, 'Kauf bei Lesesperre ' + art);
      localStorage.getItem = lesen;
      seite.write(() => (stand.visits.Mainz = 1));
      const nach = loadSave();
      const rest = lokal ? geld - shopPrice(it, 0) : 0;
      ok(!seite.failed && nach.visits.Mainz === 1 && nach.wallet === rest && nach.upgrades.boost === (lokal ? 1 : lvl + 1), 'Nach Freigabe ' + art + ': ' + JSON.stringify([nach.wallet, nach.upgrades.boost]));
    }
    box.clear();
  }

  const m = src('src/ui/menus.js');
  const pause = m.slice(m.indexOf('  render_pause('), m.indexOf('  render_over('));
  ok(!/'shop'/.test(pause) && (m.match(/button\(menu, '🛒 {1,2}Shop', 'shop'\)/g) || []).length === 2, 'Shop-Knöpfe: Titel und Abspann, nicht die Pause');
  ok(/if \(name === 'shop'\) return \{ wallet: save\.wallet/.test(main), 'main.js: der Shop bekommt nicht das gespeicherte Guthaben');
  // nichts anderes gibt Guthaben aus: save.wallet wird nur beim Kauf, beim Buchen eines Streams und der Erstattung geändert
  const writes = [...main.matchAll(/save\.wallet\s*=(?!=)/g)].length;
  const saveJs = src('src/save.js');
  ok(writes === 1 && [...saveJs.matchAll(/save\.wallet\s*=(?!=)/g)].length === 2, `Guthaben wird außerhalb von Kauf, Abrechnung und Erstattung geändert (main.js ${writes}×)`);
}

// --- 3. Laden kostet Geld und geht immer ----------------------------------------------------------------------------
let laden;
let parkLine;
{
  ok(/Das Laden des Autos soll auch auf die Rechnung/.test(src('src/data.js')), 'Ladestrom: der Wunsch des Besitzers fehlt');
  const k95 = ladeKosten(95, 75, 0.59);
  // (die kWh auf 0,1 wie die Rechnung sie zeigt, der Betrag daraus: 71,3 kWh × 0,59 € = 42,07 €; Audit 9, Befund ZA3)
  ok(near(k95.kwh, 71.3) && k95.euro === 42.07 && ladeKosten(0, 75, 0.59).euro === 0 && ladeKosten(-3, 75, 0.59).euro === 0 && ladeKosten(50, 79, 0.59).euro === 23.31 && ladeKosten(95, 75, 0.46).euro === 32.8, `ladeKosten: ${JSON.stringify(k95)}`);
  ok(FINES.includes('Ladestrom') && FINES.indexOf('Ladestrom') === FINES.indexOf('Schäden') + 1 && !('Ladestrom' in INCOME), `FINES: ${FINES.join(', ')}`);
  ok(ladeCount(1, 71.25) === `1 Ladestopp · 71,3${NB}kWh` && ladeCount(2, 142.5) === `2 Ladestopps · 142,5${NB}kWh`, `ladeCount: ${ladeCount(2, 142.5)}`);
  /**
   * Ein Stream mit Guthaben im Minus und echtem Akku: Nach der ersten Runde plant der Fahrer den nächsten Ladeplatz ein;
   * ist der Wagen dort im Ort bzw. im Park, steht der Akku auf 5 % (bis der Stopp beginnt) und die Kasse bei −100.000 €
   * (so tief, dass sie während des Ladens nichts ins Plus hebt: Bei −1.000 € genügte ein Bieterduell, und dann schreibt
   * James zu Recht „auf die Stream-Rechnung“. Rüttel-Probe, 23.12.2026, Verschiebung 102).
   * mid: so viele Sekunden nach Beginn des Ladens endet der Stream (Pause → Stream beenden); skip: so viele überspringt
   * der Spieler; after: so lange geht es nach dem Laden weiter (bis zur Rundenzeile am nächsten Ziel; die Fahrt
   * zum Ladeplatz hat bis zu 600 s, after kommt dazu); park: statt des nächsten Ladeplatzes der nächste Ladepark an der
   * Autobahn (wie __parkGo der Bild-Aufrufe).
   */
  const charge = ({ seed, mid = -1, skip = -1, after = 0, park = false }) => {
    const S = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, wallet: -500, charge: true });
    // (ohne Baustelle: Ihre 80 km/h verschieben die Fahrt so, dass vor der nächsten Ankunft ein zweiter Ladestopp
    // fällig wird – geprüft wird hier die Rundenzeile des einen Stopps)
    S.game.bau.next = Infinity;
    const g = S.game;
    const p = g.player;
    const toasts = [];
    const pops = [];
    g.ui.toast = (text, kind, key, parts) => toasts.push({ text, kind, key, parts, t: g.t, tally: g.tally.laden });
    g.ui.money = (v, label) => pops.push({ v, label, t: g.t, kwh: g.ladeBill.kwh });
    const out = { S, g, toasts, pops, c: null, t0: -1, t1: -1, battery: null, money: null };
    // (vor dem ersten Gebot eingeplant, stürzt das erste Gebot ab – ein Fehler der Navi-Auktion von vorher, siehe NOTES)
    for (let i = 0; i < 30 * 900 && g.navi.opening; i++) S.step(1 / 30);
    if (park) {
      // (ein Ladepark: liegt keiner am Weg, der nächste über Straßen, ein Abstecher)
      const r = S.trip.restsAhead(60, (q) => q.park >= 0).find((q) => q.park >= 0);
      if (r) S.trip.setStop(r.park);
    } else g.akku.planStop();
    out.post = S.trip.post;
    out.park = S.trip.stop;
    for (let i = 0; i < 30 * (600 + after) && !g.over; i++) {
      const sec = S.trip.section;
      const near = out.post >= 0 ? sec.kind === 'stadt' && sec.place === out.post : sec.kind === 'park';
      if (!out.c && near) {
        p.battery = 5;
        g.money = -100_000;
      }
      S.step(1 / 30);
      if (!out.c && g.charging) {
        out.c = { ...g.charging };
        out.t0 = g.t;
      }
      if (out.c && out.t1 < 0 && skip >= 0 && g.t - out.t0 >= skip && g.charging) g.akku.skip();
      if (out.c && out.t1 < 0 && mid >= 0 && g.t - out.t0 >= mid) {
        out.battery = p.battery;
        // (mit dem Geld, das noch unterwegs ist: Das Ende bucht es, Game.laterGeld)
        out.money = g.money + g.geldOffen;
        g.end('quit');
        break;
      }
      if (out.c && out.t1 < 0 && !g.charging) {
        out.t1 = g.t;
        out.battery = p.battery;
      }
      if (out.t1 >= 0 && g.t - out.t1 >= after) break;
    }
    return out;
  };
  // a) eingeplante Säule, voll geladen, tief im Minus
  const a = charge({ seed: 4, after: 1200 });
  const g = a.g;
  const want = ladeKosten(100 - (a.c ? a.c.from : 0), g.player.capacity, a.c ? a.c.price.euro : 0);
  const aPreis = a.c && a.c.price;
  ok(a.c && a.c.from <= 5.01 && a.c.from > 4.9 && g.save.wallet === -500, `a: Ladestopp beginnt nicht bei 5 % und −500 € (${JSON.stringify(a.c && { from: a.c.from, name: a.c.name })})`);
  ok(a.t1 > a.t0 && a.battery === 100 && g.stats.parkCharges >= 1, `a: Ladestopp endet nicht voll (Akku ${a.battery}, ${a.t0.toFixed(1)} → ${a.t1.toFixed(1)} s)`);
  // (95 % von 75 kWh, auf 0,1 kWh wie am Rand: 71,3 kWh – der Betrag aus diesen; Audit 9, Befund ZA3)
  ok(near(want.kwh, 71.3) && aPreis && aPreis.euro >= 0.46 && want.euro === Math.round(71.3 * aPreis.euro * 100) / 100, `a: Rechnung ${JSON.stringify(want)} statt 71,3 kWh zum Preis der Säule (${aPreis && aPreis.label})`);
  const first = g.ladeBill.n >= 1 ? g.ladeBill : null;
  const strom = Math.round((g.breakdown.Ladestrom || 0) * 100) / 100;
  ok(first && g.ladeBill.n === g.stats.parkCharges && strom <= -want.euro && Math.abs(strom + g.ladeBill.amount) < 0.005, `a: Abrechnung Ladestrom ${strom} €, ${JSON.stringify(g.ladeBill)}, Stopps ${g.stats.parkCharges}`);
  const pop = a.pops.find((x) => x.label === 'Ladestrom');
  ok(pop && pop.v === -want.euro && near(pop.t, a.t1, 0.05), `a: am Guthaben ${JSON.stringify(pop)}`);
  const voll = a.toasts.find((x) => x.key === 'ladestrom');
  ok(voll && voll.text === `🔋 Akku voll${NB}· 71,3${NB}kWh Ladestrom −${fmtCent(want.euro)}` && voll.kind === 'good' && voll.parts.at(-1)[1] === 'minus' && near(voll.t, a.t1, 0.05), `a: Rand ${JSON.stringify(voll)}`);
  const james = a.S.log.chat.find((m) => m.bot === 'james' && /^Ladestrom/.test(m.text));
  // (die Kasse stand bei −100.000 €, damit die Spenden während des Ladens sie nicht ins Plus heben)
  ok(james && aPreis.cur === 'EUR' && james.text.startsWith(`Ladestrom (${a.c.name}): 71,3${NB}kWh × ${aPreis.label} = ${fmtCent(want.euro)} – die Stream-Kasse steht jetzt bei −`) && new RegExp(`−[\\d.]+,\\d\\d${NB}€\\.$`).test(james.text), `a: James ${james && james.text}`);
  // die Runde am nächsten Ziel nennt den Ladestrom in einer eigenen Zeile: diesen Stopp und jeden weiteren seit der
  // letzten Runde zusammen (je nach Zufall wird vor der nächsten Ankunft ein zweiter fällig, CI-Prüfung 08.12.2026;
  // bis dahin hing die Probe an Keim 4, mit dem es bei einem blieb)
  const card = a.toasts.find((x) => x.key === 'rechnung' && x.t > a.t1);
  const line = card && card.parts.find((x) => /^Ladestrom/.test(x[0]));
  const vorher = a.toasts.filter((x) => x.key === 'rechnung' && x.t < a.t0).at(-1);
  const stroeme = a.pops.filter((x) => x.label === 'Ladestrom');
  const runde = card ? stroeme.filter((x) => x.t > (vorher ? vorher.t : -Infinity) && x.t <= card.t) : [];
  const davor = stroeme.filter((x) => x.t <= (vorher ? vorher.t : -Infinity)).at(-1);
  const rEuro = Math.round(runde.reduce((s, x) => s - x.v, 0) * 100) / 100;
  const rKwh = runde.length ? runde.at(-1).kwh - (davor ? davor.kwh : 0) : 0;
  ok(card && line && runde[0] === pop && line[0] === `Ladestrom −${fmtCent(rEuro)} (${fmtKwh(rKwh)})` && line[1] === 'minus schaden', `a: Runde ${card ? card.text : '(keine Ankunft)'} (${runde.length} Ladestopps: ${fmtCent(rEuro)}, ${fmtKwh(rKwh)})`);
  if (runde.length === 1) ok(line && line[0] === `Ladestrom −${fmtCent(want.euro)} (71,3${NB}kWh)`, `a: Runde mit einem Stopp ${line && line[0]}`);
  // nach der Runde zählt die nächste ohne diesen Strom
  ok(card && card.tally === 0, `a: der Ladestrom bleibt in der nächsten Runde stehen (${card && card.tally})`);
  // Abspann: eine eigene Zeile mit Zahl der Stopps und kWh, in der Farbe der Abzüge
  g.end('quit');
  const menus = Object.create(Menus.prototype);
  const over = node('div');
  menus.render_over(over, { ...g.over, route: null, quote: null, wallet: -500 + g.over.money, best: 0, newRecord: false, photos: [] });
  const row = all(over).find((n) => n.classList.contains('bd') && /^Ladestrom/.test(n.kids[0]?.textContent || ''));
  ok(row && row.classList.contains('minus') && row.kids[0].textContent === `Ladestrom (${ladeCount(g.over.laden.n, g.over.laden.kwh, ladePreisText(g.over.laden))})` && row.kids[1].textContent === '−' + fmtCent(g.over.laden.amount), `a: Abspann ${row && row.textContent}`);
  laden = `Ladestopp bei ${a.c.from.toFixed(2)} %, Guthaben −500 €, Kasse −100.000 €: ${fmtKwh(want.kwh)} für ${fmtCent(want.euro)} (${a.c.name}, ${(a.t1 - a.t0).toFixed(1)} s)`;
  // b) übersprungen nach 2 s: dieselbe Rechnung, voll geladen
  const b = charge({ seed: 3, skip: 2 });
  ok(b.c && b.battery === 100 && b.t1 - b.t0 < 3 && b.g.ladeBill.n === 1 && b.g.ladeBill.amount === ladeKosten(100 - b.c.from, 75, b.c.price.euro).euro, `b: übersprungen ${JSON.stringify(b.g.ladeBill)}, Akku ${b.battery}`);
  // c) der Stream endet mitten im Laden: der Strom bis dahin, einmal, ohne Chat
  const c = charge({ seed: 3, mid: 9 });
  const cg = c.g;
  const part = ladeKosten(c.battery - c.c.from, 75, c.c.price.euro);
  ok(c.c && cg.over && c.battery > 5.5 && c.battery < 99 && cg.ladeBill.n === 1 && cg.ladeBill.amount === part.euro && near(cg.over.money, Math.round((c.money - part.euro) * 100) / 100), `c: Ende mitten im Laden bei ${c.battery && c.battery.toFixed(1)} %: ${JSON.stringify(cg.ladeBill)}, Kasse ${c.money} → ${cg.over && cg.over.money}`);
  ok(cg.over.laden.n === 1 && !c.S.log.chat.some((m) => m.bot === 'james' && /^Ladestrom/.test(m.text)), 'c: Ende mitten im Laden: doppelt gebucht oder James spricht nach dem Ende');
  cg.akku.cutShort();
  cg.akku.finishCharge();
  ok(cg.ladeBill.n === 1 && cg.ladeBill.amount === part.euro, `c: ein zweites Buchen desselben Stopps (${JSON.stringify(cg.ladeBill)})`);
  // d) Ladepark an der Autobahn: dieselbe Rechnung, derselbe Hinweis (die Taste L an einer Säule ohne Plan zeigt
  // Bild-Aufruf A im Browser: die Welt der Simulation kennt keine Ladestelle neben dem Wagen)
  const d = charge({ seed: 2, park: true });
  const dg = d.g;
  const dWant = d.c ? ladeKosten(100 - d.c.from, dg.player.capacity, d.c.price.euro) : { kwh: 0, euro: -1 };
  const dToast = d.toasts.find((x) => x.key === 'ladestrom');
  ok(d.c && d.c.park >= 0 && d.c.post < 0 && d.c.from <= 5.01 && d.battery === 100 && dg.ladeBill.n === 1 && dg.ladeBill.amount === dWant.euro && dWant.euro > 30, `d: Ladepark ${JSON.stringify(d.c && { park: d.c.park, post: d.c.post, from: d.c.from, name: d.c.name })}, ${JSON.stringify(dg.ladeBill)}`);
  ok(dToast && dToast.text.includes(`${fmtKwh(dWant.kwh)} Ladestrom −${fmtCent(dWant.euro)}`) && dg.breakdown.Ladestrom === -dWant.euro, `d: Hinweis im Ladepark ${dToast && dToast.text}`);
  parkLine = d.c ? `${d.c.name}: ${fmtKwh(dWant.kwh)} für ${fmtCent(dWant.euro)}` : '–';
  // nichts im Laden fragt nach Geld: weder der Akku noch der Halt der Welt noch die Szene
  for (const f of ['src/game/akku.js', 'src/world/xxl/plan.js', 'src/world/xxl/charge.js', 'src/scenes/stop.js']) {
    ok(!/\.money\b|wallet|canBuy|shopLocked/.test(src(f)), `${f} fragt nach dem Kontostand`);
  }
  // und der Zwischenstand rechnet den laufenden Stopp mit (wie end)
  ok(/open \+= this\.akku\.openCharge\(\);/.test(src('src/game/game.js')), 'interim: der Strom eines laufenden Stopps fehlt');
}

console.log(fails ? `minus-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `minus-test: alles grün (${checks} Prüfungen: Schulden ganz gebucht und getragen, Spielstand im Minus, Start im Minus, Anzeige mit Minus, Shop im Minus zu, Laden immer und auf der Rechnung)\n  ${laden}\n  Ladepark: ${parkLine}`);
process.exit(fails ? 1 : 0);

// Die Sammlung (src/data-sammlung.js, Audit 3, Befund 6): neun Originale aus den Streams als langes Ziel für das Geld.
// Geprüft:
// - jedes Stück hat Herkunft (Ort, Datum), Text und Chatzeilen; Sammlerwert = Preis von damals × 100; im Shop als
//   Rubrik „Sammlung“ mit genau einer Stufe; zusammen die Preise von damals mal hundert (Besitzer, 29.11.2026)
// - keine verbotenen Themen in den Texten (Gesundheit, Tod, Politik, echte Marken)
// - jedes Stück hat ein Bild (sammlung-bild.js), das ohne Fehler zeichnet
// - der Shop zeigt die Vitrine: Kopf mit Zähler, je Stück ein Bild und ein Kauf-Knopf, gekauft „In der Sammlung ✔“
// - im Stream schreibt der Chat einmal etwas zu einem Stück der Sammlung, ohne Sammlung nie
//   node tools/sammlung-test.mjs
let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// ein kleines DOM samt Zeichenfläche, die Aufrufe zählt (tools/lib/fakedom.mjs)
import { calls, node, all, installDom } from './lib/fakedom.mjs';
installDom();
// Gegenprobe des kleinen DOM: classList verhält sich wie im Browser (remove und toggle taten früher nichts)
{
  const d = node('div');
  d.className = 'screen hidden';
  d.classList.remove('hidden');
  const an = d.classList.toggle('dim');
  d.classList.toggle('screen', true);
  ok(d.className === 'screen dim' && an && !d.classList.toggle('dim') && !d.classList.contains('dim'), `kleines DOM: classList stimmt nicht („${d.className}“)`);
}

const { SAMMLUNG, SAMMLUNG_PAAR, SAMMLUNG_TEXT, sammlerwert } = await import('../src/data-sammlung.js');
const { SHOP, UPGRADE_LIMITS, shopPrice } = await import('../src/data.js');
const { drawSammel, SAMMEL_BILDER, BILD } = await import('../src/ui/sammlung-bild.js');
const { Menus } = await import('../src/ui/menus.js');
const { makeStream, DRIVERS } = await import('./stream-sim.mjs');

// --- Daten -------------------------------------------------------------------------------------------------------
ok(SAMMLUNG.length === 9, `${SAMMLUNG.length} Sammelstücke`);
ok(new Set(SAMMLUNG.map((s) => s.id)).size === SAMMLUNG.length, 'zwei Sammelstücke teilen sich eine Kennung');
const BANNED = /krank|tod|tot\b|stirb|herz(infarkt|still)|krankenhaus|verletz|politik|partei|afd|wahl|zukunftsadam|maaßen|rettich|hochzeit|deutsche bahn|aldi|nestl|lego|instagram|capri/i;
for (const s of SAMMLUNG) {
  const it = SHOP.find((x) => x.id === s.id);
  ok(it && it.cat === 'Sammlung' && it.sammel === s && UPGRADE_LIMITS[s.id] === 1, `${s.id}: nicht als Sammelstück im Shop`);
  ok(it && shopPrice(it, 0) === Math.round(s.damals * 100) && sammlerwert(s) === it.prices[0], `${s.id}: Sammlerwert ${it && it.prices[0]} statt ${s.damals} × 100`);
  ok(/^\d\d\.\d\d\.20\d\d$/.test(s.wann) && s.wo.length > 3, `${s.id}: Herkunft ${s.wo}, ${s.wann}`);
  ok(s.desc.length > 60 && s.desc.length < 260, `${s.id}: Text ${s.desc.length} Zeichen`);
  ok(s.chat.length >= 3 && s.chat.every((l) => l.length <= 70), `${s.id}: Chatzeilen`);
  for (const t of [s.name, s.desc, ...s.chat]) ok(!BANNED.test(t), `${s.id}: verbotenes Thema in „${t}“`);
  ok(it && it.effect(1).includes(s.wann), `${s.id}: Herkunft fehlt im Shop`);
}
for (const t of SAMMLUNG_PAAR.chat) ok(!BANNED.test(t) && t.length <= 70, `Kaktus und Papagei: „${t}“`);
ok(SAMMLUNG_PAAR.ids.every((id) => SAMMLUNG.some((s) => s.id === id)), 'Kaktus und Papagei fehlen in der Sammlung');
const sammel = SHOP.filter((x) => x.sammel).reduce((a, x) => a + x.prices[0], 0);
const upgrades = SHOP.filter((x) => !x.sammel).reduce((a, x) => a + x.prices.reduce((b, c) => b + c, 0), 0);
// Der Sammlerwert hängt am damaligen Preis. Seit Teile und Einbau realistischere Preise
// haben, ist der frühere Mindestanteil von 30 % am Ausbau dafür kein Maß mehr (#305).
ok(sammel === SAMMLUNG.reduce((a, s) => a + Math.round(s.damals * 100), 0), 'Sammlerwert insgesamt ' + sammel);
ok(upgrades >= 60000 && upgrades <= 90000, 'Gesamter Ausbau außerhalb der Preisspanne für die längere Reise ' + upgrades);
const einstieg = SHOP.filter((it) => !it.sammel && shopPrice(it, 0) <= 250);
ok(einstieg.length >= 4, 'Weniger als vier Artikel für höchstens 250 €');
const beimFahren = ['boost', 'vmax', 'akku', 'reifen', 'fahrwerk', 'bremse'];
// 3.399 € nach zehn gemütlichen Minuten in der Vergleichsfahrt vom 24.12.2026.
ok(SHOP.some((it) => beimFahren.includes(it.id) && shopPrice(it, 0) <= 3399), 'Noch keine spürbare erste Stufe nach zehn Minuten');
for (const [id, preis] of Object.entries({ brause: 171, elsa: 120, weste: 90, konfetti: 200 })) {
  ok(shopPrice(SHOP.find((it) => it.id === id), 0) === preis, id + ' hat seinen bisherigen Preis verloren');
}
const sorted = SAMMLUNG.map((s) => s.damals);
ok(sorted.every((v, i) => !i || v >= sorted[i - 1]), 'die Sammlung steht nicht vom günstigsten zum teuersten');

// --- Bilder ------------------------------------------------------------------------------------------------------
ok(SAMMEL_BILDER.length === SAMMLUNG.length && SAMMLUNG.every((s) => SAMMEL_BILDER.includes(s.id)), `Bilder für ${SAMMEL_BILDER.join(', ')}`);
for (const s of SAMMLUNG) {
  const before = { ...calls };
  const cv = node('canvas');
  let fine = false;
  try {
    fine = drawSammel(cv, s.id, true) && drawSammel(cv, s.id, false);
  } catch (e) {
    ok(false, `${s.id}: Bild wirft ${e.message}`);
  }
  ok(fine && cv.width === BILD.w && cv.height === BILD.h, `${s.id}: Bild nicht gezeichnet`);
  ok(calls.fill - before.fill > 15 && calls.bad === 0, `${s.id}: Bild mit ${calls.fill - before.fill} Flächen, ${calls.bad} ungültige Zahlen`);
}
ok(drawSammel(node('canvas'), 'gibtsnicht') === false && drawSammel(null, SAMMLUNG[0].id) === false, 'Bild ohne Stück oder Zeichenfläche');

// --- Vitrine im Shop ----------------------------------------------------------------------------------------------
const menus = Object.create(Menus.prototype);
const shop = (upgradesHave, wallet) => {
  const s = node('div');
  menus.render_shop(s, { wallet, upgrades: upgradesHave, refund: 0 });
  return all(s);
};
{
  const n = shop({ kaktus: 1 }, 100000);
  const vit = n.find((x) => x.classList.contains('vitrine'));
  ok(vit && vit.kids.length === SAMMLUNG.length, `Vitrine mit ${vit && vit.kids.length} Stücken`);
  ok(vit && vit.kids.every((c) => c.kids[0].tag === 'canvas' && c.classList.contains('sammel')), 'Vitrine: ein Stück ohne Bild');
  const head = n.find((x) => x.classList.contains('vitrine-count'));
  ok(head && head.textContent === SAMMLUNG_TEXT.have(1, SAMMLUNG.length), `Zähler: ${head && head.textContent}`);
  const kaktus = vit && vit.kids.find((c) => c.textContent.includes('Sprechender Kaktus'));
  ok(kaktus && kaktus.textContent.includes(SAMMLUNG_TEXT.owned) && !all(kaktus).some((x) => x.tag === 'button'), 'gekaufter Kaktus: kein „In der Sammlung“ oder noch ein Knopf');
  const krawatte = vit && vit.kids.find((c) => c.textContent.includes('Krawatte'));
  ok(krawatte && all(krawatte).some((x) => x.tag === 'button' && /^Kaufen · 4\.200/.test(x.textContent)), `Krawatte: ${krawatte && krawatte.textContent}`);
  // Betrag und Euro-Zeichen bleiben in einer Zeile (Pandamütze: „15“ am Rand, „€“ darunter. Laptop, 31.12.2026, #680)
  const texte = n.filter((x) => x.classList.contains('shop-desc')).map((x) => x.textContent);
  ok(texte.some((t) => t.includes('15\u00a0€')) && !texte.some((t) => /\d €/.test(t)), `Betrag vom Euro-Zeichen getrennt: ${texte.find((t) => /\d €/.test(t))}`);
  // die Upgrades stehen weiter oben im gewohnten Raster, ohne Sammelstücke
  const grid = n.find((x) => x.classList.contains('shop-grid') && !x.classList.contains('vitrine'));
  ok(grid && grid.kids.length === SHOP.length - SAMMLUNG.length && !grid.kids.some((c) => c.classList.contains('sammel')), 'Upgrades und Sammlung vermischt');
}

// Vor der Preisänderung für 450 € gekauft, beim Laden keine Nachzahlung. Der Shop bietet
// nur Stufe zwei an und zieht die Grenze genau beim neuen Preis, auch auf einen Cent genau.
{
  const { parseSave } = await import('../src/save.js');
  const { fmtEuro } = await import('../src/util.js');
  const alt = parseSave(JSON.stringify({ wallet: 4949.99, upgrades: { fahrwerk: 1 } }));
  ok(alt.wallet === 4949.99 && alt.upgrades.fahrwerk === 1, 'Alter Kauf oder Guthaben verändert');
  for (const geld of [alt.wallet, 4950]) {
    const kauf = shop(alt.upgrades, geld).find((c) => c.dataset?.id === 'fahrwerk');
    ok(kauf?.textContent.includes(fmtEuro(4950)) && !!kauf.disabled === (geld < 4950), 'Preis oder Kaufgrenze der zweiten Stufe bei ' + geld);
  }
}

// --- Stufen über der Grenze ---------------------------------------------------------------------------------------
// (Audit 11 R7-M2, 19.12.2026: Kaufen zwei Tabs dieselbe letzte Stufe, steht eine mehr im Spielstand – PRUEFEN.md,
// Grenze der Zeile „Ein Tab schreibt über einen Stand, den er noch nicht kennt“. Der Shop zeigte dann „Höchst-
// geschwindigkeit undefined km/h“, „Wanken und Nicken −undefined %“, „Aktuell: undefined“.) Jeder Artikel auf jeder
// Stufe von 0 bis zwei über der Grenze: kein undefined, NaN oder Infinity im Shop, so viele Punkte wie Stufen, ab der
// letzten Stufe „Ausgebaut“ bzw. „In der Sammlung“ ohne Kauf-Knopf, und der Text darüber wie auf der letzten Stufe.
{
  const top = Math.max(...SHOP.map((x) => x.prices.length));
  for (let k = 0; k <= top + 2; k++) {
    const have = Object.fromEntries(SHOP.map((x) => [x.id, k]));
    const n = shop(have, 100000);
    const items = n.filter((x) => x.classList.contains('shop-item'));
    ok(items.length === SHOP.length, `Stufe ${k}: ${items.length} Artikel`);
    for (const [i, c] of items.entries()) {
      const it = [...SHOP.filter((x) => !x.sammel), ...SHOP.filter((x) => x.sammel)][i];
      const max = it.prices.length;
      const t = c.textContent;
      ok(!/undefined|NaN|Infinity/.test(t), `${it.id} auf Stufe ${k}: „${t}“`);
      const pips = all(c).filter((x) => x.classList.contains('pip'));
      ok(it.sammel || (pips.length === max && pips.filter((x) => x.classList.contains('on')).length === Math.min(k, max)), `${it.id} auf Stufe ${k}: Punkte`);
      const btn = all(c).some((x) => x.tag === 'button');
      ok(k >= max ? !btn && c.classList.contains('maxed') : btn, `${it.id} auf Stufe ${k}: Knopf ${btn}`);
      if (k > max) {
        const last = shop({ [it.id]: max }, 100000).filter((x) => x.classList.contains('shop-item'))[i];
        ok(last && last.textContent === t, `${it.id} auf Stufe ${k}: anders als auf der letzten`);
      }
    }
  }
}

// … und im Spiel (Game.start, data.js upgradeStufen): Mit jeder Stufe eine über der Grenze fährt der Stream wie mit
// der letzten – Wagen, Akku, linke Spur und was der Wischer-Firmware gesagt wird (vorher: „wischt nie“ statt
// Version 12, linke Spur nach 10 % der Pause wieder offen, Boost +80 %); andere Schlüssel bleiben.
{
  const at = (k) => {
    const up = Object.fromEntries(SHOP.map((x) => [x.id, x.prices.length + k]));
    const sim = makeStream({ seed: 3, upgrades: { ...up, megafon: 1 } });
    const g = sim.game;
    const p = g.player;
    let fw = null;
    const ws = g.windshield.setFirmware;
    g.windshield.setFirmware = (l) => (fw = l);
    g.start({ upgrades: { ...up, megafon: 1 }, best: {}, wallet: 0 });
    g.windshield.setFirmware = ws;
    return { up: g.up, fw, left: [g.left.dur, g.left.freq], p: ['vmaxBase', 'accelMul', 'capacity', 'streamDrain', 'latMul', 'wetGrip', 'gripMul', 'firm', 'brakeLevel', 'maxHits'].map((f) => p[f]) };
  };
  const last = at(0);
  for (const k of [1, 3]) {
    const over = at(k);
    for (const x of SHOP) ok(over.up[x.id] === x.prices.length, `Spiel mit ${x.id} ${k} über der Grenze: Stufe ${over.up[x.id]}`);
    ok(over.up.megafon === 1, 'Spiel: ein anderer Schlüssel der Käufe geht verloren');
    ok(JSON.stringify(over.p) === JSON.stringify(last.p) && over.fw === last.fw && JSON.stringify(over.left) === JSON.stringify(last.left),
      `Spiel ${k} über der Grenze: Wagen ${over.p} statt ${last.p}, Wischer ${over.fw} statt ${last.fw}, linke Spur ${over.left} statt ${last.left}`);
  }
}

// --- Chat im Stream ----------------------------------------------------------------------------------------------
const chatLines = (have) => {
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 6, upgrades: have });
  sim.step(15 * 60);
  return sim.log.chat.map((m) => m.text);
};
{
  const lines = SAMMLUNG.flatMap((s) => s.chat).concat(SAMMLUNG_PAAR.chat);
  const none = chatLines({});
  ok(!none.some((t) => lines.includes(t)), 'ohne Sammlung redet der Chat von Sammelstücken');
  const one = chatLines({ pandamuetze: 1 });
  const hits = one.filter((t) => lines.includes(t));
  ok(hits.length === 1 && SAMMLUNG.find((s) => s.id === 'pandamuetze').chat.includes(hits[0]), `mit der Pandamütze: ${JSON.stringify(hits)}`);
}

console.log(fails ? `sammlung-test: ${fails} Fehler (${checks} Prüfungen)` : `sammlung-test: alles gut (${checks} Prüfungen, Sammlung ${sammel} € gegen Upgrades ${upgrades} €)`);
if (fails) process.exit(1);

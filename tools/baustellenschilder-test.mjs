// Baustelle in der echten Welt (Code-Audit 8, Befund TW2, 16.12.2026): Alles, was eine Baustelle bei der Szenerie
// bestellt – Warnschild 1000 m vor dem Anfang, Tempo 80 200 m davor, Baken und Markierung je 100 m, Ende-Schild 20 m
// dahinter –, steht, wenn der Wagen dort vorbeikommt. Vorher prüfte maybeStart nur, dass ab 250 m vor dem Anfang keine
// Gabelung liegt. Fiel eine Tafel auf fremdes Gebiet (Keil an einer Gabelung, Tafel am Rand, Anschlussstelle, Aue einer
// Brücke), baute die Szenerie sie still nicht (placeRequest: r.blocked) oder versteckte sie (buildSlot), und niemand
// fragte danach: Etwa jede fünfte Tafel fehlte, der Spieler fuhr ohne Warnschild, ohne 80 oder ohne Ende-Schild in die
// Gasse. Baken und Markierung fehlten über der Aue einer Brücke und unter den Brücken der Anschlussstellen – geprüft
// wurde das Gebiet am Rand, wo doch nur die Fahrbahn zählt (Teil 2).
// Klasse „bestellt, aber still nicht gebaut“: Jede Bestellung der Baustelle steht beim Vorbeifahren (ein aktives,
// sichtbares Stück mit ihrer Nummer). Blitzer, Brunnen, Elsa und Ü-Wagen fragen blocked(id) und geben dann auf
// (game/parts/ereignisse.js, game/memes.js). Dazu: Die Schilder stehen an ihrem festen Platz vor und hinter der Gasse
// (ausgewichen wird mit der ganzen Baustelle, nicht mit einem Schild), und Baustellen kommen so oft wie vorher (ein
// neuer Versuch erst 400 m weiter, wie nach einer Gabelung, ließe gut jede fünfte ausfallen).
// Geprüft mit der ganzen Welt ohne Grafik (tools/lib/xxlwelt.mjs) und der echten Baustelle (game/baustelle.js) mit einem
// Spiel, das nur hat, was sie braucht, auf Fahrten zu Zielen in Deutschland (fester Zufall je Keim). Zwischen den
// Baustellen fährt die Welt ohne Bild (advance), über jede Baustelle in Schritten von 10 m.
//   node tools/baustellenschilder-test.mjs
import { makeWorld, ziele } from './lib/xxlwelt.mjs';

const { Baustelle, BAUSTELLE } = await import('../src/game/baustelle.js');
const { BAU_LEN } = await import('../src/world/baustelle-plan.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  } else console.log('ok: ' + msg);
}

const KEIME = [1, 2, 3, 4, 5, 6, 7, 8];
const KM = 120;
const BAU_TYPEN = new Set(['bauSchild', 'speed', 'baken', 'bauLeit']);
const W = makeWorld({ traffic: false, gegen: false });
const stats = { baustellen: 0, bestellt: 0, fehlt: 0, schilder: 0, schilderFehlen: 0 };
const fehlt = [];
const verrueckt = [];
const art = (r) => r.type + (r.data && r.data.limit === 'ende' ? ':ende' : '') + (r.type === 'baken' || r.type === 'bauLeit' ? ':' + r.data.k : '');
/** Steht die Bestellung r (ein aktives, sichtbares Stück der Szenerie mit ihrer Nummer)? */
const steht = (r) => {
  for (const pool of W.scenery.pools.values()) for (const o of pool) if (o.userData.active && o.visible && o.userData.requestId === r.id) return true;
  return false;
};

for (const keim of KEIME) {
  W.start();
  const T = W.xxl.trip;
  const next = ziele(keim);
  T.setTarget(next(), true);
  const p = W.p;
  // (wagenSeite: die Seite am Wagen wie Player.wagenSeite im Rechtsverkehr)
  Object.assign(p, { damage: { scrape() {} }, wagenSeite: (z) => z, w: 1.9, limits: { left: -7.8, right: 10 }, setLimits(l) { this.limits = { ...this.limits, ...l }; } });
  const noop = () => {};
  const g = {
    audio: { scrape: noop }, fx: { shake: noop }, eco: { cheer: noop }, ui: { toast: noop }, studio: { praise: noop },
    player: p, offAutobahn: false, world: { trip: () => T }, left: null, traffic: { work: null, passive: false }, tv: null, blitzer: null,
    navi: null, landmark: null, scenery: W.scenery, S: { blitzer: 0, landmark: 0, elefant: 0 }, t: 0,
    // (die Rempler des Streams wie Game.stats: Die Baustelle merkt sich beim Einfahren, wie viele es schon gab – R46-W1)
    stats: { crashes: 0 },
    say: noop, sayFrisch: () => true, later: noop, burst: noop, chat: noop, chatLine: (x) => String(x), onMood: noop, thrill: noop,
  };
  const bau = new Baustelle(g);
  bau.reset(keim);
  const offen = [];
  while (p.s < KM * 1000) {
    // bis kurz vor die nächste Baustelle ohne Bild (die Welt baut danach einmal neu)
    if (!bau.zone && !offen.length && bau.next - 300 > p.s) {
      W.xxl.advance(p, Math.min(bau.next - 300, KM * 1000) - p.s, 20);
      if (T.visited.length && T.target < 0) T.setTarget(next(), true);
      continue;
    }
    W.step(10, 30);
    const v = W.xxl.view;
    g.offAutobahn = !v || v.role !== 'cur';
    g.t = W.t;
    const vorher = W.scenery.requests.length;
    const hatte = bau.zone;
    bau.update();
    if (!hatte && bau.zone) {
      stats.baustellen++;
      const s0 = bau.zone.s0;
      const neu = W.scenery.requests.slice(vorher).filter((r) => BAU_TYPEN.has(r.type));
      for (const r of neu) offen.push({ r, s0 });
      // die Schilder an ihrem Platz: Warnschild sign, Tempo 80 limit vor dem Anfang, Ende-Schild 20 m hinter der Gasse
      const lage = (type, ende) => neu.filter((r) => r.type === type && (r.data.limit === 'ende') === ende).map((r) => Math.round(r.s - s0)).join(',');
      const ist = [lage('bauSchild', false), lage('speed', false), lage('speed', true)].join(' / ');
      const soll = [-BAUSTELLE.sign, -BAUSTELLE.limit, BAU_LEN + 20].join(' / ');
      if (ist !== soll && verrueckt.length < 6) verrueckt.push(`Keim ${keim}, Baustelle bei ${(s0 / 1000).toFixed(2)} km: ${ist} statt ${soll}`);
    }
    // am Stück vorbei (der Abschnitt mit seinem Anfang steht dann sicher): steht es?
    for (let i = offen.length - 1; i >= 0; i--) {
      const { r, s0 } = offen[i];
      if (g.offAutobahn) {
        offen.splice(i, 1); // (die Fahrt hat die Autobahn verlassen: Die Baustelle ist vergessen, drop)
        continue;
      }
      if (p.s < r.s + 1) continue;
      offen.splice(i, 1);
      stats.bestellt++;
      const tafel = r.type === 'bauSchild' || r.type === 'speed';
      if (tafel) stats.schilder++;
      if (steht(r)) continue;
      stats.fehlt++;
      if (tafel) stats.schilderFehlen++;
      if (fehlt.length < 12) fehlt.push(`Keim ${keim}, Baustelle bei ${(s0 / 1000).toFixed(2)} km: ${art(r)} bei u = ${Math.round(r.s - s0)} m fehlt${r.blocked ? ' (blockiert)' : ''}`);
    }
    if (T.visited.length && T.target < 0) T.setTarget(next(), true);
  }
}
console.log(`${KEIME.length} Fahrten × ${KM} km: ${stats.baustellen} Baustellen, ${stats.bestellt} Bestellungen beim Vorbeifahren geprüft (${stats.schilder} Tafeln)`);
// (vorher 54 auf diesen Fahrten, mit Lücken; mit einem neuen Versuch erst 400 m weiter, wie nach einer Gabelung, wären
// es 42)
ok(stats.baustellen >= 48 && stats.schilder >= 3 * 48, `Baustellen so oft wie vorher (${stats.baustellen}, mit ${stats.schilder} Tafeln; vorher 54)`);
ok(!verrueckt.length, `Schilder an ihrem Platz vor und hinter der Gasse${verrueckt.length ? ':\n  ' + verrueckt.join('\n  ') : ''}`);
ok(stats.fehlt === 0, `jede Bestellung der Baustelle steht beim Vorbeifahren: ${stats.fehlt} fehlen, davon ${stats.schilderFehlen} Tafeln${fehlt.length ? '\n  ' + fehlt.join('\n  ') : ''}`);

// 2) Baken und Markierung liegen auf der Fahrbahn: Sie stehen auch dort, wo das Gebiet am Rand bei x = 0 fremd ist –
//    über der Aue einer Brücke, unter der Brücke einer Anschlussstelle. Jede solche Stelle der Fahrten: bestellen,
//    gleich gesetzt (der Abschnitt steht schon) und nach dem Neubau des Abschnitts (buildSlot prüft noch einmal) da?
const stellen = { Brücke: 0, Anschlussstelle: 0 };
const fehltDort = [];
const stehtId = (id) => {
  for (const pool of W.scenery.pools.values()) for (const o of pool) if (o.userData.active && o.visible && o.userData.requestId === id) return true;
  return false;
};
for (const keim of [1, 2]) {
  W.start();
  const T = W.xxl.trip;
  const next = ziele(keim);
  T.setTarget(next(), true);
  const p = W.p;
  const gesehen = new Set();
  while (p.s < 40e3) {
    W.xxl.advance(p, 800, 20);
    if (T.visited.length && T.target < 0) T.setTarget(next(), true);
    W.step(10, 30);
    const v = W.xxl.view;
    if (!v || v.role !== 'cur') continue;
    const hier = [];
    for (const b of W.xxl.viewBridges) for (const s of [b.c0, b.sc, b.c1]) hier.push(['Brücke', s]);
    for (const a of W.xxl.anschluesse.list) hier.push(['Anschlussstelle', a.sc]);
    for (const [wo, s] of hier) {
      const key = wo + Math.round(s);
      if (gesehen.has(key) || s < p.s + 200 || s > p.s + 1400 || !W.xxl.sceneryKeepOut(0, s)) continue;
      gesehen.add(key);
      stellen[wo]++;
      const ids = [W.scenery.request('baken', s, { k: 3, geraet: 'bake' }), W.scenery.request('bauLeit', s, { k: 3, phase: 0, stil: 'gelb' })];
      const gleich = ids.map(stehtId);
      W.scenery.invalidate(Math.floor(s / 100) * 100);
      W.step(1, 30);
      const neu = ids.map(stehtId);
      if (!gleich.every(Boolean) || !neu.every(Boolean)) {
        if (fehltDort.length < 8) fehltDort.push(`Keim ${keim}, ${wo} bei ${(s / 1000).toFixed(3)} km: Baken ${gleich[0] ? '' : 'nicht '}gesetzt, ${neu[0] ? '' : 'nicht '}neu gebaut, Markierung ${gleich[1] ? '' : 'nicht '}gesetzt, ${neu[1] ? '' : 'nicht '}neu gebaut`);
        else fehltDort.push('');
      }
    }
  }
}
console.log(`Stellen mit fremdem Gebiet bei x = 0: ${stellen.Brücke} an Brücken, ${stellen.Anschlussstelle} an Anschlussstellen`);
ok(stellen.Brücke >= 5 && stellen.Anschlussstelle >= 5, `genug Stellen an Brücken (${stellen.Brücke}) und Anschlussstellen (${stellen.Anschlussstelle}) gesehen`);
ok(!fehltDort.length, `Baken und Markierung stehen auf der Fahrbahn über Brücken und unter Anschlussstellen: ${fehltDort.length} Stellen ohne${fehltDort.length ? '\n  ' + fehltDort.filter(Boolean).join('\n  ') : ''}`);

console.log(fails ? `${checks} Prüfungen, ${fails} FEHLER` : `${checks} Prüfungen, alles in Ordnung`);
process.exit(fails ? 1 : 0);

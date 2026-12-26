// Nach 20 verschiedenen Startorten zählt der Speicher. Die ersten fünf Orte, der Ladepark und die sechs besonderen
// Szenen liefern außerdem die Bildzeiten. Dieselbe Abfolge gilt beim Fahren und beim Einlesen der Messung.
const orte = ['Erlensee', 'Frankfurt am Main', 'Köln', 'Hamburg', 'Torfhaus', 'Erfurt', 'Dresden', 'Bremen', 'Magdeburg', 'Schwangau', 'Berlin', 'Düsseldorf', 'Mainz', 'Wien', 'Gifhorn', 'Kassel', 'Wurzen', 'Wolfsburg', 'Leipzig', 'Hanau'];
const extras = ['Wald', 'Felder', 'Nacht', 'Regen', 'Baustelle', 'BrunnenTV'];
export const HALTE = [
  { name: 'Ladepark' },
  ...orte.map((ort, i) => ({ name: ort, ort, nurSpeicher: i >= 5 })),
  ...extras.map((name) => ({ name })),
];
export const LETZTER_ORT = orte.at(-1);

// Im Prüfbrowser ausgeführt. Erster Ort nach dem Start, dann wieder den gleichen Ort für unterschiedliche Bedingungen.
export function stelle([name, ort]) {
  const { game: g, welt, xxl, orte } = __MA;
  const p = g.player;
  const schritt = (bilder) => {
    window.__UHR.vor((bilder * 1000) / 30);
    __MA.step(bilder / 30, 1 / 30, false);
  };
  if (name === 'Ladepark') return [__MA.state, orte[__MA.trip.section.place].name];
  if (__MA.state !== 'drive') throw Error('Keine Fahrt vor ' + name);
  const i = orte.findIndex((z) => z.name === ort);
  if (i < 0) throw Error('Ort fehlt ' + ort);
  g.bau.reset(17);
  g.bau.next = Infinity;
  g.traffic.work = null;
  g.clock = name === 'Nacht' ? 1380 : 600;
  g.endless = true;
  g.T.bid = 999;
  g.player.maxHits = 1e6;
  __MA.rain(name === 'Regen' ? 1 : 0);
  welt.towns.uhr = g.clock;
  welt.reset(orte[i].node, i);
  // welt.reset legt eine neue Fahrt an. Kurs und Navi kennen sonst noch den alten Startort.
  // Wie in xxlStart beides vor dem ersten Sprung verbinden. Das Spiel hält die Referenz auf sein Navi.
  __MA.course.drive(__MA.course.inst, welt.trip, null);
  const { nav } = __MA.menus.h.dataFor('karte');
  Object.assign(nav, new nav.constructor(welt.trip));
  welt.arrival.hold = true;
  p.s = 0;
  p.v = p.speed = 0;
  p.x = welt.trip.x;
  xxl.auto = false;
  xxl.warp(0);
  const T = welt.trip;
  if (T.section.place !== i || T.section.kind !== 'stadt') throw Error('Start in ' + ort + ' verfehlt');
  if (['Wald', 'Felder', 'Baustelle'].includes(name)) {
    xxl.target('Petersberg');
    xxl.warp({ Wald: 1160, Felder: 7650, Baustelle: 11850 }[name]);
    if (T.section.kind !== 'ab') throw Error('Autobahn verfehlt');
    if (name === 'Baustelle') {
      g.landmark = null;
      g.blitzer = null;
      schritt(3);
      g.bau.next = 0;
      g.bau.maybeStart();
      if (!g.bau.zone) throw Error('Keine Baustelle bei ' + p.s + ' nächster Versuch ' + g.bau.next);
      const weg = g.bau.zone.s0 - p.s - 50;
      // warp setzt die Szenerie zurück und nähme die Baken mit. Die Fahrt bis zur Baustelle daher simulieren.
      xxl.auto = true;
      for (let k = 0; k < 1500 && g.bau.zone && p.s < g.bau.zone.s0 - 50; k++) {
        p.speed = p.v = 30;
        schritt(1);
      }
      if (!g.bau.zone || Math.abs(g.bau.zone.s0 - p.s - 50) > 2) throw Error('Baustelle verpasst ' + weg);
    } else {
      const beide = [-1, 1].map((s) => welt.sceneryCover(p.s, s));
      if (!beide.every((b) => b === (name === 'Wald' ? 'wald' : 'feld'))) throw Error(name + ' verfehlt ' + beide);
    }
  } else if (name === 'BrunnenTV') {
    xxl.zustand({ force: 'an' });
    xxl.target('Gelnhausen');
    const ziel = T.target;
    for (let k = 0; k < 9; k++) {
      if (!xxl.warpTo('spot', 60, 40000)) break;
      if (T.section.place === ziel) break;
      xxl.warp(2);
    }
    if (T.section.place !== ziel) throw Error('Gelnhausen verfehlt');
    xxl.auto = true;
    for (let k = 0; k < 1800 && !__MA.tv.on; k++) schritt(1);
    if (!__MA.tv.on) throw Error('Kein BrunnenTV');
  }
  g.clock = name === 'Nacht' ? 1380 : 600;
  schritt(6);
  return [name, T.section.kind, Math.round(p.s), __MA.tv.on, __MA.save.settings.quality];
}

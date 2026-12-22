// Prüft das Tempolimit des Mittelbildschirms gegen die Tempo-Schilder der Welt, ohne Grafik: das echte Spiel (Game) auf
// der echten Fahrt mit dem braven Fahrer von tools/stream-sim.mjs, in jedem Bild.
// node tools/tempolimit-test.mjs
// Die Regel: Was der Bildschirm im roten Rund zeigt (Game.screenState().limit, in km/h wie der Tacho), sagt das Schild,
// an dem der Wagen zuletzt vorbeikam. Jedes Tempo-Schild, das das Spiel in die Welt bestellt (scenery.request('speed',
// s, { limit, art }): die 120 der Blitzer-Zone, die 80 der Baustelle und was künftig dazukommt), gilt ab seiner Stelle:
// - ab einer Zahl zeigt der Bildschirm dieselbe (in Großbritannien und den USA steht auf dem Schild mph:
//   world/tempo-land.js tempoZahl),
// - ab dem Ende-Schild und wo keins steht, das Limit der Straße (p.limits.posted: Ort, Rampe, Landstraße; auf der
//   Autobahn keins).
// (Audit 8, Befund N3, 16.12.2026: Die Baustelle stellte „80“ und ihr Ende-Schild auf, der Bildschirm zeigte dazwischen
// kein Limit – die Blitzer-Zone kannte er.)
// Vier Streams (zweimal ab Erlensee, ab London und ab Chicago: Schilder in km/h und in mph), je 20 Minuten. Die Lage
// gebaut statt gesucht (PRUEFEN.md „Zufall“): Steht keine Zone, dürfen die nächste Baustelle und der nächste Blitzer
// sofort kommen – sobald die Straße sie lässt und nach den Regeln des Spiels (nie beide zugleich).
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { startNode, startPlace } from '../src/game/starts.js';
import { tempoZahl } from '../src/world/tempo-land.js';
import { BAUSTELLE } from '../src/game/baustelle.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}

const zeig = (x) => (x === null || x === undefined ? '–' : String(x));

/**
 * Ein Stream ab start (Saat seed, Fahrer driver), minuten lang, Bild für Bild: Was zeigt der Bildschirm (limitVon(g),
 * sonst Game.screenState), und welches Schild hat der Wagen zuletzt passiert? Liefert, wie oft beides nicht passt (mit
 * Beispielen), und die Schilder mit Zahl, an denen er vorbeikam (je Besteller; die in mph extra).
 */
function fahre(start, seed, driver, minuten, limitVon = (g) => g.screenState().limit) {
  const S = makeStream({ driver, seed, endless: true, start: startNode(start), place: startPlace(start) });
  const g = S.game;
  const p = g.player;
  // die Tempo-Schilder, die das Spiel bestellt, und wer sie bestellt hat
  let schilder = [];
  const request = g.scenery.request;
  g.scenery.request = (type, s, data) => {
    if (type === 'speed') schilder.push({ s, limit: data.limit, art: data.art, wer: g.blitzer ? 'Blitzer' : g.bau.zone ? 'Baustelle' : 'unbekannt' });
    return request(type, s, data);
  };
  let weg = false;
  const r = { was: '', falsch: 0, bilder: 0, beispiele: [], passiert: { Baustelle: new Set(), Blitzer: new Set(), unbekannt: new Set() }, mph: new Set() };
  // (und bis zu 20 Minuten länger, bis der Wagen an einer Baustelle vorbeikam: Ob er in sechs Minuten auf die Autobahn
  // und bis zu ihr kommt, hängt an den Zielen; in den Gegenproben waren es in drei Läufen eine, zwei und zwei, 22.12.2026)
  const lang = (i) => i < minuten * 60 * 30 || (!r.passiert.Baustelle.size && i < (minuten + 20) * 60 * 30);
  for (let i = 0; lang(i) && !g.over; i++) {
    if (!g.bau.zone && !g.blitzer) {
      g.bau.next = Math.min(g.bau.next, p.s);
      g.S.blitzer = Math.min(g.S.blitzer, p.s);
    }
    S.step(S.DT);
    // (abseits der Autobahn stehen ihre Schilder nicht mehr am Weg – Blitzer und Baustelle vergessen sie dann auch)
    if (g.offAutobahn && !weg) schilder = [];
    weg = g.offAutobahn;
    let cur = null;
    for (const x of schilder) if (x.s < p.s && (!cur || x.s > cur.s)) cur = x;
    const limit = limitVon(g);
    const strasse = p.limits.posted || null;
    const zahl = cur && cur.limit !== 'ende';
    const passt = zahl ? Number.isFinite(limit) && tempoZahl(limit, cur.art) === cur.limit : limit === strasse;
    r.bilder++;
    if (zahl) {
      r.passiert[cur.wer].add(cur.s);
      if (tempoZahl(120, cur.art) !== 120) r.mph.add(cur.s);
    }
    if (!passt) {
      r.falsch++;
      if (r.beispiele.length < 4) {
        const schild = cur ? `${cur.wer} „${cur.limit}“${cur.art === 'eu' ? '' : ' (' + cur.art + ')'} bei ${cur.s.toFixed(0)} m` : 'keins';
        r.beispiele.push(`s=${p.s.toFixed(0)} m: zuletzt passiertes Schild ${schild}, Bildschirm ${zeig(limit)}, Straße ${zeig(strasse)}`);
      }
    }
  }
  r.was = `${start} (Saat ${seed}, ${(p.s / 1000).toFixed(1)} km)`;
  return r;
}

const gesamt = { Baustelle: 0, Blitzer: 0, mph: 0, bilder: 0 };
for (const [start, seed, driver] of [['Erlensee', 3, DRIVERS.mittel], ['Erlensee', 7, DRIVERS.zuegig], ['London', 4, DRIVERS.zuegig], ['Chicago', 5, DRIVERS.mittel]]) {
  const r = fahre(start, seed, driver, 20);
  ok(r.falsch === 0, `${r.was}: In ${r.falsch} von ${r.bilder} Bildern zeigt der Mittelbildschirm ein anderes Tempolimit als das Schild, an dem der Wagen zuletzt vorbeikam:\n  ${r.beispiele.join('\n  ')}`);
  ok(r.passiert.unbekannt.size === 0, `${r.was}: Tempo-Schilder, die weder Blitzer noch Baustelle bestellt hat (${[...r.passiert.unbekannt].map((s) => s.toFixed(0)).join(', ')} m) – der Prüfstand kennt sie nicht`);
  // (gemessen am 16.12.2026, auch mit verschobenem Zufall RUETTEL=1 bis 3: 2 bis 7 Baustellen je Stream)
  ok(r.passiert.Baustelle.size >= 1, `${r.was}: keine Baustelle durchfahren – der Prüfstand sieht zu wenig`);
  gesamt.Baustelle += r.passiert.Baustelle.size;
  gesamt.Blitzer += r.passiert.Blitzer.size;
  gesamt.mph += r.mph.size;
  gesamt.bilder += r.bilder;
}
// (gemessen wie oben: zusammen 15 bis 18 Baustellen, 17 bis 23 Blitzer-Zonen – fast alle ab London und Chicago, wo die
// Autobahn lange ohne Ausfahrt ist –, 25 bis 35 Schilder in mph)
ok(gesamt.Baustelle >= 8 && gesamt.Blitzer >= 6 && gesamt.mph >= 10, `nur ${gesamt.Baustelle} Baustellen, ${gesamt.Blitzer} Blitzer-Zonen und ${gesamt.mph} Schilder in mph durchfahren – der Prüfstand sieht zu wenig`);

// Grenzen (Audit 11, Befund R5-A1, 19.12.2026): Baustelle und Blitzer-Zone bestellen ihre Teile bis 2,1 km voraus – liegt
// dazwischen eine Landesgrenze, stand alles im Stil des Lands, in dem der Wagen beim Bestellen war (Singen → Schaffhausen:
// die Baustelle in der Schweiz mit deutschen gelben Linien; Kopenhagen → Malmö: das Ende der 120 in Schweden ohne den
// gelben Grund). Die Klasse: Jedes Teil, das nach Land aussieht (Tempo-Schild, Warnschild, Baken, Markierung), sieht aus
// wie das Land, in dem der Wagen ist, wenn er dort vorbeikommt (trip.country). Fahrten über Grenzen, an denen sich
// Schilder oder Baustellen unterscheiden, Baustellen und Blitzer so oft die Straße sie lässt; gezählt wird, wie viele
// Teile hinter der Grenze stehen, die vor ihr bestellt wurden (sonst sähe der Prüfstand die Klasse nicht).
const { tempoArt } = await import('../src/world/tempo-land.js');
const { bauStilName, bauGeraet, bauSchildArt } = await import('../src/world/baustelle-plan.js');
const { places } = await import('../src/map/graph.js');
const STIL = {
  speed: (d, cc) => d.art === tempoArt(cc),
  bauLeit: (d, cc) => d.stil === bauStilName(cc),
  baken: (d, cc) => (d.geraet || 'bake') === bauGeraet(cc),
  bauSchild: (d, cc) => d.schild === bauSchildArt(cc),
};
const grenze = { teile: 0, drueben: 0, falsch: [], land: 0 };
for (const [von, nach, seed] of [['Singen (Hohentwiel)', 'Zürich', 3], ['Kopenhagen', 'Malmö', 3], ['Dresden', 'Prag', 5], ['Passau', 'Wien', 4], ['Görlitz', 'Krakau', 6]]) {
  const key = places.find((q) => q.name === von).key;
  const ziel = places.find((q) => q.name === nach);
  const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true, start: startNode(key), place: startPlace(key) });
  const g = S.game;
  const p = g.player;
  const T = S.trip;
  const offen = [];
  const request = g.scenery.request;
  g.scenery.request = (type, s, data) => {
    if (STIL[type]) offen.push({ type, s, data, hier: T.country });
    return request(type, s, data);
  };
  const laender = new Set([T.country]);
  // (das Ziel steht fest: jedes Gebot des Chats wird gleich wieder überboten)
  g.navi.overbid(p.s, 'Prüfstand', 10, { place: ziel.i, name: ziel.name });
  for (let i = 0; i < 30 * 60 * 25 && !g.over && !g.navi.arrived; i++) {
    if (g.navi.target?.place !== ziel.i) g.navi.overbid(p.s, 'Prüfstand', 10, { place: ziel.i, name: ziel.name });
    if (!g.bau.zone && !g.blitzer) {
      g.bau.next = Math.min(g.bau.next, p.s);
      g.S.blitzer = Math.min(g.S.blitzer, p.s);
    }
    S.step(S.DT);
    laender.add(T.country);
    if (T.countryAt(T.s) !== T.country) grenze.land++;
    if (g.offAutobahn) offen.length = 0;
    for (let k = offen.length - 1; k >= 0; k--) {
      const o = offen[k];
      if (o.s > p.s) continue;
      offen.splice(k, 1);
      grenze.teile++;
      if (o.hier !== T.country) grenze.drueben++;
      if (!STIL[o.type](o.data, T.country) && grenze.falsch.length < 6) grenze.falsch.push(`${von} → ${nach}: ${o.type} bei ${o.s.toFixed(0)} m (bestellt in ${o.hier}) steht in ${T.country}: ${JSON.stringify(o.data)}`);
    }
  }
  ok(laender.has(ziel.cc), `${von} → ${nach}: die Fahrt kommt nie nach ${ziel.cc} (${[...laender].join(', ')}) – der Prüfstand sieht keine Grenze`);
}
ok(!grenze.falsch.length, `Teile der Baustelle oder Blitzer-Zone im Stil eines anderen Lands als dem, in dem sie stehen:\n  ${grenze.falsch.join('\n  ')}`);
ok(grenze.land === 0, `trip.countryAt an der Stelle des Wagens ist in ${grenze.land} Bildern nicht trip.country`);
// (gemessen am 19.12.2026: 237 Teile, 40 davon hinter der Grenze bestellt)
ok(grenze.teile >= 60 && grenze.drueben >= 10, `an den Grenzen nur ${grenze.teile} Teile, ${grenze.drueben} davon hinter der Grenze – der Prüfstand sieht zu wenig`);

// Kurven (Audit 11, Befund A-F2, 19.12.2026): Nicht nur Baustelle und Blitzer-Zone zeigen ein Tempo, auch die
// Empfehlung unter dem Gefahrzeichen vor engen Autobahnkurven (world/kit/curvesigns.js, 100 bzw. 80 km/h). Sie stand
// überall als europäischer roter Ring mit „100“/„80“ – in Großbritannien „100“ neben dem „50“ (mph) einer Baustelle.
// Die Klasse: Jedes Schild mit einer Zahl für das Tempo zeigt sie in Art und Einheit des Lands, in dem es steht. Die
// Tempo-Schilder der Baustelle und der Blitzer-Zone prüfen die Abschnitte oben (scenery.request('speed')); hier die
// Kurvenschilder, gelegt wie in main.js (land: trip.countryAt) auf Fahrten mit Kurs aus der Karte, geprüft, wenn der
// Wagen an ihnen vorbeikommt: Art des Lands, in dem er dann ist (trip.country), Zahl tempoZahl in deren Einheit.
// SPEED_SCHILDER: alle Arten von Schildern mit Tempo – kommt eine dazu, gehört sie hierher und in diese Liste.
const SPEED_SCHILDER = ['Baustelle (scenery speed)', 'Blitzer-Zone (scenery speed)', 'Kurvenschild (curvesigns ADVICE)'];
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) };
const { Group } = await import('three');
const G = await import('../src/map/graph.js');
const shapes = await import('../src/map/shapes.js');
const { sectionWater } = await import('../src/map/crossings.js');
const { Trip, J } = await import('../src/game/trip.js');
const { Course, MapPlanner } = await import('../src/game/course.js');
const { curveTable } = await import('../src/curve.js');
const { CurveSigns, ADVICE } = await import('../src/world/kit/curvesigns.js');
const { TEMPO_ARTEN } = await import('../src/world/tempo-land.js');
ok(TEMPO_ARTEN.every((art) => ADVICE.has(art + 100) && ADVICE.has(art + 80)), `curvesigns.js: nicht für jede Art des Lands (${TEMPO_ARTEN.join(', ')}) eine Scheibe 100 und 80`);
const kurven = { n: 0, arten: {}, falsch: [] };
/** Fahrt von → nach (Trip und Kurs wie die Welt, Spur wie course-test naviDrive), Kurvenschilder wie in main.js. */
function kurvenFahrt(von, nach, land = (trip) => (s, path) => trip.countryAt(s, path || undefined)) {
  const key = places.find((q) => q.name === von).key;
  const ziel = places.findIndex((q) => q.name === nach);
  const trip = new Trip({ start: startNode(key), place: startPlace(key) });
  trip.setTarget(ziel);
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
  const signs = new CurveSigns(new Group(), { land: land(trip) });
  const gelegt = new Map();
  const vorbei = new Set();
  const laender = new Set();
  const choice = new Map();
  let x = J.L0;
  for (let k = 0; k < 100000; k++) {
    const s = trip.s + 4;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) {
        if (!choice.has(f)) choice.set(f, trip.planFor(f) === 'exit');
        x = choice.get(f) ? J.L0 : 5.625;
      } else if (s - sec.s0 > 300) x = 5.625;
    } else x = J.L0;
    const p0 = trip.profile(s);
    x = Math.min(Math.max(x, p0.xmin), p0.xmax);
    if (trip.update(s, x).some((e) => e.type === 'arrive' && e.place === ziel)) break;
    laender.add(trip.country);
    course.fill(trip, s, curveTable, 4 / 36);
    signs.update(course, s);
    for (let i = 0; i < signs.n; i++) {
      const id = `${signs.sAt[i].toFixed(1)}|${signs.x[i].toFixed(1)}`;
      if (!signs.adv[i] || signs.st[i] !== 1 || vorbei.has(id)) continue;
      gelegt.set(id, { at: signs.sAt[i], kmh: signs.adv[i], a: ADVICE.get(signs.advKey[i]), path: signs.path[i] });
    }
    for (const [id, o] of gelegt) {
      if (o.at > s) continue;
      gelegt.delete(id);
      vorbei.add(id);
      if (o.path !== trip.cur) continue; // stand auf einem Zweig, den der Wagen nicht nahm
      kurven.n++;
      kurven.arten[o.a.art] = (kurven.arten[o.a.art] || 0) + 1;
      const art = tempoArt(trip.country);
      if ((o.a.art !== art || o.a.zahl !== tempoZahl(o.kmh, art)) && kurven.falsch.length < 6) kurven.falsch.push(`${von} → ${nach}: Kurvenschild „${o.a.zahl}“ (${o.a.art}) bei ${o.at.toFixed(0)} m steht in ${trip.country} (dort ${art}, ${tempoZahl(o.kmh, art)})`);
    }
  }
  ok(laender.has(places[ziel].cc), `Kurven ${von} → ${nach}: die Fahrt kommt nie nach ${places[ziel].cc} (${[...laender].join(', ')})`);
}
// (Großbritannien, USA, Japan; über die Grenzen Schweden–Norwegen, Finnland–Schweden–Norwegen und USA–Kanada)
for (const [von, nach] of [['London', 'Perth (Schottland)'], ['Chicago', 'Detroit'], ['Tokio', 'Osaka'], ['Stockholm', 'Trondheim'], ['Lappland', 'Trondheim'], ['Portland', 'Vancouver']]) kurvenFahrt(von, nach);
ok(!kurven.falsch.length, `Tempo-Empfehlungen vor Kurven im Stil eines anderen Lands als dem, in dem sie stehen:\n  ${kurven.falsch.join('\n  ')}`);
// (gemessen am 19.12.2026: 42 Schilder – eu 4, gb 4, us 12, jp 2, gelb 20)
ok(kurven.n >= 30 && ['eu', 'gb', 'us', 'jp', 'gelb'].every((a) => kurven.arten[a] >= 2), `Kurvenschilder: nur ${kurven.n} passiert (${JSON.stringify(kurven.arten)}) – der Prüfstand sieht zu wenig`);

// Gegenproben: Die Regel schlägt an, wenn der Bildschirm die Baustelle nicht kennt (wie bis 16.12.2026) oder ihre 80
// woanders zeigt als zwischen ihren Schildern (hier: von dort, wo der Autopilot bremst, bis zur letzten Bake)
const gegen = [
  ['ohne Baustelle', (g) => (g.blitzer && g.player.s > g.blitzer.limitS && g.player.s < g.blitzer.endS ? 120 : g.player.limits.posted || null)],
  ['80 vom Bremspunkt bis zur letzten Bake', (g) => (g.bau.zoneLimit(g.player.s) < Infinity ? BAUSTELLE.zone : g.screenState().limit)],
];
const angeschlagen = [];
for (const [wie, limitVon] of gegen) {
  const r = fahre('Erlensee', 3, DRIVERS.mittel, 6, limitVon);
  ok(r.passiert.Baustelle.size >= 1 && r.falsch > 0, `Gegenprobe (${wie}): Die Regel schlägt nicht an (${r.falsch} von ${r.bilder} Bildern, ${r.passiert.Baustelle.size} Baustellen)`);
  angeschlagen.push(`${wie}: ${r.falsch} Bilder`);
}

if (fails) {
  console.error(`tempolimit-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(
  `tempolimit-test: ok (${checks} Prüfungen: in ${gesamt.bilder} Bildern zeigt der Mittelbildschirm das Limit des zuletzt passierten Schilds – ${gesamt.Baustelle} Baustellen, ${gesamt.Blitzer} Blitzer-Zonen, ${gesamt.mph} Schilder in mph; Grenzen: ${grenze.teile} Teile, ${grenze.drueben} hinter der Grenze bestellt; Kurvenschilder: ${kurven.n} (${Object.entries(kurven.arten).map(([a, n]) => `${a} ${n}`).join(', ')}); Schilder mit Tempo: ${SPEED_SCHILDER.length}; Gegenproben ${angeschlagen.join(', ')})`,
);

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
  for (let i = 0; i < minuten * 60 * 30 && !g.over; i++) {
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
  `tempolimit-test: ok (${checks} Prüfungen: in ${gesamt.bilder} Bildern zeigt der Mittelbildschirm das Limit des zuletzt passierten Schilds – ${gesamt.Baustelle} Baustellen, ${gesamt.Blitzer} Blitzer-Zonen, ${gesamt.mph} Schilder in mph; Gegenproben ${angeschlagen.join(', ')})`,
);

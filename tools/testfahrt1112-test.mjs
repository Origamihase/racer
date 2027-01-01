// Testfahrt des Besitzers vom 11.12.2026, ohne Grafik: node tools/testfahrt1112-test.mjs
// 1. Autobahnschilder im Navi blinkten: placeLabels (map/mapview.js) übersprang ein Schild (eine einzige Stelle) im Bild
//    nach dem, in dem es stand – jedes zweite Bild fehlte es. Hier: ein Schild und ein Name bleiben über viele Bilder stehen.
// 2. „Ich höre oft eine Polizeisirene, aber sehe keine Polizei“: Das Martinshorn klingt hinten erst in Sichtweite
//    (SIRENE.behind), die Polizei fährt schneller als der Wagen, auch wenn er rast.
// 3. „Die Schatten flimmern“: Die weichen Schattenkanten werden ohne Rauschen nach Bildpunkten gerechnet (sky.js).
// 4. Grünes Flackern (Frosch): weiche Wellen statt Stroboskop, und der Rand erklärt es beim ersten Mal.
// 5. „Es hupt – aber wer hupt?“: Die gekaufte Hupe und das Hupkonzert nennen sich am Rand.
// 6. Taste L neben der Säule: Auch in langsamer Fahrt lädt sie dort (chargeSpot mit press), statt einen fernen Stopp
//    einzuplanen; laden2-test prüft das an der Säule in Hanau mit dem ganzen Spiel.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { placeLabels } from '../src/map/mapview.js';
import { Game, SIRENE, sirenAt } from '../src/game/game.js';
import { buehne, LANE } from './lib/verkehrslabor.mjs';
import { Arrival, POST_ZONE, BRAKE_PLAN } from '../src/world/xxl/plan.js';
import { POST } from '../src/map/parks.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('FEHLER: ' + msg);
  }
};
const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

// --- 1. Beschriftung bleibt stehen -----------------------------------------------------------------------------------
{
  const view = { w: 640, h: 400, toScreen: (x, y, o) => ((o[0] = x), (o[1] = y), o) };
  const cands = [
    { x: 300, y: 200, w: 40, h: 24, r: 0, key: 's1', imp: 6.5 },
    { x: 100, y: 120, w: 80, h: 20, r: 4, key: 'p1', imp: 7 },
  ];
  let prev = null;
  const seen = { s1: 0, p1: 0 };
  for (let i = 0; i < 20; i++) {
    // (der Kartenausschnitt wandert ein wenig, wie beim Fahren)
    for (const c of cands) c.x += 0.3;
    const placed = placeLabels(view, cands, { prev });
    prev = new Map(placed.map((L) => [L.c.key, L.spot]));
    for (const L of placed) seen[L.c.key]++;
  }
  ok(seen.s1 === 20 && seen.p1 === 20, `Navi: Schild und Name in jedem Bild (Schild ${seen.s1}/20, Name ${seen.p1}/20)`);
}

// --- 2. Martinshorn nur mit sichtbarer Polizei ----------------------------------------------------------------------
{
  ok(sirenAt(-170) === 0 && sirenAt(-SIRENE.behind - 1) === 0, `Martinshorn schon ${170} m hinter dem Wagen zu hören (${sirenAt(-170)})`);
  ok(sirenAt(-30) > 0.5 && sirenAt(0) === 1 && sirenAt(100) > 0.5 && sirenAt(SIRENE.ahead + 1) === 0, 'Martinshorn: nah zu leise oder vorn zu lang');
  // Die Polizei muss auch einen rasenden Wagen einholen. Auf freier Strecke
  // startet sie mit mindestens 185 km/h und fährt aus 170 m Rückstand vorbei.
  for (const kmh of [100, 215]) for (const ehrenrunde of [false, true]) for (const leftOpen of [false, true]) {
    const v = kmh / 3.6;
    const player = { s: 6500, x: LANE(3), v, speed: v, w: 1.9, len: 4.7 };
    const B = buehne({ spieler: player, env: { difficulty: 0, leftOpen, rain: 0 } });
    B.spiele(1 / 60);
    const g = { player, traffic: B.tr, burst() {}, later() {} };
    Game.prototype.callPolice.call(g, 'TEST', ehrenrunde ? { ehrenrunde } : undefined);
    const pol = g.policeCar;
    const ab = pol && pol.s - player.s;
    const tempo = pol && pol.speed * 3.6;
    B.spiele(12);
    ok(ab === -170 && tempo >= 185 - 1e-6 && pol.s > player.s + 20,
      `Polizei bei ${kmh} km/h, Ehrenrunde ${ehrenrunde}, linke Spur offen ${leftOpen}: Start ${ab} m mit ${tempo} km/h, Ende ${pol && pol.s - player.s} m`);
  }
}

// --- 3. Schattenkanten ohne Rauschen ---------------------------------------------------------------------------------
{
  await import('../src/world/sky.js');
  const ch = THREE.ShaderChunk.shadowmap_pars_fragment;
  const pcf = ch.slice(ch.indexOf('float getShadow( sampler2DShadow'), ch.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'));
  ok(pcf.length > 100 && !pcf.includes('interleavedGradientNoise( gl_FragCoord'), 'Schatten: Die PCF-Abfragen drehen sich noch mit Rauschen nach Bildpunkten');
  // Der gemeinsame Filter von feiner und weiter Karte (curve.js) hängt nur an der Lage in der Karte. Was er zeigt, prüft
  // schattenflimmern-test.
  const filter = ch.slice(ch.indexOf('float cwTiefe('), ch.indexOf('float cwRand('));
  ok(pcf.includes('shadow = cwShadow( shadowMap, shadowCoord.xyz, shadowMapSize, shX, shY )') && !pcf.includes('vogelDiskSample('), 'Schatten: PCF nutzt nicht den festen Filter');
  ok(filter.includes('float cwShadow(') && !/gl_FragCoord|[Nn]oise/.test(filter), 'Schatten: Der Filter rauscht nach Bildpunkten');
}

// --- 4. Frosch ohne Stroboskop ----------------------------------------------------------------------------------------
{
  const main = src('main.js');
  ok(!/Math\.sin\(simT \* 26\) > 0\.2/.test(main) && /FROSCH_WELLEN/.test(main), 'Frosch: hartes Blinken über das ganze Bild');
  // zwei Wellen in 1,6 s: höchstens 1,25 Wellen je Sekunde, weit unter drei Blitzen je Sekunde
  const m = main.match(/const FROSCH_WELLEN = (\d+);/);
  ok(m && +m[1] / 1.6 <= 3, 'Frosch: mehr als drei Wellen je Sekunde');
  ok(/Grünes Flackern = das HDMI-Kabel wackelt/.test(src('game/parts/ereignisse.js')), 'Frosch: der Rand erklärt das Grün nicht');
}

// --- 5. Wer hupt ------------------------------------------------------------------------------------------------------
{
  ok(/hupt per Fernsteuerung/.test(src('game/parts/ereignisse.js')) && /Hupkonzert vom Chat/.test(src('game/parts/stream.js')), 'Hupe aus dem Chat ohne Hinweis am Rand');
}

// --- 6. Taste L in langsamer Fahrt neben der Säule -------------------------------------------------------------------
{
  const a = new Arrival();
  const sec = { kind: 'stadt', s0: 0, postS: POST.halt, place: 1, start: false };
  const trip = { section: sec, s: POST.u - 25, x: POST_ZONE.x + 1 };
  const v = 20 / 3.6;
  ok(!a.chargeSpot(trip, v), 'Säule: schon in Fahrt (20 km/h) als Ladeplatz angeboten');
  ok(!!a.chargeSpot(trip, v, true), `Säule: Taste L bei 20 km/h ${25} m davor lädt nicht dort (Halt nach ${((v * v) / (2 * BRAKE_PLAN)).toFixed(1)} m)`);
  trip.s = POST.halt + POST_ZONE.ahead + 5;
  ok(!a.chargeSpot(trip, v, true), 'Säule: Taste L hinter der Zone lädt trotzdem dort');
  // (welcher Platz der nächste ist, prüft ladewahl-test)
  ok(/  plaetze\(sek = 0\) \{[^}]*this\.voraus\(\d+, true, sek\);/.test(src('game/akku.js')), 'Taste L: plant nicht den wirklich nächsten Ladeplatz (alle)');
  ok(!/sceneSkip\(stopRun/.test(src('main.js')), 'Ladestopp lässt sich überspringen');
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

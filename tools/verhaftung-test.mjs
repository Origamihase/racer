// Verhaftet (der Eigentümer, 17.12.2026: „Wenn man ein Polizeiauto rammt, sollte man von der Polizei Gifhorn verhaftet
// werden. Der Stream endet dann sofort. Man darf sich dann mit der Stadtpolizei unterhalten (bezieht sich auf das
// Wissensarchiv)“). Geprüft: Ein Rempler mit dem Streifenwagen (behavior 'polizei') beendet den Stream sofort mit dem
// Grund 'verhaftet', auch mit Karosserie-Punkten übrig; der Streifenwagen hält an (halt), der Rempler steht in der
// Abrechnung, OMI sagt es, und die echte Sprachdurchsage „Sie können sich gerne mit der Stadtpolizei unterhalten.“
// kommt mit Fräulein Kassandras Stimme. Ein Rempler mit einem anderen Auto beendet nichts. Die Texte: Abspann-Grund,
// Gespräch (jede Antwort mit Quelle, nichts doppelt), Mini Adam schreibt nicht in den Chat.
//   node tools/verhaftung-test.mjs
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT, VERHAFTET, STADTPOLIZEI, VOICES, DURCHSAGEN, BUSSGELD, REPARATUR } from '../src/data.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const crash = (g, behavior) => {
  g.player.cooldown = 0;
  const car = { s: g.player.s + 4.6, len: 4.6, speed: g.player.speed - 4, behavior };
  g.onCrash({ type: 'crash', car, ds: 4.6, dx: 1, lonOverlap: 0.4, latOverlap: 1.2 });
  return car;
};

// --- ein normaler Rempler beendet nichts, der mit der Polizei Gifhorn sofort -------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  const g = sim.game;
  sim.step(60);
  crash(g, 'normal');
  ok(!g.over && g.running, 'ein Rempler mit einem normalen Auto beendet den Stream');
  const hits = g.player.hits;
  ok(g.player.maxHits - hits >= 1, 'Prüfstand: noch Karosserie-Punkte übrig');
  sim.step(5);
  const chat0 = sim.log.chat.length;
  const say0 = sim.log.say.length;
  const t0 = g.t;
  const car = crash(g, 'polizei');
  ok(g.over && g.over.reason === 'verhaftet', `Polizei gerammt: Ende ${g.over && g.over.reason} statt „verhaftet“`);
  ok(!g.running && g.t === t0, 'der Stream endet nicht sofort');
  ok(car.halt === true, 'der Streifenwagen hält nicht an');
  ok(g.over && g.over.stats.crashes === 2, 'der Rempler mit der Polizei zählt nicht als Rempler');
  ok(g.over && g.over.damage && g.over.damage.hits === 2, `Abrechnung: ${g.over && g.over.damage && g.over.damage.hits} Rempler statt 2`);
  // Schaden und Strafe (der Eigentümer, 17.12.2026): der Rempler unter „Schäden“, die Strafe als eigene Zeile
  ok(BUSSGELD.polizei >= 5 * BUSSGELD.blitzer, 'die Strafe ist nicht saftig');
  ok(g.over && g.over.breakdown['Strafe Polizei Gifhorn'] === -BUSSGELD.polizei, `Strafe in der Abrechnung: ${g.over && g.over.breakdown['Strafe Polizei Gifhorn']}`);
  ok(g.over && g.over.breakdown['Schäden'] <= -2 * REPARATUR.bump, `Schäden in der Abrechnung: ${g.over && g.over.breakdown['Schäden']}`);
  const said = sim.log.say.slice(say0);
  ok(said.some((s) => s.text === VERHAFTET.durchsage && s.voice === 'kassandra'), 'die Sprachdurchsage zur Stadtpolizei fehlt');
  ok(said.some((s) => s.text === VERHAFTET.omi), 'OMI sagt nicht, dass die Polizei angehalten hat');
  const chat = sim.log.chat.slice(chat0);
  ok(chat.length >= 2 && chat.every((m) => CHAT.verhaftet.includes(m.text)), `Chat zur Festnahme: ${chat.map((m) => m.text).join(' | ')}`);
  ok(new Set(chat.map((m) => m.text.replace(/ 🚓$/, ''))).size === chat.length, 'der Chat schreibt dieselbe Zeile zweimal');
  ok(!chat.some((m) => m.name === 'Mini Adam' || m.badge === 'STREAMER'), 'Mini Adam schreibt in den Chat');
  console.log(`  Polizei gerammt nach ${Math.round(t0)} s: Ende „${g.over.reason}“, Chat ${chat.map((m) => '„' + m.text + '“').join(', ')}`);
}

// --- auch der letzte Karosserie-Punkt mit der Polizei heißt Verhaftung, nicht Werkstatt ------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 4, endless: true });
  const g = sim.game;
  sim.step(60);
  while (g.player.maxHits - g.player.hits > 1) (crash(g, 'normal'), sim.step(3));
  ok(!g.over, 'Prüfstand: Stream schon vorbei');
  crash(g, 'polizei');
  ok(g.over && g.over.reason === 'verhaftet', `letzter Punkt mit der Polizei: ${g.over && g.over.reason}`);
}

// --- die Texte ------------------------------------------------------------------------------------------------------
{
  // die Durchsage ist die echte aus dem Live-Bereich (Wiki „Sprachdurchsagen“), auch im Stapel der Durchsagen
  ok(DURCHSAGEN.some((d) => d.text === VERHAFTET.durchsage && d.voice === 'kassandra'), 'die Durchsage steht nicht (mehr) in DURCHSAGEN');
  ok(VOICES.stadtpolizei && VOICES.stadtpolizei.label === 'Stadtpolizei', 'Stimme der Stadtpolizei fehlt');
  ok(STADTPOLIZEI.length >= 4, 'zu wenig Fragen an die Stadtpolizei');
  const all = STADTPOLIZEI.flatMap((q) => [q.frage, q.antwort, q.quelle]);
  ok(new Set(all).size === all.length, 'Gespräch: doppelte Zeilen');
  ok(STADTPOLIZEI.every((q) => q.frage.endsWith("?") && q.antwort.length > 20 && /\d{4}/.test(q.quelle)), 'jede Frage mit „?“, jede Antwort mit einer Quelle samt Jahr');
  // keine Gags über Verletzungen, Tod, Krankheit; keine Gewalt; keine echten Namen aus dem Gifhorn-Supermarkt
  const BANNED = /Zukunftsadam|tot\b|Tod|gestorben|krank|Krankenhaus|verletz|Unfall|Winkler|Drachenlord|Handschell|gefesselt|Schlag|Waffe/i;
  for (const t of [...all, VERHAFTET.omi, VERHAFTET.sub, ...CHAT.verhaftet]) ok(!BANNED.test(t), `verbotenes Wort: ${t}`);
  // Abspann: Grund und Block im Menü, die Antwort spricht main.js mit der Stimme der Stadtpolizei
  const menus = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  ok(/verhaftet: \{ title: VERHAFTET\.titel, sub: VERHAFTET\.sub \}/.test(menus), 'Abspann kennt den Grund „verhaftet“ nicht');
  ok(/if \(o\.reason === 'verhaftet'\) this\.stadtpolizeiBlock\(card, o\);/.test(menus), 'Abspann ohne Gespräch mit der Stadtpolizei');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/speech\.say\(q\.antwort, 'stadtpolizei'/.test(main), 'die Antwort der Stadtpolizei wird nicht gesprochen');
}

console.log(fails ? `verhaftung-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `verhaftung-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

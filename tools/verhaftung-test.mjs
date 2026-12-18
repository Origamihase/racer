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
import { buehne, LANE, KMH } from './lib/verkehrslabor.mjs';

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

// --- wer wen gerammt hat (Audit 10, V1): Fährt die Polizei Mini Adam ins Heck, ist es ein Rempler, keine Verhaftung --
// Gebaut: Sie steckt von hinten in ihm (ds < 0), seitlich nur 0,5 m überdeckt (darunter greift der Auffahrschutz
// Traffic.schont nicht), und ist die Schnellere. Gegenprobe: dieselbe Lage von vorn (er fährt ihr hinten drauf) verhaftet.
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const g = sim.game;
  sim.step(30);
  g.player.cooldown = 0;
  const car = { s: g.player.s - 4.6, len: 4.6, w: 2, speed: g.player.speed + 15, behavior: 'polizei' };
  g.onCrash({ type: 'crash', car, ds: -4.6, dx: 1.5, lonOverlap: 0.15, latOverlap: 0.5 });
  ok(!g.over && g.running, `Polizei fährt Mini Adam hinten drauf: Ende ${g.over && g.over.reason} – verhaftet, obwohl sie ihn gerammt hat`);
  ok(g.stats.crashes === 1 && !car.halt, 'Polizei von hinten: zählt nicht als Rempler oder hält trotzdem an');
}

// Klassenprüfung mit dem echten Verkehr (wie die Probe des Prüfers, polrg.mjs): Rechtsfahrgebot, Mini Adam auf der
// gesperrten linken Spur, die Polizei kommt von hinten und überholt ihn rechts; er folgt der Aufforderung und zieht nach
// rechts. Jeden Rempler mit ihr bekommt das echte Spiel (Player.collide, Game.onCrash): Steckt sie dabei von hinten in
// ihm und war sie die Schnellere, darf das nicht verhaften; jeder andere Rempler mit ihr (er zieht ihr in die Seite, er
// fährt ihr hinten drauf) verhaftet weiter.
{
  let hinten = 0;
  let sonst = 0;
  const falsch = [];
  for (const kmh of [80, 100, 120]) {
    for (let T0 = 0.5; T0 <= 9; T0 += 0.25) {
      for (const dur of [2, 3.5]) {
        const P = { s: 5000, x: LANE(0), speed: kmh * KMH, v: kmh * KMH, len: 4.69, w: 2.09 };
        const st = buehne({ spieler: P, env: { difficulty: 0, leftOpen: false, rain: 0 } });
        st.spiele(0.05);
        const pol = st.tr.police(P.s, 'BITTE RECHTS FAHREN', P.speed);
        let hit = null;
        st.spiele(14, (t, ev) => {
          if (t > T0 && P.x < LANE(1)) P.x = Math.min(LANE(1), P.x + (LANE(1) - LANE(0)) / dur / 60);
          for (const e of ev) if (e.type === 'crash' && e.car === pol && !hit) hit = { ...e, car: { s: pol.s, len: pol.len, w: pol.w, speed: pol.speed, behavior: 'polizei' } };
        });
        if (!hit) continue;
        const sim = makeStream({ driver: DRIVERS.mittel, seed: 6, endless: true });
        const g = sim.game;
        sim.step(1);
        g.player.cooldown = 0;
        g.player.speed = P.speed;
        hit.car.s = g.player.s + hit.ds;
        const vorn = hit.car.speed > P.speed && hit.ds < 0 && hit.lonOverlap <= hit.latOverlap * 1.6;
        g.onCrash(hit);
        const verhaftet = !!(g.over && g.over.reason === 'verhaftet');
        if (vorn) hinten++;
        else sonst++;
        if (vorn === verhaftet) falsch.push(`${kmh} km/h, ab ${T0} s in ${dur} s: ds ${hit.ds.toFixed(2)}, ${verhaftet ? 'verhaftet' : 'nicht verhaftet'}`);
      }
    }
  }
  console.log(`  Rechtsfahrgebot mit echtem Verkehr: ${hinten} Rempler, bei denen die Polizei hinten auffuhr, ${sonst} andere`);
  ok(hinten >= 3, `Rechtsfahrgebot: nur ${hinten} Lagen, in denen die Polizei von hinten auffährt – die Prüfung prüft nichts`);
  ok(sonst >= 1, 'Rechtsfahrgebot: keine Lage, in der Mini Adam die Polizei rammt – die Gegenprobe fehlt');
  ok(falsch.length === 0, `Rechtsfahrgebot, wer wen gerammt hat, falsch entschieden: ${falsch.join(' | ')}`);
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

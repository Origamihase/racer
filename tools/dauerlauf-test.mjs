// Dauerlauf: lange simulierte Streams (tools/stream-sim.mjs: das echte Spiel auf der echten Karte, ohne Grafik) mit
// vielen Keimen, vier Fahrertypen, leerem und vollem Shop, vollem und echtem Akku, Guthaben im Plus und im Minus – und
// nach jeder Spielsekunde Regeln, die immer gelten müssen, egal was gerade läuft:
//   node tools/dauerlauf-test.mjs [Streams (12)] [Minuten je Stream (60)]
//
// 1. Kein NaN im Zustand: Jede Zahl im Spiel (Geld, Kasse, Fahrer, Akku, Wetter, Gags … bis vier Ebenen tief) ist eine
//    Zahl. Ein NaN wandert sonst still weiter, bis es als „NaN €“ im Abspann steht.
// 2. Kein kaputter Text: Chat, Hinweise, OMI, Durchsagen und Stimme zeigen nie „undefined“, „NaN“, „[object“, einen
//    stehen gebliebenen Platzhalter ({name}, ${…}), eine 1 vor einer Mehrzahl („1 Monate“, Audit 11 R4-Q1) oder gar
//    nichts (Audit 2: fillTemplate; Audit 3: Live-Memes).
// 3. Nichts hängt: Die Fahrt kommt voran, solange nicht BrunnenTV, Laden oder ein Trödler sie anhält; steht der Wagen
//    länger als fünf Minuten ohne solchen Grund, ist das ein Softlock.
// 4. Nichts wächst ohne Ende: Listen, Maps und Sets im Zustand des Spiels sind am Ende nicht viel länger als nach
//    einem Drittel (die Audits fanden mehrfach, was „je Bild, je Abschnitt oder je Ort“ über einen Stream anwächst).
//    Was mit Absicht wächst (Logbuch der Route, Namen für den Abspann), steht mit Grund in DARF_WACHSEN.
// 5. Der Abspann geht auf: Game.end() liefert Zahlen, und das Geld der Abrechnung ist endlich.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { SHOP } from '../src/data.js';

const N = Number(process.argv[2]) || 12;
const MIN = Number(process.argv[3]) || 60;

let failed = 0;
let checks = 0;
const seen = new Set();
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  // dieselbe Meldung nur einmal (ein NaN stünde sonst in jeder Sekunde wieder da)
  const key = msg.replace(/^Stream [^:]*: /, '').replace(/\d+([.,]\d+)?/g, '#');
  if (seen.has(key)) return;
  seen.add(key);
  failed++;
  if (failed <= 30) console.error('✗ ' + msg);
};

// Felder, die groß sein dürfen, mit Grund. Pfad ab game, * = beliebiger Name.
const DARF_WACHSEN = [
  [/^quote\.[va]$/, 'Einschaltquote des Abspanns: alle fünf Sekunden eine Zahl und ihre Sendezeit (je 720 je Stunde)'],
  [/^routelog\./, 'Logbuch der Route für die Karte des Abspanns (routelog.js dünnt selbst aus)'],
  [/^(supporters|thanks|donors|bidders|gifters|vips|raids)\b/, 'Namen für „Danke an“ im Abspann: je Zuschauer ein Eintrag'],
  [/^stamm\./, 'Stammzuschauer und ihr Gedächtnis: begrenzt durch die Zahl der Namen'],
  [/^schrieb$/, 'wer in diesem Stream schon etwas geschrieben hat (stream.js neuerName, R70-A4): je Zuschauer ein Name, etwa 2500 je Stunde'],
  [/^(visited|trip\.visited)\b/, 'besuchte Orte dieses Streams'],
  [/^bill\b|^damageLog\b|^fines\b/, 'Posten der Abrechnung: je Schaden oder Bußgeld einer'],
  [/^album\b/, 'BrunnenTV-Album: je Folge ein Eintrag (ALBUM_MAX)'],
  [/^travel\.trip\.policy\b/, 'Routentabelle zum Navi-Ziel (graph.js routeGoal): je Zustand der Karte ein Eintrag, feste Größe; ohne Ziel null'],
  [/^travel\.trip\.(postRoute|stopRoute)\b/, 'Routentabelle zum geplanten Ladestopp (Park, Abstecher zur Ladesäule eines Orts): feste Größe wie policy; ohne Stopp null'],
  [/^chatWann$/, 'wann jeder Satz zuletzt im Chat stand (game.js chatLine): je Satz der Vorräte höchstens ein Eintrag, nie ein fertiger Text mit Namen (wiederholung-test, Teil 4)'],
  [/^nebenbeiT$/, 'wann jede Randbemerkung zu einem Betrag zuletzt kam (game.js nebenbei): je Satz aus CHAT.alter15, alter30, alter42, alter100, alter1234 und alter1337 ein Eintrag'],
  [/^navi\.list$/, 'Orte, auf die gerade geboten werden kann (WorldNavi.candidates): jedes Mal neu, höchstens alle Orte der Karte; in Übersee nur die Orte dort und die Flüge heim, zurück in Europa wieder fast alle'],
];

/** Alle Zahlen und Größen im Zustand: geht durch eigene Felder bis depth Ebenen, ohne Funktionen und ohne die Welt. */
function scan(root, depth, visit) {
  const done = new Set();
  const walk = (o, path, d) => {
    if (o === null || typeof o !== 'object' || done.has(o)) return;
    done.add(o);
    if (ArrayBuffer.isView(o)) return;
    if (o instanceof Map || o instanceof Set) {
      visit(path, 'size', o.size);
      return;
    }
    if (Array.isArray(o)) {
      visit(path, 'size', o.length);
      if (d > 0) for (let i = 0; i < Math.min(o.length, 40); i++) if (typeof o[i] === 'number') visit(`${path}[${i}]`, 'num', o[i]);
        else walk(o[i], `${path}[]`, d - 1);
      return;
    }
    for (const k of Object.keys(o)) {
      // die Attrappen des Simulators (ui, audio, …) und Rückverweise aufs Spiel gehören nicht zum Zustand
      if (k === 'g' || k === 'game' || k === 'ui' || k === 'audio' || k === 'speech' || k === 'world' || k === 'scenery' || k === 'traffic' || k === 'cockpit' || k === 'fx' || k === 'road' || k === 'sky' || k === 'rain' || k === 'windshield' || k === 'pickups') continue;
      let v;
      try {
        v = o[k];
      } catch {
        continue;
      }
      const p = path ? `${path}.${k}` : k;
      if (typeof v === 'number') visit(p, 'num', v);
      else if (d > 0) walk(v, p, d - 1);
    }
  };
  walk(root, '', depth);
}

const KAPUTT = /\bundefined\b|\bNaN\b|\[object |\{[a-zA-Z_]+\}|\$\{/;
// „null“ ist ein deutsches Wort („null Zucker“, „null Punkte“): nur als nackter Wert verdächtig
const NACKT_NULL = /(^|[:=] )null($|[ .!,])/;
// Zahl und Wort passen nicht zusammen: eine 1 vor einer Mehrzahl (Audit 11 R4-Q1: „schon 1 Monate dabei! 🎉“ – eine
// Vorlage mit {n} vor einem Wort in der Mehrzahl, und das Spiel setzt doch einmal 1 ein)
const EINS_MEHRZAHL = /(^|[^\d.,])1 (Monate|Wochen|Tage|Stunden|Minuten|Sekunden|Folgen|Baken|Mitglieder|Leute|Leuten|Orte|Orten|Spenden|Gebote|Abos|Fahrzeuge|Punkte|Karosserie-Punkte|Streams|Kaugummis|Durchsagen|Ladestopps|Wetten)\b/;

// Gegenprobe: Die Regeln schlagen an, wenn man ihnen den Fehler vorlegt (sonst prüfte ein Tippfehler hier nichts)
{
  const probe = { geld: { stand: NaN }, liste: Array.from({ length: 7 }, () => 0), tief: { a: { b: { c: 1 } } } };
  const gefunden = [];
  scan(probe, 4, (p, art, v) => gefunden.push(`${p}:${art}:${v}`));
  ok(gefunden.includes('geld.stand:num:NaN') && gefunden.includes('liste:size:7') && gefunden.includes('tief.a.b.c:num:1'), `Gegenprobe: scan findet NaN, Listenlänge oder tiefe Felder nicht (${gefunden.join(' ')})`);
  for (const kaputt of ['Hallo undefined!', '12 NaN €', 'Ziel: [object Object]', 'Danke, {name}!', 'Noch ${km} km']) ok(KAPUTT.test(kaputt), `Gegenprobe: „${kaputt}“ gilt nicht als kaputter Text`);
  for (const kaputt of ['NaviNadine verlängert das Abo – schon 1 Monate dabei! 🎉', '1 Baken umarmt 😂']) ok(EINS_MEHRZAHL.test(kaputt), `Gegenprobe: „${kaputt}“ gilt nicht als kaputter Text`);
  for (const gut of ['Null Zucker, voller Geschmack', 'Schöner Brunnen!', '12,50 € von Knolli', 'schon 11 Monate dabei', 'noch 21 Minuten', '1 Bake umarmt']) ok(!KAPUTT.test(gut) && !NACKT_NULL.test(gut) && !EINS_MEHRZAHL.test(gut), `Gegenprobe: „${gut}“ gilt als kaputter Text`);
}

const fahrer = [DRIVERS.mittel, DRIVERS.zuegig, DRIVERS.gemuetlich, DRIVERS.troedler];
const alles = Object.fromEntries(SHOP.filter((a) => a.id).map((a) => [a.id, (a.prices || [0]).length]));
const t0 = Date.now();
let sekunden = 0;
let zeilen = 0;
for (let n = 0; n < N; n++) {
  const driver = fahrer[n % fahrer.length];
  const voll = n % 3 === 1;
  const charge = n % 2 === 1;
  const wallet = n % 5 === 4 ? -800 : n % 5 === 2 ? 5000 : 0;
  const wer = `Stream ${n + 1} (Keim ${n + 1}, ${driver.name}${voll ? ', voller Shop' : ''}${charge ? ', echter Akku' : ''}${wallet ? `, Guthaben ${wallet}` : ''})`;
  let sim;
  try {
    sim = makeStream({ driver, seed: n + 1, upgrades: voll ? alles : {}, endless: true, charge, wallet });
  } catch (e) {
    ok(false, `${wer}: startet nicht: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
    continue;
  }
  const g = sim.game;
  const gelesen = { chat: 0, toast: 0, speak: 0, say: 0 };
  let standSeit = 0;
  let sLetzt = sim.p.s;
  let drittel = null;
  const groessen = () => {
    const m = new Map();
    scan(g, 4, (p, art, v) => {
      if (art === 'size') m.set(p, v);
    });
    return m;
  };
  let lebt = true;
  for (let sek = 1; sek <= MIN * 60 && lebt; sek++) {
    try {
      lebt = sim.step(1);
    } catch (e) {
      ok(false, `${wer}: wirft in Minute ${(sek / 60).toFixed(1)}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
      break;
    }
    sekunden++;
    // 1. kein NaN
    scan(g, 4, (p, art, v) => {
      if (art === 'num') ok(!Number.isNaN(v), `${wer}: game.${p} ist NaN (Minute ${(sek / 60).toFixed(1)})`);
    });
    // 2. Texte
    for (const k of Object.keys(gelesen)) {
      const L = sim.log[k];
      for (; gelesen[k] < L.length; gelesen[k]++) {
        const t = L[gelesen[k]].text;
        zeilen++;
        ok(typeof t === 'string' && t.trim().length > 0, `${wer}: leerer Text in ${k} (Minute ${(sek / 60).toFixed(1)}): ${JSON.stringify(L[gelesen[k]]).slice(0, 160)}`);
        if (typeof t === 'string') ok(!KAPUTT.test(t) && !NACKT_NULL.test(t) && !EINS_MEHRZAHL.test(t), `${wer}: kaputter Text in ${k}: „${t.slice(0, 140)}“`);
      }
    }
    // 3. Softlock
    const haelt = !!g.tv || !!g.charging || sim.arrival.pending || (driver.dawdle && sim.p.speed < 1);
    if (sim.p.s - sLetzt > 1 || haelt) standSeit = sek;
    sLetzt = sim.p.s;
    ok(sek - standSeit < 300, `${wer}: Der Wagen steht seit fünf Minuten ohne BrunnenTV und ohne Laden (Minute ${(sek / 60).toFixed(1)}, Abschnitt ${sim.trip.section.kind}, ${Math.round(sim.p.speed * 3.6)} km/h, Akku ${Math.round(sim.p.battery)} %)`);
    if (sek === Math.round((MIN * 60) / 3)) drittel = groessen();
  }
  // 4. Wachstum
  if (drittel && lebt) {
    for (const [p, v] of groessen()) {
      const a = drittel.get(p) ?? 0;
      if (v < 400 || v < a * 2.2) continue;
      if (DARF_WACHSEN.some(([re]) => re.test(p))) continue;
      ok(false, `${wer}: game.${p} wächst über den Stream: ${a} Einträge nach einem Drittel, ${v} am Ende`);
    }
  }
  // 5. Abspann
  try {
    const r = g.over || g.end('probe') || g.over;
    const zahlen = [];
    scan(r || {}, 3, (p, art, v) => {
      if (art === 'num') zahlen.push([p, v]);
    });
    ok(zahlen.length > 5, `${wer}: Der Abspann hat keine Zahlen`);
    for (const [p, v] of zahlen) ok(!Number.isNaN(v), `${wer}: Abspann ${p} ist NaN`);
    ok(Number.isFinite(r && r.money), `${wer}: Geld im Abspann: ${r && r.money}`);
  } catch (e) {
    ok(false, `${wer}: Game.end wirft: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
  }
}
console.log(`Dauerlauf: ${N} Streams, ${(sekunden / 3600).toFixed(1)} Spielstunden, ${zeilen} Textzeilen geprüft in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(failed ? `${failed} Befunde (von ${checks} Prüfungen)` : `${checks} Prüfungen grün`);
process.exit(failed ? 1 : 0);

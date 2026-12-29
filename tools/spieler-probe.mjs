// Spieler-Probe (#540): das gebaute Spiel stundenlang so, wie Menschen es spielen. Die Dauerfahrt fährt acht Minuten mit dem
// Autopiloten in einem unzerstörbaren Wagen; hier fahren vier Spieler (tools/lib/spieler.mjs: Trödler, Gemütlicher, Zügiger,
// Kind) mit Tasten und Klicks, machen Fehler, halten an Brunnen, Automaten und Parklücken, laden, kaufen ein, machen Pause,
// verstecken den Tab, laden die Seite neu und fangen nach dem Abspann wieder an.
//
//   npm run spieler                                         (Gemütlicher, 30 Spielminuten, Keim 1)
//   npm run spieler -- --typ kind --minuten 120 --keim 7
//   npm run spieler -- --handy --datum 2027-07-14 --uhr 21  (hochkant mit Touch, an einem Tag im Juli ab 21 Uhr)
//   npm run spieler -- --alle --minuten 120                 (alle vier nacheinander)
//   npm run spieler -- --typ kind --browser webkit          (in WebKit, der Technik von Safari)
//   npm run spieler -- --typ kind --nacht 26363             (wie in der Nacht: Keim, Datum, Uhrzeit und Gerät aus der Zahl)
//
// Regeln, die dabei immer gelten (rot, wenn eine bricht):
// - Die Seite wirft keinen Fehler und schreibt keinen in die Konsole.
// - Die Kasse ist auf den Cent die Summe ihrer Posten. Endet ein Stream, steht am Guthaben genau das mehr; nach dem Neuladen
//   ist der laufende Stream gebucht.
// - Gibt er Strom, kommt der Wagen in 20 s voran. Keine Szene dauert länger als vier Minuten.
// - Kein kaputter Text (undefined, NaN, stehen gebliebene Platzhalter), keine Zahl des Wagens ist keine.
// - Speicher: Geometrien und Texturen bleiben unter den Grenzen der Welt-Probe, die Elemente der Seite wachsen nach der ersten
//   halben Stunde nicht weiter.
// Zum Lesen legt sie mit --buch DATEI ab, was geschah und was im Chat, am Rand und zu hören stand (DATEI-<Spieler>-texte).
// Keine Pflichtprüfung: Sie läuft bei uns und jede Nacht (.github/workflows/dauertest.yml).
import { writeFileSync } from 'node:fs';
import { oeffne } from './lib/spielseite.mjs';
import { SPIELER, spieler } from './lib/spieler.mjs';

const arg = (name, d) => {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? d : (process.argv[i + 1] ?? true);
};
const hat = (name) => process.argv.includes('--' + name);
const MINUTEN = Number(arg('minuten', 30));
const TYPEN = hat('alle') ? Object.keys(SPIELER) : [arg('typ', 'gemuetlich')];
const BROWSER = arg('browser', 'chromium');
// (jede Nacht ein anderer Tag im Jahr, eine andere Uhrzeit und ein anderer Zufall, abwechselnd am Rechner und am Handy. 97 und 7
// sind teilerfremd zu 365 und 24: Nach und nach kommt jeder Tag und jede Stunde dran)
const NACHT = arg('nacht') === undefined ? null : Number(arg('nacht')) * 4 + Object.keys(SPIELER).indexOf(TYPEN[0]);
const KEIM = NACHT ?? Number(arg('keim', 1));
const HANDY = NACHT === null ? hat('handy') : (NACHT + (NACHT >> 2)) % 2 === 1;
const DATUM = NACHT !== null ? Date.UTC(2027, 0, 1 + ((NACHT * 97) % 365), 12) : arg('datum') ? Date.parse(arg('datum') + 'T12:00:00Z') : undefined;
const UHR = NACHT !== null ? (NACHT * 7) % 24 : arg('uhr');
const NEU = Number(arg('neuladen', 40)); // alle so viele Spielminuten lädt er die Seite neu
const DT = 1 / 20; // so grob rechnet die Spielschleife höchstens (main.js frame)
const STUECK = 10; // Sekunden je Aufruf, das letzte Bild gezeichnet
// Grenzen wie die Welt-Probe (GRENZEN), mit Szenen und Menüs etwas mehr
const GRENZEN = { geometrien: 760, texturen: 220 };

const uhr = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

async function spiele(name) {
  const typ = SPIELER[name];
  if (!typ) throw new Error(`--typ ${name}: gibt es nicht (${Object.keys(SPIELER).join(', ')})`);
  const rot = [];
  const t0 = Date.now();
  const s = await oeffne({ keim: KEIM, breite: HANDY ? 390 : 480, hoehe: HANDY ? 844 : 270, fahrt: false, hud: true, punkte: false, ohneNetz: true, browser: BROWSER, ...(DATUM ? { datum: DATUM } : {}), ...(HANDY ? { handy: true } : {}), ...(arg('docs') ? { docs: arg('docs') } : {}) });
  const buch = [];
  const texte = [];
  const zahl = {};
  const hoch = {};
  let knoten = null;
  /** Das Buch und die Texte bis hierher in ihre Dateien. */
  const ablegen = () => {
    if (!arg('buch')) return;
    const datei = (teil) => String(arg('buch')).replace(/(\.\w+)?$/, (e) => `-${name}${teil}${e || '.txt'}`);
    writeFileSync(datei(''), buch.join('\n') + '\n');
    writeFileSync(datei('-texte'), texte.join('\n') + '\n');
  };
  const einziehen = async (k) => {
    await s.ev(() => {
      __MA.frozen = true;
      window.__UHR.halt();
    });
    if (UHR !== undefined) await s.ev((u) => __MA.menus.h.setting('startzeit', Number(u)), UHR);
    await s.ev(spieler, [typ, k]);
  };
  /** Was der Spieler seit dem letzten Mal aufschrieb. */
  const abholen = async () => {
    const r = await s.ev(() => {
      const S = window.__SPIELER;
      const r = { buch: S.buch.splice(0), maengel: S.maengel, zahl: S.zahl, hoch: S.hoch, leer: S.leer || [], texte: S.texte.splice(0) };
      S.maengel = [];
      S.zahl = {};
      S.leer = [];
      return r;
    });
    buch.push(...r.buch.map((b) => `${uhr(b[0])}  ${b[1]}  ${b[2]}`), ...r.leer.map((l) => `        ohne Folge: ${l}`));
    texte.push(...r.texte.map(([t, wer, was]) => `${uhr(t)}  ${wer}: ${was}`));
    for (const [k, v] of Object.entries(r.zahl)) zahl[k] = (zahl[k] || 0) + v;
    for (const [k, v] of Object.entries(r.hoch)) hoch[k] = Math.max(hoch[k] || 0, v);
    for (const m of r.maengel) rot.push(`${m.art} (${m.t} s, ${m.wo}): ${m.text}`);
    return r;
  };
  const konto = () => s.ev(() => ({ wallet: __MA.save.wallet, kasse: __MA.game.money, laeuft: __MA.game.running && !__MA.game.over, vorher: window.__SPIELER.guthaben, state: __MA.state, over: __MA.game.over ? { money: __MA.game.over.money, grund: __MA.game.over.reason, booked: !!__MA.game.over.booked } : null, interim: __MA.game.running ? __MA.game.interim().money : 0 }));
  let abgerechnet = false; // der Stream, dessen Abrechnung gerade steht, ist geprüft
  let naechstesNeu = NEU * 60;
  await einziehen(KEIM * 1000 + 1);
  for (let t = 0; t < MINUTEN * 60; ) {
    let r;
    try {
      r = await s.ev(([a, b]) => window.__SPIELER.spiele(a, b, true), [STUECK, DT]);
    } catch (e) {
      rot.push(`${Math.round(t)} s: ein Schritt warf ${e.message.split('\n')[0]}`);
      break;
    }
    t += STUECK;
    if (r.verborgen) {
      // der Tab liegt eine Weile hinten: Die Seite erfährt es, die Uhr läuft, die Spielschleife steht
      await s.ev((sek) => {
        const setz = (v) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => v });
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') });
          document.dispatchEvent(new Event('visibilitychange'));
        };
        setz(true);
        window.dispatchEvent(new Event('blur'));
        window.__UHR.vor(sek * 1000);
        setz(false);
        window.dispatchEvent(new Event('focus'));
        window.__SPIELER.verborgen = 0;
        window.__SPIELER.unten.clear();
      }, r.verborgen);
    }
    await abholen();
    const k = await konto();
    if (k.laeuft) abgerechnet = false;
    if (!k.laeuft && k.over?.booked && k.vorher !== null && !abgerechnet) {
      const soll = Math.round((k.vorher + k.over.money) * 100) / 100;
      if (Math.abs(soll - k.wallet) > 0.011) rot.push(`${t} s: Der Stream endete (${k.over.grund}) mit ${k.over.money} €, am Guthaben stehen ${k.wallet} € statt ${soll} €`);
      buch.push(`${uhr(t)}  Stream zu Ende (${k.over.grund}): ${k.over.money} €, Guthaben ${k.wallet} €`);
      abgerechnet = true;
    }
    if (t === 1800) knoten = hoch.knoten;
    if (t % 600 === 0) ablegen();
    if (t % 600 === 0) console.log(`  ${typ.name}, Minute ${t / 60}: ${r.state}, ${r.km.toFixed(1)} km, Guthaben ${k.wallet} €, Kasse ${Math.round(k.kasse * 100) / 100} €, bis ${hoch.geometrien} Geometrien, ${hoch.texturen} Texturen, ${hoch.knoten} Elemente (${Math.round((Date.now() - t0) / 1000)} s)`);
    if (t >= naechstesNeu && k.laeuft && k.state === 'drive') {
      naechstesNeu = t + NEU * 60;
      // mitten im Stream neu laden: Beim nächsten Start ist er gebucht
      const vor = await s.ev(() => {
        window.dispatchEvent(new Event('pagehide'));
        return { wallet: __MA.save.wallet, offen: __MA.save.pending?.money, muenzen: __MA.save.kaugummi?.length, visits: Object.keys(__MA.save.visits || {}).length };
      });
      await s.neuLaden();
      await einziehen(KEIM * 1000 + t);
      // (gebucht wird, sobald die Sperre der alten Seite frei ist, tabs.js watch; die Uhr der Probe steht, ihre Zeitgeber
      // laufen nur mit vor)
      for (let i = 0; i < 50 && (await s.ev(() => (window.__UHR.vor(500), !!__MA.save.pending))); i++) await new Promise((f) => setTimeout(f, 100));
      const nach = await s.ev(() => ({ wallet: __MA.save.wallet, visits: Object.keys(__MA.save.visits || {}).length, offen: !!__MA.save.pending }));
      const soll = Math.round((vor.wallet + (vor.offen || 0)) * 100) / 100;
      if (Math.abs(nach.wallet - soll) > 0.011) rot.push(`${t} s: nach dem Neuladen ${nach.wallet} € statt ${soll} € (vorher ${vor.wallet}, offen ${vor.offen})`);
      if (nach.visits < vor.visits) rot.push(`${t} s: nach dem Neuladen nur noch ${nach.visits} statt ${vor.visits} besuchte Orte`);
      buch.push(`${uhr(t)}  neu geladen: ${vor.wallet} € + ${vor.offen} € = ${nach.wallet} €`);
      if (nach.offen) rot.push(`${t} s: nach dem Neuladen steht der alte Stream noch offen`);
      abgerechnet = false;
    }
    if (rot.length > 12 || s.fehler.length > 40) break;
  }
  // (das Radio braucht das Internet; ohne Netz meldet die Konsole das, im Spiel steht dann ein Hinweis)
  rot.push(...s.fehler.filter((f) => !/net::ERR_FAILED|Failed to load resource/.test(f)));
  if (hoch.geometrien > GRENZEN.geometrien) rot.push(`bis zu ${hoch.geometrien} Geometrien (Grenze ${GRENZEN.geometrien})`);
  if (hoch.texturen > GRENZEN.texturen) rot.push(`bis zu ${hoch.texturen} Texturen (Grenze ${GRENZEN.texturen})`);
  if (knoten && hoch.knoten > knoten * 1.3) rot.push(`Die Seite wächst: nach einer halben Stunde ${knoten} Elemente, später ${hoch.knoten}`);
  await s.zu();
  ablegen();
  console.log(`${typ.name}: ${Object.entries(zahl).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(`${rot.length ? '✗' : '✓'} ${typ.name}, ${MINUTEN} Spielminuten, Keim ${KEIM}, ${BROWSER}${DATUM ? `, ${new Date(DATUM).toISOString().slice(0, 10)}` : ''}${UHR === undefined ? '' : `, ab ${UHR} Uhr`}${HANDY ? ', Handy hochkant' : ''} (${Math.round((Date.now() - t0) / 1000)} s)`);
  for (const f of rot) console.log(`  FEHLER: ${f}`);
  return rot.length;
}

let fehler = 0;
for (const name of TYPEN) fehler += await spiele(name);
if (fehler) process.exit(1);

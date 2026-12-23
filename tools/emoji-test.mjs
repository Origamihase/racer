// Prüfstand Neuere Emojis auf älteren Geräten (src/ui/emoji.js; Code-Audit 11, Runde 63, Befund A5, 22.12.2026):
// Windows 10 kennt Emojis nur bis zum Stand von 2019 (Emoji 12.0), ältere Handys und Macs bleiben ein paar Jahre später
// stehen. Jedes neuere Zeichen in Chat, Hinweisen und Menüs war dort ein leeres Kästchen, in gut 150 Zeilen.
// 1. Jedes Emoji in src/ und docs/, das nach Emoji 12 dazukam, hat einen Ersatz in ERSATZ, und der ist älter als Emoji 12.
//    Wer ein neues Emoji in eine Zeile schreibt, ergänzt dort einen Eintrag.
// 2. Die Probe auf der Leinwand: Ein Gerät mit allen Emojis vermisst nichts, eines auf dem Stand von Windows 10 genau die
//    neueren, eines ganz ohne bunte Emojis nichts (dort gäbe auch der Ersatz nur Kästchen).
// 3. Der Ersatz steht in jedem Text unter der Wurzel: in dem, der schon da ist, der dazukommt und der sich ändert. Fehlt
//    dem Gerät nichts, läuft kein Beobachter. main.js ruft es beim Start.
// node tools/emoji-test.mjs
import { readFileSync } from 'node:fs';
import { emojisErsetzen, emojisJetzt, ERSATZ, fehlendeEmojis } from '../src/ui/emoji.js';
import { alleTexte } from './lib/quelltexte.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const quelle = (datei) => readFileSync(new URL(`../${datei}`, import.meta.url), 'utf8');

// Nach Emoji 12 dazugekommen (Emoji 13 bis 17, 2020 bis 2025). Ab 1FA70 vergibt Unicode laufend neue: Dort ist alles
// neuer, was nicht unter ZWOELF steht, auch was erst noch kommt.
const NEUER = [
  [0x26A7, 0x26A7], [0x1F6D6, 0x1F6D8], [0x1F6DC, 0x1F6DF], [0x1F6FB, 0x1F6FF], [0x1F7F0, 0x1F7FF], [0x1F90C, 0x1F90C], [0x1F972, 0x1F972],
  [0x1F977, 0x1F979], [0x1F9A3, 0x1F9A4], [0x1F9AB, 0x1F9AD], [0x1F9CB, 0x1F9CC], [0x1FA70, 0x1FAFF],
];
// Emoji 12 (2019): Windows 10 kennt sie, ein Handy von 2018 nicht – als Ersatz also zu neu
const ZWOELF = [
  [0x1F6D5, 0x1F6D5], [0x1F6FA, 0x1F6FA], [0x1F7E0, 0x1F7EB], [0x1F90D, 0x1F90F], [0x1F93F, 0x1F93F], [0x1F971, 0x1F971], [0x1F97B, 0x1F97B],
  [0x1F9A5, 0x1F9AA], [0x1F9AE, 0x1F9AF], [0x1F9BA, 0x1F9BF], [0x1F9C3, 0x1F9CA], [0x1F9CD, 0x1F9CF], [0x1FA70, 0x1FA73], [0x1FA78, 0x1FA7A],
  [0x1FA80, 0x1FA82], [0x1FA90, 0x1FA95],
];
const steht = (liste, z) => liste.some(([a, b]) => z.codePointAt(0) >= a && z.codePointAt(0) <= b);
const zwoelf = (z) => steht(ZWOELF, z);
const neuer = (z) => steht(NEUER, z) && !zwoelf(z);

// ---- 1. Jedes neuere Emoji in den Texten hat einen Ersatz ----------------------------------------------------------
const texte = [...alleTexte(), { datei: 'docs/index.html', zeile: 0, text: quelle('docs/index.html') }].filter((t) => t.datei !== 'src/ui/emoji.js');
const wo = new Map();
for (const { datei, zeile, text } of texte) for (const z of text) if (neuer(z) && !wo.has(z)) wo.set(z, `${datei}:${zeile}`);
ok(texte.length > 15000, `nur ${texte.length} Texte gelesen`);
for (const [z, ort] of wo) {
  ok(Object.hasOwn(ERSATZ, z), `${z} (U+${z.codePointAt(0).toString(16).toUpperCase()}, ${ort}) kennen Windows 10 und ältere Handys nicht: Ersatz in src/ui/emoji.js ergänzen`);
}
for (const [z, alt] of Object.entries(ERSATZ)) {
  ok([...z].length === 1 && neuer(z), `${z} steht in ERSATZ, ist aber nicht neuer als Emoji 12`);
  ok(![...alt].some((c) => neuer(c) || zwoelf(c)), `Der Ersatz ${alt} für ${z} ist selbst zu neu`);
}

// ---- 2. Die Probe auf der Leinwand ---------------------------------------------------------------------------------
/** Leinwand eines Geräts, das die Zeichen kennt, für die kennt(z) wahr ist: Der Rest wird ein Kästchen in der Schriftfarbe. */
function leinwand(kennt) {
  const bild = { width: 0, height: 0 };
  const gemalt = [];
  const ctx = {
    fillText: (z, x) => gemalt.push([z, x]),
    getImageData(links, oben, breite, hoehe) {
      const data = new Uint8ClampedArray(breite * hoehe * 4);
      for (const [z, x] of gemalt) {
        for (let y = 4; y < 20; y++) {
          for (let dx = 1; dx < 19; dx++) {
            const rand = y === 4 || y === 19 || dx === 1 || dx === 18;
            if (kennt(z)) data.set([250, 200, 40, 255], (y * breite + x + dx) * 4);
            else if (rand) data.set([0, 0, 255, 255], (y * breite + x + dx) * 4);
          }
        }
      }
      return { data };
    },
  };
  bild.getContext = () => ctx;
  return bild;
}
const alle = Object.keys(ERSATZ);
const gleich = (a, b) => a.length === b.length && a.every((z, i) => z === b[i]);
ok(gleich(fehlendeEmojis(alle, leinwand(() => true)), []), 'Ein Gerät mit allen Emojis vermisst welche');
ok(gleich(fehlendeEmojis(alle, leinwand((z) => !neuer(z))), alle), 'Auf dem Stand von Windows 10 fehlen nicht genau die neueren');
ok(gleich(fehlendeEmojis(alle, leinwand((z) => z !== '🪿')), ['🪿']), 'Fehlt ein einziges Emoji, meldet die Probe andere');
ok(gleich(fehlendeEmojis(alle, leinwand(() => false)), []), 'Ohne bunte Emojis ersetzt das Spiel Kästchen durch Kästchen');
ok(gleich(fehlendeEmojis(alle, { getContext: () => null }), []), 'Ohne Leinwand kein sauberes Ende');

// ---- 3. Der Ersatz im Text -----------------------------------------------------------------------------------------
const beobachter = [];
globalThis.MutationObserver = class {
  constructor(melde) {
    this.melde = melde;
    beobachter.push(this);
  }

  observe(wurzel, was) {
    this.wurzel = wurzel;
    this.was = was;
  }

  takeRecords() {
    return this.wartet.splice(0);
  }

  wartet = [];
};
const text = (data) => ({ nodeType: 3, data, childNodes: [] });
const element = (...kinder) => ({ nodeType: 1, childNodes: kinder });

const seite = element(element(text('Sportreifen 🛞')), text('ohne'));
emojisErsetzen(seite, []);
ok(beobachter.length === 0 && seite.childNodes[0].childNodes[0].data === 'Sportreifen 🛞', 'Fehlt nichts, ändert sich doch etwas');

emojisErsetzen(seite, ['🛞', '🥹', '🪧']);
ok(seite.childNodes[0].childNodes[0].data === `Sportreifen ${ERSATZ['🛞']}`, `Was schon da steht: „${seite.childNodes[0].childNodes[0].data}“`);
ok(beobachter.length === 1 && beobachter[0].wurzel === seite, 'Kein Beobachter auf der Wurzel');
ok(['subtree', 'childList', 'characterData'].every((k) => beobachter[0].was[k] === true), 'Der Beobachter sieht nicht jede Änderung');
const zeile = element(text('Verena: '), element(text('Das ist MEINE Straße! 🥹🪧')));
const geaendert = text('Mein Schild 🪧, dein Schild 🪧');
beobachter[0].melde([{ type: 'childList', addedNodes: [zeile] }, { type: 'characterData', target: geaendert, addedNodes: [] }]);
ok(zeile.childNodes[1].childNodes[0].data === `Das ist MEINE Straße! ${ERSATZ['🥹']}${ERSATZ['🪧']}`, `Neue Zeile: „${zeile.childNodes[1].childNodes[0].data}“`);
ok(geaendert.data === `Mein Schild ${ERSATZ['🪧']}, dein Schild ${ERSATZ['🪧']}`, `Geänderter Text: „${geaendert.data}“`);
let geschrieben = 0;
const bleibt = {
  nodeType: 3,
  get data() {
    return 'Die Gans 🪿';
  },
  set data(neu) {
    geschrieben++;
  },
};
beobachter[0].melde([{ type: 'characterData', target: bleibt, addedNodes: [] }]);
ok(geschrieben === 0, 'Ein Text ohne fehlendes Emoji wird neu geschrieben: Der Beobachter meldet sich dann selbst, ohne Ende');
ok(/^emojisErsetzen\(\);$/m.test(quelle('src/main.js')), 'main.js ruft emojisErsetzen nicht beim Start');

// Der Chat misst jede neue Nachricht sofort und schiebt sie ganz ins Bild. Ein Kästchen ist schmaler als sein Ersatz: Kam
// der erst danach, brach „Die Wischer stehen stramm 👍“ um, und die zweite Zeile lag unter dem Rand (22.12.2026)
const frisch = text('Die Wischer stehen stramm 🥹');
beobachter[0].wartet.push({ type: 'childList', addedNodes: [element(frisch)] });
emojisJetzt();
ok(frisch.data === `Die Wischer stehen stramm ${ERSATZ['🥹']}`, `Sofort gemessen: „${frisch.data}“`);
ok(/^ {2}trimChat\(\) \{\n {4}emojisJetzt\(\);$/m.test(quelle('src/ui/ui.js')), 'Der Chat misst eine neue Nachricht vor dem Ersatz');

console.log(`emoji-test: ${checks - fails}/${checks} Prüfungen bestanden (${wo.size} neuere Emojis in den Texten, ${alle.length} mit Ersatz)`);
if (fails) process.exit(1);

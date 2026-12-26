// Ort und Jahr neben einem Zitat stimmen mit der Quelle überein (Eigentümer, 06.12.2026: nichts erfinden, alles mit
// Beleg aus dem Wissensarchiv). „Rotterdam 2024, eine Kappe als Geschenk: „Leberwurstfarben.““ sagt, wo und wann der
// Satz fiel. Das Archiv im Repo (backrooms/wissensarchiv) weiß es: Zu den meisten Zitaten im Spiel steht der Satz dort
// wörtlich, mit dem Video oder Clip, aus dem er stammt, dessen Streamtag und dessen Ort. Wird das Archiv später
// berichtigt, fallen hier die Zeilen auf, die noch das Alte sagen (Code-Audit 11 R74-A5, 24.12.2026: Der Chat schrieb
// „Lappland-Spaziergang 2025“, als im Archiv schon Finnland stand, und „Göteborg“ vor einem Satz aus Norwegen).
// Und das Archiv markiert, was nie ins Spiel kommt: „[kein Gag: Notlage]“, „[kein Gag: Minderjährige]“ (Regel in
// backrooms/README.md). Kennt es ein Zitat nur aus so einem Eintrag, wird es hier rot (R76-A8, 24.12.2026: Der Chat
// hatte 20 solche Zeilen, die meisten von einem früheren Lesen, bei dem die Marke noch fehlte).
// Geprüft wird nur, was sich sicher zuordnen lässt: ein Stück des Zitats ab fünf Wörtern, wörtlich in einem Eintrag.
//   node tools/zitatort-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { places } from '../src/map/graph.js';
import { alleTexte } from './lib/quelltexte.mjs';

const ARCHIV = new URL('../backrooms/wissensarchiv/', import.meta.url);
const lies = (p) => readFileSync(new URL(p, ARCHIV), 'utf8');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// Zeilen, die einen Ort nennen und einen Satz von woanders zitieren, mit Absicht: Anfang der Zeile (ohne Stichwort) → Grund
const VERGLEICH = {
  '„Kultur im Stream aus Genf: Fehlanzeige“': 'der Satz fiel in Genf, Zgorzelec hat das Kulturhaus',
  'Polizei Gifhorn! „Wir tun erstmal so': 'Polizei Gifhorn heißt der Gag, nicht der Ort des Satzes',
  '„Das ist sogar Originalpolizei von Monaco.“': 'der Satz fiel in Monaco, Gifhorn ist der Vergleich',
  'Nur Hamburg geht': 'Adam sprach in Saarbrücken über Hamburg',
  'Laboe im Orkan, oben im Treppenhaus': 'den Ruf gibt es in vielen Videos, auch aus Laboe',
  'Jahrelang „Wir streamen in Full HD“': 'der alte Spruch aus vielen Videos, die 4K kamen in Wetzlar',
};

// Sätze aus einem Eintrag mit „[kein Gag …]“, die trotzdem bleiben: Anfang des Zitats → Grund
const TROTZDEM = {
  '„Ich esse immer abends viel.“': 'die Marke gilt der Magenverstimmung eines anderen',
  '„Du bist das coolste Maskottchen …“': 'die Marke gilt dem Familienwitz danach, der ganze Stream hat den Satz ohne ihn',
  '„Bedauerlicherweise zahlt Adam pro Kilometer.“': 'die Marke gilt dem Monolog des Fahrers',
  '„In den Streams wirkt das immer nicht so laut und peinlich“': 'die Marke gilt den Passanten, Adam redet über BrunnenTV',
  '„Köln konnte den Vorsprung weiter ausbauen“': 'die Marke gilt dem Namen des Spenders',
  '„Als hätte man das in Currywurst Stufe 6 getunkt“': 'die Marke gilt dem Produkt, die Zeile nennt es nicht',
};

// --- was im Spiel steht --------------------------------------------------------------------------------------------
const norm = (s) => s.toLowerCase().replaceAll('’', "'").replace(/[^a-zäöüß0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const ohneTag = (s) => s.replace(/^\[[^\]]*\]\s*/, '');
/** Das längste Stück eines Zitats ab fünf Wörtern (zwischen Auslassungspunkten), wie es im Archiv stehen muss. */
const stueck = (text) => [...text.matchAll(/„([^“”]{8,})[“”]/g)].flatMap(([, z]) => z.split('…')).map(norm).filter((z) => z.split(' ').length >= 5).sort((a, b) => b.length - a.length)[0];
const zeile = (text, wo = 'Probe') => ({ text: ohneTag(text), wo, stueck: stueck(ohneTag(text)), quellen: [] });

// Die Proben zuerst: So standen die Zeilen im Spiel, und so müssen sie auffallen
const PROBEN = [
  ['Lappland-Spaziergang 2025: „Da haben wir einen Bären!“ Der Bär war Adam 🐻😂', 'Ort'],
  ['Göteborg: „Ein anonymer Mensch hat einen ‚Elsa auf den Bildschirm zaubern‘ spendiert.“ ❄️', 'Ort'],
  ['Netz weg? Angelcamp-Regie 2019: „… dann schmeißt man dem einfach ein Handy zu.“ 📱📵', 'Jahr'],
  ['Berchtesgaden: „Sieben Minuten live und schon die ganze Familie beleidigt“ 😂', 'Marke'],
  ['Keiner bietet mit? „Ich hab gedacht, das wär ein gemeinsames Projekt.“ 💃', 'Marke'],
].map(([text, was]) => ({ ...zeile(text), was }));
const zeilen = [...PROBEN, ...alleTexte().filter((t) => t.text.includes('„')).map((t) => zeile(t.text, `${t.datei}:${t.zeile}`)).filter((z) => z.stueck)];

// --- was das Archiv dazu weiß --------------------------------------------------------------------------------------
const schluessel = new Map(); // die ersten vier Wörter → Zeilen
for (const z of zeilen) {
  const k = z.stueck.split(' ', 4).join(' ');
  if (!schluessel.has(k)) schluessel.set(k, []);
  schluessel.get(k).push(z);
}
const eintrag = (text, quelle) => {
  const n = norm(text);
  const w = n.split(' ');
  for (let i = 0; i + 3 < w.length; i++) for (const z of schluessel.get(`${w[i]} ${w[i + 1]} ${w[i + 2]} ${w[i + 3]}`) ?? []) if (!z.quellen.includes(quelle) && n.includes(z.stueck)) z.quellen.push(quelle);
};
const KEIN_GAG = /\[[^[\]]*\bkein Gag\b[^\]]*\]/; // auch „[Werbung, kein Gag]“
const sek = (t) => (t ? String(t).split(':').reduce((a, x) => a * 60 + +x, 0) : 0);

// YouTube: Ort und Streamtag je Video; ein Video über eine Reise nennt sie je Abschnitt (stream_teile: ab Sekunde, Tag, Orte)
const videos = JSON.parse(lies('youtube/videos.json'));
const { videos: mehr, eintraege } = JSON.parse(lies('youtube/eintraege.json'));
// Zweite Lesung des Archivs. Auch kurze Zitate und Zahlen mit der angegebenen Stelle abgleichen.
// Bei einer späteren Berichtigung kann gerade das alte Zitat ganz aus der allgemeinen Suche fallen.
{
  const chat = readFileSync(new URL('../src/data-chat.js', import.meta.url), 'utf8');
  const belege = chat.split('\n').filter((s) => s.includes('// belegt: '));
  ok(belege.length >= 8, 'die Belege der zweiten Lesung fehlen');
  for (const zeile of belege) {
    const m = /'(.+)', \/\/ belegt: ([\w-]{11}) \((.+) (\d\d)\.(\d\d)\.(\d{4})\) ([\d:]+)$/.exec(zeile);
    ok(m, 'unlesbarer Beleg ' + zeile);
    if (!m) continue;
    const [, text, id, ort, tag, monat, jahr, zeit] = m;
    const v = videos[id];
    const quelle = eintraege.find((e) => e.id === id && sek(e.t) === sek(zeit) && !e.kein_gag);
    ok(v?.stream === [jahr, monat, tag].join('-') && v.ort?.includes(ort) && quelle, 'Beleg prüfen ' + zeile);
    if (!quelle) continue;
    const stellen = [...text.matchAll(/„([^“]+)“|(\d+(?:,\d+)? Euro)/g)];
    ok(stellen.length > 0, 'Zitat oder Betrag fehlt ' + zeile);
    for (const [, zitat, betrag] of stellen) ok(quelle.text.includes(zitat || betrag), 'Wortlaut oder Betrag prüfen ' + zeile);
  }
}

const orte = new Set();
for (const e of eintraege) {
  const v = videos[e.id];
  if (!v) continue;
  const t = sek(e.t);
  const teile = v.stream_teile?.filter(([ab, , ort], i, alle) => ort && ab <= t + 90 && (alle[i + 1]?.[0] ?? Infinity) >= t - 90);
  const wo = teile?.length ? teile.map(([, , ort]) => ort) : [v.ort, v.titel, mehr[e.id]?.kurz];
  const wann = teile?.length ? teile.map(([, tag]) => tag) : [v.stream || v.datum];
  eintrag(e.text, { id: `https://youtu.be/${e.id}?t=${t}`, wo: [...wo, e.text].join(' | '), wann: wann.join(' '), marke: KEIN_GAG.exec(e.text)?.[0] });
}
for (const v of Object.values(videos)) for (const o of (v.ort ?? '').split(/[,()/→:]| und /)) if (/^[A-ZÄÖÜ][\wäöüßÄÖÜ. '-]{2,}$/.test(o.trim())) orte.add(o.trim());
// Twitch: Clips und Streams mit der Zeile „Stream: Tag | Titel | Ort“ (sonst der Tag aus der Überschrift)
for (const datei of readdirSync(new URL('twitch/befunde/', ARCHIV)).filter((f) => f.endsWith('.md'))) {
  for (const teil of lies(`twitch/befunde/${datei}`).split(/^## /m).slice(1)) {
    const [kopf, ...rest] = teil.split('\n');
    const m = /\((?:twc|tw)-([\w-]+), (\d{4}-\d\d-\d\d)/.exec(kopf);
    if (!m) continue;
    const stream = rest.find((l) => l.startsWith('Stream: ')) ?? '';
    const kurz = rest.find((l) => l.startsWith('Kurzinhalt: ')) ?? '';
    for (const l of rest) if (/^(?:- \[|Kurzinhalt: )/.test(l)) eintrag(l, { id: `Twitch ${m[1]}`, wo: [kopf, stream, kurz, l].join(' | '), wann: stream.slice(8).split('|')[0] || m[2], marke: KEIN_GAG.exec(l)?.[0] });
  }
}
// BrunnenTV: Der Titel nennt den Ort
for (const teil of lies('brunnentv/befunde.md').split(/^## /m).slice(1)) {
  const [kopf, ...rest] = teil.split('\n');
  const m = /\(([\w-]{11}), (\d{4}-\d\d-\d\d)/.exec(kopf);
  if (m) for (const l of rest) if (l.startsWith('- [')) eintrag(l, { id: `https://youtu.be/${m[1]}`, wo: [kopf, l].join(' | '), wann: m[2], marke: KEIN_GAG.exec(l)?.[0] });
}

// --- der Vergleich -------------------------------------------------------------------------------------------------
const GLEICH = new Map([['Teplice', ['Teplitz']]]); // Ort → andere Namen desselben Orts
for (const p of places) {
  const namen = [p.key, p.name, p.name.replace(/ \(.*\)$/, '')];
  for (const o of namen) {
    orte.add(o);
    GLEICH.set(o, [...(GLEICH.get(o) ?? []), ...namen]);
  }
}
for (const o of ['Deutschland', 'Skandinavien-Tour', 'Weihnachtstour', 'Europa']) orte.delete(o); // passen immer oder sind kein Ort
const ORT = new RegExp(`(?<![\\wäöüßÄÖÜ-])(?:${[...orte].sort((a, b) => b.length - a.length).map((o) => o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\wäöüß])`, 'g');
const JAHR = /(?<![\d.,])20[012]\d(?![\d,€]| €|\.\d)/g;
/** Was an einer Zeile nicht zur Quelle passt: null oder { was: 'Marke' | 'Ort' | 'Jahr', text }. */
function einwand(z, trotzdem) {
  const neben = z.text.replace(/„[^“”]*[“”]/g, ' '); // was neben dem Zitat steht
  const jahre = neben.match(JAHR) ?? [];
  const namen = neben.match(ORT) ?? [];
  z.jahr = jahre.length > 0;
  z.ort = namen.length > 0;
  const quelle = z.quellen.slice(0, 3).map((q) => `${q.id} (${q.wann.trim()}, ${q.wo.split(' | ').slice(0, 2).join(' | ').slice(0, 90)})`).join('; ');
  if (!trotzdem && z.quellen.every((q) => q.marke)) return { was: 'Marke', text: `das Zitat steht nur in einem Eintrag, der nicht ins Spiel darf: ${z.quellen[0].marke}, ${quelle}` };
  if (z.jahr && !z.quellen.some((q) => jahre.some((j) => `${q.wann} ${q.wo}`.includes(j)))) return { was: 'Jahr', text: `das Jahr ${jahre.join(', ')} passt nicht zur Quelle ${quelle}` };
  if (z.ort && !z.quellen.some((q) => namen.some((o) => [o, ...(GLEICH.get(o) ?? [])].some((x) => q.wo.includes(x))))) return { was: 'Ort', text: `der Ort ${namen.join(', ')} passt nicht zur Quelle ${quelle}` };
  return null;
}
for (const p of PROBEN) {
  const e = p.quellen.length ? einwand(p) : null;
  ok(e?.was === p.was, `Probe: „${p.text}“ müsste am ${p.was} auffallen, gemeldet: ${e ? e.text : p.quellen.length ? 'nichts' : 'das Archiv kennt das Zitat nicht'}`);
}
const zahl = { quelle: 0, jahr: 0, ort: 0 };
const gebraucht = new Set();
for (const z of zeilen.slice(PROBEN.length)) {
  if (!z.quellen.length) continue;
  zahl.quelle++;
  const satz = z.quellen.every((q) => q.marke) && Object.keys(TROTZDEM).find((a) => z.text.includes(a));
  if (satz) gebraucht.add(satz);
  const e = einwand(z, satz);
  if (z.jahr) zahl.jahr++;
  if (z.ort) zahl.ort++;
  const mitAbsicht = e?.was === 'Ort' && Object.keys(VERGLEICH).find((a) => z.text.startsWith(a));
  if (mitAbsicht) gebraucht.add(mitAbsicht);
  ok(!e || mitAbsicht, `${z.wo}: ${z.text}\n        ${e?.text}`);
}
for (const [a, grund] of [...Object.entries(VERGLEICH), ...Object.entries(TROTZDEM)]) ok(gebraucht.has(a), `die Ausnahme „${a}“ (${grund}) braucht niemand mehr: aus der Liste oben streichen`);
// (die Schranken: Liest der Prüfstand das Archiv oder den Quelltext nicht mehr richtig, prüft er sonst still nichts)
ok(zahl.quelle > 2500 && zahl.jahr > 350 && zahl.ort > 500, `nur ${zahl.quelle} Zitate im Archiv gefunden, ${zahl.jahr} davon mit Jahr und ${zahl.ort} mit Ort`);

console.log(`${zeilen.length - PROBEN.length} Zitate ab fünf Wörtern, ${zahl.quelle} stehen wörtlich im Archiv: ${zahl.jahr} mit Jahr und ${zahl.ort} mit Ort verglichen`);
console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

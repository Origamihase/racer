// Prüft, ob INSIDER.md, README.md und „Über das Spiel“ (src/ui/menus.js) noch zum Spiel passen. Diese Texte erzählen, was
// vorkommt, wie oft und von wem. Ändert sich das Spiel, ändert sie niemand mit: In Runde 79 von Code-Audit 11 (24.12.2026)
// waren rund zwanzig Angaben überholt. OMI sagte laut Liste „Das Navi-Ziel wurde geändert.“, im Spiel längst einen anderen
// Satz, Herr Schönnbrun las Sprachdurchsagen vor, die Kevin spricht, und Frau Eber kam „einmal je Stream“ statt in jedem
// zwanzigsten.
//  1. Zahlen: Wo eine Zahl steht, die das Spiel kennt, stimmt sie. „rund 1.200“ darf um ein Zehntel danebenliegen, „über
//     7.500“ darf bis zu einem Viertel zu niedrig sein, ohne so ein Wort stimmt sie genau.
//  2. Zitate: Was in „…“ steht, kommt im Spiel wirklich vor. Was nur die Geschichte dahinter erzählt, steht in ERZAEHLT.
//  3. Namen: die Stimmen der Sprachdurchsagen, jeder Rahmen, jeder Artikel im Shop, die ganze Tabelle der Steuerung.
//  4. Wege: Jede Datei, jeder Ordner und jeder Befehl, den die Seiten nennen, ist da.
//   node tools/insider-test.mjs
import { existsSync, readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
import { alleTexte } from './lib/quelltexte.mjs';

installDom();
const D = await import('../src/data.js');
const { CHAT_MEHR } = await import('../src/data-chat.js');
const { LAND_CHAT, ORT_CHAT } = await import('../src/data-orte-chat.js');
const { ORT_DURCHSAGEN } = await import('../src/data-orte-durchsagen.js');
const { DURCHSAGE_ANTWORT } = await import('../src/data-memes.js');
const { BANNER } = await import('../src/data-aufschriften.js');
const { SCHILDER } = await import('../src/data-apostroph.js');
const { BERUFE, BERUF_KM } = await import('../src/data-berufe.js');
const { MARKT_ORTE } = await import('../src/data-weihnachtsmarkt.js');
const { ORTSSPENDEN, SPENDENGRUESSE, SPENDENZWECKE } = await import('../src/data-spenden.js');
const { AKKU_CARD } = await import('../src/game/akku.js');
const { FIVE_JOBS } = await import('../src/game/fivejobs.js');
const { REKORD_AIR } = await import('../src/game/game.js');
const { RAD } = await import('../src/game/gluecksrad.js');
const { CENT_RULE, MEMES } = await import('../src/game/memes.js');
const { FERNZIEL } = await import('../src/game/navi.js');
const { FUNKLOCH } = await import('../src/game/parts/ereignisse.js');
const { REGEN } = await import('../src/game/parts/spur-wetter.js');
const { AUKTION } = await import('../src/game/parts/ziel.js');
const { FIRST_START } = await import('../src/game/starts.js');
const { places } = await import('../src/map/graph.js');
const { controlRows } = await import('../src/ui/controls.js');
const { Menus } = await import('../src/ui/menus.js');
const { landmarkFor } = await import('../src/world/kit/landmarks.js');
const { GEGENDEN } = await import('../src/world/xxl/gegend.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};
const lies = (datei) => readFileSync(new URL('../' + datei, import.meta.url), 'utf8');
/** Eine Zeile je Absatz, ohne die Adressen der Links (dort stehen Zahlen, die niemand liest). */
const glatt = (text) => text.replace(/\]\([^)\s]*\)/g, ']').replace(/\s+/g, ' ');
const insider = lies('INSIDER.md');
const readme = lies('README.md');
const ueber = document.createElement('div');
Object.create(Menus.prototype).render_about(ueber);
const SEITEN = { 'INSIDER.md': glatt(insider), 'README.md': glatt(readme), 'Über das Spiel': glatt(ueber.textContent) };

// --- 1. Zahlen --------------------------------------------------------------------------------------------------------
const WORTE = { zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, dritten: 3, zwanzigsten: 20 };
const ZAHL = `(rund |über )?(\\d[\\d.]*(?:,\\d+)?|${Object.keys(WORTE).join('|')})(?![\\d\\p{L}])`;
const wert = (s) => WORTE[s.toLowerCase()] ?? Number(s.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
const passt = (wie, n, ist) => (/rund/i.test(wie) ? Math.abs(ist - n) <= n / 10 : /über/i.test(wie) ? ist >= n && ist <= n * 1.25 : ist === n);
/** Vergleicht einen Satz einer Seite mit dem Spiel: # steht für eine Zahl, soll nennt sie der Reihe nach. */
function zahlen(seite, satz, ...soll) {
  const muster = satz.split('#').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(ZAHL);
  const treffer = [...SEITEN[seite].matchAll(new RegExp(muster, 'giu'))];
  ok(treffer.length > 0, `${seite}: Den Satz „${satz}“ gibt es nicht mehr. Neu gefasst? Dann hier anpassen`);
  for (const t of treffer) soll.forEach((ist, i) => ok(passt(t[1 + 2 * i] ?? '', wert(t[2 + 2 * i]), ist), `${seite}: „${t[0]}“, im Spiel sind es ${ist}`));
}
/** So viele verschiedene Zeilen stehen in einem Vorrat, wie tief auch immer. */
const zeilen = (...vorrat) => {
  const alle = new Set();
  const geh = (v) => (typeof v === 'string' ? alle.add(v) : v && typeof v === 'object' && Object.values(v).forEach(geh));
  vorrat.forEach(geh);
  return alle.size;
};
const durchsagen = [...D.DURCHSAGEN, ...D.DURCHSAGEN_REGEN, ...D.DURCHSAGEN_SCHNEE, ...Object.values(ORT_DURCHSAGEN).flat()];
{
  const echteSpenden = [...ORTSSPENDEN, ...SPENDENGRUESSE, ...SPENDENZWECKE].filter((e) => e.q !== 'spiel').length;
  zahlen('INSIDER.md', 'nennt James im Chat jetzt # echte', echteSpenden);
  zahlen('INSIDER.md', '# Sprachdurchsagen im Spiel kamen so', durchsagen.filter((d) => DURCHSAGE_ANTWORT[d.adam]).length);
  zahlen('INSIDER.md', '# Chatzeilen aus dem Wissensarchiv', zeilen(CHAT_MEHR, ORT_CHAT, LAND_CHAT));
  zahlen('INSIDER.md', 'zusammen kann der Chat jetzt # Zeilen schreiben', zeilen(D.CHAT, ORT_CHAT, LAND_CHAT));
  zahlen('INSIDER.md', '# Sprachdurchsagen, mindestens # je Ort', Object.values(ORT_DURCHSAGEN).flat().length, Math.min(...places.map((p) => ORT_DURCHSAGEN[p.key]?.length ?? 0)));
  zahlen('INSIDER.md', 'hängen # verschiedene Banner', new Set(BANNER.map((b) => b.t)).size);
  zahlen('INSIDER.md', 'alle # Orte, im Ausland # Länder', places.length, new Set(places.map((p) => p.cc)).size - 1);
  zahlen('INSIDER.md', 'Brunnenplatz von # Orten ein Weihnachtsmarkt', Object.keys(MARKT_ORTE).length);
  // Wie in bauwerkchat-test zählt der freie Platz vor dem Bauwerk, auch wenn der Chat noch schweigt.
  zahlen('INSIDER.md', 'An # Orten steht am Brunnenplatz ein Bauwerk', places.filter((p) => landmarkFor(p).some((m) => m.frei === true)).length);
  zahlen('INSIDER.md', 'alle # Reisekilometer die nächste von #', BERUF_KM, BERUFE.length);
  zahlen('INSIDER.md', 'hängen # solche Schilder', Object.values(SCHILDER).filter((s) => s.fund === 'Deppenapostroph').length);
  zahlen('INSIDER.md', 'Etwa in jedem # Stream fragt der Chat, ob', Math.round(1 / MEMES.eberChance));
  zahlen('INSIDER.md', 'in etwa jedem # Stream einmal', Math.round(1 / CENT_RULE.chance));
  zahlen('INSIDER.md', 'bis zum Rekord von # Stunden # Minuten', Math.floor(REKORD_AIR / 3600), Math.round((REKORD_AIR % 3600) / 60));
  zahlen('INSIDER.md', 'BrunnenTV an # verschiedenen Orten', RAD.brunnen);
  zahlen('INSIDER.md', 'ein Rad mit # bis # zufälligen Orten', ...RAD.felder);
  zahlen('INSIDER.md', 'Streamer mit # bis # Partypeople', ...D.CREW.klein.n);
  zahlen('INSIDER.md', 'wenn es mindestens # sind', D.CREW.klein.pokal);

  zahlen('README.md', 'Jeder der # Zielorte', places.length);
  zahlen('README.md', 'Jeder der # Orte hat seinen', places.length);
  zahlen('README.md', 'Jede der # Gegenden', Object.keys(GEGENDEN).length);
  zahlen('README.md', 'auf # Brunnenplätzen Hütten', Object.keys(MARKT_ORTE).length);
  zahlen('README.md', 'Streamer mit # bis # Partypeople', ...D.CREW.klein.n);
  zahlen('README.md', 'mit den meisten Partypeople, ab #', D.CREW.klein.pokal);
  zahlen('README.md', '(oder # km davor), fällt der Zuschlag', AUKTION.lock);
  zahlen('README.md', 'Ab # Brunnen-Orten im Album bietet ganz selten jemand # € und mehr für einen Ort # bis # Minuten entfernt', FERNZIEL.brunnen, FERNZIEL.gebot[0], ...FERNZIEL.secs.map((s) => s / 60));
  zahlen('README.md', 'Funkloch (höchstens # je Stunde)', Math.floor(3600 / FUNKLOCH.gap[0]));
  zahlen('README.md', 'Regen (höchstens # Schauer je Stunde)', REGEN.stunde);
  zahlen('README.md', 'Bei # und bei # % warnt', ...AKKU_CARD.at);
  zahlen('README.md', '# davon muss man angehen', FIVE_JOBS.aktiv);

  zahlen('Über das Spiel', 'spätestens # km vor der Ankunft', AUKTION.lock);
}

// --- 2. Zitate --------------------------------------------------------------------------------------------------------
/**
 * Zitate, die nicht im Spiel vorkommen, weil die Seite dort die Geschichte dahinter erzählt: was Adam sagte, wie ein Video
 * heißt. Wer hier etwas einträgt, hat nachgesehen, dass die Seite nicht behauptet, es komme im Spiel vor. (Der Abschnitt über
 * die SkylineTV-LIVE-Stadt nennt durchweg solche Zitate, ihre Tafeln vergleicht serverfarm-test.)
 */
const ERZAEHLT = new Set([
  'ICH VERSAGE beim BULLENREITEN!', // die Überschrift des Videos aus Fort Worth
  'Der Schöne Brunnen in Nürnberg', 'Viele waren aus, viele waren an. Ein paar waren kaputt, andere hatten einen Zaun.',
  'So ein bisschen ist ihm das noch suspekt, ne?', 'Versuch alles zu verwenden.', 'Zieländerung von Bulgarien zu Bulgarien',
  'Ja, das war nur ein Spaß', 'Dein Superstream', 'Ab und zu mal, aber halt 10 Viewer maximal.', 'Aber irgendwann werden 12 draus.',
  'Dann wird es aber wieder nur 8.', 'einfach aus dem Nichts',
  'für erfolgreichen und netten Auftritt beim Erfinder von IRL, in Klammern Adam, damit das halt nicht unklar ist',
  'No KI, das heißt 100 % unqualifizierter Code … aber dafür Handmade.', 'Erikas Testkanal',
  'Ich glaube, das hängt damit zusammen, dass sie Erikas Testkanal mit Apostroph geschrieben haben.',
  'Ja, sofort die Kamera aus und sofort alles löschen! Sie löschen jetzt alle Frequenzen!',
  'Hier sehen Sie einen Adam …, der sich gerade bereit macht für seinen 50-Meter-Sprint durch den Brunnen',
  'Ganz schön rutschig im Brunnen, empfehle ich nicht.',
  // so fiel es im Video, im Spiel steht es kürzer oder mit einem Anlass davor (#652)
  'Hier ist ein ganzer Stand voller Mandarinen. Wirklich, die acht Meter Breite.', 'Ist ja klar. Hauptsache draußen ist Werbung drauf.',
  'schon ganz genau, wie ich keine Ahnung habe, wie ich das mache',
  'Genauso unmöglich wie Sie sind', 'dass mein Herz hier definitiv an Kasse 2 hängt', 'Es wurde gerannt am Beckenrand.',
  'Gibt es auch ein Übergabeprotokoll?', 'Guck mal, die fliegen auch nach 10 Sekunden runter.', 'lieber gar nicht', 'dass die Zuckerdose untergeht',
  // die Entwicklung im README
  'GitHub Actions', 'Pages', 'COMMON.md §9',
]);
/** Zitate, in denen das Spiel erst beim Spielen etwas einsetzt: So steht der Satz im Quelltext (␣: eine Lücke in `…${…}…`). */
const EINGESETZT = {
  'Zieländerung von Mannheim zu Mannheim 😂': 'Zieländerung von {ort} zu {ort} 😂',
  'Job 1 …': 'Job ␣: ␣␣', 'Job 5 …': 'Job ␣: ␣␣',
  'Gebt mir eine 3482.': 'Gebt mir eine {code}.',
  'Grün kaufen · 5 Cent': 'Grün kaufen',
  'Frankoniabrunnen, Würzburg': 'Frankoniabrunnen',
  'Titel des Tages: Trödel Mini Adam': 'Titel des Tages',
};
{
  const schrift = (s) => ' ' + s.toLowerCase().replace(/\{\w+\}|␣/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  const roh = alleTexte().map((t) => t.text);
  const texte = new Set(roh);
  // (eine Zeichenkette je Zeile, sonst entstünde ein Satz aus zweien; ein Text über mehrere Zeichenketten steht am Stück da)
  const spiel = roh.map(schrift).join('|') + '|' + schrift(roh.join('')) + '|' + schrift(lies('docs/index.html'));
  const imSpiel = (zitat) => zitat.split(/\s*…\s*/).every((teil) => !/[\p{L}\p{N}]/u.test(teil) || spiel.includes(schrift(teil)));
  const gebraucht = new Set();
  const ohneStadt = insider.replace(/^## Die SkylineTV-LIVE-Stadt$[\s\S]*?(?=^## )/m, '');
  ok(ohneStadt.length < insider.length - 5000 && /^## Frei erfunden$/m.test(ohneStadt), 'INSIDER.md: Den Abschnitt über die SkylineTV-LIVE-Stadt findet der Prüfstand nicht');
  let n = 0;
  for (const [datei, text] of [['INSIDER.md', ohneStadt], ['README.md', readme]]) {
    // (in den Tabellen steht hinten die Quelle, dort heißen Zitate nach dem Video)
    const lesbar = text.split('\n').map((z) => (datei === 'INSIDER.md' && z.startsWith('| ') ? z.split(' | ').slice(0, 2).join(' | ') : z)).join('\n');
    for (const [, zitat] of glatt(lesbar).matchAll(/„([^„“]+)“/g)) {
      n++;
      gebraucht.add(zitat);
      if (EINGESETZT[zitat]) ok(texte.has(EINGESETZT[zitat]), `${datei}: „${zitat}“: Den Satz „${EINGESETZT[zitat]}“ gibt es im Spiel nicht mehr`);
      else if (!ERZAEHLT.has(zitat)) ok(imSpiel(zitat), `${datei}: „${zitat}“ kommt im Spiel nicht vor. Erzählt die Seite nur die Geschichte dahinter? Dann in ERZAEHLT eintragen`);
      else ok(!imSpiel(zitat), `„${zitat}“ steht in ERZAEHLT, kommt aber im Spiel vor: dort streichen`);
    }
  }
  ok(n > 150, `nur ${n} Zitate gefunden`);
  for (const z of [...ERZAEHLT, ...Object.keys(EINGESETZT)]) ok(gebraucht.has(z), `„${z}“ steht in ERZAEHLT oder EINGESETZT, aber auf keiner Seite mehr`);
  // (findet der Vergleich einen Satz, den es nicht gibt?)
  ok(!imSpiel('Das Navi-Ziel wurde geändert.') && !imSpiel('Moment, ich rechne kurz') && imSpiel('Das Naviziel wurde von … umgestellt'), 'der Vergleich der Zitate greift nicht');
}

// --- 3. Namen ---------------------------------------------------------------------------------------------------------
{
  const zeile = (anfang) => insider.split('\n').find((z) => z.startsWith(`| ${anfang} |`)) ?? '';
  // wer die Sprachdurchsagen spricht: genau die Stimmen, die eine haben
  const satz = /\| Sprachdurchsagen und Sprachstudio \| (.*?) lesen Grüße vor/.exec(insider)?.[1] ?? '';
  const sprechen = new Set(durchsagen.map((d) => D.VOICES[d.voice].label));
  ok(sprechen.size >= 5, `nur ${sprechen.size} Stimmen sprechen Durchsagen`);
  for (const { label } of Object.values(D.VOICES)) ok(satz.includes(label) === sprechen.has(label), `INSIDER.md: ${label} ${sprechen.has(label) ? 'spricht Sprachdurchsagen, fehlt aber' : 'steht bei den Sprachdurchsagen, spricht aber keine'}`);
  // jeder Rahmen aus dem Live-Bereich („Rosenrahmen“ steht in der Aufzählung als „Rosen-“)
  const rahmen = zeile('Rahmen').toLowerCase();
  for (const r of D.RAHMEN) ok(rahmen.includes(r.name.toLowerCase().replace(/(-bild|-)?rahmen$| im stream$/, '')), `INSIDER.md, Rahmen: ${r.name} fehlt`);
  // jeder Artikel im Shop (die Andenken stehen dort zusammen als „Sammlung“)
  const shop = /- \*\*Shop:\*\*(.*?)(?=- \*\*)/.exec(SEITEN['README.md'])?.[1] ?? '';
  for (const s of D.SHOP) ok(shop.includes(s.cat === 'Sammlung' ? s.cat : s.name.replace(/s-Boost$|-Update$/, '')), `README.md, Shop: ${s.name} fehlt`);
  // die ganze Steuerung: dieselben Tasten, Knöpfe und Touch-Knöpfe wie in der Übersicht im Spiel, jede Zeile einmal
  const wort = (s) => /^\p{L}+/u.exec(s)?.[0];
  const satzAus = (liste) => [...liste].map((s) => s.replace('✚', 'Steuerkreuz').replace(/^◀ (\p{L}+) ▶$/u, '$1').replace('🔌 ', '').trim().toLowerCase()).sort().join(' · ');
  const tabelle = readme.split('\n## Steuerung\n')[1].trim().split('\n\n')[0].split('\n').slice(2).map((z) => z.split('|').slice(1, -1).map((s) => s.trim()));
  const rows = controlRows();
  ok(tabelle.length === rows.length, `README.md, Steuerung: ${tabelle.length} Zeilen, im Spiel sind es ${rows.length}`);
  for (const r of rows) {
    const treffer = tabelle.filter(([name]) => wort(name) === wort(r.text));
    ok(treffer.length === 1, `README.md, Steuerung: „${r.text}“ steht ${treffer.length}-mal da`);
    for (const [name, ...felder] of treffer) {
      [r.keys, r.pad, r.touch].forEach((soll, i) => {
        const ist = felder[i] === '–' ? [] : felder[i].split(/ oder | \/ /);
        ok(satzAus(ist) === satzAus(soll), `README.md, Steuerung, „${name}“: „${felder[i]}“, im Spiel ${soll.join(' oder ') || 'nichts'}`);
      });
    }
  }
  // wo der Stream beginnt und wo geladen wird
  ok(SEITEN['INSIDER.md'].includes(`Der erste Stream beginnt am Supercharger in ${FIRST_START}, jeder weitere`), 'INSIDER.md: wo ein Stream beginnt');
  for (const seite of ['README.md', 'Über das Spiel']) {
    const laden = /Geladen wird[^.]*\./.exec(SEITEN[seite])?.[0] ?? '';
    for (const w of ['Ausfahrten', 'Rasthöfen', 'Ladesäule']) ok(laden.includes(w), `${seite}, wo geladen wird: ${w} fehlt in „${laden}“`);
  }
}

// --- 4. Wege ----------------------------------------------------------------------------------------------------------
{
  const befehle = JSON.parse(lies('package.json')).scripts;
  let n = 0;
  for (const [datei, text] of [['INSIDER.md', insider], ['README.md', readme]]) {
    // Links auf Dateien des Repos und Namen in `…`; docs/game.js entsteht erst beim Bauen
    const wege = [...text.matchAll(/\]\((?!https?:|#)([^)#\s]+)/g), ...text.matchAll(/`((?:src|tools|plan|docs|\.github)\/[\w./-]*)`/g)].map((m) => m[1]);
    for (const w of new Set(wege)) {
      n++;
      ok(w === 'docs/game.js' || existsSync(new URL('../' + w, import.meta.url)), `${datei}: ${w} gibt es nicht`);
    }
    for (const [, b] of text.matchAll(/npm run ([\w-]+)/g)) ok(!!befehle[b], `${datei}: npm run ${b} gibt es nicht`);
  }
  ok(n > 20, `nur ${n} Wege gefunden`);
}

console.log(fails ? `insider-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `insider-test: alles grün (${checks} Prüfungen)`);
if (fails) process.exit(1);

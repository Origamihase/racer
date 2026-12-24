// Was mit dem Spiel ausgeliefert wird (docs/ auf GitHub Pages), entstanden aus Code-Audit 11 (19.12.2026, Prüfer
// „lieferung“): node tools/auslieferung-test.mjs
// - D5: build.mjs bricht bei jeder Warnung von esbuild ab. Ein Name, den three.js nicht exportiert (`THREE.GibtEsNicht`,
//   nach einem Update oder vertippt), war nur eine Warnung „Import … will always be undefined“: game.js wurde
//   geschrieben, „Spiel bauen“ blieb grün, und der Spieler sah „… is not a constructor“. Geprüft: Das Spiel baut mit
//   den Optionen von build.mjs ohne Warnung, und bauen() wirft bei einer (Gegenprobe mit THREE.GibtEsNicht).
// - D1: Die MIT-Lizenz von three.js verlangt Copyright-Vermerk und Erlaubnistext in jeder Kopie; build.mjs warf den
//   Vermerk weg (legalComments 'none'), und „Über das Spiel“ nannte three.js nicht. Die ganze Art: Jedes Paket aus
//   node_modules, dessen Code im Bundle landet, steht in LIBRARIES (src/ui/nachweise.js) mit dem Wortlaut seiner
//   LICENSE; das Bundle trägt Vermerk und Erlaubnistext, und „Über das Spiel“ zeigt beides (am echten render_about).
// - D2: „Über das Spiel“ behauptete „ohne Bilder- oder Tondateien“, in docs/audio liegen drei MP3. Die ganze Art: Jede
//   Datei in docs/ außer dem Code (index.html, style.css, game.js) steht in MEDIA (src/ui/nachweise.js) mit Herkunft,
//   jede Mediendatei, die src/ lädt, auch; „Über das Spiel“ zeigt jeden Eintrag und sagt nicht „ohne Tondateien“.
// - Vorschau (22.12.2026): Ein geteilter Link zeigte in Discord und WhatsApp nur Text. Der Kopf von index.html nennt jetzt
//   ein Bild aus dem Spiel; geprüft wird, was diese Seiten davon verlangen, sonst zeigen sie es wortlos nicht.
// - Zeichen (24.12.2026): Im Browser-Tab stand „LIVE“ mit abgeschnittenem E, in Safari vor Version 26 gar nichts. Jetzt ist es
//   OMI; geprüft wird, dass jeder Browser ein Bild findet, das er versteht, und dass alle dieselbe OMI zeigen.
// - Lizenz (24.12.2026): Das Projekt hatte keine. LICENSE.md trägt den unveränderten Wortlaut der PolyForm Noncommercial
//   License 1.0.0, und README, package.json, game.js und „Über das Spiel“ sagen dasselbe.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { options, bauen } from '../build.mjs';
import { node, all, installDom } from './lib/fakedom.mjs';
import { MAP_SOURCES } from '../src/map/credits.js';
import { LIBRARIES, MEDIA, SPIEL_LIZENZ } from '../src/ui/nachweise.js';
import { quellenFehler } from './lib/quellen.mjs';
import { ADAMS_IDEE, GAME_NAME } from '../src/data.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);

// ---------- D5: keine Warnung beim Bauen, und eine Warnung bricht ab ----------
// (wie build.mjs, nur im Speicher: Kein Prüfstand schreibt nach docs/, das Pages-Artefakt ist das gebaute Bundle)
const leise = { ...options, write: false, logLevel: 'silent', metafile: true };
let r = null;
try {
  r = await bauen(leise);
} catch (e) {
  ok(false, `build.mjs: ${e.message}`);
}
ok(!!r && r.warnings.length === 0, `build.mjs: esbuild meldet ${r?.warnings.length} Warnung(en)`);
{
  const { entryPoints: _, ...ohneEingang } = leise;
  const fehlt = { contents: "import * as THREE from 'three';\nconsole.warn(new THREE.GibtEsNicht());\n", resolveDir: ROOT, sourcefile: 'gegenprobe.js' };
  let geworfen = null;
  try {
    await bauen({ ...ohneEingang, stdin: fehlt });
  } catch (e) {
    geworfen = e;
  }
  ok(geworfen && /will always be undefined/.test(geworfen.message), `Gegenprobe: bauen() wirft bei „THREE.GibtEsNicht“ nicht (${geworfen?.message ?? 'kein Fehler'})`);

  // Auch auf der Platte zählt nur der letzte gelungene Bau. Im eigenen Verzeichnis, nie im docs/ der Auslieferung.
  const dir = mkdtempSync(join(tmpdir(), 'auslieferung-'));
  try {
    const outfile = join(dir, 'game.js');
    const disk = { ...ohneEingang, write: true, outfile };
    const gueltig = (wort) => bauen({ ...disk, stdin: { contents: `console.log('${wort}')` } });
    for (const vorhanden of [false, true]) {
      if (vorhanden) await gueltig('vorher');
      const vorher = vorhanden && readFileSync(outfile);
      let fehler;
      try {
        await bauen({ ...disk, stdin: fehlt });
      } catch (e) {
        fehler = e;
      }
      ok(/will always be undefined/.test(fehler?.message), 'Die Warnung muss auch beim Schreiben den Bau abbrechen');
      ok(vorhanden ? vorher.equals(readFileSync(outfile)) : !existsSync(outfile), 'Trotz Warnung wurde game.js geschrieben');
    }
    await gueltig('nachher');
    ok(readFileSync(outfile, 'utf8').includes('nachher'), 'Die Korrektur nach einer Warnung kommt nicht an');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---------- D1: Bibliotheken im Bundle mit Vermerk und Lizenztext ----------
const bundle = r ? r.outputFiles[0].text : '';
const pakete = r ? [...new Set(Object.keys(r.metafile.inputs).filter((f) => f.includes('node_modules/')).map((f) => {
  const teile = f.split('node_modules/').pop().split('/');
  return teile[0].startsWith('@') ? teile.slice(0, 2).join('/') : teile[0];
}))] : [];
ok(pakete.includes('three'), `Pakete im Bundle: [${pakete.join(', ')}] – three fehlt, liest der Prüfstand die Eingaben von esbuild richtig?`);
for (const p of pakete) ok(LIBRARIES.some((l) => l.pkg === p), `Paket ${p} steckt in game.js, fehlt aber in LIBRARIES (src/ui/nachweise.js): Copyright und Lizenztext müssen mit ausgeliefert werden`);
/** Absätze eines Lizenztexts, Zeilen eines Absatzes zu einer zusammengezogen. */
const absaetze = (t) => t.split(/\n\s*\n/).map((a) => a.replace(/\s+/g, ' ').trim()).filter(Boolean);
for (const l of LIBRARIES) {
  let datei = '';
  try {
    datei = readFileSync(join(ROOT, 'node_modules', l.pkg, 'LICENSE'), 'utf8');
  } catch {
    ok(false, `${l.pkg}: node_modules/${l.pkg}/LICENSE nicht lesbar`);
  }
  const soll = absaetze(datei);
  ok(JSON.stringify(soll) === JSON.stringify(l.licenseText), `${l.name}: licenseText weicht vom Wortlaut in node_modules/${l.pkg}/LICENSE ab (nach einem Update nachführen) – erster Unterschied: „${soll.find((a, i) => a !== l.licenseText[i]) ?? l.licenseText[soll.length]}“`);
  ok(soll.some((a) => a.includes(l.by.replace(/^Copyright /, ''))), `${l.name}: „${l.by}“ steht so nicht in LICENSE`);
  // (esbuild schreibt "…" in Zeichenketten als \"…\" oder in anderen Anführungszeichen, © als \xA9)
  const esc = (a) => a.replace(/[^ -~\n\t]/g, (c) => (c.charCodeAt(0) < 256 ? '\\x' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0') : '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')));
  for (const a of l.licenseText) ok([a, esc(a)].some((x) => bundle.includes(x) || bundle.includes(x.replace(/"/g, '\\"'))), `${l.name}: Absatz der Lizenz fehlt in game.js: „${a.slice(0, 60)}…“`);
  if (l.pkg !== 'three') continue;
  ok(/@license[\s\S]{0,80}Copyright 2010-\d{4} Three\.js Authors[\s\S]{0,40}SPDX-License-Identifier: MIT/.test(bundle), 'game.js: der Vermerk „@license Copyright … Three.js Authors / SPDX-License-Identifier: MIT“ von three.js fehlt (build.mjs, legalComments)');
}
// ---------- Vorschau: was Discord, WhatsApp und andere zu einem Link zeigen ----------
/** Breite und Höhe eines JPEG aus seinem Rahmenkopf (SOF), null, wenn es keines ist. */
function jpegMasse(b) {
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) return null;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) {
    const art = b[i + 1];
    if (art >= 0xc0 && art <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(art)) return { b: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
  }
  return null;
}
/** Alles, woran die Vorschau scheitert: html ist der Kopf der Seite, lies(datei) der Inhalt einer Datei aus docs/. */
function vorschauFehler(html, lies) {
  const f = [];
  const meta = (name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))?.[1] ?? '';
  const titel = html.match(/<title>([^<]*)<\/title>/)?.[1];
  if (titel !== GAME_NAME) f.push(`<title> ist „${titel}“, das Spiel heißt „${GAME_NAME}“`);
  if (meta('og:title') !== titel) f.push(`og:title „${meta('og:title')}“ ist nicht der Titel der Seite`);
  if (!meta('description') || meta('og:description') !== meta('description')) f.push('og:description ist nicht die Beschreibung der Seite');
  if (meta('twitter:card') !== 'summary_large_image') f.push('twitter:card fehlt: Das Bild erscheint sonst nur als kleines Quadrat');
  // (eine Adresse ohne https://… verstehen nicht alle: Sie laden das Bild von ihrem eigenen Rechner)
  const seite = meta('og:url');
  const adresse = meta('og:image');
  if (!/^https:\/\/[^/]+\/(?:[^?#]+\/)?$/.test(seite)) f.push(`og:url „${seite}“ ist keine volle Adresse eines Ordners`);
  if (!seite || !adresse.startsWith(seite)) return [...f, `og:image „${adresse}“ liegt nicht unter ${seite || 'og:url'}`];
  const datei = adresse.slice(seite.length);
  const inhalt = lies(datei);
  if (!inhalt) return [...f, `og:image nennt docs/${datei}, die Datei gibt es nicht`];
  const m = jpegMasse(inhalt);
  if (!m) return [...f, `docs/${datei} ist kein JPEG`];
  if (m.b !== Number(meta('og:image:width')) || m.h !== Number(meta('og:image:height'))) f.push(`docs/${datei} ist ${m.b} × ${m.h}, der Kopf nennt ${meta('og:image:width')} × ${meta('og:image:height')}`);
  // (1,91 : 1 zeigen alle ohne Beschnitt; über 300 KB lässt WhatsApp das Bild auf manchen Geräten weg)
  if (Math.abs(m.b / m.h - 1.91) > 0.02 || m.b < 1200) f.push(`docs/${datei} ist ${m.b} × ${m.h}, gebraucht werden mindestens 1200 × 630 im Verhältnis 1,91 : 1`);
  if (inhalt.length > 300_000) f.push(`docs/${datei} hat ${Math.round(inhalt.length / 1000)} KB, höchstens 300`);
  if (!meta('og:image:alt')) f.push('og:image:alt fehlt: Wer das Bild nicht sieht, bekommt es nicht vorgelesen');
  return f;
}
const SEITE = readFileSync(join(ROOT, 'docs', 'index.html'), 'utf8');
const ausDocs = (datei) => (existsSync(join(ROOT, 'docs', datei)) ? readFileSync(join(ROOT, 'docs', datei)) : null);
for (const f of vorschauFehler(SEITE, ausDocs)) ok(false, `Vorschau eines geteilten Links: ${f}`);
// (Gegenproben: jede Zeile einmal verdorben, und der Kopf, wie er bis zum 22.12.2026 war)
for (const [was, von, nach] of [
  ['Adresse ohne https', /(og:image" content=")https:[^"]*\//, '$1'],
  ['Datei, die es nicht gibt', 'vorschau.jpg', 'gibt-es-nicht.jpg'],
  ['falsche Breite', 'width" content="1200"', 'width" content="600"'],
  ['anderer Titel', 'og:title" content="Mini', 'og:title" content="Maxi'],
  ['ohne Vorschau', /\n {2}<meta (?:property="og:|name="twitter:)[^\n]*/g, ''],
]) {
  const verdorben = SEITE.replace(von, nach);
  ok(verdorben !== SEITE && vorschauFehler(verdorben, ausDocs).length > 0, `Gegenprobe der Vorschau: „${was}“ fällt nicht auf`);
}
ok(vorschauFehler(SEITE, (d) => Buffer.concat([ausDocs(d) ?? Buffer.alloc(0), Buffer.alloc(300_000)])).length > 0, 'Gegenprobe der Vorschau: ein zu großes Bild fällt nicht auf');
// Das Bild ist eines aus dem Spiel, gezeichnet von tools/vorschaubild.mjs. Das Spiel selbst lädt es nie: „ohne Bilddateien“
// in „Über das Spiel“ stimmt weiter, in MEDIA gehört es deshalb nicht
const VORSCHAU = SEITE.match(/og:image" content="[^"]*\/([^"/]+)"/)?.[1];

// ---------- Zeichen: OMI im Browser-Tab und auf dem Home-Bildschirm ----------
/** Was der Kopf der Seite als Zeichen nennt: [{ rel, href, type, sizes }]. */
const zeichenVon = (html) => [...html.matchAll(/<link ([^>]*\brel="(?:icon|apple-touch-icon)"[^>]*)>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, wert]) => [name, wert])));
/** Der Kasten um alles Weiße im Bild, das sind OMIs Augen: { b, h } und wie hell es genau dazwischen ist (0 bis 255). */
function augenIn(png) {
  const k = { x0: Infinity, y0: Infinity, x1: -1, y1: -1 };
  const hell = (x, y) => Math.min(...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 4));
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      if (hell(x, y) < 250) continue;
      Object.assign(k, { x0: Math.min(k.x0, x), y0: Math.min(k.y0, y), x1: Math.max(k.x1, x), y1: Math.max(k.y1, y) });
    }
  }
  if (k.x1 < 0) return { b: 0, h: 0, mitte: 255 };
  return { b: k.x1 - k.x0 + 1, h: k.y1 - k.y0 + 1, mitte: hell((k.x0 + k.x1) >> 1, (k.y0 + k.y1) >> 1) };
}
/** Alles, woran ein Zeichen scheitert (der Browser zeigt dann wortlos eine Weltkugel): html und lies wie bei der Vorschau. */
function zeichenFehler(html, lies) {
  const f = [];
  const alle = zeichenVon(html);
  const svg = alle.find((z) => z.rel === 'icon' && z.type === 'image/svg+xml');
  const quelle = svg && lies(svg.href)?.toString('utf8');
  if (!quelle) return [`kein SVG für den Tab, oder die Datei fehlt in docs/ (${svg?.href.slice(0, 40)})`];
  // (Schrift ist auf jedem Rechner anders breit, und was das Bild von außen holt, lädt der Browser für ein Zeichen nicht)
  if (/<text\b/.test(quelle)) f.push(`docs/${svg.href} enthält Schrift: Auf manchem Rechner ist sie abgeschnitten`);
  if (/(?:href="|url\()(?!#)/.test(quelle)) f.push(`docs/${svg.href} holt etwas von außen, im Tab fehlt es dann`);
  const kaesten = [...(quelle.match(/<g id="augen"[^>]*>([\s\S]*?)<\/g>/)?.[1] ?? '').matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  if (kaesten.length !== 2) return [...f, `docs/${svg.href}: OMIs zwei Augen (<g id="augen">) nicht gefunden`];
  // (die Linie um jedes Auge ist 2 breit, je 1 davon liegt außerhalb seines Kastens)
  const soll = (kaesten[1][0] + kaesten[1][1] - kaesten[0][0] + 2) / (kaesten[0][2] + 2);
  for (const [wo, rel, breite, durchsichtig] of [['Tab in Safari vor Version 26', 'icon', 96, true], ['Home-Bildschirm', 'apple-touch-icon', 180, false]]) {
    const z = alle.find((l) => l.rel === rel && l !== svg);
    const inhalt = z && lies(z.href);
    if (!inhalt) {
      f.push(`${wo}: kein Bild, oder die Datei fehlt in docs/ (${z?.href})`);
      continue;
    }
    const png = PNG.sync.read(inhalt);
    if (png.width !== breite || png.height !== breite) f.push(`${wo}: docs/${z.href} ist ${png.width} × ${png.height}, gebraucht werden ${breite} × ${breite}`);
    if (rel === 'icon' && z.sizes !== `${png.width}x${png.height}`) f.push(`${wo}: docs/${z.href} ist ${png.width} × ${png.height}, der Kopf nennt ${z.sizes}`);
    // (das iPhone malt schwarz, was auf dem Home-Bildschirm durchsichtig ist; im Tab ist die Ecke neben der Kugel frei)
    if ((png.data[3] === 0) !== durchsichtig) f.push(`${wo}: Die Ecke von docs/${z.href} ist ${durchsichtig ? 'nicht ' : ''}durchsichtig`);
    const augen = augenIn(png);
    if (Math.abs(augen.b / augen.h / soll - 1) > 0.05 || augen.mitte > 60) f.push(`${wo}: docs/${z.href} zeigt nicht dieselben Augen wie docs/${svg.href} – nach einer Änderung „node tools/favicon.mjs“`);
  }
  return f;
}
for (const f of zeichenFehler(SEITE, ausDocs)) ok(false, `Zeichen der Seite: ${f}`);
// (Gegenproben: das Zeichen, wie es bis zum 24.12.2026 war, und jeder Teil einmal verdorben)
{
  const OMI = readFileSync(join(ROOT, 'docs', 'omi.svg'), 'utf8');
  const mit = (von, nach) => (datei) => (datei === 'omi.svg' ? Buffer.from(OMI.replace(von, nach)) : ausDocs(datei));
  const ohneZeichen = SEITE.replace(/ {2}<link [^>]*rel="(?:icon|apple-touch-icon)"[^>]*>\n/g, '');
  for (const [was, html, lies] of [
    ['kein Zeichen', ohneZeichen, ausDocs],
    ['nur ein SVG in der Seite', ohneZeichen.replace('</head>', '<link rel="icon" href="data:image/svg+xml,%3Csvg%3E" type="image/svg+xml"></head>'), ausDocs],
    ['Datei, die es nicht gibt', SEITE.replace('omi.svg" type', 'gibt-es-nicht.svg" type'), ausDocs],
    ['kein Bild für Safari', SEITE.replace(/ {2}<link rel="icon" href="omi-96[^\n]*\n/, ''), ausDocs],
    ['kein Bild für den Home-Bildschirm', SEITE.replace(/ {2}<link rel="apple-touch-icon"[^\n]*\n/, ''), ausDocs],
    ['durchsichtig auf dem Home-Bildschirm', SEITE.replace('omi-180.png', 'omi-96.png'), ausDocs],
    ['falsche Größe', SEITE.replace('sizes="96x96"', 'sizes="32x32"'), ausDocs],
    ['Schrift im Bild', SEITE, mit('</svg>', '<text x="28" y="40">LIVE</text></svg>')],
    ['etwas von außen', SEITE, mit('</svg>', '<image href="vorschau.jpg"/></svg>')],
    ['andere Augen als im PNG', SEITE, mit(/height="12"/g, 'height="9"')],
  ]) ok((html !== SEITE || lies !== ausDocs) && zeichenFehler(html, lies).length > 0, `Gegenprobe des Zeichens: „${was}“ fällt nicht auf`);
}

// ---------- D2: jede Ton- und Bilddatei mit Herkunft ----------
// (der Code der Seite: index.html und style.css aus dem Repo, game.js aus build.mjs, dazu ihr Vorschaubild und ihre Zeichen –
// alles andere in docs/ ist eine Datei, die jemandem gehört)
const CODE = ['index.html', 'style.css', 'game.js', VORSCHAU, ...zeichenVon(SEITE).map((z) => z.href)];
const dateien = readdirSync(join(ROOT, 'docs'), { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => join(d.parentPath ?? d.path, d.name).slice(join(ROOT, 'docs').length + 1).split('\\').join('/'))
  .filter((f) => !CODE.includes(f));
ok(dateien.some((f) => f.startsWith('audio/')), `docs/: keine Datei unter audio/ gefunden (${dateien.join(', ')}) – liest der Prüfstand den richtigen Ordner?`);
for (const f of dateien) ok(MEDIA.some((m) => m.file === f), `docs/${f} wird ausgeliefert, steht aber nicht in MEDIA (src/ui/nachweise.js): wo es läuft und von wem es ist`);
for (const m of MEDIA) ok(existsSync(join(ROOT, 'docs', m.file)), `MEDIA nennt docs/${m.file}, die Datei gibt es nicht`);
// was src/ als Datei lädt (eine Zeichenkette, die auf eine Endung von Ton, Bild, Schrift oder Modell endet)
const MEDIEN = /['"`]([\w./-]+\.(?:mp3|ogg|oga|wav|m4a|aac|opus|flac|webm|mp4|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|glb|gltf))['"`]/gi;
const geladen = new Set();
for (const d of readdirSync(join(ROOT, 'src'), { recursive: true, withFileTypes: true })) {
  if (!d.isFile() || !d.name.endsWith('.js')) continue;
  for (const m of readFileSync(join(d.parentPath ?? d.path, d.name), 'utf8').matchAll(MEDIEN)) geladen.add(m[1].replace(/^\.\//, ''));
}
ok(geladen.size >= 3, `src/ lädt nur ${geladen.size} Mediendateien (${[...geladen].join(', ')}) – findet der Prüfstand sie?`);
for (const f of geladen) ok(MEDIA.some((m) => m.file === f), `src/ lädt ${f}, das steht aber nicht in MEDIA (src/ui/nachweise.js)`);

// ---------- Lizenz: keine kommerzielle Nutzung ----------
// (der Wortlaut ist die Datei PolyForm-Noncommercial-1.0.0.md aus github.com/polyformproject/polyform-licenses, Stand 1.0.0:
// Eine Lizenz mit eigenen Änderungen wäre eine andere)
const WORTLAUT = 'c0ea4a896d2c8c394b29f9427589996db826cd501c512279ff0ed3ef48fabbe5';
const lizenzFehler = (md) => {
  const ab = md.indexOf('# PolyForm Noncommercial License 1.0.0\n');
  const f = [];
  if (ab < 0 || createHash('sha256').update(md.slice(ab)).digest('hex') !== WORTLAUT) f.push('der Wortlaut der PolyForm Noncommercial License 1.0.0 ist verändert');
  if (!/^Required Notice: Copyright .+/m.test(md.slice(0, Math.max(ab, 0)))) f.push('die Zeile „Required Notice“ fehlt');
  return f;
};
{
  const md = readFileSync(join(ROOT, 'LICENSE.md'), 'utf8').replace(/\r\n/g, '\n');
  for (const f of lizenzFehler(md)) ok(false, `LICENSE.md: ${f}`);
  for (const [was, falsch] of [
    ['ein Wort geändert', md.replace('Any noncommercial purpose', 'Any purpose')],
    ['ohne Required Notice', md.replace(/^Required Notice: Copyright.*\n/m, '')],
  ]) ok(falsch !== md && lizenzFehler(falsch).length > 0, `Gegenprobe der Lizenz: „${was}“ fällt nicht auf`);
  ok(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).license === 'SEE LICENSE IN LICENSE.md', 'package.json verweist nicht auf LICENSE.md');
  ok(/kommerzielle Nutzung\s+ist nicht erlaubt/.test(readFileSync(join(ROOT, 'README.md'), 'utf8')), 'README.md sagt nicht, dass eine kommerzielle Nutzung nicht erlaubt ist');
  ok(!r || r.outputFiles[0].text.slice(0, 600).includes('PolyForm Noncommercial 1.0.0'), 'game.js nennt am Anfang die Lizenz des Spiels nicht');
}

// „Über das Spiel“ am echten render_about: Name, Copyright, Lizenz und der Lizenztext zum Aufklappen (D1); jede Datei aus
// MEDIA, und kein „ohne Tondateien“ / „ohne Bilddateien“, wenn es solche gibt (D2)
{
  installDom();
  const { Menus } = await import('../src/ui/menus.js');
  const s = node('div');
  Object.create(Menus.prototype).render_about(s);
  const text = s.textContent;
  // (Adams eigene Idee zu einem SkylineTV-LIVE-Spiel: Der Absatz steht da, sein Link führt genau an die Stelle im Video)
  const idee = all(s).find((n) => n.tag === 'p' && n.textContent.startsWith(ADAMS_IDEE.t));
  const link = idee && all(idee).find((n) => n.tag === 'a');
  ok(link?.textContent === ADAMS_IDEE.link && link.href === `https://youtu.be/${ADAMS_IDEE.q}`, `Über das Spiel: Adams Idee führt nach ${link?.href}`);
  const sek = Number(ADAMS_IDEE.q.split('?t=')[1]);
  ok(ADAMS_IDEE.link.includes(`ab ${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}`), `„${ADAMS_IDEE.link}“ nennt eine andere Stelle als ${ADAMS_IDEE.q}`);
  for (const f of quellenFehler(ADAMS_IDEE.q)) ok(false, `Adams Idee: ${f}`);
  ok(text.includes(SPIEL_LIZENZ.text) && /kommerzielle Nutzung ist nicht erlaubt/.test(SPIEL_LIZENZ.text), 'Über das Spiel sagt nicht, dass eine kommerzielle Nutzung nicht erlaubt ist');
  ok(all(s).some((n) => n.tag === 'a' && n.href === SPIEL_LIZENZ.url && n.textContent === SPIEL_LIZENZ.name), 'Über das Spiel: der Link zur Lizenz des Spiels fehlt');
  for (const m of MEDIA) ok(text.includes(`${m.what}: ${m.by}`), `Über das Spiel: „${m.what}: ${m.by}“ (docs/${m.file}) fehlt`);
  const ton = MEDIA.some((m) => /\.(mp3|ogg|oga|wav|m4a|aac|opus|flac)$/i.test(m.file));
  const bild = MEDIA.some((m) => /\.(png|jpe?g|gif|webp|avif|svg|ico)$/i.test(m.file));
  const ohne = (art) => text.match(new RegExp(`ohne[^.;]*${art}`))?.[0];
  ok(!(ton && ohne('Tondatei')), `Über das Spiel sagt „${ohne('Tondatei')}“, ausgeliefert werden aber Tondateien`);
  ok(!(bild && ohne('Bild(?:er-|datei)')), `Über das Spiel sagt „${ohne('Bild(?:er-|datei)')}“, ausgeliefert werden aber Bilddateien`);
  for (const l of [...LIBRARIES, ...MAP_SOURCES.filter((q) => q.licenseText)]) {
    for (const t of [l.name, l.by, l.license, ...l.licenseText]) ok(text.includes(t), `Über das Spiel: „${t.slice(0, 60)}“ (${l.name}) fehlt`);
    const knopf = all(s).find((n) => n.tag === 'button' && n.dataset.action === 'credits' && n.textContent.includes(l.name));
    ok(!!knopf, `Über das Spiel: kein Knopf zum Aufklappen des Lizenztexts von ${l.name}`);
  }
}

console.log(fails ? `auslieferung-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `auslieferung-test: alles grün (${checks} Prüfungen; game.js ${r ? (r.outputFiles[0].text.length / 1e6).toFixed(2) : '?'} MB ohne Warnung; Bibliotheken ${pakete.join(', ')} mit Lizenztext; ${dateien.length} Dateien in docs/ mit Herkunft)`);
if (fails) process.exit(1);

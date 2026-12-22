// Die Tabelle plan/AUFSCHRIFTEN.md: jede Aufschrift aus src/data-aufschriften.js mit Anlass und Fundstelle, zum
// Nachlesen und Nachhören. Der Anlass ist der Kommentar über dem Eintrag, die Titel der Videos kommen aus dem Archiv
// (backrooms/wissensarchiv, youtube/videos.json und die Überschriften in brunnentv/befunde.md). Neu schreiben: node tools/aufschriften-liste.mjs; tools/aufschriften-test.mjs
// prüft, dass sie zum Quelltext passt.
import { readFileSync, readdirSync } from 'node:fs';
import * as A from '../../src/data-aufschriften.js';

const ROOT = new URL('../../', import.meta.url);
const lies = (p) => readFileSync(new URL(p, ROOT), 'utf8');

/** Die Listen in src/data-aufschriften.js: Name, Überschrift, wo sie im Spiel stehen. */
export const LISTEN = [
  ['SPEDITIONEN', 'Planen der Sattelzüge', 'Firma und Spruch auf beiden Seiten der Plane, die Firma klein am Heck.'],
  ['HECKZEILEN', 'Heckportale der Sattelzüge', 'Das Schild, das liest, wer hinter dem Lkw fährt.'],
  ['TRANSPORTER', 'Transporter', 'Tafel auf beiden Seiten und am Heck, der Wagen in der Farbe der Firma. Die Formate mit „TV“ im Namen fahren als Übertragungswagen.'],
  ['WOHNMOBILE', 'Wohnmobile', 'Ein Band auf beiden Seiten und am Heck.'],
  ['AUFKLEBER', 'Aufkleber', 'Auf der Heckscheibe fast jedes zweiten Autos.'],
  ['KENNZEICHEN', 'Kennzeichen', 'Mit gültigen Kürzeln deutscher Städte und Kreise.'],
  ['LAEDEN', 'Ladenschilder', 'An den Geschäften aller Orte. Wo Adam etwas entdeckt hat, hängt es am ersten Laden seiner Art, überall sonst wechseln sich alle ab, zusammen mit den Schildern von früher.'],
  ['FILME', 'Filmplakate', 'In den beiden Schaukästen der Kinos.'],
  ['PLAKATE', 'Plakate', 'An Haltestellen und Litfaßsäulen, verteilt wie die Ladenschilder.'],
  ['FANSCHILDER', 'Schilder der Fans', 'Pappschilder am Ziel und auf den Plätzen.'],
  ['BANNER', 'Banner an den Brücken', 'Bemalte Bettlaken an den Brücken über die Autobahn.'],
];

let videos = null;
/**
 * Titel, Länge und Datum aller Videos: ID → { titel, laenge_s, datum }. Zu den Folgen auf dem Kanal von BrunnenTV nennt
 * das Archiv keine Länge (laenge_s: 0, also nur Verweise auf den Anfang).
 */
export function videoliste() {
  if (videos) return videos;
  videos = JSON.parse(lies('backrooms/wissensarchiv/youtube/videos.json'));
  for (const [, titel, id, datum] of lies('backrooms/wissensarchiv/brunnentv/befunde.md').matchAll(/^## (.+) \(([\w-]{11}), (\d{4}-\d\d-\d\d), brunnentv\)$/gm)) videos[id] ??= { titel, laenge_s: 0, datum };
  return videos;
}

/** Die Quellen eines Eintrags (Feld q) aufgelöst: [{ art: 'video' | 'wiki' | 'clip' | 'spiel' | '?', id, t }]. */
export function quellen(q) {
  return String(q ?? '').split(' ').filter(Boolean).map((x) => {
    if (x === 'spiel') return { art: 'spiel' };
    const m = /^(wiki|clip):(.+)$/.exec(x);
    if (m) return { art: m[1], id: m[2] };
    const v = /^([\w-]{11})\?t=(\d+)$/.exec(x);
    return v ? { art: 'video', id: v[1], t: +v[2] } : { art: '?', id: x };
  });
}

/** Seiten des Wikis und Clips, die das Archiv kennt. */
export const wikiseiten = () => new Set(Object.keys(JSON.parse(lies('backrooms/wissensarchiv/wiki/seiten.json'))).map((n) => n.replaceAll(' ', '_')));
export function clipnamen() {
  const dir = new URL('backrooms/wissensarchiv/twitch/befunde/', ROOT);
  const alle = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  return new Set([...alle.matchAll(/clips\.twitch\.tv\/([\w-]+)/g)].map((m) => m[1]));
}

/** Anlass je Eintrag (der Kommentar darüber), in der Reihenfolge der Liste: Name der Liste → [Text …]. */
export function anlaesse() {
  const out = {};
  let liste = null;
  let k = [];
  for (const z of lies('src/data-aufschriften.js').split('\n')) {
    const m = /^export const (\w+) = \[/.exec(z);
    if (m) {
      liste = out[m[1]] = [];
      k = [];
    } else if (/^\]/.test(z)) liste = null;
    else if (!liste) continue;
    else if (/^ {2}\/\/ /.test(z)) k.push(z.slice(5).trim());
    else if (/^ {2}\{/.test(z)) {
      liste.push(k.join(' '));
      k = [];
    }
  }
  return out;
}

const uhr = (t) => {
  const [h, m, s] = [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60];
  return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s).padStart(2, '0')}`;
};
// In einer Tabelle trennt | die Spalten, und < > beginnen eine Marke
const zelle = (t) => t.replaceAll('|', '\\|').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function link(q) {
  if (q.art === 'spiel') return 'stand schon im Spiel ([INSIDER.md](../INSIDER.md))';
  if (q.art === 'wiki') return `[Wiki: ${zelle(q.id.replaceAll('_', ' '))}](https://skylinetv.live/wiki/index.php?title=${encodeURIComponent(q.id)})`;
  if (q.art === 'clip') return `[Clip auf Twitch](https://clips.twitch.tv/${q.id})`;
  // (eckige Klammern im Titel beenden sonst den Link)
  const titel = videoliste()[q.id]?.titel.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim() ?? q.id;
  return `[${zelle(titel)}, ${uhr(q.t)}](https://youtu.be/${q.id}?t=${q.t})`;
}

/** Der Text eines Eintrags, wie er zu lesen ist (ohne die Zeichen für den Zeilenumbruch). */
export const klartext = (f) => {
  const t = f.n ?? f.t;
  return (f.s ? `${t} – ${f.s}` : t).replace(/-\|(?=\p{Ll})/gu, '').replaceAll('|', ' ');
};

/** Der ganze Inhalt von plan/AUFSCHRIFTEN.md. */
export function tabelle() {
  const warum = anlaesse();
  const out = [
    '# Aufschriften aus dem SkylineTV-Wissensarchiv',
    '',
    'Michael, 22.12.2026: „Verwende das Wissensarchiv auch für neue Beschriftungen auf Kraftfahrzeugen, Gebäuden, etc“.',
    'Hier steht zu jeder Aufschrift im Spiel, woher sie kommt, mit einem Link genau an die Stelle.',
    '',
    'Diese Seite wird aus [`src/data-aufschriften.js`](../src/data-aufschriften.js) erzeugt: dort ändern, dann',
    '`node tools/aufschriften-liste.mjs`. `tools/aufschriften-test.mjs` prüft, dass beide zusammenpassen und jede Quelle im',
    'Archiv steht.',
  ];
  for (const [name, titel, wo] of LISTEN) {
    const liste = A[name];
    out.push('', `## ${titel} (${liste.length})`, '', wo, '', '| Aufschrift | Anlass | Quelle |', '| --- | --- | --- |');
    liste.forEach((f, i) => out.push(`| ${zelle(klartext(f))} | ${zelle((warum[name][i] ?? '') + (f.ort ? ` Hängt zuerst in ${f.ort}.` : ''))} | ${quellen(f.q).map(link).join('<br>')} |`));
  }
  return out.join('\n') + '\n';
}

// Belege aus dem SkylineTV-Wissensarchiv (backrooms/wissensarchiv): Das Feld q der Textdateien (src/data-aufschriften.js,
// src/data-spenden.js, src/data-berufe.js, src/data-funde.js) auflösen, prüfen und als Link in eine Liste zum Nachlesen
// und Nachhören schreiben (plan/AUFSCHRIFTEN.md, plan/SPENDENTEXTE.md, plan/FUNDSTUECKE.md).
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const lies = (p) => readFileSync(new URL(p, ROOT), 'utf8');

let videos = null;
/**
 * Titel, Länge und Datum aller Videos: ID → { titel, laenge_s, datum }. Zu den Folgen auf dem Kanal von BrunnenTV nennt
 * das Archiv keine Länge (laenge_s: 0, also nur Verweise auf den Anfang).
 */
export function videoliste() {
  if (videos) return videos;
  videos = JSON.parse(lies('backrooms/wissensarchiv/youtube/videos.json'));
  for (const [, titel, id, datum] of lies('backrooms/wissensarchiv/brunnentv/befunde.md').matchAll(/^## (.+) \(([\w-]{11}), (\d{4}-\d\d-\d\d), brunnentv\)$/gm)) videos[id] ??= { titel, laenge_s: 0, datum };
  // Podcasts mit Adam: so lang, wie das Archiv etwas daraus weiß (der letzte Befund)
  for (const teil of lies('backrooms/wissensarchiv/podcast/befunde.md').split(/^## /m).slice(1)) {
    const m = /^(.+) \((\d\d)\.(\d\d)\.(\d{4})\)\nQuelle: https:\/\/youtu\.be\/([\w-]{11})$/m.exec(teil);
    if (!m) continue;
    const zeiten = [...teil.matchAll(/^- \[[^\]]+\] ([\d:]+) – /gm)].map(([, z]) => z.split(':').reduce((a, x) => a * 60 + +x, 0));
    videos[m[5]] ??= { titel: m[1], laenge_s: Math.max(0, ...zeiten), datum: `${m[4]}-${m[3]}-${m[2]}` };
  }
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

let seiten = null;
let clips = null;
/** Seiten des Wikis und Clips, die das Archiv kennt. */
export const wikiseiten = () => (seiten ??= new Set(Object.keys(JSON.parse(lies('backrooms/wissensarchiv/wiki/seiten.json'))).map((n) => n.replaceAll(' ', '_'))));
export function clipnamen() {
  if (clips) return clips;
  const dir = new URL('backrooms/wissensarchiv/twitch/befunde/', ROOT);
  const alle = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  clips = new Set([...alle.matchAll(/clips\.twitch\.tv\/([\w-]+)/g)].map((m) => m[1]));
  return clips;
}

/** Was an den Quellen eines Eintrags nicht stimmt (Sätze für den Prüfstand), oder [] – jede steht im Archiv. */
export function quellenFehler(q) {
  const liste = quellen(q);
  if (!liste.length) return ['keine Quelle'];
  const v = videoliste();
  return liste.flatMap((x) => {
    if (x.art === 'video') {
      if (!v[x.id]) return [`Video ${x.id} kennt das Archiv nicht`];
      return x.t <= v[x.id].laenge_s ? [] : [`Sekunde ${x.t} liegt hinter dem Ende von ${x.id}`];
    }
    if (x.art === 'wiki') return wikiseiten().has(x.id) ? [] : [`Wiki-Seite ${x.id} kennt das Archiv nicht`];
    if (x.art === 'clip') return clipnamen().has(x.id) ? [] : [`Clip ${x.id} kennt das Archiv nicht`];
    return x.art === 'spiel' ? [] : [`Quelle „${x.id}“ ist weder Video, Wiki-Seite noch Clip`];
  });
}

/**
 * Anlass je Eintrag (der Kommentar darüber) in einer Textdatei, in der Reihenfolge der Liste: Name der Liste → [Text …].
 * Eine Zeile „// --- …“ gliedert nur die Liste.
 */
export function anlaesse(datei) {
  const out = {};
  let liste = null;
  let k = [];
  for (const z of lies(datei).split('\n')) {
    const m = /^export const (\w+) = \[/.exec(z);
    if (m) {
      liste = out[m[1]] = [];
      k = [];
    } else if (/^\]/.test(z)) liste = null;
    else if (!liste || /^ {2}\/\/ ---/.test(z)) continue;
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

/**
 * Ein Abschnitt einer Liste zum Nachlesen: Überschrift mit Anzahl, wo die Texte im Spiel stehen und eine Tabelle.
 * zeilen: [{ text, dazu, q }], dazu: ein Text oder je weiterer Spalte einer
 */
export const abschnitt = (titel, wo, spalte, zeilen) => [
  '', `## ${titel} (${zeilen.length})`, '', wo, '', `| ${spalte} | Quelle |`, `| ${spalte.replace(/[^|]+/g, ' --- ').trim()} | --- |`,
  ...zeilen.map((z) => `| ${[z.text, z.dazu].flat().map(zelle).join(' | ')} | ${quellen(z.q).map(link).join('<br>')} |`),
];

/** Ein Anlass als Satz: mit großem Anfang und einem Punkt am Ende, wenn dort (oder am Ende des Zitats) noch kein Satzzeichen steht. */
export const punkt = (t) => t[0].toUpperCase() + t.slice(1) + (/[.!?…)]“?$/.test(t) ? '' : '.');

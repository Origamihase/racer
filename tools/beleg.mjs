// Sucht Belege im Wissensarchiv (backrooms/wissensarchiv) und sagt dazu, was davon ins Spiel
// darf und was dort schon steht. Regeln für neue Texte: plan/INHALTE.md.
//
//   node tools/beleg.mjs brunnen kaputt          alle Wörter müssen vorkommen, groß oder klein und auch als Wortteil
//   node tools/beleg.mjs --ort Bautzen           alles, was in Streams aus diesem Ort steht, auch mit Suchwörtern
//   node tools/beleg.mjs --art Gag --nr 80 wette nur eine Art (Gag, Fakt, Mechanik, Ort, Person, Brunnen, Idee), mehr Treffer
//
// Je Treffer: Art, Tag des Streams, Titel, Stelle und Link dorthin. Hinter „⛔ nicht ins Spiel“ steht, was als [kein Gag]
// markiert ist oder aus einer gesperrten Aufzeichnung stammt. „schon im Spiel“ heißt: Ein Zitat daraus steht wörtlich in src/.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const wahl = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? null : args.splice(i, 2)[1];
};
const ort = wahl('--ort');
const art = wahl('--art');
const nr = Number(wahl('--nr') ?? 30);
const klein = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const worte = args.map(klein);
if (!worte.length && !ort) {
  console.log('node tools/beleg.mjs <Wort …> [--ort <Ort>] [--art Gag] [--nr 30]');
  process.exit(1);
}

const { tags, orte, v: quellen, e: eintraege } = JSON.parse(readFileSync(join(ROOT, 'backrooms/wissensarchiv/youtube/seite/archiv.json'), 'utf8'));
// plan/INHALTE.md, 11. Januar 2018. Die Sperre gilt für den ganzen Stream und die Zusammenfassung.
const gesperrt = new Set(['fssRLdvwYOA', 'qbkuRuKslQg']);
const nichtInsSpiel = ([, id, , , keinGag]) => Boolean(keinGag) || gesperrt.has(id);
const imOrt = ort && new Set(Object.keys(orte).filter((o) => klein(o).includes(klein(ort))).flatMap((o) => orte[o]));

const dateien = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? dateien(join(dir, d.name)) : d.name.endsWith('.js') ? [join(dir, d.name)] : []));
const kern = (s) => klein(s).replace(/[^a-z0-9ß]+/g, ' ').trim();
const spiel = dateien(join(ROOT, 'src')).map((f) => [f.slice(ROOT.length), kern(readFileSync(f, 'utf8'))]);
/** Datei, in der ein Zitat aus text wörtlich steht (ab 15 Buchstaben), sonst ''. */
const schonDrin = (text) => {
  for (const [, zitat] of text.matchAll(/„([^“”"]+)[“”"]/g)) {
    const k = kern(zitat);
    const da = k.length >= 15 && spiel.find(([, t]) => t.includes(k));
    if (da) return da[0];
  }
  return '';
};

const sekunden = (t) => t.split(':').reduce((a, b) => a * 60 + (Number(b) || 0), 0);
const treffer = eintraege.filter(([tag, id, , text]) => (!art || tags[tag] === art) && (!imOrt || imOrt.has(id)) && worte.every((w) => klein(text + ' ' + quellen[id][0]).includes(w)));
treffer.sort((a, b) => Number(nichtInsSpiel(a)) - Number(nichtInsSpiel(b)));
for (const eintrag of treffer.slice(0, nr)) {
  const [tag, id, zeit, text] = eintrag;
  const [titel, geladen, , , url, stream] = quellen[id];
  const link = zeit && /youtu\.?be/.test(url) ? `${url}${url.includes('?') ? '&' : '?'}t=${sekunden(zeit)}` : url;
  const drin = schonDrin(text);
  console.log(`${nichtInsSpiel(eintrag) ? '⛔ nicht ins Spiel · ' : ''}${tags[tag]} · ${stream ? 'Stream ' + stream : geladen + ' (Upload)'} · ${titel}${zeit ? ' · ' + zeit : ''}\n  ${text}\n  ${link}${drin ? `\n  schon im Spiel: ${drin}` : ''}\n`);
}
console.log(`${Math.min(nr, treffer.length)} von ${treffer.length} Treffern${treffer.length > nr ? `, mehr mit --nr ${treffer.length}` : ''}`);

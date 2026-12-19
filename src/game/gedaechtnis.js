// Das Gedächtnis des Sprachstudios (der Eigentümer, 27.11.2026: „Auch das Sprachstudio soll eine Erinnerung haben.“).
// Es erinnert sich an das, was der Spielstand ohnehin bewahrt: das Album der Folgen BrunnenTV (welcher Brunnen wann),
// die Rekorde (Strecke, Einnahmen) und wie viele Streams es schon gab. Daraus macht es Sätze: zu Beginn eines Streams,
// nach einer Folge (ein Brunnen, an dem wir schon waren; eine runde Folge im Album) und wenn der Streckenrekord fällt.
// Reine Logik ohne Zufall: Welcher Satz kommt, folgt aus den Zahlen (so ändert das Gedächtnis nichts am übrigen Stream).
import { STUDIO, fillTemplate } from '../data.js';
import { placeOf, albumCounts } from './album.js';
import { fmtEuro } from '../util.js';
import { fmtOdo } from '../map/navroute.js';

/** Runde Folgen im Album, die das Studio feiert, und ab wie vielen Kilometern ein Rekord der Rede wert ist. */
export const GEDAECHTNIS = { rund: [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000], rekordKm: 5 };

const M = () => STUDIO.memory;
/** Satz i einer Liste (zyklisch). */
const nth = (list, i) => list[((i % list.length) + list.length) % list.length];
/**
 * Wie viele verschiedene Brunnen im Album stehen (album.js albumCounts: Orte der Karte mit mindestens einer Folge); ein
 * Album ohne Zusammenfassung (nur Prüfstände) zählt seine Liste. (Der Eigentümer, 19.12.2026: „wenn die Anzahl von
 * Brunnen genannt wird, soll auch die Anzahl an Brunnen gezählt werden. Wenn die Anzahl an Folgen genannt wird, soll
 * die Anzahl an Folgen gezählt werden.“ Vorher nannte „{n} Brunnen haben wir schon besucht“ die Zahl der Folgen: Sechs
 * Folgen in Fulda waren „6 Brunnen“.)
 */
export function brunnenZahl(album) {
  if (album?.orte && typeof album.orte === 'object') return albumCounts(album).fountains;
  return new Set((album?.list || []).map((e) => e.p).filter((p) => placeOf(p))).size;
}
const ZAHL = ['', 'einmal', 'zweimal', 'dreimal', 'viermal', 'fünfmal', 'sechsmal', 'siebenmal', 'achtmal', 'neunmal', 'zehnmal'];

/**
 * Was das Studio zu Beginn eines Streams sagt: Gruß mit der Nummer des Streams und bis zu zwei Erinnerungen (die letzte
 * Folge des letzten Streams, das Album, ein Rekord). save: der Spielstand vor diesem Stream (stats.runs zählt die
 * schon abgerechneten Streams).
 */
export function startMemory(save) {
  const nr = (save.stats?.runs || 0) + 1;
  if (nr === 1) return nth(M().erster, 0);
  const parts = [fillTemplate(nth(M().hallo, nr), { nr })];
  // die Folgen des letzten Streams: die im Album mit seinem Beginn (save.letzterStream, stempelStream). (Audit 11 R5-K1,
  // 19.12.2026: Vorher galt der letzte Eintrag im Album, egal aus welchem Stream – nach einem Stream ohne Folge hieß es
  // „Beim letzten Mal gab es 3 Folgen, zuletzt in Fulda“ aus dem Stream davor. Ein Spielstand, der den letzten Stream
  // nicht kennt (vor dem 19.12.2026), sagt dazu nichts: lieber nichts als etwas Falsches.)
  const list = save.album?.list || [];
  const t0 = save.letzterStream;
  const seine = Number.isFinite(t0) ? list.filter((e) => e.t === t0) : [];
  const last = seine[seine.length - 1];
  const facts = [];
  if (last) {
    const p = placeOf(last.p);
    const folgen = seine.length;
    if (p) facts.push(fillTemplate(nth(M().zuletzt, nr), { ort: p.name, folgen: folgen === 1 ? 'eine Folge' : `${folgen} Folgen` }));
  }
  const n = save.album?.n || 0;
  if (n >= 3) {
    // (der Satz mit den Brunnen erst ab drei verschiedenen – sonst der mit den Folgen)
    const bz = brunnenZahl(save.album);
    const line = nth(M().album, nr);
    facts.push(fillTemplate(line.includes('{brunnenZahl}') && bz < 3 ? M().album.find((l) => !l.includes('{brunnenZahl}')) : line, { n, brunnenZahl: bz }));
  }
  const km = (save.best?.reise || 0) / 1000;
  if (km >= GEDAECHTNIS.rekordKm) facts.push(fillTemplate(nth(M().rekord, nr), { km: fmtOdo(km) }));
  if ((save.best?.earned || 0) >= 50) facts.push(fillTemplate(nth(M().geld, nr), { geld: fmtEuro(Math.floor(save.best.earned)) }));
  // zwei Dinge, die sich von Stream zu Stream abwechseln
  for (let i = 0; i < Math.min(2, facts.length); i++) parts.push(facts[(nr + i) % facts.length]);
  return parts.join(' ');
}

/**
 * Ein Stream beginnt (Game.start, nach startMemory): Der Spielstand merkt sich seinen Beginn (t, wie album.js addEpisode
 * ihn an jede seiner Folgen schreibt) – beim nächsten Start ist das der letzte Stream.
 */
export function stempelStream(save, t) {
  save.letzterStream = Math.round(t);
}

/**
 * Nach einer Folge (entry: der neue Eintrag im Album, ort: Name des Orts): eine runde Folge im Album, ein Brunnen, an
 * dem wir schon waren (der wievielte Besuch), oder ab und zu ein neuer fürs Album. Sonst null.
 */
export function episodeMemory(save, entry, ort) {
  const n = entry.n;
  if (GEDAECHTNIS.rund.includes(n)) return fillTemplate(nth(M().rund, n), { n });
  // der wievielte Besuch: über die ganze Reise, aus der Zusammenfassung des Albums (save.js ALBUM_SUMME; Audit 11 R2-V1,
  // Nachtrag zu L1, 19.12.2026 – die Liste behält nur die jüngsten ALBUM_MAX Folgen: Ab Folge 1001 hieß ein früh
  // besuchter Brunnen wieder „neu im Album“); ein Album ohne Zusammenfassung (nur Prüfstände) zählt seine Liste
  const orte = save.album?.orte;
  const k = orte && typeof orte === 'object' && Number.isInteger(orte[entry.p]) ? orte[entry.p] : (save.album?.list || []).filter((e) => e.p === entry.p).length;
  if (k >= 2) return fillTemplate(nth(M().wieder, n), { k, ort, vorher: ZAHL[k - 1] || `${k - 1}-mal` });
  // ein neuer Brunnen: nur bei jeder dritten Folge, sonst redet das Studio nach jeder Folge
  if (n % 3 === 0) return fillTemplate(nth(M().neu, n), { n, ort, brunnenZahl: brunnenZahl(save.album) });
  return null;
}

/** Die Strecke dieses Streams (Meter) hat eben den Rekord aller Streams (best, Meter) übertroffen: der Satz dazu. */
export function rekordMemory(best) {
  return fillTemplate(nth(M().streckenrekord, Math.round(best)), { km: fmtOdo(best / 1000) });
}

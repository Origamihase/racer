// Das BrunnenTV-Album der Reise: jede Folge, die Mini Adam je gemacht hat, über alle Streams – mit Nummer, Ort,
// Art des Brunnens, Datum des Streams und der Uhr der Reise, wie das HUD sie zeigte. Die Folgen stehen klein im
// Spielstand (save.album, siehe src/save.js), die Bilder dazu liegen daneben unter eigenem Schlüssel (storePicture):
// Fehlt eins, zeigt das Album eine gezeichnete Karte. Diese Datei kennt keine Grafik und läuft auch unter Node
// (tools/album-test.mjs).
//
// Eintrag: { n: Folge (fortlaufend über alle Streams), p: Ortsschlüssel (places[i].key), k: Art des Hauptbrunnens
// (layout.js goalKind), t: Beginn des Streams (ms seit 1970, zugleich seine Kennung), u: Uhr der Reise in Minuten,
// d: eine Streitfrage des Wikis, die zu dieser Folge passt (optional, BRUNNEN_DEBATTE in data.js), w: 1 für eine
// Folge an einem Brunnen unterwegs, nicht am Navi-Ziel (optional), z: Zustand des Brunnens, wenn er nicht an war
// (zustand.js: aus, leer, gefroren, kaputt, zaun; optional), f: 1 für das Staffelfinale am Schönen Brunnen (optional),
// v: 1 für das Comeback am definitiven Brunnen in Valletta (spezialfolgen.js VALLETTA; optional) }.
// Dazu im Album fin = { n, t }: Folge und Stream, in dem Herr Schönnbrun den Schönen Brunnen gefunden hat.
import { places } from '../map/graph.js';
import { goalKind, fountainName, FOUNTAIN_TITLE } from '../world/kit/layout.js';
import { ALBUM_MAX, cleanAlbum } from '../save.js';

export { ALBUM_MAX };

/** So oft kommt die Trinkbrunnenproblematik auf, wenn im Ort ein Trinkbrunnen steht (sonst stünde sie fast überall). */
const TRINK_CHANCE = 0.3;

const BY_KEY = new Map(places.map((p) => [p.key, p]));
/** Ort zu einem Schlüssel des Albums (oder null, wenn die Karte ihn nicht mehr kennt). */
export const placeOf = (key) => BY_KEY.get(key) ?? null;

/** Das Album eines Spielstands (ein Spielstand ohne Album bekommt hier ein leeres). */
export function albumOf(save) {
  if (!save.album || !Array.isArray(save.album.list) || !Number.isInteger(save.album.n)) save.album = cleanAlbum(save.album);
  return save.album;
}

/**
 * Welche Streitfrage des Wikis zu einer Folge passt: die Alsterfontäne in Hamburg, der Kanal in Ravensburg („subtiler,
 * horizontal geteilter Brunnen“), sonst ab und zu der Trinkbrunnen, wenn der Ort einen hat. kinds: Arten der Brunnen
 * im Ort (Lageplan des Stadtbaukastens), roll: Zufallszahl 0 … 1. Ergebnis: 'alster' | 'kanal' | 'trink' | null.
 */
export function debateFor(key, kinds = [], roll = Math.random()) {
  if (key === 'Hamburg') return 'alster';
  if (key === 'Ravensburg') return 'kanal';
  return kinds.includes('fountainDrink') && roll < TRINK_CHANCE ? 'trink' : null;
}

/**
 * Eine neue Folge ins Album: place = Ortsindex der Karte, t = Beginn des Streams, clock = Uhr der Reise (Minuten),
 * kinds = Arten der Brunnen im Ort (für die Streitfrage). Ergebnis: der Eintrag (seine Nummer n ist die Folge).
 */
export function addEpisode(save, { place, t, clock, kinds = [], roll = Math.random(), way = false, zustand = 'an', finale = false }) {
  const a = albumOf(save);
  const p = places[place];
  const e = { n: a.n + 1, p: p.key, k: goalKind(p), t: Math.round(t), u: Math.round(clock) };
  const d = debateFor(p.key, kinds, roll);
  if (d) e.d = d;
  if (way) e.w = 1;
  // Herrn Schönnbruns Suche (zustand.js, finale.js): wie der Brunnen war, und ob das die Folge am Schönen Brunnen war
  if (zustand && zustand !== 'an') e.z = zustand;
  if (finale) {
    e.f = 1;
    a.fin = { n: e.n, t: e.t };
  }
  a.n = e.n;
  a.list.push(e);
  if (a.list.length > ALBUM_MAX) a.list.splice(0, a.list.length - ALBUM_MAX);
  return e;
}

/** Name der Brunnenart (FOUNTAIN_TITLE), „Brunnen“ für eine unbekannte. */
export const kindTitle = (k) => FOUNTAIN_TITLE[k] ?? 'Brunnen';

/**
 * Name des Brunnens einer Folge: sein eigener (layout.js fountainName, „Gänselieselbrunnen“), solange der Ort ihn noch
 * hat; eine Folge aus der Zeit vor der zweiten Brunnenfamilie (andere Art) heißt nach ihrer Art.
 */
export function episodeTitle(e) {
  const p = placeOf(e.p);
  return p && goalKind(p) === e.k ? fountainName(p) : kindTitle(e.k);
}

/** Datum des Streams wie „20.11.2026“. */
export function fmtStreamDate(t) {
  const d = new Date(t);
  if (!Number.isFinite(d.getTime())) return '';
  const two = (v) => String(v).padStart(2, '0');
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/**
 * Herrn Schönnbruns Suche, wie das Album sie kennt: wie viele Brunnen er gesehen hat (n), wie viele davon aus, leer,
 * gefroren, kaputt, mit Zaun (je Zustand, an: der Rest), und ob und wann er den Schönen Brunnen gefunden hat (fin:
 * { n, t } oder null). Staffel 1 geht bis zum Finale, danach läuft Staffel 2.
 */
export function suche(album) {
  const z = { an: 0, aus: 0, leer: 0, gefroren: 0, kaputt: 0, zaun: 0 };
  for (const e of album.list) z[e.z && e.z in z ? e.z : 'an']++;
  const fin = album.fin && Number.isInteger(album.fin.n) ? album.fin : null;
  return { n: album.n, z, fin, staffel: fin ? 2 : 1 };
}

/** Folgen je Ortsschlüssel. */
export function episodesByPlace(album) {
  const m = new Map();
  for (const e of album.list) m.set(e.p, (m.get(e.p) || 0) + 1);
  return m;
}

/**
 * Zahlen des Albums: episodes (alle Folgen, auch die, die über ALBUM_MAX hinaus aus der Liste gingen), fountains
 * (Orte der Karte mit mindestens einer Folge), missing (Orte der Karte, deren Brunnen noch keine Folge hat).
 */
export function albumCounts(album) {
  let fountains = 0;
  const by = episodesByPlace(album);
  for (const p of places) if (by.has(p.key)) fountains++;
  return { episodes: album.n, fountains, missing: places.length - fountains, total: places.length };
}

/** Orte, deren Brunnen noch fehlt: meiste Streams laut Wiki zuerst, dann nach Namen. */
export function missingPlaces(album) {
  const by = episodesByPlace(album);
  return places.filter((p) => !by.has(p.key)).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'de'));
}

/** „noch 401 Brunnen fehlen“ (die Zeile im Album und auf der großen Karte). */
export function missingLine(missing) {
  return missing === 0 ? 'alle Brunnen besucht 🎉' : missing === 1 ? 'noch 1 Brunnen fehlt' : `noch ${missing} Brunnen fehlen`;
}

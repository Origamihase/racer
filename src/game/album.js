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
// Dazu im Album fin = { n, t, u }: Folge, Stream und Uhr der Reise, als Herr Schönnbrun den Schönen Brunnen fand.
// Die Liste behält die jüngsten ALBUM_MAX Folgen; was für die ganze Reise gilt (Folgen je Ort, je Zustand), zählt die
// Zusammenfassung orte, ziele, z daneben (save.js ALBUM_SUMME; Audit 11, Befund L1, 19.12.2026).
import { places } from '../map/graph.js';
import { goalKind, fountainName, FOUNTAIN_TITLE } from '../world/kit/layout.js';
import { ALBUM_MAX, ALBUM_SUMME, cleanAlbum, countEpisode } from '../save.js';

export { ALBUM_MAX };

/** So oft kommt die Trinkbrunnenproblematik auf, wenn im Ort ein Trinkbrunnen steht (sonst stünde sie fast überall). */
const TRINK_CHANCE = 0.3;

const BY_KEY = new Map(places.map((p) => [p.key, p]));
/** Ort zu einem Schlüssel des Albums (oder null, wenn die Karte ihn nicht mehr kennt). */
export const placeOf = (key) => BY_KEY.get(key) ?? null;

/** Das Album eines Spielstands (ein Spielstand ohne Album bekommt hier ein leeres). */
export function albumOf(save) {
  const a = save.album;
  if (!a || !Array.isArray(a.list) || !Number.isInteger(a.n) || ALBUM_SUMME.some((f) => !a[f] || typeof a[f] !== 'object')) save.album = cleanAlbum(a);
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
  // (u: die Minute der Reiseuhr, abgerundet wie das HUD und der Mittelbildschirm sie zeigen, fmtClock – Code-Audit 11
  // R41-Z1, 20.12.2026: gerundet stand im Album in jeder zweiten Folge eine Minute später als am Schirm, „19:21 Uhr“ zu
  // „19:20 Uhr“, und in der letzten halben Minute vor Mitternacht der nächste Tag, „21.11.2026 · 00:00 Uhr“ zu 23:59)
  const e = { n: a.n + 1, p: p.key, k: goalKind(p), t: Math.round(t), u: Math.floor(clock) };
  const d = debateFor(p.key, kinds, roll);
  if (d) e.d = d;
  if (way) e.w = 1;
  // Herrn Schönnbruns Suche (zustand.js, finale.js): wie der Brunnen war, und ob das die Folge am Schönen Brunnen war
  if (zustand && zustand !== 'an') e.z = zustand;
  if (finale) {
    e.f = 1;
    a.fin = { n: e.n, t: e.t, u: e.u };
  }
  a.n = e.n;
  a.list.push(e);
  // (die Zusammenfassung zählt weiter, auch wenn die Folge über ALBUM_MAX hinaus aus der Liste geht)
  countEpisode(a, e);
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

/**
 * Datum des Streams wie „20.11.2026“ (t: Beginn des Streams); mit u, der Uhr der Reise einer Folge (Minuten ab 0 Uhr des
 * Starttags, addEpisode), der Tag, auf dem die Reiseuhr da stand – nach ihrer Mitternacht der nächste.
 * (Audit 9, Befund ZT6, 16.12.2026: Das Album nannte immer den Starttag, „14.11.2026 · 23:15 Uhr“ und danach
 * „14.11.2026 · 01:55 Uhr“. Die Tage zählt der Kalender, new Date(j, m, t + k) – nicht 86 400 000 ms, wegen der
 * Sommerzeit.)
 */
export function fmtStreamDate(t, u = 0) {
  const d0 = new Date(t);
  if (!Number.isFinite(d0.getTime())) return '';
  const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + (Number.isFinite(u) ? Math.floor(u / 1440) : 0));
  const two = (v) => String(v).padStart(2, '0');
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/**
 * Herrn Schönnbruns Suche, wie das Album sie kennt: wie viele Brunnen er gesehen hat (n), wie viele davon aus, leer,
 * gefroren, kaputt, mit Zaun (je Zustand, an: der Rest), und ob und wann er den Schönen Brunnen gefunden hat (fin:
 * { n, t, u } oder null). Staffel 1 geht bis zum Finale, danach läuft Staffel 2.
 */
export function suche(album) {
  const z = { an: 0, aus: 0, leer: 0, gefroren: 0, kaputt: 0, zaun: 0 };
  // (über die ganze Reise: die Zusammenfassung, nicht die gekürzte Liste – Audit 11, Befund L1)
  for (const [k, v] of Object.entries(album.z || {})) z[k in z ? k : 'an'] += v;
  const fin = album.fin && Number.isInteger(album.fin.n) ? album.fin : null;
  return { n: album.n, z, fin, staffel: fin ? 2 : 1 };
}

/**
 * Folgen je Ortsschlüssel über die ganze Reise (die Zusammenfassung orte, auch was über ALBUM_MAX hinaus aus der Liste
 * ging); ziele: nur die am Navi-Ziel, ohne die unterwegs (navi.js earlier).
 */
export function episodesByPlace(album, { ziele = false } = {}) {
  return new Map(Object.entries((ziele ? album.ziele : album.orte) || {}));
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

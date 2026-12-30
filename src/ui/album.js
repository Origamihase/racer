// Menüseite „BrunnenTV-Folgen“ der Reise (Titel und Pause): jede Folge, die Mini Adam je gemacht hat – neueste
// zuerst, mit Nummer, Ort, Brunnenart, Datum des Streams und der Uhr der Reise, wie das HUD sie zeigte, und dem
// Standbild der Brunnen-Kamera (oder einer gezeichneten Karte, wo keins gespeichert ist); dazu die Zahl der Folgen und,
// im zweiten Reiter, die Orte, deren Brunnen noch fehlt. Die große Karte zeigt dieselbe Sammlung als Abzeichen
// (albumBadges, Ringe an Orten mit Folge). Daten: src/game/album.js, Bilder: src/save.js loadPictures. Im dritten Reiter
// das Kaugummi-Heft: was Mini Adam an den Kaugummiautomaten gezogen hat (game/kaugummi.js, save.kaugummi).
import { cleanFanclub, FANCLUB, VALLETTA } from '../game/spezialfolgen.js';
import { albumOf, albumCounts, missingPlaces, missingLine, episodeTitle, fmtStreamDate, placeOf, episodesByPlace, suche } from '../game/album.js';
import { BRUNNEN_DEBATTE, SCHOENNBRUN } from '../data.js';
import { schoennbrunBadge } from './schoennbrun.js';
import { FountainCards } from './fountaincard.js';
import { fmtNum, fmtClock } from '../util.js';
import { addBadges, countryName } from '../map/mapview.js';
import { places } from '../map/graph.js';
import { heftOf, heftCounts, dingName, KG_WETTEN, HEFT_KAMMERN } from '../game/kaugummi.js';
import { FARBE, BALL, ECHT, KAMMER } from '../world/xxl/kaugummi.js';
import { hinweisTaste } from './controls.js';
import { AKTIONEN } from './touch.js';
import { fmtOdo } from '../map/navroute.js';
import { vorOrt } from '../ortsform.js';

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

function button(parent, text, action, cls = '') {
  const b = el('button', 'btn ' + cls, parent, text);
  b.type = 'button';
  b.dataset.action = action;
  return b;
}

/** „1 Folge“ / „12 Folgen“ */
export const folgen = (n) => (n === 1 ? '1 Folge' : `${fmtNum(n)} Folgen`);

/**
 * Die Seite in den Abschnitt s zeichnen. d = { save, pics (Map Folge → Bild), tab ('folgen' | 'fehlen' | 'kaugummi'),
 * odo (Meter des laufenden Streams in der Pause, sonst null) }.
 * Die Reiter sind Knöpfe (data-action 'albumtab'), Menus.action zeichnet die Seite mit dem anderen Reiter neu.
 */
export function renderAlbum(s, d) {
  s.textContent = '';
  const album = albumOf(d.save);
  const c = albumCounts(album);
  const tab = d.tab === 'fehlen' || d.tab === 'kaugummi' ? d.tab : 'folgen';
  const card = el('div', 'card album-card', s);
  // die Sendung von Herrn Schönnbrun: sein Logo vor dem Titel, darunter sein Name
  const head = el('div', 'album-head', card);
  head.appendChild(schoennbrunBadge(document, 'album-badge', 52));
  const ht = el('div', '', head);
  el('h2', '', ht, 'BrunnenTV-Folgen');
  el('div', 'album-host', ht, SCHOENNBRUN.host);
  const chips = el('div', 'album-chips', card);
  const chip = (icon, text, cls = '') => {
    const e = el('span', 'album-chip ' + cls, chips);
    el('span', 'album-chip-icon', e, icon);
    el('span', '', e, text);
  };
  chip('📺', folgen(c.episodes));
  chip('⛲', `${fmtNum(c.fountains)} von ${fmtNum(c.total)} Brunnen`);
  chip('🔎', missingLine(c.missing), 'miss');
  // der 1. FC Brunnen-Fanclub (game/spezialfolgen.js), sobald es ihn gibt
  const fc = cleanFanclub(d.save.fanclub);
  if (fc.m > 0) chip(FANCLUB.icon, `${FANCLUB.name}: ${fc.m === 1 ? 'ein Mitglied' : fmtNum(fc.m) + ' Mitglieder'} · seit Folge ${fmtNum(fc.seit)}`, 'fanclub');
  sucheBox(card, album, d.save, d.odo);
  const tabs = el('div', 'seg album-tabs', card);
  for (const [k, label] of [['folgen', '📺 Folgen'], ['fehlen', '🔎 Fehlen noch'], ['kaugummi', '🍬 Kaugummi-Heft']]) {
    const b = button(tabs, label, 'albumtab', k === tab ? 'on' : 'off');
    b.dataset.value = k;
    b.setAttribute('aria-pressed', String(k === tab));
  }
  if (tab === 'folgen') episodeList(card, album, d.pics || new Map());
  else if (tab === 'fehlen') missingList(card, album);
  else kaugummiHeft(card, d.save);
  const menu = el('div', 'menu row', card);
  button(menu, '← Zurück', 'back', 'primary');
  if (tab === 'fehlen') button(menu, '🗺️ Auf der Karte', 'karte');
}

/** Wie eine Folge ihren Brunnen antraf (zustand.js), als Marke an ihrer Karte. */
export const ZUSTAND_MARKE = { aus: '🔌 war aus', leer: '🕳️ war leer', gefroren: '🧊 zugefroren', kaputt: '🔧 kaputt', zaun: '🚧 mit Zaun' };

/**
 * Herrn Schönnbruns Suche (BrunnenTV, Nürnberg 2018: „Ich bin jahrelang gereist, hunderte Kilometer, hab viele
 * Brunnen gesehen, viele waren aus, viele waren an. Ein paar waren kaputt, andere hatten einen Zaun.“): wie weit die
 * Reise ging, wie die Brunnen waren und ob er den schönen Brunnen schon gefunden hat.
 */
export function sucheLines(album, save, odo = 0) {
  const S = suche(album);
  // (wie Titel und große Karte: abgerundet wie ein Kilometerzähler, unter 10 km mit Komma – gerundet stand hier
  // „123.457 km gereist“ neben „123.456 km gefahren“, Code-Audit 11 R48-T3)
  // (in der Pause samt den Kilometern des laufenden Streams, odo in Metern: Seine Folgen stehen schon im Album, und neben
  // „267 km“ in der Pause stand hier „0,0 km gereist, einen Brunnen gesehen“. 30.12.2026)
  const km = fmtOdo(((save && save.stats && save.stats.reiseKm) || 0) + (odo || 0) / 1000);
  const z = S.z;
  const teile = [[z.an, 'an'], [z.aus, 'aus'], [z.leer, 'leer'], [z.kaputt, 'kaputt'], [z.zaun, 'mit Zaun'], [z.gefroren, 'zugefroren']].filter(([v]) => v > 0).map(([v, t]) => `${fmtNum(v)} ${t}`);
  // wie viele Brunnen: verschiedene (albumCounts), nicht Folgen; die Zustände zählen je Folge – sind es mehr Folgen als
  // Brunnen, steht ihre Zahl davor (der Eigentümer, 19.12.2026: „wenn die Anzahl von Brunnen genannt wird, soll auch die
  // Anzahl an Brunnen gezählt werden. Wenn die Anzahl an Folgen genannt wird, soll die Anzahl an Folgen gezählt werden.“)
  const b = albumCounts(album).fountains;
  const weg = `${km} gereist, ${b === 1 ? 'einen Brunnen' : fmtNum(b) + ' Brunnen'} gesehen` + (S.n > b ? `, in ${folgen(S.n)}` : '') + (teile.length ? `: ${teile.join(', ')}.` : '.');
  const fund = S.fin
    ? `Den schönen Brunnen hat er gefunden: am ${fmtStreamDate(S.fin.t, S.fin.u)} in Nürnberg, Folge ${fmtNum(S.fin.n)}. Staffel 1 ist vorbei, jetzt läuft Staffel 2.`
    : 'Den schönen Brunnen, der ihn verzaubert, sucht er noch.';
  return { weg, fund, gefunden: !!S.fin };
}

function sucheBox(card, album, save, odo) {
  const L = sucheLines(album, save, odo);
  const box = el('section', 'album-suche' + (L.gefunden ? ' found' : ''), card);
  el('h3', '', box, '🔎 Herrn Schönnbruns Suche');
  el('p', '', box, L.weg);
  el('p', 'album-suche-fund', box, (L.gefunden ? '🏆 ' : '💛 ') + L.fund);
}

const cards = new FountainCards();

/** Die Folgen, neueste zuerst; ohne Folge ein freundlicher Hinweis, wie die erste entsteht. */
export function episodeList(card, album, pics) {
  cards.reset();
  if (!album.list.length) {
    el('p', 'album-empty', card, 'Noch keine Folge im Album. Steh am Brunnen eines Navi-Ziels, bevor jemand überbietet – dann macht Mini Adam BrunnenTV aus dem Auto, und die Folge landet hier, mit Bild.');
    return;
  }
  const grid = el('div', 'album-grid', card);
  for (let i = album.list.length - 1; i >= 0; i--) episodeCard(grid, album.list[i], pics.get(album.list[i].n));
}

/** Eine Folge: Bild (oder gezeichnete Karte), Nummer, Datum und Uhr, Ort, Brunnenart, ab und zu eine Chatzeile. */
function episodeCard(grid, e, pic) {
  const p = placeOf(e.p);
  const name = p ? p.name : e.p;
  const art = el('article', 'ep', grid);
  const fig = el('div', 'ep-pic', art);
  if (pic) {
    const img = el('img', '', fig);
    img.alt = `BrunnenTV Folge ${e.n} ${vorOrt('in', name)}`;
    img.decoding = 'async';
    img.loading = 'lazy';
    img.src = pic;
  } else {
    // gezeichnete Karte: der Brunnen dieser Folge in Gestalt und Stein seiner Art, der Ort, die Nummer
    cards.append(fig, { kind: e.k, place: name, n: e.n });
  }
  const tx = el('div', 'ep-text', art);
  const top = el('div', 'ep-top', tx);
  // (bricht um, der Punkt bleibt beim Teil davor: Mit der Schrift der CI ragten „Folge 4.978 · unterwegs“, „Folge 301 ·
  // 🏆 Staffelfinale“ und „· 🏆 Der definitive Brunnen“ in einer Zeile rechts aus der Karte – Code-Audit 11 R48-T1)
  const teile = [`Folge\u00a0${fmtNum(e.n)}`, e.w && 'unterwegs', e.f && '🏆\u00a0Staffelfinale', e.v && '🏆 Der definitive Brunnen'];
  el('span', 'ep-n', top, teile.filter(Boolean).join('\u00a0· '));
  // (das Datum des Tags, auf dem die Reiseuhr stand – nach ihrer Mitternacht der nächste; Audit 9, Befund ZT6)
  const when = [fmtStreamDate(e.t, e.u), Number.isFinite(e.u) ? fmtClock(e.u) + ' Uhr' : ''].filter(Boolean).join(' · ');
  if (when) el('span', 'ep-when', top, when);
  el('div', name.length > 18 ? 'ep-place long' : 'ep-place', tx, name);
  const kind = el('div', 'ep-kind', tx, episodeTitle(e));
  // im Ausland schreibt der Chat „BrunnenTV international“; dazu, wie der Brunnen war (Herrn Schönnbruns Suche). Davor
  // steht ein Leerzeichen: Mit einem Außenabstand stand die Marke in einer neuen Zeile eingerückt.
  for (const marke of [p && p.cc !== 'DE' && '🌍 international', ZUSTAND_MARKE[e.z]]) {
    if (!marke) continue;
    kind.append(' ');
    el('span', 'ep-intl', kind, marke);
  }
  // das Comeback in Valletta: Adams eigene Erklärung, was BrunnenTV ist
  if (e.v) {
    const box = el('div', 'ep-chat', art);
    el('span', 'ep-chat-k', box, '📺 BrunnenTV');
    el('span', 'ep-chat-v', box, VALLETTA.erklaerung);
  }
  const lines = e.d ? BRUNNEN_DEBATTE[e.d] : null;
  if (lines) {
    const chat = el('div', 'ep-chat', art);
    el('span', 'ep-chat-k', chat, '💬 Chat');
    el('span', 'ep-chat-v', chat, lines[e.n % lines.length]);
  }
}

/** Orte, deren Brunnen noch fehlt: nach Ländern, darin die meisten Streams laut Wiki zuerst. */
function missingList(card, album) {
  const miss = missingPlaces(album);
  if (!miss.length) {
    el('p', 'album-empty', card, 'Alle Brunnen der Karte sind im Album. Der Chat ist sprachlos – fast. 🎉');
    return;
  }
  el('p', 'sub album-miss-sub', card, 'Diese Orte haben ihren Brunnen noch nicht im Album – die meisten Streams laut Wiki zuerst. Auf der großen Karte tragen Orte mit Folge einen goldenen Ring.');
  const by = new Map();
  for (const p of miss) {
    if (!by.has(p.cc)) by.set(p.cc, []);
    by.get(p.cc).push(p);
  }
  // Deutschland zuerst, dann die Länder mit den meisten fehlenden Brunnen
  const groups = [...by].sort((a, b) => (a[0] === 'DE' ? -1 : b[0] === 'DE' ? 1 : b[1].length - a[1].length || countryName(a[0]).localeCompare(countryName(b[0]), 'de')));
  const box = el('div', 'album-miss', card);
  for (const [cc, list] of groups) {
    const g = el('section', 'miss-group', box);
    el('h3', '', g, `${countryName(cc)} · noch ${fmtNum(list.length)}`);
    // der Punkt bleibt beim Namen davor: eine Zeile beginnt immer mit einem Namen
    const names = el('p', 'miss-names', g);
    list.forEach((p, i) => {
      if (i) names.append(' ');
      el('span', 'miss-name', names, i < list.length - 1 ? `${p.name} ·` : p.name);
    });
  }
}

/** „1 Ziehung“ / „12 Ziehungen“ */
const ziehungen = (n) => (n === 1 ? '1 Ziehung' : `${fmtNum(n)} Ziehungen`);

/**
 * Das Kaugummi-Heft: Zähler (Ziehungen, Scambetrug, gewonnene Wetten, benutzte Automaten), die sechs Wetten mit ihrer
 * Regel und wie oft sie geschafft sind, je Kammer die Farben und Dinge, die schon gezogen wurden (noch nicht gezogene als
 * leerer Kreis), die drei echten Automaten des Wikis und die Orte, an deren Automaten gezogen wurde.
 */
export function kaugummiHeft(card, save) {
  const h = heftOf(save);
  const c = heftCounts(h);
  const box = el('div', 'kg-heft', card);
  el('p', 'sub kg-sub', box, 'Was Mini Adam an den Kaugummiautomaten gezogen hat. Seit Dillich (24.03.2022) weiß der Chat: Ein Scambetrug liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen werden kann.');
  const chips = el('div', 'album-chips', box);
  const chip = (icon, text) => {
    const e = el('span', 'album-chip kg-chip', chips);
    el('span', 'album-chip-icon', e, icon);
    el('span', '', e, text);
  };
  chip('🍬', ziehungen(c.z));
  chip('🚨', c.s === 1 ? '1 Scambetrug' : `${fmtNum(c.s)} Scambetrüge`);
  chip('🎲', c.w === 1 ? '1 Wette gewonnen' : `${fmtNum(c.w)} Wetten gewonnen`);
  chip('🏪', `${fmtNum(c.benutzt)} von ${fmtNum(c.automaten)} Automaten`);
  chip('🎨', `${fmtNum(c.sorten)} von ${fmtNum(c.alle)} Sorten`);
  if (!c.z) el('p', 'album-empty', box, `Noch leer. In jedem dritten deutschen Ort steht ein Kaugummiautomat rechts am Straßenrand, im Navi und auf der Karte mit 🍬 markiert. Kurz vorher gibt der Chat einen Tipp. Daneben anhalten und ${hinweisTaste('kaugummi', 'keyboard')} oder am Gamepad ${hinweisTaste('kaugummi', 'gamepad')} drücken. Auf dem Handy „${AKTIONEN.kaugummi.label}“ antippen.`);
  // Alte Spiele bleiben im Heft. Die Nummern 1 und 4 stehen weiter für Rot und Weiß.
  const wetten = el('section', 'kg-wetten', box);
  const farben = Object.keys(KAMMER.bunt.farben);
  const richtig = new Set(KG_WETTEN.filter((w) => w.farbe && h.g[w.nr]).map((w) => w.farbe));
  el('h3', '', wetten, 'Farbwetten · ' + richtig.size + ' von ' + farben.length + ' Farben richtig getippt');
  const wl = el('ul', 'kg-wett-list', wetten);
  for (const f of farben) {
    const fragen = KG_WETTEN.filter((w) => w.farbe === f);
    const summe = (m) => fragen.reduce((n, w) => n + (m[w.nr] || 0), 0);
    const li = el('li', richtig.has(f) ? 'da' : '', wl);
    const punkt = el('i', '', li, richtig.has(f) ? '✓' : '');
    punkt.style.background = BALL[f];
    punkt.style.color = ['rot', 'blau', 'gruen'].includes(f) ? '#fff' : '#1a1b22';
    const text = el('span', '', li);
    el('b', '', text, FARBE[f]);
    if (summe(h.v)) el('span', 'kg-stand', text, ' · ' + fmtNum(summe(h.g)) + ' von ' + fmtNum(summe(h.v)) + ' gewonnen');
  }
  el('p', 'sub kg-sub', wetten, 'Du tippst auf Ja oder Nein. Der Chat setzt Kanalpunkte. Welcher Kaugummi kommt, entscheidet der Zufall. In Dillich ging es auch um leere Fächer.');
  // je Kammer: was schon gezogen wurde
  const grid = el('div', 'kg-sorten', box);
  const alt = Object.entries(KAMMER).filter(([k, K]) => k !== 'bunt' && Object.keys(K.farben).some((f) => h.f[k + ':' + f]));
  for (const [k, K] of [...HEFT_KAMMERN, ...alt]) {
    const sec = el('section', 'kg-sorte', grid);
    el('h3', '', sec, k !== 'bunt' ? K.name + ' · frühere Runden' : `${K.name} · ${K.preis === 0.1 ? '10' : '20'} Cent`);
    const row = el('div', 'kg-dinge', sec);
    for (const f of Object.keys(K.farben)) {
      const n = h.f[k + ':' + f] || 0;
      const d = el('span', 'kg-ding' + (n ? '' : ' leer'), row);
      const dot = el('span', 'kg-dot', d);
      if (n) dot.style.background = BALL[f];
      const name = k === 'cola' ? K.ding : FARBE[f];
      el('span', 'kg-name', d, n ? `${name} ×${fmtNum(n)}` : name);
      d.title = n ? `${dingName(k, f)}: ${fmtNum(n)}` : 'noch nicht gezogen';
    }
  }
  // die drei echten Automaten
  const echt = el('section', 'kg-echt', box);
  el('h3', '', echt, 'Die echten Automaten aus dem Wiki');
  const ECHT_TEXT = {
    gifhorn: 'Gifhorn, 06.02.2022: Der ferngesteuerte Tesla-Stream endete mit Kanalpunktewetten am Kaugummiautomaten bei der Großfamilie.',
    alsfeld: 'Alsfeld, 12.02.2022: Kanalpunktewetten am Automaten, die rechte Ausgabesäule war defekt.',
    dillich: 'Borken (Hessen), Ortsteil Dillich, 24.03.2022: der Siebenfach-Automat mit sechs Wetten, alle gingen auf „Nein“ aus.',
  };
  const list = el('ul', 'kg-echt-list', echt);
  for (const [key, e] of Object.entries(ECHT)) {
    const n = h.o[key] || 0;
    const li = el('li', n ? 'on' : '', list);
    el('span', 'kg-echt-mark', li, n ? '✅' : '◻️');
    el('span', '', li, ECHT_TEXT[e.echt] + (n ? ` Hier gezogen: ${ziehungen(n)}.` : ''));
  }
  // Orte, an deren Automaten gezogen wurde (die meisten Ziehungen zuerst)
  const used = Object.entries(h.o).map(([key, n]) => [places.find((p) => p.key === key), n]).filter(([p]) => p).sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name, 'de'));
  if (used.length) {
    const orte = el('section', 'kg-orte', box);
    el('h3', '', orte, 'Gezogen in');
    const names = el('p', 'miss-names', orte);
    used.forEach(([p, n], i) => {
      if (i) names.append(' ');
      el('span', 'miss-name', names, `${p.name} (${fmtNum(n)})${i < used.length - 1 ? ' ·' : ''}`);
    });
  }
}

/**
 * Die Sammlung auf der großen Karte (mapview.js addBadges): ein goldener Ring an jedem Ort mit Folge, in seiner
 * Ortskarte die Zahl der Folgen, oben der Zähler mit den fehlenden Brunnen. save: der Spielstand (das Album wächst
 * während der Fahrt; gezählt wird beim Zeichnen, je Stand des Albums einmal).
 */
export function albumBadges(save) {
  let n = -1;
  let by = null;
  const count = () => {
    const a = albumOf(save);
    if (a.n !== n || !by) {
      n = a.n;
      by = episodesByPlace(a);
    }
    return by;
  };
  addBadges('brunnen', {
    icon: '⛲',
    title: 'BrunnenTV',
    count: (i) => count().get(places[i].key) || 0,
    text: (k) => (k === 1 ? 'Eine BrunnenTV-Folge' : `${fmtNum(k)} BrunnenTV-Folgen`),
    total: () => `${folgen(albumOf(save).n)} · ${missingLine(albumCounts(albumOf(save)).missing)}`,
  });
}

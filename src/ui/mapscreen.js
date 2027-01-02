// Die große Karte im Menü („Karte“ im Titel- und Pausenmenü): die ganze Welt des Spiels mit allen Orten, frei
// verschiebbar und zoombar (Maus: Ziehen und Rad, Touch: Ziehen und zwei Finger, Tasten: Pfeile/WASD und + −).
// Tippen auf einen Ort öffnet seine Karte: Name, Land, Streams laut Wiki, eigene Besuche, Straßenweg von hier und die
// Abzeichen anderer Sammlungen. Oben zählt sie besuchte Orte, Länder und gefahrene Kilometer; die laufende Fahrt
// (Route, gefahrener Weg, Ziel und Auto) ist eingezeichnet.
//
// Gezeichnet wird mit dem Zeichner aus src/map/mapview.js: Kacheln mit eingebrannten Namen (je Maßstabsstufe einmal
// für die ganze Welt gesetzt), darüber je Bild nur Fahrt, Herzen, Abzeichen und Auswahl. Ein neues Bild entsteht nur,
// wenn sich etwas bewegt oder noch Kacheln fehlen.
import {
  MapPainter, View, THEMES, PLACE_BY_INDEX, bucketOf, bucketScale, worldBucket, dotRadius, menuLayoutOf, drawLabel, pickPlace, project,
  countryName, badgesAt, badgeTotals, badgesVersion,
} from '../map/mapview.js';
import { drawMapLabels, travelAreas, tripLabels } from './maplabels.js';
import { places, deRoad } from '../map/graph.js';
import { einwohnerText } from '../map/einwohner.js';
import { Trip } from '../game/trip.js';
import { drawCar, drawFlag, drawHeart, drawKaugummi } from '../map/symbols.js';
import { hatAutomat, ECHT } from '../world/xxl/kaugummi.js';
import { isModellstadt } from '../world/kit/ortsprofil.js';
import { goalKind, fountainName } from '../world/kit/layout.js';
import { drawFountainCard } from './fountaincard.js';
import { fmtNum } from '../util.js';
import { fmtKm, fmtOdo } from '../map/navroute.js';
import { drawWaterLabel } from '../map/waterlabel.js';
import { startNode, startName, startKey, startPlace, besucht } from '../game/starts.js';

const MIN_SCALE = 2.6; // auf dem Handy ggf. weiter hinaus (resize)
const MAX_SCALE = 9000; // Straßen in den Orten
const HOME = 'Erlensee'; // Start, falls keiner genannt ist: von hier misst die Ortskarte ohne laufende Fahrt
const OBENAUF = new Set(['place', 'shield', 'faehre', 'zug', 'flug']); // steht auch über der Route (relabel)
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
/** Höchstens zwei Bildpunkte je CSS-Bildpunkt: Auf Handys mit DPR 3 reicht das und hält 60 Bilder je Sekunde. */
const punktdichte = () => clamp(window.devicePixelRatio || 1, 1, 2);

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

/**
 * Namen der Flüsse auf der großen Karte in Bildpunkten: size = Schriftgröße, room = so weit bleibt der Name vom Weg
 * entfernt, den der Fluss kreuzt.
 */
const RIVER_PX = { size: 12, room: 14 };
const CELL = 64;
/**
 * Merkt sich die Strecke in den Feldern (CELL Bildpunkte), die sie berührt. Ganz nah herangezoomt ist ein Stück der Route
 * länger als der Bildschirm: Solche stehen einmal unter 'lang' statt in Tausenden Feldern. Bis zum 2.1.2027 fehlten sie
 * ganz, und die Nummer der Autobahn verschwand unter der Linie.
 */
function addSeg(map, ax, ay, bx, by) {
  const i0 = Math.floor(Math.min(ax, bx) / CELL);
  const i1 = Math.floor(Math.max(ax, bx) / CELL);
  const j0 = Math.floor(Math.min(ay, by) / CELL);
  const j1 = Math.floor(Math.max(ay, by) / CELL);
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) {
    if (!map.has('lang')) map.set('lang', []);
    map.get('lang').push(ax, ay, bx, by);
    return;
  }
  for (let i = i0; i <= i1; i++) {
    for (let j = j0; j <= j1; j++) {
      const k = i * 4096 + j;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(ax, ay, bx, by);
    }
  }
}
/** Schneidet die Strecke (ax, ay)–(bx, by) das Rechteck? (Liang–Barsky) */
function segHitsBox(ax, ay, bx, by, x0, y0, x1, y1) {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dy = by - ay;
  for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}
function hitsSegs(map, x0, y0, x1, y1) {
  const trifft = (L) => {
    if (L) for (let k = 0; k < L.length; k += 4) if (segHitsBox(L[k], L[k + 1], L[k + 2], L[k + 3], x0, y0, x1, y1)) return true;
    return false;
  };
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
    for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) if (trifft(map.get(i * 4096 + j))) return true;
  }
  return trifft(map.get('lang'));
}

/** So groß ist der kleine Kaugummiautomat neben dem Punkt eines Orts (halbe Höhe, Bildpunkte), und so viel Luft bleibt daneben. */
const AUTOMAT = { r: 6, luft: 1.5 };
const automatSeiten = new Map(); // Stufe der Karte → (Ort → Seite)
/**
 * Auf welcher Seite des Punkts der Automat steht: oben links, denn rechts steht meist der Name. Steht er links oder kommt ein
 * anderer Name dorthin, weicht der Automat aus. Gerechnet je Stufe einmal. Ergebnis: [x, y] in
 * Abständen vom Punkt, an vollen Stellen etwas weiter weg.
 * (2.1.2027, auf dem Laptop gesehen: In Gifhorn, Potsdam, Aachen und Monheim stand er auf dem letzten Buchstaben)
 */
export function automatSeite(b, i) {
  if (!automatSeiten.has(b)) automatSeiten.set(b, new Map());
  const S = automatSeiten.get(b);
  if (!S.has(i)) {
    const p = PLACE_BY_INDEX[i];
    const bs = bucketScale(b);
    const d = Math.max(4, dotRadius(p, bs)) + 4;
    const g = AUTOMAT.r + AUTOMAT.luft;
    const frei = ([sx, sy]) => !menuLayoutOf(b).labels.some((l) => {
      if (l.kind !== 'place' && l.kind !== 'shield') return false;
      const x = (l.x - p.x) * bs + l.dx - sx * d;
      const y = (l.y - p.y) * bs + l.dy - sy * d;
      return x < g && x + l.w > -g && y < g && y + l.h > -g;
    });
    const orte = [1, 1.4, 1.8, 2.2].flatMap((k) => [[-k, -k], [k, -k], [-k, k], [k, k], [0, -1.4 * k], [0, 1.4 * k], ...[0, 0.35, -0.35].flatMap((y) => [[-1.4 * k, y], [1.4 * k, y]])]);
    S.set(i, orte.find(frei) ?? orte[0]);
  }
  return S.get(i);
}

/** Einen Besuch zählen (Spielstand: Wiki-Name → Zahl der Besuche). Liefert die neue Zahl. */
export function recordVisit(save, placeIdx) {
  const key = places[placeIdx].key;
  save.visits = save.visits || {};
  save.visits[key] = (save.visits[key] || 0) + 1;
  return save.visits[key];
}

/** Besuchte Orte als Liste von Ortsindizes, dazu die Zahl der Länder. */
export function visitSummary(visits = {}) {
  const idx = [];
  const cc = new Set();
  for (const p of places) {
    if (!(visits[p.key] > 0)) continue;
    idx.push(p.i);
    cc.add(p.cc);
  }
  return { idx, countries: cc.size };
}

/** „3 von 427 Orten“: die besuchten Orte, wie die große Karte und der Titel der Reise sie zählen. */
export function visitLine(visits) {
  return `${fmtNum(visitSummary(visits).idx.length)} von ${fmtNum(places.length)} Orten`;
}

/** Zeile „Weg“ der Ortskarte: Symbol nach der ersten Überfahrt auf dem Weg (ohne Überfahrt 🛣️). */
const WEG_ICON = { faehre: '⛴️', zug: '🚆', flug: '✈️' };
/** Wie jede Überfahrt in der Zeile heißt (nach graph.js deRoad: der Name der Verbindung). */
const UEBER_TEXT = { Fähre: 'mit der Fähre', Autozug: 'mit dem Autozug', Eurotunnel: 'durch den Eurotunnel', Luftfracht: 'per Luftfracht' };
/**
 * Text der Zeile „Weg“ (MapScreen.weg): „Du bist hier“, „123 km Straßenweg ab Erlensee“ oder mit Überfahrt
 * „7.162 km ab Erlensee, per Luftfracht“ (jede Art einmal, der Reihe nach).
 */
export function wegText(w, ab) {
  // (nur im Ort selbst, MapScreen.weg: km 0. Code-Audit 11 R41-W2: Mit „unter 1 km“ stand beim Navi-Ziel schon auf der
  // Rampe der Ausfahrt „Du bist hier“, das Navi sagte „1000 m“)
  if (w.km === 0) return 'Du bist hier';
  if (!Number.isFinite(w.km)) return `Kein Weg ${ab}`;
  if (!w.ueber.length) return `${fmtKm(w.km)} Straßenweg ${ab}`;
  const arten = [...new Set(w.ueber.map((sec) => deRoad(sec.de).label))];
  return `${fmtKm(w.km)} ${ab}, ${arten.map((a) => UEBER_TEXT[a] || 'mit ' + a).join(' und ')}`;
}

export class MapScreen {
  constructor() {
    this.painter = new MapPainter({ theme: 'light', look: 'atlas' });
    this.view = new View();
    this.x = 10;
    this.y = project(51, 10).y;
    this.scale = 20;
    this.worldScale = MIN_SCALE;
    this.minScale = MIN_SCALE;
    this.topHeight = 0;
    this.zoom = null; // weiches Zoomen {target, ax, ay}
    this.welt = false; // die Weltansicht, oder auf dem Weg dorthin (weltansicht)
    this.vel = [0, 0]; // Schwung nach dem Loslassen (Bildpunkte je Sekunde)
    this.keys = new Set();
    this.pointers = new Map();
    this.sel = -1;
    this.need = true;
    this.done = true;
    this.raf = 0;
    this.stats = { frames: 0, total: 0, max: 0, last: 0 };
    this.warm = new Set(); // Maßstabsstufen mit fertiger Beschriftung
    this.frame = this.frame.bind(this);
  }

  /**
   * In den Abschnitt s einhängen. d = {save, nav (NavModel der laufenden Fahrt oder null), odo (Meter dieser Fahrt, wenn
   * die Karte aus der Pause kommt)}.
   */
  mount(s, d) {
    // (noch eingehängt: erst Schleife, Horcher und Beobachter des alten Einhängens beenden, sonst liefen sie doppelt)
    if (this.raf || this.off) this.stop();
    this.save = d.save;
    this.nav = d.nav || null;
    this.painter.setTheme(d.dark ? 'dark' : 'light');
    // Startort des Streams (game/starts.js, Kennung des Knotens): ohne laufende Fahrt misst die Ortskarte von dort
    this.start = d.home || HOME;
    // aus dem Titel geöffnet: Ein Ort der Karte kann der Startort des nächsten Streams werden (main.js pickStart liefert
    // das neue Navi des Titels, in dem der Wagen jetzt dort im Ladepark steht, oder null). Eigener Name: this.pick ist
    // die Methode, die den angetippten Ort sucht; ein gleichnamiges Feld verdeckte sie (Fehler 07.12.2026 auf der Titelkarte).
    this.pickStart = d.pick || null;
    this.homeTrip = null; // ohne laufende Fahrt: eine Fahrt ab dem Startort, an der die Ortskarte misst (roadKm)
    // kein Schwung, kein Flug und kein halber Doppeltipp vom letzten Öffnen
    this.vel = [0, 0];
    this.fly = null;
    this.zoom = null;
    this.lastTap = null;
    this.visited = visitSummary(this.save.visits).idx;
    this.areas = travelAreas(this.visited);
    this.regionHits = [];
    this.painter.flights = null;
    this.updateTripLabels();
    s.textContent = '';
    this.root = s;
    this.canvas = el('canvas', 'map-canvas', s);
    this.canvas.setAttribute('aria-label', 'Landkarte');
    const top = el('div', 'map-top', s);
    this.top = top;
    const head = el('div', 'map-head', top);
    el('h2', '', head, '🗺️ Karte');
    this.chipsEl = el('div', 'map-chips', head);
    this.chips(d);
    const back = el('div', 'menu row map-back', top);
    const bb = el('button', 'btn primary', back, '← Zurück');
    bb.type = 'button';
    bb.dataset.action = 'back';
    const zoom = el('div', 'map-zoom', s);
    const zb = (text, label, f) => {
      const b = el('button', 'btn map-zbtn', zoom, text);
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.addEventListener('click', f);
    };
    zb('+', 'Näher', () => this.zoomBy(2));
    zb('−', 'Weiter weg', () => this.zoomBy(0.5));
    zb('⌖', this.nav ? 'Zum Auto' : 'Zur Heimat', () => this.home(true));
    this.card = el('div', 'map-card hidden', s);
    this.hint = el('div', 'map-hint', s, matchMedia('(pointer: coarse)').matches
      ? 'Ziehen zum Verschieben · zwei Finger zum Zoomen · Ort antippen'
      : 'Ziehen zum Verschieben · Mausrad zum Zoomen · Ort anklicken');
    this.placed = false;
    this.age = 0;
    this.listen();
    this.sel = -1;
    this.badgeV = badgesVersion();
    this.raf = requestAnimationFrame(this.frame);
  }

  /**
   * Die Zahlen oben: besuchte Orte, Länder, gefahrene Kilometer und die Abzeichen der Sammlungen (d wie bei mount).
   * (Code-Audit 11 R39-D1, 20.12.2026: Ein eigener Schritt, damit auch stand sie neu schreibt – nach dem neuen Stand
   * aus einem anderen Tab zeigte die Karte die neuen Herzen, oben aber noch „3 von 427 Orten“ und die alten Kilometer.)
   */
  chips(d) {
    const chips = this.chipsEl;
    chips.textContent = '';
    const sum = visitSummary(this.save.visits);
    const chip = (icon, text) => {
      const c = el('span', 'map-chip', chips);
      el('span', 'map-chip-icon', c, icon);
      el('span', '', c, text);
    };
    chip('❤️', visitLine(this.save.visits));
    chip('🌍', sum.countries === 1 ? '1 Land' : `${fmtNum(sum.countries)} Länder`);
    // aus der Pause die Kilometer dieser Fahrt (wie Pause-Karte und Abspann), sonst alle Fahrten
    chip('🛣️', fmtOdo(d.odo != null ? d.odo / 1000 : this.save.stats.reiseKm || 0) + ' gefahren');
    for (const t of badgeTotals()) chip(t.icon, t.text);
  }

  /**
   * Der Spielstand wurde neu gelesen, während die Karte offen ist (menus.js refresh – main.js nachAnderemTab: ein anderer
   * Tab hat geschrieben): Startort, Navi des Titels (der Wagen steht jetzt vielleicht in einem anderen Ladepark) und
   * Besuche an Ort und Stelle übernehmen; Zoom, Ausschnitt und die gewählte Ortskarte bleiben, die zeigt den neuen Stand.
   * d wie bei mount. (Code-Audit 11 R38-D2, 20.12.2026: Änderte ein anderer Tab den Startort, nannte die offene Karte im
   * Titel bis zum Schließen den alten Ort „Hier startet der nächste Stream“, Auto und Weg „ab …“ standen dort.)
   */
  stand(d) {
    if (!this.root) return;
    if (d.save) this.save = d.save;
    this.nav = d.nav || null;
    this.painter.setTheme(d.dark ? 'dark' : 'light');
    this.start = d.home || HOME;
    this.pickStart = d.pick || null;
    this.homeTrip = null;
    this.visited = visitSummary(this.save.visits).idx;
    this.areas = travelAreas(this.visited);
    this.regionHits = [];
    this.updateTripLabels();
    // (… und die Zahlen oben: besuchte Orte, Länder, Kilometer – Code-Audit 11 R39-D1)
    this.chips(d);
    this.need = true;
    // (ruhig: Ist der Ort der offenen Ortskarte aus dem Bild geschoben, flog die Karte sonst mit jedem Schreiben des
    // anderen Tabs zu ihm zurück – Code-Audit 11 R39-D2)
    // (der Fokus bleibt auf dem Knopf der Ortskarte, auf dem er stand – „Nächsten Stream hier starten“ oder ×; gibt es
    // den Startknopf nicht mehr, auf × –, sonst stünde er nach dem neuen Inhalt nirgends: Code-Audit 11 R39-D3)
    const a = typeof document !== 'undefined' ? document.activeElement : null;
    const fokus = a && a.parentNode === this.card ? (a.classList.contains('mc-pick') ? '.mc-pick' : '.map-card-x') : null;
    if (this.sel >= 0) this.select(this.sel, true);
    if (fokus) (this.card.querySelector(fokus) || this.card.querySelector('.map-card-x'))?.focus({ preventScroll: true });
  }

  /**
   * Aushängen: Schleife und Horcher beenden und die Kacheln freigeben (sie lägen sonst neben dem Spiel im Speicher,
   * auf großen Bildschirmen bis 64 MB; beim nächsten Öffnen entstehen sie in wenigen Bildern neu).
   */
  stop() {
    this.painter.trim(0);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.off?.();
    this.off = null;
    this.keys.clear();
    this.pointers.clear();
  }

  listen() {
    const c = this.canvas;
    const opts = { passive: false };
    const on = (t, e, f, o) => {
      t.addEventListener(e, f, o);
      return () => t.removeEventListener(e, f, o);
    };
    const offs = [
      on(c, 'pointerdown', (e) => this.down(e)),
      on(c, 'pointermove', (e) => this.move(e)),
      on(c, 'pointerup', (e) => this.up(e)),
      on(c, 'pointercancel', (e) => this.up(e, true)),
      on(c, 'lostpointercapture', (e) => this.up(e, true)),
      on(c, 'wheel', (e) => this.wheel(e), opts),
      on(c, 'dblclick', (e) => e.preventDefault()),
      on(window, 'keyup', (e) => this.keys.delete(e.code)),
      on(window, 'blur', () => {
        this.keys.clear();
        this.pointers.clear();
        this.lastTap = null;
      }),
    ];
    // Größe erst, wenn der Abschnitt sichtbar ist (beim Einhängen ist er noch verborgen)
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.root);
    offs.push(() => ro.disconnect());
    this.off = () => offs.forEach((f) => f());
  }

  resize() {
    const { w, h } = this;
    const r = this.root.getBoundingClientRect();
    this.w = Math.max(1, Math.round(r.width));
    this.h = Math.max(1, Math.round(r.height));
    if (this.chipsEl) {
      // Im kleinen Querformat lassen Titel und Rand (70 px) mindestens eine
      // Zählerzeile stehen. Weitere Zeilen scrollen, damit die Karte Platz hat.
      this.chipsEl.style.overflowY = 'auto';
      this.chipsEl.style.maxHeight = Math.max(30, this.h - 70 - 185) + 'px';
    }
    this.topHeight = this.top?.offsetHeight || 0;
    // Auch im Hochformat reicht die letzte Stufe von Nordamerika bis Japan.
    this.worldScale = clamp(Math.min(this.w / 310, (this.h - 150) / 124), 1, MIN_SCALE);
    this.minScale = this.reise()?.min ?? this.worldScale;
    this.ps = punktdichte();
    this.canvas.width = Math.round(this.w * this.ps);
    this.canvas.height = Math.round(this.h * this.ps);
    this.need = true;
    if ((!this.placed || this.routeOverview) && this.w > 1 && this.h > 1) {
      this.placed = true;
      this.home(false);
    } else if (this.w !== w || this.h !== h) this.einpassen((this.w - w) / 2, (this.h - h) / 2);
  }

  /**
   * Nach einer neuen Größe (das Handy gedreht, die Leiste des Browsers weg; dx, dy: um so viel rückt die Bildmitte) liegt
   * nichts mehr unter der neuen letzten Stufe. Ein Zoom dorthin käme sonst nie an: Die Karte zeichnete ohne Ende und hielt
   * sich dabei selbst fest, die Pfeiltasten wirkten nicht mehr (gefunden von Codex, Audit 11, R84-A231, 2.1.2027).
   */
  einpassen(dx, dy) {
    if (this.welt) {
      this.weltansicht();
      const { x, y, s } = this.fly;
      Object.assign(this, { x, y, scale: s, fly: null });
      return;
    }
    this.scale = Math.max(this.scale, this.minScale);
    if (this.fly) this.fly.s = Math.max(this.fly.s, this.minScale);
    if (this.zoom) {
      this.zoom.target = Math.max(this.zoom.target, this.minScale);
      this.zoom.ax += dx;
      this.zoom.ay += dy;
    }
  }

  updateTripLabels() {
    this.tripLabels = tripLabels(this.nav);
    const tripMode = this.tripLabels.length > 0;
    if (tripMode !== this.painter.tripMode) {
      this.painter.tripMode = tripMode;
      this.painter.trim(0);
    }
  }

  /**
   * Auto und Ziel: ihr Abstand auf der Karte, der Maßstab fit, mit dem beide ins Bild passen, und der kleinste erlaubte min.
   * Ohne Fahrt null, dann ist die Weltansicht die letzte Stufe.
   */
  reise() {
    if (!this.tripLabels?.length) return null;
    const [car, goal] = this.tripLabels;
    const dx = Math.max(0.01, Math.abs(car.x - goal.x));
    const dy = Math.max(0.01, Math.abs(car.y - goal.y));
    // Bei Fernreisen reicht die Ortsstufe (8) oft nicht. Auf der Weltstufe die
    // Enden unter dem Kartenkopf und möglichst neben den Zoomknöpfen halten.
    const buttons = 84; // Abstand zum rechten Rand und halbe Höhe der Zoomleiste
    const flag = 32; // Platz für die Fahne über dem Zielpunkt
    const width = this.w - 2 * buttons;
    const fit = Math.min(width / dx, (this.h - this.topHeight - 2 * flag) / dy);
    // Lange Fahrten dürfen kleiner als die fünf Reisegebiete erscheinen.
    // Auch beim ersten Fingerabstand muss dieser Maßstab noch zulässig sein.
    const min = Math.min(this.worldScale, Math.max(0.5, fit));
    return { x: (car.x + goal.x) / 2, y: (car.y + goal.y) / 2, dx, dy, buttons, flag, width, fit, min };
  }

  /** Auf das Auto (mit Fahrt) bzw. auf Europa um die Heimat. */
  home(animate) {
    const m = this.nav;
    let x;
    let y;
    let scale;
    const r = animate ? null : this.reise();
    this.routeOverview = !!r;
    if (r) {
      // Beim Öffnen die beiden Enden der Route zusammen zeigen. Der Zentrierknopf
      // führt weiterhin direkt zum Auto, auch auf einem anderen Kontinent.
      const top = this.topHeight;
      this.minScale = r.min;
      scale = clamp(Math.min((this.w * 0.53) / r.dx, (this.h * 0.42) / r.dy, r.fit), r.min, 460);
      x = r.x;
      // Bei den längsten West-Ost-Strecken geht es am Handy nur unterhalb der Knöpfe.
      let offset = top / 2;
      if (this.h > 500 && r.width / r.dx < r.min) offset = Math.max(offset, r.buttons + r.flag + (r.dy * scale) / 2);
      y = r.y - offset / scale;
    } else if (m && (m.pose.x || m.pose.y)) {
      x = m.pose.x;
      y = m.pose.y;
      scale = 90;
    } else {
      const p = project(50.4, 10.2);
      x = p.x;
      y = p.y;
      scale = clamp(Math.min(this.w / 30, this.h / 22), 8, 60);
    }
    if (animate) this.flyTo(x, y, scale);
    else {
      this.x = x;
      this.y = y;
      this.scale = scale;
      this.zoom = null;
      this.welt = false;
      this.need = true;
    }
  }

  /** Zur letzten Stufe: die fünf Reisegebiete unter dem Kartenkopf. */
  weltansicht() {
    this.flyTo(9, project(22, 9).y - this.topHeight / (2 * this.worldScale), this.worldScale);
    this.welt = true;
  }

  /** Weich an einen Punkt fliegen (Verschieben und Zoomen zugleich). */
  flyTo(x, y, scale) {
    this.routeOverview = this.welt = false;
    this.fly = { x0: this.x, y0: this.y, s0: this.scale, x, y, s: clamp(scale, this.minScale, MAX_SCALE), t: 0 };
    this.zoom = null;
    this.vel = [0, 0];
  }

  /** Zoomen um den Faktor f, der Kartenpunkt unter (ax, ay) bleibt stehen (Standard: Bildmitte). */
  zoomBy(f, ax = this.w / 2, ay = this.h / 2) {
    this.routeOverview = false;
    const base = this.zoom ? this.zoom.target : this.scale;
    if (base * f <= this.minScale) {
      this.weltansicht();
      return;
    }
    this.welt = false;
    const o = [0, 0];
    this.viewNow().toWorld(ax, ay, o);
    this.zoom = { target: clamp(base * f, this.minScale, MAX_SCALE), ax, ay, wx: o[0], wy: o[1] };
    this.fly = null;
    this.need = true;
  }

  viewNow() {
    return this.view.set(this.x, this.y, this.scale, 0, this.w, this.h);
  }

  /** Maßstab setzen, der Kartenpunkt (wx, wy) bleibt bei (ax, ay). */
  setScale(s, ax, ay, wx, wy) {
    this.scale = clamp(s, this.minScale, MAX_SCALE);
    this.x = wx - (ax - this.w / 2) / this.scale;
    this.y = wy - (ay - this.h / 2) / this.scale;
  }

  // --- Eingaben ----------------------------------------------------------------------------
  local(e) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  down(e) {
    e.preventDefault();
    this.canvas.setPointerCapture?.(e.pointerId);
    const [x, y] = this.local(e);
    this.pointers.set(e.pointerId, { x, y, x0: x, y0: y, t0: performance.now() });
    this.vel = [0, 0];
    if (this.fly) this.welt = false; // mitten im Flug angehalten
    this.fly = null;
    this.zoom = null;
    this.samples = [];
    if (this.pointers.size === 2) this.pinchStart();
    if (this.pointers.size > 1) this.tapOk = false;
    else this.tapOk = true;
  }
  pinchStart() {
    const [a, b] = [...this.pointers.values()];
    const o = [0, 0];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    this.viewNow().toWorld(mx, my, o);
    this.pinch = { d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), s0: this.scale, wx: o[0], wy: o[1] };
  }
  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const [x, y] = this.local(e);
    const dx = x - p.x;
    const dy = y - p.y;
    if (dx || dy) this.routeOverview = this.welt = false;
    p.x = x;
    p.y = y;
    if (Math.hypot(x - p.x0, y - p.y0) > 8) this.tapOk = false;
    if (this.pointers.size >= 2 && this.pinch) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y));
      this.setScale(this.pinch.s0 * (d / this.pinch.d0), (a.x + b.x) / 2, (a.y + b.y) / 2, this.pinch.wx, this.pinch.wy);
    } else if (this.pointers.size === 1) {
      this.x -= dx / this.scale;
      this.y -= dy / this.scale;
      const t = performance.now();
      this.samples.push([t, dx, dy]);
      while (this.samples.length && t - this.samples[0][0] > 90) this.samples.shift();
    }
    this.need = true;
  }
  up(e, cancel = false) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size >= 2) {
      // Von drei Fingern bleiben zwei: Abstand und Mittelpunkt gehören jetzt zu diesem Paar.
      this.pinchStart();
      return;
    }
    if (this.pointers.size === 1) {
      // vom Zoomen zurück zum Ziehen: kein Sprung
      this.pinch = null;
      this.samples = [];
      return;
    }
    this.pinch = null;
    if (cancel) return;
    const t = performance.now();
    if (this.tapOk && t - p.t0 < 450) {
      this.tap(p.x, p.y, t);
      return;
    }
    // Schwung: mittlere Geschwindigkeit der letzten Bewegungen
    const S = (this.samples || []).filter((q) => t - q[0] < 90);
    if (S.length >= 2) {
      const span = Math.max(16, t - S[0][0]);
      const vx = (S.reduce((a, q) => a + q[1], 0) / span) * 1000;
      const vy = (S.reduce((a, q) => a + q[2], 0) / span) * 1000;
      if (Math.hypot(vx, vy) > 120) this.vel = [vx, vy];
    }
  }
  tap(x, y, t) {
    if (worldBucket(bucketOf(this.scale))) {
      const hit = this.regionHits.find((q) =>
        (x >= q.l && x <= q.r && y >= q.t && y <= q.b) || Math.hypot(x - q.x, y - q.y) < 18);
      if (hit) {
        this.lastTap = null;
        this.select(-1);
        this.painter.flights = hit.area.flights;
        this.painter.trim(0);
        // Die nächste Stufe zeigt noch Flugrouten und Flugzeugsymbole.
        this.flyTo(hit.area.x, hit.area.y, 10);
        return;
      }
    }
    // doppelt getippt: näher heran
    if (this.lastTap && t - this.lastTap.t < 320 && Math.hypot(x - this.lastTap.x, y - this.lastTap.y) < 30) {
      this.lastTap = null;
      this.zoomBy(2, x, y);
      return;
    }
    this.lastTap = { t, x, y };
    this.select(this.pick(x, y));
  }
  /** Ort unter dem Bildpunkt: sein Punkt (44 Bildpunkte Trefferfläche) oder sein Name. */
  pick(x, y) {
    const v = this.viewNow();
    const b = bucketOf(v.scale);
    if (worldBucket(b)) return -1;
    const L = menuLayoutOf(b);
    let i = pickPlace(v, x, y, 22, L.shown);
    if (i >= 0) return i;
    const f = v.scale / bucketScale(b);
    const o = [0, 0];
    for (const l of L.labels) {
      if (l.kind !== 'place' || !this.painter.showPlaceName(l.i, b)) continue;
      v.toScreen(l.x, l.y, o);
      const x0 = o[0] + l.dx * f;
      const y0 = o[1] + l.dy * f;
      if (x >= x0 - 4 && x <= x0 + l.w * f + 4 && y >= y0 - 6 && y <= y0 + l.h * f + 6) i = l.i;
    }
    return i;
  }
  wheel(e) {
    e.preventDefault();
    const [x, y] = this.local(e);
    const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    // Zwei Finger auf dem Touchpad meldet jeder Browser als Rad mit Strg, und zwar hundertmal den Logarithmus ihrer Spreizung:
    // Die Karte folgt ihnen genau. (Eine Maus mit gedrückter Strg-Taste meldet je Raste weit mehr, darum höchstens 40.)
    this.zoomBy(Math.exp(e.ctrlKey ? -clamp(d, -40, 40) / 100 : -clamp(d, -400, 400) * 0.0022), x, y);
  }
  /** Tasten (von Menus.onKey weitergereicht). Liefert true, wenn die Karte die Taste genommen hat. */
  onKey(e) {
    const c = e.code;
    if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(c)) {
      if (document.activeElement?.closest?.('.map-zoom')) document.activeElement.blur();
      this.routeOverview = false;
      this.keys.add(c);
      this.fly = null;
      e.preventDefault();
      return true;
    }
    if (c === 'Equal' || c === 'NumpadAdd' || c === 'PageUp' || e.key === '+') {
      this.zoomBy(1.6);
      e.preventDefault();
      return true;
    }
    if (c === 'Minus' || c === 'NumpadSubtract' || c === 'PageDown' || e.key === '-') {
      this.zoomBy(1 / 1.6);
      e.preventDefault();
      return true;
    }
    if ((c === 'Escape' || c === 'Backspace') && this.sel >= 0) {
      this.select(-1);
      e.preventDefault();
      return true;
    }
    return false;
  }

  // --- Ortskarte ---------------------------------------------------------------------------
  /**
   * Ortskarte von Ort i zeigen (-1: keine). ruhig: nur ihren Inhalt neu schreiben (stand, ein neuer Spielstand) – die
   * Karte fliegt dann nicht zum Ort, und die Auswahl pulsiert nicht noch einmal.
   */
  select(i, ruhig = false) {
    // nur ein gültiger Ortsindex oder -1 (keine Auswahl): sonst zeichnete jedes Bild die Auswahl an einem Ort ohne Lage
    if (!Number.isInteger(i) || !places[i]) i = -1;
    if (!ruhig || i !== this.sel) this.selT = 0;
    this.sel = i;
    this.need = true;
    const card = this.card;
    card.textContent = '';
    card.scrollTop = 0;
    card.classList.toggle('hidden', i < 0);
    if (i < 0) return;
    const p = places[i];
    const close = el('button', 'map-card-x', card, '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Schließen');
    close.addEventListener('click', () => this.select(-1));
    const n = (this.save.visits || {})[p.key] || 0;
    const art = el('canvas', 'mc-art', card);
    art.setAttribute('aria-hidden', 'true');
    drawFountainCard(art, { kind: goalKind(p), place: p.name, plain: true, scale: 2 });
    const title = el('div', 'mc-title', card);
    el('div', 'mc-name', title, p.name);
    el('span', 'mc-fountain', title, fountainName(p));
    // die SkylineTV-LIVE-Stadt hat keine Einwohnerzahl (ihre steht nur für die Größe des Orts): Adams Zahl der Straßen
    el('div', 'mc-sub', card, isModellstadt(p) ? 'Adams Modellbahnstadt · ungefähr 600 Straßen' : [countryName(p.cc), einwohnerText(p)].filter(Boolean).join(' · '));
    const row = (icon, text, cls = '') => {
      const r = el('div', 'mc-row ' + cls, card);
      el('span', 'mc-icon', r, icon);
      el('span', '', r, text);
    };
    row('📺', p.n === 1 ? '1 Stream laut Wiki' : `${fmtNum(p.n)} Streams laut Wiki`);
    row(n ? '❤️' : '🤍', n ? (n === 1 ? 'Einmal besucht' : `${fmtNum(n)}-mal besucht`) : 'Noch nicht besucht', n ? 'mc-visited' : '');
    const w = this.weg(i);
    const ab = this.nav ? 'von hier' : 'ab ' + startName(this.start);
    if (w) row(WEG_ICON[w.ueber.length ? w.ueber[0].transit : ''] || '🛣️', wegText(w, ab), 'mc-weg');
    for (const b of badgesAt(i)) row(b.icon, b.text);
    // Kaugummiautomat an der Ortsdurchfahrt (world/xxl/kaugummi.js)
    if (hatAutomat(p)) row('🍬', 'Kaugummiautomat an der Durchfahrt' + (ECHT[p.key] ? ', echt seit ' + ECHT[p.key].datum : ''));
    // Startort des nächsten Streams (game/starts.js): nur aus dem Titel heraus wählbar
    if (this.pickStart) {
      if (startKey(this.start) === p.key) row('📍', 'Hier startet der nächste Stream', 'mc-start');
      else if (!startKey(p.key)) row('📍', 'Kein Startort: Von hier führen keine Straßen zu genug anderen Orten');
      else if (!besucht(this.save.visits, p.key)) row('📍', 'Startort, sobald ein Stream hier angekommen ist');
      else {
        const b = el('button', 'btn mc-pick', card, '📍 Nächsten Stream hier starten');
        b.type = 'button';
        b.addEventListener('click', () => {
          const r = this.pickStart(p.key);
          if (!r) return;
          this.nav = r.nav || null;
          this.updateTripLabels();
          this.start = r.home;
          this.homeTrip = null;
          this.need = true;
          this.select(i);
        });
      }
    }
    // Ort nicht unter der Karte verstecken (nicht beim neuen Stand aus einem anderen Tab: Dort bleibt der Ausschnitt, den
    // der Spieler gewählt hat – Code-Audit 11 R39-D2)
    if (ruhig) return;
    requestAnimationFrame(() => {
      const r = card.getBoundingClientRect();
      const R = this.root.getBoundingClientRect();
      const q = PLACE_BY_INDEX[i];
      const o = [0, 0];
      this.viewNow().toScreen(q.x, q.y, o);
      const left = r.left - R.left;
      const topY = r.top - R.top;
      const under = o[0] > left - 30 && o[0] < left + r.width + 30 && o[1] > topY - 30;
      const out = o[0] < 20 || o[1] < 20 || o[0] > this.w - 20 || o[1] > this.h - 20;
      if (under || out) {
        const wide = r.width < this.w * 0.6;
        const tx = wide ? left + r.width + (this.w - left - r.width) / 2 : this.w / 2;
        const ty = wide ? this.h / 2 : topY / 2;
        this.flyTo(q.x - (tx - this.w / 2) / this.scale, q.y - (ty - this.h / 2) / this.scale, this.scale);
      }
    });
  }
  /**
   * Der Weg zum Ort, von der laufenden Fahrt aus (ohne sie ab dem Startort): { km, ueber }. Zum Navi-Ziel die Zahl des
   * Navis (trip.reach), zu jedem anderen Ort die, die das Navi nach einem Gebot auf ihn zeigte – so, wie navi.js
   * overbid nach der ersten Runde plant (setTarget(place, false): auch über Fähre, Autozug, Eurotunnel und Luftfracht),
   * gerechnet auf einem Schatten der Fahrt (trip.whatIf); ueber: die Überfahrten auf diesem Weg (trip.ueberfahrten).
   * km 0: Der Wagen ist in diesem Ort · Infinity: kein Weg · null: nicht zu rechnen.
   * (Audit 8, Befund N1, 16.12.2026: Die Karte nahm distances() – die günstigste Route samt Überfahrten, geschätzt über
   * den Kartengraphen –, und per Straße erreichbare Orte bekamen eine andere Zahl als im Navi: Béziers ab Erlensee
   * 2.050 statt 1.139 km, das Navi flog damals über Palma. Seit die Gebote übersetzen, 17.12.2026, zeigt die Karte den
   * Weg des Navis samt Überfahrt.)
   */
  weg(i) {
    try {
      const trip = (this.nav && this.nav.trip) || (this.homeTrip ??= new Trip({ start: startNode(this.start), place: startPlace(this.start) }));
      const sec = trip.section;
      if (sec.kind === 'stadt' && sec.place === i) return { km: 0, ueber: [] };
      if (i === trip.target) return { km: trip.reach().km, ueber: trip.ueberfahrten() };
      const r = trip.whatIf(i, false);
      return { km: r.km, ueber: r.ueber };
    } catch (e) {
      return null;
    }
  }

  // --- Zeichnen ------------------------------------------------------------------------------
  frame(t) {
    this.raf = requestAnimationFrame(this.frame);
    const dt = clamp((t - (this.tLast || t)) / 1000, 0, 0.1);
    this.tLast = t;
    let moving = false;
    // Tasten: gleichmäßig verschieben
    const kx = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
    const ky = (this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0) - (this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0);
    if (kx || ky) {
      const sp = (Math.min(this.w, this.h) * 0.9 * dt) / this.scale;
      this.x += kx * sp;
      this.y += ky * sp;
      this.welt = false;
      moving = true;
    }
    if (this.vel[0] || this.vel[1]) {
      this.x -= (this.vel[0] * dt) / this.scale;
      this.y -= (this.vel[1] * dt) / this.scale;
      const f = Math.exp(-dt * 4.5);
      this.vel = [this.vel[0] * f, this.vel[1] * f];
      if (Math.hypot(this.vel[0], this.vel[1]) < 12) this.vel = [0, 0];
      moving = true;
    }
    if (this.zoom) {
      const z = this.zoom;
      const k = 1 - Math.exp(-dt * 14);
      let s = this.scale * Math.pow(z.target / this.scale, k);
      if (Math.abs(Math.log(z.target / s)) < 0.003) {
        s = z.target;
        this.zoom = null;
      }
      this.setScale(s, z.ax, z.ay, z.wx, z.wy);
      moving = true;
    }
    if (this.fly) {
      const f = this.fly;
      f.t = Math.min(1, f.t + dt / 0.6);
      const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      this.x = f.x0 + (f.x - f.x0) * e;
      this.y = f.y0 + (f.y - f.y0) * e;
      this.scale = f.s0 * Math.pow(f.s / f.s0, e);
      if (f.t >= 1) this.fly = null;
      moving = true;
    }
    // Rand der Welt
    const half = this.w / 2 / this.scale;
    // Ein wenig Platz zum Verschieben lassen, damit Japan auch auf der Weltstufe am
    // Handy neben oder unter den Zoomknöpfen liegen kann (60 px breit, Fahne 30 px hoch).
    this.x = clamp(this.x, -175 + Math.min(half, 150), 180 - Math.min(half, 150) + 60 / this.scale);
    this.y = clamp(this.y, project(78, 0).y - 30 / this.scale, project(-58, 0).y);
    if (this.sel >= 0) {
      this.selT += dt;
      if (this.selT < 1.2) moving = true;
    }
    if (badgesVersion() !== this.badgeV) {
      this.badgeV = badgesVersion();
      this.need = true;
    }
    // Hinweis nach dem ersten Bewegen oder nach acht Sekunden ausblenden
    this.age = (this.age || 0) + dt;
    if ((moving || this.age > 8) && !this.hint.classList.contains('gone')) this.hint.classList.add('gone');
    if (!this.placed) return;
    // steht das Fenster jetzt auf einem schärferen Bildschirm, ändert sich nur das und keine Größe: resize käme von selbst nicht
    if (this.ps !== punktdichte()) this.resize();
    if (!moving && !this.need && this.done) {
      // in Ruhe: die Beschriftung der Nachbarstufen vorbereiten (Zoomen ruckelt dann nicht)
      const b = bucketOf(this.scale);
      for (const nb of [b + 1, b - 1, b + 2]) {
        if (!this.warm.has(nb)) {
          this.warm.add(nb);
          menuLayoutOf(nb);
          break;
        }
      }
      return;
    }
    this.draw();
  }

  draw() {
    const t0 = performance.now();
    const ctx = this.canvas.getContext('2d');
    const v = this.viewNow();
    const ps = this.ps;
    const T = THEMES[this.painter.theme];
    this.done = this.painter.drawTiles(ctx, v, ps, 5);
    ctx.setTransform(ps, 0, 0, ps, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const world = worldBucket(bucketOf(v.scale));
    this.drawTrip(ctx, v, T, world);
    if (world && !this.routeOverview) this.regionHits = drawMapLabels(ctx, v, this.areas, true, this.topHeight);
    else {
      this.regionHits = [];
      if (!world) this.drawMarks(ctx, v, T);
      if (this.sel < 0 && this.tripLabels.length) drawMapLabels(ctx, v, this.tripLabels, false, this.topHeight);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.need = false;
    const ms = performance.now() - t0;
    const S = this.stats;
    S.frames++;
    S.total += ms;
    S.max = Math.max(S.max, ms);
    S.last = ms;
  }

  /** Laufende Fahrt: gefahrener Weg, Route bis zum Ziel, Zielfahne und Auto. */
  drawTrip(ctx, v, T, world) {
    const m = this.nav;
    if (!m || !m.pose) return;
    const o = [0, 0];
    const segs = (this.segs = new Map()); // Stücke der Linien in 64-Bildpunkt-Feldern (für die Namen darüber)
    const W = this.w + 40;
    const H = this.h + 40;
    // Linienzug als Pfad; Stücke ganz neben dem Bild (beide Enden jenseits derselben Kante) setzen nur den Stift um,
    // so bleibt auch ein langer gefahrener Weg beim Verschieben billig
    const path = (P) => {
      const p = new Path2D();
      let pen = false;
      let px = 0;
      let py = 0;
      for (let i = 0; i < P.length; i += 2) {
        if (Number.isNaN(P[i])) {
          pen = false;
          continue;
        }
        v.toScreen(P[i], P[i + 1], o);
        const off = pen && ((px < -40 && o[0] < -40) || (py < -40 && o[1] < -40) || (px > W && o[0] > W) || (py > H && o[1] > H));
        if (pen && !off) {
          p.lineTo(o[0], o[1]);
          addSeg(segs, px, py, o[0], o[1]);
        } else p.moveTo(o[0], o[1]);
        px = o[0];
        py = o[1];
        pen = true;
      }
      return p;
    };
    const w = clamp(2 + Math.log2(v.scale / 20), 2.5, 6);
    if (m.trail.length >= 4) {
      const p = path(m.trail);
      ctx.strokeStyle = T.drivenCase;
      ctx.lineWidth = w + 2.5;
      ctx.stroke(p);
      ctx.strokeStyle = T.driven;
      ctx.lineWidth = w;
      ctx.stroke(p);
    }
    const R = m.route;
    if (R) {
      const a0 = Math.max(0, m.routeA());
      const p = path(R.line.slice(a0, R.line.len));
      ctx.strokeStyle = T.routeGlow;
      ctx.lineWidth = w + 15;
      ctx.stroke(p);
      ctx.strokeStyle = T.routeEdge;
      ctx.lineWidth = w + 10;
      ctx.stroke(p);
      ctx.strokeStyle = T.route;
      ctx.lineWidth = w + 4;
      ctx.stroke(p);
      // Fähren, Autozüge und Flüge gestrichelt, wie im Navi (navview.js drawRoute)
      for (const [u, z] of R.line.crossings(a0)) {
        const q = path(R.line.slice(u, z));
        ctx.strokeStyle = T.routeEdge;
        ctx.lineWidth = w + 5;
        ctx.stroke(q);
        ctx.strokeStyle = T.route;
        ctx.lineWidth = w + 2;
        ctx.setLineDash([w + 4, 2 * w + 8]);
        ctx.stroke(q);
        ctx.setLineDash([]);
      }
    }
    const avoid = [];
    if (!world) this.relabel(ctx, v, T, avoid, w / 2 + 5);
    for (const r of m.rivers) drawWaterLabel(ctx, v, T, r, RIVER_PX, avoid);
    if (m.trip && m.trip.target >= 0) {
      const q = PLACE_BY_INDEX[m.trip.target];
      v.toScreen(q.x, q.y, o);
      drawFlag(ctx, o[0], o[1], 0.75);
    }
    // das Auto: in der Weltansicht kleiner, damit es Europa nicht zudeckt
    v.toScreen(m.pose.x, m.pose.y, o);
    const size = clamp(16 + 2.4 * Math.log2(v.scale / 3), 18, 28);
    ctx.strokeStyle = T.route;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o[0], o[1], size * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    drawCar(ctx, o[0], o[1], Math.atan2(m.pose.dx, -m.pose.dy), size, null);
  }

  /**
   * Platz für sichtbare Ortsnamen freihalten, und nachzeichnen, was der gefahrene Weg oder die Route zudeckt: Ortsnamen,
   * Autobahnschilder und die Bildzeichen der Überfahrten. Namen von Ländern und Landschaften bleiben darunter. rand: halbe
   * Breite der Route samt hellem Saum.
   * (2.1.2027: In der Übersicht, mit der die Karte aus der Pause aufgeht, blieb das aus. Auf jeder zweiten Fahrt lief die
   * Route dort mitten durch den Namen einer großen Stadt, aus Offenbach am Main wurde „Offe   ch am Main“. Die Schilder
   * sitzen mitten auf ihrer Straße, also lag gerade die Nummer der Autobahn, auf der man fährt, unter der Route, und wo
   * nur ihr Rand einen Namen streifte, fehlte den Buchstaben der Fuß.)
   */
  relabel(ctx, v, T, avoid, rand) {
    const b = bucketOf(v.scale);
    const f = v.scale / bucketScale(b);
    const o = [0, 0];
    const ps = this.ps;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const l of menuLayoutOf(b).labels) {
      if (!OBENAUF.has(l.kind) || !this.painter.showLabel(l, b)) continue;
      v.toScreen(l.x, l.y, o);
      const x0 = o[0] + l.dx * f;
      const y0 = o[1] + l.dy * f;
      const x1 = x0 + l.w * f;
      const y1 = y0 + l.h * f;
      if (x0 > this.w || y0 > this.h || x1 < 0 || y1 < 0) continue;
      if (l.kind === 'place') avoid.push([x0, y0, x1, y1]);
      if (!hitsSegs(this.segs, x0 - rand, y0 - rand, x1 + rand, y1 + rand)) continue;
      ctx.setTransform(ps * f, 0, 0, ps * f, ps * x0, ps * y0);
      drawLabel(ctx, l, T);
    }
    ctx.restore();
  }

  /** Herzen auf besuchten Orten, Ringe an Orten mit Abzeichen und die Auswahl. */
  drawMarks(ctx, v, T) {
    const b = bucketOf(v.scale);
    const bs = bucketScale(b);
    const f = v.scale / bs;
    const shown = menuLayoutOf(b).shown;
    const o = [0, 0];
    const details = this.painter.detailed(b);
    const inside = () => o[0] > -20 && o[1] > -20 && o[0] < this.w + 20 && o[1] < this.h + 20;
    for (const i of details ? shown : []) {
      if (!badgesAt(i).length) continue;
      const p = PLACE_BY_INDEX[i];
      v.toScreen(p.x, p.y, o);
      if (!inside()) continue;
      ctx.strokeStyle = '#f2b51c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o[0], o[1], dotRadius(p, bs) * f + 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const i of details ? this.visited : []) {
      if (!shown.has(i)) continue;
      const p = PLACE_BY_INDEX[i];
      v.toScreen(p.x, p.y, o);
      if (!inside()) continue;
      drawHeart(ctx, o[0], o[1], Math.max(4.5, dotRadius(p, bs) * f * 1.25), T.heart, '#ffffff');
    }
    // Orte mit Kaugummiautomat: neben dem Punkt ein kleiner Automat, wo kein Name steht
    for (const i of details ? shown : []) {
      if (!hatAutomat(places[i])) continue;
      const p = PLACE_BY_INDEX[i];
      v.toScreen(p.x, p.y, o);
      if (!inside()) continue;
      const d = Math.max(4, dotRadius(p, bs) * f) + 4;
      const [sx, sy] = automatSeite(b, i);
      drawKaugummi(ctx, o[0] + sx * d, o[1] + sy * d, AUTOMAT.r);
    }
    if (this.sel >= 0) {
      const p = PLACE_BY_INDEX[this.sel];
      v.toScreen(p.x, p.y, o);
      const k = clamp(this.selT / 0.35, 0, 1);
      const r = (shown.has(this.sel) ? dotRadius(p, bs) * f : 4) + 5 + 5 * (1 - k);
      ctx.strokeStyle = 'rgba(47,111,228,' + (0.35 + 0.5 * k).toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(o[0], o[1], r, 0, Math.PI * 2);
      ctx.stroke();
      if (!shown.has(this.sel)) {
        ctx.fillStyle = T.route;
        ctx.beginPath();
        ctx.arc(o[0], o[1], 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

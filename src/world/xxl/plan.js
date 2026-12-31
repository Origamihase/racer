// Planung der XXL-Welt ohne Grafik (läuft auch unter Node, siehe tools/xxl-test.mjs): wie die Straßenstücke heißen
// und geschnitten werden, wo Wald steht, was für den Spieler gilt (Grenzen, Spuren, Tempo, Halt am Ziel) und wohin der
// Autopilot der Prüfhilfen lenkt. Alles hängt nur an trip.js und an stabilen Schlüsseln der Abschnitte.
import { J, PROFILES } from '../../game/trip.js';
import { COST, deKind, nodes, places } from '../../map/graph.js';
import { islandRadius } from '../kit/layout.js';
import { PARKS, PARK, PARK_STOP_AFTER, POST, postName } from '../../map/parks.js';
import { BUCHT, BUCHT_FRUEHER } from './marktbucht.js';
import { GEGENDEN, gegendVon } from './gegend.js';

/** So weit hinter dem Spieler gibt es Welt (Boden, Straßen, Autobahn); dahinter beginnt der Himmel wie bisher. */
export const XXL_BEHIND = 300;
/** So weit voraus werden Straßenstücke gebaut (der Dunst endet bei 1550 m). */
export const AHEAD = 1750;
/** Höchstlänge eines Straßenstücks. */
export const CHUNK = 400;

// --- Schlüssel ---------------------------------------------------------------------------------------------------
/** Stabiler Schlüssel eines Abschnitts ohne Lage auf dem Band: Grundlage für alle Samen (nie IDs oder Reihenfolge). */
export function secSeedKey(sec) {
  return [sec.kind, sec.node, sec.place, sec.de, sec.back ? 'b' : '', sec.inline ? 'i' : '', sec.arrival ? 'a' : '', sec.transitTo ?? ''].join('|');
}
/** Kurzform eines Nachbarn: alles, was die Form des Abschnitts an seinen Enden bestimmt (Übergang, Stummel). */
const nbKey = (q) => (q ? q.kind + ':' + q.profile : '-');

/**
 * Vorgänger, wie ihn ein Abschnitt zuletzt hatte: trip.js räumt Abschnitte J.behind (400 m) hinter ihrem Ende ab,
 * danach steht der Abschnitt vorne im Weg ohne Vorgänger. Seine Form am Anfang (Übergang, Stummel) hängt aber am
 * Vorgänger, und sein Stückschlüssel auch: ohne dieses Gedächtnis würden alle Stücke des Abschnitts in diesem
 * Moment neu gebaut (ein Ruckeln; auf jedem Zubringer zurück zur Autobahn fiele das genau auf das Erscheinen der
 * Autobahn, denn J.back + J.auf − J.show = J.behind).
 */
const PREV = new WeakMap();

/** Nachbarn im Weg; vor einer Rampe liegt die Autobahn ihrer Gabelung. Ein abgeräumter Vorgänger bleibt gültig. */
export function neighbours(path, sec) {
  const L = path.sections;
  const i = L.indexOf(sec);
  let prev = i > 0 ? L[i - 1] : null;
  if (!prev && sec.kind === 'ramp' && path.fork) prev = path.fork.sec;
  if (prev) PREV.set(sec, prev);
  else if (i === 0) prev = PREV.get(sec) || null;
  return { prev, next: i >= 0 && i < L.length - 1 ? L[i + 1] : null };
}

/**
 * So weit wirkt ein Nachbar in einen Abschnitt hinein (roadkit: Fahrstreifen-Ende J.merge2 = 150 m mit Pfeilen bis
 * 138 m davor, Übergänge J.taper/EXIT_T, Stummel, Planken-Enden bis RAIL_U): nur Stücke in dieser Nähe des Anfangs
 * bzw. Endes tragen den Vorgänger bzw. Nachfolger im Schlüssel. Geprüft mit v/tools/nbcheck.mjs (NOTES).
 */
export const NB_REACH = 320;

/**
 * Schlüssel eines gebauten Stücks: Abschnitt (mit Lage), Nachbarn in Reichweite und Wald, der es berührt. Ändert sich
 * einer davon (neu geplanter Zweig mit anderem Folgeabschnitt), entsteht ein neues Stück; sonst bleibt das gebaute
 * stehen, auch wenn der Zweig mit neuen Rahmen neu angelegt wurde. Wird der Folgeabschnitt erst unterwegs geplant
 * (ein langer Zubringer erfährt seine Auffahrt erst nach rund 250 m), baut die Welt so nur das letzte Stück am
 * Horizont neu, nicht das unter dem Wagen.
 */
export function pieceKey(sec, chunk, prev, next, forest) {
  let f = '';
  for (const r of forest) if (r.s1 > chunk.a && r.s0 < chunk.b) f += (f ? ',' : '') + Math.round(r.s0) + '-' + Math.round(r.s1);
  const p = chunk.a < sec.s0 + NB_REACH ? nbKey(prev) : '';
  // Am offenen Ende einer Ortsdurchfahrt sieht die Straße schon so aus wie vor einer Landstraße.
  // Ein Zubringer hat dasselbe Profil „land“, braucht aber seinen eigenen Anschluss (#549).
  const offen = !next && sec.kind === 'stadt' && sec.inline && sec.profile === 'stadt';
  const n = chunk.b > sec.s1 - NB_REACH ? (offen ? 'land:land' : nbKey(next)) : '';
  return secSeedKey(sec) + '@' + Math.round(sec.s0 * 10) + '#' + chunk.i + '<' + p + '>' + n + '~' + f;
}

/**
 * Die Straßenstücke, die die Welt bei T.s zeigt (XxlWorld.sync; hier ohne Grafik, damit tools/xxl-test.mjs genau
 * dasselbe prüft): view = T.autobahnView(). Je Stück onPiece(key, path, sec, prev, next, chunk, forest), je
 * gezeichnetem Weg danach onPath(path, drawn) mit seinen sichtbaren Abschnitten (für die Tafeln).
 */
export function eachPiece(T, view, onPiece, onPath = null) {
  const lo = T.s - XXL_BEHIND;
  const hi = T.s + AHEAD;
  for (const e of T.paths()) {
    const { path, role, fork } = e;
    // fremde Wege nur an der gezeichneten Autobahn; die verlassene Autobahn selbst zeichnet die Road
    if (role !== 'cur') {
      if (!view || !fork || fork.sec.frame !== view.frame) continue;
      if (role === 'ghost' && fork.taken === 'exit') continue;
    }
    const forest = forestRanges(path, []);
    const drawn = [];
    for (const sec of path.sections) {
      if (sec.kind === 'ab' || sec.s1 < lo || sec.s0 > hi) continue;
      if (!T.visible(sec, path)) continue;
      drawn.push(sec);
      const { prev, next } = neighbours(path, sec);
      const ch = chunksOf(sec);
      for (let i = 0; i < ch.length; i++) {
        if (ch[i].b < lo || ch[i].a > hi) continue;
        onPiece(pieceKey(sec, ch[i], prev, next, forest), path, sec, prev, next, ch[i], forest);
      }
    }
    if (onPath) onPath(path, drawn);
  }
}

/** Stückgrenzen eines Abschnitts: der Bogen eines Knotenpunkts ist ein eigenes Stück (er liegt anders, siehe roadkit). */
export function chunksOf(sec) {
  const out = [];
  let a = sec.s0;
  let b = sec.s1;
  const l = sec.link;
  let curveA = null;
  let curveB = null;
  if (l && l.type === 'exit' && sec.kind === 'ramp') {
    curveA = [a, Math.min(b, a + J.cap)];
    a = curveA[1];
  }
  if (l && l.type === 'merge' && sec.kind === 'auf') {
    curveB = [Math.max(a, b - J.cap), b];
    b = curveB[0];
  }
  if (curveA) out.push({ a: curveA[0], b: curveA[1], curve: true });
  const n = Math.max(1, Math.ceil((b - a) / CHUNK - 1e-6));
  if (b > a + 0.01) for (let i = 0; i < n; i++) out.push({ a: a + ((b - a) * i) / n, b: a + ((b - a) * (i + 1)) / n, curve: false });
  if (curveB) out.push({ a: curveB[0], b: curveB[1], curve: true });
  out.forEach((c, i) => (c.i = i));
  return out;
}

/**
 * Ortsdurchfahrt eines Orts der Karte, Abschnitt eines Ladeparks oder Terminal einer Überfahrt (Fähre, Autozug,
 * Eurotunnel, Luftfracht; kit/terminalplan.js): sie wird vom Stadtbaukasten bebaut (towns.js), nicht mit Platzhaltern.
 */
export const kitTown = (sec) => (sec.kind === 'stadt' && sec.place >= 0) || sec.kind === 'park' || sec.kind === 'term';

// --- Wald an den Wechseln der Autobahn ----------------------------------------------------------------------------
/** Der Wald beginnt so viel vor dem Vorhang (trip.curtains) und endet so viel dahinter: Waldrand, der dichter wird. */
export const FOREST_IN = 40;
export const FOREST_OUT = 60;
/** Wo auf einem langen Zubringer zurück die nächste Autobahn erscheint, falls danach eine Auffahrt kommt (J.back). */
const BACK_SHOW = J.back + J.auf - J.show;
/**
 * Knoten ohne Vorhang: Auf Sylt und Helgoland kommt nie eine Autobahn (jede ihrer Kanten ist Fähre oder Zug), und dort steht
 * kein Wald (gegend.js kahl). Bis zum 31.12.2026 wuchs am Terminal und am Ortsende trotzdem einer, bis 18,8 m hoch.
 */
const OHNE_VORHANG = nodes.map((n) => !!GEGENDEN[gegendVon(n.cc, n.lat, n.lon)].kahl && n.edges.every((de) => COST.transit[deKind(de)]));

/**
 * Waldstücke eines Wegs [{s0, s1, why}], nur aus seinem eigenen Aufbau abgeleitet, also unabhängig davon, wann
 * trip.curtains() einen Vorhang kennt (die Auffahrt hinter einem Zubringer wird oft erst geplant, wenn man schon im
 * Wald steckt; der Wald darf dann nicht neu wachsen):
 * - hinter der Ausfahrt eines Zweigs: dort verschwindet die verlassene Autobahn (fork.s + J.hide),
 * - auf jedem langen Zubringer zurück (J.back): dort erscheint die nächste Autobahn, wenn eine Auffahrt folgt
 *   (sonst ist es einfach ein Waldstück, auf einer kahlen Insel nichts). Auf einer Verbindungsfahrbahn fällt beides zusammen.
 * tools/xxl-test.mjs prüft, dass jeder Vorhang des eigenen Wegs darin liegt.
 */
export function forestRanges(path, out = []) {
  out.length = 0;
  const f = path.fork;
  let exitAt = NaN;
  if (f && f.branch === path) {
    exitAt = f.s + J.hide;
    out.push({ s0: exitAt - J.curtainBefore - FOREST_IN, s1: exitAt + J.curtainAfter + FOREST_OUT, why: 'exit' });
  }
  for (const c of path.sections) {
    if (c.kind !== 'zub' || !c.back || c.len < J.back - 1 || OHNE_VORHANG[c.node]) continue;
    const at = c.s0 + BACK_SHOW;
    if (Math.abs(at - exitAt) < 1) continue;
    out.push({ s0: at - J.curtainBefore - FOREST_IN, s1: at + J.curtainAfter + FOREST_OUT, why: 'merge' });
  }
  out.sort((a, b) => a.s0 - b.s0);
  return out;
}

// --- Brunnenplatz am Ziel -------------------------------------------------------------------------------------------
/**
 * Jede Ortsdurchfahrt (außer dem Startort) hat am Zielpunkt (spotS) einen kleinen gepflasterten Platz: links weitet
 * sich die Straße, auf einer runden Insel steht der Brunnen, die Gegenrichtung fährt links um ihn herum, unsere Spur
 * (J.L0) bleibt gerade. Ist der Ort das Navi-Ziel, hält der Wagen STOP_AFTER_SPOT hinter dem Zielpunkt an, NEBEN dem
 * Brunnen: vom Fahrersitz aus liegt seine Mitte SIDE_VIEW.angle vor der Querrichtung, mitten im linken Seitenfenster
 * (das reicht etwa von 36° bis 109° gegen die Fahrtrichtung), zwischen Wagen und Insel ist nur Fahrbahn.
 */
export const SQUARE = {
  edge: J.L0 - 1.3, // rechter Rand der Insel (quer): 1,3 m links neben der Mitte unserer Spur
  r: 3.4, // Radius der Insel (Bordstein und Pflaster, darauf der Brunnen), wo kein Ort bekannt ist; siehe FOUNTAIN.radius
  run: 26, // so weit reicht der Platz vor und hinter der Insel
  taper: 20, // auf so vielen Metern weitet sich die Straße (und läuft wieder zusammen)
  loop: 3.4, // Breite der Fahrbahn links um die Insel
  clear: 1.05, // halbe Wagenbreite plus Rand: so nah darf die Wagenmitte der Insel kommen
};
/** Halt am Navi-Ziel: so weit hinter dem Zielpunkt (spotS) steht der Wagen still (das Ziel zählt dann schon). */
export const STOP_AFTER_SPOT = 2;
/**
 * Blick aus dem Seitenfenster am Halt: Auge des Fahrers back m hinter und left m links der Wagenmitte (cockpit.js EYE),
 * die Mitte des Brunnens liegt angle vor der Querrichtung (25°: gut 65° gegen die Fahrtrichtung).
 */
export const SIDE_VIEW = { back: 0.27, left: 0.37, angle: (25 * Math.PI) / 180 };
/** So weit liegt die Mitte einer Insel mit Radius r vor dem Haltepunkt (längs), damit sie im Seitenfenster steht. */
export function squareAhead(r) {
  return Math.tan(SIDE_VIEW.angle) * (J.L0 - SIDE_VIEW.left - (SQUARE.edge - r)) - SIDE_VIEW.back;
}
/**
 * radius(place) gibt den Radius der Insel für den Brunnen dieses Orts (Brunnen-Radius plus Rand), zwischen 2,5 und
 * 8 m: der Stadtbaukasten kennt den Hauptbrunnen jedes Orts (kit/layout.js islandRadius, ohne Grafik). Ein anderer
 * Haken muss vor der ersten Fahrt gesetzt sein (Plätze werden gemerkt).
 */
export const FOUNTAIN = { radius: (place) => (places[place] ? islandRadius(places[place]) : SQUARE.r) };
/**
 * Fahrt beginnt mitten im Ort: so weit (m) vor dem Startpunkt liegt dort die Mitte des Brunnenplatzes (rechts, vom Start aus
 * zu sehen). In Gifhorn weiter weg: Am Start redet zuerst Mini Adam, und wenn danach der Hausmeister der Großfamilie ruft
 * (lafamila.js), soll der Wagen noch auf ihn zufahren (78: Bei anderen Werten steht vom Start aus eine Laterne vor dem
 * Brunnen, tools/citykit-test.mjs).
 */
export const START_PLATZ = { sonst: 40, Gifhorn: 78 };
export const startPlatz = (place) => START_PLATZ[places[place]?.key] ?? START_PLATZ.sonst;

const squares = new WeakMap();

/**
 * Brunnenplatz eines Abschnitts oder null: {s, x: Mitte der Insel, r, s0, s1: Platz, aL: linker Asphaltrand neben
 * der Insel, stop: Haltepunkt (s), heading: Drehung des Brunnens um y, so dass seine Vorderseite (+z) zum haltenden
 * Wagen zeigt}. Abschnittskoordinaten; einmal je Abschnitt berechnet.
 */
export function squareOf(sec) {
  if (sec.kind !== 'stadt' || sec.start || sec.spotS === undefined) return null;
  let q = squares.get(sec);
  if (q) return q;
  const r = Math.min(8, Math.max(2.5, +FOUNTAIN.radius(sec.place, sec) || SQUARE.r));
  const stop = sec.spotS + STOP_AFTER_SPOT;
  // neben dem Wagen auf der Fahrerseite: 1,9 m (kleine Insel) bis 4 m (große) vor der Wagenmitte, auf Höhe der Haube
  const s = stop + squareAhead(r);
  const x = SQUARE.edge - r;
  const half = r + SQUARE.run;
  q = { s, x, r, s0: s - half, s1: s + half, aL: x - r - SQUARE.loop, stop, heading: Math.atan2(J.L0 - x, s - stop) };
  squares.set(sec, q);
  return q;
}

const buchten = new WeakMap();
/**
 * Die Parklücke hinter dem Brunnenplatz einer Ortsdurchfahrt (marktbucht.js) oder null: { s0, s1 }, Meter der Fahrt. Jeder
 * Ort hat sie, das ganze Jahr: im Advent für den Weihnachtsmarkt, sonst für einen Laden (kit/ladenwahl.js). Sie hängt an der
 * Mitte des Brunnenplatzes, wie der Ortsplan sie rechnet (kit/layout.js planTown uc: ganze Meter ab Ortsbeginn;
 * tools/weihnachtsmarkt-test.mjs und tools/platzladen-orte-test.mjs vergleichen beide in jedem Ort).
 */
export function buchtOf(sec) {
  if (sec?.kind !== 'stadt') return null;
  let b = buchten.get(sec);
  if (b === undefined) {
    const sq = squareOf(sec);
    const mitte = sq ? sq.s : sec.start ? startPlatz(sec.place) : NaN;
    const s0 = sec.s0 + Math.round(mitte - sec.s0) + (BUCHT_FRUEHER[places[sec.place]?.key] ?? BUCHT.ab);
    b = Number.isFinite(s0) ? { s0, s1: s0 + BUCHT.lang } : null;
    buchten.set(sec, b);
  }
  return b;
}

/** Radius, den die Insel des Brunnenplatzes sq (squareOf) dem Brunnen lässt: bis an ihren Bordstein. */
export const brunnenRadius = (sq) => sq.r - 0.45;

/**
 * Anteil (0 … 1), mit dem die Straße bei s für den Brunnenplatz geweitet ist: 0 außerhalb, 1 neben der Insel,
 * dazwischen weiche Übergänge auf SQUARE.taper Metern.
 */
export function squareWeight(sq, s) {
  if (!sq || s <= sq.s0 || s >= sq.s1) return 0;
  const t = Math.min(s - sq.s0, sq.s1 - s) / SQUARE.taper;
  return t >= 1 ? 1 : t * t * (3 - 2 * t);
}

/**
 * Wer fährt (plan/COMMON.md): Strom und Bremse kommen nur vom Spieler. Die Welt bremst ihn an keinem Halt – er hält
 * selbst an (Besitzer, 14.12.2026: „Am Kaugummi-Automaten soll nicht automatisch gebremst werden. Des Weiteren soll
 * generell nicht automatisch Gas gegeben werden“; Code-Audit 7, seine Wahl „Alles selbst“). Am Navi-Ziel zählt der
 * Halt, wenn der Wagen in seiner Spur (lane Meter um ihre Mitte) von before Metern vor bis after Meter hinter dem
 * Haltepunkt steht – before = STOP_AFTER_SPOT: ab dem Zielpunkt, an dem das Navi die Ankunft zählt; bis after liegt der
 * Brunnen noch im linken Seitenfenster (SIDE_VIEW). Wer zu weit rollt, darf bis pass Meter hinter dem Haltepunkt
 * zurücksetzen (Bremse im Stand halten, dann Strom), erst dahinter ist der Brunnen verpasst.
 */
export const ZIEL_FENSTER = { before: STOP_AFTER_SPOT, after: 4, pass: 25, lane: 1.2 };

/**
 * Ankunft am Navi-Ziel: kennt den Haltepunkt (vor der Ankunft aus dem Ziel, danach bis zum Stillstand) und meldet,
 * wenn der Wagen dort steht ({type: 'rest', place, sec, square}). Das Spiel kann daran die Brunnen-Szene hängen.
 * Gebremst wird dafür nur von Fahrern, die Tempolimits und Halte selbst einplanen (Player.lawful: Autopilot und
 * Prüfstände); der Spieler hält selbst, irgendwo im Fenster (ZIEL_FENSTER, an Säule und Bucht POST_ZONE).
 * Ebenso im Ladepark (geplanter Ladestopp oder rechts hinein, ohne Plan): Halt PARK_STOP_AFTER hinter dem Haltepunkt,
 * neben der freien Heldenbucht, dann {type: 'charge', park, post: −1, name, sec}. Einen Park hat der eigene Weg erst,
 * wenn der Wagen an seiner Ausfahrt abgefahren ist. Und an der Ladesäule eines Orts, wenn dort ein Stopp geplant ist
 * (trip.post): Halt hinter ihrem Haltepunkt postS, dann {type: 'charge', park: −1, post: Ort, name, sec}. Wer an der
 * geplanten Säule schon vor dem Haltepunkt anhält, lädt dort genauso (atPost). Ohne Plan entscheidet der Spieler: Steht
 * oder kriecht der Wagen neben einer Säule oder Bucht (chargeSpot), lädt Taste L gleich dort (charge; Besitzer,
 * 21.11.2026: „Es sollte ein manuelles Triggern des Ladens (wie bei BrunnenTV mit B) möglich sein.“).
 */
export class Arrival {
  constructor() {
    this.pending = null; // {s, sec, place, park, square} nach dem Ereignis 'arrive' bzw. 'park', bis der Wagen steht
    this.stopOut = { s: 0, sec: null, place: -1, park: -1, post: -1 };
    this.hold = false; // true: nach dem Halt stehen bleiben, bis release() (z. B. während der Brunnen-Szene)
    this.held = null;
    this.vorlaufFrei = null; // Verkehr in der eigenen Spur (scenes/stop.js)
    this.wartet = null; // Wunsch an einer Ortssäule, noch ohne Halt und ohne Buchung
    this.stillT = null; // seit wann (Spielzeit) der Wagen in der Zone einer Ladesäule steht
    this.fensterOut = { a: 0, b: 0, pass: 0, x0: 0, x1: 0 };
    this.abstandOut = { d: 0, place: -1, park: -1, post: -1, lane: false };
  }
  reset() {
    this.pending = null;
    this.held = null;
    this.stillT = null;
    this.wartet = null;
  }
  /** Gehaltenen Wagen weiterfahren lassen. */
  release() {
    this.held = null;
  }
  /** Haltepunkt für die nächste Bewegung oder null. */
  stop(trip) {
    if (this.pending) return this.pending;
    if (this.held) return this.held;
    const L = trip.cur.sections;
    for (let i = 0; i < L.length; i++) {
      const c = L[i];
      // geplanter Ladestopp an der Säule des Orts: Halt dort – steht sie im Zielort hinter dem Brunnenplatz (parks.js
      // postAt), erst am Brunnen, dann an der Säule
      const spotFirst = c.place === trip.target && trip.target >= 0 && c.spotS !== undefined && !c.spotDone && c.spotS < c.postS;
      if (c.kind === 'stadt' && trip.post >= 0 && c.place === trip.post && c.postS !== undefined && !c.postDone && !spotFirst && c.postS + PARK_STOP_AFTER >= trip.s && c.postS - trip.s <= 1500) {
        const o = this.stopOut;
        o.s = c.postS + PARK_STOP_AFTER;
        o.sec = c;
        o.place = -1;
        o.park = -1;
        o.post = c.place;
        return o;
      }
      const park = c.kind === 'park';
      if (!park && (c.kind !== 'stadt' || c.place !== trip.target || trip.target < 0)) continue;
      // Ladepark eines Rasthofs an der Landstraße (trip.js addLand): Halt nur mit geplantem Stopp
      if (park && c.inline && c.park !== trip.stop) continue;
      if (c.spotDone || c.spotS === undefined || c.start) continue;
      const after = park ? PARK_STOP_AFTER : STOP_AFTER_SPOT;
      if (c.spotS + after < trip.s || c.spotS - trip.s > 1500) continue;
      const o = this.stopOut;
      o.s = c.spotS + after;
      o.sec = c;
      o.place = park ? -1 : c.place;
      o.park = park ? c.park : -1;
      o.post = -1;
      return o;
    }
    return null;
  }
  /**
   * Nach trip.update: Ereignisse dieses Bilds, Tempo des Wagens und Spielzeit t (ohne t keine Ladesäule ohne Plan).
   * Gibt das Ereignis 'rest' bzw. 'charge' zurück oder null.
   */
  update(trip, events, speed, t) {
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.type === 'arrive' && !e.sec.start) this.pending = { s: e.sec.spotS + STOP_AFTER_SPOT, sec: e.sec, place: e.place, park: -1, square: squareOf(e.sec) };
      // (hier schon mit L geladen: kein zweiter Halt an der Säule)
      if (e.type === 'park' && !e.sec.charged) this.pending = { s: e.sec.spotS + PARK_STOP_AFTER, sec: e.sec, place: -1, park: e.park, square: null };
      if (e.type === 'post') this.pending = { s: e.sec.postS + PARK_STOP_AFTER, sec: e.sec, place: -1, park: -1, post: e.place, square: null };
    }
    const p = this.pending;
    if (this.wartet) {
      // Weiterfahren oder Zurücksetzen beendet das Warten. Den Wagen selbst nie festhalten.
      if (!p && Math.abs(speed) < 0.15 && this.chargeSpot(trip, speed)?.wartet) return this.chargeAt(trip, this.wartet);
      this.abbrechen(trip);
    }
    if (!p) return this.atPost(trip, speed, t);
    const f = this.fenster(p);
    if (speed < 0.15 && trip.section === p.sec && trip.s >= f.a && trip.s <= f.b && trip.x >= f.x0 && trip.x <= f.x1) {
      this.pending = null;
      if (p.park >= 0) return this.chargeAt(trip, { sec: p.sec, park: p.park, post: -1, name: PARKS[p.park].name });
      if (p.post >= 0) return this.chargeAt(trip, { sec: p.sec, park: -1, post: p.post, name: postName(p.post) });
      if (this.hold) this.held = { s: trip.s + 0.3, sec: p.sec, place: p.place, park: p.park };
      return { type: 'rest', place: p.place, sec: p.sec, square: p.square };
    }
    if (trip.s > f.pass || trip.section !== p.sec) this.pending = null;
    return null;
  }

  /**
   * Fenster eines Halts p (Meter der Straße): Steht der Wagen von a bis b, quer zwischen x0 und x1, zählt der Halt;
   * hinter pass ist er verpasst. Am Navi-Ziel ZIEL_FENSTER um den Haltepunkt in der eigenen Spur, an Säule und Bucht
   * ihre Zone (POST_ZONE, wie Taste L in chargeSpot). Gilt bis zum nächsten Aufruf (ein Objekt für alle).
   */
  fenster(p) {
    const c = p.sec;
    const f = this.fensterOut;
    if (p.park >= 0 || p.post >= 0) {
      const park = p.park >= 0;
      const pa = c.postAt || POST;
      f.a = c.s0 + (park ? PARK.u : pa.u) - POST_ZONE.back;
      f.b = c.s0 + (park ? PARK.halt : pa.halt) + POST_ZONE.ahead;
      f.pass = Math.max(f.b, p.s + 5);
      f.x0 = POST_ZONE.x;
      f.x1 = Infinity;
      return f;
    }
    const F = ZIEL_FENSTER;
    f.a = p.s - F.before;
    f.b = p.s + F.after;
    f.pass = p.s + F.pass;
    f.x0 = J.L0 - F.lane;
    f.x1 = J.L0 + F.lane;
    return f;
  }

  /**
   * Wie weit der Wagen vom Fenster des nächsten Halts entfernt ist ({ d, place, park, post, lane } oder null: kein Halt,
   * oder er steht schon in einer Szene). d in Metern der Straße: < 0 noch davor, > 0 schon dahinter, 0 im Fenster;
   * place/park/post: welcher Halt (wie in stop), lane: quer in seinem Fenster. Für die Hinweise am Rand: wie weit noch
   * bis neben den Brunnen, oder dass er zu weit gerollt ist und zurücksetzen darf. Gilt bis zum nächsten Aufruf.
   */
  abstand(trip) {
    if (this.held) return null;
    const p = this.stop(trip);
    if (!p) return null;
    const f = this.fenster(p);
    const o = this.abstandOut;
    o.d = trip.s < f.a ? trip.s - f.a : trip.s > f.b ? trip.s - f.b : 0;
    o.place = p.place;
    o.park = p.park;
    o.post = p.post ?? -1;
    o.lane = trip.x >= f.x0 && trip.x <= f.x1;
    return o;
  }

  /**
   * An der geplanten Ladesäule eines Orts (trip.post) und im Ladepark: Steht der Wagen POST_ZONE.still Sekunden in
   * ihrer Zone (in der eigenen Spur neben der Bucht bis kurz hinter den Haltepunkt), beginnt der Ladestopp – einmal je Durchfahrt
   * (sec.charged); der Wagen setzt von hier in die Bucht (charge.js stopPlan rollt ihn dafür erst vor bis an den
   * Haltepunkt). Ohne Plan nie von selbst: Wer dort nur hält (zum Winken, für einen Mitleidskauf, für den
   * Gegenverkehr), entscheidet mit L (charge). Ist der Weg zum Haltepunkt belegt, wartet chargeAt auf freie Fahrt.
   */
  atPost(trip, speed, t) {
    const c = trip.section;
    const Z = POST_ZONE;
    const u = c ? trip.s - c.s0 : 0;
    const pa = c && c.postAt ? c.postAt : POST;
    const wo = vonSelbst(trip, c);
    const park = wo === 'park';
    const mid = park ? PARK.u : pa.u;
    const halt = park ? PARK.halt : pa.halt;
    if (t === undefined || this.held || !wo || c.charged || speed >= 0.15 || u < mid - Z.back || u > halt + Z.ahead || trip.x < Z.x) {
      this.stillT = null;
      return null;
    }
    if (this.stillT === null) this.stillT = t;
    if (t - this.stillT < Z.still) return null;
    return this.chargeAt(trip, park ? { sec: c, park: c.park, post: -1, name: PARKS[c.park].name } : { sec: c, park: -1, post: c.place, name: postName(c.place) });
  }

  /**
   * Ladeplatz neben dem Wagen oder null: Er steht oder kriecht vorwärts (unter POST_ZONE.crawl) in der eigenen Spur in
   * der Zone der Ladesäule eines Orts (POST) oder der freien Heldenbucht eines Ladeparks (PARK, dieselbe Zone um Mitte
   * und Halt), und dort wurde in dieser Durchfahrt noch nicht geladen. Ergebnis { sec, park, post, name, selbst }:
   * derselbe Ladestopp wie geplant (Akku.offerHint bietet ihn am Rand an, Taste L startet ihn mit charge); selbst: Er
   * beginnt ohne Taste, sobald der Wagen steht – hier ist er geplant (vonSelbst) oder mit L schon bestellt.
   */
  chargeSpot(trip, speed, press = false) {
    const c = trip.section;
    const Z = POST_ZONE;
    // press (Taste L): auch in langsamer Fahrt, wenn der Wagen mit BRAKE_PLAN noch in der Zone zum Stehen kommt – sonst
    // plante L dort die nächste, ferne Säule ein (Testfahrt 11.12.2026: „Ich stehe neben der Tankstelle und drücke L. Er
    // plant den nächsten Stopp zu einer fernen Tankstelle“)
    const fast = speed >= Z.crawl;
    if (this.held || !c || c.charged || speed <= -0.15 || (fast && (!press || speed > Z.press)) || trip.x < Z.x) return null;
    if (this.pending && this.pending.sec !== c) return null;
    const park = c.kind === 'park' && c.spotS !== undefined && c.park >= 0;
    if (!park && (c.kind !== 'stadt' || c.start || c.postS === undefined)) return null;
    const u = trip.s - c.s0;
    const pa = c.postAt || POST;
    const mid = park ? PARK.u : pa.u;
    const halt = park ? PARK.halt : pa.halt;
    // (in Fahrt zählt, wo er nach dem sanften Bremsen steht, wie charge ihn hält)
    const stand = fast ? u + 0.3 + (speed * speed) / (2 * BRAKE_PLAN) : u;
    if (stand < mid - Z.back || stand > halt + Z.ahead) return null;
    const P = this.pending;
    if (this.wartet?.sec === c) return { ...this.wartet, wartet: true, selbst: false };
    const selbst = !!vonSelbst(trip, c) || !!(P && (P.park >= 0 || P.post >= 0));
    return park ? { sec: c, park: c.park, post: -1, name: PARKS[c.park].name, selbst } : { sec: c, park: -1, post: c.place, name: postName(c.place), selbst };
  }

  /**
   * Taste L am Ladeplatz (chargeSpot): Steht der Wagen, beginnt der Ladestopp jetzt (Ereignis 'charge' als Ergebnis);
   * kriecht er noch, merkt sich die Welt den Halt, und sobald der Spieler in der Zone steht (er bremst selbst), meldet
   * update das Ereignis. null: hier gibt es nichts zu laden, oder es beginnt erst nach dem Bremsen.
   */
  charge(trip, speed) {
    const o = this.chargeSpot(trip, speed, true);
    if (!o) return null;
    if (o.wartet) {
      this.abbrechen(trip);
      return null;
    }
    if (speed < 0.15) return this.chargeAt(trip, o);
    this.pending = { s: trip.s + 0.3 + (speed * speed) / (2 * BRAKE_PLAN), sec: o.sec, place: -1, park: o.park, post: o.post, square: null };
    return null;
  }

  /** Nur die aktuelle Säule abwählen. Ein zuvor geplantes anderes Ziel bleibt bestehen. */
  abbrechen(trip) {
    if (trip.post === this.wartet.post) trip.setPost(-1);
    this.wartet = null;
    this.stillT = null;
  }

  /** Der Ladestopp am Platz o beginnt hier: einmal je Durchfahrt, ein anderswo geplanter Stopp ist damit erledigt. */
  chargeAt(trip, o) {
    const c = o.sec;
    if (o.post >= 0 && this.vorlaufFrei && !this.vorlaufFrei(c)) {
      this.pending = null;
      this.stillT = null;
      this.wartet = o;
      return null;
    }
    this.wartet = null;
    this.pending = null;
    this.stillT = null;
    c.charged = true;
    if (o.post >= 0) c.postDone = true;
    if (trip.post >= 0) trip.setPost(-1);
    if (trip.stop >= 0) trip.setStop(-1);
    if (this.hold) this.held = { s: trip.s + 0.3, sec: c, place: -1, park: -1 };
    return { type: 'charge', park: o.park, post: o.post, name: o.name, sec: c };
  }
}

/**
 * Wo im Abschnitt c der Wagen von selbst lädt, sobald er steht (Arrival.atPost): 'post' an der geplanten Säule des Orts,
 * 'park' im Ladepark, schon vor dem Haltepunkt (geladen wird an jedem Park, an dem der Wagen hält; an einem Rasthof der
 * Landstraße nur mit Plan, wie in Arrival.stop), sonst ''.
 */
function vonSelbst(trip, c) {
  if (!c) return '';
  if (c.kind === 'park') return c.spotS !== undefined && c.park >= 0 && (!c.inline || c.park === trip.stop) ? 'park' : '';
  return c.kind === 'stadt' && !c.start && c.postS !== undefined && c.place === trip.post ? 'post' : '';
}

/**
 * Zone der Ladesäule eines Orts bzw. der Bucht eines Ladeparks (Meter ab Abschnittsbeginn, POST bzw. PARK): von back
 * Metern vor der Mitte des Parks bis ahead Meter hinter den Haltepunkt, in der eigenen Spur (Wagenmitte rechts von x).
 * Steht der Wagen dort still Sekunden, lädt er an der geplanten Säule von selbst; unter crawl (m/s, gut 7 km/h) bietet
 * der Rand das Laden an (Taste L). Taste L wirkt bis press (m/s, 50 km/h), wenn der Wagen nach dem sanften Bremsen
 * (BRAKE_PLAN) in der Zone steht (chargeSpot mit press).
 */
export const POST_ZONE = { back: 30, ahead: 25, x: 7.6, still: 0.6, crawl: 2, press: 50 / 3.6 };

/**
 * Linke Grenze der Wagenmitte neben der Brunneninsel (base: die Grenze des Profils): auf 20 m vor der Insel schiebt sie
 * sich weich nach rechts bis an die Insel (plus SQUARE.clear) und dahinter wieder zurück.
 */
export function squareXmin(sq, s, base) {
  if (!sq) return base;
  const near = 20;
  const a = sq.s - sq.r - 2;
  const b = sq.s + sq.r + 2;
  if (s <= a - near || s >= b + near) return base;
  const xIsl = Math.max(base, sq.x + sq.r + SQUARE.clear);
  if (s >= a && s <= b) return xIsl;
  const t = s < a ? (s - (a - near)) / near : (b + near - s) / near;
  return base + (xIsl - base) * t * t * (3 - 2 * t);
}

// --- Spieler -------------------------------------------------------------------------------------------------------
/** Bremsverzögerung, mit der das Tempolimit voraus geplant wird (m/s²); der Begrenzer im Player hält sie ein. */
export const BRAKE_PLAN = 2.4;
/** Das Limit eines Abschnitts voraus soll schon so viele Meter vor seinem Anfang erreicht sein (der Begrenzer läuft nach). */
const CAP_EARLY = 15;
/** Bis zu dieser Querbewegung nach außen (m/s) gilt der Wagen als quer ruhend, wie beim Spurhalten (steering.js). */
const LIMIT_SLACK = 0.05;

/**
 * Tempo-Obergrenze out.vmax auf v senken, das in d Metern erreicht sein muss (v0: Tempo dort, m/s): bis dahin fällt
 * sie mit BRAKE_PLAN (out.decel sagt dem Begrenzer, dass er mitbremsen muss), danach steht sie.
 */
function capTo(out, v0, d) {
  const v = d > 0 ? Math.sqrt(v0 * v0 + 2 * BRAKE_PLAN * d) : v0;
  if (v >= out.vmax) return;
  out.vmax = v;
  out.decel = d > 0 ? BRAKE_PLAN : 0;
}

/** Abschnitte, deren Tempolimit der Spieler gerade vorausschauend einhalten muss (eigener Weg, beim Abfahren der Zweig). */
function capOver(sections, s, out) {
  for (let i = 0; i < sections.length; i++) {
    const c = sections[i];
    if (c.s1 <= s || c.s0 <= s || c.s0 > s + 1200) continue;
    const lim = PROFILES[c.profile].limit;
    if (lim > 0) capTo(out, lim / 3.6, c.s0 - CAP_EARLY - s);
  }
}

/**
 * Grenzen, Spuren und Tempo für die nächste Bewegung des Spielers (trip.profile an seiner jetzigen Stelle, also vor der
 * Bewegung, mit Vorausschau). out: {left, right, shoulder, lanes, extraLane, vmax, decel, posted,
 * slack, laneDrift, closing}.
 * - Verzögerungs-/Beschleunigungsstreifen zählen als Spur bei J.L0 (kein Standstreifen).
 * - Tempo: Limit hier und jedes Limit voraus mit BRAKE_PLAN erreichbar; wer auf dem Verzögerungsstreifen ist (oder an
 *   einem Autobahnende), plant schon mit der Rampe. decel: BRAKE_PLAN, solange vmax deshalb gerade fällt, sonst 0.
 *   Das gilt nur für Fahrer, die vmax selbst einhalten (Player.lawful: Autopilot und Prüfstände); der Tempomat hält
 *   allein das Tempo, das der Spieler mit Strom erreicht hat (Code-Audit 7). posted: das Limit hier in km/h (0 = keins).
 * - Halt am Navi-Ziel: stop = {s} (Arrival.stop), dann fällt vmax bis dorthin auf 0 – wieder nur für lawful. Das
 *   Strompedal des Spielers kennt weder Tempolimit noch Halt: Er darf überall zu schnell fahren und hält selbst an.
 * - slack: die Grenzen wandern mit der Strecke (Verengung, Brunneninsel) und schieben den quer ruhenden Wagen nur mit
 *   (slackR: rechts so viel mehr, neben der Parklücke am Weihnachtsmarkt).
 */
export function limitsFor(trip, out, stop = null) {
  const P = trip.profile();
  const s = trip.s;
  out.left = P.xmin;
  out.right = P.xmax;
  out.lanes = P.lanes;
  out.extraLane = P.decel || P.accel ? J.L0 : null;
  out.shoulder = P.kind === 'ab' && !P.decel && !P.accel ? 7.9 : Infinity;
  out.vmax = P.limit > 0 ? P.limit / 3.6 : Infinity;
  out.decel = 0;
  out.posted = P.limit > 0 ? P.limit : 0;
  out.slack = LIMIT_SLACK;
  // (die Spuren der Welt liegen fest; nur die Baustelle lässt sie wandern, game/baustelle.js)
  out.laneDrift = 0;
  // rückwärts höchstens bis an den Anfang des eigenen Abschnitts: Gabelung, Einfädeln, Ortsmitte und Überfahrt dahinter
  // sind entschieden und gezählt (trip.update meldet sie nur vorwärts, und nur einmal)
  out.back = P.sec.s0 + 1;
  capOver(trip.cur.sections, s, out);
  const f = P.sec.fork;
  if (f && !f.taken && f.branch && (f.forced || (P.decel && trip.x > J.laneEdge))) capOver(f.branch.sections, s, out);
  // Halt: geplant 0,3 m vor dem Haltepunkt (der Begrenzer läuft ein wenig nach) – nur für Fahrer, die vmax selbst
  // einhalten (Player.lawful); das Strompedal des Spielers kennt keinen Halt (ZIEL_FENSTER)
  if (stop) capTo(out, 0, stop.s - 0.3 - s);
  // Brunneninsel: die Gegenspur ist dort gesperrt, unsere Spur bleibt frei
  out.slackR = 0;
  if (P.kind === 'stadt') {
    out.left = squareXmin(squareOf(P.sec), s, out.left);
    // Nur der Fahrplan der Marktszene führt in die Lücke. Sie ist keine zusätzliche Fahrspur.
    // Wer selbst nach rechts lenkt, bleibt in der Spur. An der offenen Seite der
    // Bucht steht aber kein Bordstein, an dem er sich den Lack zerkratzen könnte.
    const b = buchtOf(P.sec);
    if (b && s >= b.s0 && s <= b.s1) out.slackR = Infinity;
  }
  out.closing = P.closing;
  return out;
}

/**
 * Fahrer des Autopiloten (Prüfhilfen in main.js, tools/xxl-test.mjs): lenkt und fährt, wie ein Mensch es täte, mit
 * den Maßen des Fahrer-Bots (tools/steer-bot.mjs). Er lenkt auf die Stelle zu, an der der Wagen in AUTO.look
 * Sekunden wäre (in einer Kurve treibt er nach außen), lässt kleine Abweichungen stehen und nimmt enge Kurven so
 * langsam, dass sie sich gemütlich anfahren (AUTO.lat, nie unter AUTO.slow).
 * ctl: Steuerung dieses Bilds (steer, throttle, brake werden gesetzt), p: Player, want: Ziel-x, vmax: Tempo-
 * Obergrenze der Strecke (m/s), kappa: größte Krümmung der nächsten AUTO.ahead Meter (1/m).
 */
export const AUTO = { look: 0.45, tol: 0.3, gain: 0.6, cruise: 130 / 3.6, lat: 3.2, slow: 70 / 3.6, ahead: 140 };
export function autoDrive(ctl, p, want, vmax, kappa) {
  const dx = want - (p.x + p.vx * AUTO.look);
  ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
  const v = Math.min(vmax, AUTO.cruise, Math.max(AUTO.slow, Math.sqrt(AUTO.lat / Math.max(Math.abs(kappa), 1e-5))));
  ctl.throttle = p.speed < v - 0.5 ? 0.7 : 0;
  ctl.brake = p.speed > v + 3 ? 0.4 : 0;
  // der Autopilot legt nie den Rückwärtsgang ein
  ctl.reverse = false;
}

/**
 * Ziel-x des Autopiloten (Titel, Prüfhilfen): geplante Ausfahrt nehmen, sonst rechte Spur bzw. unsere Spur.
 * choice: 'exit' | 'stay' entscheidet jede Gabelung, die nicht erzwungen ist, statt des Navis (null = Navi).
 */
export function autoTarget(trip, choice = null) {
  const sec = trip.section;
  if (sec.kind !== 'ab') return J.L0;
  const f = sec.fork;
  if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || (choice ? choice === 'exit' : trip.planFor(f) === 'exit'))) return J.L0;
  return 5.625;
}

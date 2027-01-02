// Orte der XXL-Welt aus dem Stadtbaukasten (src/world/kit): jede Ortsdurchfahrt eines Orts der Karte (plan.js kitTown)
// bekommt Häuser, Läden, Plätze, Brunnen, Menschen und Wahrzeichen aus K.planTown + K.buildTown, jeder Abschnitt
// 'park' hinter einer Autobahn-Ausfahrt seinen Ladepark aus K.planPark (src/map/parks.js), die Zufahrten der Großstädte
// ihre Vorstadt aus K.planVorstadt (vorstadt.js). Fahrbahn, Bordstein
// und Gehweg bleiben beim Straßenbau (roadkit.js, in den Maßen von kit/layout.js STREET), ebenso die Insel des
// Zielbrunnens (plan.js squareOf): der Plan des Orts kennt sie und stellt keinen zweiten Hauptbrunnen daneben.
import { W, curvePoint, LICHTKARTE, sunUniforms } from '../../curve.js';
import { JE_BILD, quellenImOrt } from './lichtkarte.js';
import { heightAt } from '../../map/landscape.js';
import { places, nodes, deRoad, project } from '../../map/graph.js';
import { createCityKit } from '../kit/city.js';
import { winterbeet } from '../kit/winterblumen.js';
import { goalKind, FOUNTAIN_R, STREET } from '../kit/layout.js';
import { passOf } from '../kit/brunnenpass.js';
import { applyZustand } from '../kit/brunnen-zustand.js';
import { SOMMER_TEMP, tempAm, zustandFor } from '../../game/zustand.js';
import { START_MINUTEN } from '../../game/tageszeit.js';
import { XXL_BEHIND, brunnenRadius, buchtOf, startPlatz, squareOf, squareWeight, secSeedKey } from './plan.js';
import { BUCHT_RAND, MARKT } from './marktbucht.js';
import { ISLAND_H } from './roadkit.js';
import { CHARGE, chargeOf, linksBucht, steleOf } from './charge.js';
import { buildChargeRig } from './chargerig.js';
import { SCHRANKE, schrankeOf, buildSchranke } from './schranke.js';
import { LAFAMILA, laFamilaOf, laFamilaRaten } from './lafamila.js';
import { ERLEBNIS_BAU } from './erlebnisse.js';
import { camerasOf } from './blitzer.js';
import { automatOf, automatFrei } from './kaugummi.js';
import { TOWN_SIGN_IN, TOWN_SIGN_X } from './signplan.js';
import { PARKS, PARK } from '../../map/parks.js';
import { ladePreis } from '../../map/ladepreis.js';
import { riverOfSec, riverAt } from '../../map/rivers.js';
import { RIVER_KIT } from '../kit/river.js';
import { TERM, terminalArt } from '../kit/terminalplan.js';
import { andenkenAm } from '../../data-andenken.js';
import { gradAmOrt } from '../temperatur.js';
import { feldtag, natur, schneedecke } from '../jahreszeit.js';
import { gegendVon } from './gegend.js';
import { VORN } from './vorgarten.js';
import { heute, istZeit } from '../../game/festzeit.js';
import { marktOf } from '../../data-weihnachtsmarkt.js';
import { ERLEBNIS_ORTE } from '../../data-erlebnisse.js';
import { landOf } from './landessprache.js';
import { ladenWunsch } from '../kit/ladenwahl.js';
import { vorstadtWunsch } from './vorstadt.js';
import { inHuelle, ohneWurf } from '../../util.js';
import { Raten } from './raten.js';

let kit = null;
/**
 * Der Stadtbaukasten des Spiels: Materialien, Atlas und Geometrien gibt es nur einmal (auch für den Prüfstand,
 * __MA.city). Er entsteht beim ersten Gebrauch, seine Brunnenabfragen rechnen in der gebogenen Welt (curvePoint).
 */
export function cityKit() {
  if (!kit) kit = createCityKit(W, { bend: curvePoint });
  return kit;
}

// Hauptbrunnen von klein nach groß: Ausweichliste, falls einer nicht auf die Insel passt
const BY_SIZE = Object.keys(FOUNTAIN_R).sort((a, b) => FOUNTAIN_R[a] - FOUNTAIN_R[b]);
// Näher als so weit voraus muss ein Ort fertig dastehen; weiter weg wird er in Raten geplant und gebaut (raten.js), je
// Bild höchstens ein Stück: die Fernfassungen sofort (er taucht im Dunst auf), die nahen erst, wenn der Wagen auf ihn
// zufährt (wer auf der Autobahn an seiner Ausfahrt vorbeifährt, braucht sie nie)
const BUILD_NOW = 450;
const BUILD_NEAR = 900;
// Bis in diese Entfernung regt sich ein Ort (Fangruppe, Mühlenflügel, Riesenrad)
const ALIVE = 400;
// Was in items steht und kein Ort ist
const KEIN_ORT = new Set(['park', 'term', 'vorstadt']);
const PT = [0, 0];
const AUGE = { x: 0, u: 0, rx: 0, ru: 1, kamera: null, spiegel: true };
/** Ort und Blick der Kamera im Rahmen des Orts g (u = m ab Ortsbeginn), für die Menschen vor ihr (kit/leben.js). */
function augeIn(g, kamera, spiegel) {
  AUGE.kamera = kamera;
  AUGE.spiegel = spiegel;
  const e = g.matrix.elements;
  const k = kamera.matrixWorld.elements;
  // (die Matrix eines Orts hat die Determinante 1: siehe update)
  const an = (x, z) => {
    PT[0] = e[10] * x - e[8] * z;
    PT[1] = e[2] * x - e[0] * z;
  };
  an(k[12] - e[12], k[14] - e[14]);
  [AUGE.x, AUGE.u] = PT;
  an(-k[8], -k[10]);
  [AUGE.rx, AUGE.ru] = PT;
  return AUGE;
}

/**
 * Insel des Zielbrunnens einer Ortsdurchfahrt für den Ortsplaner (kit/layout.js planTown, island), in Ortskoordinaten
 * (u = Meter ab Ortsbeginn), oder null: Mitte, Höhe, Radius, Drehung des Brunnens, der Bereich, in dem sich die
 * Straße weitet, und ihre linke Bordsteinkante dort.
 */
export function islandOf(sec) {
  const sq = squareOf(sec);
  if (!sq) return null;
  return {
    u: sq.s - sec.s0, x: sq.x, y: ISLAND_H, r: sq.r, ry: sq.heading, u0: sq.s0 - sec.s0, u1: sq.s1 - sec.s0,
    kerb: (u) => STREET.curbL + (sq.aL - STREET.curbL) * squareWeight(sq, sec.s0 + u),
  };
}

/**
 * Plan des Orts einer Ortsdurchfahrt: für denselben Ort immer derselbe (der Zufall hängt am Ort), mit dem Namen der
 * Karte, wie ihn die Ortstafel zeigt (die stellt der Schilderplan, signplan.js), und seinem Hauptbrunnen (goalKind)
 * auf der Insel des Straßenbaus bzw., wo die Fahrt beginnt, auf dem Platz rechts kurz vor dem Wagen.
 * markt: Weihnachtsmarktzeit (Towns.marktzeit), dann steht auf den Plätzen von data-weihnachtsmarkt.js einer; sonst ('')
 * steht dort wie überall ein Laden. null: keins von beiden, auch keine Parklücke (für Vergleiche der Prüfstände).
 */
export function townPlan(K, sec, markt = '', kalender) {
  return K.planTown(places[sec.place], ortsWunsch(sec, markt, undefined, kalender));
}

/** Was der Ortsplaner (K.planTown, K.planOrt) von einer Ortsdurchfahrt wissen muss, siehe townPlan. */
function ortsWunsch(sec, markt, andenken, kalender) {
  const p = places[sec.place];
  const island = islandOf(sec);
  const charge = chargeOf(sec);
  const poles = camerasOf(sec).map((c) => ({ u: c.u, x: c.x }));
  // die Tafel der Ladesäule, wenn sie hinter dem Brunnenplatz im Ort steht (parks.js postAt, signplan.js)
  if (sec.postAt && sec.postAt.after) poles.push({ u: sec.postAt.u - sec.postAt.sign, x: TOWN_SIGN_X, tafel: true });
  // Ortstafel und Ortsende (signplan.js, TOWN_SIGN_IN hinter dem Anfang bzw. vor dem Ende): Die Autos im Streifen
  // parkten bis 2 m vor dem Ortsende, die Tafel stand in jedem fünften Ort im Dach eines Autos oder unter einer Krone
  // (Code-Audit 11, Runde 12, R12-W1)
  if (!sec.start) poles.push({ u: TOWN_SIGN_IN, x: TOWN_SIGN_X });
  poles.push({ u: sec.s1 - sec.s0 - TOWN_SIGN_IN, x: TOWN_SIGN_X, tafel: true });
  // der Kaugummiautomat (kaugummi.js): sein Pfosten, der Platz davor, auf dem Mini Adam steht, und der Gehweg, von dem
  // aus die Kameras der Ziehung schauen
  const kg = automatOf(sec);
  if (kg) for (const pol of automatFrei(kg)) poles.push(pol);
  // Main, Rhein und Elbe (map/rivers.js): der Plan hält ihr Band frei, der Ort baut Wasser, Ufer und Brücke
  const river = riverOfSec(sec, places);
  const wunsch = markt === null ? null : marktWunsch(sec, markt);
  const grad = kalender && gradAmOrt(kalender, p);
  if (kalender && wunsch && !wunsch.laden) wunsch.schnee = !wunsch.warm && schneedecke(grad) > 0;
  // (das ganze Jahr, auch ohne Markt: Die Alleebäume einer Großstadt stehen im Sommer, wo sie im Advent stehen)
  const familie = laFamilaOf(sec);
  const luecke = buchtOf(sec);
  const imAdvent = marktOf(p) && luecke;
  // Dieselben Rasenstücke wie im Sommer. Löwenzahn blüht ab Mitte
  // April, Gänseblümchen noch im Sommer, auf den Inseln auch länger.
  const tag = kalender && feldtag(kalender, gegendVon(p.cc, p.lat, p.lon));
  const { x, y } = project(p.lat, p.lon);
  const key = gegendVon(p.cc, p.lat, p.lon, heightAt(x, y));
  return {
    // Zäune und Blumen der Gegend, für den Rand des Brunnenplatzes (kit/platzrand.js)
    vorn: { key, ...(VORN[key] ?? VORN.mitte) },
    // Wie bei der Kleidung (garderobe.js) endet der kühle Bereich bei gerundeten 14 °C.
    aussencafe: !kalender || Math.round(grad) > 14,
    rasenbluete: tag == null || (tag >= 105 && tag < 244),
    andenken, len: sec.s1 - sec.s0, mainKind: goalKind(p), pavement: false, signs: false, signName: p.name,
    ...(island ? { island } : sec.start ? { goal: startPlatz(sec.place) - sec.s0 } : {}),
    // die Ladesäule des Orts (charge.js; in Erlensee am Start der Supercharger, an dem jede Fahrt beginnt): Stecker und
    // Kabel bringt der Ort mit (Towns.lay, chargerig.js), auf der Ortsdurchfahrt steht die Popcorn-Maschine auf der Säule
    // und vor dem Park die Stele (der Plan hält ihr Platz und Sichtlinie frei); die Bildschirme der Säulen zeigen den
    // Preis der Säule des Orts (map/ladepreis.js, derselbe, den der Ladestopp dort bucht)
    // (im Linksverkehr parkt der Wagen in der Nachbarbucht: charge.js linksBucht)
    ...(charge ? { charge: { u: charge.u, kind: charge.links ? CHARGE.kindStartLinks : CHARGE.kindStart, stop: !charge.start, stele: steleOf(sec), price: ladePreis({ post: sec.place }) } } : {}),
    // der Blitzer des Orts (blitzer.js) und die Tafel einer Säule hinter dem Brunnen (die stellt der Schilderplan): ihr
    // Platz im Streifen bleibt frei
    ...(poles.length ? { poles } : {}),
    ...(river ? { river } : {}),
    ...(wunsch ? { markt: wunsch } : {}),
    // Die Marktorte und Sosberg haben ihren eigenen Schmuck. Amman und Petra bleiben unverändert.
    weihnachten: istZeit('advent') && !marktOf(p) && !['Sosberg', 'Amman', 'Petra'].includes(p.key),
    ...(imAdvent ? { marktBucht: imAdvent.s1 - sec.s0 } : {}),
    // unter dem Pylon der Großfamilie (6,4 m breit) kein Beet vom Rand des Brunnenplatzes
    ...(familie ? { platzFrei: { x: LAFAMILA.pylon.x, u: familie.mitte - LAFAMILA.pylon.vor, hw: 3.5, hd: 0.6 } } : {}),
    // in jedem Ort: Vor der Parklücke mündet keine Gasse
    ...(luecke ? { luecke: { u0: luecke.s0 - sec.s0, u1: luecke.s1 - sec.s0 } } : {}),
  };
}
/**
 * Was am Brunnenplatz des Orts von sec an der Parklücke steht, für den Ortsplaner: zur Weihnachtsmarktzeit zeit der Markt
 * (marktOf), sonst ein Laden (ladenWunsch), dazu die Parklücke (plan.js buchtOf) in Ortskoordinaten. sicht: Vor ihr parkt
 * kein Auto, es verdeckte den Hausmeister der Großfamilie.
 */
function marktWunsch(sec, zeit) {
  const b = buchtOf(sec);
  if (!b) return null;
  const bucht = { u0: b.s0 - sec.s0, u1: b.s1 - sec.s0, rand: BUCHT_RAND, sicht: !!laFamilaOf(sec) };
  return { ...(marktOf(places[sec.place], zeit) ?? ladenWunsch(places[sec.place])), bucht };
}

/**
 * Stecker und Kabel der Heldensäule (chargerig.js, group) an ihre Säule im Ort: charge = plan.charge ({ u, x, kind }),
 * ground: Hof des Parks. Im Linksverkehr (kind CHARGE.kindStartLinks) hängen sie an der Seite der Nachbarbucht, in der
 * der Wagen dort lädt (charge.js linksBucht): an der Säule gespiegelt (im Rahmen der Säule zeigt −x zur Heldenbucht).
 */
export function rigAnSaeule(group, charge, ground) {
  group.position.set(charge.x - CHARGE.post[1], ground, -(charge.u - CHARGE.post[0]));
  group.rotation.y = -Math.PI / 2;
  group.scale.x = charge.kind === CHARGE.kindStartLinks ? -1 : 1;
  return group;
}

/**
 * Plan des Ladeparks eines Abschnitts 'park' (kit/layout.js planPark): derselbe für denselben Park, benannt wie seine
 * Schilder, der Ladepark mit der Mitte bei PARK.u (dort hält der Wagen neben der freien Heldenbucht, PARK.halt), auf
 * den Bildschirmen seiner Säulen sein Preis (map/ladepreis.js).
 */
export const parkPlan = (K, sec) => K.planPark(parkWunsch(sec));
const parkWunsch = (sec) => ({ title: PARKS[sec.park].name, len: sec.s1 - sec.s0, u: PARK.u, kind: linksBucht(sec) ? CHARGE.kindStartLinks : CHARGE.kindStart, price: ladePreis({ park: sec.park }) });

/**
 * Plan des Terminals eines Abschnitts 'term' (kit/terminalplan.js): Fährhafen, Autozug-Verladung, Eurotunnel oder
 * Frachtflughafen, je nach der Überfahrt (graph.js deRoad: „Fähre“, „Autozug“, „Eurotunnel“, „Luftfracht“), an der
 * Abfahrt mit dem Ziel auf der Tafel; für dieselbe Überfahrt immer derselbe.
 */
export const termPlan = (K, sec) => K.planTerminal(termWunsch(sec));
function termWunsch(sec) {
  const label = deRoad(sec.de).label;
  const arrival = !!sec.arrival;
  const to = arrival ? null : nodes[sec.transitTo]?.name ?? null;
  return { art: terminalArt(sec.transit, label), label, to, arrival, len: sec.s1 - sec.s0, seed: (sec.de + 1) * 2 + (arrival ? 1 : 0) };
}

/**
 * Ist der Ort (oder das Terminal, der Ladepark) it sichtbar? framed: sein Rahmen ist gestellt; cur: der Weg des Wagens.
 * Ein Terminal nur auf dem Weg des Wagens: sein Hafenbecken reicht weit zur Seite und läge sonst unter einer Straße,
 * die vorbeiführt (wie das Wasser der Flüsse); ohne Becken stünde die Fähre im Gras (tools/terminal-test.mjs).
 */
export function townVisible(it, framed, cur) {
  return framed && !it.hidden && (it.sec.kind !== 'term' || it.path === cur);
}

/**
 * Was die Nahansicht des Navis von einer Ortsdurchfahrt zeigt (src/map/roadahead.js setTownLayout): den Brunnenplatz
 * und den Zielbrunnen dort, wo Straßenbau und Baukasten sie bauen, in Metern der Fahrt (s) und seitlicher Lage x im
 * Rahmen des Abschnitts: { streets, square: { s, x, r }, fountain: { s, x } } oder null. Nebenstraßen hat der Ort
 * keine (streets bleibt leer), die Stecknadel des Navis steckt im Zielbrunnen.
 * Die Insel legt der Straßenbau fest (islandOf), der Plan des Orts stellt seinen Hauptbrunnen genau darauf
 * (tools/citykit-test.mjs prüft das für jeden Ort): sie steht, ehe der Ort geplant ist, das Navi wartet also nie auf
 * einen Plan und stößt keinen an. Der Platz ist dort die Fahrbahn, die sich links um die Insel weitet, bis an ihren
 * Bordstein. Wo die Fahrt beginnt, gibt es keine Insel: der Platz liegt rechts der Straße, wie ihn der Plan des Orts
 * zeigt (town = Towns.of(sec): null, solange der Plan noch nicht steht). Das Zeichen des Brunnens am Straßenrand
 * steht nur am Brunnen der Insel, wo BrunnenTV möglich ist (roadahead.js closeScene, plan.js squareOf).
 */
export function naviLayout(sec, town = null) {
  // (jedes Bild fragt danach: dasselbe Ergebnis, bis der Plan des Orts steht)
  const hit = NAVI_LAYOUT.get(sec);
  if (hit && hit.town === town) return hit.out;
  const out = naviLayoutOf(sec, town);
  NAVI_LAYOUT.set(sec, { town, out });
  return out;
}
const NAVI_LAYOUT = new WeakMap();
function naviLayoutOf(sec, town) {
  const isl = islandOf(sec);
  const L = town ? town.plan.layout : null;
  if (isl) {
    const s = sec.s0 + isl.u;
    return { streets: [], square: { s, x: isl.x, r: isl.x - isl.kerb(isl.u) }, fountain: { s, x: isl.x } };
  }
  const q = L && L.goal ? L.squares[L.goal.square] : null;
  if (!q) return null;
  return {
    streets: [],
    square: { s: sec.s0 - (q.z0 + q.z1) / 2, x: (q.x0 + q.x1) / 2, r: Math.min(q.x1 - q.x0, q.z1 - q.z0) / 2 },
    fountain: { s: sec.s0 - L.goal.z, x: L.goal.x },
  };
}

export class Towns {
  /**
   * @param {import('three').Object3D} root Gruppe der Welt im Raum vor der Krümmung (wie die Rahmen)
   * @param {Raten} [raten] die Raten der Welt, deren takt() sie selbst ruft (XxlWorld.update); ohne: eigene
   */
  constructor(root, raten) {
    this.kit = cityKit();
    this.root = root;
    this.raten = raten ?? new Raten();
    this.eigeneRaten = !raten;
    // Schlüssel des Abschnitts → { key, sec, path, place, plan, group, hidden, bau, stueck, brunnen }; plan und group erst,
    // wenn sein Plan steht (update); bau und stueck: was gerade in Raten entsteht (lay, weiter); brunnen: sein eigener
    // Zielbrunnen, vorab gebaut (brunnenVorab)
    this.items = new Map();
    this.ersteDurchfahrt = new Map();
    this.want = new Set();
    /**
     * Das Flussband für den Boden der Welt (ground.js setHoles), im Raum vor der Krümmung wie die Rahmen: on, Punkt
     * der Achse (x, z), Einheitsvektor quer zum Fluss (nx, nz), halbe Breite des Lochs und seine halbe Länge. Je Bild
     * neu aus dem nächsten Ort mit gebautem Fluss auf dem Weg des Wagens (update); ein Objekt für alle Bilder.
     */
    this.band = { on: false, x: 0, z: 0, nx: 0, nz: 1, half: 0, reach: 0, d: 0 };
    /**
     * Löcher der Hafenbecken (Terminals der Fähren) für den Boden der Welt, wie Bridges.holes ([{ x, z, tx, tz, half,
     * r0, r1, skew, d, it }], it = der Abschnitt im Abgleich); world.js mergeHoles verteilt sie mit den anderen.
     */
    this.holes = [];
    this.marktzeit = '';
    this.streamNr = 0; // wie viele Streams schon hinter uns liegen: Große Städte wechseln danach ihr Fundstück (data-andenken.js)
    // Außentemperatur bei uns (°C, main/fahrt.js): Danach kleiden sich die Menschen (kit/garderobe.js); die Uhrzeit in
    // Minuten (nachts sind wenige unterwegs, kit/stadtleben.js), die Kamera, die sie zeigt (ohne: am Steuer), und ob es
    // dazu einen Rückspiegel gibt
    this.aussen = SOMMER_TEMP;
    this.uhr = START_MINUTEN;
    this.kamera = null;
    this.spiegel = true;
    // Wer beim nächsten Besuch eines Erlebnisses zu Gast ist (game/erlebnis.js gaeste, main/fahrt.js): (Schlüssel) => [{ name, akt }] oder null
    this.gaeste = null;
  }

  laubAmOrt(p) {
    if (!p || !this.kalender) return null;
    const { x, y } = project(p.lat, p.lon);
    const h = heightAt(x, y), key = gegendVon(p.cc, p.lat, p.lon, h);
    const buche = natur(this.kalender, key, h, 'buche');
    const obst = natur(this.kalender, key, h, 'obst');
    return {
      buche: buche.laub, birke: natur(this.kalender, key, h, 'birke').laub, obst: obst.laub,
      bluete: obst.bluete, bunt: buche.bunt, obstBunt: obst.bunt,
    };
  }

  /** Temperatur (°C) im Ort p, nach der sich die Menschen kleiden. */
  gradAn(p) {
    if (this.kalender && p) return Math.round(gradAmOrt(this.kalender, p));
    const grad = p ? tempAm(this.aussen, p.lat, p.lon) : this.aussen;
    // (im November zeigt das Cockpit noch 17 °C, aber auf dem Weihnachtsmarkt geht niemand mehr im T-Shirt)
    return this.marktzeit === 'herbst' ? Math.min(grad, 12) : grad;
  }

  /**
   * Weihnachtsmarktzeit (data-weihnachtsmarkt.js marktzeit): main/fahrt.js stellt sie vor jeder Fahrt und im Titel. Sie
   * gilt auch für die Parklücke davor (marktbucht.js), nach der Straßenbau und Grenzen des Wagens fragen.
   */
  get marktzeit() {
    return MARKT.zeit;
  }

  set marktzeit(zeit) {
    MARKT.zeit = zeit;
  }

  /**
   * Zielbrunnen eines Brunnenplatzes (Vertrag von XxlWorld.makeFountain): der Hauptbrunnen des Orts aus dem Baukasten
   * (layout.js goalKind: die Sonderbrunnen in Augsburg und Nürnberg, sonst nach Ortsgröße), Ursprung in der Mitte am
   * Boden, Vorderseite +z. userData.info = { name (Art), title, r, h, special, cam: { pos, look } … } in seinen
   * Koordinaten (cam: Nahaufnahme aus 2–4 m in 1,2 m Höhe), userData.dispose() räumt ihn ab.
   */
  fountain({ r, place, seed = 0, zcfg = null }) {
    const K = this.kit;
    const { kind, pass, key } = this.fountainPass(r, place);
    // (ein kleinerer Brunnen bekommt auf seiner Insel einen Garten, fountains.js GARDEN)
    const winter = winterbeet(this.gradAn(places[place]), places[place].lat);
    const obj = pass ? K.fountains.forPlace(pass, key, r, winter) : K.fountains.onIsland(kind, r, kind, winter);
    obj.userData.dispose = () => K.release(obj);
    // Herrn Schönnbruns Suche (game/zustand.js): aus, leer, gefroren, kaputt oder hinter einem Bauzaun – je Durchfahrt
    applyZustand(obj, this.zustandAt(r, place, seed, zcfg), K.fountains.core, r);
    return obj;
  }

  /**
   * Der Hauptbrunnen eines Orts auf einer Insel vom Radius r: { kind, pass, key }. Jeder Ort hat seinen eigenen (pass,
   * brunnenpass.js: Stein, Figur, Wappen), solange die Art auf die Insel passt; sonst ist pass null.
   */
  fountainPass(r, place) {
    const p = places[place];
    const kind = this.fountainKind(r, place);
    const pass = p ? passOf(p) : null;
    return { kind, pass: pass && pass.kind === kind ? pass : null, key: p?.key };
  }

  /**
   * Den Zielbrunnen des Orts von it vorab bauen, in Teilen: Er steht auf dem Stück Straße mit seiner Insel (world.js
   * buildPiece), das in einem Zug entsteht, ein paar Sekunden nachdem der Ort in Sicht kam.
   */
  *brunnenVorab(it) {
    const sq = squareOf(it.sec);
    if (!sq) return;
    const F = this.kit.fountains;
    const r = brunnenRadius(sq);
    const { kind, pass, key } = this.fountainPass(r, it.sec.place);
    const def = pass && F.ortsbrunnen(pass, key);
    if (def) {
      F.hold(def);
      it.brunnen = def; // (bis der Ort geht: drop)
    }
    yield* F.vorab(kind, r, def ?? kind, winterbeet(this.gradAn(places[it.sec.place]), places[it.sec.place].lat));
  }

  /** Art des Hauptbrunnens eines Orts auf einer Insel vom Radius r (wie fountain sie baut). */
  fountainKind(r, place) {
    const K = this.kit;
    const p = places[place];
    let kind = p ? goalKind(p) : BY_SIZE[0];
    // die Insel richtet sich nach dem Brunnen (plan.js FOUNTAIN.radius); passt er trotzdem nicht, der größte, der passt
    if (FOUNTAIN_R[kind] > r + 1e-6) kind = BY_SIZE.filter((k) => !K.info(k).special && FOUNTAIN_R[k] <= r + 1e-6).pop() ?? BY_SIZE[0];
    return kind;
  }

  /**
   * Zustand des Hauptbrunnens (game/zustand.js) bei der Durchfahrt mit dem Keim seed; cfg: { salt, aussen } des Streams
   * (aussen: Außentemperatur bei uns, °C; im Ort gilt tempAm). Ohne aussen friert nichts.
   */
  zustandAt(r, place, seed, cfg) {
    const p = places[place];
    if (!p || !cfg) return 'an';
    const grad = cfg.kalender ? Math.round(gradAmOrt(cfg.kalender, p)) : tempAm(cfg.aussen, p.lat, p.lon);
    return zustandFor({ key: p.key, seed, salt: cfg.salt, winter: grad <= 0, force: cfg.force, kind: this.fountainKind(r, place) });
  }

  // --- Abgleich (XxlWorld.sync): begin, need für jeden Abschnitt mit gebrauchten Stücken, sweep -------------------
  begin() {
    this.want.clear();
  }

  /**
   * Die Ortsdurchfahrt sec (auf dem Weg path) ist im Sichtbereich: ihr Ort wird vorgemerkt (geplant und gebaut wird er
   * in update) bzw. behalten. Ebenso eine Vorstadt (vorstadt.js vorstaedteVon).
   */
  need(sec, path) {
    const key = (sec.kind === 'vorstadt' ? 'V' + sec.seite + secSeedKey(sec.sec) : secSeedKey(sec)) + '@' + Math.round(sec.s0);
    this.want.add(key);
    let t = this.items.get(key);
    if (!t) {
      t = { key, place: sec.place, plan: null, group: null, hidden: false, bau: null, stueck: null };
      this.items.set(key, t);
    }
    // derselbe Abschnitt, vielleicht in einem neu angelegten Zweig: neue Rahmen-ID übernehmen
    t.sec = sec;
    if (t.plan && sec.kind === 'vorstadt') sec.zufahrten = t.plan.zufahrten;
    t.path = path;
  }

  /**
   * Plant den Ort von it und legt ihn an (seine verschmolzenen Stücke baut update danach). now: noch in diesem Bild,
   * sonst in Raten. Ergebnis: Steht er?
   */
  lay(it, now) {
    // (die Vorstädte kamen am 24.12.2026 dazu: Sie ziehen nichts aus der Zufallsfolge des Spiels)
    it.bau ??= { gen: it.sec.kind === 'vorstadt' ? inHuelle(ohneWurf, this.vorstadt(it)) : this.anlegen(it), offen: true };
    if (now) this.raten.fertig(it.bau);
    return this.raten.baue(it.bau);
  }

  /** Eine Vorstadt anlegen, in Teilen: Häuser, Gärten, Straßenbäume und die Leute auf den Fußwegen (kein Brunnen, keine Säule). */
  *vorstadt(it) {
    const K = this.kit;
    const plan = yield* K.vorstadtRaten(vorstadtWunsch(it.sec));
    yield;
    this.stelle(it, plan, yield* K.ortsBau(plan, { lazy: true, land: places[it.sec.place], grad: this.gradAn(places[it.sec.place]), uhr: this.uhr, laub: this.laubAmOrt(places[it.sec.place]) }));
    it.sec.zufahrten = plan.zufahrten;
  }

  /** Der Ort group zu plan steht: Er fährt ab jetzt starr im Rahmen seines Abschnitts mit (siehe update). */
  stelle(it, plan, group) {
    group.matrixAutoUpdate = false;
    group.visible = false;
    this.root.add(group);
    it.plan = plan;
    it.group = group;
    this.raten.netze?.vormerken(group, it.sec.s0);
  }

  /** Je Ort nur einmal im Stream. Beim Neuaufbau derselben Strecke bleibt das Stück am Platz. */
  andenken({ sec, key }) {
    if (sec.start || !squareOf(sec) || heute() === null) return;
    const ort = places[sec.place].key;
    const erste = this.ersteDurchfahrt.get(sec.place);
    if (erste === undefined || erste === key) return andenkenAm(ort, this.streamNr)?.name;
  }

  /** lay in Teilen; it.plan und it.group kommen zuletzt, wenn alles steht. */
  *anlegen(it) {
    const K = this.kit;
    const { sec } = it;
    yield* this.brunnenVorab(it);
    const andenken = sec.kind === 'stadt' ? this.andenken(it) : undefined;
    if (andenken) it.andenkenOffen = true;
    const plan = yield* sec.kind === 'park' ? K.parkRaten(parkWunsch(sec)) : sec.kind === 'term' ? K.terminalRaten(termWunsch(sec)) : K.planOrt(places[sec.place], ortsWunsch(sec, this.marktzeit, andenken, this.kalender));
    yield;
    // (ein Ladepark und ein Terminal haben keinen Ort: Dort zählt ihr Knoten, für die Schilder, die Bäume und die Kleidung der Leute)
    const ort = landOf(sec);
    const group = yield* K.ortsBau(plan, { lazy: true, land: ort, grad: this.gradAn(ort), uhr: this.uhr, laub: this.laubAmOrt(ort) });
    this.stelle(it, plan, group);
    // an jeder Ladesäule (Startort, Orte auf dem Weg, Ladeparks): Stecker und Kabel an der Heldensäule (die Startszene
    // zieht sie aus dem Wagen, der Ladestopp steckt sie hinein und wieder zurück)
    if (plan.charge?.kind === CHARGE.kindStart || plan.charge?.kind === CHARGE.kindStartLinks) {
      it.charge = buildChargeRig();
      rigAnSaeule(it.charge.group, plan.charge, K.info(plan.charge.kind).ground);
      group.add(it.charge.group);
    }
    // die Bezahlschranke hinter der Ortstafel (schranke.js): offen, bis das Spiel sie schließt (gate)
    const gate = schrankeOf(sec);
    if (gate) {
      it.gate = buildSchranke();
      it.gate.group.position.set(SCHRANKE.x, STREET.top, -gate.u);
      group.add(it.gate.group);
    }
    // vor der Großfamilie in Gifhorn (lafamila.js): der Pylon an der Straße und der Hausmeister
    const famila = laFamilaOf(sec);
    if (famila) {
      it.famila = yield* laFamilaRaten(K, famila);
      group.add(it.famila.group);
    }
    // ein Erlebnis an der Parklücke (erlebnisse.js), etwa Ed Debbie’s in Chicago: was es dazu im Ort braucht, und die Leute
    const erlebnis = sec.kind === 'stadt' && plan.markt?.huetten.length ? ERLEBNIS_ORTE[places[sec.place].key] : null;
    if (erlebnis) {
      it.erlebnis = yield* ERLEBNIS_BAU[erlebnis](K, plan, it, this.gradAn(places[sec.place]), this.kalender, this.gaeste?.(erlebnis) ?? null);
      group.add(it.erlebnis.group);
    }
  }

  /** Am Ort von it (mit g.pending) weiterbauen: now: alles, was fehlt, sonst in Raten am nächsten Stück. */
  weiter(it, now) {
    const g = it.group;
    const stumm = it.sec.kind === 'vorstadt'; // (siehe lay)
    if (now) {
      if (it.stueck) this.raten.fertig(it.stueck);
      it.stueck = null;
      while (stumm ? ohneWurf(g.step) : g.step());
      return;
    }
    it.stueck ??= { gen: stumm ? inHuelle(ohneWurf, g.stueck()) : g.stueck(), offen: true };
    if (this.raten.baue(it.stueck)) it.stueck = null;
  }

  /** Die Bezahlschranke der Ortsdurchfahrt sec stellen: k 0 zu … 1 offen (ohne gebauten Ort: nichts). */
  gate(sec, k) {
    for (const t of this.items.values()) if (t.sec === sec && t.gate) t.gate.set(k);
  }

  /** Der Hausmeister der Großfamilie in der Ortsdurchfahrt sec (lafamila.js): 'ruhe', 'wild' oder 'nett' (ohne gebauten Ort: nichts). */
  hausmeister(sec, haltung) {
    this.famila(sec)?.hausmeister(haltung);
  }

  /** Was vor der Großfamilie steht (lafamila.js laFamilaRaten), wenn die Ortsdurchfahrt sec gebaut ist. */
  famila(sec) {
    for (const t of this.items.values()) if (t.sec === sec && t.group && t.famila) return t.famila;
    return null;
  }

  /** Was zum Erlebnis an der Parklücke gehört (erlebnisse.js), wenn die Ortsdurchfahrt sec gebaut ist und eines hat. */
  erlebnis(sec) {
    for (const t of this.items.values()) if (t.sec === sec && t.group && t.erlebnis) return t.erlebnis;
    return null;
  }

  sweep() {
    for (const [key, t] of this.items) {
      if (this.want.has(key)) continue;
      this.drop(t);
      this.items.delete(key);
    }
  }

  drop(t) {
    const fertig = !t.bau?.offen && !t.stueck?.offen && !t.group?.pending;
    for (const bau of [t.bau, t.stueck]) if (bau) this.raten.lass(bau);
    if (t.brunnen) this.kit.fountains.unref(t.brunnen);
    if (!t.group) return;
    this.root.remove(t.group);
    // geteilte Geometrien des Baukastens bleiben; frei wird, was eigens für diesen Ort verschmolzen wurde
    this.kit.release(t.group, fertig ? this.raten.netze?.abgabe : null);
    t.charge?.dispose();
    t.erlebnis?.dispose();
  }

  reset() {
    for (const t of this.items.values()) this.drop(t);
    this.raten.netze?.freigeben(Infinity);
    this.items.clear();
    this.ersteDurchfahrt.clear();
  }

  /**
   * Einmal je Bild: Orte planen, in ihre Rahmen stellen, weiterbauen, bewegen. s: Ort des Wagens, shear: Scherungen
   * der Rahmen (trip.shearsInto), t: Spielzeit in Sekunden, rain: Regen 0 … 1 (Wasser der Brunnen), cur: der Weg des
   * Wagens (trip.cur).
   *
   * Wasser hat die Welt nur auf dem Weg des Wagens: das Band eines Flusses reicht quer weit über seinen Ort hinaus und
   * läge sonst unter der Autobahn, die an ihm vorbeiführt – dort zeigt die Karte Land, und eine Brücke hat nur die
   * Ortsstraße. Der Fluss eines Orts am Abzweig voraus oder am verlassenen Abzweig bleibt deshalb weg (Wasser, Ufer,
   * Geländer) und der Boden ganz; er erscheint samt seinem Loch, sobald der Wagen die Ausfahrt nimmt – dann liegt er
   * über einen Kilometer voraus im Dunst.
   *
   * Ein Rahmen mit Scherung {a, b} zeigt seine Straße geschert (x' = x + a + b·d, die Tiefe bleibt). Häuser sollen
   * dabei rechtwinklige Kästen bleiben: der Ort wird stattdessen um den Winkel der Scherung gedreht, längs wie die
   * Straße um 1/cos gestreckt und quer um cos gestaucht. So liegt jede Linie längs der Straße (Bordstein,
   * Häuserflucht) genau auf der gescherten Straße, Ortsanfang und -ende treffen ihre Abschnittsgrenzen, und rechte
   * Winkel bleiben rechte. Bezug ist die Mitte der eigenen Spur. Im eigenen Rahmen (b = 0, alles näher als die
   * nächste Gabelung) ist das eine reine Verschiebung.
   */
  update(s, shear, t, rain, cur, flocken = 0) {
    if (this.eigeneRaten) this.raten.takt();
    this.kit.setWater(t, rain, flocken);
    const xr = STREET.lane;
    let planning = false;
    const band = this.band;
    band.on = false;
    this.holes.length = 0;
    for (const it of this.items.values()) {
      const d0 = it.sec.s0 - s;
      // hinter dem Wagen zählt ein Ort, solange sein Ende im Sichtbereich liegt
      const here = d0 + it.sec.s1 - it.sec.s0 > -XXL_BEHIND;
      // unterwegs wächst ein Ort weit voraus Stück für Stück; wer mitten hinein gesetzt wird, sieht ihn fertig
      const now = here && d0 < BUILD_NOW;
      if (!it.group) {
        // in Raten plant je Bild nur ein Ort; steht sein Plan, kommt er im nächsten Bild in seinen Rahmen
        if (!now) {
          if (planning) continue;
          planning = true;
        }
        if (!this.lay(it, now) || !now) continue;
      }
      // Auch Orte an verpassten Ausfahrten werden gebaut. Erst die Einfahrt auf dem eigenen Weg zählt.
      if (it.andenkenOffen && it.path === cur && d0 <= 0 && s < it.sec.s1) {
        this.ersteDurchfahrt.set(it.place, it.key);
        it.andenkenOffen = false;
      }
      const g = it.group;
      const sh = shear.get(it.sec.frame);
      g.visible = townVisible(it, !!sh, cur);
      it.wet = false;
      if (!sh) continue;
      const q = 1 / (1 + sh.b * sh.b);
      g.matrix.set(q, 0, -sh.b, xr + sh.a + sh.b * d0 - q * xr, 0, 1, 0, 0, sh.b * q, 0, 1, -d0 - sh.b * q * xr, 0, 0, 0, 1);
      g.matrixWorldNeedsUpdate = true;
      if (g.pending && (now || g.pendingFar || d0 < BUILD_NEAR)) this.weiter(it, now);
      if (here && d0 < ALIVE) {
        g.update(t, -d0, this.kamera && augeIn(g, this.kamera, this.spiegel));
        it.famila?.update(t, -d0);
        it.erlebnis?.update(t, -d0);
      }
      // Auch die offene Platzseite reicht im Nachbarzweig weit über den Ort hinaus,
      // an der Ostsee 370 m. Ufer und Boot immer gemeinsam ein- und ausblenden.
      if (g.platzseite) g.platzseite.visible = it.path === cur;
      if (g.river) {
        g.river.visible = it.path === cur;
        if (g.river.visible && g.visible) this.riverBand(g, it.plan.river, d0);
      }
      if (g.sea && g.visible) this.seaHole(it, g, d0);
    }
  }

  /**
   * Das Loch des Hafenbeckens eines Terminals (plan.terminal) in den Boden der Welt: vom Fuß der Kante des Kais bis über
   * den Übergang zum anderen Terminal (dessen Loch schließt dort an), zu jeder Seite so weit wie das Wasser. Aus drei
   * mitgeführten Punkten wie das Band eines Flusses (riverBand); ein Objekt je Terminal für alle Bilder.
   */
  seaHole(it, g, d0) {
    const tm = it.plan.terminal;
    const sea = TERM.sea;
    const u0 = tm.arrival ? -0.5 : tm.quay - sea.over - 0.05;
    const u1 = tm.arrival ? tm.quay + sea.over + 0.05 : tm.len + 0.5;
    const um = (u0 + u1) / 2;
    const e = g.matrix.elements;
    const at = (x, u) => {
      PT[0] = e[0] * x + e[8] * -u + e[12];
      PT[1] = e[2] * x + e[10] * -u + e[14];
    };
    at(TERM.cx, um);
    const ax = PT[0];
    const az = PT[1];
    at(TERM.cx, um + 100);
    const tx = PT[0] - ax;
    const tz = PT[1] - az;
    const tl = Math.hypot(tx, tz);
    at(TERM.cx + sea.reach, um);
    // (drop: der Wasserspiegel unter der Straße, für den Fangboden unter engen Kurven wie bei Brücken und Flüssen)
    const h = it.hole ?? (it.hole = { x: 0, z: 0, tx: 0, tz: 1, half: 0, r0: 0, r1: 0, skew: 0, d: 0, drop: -sea.y, it });
    h.x = ax;
    h.z = az;
    h.tx = tx / tl;
    h.tz = tz / tl;
    h.half = Math.abs((PT[0] - ax) * -h.tz + (PT[1] - az) * h.tx);
    h.r1 = ((u1 - u0) / 2) * (tl / 100);
    h.r0 = -h.r1;
    h.d = Math.abs(d0 + um);
    it.wet = true;
    this.holes.push(h);
  }

  /** Nach world.js mergeHoles: das Wasser eines Terminals nur, wo sein Loch im Boden ist (it.holed). */
  showHoled() {
    for (const it of this.items.values()) if (it.group && it.group.sea) it.group.sea.visible = !!it.wet && !!it.holed;
  }

  /**
   * Trägt den Fluss rv des Orts g (dessen Matrix steht, d0 Meter voraus beginnt er) als Band für den Boden ein, wenn
   * kein näherer schon dasteht. Die Matrix dreht und streckt den Ort in fremden Rahmen ein wenig: das Band entsteht
   * deshalb aus drei mitgeführten Punkten (Achse, 100 m flussab, Wasserkante), nicht aus dem Winkel des Plans.
   */
  riverBand(g, rv, d0) {
    const band = this.band;
    const d = Math.abs(d0 + rv.u);
    if (band.on && band.d <= d) return;
    const e = g.matrix.elements;
    const at = (X, D) => {
      riverAt(rv, X, D, PT);
      const x = PT[0];
      const z = -PT[1];
      PT[0] = e[0] * x + e[8] * z + e[12];
      PT[1] = e[2] * x + e[10] * z + e[14];
    };
    at(0, 0);
    const ax = PT[0];
    const az = PT[1];
    at(100, 0);
    const tx = PT[0] - ax;
    const tz = PT[1] - az;
    const tl = Math.hypot(tx, tz);
    at(0, rv.half + RIVER_KIT.hole);
    band.on = true;
    band.d = d;
    band.x = ax;
    band.z = az;
    band.nx = -tz / tl;
    band.nz = tx / tl;
    band.half = Math.abs((PT[0] - ax) * band.nx + (PT[1] - az) * band.nz);
    band.reach = (rv.reach * tl) / 100;
  }

  /**
   * Der Ort einer Ortsdurchfahrt für Navi-Karte und Brunnen-Szene: { place (Index in places), sec, plan (layout.js
   * planTown), group (K.buildTown: layout, fountains, fountainsInView, watchFountains) } oder null, solange keines
   * ihrer Stücke im Sichtbereich liegt oder ihr Plan noch nicht steht. plan.layout (= group.layout) ist der Lageplan
   * in Ortskoordinaten (x seitlich wie die Straße, z = −(s − sec.s0)), plan.fountains[0] der Zielbrunnen auf der
   * Insel. Im Startort dazu charge: Stecker und Kabel der Heldensäule (chargerig.js, im Ort an der Säule).
   */
  of(sec) {
    for (const t of this.items.values()) if (t.sec === sec) return t.group ? t : null;
    return null;
  }

  /**
   * Was im Bereich der Lichtkarte leuchtet (lichtkarte.js): [{ s0, quellen, a, b }]. Seine Lichtquellen bekommt ein Ort,
   * sobald seine Bausteine stehen, je Bild ein paar; ist er schon da und sind die Lampen an, alle auf einmal.
   */
  lichter(s, shear, out = []) {
    for (const it of this.items.values()) {
      const sh = it.group?.visible ? shear.get(it.sec.frame) : null;
      if (!sh) continue;
      const da = it.sec.s0 - s < LICHTKARTE.lang - LICHTKARTE.hinten;
      if (!it.quellen && (da || !it.group.pending)) it.quellen = quellenImOrt(this.kit, it.plan, (it.suche ??= { i: 0, out: [] }), da && sunUniforms.uLampe.value > JE_BILD.sacht ? Infinity : JE_BILD.bausteine);
      if (da && it.quellen?.length && it.sec.s1 - s > -LICHTKARTE.hinten) out.push({ s0: it.sec.s0, quellen: it.quellen, a: sh.a, b: sh.b });
    }
    return out;
  }

  /** Alle geplanten Orte im Sichtbereich in Fahrtrichtung geordnet (wie of; ohne Ladeparks, Terminals und Vorstädte). */
  list() {
    return [...this.items.values()].filter((t) => t.group && !KEIN_ORT.has(t.sec.kind)).sort((a, b) => a.sec.s0 - b.sec.s0);
  }
}

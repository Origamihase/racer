// Die Welt der Reise (BrunnenTV XXL): macht die Strecke aus trip.js sichtbar. Jede Autobahn und jedes Straßenstück
// abseits ist ein Rahmen (frames.js) mit Scherung aus trip.shears(). Gezeichnet werden:
// - die eine Autobahn aus trip.autobahnView() mit der Road (road.js: flache Bankette, Zonen für Lücken und Ende) und
//   der Szenerie am Rand (scenery.js), beide in ihren Rahmen gehängt, dazu ihre Knotenpunkte (junction.js),
// - alle Abschnitte abseits der Autobahn, die trip.visible() erlaubt, als Straßenstücke (roadkit.js) mit Bewuchs
//   (forest.js), in Stücken von höchstens CHUNK Metern, die einmal gebaut und behalten werden, solange sie im
//   Sichtbereich [s − XXL_BEHIND, s + AHEAD] liegen,
// - die Orte der Karte an ihren Ortsdurchfahrten aus dem Stadtbaukasten (towns.js): Häuser, Plätze, Brunnen, Menschen
//   und Wahrzeichen, solange ein Stück ihres Abschnitts im Sichtbereich liegt,
// - die Tafeln (signs.js nach signplan.js: Vorwegweiser, Entfernungstafeln, Ortstafeln …, alle Texte aus der Fahrt),
// - die Brücken über Flüsse und Seen, wo die Karte den Weg über Wasser führt (bridges.js), mit Wasser und Ufern,
// - der eine Boden (ground.js), mit Löchern über dem Wasser.
// Jeder Zufall hängt an stabilen Schlüsseln der Abschnitte (Art, Knoten, Kante, Ort …), nie an IDs: ein neu
// geplanter Zweig sieht genauso aus wie vorher.
import * as THREE from 'three';
import { Trip, J, R as rampR } from '../../game/trip.js';
import { secLinks } from '../../map/linksverkehr.js';
import { hashString, mulberry32 } from '../../util.js';
import { rufe } from '../../ui/errorbox.js';
import { FramePool } from './frames.js';
import { Ground, BODEN, LAYER, HOLES, blendGround } from './ground.js';
import { Bodenfarbe } from './bodenfarbe.js';
import { RoadMaterials, buildPiece, VIS, VERGE, KERB, AB_EDGE, RAIL_U, ISLAND_H, crossSection, curveShift, linShift, stubOf } from './roadkit.js';
import { sunUniforms } from '../../curve.js';
import { nassBei } from '../road.js';
import { Towns } from './towns.js';
import { VORSTADT, vorstaedteVon } from './vorstadt.js';
import { Lichtkarte } from './lichtkarte.js';
import { Bridges, bridgesOf, inWater } from './bridges.js';
import { RiverBands, bandsOf, inBand } from './riverbands.js';
import { Fangboden } from './fangboden.js';
import { PropSet, PROP, addProp, fieldCrops, baum, strauch, forestSide, openSide, fieldSide, dorfSeite, meadowSide } from './forest.js';
import { BESTAENDE, tagesform, vorhang, waldAmTag } from './bestand.js';
import { GEGENDEN, alleeVon, bestaende, bestandBei, gegendBei } from './gegend.js';
import { Saum } from './saum.js';
import { sectionCover, coverKindAt } from './landcover.js';
import { fieldsOf, inField } from './fieldplan.js';
import { WIESEN, herdenVon } from './weide.js';
import { dorfKey, dorfVon, dorflauf } from './dorf.js';
import { dorfplan, doerferAn, imDorf } from './dorfplan.js';
import { herdeRaten } from '../kit/weidetiere.js';
import { bautenRaten } from '../kit/dorfbauten.js';
import { gartenjahr, gartenjahrBei } from './gartenjahr.js';
import { Junctions, SPERRE, closeLine } from './junction.js';
import { Anschluesse } from './anschluss.js';
import { NAH, Raten } from './raten.js';
import { Fernnetze } from './fernnetze.js';
import { onAnschluss } from './anschlussplan.js';
import { spracheBei } from './landessprache.js';
import { Signs } from './signs.js';
import { tableAt, tableS } from './signplan.js';
import {
  XXL_BEHIND, AHEAD, brunnenRadius, secSeedKey, eachPiece, limitsFor, autoTarget, autoDrive, AUTO, Arrival, squareOf, kitTown,
} from './plan.js';

export { XXL_BEHIND, AHEAD, autoTarget, autoDrive, AUTO };
const SYNC_STEP = 25; // spätestens nach so vielen Metern wird die Liste der Stücke abgeglichen
// Bezugspunkt des Bewuchses eines Rahmens rückt erst nach, wenn der Spieler so weit von ihm weg ist (Instanzen bis
// rund 4 km davon: float32 genau auf 0,5 mm)
const PROP_REANCHOR = 2048;
// Ein Straßenstück ohne Bewuchs trägt keine Instanzen zum Rahmen bei.
const bewuchsSig = (teile) => teile.filter((p) => p.props.length).map((p) => p.key).sort().join(',');
// So viele Meter vor dem Sichtbereich beginnt die Arbeit an den Tieren und Häusern der nächsten Gegend (bei Tempo 200 elf Sekunden)
const VORAUS = 600;
// So weit hinter einer Gabelung bzw. vor einem Einfädelpunkt reicht das Gebiet des abzweigenden Wegs (rechts der
// Winkelhalbierenden): weiter, als die Szenerie der Autobahn je gebaut wird, solange sie zu sehen ist (bis J.hide
// hinter der Gabelung plus 1800 m voraus).
const TERRITORY = 2400;

/** Optionen für die flache Road (siehe Road, opts.zone). */
export const ROAD_OPTS = {
  behind: XXL_BEHIND,
  verge: VERGE,
  vergeLayer: LAYER.verge,
  zone: { railGap: RAIL_U, gore: J.gore, lane: J.decel, cap: J.cap, kappa: J.kappa, wedgeSum: AB_EDGE + VIS.rampe.aL, sperre: SPERRE },
};

export class XxlWorld {
  /**
   * @param {{scene: THREE.Scene, road: import('../road.js').Road, scenery: import('../scenery.js').Scenery}} ctx
   */
  constructor({ scene, road, scenery }) {
    this.root = new THREE.Group();
    this.root.name = 'XXL';
    scene.add(this.root);
    this.scene = scene;
    this.road = road;
    this.scenery = scenery;
    scenery.keepOut = (x, s, fahrbahn) => this.sceneryKeepOut(x, s, fahrbahn);
    scenery.wet = (x, s) => (this.viewBridges.length > 0 && inWater(this.viewBridges, x, s, 3)) || (this.viewBands.length > 0 && inBand(this.viewBands, x, s, 2));
    scenery.noCross = (s0, s1) => this.sceneryNoCross(s0, s1);
    scenery.coverKind = (s, side) => this.sceneryCover(s, side);
    scenery.bestand = (s, side) => this.sceneryBestand(s, side);
    scenery.dorf = (s, side) => this.sceneryDorf(s, side);
    // keine Zufallstexte auf Schildern (COMMON.md 9): die Schilderbrücken tragen Entfernungstafeln aus der Fahrt
    scenery.gantryTexts = (s) => this.gantryTexts(s);
    scenery.schildSprache = (s) => this.schildSprache(s);
    scenery.linksBei = (s) => secLinks(this.view?.secs.find((c) => s >= c.s0 && s < c.s1));
    this.ground = new Ground(this.root);
    // seine Farbe in der Gegend, durch die der Wagen gerade fährt (bodenfarbe.js)
    this.bodenfarbe = new Bodenfarbe(BODEN);
    // das Bankett der Autobahn läuft in den Boden aus (Anteil xxlG aus road.js zonePatch)
    blendGround(road.grassMat, 'xxlG');
    this.frames = new FramePool(this.root);
    this.frames.onRelease = (v) => {
      if (v.props) v.props.fill([], 0);
      v.propSig = null;
      v.propRef = null;
      this.saum.frei(v);
    };
    this.mats = new RoadMaterials();
    // was weit vor dem Wagen entsteht, baut in Raten (Anschlussstellen, Flussbrücken, Flüsse neben der Straße, Orte)
    this.raten = new Raten();
    this.scenery.netze = this.raten.netze = new Fernnetze();
    // Gegend und Dorf, deren Tiere und Häuser zuletzt gebaut wurden (baueVoraus)
    this.vorausGegend = null;
    this.vorausDorf = null;
    this.vorausKalt = null;
    this.junctions = new Junctions(this);
    // Anlagen der Anschlussstellen: Querstraße mit Brücke, Rampen der Gegenrichtung (anschlussplan.js)
    this.anschluesse = new Anschluesse(this);
    this.signs = new Signs(this);
    this.boards = []; // s der Tafeln am Rand der gezeichneten Autobahn (Szenerie hält dort Abstand)
    this.shear = new Map();
    this.pieces = new Map();
    this.offeneBrunnen = new Set();
    this.abgleiche = 0; // so oft hat sync die Stücke abgeglichen (saum.js)
    this.wantKeys = new Set();
    this.events = [];
    this.listeners = [];
    // Ankunft am Navi-Ziel: Halt vor dem Brunnen, Ereignis 'rest' (siehe on); mit arrival.hold = true bleibt der
    // Wagen danach stehen, bis arrival.release() (die Brunnen-Szene des Spiels)
    this.arrival = new Arrival();
    // Orte und Brunnen aus dem Stadtbaukasten
    this.towns = new Towns(this.root, this.raten);
    this.licht = new Lichtkarte();
    // Grasbüschel und Wiesenblumen am Rand, rund um den Wagen
    this.saum = new Saum(this);
    // Brücken mit Wasser und Ufern (Materialien und Wasser des Stadtbaukastens)
    this.bridges = new Bridges(this.towns.kit, this.root, this.raten);
    // Flüsse neben der Straße (riverbands.js), mit denselben Böschungen
    this.bands = new RiverBands(this.towns.kit, this.bridges.bankMat, this.bridges.plugMat, this.raten);
    // unter den Falten enger Kurven (fangboden.js): gestellt nach course.fill (main.js)
    this.fang = new Fangboden(this.root, this.ground, this.towns.kit.core);
    this.viewBands = []; // Flüsse neben der gezeichneten Autobahn (bandplan.js), für die Szenerie
    this.holeList = [];
    this.brSpans = [];
    this.viewBridges = []; // Brücken der gezeichneten Autobahn (bridgeplan.js), für Szenerie und Road
    this.roadSpans = []; // die Straßen der Welt je Rahmen [{frame, s0, s1}] (Bridges.update: Wasser endet davor)
    /**
     * Haken für das Spiel: baut den Brunnen eines Brunnenplatzes, fn({r, place, seed, heading}) → Object3D mit
     * Ursprung in der Mitte am Boden, Vorderseite +z (zum haltenden Wagen). Standard: der Hauptbrunnen des Orts aus
     * dem Stadtbaukasten (towns.js). Geometrien des Ergebnisses gibt die Welt nie frei (der Baukasten teilt sie);
     * trägt es userData.dispose, ruft sie das beim Abräumen des Stücks.
     */
    this.makeFountain = (opts) => this.towns.fountain(opts);
    // Herrn Schönnbruns Suche: Keim und Jahreszeit des Streams für die Zustände der Brunnen (zustandOf, Game.start)
    this.zustandCfg = null;
    this.view = null;
    this.zones = []; // Knotenpunkte der gezeichneten Autobahn: {s, type: +1 Ausfahrt / −1 Einfädeln}
    // Ende bzw. Anfang der gezeichneten Autobahn für den Verkehr (Traffic.end, Traffic.begin)
    this.abEnd = null;
    this.abBegin = null;
    this.debugColors = false;
    // Prüfhilfen: Entscheidung des Autopiloten an Gabelungen ('exit' | 'stay', null = Navi) und die Maske des
    // Wechseltests (blendet alles aus, was mit der gezeichneten Autobahn kommt und geht, siehe setMask)
    this.choice = null;
    this.maskAutobahn = false;
    this.maskOn = false;
    this.placeView = (v, id) => {
      const sh = this.shear.get(id);
      v.group.visible = !!sh;
      if (sh) v.set(sh.a, sh.b, this.s);
    };
    this.reset();
  }

  /** Neue Fahrt ab dem Ort des Knotens start (Standard: Erlensee). */
  reset(start, place) {
    this.raten.netze.reset();
    for (const p of this.pieces.values()) this.dropPiece(p);
    this.pieces.clear();
    this.towns.reset();
    this.scenery.kalender = this.bodenfarbe.kalender = this.towns.kalender;
    this.bridges.reset();
    this.bands.reset();
    this.trip = new Trip({ start, place });
    this.s = this.trip.s;
    this.arrival.reset();
    this.version = -1;
    this.nextSync = -Infinity;
    this.road.group.visible = false;
    this.junctions.reset();
    this.anschluesse.reset();
    this.signs.reset();
    if (this.onReset) this.onReset();
  }

  /**
   * Ohne Bild m Meter der Route folgen (Titel, Prüfhilfen): x wie der Autopilot, Ereignisse werden nur gezählt.
   * Danach steht der Spieler mit allem drum herum an der neuen Stelle. each(s, step): nach jedem Schritt der Fahrt
   * (die Prüfhilfen planen so den Kurs unterwegs mit, siehe installDebug).
   */
  advance(p, m, step = 5, each = null) {
    const T = this.trip;
    const end = p.s + m;
    const evs = [];
    while (p.s < end) {
      p.s = Math.min(end, p.s + step);
      p.x = autoTarget(T, this.choice);
      for (const e of T.update(p.s, p.x)) evs.push(e.type);
      if (each) each(p.s, step);
    }
    p.vx = 0;
    this.version = -1;
    this.update(p.s, p.x, 0);
    return evs;
  }

  /**
   * Ereignisse von trip.update an Zuhörer (z. B. das Spiel) weitergeben: fn(ev). Dazu kommt
   * {type: 'rest', place, sec, square, fountain}, sobald der Wagen am Navi-Ziel vor dem Brunnen steht (siehe square).
   */
  on(fn) {
    this.listeners.push(fn);
  }

  /**
   * Ereignis e an jeden Zuhörer – auch wenn einer davor wirft (rufe: Der Fehler steht im Kasten). Die Fahrt hat die
   * Ereignisse schon verbraucht (Audit 9, Befund LF1, 16.12.2026: Ein Fehler in einem Zuhörer nahm den übrigen die
   * restlichen Ereignisse des Bilds, und die Ankunft am Brunnen sah sie nie).
   */
  emit(e) {
    for (let k = 0; k < this.listeners.length; k++) rufe(this.listeners[k], 'Welt', e);
  }

  /**
   * Einmal pro Bild nach der Bewegung des Spielers: Strecke fortschreiben, Stücke abgleichen, Rahmen setzen.
   * Danach gilt trip.profile() für die nächste Bewegung (siehe limitsFor). speed: Tempo des Wagens (m/s), time:
   * Spielzeit in Sekunden (bewegt das Wasser der Brunnen und was sich in den Orten regt). schauer: seine Stärke (0 … 1),
   * flocken: der Anteil davon, der als Schnee fällt.
   */
  update(s, x, schauer, speed = Infinity, time = 0, flocken = 0) {
    const T = this.trip;
    if (!Number.isFinite(speed)) this.raten.netze.reset();
    this.s = s;
    const ev = T.update(s, x, Number.isFinite(speed) ? speed : 0);
    this.events = ev;
    const sofort = this.version < 0 || !Number.isFinite(speed);
    if (T.version !== this.version || s >= this.nextSync || ev.length) this.sync(sofort);
    else this.bautakt(sofort);
    T.shearsInto(this.shear);
    for (let i = 0; i < ev.length; i++) this.emit(ev[i]);
    const rest = this.arrival.update(T, ev, speed, time);
    if (rest) {
      rest.fountain = this.square(rest.sec);
      this.emit(rest);
    }
    this.frames.byId.forEach(this.placeView);
    const wet = nassBei(schauer, flocken);
    this.ground.update(s, wet);
    this.bodenfarbe.update(T, s);
    this.mats.setWet(wet);
    this.towns.update(s, this.shear, time, schauer, T.cur, flocken);
    this.licht.update(s, sunUniforms.uLampe.value > 0 ? this.anschluesse.lichter(s, this.shear, this.towns.lichter(s, this.shear)) : []);
    this.bridges.update(s, this.shear, this.roadSpans);
    this.bands.update(s, this.shear, this.roadSpans);
    this.ground.setHoles(this.towns.band, this.mergeHoles());
    this.updateRoad(s);
    this.junctions.update(s, wet);
    this.saum.update(s, x);
    if (this.maskAutobahn !== this.maskOn) this.setMask(this.maskAutobahn);
  }

  /**
   * Die Löcher der Brücken, der Flüsse neben der Straße und der Hafenbecken der Terminals zusammen, nach Nähe; die
   * fernsten bleiben zu (eines hält der Fluss eines Orts frei). Was nicht alle seine Löcher bekommt, zeigt das Navi
   * nicht (reachOf).
   */
  mergeHoles() {
    const all = this.holeList;
    all.length = 0;
    for (const h of this.bridges.holes) all.push(h);
    for (const h of this.bands.holes) all.push(h);
    for (const h of this.towns.holes) all.push(h);
    all.sort((p, q) => p.d - q.d);
    // je Brücke bzw. Fluss alle seine Löcher oder keines: ein halb gelochter Fluss zeigte Wasser ohne Arme
    const need = new Map();
    for (const h of all) need.set(h.it, (need.get(h.it) || 0) + 1);
    let free = HOLES - 1;
    for (const [it, n] of need) {
      it.holed = n <= free;
      if (it.holed) free -= n;
    }
    let j = 0;
    for (const h of all) if (h.it.holed) all[j++] = h;
    all.length = j;
    // ein Fluss ohne Loch bleibt ganz unsichtbar (seine Wiesen an den Ecken lägen sonst auf dem Boden), ebenso das
    // Wasser eines Hafenbeckens
    this.bands.showHoled();
    this.towns.showHoled();
    return all;
  }

  /**
   * Prüfhilfe für den Wechseltest (ENGINE.md 5): on = alles unsichtbar, was mit der gezeichneten Autobahn erscheint
   * oder verschwindet (Fahrbahn, Szenerie, Knotenpunkte, fremde Wege, eigene Abschnitte hinter der nächsten
   * Auffahrt), so als wäre der Wechsel an genau dieser Stelle schon geschehen bzw. noch nicht. Den Verkehr blendet
   * main.js aus. Ein Bild mit und eines ohne Maske an derselben Stelle zeigen, was von der Autobahn zu sehen ist.
   */
  setMask(on) {
    this.maskOn = on;
    const T = this.trip;
    let after = Infinity;
    for (const c of T.cur.sections) if (c.kind === 'ab' && c.merge && c.s0 > T.s) {
      after = c.s0;
      break;
    }
    const ab = !!this.view && !on;
    this.road.group.visible = ab;
    this.scenery.track.visible = ab;
    for (const it of this.junctions.items.values()) it.group.visible = !on;
    for (const it of this.signs.items.values()) it.group.visible = !on || ((!this.view || it.frame !== this.view.frame) && this.frameOwn(it.frame, after));
    for (const p of this.pieces.values()) p.group.visible = !on || (p.path === T.cur && p.sec.s0 < after);
    for (const t of this.towns.items.values()) t.hidden = on && !(t.path === T.cur && t.sec.s0 < after);
    for (const fv of this.frames.byId.values()) for (const p of [fv.props, fv.saum]) if (p) p.group.visible = !on || this.frameOwn(fv.id, after);
  }

  /** Gehört der Rahmen zum eigenen Weg vor der nächsten Auffahrt (für setMask)? */
  frameOwn(id, after) {
    for (const p of this.pieces.values()) if (p.frame === id && p.path === this.trip.cur && p.sec.s0 < after) return true;
    return false;
  }

  /** Zonen der Autobahn (Lücken, Blockmarkierung, Anfang/Ende) relativ zum Spieler. */
  updateRoad(s) {
    const v = this.view;
    if (!v) return;
    // die beiden nächsten Knotenpunkte
    let d0 = 1e6;
    let t0 = 0;
    let d1 = 1e6;
    let t1 = 0;
    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      const d = z.s - s;
      if (Math.abs(d) < Math.abs(d0)) {
        d1 = d0;
        t1 = t0;
        d0 = d;
        t0 = z.type;
      } else if (Math.abs(d) < Math.abs(d1)) {
        d1 = d;
        t1 = z.type;
      }
    }
    this.road.setZones(d0, t0, d1, t1, isFinite(v.s0) ? v.s0 - s : -1e6, isFinite(v.s1) ? v.s1 - s : 1e6);
    // die Brücken der gezeichneten Autobahn: dort kein Bankett (die Kappen liegen darüber); die vor dem Auto zuerst
    const br = this.brSpans;
    br.length = 0;
    for (const b of this.viewBridges) br.push([b.c0 - s, b.c1 - s]);
    br.sort((p, q) => (p[1] < -20 ? 1e5 - p[1] : p[0]) - (q[1] < -20 ? 1e5 - q[1] : q[0]));
    this.road.setBridges(br);
    // links an der Gegenfahrbahn: wo Rampen der Anschlussstellen anschließen (die vor dem Auto zuerst)
    const gp = this.gapSpans || (this.gapSpans = []);
    gp.length = 0;
    for (const g of this.anschluesse.gaps()) if (g[1] - s > -60) gp.push([g[0] - s, g[1] - s]);
    gp.sort((p, q) => p[0] - q[0]);
    this.road.setGaps(gp);
  }

  // --- Abgleich -----------------------------------------------------------------------------------------------
  sync(sofort) {
    const T = this.trip;
    const s = this.s;
    this.abgleiche++;
    this.version = T.version;
    this.nextSync = s + SYNC_STEP;
    const view = (this.view = T.autobahnView());
    this.scenery.rahmen = view ? view.frame : null; // (was sie ab jetzt baut, gehört zu dieser Autobahn)
    // nächste Schwelle, an der eine Autobahn erscheint (autobahnView und visible hängen an s)
    for (const c of T.cur.sections) {
      if (c.kind === 'ab' && c.merge && c.s0 - J.show > s) this.nextSync = Math.min(this.nextSync, c.s0 - J.show);
    }
    const lo = s - XXL_BEHIND;
    const hi = s + AHEAD;
    let strassenzeit = 0;
    // Welche Pflanzen eines Stücks sind gerade zu sehen? Sie dürfen im nächsten Bild nicht fehlen, wohin sie dieser Abgleich
    // auch stellt (forest.js fill)
    for (const p of this.pieces.values()) p.da = this.frames.get(p.frame)?.props?.zuSehen(this.raten.netze);
    const neue = [];
    const want = this.wantKeys;
    want.clear();
    const signGroups = view ? [[view.secs, view.secs]] : [];
    this.towns.begin();
    this.bridges.begin(s);
    this.bands.begin(s);
    const drawnSecs = new Set();
    eachPiece(
      T,
      view,
      (key, path, sec, prev, next, ch, forest) => {
        want.add(key);
        if (kitTown(sec)) this.towns.need(sec, path);
        for (const z of vorstaedteVon(sec, prev, next)) if (z.s0 < ch.b && z.s1 > ch.a) this.towns.need(z, path);
        drawnSecs.add(sec);
        const p = this.pieces.get(key);
        if (!p) {
          // Wird die Auffahrt bekannt, ändert sich erst das Ende des Zubringers.
          // Nur den neuen Anfang der Auffahrt weit voraus um ein Bild verschieben.
          if (!sofort && this.raten.ms !== Infinity && sec.kind === 'auf'
              && ch.a === sec.s0 && ch.a - s > NAH && neue.some((q) => q.sec === prev && q.b === ch.a)
              && ![...this.pieces.values()].some((q) => q.a < ch.b && q.b > ch.a)) {
            this.nextSync = -Infinity;
            return;
          }
          const anfang = performance.now();
          const q = this.buildPiece(key, path, sec, prev, next, ch, forest);
          strassenzeit += performance.now() - anfang;
          this.pieces.set(key, q);
          neue.push(q);
        } else {
          // derselbe Abschnitt, vielleicht in einem neu angelegten Zweig: neue Rahmen-ID übernehmen
          p.sec = sec;
          p.path = path;
          p.frame = sec.frame;
        }
      },
      (path, drawn) => signGroups.push([path.sections, drawn]),
    );
    const alte = [];
    const netze = this.raten.netze;
    for (const [key, p] of this.pieces) {
      if (want.has(key)) continue;
      alte.push(p);
      this.pieces.delete(key);
    }
    if (netze.wechsel.size) netze.vorAbgleich(alte, neue);
    const ersetzt = new Map();
    for (const p of alte) {
      const neu = neue.find((q) => q.a === p.a && q.b === p.b && !ersetzt.has(q));
      if (neu) ersetzt.set(neu, p);
    }
    // Ein ganz neues Stück weit voraus wartet auf sein erstes Bild (fernnetze.js). Nach einem neuen Ziel entsteht aber auch
    // eines noch einmal, weil sich nur sein Nachbar geändert hat oder die Auffahrt jetzt auf eine andere Autobahn führt. Wo
    // bis eben eins stand, kommt das neue sofort, mit seinen Pflanzen, sonst fehlten dort Straße und Bäume (#534).
    for (const p of neue) {
      const alt = alte.find((q) => q.a < p.b && q.b > p.a);
      if (alt) p.da = alt.da;
      else netze.vormerken(p.group, p.a);
      if (!p.insel) continue;
      // In Lüneburg kommt ein Zubringer dazu. Der Brunnen steht schon, wenn das Stück neu entsteht.
      const vor = alte.find((q) => q.fountain && q.a === p.a && q.insel === p.insel && q.zcfg === this.zustandCfg);
      if (vor) {
        p.fountain = vor.fountain;
        p.zcfg = vor.zcfg;
        p.group.add(p.fountain);
        vor.fountain = null;
      } else if (alt?.fountain) {
        // Auch bei einem anderen Brunnen darf ein schon besetzter Platz kein Bild leer bleiben.
        strassenzeit += this.baueBrunnen(p);
      } else this.offeneBrunnen.add(p);
    }
    for (const p of alte) this.offeneBrunnen.delete(p);
    // Erst jetzt steht fest, wie viel Zeit für die Ferne bleibt. Auch baueVoraus kann über neu sofort loslegen.
    // Auch die Kulisse wartet dann mit ihrem fernsten Abschnitt ein Bild: Bei Erlensee fiel er mit der Straße zusammen,
    // denn 2.500 m sind für beide eine Grenze (#680, Aufgabe 12, gemessen auf dem Laptop: 25,5 auf 23,7 ms).
    if (neue.length && !sofort && this.raten.ms !== Infinity) this.scenery.ruhe = Math.max(this.scenery.ruhe, 1);
    this.bautakt(sofort, strassenzeit, neue.length > 0);
    this.baueVoraus(hi + VORAUS);
    this.towns.sweep();
    // Brücken: auf allen gezeichneten Straßen (fremde Wege eingeschlossen: ihr Wasser endet vor unserer Straße)
    for (const sec of drawnSecs) {
      this.bridges.need(sec, lo, hi);
      this.bands.need(sec, lo, hi);
    }
    this.viewBridges = [];
    this.viewBands = [];
    if (view) {
      for (const c of view.secs) {
        if (c.kind !== 'ab') continue;
        this.bridges.need(c, Math.max(lo, view.s0), Math.min(hi, view.s1), view.frame);
        for (const b of bridgesOf(c)) if (b.e1 > view.s0 && b.e0 < view.s1) this.viewBridges.push(b);
        this.bands.need(c, Math.max(lo, view.s0), Math.min(hi, view.s1), view.frame);
        for (const b of bandsOf(c)) if (b.c1 > view.s0 && b.c0 < view.s1) this.viewBands.push(b);
      }
    }
    this.bridges.sweep();
    this.bands.sweep();
    // Tafeln (und ihre Stellen am Rand der gezeichneten Autobahn, an denen die Szenerie Platz lässt)
    this.signs.sync(T, signGroups, lo, hi + 400, hi);
    this.boards.length = 0;
    if (view) for (const e of this.signs.entries) if (e.frame === view.frame && e.side > 0 && e.kind !== 'bake') this.boards.push(e.s);
    // Knotenpunkte und Zonen der gezeichneten Autobahn (ändern sie sich, baut die Szenerie die Ferne neu)
    this.zones.length = 0;
    if (view) {
      for (const c of view.secs) {
        if (c.merge) this.zones.push({ s: c.merge.s, type: -1 });
        if (c.fork) this.zones.push({ s: c.fork.s, type: 1 });
      }
    }
    this.abBegin = view && isFinite(view.s0) ? view.s0 : null;
    let fs = null;
    if (view && isFinite(view.s1)) for (const c of view.secs) if (c.fork && c.fork.forced) fs = c.fork.s;
    if (fs === null) this.abEnd = null;
    else if (!this.abEnd || this.abEnd.fs !== fs) this.abEnd = { fs, s1: view.s1, openLeft: (sv) => closeLine(fs, sv) };
    // Anlagen der Anschlussstellen vor der Szenerie (sie hält Abstand von ihnen)
    this.anschluesse.sync(view, T);
    const zsig = (view ? view.frame + ':' + view.s0 + ':' + view.s1 + ':' : '') + this.zones.map((z) => z.type + '@' + Math.round(z.s)).join(',') + '|' + this.boards.map(Math.round).join(',') + '|' + this.anschluesse.list.map((a) => a.key + '@' + Math.round(a.sc)).join(',');
    if (zsig !== this.zoneSig) {
      this.zoneSig = zsig;
      this.zonesChanged = true;
    }
    this.junctions.sync(view, T);
    // Rahmenansichten: die der Autobahn und die aller Stücke
    const keep = new Set();
    if (view) keep.add(view.frame);
    for (const p of this.pieces.values()) keep.add(p.frame);
    for (const id of this.junctions.frames()) keep.add(id);
    for (const id of this.anschluesse.frames()) keep.add(id);
    for (const id of this.signs.frames()) keep.add(id);
    for (const id of this.bridges.frames()) keep.add(id);
    for (const id of this.bands.frames()) keep.add(id);
    for (const id of keep) this.frames.acquire(id);
    // Road und Szenerie hängen in der Ansicht der gezeichneten Autobahn
    if (view) {
      const fv = this.frames.get(view.frame);
      if (this.road.group.parent !== fv.group) fv.group.add(this.road.group);
      if (this.scenery.track.parent !== fv.group) fv.group.add(this.scenery.track);
      this.road.group.visible = true;
      this.scenery.track.visible = true;
    } else {
      this.root.add(this.road.group);
      this.root.add(this.scenery.track);
      this.road.group.visible = false;
      this.scenery.track.visible = false;
    }
    for (const p of this.pieces.values()) {
      const fv = this.frames.get(p.frame);
      if (p.group.parent !== fv.track) fv.track.add(p.group);
    }
    this.junctions.attach();
    this.anschluesse.attach();
    this.signs.attach();
    this.bridges.attach(this.frames);
    this.bands.attach(this.frames);
    // die Straßen je Rahmen für das Wasser der Brücken
    // (aneinanderstoßende Stücke eines Rahmens zusammengefasst; eine Lücke bleibt Lücke, dort darf das Wasser hin)
    const ps = [...this.pieces.values()].sort((p, q) => (p.frame < q.frame ? -1 : p.frame > q.frame ? 1 : p.a - q.a));
    this.roadSpans = [];
    let q = null;
    for (const p of ps) {
      if (q && q.frame === p.frame && p.a <= q.s1 + 1) q.s1 = Math.max(q.s1, p.b);
      else this.roadSpans.push((q = { frame: p.frame, s0: p.a, s1: p.b }));
    }
    if (view) this.roadSpans.push({ frame: view.frame, s0: Math.max(view.s0, lo), s1: Math.min(view.s1, hi) });
    if (this.maskOn) this.setMask(true);
    if (this.afterSync) this.afterSync();
    // Bewuchs je Rahmen neu sammeln, wenn sich seine Stücke geändert haben
    const lists = new Map();
    for (const p of this.pieces.values()) {
      if (!lists.has(p.frame)) lists.set(p.frame, []);
      lists.get(p.frame).push(p);
    }
    const behalten = new Set();
    for (const id of keep) {
      const fv = this.frames.get(id);
      const liste = lists.get(id) || [];
      const sig = bewuchsSig(liste);
      if (fv.propSig === sig) continue;
      fv.propSig = sig;
      if (!fv.props) fv.props = new PropSet(fv.track);
      const wechsel = liste.some((p) => ersetzt.has(p));
      const abloesung = wechsel && this.abgeloest(fv, liste, alte, keep, behalten);
      if (abloesung && this.uebernimmBewuchs(fv, liste, abloesung)) continue;
      // Der Bezugspunkt bleibt stehen, solange er nah ist: kommt ein Stück hinzu oder fällt eines weg (am Horizont,
      // beim Wechsel der Autobahn), bekommen alle übrigen Bäume bitgleich dieselben Matrizen wie vorher. Ein neuer
      // Bezugspunkt verschiebt sie um Rundungsreste der float32-Matrizen (einzelne Pixel an Kanten flackern).
      if (fv.propRef === null || Math.abs(s - fv.propRef) > PROP_REANCHOR) fv.propRef = Math.round(s);
      fv.props.fill(liste.map((p) => p.props), fv.propRef, this.raten.netze, liste.map((p) => p.da), wechsel);
      if (abloesung && liste.every((st) => neue.includes(st))
        && netze.uebergabe(fv, liste, abloesung, ersetzt, s, (st) => this.dropPiece(st))) {
        for (const st of abloesung.teile) behalten.add(st);
        for (const st of liste) ersetzt.delete(st);
      }
    }
    for (const [neu, alt] of ersetzt) netze.uebernimmBelag(alt, neu);
    for (const p of alte) if (!behalten.has(p)) this.dropPiece(p);
    this.frames.releaseExcept(keep);
  }

  // Nur ein vollständig abgelöster Rahmen kann seine Darstellung abgeben.
  abgeloest(fv, liste, alte, keep, behalten) {
    if (fv.propRef !== null) return null;
    const p = alte.find((q) => q.a === liste[0].a && !keep.has(q.frame) && !behalten.has(q));
    if (!p) return null;
    const vor = this.frames.get(p.frame);
    if (!vor?.props || vor.propRef === null || Math.abs(this.s - vor.propRef) > PROP_REANCHOR) return null;
    const teile = alte.filter((q) => q.frame === p.frame);
    if (vor.propSig !== bewuchsSig(teile)) return null;
    return { vor, teile };
  }

  // In Hanau bekommt derselbe Wald einen neuen Rahmen. Schon das dritte Stück kann abweichen.
  uebernimmBewuchs(fv, liste, { vor, teile }) {
    if (teile.length !== liste.length) return false;
    for (const [j, q] of teile.entries()) {
      const neu = liste[j];
      if (q.a !== neu.a || q.b !== neu.b || q.props.length !== neu.props.length || !q.props.every((v, i) => v === neu.props[i])) return false;
    }
    // Auch den Bezugspunkt behalten, damit dieselben Matrizen weiterhin genau passen.
    // Der bisherige Rahmen geht mit dem leeren Satz in den Vorrat zurück.
    [fv.props, vor.props] = [vor.props, fv.props];
    fv.props.group.visible = vor.props.group.visible;
    fv.track.add(fv.props.group);
    vor.track.add(vor.props.group);
    fv.propRef = vor.propRef;
    vor.propRef = null;
    return true;
  }

  /**
   * Die Weidetiere, Häuser und Kirchen der Gegend, in die der Weg bei s kommt, in Raten bauen (kit/weidetiere.js herdeRaten,
   * kit/dorfbauten.js bautenRaten), bevor das erste Stück mit ihnen entsteht: Am Stück stockte es an der ersten Weide und
   * am ersten Dorf. Was schon am Start zu sehen ist, entsteht dort.
   */
  baueVoraus(s) {
    const c = this.trip.cur.sections.find((q) => s >= q.s0 && s < q.s1);
    if (!c) return;
    const base = c.orig || c;
    const ort = gegendBei(base, s - base.s0);
    const dorf = dorfKey(ort);
    const jahr = gartenjahr(this.towns.kalender, ort);
    if (ort.key === this.vorausGegend && dorf === this.vorausDorf && jahr.kalt === this.vorausKalt) return;
    this.vorausGegend = ort.key;
    this.vorausDorf = dorf;
    this.vorausKalt = jahr.kalt;
    for (const name of herdenVon(ort.key)) this.raten.neu(herdeRaten(name), false);
    for (const name of dorfVon(dorf).arten) this.raten.neu(bautenRaten(jahr.form(name)), false);
  }

  // --- Stücke ---------------------------------------------------------------------------------------------------
  buildPiece(key, path, sec, prev, next, ch, forest) {
    const doerfer = doerferAn(sec, stubOf(sec, prev, next), [...forest, ...vorstaedteVon(sec, prev, next)], prev);
    const group = buildPiece(this.mats, sec, prev, next, ch.a, ch.b, ch.curve, doerfer, this.towns.kalender);
    group.name = 'XXL-Stück ' + sec.kind;
    const props = [];
    const seed = hashString(secSeedKey(sec)) ^ Math.imul(Math.round(ch.a - sec.s0) + 1, 2654435761);
    const rand = this.randVon(path, sec, prev, next, ch, doerfer);
    this.planProps(props, mulberry32(seed), rand, sec, prev, next, ch, forest);
    // der Brunnen steht im Stück, das die Mitte der Insel enthält
    const sq = squareOf(sec);
    const insel = sq && sq.s >= ch.a && sq.s < ch.b ? sq : null;
    return { key, sec, path, frame: sec.frame, group, props, rand, saum: new Map(), a: ch.a, b: ch.b, insel, fountain: null };
  }

  // Ein Brunnen kann allein eine ganze Rate brauchen. Weit voraus bekommt er das erste Bild ohne
  // Straßenbau. Die Nahgrenze gilt auch zwischen zwei Abgleichen, Start und Sprung bleiben vollständig.
  // Bei grober Uhr kann der Bau ganz zwischen zwei Uhrschlägen liegen (#549).
  // Auch eine gemessene Dauer von 0 ms belegt dann das Bild.
  bautakt(sofort, zeit = 0, gebaut = zeit > 0) {
    for (const p of this.offeneBrunnen) {
      if (!sofort && p.a - this.s > NAH && this.raten.ms !== Infinity && (gebaut || !this.raten.ms)) continue;
      zeit += this.baueBrunnen(p);
      gebaut = true;
      this.offeneBrunnen.delete(p);
      // Bei einem neuen Stück kommt er mit dessen Gruppe, bei einem späteren Bau einzeln.
      if (p.group.parent) this.raten.netze.vormerken(p.fountain, p.a);
    }
    // Wo gerade Straße entstand, beginnt in der Ferne kein Teil mehr: Vor Celle kam nach 3,6 ms Straße noch ein ganzer
    // Brunnen von 6 ms dazu. Was eilt, ist davon nicht betroffen (NAH), und wer nicht in Raten baut (ms unendlich), auch nicht.
    this.raten.takt(gebaut && this.raten.ms !== Infinity ? Math.max(zeit, this.raten.ms) : zeit);
  }

  baueBrunnen(p) {
    const anfang = performance.now();
    const { insel: sq, sec } = p;
    p.zcfg = this.zustandCfg;
    const f = this.makeFountain({ r: brunnenRadius(sq), place: sec.place, seed: hashString(secSeedKey(sec)), heading: sq.heading, zcfg: p.zcfg });
    f.position.set(sq.x, ISLAND_H, -(sq.s - p.a));
    f.rotation.y = sq.heading;
    p.group.add(f);
    p.fountain = f;
    return performance.now() - anfang;
  }

  dropPiece(p) {
    this.offeneBrunnen.delete(p);
    if (p.fountain) {
      // geteilte Geometrien des Brunnens bleiben; was eigens für ihn entstand, räumt er selbst ab
      p.group.remove(p.fountain);
      if (p.fountain.userData.dispose) p.fountain.userData.dispose();
    }
    if (p.group.parent) p.group.parent.remove(p.group);
    p.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }

  /** Rand eines Stücks (Rahmenkoordinaten des Abschnitts): Kanten, Grenzen und wo etwas wachsen darf (planProps, saum.js). */
  randVon(path, sec, prev, next, ch, doerfer) {
    const X = {};
    const link = sec.link;
    const uOf = (s) => (link.type === 'exit' ? s - link.s : link.s - s);
    const off = (s) => (ch.curve ? curveShift(uOf(s)) : 0);
    // Autobahnen in der Nähe (verlassene hinter der Ausfahrt, kommende vor der Auffahrt): ihre rechte Kante im
    // eigenen Rahmen; Bewuchs bleibt rechts der Winkelhalbierenden zwischen ihr und unserem linken Rand
    const exitLink = path.fork && path.fork.link && path.fork.branch === path ? path.fork.link : null;
    let mergeLink = null;
    for (const c of path.sections) if (c.kind === 'auf' && c.link && c.s0 >= sec.s0 - 1) {
      mergeLink = c.link;
      break;
    }
    const abEdge = (s) => {
      let e = -Infinity;
      if (exitLink && s >= exitLink.s) e = Math.max(e, AB_EDGE + VERGE - linShift(s - exitLink.s));
      if (mergeLink && s <= mergeLink.s) e = Math.max(e, AB_EDGE + VERGE - linShift(mergeLink.s - s));
      return e;
    };
    const ctx = {
      edge: (s, side) => {
        crossSection(sec, prev, next, s, X);
        const o = off(s);
        const band = X.kerb ? KERB.pave + KERB.garden : X.rails ? Math.max(VERGE, 1.6) : X.verge;
        return side < 0 ? X.aL + o - band : X.aR + o + band;
      },
      asphalt: (s, side) => {
        crossSection(sec, prev, next, s, X);
        return off(s) + (side < 0 ? X.aL : X.aR);
      },
      limit: (s, side) => {
        if (side > 0) return Infinity;
        const e = abEdge(s);
        if (e === -Infinity) return -Infinity;
        crossSection(sec, prev, next, s, X);
        const left = X.aL + off(s);
        return (e + left) / 2 + 1.5;
      },
      // so tief stehen an der Seite side Häuser einer Vorstadt (vorstadt.js), gemessen von edge: Wald, Hecken und Baumgruppen
      // beginnen erst dahinter (forest.js spot)
      vorstadt: (s, side) => {
        for (const z of vororte) if (s >= z.s0 && s <= z.s1) return z.tiefeBei(s, side);
        return 0;
      },
      // im Stummel und seinen Ecken wächst nichts (sein Ende verschwindet unten zwischen eigens gesetzten Bäumen), im
      // Wasser und an den Ufern unter einer Brücke auch nicht
      blocked: (x, s, r) => {
        for (const z of vororte) if (z.belegt(x, s, r)) return true;
        if (wet.length && inWater(wet, x, s, r + 3)) return true;
        // auf den Äckern wächst nichts (nur an ihren Rainen, siehe unten)
        if (fields.length) {
          const eR = ctx.edge(s, 1); // rechnet X für s
          const side = x < (X.aL + X.aR) / 2 + off(s) ? -1 : 1;
          const e = side > 0 ? eR : ctx.edge(s, -1);
          if (inField(fields, side, side * (x - e), s, r)) return true;
        }
        if (banks.length && inBand(banks, x, s, r + 2)) return true;
        if (!st || x > Math.max(st.near, st.far)) return false;
        if (s > st.s - st.w / 2 - 3 - r && s < st.s + st.w / 2 + 3 + r && x > st.x1 - 9) return true;
        return s > st.a - 2 - r && s < st.b + 2 + r && x > Math.min(st.near, st.far) - st.R - 3 - r;
      },
      // Gehwege, Wege, Vorgärten und Häuser (dorfplan.js): Dort steht kein hohes Gras (saum.js)
      gepflegt: (x, s, side) => doerfer.length > 0 && imDorf(doerfer, side, side * (x - ctx.edge(s, side)), s - (sec.orig || sec).s0),
      doerfer,
    };
    const vororte = vorstaedteVon(sec, prev, next);
    const st = stubOf(sec, prev, next);
    const fields = fieldsOf(sec);
    const wet = bridgesOf(sec);
    const banks = bandsOf(sec);
    return Object.assign(ctx, { st, fields, kalender: this.towns.kalender });
  }

  /** Bewuchs eines Stücks planen (Rahmenkoordinaten des Abschnitts); ctx: sein Rand (randVon). */
  planProps(out, rnd, ctx, sec, prev, next, ch, forest) {
    const { st, fields } = ctx;
    const inForest = (a, b) => forest.filter((r) => r.s1 > a && r.s0 < b).map((r) => [Math.max(a, r.s0), Math.min(b, r.s1)]);
    const segs = [];
    let at = ch.a;
    for (const [a, b] of inForest(ch.a, ch.b)) {
      if (a > at) segs.push([at, a, false]);
      segs.push([a, b, true]);
      at = b;
    }
    if (at < ch.b) segs.push([at, ch.b, false]);
    const town = sec.profile === 'stadt';
    // Orte der Karte bebaut der Stadtbaukasten (towns.js): dort bleibt der Rand der Straße frei
    const kit = kitTown(sec);
    // Gegend an der Stelle s (gegend.js): welche Bäume auf der Flur stehen; im Wald sagt es der Bestand
    const base = sec.orig || sec;
    const gegend = (s, key) => {
      const ort = gegendBei(base, s - base.s0);
      return waldAmTag(this.towns?.kalender, key ?? ort.key, ort.h);
    };
    // Stummel: Bäume an seinen Rändern, an seinem Ende ein dichter Busch- und Baumtupfen, hinter dem er verschwindet
    if (st && st.s >= ch.a && st.s < ch.b) {
      const { x1, s: sc, w } = st;
      const g = gegend(sc);
      for (const [dx, ds, k] of [[2.6, -1.9, 1.75], [1.4, 1.7, 1.9], [4.2, 0.2, 1.5], [0.2, -0.3, 1.8], [3.0, 3.4, 1.3]]) {
        addProp(out, PROP.bush, x1 + dx, sc + ds, k, k * 1.05, k, rnd() * 6.3, 0xffffff);
      }
      if (st.two && st.at === 'start') {
        // Der Abbieger muss auch bei kahlen Laubbäumen hinter den Kronen
        // verschwinden. Ohne Zufallszüge bleiben die nächsten Baumreihen gleich.
        for (const [dx, ds, k, winkel] of FICHTEN) {
          addProp(out, PROP.conifer, x1 + dx, sc + ds, k, k, k, winkel, 0xffffff, -0.44);
        }
        for (const [dx, ds, k, winkel, hoch] of UNTERHOLZ) {
          addProp(out, PROP.bush, x1 + dx, sc + ds, k, k * hoch, k, winkel, 0xffffff, -0.04);
        }
      }
      for (const [dx, ds] of [[-1.5, -3.6], [-2.5, 3.3], [-5, 0], [-3.5, -7.5], [-4, 7.5], [-8, -3], [-8.5, 4]]) {
        baum(out, rnd, g, x1 + dx, sc + ds, 1.3, 1.7, DICHT);
      }
      for (let x = Math.min(st.near, st.far) - st.R - 4; x > x1 + 5; x -= 4.5 + rnd() * 2) {
        for (const sg of [-1, 1]) {
          baum(out, rnd, g, x + rnd() - 0.5, sc + sg * (w / 2 + 3.4 + rnd() * 1.2), 1.1, 1.45);
        }
      }
    }
    // Brunnenplatz: Bäume und Bänke am linken Gehweg, mit Blick auf den Brunnen
    const sq = kit ? null : squareOf(sec);
    if (sq) {
      for (const [ds, kind] of [[-9, 'tree'], [-3.2, 'bench'], [3.2, 'bench'], [9, 'tree']]) {
        const s1 = sq.s + ds;
        if (s1 < ch.a || s1 >= ch.b) continue;
        const X = {};
        crossSection(sec, prev, next, s1, X);
        const x = X.aL - KERB.w - 1.6;
        if (kind === 'tree') {
          const los = rnd();
          addProp(out, PROP[tagesform('laub', gegend(s1), los)], x, s1, 1.15, 1.2, 1.15, los * 6.3, 0xffffff);
        } else addProp(out, PROP.bench, x - 0.3, s1, 1, 1, 1, -Math.PI / 2, 0xffffff);
      }
    }
    // Landschaft der Karte neben der Straße (landcover.js): Wald, Dorf, Acker, Wiese je Seite, wie das Navi sie zeigt
    const cover = !town && sec.kind !== 'ramp' && sec.kind !== 'auf' ? sectionCover(base) : null;
    const allee = alleeVon(base);
    const waelder = bestaende(base);
    const lang = base.len ?? base.s1 - base.s0;
    // der Wald zwischen a und b, je Bestand ein Stück; dicht: der Vorhang vor der Autobahn
    const wald = (a, b, side, dicht) => {
      const R = side < 0 ? waelder.left : waelder.right;
      R.forEach(([r0, r1, name, key], i) => {
        // (der erste und der letzte gelten auch über die Enden des Abschnitts hinaus: Ein Vorhang hat keine Lücke)
        const ra = i ? Math.max(a, base.s0 + r0) : a;
        const rb = i < R.length - 1 ? Math.min(b, base.s0 + r1) : b;
        if (rb <= ra) return;
        // (hinter den Häusern einer Vorstadt sieht man nur die vorderen Reihen; links verdeckt der Vorhang auch dort die Autobahn)
        const tief = ctx.vorstadt((ra + rb) / 2, side) > VORSTADT.schmal && !(dicht && side < 0) ? 10 : 22;
        forestSide(out, rnd, ctx, ra, rb, side, tief, dicht ? vorhang(name) : BESTAENDE[name], gegend((ra + rb) / 2, key));
      });
    };
    fieldCrops(out, ctx, fields, ch.a, ch.b, gegend);
    for (const [a, b, wood] of kit ? [] : segs) {
      for (const side of [-1, 1]) {
        if (wood) wald(a, b, side, true);
        else if (town) dorfSeite(out, rnd, ctx, dorfplan(base, side, 0, lang), base.s0, side, a, b, gegend((a + b) / 2), gartenjahrBei(ctx.kalender, base, lang / 2));
        else if (sec.kind === 'ramp' || sec.kind === 'auf') openSide(out, rnd, ctx, a, b, side, null, gegend((a + b) / 2));
        else if (cover) {
          for (const [r0, r1, kind] of side < 0 ? cover.left : cover.right) {
            const ra = Math.max(a, base.s0 + r0);
            const rb = Math.min(b, base.s0 + r1);
            if (rb - ra < 1) continue;
            const g = gegend((ra + rb) / 2);
            if (kind === 'wald') wald(ra, rb, side, false);
            else if (kind === 'dorf') {
              const { plan } = ctx.doerfer.find((q) => q.side === side && q.r0 === r0) ?? {};
              // (in der Mitte des Dorfs gefragt: Es ist in allen Stücken der Straße dieselbe Jahreszeit)
              if (plan) dorfSeite(out, rnd, ctx, plan, base.s0, side, ra, rb, g, gartenjahrBei(ctx.kalender, base, (r0 + r1) / 2));
            }
            else {
              openSide(out, rnd, ctx, ra, rb, side, allee, g);
              if (kind === 'feld') fieldSide(out, rnd, ctx, ra, rb, side, g);
              else meadowSide(out, rnd, ctx, ra, rb, side, g);
            }
          }
        } else {
          const g = gegend((a + b) / 2);
          openSide(out, rnd, ctx, a, b, side, allee, g);
          fieldSide(out, rnd, ctx, a, b, side, g);
        }
      }
      // Hecken und Bäume an den Rainen zwischen den Äckern, eine Baumreihe dahinter
      if (!wood && fields.length) fieldHedges(out, rnd, ctx, fields, a, b, gegend((a + b) / 2));
      // Lichtungen mit kleinen Freuden im Wald: ein Reh, ein Hochsitz, eine Bank
      if (wood && b - a > 120) {
        const s1 = a + 40 + rnd() * (b - a - 80);
        const side = rnd() < 0.5 ? -1 : 1;
        const pick = rnd();
        const x = ctx.edge(s1, side) + side * 0.9;
        // (in einer Vorstadt nicht; das Reh tritt aus der Hecke am Waldrand: Kopf, Hals und Vorderbeine stehen davor)
        if (ctx.vorstadt(s1, side) > 0) continue;
        if (pick < 0.4) addProp(out, PROP.deer, x - side * 1.1, s1, 1, 1, 1, side < 0 ? 0 : Math.PI, 0xffffff);
        else if (pick < 0.7) addProp(out, PROP.hide, x + side * 2.2, s1, 1, 1, 1, side < 0 ? 0 : Math.PI, 0xffffff);
        else addProp(out, PROP.bench, x + side * 0.2, s1, 1, 1, 1, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0xffffff);
      }
    }
  }

  // --- Gebiete der Autobahn-Szenerie ---------------------------------------------------------------------------
  /**
   * true, wo die Szenerie der gezeichneten Autobahn nichts hinstellen darf (Rahmenkoordinaten der Autobahn). fahrbahn:
   * für ein Stück auf ihrer Fahrbahn (Baken und Markierung einer Baustelle) – es braucht nur die Fahrbahn selbst.
   */
  sceneryKeepOut(x, s, fahrbahn = false) {
    const v = this.view;
    if (!v || s > v.s1 - 2 || s < v.s0 + 2) return true;
    // Die Fahrbahn läuft über die Brücken und unter den Brücken der Anschlussstellen hindurch, wie Road sie baut
    // (bridges.js); Wasser, Aue, Anlagen und Keile liegen daneben. (Audit 8, Befund TW2, 16.12.2026: Baken und Markierung
    // einer Baustelle galten über der Aue einer Brücke und unter einer Querstraße als „im Wasser“ oder „auf der Anlage“
    // und fehlten dort – je Stück 100 m Gasse ohne Baken und gelbe Linien.)
    if (fahrbahn) return false;
    // Wasser und Ufer an den Brücken
    if (this.viewBridges.length && inWater(this.viewBridges, x, s, 12)) return true;
    if (this.viewBands.length && inBand(this.viewBands, x, s, 6)) return true;
    // Querstraßen, Dämme und Rampen der Anschlussstellen
    if (this.anschluesse.list.length && onAnschluss(this.anschluesse.list, x, s, 9)) return true;
    // Tafeln am Rand: davor, dahinter und dahinter im Grünen nichts (Bäume, Büsche, Häuser)
    if (x > AB_EDGE && x < AB_EDGE + 12) for (let i = 0; i < this.boards.length; i++) if (Math.abs(s - this.boards[i]) < 9) return true;
    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      const u = z.type > 0 ? s - z.s : z.s - s;
      // rechts der Winkelhalbierenden zur Rampe (mit Platz für Kronen und Häuser) liegt das Gebiet der Rampe
      if (u >= 0 && u < TERRITORY && x > (AB_EDGE + VIS.rampe.aL + rampR(u)) / 2 - 8) return true;
    }
    return false;
  }
  /** Landschaft der Karte neben der gezeichneten Autobahn bei s (landcover.js): Art, null (keine Daten) oder undefined (dort noch keine Strecke). */
  sceneryCover(s, side) {
    const v = this.view;
    if (!v) return undefined;
    for (const c of v.secs) {
      if (s < c.s0 || s >= c.s1) continue;
      const base = c.orig || c;
      return coverKindAt(base, s - base.s0, side);
    }
    return undefined;
  }
  /** Waldbestand und Gegend neben der gezeichneten Autobahn: { wald, gegend, key, ort } (bestand.js, gegend.js), null: ohne Ansicht oder Standort. */
  sceneryBestand(s, side) {
    const v = this.view;
    if (!v) return null;
    for (const c of v.secs) {
      if (s < c.s0 || s >= c.s1) continue;
      const base = c.orig || c;
      const [, , wald, gegend] = bestandBei(base, s - base.s0, side);
      const ort = gegendBei(base, s - base.s0);
      return { wald: BESTAENDE[wald], gegend: waldAmTag(this.towns?.kalender, gegend, ort.h), key: gegend, ort };
    }
    // Vor der ersten Auffahrt und hinter der letzten Ausfahrt läuft die Autobahn
    // im Bild weiter. Der Mischwald dort behält seine Arten und die Lose, bekommt
    // aber Höhe und Jahreszeit vom Ende der Strecke, das man gerade sieht.
    if (!v.secs.length || !this.towns?.kalender) return null;
    const davor = s < v.secs[0].s0;
    const ende = davor ? v.secs[0] : v.secs[v.secs.length - 1];
    const base = ende.orig || ende;
    const ort = gegendBei(base, (davor ? ende.s0 : ende.s1) - base.s0);
    const gegend = waldAmTag(this.towns.kalender, ort.key, ort.h, GEGENDEN.mitte);
    return { wald: BESTAENDE.mischwald, gegend, key: 'mitte', ort };
  }

  /** Das Dorf neben der gezeichneten Autobahn bei s (dorf.js): { key, form, wand, kirchen: Stellen der Fahrt } oder null. */
  sceneryDorf(s, side) {
    const c = this.view && this.view.secs.find((q) => s >= q.s0 && s < q.s1);
    if (!c) return null;
    const base = c.orig || c;
    const cover = sectionCover(base);
    const lauf = cover && (side < 0 ? cover.left : cover.right).find(([r0, r1]) => s - base.s0 >= r0 && s - base.s0 < r1);
    if (!lauf) return null;
    const { key, form, wand, kirchen } = dorflauf(base, side, lauf[0], lauf[1]);
    return { key, form, wand, kirchen: kirchen.map((q) => base.s0 + q) };
  }

  /** true, wenn im Stück [s0, s1] keine Brücken, Schilderbrücken oder Wände stehen dürfen. */
  sceneryNoCross(s0, s1) {
    const v = this.view;
    if (!v || s1 > v.s1 - 60 || s0 < v.s0 + 60) return true;
    for (const b of this.viewBridges) if (s1 > b.c0 - 80 && s0 < b.c1 + 80) return true;
    for (const a of this.anschluesse.list) if (s1 > a.s0 - 80 && s0 < a.s1 + 80) return true;
    for (let i = 0; i < this.boards.length; i++) if (this.boards[i] > s0 && this.boards[i] < s1) return true;
    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      const a = z.type > 0 ? z.s - 400 : z.s - 700;
      const b = z.type > 0 ? z.s + 700 : z.s + 400;
      if (s1 > a && s0 < b) return true;
    }
    return false;
  }

  /** Sprache der Schilder an der Autobahn der Ansicht bei s. */
  schildSprache(s) {
    const sec = this.view?.secs.find((c) => s >= c.s0 && s < c.s1);
    return sec ? spracheBei(sec, s) : 'de';
  }

  /**
   * Texte einer Schilderbrücke der Szenerie bei sSign: eine Entfernungstafel aus der Fahrt (drei bis vier Orte, zwei
   * je Tafel) oder null (dann steht dort keine: zu wenige Orte, oder die Entfernungstafel am Rand ist nah).
   */
  gantryTexts(sSign) {
    const v = this.view;
    if (!v) return null;
    const sec = v.secs.find((c) => sSign >= c.s0 && sSign < c.s1);
    if (!sec || Math.abs(sSign - tableS(sec)) < 300) return null;
    const rows = tableAt(v.secs, sSign, 4);
    if (rows.length < 3) return null;
    const line = (r) => ({ left: r.name, right: r.km + ' km' });
    return { a: rows.slice(0, 2).map(line), b: rows.slice(2).map(line) };
  }

  /** Schilder-Log (COMMON.md 9): Tafeln im Sichtbereich wie signplan, dazu die Schilderbrücken der Szenerie. */
  signsLog() {
    const out = this.signs.list();
    const pool = this.scenery.pools.get('gantry');
    if (pool && this.view) {
      for (const g of pool) {
        const t = g.userData.texts;
        if (!g.userData.active || !t) continue;
        const texts = [...t.a, ...t.b].map((r) => r.left + ' ' + r.right);
        out.push({ kind: 'tafel', s: g.userData.sSign, x: 0, side: 0, frame: this.view.frame, texts, built: true });
      }
    }
    out.sort((a, b) => a.s - b.s);
    return out;
  }

  // --- Auskunft ------------------------------------------------------------------------------------------------
  /** Grenzen, Spuren und Tempo für die nächste Bewegung des Spielers (siehe plan.js limitsFor, Halt am Ziel). */
  limitsFor(out) {
    return limitsFor(this.trip, out, this.arrival.stop(this.trip));
  }

  /**
   * Brunnenplatz einer Ortsdurchfahrt (Standard: Navi-Ziel bzw. die gerade erreichte Ankunft) für das Spiel:
   * {place, sec, s, x, r, heading, stop: {s, x}, object (der Brunnen, falls gebaut), world: {x, y, z, yaw}} oder null.
   * world: Lage des Brunnens im Bild (Kameraraum der Welt vor der Krümmung, wie alle Rahmen); yaw: Drehung um y, mit
   * der seine Vorderseite (+z) zum haltenden Wagen zeigt. Gilt für dieses Bild (die Welt bewegt sich mit s).
   */
  /**
   * Herrn Schönnbruns Suche (game/zustand.js): der Zustand des Hauptbrunnens einer Ortsdurchfahrt – wie gebaut, sonst wie
   * er gebaut würde. zustandCfg ({ salt, aussen }) setzt das Spiel je Stream (Game.start); ohne ist jeder Brunnen an.
   */
  zustandOf(sec) {
    for (const p of this.pieces.values()) if (p.sec === sec && p.fountain && p.fountain.userData.zustand) return p.fountain.userData.zustand;
    const sq = squareOf(sec);
    if (!sq || !(sec.place >= 0)) return 'an';
    return this.towns.zustandAt(brunnenRadius(sq), sec.place, hashString(secSeedKey(sec)), this.zustandCfg);
  }

  square(sec = null) {
    const T = this.trip;
    if (!sec) sec = this.arrival.pending ? this.arrival.pending.sec : this.arrival.held ? this.arrival.held.sec : null;
    if (!sec && T.target >= 0) for (const c of T.cur.sections) if (c.kind === 'stadt' && c.place === T.target && !c.spotDone && c.s1 > T.s) { sec = c; break; }
    const sq = sec ? squareOf(sec) : null;
    if (!sq) return null;
    let object = null;
    for (const p of this.pieces.values()) if (p.sec === sec && p.fountain) object = p.fountain;
    const sh = this.shear.get(sec.frame);
    const d = sq.s - this.s;
    const h = sq.heading;
    const world = sh ? { x: sq.x + sh.a + sh.b * d, y: ISLAND_H, z: -d, yaw: Math.atan2(Math.sin(h) - sh.b * Math.cos(h), Math.cos(h)) } : null;
    return { place: sec.place, sec, s: sq.s, x: sq.x, r: sq.r, heading: sq.heading, stop: { s: sq.stop, x: J.L0 }, object, world };
  }

  /**
   * Der Ort einer Ortsdurchfahrt aus dem Stadtbaukasten (Standard: der Ort, in dem der Wagen fährt, sonst der nächste
   * voraus auf seinem Weg; Orte hinter einer Ausfahrt zählen erst, wenn er abgebogen ist) für Navi-Karte und
   * Brunnen-Szene, siehe Towns.of: { place, sec, plan, group } oder null. plan.layout ist der Lageplan in
   * Ortskoordinaten (x wie die Straße, z = −(s − sec.s0)), plan.fountains die Brunnen ([0]: der Zielbrunnen),
   * group.fountainsInView / watchFountains melden Brunnen im Blick (Weltkoordinaten nach der Krümmung).
   */
  town(sec = null) {
    if (sec) return this.towns.of(sec);
    return this.towns.list().find((t) => t.path === this.trip.cur && t.sec.s1 > this.s) ?? null;
  }

  info() {
    const T = this.trip;
    const v = this.view;
    return {
      s: Math.round(T.s), x: +T.x.toFixed(2), sec: T.section.kind, place: T.section.place, version: T.version,
      view: v ? { role: v.role, frame: v.frame, s0: v.s0, s1: v.s1 } : null,
      pieces: this.pieces.size, frames: this.frames.byId.size, towns: this.towns.items.size,
    };
  }
}

// Bäume, die das Ende eines Stummels verdecken: Ihre Krone beginnt tief, in jeder Gegend dieselben
const DICHT = { laub: 1, fichte: 1 };
// Am Straßenende verdecken die Büsche den Blick zwischen den Stämmen.
// Die Fichten stehen versetzt, ihre unteren Äste reichen bis ins Gebüsch.
// Abstand vom Ende (quer und längs), Maßstab und Drehung.
const FICHTEN = [
  [1, -0.28, 1.52, 4.31],
  [2.5, -0.4, 1.31, 0.1],
  [-2.2, 3.83, 1.45, 0.65],
  [1.5, 2.52, 1.32, -0.4],
  [-5.25, 4.1, 1.37, 0.6],
  [-0.65, 2.75, 1.2, 0.2],
];
const UNTERHOLZ = [
  [1.4, 1.7, 2.38, 0.38, 1.18],
  [0.2, -0.3, 1.99, 5.1, 1.07],
  [4.5, 4.7, 2.36, 0.1, 1.24],
  [-0.8, 4.35, 2.5, 0.3, 1.07],
  [-3.8, 4.4, 2.24, -0.6, 1.07],
];

/**
 * Hecken an den Rainen der Äcker und Weiden (fieldplan.js) im Stück [a, b]: quer an jedem zweiten Ende eines Felds, dazu
 * hinter tiefen Feldern eine lockere Baumreihe, beides aus den Pflanzen der Gegend g; ctx.blocked hält sie von den Flächen
 * fern. Weiden haben ihre Zäune: Hecken stehen dort nur, wo sie zur Gegend gehören (Knicks, England), im offenen Land
 * (weide.js WIESEN: kahl) nichts davon.
 */
function fieldHedges(out, rnd, ctx, fields, a, b, g) {
  for (const f of fields) {
    const W = f.wiese && WIESEN[f.wiese];
    const [hecke, reihe] = W ? (W.kahl ? [0, 0] : [0.24 * g.hecken, 0.24]) : [0.55, 0.4];
    const sh = f.s1 + 1.4;
    if (sh >= a && sh < b && rnd() < hecke) {
      for (let d = f.d0 + 1; d < f.d1 - 1; d += 2.2 + rnd() * 0.8) {
        const x = ctx.edge(sh, f.side) + f.side * d;
        const k = 0.75 + rnd() * 0.45;
        if (rnd() < 0.12) baum(out, rnd, g, x, sh + (rnd() - 0.5) * 0.6, k * 1.3, k * 1.35);
        else strauch(out, rnd, g, x, sh + (rnd() - 0.5) * 0.6, k * 1.1, 0.8 + rnd() * 0.25);
      }
    }
    // Baumreihe hinter dem Feld
    if (rnd() < reihe) {
      for (let s = Math.max(a, f.s0); s < Math.min(b, f.s1); s += 7 + rnd() * 6) {
        const x = ctx.edge(s, f.side) + f.side * (f.d1 + 3 + rnd() * 2);
        baum(out, rnd, g, x, s, 1.1, 1.5);
      }
    }
  }
}

// Debug-Schnittstelle für Tests und Prüfbilder (?debug, aus main.js gelöst): window.__MA. Sie liest und stellt, was
// main.js hält (Zustand, Ansicht, Kurs, Qualität „Auto“ …), über den Kontext m (scenes/context.js).
import * as THREE from 'three';
import { W, curveTable, curveAt } from '../curve.js';
import { PROBE_MARKS } from '../game/course.js';
import { installDebug } from '../world/xxl/debug.js';
import { createNatureKit } from '../world/kit/nature.js';
import { cityKit } from '../world/xxl/towns.js';
import { applyZustand } from '../world/kit/brunnen-zustand.js';
import { SCENE } from '../world/xxl/charge.js';
import { windowAt } from '../world/xxl/brunnentv.js';
import { rowStats, setRowCull, setRowFirst } from '../world/rowcull.js';
import { setBlickfeld, blickfeldAn, blickZahl } from '../world/blickfeld.js';
import { loadPictures } from '../save.js';
import * as sicht from '../ui/sicht.js';
import { skyline } from '../map/skyline.js';
import { stopRun } from '../scenes/stop.js';
import { tvRun, tvKamera } from '../scenes/tv.js';
import { kgRun } from '../scenes/kaugummi.js';
import { mkRun } from '../scenes/marktkauf.js';
import { adamMood } from './mimik.js';
import { firstTips } from './tipps.js';
import { albumLast, redraw, takeAlbumShot } from './bild.js';
import { xxlNav, xxlHorizon, HORIZON } from './fahrt.js';
import { m } from '../scenes/context.js';
import { Vehicle } from '../models/vehicles.js';
import { places } from '../map/graph.js';
import { regenDecel } from '../game/player.js';
import { makeRegenbogen } from '../world/xxl/regenbogen.js';
import { nebelMuster } from '../scenes/spezial-fx.js';
import { automatOf } from '../world/xxl/kaugummi.js';

export function installPruefstand() {
  const { game, traffic, scenery, cockpit, windshield, tesla, ui, menus, input, renderer, camera, save, facecam, scene, sky, road, xxl, gegen, pickups, auto } = m;
  window.__MA = {
    game, traffic, scenery, cockpit, windshield, tesla, ui, menus, input, renderer, camera, save, facecam, adamMood,
    // die freie Sicht und die Plätze der Einblendungen (tools/sicht-check.js misst das HUD dagegen)
    sicht,
    // die Orte der großen Karte (Klick-Probe: einen Ort finden, der auf der Karte zu sehen ist, und ihn antippen)
    orte: places,
    // der Kaugummiautomat einer Ortsdurchfahrt (Spieler-Probe: davor anhalten)
    automatOf,
    // Rekuperation ohne Pedal in m/s² (Pedal-Probe: Wer ohne Pedal so wenig verzögert, dem gibt die Welt Strom)
    regenDecel,
    // für Prüfstände: Szene, three.js und die Weltmaterial-Fabrik (siehe curve.js)
    scene, THREE, W, sky, road,
    // der Regenbogen einer Folge, mit eigenem Material wie dort (tools/browser-smoke.mjs, Schritt Shader vorgewärmt)
    regenbogen: makeRegenbogen,
    // ein Bausch des Stickstoffnebels einer Spezialfolge (ebendort)
    nebel: nebelMuster,
    // die Kameras des Cockpits und des Seitenfensters der Facecam (tools/browser-smoke.mjs, Schritt Linksverkehr)
    cockpitCam: m.cockpitCam, sideCam: m.sideCam,
    // der eine Stadtbaukasten des Spiels (die XXL-Welt baut ihre Orte daraus), auch für Prüfstände
    get city() {
      return cityKit();
    },
    get state() {
      return m.state;
    },
    get paused() {
      return m.paused;
    },
    // Reihen der Bäume und Häuser (world/rowcull.js): gezeichnete und vorhandene Instanzen seit dem letzten Abruf,
    // davon je Form (forms: nah, mittel, fern), Zeichenaufrufe der Stücke (calls), gerechnete Hüllen (bounds);
    // rowCull = false zeichnet in jedem Durchgang alle, in derselben Reihenfolge (für Vergleichsbilder und Messungen)
    get rows() {
      const r = { ...rowStats, forms: [...rowStats.forms] };
      rowStats.drawn = rowStats.total = rowStats.bounds = rowStats.calls = rowStats.fein = 0;
      rowStats.forms.fill(0);
      return r;
    },
    set rowCull(on) {
      setRowCull(on);
    },
    // blickfeld = false zeichnet in jedem Durchgang auch, was seine Kamera nicht sehen kann (world/blickfeld.js); blickZahl: gefragte
    // und weggelassene Netze, gerechnete Hüllen seit dem letzten Abruf
    set blickfeld(on) {
      setBlickfeld(on);
    },
    get blickfeld() {
      return blickfeldAn();
    },
    get blickZahl() {
      const r = { ...blickZahl };
      blickZahl.gefragt = blickZahl.weg = blickZahl.kugeln = 0;
      return r;
    },
    // rowFirst = false: kein Durchgang lässt hinten Reihen weg (jeder zeichnet ab der ersten Instanz)
    set rowFirst(on) {
      setRowFirst(on);
    },
    // Qualität „Auto“ (adaptResolution): Sparstufe (Rückspiegel-Takt, Seitenfenster) und Schärfe; inside: Der Stand
    // der Bilder mit Cockpit ist an der Reihe, trial und wait gehören zu ihm
    get autoQuality() {
      const q = auto.now;
      return { inside: q === auto.inside, level: auto.level, mirrorEvery: m.mirrorEvery(), side: m.sideOn(), pixelRatio: m.pixelRatio, trial: !!q.trial, wait: Math.max(0, q.wait) };
    },
    // der Ladestopp im Park (stopBegin … stopTick): on, c (game.charging), q (Lage des Wagens), skipT
    get stop() {
      return stopRun;
    },
    // die Tipps der ersten Minuten (first-tips.js): Prüfbilder ohne Tipps rufen vor dem Losfahren __MA.tips.stop()
    get tips() {
      return firstTips;
    },
    /** BrunnenTV-Folge: Szene (tvRun) und Zustand für Prüfbilder: Zeit, Kamera, Fenster, Megafon. */
    get tv() {
      const t = game.tvVisT();
      const fc = game.finaleCam();
      return { on: tvRun.on, t: +t.toFixed(2), raw: +game.brunnenT().toFixed(2), fin: fc ? fc.name : null, zustand: game.tv ? game.tv.zustand : null, shot: tvRun.on ? (fc ? fc.name : tvKamera(t)) : null, plan: tvRun.on && tvRun.shots ? tvRun.shots.plan : null, window: tvRun.lauf ? 0 : +windowAt(t).toFixed(2), seite: tvRun.seite, fensterSeite: tesla.fensterSeite, megafon: tesla.adam.megaphoneShown, seat: !tesla.adam.megaphoneShown, game: game.tv ? { n: game.tv.n, goal: game.tv.goal, said: game.tv.said } : null, released: !xxl.arrival.held, walteView: !!tvRun.walteView };
    },
    /** BrunnenTV-Folge, wie die Szene sie hält (scenes/tv.js tvRun): Brunnenplatz (tv.fountain), Kameras, Regenbogen. */
    get tvLauf() {
      return tvRun;
    },
    /** Die Runde am Kaugummiautomaten, wie die Szene sie hält (scenes/kaugummi.js kgRun): on, run, Automat, Figur. */
    get kaugummi() {
      return kgRun;
    },
    /** Der Einkauf an der Parklücke, wie die Szene ihn hält (scenes/marktkauf.js mkRun): on, run, Figur, Mitbringsel. */
    get markt() {
      return mkRun;
    },
    // Standbild fürs Album aufnehmen wie am Ende einer Folge (r wie tvRun: f, isl, fi, tv.n; tools/browser-smoke.mjs:
    // nicht aus einem verlorenen Grafik-Kontext)
    albumShot: (r) => takeAlbumShot(r),
    /** Die Geräusche (src/audio.js): Prüfbilder schreiben mit, was eine Szene abspielt. */
    get ton() {
      return m.audio;
    },
    /** BrunnenTV-Album: Folgen im Spielstand, gespeicherte Bilder, zuletzt aufgenommenes Standbild. */
    get album() {
      const a = save.album || { n: 0, list: [] };
      return { n: a.n, list: a.list.length, last: a.list.length ? a.list[a.list.length - 1] : null, pics: loadPictures().size, shot: albumLast };
    },
    set view(v) {
      m.view = v;
    },
    // ein Fahrzeug für Prüfbilder (Nahaufnahmen), nicht im Verkehr: kind wie randomKind, opts { color, plate }
    fahrzeug: (kind, opts) => new Vehicle(kind, opts),
    start: () => m.startRun(),
    // die Startszene überspringen
    skipIntro: () => {
      if (m.state === 'charge') m.stateT = SCENE.end;
    },
    // bild = false: auch das letzte Bild nicht zeichnen (Prüfstände ohne Bilder, etwa tools/pedal-probe.mjs: Das
    // Zeichnen rechnet in Chromium ohne Grafikkarte die CPU und kostet dort zwei Drittel der Zeit)
    step: (seconds, dt = 1 / 30, bild = true) => {
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) m.step(dt, { render: bild && i === n - 1 });
    },
    // denselben Stand noch einmal zeichnen, ohne dass die Welt weiterläuft (Vergleichsbilder, bild.js redraw);
    // redraw(true): im Cockpit mit Facecam und Seitenfenster, auch wo sie im Fenster keinen Platz hätte (Welt-Probe)
    redraw: (mitFacecam) => redraw(m.shownInside, mitFacecam === true),
    setState: (s, t = 0) => {
      m.state = s;
      m.stateT = t;
    },
    rain: (v) => {
      game.weather.active = v > 0;
      game.weather.target = v;
      game.weather.level = v;
      game.weather.next = v;
      game.weather.dur = 999;
      game.weather.flocken = v > 0 ? game.flockenHier() : 0;
      windshield.setRain(v, game.weather.flocken);
    },
    pause: () => m.pause(),
    resume: () => m.resume(),
    // Kurven (src/game/course.js): Zustand ansehen, Kurs wählen ('endless' | 'probe'), an eine Stelle springen
    course: {
      get inst() {
        return m.course;
      },
      table: curveTable,
      at: curveAt,
      marks: PROBE_MARKS,
      get state() {
        return m.course.state;
      },
      mode(md, s) {
        m.course.mode = md;
        m.course.resetVirtual(md);
        if (s !== undefined) teleport(s);
      },
      teleport: (s) => teleport(s),
      drive(c, trip, tick) {
        m.course = c;
        m.courseTrip = trip;
        m.courseTick = tick;
      },
      bends(dMax = 3000) {
        const out = [];
        const s = game.player.s;
        m.course.eachBend((s0, s1, k, t, kind) => {
          if (s1 > s && s0 < s + dMax) out.push({ d0: Math.round(s0 - s), d1: Math.round(s1 - s), R: Math.round(1 / Math.abs(k)), dir: k > 0 ? 'links' : 'rechts', kind });
        });
        return out;
      },
    },
  };
  installDebug(window.__MA, xxl, () => game.player, {
    afterWarp: () => { traffic.reset(); gegen.reset(); pickups.reset(); scenery.reset(); xxlNav.update(0); xxlHorizon(true); },
    // ein Sprung plant den Kurs unterwegs wie eine Fahrt mit 30 m/s (ohne die Tabelle des Shaders zu schreiben)
    eachStep: (s, step) => m.course.fill(xxl.trip, s, null, step / 30),
  });
  // die Welt selbst (Schilder, Automaten, Orte) für Prüfbilder
  window.__MA.welt = xxl;
  // ein Brunnen in einem Zustand (aus, leer, gefroren …) für Prüfbilder: Sieht man, wovon die Folge spricht?
  window.__MA.applyZustand = applyZustand;
  window.__MA.kit = { ...window.__MA.kit, nature: createNatureKit(W) };
  window.__MA.gegen = gegen;
  window.__MA.pose = () => xxlNav && { ...xxlNav.pose };
  // Horizont von (lat, lon) mit Blick nach bearing (Grad, im Uhrzeigersinn ab Norden); null: wieder der Fahrt folgen
  window.__MA.horizonAt = (lat, lon, bearing) => {
    if (lat == null) {
      window.__MA.skyPsi = null;
      return xxlHorizon(true);
    }
    const y = -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (180 / Math.PI);
    window.__MA.skyPsi = (-bearing * Math.PI) / 180;
    sky.setSkyline(skyline(lon, y, HORIZON.n), true);
  };
}

/** Prüfstand: den Spieler an die Stelle s setzen (Verkehr, Sammelsachen und Landschaft neu). */
function teleport(sNew) {
  const { game, pickups } = m;
  const p = game.player;
  p.s = sNew;
  m.traffic.populate(sNew, p.speed);
  pickups.reset();
  game.navi.reset?.(sNew);
  m.scenery.update(sNew, 0);
}

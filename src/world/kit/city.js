// Stadt-Baukasten als Ganzes: Häuser, Straßenmöbel, Brunnen, Menschen, Wahrzeichen und die Teile der Autobahn-Tanke
// teilen sich Materialien und Atlas. Dazu der Ortsplan (layout.js) und sein Aufbau: buildTown() setzt einen geplanten
// Ort in wenige verschmolzene Stücke, goalFountain() einen Zielbrunnen mit kleinem Platz an eine beliebige Stelle,
// buildRest() eine ganze Rastanlage.
import * as THREE from 'three';
import { cityCore, compose, composeRaten, geoRaten, huelle, naechsterOrt, release, Bau, stumm, vorrechnen } from './citycore.js';
import { beetzeit, winterbeet } from './winterblumen.js';
import { createTownKit } from './town.js';
import { createStreetKit, ortsbaum } from './street.js';
import { createFountainKit } from './fountains.js';
import { createPeopleKit, FANS, WALTE, filmt } from './people.js';
import { createLandmarkKit, ortsWahrzeichen, landmarkFor } from './landmarks.js';
import { createRestKit, restGround, POPCORN_STAND } from './rest.js';
import { buildRiver } from './river.js';
import { platzseite } from './platzseite.js';
import { createTerminalKit, buildTerminalGround } from './terminal.js';
import { createModellstadtKit } from './modellstadt-bauten.js';
import { modellstadtLeben } from './modellstadt-leben.js';
import { planTerminal } from './terminalplan.js';
import { darsteller, einzelnerRaten, lebenRaten, lebt } from './leben.js';
import { neueHaltung } from './haltung.js';
import { lebenPlanen, tageszeit } from './stadtleben.js';
import { vorstadtLeben } from './vorstadt-leben.js';
import { standwagen } from './standwagen.js';
import { schildwahl } from './schilder.js';
import { inSprache, spracheVon } from '../../aufschriften/sprachen.js';
import { planVorstadt } from './vorstadt-plan.js';
import { amStueck, inHuelle, ohneWurf } from '../../util.js';
import { saufRaten, saufSchilder } from './sauf.js';
import { planOrt, planGoal, planRest, planPark, sizeOf, regionOf, goalKind, islandRadius, fanSpot, STREET, REST } from './layout.js';

// (nachMassen: Ein Plan fragt nach einem Baustein, den es noch nicht gibt)
const FEHLT = new Error('Baustein fehlt noch');

// Ein Ort wird in Stücke von 100 m Straße verschmolzen: wenige Draw Calls, und was hinter der Kamera liegt, fällt weg
const CHUNK = 100;
// Ab dieser Entfernung zeigt ein Stück die sparsamen Fernfassungen
const FAR_AT = 260;
// Bausteine, deren Schild bleibt, wie es ist: An der Zuckerwatte-Bude hängt das Schild eines Cafés, sie ist aber keines
const EIGENES_SCHILD = new Set(['snackBooth']);
// Grundfläche der Fangruppe am Zielbrunnen (people.js FANS) um ihren Aufstellpunkt, so gedreht, wie sie steht: [x von, x bis,
// z von, z bis]
const FAN_BOX = [-0.285, 2.442, -3.824, 3.631];
// Die Welt wird im Shader gebogen: Hüllkugeln großzügiger, damit nichts am Bildrand zu früh verschwindet
const BEND_PAD = 14;

/**
 * Belegte Zellen eines Hauses (formOf): has(x, y, z) in seinen Koordinaten. Eine eigene Funktion, damit has nichts als das
 * Raster festhält: In formOf entstanden, hielt es alle Formen des Bausteins mit fest, auch wenn sie längst weggeräumt waren.
 */
const raster = (bits, von, zahl, zelle) => ({
  has(x, y, z) {
    const ix = Math.floor((x - von[0]) / zelle[0]);
    const iy = Math.floor((y - von[1]) / zelle[1]);
    const iz = Math.floor((z - von[2]) / zelle[2]);
    if (ix < 0 || ix >= zahl[0] || iy < 0 || iy >= zahl[1] || iz < 0 || iz >= zahl[2]) return false;
    const i = (iy * zahl[2] + iz) * zahl[0] + ix;
    return (bits[i >> 3] & (1 << (i & 7))) !== 0;
  },
});

/** Alle Baukästen für eine Material-Fabrik F (W aus curve.js); bend(v) biegt einen Punkt wie der Shader (curvePoint). */
export function createCityKit(F, { bend = null } = {}) {
  const core = cityCore(F);
  const town = createTownKit(F);
  const street = createStreetKit(F);
  const fountains = createFountainKit(F);
  const people = createPeopleKit(F);
  const fanExt = () => FAN_BOX;
  const landmarks = createLandmarkKit(F);
  const rest = createRestKit(F);
  const terminal = createTerminalKit(F);
  const modellstadt = createModellstadtKit(F);
  const owner = new Map();
  for (const k of [town, street, fountains, people, landmarks, rest, terminal, modellstadt]) for (const n of k.list()) owner.set(n, k);
  const kitOf = (name) => {
    const k = owner.get(name);
    if (!k) throw new Error('Baustein fehlt: ' + name);
    return k;
  };
  const info = (name) => kitOf(name).info(name);
  /**
   * Form eines Bausteins für den Ortsplan (layout.js kronenFrei), aus seiner nahen Fassung, die info schon gebaut hat:
   * bei Bäumen die äußersten Punkte der Krone (je 0,5-m-Band und 24 Richtungen der weiteste, auf der tiefsten und
   * der höchsten Höhe des Bands, ab 2,3 m), bei Häusern die belegten Zellen (0,25 × 0,5 × 0,25 m) von 1,5 m bis 12 m
   * Höhe, von vorn (+z) bis 14 m tief: Fassade, Vordächer, Markisen, Erker, Balkone; has(x, y, z) in seinen
   * Koordinaten. Einmal je Baustein.
   */
  const FORMEN = new Map();
  const formOf = (name) => {
    let f = FORMEN.get(name);
    if (f) return f;
    const g = kitOf(name).geo?.(name);
    const parts = g ? [g.tint, g.fixed, g.gloss, g.water, g.light, g.roof].filter(Boolean) : [];
    const ecke = (geo, k, v) => {
      const i = geo.index ? geo.index.getX(k) : k;
      v[0] = geo.attributes.position.getX(i);
      v[1] = geo.attributes.position.getY(i);
      v[2] = geo.attributes.position.getZ(i);
      return v;
    };
    if (info(name).kind === 'tree') {
      const best = new Map();
      const v = [0, 0, 0];
      for (const geo of parts) {
        const n = geo.index ? geo.index.count : geo.attributes.position.count;
        for (let k = 0; k < n; k++) {
          ecke(geo, k, v);
          if (v[1] < 2.3) continue;
          const key = Math.floor(v[1] / 0.5) * 32 + (Math.floor(((Math.atan2(v[2], v[0]) + Math.PI) / (2 * Math.PI)) * 24) % 24);
          const r = Math.hypot(v[0], v[2]);
          const e = best.get(key);
          if (!e) best.set(key, [v[0], v[2], r, v[1], v[1]]);
          else {
            if (e[2] < r) [e[0], e[1], e[2]] = [v[0], v[2], r];
            e[3] = Math.min(e[3], v[1]);
            e[4] = Math.max(e[4], v[1]);
          }
        }
      }
      // der weiteste Punkt auf der tiefsten und der höchsten Höhe seines Bands (ein Vordach kann knapp unter dem
      // weitesten Punkt liegen, die Unterseite des Polsters aber darin)
      f = { krone: [...best.values()].flatMap(([x, z, , y0, y1]) => [[x, y0, z], [x, y1, z]]) };
    } else {
      // Raster: x über die ganze Breite, y 1,5 … 12 m, z von vorn bis höchstens 14 m tief (Bäume stehen auch neben
      // einem Haus, an Dachüberstand und Balkon der Seite), ein Bit je Zelle
      const S = 0.25;
      const H = 0.5;
      const Y0 = 1.5;
      const ny = Math.ceil((12 - Y0) / H);
      const a = [0, 0, 0];
      const b = [0, 0, 0];
      const c = [0, 0, 0];
      let xa = Infinity;
      let xb = -Infinity;
      let zb = -Infinity;
      const tris = (fn) => {
        for (const geo of parts) {
          const n = geo.index ? geo.index.count : geo.attributes.position.count;
          for (let k = 0; k + 2 < n; k += 3) fn(ecke(geo, k, a), ecke(geo, k + 1, b), ecke(geo, k + 2, c));
        }
      };
      tris((p, q, r) => {
        xa = Math.min(xa, p[0], q[0], r[0]);
        xb = Math.max(xb, p[0], q[0], r[0]);
        zb = Math.max(zb, p[2], q[2], r[2]);
      });
      let za = Infinity;
      tris((p, q, r) => {
        za = Math.min(za, p[2], q[2], r[2]);
      });
      za = Math.max(za, zb - 14);
      const nx = Math.max(1, Math.ceil((xb - xa) / S));
      const nz = Math.max(1, Math.ceil((zb - za) / S));
      const bits = new Uint8Array(Math.ceil((nx * ny * nz) / 8));
      const setze = (i) => {
        bits[i >> 3] |= 1 << (i & 7);
      };
      tris((p, q, r) => {
        const y0 = Math.max(Y0, Math.min(p[1], q[1], r[1]));
        const y1 = Math.min(12 - 1e-6, Math.max(p[1], q[1], r[1]));
        const z0 = Math.max(za, Math.min(p[2], q[2], r[2]));
        const z1 = Math.min(zb - 1e-6, Math.max(p[2], q[2], r[2]));
        if (y0 > y1 || z0 > z1) return;
        const ix1 = Math.min(nx - 1, Math.floor((Math.max(p[0], q[0], r[0]) - xa) / S));
        for (let iy = Math.floor((y0 - Y0) / H); iy <= Math.floor((y1 - Y0) / H); iy++) {
          for (let iz = Math.floor((z0 - za) / S); iz <= Math.floor((z1 - za) / S); iz++) {
            for (let ix = Math.max(0, Math.floor((Math.min(p[0], q[0], r[0]) - xa) / S)); ix <= ix1; ix++) setze((iy * nz + iz) * nx + ix);
          }
        }
      });
      f = raster(bits, [xa, Y0, za], [nx, ny, nz], [S, H, S]);
    }
    FORMEN.set(name, f);
    return f;
  };
  // Bausteine, nach deren Maßen ein Plan schon gefragt hat
  const sized = new Set();
  // Was seit so vielen Orten keiner mehr gebraucht hat und auch keiner braucht, an dem noch gebaut wird, räumt der nächste weg
  // (citycore.js raeumen). Laternen, Bäume und die üblichen Häuser braucht fast jeder Ort, sie bleiben also
  const BLEIBT = 4;
  const geplant = new WeakMap(); // Plan → seine Nummer
  const nummern = new Map(); // Ort, der noch nicht ganz gebaut ist → seine Nummer
  const neuerOrt = () => {
    const nr = naechsterOrt();
    const vor = Math.min(nr - BLEIBT, ...nummern.values());
    for (const k of new Set(owner.values())) for (const name of k.raeumen?.(vor) ?? []) sized.delete(name);
    return nr;
  };
  const abraeumen = (obj, spaeter) => {
    nummern.delete(obj);
    release(obj, spaeter);
  };
  /**
   * Zu einem Baustein, dessen nahe Fassung ein Plan eben gebaut hat, gleich das Übrige, in Teilen: die Fernfassung (stumm,
   * ihre Würfe zieht der erste Abruf im Ortsstück nach) und was beide zum Verschmelzen brauchen (citycore.js vorrechnen).
   */
  function* vorrat(name, lat) {
    const k = kitOf(name);
    yield;
    const nah = stumm(() => k.geo(name));
    yield* vorrechnen(nah);
    const fern = stumm(() => k.geo(name, true));
    yield;
    yield* vorrechnen(fern);
    if (beetzeit(lat)) {
      if (nah.bepflanzt) {
        yield;
        yield* vorrechnen(stumm(() => k.geo(name, false, true)));
      }
      if (fern !== nah && fern.bepflanzt) {
        yield;
        yield* vorrechnen(stumm(() => k.geo(name, true, true)));
      }
    }
  }

  /**
   * Ein Plan, der schnell gerechnet ist, aber nach Maßen fragt (planPark, planTerminal), in Teilen: Fehlt ihm ein Baustein,
   * entsteht der als eigener Teil, dann beginnt der Plan von vorn. plan(infoOf) ergibt bei jedem Lauf dasselbe.
   */
  function* nachMassen(plan) {
    for (;;) {
      let neu = null;
      try {
        return plan((name) => {
          if (sized.has(name)) return info(name);
          neu = name;
          throw FEHLT;
        });
      } catch (e) {
        if (e !== FEHLT) throw e;
      }
      sized.add(neu);
      if (!lebt(info(neu)) && stumm(() => kitOf(neu).geo(neu))) yield* vorrat(neu);
    }
  }
  /** Ein Wahrzeichen (landmarks.build) in Teilen: erst seine Geometrie (ein Berg selbst in Teilen; hold: bis es dasteht, bleibt sie im Cache), dann es selbst. winter: wie form in aufbau. */
  function* wahrzeichenRaten(bausatz, name, far, winter) {
    bausatz.hold(name);
    try {
      yield* bausatz.vorbauen(name, far);
      let g = stumm(() => bausatz.geo(name, far));
      yield;
      if (winter && g?.bepflanzt) {
        yield* bausatz.vorbauen(name, far, true);
        g = stumm(() => bausatz.geo(name, far, true));
        yield;
      }
      if (g) yield* vorrechnen(g);
      return bausatz.build(name, { far, winter });
    } finally {
      bausatz.unref(name);
    }
  }

  /** Stellt ein Einzelstück (eigenes build) oder die Zusatz-Meshes eines Bausteins an die Stelle von it. */
  const placeGroup = (obj, it) => {
    obj.position.set(it.x, it.y, it.z);
    obj.rotation.y = it.ry;
    return obj;
  };
  const extrasOf = (it, opts) => {
    const list = kitOf(it.name).extras(it.name, opts);
    if (!list.length) return null;
    const g = new THREE.Group();
    for (const m of list) g.add(m);
    return placeGroup(g, it);
  };
  const padBounds = (group) => {
    group.traverse((o) => {
      if (!o.isMesh) return;
      huelle(o.geometry);
      o.geometry.boundingSphere.radius += BEND_PAD;
    });
  };

  /**
   * Brunnenliste und Sichtabfrage an eine Group hängen. recs: Brunnen in den Koordinaten der Group.
   * group.fountainsInView(eye, dir, out, { range = 120, cone = 0.75 }) füllt out mit allen Brunnen, die näher als
   * range und innerhalb des Sichtkegels (halber Öffnungswinkel cone in rad) um die Blickrichtung dir liegen (eye, dir
   * in Weltkoordinaten, dir normiert). group.watchFountains(eye, dir, cb, o) ruft cb(f) einmal je Brunnen, sobald er
   * zum ersten Mal in Sicht kommt; group.resetFountains() vergisst das wieder. Beides ohne Speicher je Bild.
   */
  const attachFountains = (group, recs) => {
    const list = recs.map((f) => ({ ...f, world: new THREE.Vector3(), dist: Infinity, seen: false }));
    const p = new THREE.Vector3();
    const tmp = [];
    group.userData.fountains = list;
    group.fountains = list;
    group.fountainsInView = (eye, dir, out, { range = 120, cone = 0.75 } = {}) => {
      out.length = 0;
      group.updateWorldMatrix(true, false);
      const cosA = Math.cos(cone);
      for (const f of list) {
        p.set(f.x, f.y + Math.min(1.5, f.h * 0.5), f.z).applyMatrix4(group.matrixWorld);
        if (bend) bend(p);
        f.world.copy(p);
        const dx = p.x - eye.x;
        const dy = p.y - eye.y;
        const dz = p.z - eye.z;
        const d = Math.hypot(dx, dy, dz);
        f.dist = d;
        if (d > range || d < 1e-3 || (dx * dir.x + dy * dir.y + dz * dir.z) / d < cosA) continue;
        out.push(f);
      }
      return out;
    };
    group.watchFountains = (eye, dir, cb, o) => {
      for (const f of group.fountainsInView(eye, dir, tmp, o)) {
        if (f.seen) continue;
        f.seen = true;
        cb(f);
      }
    };
    group.resetFountains = () => {
      for (const f of list) f.seen = false;
    };
    return list;
  };

  const kit = {
    core,
    town,
    street,
    fountains,
    people,
    fanExt,
    landmarks,
    rest,
    terminal,
    modellstadt,
    /** Name → Baukasten, info eines beliebigen Bausteins. */
    kitOf,
    info,
    sizeOf,
    regionOf,
    STREET,
    REST,
    /** Hauptbrunnen eines Orts (zugleich Zielbrunnen der Fahrt dorthin) und der Radius seiner Insel, siehe layout.js. */
    goalKind,
    islandRadius,
    /** Gesetzte Bausteine verschmelzen: items = [{ g, x, y, z, ry, s, tint }] → Group mit höchstens vier Meshes. */
    compose: (items, opts) => compose(core, items, opts),
    /** Ein gebautes Stück (Ort, Brunnen, Rastanlage) abräumen: gibt nur frei, was eigens dafür verschmolzen wurde. */
    release: abraeumen,
    /** Wasser der Brunnen bewegen: t = Zeit in Sekunden, rain = Regen 0 … 1. */
    setWater: (t, rain, flocken) => core.setWater(t, rain, flocken),
    /** Wasserspiel der Brunnen (BrunnenTV Spezial): k = Stärke 0 … 1, t = Zeit der Show. */
    setShow: (k, t) => core.setShow(k, t),

    /** Wahrzeichen eines Orts: [{ name, slot, far, title }] (siehe landmarks.js). */
    landmarkFor,
    /**
     * Ort planen (rein rechnerisch, siehe layout.js): place = { key, name, cc, pop, n, lat }, opts = { len, seed, goal,
     * landmarks } – ohne landmarks wählt landmarkFor(place) die Wahrzeichen.
     * Die Maße eines Bausteins stehen in seiner Geometrie: der erste Plan eines Orts lässt die seiner Bausteine
     * entstehen, eine Großstadt braucht dafür um 100 ms. planOrt ist derselbe Plan als Generator, in Teilen
     * (layout.js planOrt, xxl/towns.js).
     */
    planTown: (place, opts) => amStueck(kit.planOrt(place, opts)),
    *planOrt(place, opts = {}) {
      // was ein neuer Baustein noch braucht, gleich nach dem Teil, der ihn als erster haben wollte
      const neu = [];
      const infoOf = (name) => {
        const out = info(name);
        if (!sized.has(name)) {
          sized.add(name);
          // (die Maße der Menschen stehen fest, ihre Bausteine braucht der Ort nicht: Sie leben, leben.js)
          if (out.kind !== 'landmark' && !lebt(out) && kitOf(name).geo(name)) neu.push(name);
        }
        return out;
      };
      const nr = neuerOrt();
      const gen = planOrt(place, { formOf, ...opts, infoOf, stumm, has: (n) => owner.has(n), landmarks: opts.landmarks ?? landmarkFor(place) });
      for (;;) {
        const r = gen.next();
        while (neu.length) yield* vorrat(neu.shift(), place.lat);
        if (r.done) {
          // Halteverbote mit „SAUF BUS“, nur in Frankreich (sauf.js): in den fertigen Plan, der sich dadurch nicht ändert
          const sauf = yield* saufRaten(r.value, info, opts.poles);
          if (sauf.length) r.value.sauf = sauf;
          geplant.set(r.value, nr);
          return r.value;
        }
        yield;
      }
    },
    /** Zielbrunnen planen: { size | pop, seed, place, kind, people } → Rahmen des Platzes, Brunnen im Ursprung. */
    planGoal: (opts = {}) => planGoal({ ...opts, infoOf: info }),

    /**
     * Geplanten Ort aufbauen. Ergebnis: Group in Ortskoordinaten (x seitlich wie im Straßenprofil, z = −u), vom
     * Straßenbau bei z = −s0 in die Strecke gehängt. Dazu group.fountains (Brunnenliste), fountainsInView,
     * watchFountains, resetFountains (siehe attachFountains), group.update(t, carU) für alles, was sich bewegt, group.leben
     * (alle Menschen des Orts, leben.js; grad: Temperatur im Ort, danach kleiden sie sich; uhr: Uhrzeit in Minuten, nachts
     * sind wenige unterwegs) und
     * group.layout, der Lageplan für das Navi (layout.js townLayout, im selben Rahmen); an einer Säule mit Ladestopp
     * group.popcornStand (LOD mit Maschine und Eimer, versteckt: rest.js POPCORN_STAND), group.walte (Walte hinter dem
     * Zielbrunnen, versteckt: nur in einer Folge mit ihm, scenes/tv.js); mit plan.river group.river
     * (Wasser, Kaimauern und Straßenbrücke, river.js); group.schilder, welche Aufschrift wo hängt (schilder.js
     * schildwahl: [{ it, feld, lage }], vollständig, sobald keine Fernfassung mehr fehlt).
     * land: { cc, key } des Orts, dessen Sprache auf den Schildern steht (Ladeparks, Terminals und Vorstädte haben selbst
     * kein Land); ohne: der Ort des Plans.
     * lazy: die verschmolzenen Stücke und die Wahrzeichen entstehen erst mit group.step() (eines je Aufruf, zuerst
     * alle Fernfassungen, dann die nahen vom Ortsbeginn an; true, solange noch etwas fehlt; group.pending zählt den
     * Rest, group.pendingFar die fehlenden Fernfassungen): eine Großstadt braucht am Stück über 100 ms. group.stueck()
     * ist das nächste Stück als Generator, in Teilen (xxl/towns.js); zu sehen und mitgezählt ist es erst ganz. Wer an
     * einem Ort nur vorbeifährt, braucht die nahen Fassungen nie.
     */
    buildTown: (plan, opts) => amStueck(kit.ortsBau(plan, opts)),
    /** buildTown als Generator, in Teilen (xxl/raten.js). Bricht man ihn ab (return), ist frei, was er schon angelegt hatte. */
    *ortsBau(plan, opts = {}) {
      const root = new THREE.Group();
      let fertig = false;
      nummern.set(root, geplant.get(plan) ?? naechsterOrt());
      try {
        // Was auf den Schildern steht, richtet sich nach dem Land (aufschriften/sprachen.js), auch in den späteren Stücken
        const sprache = spracheVon(opts.land ?? plan.place);
        const inLandessprache = (fn) => inSprache(sprache, fn);
        yield* inHuelle(inLandessprache, kit.aufbau(root, plan, { ...opts, sprache }));
        const { stueck, step } = root;
        root.stueck = () => inHuelle(inLandessprache, stueck());
        root.step = () => inLandessprache(step);
        fertig = true;
        return root;
      } finally {
        if (!fertig) abraeumen(root);
      }
    },
    /** Der Ort zu plan in root (buildTown), in Teilen; sprache: die der Schilder, in ihr läuft er auch (ortsBau). */
    *aufbau(root, plan, { farAt = FAR_AT, fans = plan.goal != null, lazy = false, grad = 17, uhr = 840, laub, sprache = 'de' } = {}) {
      root.name = 'Ort ' + plan.place.name;
      // Wo kein Deutsch gesprochen wird, hängen die Schilder in der Landessprache: Das Blatt dazu ist fertig, ehe das erste
      // Haus dasteht (schilder-sprachen.js), und gehört dem Ort, bis er abgebaut wird
      const blatt = sprache === 'de' ? null : core.blaetter.nimm(sprache);
      if (blatt) {
        root.userData.unref = () => core.blaetter.lass(blatt);
        yield* core.blaetter.malen(blatt);
      }
      const aufsBlatt = () => blatt && root.traverse((o) => o.material === core.glossy && (o.material = blatt.stoff));
      const winter = winterbeet(grad, plan.place.lat);
      // je Stück ein Auftrag; was in Teilen geht, gibt einen Generator zurück (root.stueck)
      const farJobs = [];
      const nearJobs = [];
      const chunks = new Map();
      const solo = [];
      const marks = [];
      const stand = [];
      const walte = [];
      // Fangruppe am Ziel: neben dem Hauptbrunnen, hinter dem Gehweg, schaut zur Straße. Steht sie der Szene am
      // Weihnachtsmarkt im Bild, blendet die root.fans so lange aus (scenes/marktkauf.js): die Schilder hängen darin, und die
      // Fans verschwinden mit ihm (halter)
      const main = plan.fountains[0];
      const spot = fans && main && plan.squares[0] ? fanSpot(plan, fanExt()) : null;
      if (spot) {
        root.fans = new THREE.Group();
        root.fans.name = 'Fans';
        root.fans.position.set(spot.x, STREET.top, spot.z);
        root.fans.rotation.y = -Math.PI / 2;
        root.add(root.fans);
      }
      const gruppe = spot ? FANS.map(([quer, tief, ry, art, pose]) => ({ x: spot.x - tief, y: STREET.top, u: -(spot.z + quer), yaw: ry - Math.PI / 2, art, pose, halter: root.fans })) : [];
      // Die Menschen des Plans stehen nicht in den Ortsstücken: Sie leben (leben.js). Dort bleiben nur die Schilder, die
      // jemand hochhält, und wer ohne Herrchen da sitzt (Hunde)
      const menschen = plan.items.filter((it) => kitOf(it.name) === people && (it.name === 'dog' || lebt(info(it.name))));
      // Dazu kommen die vielen, die nur unterwegs sind (stadtleben.js); wo die Fans stehen, geht keiner durch
      const platz = spot ? [[spot.x + FAN_BOX[0] - 0.3, spot.x + FAN_BOX[1] + 0.3, spot.z + FAN_BOX[2] - 0.3, spot.z + FAN_BOX[3] + 0.3]] : [];
      for (const q of plan.sauf ?? []) platz.push([q.x - 0.3, q.x + 0.3, q.z - 0.3, q.z + 0.3]);
      const dazu = plan.gehweg ? yield* lebenPlanen(plan, info, { uhr, platz, fans: gruppe }) : plan.fusswege ? yield* vorstadtLeben(plan, { uhr }) : { leute: [], dinge: [] };
      yield;
      const { leute, hunde, tafeln } = darsteller(menschen, dazu.leute, info, { ort: plan.place.key ?? plan.place.name, fans: gruppe, grad, spaet: tageszeit(uhr) < 0.5, unter: dazu.unter, leereSitze: dazu.leereSitze });
      yield;
      // (was sie mitbringen, zieht keine Zahl aus der Zufallsfolge des Spiels: citycore.js stumm)
      const mitgebracht = new Set(dazu.dinge);
      const form = (it, far) => {
        const bausatz = kitOf(it.name);
        const g = mitgebracht.has(it) ? stumm(() => bausatz.geo(it.name, far, winter)) : bausatz.geo(it.name, far, winter);
        return ortsbaum(g, it, far, laub);
      };
      const raus = new Set(menschen.filter((it) => !hunde.includes(it)));
      // die Fahrzeuge, die zu den Bausteinen gehören (info.wagen), im Rahmen des Orts; gezeichnet in standwagen.js
      const wagen = [];
      const parkt = (it) => {
        const i = stumm(() => info(it.name));
        if (!i.wagen) return;
        const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
        for (const w of i.wagen) wagen.push({ ...w, x: it.x + w.x * c + w.z * s, y: it.y + w.y, z: it.z - w.x * s + w.z * c, ry: it.ry + w.ry, farbe: w.farbe ?? it.tint ?? i.tints[0] });
      };
      for (const da of [...plan.items, ...dazu.dinge]) {
        const tafel = tafeln.get(da);
        if (raus.has(da) && !tafel) continue;
        const it = tafel ? { ...da, ...tafel, name: 'tafel_' + info(da.name).pose, tint: undefined } : da;
        // der Brunnen auf der Insel der Straße gehört dem Straßenbau (layout.js planTown, island)
        if (it.external) continue;
        parkt(it);
        // Wahrzeichen zuerst: ihre nahe Fassung entsteht erst in ihrem eigenen Schritt (nearJobs), nicht schon hier
        // (die hinteren Reihen der Stadttiefe, layout.js planTiefe, sind gewöhnliche Bausteine in den Ortsstücken; ihre
        // Abrufe holen keine Würfe nach, citycore.js stumm)
        if (it.tiefe) {
          const ci = Math.floor(-it.z / CHUNK);
          if (!chunks.has(ci)) chunks.set(ci, []);
          chunks.get(ci).push(it);
          continue;
        }
        if (info(it.name).kind === 'landmark') {
          marks.push(it);
          continue;
        }
        if (!form(it)) {
          solo.push(it);
          continue;
        }
        // Popcorn-Maschine und Eimer an der Säule bringt Mini Adam erst zum Laden mit (rest.js POPCORN_STAND)
        if (POPCORN_STAND.has(it.name)) {
          stand.push(it);
          continue;
        }
        // Walte hinter dem Zielbrunnen zeigt nur eine Folge, in der er sich versteckt (Memes, scenes/tv.js)
        if (it.name === 'walte') {
          walte.push(it);
          continue;
        }
        const ci = Math.floor(-it.z / CHUNK);
        if (!chunks.has(ci)) chunks.set(ci, []);
        chunks.get(ci).push(it);
        // Bäume, die zu einem Baustein gehören, stehen in seinem Rahmen daneben und folgen dem Laub des Orts (rest.js
        // ladepark_baeume). Der Plan kennt sie nicht, ihr Platz gehört dem Baustein.
        const { baeume } = info(it.name);
        if (baeume) {
          const q = { ...it, name: baeume, extras: undefined };
          mitgebracht.add(q);
          chunks.get(ci).push(q);
        }
      }
      // was über der Straße hängt und keinen Grundriss belegt: Wuppertals Schwebebahn (schwebebahn-plan.js)
      marks.push(...(plan.ueber ?? []));
      // SkylineTV-LIVE-Stadt (modellstadt-plan.js): die Hochbahn, die Berge mit dem Schattenbahnhof und die großen Tafeln
      // gehören mit in die Ortsstücke, sie kosten keinen Aufruf mehr
      for (const it of plan.modell?.bauten ?? []) {
        const ci = Math.min(Math.floor((plan.len - 1) / CHUNK), Math.max(0, Math.floor(-it.z / CHUNK)));
        if (!chunks.has(ci)) chunks.set(ci, []);
        chunks.get(ci).push(it);
      }
      // der Boden eines Terminals (terminal.js): Vorfeld, Linien, am Hafen Kaimauer und Wasser (group.sea; das Loch im
      // Boden der Welt bekommt es von xxl/towns.js, sobald es dasteht)
      if (plan.terminal) {
        farJobs.push(() => {
          root.terminal = buildTerminalGround(core, plan.terminal);
          root.sea = root.terminal.sea ?? null;
          root.add(root.terminal);
        });
      }
      // der Fluss des Orts (river.js): ein Stück für den ganzen Ort und sein erster Schritt – der Boden der Welt bekommt
      // sein Loch erst, wenn group.river dasteht (xxl/towns.js)
      if (plan.river) {
        farJobs.push(() => {
          root.river = buildRiver(core, plan.river, plan.riverside);
          root.add(root.river);
        });
      }
      if (plan.platzseite) {
        farJobs.push(function* () {
          const seite = yield* inHuelle(ohneWurf, platzseite(core, plan.platzseite, winter, laub));
          padBounds(seite);
          root.platzseite = seite;
          root.add(seite);
        });
      }
      const cx = (STREET.curbL + STREET.curbR) / 2;
      // welche Aufschrift an welchem Laden, Plakat und Fan-Schild dieses Orts hängt (schilder.js)
      const wahl = schildwahl(plan.place);
      const schildAn = (it) => (wahl && !EIGENES_SCHILD.has(it.name) ? (grundfeld, film, lage) => wahl(it, grundfeld, { film, hinten: !!it.tiefe, lage }) : null);
      root.schilder = wahl?.haengt ?? [];
      // eine Stufe (nah bei 0, fern ab farAt) in ihre LOD hängen; mit nur einer Stufe zeigt die LOD diese
      const level = (lod, obj, at) => {
        padBounds(obj);
        lod.addLevel(obj, at);
        return obj;
      };
      // dasselbe mit einer Stufe, die der Generator gen erst baut
      const stufe = function* (lod, gen, at) {
        const obj = yield* gen;
        yield;
        level(lod, obj, at);
      };
      for (const [ci, list] of [...chunks].sort((a, b) => a[0] - b[0])) {
        const cz = -(ci + 0.5) * CHUNK;
        const vorn = list.filter((it) => !it.tiefe);
        const hinten = list.filter((it) => it.tiefe);
        const setz = (it, g) => ({ g, x: it.x - cx, y: it.y, z: it.z - cz, ry: it.ry, s: it.baumMass, tint: it.tint, roof: it.roof, schild: schildAn(it) });
        // die hinteren Reihen der Stadttiefe (layout.js planTiefe) in einem eigenen Schritt vorab verschmolzen, mit
        // geteilten Ecken; das Ortsstück nimmt sie dann als ein Stück dazu (nah und fern dieselben, kein Aufruf mehr).
        // Ihre Abrufe holen keine Würfe nach (citycore.js stumm)
        let tief = null;
        let tiefFleck = [];
        if (hinten.length) {
          farJobs.push(function* () {
            tiefFleck = hinten.map((it) => setz(it, stumm(() => form(it, true))));
            yield;
            // (die vorab verschmolzenen Geometrien gibt es ohne Stadttiefe nicht: ihre Kennungen ohne Wurf)
            const v = yield* inHuelle(ohneWurf, geoRaten(tiefFleck));
            const g = { fixed: v.matte, gloss: v.gloss, water: v.water, light: v.light, info: { kind: 'tiefe' } };
            yield* vorrechnen(g, false);
            tief = { g, x: 0, y: 0, z: 0, ry: 0 };
          });
        }
        // nah mit den weichen Bodenflecken (citycore.js compose): ein Zeichenaufruf mehr je nahem Ortsstück
        const make = (far) => {
          const items = vorn.map((it) => setz(it, form(it, far)));
          return composeRaten(core, tief ? [...items, tief] : items, { flecken: !far, fleckItems: far ? null : [...items, ...tiefFleck] });
        };
        const lod = new THREE.LOD();
        lod.name = 'Ortsstück ' + ci;
        lod.position.set(cx, 0, cz);
        root.add(lod);
        farJobs.push(() => stufe(lod, make(true), farAt));
        nearJobs.push(function* () {
          const nah = yield* make(false);
          // (die Zusätze hängen gleich am Ort, damit er sie auch halb gebaut wieder freigibt; zu sehen erst mit dem Stück)
          const zusatz = [];
          for (const it of list) {
            // eigene Angaben für die Zusätze eines Bausteins (z. B. Name und Zeichen auf der blauen Tafel); die hinteren
            // Reihen der Stadttiefe (it.fern, layout.js planTiefe) stehen nur in der Fernform da, ohne Zusätze
            if (it.fern) continue;
            const ex = extrasOf(it, it.extras);
            if (!ex) continue;
            ex.visible = false;
            root.add(ex);
            zusatz.push(ex);
            yield;
          }
          level(lod, nah, 0);
          for (const ex of zusatz) ex.visible = true;
        });
      }
      // Popcorn-Stand: ein eigenes Stück wie ein Ortsstück (nah und fern), Ursprung in der Mitte seiner Teile; versteckt,
      // bis die Ladeszene ihn zeigt (world/xxl/popstand.js) – so muss kein Ortsstück je neu verschmolzen werden
      if (stand.length) {
        const sx = stand.reduce((a, it) => a + it.x, 0) / stand.length;
        const sz = stand.reduce((a, it) => a + it.z, 0) / stand.length;
        const make = (far) => composeRaten(core, stand.map((it) => ({ g: kitOf(it.name).geo(it.name, far), x: it.x - sx, y: it.y, z: it.z - sz, ry: it.ry, tint: it.tint })), { flecken: !far });
        const lod = new THREE.LOD();
        lod.name = 'Popcorn-Stand';
        lod.position.set(sx, 0, sz);
        lod.visible = false;
        root.add(lod);
        root.popcornStand = lod;
        farJobs.push(() => stufe(lod, make(true), farAt));
        nearJobs.push(() => stufe(lod, make(false), 0));
      }
      if (walte.length) {
        const it = walte[0];
        const halter = ohneWurf(() => new THREE.Group());
        halter.name = 'Walte';
        halter.position.set(it.x, it.y, it.z);
        halter.rotation.y = it.ry;
        halter.visible = false;
        root.add(halter);
        root.walte = halter;
        nearJobs.push(function* () {
          const wer = yield* einzelnerRaten(core, WALTE, { pad: BEND_PAD });
          const h = neueHaltung();
          halter.add(wer);
          halter.userData.update = (t, _carU, auge) => {
            if (halter.visible) wer.userData.zeige(filmt(h, t), auge ? Math.hypot(auge.x - halter.position.x, auge.u + halter.position.z) : 0);
          };
          anim.push(halter);
        });
      }
      for (const it of solo) {
        root.add(placeGroup(kitOf(it.name).build(it.name, { tint: it.tint, roof: it.roof }), it));
        yield;
      }
      // Wahrzeichen: eigene Stufen nah/fern, gemessen von ihrem eigenen Ursprung (sie stehen weit hinter der Zeile)
      const anim = [];
      for (const it of marks) {
        const lod = new THREE.LOD();
        lod.name = 'Wahrzeichen ' + it.name;
        root.add(placeGroup(lod, it));
        // Drehende Teile (Mühlenflügel, Riesenrad) laufen in beiden Stufen mit
        const moving = (obj) => {
          if (obj.userData.update) anim.push(obj);
        };
        const bausatz = ortsWahrzeichen(F, landmarks, it.name, plan.place, laub);
        const steht = function* (far, at) {
          moving(level(lod, yield* wahrzeichenRaten(bausatz, it.name, far, winter), at));
        };
        farJobs.push(() => steht(true, farAt));
        nearJobs.push(() => steht(false, 0));
      }
      // Halteverbote mit „SAUF BUS“ (sauf.js); ihre Kennungen ziehen keine Zahl aus der Zufallsfolge des Spiels
      if (plan.sauf) {
        nearJobs.unshift(() => {
          root.sauf = ohneWurf(() => saufSchilder(core, plan.sauf));
          padBounds(root.sauf);
          root.add(root.sauf);
        });
      }
      // alle Menschen des Orts (leben.js): ein eigenes, bewegtes Stück, das erste der nahen
      if (leute.length) {
        nearJobs.unshift(function* () {
          const g = yield* lebenRaten(core, leute, { grad, pad: BEND_PAD, carU: lazy ? -Infinity : null });
          root.add(g);
          root.leben = g;
          anim.push(g);
        });
      }
      // SkylineTV-LIVE-Stadt: die Schrift aller Tafeln, der fahrende Zug und Mini Adam als Modellbauer (modellstadt-leben.js);
      // gleich nach den fernen Ortsstücken, denn der Modellbauer überragt die Stadt von weitem
      if (plan.modell?.bauten) {
        for (const job of yield* modellstadtLeben(core, plan, { geo: (n, far) => stumm(() => kitOf(n).geo(n, far)), info }, padBounds)) {
          farJobs.push(function* () {
            const g = yield* job();
            root.add(g);
            if (g.userData.update) anim.push(g);
          });
        }
      }
      // alle stehenden Fahrzeuge (standwagen.js): eigene Netze, je Bild nach dem Abstand in der Form des Verkehrs
      if (wagen.length) {
        const g = standwagen(wagen, { pad: BEND_PAD, ort: plan.place.key ?? plan.place.name, sprache, carU: lazy ? -Infinity : null });
        farJobs.push(function* () {
          yield* g.fern();
          root.add(g.group);
          root.wagen = g.group;
          anim.push(g.group);
        });
        nearJobs.push(g.nah);
      }
      const jobs = [...farJobs, ...nearJobs];
      root.pending = jobs.length;
      root.pendingFar = farJobs.length;
      root.stueck = function* () {
        const bau = jobs[0]?.();
        if (bau) yield* bau;
        aufsBlatt();
        jobs.shift();
        root.pending = jobs.length;
        root.pendingFar = Math.max(0, jobs.length - nearJobs.length);
        if (!jobs.length) nummern.delete(root); // (ganz gebaut: Er braucht keinen Baustein mehr)
      };
      root.step = () => {
        amStueck(root.stueck());
        return jobs.length > 0;
      };
      if (!lazy) while (root.step());
      yield;
      // (die Straßenschilder der SkylineTV-LIVE-Stadt stehen schon in den Ortsstücken und im gemeinsamen Schriftnetz)
      for (const t of plan.texts) {
        if (t.gebaut) continue;
        root.add(placeGroup(kitOf(t.name).build(t.name, { name: t.text, next: t.next }), t));
        yield;
      }
      // (die Schilder der Fans im Rahmen ihrer Gruppe; sie zählen vom Ende der Reihe her, schilder.js)
      if (spot) {
        const schilder = gruppe.flatMap((f, i) => {
          const t = tafeln.get(f);
          if (!t) return [];
          const [dx, dz] = [t.x - spot.x, t.z - spot.z];
          return [{ g: people.geo('tafel_' + f.pose), x: dz, y: t.y - STREET.top, z: -dx, ry: t.ry + Math.PI / 2, schild: wahl && ((grundfeld) => wahl(i, grundfeld, { hinten: true })) }];
        });
        const g = compose(core, schilder);
        padBounds(g);
        root.fans.add(g);
      }
      aufsBlatt();
      yield;
      // carU: Ort des Wagens längs der Straße (m ab Ortsbeginn), auge: wo die Kamera steht (leben.js lebenRaten): Die
      // Menschen vor ihr sind am genauesten gezeichnet
      root.update = (t, carU = null, auge = null) => {
        for (const g of anim) g.userData.update(t, carU, auge);
      };
      attachFountains(root, plan.fountains);
      root.userData.plan = plan;
      // Lageplan für das Navi (Straße, Gehwege, Plätze, Zielbrunnen, Häuser; siehe layout.js townLayout)
      root.layout = plan.layout;
    },

    /**
     * Zielbrunnen mit kleinem Platz an Stelle (x, y, z) mit Drehung heading (rad um die Senkrechte; der Spieler kommt
     * im Rahmen des Platzes von +z). opts wie planGoal. Ergebnis: Group mit kind, title, special und cam = { pos, look }
     * (THREE.Vector3 in den Koordinaten des Elternobjekts) für die Nahaufnahme, dazu Brunnenliste und Sichtabfrage.
     */
    goalFountain({ x = 0, y = 0, z = 0, heading = 0, ...opts } = {}) {
      const g = planGoal({ ...opts, infoOf: info });
      const group = new THREE.Group();
      group.name = 'Zielbrunnen';
      group.position.set(x, y, z);
      group.rotation.y = heading;
      const pieces = g.items.filter((it) => kitOf(it.name).geo(it.name));
      const merged = compose(core, pieces.map((it) => ({ g: kitOf(it.name).geo(it.name), x: it.x, y: it.y, z: it.z, ry: it.ry, tint: it.tint, roof: it.roof })), { flecken: true });
      padBounds(merged);
      group.add(merged);
      for (const it of g.items) {
        if (!kitOf(it.name).geo(it.name)) group.add(placeGroup(kitOf(it.name).build(it.name, { tint: it.tint, roof: it.roof }), it));
        const ex = extrasOf(it);
        if (ex) group.add(ex);
      }
      group.updateMatrix();
      const fi = info(g.kind);
      const toParent = (v) => new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(group.matrix);
      Object.assign(group.userData, { kind: g.kind, title: g.title, special: g.special, size: g.S });
      group.kind = g.kind;
      group.title = g.title;
      group.special = g.special;
      group.cam = g.cam ? { pos: toParent(g.cam.pos), look: toParent(g.cam.look) } : null;
      // Lageplan im Rahmen des Platzes (Pflaster, Stecknadel auf dem Brunnen) und dieselbe Stecknadel beim Elternobjekt
      group.layout = { ...g.layout, pin: toParent([0, STREET.top, g.fz]) };
      attachFountains(group, [{ id: 0, kind: g.kind, title: g.title, x: 0, y: STREET.top, z: g.fz, u: 0, ry: 0, r: g.r, h: fi.h, place: opts.place ?? null, special: g.special, goal: true, size: fi.size, cam: g.cam }]);
      return group;
    },

    /** Rastanlage planen (rein rechnerisch, siehe layout.js planRest): opts = { name (Ort), title, seed, people }. */
    planRest: (opts = {}) => planRest({ ...opts, infoOf: info }),
    /**
     * Ladepark hinter einer Autobahn-Ausfahrt planen (layout.js planPark): opts = { title, len, u, seed, people }; das
     * Ergebnis baut buildTown wie einen Ort.
     */
    planPark: (opts) => amStueck(kit.parkRaten(opts)),
    /** planPark als Generator, in Teilen (xxl/towns.js). */
    parkRaten: (opts = {}) => nachMassen((infoOf) => planPark({ ...opts, infoOf })),
    /**
     * Vorstadt an der Zufahrt einer Großstadt planen (vorstadt-plan.js planVorstadt): opts wie xxl/vorstadt.js
     * vorstadtWunsch; das Ergebnis baut buildTown wie einen Ort.
     */
    planVorstadt: (opts) => amStueck(kit.vorstadtRaten(opts)),
    /** planVorstadt als Generator, in Teilen (xxl/towns.js). */
    vorstadtRaten: (opts = {}) => nachMassen((infoOf) => planVorstadt({ ...opts, infoOf })),
    /**
     * Terminal einer Überfahrt planen (terminalplan.js planTerminal): opts = { art, label, to, arrival, len, seed }; das
     * Ergebnis baut buildTown wie einen Ort (mit plan.terminal: Boden, Kai und Wasser).
     */
    planTerminal: (opts) => amStueck(kit.terminalRaten(opts)),
    /** planTerminal als Generator, in Teilen (xxl/towns.js). */
    terminalRaten: (opts = {}) => nachMassen((infoOf) => planTerminal({ ...opts, infoOf })),

    /**
     * Geplante Rastanlage aufbauen. Ergebnis: Group im Rahmen ihres Abschnitts (wie ein Ort: x seitlich, z = −u; die
     * Zufahrt läuft von (9, 0) bis (9, −len)), vom Straßenbau bei z = −s0 in die Strecke gehängt. Dazu group.layout
     * (Lageplan fürs Navi), group.stop ({ pos, ry }: Haltepunkt in der Heldenbucht, ry für ein Modell mit Front −z),
     * group.post (Ladesäule der Heldenbucht, Oberkante), group.popcorn (Popcorn-Eimer auf ihrem Poller), group.door
     * (Tür der Raststätte), group.cam ({ pos, look } für die Nahaufnahme gut 3 m neben dem Auto in 1,2 m Höhe); alle
     * Punkte als THREE.Vector3 in den Koordinaten der Group.
     */
    buildRest(plan, { farAt = FAR_AT } = {}) {
      const root = new THREE.Group();
      root.name = plan.title;
      // eine Stufe nah, eine fern; gemessen von der Mitte der Anlage
      const [x0, x1, z0, z1] = plan.ground.base;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const gb = new Bau({ fade: 0.2, low: 1 });
      restGround(gb, plan.ground);
      const ground = gb.done({});
      const make = (far) => compose(core, [{ g: ground, x: -cx, z: -cz }, ...plan.items.map((it) => ({ g: kitOf(it.name).geo(it.name, far), x: it.x - cx, y: it.y, z: it.z - cz, ry: it.ry, tint: it.tint, roof: it.roof }))], { flecken: !far });
      const lod = new THREE.LOD();
      lod.name = 'Rastanlage';
      lod.position.set(cx, 0, cz);
      const near = make(false);
      const far = make(true);
      padBounds(near);
      padBounds(far);
      lod.addLevel(near, 0);
      lod.addLevel(far, farAt);
      root.add(lod);
      // Tafeln mit Text: die Einfahrtstafel trägt den Namen der Anlage
      for (const it of plan.items) {
        const ex = extrasOf(it, it.name === 'autobahn_schild' ? { title: plan.title, icons: ['plug', 'cup', 'food', 'P', 'WC'] } : {});
        if (ex) root.add(ex);
      }
      const v = (p) => new THREE.Vector3(p[0], p[1], p[2]);
      const pk = plan.park;
      root.layout = plan.layout;
      root.stop = { pos: v([pk.stop.x, pk.stop.y, pk.stop.z]), ry: pk.stop.ry };
      root.post = v([pk.post.x, pk.post.y, pk.post.z]);
      root.popcorn = v(pk.popcorn);
      root.door = v([plan.layout.shop.door[0], REST.pave, plan.layout.shop.door[1]]);
      root.cam = { pos: v(pk.cam.pos), look: v(pk.cam.look) };
      root.userData.plan = plan;
      return root;
    },
  };
  return kit;
}

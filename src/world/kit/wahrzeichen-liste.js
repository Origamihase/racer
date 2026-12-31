// Stadt-Baukasten, Teil Wahrzeichen: die Liste der Wahrzeichen und ihre Anmeldung (landmark). Aus landmarks.js gelöst;
// die Teile wahrzeichen-*.js melden ihre Stücke hier an, landmarks.js wählt daraus je Ort (landmarkFor) und baut den
// Baukasten (createLandmarkKit).
import { LANDMARK_DIMS } from './landmark-dims.js';
import * as THREE from 'three';
import { inHuelle } from '../../util.js';
import { compose } from './citycore.js';
import { BACKSTEIN, BRUCHSTEIN, QUADER, GROSS } from '../../curve.js';

export const defs = {};
/** Augenhöhe im Wagen und auf dem Platz (m): Was an einem Wahrzeichen darüber beginnt, sieht man auch von unten (citycore.js hochOben). */
const HOCH = 1.2;
/** Ortsschlüssel → Namen der Wahrzeichen, die zu ihm gehören (in der Reihenfolge der Anmeldung). */
export const BY_PLACE = new Map();
/**
 * Was make(b, lod) selbst meldet (Breite, Tiefe, Höhe …), ohne die Angaben, die der Baukasten und landmark() dazutun:
 * so steht es in landmark-dims.js (tools/landmark-dims.mjs).
 */
const ADDED = new Set(['name', 'kind', 'tints', 'weight', 'far', 'places', 'slot', 'title', 'animated', 'tris', 'jets', 'wagen']);
export function landmarkDims(info) {
  return Object.fromEntries(Object.entries(info).filter(([k]) => !ADDED.has(k)));
}

/** Name → { places, slot, far, title, frei }: ohne Bauen abfragbar (für Ortsplan und Node-Test). frei: Rechts davor stehen keine Marktstände (true: vor einem Bauwerk, für das der Ort bekannt ist). */
export const META = {};
/** Name des Wahrzeichens, das gerade gebaut wird (für terrainEdges). */
let building = null;

/**
 * Wahrzeichen anmelden: make(b, lod) baut und gibt die Maße zurück; meta = { places, slot, far, title, spins, extras }; extras(kit) liefert Texttafeln (eigene Meshes).
 * strahler: nachts leuchten es Strahler von unten an, die so hoch über dem Boden stehen (0, bei einer Burg der Fuß ihrer
 * Mauer; was darunter liegt, bekommt noch einen Schimmer). backstein, bruchstein, quader: die Farben, in denen seine Wände
 * daraus gemauert sind. In der Kulisse (slot skyline) sieht man sie nur von weitem, dort sind Bruchsteine und Quader doppelt so
 * groß; nah: true, wenn sie dafür zu dicht an der Straße stehen.
 * spins: Teile, die sich drehen (Mühlenflügel, Riesenrad): [{ at: [x, y, z], ry, speed, axis, make(b, lod) }] – make
 * baut um die eigene Nabe (Drehachse axis, sonst z mit Blick nach +z), at und ry setzen die Nabe ins Stück, speed in
 * rad/s. Dann liefert build eine Gruppe mit userData.update(t), die der Ort jedes Bild aufruft.
 * wagen: Fahrzeuge, die an ihm parken (kit/standwagen.js): [{ typ, x, y, z, ry, farbe }] im Rahmen des Stücks, Front −z.
 */
export function landmark(name, meta, make) {
  META[name] = { places: meta.places, slot: meta.slot, far: !!meta.far, title: meta.title, frei: meta.frei || false, strahler: meta.strahler };
  for (const p of meta.places) {
    if (!BY_PLACE.has(p)) BY_PLACE.set(p, []);
    BY_PLACE.get(p).push(name);
  }
  const dazu = { places: meta.places, slot: meta.slot, far: !!meta.far, title: meta.title, animated: !!meta.spins, ...(meta.wagen && { wagen: meta.wagen }) };
  const gross = meta.slot === 'skyline' && !meta.nah ? GROSS : 0;
  const steine = Object.entries({ backstein: BACKSTEIN, bruchstein: BRUCHSTEIN + gross, quader: QUADER + gross }).flatMap(([wort, art]) => (meta[wort] ?? []).map((farbe) => [farbe, art]));
  defs[name] = {
    kind: 'landmark',
    laub: meta.laub,
    far: true,
    hoch: HOCH,
    fade: meta.fade ?? 4,
    low: meta.low ?? 0.82,
    make: (b, lod) => {
      const benannt = (fn) => {
        building = name;
        try {
          return fn();
        } finally {
          building = null;
        }
      };
      if (meta.strahler !== undefined) b.licht = meta.strahler;
      if (steine.length) b.steine = new Map(steine);
      const mit = (info) => ({ ...info, ...dazu });
      const r = benannt(() => make(b, lod));
      // (ein Berg entsteht in Teilen, kit/berge.js)
      if (typeof r.next !== 'function') return mit(r);
      return (function* () {
        return mit(yield* inHuelle(benannt, r));
      })();
    },
    extras: meta.extras,
    // Maße ohne Bauen (kit.info): der Ortsplan fragt danach, die nahe Fassung entsteht erst, wenn man hinfährt
    dims: LANDMARK_DIMS[name] && { ...LANDMARK_DIMS[name], ...dazu },
  };
  if (!meta.spins) return;
  meta.spins.forEach((sp, i) => {
    defs[name + ':spin' + i] = { kind: 'part', far: true, hoch: HOCH, fade: meta.fade ?? 4, low: meta.low ?? 0.82, make: (b, lod) => (sp.make(b, lod), { w: 1, d: 1, h: 1 }) };
  });
  defs[name].build = (kit, opts = {}) => {
    const far = !!opts.far;
    const g = compose(kit.core, [{ g: kit.geo(name, far) }]);
    const rotors = meta.spins.map((sp, i) => {
      const hub = new THREE.Group();
      hub.position.set(...sp.at);
      hub.rotation.y = sp.ry ?? 0;
      const rot = new THREE.Group();
      // (add nimmt das Netz aus der alten Gruppe: Eine Schleife über deren children überspränge jedes zweite)
      rot.add(...compose(kit.core, [{ g: kit.geo(name + ':spin' + i, far) }]).children);
      hub.add(rot);
      g.add(hub);
      return rot;
    });
    g.userData.info = kit.geo(name, far).info;
    /** Drehen: t = Zeit in Sekunden. */
    g.userData.update = (t) => meta.spins.forEach((sp, i) => (rotors[i].rotation[sp.axis ?? 'z'] = (sp.phase ?? 0) + t * sp.speed));
    g.userData.update(0);
    return g;
  };
}

/** Name des Wahrzeichens, das gerade gebaut wird (für terrainEdges in wahrzeichen-formen.js). */
export function landmarkBuilding() {
  return building;
}

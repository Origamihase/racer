// Netze der Fahrzeuge, einmal je Typ gebaut und von allen Wagen geteilt, den fahrenden (models/vehicles.js) wie den
// stehenden im Ort (world/kit/standwagen.js).
//
// Ein Wagen ist ein einziges Netz, gezeichnet mit dem Material der Palette (models/fernform.js: eine Palette als Textur,
// je Teil eine Spalte, je Wagenfarbe eine Zeile, beim Bremsen die nächste). Er kostet nah einen Zeichenaufruf (dazu
// Kennzeichen und, wenn sie leuchten, Blinker), fern einen. Drei Formen aus demselben Bauplan, nur verschieden fein:
// nah mit allen Einzelheiten, die mittlere und die ferne (models/vehicles.js MITTE, FERN).
//
// Woraus die Netze entstehen: models/blech.js (Flächen und Auflagen), karosserie.js (Pkw), gesicht.js (Leuchten, Grill,
// Fugen, Insassen), kastenwagen.js (Transporter, Wohnmobil), sattelzug.js (Lkw), raeder.js, autotypen.js (die Maße).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Netz } from './blech.js';
import { pkwBau } from './karosserie.js';
import { begleitung } from './kastenwagen.js';
import { RAEDER, sattelzugBau } from './sattelzug.js';

/** Beide Kennzeichen als ein Netz: vorn und hinten, je [Höhe, z]. */
function kennzeichen({ vorn, hinten }) {
  const hin = new THREE.PlaneGeometry(0.52, 0.112);
  const her = hin.clone().rotateY(Math.PI);
  return mergeGeometries([hin.translate(0, ...hinten), her.translate(0, ...vorn)]);
}

/**
 * Netze aus bau(stufe): { geo, mitte, fern (die drei Formen; fern null, wo es keine gibt), plate (Kennzeichen), blinker
 * (je Form [links, rechts]), K (die Flächen der Nahform für alles, was noch darauf kommt: models/schriftflaechen.js),
 * rad (Radius der Räder und Winkel, nach dem sie wieder gleich aussehen: models/vehicles.js rolle) }.
 */
function netze(bau, r, speichen, mitFern = true) {
  const F = (mitFern ? [0, 1, 2] : [0, 1]).map(bau);
  return {
    geo: F[0].geo, mitte: F[1].geo, fern: F[2]?.geo ?? null, plate: kennzeichen(F[0].tafel), blinker: F.map((f) => f.blinker), K: F[0].K,
    rad: { r, teilung: (2 * Math.PI) / speichen },
  };
}

const cache = new Map();
const einmal = (key, bau) => {
  if (!cache.has(key)) cache.set(key, bau());
  return cache.get(key);
};

/** Netze eines Pkw, Transporters oder Wohnmobils (p aus models/autotypen.js CAR_TYPES); polizei: in ihrer Lackierung. */
export const pkwNetz = (key, p, { polizei = false } = {}) => einmal(key, () => netze((stufe) => pkwBau(p, stufe, { polizei }), p.wr, p.felge?.speichen ?? 5, !polizei));

/** Netze des Sattelzugs ohne die Plane (models/vehicles.js); schwer: die Zugmaschine mit dem Tieflader. */
export const lkwNetz = ({ schwer = false } = {}) => einmal(schwer ? 'schwer' : 'lkw', () => netze((stufe) => sattelzugBau(stufe, { schwer }), RAEDER[0][1], 10, !schwer));

/** Netz b ins Netz a: ein Index, zuerst die Hülle von beiden (models/blech.js Netz.fertig). */
function zusammen(a, b) {
  const geo = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'lage']) {
    const [p, q] = [a.attributes[name], b.attributes[name]];
    geo.setAttribute(name, new THREE.Float32BufferAttribute([...p.array, ...q.array], p.itemSize));
  }
  const [ha, hb] = [a.userData.huelle, b.userData.huelle];
  const [I, J] = [Array.from(a.index.array), Array.from(b.index.array, (i) => i + a.attributes.position.count)];
  geo.setIndex([...I.slice(0, ha), ...J.slice(0, hb), ...I.slice(ha), ...J.slice(hb)]);
  geo.userData.huelle = ha + hb;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Begleitfahrzeug des Schwertransports: der Transporter mit Warnstreifen, Schild und Sockel für das Gelblicht. */
export const begleitNetz = (p) => einmal('begleit', () => {
  const basis = pkwNetz('transporter', p);
  const mit = (geo, stufe) => {
    const n = new Netz();
    begleitung(n, basis.K, stufe);
    n.spiegeln();
    return zusammen(geo, n.fertig());
  };
  return { ...basis, geo: mit(basis.geo, 0), mitte: mit(basis.mitte, 1), fern: null };
});

/** Zahlen eines Netzes für Prüfstände und Berichte: Dreiecke und Ecken. */
export const netzZahlen = (g) => ({ dreiecke: (g.index ? g.index.count : g.attributes.position.count) / 3, ecken: g.attributes.position.count });

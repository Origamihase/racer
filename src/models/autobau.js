// Netze der Fahrzeuge, einmal je Typ gebaut und von allen Wagen geteilt.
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
import { LACK } from '../curve.js';
import { SPALTEN, TEIL, teilFarbe } from './fernform.js';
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

/**
 * Geparkte Fahrzeuge für den Stadtbaukasten: dieselbe Form wie im Verkehr, Farben als Ecken-Farben (Lack weiß, die
 * Instanzfarbe färbt ihn, Fugen als dunkler Lack), Lichter aus (Rückleuchten dunkelrot, Scheinwerfer und Tagfahrlicht
 * grau, LAMP_OFF), niemand darin. Liefert drei Netze ohne Index: lack (für den Eimer mit Instanzfarbe, in der Fläche als
 * Lack vermerkt), glas (glänzend, als Glas vermerkt) und rest; userData.huelle ist die Zahl der Ecken ihrer Hülle,
 * dahinter kommen die Kleinteile. grob = true liefert die Fernform (Fassung lod 1).
 * parkNetze: ein Auto (world/kit/street.js); parkLkwNetze: der Sattelzug ohne die Plane (world/kit/rest.js).
 */
export const parkNetze = (p, lampen, grob = false) => inEimer(pkwBau(p, grob ? 2 : 1, { geparkt: true }).geo, lampen);
export const parkLkwNetze = (lampen, grob = false) => inEimer(sattelzugBau(grob ? 2 : 1, { geparkt: true }).geo, lampen);

/** Das Netz eines Fahrzeugs nach den Spalten der Palette in die drei Netze des Stadtbaukastens zerlegt. */
function inEimer(geo, lampen) {
  const { position: P, normal: N, uv, lage } = geo.attributes;
  const namen = Object.fromEntries(Object.entries(TEIL).map(([k, v]) => [v, k]));
  // (die Sitze gehören zum Glas: Sie liegen darauf und spiegeln wie die Scheibe, matt stünden sie schwarz davor)
  const eimer = { lack: 'lack', lackTief: 'lack', fuge: 'lack', glas: 'glas', glasHell: 'glas', sitz: 'glas' };
  const zu = { licht: lampen.tail, linse: lampen.head, tagfahr: lampen.head };
  const farbe = new Map();
  const farbeVon = (name) => {
    if (!farbe.has(name)) farbe.set(name, zu[name] !== undefined ? new THREE.Color(zu[name]).toArray() : name === 'lack' ? [1, 1, 1] : name === 'fuge' ? [0.3, 0.3, 0.3] : teilFarbe(name));
    return farbe.get(name);
  };
  const teile = { lack: [[], [], []], glas: [[], [], []], rest: [[], [], []] };
  const I = geo.index.array;
  // (zuerst die Hülle, dann die Kleinteile darauf, je Netz)
  let huelle = null;
  for (let t = 0; t < I.length; t += 3) {
    if (t === geo.userData.huelle) huelle = Object.fromEntries(Object.entries(teile).map(([k, [pos]]) => [k, pos.length / 3]));
    const name = namen[Math.round(uv.getX(I[t]) * SPALTEN - 0.5)];
    const [pos, nrm, col] = teile[eimer[name] ?? 'rest'];
    const c = farbeVon(name);
    for (let k = 0; k < 3; k++) {
      const i = I[t + k];
      pos.push(P.getX(i), P.getY(i), P.getZ(i));
      nrm.push(N.getX(i), N.getY(i), N.getZ(i));
      const hell = 1 - lage.getY(i);
      col.push(c[0] * hell, c[1] * hell, c[2] * hell);
    }
  }
  const bau = (name) => {
    const [pos, nrm, col] = teile[name];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.userData.huelle = huelle[name];
    return g;
  };
  const lack = bau('lack');
  lack.userData.form = LACK;
  const glas = bau('glas');
  glas.userData.glas = true;
  return { lack, glas, rest: bau('rest') };
}

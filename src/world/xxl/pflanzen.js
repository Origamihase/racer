// Pflanzen und Waldsachen als fertige Geometrien, einmal gebaut und von Landstraße (forest.js) und Autobahn (scenery.js)
// geteilt: die Bäume und Büsche aus kit/baeume.js, die Baumarten der Gegenden (kit/baumarten.js), was zwischen ihnen
// liegt (kit/waldsachen.js), was auf den Äckern steht (kit/flursachen.js), Zäune, Heu und Tiere der Weiden
// (kit/weidesachen.js, kit/weidetiere.js), Häuser und Kirchen (kit/dorfbauten.js) und der Farn. Gebaut wird außerhalb der Zufallsfolge des Spiels (ohneWurf):
// Welche Bäume in der Welt stehen, ändert nie, was im Stream geschieht.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { birkeHerbst, bucheHerbst, WINTER, zweigStart } from './herbstlaub.js';
import { windGeo } from '../wind.js';
import { BUSCH_BLUETEN, neuePflanze } from '../kit/baeume.js';
import { ARTEN, baumart } from '../kit/baumarten.js';
import { SACHEN, WIEGT, waldsache } from '../kit/waldsachen.js';
import { FLURSACHEN, STARR, flursache } from '../kit/flursachen.js';
import { WEIDESACHEN, weidesache } from '../kit/weidesachen.js';
import { HERDEN, herde } from '../kit/weidetiere.js';
import { BAUNAMEN, dorfbaute } from '../kit/dorfbauten.js';
import { formen } from '../kit/shapes.js';
import { plueschStoff } from '../kit/citycore.js';
import { W } from '../../curve.js';
import { colorize } from '../../models/loft.js';
import { ART, dahinter } from './bestand.js';
import { ohneWurf } from '../../util.js';

const LAUB = { bucheHerbst, birkeHerbst, ...WINTER };
export const JAHRESFORMEN = Object.keys(LAUB);
// Stammfuß und Zahl der Plätze ändern sich beim Laubwechsel nicht.
export const grundform = (name) => name.replace(/(Herbst|Winter)$/, '');
const ALTE = ['conifer', 'decid', 'bush'];
/** Alles, was sich im Wind wiegt (wind.js); Steine, Stümpfe und Holzstöße nicht. */
export const PFLANZEN = [...ALTE, 'fern', ...JAHRESFORMEN, ...ARTEN, ...WIEGT, ...FLURSACHEN.filter((n) => !STARR.has(n))];
/** Die Herden der Weiden (weide.js); ihr Stoff ist der Plüsch der Menschen und der Rehe (tierStoff). */
export const TIERE = Object.keys(HERDEN);
/** Was auf Äckern, Wiesen und Weiden steht und kein Baum ist. */
export const FLUR = new Set([...FLURSACHEN, ...WEIDESACHEN, ...TIERE]);
/** Häuser, Scheunen und Kirchen der Dörfer (dorf.js); ihr Stoff ist kit/dorfstoff.js. */
export const DORF = BAUNAMEN;
const GEBAUT = new Set(DORF);
/** Alle Namen, die pflanzGeo kennt. */
export const WALD = [...ALTE, 'fern', ...JAHRESFORMEN, ...ARTEN, ...SACHEN, ...FLUR, ...DORF];
/**
 * Was so niedrig oder so licht ist, dass man seinen Schatten nicht vermisst. Auch die Zäune aus Draht und Latten: Ihre
 * Schatten wären in der Ferne schmaler als ein Bildpunkt und flimmerten.
 */
export const OHNE_SCHATTEN = new Set([
  'fern', 'heide', 'stumpf', 'schilf', 'roeschen', 'roeschenWinter', 'halme', 'bluete', 'kraut', 'kohl', 'lavendel', 'tulpe', 'damm', 'kuerbis', 'blumen',
  'latten', 'draht', 'litze', 'bretter', 'stangen', 'zickzack', 'gatter',
]);
/** Was seinen Schatten nur in die Karte der Sonne wirft, nicht in die weite (farshadow.js): In der Ferne ist er zu klein. */
export const NAHER_SCHATTEN = new Set([...TIERE.filter((n) => n !== 'storch'), 'mauer', 'ballen', 'heumandl', 'heuwand']);

let stoff = null;
/** Der Stoff der Rehe und Weidetiere: derselbe wie der der Menschen in den Orten, für Instanzen (kit/citycore.js plueschStoff). */
export const tierStoff = () => (stoff ??= plueschStoff(W));

function fernGeo() {
  // Wedel aus flachen, gebogenen Blättern rund um die Mitte
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.ConeGeometry(0.16, 1.05, 4, 1).toNonIndexed();
    leaf.scale(1, 1, 0.35);
    leaf.rotateY(a);
    leaf.translate(Math.sin(a) * 0.38, 0.38, Math.cos(a) * 0.38);
    leaf.deleteAttribute('uv');
    parts.push(colorize(leaf, i % 2 ? 0x4f8f3a : 0x5fa046));
  }
  const g = mergeGeometries(parts);
  // die Blätter neigen sich nach außen
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    p.setY(i, Math.max(0, p.getY(i) - r * r * 0.35));
  }
  g.computeVertexNormals();
  // Formen der Ferne (rowcull.js): bis zur Mittelform derselbe Farn, in der Ferne (im Hauptbild ab 300 m, dort keine
  // zwei Bildpunkte groß; in einer Reihe mit größeren Pflanzen um deren Maßstab später) keiner
  return formen(g, g, null);
}

// Büsche, Farn, Heide, Schilf, Steine und Heuballen sind kleiner als so viele Meter (Radius ihrer Hüllkugel)
const KLEIN = 2.2;
const fertig = new Map();
/** Geometrie einer Pflanze oder Waldsache (WALD), mit Wind, wo sie sich wiegt; immer dieselbe, nie freigeben. */
export function pflanzGeo(name) {
  let g = fertig.get(name);
  if (!g) {
    g = ohneWurf(() => {
      if (ALTE.includes(name)) return windGeo(neuePflanze(name));
      if (name === 'fern') return windGeo(fernGeo(), { weich: true });
      if (JAHRESFORMEN.includes(name)) {
        const f = LAUB[name], mitte = f(2);
        // Feste Schattenform für alle Entfernungen. In den runden Winterkronen trägt selbst die
        // Mittelform dünne Seitenzweige. In der Schattenkarte flimmern sie bei der Fahrt.
        const schatten = WINTER[name] ? f(2, true) : f === bucheHerbst ? bucheHerbst(1, true) : null;
        const nah = f(1), fein = f(0);
        return zweigStart(windGeo(formen(nah, mitte, f(3), fein, schatten)), nah, fein);
      }
      if (ARTEN.includes(name)) return windGeo(baumart(name));
      if (FLURSACHEN.includes(name)) return STARR.has(name) ? flursache(name) : windGeo(flursache(name));
      if (WEIDESACHEN.includes(name)) return weidesache(name);
      if (HERDEN[name]) return herde(name);
      if (GEBAUT.has(name)) return dorfbaute(name);
      return WIEGT.has(name) ? windGeo(waldsache(name)) : waldsache(name);
    });
    g.computeBoundingSphere();
    g.userData.klein = g.boundingSphere.radius < KLEIN;
    fertig.set(name, g);
  }
  return g;
}

/**
 * Die Blüten der Büsche zeigen oder weglassen (jahreszeit.js buschblueht), für alle auf einmal: Es gibt sie nur in der
 * Nahform, dort zählt die Stelle des Wagens. Bis zum 29.12.2026 lagen sie auch im Januar gelb auf dem Schnee.
 */
export function buschBluete(an) {
  const nah = pflanzGeo('bush').userData.formen[0];
  nah.voll ??= nah.count;
  nah.count = an ? nah.voll : nah.voll - BUSCH_BLUETEN;
}

// --- Was ein Wald kostet ----------------------------------------------------------------------------------------------
// Bis zum 24.12.2026 stand überall derselbe Mischwald: je 100 m und Seite so viele Dreiecke in der nahen, der mittleren
// und der fernen Form seiner Bäume und in der Schattenkarte der Sonne. Mehr soll kein anderer Wald die Grafikkarte
// kosten. SICHT sagt, wie oft eine Pflanze in jeder Form gezeichnet wird, im Verhältnis zueinander und gemessen auf
// echten Fahrten (Autobahn: tools/reihen-test.mjs, von den Pflanzen am Rand 16 % nah, 30 % mittel, 42 % fern und 55 %
// noch einmal fern in der weiten Schattenkarte, 22 % in der der Sonne; Landstraße: Halte der Welt-Probe). Die
// Schattenkarte der Sonne zeichnet auch hinter dem Wagen die Nahform (im Winter die Mittelform, im Winter die Mittelform, bei der Herbstbuche mit einfachem Stamm). Ohne sie
// kosteten die neuen Wälder ein Viertel mehr als die alten. Die fünfte Zahl ist der Aufschlag der feinsten Form ganz nah,
// die es vorher nicht gab.
const SOLL = { land: [38600, 15000, 6100, 37600, 0], autobahn: [30100, 14100, 6600, 30100, 0] };
const SICHT = { land: [3.6, 2, 11, 4.4, 1], autobahn: [1.6, 3, 9.7, 2.2, 0.35] };
const last = (v, wo) => v.reduce((q, n, f) => q + n * SICHT[wo][f], 0);
/**
 * Maßstab, um den eine Reihe ihre Formen der Ferne später wechselt (rowcull.js add: size), weil die Pflanze mit der
 * Geometrie geo in ihr steht, big mal so groß wie gebaut: bei einem Baum dieser Maßstab. Ein Busch oder Farn ist auch
 * doppelt so groß noch viel kleiner im Bild als ein Baum in Normgröße: Er schiebt nichts hinaus. Häuser zählen nicht (0).
 */
export const wechsel = (geo, big) => (geo.userData.formen ? (geo.userData.klein ? 1 : big) : 0);
/** Dreiecke der Pflanze name in den drei Formen [nah, mittel, fern], ein Busch mit Blüten: Der Wald steht das ganze Jahr gleich dicht. */
export const dreiecke = (name) => pflanzGeo(name).userData.formen.map((f) => (f ? (f.voll ?? f.count) / 3 : 0));
/** Dieselben, viertens, was sie in die Schattenkarte zeichnet, und fünftens, was ganz nah dazukommt. */
const mitSchatten = (t) => {
  const d = dreiecke(t);
  const { fein, schatten } = pflanzGeo(t).userData;
  return [...d, OHNE_SCHATTEN.has(t) ? 0 : schatten ? schatten.count / 3 : d[0], fein ? fein.count / 3 - d[0] : 0];
};
/** n Pflanzen aus arten ({ Art: Gewicht }) zu sum dazuzählen ('*', ein Baum der Gegend, zählt wie ein Laubbaum). */
function zaehle(sum, arten, n) {
  const ganz = Object.values(arten).reduce((q, w) => q + w, 0);
  for (const a in arten) mitSchatten((ART[a] ?? ART.laub).t).forEach((v, f) => (sum[f] += (v * n * arten[a]) / ganz));
}
const schwere = new Map();
/** So viele Bäume des alten Mischwalds (120 je 100 m) wiegt eine Pflanze der Form t neben der Autobahn. */
export function schwer(t) {
  let v = schwere.get(t);
  if (v === undefined) schwere.set(t, (v = (last(mitSchatten(t), 'autobahn') * 120) / last(SOLL.autobahn, 'autobahn')));
  return v;
}
/**
 * Was der Bestand b je 100 m und Seite kostet, 1 = der alte Mischwald; wo: 'land' (22 m tief) oder 'autobahn'; weiter: so
 * viel weiter auseinander als in bestand.js geschrieben.
 */
export function kosten(b, wo, weiter = 1) {
  const sum = [0, 0, 0, 0, 0];
  for (const z of b.zeilen) zaehle(sum, z.arten, 100 / (z.a * weiter));
  if (wo === 'autobahn') zaehle(sum, dahinter(b).arten, dahinter(b).n);
  return last(sum, wo) / last(SOLL[wo], wo);
}
/**
 * Dasselbe für gezählte Stücke auf 100 m Acker oder Weide (flur.js bestelle): stueck = { Form: Anzahl }, dazu fern alles, was
 * weiter als 40 m neben der Straße steht und seine feinste Form deshalb nie zeigt.
 */
export function stueckKosten(stueck, wo, fern = {}) {
  const sum = [0, 0, 0, 0, 0];
  for (const t in stueck) mitSchatten(t).forEach((v, f) => (sum[f] += v * stueck[t]));
  for (const t in fern) mitSchatten(t).forEach((v, f) => (sum[f] += f < 4 ? v * fern[t] : 0));
  return last(sum, wo) / last(SOLL[wo], wo);
}
const luefte = { land: new Map(), autobahn: new Map() };
/**
 * So viel weiter als in bestand.js stehen die Pflanzen von b auseinander, damit er nicht mehr kostet als der alte Wald.
 * Ein Vorhang bleibt dicht: Hinter ihm erscheint und verschwindet die Autobahn.
 */
export function luft(b, wo) {
  if (b.vorhang) return 1;
  let v = luefte[wo].get(b);
  if (v === undefined) {
    const fest = kosten(b, wo, Infinity);
    luefte[wo].set(b, (v = Math.max(1, (kosten(b, wo) - fest) / (1 - fest))));
  }
  return v;
}

// Verkehrsteilnehmer: Kleinwagen, Kompakte, Limousinen, Kombis, SUVs, Sportwagen, Transporter,
// Wohnmobile, Sattelzüge (fiktive Speditionen mit Insider-Sprüchen) und die Polizei Gifhorn.
// Was darauf steht (Planen, Heckportale, Tafeln, Aufkleber, Kennzeichen), kommt aus dem SkylineTV-Wissensarchiv:
// Texte mit Quelle in data-aufschriften.js, gezeichnet in aufschriften.js; bei jedem Auftritt im Verkehr etwas Neues
// (neuBeschriften).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../curve.js';
import { plateTexture, contactShadowTexture, leinwandTextur } from '../textures.js';
import { schriftTextur, schriftNeu } from '../schrift.js';
import { zufall, stapel } from '../zufall.js';
import { SPEDITIONEN, HECKZEILEN, TRANSPORTER, WOHNMOBILE, AUFKLEBER, KENNZEICHEN } from '../data-aufschriften.js';
import { PLANE_PX, HECK_PX, zeichnePlane, zeichneHeck, folien, folie, tafelNetz, aufkleberNetz } from './aufschriften.js';
import { colorize, boxAt } from './loft.js';
import { planeFern, seiten, fernMaterialien, fernRuecklichter } from './fernform.js';
import { pkwNetz, lkwNetz } from './autobau.js';
import { lerp, pick, weightedPick, ohneWurf } from '../util.js';

export const CAR_TYPES = {
  klein: { L: 3.62, half: 0.83, H: 1.5, belt: 0.93, hood: 0.78, ws: 1.32, re: 2.85, ce: 3.48, rear: 'hatch', axles: [0.68, 3.0], wr: 0.29, cl: 0.15, nose: 0.62, weight: 8 },
  kompakt: { L: 4.26, half: 0.895, H: 1.46, belt: 0.93, hood: 1.05, ws: 1.72, re: 3.35, ce: 4.12, rear: 'hatch', axles: [0.86, 3.5], wr: 0.31, cl: 0.16, nose: 0.6, weight: 22 },
  limo: { L: 4.78, half: 0.915, H: 1.45, belt: 0.95, hood: 1.32, ws: 1.98, re: 3.15, ce: 3.88, rear: 'sedan', axles: [0.95, 3.8], wr: 0.32, cl: 0.15, nose: 0.6, weight: 15 },
  kombi: { L: 4.82, half: 0.915, H: 1.5, belt: 0.95, hood: 1.25, ws: 1.92, re: 4.5, ce: 4.74, rear: 'wagon', axles: [0.95, 3.75], wr: 0.32, cl: 0.16, nose: 0.6, weight: 18 },
  suv: { L: 4.62, half: 0.94, H: 1.68, belt: 1.08, hood: 1.12, ws: 1.78, re: 4.2, ce: 4.5, rear: 'wagon', axles: [0.92, 3.62], wr: 0.36, cl: 0.22, nose: 0.74, weight: 14 },
  // arch: Radius des Radlaufs (sonst wr + 0.07); beim flachen Sportwagen kleiner, sonst schaut das Radhaus vorne durch die Haube
  sport: { L: 4.5, half: 0.93, H: 1.27, belt: 0.82, hood: 1.62, ws: 2.25, re: 2.9, ce: 4.05, rear: 'hatch', axles: [1.12, 3.62], wr: 0.33, arch: 0.35, cl: 0.12, nose: 0.48, weight: 4 },
  transporter: { L: 5.9, half: 1.0, H: 2.5, belt: 1.2, hood: 0.78, ws: 1.42, re: 5.85, ce: 5.9, rear: 'box', cargo: 2.05, axles: [0.95, 4.6], wr: 0.36, cl: 0.2, nose: 0.78, weight: 8 },
  wohnmobil: { L: 7.0, half: 1.15, H: 3.0, belt: 1.3, hood: 0.8, ws: 1.45, re: 6.95, ce: 7.0, rear: 'box', cargo: 1.9, alkoven: true, axles: [1.0, 4.9], wr: 0.38, cl: 0.22, nose: 0.8, weight: 2 },
};

// Lackfarben [Farbe, Gewicht]: gut die Hälfte bleibt Silber, Weiß, Grau und Graphit wie auf einer echten Autobahn,
// dazwischen fröhliche Bonbon- und Pastelltöne (kein reines Schwarz: das säuft im Bild zu einem Klecks ab).
export const COLORS = [
  [0xc3c8ce, 16], [0x2b2e34, 11], [0xf2f3f0, 15], [0x6d747d, 12], [0x2f5fa8, 8], [0xc9372c, 7],
  [0x3f7f5f, 3], [0xd9c39a, 3], [0xf2c230, 3], [0xf08a2c, 2], [0x4aa3d8, 4],
  [0x8fd3c2, 3], [0xf6b7c9, 2], [0xb9a7e0, 2], [0xffe08a, 2], [0x7fc8e8, 2], [0xa8d672, 2], [0xe86a8a, 1], [0x35b3a8, 2],
];

// ---------------------------------------------------------------------------
// Aufschriften (data-aufschriften.js)

/** Plätze für Planen: So viele verschiedene Sattelzüge sind zugleich zu sehen (je zwei Leinwände, planeAuf). */
const PLANEN = 12;
// Beim Bau eines Wagens: eines der ersten 16 Kennzeichen (so viele gab es bis zum 22.12.2026; der Bau zieht weiter Zahl
// für Zahl wie damals, siehe BISHER). Im Verkehr bekommt er gleich darauf seine Aufschriften (neuBeschriften).
const KENNZEICHEN_BAU = KENNZEICHEN.slice(0, 16).map((k) => k.t);
// Anteil der Pkw mit Aufkleber auf der Heckscheibe und bis wohin er sich zeichnet (m; mit dem Zoom weiter): Auf 70 m ist
// er 13 Bildpunkte breit
const KLEBER = { anteil: 0.45, weit: 70 };
// Lackfarben, auf die der Aufkleber vom blauen Wagen passt
const BLAU = [0x2f5fa8, 0x4aa3d8, 0x7fc8e8];

// Was als Nächstes kommt: je Sorte ein Stapel, gemischt aus dem Bereich „beschriftung“ – alles kommt einmal dran, bevor
// sich etwas wiederholt
const WURF = zufall('beschriftung');
const NAECHSTE = {
  spedition: stapel(WURF, SPEDITIONEN),
  heckzeile: stapel(WURF, HECKZEILEN),
  transporter: stapel(WURF, TRANSPORTER),
  wohnmobil: stapel(WURF, WOHNMOBILE),
  aufkleber: stapel(WURF, AUFKLEBER),
  kennzeichen: stapel(WURF, KENNZEICHEN),
};

// ---------------------------------------------------------------------------
// Gemeinsame Materialien
/**
 * Lichter des Verkehrs: Rücklicht (Leuchtstärke bei klarem Himmel und bei Regen oder trübem Himmel), Bremslicht,
 * Blinker (Hz). Das Rücklicht ist immer an, so wie im echten Verkehr mit Tagfahrlicht hinten.
 */
export const LIGHTS = { tail: [0.3, 0.55], brake: 0.95, blinkHz: 1.45 };

/**
 * Fernform (models/autobau.js bauplan grob; Ausbaustufe „Stylized 3D“, Paket B2, seit Paket B7 aus demselben Bauplan wie
 * die Nahform): Weiter als ab Meter vom Auge zeichnet sich ein Fahrzeug als ein grobes Netz (Sattelzug: dazu die Plane
 * mit dem Heckportal). Die Schwelle wächst mit dem Zoom der Kamera wie die der Bäume (world/rowcull.js FORMEN). band:
 * Zwischen (1 − band) und (1 + band) mal der Schwelle bleibt die Form, wie sie ist – ein Wagen, der im gleichen Abstand
 * mitfährt, wechselt nicht hin und her. Polizei, Schwertransport und sein Begleitfahrzeug behalten immer die Nahform
 * (selten, mit eigenen Lichtern; nah ist auch ihr Wagen ein Netz).
 */
export const FERN = { ab: 200, band: 0.05 };

const TAN29 = Math.tan((29 * Math.PI) / 180);
/** Faktor der Schwelle für diese Kamera: 1 bis zum Blickwinkel der Fahrt (58°), darunter (Zoom) entsprechend mehr. */
export const fernZoom = (camera) => Math.max(1, camera.projectionMatrix.elements[5] * TAN29);

// Was eigene Netze über dem Lack bleibt (Kennzeichen, Blinker, Rücklichter des Schwertransports, Folie der Polizei),
// liegt wenige Millimeter darüber. Ab rund 130 m löst die Tiefe des Bilds das nicht mehr auf (bei 200 m noch rund
// 1 cm), dann gewänne der Lack und es flimmerte. Deshalb ein fester Tiefenversatz wie bei Schildern und Markierungen:
// ein paar Stufen der Tiefe nach vorn (AUF). Aus der Nähe sind das Tausendstel Millimeter.
const AUF = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };

let M = null;
function mats() {
  if (M) return M;
  // (bis Paket B7 auch Scheiben und Radhäuser der Pkw: so viele Zahlen wie diese beiden Materialien, siehe bisher)
  bisher(2 * NETZ);
  M = {
    // Ladung des Schwertransports (Farben je Ecke)
    detail: W.std({ vertexColors: true, roughness: 0.6, metalness: 0.15, ...AUF }),
    // reines Rot: das Rücklicht leuchtet immer (am Tag gut sichtbar, bei Regen und trübem Himmel kräftiger, siehe
    // setVehicleLights), das Bremslicht deutlich heller. Noch heller kippt es im Tonemapping (bis 09.12.2026 ACES,
    // seitdem AgX) nach Orange und sähe aus wie ein Blinker.
    tail: W.std({ color: 0x2a0505, emissive: 0xff0000, emissiveIntensity: LIGHTS.tail[0], roughness: 0.3, ...AUF }),
    brake: W.std({ color: 0x5a0a0a, emissive: 0xff0000, emissiveIntensity: LIGHTS.brake, roughness: 0.3, ...AUF }),
    blink: W.std({ color: 0x553300, emissive: 0xffa21a, emissiveIntensity: 3.0, roughness: 0.3, ...AUF }),
    blueOn: W.std({ color: 0x0a1a66, emissive: 0x2255ff, emissiveIntensity: 5, roughness: 0.3 }),
    blueOff: W.std({ color: 0x1a2a66, emissive: 0x0a1540, emissiveIntensity: 0.4, roughness: 0.3 }),
    // Kennzeichen, die nicht auf dem Blatt der Folien stehen (Polizei, Schwertransport), und die Planen je Platz
    plates: new Map(),
    planen: new Map(),
    // weicher Bodenschatten (bei Regen kräftiger, siehe setVehicleLights)
    ground: W.basic({ color: 0x000000, map: contactShadowTexture(), transparent: true, opacity: 0.5, depthWrite: false }),
  };
  return M;
}

// gelbe Rundumleuchten des Begleitfahrzeugs (an, aus)
let AMBER = null;
function amberMats() {
  if (!AMBER) {
    AMBER = {
      on: W.std({ color: 0x664400, emissive: 0xffaa10, emissiveIntensity: 5, roughness: 0.3 }),
      off: W.std({ color: 0x664a10, emissive: 0x402800, emissiveIntensity: 0.4, roughness: 0.3 }),
    };
  }
  return AMBER;
}

const groundGeos = new Map();
/** Bodenschatten-Fläche passend zur Grundfläche (lange Flächen unterteilt, damit sie der Erdkrümmung folgen). */
function groundGeometry(w, l) {
  const key = w.toFixed(2) + 'x' + l.toFixed(2);
  if (!groundGeos.has(key)) {
    const g = new THREE.PlaneGeometry(w, l, 1, Math.max(1, Math.ceil(l / 2.5)));
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.02, 0);
    groundGeos.set(key, g);
  }
  return groundGeos.get(key);
}

/** Material eines Kennzeichens: vom Blatt der Folien (models/aufschriften.js), sonst mit eigener Textur. */
function plateMaterial(text) {
  return ohneWurf(() => {
    const f = folie('k', text);
    if (f) return f;
    const m = mats();
    if (!m.plates.has(text)) m.plates.set(text, W.std({ map: plateTexture(text, true), roughness: 0.6, ...AUF }));
    return m.plates.get(text);
  });
}

/**
 * Lichter und Bodenschatten aller Fahrzeuge ans Wetter angleichen: dim 0 … 1 (Regen oder Wolken; je trüber, desto
 * kräftiger die Rücklichter), rainy: nasse Fahrbahn (der Bodenschatten wird kräftiger).
 */
export function setVehicleLights(dim, rainy) {
  const m = mats();
  const k = Math.min(1, Math.max(0, dim));
  m.tail.emissiveIntensity = LIGHTS.tail[0] + (LIGHTS.tail[1] - LIGHTS.tail[0]) * k;
  // die Rücklichter der Fernformen leuchten genauso (ihr Bremslicht ist wie das der Nahform fest)
  for (const ruck of fernRuecklichter()) ruck.emissiveIntensity = m.tail.emissiveIntensity;
  m.ground.opacity = rainy ? 0.78 : 0.5;
}
// ---------------------------------------------------------------------------
// Zufallsfolge wie vor Paket B7
//
// Das Spiel zieht seine Zufallszahlen aus einer Folge mit Saat, und three.js zieht aus derselben Folge für jedes neue
// Netz, jede Geometrie, jedes Material und jede Textur vier Zahlen (die Kennung). Bis Paket B7 bestand ein Pkw nah aus
// acht Netzen mit eigener Geometrie und eigenem Lack-Material, seitdem aus einem Netz des Bauplans (models/autobau.js).
// Damit der Verkehr (Wagenfarben, Kennzeichen, Firmen, Takt der Blinker) und alles, was danach würfelt, Zahl für Zahl
// so bleibt wie vorher, entsteht das Neue ohne Wurf (ohneWurf), und an der Stelle des Alten werden so viele Zahlen
// gezogen, wie das Alte gezogen hat: je Netz vier (bisher), je Geometrie eines Typs und je Lackfarbe nur beim ersten
// Mal (bisherEinmal), so wie die alten Zwischenspeicher. Gezählt auf main 98c16c9; tools/fernverkehr-test.mjs hält die
// Summen gegen den Stand vor Paket B2 fest.
const BISHER = {
  // Geometrie eines Pkw-Typs (Karosserie, Glas, Details, Radhäuser, Leuchten, Blinker, Kennzeichen)
  auto: { klein: 316, kompakt: 316, limo: 316, kombi: 316, suv: 316, sport: 316, transporter: 328, wohnmobil: 328 },
  // Geometrie des Sattelzugs (Fahrerhaus und Fahrgestell, Leuchten, Blinker)
  lkw: 228,
  // Lackierung der Polizei als Textur, die Folie mit dem Schriftzug
  polizeiLack: 8,
  polizeiFolie: 24,
  // ein Lack-Material
  lack: 4,
  // Textur und Material eines Kennzeichens (seit dem 22.12.2026 ein gemeinsames Blatt, models/aufschriften.js folien)
  kennzeichen: 12,
};
const schonGezogen = new Set();
/** n Zahlen ziehen, wie es das Alte an dieser Stelle getan hat (je Netz vier). */
function bisher(n) {
  for (let i = 0; i < n; i++) Math.random();
}
/** Wie bisher, aber je Schlüssel nur beim ersten Mal (der alte Zwischenspeicher zog nur, wenn er etwas neu baute). */
function bisherEinmal(key, n) {
  if (schonGezogen.has(key)) return;
  schonGezogen.add(key);
  bisher(n);
}
const NETZ = 4;
/** Material des Kennzeichens beim Bau eines Wagens: Das erste mit diesem Text brauchte eine Textur und ein Material. */
function ersteTafel(text) {
  bisherEinmal('kennzeichen:' + text, BISHER.kennzeichen);
  return plateMaterial(text);
}

// ---------------------------------------------------------------------------
// Geometrie pro Typ (einmal gebaut, von allen Fahrzeugen geteilt)
const geoCache = new Map();

/** Lackfarbe der Polizei (Silber; die Flanken tragen das Blau und den Neonstreifen der Palette). */
const POLIZEI_LACK = 0xd9dde2;

/** Fern- und Nahform eines Typs (models/autobau.js). Immer in ohneWurf aufrufen. */
function netzVon(key) {
  if (key === 'lkw') return lkwNetz(TRUCK_L, truckGeometry().raeder);
  if (key === 'polizei') return pkwNetz('polizei', CAR_TYPES.kombi, { polizei: true });
  return pkwNetz(key, CAR_TYPES[key]);
}

/**
 * Blau- oder Gelblicht auf dem Dach (zwei Hälften, die abwechselnd leuchten): mittig zwischen Front- und Heckscheibe,
 * die Unterkante auf dem Dach. In ohneWurf aufrufen.
 */
function dachbalken(key) {
  const ck = 'balken:' + key;
  if (geoCache.has(ck)) return geoCache.get(ck);
  const b = netzVon(key).bauplan;
  const u = (b.ws + b.re) / 2;
  const y = b.dach(u) + 0.005;
  const g = [-1, 1].map((s) => boxAt(0.42, 0.09, 0.22, s * 0.22, y + 0.045, u - b.L / 2));
  geoCache.set(ck, g);
  return g;
}

/** Die Folie „POLIZEI / Gifhorn“ (Schrift auf durchsichtigem Grund), eine für alle Streifenwagen. In ohneWurf aufrufen. */
let policeFolie = null;
function polizeiFolie() {
  if (policeFolie) return policeFolie;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 118px Arial, sans-serif';
  ctx.fillText('POLIZEI', 512, 84);
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText('Gifhorn', 512, 166);
  const tex = schriftTextur(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  policeFolie = W.std({ map: tex, transparent: true, depthWrite: false, roughness: 0.4, ...AUF });
  return policeFolie;
}

/**
 * Ein winziges Dreieck mit dieser Folie zum Übersetzen beim Laden (main/aufwaermen.js): Kein anderes Material der Welt
 * ist durchscheinend, mit Bild und nur von vorn zu sehen, sein Programm entstand darum erst mit dem ersten Streifenwagen
 * im Bild, und das Bild stockte (Code-Audit 11 R65-A6, 23.12.2026). In ohneWurf aufrufen.
 */
export function polizeiMuster() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0, 0.01], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  return new THREE.Mesh(g, polizeiFolie());
}

/**
 * Der Schriftzug auf beiden Flanken des Polizei-Kombis: ein Streifen dicht vor der Flanke (über ihre Kante bei 70 % der
 * Höhe geknickt wie sie), zwischen den Radläufen. In ohneWurf aufrufen.
 */
let policeDecal = null;
function policeDecals() {
  if (policeDecal) return policeDecal;
  const mat = polizeiFolie();
  const b = netzVon('polizei').bauplan;
  const [u0, u1] = [1.62, 3.22];
  // Querschnitt in der Mitte der Folie: Punkte 4 (unten an der Flanke), 5 (Kante), 6 (Schulter); x je Höhe y
  const ring = b.ringe.reduce((best, r) => (Math.abs(r.u - (u0 + u1) / 2) < Math.abs(best.u - (u0 + u1) / 2) ? r : best));
  const [p4, p5, p6] = [4, 5, 6].map((j) => ring.pts[j]);
  const xBei = (y) => (y <= p5[1] ? lerp(p4[0], p5[0], (y - p4[1]) / (p5[1] - p4[1])) : lerp(p5[0], p6[0], (y - p5[1]) / (p6[1] - p5[1])));
  const ys = [0.47, p5[1], 0.8];
  const pos = [];
  const uv = [];
  const idx = [];
  for (const s of [-1, 1]) {
    const basis = pos.length / 3;
    for (const y of ys) {
      for (const u of [u0, u1]) {
        pos.push(s * (xBei(y) + 0.004), y, u - b.L / 2);
        // von außen lesbar: rechts läuft die Schrift zum Bug hin, links zum Heck
        const t = (u - u0) / (u1 - u0);
        uv.push(s > 0 ? 1 - t : t, (y - ys[0]) / (ys[2] - ys[0]));
      }
    }
    for (let r = 0; r < 2; r++) {
      const a = basis + r * 2;
      if (s > 0) idx.push(a, a + 3, a + 1, a, a + 2, a + 3);
      else idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  policeDecal = { mat, geo };
  return policeDecal;
}

// ---------------------------------------------------------------------------
// Sattelzug
const TRUCK_L = 16.5;
/**
 * Was vom Sattelzug nicht im Netz des Bauplans steckt (models/autobau.js lkwNetz): die Plane, die Blinker, das
 * Kennzeichen am Auflieger-Rahmen und die Lage der Räder. In ohneWurf aufrufen.
 */
function truckGeometry() {
  if (geoCache.has('lkw')) return geoCache.get('lkw');
  const z = (u) => u - TRUCK_L / 2;
  const raeder = [[1.35, 0.52, 0.32], [4.9, 0.52, 0.55], [13.3, 0.48, 0.5], [14.6, 0.48, 0.5], [15.9, 0.48, 0.5]];

  // Plane: ein Quader mit drei Gruppen statt der sechs eines BoxGeometry (je Gruppe ein Zeichenaufruf in jedem
  // Durchgang): beide Seiten (Firmenschrift), dann Dach, Boden und Stirnwand (einfarbig), dann das Heckportal –
  // trailerMaterials liefert die Materialien in dieser Reihenfolge. Die Dreiecke sind dieselben, nur umsortiert.
  const trailerGeo = new THREE.BoxGeometry(2.55, 2.75, 13.6);
  trailerGeo.translate(0, 2.65, z(9.7));
  const quaderIndex = Array.from(trailerGeo.index.array); // Reihenfolge der Seiten: +x, −x, +y, −y, +z (Heck), −z
  trailerGeo.setIndex(seiten(quaderIndex, [0, 1, 2, 3, 5, 4]));
  trailerGeo.clearGroups();
  trailerGeo.addGroup(0, 12, 0);
  trailerGeo.addGroup(12, 18, 1);
  trailerGeo.addGroup(30, 6, 2);
  const blinkGeo = (s) => mergeGeometries([
    boxAt(0.14, 0.12, 0.05, s * 1.17, 1.05, z(16.5) + 0.025),
    boxAt(0.12, 0.1, 0.05, s * 1.05, 1.25, z(0) - 0.02),
    boxAt(0.04, 0.08, 0.16, s * 1.27, 1.25, z(1.9)),
  ]);
  const plateGeo = new THREE.PlaneGeometry(0.52, 0.112);
  plateGeo.translate(0, 1.12, z(16.5) + 0.03); // am Auflieger-Rahmen (nicht in der Luft zwischen den Rädern)
  const g = { trailerGeo, blinkL: blinkGeo(-1), blinkR: blinkGeo(1), plateGeo, raeder, quaderIndex };
  geoCache.set('lkw', g);
  return g;
}

/** Plane des Sattelzugs für die Ferne (zwei Gruppen: Seiten samt Dach und Stirnwand, Heckportal). In ohneWurf aufrufen. */
function planeFernGeometry() {
  if (!geoCache.has('plane')) {
    const g = truckGeometry();
    geoCache.set('plane', planeFern(g.trailerGeo, g.quaderIndex));
  }
  return geoCache.get('plane');
}

/**
 * Schwertransport „Brunnen auf Reisen“ (world/traffic.js schwertransport): die Zugmaschine des Sattelzugs mit einem
 * flachen Tieflader, darauf ein ganzer Brunnen aus Sandstein (Becken, Säule, Schale, Wasser) der Firma Brunnenbau
 * Schönnbrun, hinten die rot-weißen Warntafeln der Überbreite. Breiter als eine Spur ist er nicht ganz (SCHWER_W).
 */
export const SCHWER_W = 3.0;
function schwerGeometry() {
  if (geoCache.has('schwer')) return geoCache.get('schwer');
  const z = (u) => u - TRUCK_L / 2;
  const parts = [];
  // Tieflader: flache Ladefläche mit gelbem Rand. Räder, Achsen und Fahrgestell bringt das Netz des Sattelzugs mit
  // (models/autobau.js lkwNetz). Bis zum 17.12.2026 standen hier noch sechs eigene Reifen ohne Felge aus der Zeit vor
  // dem Bauplan: Seit Paket B7 steckten sie halb in den Rädern des Netzes (beim Fahrgestell des Sattelzugs gefunden).
  parts.push(colorize(boxAt(SCHWER_W, 0.22, 13.4, 0, 1.08, z(9.8)), 0x3b3d42));
  for (const s of [-1, 1]) parts.push(colorize(boxAt(0.08, 0.3, 13.4, s * (SCHWER_W / 2 - 0.04), 1.2, z(9.8)), 0xf2c230));
  // der Brunnen: achteckiges Becken, Säule, Schale, Kugel obenauf
  const stone = 0xc9b48e;
  const basin = new THREE.CylinderGeometry(1.42, 1.5, 0.85, 8);
  basin.translate(0, 1.19 + 0.425, z(9.6));
  parts.push(colorize(basin, stone));
  const rim = new THREE.CylinderGeometry(1.5, 1.5, 0.1, 8);
  rim.translate(0, 1.19 + 0.88, z(9.6));
  parts.push(colorize(rim, 0xd9c6a0));
  const col = new THREE.CylinderGeometry(0.22, 0.28, 1.5, 10);
  col.translate(0, 2.0 + 0.75, z(9.6));
  parts.push(colorize(col, stone));
  const bowl = new THREE.CylinderGeometry(0.72, 0.38, 0.32, 12);
  bowl.translate(0, 3.5 + 0.16, z(9.6));
  parts.push(colorize(bowl, 0xd9c6a0));
  const knob = new THREE.SphereGeometry(0.16, 10, 8);
  knob.translate(0, 3.95, z(9.6));
  parts.push(colorize(knob, stone));
  // Wasser im Becken und in der Schale
  const water = new THREE.CylinderGeometry(1.34, 1.34, 0.04, 8);
  water.translate(0, 1.19 + 0.78, z(9.6));
  parts.push(colorize(water, 0x6fb8e8));
  const water2 = new THREE.CylinderGeometry(0.64, 0.64, 0.04, 12);
  water2.translate(0, 3.78, z(9.6));
  parts.push(colorize(water2, 0x6fb8e8));
  // Spanngurte über das Becken
  for (const du of [-0.9, 0.9]) parts.push(colorize(boxAt(SCHWER_W - 0.1, 0.05, 0.12, 0, 2.06, z(9.6 + du)), 0xe8661c));
  // Holzklötze unter dem Becken
  for (const du of [-1.1, 1.1]) parts.push(colorize(boxAt(2.2, 0.14, 0.3, 0, 1.19, z(9.6 + du)), 0x8a5a2b));
  // hinten: Warntafeln der Überbreite (rot-weiß), Leuchten
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) parts.push(colorize(boxAt(0.42, 0.12, 0.04, s * (SCHWER_W / 2 - 0.25), 1.35 + i * 0.12, z(16.5) + 0.02), i % 2 ? 0xffffff : 0xd0202a));
  }
  parts.push(colorize(boxAt(SCHWER_W, 0.15, 0.12, 0, 0.6, z(16.45)), 0x9aa0a6)); // Unterfahrschutz
  const cargoGeo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  const tailGeo = mergeGeometries([boxAt(0.4, 0.14, 0.05, -1.0, 1.0, z(16.5) + 0.03), boxAt(0.4, 0.14, 0.05, 1.0, 1.0, z(16.5) + 0.03)]);
  const g = { cargoGeo, tailGeo };
  geoCache.set('schwer', g);
  return g;
}

/**
 * Die Plane auf einem Platz (0 … PLANEN − 1), beim ersten Mal mit der Firma dieser Nummer: { seite, heck (Leinwände),
 * mats (Materialien in der Reihenfolge der Gruppen der Plane, truckGeometry: Seiten, einfarbige Flächen, Heckportal),
 * fern (für die Fernform, planeFern: Seiten, Heckportal samt Dach und Stirnwand), firma, nutzer (Lkw mit dieser Plane) }.
 * Mit 'fest:' + Nummer (Prüfbilder und Prüfstände: new Vehicle('lkw', { company })) bleibt die Firma dieselbe.
 */
function planeAuf(platz) {
  const m = mats();
  if (!m.planen.has(platz)) {
    const nr = typeof platz === 'number' ? platz : +platz.slice(5);
    const firma = SPEDITIONEN[nr];
    if (!firma) throw new Error('vehicles.js: keine Spedition Nummer ' + nr);
    const leinwand = ({ w, h }) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    };
    const seite = leinwand(PLANE_PX);
    const heck = leinwand(HECK_PX);
    zeichnePlane(seite.getContext('2d'), firma);
    zeichneHeck(heck.getContext('2d'), firma, HECKZEILEN[nr % HECKZEILEN.length].t);
    const side = W.std({ map: schriftTextur(leinwandTextur(seite)), roughness: 0.7 });
    const rear = W.std({ map: schriftTextur(leinwandTextur(heck)), roughness: 0.7 });
    const plain = W.std({ color: new THREE.Color(firma.bg), roughness: 0.75 });
    m.planen.set(platz, { seite, heck, mats: [side, plain, rear], fern: [side, rear], firma, zeile: null, nutzer: new Set() });
  }
  return m.planen.get(platz);
}

// Planen mit neuer Firma, die noch zu zeichnen sind (Vehicle.neuePlane)
const wartend = [];
/**
 * Höchstens eine wartende Plane zeichnen: einmal je Schritt des Verkehrs (world/traffic.js und world/xxl/gegenverkehr.js
 * update). Seite und Heck kosten zusammen ein bis drei Millisekunden, und wo die Autobahn beginnt, kommen sechs Lkw im
 * selben Bild dazu. Ein neuer Lkw steht weit weg: Die paar Bilder mit der alten Plane sieht niemand.
 */
export function planenZeichnen() {
  const p = wartend.shift();
  if (!p) return;
  zeichnePlane(p.seite.getContext('2d'), p.firma);
  zeichneHeck(p.heck.getContext('2d'), p.firma, p.zeile);
  p.mats[1].color.set(p.firma.bg);
  schriftNeu(p.mats[0].map);
  schriftNeu(p.mats[2].map);
}

/** Tafel (Transporter, Wohnmobil) oder Aufkleber (Pkw) eines Typs: die Fläche dafür. In ohneWurf aufrufen. */
function folienNetz(typeKey) {
  const ck = 'folie:' + typeKey;
  if (!geoCache.has(ck)) {
    const b = netzVon(typeKey).bauplan;
    geoCache.set(ck, b.box ? tafelNetz(b, typeKey) : aufkleberNetz(b));
  }
  return geoCache.get(ck);
}

// ---------------------------------------------------------------------------
export class Vehicle {
  constructor(kind, { color, plate, company } = {}) {
    const m = mats();
    this.kind = kind;
    this.group = new THREE.Group();
    this.brake = false;
    // Formen: die Netze der Nahform (ohne die Blinker), die der Fernform (Polizei, Schwertransport und Begleitfahrzeug
    // haben keine) und welche gerade gilt
    this.nah = null;
    this.fern = null;
    this.fernMats = null;
    this.istFern = false;
    this.formNeu = true;
    this.blinkDir = 0;
    // jeder Blinker hat seinen eigenen Takt (sonst blinkt die ganze Autobahn im Gleichschritt)
    this.blinkPhase = Math.random();
    this.police = kind === 'polizei';
    // Begleitfahrzeug des Schwertransports: ein Transporter mit gelber Rundumleuchte und Warnblinker
    const typeKey = kind === 'polizei' ? 'kombi' : kind === 'begleit' ? 'transporter' : kind;
    // Netze in der Lackfarbe aus der Palette (models/fernform.js fernMaterialien): nah der Bauplan, fern seine grobe Stufe
    const netze = (key, farbe, mitFern) => ohneWurf(() => {
      // (Lackfarbe 0xrrggbb, in der die Palette gelesen wird)
      this.farbe = farbe;
      this.fernMats = fernMaterialien(farbe, [m.tail.emissiveIntensity, LIGHTS.brake]);
      const n = netzVon(key);
      this.koerper = new THREE.Mesh(n.geo, this.fernMats[0]);
      this.koerper.castShadow = true;
      if (mitFern) {
        this.fern = [new THREE.Mesh(n.fern, this.fernMats[0])];
        if (key === 'lkw') this.fern.push(new THREE.Mesh(planeFernGeometry(), planeAuf(this.platz).fern));
      }
      return n;
    });
    if (kind === 'schwer') {
      // Zugmaschine wie beim Sattelzug, dahinter der Tieflader mit dem Brunnen (schwerGeometry)
      bisherEinmal('lkw', BISHER.lkw);
      const sg = schwerGeometry();
      this.length = TRUCK_L;
      this.width = SCHWER_W;
      this.height = 4.0;
      bisherEinmal('lack:' + 0x1d5fa8, BISHER.lack);
      netze('lkw', 0x1d5fa8, false);
      const g = ohneWurf(truckGeometry);
      ohneWurf(() => {
        this.cargo = new THREE.Mesh(sg.cargoGeo, m.detail);
        this.tail = new THREE.Mesh(sg.tailGeo, m.tail);
        this.blinkL = new THREE.Mesh(g.blinkL, m.blink);
        this.blinkR = new THREE.Mesh(g.blinkR, m.blink);
      });
      // (bis Paket B7: Fahrerhaus, Details, Ladung, Rücklichter, zwei Blinker)
      bisher(6 * NETZ);
      this.plate = new THREE.Mesh(g.plateGeo, ersteTafel('FD-BR 1887'));
      this.group.add(this.koerper, this.cargo, this.tail, this.blinkL, this.blinkR, this.plate);
      this.cargo.castShadow = true;
    } else if (kind === 'lkw') {
      bisherEinmal('lkw', BISHER.lkw);
      this.length = TRUCK_L;
      this.width = 2.55;
      this.height = 4.0;
      const cabColor = color ?? pick([0xf4f4f1, 0xd24a3a, 0x3f7fc4, 0xf2c230, 0x3a3f47, 0x4f9a6a, 0xdfe3e6, 0xf08a2c, 0x35b3a8]);
      bisherEinmal('lack:' + cabColor, BISHER.lack);
      // (bis Paket B7: Fahrerhaus und Details)
      bisher(2 * NETZ);
      // Platz seiner Plane (planeAuf); company: eine bestimmte Firma, die bleibt
      this.platz = company === undefined ? Math.floor(Math.random() * PLANEN) : 'fest:' + company;
      const plane = company === undefined ? planeAuf(this.platz) : ohneWurf(() => planeAuf(this.platz));
      plane.nutzer.add(this);
      this.company = plane.firma.n;
      netze('lkw', cabColor, true);
      const g = ohneWurf(truckGeometry);
      ohneWurf(() => {
        this.trailer = new THREE.Mesh(g.trailerGeo, plane.mats);
        this.blinkL = new THREE.Mesh(g.blinkL, m.blink);
        this.blinkR = new THREE.Mesh(g.blinkR, m.blink);
      });
      // (bis Paket B7: Plane, Rücklichter, zwei Blinker)
      bisher(4 * NETZ);
      this.plate = new THREE.Mesh(g.plateGeo, ersteTafel(plate ?? pick(KENNZEICHEN_BAU)));
      this.group.add(this.koerper, this.trailer, this.blinkL, this.blinkR, this.plate);
      this.trailer.castShadow = true;
      this.nah = [this.koerper, this.trailer, this.plate];
    } else {
      bisherEinmal('auto:' + typeKey, BISHER.auto[typeKey]);
      const p = CAR_TYPES[typeKey];
      this.length = p.L;
      this.width = p.half * 2 + 0.12;
      this.height = p.H;
      let farbe = 0xf4f4f0;
      if (this.police) {
        bisherEinmal('polizeiLack', BISHER.polizeiLack);
        bisherEinmal('lack:polizei', BISHER.lack);
        farbe = POLIZEI_LACK;
      } else if (kind === 'wohnmobil' || kind === 'begleit') bisherEinmal('lack:' + farbe, BISHER.lack);
      else {
        farbe = color ?? weightedPick(COLORS, (c) => c[1])[0];
        bisherEinmal('lack:' + farbe, BISHER.lack);
      }
      const n = netze(this.police ? 'polizei' : typeKey, farbe, kind === typeKey);
      ohneWurf(() => {
        this.blinkL = new THREE.Mesh(n.blinkL, m.blink);
        this.blinkR = new THREE.Mesh(n.blinkR, m.blink);
      });
      // (bis Paket B7: Karosserie, Scheiben, Details, Radhäuser, Rücklichter, zwei Blinker)
      bisher(7 * NETZ);
      this.plate = new THREE.Mesh(n.plate, ersteTafel(plate ?? (this.police ? 'GF-3333' : pick(KENNZEICHEN_BAU))));
      this.group.add(this.koerper, this.blinkL, this.blinkR, this.plate);
      this.nah = [this.koerper, this.plate];
      if (kind === typeKey) {
        // Tafel des Transporters und des Wohnmobils oder Aufkleber auf der Heckscheibe: leer, bis der Wagen in den
        // Verkehr kommt (neuBeschriften)
        ohneWurf(() => {
          const o = new THREE.Mesh(folienNetz(typeKey), this.plate.material);
          o.visible = false;
          if (p.rear === 'box') this.tafel = o;
          else this.kleber = o;
          this.group.add(o);
        });
      }
      if (kind === 'begleit') {
        this.amber = ohneWurf(() => dachbalken(typeKey)).map((geo) => new THREE.Mesh(geo, amberMats().off));
        this.group.add(...this.amber);
      }
      if (this.police) {
        this.bar = ohneWurf(() => dachbalken('polizei')).map((geo) => new THREE.Mesh(geo, m.blueOff));
        this.group.add(...this.bar);
        bisherEinmal('auto:kombi', BISHER.auto.kombi);
        bisherEinmal('polizeiFolie', BISHER.polizeiFolie);
        const d = ohneWurf(policeDecals);
        this.group.add(new THREE.Mesh(d.geo, d.mat));
      }
    }
    if (this.fern) {
      for (const o of this.fern) {
        o.visible = false;
        this.group.add(o);
      }
    }
    this.blinkL.visible = false;
    this.blinkR.visible = false;
    // Bodenschatten (Lkw: über Zugmaschine und Auflieger), rundum gut 40 cm breiter als der Wagen: Dort läuft er weich
    // aus. (22.12.2026: Bei 10 cm verschwand er unter dem Wagen, und der schwebte im Schatten und bei Regen.)
    this.ground = new THREE.Mesh(groundGeometry(this.width + 0.85, this.length + 1), m.ground);
    this.ground.renderOrder = -1;
    this.group.add(this.ground);
    if (this.nah) this.nah.push(this.ground);
  }

  /**
   * Fern- oder Nahform zeigen. Die Fernform wirft keinen Schatten (so weit reicht die Schattenkarte der Sonne nicht)
   * und hat keinen Bodenschatten.
   */
  setFern(fern) {
    const an = fern && !!this.fern;
    if (an === this.istFern) return;
    this.istFern = an;
    for (const o of this.nah) o.visible = !an;
    for (const o of this.fern) o.visible = an;
  }

  /**
   * Form nach dem Abstand d (m) zum Auge wählen (FERN), zoom: Faktor der Schwelle (fernZoom). Ein frisch eingesetztes
   * Fahrzeug (formNeu, vom Verkehr gesetzt) nimmt die Form seiner Seite der Schwelle, danach gilt das Band.
   */
  formNach(d, zoom = 1) {
    if (!this.fern) return;
    if (this.kleber) this.kleber.visible = this.beklebt && d < KLEBER.weit * zoom;
    const ab = FERN.ab * zoom;
    if (this.formNeu) {
      this.formNeu = false;
      this.setFern(d > ab);
    } else if (d > ab * (1 + FERN.band)) this.setFern(true);
    else if (d < ab * (1 - FERN.band)) this.setFern(false);
  }

  /**
   * Neue Aufschriften, wenn der Wagen in den Verkehr kommt (world/traffic.js und world/xxl/gegenverkehr.js acquire):
   * Kennzeichen, dazu Plane und Heckportal des Sattelzugs, Tafel des Transporters (in der Farbe der Firma) oder des
   * Wohnmobils, Aufkleber auf fast jeder zweiten Heckscheibe. Polizei, Schwertransport und sein Begleitfahrzeug behalten
   * ihre. Gewürfelt im eigenen Bereich „beschriftung“ (zufall.js).
   */
  neuBeschriften() {
    if (!this.fern) return;
    if (this.trailer) this.neuePlane();
    let platte = null;
    if (this.tafel) {
      const t = this.kind === 'transporter' ? NAECHSTE.transporter() : NAECHSTE.wohnmobil();
      platte = t.platte ?? null;
      this.beschrifte({ tafel: t });
    }
    platte ??= NAECHSTE.kennzeichen().t;
    this.beschrifte({ kennzeichen: platte });
    if (this.kleber) {
      const passt = (a) => !a.nur || (a.nur === 'blau' ? BLAU.includes(this.farbe) : platte.startsWith(a.nur));
      this.beschrifte({ aufkleber: WURF.chance(KLEBER.anteil) ? NAECHSTE.aufkleber(passt) : null });
    }
  }

  /**
   * Bestimmte Aufschriften setzen (Einträge aus data-aufschriften.js): kennzeichen (Text), tafel (TRANSPORTER oder
   * WOHNMOBILE), aufkleber (AUFKLEBER; null: keiner). Auch für Prüfbilder.
   */
  beschrifte({ kennzeichen, tafel, aufkleber }) {
    if (kennzeichen) this.plate.material = plateMaterial(kennzeichen);
    if (tafel) {
      this.tafel.material = ohneWurf(() => (tafel.n ? folie('t', tafel.n) : folie('w', tafel.t)));
      this.tafel.visible = true;
      if (tafel.lack !== undefined) this.lackiere(tafel.lack);
      this.company = tafel.n;
    }
    if (aufkleber !== undefined) {
      this.beklebt = !!aufkleber;
      this.kleber.visible = this.beklebt;
      if (aufkleber) this.kleber.material = ohneWurf(() => folie('a', aufkleber.t));
    }
  }

  /**
   * Plane und Heckportal des Sattelzugs neu beschreiben, mit der nächsten Firma und einer Heckzeile (gezeichnet in den
   * nächsten Bildern, planenZeichnen). Trägt noch ein anderer Lkw im Verkehr seine Plane, zieht er auf einen freien Platz
   * um; ist keiner frei (mehr als PLANEN Lkw zugleich), behält er sie.
   */
  neuePlane() {
    if (typeof this.platz !== 'number') return;
    const frei = (k) => ![...planeAuf(k).nutzer].some((v) => v !== this && v.inUse);
    let platz = this.platz;
    if (!frei(platz)) platz = Array.from({ length: PLANEN }, (_, k) => k).find(frei) ?? -1;
    if (platz < 0) {
      // (auf der geteilten Plane steht inzwischen womöglich die Firma des anderen)
      this.company = planeAuf(this.platz).firma.n;
      return;
    }
    const p = planeAuf(platz);
    if (platz !== this.platz) {
      planeAuf(this.platz).nutzer.delete(this);
      p.nutzer.add(this);
      this.platz = platz;
      this.trailer.material = p.mats;
      this.fern[1].material = p.fern;
    }
    // (nie eine Firma, die gerade auf einem anderen Lkw unterwegs ist)
    const unterwegs = new Set([...mats().planen.values()].filter((q) => q !== p && [...q.nutzer].some((v) => v.inUse)).map((q) => q.firma));
    p.firma = NAECHSTE.spedition((f) => !unterwegs.has(f));
    p.zeile = NAECHSTE.heckzeile().t;
    this.company = p.firma.n;
    if (!wartend.includes(p)) wartend.push(p);
  }

  /** Andere Lackfarbe (0xrrggbb): Die Transporter fahren in der Farbe ihrer Firma. */
  lackiere(farbe) {
    if (farbe === this.farbe) return;
    const neu = ohneWurf(() => fernMaterialien(farbe, [mats().tail.emissiveIntensity, LIGHTS.brake]));
    if (!neu) return;
    this.farbe = farbe;
    this.fernMats = neu;
    const mat = neu[this.brake ? 1 : 0];
    this.koerper.material = mat;
    if (this.fern) this.fern[0].material = mat;
  }

  /** Laufschrift-Anzeige in der Heckscheibe des Polizeiautos. */
  setPoliceText(text) {
    if (!this.police) return;
    if (!this.display) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 96;
      this.displayCanvas = c;
      // angemeldet wie jede Leinwand mit Schrift in der Welt (schrift.js: im Linksverkehr richtig herum); nach jedem
      // Beschreiben unten schriftNeu (Audit 9, Befund RD4, 16.12.2026)
      this.displayTex = schriftTextur(new THREE.CanvasTexture(c));
      this.displayTex.colorSpace = THREE.SRGBColorSpace;
      const mat = W.basic({ map: this.displayTex, toneMapped: false });
      this.display = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.17), mat);
      // liegt auf der schrägen Heckscheibe (nicht frei in der Luft dahinter): in ihrer Mitte, 1 cm davor, so geneigt
      // wie sie (models/autobau.js bauplan: Dachlinie, in der Wagenmitte um die Wölbung der Kabine höher). kipp ist
      // der Winkel der Scheiben-Normalen über der Waagerechten; um ihn kippt die Anzeige aus der Senkrechten.
      // (Audit 9, Befund RD3, 16.12.2026: Seit B7 (12.12.2026) drehte sie um π/2 − kipp, lag 28° flacher als die
      // Scheibe und steckte mit der oberen Hälfte der Schrift darin; geprüft in tools/autobau-test.mjs, Abschnitt 5.)
      const b = netzVon('polizei').bauplan;
      const u = lerp(b.re, b.ce, 0.5);
      const steig = (b.dach(u + 0.02) - b.dach(u - 0.02)) / 0.04;
      const kipp = Math.atan2(1, -steig);
      const heck = b.kab[b.kab.length - 1];
      const woelbung = heck.pts[heck.pts.length - 1][1] - heck.yt;
      this.display.position.set(0, b.dach(u) + woelbung + 0.01 * Math.sin(kipp), u - b.L / 2 + 0.01 * Math.cos(kipp));
      this.display.rotation.x = -kipp;
      this.group.add(this.display);
    }
    const ctx = this.displayCanvas.getContext('2d');
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#ffb21a';
    ctx.font = 'bold 54px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const t = (text || 'POLIZEI GIFHORN').toUpperCase();
    let size = 54;
    while (ctx.measureText(t).width > 490 && size > 20) {
      size -= 4;
      ctx.font = `bold ${size}px "Courier New", monospace`;
    }
    ctx.fillText(t, 256, 50);
    schriftNeu(this.displayTex);
  }

  setBrake(b) {
    if (b === this.brake) return;
    this.brake = b;
    const mat = this.fernMats[b ? 1 : 0];
    this.koerper.material = mat;
    if (this.fern) this.fern[0].material = mat;
    if (this.tail) this.tail.material = b ? mats().brake : mats().tail;
  }

  setBlink(dir) {
    this.blinkDir = dir;
    if (!dir) {
      this.blinkL.visible = false;
      this.blinkR.visible = false;
    }
  }

  /** @param {number} t Zeit in s; @param {boolean} sirens Blaulicht an */
  updateLights(t, sirens = false) {
    const on = Math.sin((t * LIGHTS.blinkHz + this.blinkPhase) * Math.PI * 2) > 0;
    if (this.blinkDir) {
      // (2: Warnblinker, beide Seiten)
      this.blinkL.visible = (this.blinkDir < 0 || this.blinkDir === 2) && on;
      this.blinkR.visible = this.blinkDir > 0 && on;
    }
    if (this.amber) {
      const a = amberMats();
      const ph = Math.floor(t * 5) % 2;
      this.amber[0].material = ph ? a.on : a.off;
      this.amber[1].material = ph ? a.off : a.on;
    }
    if (this.bar) {
      const m = mats();
      const ph = Math.floor(t * 7) % 4;
      this.bar[0].material = sirens && (ph === 0 || ph === 2) ? m.blueOn : m.blueOff;
      this.bar[1].material = sirens && (ph === 1 || ph === 3) ? m.blueOn : m.blueOff;
    }
  }
}

/** Zufälliger Fahrzeugtyp; Lkw nur, wenn erlaubt. */
export function randomKind(allowTruck = true, truckShare = 0.18) {
  if (allowTruck && Math.random() < truckShare) return 'lkw';
  const keys = Object.keys(CAR_TYPES);
  return weightedPick(keys, (k) => CAR_TYPES[k].weight);
}
/** Baut alle Geometrien vorab (verhindert Ruckler beim ersten Auftauchen). */
export function prewarmVehicles() {
  // (bis Paket B7 baute das die alten Geometrien der Pkw, des Sattelzugs und der Polizei: so viele Zahlen wie sie)
  for (const k of Object.keys(CAR_TYPES)) bisherEinmal('auto:' + k, BISHER.auto[k]);
  bisherEinmal('lkw', BISHER.lkw);
  for (let i = 0; i < PLANEN; i++) planeAuf(i);
  bisherEinmal('polizeiLack', BISHER.polizeiLack);
  bisherEinmal('polizeiFolie', BISHER.polizeiFolie);
  ohneWurf(() => {
    for (const k of [...Object.keys(CAR_TYPES), 'lkw', 'polizei']) netzVon(k);
    dachbalken('polizei');
    dachbalken('transporter');
    policeDecals();
    planeFernGeometry();
    // die Aufschriften: das Blatt der Folien mit allen Materialien, die Flächen dafür, die Farben der Transporter
    folien();
    for (const k of Object.keys(CAR_TYPES)) folienNetz(k);
    for (const t of TRANSPORTER) fernMaterialien(t.lack, [mats().tail.emissiveIntensity, LIGHTS.brake]);
  });
}

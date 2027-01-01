// Verkehrsteilnehmer: Kleinwagen, Kompakte, Limousinen, Kombis, SUVs, Sportwagen, Transporter,
// Wohnmobile, Sattelzüge (fiktive Speditionen mit Insider-Sprüchen) und die Polizei Gifhorn.
// Was darauf steht (Planen, Heckportale, Tafeln, Aufkleber, Kennzeichen), kommt aus dem SkylineTV-Wissensarchiv:
// Texte mit Quelle in data-aufschriften.js, gezeichnet in aufschriften.js; bei jedem Auftritt im Verkehr etwas Neues
// (neuBeschriften).
import * as THREE from 'three';
import { W } from '../curve.js';
import { plateTexture, contactShadowTexture, leinwandTextur } from '../textures.js';
import { schildLeinwand, schriftTextur, schriftNeu } from '../schrift.js';
import { zufall, stapel } from '../zufall.js';
import { istZeit } from '../game/festzeit.js';
import { SPEDITIONEN, HECKZEILEN, TRANSPORTER, WOHNMOBILE, AUFKLEBER, KENNZEICHEN } from '../data-aufschriften.js';
import { FREMDE_WAGEN, PLANE_PX, HECK_PX, zeichnePlane, zeichneHeck, folien, folie, fremdeFolien } from './aufschriften.js';
import { inSprache } from '../aufschriften/sprachen.js';
import { anzeigeNetz, aufkleberNetz, polizeiNetz, tafelNetz } from './schriftflaechen.js';
import { planeFern, seiten, fernMaterialien, fernRuecklichter, POLIZEI_LACK, RAD_MASS } from './fernform.js';
import { CAR_TYPES } from './autotypen.js';
import { begleitNetz, pkwNetz, lkwNetz } from './autobau.js';
import { TRUCK_L } from './sattelzug.js';
import { SCHWER_W, tiefladerGeometry } from './tieflader.js';
import { balkenLicht } from './dachbalken.js';
import { css } from './piktogramme.js';
import { PAL } from '../world/kit/palette.js';
import { clamp, pick, weightedPick, ohneWurf } from '../util.js';

export { CAR_TYPES, SCHWER_W };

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
/** Platz der weißen Plane ohne Aufschrift: für den, der keinen eigenen Platz findet und keine Plane in seiner Sprache. */
const WEISS = -1;
// Beim Bau eines Wagens: eines der ersten 16 Kennzeichen (so viele gab es bis zum 22.12.2026; der Bau zieht weiter Zahl
// für Zahl wie damals, siehe BISHER). Im Verkehr bekommt er gleich darauf seine Aufschriften (neuBeschriften).
const KENNZEICHEN_BAU = KENNZEICHEN.slice(0, 16).map((k) => k.t);
// Anteil der Pkw mit Aufkleber auf der Heckscheibe und bis wohin er sich zeichnet (m; mit dem Zoom weiter): Auf 70 m ist
// er 13 Bildpunkte breit
export const KLEBER = { anteil: 0.10, weit: 70 };
// Lackfarben, auf die der Aufkleber vom blauen Wagen passt
const BLAU = [0x2f5fa8, 0x4aa3d8, 0x7fc8e8];
/** Passt der Aufkleber a (data-aufschriften.js) zu einem Wagen in dieser Farbe mit diesem Kennzeichen? */
export const kleberPasst = (a, farbe, platte) => !a.nur || (a.nur === 'blau' ? BLAU.includes(farbe) : platte.startsWith(a.nur));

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

// Fremde Sprachen, in denen gerade neue Wagen beschriftet werden können (#603), und ihr Blatt der Folien (aufschriften.js
// fremdeFolien). Welche das sind, bestimmt xxl/wagensprache.js; das deutsche Blatt liegt immer bereit.
const BEREIT = new Map();
/** Das Blatt der Sprache lang zeichnen, in Teilen (xxl/raten.js). Erst wenn es dasteht, bekommt es ein neuer Wagen. */
export function* blattHolen(lang) {
  const blaetter = fremdeFolien();
  const blatt = blaetter.nimm(lang);
  let fertig = false;
  try {
    yield* blaetter.malen(blatt);
    fertig = true;
  } finally {
    if (!fertig) blaetter.lass(blatt);
  }
  BEREIT.set(lang, blatt);
}
/** Neue Wagen brauchen die Sprache lang nicht mehr. Wer schon damit fährt, behält seine Aufschriften (FREMDE_WAGEN). */
export function blattLassen(lang) {
  fremdeFolien().lass(BEREIT.get(lang));
  BEREIT.delete(lang);
}
/**
 * Passt der Eintrag f (data-aufschriften.js) in ein Land mit der Sprache lang? Alle Länder mit Linksverkehr (map/linksverkehr.js)
 * sind englisch beschildert: Dort fährt niemand mit „Keeping right is a matter of honour“ (tools/aufschriften-test.mjs).
 */
export const passtInsLand = (f, lang) => !(f.nurDeutsch && lang !== 'de') && !(f.nurRechts && lang === 'en');

// ---------------------------------------------------------------------------
// Gemeinsame Materialien
/**
 * Lichter des Verkehrs: Rücklicht (Leuchtstärke bei klarem Himmel und bei Regen oder trübem Himmel), Bremslicht,
 * Blinker (Hz). Das Rücklicht ist immer an, so wie im echten Verkehr mit Tagfahrlicht hinten.
 */
export const LIGHTS = { tail: [0.3, 0.55], brake: 0.95, blinkHz: 1.45 };

/**
 * Fernform (models/karosserie.js, stufe 2; aus denselben Linien wie die Nahform): Weiter als ab Meter vom Auge zeichnet
 * sich ein Fahrzeug als ein grobes Netz (Sattelzug: dazu die Plane mit dem Heckportal). Die Schwelle wächst mit dem
 * Zoom der Kamera wie die der Bäume (world/rowcull.js FORMEN). band: Zwischen (1 − band) und (1 + band) mal der Schwelle
 * bleibt die Form, wie sie ist – ein Wagen, der im gleichen Abstand mitfährt, wechselt nicht hin und her. Polizei,
 * Schwertransport und sein Begleitfahrzeug haben keine: Sie bleiben bei der mittleren Form (selten, mit eigenen
 * Lichtern und Schriften).
 */
export const FERN = { ab: 200, band: 0.05 };

/**
 * Mittlere Form (models/karosserie.js, stufe 1): Ab so vielen Metern vom Auge (mit dem Zoom weiter, band wie bei FERN)
 * fällt weg, was dort kleiner als ein Bildpunkt ist: Fugen, Griffe, Wischer, runde Ecken; die Räder stehen. Auf 40 m ist
 * ein Pkw 45 Bildpunkte breit, eine Türfuge ein Viertel eines Bildpunkts. Ein Pkw hat dann weniger Dreiecke als seine
 * Nahform vor dem 23.12.2026: Was die Wagen in der Nähe mehr kosten, sparen die übrigen wieder ein.
 */
export const MITTE = { ab: 40, band: 0.08 };

/**
 * So weit dreht sich ein Rad in einem Bild höchstens (Anteil von einer Speiche zur nächsten): Bei Autobahntempo läge
 * zwischen zwei Bildern sonst mehr als eine Speiche, und das Rad schiene zu stehen oder rückwärts zu laufen.
 */
const RAD_SCHRITT = 0.3;

const TAN29 = Math.tan((29 * Math.PI) / 180);
/** Faktor der Schwelle für diese Kamera: 1 bis zum Blickwinkel der Fahrt (58°), darunter (Zoom) entsprechend mehr. */
export const fernZoom = (camera) => Math.max(1, camera.projectionMatrix.elements[5] * TAN29);

// Was eigene Netze über dem Lack bleibt (Kennzeichen, Blinker, Rücklichter des Schwertransports, Folie der Polizei),
// liegt wenige Millimeter darüber. Ab rund 130 m löst die Tiefe des Bilds das nicht mehr auf (bei 200 m noch rund
// 1 cm), dann gewänne der Lack und es flimmerte. Deshalb ein fester Tiefenversatz wie bei Schildern und Markierungen:
// ein paar Stufen der Tiefe nach vorn (AUF). Aus der Nähe sind das Tausendstel Millimeter.
export const AUF = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };
// (Blinker liegen über den Leuchten, die selbst schon bis zu fünf Lagen haben: models/fernform.js LAGE_STUFEN)
const AUF_LEUCHTE = { ...AUF, polygonOffsetUnits: -24 };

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
    blink: W.std({ color: 0x553300, emissive: 0xff8c10, emissiveIntensity: 1.5, roughness: 0.3, ...AUF_LEUCHTE }),
    blueOn: W.std({ color: 0x0a1a66, emissive: 0x2255ff, emissiveIntensity: 5, roughness: 0.3 }),
    blueOff: W.std({ color: 0x1a2a66, emissive: 0x0a1540, emissiveIntensity: 0.4, roughness: 0.3 }),
    // Kennzeichen, die nicht auf dem Blatt der Folien stehen (Polizei, Schwertransport), und die Planen je Platz
    plates: new Map(),
    planen: new Map(),
    // weicher Bodenschatten (ohne Sonne kräftiger, siehe setVehicleGround)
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
 * Lichter aller Fahrzeuge ans Wetter angleichen: dim 0 … 1 (Regen oder Wolken; je trüber, desto kräftiger die Rücklichter).
 */
export function setVehicleLights(dim) {
  const m = mats();
  const k = Math.min(1, Math.max(0, dim));
  m.tail.emissiveIntensity = LIGHTS.tail[0] + (LIGHTS.tail[1] - LIGHTS.tail[0]) * k;
  // die Rücklichter der Fernformen leuchten genauso (ihr Bremslicht ist wie das der Nahform fest)
  for (const ruck of fernRuecklichter()) ruck.emissiveIntensity = m.tail.emissiveIntensity;
}

/** Bodenschatten aller Fahrzeuge: k 0 neben dem Schatten der Sonne … 1, wo sie keinen wirft (dann kräftiger, sonst schweben sie). */
export function setVehicleGround(k) {
  mats().ground.opacity = 0.5 + 0.28 * Math.min(1, Math.max(0, k));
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

/** Fern- und Nahform eines Typs (models/autobau.js). Immer in ohneWurf aufrufen. */
function netzVon(key) {
  if (key === 'lkw' || key === 'schwer') return lkwNetz({ schwer: key === 'schwer' });
  if (key === 'polizei') return pkwNetz('polizei', CAR_TYPES.kombi, { polizei: true });
  if (key === 'begleit') return begleitNetz(CAR_TYPES.transporter);
  return pkwNetz(key, CAR_TYPES[key]);
}

/** Blau- oder Gelblicht auf dem Dach: zwei Hälften, die abwechselnd leuchten. In ohneWurf aufrufen. */
function dachbalken(key) {
  const ck = 'balken:' + key;
  if (!geoCache.has(ck)) geoCache.set(ck, [-1, 1].map((s) => balkenLicht(netzVon(key).K, s)));
  return geoCache.get(ck);
}

// Blatt der Polizei-Folie (Pixel) und seine Felder: oben der Schriftzug der Türen, darunter der auf der Motorhaube
const POLIZEI_BLATT = { w: 1024, h: 384, seite: [0, 0, 1024, 192], haube: [0, 208, 1024, 176] };

/** Folie „POLIZEI“ auf beiden Flanken (dort mit „Gifhorn“) und auf der Motorhaube des Kombis. In ohneWurf aufrufen. */
let policeDecal = null;
function policeDecals() {
  if (policeDecal) return policeDecal;
  const { w, h, seite, haube } = POLIZEI_BLATT;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const zeile = (text, px, y, farbe) => {
    ctx.fillStyle = farbe;
    ctx.font = `bold ${px}px Arial, sans-serif`;
    ctx.fillText(text, 512, y);
  };
  zeile('POLIZEI', 160, 72, '#ffffff');
  zeile('Gifhorn', 44, 164, '#ffffff');
  zeile('POLIZEI', 220, haube[1] + haube[3] / 2 + 10, '#123a86');
  const tex = schriftTextur(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = W.std({ map: tex, transparent: true, depthWrite: false, roughness: 0.4, ...AUF });
  const anteil = ([x, y, b, t]) => [x / w, y / h, b / w, t / h];
  policeDecal = { mat, geo: polizeiNetz(netzVon('polizei').K, { seite: anteil(seite), haube: anteil(haube) }) };
  return policeDecal;
}

/**
 * Ein winziges Dreieck mit der Folie der Streifenwagen zum Übersetzen beim Laden (main/aufwaermen.js): Kein anderes
 * Material der Welt ist durchscheinend, mit Bild und nur von vorn zu sehen, sein Programm entstand darum erst mit dem
 * ersten Streifenwagen im Bild, und das Bild stockte (Code-Audit 11 R65-A6, 23.12.2026). In ohneWurf aufrufen.
 */
export function polizeiMuster() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0, 0.01], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  return new THREE.Mesh(g, policeDecals().mat);
}

// ---------------------------------------------------------------------------
// Sattelzug
/**
 * Die Plane des Sattelzugs (alles andere steckt in seinem Netz, models/sattelzug.js), dazu quaderIndex: die Seiten in der
 * Reihenfolge des Quaders (für planeFern). In ohneWurf aufrufen.
 */
function truckGeometry() {
  if (geoCache.has('lkw')) return geoCache.get('lkw');
  // Ein Quader mit drei Gruppen statt der sechs eines BoxGeometry (je Gruppe ein Zeichenaufruf in jedem Durchgang):
  // beide Seiten (Firmenschrift), dann Dach, Boden und Stirnwand (einfarbig), dann das Heckportal – trailerMaterials
  // liefert die Materialien in dieser Reihenfolge. Die Dreiecke sind dieselben, nur umsortiert.
  const trailerGeo = new THREE.BoxGeometry(2.55, 2.75, 13.6);
  trailerGeo.translate(0, 2.65, 9.7 - TRUCK_L / 2);
  const quaderIndex = Array.from(trailerGeo.index.array); // Reihenfolge der Seiten: +x, −x, +y, −y, +z (Heck), −z
  trailerGeo.setIndex(seiten(quaderIndex, [0, 1, 2, 3, 5, 4]));
  trailerGeo.clearGroups();
  trailerGeo.addGroup(0, 12, 0);
  trailerGeo.addGroup(12, 18, 1);
  trailerGeo.addGroup(30, 6, 2);
  const g = { trailerGeo, quaderIndex };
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
 * Die Plane auf einem Platz (0 … PLANEN − 1), beim ersten Mal mit der Firma dieser Nummer: { seite, heck (Leinwände),
 * mats (Materialien in der Reihenfolge der Gruppen der Plane, truckGeometry: Seiten, einfarbige Flächen, Heckportal),
 * fern (für die Fernform, planeFern: Seiten, Heckportal samt Dach und Stirnwand), firma, nutzer (Lkw mit dieser Plane) }.
 * Auf dem Platz WEISS steht nichts, sie hat keine Leinwand und keine Firma.
 * Mit 'fest:' + Nummer (Prüfbilder und Prüfstände: new Vehicle('lkw', { company })) bleibt die Firma dieselbe.
 */
function planeAuf(platz) {
  const m = mats();
  if (platz === WEISS) {
    if (!m.weiss) {
      const weiss = W.std({ color: css(PAL.chalk), roughness: 0.75 });
      m.weiss = { mats: [weiss, weiss, weiss], fern: [weiss, weiss], firma: { n: null }, sprache: null, nutzer: new Set() };
    }
    return m.weiss;
  }
  if (!m.planen.has(platz)) {
    const nr = typeof platz === 'number' ? platz : +platz.slice(5);
    const firma = SPEDITIONEN[nr];
    if (!firma) throw new Error('vehicles.js: keine Spedition Nummer ' + nr);
    const seite = schildLeinwand(PLANE_PX.w, PLANE_PX.h);
    const heck = schildLeinwand(HECK_PX.w, HECK_PX.h);
    zeichnePlane(seite.getContext('2d'), firma);
    zeichneHeck(heck.getContext('2d'), firma, HECKZEILEN[nr % HECKZEILEN.length].t);
    const side = W.std({ map: schriftTextur(leinwandTextur(seite)), roughness: 0.7 });
    const rear = W.std({ map: schriftTextur(leinwandTextur(heck)), roughness: 0.7 });
    const plain = W.std({ color: new THREE.Color(firma.bg), roughness: 0.75 });
    m.planen.set(platz, { seite, heck, mats: [side, plain, rear], fern: [side, rear], firma, zeile: null, sprache: 'de', nutzer: new Set() });
  }
  return m.planen.get(platz);
}

// Planen mit neuer Firma, die noch zu zeichnen sind (Vehicle.neuePlane)
const wartend = [];
const PLANEN_RUHE = 12; // so viele Aufrufe wartet die erste (sechs Bilder: Beide Verkehre rufen in jedem Schritt)
let planenRuhe = 0;
/**
 * Höchstens eine wartende Plane zeichnen, in jedem zweiten Aufruf: einmal je Schritt des Verkehrs (world/traffic.js und
 * world/xxl/gegenverkehr.js update). Seite und Heck kosten zusammen ein bis drei Millisekunden, und wo die Autobahn
 * beginnt, kommen sechs Lkw im selben Bild dazu. In diesem Bild und dem nächsten entstehen auch Straße und Schilder, darum
 * die Ruhe davor. Ein neuer Lkw steht weit weg: Die paar Bilder mit der alten Plane sieht niemand.
 * sofort: ohne Ruhe (Prüfstände)
 */
export function planenZeichnen(sofort = false) {
  if (!wartend.length || (planenRuhe-- > 0 && !sofort)) return;
  planenRuhe = 1;
  const p = wartend.shift();
  inSprache(p.sprache, () => {
    zeichnePlane(p.seite.getContext('2d'), p.firma);
    zeichneHeck(p.heck.getContext('2d'), p.firma, p.zeile);
  });
  p.mats[1].color.set(p.firma.bg);
  schriftNeu(p.mats[0].map);
  schriftNeu(p.mats[2].map);
}

/** Tafel (Transporter, Wohnmobil) oder Aufkleber (Pkw) eines Typs: die Fläche dafür. In ohneWurf aufrufen. */
function folienNetz(typeKey) {
  const ck = 'folie:' + typeKey;
  if (!geoCache.has(ck)) {
    const { K } = netzVon(typeKey);
    geoCache.set(ck, K.p.rear === 'box' ? tafelNetz(K, typeKey) : aufkleberNetz(K));
  }
  return geoCache.get(ck);
}

/**
 * In die Schattenkarten zeichnet sich nur die Hülle des Wagens (models/blech.js huelle: der Anfang des Index). Fugen,
 * Leuchten und Zierleisten liegen Millimeter darüber, im Schatten sieht man sie nicht.
 */
function nurHuelle(netz) {
  netz.onBeforeShadow = (r, o, c, sc, geo) => geo.setDrawRange(0, geo.userData.huelle ?? Infinity);
  netz.onAfterShadow = (r, o, c, sc, geo) => geo.setDrawRange(0, Infinity);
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
    // Stufe der Nahform (setStufe), Stellung der Räder und die Stelle der Straße, an der sie zuletzt gerollt sind (rolle)
    this.stufe = 0;
    this.radWinkel = 0;
    this.weg = null;
    this.blinkDir = 0;
    // Aufkleber auf der Heckscheibe (beschrifte)
    this.beklebt = false;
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
      this.formenNah = [n.geo, n.mitte];
      this.blinkNetze = n.blinker;
      this.koerper = new THREE.Mesh(n.geo, this.fernMats[0]);
      this.koerper.castShadow = true;
      nurHuelle(this.koerper);
      this.rad = n.rad;
      if (mitFern) {
        this.fern = [new THREE.Mesh(n.fern, this.fernMats[0])];
        if (key === 'lkw') this.fern.push(new THREE.Mesh(planeFernGeometry(), planeAuf(this.platz).fern));
      }
      return n;
    });
    if (kind === 'schwer') {
      // Zugmaschine wie beim Sattelzug, dahinter der Tieflader mit dem Brunnen (models/tieflader.js)
      bisherEinmal('lkw', BISHER.lkw);
      this.length = TRUCK_L;
      this.width = SCHWER_W;
      this.height = 4.0;
      bisherEinmal('lack:' + 0x1d5fa8, BISHER.lack);
      const n = netze('schwer', 0x1d5fa8, false);
      ohneWurf(() => {
        if (!geoCache.has('ladung')) geoCache.set('ladung', tiefladerGeometry());
        this.cargo = new THREE.Mesh(geoCache.get('ladung'), m.detail);
        [this.blinkL, this.blinkR] = n.blinker[0].map((g) => new THREE.Mesh(g, m.blink));
      });
      // (bis Paket B7: Fahrerhaus, Details, Ladung, Rücklichter, zwei Blinker)
      bisher(6 * NETZ);
      this.plate = new THREE.Mesh(n.plate, ersteTafel('FD-BR 1887'));
      this.group.add(this.koerper, this.cargo, this.blinkL, this.blinkR, this.plate);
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
      const n = netze('lkw', cabColor, true);
      ohneWurf(() => {
        this.trailer = new THREE.Mesh(truckGeometry().trailerGeo, plane.mats);
        [this.blinkL, this.blinkR] = n.blinker[0].map((g) => new THREE.Mesh(g, m.blink));
      });
      // (bis Paket B7: Plane, Rücklichter, zwei Blinker)
      bisher(4 * NETZ);
      this.plate = new THREE.Mesh(n.plate, ersteTafel(plate ?? pick(KENNZEICHEN_BAU)));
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
      const n = netze(kind === typeKey ? typeKey : kind, farbe, kind === typeKey);
      ohneWurf(() => {
        [this.blinkL, this.blinkR] = n.blinker[0].map((g) => new THREE.Mesh(g, m.blink));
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
    this.blinkerForm();
  }

  /** Stufe der Nahform: 0 mit allen Einzelheiten, 1 die Form der mittleren Entfernung (MITTE). */
  setStufe(k) {
    this.stufe = k;
    this.koerper.geometry = this.formenNah[k];
    this.blinkerForm();
  }

  /** Die Blinker der geltenden Form. Nur die Fernform hat größere Leuchtflächen (models/gesicht.js blinkLeuchten). */
  blinkerForm() {
    [this.blinkL.geometry, this.blinkR.geometry] = this.blinkNetze[this.istFern ? 2 : this.stufe];
  }

  /**
   * Form nach dem Abstand d (m) zum Auge wählen (MITTE, FERN), zoom: Faktor der Schwelle (fernZoom). Ein frisch
   * eingesetztes Fahrzeug (formNeu, vom Verkehr gesetzt) nimmt die Form seiner Seite der Schwelle, danach gilt das Band.
   * weg: seine Stelle in eigener Fahrtrichtung (m). Beim Vorfahren nimmt sie auch im Gegenverkehr zu.
   */
  formNach(d, zoom = 1, weg = null) {
    const neu = this.formNeu;
    this.formNeu = false;
    // jenseits der Schwelle: ja, nein oder (im Band) null
    const weit = ({ ab, band }) => (neu ? d > ab * zoom : d > ab * zoom * (1 + band) ? true : d < ab * zoom * (1 - band) ? false : null);
    const mitte = weit(MITTE) ?? this.stufe > 0;
    if (mitte !== this.stufe > 0) this.setStufe(mitte ? 1 : 0);
    if (neu) this.weg = null;
    // In der Ferne nur die Position merken. Sonst rollt beim Einholen sogar ein stehendes Rad weiter.
    if (mitte) this.weg = weg;
    else if (weg !== null) this.rolle(weg);
    if (!this.fern) return;
    if (this.kleber) this.kleber.visible = this.beklebt && d < KLEBER.weit * zoom;
    const fern = weit(FERN);
    if (fern !== null) this.setFern(fern);
  }

  /** Die Räder bis zur Stelle weg (m auf der Straße) weiterrollen lassen, nach dem Einsetzen dort neu beginnen. */
  rolle(weg) {
    const alt = this.weg;
    this.weg = weg;
    if (alt === null || !this.rad) return;
    const { r, teilung } = this.rad;
    // Beim Zurückfedern laufen die Räder rückwärts. Den Winkel im Bereich einer Speiche halten.
    const max = RAD_SCHRITT * teilung;
    const winkel = this.radWinkel + clamp((weg - alt) / r, -max, max);
    this.radWinkel = (winkel < 0 ? winkel + teilung : winkel) % teilung;
    // (fernform.js RAD_MASS: Der Winkel reist in der Breite des Netzes mit)
    this.koerper.scale.x = 1 + RAD_MASS * this.radWinkel;
  }

  /**
   * Neue Aufschriften, wenn der Wagen in den Verkehr kommt (world/traffic.js und world/xxl/gegenverkehr.js acquire):
   * Kennzeichen, dazu Plane und Heckportal des Sattelzugs, Tafel des Transporters (in der Farbe der Firma) oder des
   * Wohnmobils, Aufkleber auf etwa jeder zehnten Heckscheibe. Polizei, Schwertransport und sein Begleitfahrzeug behalten
   * ihre. Gewürfelt im eigenen Bereich „beschriftung“ (zufall.js). lang: die Sprache des Lands, in dem er dazukommt (steht
   * ihr Blatt noch nicht bereit, sind Tafel und Aufkleber deutsch).
   */
  neuBeschriften(lang = 'de') {
    if (!this.fern) return;
    this.blatt = BEREIT.get(lang) ?? null;
    if (this.blatt && (this.tafel || this.kleber)) FREMDE_WAGEN.add(this);
    else FREMDE_WAGEN.delete(this);
    if (this.trailer) this.neuePlane(lang);
    let platte = null;
    if (this.tafel) {
      const t = this.kind === 'transporter' ? NAECHSTE.transporter() : NAECHSTE.wohnmobil();
      platte = t.platte ?? null;
      this.beschrifte({ tafel: t });
    }
    platte ??= NAECHSTE.kennzeichen().t;
    this.beschrifte({ kennzeichen: platte });
    if (this.kleber) {
      this.beschrifte({ aufkleber: WURF.chance(KLEBER.anteil) ? NAECHSTE.aufkleber((a) => passtInsLand(a, lang) && kleberPasst(a, this.farbe, platte)) : null });
    }
  }

  /**
   * Bestimmte Aufschriften setzen (Einträge aus data-aufschriften.js): kennzeichen (Text), tafel (TRANSPORTER oder
   * WOHNMOBILE), aufkleber (AUFKLEBER; null: keiner). Auch für Prüfbilder.
   */
  beschrifte({ kennzeichen, tafel, aufkleber }) {
    if (kennzeichen) this.plate.material = plateMaterial(kennzeichen);
    if (tafel) {
      this.tafel.material = ohneWurf(() => (tafel.n ? folie('t', tafel.n, this.blatt) : folie('w', tafel.t, this.blatt)));
      this.tafel.visible = true;
      if (tafel.lack !== undefined) this.lackiere(tafel.lack);
      this.company = tafel.n;
    }
    if (aufkleber !== undefined) {
      this.beklebt = !!aufkleber;
      this.kleber.visible = this.beklebt;
      if (aufkleber) this.kleber.material = ohneWurf(() => folie('a', aufkleber.t, this.blatt));
    }
  }

  /**
   * Plane und Heckportal des Sattelzugs neu beschreiben, mit der nächsten Firma und einer Heckzeile (gezeichnet in den
   * nächsten Bildern, planenZeichnen). Trägt noch ein anderer Lkw im Verkehr seine Plane, zieht er auf einen freien Platz
   * um. Ist keiner frei (mehr als PLANEN Lkw zugleich), teilt er sich eine Plane in seiner Sprache, am liebsten die, die er
   * schon hat. Gibt es auch die nicht, weil alle anderen auf der anderen Seite der Grenze dazukamen, ist seine weiß.
   */
  neuePlane(lang) {
    if (typeof this.platz !== 'number') return;
    const alle = Array.from({ length: PLANEN }, (_, k) => k);
    const frei = (k) => k !== WEISS && ![...planeAuf(k).nutzer].some((v) => v !== this && v.inUse);
    const platz = [this.platz, ...alle].find(frei);
    if (platz === undefined) {
      this.aufPlatz([this.platz, ...alle].find((k) => planeAuf(k).sprache === lang) ?? WEISS);
      // (auf der geteilten Plane steht inzwischen womöglich die Firma des anderen)
      this.company = planeAuf(this.platz).firma.n;
      return;
    }
    this.aufPlatz(platz);
    const p = planeAuf(platz);
    // (nie eine Firma, die gerade auf einem anderen Lkw unterwegs ist, und der allerletzte Weihnachtsbaum nur im Advent)
    const unterwegs = new Set([...mats().planen.values()].filter((q) => q !== p && [...q.nutzer].some((v) => v.inUse)).map((q) => q.firma));
    p.firma = NAECHSTE.spedition((f) => !unterwegs.has(f) && istZeit(f.zeit) && passtInsLand(f, lang));
    p.zeile = NAECHSTE.heckzeile((z) => passtInsLand(z, lang)).t;
    p.sprache = lang;
    this.company = p.firma.n;
    if (!wartend.length) planenRuhe = PLANEN_RUHE;
    if (!wartend.includes(p)) wartend.push(p);
  }

  /** Die Plane auf diesem Platz (planeAuf) nehmen, nah und fern. */
  aufPlatz(platz) {
    if (platz === this.platz) return;
    planeAuf(this.platz).nutzer.delete(this);
    const p = planeAuf(platz);
    p.nutzer.add(this);
    this.platz = platz;
    this.trailer.material = p.mats;
    this.fern[1].material = p.fern;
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
      const c = (this.displayCanvas = schildLeinwand(512, 96));
      // angemeldet wie jede Leinwand mit Schrift in der Welt (schrift.js: im Linksverkehr richtig herum); nach jedem
      // Beschreiben unten schriftNeu (Audit 9, Befund RD4, 16.12.2026)
      this.displayTex = schriftTextur(new THREE.CanvasTexture(c));
      this.displayTex.colorSpace = THREE.SRGBColorSpace;
      const mat = W.basic({ map: this.displayTex, toneMapped: false });
      // liegt dicht auf der gewölbten Heckscheibe, nicht frei in der Luft dahinter (Audit 9, Befund RD3, 16.12.2026:
      // geprüft in tools/autobau-test.mjs, Abschnitt 5)
      this.display = new THREE.Mesh(anzeigeNetz(netzVon('polizei').K), mat);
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

/** Was vorab entsteht, in Teilen: jeder kostet etwa ein bis drei Bilder. Die Zufallszahlen zieht schon der erste. */
function* vorab() {
  // (bis Paket B7 baute das die alten Geometrien der Pkw, des Sattelzugs und der Polizei: so viele Zahlen wie sie)
  for (const k of Object.keys(CAR_TYPES)) bisherEinmal('auto:' + k, BISHER.auto[k]);
  bisherEinmal('lkw', BISHER.lkw);
  for (let i = 0; i < PLANEN; i++) planeAuf(i);
  ohneWurf(() => planeAuf(WEISS));
  bisherEinmal('polizeiLack', BISHER.polizeiLack);
  bisherEinmal('polizeiFolie', BISHER.polizeiFolie);
  for (const k of [...Object.keys(CAR_TYPES), 'lkw', 'schwer', 'polizei', 'begleit']) {
    yield;
    ohneWurf(() => netzVon(k));
  }
  yield;
  ohneWurf(() => {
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

/**
 * Baut alle Geometrien vorab (verhindert Ruckler beim ersten Auftauchen). pause: so viele Millisekunden zwischen zwei
 * Teilen, in denen der Titel weiterläuft – am Stück stünde er auf einem Handy ein bis zwei Sekunden. Mit 0 entsteht
 * alles sofort. Wer schon vorher losfährt, wartet auf nichts: Ein Wagen baut, was ihm noch fehlt, selbst.
 */
export function prewarmVehicles(pause = 30) {
  const teile = vorab();
  const weiter = () => {
    if (!teile.next().done) setTimeout(weiter, pause);
  };
  if (pause) weiter();
  else while (!teile.next().done);
}

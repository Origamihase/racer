// Fernformen des Verkehrs (src/models/fernform.js, models/vehicles.js FERN; Ausbaustufe „Stylized 3D“, Paket B2)
// ohne Grafik: node tools/fernverkehr-test.mjs
//
// Weiter als 200 m vom Auge zeichnet sich ein Fahrzeug des Verkehrs als ein einziges grobes Netz mit einem Material
// (Sattelzug: drei Zeichenaufrufe) statt als sieben bis neun Netze mit rund 8.000 Dreiecken. Der Wechsel soll im Bild
// nicht auffallen, und er darf am Spiel nichts ändern.
//   1. Bau: Dreiecke und Zeichenaufrufe je Typ, Felder (Rücklichter, Kennzeichen, Lufteinlass), eine Palette, ein
//      Satz Texturen und ein Shader-Programm für alle (auch für das Muster, mit dem main/aufwaermen.js es beim Laden
//      übersetzt), die Zufallsfolge des Spiels bleibt, wo sie war (tools/PRUEFEN.md „Zufall“).
//   2. Gleichwertigkeit: jede Fernform gegen ihre Nahform gezeichnet (tools/lib/formbild.mjs: Umriss, Grundfarben und
//      mattes Licht wie bei schönem Wetter), aus acht Richtungen und zwei Blickhöhen, verglichen in Feldern von 20 cm –
//      so groß ist ein Bildpunkt auf 200 m. Dazu die Gegenprobe, dass der Vergleich eine falsche Form auch erkennt.
//      Was erst die Grafikkarte zeigt (Spiegelung des Himmels in Lack und Scheiben, Tonwerte, Dunst), misst
//      tools/fernverkehr-mess.mjs im Browser im wahren Bildmaßstab.
//   3. Genauigkeit und Ferne: Keine Haut weicht zwischen zwei Querschnitten mehr als 2,5 cm von der wahren Fläche ab,
//      die Scheiben der Räder liegen vor dem Blech, und weit hinter der Schwelle (auf 300, 500 und 1.300 m), wo die
//      Tiefe des Bilds dicht liegende Flächen nicht mehr trennt, bleibt das Bild der Fernform, wie es ist:
//      Aufgesetzte Flächen rücken im Material in der Tiefe zum Auge (Attribut lage), verdeckte Deckel fehlen.
//      Gerechnet in beiden ungünstigen Fällen der groben Tiefe und in hellem wie in dunklem Lack.
//   4. Lichter und Werte: Rück- und Bremslicht, Rauheit und Metall jeder Fläche wie bei den Materialien der Nahform.
//   5. Umschalten: Schwelle, Band, Zoom, frisch eingesetzte Fahrzeuge, Sonderfahrzeuge, Prüfschalter.
//   6. Im Verkehr: Traffic.formen und Gegenverkehr.formen wählen je Bild für jedes Fahrzeug genau eine Form.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { formbild, formbilder } from './lib/formbild.mjs';

let fails = 0;
let checks = 0;
const check = (ok, text) => {
  checks++;
  if (!ok) fails++;
  console.log((ok ? '  ✓ ' : '  ✗ ') + text);
};
const f1 = (v) => v.toFixed(1);
const f2 = (v) => v.toFixed(2);
const f3 = (v) => v.toFixed(3);
/** Größte Abweichung einer Haut als Text. */
const kurz = (h) => `${f1(h.max * 100)} cm, ${h.kind} ${h.name} ${f2(h.wo.u)} m hinter dem Bug`;

// Leinwand als Attrappe (Kennzeichen, Planen und Bodenschatten malen im Spiel auf eine Zeichenfläche)
const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };

// Zufall: Das Spiel ersetzt Math.random durch eine Folge mit Saat, und three.js zieht daraus die Kennung jedes neuen
// Netzes, Materials und jeder Textur. Hier läuft eine feste Folge mit, gezählt: Der Bau der Fahrzeuge muss genau so
// viele Zahlen ziehen wie vor Paket B2 (die Fernformen entstehen in ohneWurf, src/util.js).
const zufall = Math.random;
let saat = 12345;
let wuerfe = 0;
Math.random = () => {
  wuerfe++;
  saat = (saat * 16807) % 2147483647;
  return saat / 2147483647;
};
const { Vehicle, CAR_TYPES, COLORS, FERN, LIGHTS, fernZoom, setFernVerkehr, setVehicleLights, prewarmVehicles } = await import('../src/models/vehicles.js');
const { TEIL, FARBEN_MAX, GENAU, LAGE_STUFEN, SCHILD_FELD_ANTEIL, hautAbweichung, paletteLesen, fernMuster } = await import('../src/models/fernform.js');
const { ohneWurf } = await import('../src/util.js');
const { METALL_MAX } = await import('../src/curve.js');
const TYPEN = [...Object.keys(CAR_TYPES), 'lkw'];
// (gezählt ab hier: Was die Module beim Laden ziehen, hängt an der Reihenfolge der Importe)
saat = 12345;
wuerfe = 0;
const gezogen = {};
let vor = wuerfe;
prewarmVehicles();
gezogen.prewarm = wuerfe - vor;
for (const kind of [...TYPEN, 'polizei', 'begleit']) {
  gezogen[kind] = [];
  for (let i = 0; i < 3; i++) {
    vor = wuerfe;
    new Vehicle(kind);
    gezogen[kind].push(wuerfe - vor);
  }
}
const gezogenGesamt = wuerfe;
Math.random = zufall;

// Stand main vor Paket B2 (050d919), dort mit demselben Verfahren gezählt: Zahlen aus Math.random beim Vorwärmen und
// für je drei Fahrzeuge jeder Art (in dieser Reihenfolge), und alle zusammen
const WUERFE = {
  prewarm: 3192, klein: [63, 59, 59], kompakt: [63, 59, 55], limo: [51, 59, 43], kombi: [47, 47, 55], suv: [63, 43, 55], sport: [63, 55, 43],
  transporter: [47, 55, 43], wohnmobil: [50, 42, 42], lkw: [48, 44, 44], polizei: [69, 53, 53], begleit: [58, 50, 62],
};
const WUERFE_GESAMT = 4934;

// Dreiecke der Fernform je Typ (Sattelzug: Zugmaschine samt Fahrgestell, dazu die Plane mit 10). Wer hier etwas
// ändert, ändert die Last (tools/welt-probe.mjs) und das Bild ab der Schwelle
const DREIECKE = { klein: 642, kompakt: 690, limo: 665, kombi: 690, suv: 731, sport: 636, transporter: 847, wohnmobil: 906, lkw: 952 };
// … davon mit eigener Lage in der Tiefe des Bilds (Attribut lage, fernform.js LAGE_STUFEN): [aufgesetzt, zurückgesetzt].
// Was aufgesetzt ist, scheint in der Ferne durch alles, was dicht vor ihm liegt: Jede Fläche mehr will geprüft sein
const LAGEN = { klein: [86, 0], kompakt: [86, 0], limo: [83, 0], kombi: [86, 0], suv: [87, 0], sport: [88, 0], transporter: [89, 14], wohnmobil: [111, 14], lkw: [14, 0] };
const FELDER = { auto: 'einlass,licht-links,licht-rechts,schild', lkw: 'lampe-links,lampe-rechts,grill,licht-links,licht-rechts,schild' };

const dreiecke = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
/** Zeichenaufrufe eines Netzes in einem Durchgang: je Gruppe mit eigenem Material einer. */
const aufrufe = (o) => (Array.isArray(o.material) ? o.geometry.groups.length : 1);
/** Fahrzeug in einer festen Farbe, der Sattelzug mit der ersten Firma. */
const bau = (kind, color) => new Vehicle(kind, { color, plate: 'FD-BR 1', company: 0 });
const farbeVon = (v) => (v.body || v.cab).material.color.getHex();

console.log('Bau: ein Netz und ein Material je Fahrzeug');
check(JSON.stringify(gezogen) === JSON.stringify(WUERFE) && gezogenGesamt === WUERFE_GESAMT, `der Bau zieht so viele Zahlen aus Math.random wie vor Paket B2 (Vorwärmen ${gezogen.prewarm}, dazu je drei Fahrzeuge von elf Arten, zusammen ${gezogenGesamt}): Die Fernformen ziehen keine`);
const FAHRZEUG = {};
for (const kind of TYPEN) {
  const v = (FAHRZEUG[kind] = bau(kind, 0x2f5fa8));
  const nah = v.nah.filter((o) => o !== v.ground);
  const nahDreiecke = nah.reduce((a, o) => a + dreiecke(o), 0);
  const nahAufrufe = v.nah.reduce((a, o) => a + aufrufe(o), 0);
  const fernAufrufe = v.fern.reduce((a, o) => a + aufrufe(o), 0);
  const lkw = kind === 'lkw';
  const G = v.fern[0].geometry;
  check(dreiecke(v.fern[0]) === DREIECKE[kind] && v.fern.length === (lkw ? 2 : 1) && fernAufrufe === (lkw ? 3 : 1) && (!lkw || dreiecke(v.fern[1]) === 10),
    `${kind}: ${v.fern.map(dreiecke).join(' + ')} Dreiecke in ${fernAufrufe} ${fernAufrufe === 1 ? 'Zeichenaufruf' : 'Zeichenaufrufen'} statt ${nahDreiecke} in ${nahAufrufe} (Nahform mit Bodenschatten, ohne Blinker)`);
  check(G.userData.felder.join() === FELDER[lkw ? 'lkw' : 'auto'], `… Felder der Platten: ${G.userData.felder.join(', ')}`);
  check(!G.index && G.attributes.position.count === DREIECKE[kind] * 3 && !!G.boundingSphere && !!G.boundingBox && ['lage', 'normal', 'position', 'uv'].join() === Object.keys(G.attributes).sort().join(), '… ein Netz aus einzelnen Dreiecken: je Ecke Ort, Normale, Spalte der Palette und Lage in der Tiefe; Hüllen gerechnet');
  // Lage in der Tiefe: je Dreieck eine (1 aufgesetzt, 0 Grund, −1 zurückgesetzt)
  const Lg = G.attributes.lage;
  const gelegt = [0, 0];
  let eine = Lg.itemSize === 1;
  for (let t = 0; t < Lg.count; t += 3) {
    const l = Lg.getX(t);
    eine &&= (l === 1 || l === 0 || l === -1) && Lg.getX(t + 1) === l && Lg.getX(t + 2) === l;
    if (l === 1) gelegt[0]++;
    if (l === -1) gelegt[1]++;
  }
  check(eine && gelegt.join() === LAGEN[kind].join(), `… Lage in der Tiefe je Dreieck: ${gelegt[0]} aufgesetzt, ${gelegt[1]} zurückgesetzt, alle anderen Grund`);
  check(v.fern.every((o) => o.visible === false && o.castShadow === false && o.parent === v.group) && v.nah.every((o) => o.visible) && v.istFern === false, '… die Fernform hängt unsichtbar am Fahrzeug, wirft keinen Schatten; zuerst gilt die Nahform');
  // jede Normale hat die Länge 1, jede Ecke zeigt auf die Mitte einer Spalte, die es gibt
  let sauber = true;
  const N = G.attributes.normal;
  const U = G.attributes.uv;
  const spalten = new Set();
  for (let i = 0; i < N.count; i++) {
    sauber &&= Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-4;
    const s = U.getX(i) * 32 - 0.5;
    sauber &&= Math.abs(s - Math.round(s)) < 1e-4 && U.getY(i) === 0.5 / 128;
    spalten.add(Math.round(s));
  }
  check(sauber && [...spalten].every((s) => s >= 0 && s < Object.keys(TEIL).length), `… Normalen der Länge 1, ${spalten.size} Spalten der Palette in Gebrauch`);
}
{
  // gleiche Geometrie für alle Fahrzeuge eines Typs, ein Paar Materialien je Wagenfarbe, eine Textur für alle
  const a = bau('kompakt', 0xc9372c);
  const b = bau('kompakt', 0xc9372c);
  const c = bau('limo', 0x3f7f5f);
  check(a.fern[0].geometry === b.fern[0].geometry && a.fern[0].geometry === FAHRZEUG.kompakt.fern[0].geometry && a.fern[0].geometry !== c.fern[0].geometry, 'alle Fahrzeuge eines Typs teilen sich eine Geometrie');
  check(a.fernMats === b.fernMats && a.fernMats !== c.fernMats && a.fernMats.length === 2 && a.fern[0].material === a.fernMats[0], 'je Wagenfarbe ein Paar Materialien (Rücklicht, Bremslicht), von allen Fahrzeugen dieser Farbe geteilt');
  const quellen = new Set([a, c, FAHRZEUG.lkw].flatMap((v) => v.fernMats.flatMap((m) => [m.map, m.emissiveMap, m.roughnessMap, m.metalnessMap].map((t) => t.source))));
  const gleich = (m, n) => ['roughness', 'metalness', 'envMapIntensity', 'vertexColors', 'transparent', 'side'].every((k) => m[k] === n[k]) && m.emissive.equals(n.emissive) && !!m.map === !!n.map;
  check(quellen.size === 1 && gleich(a.fernMats[0], c.fernMats[1]) && gleich(a.fernMats[0], FAHRZEUG.lkw.fernMats[0]), 'alle Materialien der Fernformen lesen dieselbe Textur (eine Quelle) mit denselben Einstellungen: ein Shader-Programm');
  // Mit diesem Muster übersetzt main/aufwaermen.js das Programm beim Laden (sonst entstand es erst beim ersten Fahrzeug
  // jenseits der Schwelle, mitten in der Fahrt; das prüft die Browser-Probe). Es braucht dafür keine Zeile der Palette
  const farbenVor = paletteLesen(0x2f5fa8, 0).zeilen;
  const muster = ohneWurf(fernMuster);
  const M = muster.material;
  const attribute = (o) => Object.keys(o.geometry.attributes).sort().join();
  check(attribute(muster) === attribute(a.fern[0]) && gleich(M, a.fernMats[0]) && M.type === a.fernMats[0].type && M.customProgramCacheKey() === a.fernMats[0].customProgramCacheKey()
    && [M.map, M.emissiveMap, M.roughnessMap, M.metalnessMap].every((t) => t && t.source === a.fernMats[0].map.source) && paletteLesen(0x2f5fa8, 0).zeilen === farbenVor,
  `das Muster zum Vorwärmen beim Laden hat dieselben Attribute je Ecke und dasselbe Material wie die Fernformen (Programm „${M.customProgramCacheKey()}“), ohne eine Zeile der Palette`);
  // die Palette fasst mehr Farben, als der Verkehr kennt
  const farben = new Set(COLORS.map((c) => c[0]));
  check(farben.size + 8 <= FARBEN_MAX, `die Palette fasst ${FARBEN_MAX} Wagenfarben, der Verkehr kennt ${farben.size} (dazu Wohnmobil-Weiß und die Farben der Zugmaschinen)`);
}

// --- Gleichwertigkeit ----------------------------------------------------------------------------------------------
/**
 * Netze als eine Geometrie für formbild: Lage, Normale, Grundfarbe (linear) und Leuchten je Ecke. Flächen mit gemalter
 * Textur (Kennzeichen, Plane) bekommen eine feste Farbe, in beiden Formen dieselbe; das Kennzeichen der Nahform ist
 * dafür wie seine Textur geteilt (links das blaue Feld, schildGeteilt). Rück- oder Bremslicht nach dem
 * Stand des Fahrzeugs v; farbe: Wagenfarbe, in der die Palette gelesen wird. Mit farbe2 trägt die Geometrie dazu die
 * Grundfarben derselben Fernform in dieser zweiten Wagenfarbe (color2: formbild zeichnet dann beide Bilder in einem
 * Durchgang). Die Lage jeder Ecke der Fernform (aufgesetzt, Grund, zurückgesetzt) kommt als Attribut lage mit.
 */
function alsBild(v, netze, farbe = farbeVon(v), farbe2 = null) {
  const schild = paletteLesen(farbe, TEIL.schild).f;
  const schildFeld = paletteLesen(farbe, TEIL.schildFeld).f;
  const pos = [];
  const nor = [];
  const col = [];
  const col2 = [];
  const leu = [];
  const lag = [];
  const _p = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _c = new THREE.Color();
  for (const o of netze) {
    const g = o === v.plate ? schildGeteilt(o.geometry) : o.geometry;
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const C = g.attributes.color;
    const U = g.attributes.uv;
    const G = g.attributes.lage;
    const idx = (i) => (g.index ? g.index.getX(i) : i);
    const n = g.index ? g.index.count : P.count;
    const gruppen = Array.isArray(o.material) ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const gr of gruppen) {
      const m = Array.isArray(o.material) ? o.material[gr.materialIndex] : o.material;
      // (nur die Materialien der Fernform lesen, wo es leuchtet, aus einer Textur)
      const palette = !!m.emissiveMap;
      const beide = m.side === THREE.DoubleSide;
      for (let t = gr.start; t < gr.start + gr.count; t += 3) {
        const ecken = [idx(t), idx(t + 1), idx(t + 2)];
        for (const dreh of beide ? [false, true] : [false]) {
          for (const i of dreh ? [ecken[0], ecken[2], ecken[1]] : ecken) {
            _p.fromBufferAttribute(P, i);
            _n.fromBufferAttribute(N, i);
            if (dreh) _n.negate();
            pos.push(_p.x, _p.y, _p.z);
            nor.push(_n.x, _n.y, _n.z);
            let f;
            let f2 = null;
            let l = [0, 0, 0];
            if (palette) {
              const T = paletteLesen(farbe, Math.round(U.getX(i) * 32 - 0.5), v.brake);
              f = T.f;
              if (farbe2 !== null) f2 = paletteLesen(farbe2, Math.round(U.getX(i) * 32 - 0.5), v.brake).f;
              l = [T.licht * m.emissive.r * m.emissiveIntensity, T.licht * m.emissive.g * m.emissiveIntensity, T.licht * m.emissive.b * m.emissiveIntensity];
            } else if (o === v.plate) f = g.attributes.feld.getX(i) ? schildFeld : schild;
            else if (m.map || o === v.trailer) f = [0.6, 0.6, 0.6];
            else {
              _c.copy(m.color);
              if (m.vertexColors && C) _c.setRGB(_c.r * C.getX(i), _c.g * C.getY(i), _c.b * C.getZ(i));
              f = [_c.r, _c.g, _c.b];
              if (m.emissive) l = [m.emissive.r * m.emissiveIntensity, m.emissive.g * m.emissiveIntensity, m.emissive.b * m.emissiveIntensity];
            }
            col.push(f[0], f[1], f[2]);
            if (farbe2 !== null) col2.push(...(f2 || f));
            leu.push(l[0], l[1], l[2]);
            lag.push(palette && G ? G.getX(i) : 0);
          }
        }
      }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (farbe2 !== null) out.setAttribute('color2', new THREE.Float32BufferAttribute(col2, 3));
  out.setAttribute('leuchten', new THREE.Float32BufferAttribute(leu, 3));
  out.setAttribute('lage', new THREE.Float32BufferAttribute(lag, 1));
  out.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  return out;
}

/**
 * Das Kennzeichen der Nahform (eine Fläche mit Textur) als zwei Rechtecke: links das blaue Feld (Attribut feld 1),
 * so breit wie in der Textur (SCHILD_FELD_ANTEIL), rechts der helle Grund mit der Schrift.
 */
function schildGeteilt(g) {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const xm = min.x + (max.x - min.x) * SCHILD_FELD_ANTEIL;
  const pos = [];
  const feld = [];
  for (const [x0, x1, blau] of [[min.x, xm, 1], [xm, max.x, 0]]) {
    for (const [x, y] of [[x0, min.y], [x1, min.y], [x1, max.y], [x0, min.y], [x1, max.y], [x0, max.y]]) {
      pos.push(x, y, max.z);
      feld.push(blau);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(feld.flatMap(() => [0, 0, 1]), 3));
  out.setAttribute('feld', new THREE.Float32BufferAttribute(feld, 1));
  return out;
}

// Bildpunkte je Meter und Größe eines Felds: 8 Punkte = 20 cm, ein Bildpunkt des Spiels auf 200 m (1080 Zeilen, 58°)
const PPM = 40;
const FELD = 8;
// Hintergrund, wo kein Fahrzeug ist (Fahrbahn), und Belichtung auf 0 … 255 wie am Bildschirm (ungefähr: Weiß in der
// Sonne bleibt unter dem Anschlag)
const GRUND = 0.2;
const zeig = (x) => {
  const y = Math.min(1, x * 0.42);
  return 255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055);
};
/**
 * Zwei Bilder desselben Ausschnitts in Feldern vergleichen: Unterschied je Feld (größter der drei Farbwerte, 0 … 255),
 * nur Felder, in denen eins der beiden etwas zeigt. Gibt Mittel, Größtes, Zahl der Felder und der Felder über 32, dazu
 * das Rot beider Bilder (Summe über alle Punkte, für die Lichter).
 */
function felder(a, b) {
  let n = 0;
  let summe = 0;
  let max = 0;
  let ueber = 0;
  const rot = [0, 0];
  for (let j = 0; j + FELD <= a.h; j += FELD) {
    for (let i = 0; i + FELD <= a.w; i += FELD) {
      const sa = [0, 0, 0];
      const sb = [0, 0, 0];
      let belegt = 0;
      for (let y = 0; y < FELD; y++) {
        for (let x = 0; x < FELD; x++) {
          const o = (j + y) * a.w + i + x;
          const ia = a.tief[o] !== Infinity;
          const ib = b.tief[o] !== Infinity;
          if (ia || ib) belegt++;
          for (let k = 0; k < 3; k++) {
            sa[k] += ia ? a.rgb[o * 3 + k] : GRUND;
            sb[k] += ib ? b.rgb[o * 3 + k] : GRUND;
          }
        }
      }
      if (!belegt) continue;
      rot[0] += sa[0];
      rot[1] += sb[0];
      const d = Math.max(...[0, 1, 2].map((k) => Math.abs(zeig(sa[k] / (FELD * FELD)) - zeig(sb[k] / (FELD * FELD)))));
      n++;
      summe += d;
      max = Math.max(max, d);
      if (d > 32) ueber++;
    }
  }
  return { n, mittel: summe / Math.max(1, n), max, ueber, rot };
}

// Blickrichtungen (0 von hinten, 180 von vorn) und Blickhöhen: aus dem Wagen fast waagrecht, die Drohne etwas von oben
const BLICKE = [0, 30, 90, 150, 180, 210, 270, 330];
const HOCH = [0.4, 3];
/**
 * Nahform des Fahrzeugs v gegen eine Fernform (Netze fern) aus allen Richtungen: je Blick die Zahlen von felder.
 * farbe: Wagenfarbe, in der die Palette der Fernform gelesen wird.
 */
function gegenueber(v, fern, { farbe, blicke = BLICKE, hoehen = HOCH } = {}) {
  const nah = alsBild(v, v.nah.filter((o) => o !== v.ground));
  const fernB = alsBild(v, fern, farbe);
  // (Ausschnitt um die Wagenmitte, auf ganze Bildpunkte: Das Raster liegt dann links wie rechts gleich)
  const Q = Math.ceil((v.length / 2 + 0.8) * PPM) / PPM;
  const box = [-Q, -0.4, Q, v.height + 0.6];
  const out = [];
  for (const hoch of hoehen) {
    for (const blick of blicke) {
      // Sonne fest zum Fahrzeug (schräg von hinten links), nicht zum Blick: sonst läge jede Ansicht im selben Licht
      const opt = { blick, hoch, sonne: 225 - blick + 180, box, ppm: PPM };
      const a = formbild(nah, { start: 0, count: nah.index.count }, opt);
      const b = formbild(fernB, { start: 0, count: fernB.index.count }, opt);
      out.push({ blick, hoch, flaeche: b.n / a.n, ...felder(a, b) });
    }
  }
  return out;
}

// Grenzen (Unterschied in Werten von 0 … 255 des Bilds): Mittel über alle Felder und größtes Feld je Blickklasse,
// Fläche der Fernform im Verhältnis zur Nahform, Anteil der Felder über 32. Stand am 11.12.2026: Mittel höchstens 3,5
// und größtes Feld 47 (beides Wohnmobil von vorn: Der Rand seiner Frontscheibe liegt einen Rasterpunkt, 2,5 cm,
// daneben, weil die Ecken der flächentreuen Ringe bis 2 cm außerhalb des wahren Umrisses stehen), Fläche 0,993
// (Kombi von hinten) bis 1,013 (Kombi von der Seite), über 32 höchstens 0,35 % der Felder (Wohnmobil). Die
// Gegenproben darunter liegen alle darüber, die knappste (Löcher im Heck statt Rücklichtern und Kennzeichen) mit der
// Fläche 0,956.
const GRENZEN = { mittel: 4.5, max: 55, flaeche: [0.98, 1.015], ueber: 0.005 };
const KLASSEN = { 'längs': (r) => r.blick === 0 || r.blick === 180, quer: (r) => r.blick === 90 || r.blick === 270, 'schräg': (r) => r.blick % 90 !== 0 };
/** Verstöße eines Vergleichs gegen die Grenzen (leer: gleichwertig) und die Zahlen je Blickklasse als Text. */
function urteil(R) {
  const mist = [];
  const text = [];
  for (const [name, passt] of Object.entries(KLASSEN)) {
    const L = R.filter(passt);
    if (!L.length) continue;
    const mittel = Math.max(...L.map((r) => r.mittel));
    const max = Math.max(...L.map((r) => r.max));
    const fl = [Math.min(...L.map((r) => r.flaeche)), Math.max(...L.map((r) => r.flaeche))];
    if (mittel > GRENZEN.mittel) mist.push(`${name}: Mittel ${f1(mittel)}`);
    if (max > GRENZEN.max) mist.push(`${name}: größtes Feld ${f1(max)}`);
    if (fl[0] < GRENZEN.flaeche[0] || fl[1] > GRENZEN.flaeche[1]) mist.push(`${name}: Fläche ${f3(fl[0])}–${f3(fl[1])}`);
    text.push(`${name} ${f1(mittel)} / ${f1(max)} / ${f3(fl[0])}–${f3(fl[1])}`);
  }
  const ueber = R.reduce((a, r) => a + r.ueber, 0) / R.reduce((a, r) => a + r.n, 0);
  if (ueber > GRENZEN.ueber) mist.push(`${f2(ueber * 100)} % der Felder über 32`);
  text.push(`über 32: ${f2(ueber * 100)} %`);
  return { mist, text: text.join(' | ') };
}

console.log(`Gleichwertigkeit: Fernform gegen Nahform aus ${BLICKE.length} Richtungen und ${HOCH.length} Blickhöhen, Felder von 20 cm (Mittel / größtes Feld / Fläche)`);
for (const kind of TYPEN) {
  const v = FAHRZEUG[kind];
  const U = urteil(gegenueber(v, v.fern));
  check(U.mist.length === 0, `${kind}: ${U.text}${U.mist.length ? ' – ' + U.mist.join('; ') : ''}`);
}

/**
 * Kopie eines Netzes der Fernform, verfälscht: ohne die Flächen der Spalten ohne, statt (Spalte → Spalte), um dx quer
 * versetzt; lage(Dreieck { teil, lage }): andere Lage in der Tiefe für dieses Dreieck (ohne Ergebnis bleibt seine).
 */
function verfaelscht(o, { ohne = new Set(), statt = new Map(), dx = 0, lage = null } = {}) {
  const g = o.geometry;
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const U = g.attributes.uv;
  const G = g.attributes.lage;
  const pos = [];
  const nor = [];
  const uv = [];
  const lag = [];
  for (let t = 0; t < P.count; t += 3) {
    const spalte = Math.round(U.getX(t) * 32 - 0.5);
    if (ohne.has(spalte)) continue;
    const l = lage?.({ teil: spalte, lage: G.getX(t) }) ?? G.getX(t);
    for (let i = t; i < t + 3; i++) {
      pos.push(P.getX(i) + dx, P.getY(i), P.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      uv.push(((statt.get(spalte) ?? spalte) + 0.5) / 32, U.getY(i));
      lag.push(l);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute('lage', new THREE.Float32BufferAttribute(lag, 1));
  return new THREE.Mesh(out, o.material);
}
{
  // Gegenprobe: Der Vergleich muss eine Fernform, die nicht zu ihrem Fahrzeug passt, an denselben Grenzen erkennen
  const v = FAHRZEUG.kompakt;
  const [f] = v.fern;
  const raeder = new Set([TEIL.rad, TEIL.felge, TEIL.reifen]);
  const falsch = [
    ['die Fernform des Kombis am Kompaktwagen', FAHRZEUG.kombi.fern, {}],
    ['die des Kleinwagens', FAHRZEUG.klein.fern, {}],
    ['ohne Räder', [verfaelscht(f, { ohne: raeder })], {}],
    ['Scheiben in Wagenfarbe', [verfaelscht(f, { statt: new Map([[TEIL.glas, TEIL.lack]]) })], {}],
    ['in Rot statt Blau', v.fern, { farbe: 0xc9372c }],
    ['20 cm zur Seite versetzt', [verfaelscht(f, { dx: 0.2 })], {}],
    ['ohne Rücklichter und Kennzeichen (Löcher im Heck)', [verfaelscht(f, { ohne: new Set([TEIL.licht, TEIL.schild, TEIL.schildFeld]) })], {}],
  ];
  for (const [name, netze, opt] of falsch) {
    const U = urteil(gegenueber(v, netze, opt));
    check(U.mist.length > 0, `Gegenprobe, ${name}: erkannt (${U.mist.join('; ') || U.text})`);
  }
}

/** Rahmen (x0, x1, y0, y1, z0, z1) der Ecken eines Netzes, die passt(x, Spalte) erfüllen. */
function rahmen(o, passt) {
  const P = o.geometry.attributes.position;
  const U = o.geometry.attributes.uv;
  const r = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < P.count; i++) {
    if (!passt(P.getX(i), U ? Math.round(U.getX(i) * 32 - 0.5) : -1)) continue;
    r[0] = Math.min(r[0], P.getX(i));
    r[1] = Math.max(r[1], P.getX(i));
    r[2] = Math.min(r[2], P.getY(i));
    r[3] = Math.max(r[3], P.getY(i));
    r[4] = Math.min(r[4], P.getZ(i));
    r[5] = Math.max(r[5], P.getZ(i));
  }
  return r;
}
{
  // Rücklichter und Kennzeichen liegen, wo die der Nahform liegen (dort eigene Netze auf dem Blech, hier Felder in der
  // Heckplatte): quer und in der Höhe auf den Millimeter, längs um die Dicke der aufgesetzten Leuchte davor
  let weit = 0;
  let tief = 0;
  for (const kind of TYPEN) {
    const v = FAHRZEUG[kind];
    const paare = [
      [rahmen(v.tail, (x) => x < 0), rahmen(v.fern[0], (x, s) => x < 0 && s === TEIL.licht)],
      [rahmen(v.tail, (x) => x > 0), rahmen(v.fern[0], (x, s) => x > 0 && s === TEIL.licht)],
      [rahmen(v.plate, () => true), rahmen(v.fern[0], (x, s) => s === TEIL.schild || s === TEIL.schildFeld)],
    ];
    for (const [n, f] of paare) {
      for (let k = 0; k < 4; k++) weit = Math.max(weit, Math.abs(n[k] - f[k]));
      tief = Math.max(tief, n[5] - f[5], f[4] - n[4]);
    }
  }
  check(weit < 0.001 && tief > 0 && tief < 0.05, `Rücklichter und Kennzeichen aller ${TYPEN.length} Typen liegen quer und in der Höhe, wo die der Nahform liegen (Abweichung höchstens ${f1(weit * 1000)} mm), längs in der Heckplatte: bis ${f1(tief * 100)} cm vor der Außenseite der aufgesetzten Leuchten der Nahform`);
  // Das blaue Feld des Kennzeichens: links (von hinten gesehen, also bei kleinem x), so breit wie in der Textur der
  // Nahform (src/textures.js plateTexture: 29 von 256 Texeln), so hoch wie das Schild; die beiden Farben sind die im
  // Browser gemessenen Mittel der Textur (blaues Feld, Rest) – zusammen wieder das Mittel des ganzen Schilds (0,58)
  let feldWeit = 0;
  const breit = [];
  for (const kind of TYPEN) {
    const [x0, x1, y0, y1] = rahmen(FAHRZEUG[kind].plate, () => true);
    const b = rahmen(FAHRZEUG[kind].fern[0], (x, s) => s === TEIL.schildFeld);
    const r = rahmen(FAHRZEUG[kind].fern[0], (x, s) => s === TEIL.schild);
    const xm = x0 + (x1 - x0) * SCHILD_FELD_ANTEIL;
    feldWeit = Math.max(feldWeit, Math.abs(b[0] - x0), Math.abs(b[1] - xm), Math.abs(b[2] - y0), Math.abs(b[3] - y1), Math.abs(r[0] - xm), Math.abs(r[1] - x1));
    breit.push(b[1] - b[0]);
  }
  const blau = paletteLesen(0xf2f3f0, TEIL.schildFeld);
  const hell = paletteLesen(0xf2f3f0, TEIL.schild);
  const ganz = [0, 1, 2].map((i) => blau.f[i] * SCHILD_FELD_ANTEIL + hell.f[i] * (1 - SCHILD_FELD_ANTEIL));
  check(feldWeit < 0.001 && SCHILD_FELD_ANTEIL === 29 / 256 && blau.f[2] > 2.5 * blau.f[0] && blau.f[2] < 0.5 * hell.f[2] && ganz.every((x) => Math.abs(x - 0.58) < 0.005),
    `Kennzeichen aller ${TYPEN.length} Typen: links das blaue Feld, ${[...new Set([Math.min(...breit), Math.max(...breit)].map((x) => f1(x * 100)))].join(' bis ')} cm breit wie in der Textur der Nahform (Abweichung höchstens ${f1(feldWeit * 1000)} mm); Farben ${blau.f.map(f3).join(' / ')} und ${hell.f.map(f3).join(' / ')}, zusammen das Mittel der Textur (${ganz.map(f3).join(' / ')})`);
}

// --- Genauigkeit und Ferne -----------------------------------------------------------------------------------------
console.log('Genauigkeit und Ferne: Häute, Radscheiben, Lage der Flächen in der Tiefe');
/** Dreiecke eines Netzes der Fernform: { e: drei Ecken [x, y, z], teil: Spalte der Palette, t: Nummer der ersten Ecke }. */
function dreieckeVon(o) {
  const P = o.geometry.attributes.position;
  const U = o.geometry.attributes.uv;
  const out = [];
  for (let t = 0; t < P.count; t += 3) out.push({ t, teil: Math.round(U.getX(t) * 32 - 0.5), e: [0, 1, 2].map((i) => [P.getX(t + i), P.getY(t + i), P.getZ(t + i)]) });
  return out;
}
{
  // Häute: Jede verbindet ihre Querschnitte geradlinig, die wahre Fläche wölbt sich dazwischen. Mehr als GENAU (ein
  // Achtel Bildpunkt an der Schwelle) weicht keine ab; die Regel in fernform.js setzt Querschnitte nach, bis das gilt
  const H = TYPEN.flatMap((kind) => FAHRZEUG[kind].fern[0].geometry.userData.haeute.map((h) => ({ kind, ...h, ...hautAbweichung(h) })));
  const weit = H.reduce((a, b) => (b.max > a.max ? b : a));
  const zahl = H.map((h) => h.us.length);
  check(H.length === 21 && H.every((h) => h.max <= GENAU + 1e-9) && GENAU === 0.025,
    `${H.length} Häute (Karosserien, Scheiben, Aufbauten, Fahrerhaus): Zwischen zwei Querschnitten weicht keine mehr als ${f1(GENAU * 100)} cm von der wahren Fläche ab (am weitesten ${kurz(weit)}; ${Math.min(...zahl)} bis ${Math.max(...zahl)} Querschnitte je Haut)`);
  const K = H.find((h) => h.kind === 'transporter' && h.name === 'kasten');
  const enden = hautAbweichung({ shape: K.shape, us: [K.us[0], K.us[K.us.length - 1]], ring: K.ring });
  check(enden.max > 2 * GENAU, `Gegenprobe, der Aufbau des Transporters nur mit seinen beiden Enden (so zuerst gebaut): ${f1(enden.max * 100)} cm daneben, erkannt`);

  // Radscheiben der Pkw: Sie liegen unten auf der Flanke des Reifens und oben vor dem Blech (fernform.js scheibeVor).
  // Von der Seite gesehen darf die Haut der Karosserie sie nirgends verdecken, und sie soll überall mehr als einen
  // Schritt der Tiefe an der Schwelle (knapp 1 cm) vor ihr liegen. Gemessen an der Haut selbst (ihren Dreiecken),
  // quer zum Wagen: Schnitt der Geraden durch jeden Probepunkt der Scheibe mit jedem anderen Dreieck
  const xBei = (B, y, z) => {
    const [a, b, c] = B.e;
    const d = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    if (Math.abs(d) < 1e-12) return null;
    const wb = ((y - a[1]) * (c[2] - a[2]) - (z - a[2]) * (c[1] - a[1])) / d;
    const wc = ((b[1] - a[1]) * (z - a[2]) - (b[2] - a[2]) * (y - a[1])) / d;
    return wb < 0 || wc < 0 || wb + wc > 1 ? null : a[0] + wb * (b[0] - a[0]) + wc * (c[0] - a[0]);
  };
  /** Kleinster Abstand der Radscheiben der rechten Seite vor der Haut (m); x: Lage der Scheibe, sonst die des Netzes. */
  const scheibenFrei = (kind, x = null) => {
    const D = dreieckeVon(FAHRZEUG[kind].fern[0]);
    const scheiben = D.filter((d) => (d.teil === TEIL.rad || d.teil === TEIL.felge) && d.e[0][0] > 0);
    const haut = D.filter((d) => ![TEIL.rad, TEIL.felge, TEIL.reifen].includes(d.teil));
    let min = Infinity;
    for (const S of scheiben) {
      for (let i = 0; i <= 6; i++) {
        for (let j = 0; j <= 6 - i; j++) {
          const w = [i / 6, j / 6, 1 - (i + j) / 6];
          const q = [0, 1, 2].map((k) => S.e[0][k] * w[0] + S.e[1][k] * w[1] + S.e[2][k] * w[2]);
          for (const B of haut) {
            const xh = xBei(B, q[1], q[2]);
            if (xh !== null) min = Math.min(min, (x ?? q[0]) - xh);
          }
        }
      }
    }
    return { min, n: scheiben.length };
  };
  const pkw = TYPEN.filter((k) => k !== 'lkw');
  const frei = pkw.map((kind) => ({ kind, ...scheibenFrei(kind) }));
  const knapp = frei.reduce((a, b) => (b.min < a.min ? b : a));
  check(frei.every((r) => r.n === 28 && r.min >= 0.015), `Radscheiben der ${pkw.length} Pkw-Typen (je Rad 14 Dreiecke, geprüft an 28 Probepunkten je Dreieck): Überall liegen sie mindestens ${f1(knapp.min * 100)} cm vor der Haut der Karosserie (${knapp.kind}), nirgends dahinter`);
  const flach = pkw.map((kind) => scheibenFrei(kind, CAR_TYPES[kind].half - 0.02).min);
  check(flach.every((m) => m < 0), `Gegenprobe, die ganze Scheibe auf der Flanke des Reifens: bei allen ${pkw.length} Typen hinter der Haut (bis ${f1(-Math.min(...flach) * 100)} cm), erkannt`);

  // Schritt der Tiefe im Abstand z: 24 Bit ab der nahen Ebene der Hauptkamera (src/main.js). Mit ihm rechnet die
  // Prüfung der Ferne unten, und auf ihn beziehen sich die Zentimeter in den Kommentaren von fernform.js und vehicles.js
  const quelle = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const nahEbene = Number(/const camera = new THREE\.PerspectiveCamera\(58, [^,]+, ([\d.]+), 3200\);/.exec(quelle)?.[1]);
  const schritt = (z) => (z * z) / (nahEbene * 2 ** 24);
  // Dachkappe des Transporters: Sie beginnt, wo die der Nahform beginnt, und endet an der Stirnwand des Aufbaus (die
  // Haut der Kappe trägt die Form der Nahform, shape, und ihre eigenen Querschnitte, us)
  const kappe = H.find((h) => h.kind === 'transporter' && h.name === 'kappe');
  check(nahEbene === 0.25 && kappe.us[0] === kappe.shape.u0 && kappe.us[kappe.us.length - 1] === K.us[0] && K.us[0] < kappe.shape.u1,
    `Tiefe des Bilds: 24 Bit ab der nahen Ebene ${nahEbene} m, ein Schritt auf ${FERN.ab} m ${f2(schritt(FERN.ab) * 100)} cm; die Dachkappe der Fernform des Transporters beginnt wie die der Nahform ${f2(kappe.us[0])} m hinter dem Bug und endet an der Stirnwand des Aufbaus (${f2(K.us[0])} m)`);

  // Material: Der Shader der Fernform rückt jede Ecke nach ihrer Lage in der Tiefe (fernform.js mitLage). Geprüft am
  // Shader von three.js selbst, falls der sich ändert oder src/curve.js anders projiziert
  {
    const shader = { vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, uniforms: {} };
    FAHRZEUG.kompakt.fernMats[0].onBeforeCompile(shader, null);
    const vs = shader.vertexShader;
    const zeile = /gl_Position = projectionMatrix \* mvPosition;\ngl_Position\.z -= lage \* ([0-9.e+-]+) \* gl_Position\.w;/.exec(vs);
    const schluessel = new Set(TYPEN.flatMap((k) => FAHRZEUG[k].fernMats.map((m) => m.customProgramCacheKey())));
    const nah = FAHRZEUG.kompakt.body.material.customProgramCacheKey();
    check(vs.startsWith('attribute float lage;\n') && !!zeile && vs.split('gl_Position.z').length === 2 && Math.abs(Number(zeile[1]) / (LAGE_STUFEN * 2 ** -23) - 1) < 1e-12 && LAGE_STUFEN === 4
      && schluessel.size === 1 && [...schluessel][0] === nah + '|lage',
      `Material der Fernform: Sein Shader rückt jede Ecke nach der Projektion um ${LAGE_STUFEN} Schritte der Tiefe je Lage zum Auge (${LAGE_STUFEN} · 2⁻²³ von w), wo sie im Bild steht, bleibt; ein eigenes Programm („${[...schluessel][0]}“) für alle Fernformen`);
  }

  // In der Ferne trennt die Tiefe des Bilds dicht hintereinander liegende Flächen nicht mehr: Ein Schritt ist auf
  // 300 m 2 cm, auf 500 m 6 cm und auf 1.300 m – so weit voraus setzt traffic.js den Gegenverkehr ein – 40 cm, und
  // die Grafikkarte rechnet auch nur auf etwa einen Schritt genau. Welche von zwei so dichten Flächen stehen bleibt,
  // ist dann offen. Die Fernform hält ihr Bild trotzdem: Was dicht über einer anderen Fläche liegt, ist aufgesetzt
  // und rückt im Material um LAGE_STUFEN Schritte zum Auge (die Stirnwand des Kofferaufbaus so weit weg), und Deckel,
  // die in einer anderen Form stecken, fehlen. Gerechnet in den beiden ungünstigsten Fällen (lib/formbild.mjs stufe,
  // frueh), in hellem und in dunklem Lack: das Bild mit grober Tiefe gegen das mit genauer, in Feldern von der Größe
  // eines Bildpunkts des Spiels auf dieser Entfernung – und zwar in jeder Lage, die das Raster der Bildpunkte zum
  // Fahrzeug haben kann (in Schritten von 5 cm). Jedes Bild ist die Summe aus RASTER gegeneinander versetzten Rastern:
  // Schmale Bänder zählen so nach ihrer Fläche und nicht danach, ob eine Rasterzeile sie trifft.
  // Die Zahl ist die größte, die diese Rechnung findet, keine Messung am Bild des Spiels: Dort fällt nie alles
  // zugleich ungünstig (im Browser gemessen, im wahren Bildmaßstab: tools/PRUEFEN.md).
  // Stand am 11.12.2026: Pkw, Transporter und Wohnmobil höchstens 11,7 (Wohnmobil auf 500 m), Sattelzug 18,2 (auf
  // 500 m: Die Stirnseite seines Seitenfensters, ein wenige Zentimeter breiter dunkler Streifen quer zur Wand,
  // verliert gegen sie).
  // Was bleibt, sind solche schmalen Bänder, wo zwei Flächen des Grunds aneinanderstoßen oder sich kreuzen. Die
  // Gegenproben darunter liegen alle deutlich über der Grenze ihrer Klasse
  const WEIT = [300, 500, 1300];
  const FERNGRENZE = { pkw: 15, lkw: 22 };
  const grenze = (kind) => FERNGRENZE[kind === 'lkw' ? 'lkw' : 'pkw'];
  const LACKE = [['hellem', 0xf2f3f0], ['dunklem', 0x2b2e34]];
  const FAELLE = ['die spätere Fläche gewinnt', 'die frühere bleibt'];
  const PPM_F = 20;
  const RASTER = 16;
  /** Ein Bildpunkt des Spiels auf D Metern (1080 Zeilen bei 58°), in Metern. */
  const bildpunkt = (D) => (2 * D * Math.tan((29 * Math.PI) / 180)) / 1080;
  /**
   * Summentafel eines Bilds (w × h, n Werte je Punkt) mit einem leeren Rand von rand Punkten ringsum: bei
   * (j · (w + 2 · rand + 1) + i) · n die Summe aller Punkte links unter (i, j), gezählt ab der Ecke des Rands.
   */
  const tafel = (werte, w, h, n, rand) => {
    const W1 = w + 2 * rand + 1;
    const H = h + 2 * rand;
    const S = new Float64Array(W1 * (H + 1) * n);
    const zeile = new Float64Array(n);
    for (let j = 0; j < H; j++) {
      zeile.fill(0);
      const innen = j >= rand && j < rand + h;
      for (let i = 0; i < W1 - 1; i++) {
        for (let c = 0; c < n; c++) {
          if (innen && i >= rand && i < rand + w) zeile[c] += werte[((j - rand) * w + i - rand) * n + c];
          S[((j + 1) * W1 + i + 1) * n + c] = S[(j * W1 + i + 1) * n + c] + zeile[c];
        }
      }
    }
    return S;
  };
  // (steiler als hier wird zeig nirgends: Ein Feld, dessen Licht sich um weniger als das bisher Größte durch STEIL
  // unterscheidet, kann es nicht übertreffen)
  const STEIL = 255 * 0.42 * 12.92;
  /**
   * Größter Unterschied eines Felds (von 255) je Entfernung, genaue gegen grobe Tiefe, über alle Blicke, beide
   * ungünstigen Fälle und beide Lacke: [{ max, fall, lack, blick, hoch }, …]. raster: versetzte Raster je Bild.
   */
  const inDerFerne = (v, netze, { raster = RASTER } = {}) => {
    const B = alsBild(v, netze, LACKE[0][1], LACKE[1][1]);
    const span = { start: 0, count: B.index.count };
    const Pos = B.attributes.position;
    // (Fall 0: genaue Tiefe; dann je Entfernung die beiden ungünstigen)
    const faelle = [{}, ...WEIT.flatMap((D) => [false, true].map((frueh) => ({ stufe: schritt(D), lagen: LAGE_STUFEN, frueh })))];
    // (um das Bild ein leerer Rand von der Größe des größten Felds: Fahrbahn)
    const rand = Math.round(bildpunkt(Math.max(...WEIT)) * PPM_F);
    const out = WEIT.map(() => ({ max: 0 }));
    for (const hoch of HOCH) {
      for (const blick of BLICKE) {
        // Ausschnitt: der Rahmen der Form in diesem Blick und ein Rasterpunkt ringsum (Kamera wie formbild)
        const a = (blick * Math.PI) / 180;
        const e = (hoch * Math.PI) / 180;
        const R = [Math.cos(a), 0, -Math.sin(a)];
        const U = [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)];
        const r = [Infinity, Infinity, -Infinity, -Infinity];
        for (let i = 0; i < Pos.count; i++) {
          const x = Pos.getX(i) * R[0] + Pos.getZ(i) * R[2];
          const y = Pos.getX(i) * U[0] + Pos.getY(i) * U[1] + Pos.getZ(i) * U[2];
          r[0] = Math.min(r[0], x);
          r[1] = Math.min(r[1], y);
          r[2] = Math.max(r[2], x);
          r[3] = Math.max(r[3], y);
        }
        const i0 = Math.floor(r[0] * PPM_F) - 1;
        const j0 = Math.floor(r[1] * PPM_F) - 1;
        const w = Math.ceil(r[2] * PPM_F) + 1 - i0;
        const h = Math.ceil(r[3] * PPM_F) + 1 - j0;
        // (Ende einen halben Rasterpunkt vor dem Rand: formbilder rundet die Größe auf)
        const sicht = { blick, hoch, sonne: 225 - blick + 180, box: [i0 / PPM_F, j0 / PPM_F, (i0 + w - 0.5) / PPM_F, (j0 + h - 0.5) / PPM_F], ppm: PPM_F };
        // Summen über alle Raster, je Rasterpunkt: das Bild mit genauer Tiefe in beiden Lacken (sechs Werte), die Zahl
        // der Abtastpunkte, die das Fahrzeug belegt (in allen Fällen dieselben: Die Tiefe entscheidet nur, welche Fläche
        // dort steht), und je grobem Fall der Unterschied zum genauen Bild samt dem Rahmen, in dem es einen gibt
        const genau = new Float64Array(w * h * 6);
        const belegt = new Float64Array(w * h);
        const anders = faelle.slice(1).map(() => ({ d: new Float64Array(w * h * 6), i0: w, i1: -1, j0: h, j1: -1 }));
        for (let j = 0; j < raster; j++) {
          // (Gitter vom Rang 1, mittig im Rasterpunkt: quer wie hoch so viele verschiedene Lagen wie Raster)
          const [g, ...grob] = formbilder(B, span, { ...sicht, versatz: [(j + 0.5) / raster - 0.5, (((5 * j) % raster) + 0.5) / raster - 0.5] }, faelle);
          if (g.w !== w || g.h !== h) throw new Error(`Ausschnitt ${g.w} × ${g.h} statt ${w} × ${h}`);
          for (let o = 0; o < w * h; o++) {
            if (g.tief[o] === Infinity) continue;
            belegt[o]++;
            for (let c = 0; c < 3; c++) {
              genau[o * 6 + c] += g.rgb[o * 3 + c];
              genau[o * 6 + 3 + c] += g.rgb2[o * 3 + c];
            }
          }
          grob.forEach((b, f) => {
            const A = anders[f];
            for (let o = 0; o < w * h; o++) {
              if (g.tief[o] === Infinity) continue;
              const p = o * 3;
              if (b.rgb[p] === g.rgb[p] && b.rgb[p + 1] === g.rgb[p + 1] && b.rgb[p + 2] === g.rgb[p + 2] && b.rgb2[p] === g.rgb2[p] && b.rgb2[p + 1] === g.rgb2[p + 1] && b.rgb2[p + 2] === g.rgb2[p + 2]) continue;
              for (let c = 0; c < 3; c++) {
                A.d[o * 6 + c] += b.rgb[p + c] - g.rgb[p + c];
                A.d[o * 6 + 3 + c] += b.rgb2[p + c] - g.rgb2[p + c];
              }
              const i = o % w;
              const zeile = (o - i) / w;
              A.i0 = Math.min(A.i0, i);
              A.i1 = Math.max(A.i1, i);
              A.j0 = Math.min(A.j0, zeile);
              A.j1 = Math.max(A.j1, zeile);
            }
          });
        }
        const SG = tafel(genau, w, h, 6, rand);
        const SB = tafel(belegt, w, h, 1, rand);
        const W1 = w + 2 * rand + 1;
        const H = h + 2 * rand;
        WEIT.forEach((D, k) => {
          const feld = Math.round(bildpunkt(D) * PPM_F);
          const teiler = feld * feld * raster;
          for (let fall = 0; fall < 2; fall++) {
            const A = anders[2 * k + fall];
            if (A.i1 < 0) continue;
            const SD = tafel(A.d, w, h, 6, rand);
            // (nur Felder, die einen Punkt mit Unterschied enthalten: Der Rand reicht dafür immer)
            for (let j = Math.max(0, A.j0 + rand - feld + 1); j <= Math.min(H - feld, A.j1 + rand); j++) {
              for (let i = Math.max(0, A.i0 + rand - feld + 1); i <= Math.min(W1 - 1 - feld, A.i1 + rand); i++) {
                const o00 = j * W1 + i;
                const o01 = o00 + feld;
                const o10 = (j + feld) * W1 + i;
                const o11 = o10 + feld;
                // (wo im Feld kein Fahrzeug ist: Fahrbahn)
                const leer = (teiler - (SB[o11] - SB[o01] - SB[o10] + SB[o00])) * GRUND;
                for (let c = 0; c < 6; c++) {
                  const dd = (SD[o11 * 6 + c] - SD[o01 * 6 + c] - SD[o10 * 6 + c] + SD[o00 * 6 + c]) / teiler;
                  if (Math.abs(dd) * STEIL <= out[k].max) continue;
                  const sa = (SG[o11 * 6 + c] - SG[o01 * 6 + c] - SG[o10 * 6 + c] + SG[o00 * 6 + c] + leer) / teiler;
                  const d = Math.abs(zeig(sa) - zeig(sa + dd));
                  if (d > out[k].max) out[k] = { max: d, fall, lack: c < 3 ? 0 : 1, blick, hoch };
                }
              }
            }
          }
        });
      }
    }
    return out;
  };
  // (max 0: Kein Feld unterscheidet sich, dann gibt es auch keinen Fall und keinen Blick dazu)
  const woher = (x) => (x.max > 0 ? `${FAELLE[x.fall]}, in ${LACKE[x.lack][0]} Lack, Blick ${x.blick}°` : 'kein Unterschied');
  const fern = TYPEN.map((kind) => ({ kind, r: inDerFerne(FAHRZEUG[kind], FAHRZEUG[kind].fern) }));
  const groesstes = WEIT.map((_, k) => fern.reduce((a, b) => (b.r[k].max > a.r[k].max ? b : a)));
  const drueber = fern.filter((x) => x.r.some((m) => m.max > grenze(x.kind))).map((x) => `${x.kind} ${x.r.map((m) => f1(m.max)).join(' / ')}`);
  check(drueber.length === 0,
    `in der Ferne (grobe Tiefe, beide ungünstigen Fälle, heller und dunkler Lack, ${BLICKE.length * HOCH.length} Blicke, Felder in jeder Lage): Das Bild jeder Fernform bleibt, wie es ist – größtes Feld ${WEIT.map((D, k) => `auf ${D} m ${f1(groesstes[k].r[k].max)} (${groesstes[k].kind}: ${woher(groesstes[k].r[k])})`).join(', ')}; Grenze ${FERNGRENZE.pkw} von 255, Sattelzug ${FERNGRENZE.lkw}${drueber.length ? ' – darüber: ' + drueber.join('; ') : ''}`);
  if (process.env.FERN) for (const x of fern) console.log(`      ${x.kind.padEnd(12)} ${x.r.map((m) => f1(m.max).padStart(5)).join(' ')}`);

  // Gegenproben: dieselbe Rechnung, wenn eine Gruppe von Flächen ihre Lage verliert (Grund statt aufgesetzt oder
  // zurückgesetzt). So war es zuerst gebaut: Im Spiel fraß sich auf 400 m die Wand des Fahrerhauses in die
  // Seitenscheibe des Sattelzugs und die Scheibe des Transporters in seine Dachkappe
  const ohneLage = (kind, passt) => {
    const v = FAHRZEUG[kind];
    return inDerFerne(v, [verfaelscht(v.fern[0], { lage: (d) => (passt(d) ? 0 : undefined) }), ...v.fern.slice(1)], { raster: 4 });
  };
  const proben = [
    ['alle Flächen des Kombis ohne Lage', 'kombi', () => true],
    ['alle des Sattelzugs', 'lkw', () => true],
    ['die Radscheiben des Kombis nicht aufgesetzt', 'kombi', (d) => d.teil === TEIL.rad || d.teil === TEIL.felge],
    ['die Dachkappe des Transporters nicht aufgesetzt', 'transporter', (d) => d.teil === TEIL.lack && d.lage === 1],
    ['die Stirnwand seines Kofferaufbaus nicht zurückgesetzt', 'transporter', (d) => d.lage === -1],
    ['der Alkoven des Wohnmobils nicht aufgesetzt', 'wohnmobil', (d) => d.teil === TEIL.lack && d.lage === 1],
    ['die Scheiben des Sattelzugs nicht aufgesetzt', 'lkw', (d) => d.teil === TEIL.lkwGlas],
    ['seine Sonnenblende nicht aufgesetzt', 'lkw', (d) => d.teil === TEIL.lkwBlende],
  ];
  for (const [name, kind, passt] of proben) {
    const r = ohneLage(kind, passt);
    const weitestes = r.reduce((a, b) => (b.max > a.max ? b : a));
    const erkannt = weitestes.max > 1.2 * grenze(kind);
    check(erkannt, `Gegenprobe, ${name}: ${WEIT.map((D, k) => `${D} m ${f1(r[k].max)}`).join(', ')} (${woher(weitestes)}), ${erkannt ? 'erkannt' : `nicht erkannt (verlangt: über ${f1(1.2 * grenze(kind))})`}`);
  }
}

// --- Lichter und Werte ---------------------------------------------------------------------------------------------
console.log('Lichter und Werte: Rück- und Bremslicht, Farbe, Rauheit und Metall wie bei den Materialien der Nahform');
{
  const v = FAHRZEUG.kompakt;
  const lkw = FAHRZEUG.lkw;
  const farbe = farbeVon(v);
  const T = (name, brems = false) => paletteLesen(farbe, TEIL[name], brems);
  // (die Palette hält 8 Bit je Wert: Farben auf eine Stufe genau, Rauheit und Metall auf ein Hundertstel)
  const stufe = (x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
  const gleicheFarbe = (f, c) => [c.r, c.g, c.b].every((w, i) => Math.abs(stufe(f[i]) - stufe(w)) <= 1);
  const gleicheWerte = (t, m) => Math.abs(t.r - m.roughness) < 0.01 && Math.abs(t.m - m.metalness) < 0.01;
  const blech = v.body.material;
  const glas = v.glass.material;
  const klein = v.details.material;
  check(gleicheFarbe(T('lack').f, blech.color) && gleicheWerte(T('lack'), blech) && v.fernMats.every((m) => m.envMapIntensity === blech.envMapIntensity),
    `Blech: Wagenfarbe, Rauheit ${f2(T('lack').r)}, Metall ${f2(T('lack').m)} und Spiegelung der Umgebung wie das Material der Karosserie`);
  check(gleicheFarbe(T('glas').f, glas.color) && gleicheWerte(T('glas'), glas) && glas.metalness === METALL_MAX,
    `Scheiben: Farbe, Rauheit ${f2(T('glas').r)} und Metall ${f2(T('glas').m)} wie das Glas der Nahform`);
  // Kleinteile: Jede Farbe der Palette kommt in den Kleinteilen der Nahform vor (dort als Farbe je Ecke)
  const eckfarben = (o) => {
    const C = o.geometry.attributes.color;
    const set = new Set();
    for (let i = 0; i < C.count; i++) set.add([0, 1, 2].map((k) => stufe(C.getComponent(i, k))).join());
    return set;
  };
  const inNah = (set, t) => [-1, 0, 1].some((d) => set.has(t.f.map((w) => stufe(w) + d).join())) || set.has(t.f.map(stufe).join());
  const auto = eckfarben(v.details);
  const zug = eckfarben(lkw.details);
  const teileAuto = ['felge', 'reifen', 'lippe', 'einlass'];
  const teileZug = ['lkwGlas', 'lkwStoss', 'lkwGrill', 'lkwBlende', 'lkwRahmen', 'lkwTraeger', 'lkwTank', 'lkwLampe', 'lkwSchutz', 'lkwFelge', 'reifen'];
  check(teileAuto.every((n) => inNah(auto, T(n)) && gleicheWerte(T(n), klein)) && teileZug.every((n) => inNah(zug, T(n)) && gleicheWerte(T(n), lkw.details.material)),
    `Kleinteile: ${teileAuto.length} Farben des Autos und ${teileZug.length} des Sattelzugs stehen so in den Kleinteilen der Nahform, Rauheit ${f2(T('felge').r)} und Metall ${f2(T('felge').m)} wie deren Material`);
  // Rad von der Seite: Der dunkle Ring um die Felge mischt Reifen und Radhaus, sieben zu drei (fernform.js RING_RAD:
  // ihre Anteile an dieser Fläche im Mittel der acht Typen) – in Farbe, Rauheit und Metall
  const RING = [0.7, 0.3];
  const ring = T('rad');
  const reifen = T('reifen').f;
  const radhaus = v.liners.material;
  const haus = [radhaus.color.r, radhaus.color.g, radhaus.color.b];
  const gemischt = reifen.map((w, i) => RING[0] * w + RING[1] * haus[i]);
  check(ring.f.every((w, i) => stufe(w) === stufe(gemischt[i])) && Math.abs(ring.r - (RING[0] * klein.roughness + RING[1] * radhaus.roughness)) < 0.01 && Math.abs(ring.m - (RING[0] * klein.metalness + RING[1] * radhaus.metalness)) < 0.01,
    `Rad von der Seite: Der dunkle Ring mischt Reifen und Radhaus ${RING[0] * 10} zu ${RING[1] * 10} (Farbe ${ring.f.map(stufe).join(', ')} von 255, Rauheit ${f2(ring.r)}, Metall ${f2(ring.m)})`);
  check(reifen.some((w, i) => stufe(w) !== stufe(ring.f[i])) && haus.some((w, i) => stufe(w) !== stufe(ring.f[i])),
    `Gegenprobe, der Ring ganz in der Farbe des Reifens (${reifen.map(stufe).join(', ')}) oder des Radhauses (${haus.map(stufe).join(', ')}): erkannt`);
  // Lichter
  const ruck = v.tail.material;
  v.setBrake(true);
  const stopp = v.tail.material;
  const fernStopp = v.fern[0].material;
  v.setBrake(false);
  const fernRuck = v.fern[0].material;
  check(ruck !== stopp && fernRuck === v.fernMats[0] && fernStopp === v.fernMats[1] && gleicheFarbe(T('licht').f, ruck.color) && gleicheFarbe(T('licht', true).f, stopp.color) && Math.abs(T('licht').r - ruck.roughness) < 0.01 && T('licht').m === 0,
    'Rück- und Bremslicht: setBrake wechselt das Material beider Formen, Farbe und Rauheit der Leuchte wie bei der Nahform');
  check(fernRuck.emissive.equals(ruck.emissive) && fernStopp.emissive.equals(stopp.emissive) && fernRuck.emissiveIntensity === ruck.emissiveIntensity && fernStopp.emissiveIntensity === stopp.emissiveIntensity && stopp.emissiveIntensity === LIGHTS.brake,
    `… es leuchtet in derselben Farbe und Stärke (Rücklicht ${ruck.emissiveIntensity}, Bremslicht ${stopp.emissiveIntensity})`);
  const leuchtet = Object.keys(TEIL).filter((n) => T(n).licht > 0);
  check(leuchtet.join() === 'licht' && T('licht').licht === 1, '… und nur die Rücklichter leuchten (alle anderen Flächen der Palette nicht)');
  setVehicleLights(1, true);
  const trueb = [ruck.emissiveIntensity, fernRuck.emissiveIntensity, lkw.fernMats[0].emissiveIntensity, fernStopp.emissiveIntensity];
  setVehicleLights(0, false);
  check(trueb[0] === LIGHTS.tail[1] && trueb[1] === trueb[0] && trueb[2] === trueb[0] && trueb[3] === LIGHTS.brake && fernRuck.emissiveIntensity === LIGHTS.tail[0] && ruck.emissiveIntensity === LIGHTS.tail[0],
    `… bei trübem Wetter leuchten die Rücklichter beider Formen kräftiger (${trueb[0]} statt ${LIGHTS.tail[0]}), das Bremslicht bleibt`);
  // im Bild von hinten: Das Rot, das beim Bremsen dazukommt, ist in beiden Formen gleich viel
  const hinten = { blicke: [0], hoehen: [0.4] };
  const rot = {};
  for (const kind of ['kompakt', 'transporter', 'lkw']) {
    const w = FAHRZEUG[kind];
    const [aus] = gegenueber(w, w.fern, hinten);
    w.setBrake(true);
    const [an] = gegenueber(w, w.fern, hinten);
    w.setBrake(false);
    rot[kind] = { nah: an.rot[0] - aus.rot[0], fern: an.rot[1] - aus.rot[1], max: an.max, mittel: an.mittel };
  }
  check(Object.values(rot).every((r) => r.nah > 0 && Math.abs(r.fern / r.nah - 1) < 0.1 && r.max <= GRENZEN.max && r.mittel <= GRENZEN.mittel),
    `Bremslicht im Bild von hinten: Es kommt in beiden Formen gleich viel Rot dazu (Fernform zu Nahform: ${Object.entries(rot).map(([k, r]) => `${k} ${f2(r.fern / r.nah)}`).join(', ')}), die Bilder bleiben in den Grenzen`);
  // Tiefenversatz der Nahform (AUF in vehicles.js): Ohne ihn gewinnt ab rund 130 m der Lack gegen alles Aufgesetzte,
  // bei 200 m ist die dunkle Stoßstange hell, und der Wechsel zur Fernform fiele auf (im Browser gemessen:
  // tools/fernverkehr-mess.mjs --ohne-versatz). Was hier ohne Grafik zu prüfen ist: Er steht an jedem dieser
  // Materialien und an keinem anderen, auch nicht an den Scheiben (mit einem Versatz nach hinten verschöbe sich bei
  // Transporter und Wohnmobil die Kante zwischen Frontscheibe und Dach: fernverkehr-mess --glas).
  const versatz = (m) => (m.polygonOffset ? `${m.polygonOffsetFactor}/${m.polygonOffsetUnits}` : 'keiner');
  const aufgesetzt = [];
  const ohne = [];
  for (const kind of TYPEN) {
    const w = FAHRZEUG[kind];
    w.setBrake(true);
    aufgesetzt.push(w.tail.material);
    w.setBrake(false);
    aufgesetzt.push(w.details.material, w.tail.material, w.blinkL.material, w.blinkR.material, w.plate.material);
    ohne.push((w.body || w.cab).material, ...w.fernMats, ...w.fern.flatMap((o) => o.material));
    if (w.liners) ohne.push(w.liners.material);
  }
  const streife = new Vehicle('polizei');
  const folie = streife.group.children.find((o) => o.material && o.material.transparent && o.material.depthWrite === false && o !== streife.ground);
  aufgesetzt.push(folie.material);
  const scheiben = TYPEN.map((k) => FAHRZEUG[k].glass).filter(Boolean).map((o) => o.material);
  check(aufgesetzt.every((m) => versatz(m) === '0/-4') && scheiben.length === TYPEN.length - 1 && [...scheiben, ...ohne].every((m) => versatz(m) === 'keiner'),
    `Nahform: Aufgesetztes (Kleinteile, Rück- und Bremslicht, Blinker, Kennzeichen, Folie der Polizei) trägt den Tiefenversatz ${versatz(aufgesetzt[0])}; Scheiben, Lack, Radhaus und die Fernform keinen`);
}

// --- Umschalten ----------------------------------------------------------------------------------------------------
console.log('Umschalten: Schwelle, Band, Zoom, Sonderfahrzeuge, Prüfschalter');
{
  check(FERN.ab === 200 && FERN.band === 0.05, `Schwelle ${FERN.ab} m (Entscheidung E2: Verkehr ab 200 m), Band ±${FERN.band * 100} %`);
  const v = bau('kombi', 0x8a8f96);
  const zustand = () => {
    const nah = v.nah.every((o) => o.visible);
    const fern = v.fern.every((o) => o.visible);
    const keins = v.nah.every((o) => !o.visible);
    const keinFern = v.fern.every((o) => !o.visible);
    return nah && keinFern && !v.istFern ? 'nah' : fern && keins && v.istFern ? 'fern' : 'gemischt';
  };
  // ein Wagen entfernt sich, kommt zurück, entfernt sich wieder: Form nach jedem Schritt
  const fahrt = [[150, 'nah'], [199, 'nah'], [205, 'nah'], [209.9, 'nah'], [210.1, 'fern'], [300, 'fern'], [205, 'fern'], [190.1, 'fern'], [189.9, 'nah'], [209, 'nah'], [211, 'fern']];
  const verlauf = fahrt.map(([d]) => {
    v.formNach(d);
    return zustand();
  });
  check(verlauf.join() === fahrt.map((f) => f[1]).join(), `ein Wagen, der sich entfernt und zurückkommt, wechselt bei ${FERN.ab * (1 + FERN.band)} m zur Fernform und bei ${FERN.ab * (1 - FERN.band)} m zurück, dazwischen bleibt seine Form (${verlauf.join(', ')})`);
  // frisch eingesetzt: sofort die Form seiner Seite der Schwelle
  const frisch = [[201, 'fern'], [199, 'nah'], [205, 'fern'], [195, 'nah']].map(([d, soll]) => {
    v.formNeu = true;
    v.formNach(d);
    return zustand() === soll && v.formNeu === false;
  });
  check(frisch.every(Boolean), 'ein frisch eingesetztes Fahrzeug nimmt sofort die Form seiner Seite der Schwelle (201 m fern, 199 m nah), ohne das Band abzuwarten');
  // Zoom: Die Schwelle wächst mit der Brennweite
  const kamera = (fov) => {
    const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.25, 3200);
    c.updateProjectionMatrix();
    return c;
  };
  const z29 = fernZoom(kamera(29));
  check(Math.abs(fernZoom(kamera(58)) - 1) < 1e-9 && fernZoom(kamera(75)) === 1 && Math.abs(z29 - Math.tan((29 * Math.PI) / 180) / Math.tan((14.5 * Math.PI) / 180)) < 1e-9,
    `Zoom: Faktor 1 beim Blickwinkel der Fahrt (58°) und bei weiterem Winkel, ${f2(z29)} bei 29° (die Schwelle liegt dann bei ${Math.round(FERN.ab * z29)} m)`);
  v.formNeu = true;
  v.formNach(300, z29);
  const gezoomt = zustand();
  v.formNeu = true;
  v.formNach(450, z29);
  check(gezoomt === 'nah' && zustand() === 'fern', '… herangeholt bleibt ein Wagen auf 300 m in der Nahform, auf 450 m zeigt er die Fernform');
  // Was die Fernform nicht zeigt und was bleibt
  v.setFern(true);
  check(v.ground.visible === false && v.blinkL.visible === false && v.blinkR.visible === false && v.fern.every((o) => o.castShadow === false) && v.body.castShadow === true,
    'in der Fernform: kein Bodenschatten, kein Schattenwurf; die Blinker bleiben eigene Netze (unsichtbar, solange sie nicht leuchten)');
  v.setBlink(-1);
  let an = 0;
  let dunkel = 0;
  for (let i = 0; i < 40; i++) {
    v.updateLights(i * 0.05);
    if (v.blinkL.visible) an++;
    else dunkel++;
  }
  const rechts = v.blinkR.visible;
  v.setBlink(0);
  check(an >= 10 && dunkel >= 10 && rechts === false && zustand() === 'fern' && v.blinkL.visible === false, `… und blinken in der Fernform weiter (links gesetzt: in 2 s ${an} von 40 Bildern an, rechts nie)`);
  v.setBrake(true);
  const bremstFern = v.fern[0].material === v.fernMats[1];
  v.setFern(false);
  const bremstNah = v.tail.material !== FAHRZEUG.kombi.tail.material;
  v.setBrake(false);
  check(bremstFern && bremstNah && v.fern[0].material === v.fernMats[0], 'das Bremslicht gilt für beide Formen zugleich (ein Wechsel der Form mitten im Bremsen zeigt es weiter)');
  // Sonderfahrzeuge
  const sonder = ['polizei', 'begleit', 'schwer'].map((kind) => {
    const s = new Vehicle(kind);
    const sicht = () => s.group.children.map((o) => o.visible).join();
    const vorher = sicht();
    s.formNeu = true;
    s.formNach(500);
    s.setFern(true);
    return s.fern === null && s.istFern === false && sicht() === vorher;
  });
  check(sonder.every(Boolean), 'Polizei, Begleitfahrzeug und Schwertransport haben keine Fernform und bleiben auf jede Entfernung, wie sie sind');
  // Prüfschalter
  setFernVerkehr(false);
  v.formNach(500);
  const aus = zustand();
  setFernVerkehr('immer');
  v.formNach(5);
  const immer = zustand();
  setFernVerkehr(true);
  v.formNach(195);
  const danach = zustand();
  v.formNeu = false;
  setFernVerkehr('immer');
  v.formNach(5);
  setFernVerkehr(true);
  v.formNach(205);
  check(aus === 'nah' && immer === 'fern' && danach === 'nah' && zustand() === 'fern', 'Prüfschalter: false zeigt überall die Nahform (wie vor Paket B2), „immer“ überall die Fernform; zurück auf true gilt sofort wieder die Seite der Schwelle');
}

// --- Im Verkehr ----------------------------------------------------------------------------------------------------
console.log('Im Verkehr: Traffic.formen und Gegenverkehr.formen');
{
  const { Traffic, augenAbstand } = await import('../src/world/traffic.js');
  const { Gegenverkehr } = await import('../src/world/xxl/gegenverkehr.js');
  const { mulberry32 } = await import('../src/util.js');
  Math.random = mulberry32(7);
  const tr = new Traffic({ add() {} });
  tr.reset();
  const P = { s: 5000, x: 0, speed: 30, v: 30, len: 4.7, w: 1.9 };
  const env = { difficulty: 0.5, leftOpen: false, rain: 0 };
  tr.update(1 / 30, 100, P, env);
  tr.populate(P.s, P.speed);
  tr.placeAll(P.s);
  const alle = () => [...tr.cars, ...tr.oncoming].map((c) => c.v);
  const eine = (v) => !v.fern || (v.nah.every((o) => o.visible) && v.fern.every((o) => !o.visible) && !v.istFern) || (v.fern.every((o) => o.visible) && v.nah.every((o) => !o.visible) && v.istFern);
  // Vier stehen fest (die vier entferntesten, umgesetzt), zwei voraus jenseits der Schwelle, zwei dahinter diesseits:
  // Wo die übrigen stehen, hängt an der Zufallsfolge (in der Rüttel-Probe kamen beim Vorfahren unten mit einem Wurf
  // mehr nur 3 Wechsel statt 7 zustande). Rückt das Auge 200 m vor, wechselt jedes der vier genau einmal: die beiden
  // voraus bei 190 m zur Nahform, die beiden dahinter bei 210 m zur Fernform
  const FEST = [[-3.6, -330], [3.6, -260], [-3.6, 120], [3.6, 170]];
  const weitWeg = alle().filter((v) => v.fern).sort((a, b) => augenAbstand(b, 0, 0) - augenAbstand(a, 0, 0));
  weitWeg.slice(0, FEST.length).forEach((v, k) => v.group.position.set(FEST[k][0], v.group.position.y, FEST[k][1]));
  // Auge am Wagen des Spielers (Ursprung des Rahmens), 1,2 m über der Straße: Der Abstand zählt am Boden
  tr.formen(0, 0, 1);
  const V = alle();
  const mitFern = V.filter((v) => v.fern);
  const fern = mitFern.filter((v) => v.istFern);
  const richtig = mitFern.every((v) => v.istFern === augenAbstand(v, 0, 0) > FERN.ab);
  check(V.length > FEST.length && fern.length >= 2 && mitFern.length - fern.length >= 2 && V.every(eine) && richtig,
    `${V.length} Fahrzeuge einer frisch befahrenen Autobahn (beide Richtungen, ${FEST.length} davon an festen Plätzen): jedes zeigt genau eine Form, ${fern.length} jenseits von ${FERN.ab} m die Fernform, ${mitFern.length - fern.length} davor die Nahform`);
  // Das Auge rückt in kleinen Schritten vor: Niemand wechselt innerhalb des Bands, jeder spätestens an dessen Rand
  let wechsel = 0;
  let imBand = 0;
  let falsch = 0;
  for (let i = 1; i <= 400; i++) {
    const vorher = V.map((v) => v.istFern);
    tr.formen(0, -i * 0.5, 1);
    V.forEach((v, k) => {
      if (!v.fern) return;
      const d = augenAbstand(v, 0, -i * 0.5);
      if (v.istFern !== vorher[k]) {
        wechsel++;
        if (d > FERN.ab * (1 - FERN.band) + 0.6 && d < FERN.ab * (1 + FERN.band) - 0.6) imBand++;
      }
      if ((d > FERN.ab * (1 + FERN.band) && !v.istFern) || (d < FERN.ab * (1 - FERN.band) && v.istFern)) falsch++;
    });
  }
  check(wechsel >= 4 && imBand === 0 && falsch === 0 && V.every(eine), `das Auge fährt 200 m vor: ${wechsel} Wechsel, keiner innerhalb des Bands, niemand außerhalb des Bands in der falschen Form`);
  // Zoom: herangeholt zeigen mehr Fahrzeuge die Nahform
  for (const v of V) v.formNeu = true;
  tr.formen(0, 0, 2);
  const fernZoom2 = mitFern.filter((v) => v.istFern).length;
  check(fernZoom2 < fern.length && mitFern.every((v) => v.istFern === augenAbstand(v, 0, 0) > 2 * FERN.ab), `mit doppelter Brennweite liegt die Schwelle bei ${2 * FERN.ab} m: ${fernZoom2} statt ${fern.length} in der Fernform`);
  // Vorrat: Ein Fahrzeug, das in der Fernform ausgemustert wurde, kommt beim nächsten Einsatz frisch (formNeu)
  const weit = mitFern.find((v) => v.istFern);
  for (const v of V) v.formNeu = true;
  tr.formen(0, 0, 1);
  const warFern = weit.istFern;
  tr.releaseVehicle(weit);
  const wieder = tr.acquire(weit.kind);
  // (195 m: im Band – ohne formNeu bliebe es dort in der Fernform, in der es zuletzt stand)
  wieder.group.position.set(0, 0, -195);
  const neu = wieder.formNeu;
  wieder.formNach(augenAbstand(wieder, 0, 0), 1);
  check(warFern && wieder === weit && neu === true && wieder.istFern === false && eine(wieder), 'ein Fahrzeug aus dem Vorrat nimmt beim Einsetzen sofort die Form seines neuen Platzes (195 m: Nahform), auch wenn es zuletzt die Fernform zeigte');
  // Gegenverkehr der Landstraße: derselbe Weg
  const G = new Gegenverkehr(null, { rnd: mulberry32(3) });
  const abstaende = [40, 150, 195, 205, 260, 420];
  for (const d of abstaende) {
    const g = G.acquire(d % 2 ? 'kompakt' : 'transporter');
    g.group.position.set(-3.2, 0, -d);
    G.cars.push({ v: g });
  }
  const neuG = G.cars.every((c) => c.v.formNeu === true);
  G.formen(0, 0, 1);
  check(neuG && G.cars.every((c, i) => c.v.istFern === abstaende[i] > FERN.ab && eine(c.v)), `Gegenverkehr der Landstraße: Fahrzeuge auf ${abstaende.join(', ')} m zeigen nach formen die Form ihrer Seite der Schwelle`);
  // … und auch dort nimmt eins aus dem Vorrat sofort die Form seines neuen Platzes
  const letzter = G.cars.pop();
  const warFernG = letzter.v.istFern;
  G.release(letzter);
  const wiederG = G.acquire(letzter.v.kind);
  wiederG.group.position.set(-3.2, 0, -195);
  G.cars.push({ v: wiederG });
  G.formen(0, 0, 1);
  check(warFernG && wiederG === letzter.v && wiederG.istFern === false && eine(wiederG), '… und eins aus dem Vorrat nimmt beim Einsetzen sofort die Form seines neuen Platzes (zuletzt 420 m in der Fernform, jetzt 195 m: Nahform)');
  Math.random = zufall;
}

console.log(fails ? `${fails} FEHLER (${checks} Prüfungen)` : `fernverkehr-test: alles in Ordnung (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);

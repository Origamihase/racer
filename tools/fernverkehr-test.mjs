// Die drei Formen der Fahrzeuge des Verkehrs (src/models/karosserie.js und sattelzug.js stufe, models/vehicles.js MITTE
// und FERN) ohne Grafik: node tools/fernverkehr-test.mjs
//
// Bis 40 m vom Auge zeigt ein Fahrzeug jede Einzelheit (5.200 bis 7.300 Dreiecke), bis 200 m seine mittlere Form (1.400
// bis 2.350), dahinter die ferne (450 bis 1.000, beim Sattelzug dazu die Plane). Kein Wechsel soll im Bild auffallen,
// und er darf am Spiel nichts ändern. (Die Fernform gibt es seit Paket B2 der Ausbaustufe „Stylized 3D“, die mittlere
// seit den neuen Karosserien vom 23.12.2026.)
//   1. Bau: Dreiecke und Zeichenaufrufe je Typ, Lagen in der Tiefe, eine Palette, ein Satz Texturen und ein
//      Shader-Programm für alle (in jeder Form, auch für das Muster, mit dem main/aufwaermen.js es beim Laden
//      übersetzt), die Zufallsfolge des Spiels bleibt, wo sie war (tools/PRUEFEN.md „Zufall“).
//   2. Gleichwertigkeit: jede Form gegen die nächste gezeichnet (tools/lib/formbild.mjs: Umriss, Grundfarben und
//      mattes Licht wie bei schönem Wetter), verglichen in Feldern, so groß wie ein Bildpunkt an der Schwelle: 4 cm auf
//      40 m, 20 cm auf 200 m. Dazu die Gegenproben, dass der Vergleich eine falsche Form auch erkennt.
//      Was erst die Grafikkarte zeigt (Spiegelung des Himmels in Lack und Scheiben, Tonwerte, Dunst), misst
//      tools/fernverkehr-mess.mjs im Browser im wahren Bildmaßstab.
//   3. Ferne: Weit hinter der Schwelle (auf 300, 500 und 1.300 m), wo die Tiefe des Bilds dicht liegende Flächen nicht
//      mehr trennt, bleibt das Bild der Form, wie es ist: Aufgesetzte Flächen rücken im Material in der Tiefe zum
//      Auge (Attribut lage). Gerechnet in beiden ungünstigen Fällen der groben Tiefe und in hellem wie in dunklem Lack.
//      Ebenso die mittlere Form dort, wo sie am weitesten weg ist, und die Sonderfahrzeuge, die sie bis zuletzt zeigen.
//   4. Lichter und Werte: Scheinwerfer, Rück- und Bremslicht in allen Formen gleich hell, Rauheit und Metall,
//      Tiefenversatz.
//   5. Umschalten: Schwellen, Bänder, Zoom, frisch eingesetzte Fahrzeuge, Blinker, rollende Räder, Sonderfahrzeuge.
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
const { Vehicle, CAR_TYPES, COLORS, FERN, MITTE, LIGHTS, fernZoom, setVehicleLights, prewarmVehicles } = await import('../src/models/vehicles.js');
const { TEIL, SPALTEN, RAD_MASS, FARBEN_MAX, LAGE_STUFEN, SCHILD_FELD_ANTEIL, paletteLesen, paletteUv, fernMuster } = await import('../src/models/fernform.js');
const { ohneWurf } = await import('../src/util.js');
const { METALL_MAX } = await import('../src/curve.js');
const TYPEN = [...Object.keys(CAR_TYPES), 'lkw'];
// (gezählt ab hier: Was die Module beim Laden ziehen, hängt an der Reihenfolge der Importe. Und einmal vorher
// gewürfelt: Die Rüttel-Probe, tools/lib/ruettel.mjs, lässt den Würfel beim ersten Wurf K Zahlen wegwerfen. Bis Paket B3
// zogen die Importe; seit lib/formbild.mjs curve.js lädt, bevor dieser Würfel liegt, fiel das sonst ins Gezählte)
Math.random();
saat = 12345;
wuerfe = 0;
const gezogen = {};
let vor = wuerfe;
prewarmVehicles(0);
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

// Dreiecke der Fernform je Typ (Sattelzug: dazu die Plane mit 10). Wer hier etwas ändert, ändert die Last
// (tools/welt-probe.mjs) und das Bild ab der Schwelle. Bis zum 23.12.2026: 805 bis 973, Sattelzug 1.008
const DREIECKE = { klein: 448, kompakt: 478, limo: 482, kombi: 490, suv: 510, sport: 466, transporter: 488, wohnmobil: 624, lkw: 1000 };
// … davon mit eigener Lage in der Tiefe des Bilds (Attribut lage, fernform.js LAGE_STUFEN). Was aufgesetzt ist, scheint
// in der Ferne durch alles, was dicht vor ihm liegt: Jede Fläche mehr will geprüft sein. Mehr als ein paar Lagen darf
// keine haben, sonst schiene sie auch durch, was wirklich vor ihr steht
const LAGEN = { klein: 238, kompakt: 252, limo: 270, kombi: 264, suv: 284, sport: 270, transporter: 248, wohnmobil: 244, lkw: 334 };
const LAGE_MAX = 5;

const dreiecke = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
/** Zeichenaufrufe eines Netzes in einem Durchgang: je Gruppe mit eigenem Material einer. */
const aufrufe = (o) => (Array.isArray(o.material) ? o.geometry.groups.length : 1);
/** Fahrzeug in einer festen Farbe, der Sattelzug mit der ersten Firma. */
const bau = (kind, color) => new Vehicle(kind, { color, plate: 'FD-BR 1', company: 0 });
const farbeVon = (v) => v.farbe;

console.log('Bau: ein Netz und ein Material je Fahrzeug');
check(JSON.stringify(gezogen) === JSON.stringify(WUERFE) && gezogenGesamt === WUERFE_GESAMT, `der Bau zieht so viele Zahlen aus Math.random wie vor Paket B2 (Vorwärmen ${gezogen.prewarm}, dazu je drei Fahrzeuge von elf Arten, zusammen ${gezogenGesamt}): Die Fernformen ziehen keine`);
const FAHRZEUG = {};
for (const kind of TYPEN) {
  const v = (FAHRZEUG[kind] = bau(kind, 0x2f5fa8));
  const nah = v.nah.filter((o) => o !== v.ground);
  const nahDreiecke = nah.reduce((a, o) => a + dreiecke(o), 0);
  const [N0, N1] = v.formenNah;
  const nahAufrufe = v.nah.reduce((a, o) => a + aufrufe(o), 0);
  const fernAufrufe = v.fern.reduce((a, o) => a + aufrufe(o), 0);
  const lkw = kind === 'lkw';
  const G = v.fern[0].geometry;
  check(dreiecke(v.fern[0]) === DREIECKE[kind] && v.fern.length === (lkw ? 2 : 1) && fernAufrufe === (lkw ? 3 : 1) && (!lkw || dreiecke(v.fern[1]) === 10),
    `${kind}: ${v.fern.map(dreiecke).join(' + ')} Dreiecke in ${fernAufrufe} ${fernAufrufe === 1 ? 'Zeichenaufruf' : 'Zeichenaufrufen'} statt ${nahDreiecke} in ${nahAufrufe} (Nahform mit Bodenschatten, ohne Blinker)`);
  check(N0 === v.koerper.geometry && N1.index.count < 0.42 * N0.index.count && G.index.count < 0.5 * N1.index.count && Object.keys(N1.attributes).sort().join() === Object.keys(G.attributes).sort().join() && Object.keys(N0.attributes).sort().join() === Object.keys(G.attributes).sort().join(),
    `… dazwischen die mittlere Form mit ${N1.index.count / 3}: jede der drei höchstens halb so aufwendig wie die davor, alle mit denselben Attributen`);
  check(!!G.index && G.index.count === DREIECKE[kind] * 3 && G.attributes.position.count < G.index.count && !!G.boundingSphere && !!G.boundingBox && ['lage', 'normal', 'position', 'uv'].join() === Object.keys(G.attributes).sort().join(), `… ein Netz mit geteilten Ecken (${G.attributes.position.count} für ${DREIECKE[kind]} Dreiecke): je Ecke Ort, Normale, Spalte der Palette und Lage in der Tiefe; Hüllen gerechnet`);
  // Lage in der Tiefe: je Dreieck eine (ganze Stufen: über 0 aufgesetzt, 0 Grund)
  const Lg = G.attributes.lage;
  const I = G.index.array;
  let gelegt = 0;
  let eine = Lg.itemSize === 4;
  for (let t = 0; t < I.length; t += 3) {
    const l = Lg.getX(I[t]);
    eine &&= Number.isInteger(l) && l >= 0 && l <= LAGE_MAX && Lg.getX(I[t + 1]) === l && Lg.getX(I[t + 2]) === l;
    if (l > 0) gelegt++;
  }
  check(eine && gelegt === LAGEN[kind], `… Lage in der Tiefe je Dreieck: ${gelegt} aufgesetzt, alle anderen Grund`);
  check(v.fern.every((o) => o.visible === false && o.castShadow === false && o.parent === v.group) && v.nah.every((o) => o.visible) && v.istFern === false, '… die Fernform hängt unsichtbar am Fahrzeug, wirft keinen Schatten; zuerst gilt die Nahform');
  // jede Normale hat die Länge 1, jede Ecke zeigt auf die Mitte einer Spalte, die es gibt
  let sauber = true;
  const N = G.attributes.normal;
  const U = G.attributes.uv;
  const spalten = new Set();
  for (let i = 0; i < N.count; i++) {
    sauber &&= Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-4;
    const s = U.getX(i) * SPALTEN - 0.5;
    sauber &&= Math.abs(s - Math.round(s)) < 1e-4 && Math.abs(U.getY(i) - paletteUv(0)[1]) < 1e-6;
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
/** Schatten einer Ecke (Anteil des Lichts, den er nimmt), wie der Shader ihn rechnet: fernform.js mitLage, DUNKEL. */
const schattenAn = (G, P, i) => Math.max(G.getY(i), G.getW(i) > 0 ? 0.35 * Math.min(1, Math.max(0, (P.getY(i) / G.getW(i) - 1) * 1.1)) : 0);
/**
 * Netze als eine Geometrie für formbild: Lage, Normale, Grundfarbe (linear) und Leuchten je Ecke. Flächen mit gemalter
 * Textur (Kennzeichen, Plane) bekommen eine feste Farbe, in jeder Form dieselbe; das Kennzeichen, nah und mittel ein
 * eigenes Netz, ist dafür wie seine Textur geteilt (links das blaue Feld, schildGeteilt). Rück- oder Bremslicht nach
 * dem Stand des Fahrzeugs v; farbe: Wagenfarbe, in der die Palette gelesen wird. Mit farbe2 trägt die Geometrie dazu
 * die Grundfarben derselben Form in dieser zweiten Wagenfarbe (color2: formbild zeichnet dann beide Bilder in einem
 * Durchgang). Die Lage jeder Ecke (aufgesetzt oder Grund) kommt als Attribut lage mit, und ob sie zu einem Scheinwerfer
 * gehört, als Attribut vorn.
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
  const weiss = [];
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
      // (nur die Materialien der Palette lesen, wo es leuchtet, aus einer Textur)
      const palette = !!m.emissiveMap;
      const beide = m.side === THREE.DoubleSide;
      // (ein eigenes Netz rückt mit dem Tiefenversatz seines Materials zum Auge, wie eine Lage)
      const versatz = m.polygonOffset ? -m.polygonOffsetUnits / LAGE_STUFEN : 0;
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
            let w = 0;
            if (palette) {
              const T = paletteLesen(farbe, Math.round(U.getX(i) * SPALTEN - 0.5), v.brake);
              f = T.f;
              w = T.vorn;
              if (farbe2 !== null) f2 = paletteLesen(farbe2, Math.round(U.getX(i) * SPALTEN - 0.5), v.brake).f;
              l = [T.licht * m.emissive.r * m.emissiveIntensity, T.licht * m.emissive.g * m.emissiveIntensity, T.licht * m.emissive.b * m.emissiveIntensity];
            } else if (o === v.plate) f = g.attributes.feld.getX(i) ? schildFeld : schild;
            else if (m.map || o === v.trailer) f = [0.6, 0.6, 0.6];
            else {
              _c.copy(m.color);
              if (m.vertexColors && C) _c.setRGB(_c.r * C.getX(i), _c.g * C.getY(i), _c.b * C.getZ(i));
              f = [_c.r, _c.g, _c.b];
              if (m.emissive) l = [m.emissive.r * m.emissiveIntensity, m.emissive.g * m.emissiveIntensity, m.emissive.b * m.emissiveIntensity];
            }
            // (Schatten der Ecke: Der Shader nimmt ihr diesen Anteil am Licht, fernform.js DUNKEL)
            const hell = palette ? 1 - schattenAn(G, P, i) : 1;
            col.push(f[0] * hell, f[1] * hell, f[2] * hell);
            if (farbe2 !== null) col2.push(...(f2 || f).map((w) => w * hell));
            leu.push(l[0], l[1], l[2]);
            weiss.push(w);
            lag.push(palette ? G.getX(i) : versatz);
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
  out.setAttribute('vorn', new THREE.Float32BufferAttribute(weiss, 1));
  out.setAttribute('lage', new THREE.Float32BufferAttribute(lag, 1));
  out.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  return out;
}

/**
 * Das Kennzeichen (vorn und hinten je eine Fläche mit Textur) als je zwei Rechtecke: links, von dort gesehen, das blaue
 * Feld (Attribut feld 1), so breit wie in der Textur (SCHILD_FELD_ANTEIL), rechts der helle Grund mit der Schrift.
 */
function schildGeteilt(g) {
  const pos = [];
  const nor = [];
  const feld = [];
  for (const d of [1, -1]) {
    const [x0, x1, y0, y1, z0, z1] = rahmen(g, (t) => t.nz * d > 0);
    const xm = d > 0 ? x0 + (x1 - x0) * SCHILD_FELD_ANTEIL : x1 - (x1 - x0) * SCHILD_FELD_ANTEIL;
    for (const [a, b, blau] of d > 0 ? [[x0, xm, 1], [xm, x1, 0]] : [[xm, x1, 1], [x0, xm, 0]]) {
      const [l, r] = d > 0 ? [a, b] : [b, a];
      for (const [x, y] of [[l, y0], [r, y0], [r, y1], [l, y0], [r, y1], [l, y1]]) {
        pos.push(x, y, d > 0 ? z1 : z0);
        nor.push(0, 0, d);
        feld.push(blau);
      }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('feld', new THREE.Float32BufferAttribute(feld, 1));
  return out;
}

/** Rahmen (x0, x1, y0, y1, z0, z1) der Dreiecke einer Geometrie, die passt({ teil, x, y, z (Mitte), nz }) erfüllen. */
function rahmen(g, passt) {
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const U = g.attributes.uv;
  const r = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  const n = g.index ? g.index.count : P.count;
  for (let t = 0; t < n; t += 3) {
    const e = [0, 1, 2].map((k) => (g.index ? g.index.getX(t + k) : t + k));
    const [x, y, z] = ['getX', 'getY', 'getZ'].map((k) => (P[k](e[0]) + P[k](e[1]) + P[k](e[2])) / 3);
    if (!passt({ teil: U ? Math.round(U.getX(e[0]) * SPALTEN - 0.5) : -1, x, y, z, nz: N.getZ(e[0]) })) continue;
    for (const i of e) {
      r[0] = Math.min(r[0], P.getX(i));
      r[1] = Math.max(r[1], P.getX(i));
      r[2] = Math.min(r[2], P.getY(i));
      r[3] = Math.max(r[3], P.getY(i));
      r[4] = Math.min(r[4], P.getZ(i));
      r[5] = Math.max(r[5], P.getZ(i));
    }
  }
  return r;
}

/** Ein Bildpunkt des Spiels auf D Metern (1080 Zeilen bei 58°), in Metern. */
const bildpunkt = (D) => (2 * D * Math.tan((29 * Math.PI) / 180)) / 1080;
// Blickrichtungen (0 von hinten, 180 von vorn) und Blickhöhen: aus dem Wagen fast waagrecht, die Drohne etwas von oben
const BLICKE = [0, 30, 90, 150, 180, 210, 270, 330];
const HOCH = [0.4, 3];
/**
 * Die beiden Wechsel der Form: ab welcher Entfernung, Bildpunkte je Meter und Größe eines Felds (feld Bildpunkte: ein
 * Bildpunkt des Spiels an der Schwelle), Blicke, und die Grenzen dafür, dass man ihn nicht sieht (Unterschied in Werten
 * von 0 … 255 des Bilds): Mittel über alle Felder eines Blicks, größtes Feld, Anteil der Felder über 32 (ueber) und
 * belegte Fläche der gröberen Form im Verhältnis zur feineren. Sie liegen ein Zehntel über dem, was die Formen am
 * 23.12.2026 erreichen; dass sie Fehler erkennen, zeigen die Gegenproben darunter. Auf 40 m gibt es keine Grenze für das
 * einzelne Feld: Eine Naht, ein Emblem oder ein Türgriff, die dort wegfallen, sind selbst einen Bildpunkt groß.
 */
const WECHSEL = {
  mittel: {
    form: 1, statt: 'nah', ab: MITTE.ab, ppm: 100, feld: 4, blicke: [0, 30, 90, 150, 180], hoehen: [3],
    grenzen: { mittel: 7.5, max: Infinity, ueber: 0.035, flaeche: [0.985, 1.005] },
  },
  fern: {
    form: 2, statt: 'mittel', ab: FERN.ab, ppm: 40, feld: 8, blicke: BLICKE, hoehen: HOCH,
    grenzen: { mittel: 8, max: 74, ueber: 0.0135, flaeche: [0.968, 1.02] },
  },
};
// Hintergrund, wo kein Fahrzeug ist (Fahrbahn), und Belichtung auf 0 … 255 wie am Bildschirm (ungefähr: Weiß in der
// Sonne bleibt unter dem Anschlag)
const GRUND = 0.2;
const zeig = (x) => {
  const y = Math.min(1, x * 0.42);
  return 255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055);
};
/**
 * Zwei Bilder desselben Ausschnitts in Feldern (FELD × FELD Bildpunkte) vergleichen: Unterschied je Feld (größter der
 * drei Farbwerte, 0 … 255), nur Felder, in denen eins der beiden etwas zeigt. Gibt Mittel, Größtes, Zahl der Felder und
 * der Felder über 32.
 */
function felder(a, b, FELD) {
  let n = 0;
  let summe = 0;
  let max = 0;
  let ueber = 0;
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
      const d = Math.max(...[0, 1, 2].map((k) => Math.abs(zeig(sa[k] / (FELD * FELD)) - zeig(sb[k] / (FELD * FELD)))));
      n++;
      summe += d;
      max = Math.max(max, d);
      if (d > 32) ueber++;
    }
  }
  return { n, mittel: summe / Math.max(1, n), max, ueber };
}

/** Die Netze einer Form (0 nah, 1 mittel, 2 fern) des Fahrzeugs v: ohne Bodenschatten, Blinker und die Folie der Polizei. */
function netzeVon(v, form) {
  if (form === 2) return v.fern;
  return v.group.children.filter((o) => o.visible && o !== v.ground && !v.fern?.includes(o) && !o.material.transparent);
}
/** Eine Form des Fahrzeugs v als Geometrie für formbild (alsBild). */
function formAls(v, form, farbe, farbe2) {
  v.setStufe(form === 1 ? 1 : 0);
  const g = alsBild(v, netzeVon(v, form), farbe, farbe2);
  v.setStufe(0);
  return g;
}

/** Zwei Geometrien des Fahrzeugs v (formAls, alsBild) an einem Wechsel W gegeneinander: je Blick die Zahlen von felder. */
function gegenueber(v, a, b, { ppm, feld, blicke, hoehen }) {
  // (Ausschnitt um die Wagenmitte, auf ganze Bildpunkte: Das Raster liegt dann links wie rechts gleich)
  const Q = Math.ceil((v.length / 2 + 0.8) * ppm) / ppm;
  const box = [-Q, -0.4, Q, v.height + 0.6];
  const out = [];
  for (const hoch of hoehen) {
    for (const blick of blicke) {
      // Sonne fest zum Fahrzeug (schräg von hinten links), nicht zum Blick: sonst läge jede Ansicht im selben Licht
      const opt = { blick, hoch, sonne: 225 - blick + 180, box, ppm };
      const [A, B] = [a, b].map((g) => formbild(g, { start: 0, count: g.index.count }, opt));
      out.push({ blick, hoch, flaeche: B.n / A.n, ...felder(A, B, feld) });
    }
  }
  return out;
}

const KLASSEN = { 'längs': (r) => r.blick === 0 || r.blick === 180, quer: (r) => r.blick === 90 || r.blick === 270, 'schräg': (r) => r.blick % 90 !== 0 };
/** Verstöße eines Vergleichs gegen die Grenzen des Wechsels (leer: gleichwertig) und die Zahlen je Blickklasse als Text. */
function urteil(R, { grenzen }) {
  const mist = [];
  const text = [];
  for (const [name, passt] of Object.entries(KLASSEN)) {
    const L = R.filter(passt);
    if (!L.length) continue;
    const mittel = Math.max(...L.map((r) => r.mittel));
    const max = Math.max(...L.map((r) => r.max));
    const fl = [Math.min(...L.map((r) => r.flaeche)), Math.max(...L.map((r) => r.flaeche))];
    if (mittel > grenzen.mittel) mist.push(`${name}: Mittel ${f1(mittel)}`);
    if (max > grenzen.max) mist.push(`${name}: größtes Feld ${f1(max)}`);
    if (fl[0] < grenzen.flaeche[0] || fl[1] > grenzen.flaeche[1]) mist.push(`${name}: Fläche ${f3(fl[0])}–${f3(fl[1])}`);
    text.push(`${name} ${f1(mittel)} / ${f1(max)} / ${f3(fl[0])}–${f3(fl[1])}`);
  }
  const ueber = R.reduce((a, r) => a + r.ueber, 0) / R.reduce((a, r) => a + r.n, 0);
  if (ueber > grenzen.ueber) mist.push(`${f2(ueber * 100)} % der Felder über 32`);
  text.push(`über 32: ${f2(ueber * 100)} %`);
  return { mist, text: text.join(' | ') };
}

const SONDER = Object.fromEntries(['polizei', 'begleit', 'schwer'].map((kind) => [kind, new Vehicle(kind)]));
for (const [name, W] of Object.entries(WECHSEL)) {
  console.log(`Gleichwertigkeit: Form „${name}“ gegen „${W.statt}“ aus ${W.blicke.length} Richtungen und ${W.hoehen.length} Blickhöhen, Felder von ${Math.round((100 * W.feld) / W.ppm)} cm (Mittel / größtes Feld / Fläche)`);
  check(Math.abs(W.feld / W.ppm / bildpunkt(W.ab) - 1) < 0.05, `ein Feld ist so groß wie ein Bildpunkt des Spiels auf ${W.ab} m (${f1(100 * bildpunkt(W.ab))} cm)`);
  for (const [kind, v] of Object.entries({ ...FAHRZEUG, ...(W.form === 1 ? SONDER : {}) })) {
    const U = urteil(gegenueber(v, formAls(v, W.form - 1), formAls(v, W.form), W), W);
    check(U.mist.length === 0, `${kind}: ${U.text}${U.mist.length ? ' – ' + U.mist.join('; ') : ''}`);
  }
}

/**
 * Kopie eines Netzes mit der Palette, verfälscht: ohne die Flächen der Spalten ohne, statt (Spalte → Spalte), um dx quer
 * versetzt; lage(Dreieck { teil, lage }): andere Lage in der Tiefe für dieses Dreieck (ohne Ergebnis bleibt seine).
 */
function verfaelscht(o, { ohne = new Set(), statt = new Map(), dx = 0, lage = null } = {}) {
  // (seit Paket B7 mit geteilten Ecken: hier je Dreieck eigene)
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const U = g.attributes.uv;
  const G = g.attributes.lage;
  const pos = [];
  const nor = [];
  const uv = [];
  const lag = [];
  for (let t = 0; t < P.count; t += 3) {
    const spalte = Math.round(U.getX(t) * SPALTEN - 0.5);
    if (ohne.has(spalte)) continue;
    const l = lage?.({ teil: spalte, lage: G.getX(t), z: (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3 }) ?? G.getX(t);
    for (let i = t; i < t + 3; i++) {
      pos.push(P.getX(i) + dx, P.getY(i), P.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      uv.push(((statt.get(spalte) ?? spalte) + 0.5) / SPALTEN, U.getY(i));
      lag.push(l, G.getY(i), G.getZ(i), G.getW(i));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute('lage', new THREE.Float32BufferAttribute(lag, 4));
  return new THREE.Mesh(out, o.material);
}
{
  // Gegenprobe: Der Vergleich muss eine Form, die nicht zu ihrem Fahrzeug passt, an denselben Grenzen erkennen
  const v = FAHRZEUG.kompakt;
  const mitte = (w) => new THREE.Mesh(w.formenNah[1], w.koerper.material);
  const raeder = { ohne: new Set([TEIL.rad, TEIL.felge, TEIL.reifen]) };
  const scheiben = { statt: new Map([[TEIL.glas, TEIL.lack], [TEIL.glasHell, TEIL.lack]]) };
  const heck = { ohne: new Set([TEIL.licht, TEIL.lichtGlas, TEIL.bremse, TEIL.schild, TEIL.schildFeld]) };
  const falsch = {
    mittel: [
      ['die des Kombis am Kompaktwagen', [mitte(FAHRZEUG.kombi), FAHRZEUG.kombi.plate]],
      ['ohne Räder', [verfaelscht(mitte(v), raeder), v.plate]],
      ['Scheiben in Wagenfarbe', [verfaelscht(mitte(v), scheiben), v.plate]],
      ['4 cm zur Seite versetzt', [verfaelscht(mitte(v), { dx: 0.04 }), v.plate]],
    ],
    fern: [
      ['die des Kombis am Kompaktwagen', FAHRZEUG.kombi.fern],
      ['die des Kleinwagens', FAHRZEUG.klein.fern],
      ['ohne Räder', [verfaelscht(v.fern[0], raeder)]],
      ['Scheiben in Wagenfarbe', [verfaelscht(v.fern[0], scheiben)]],
      ['in Rot statt Blau', v.fern, 0xc9372c],
      ['20 cm zur Seite versetzt', [verfaelscht(v.fern[0], { dx: 0.2 })]],
      ['ohne Rücklichter und Kennzeichen (Löcher im Heck)', [verfaelscht(v.fern[0], heck)]],
    ],
  };
  for (const [name, W] of Object.entries(WECHSEL)) {
    const fein = formAls(v, W.form - 1);
    for (const [was, netze, farbe] of falsch[name]) {
      const U = urteil(gegenueber(v, fein, alsBild(v, netze, farbe), W), W);
      check(U.mist.length > 0, `Gegenprobe, Form „${name}“, ${was}: erkannt (${U.mist.join('; ') || U.text})`);
    }
  }
}
{
  // Leuchten und Kennzeichen wandern bei keinem Wechsel: Das rote Glas hinten bleibt auf 0,4 Bildpunkte genau stehen,
  // wo die Form wechselt (1,6 cm auf 40 m, 8 cm auf 200 m), quer, in der Höhe und längs. Das Kennzeichen (nah und mittel
  // ein eigenes Netz mit Schrift, fern ein Feld) auf den Millimeter, längs auf 5 cm
  const abstand = (a, b, achsen) => Math.max(...achsen.map((k) => Math.abs(a[k] - b[k])));
  const glas = [0, 0];
  const tafel = [0, 0];
  for (const kind of TYPEN) {
    const v = FAHRZEUG[kind];
    const G = [...v.formenNah, v.fern[0].geometry];
    for (const seite of [-1, 1]) {
      // (über 0,63 m: darunter liegen Rückstrahler, die nur nah und mittel zu sehen sind)
      const R = G.map((g) => rahmen(g, (t) => t.teil === TEIL.lichtGlas && t.z > 0 && t.y > 0.63 && t.x * seite > 0));
      for (const k of [0, 1]) glas[k] = Math.max(glas[k], abstand(R[k], R[k + 1], [0, 1, 2, 3, 4, 5]));
      const [nah, fern] = [rahmen(v.plate.geometry, (t) => t.nz * seite > 0), rahmen(G[2], (t) => (t.teil === TEIL.schild || t.teil === TEIL.schildFeld) && t.nz * seite > 0)];
      tafel[0] = Math.max(tafel[0], abstand(nah, fern, [0, 1, 2, 3]));
      tafel[1] = Math.max(tafel[1], abstand(nah, fern, [4, 5]));
    }
  }
  check(glas[0] < 0.4 * bildpunkt(MITTE.ab) && glas[1] < 0.4 * bildpunkt(FERN.ab) && tafel[0] < 0.001 && tafel[1] < 0.05,
    `Rückleuchten und Kennzeichen aller ${TYPEN.length} Typen bleiben bei jedem Wechsel stehen: Leuchten von nah nach mittel höchstens ${f1(glas[0] * 1000)} mm weiter, von mittel nach fern ${f1(glas[1] * 1000)}, Kennzeichen ${f1(tafel[0] * 1000)} mm, längs ${f1(tafel[1] * 1000)}`);
  // Das blaue Feld des Kennzeichens: links, von dort gesehen, wo man es liest (hinten bei kleinem x, vorn bei großem), so
  // breit wie in der Textur (src/textures.js plateTexture: 29 von 256 Texeln), so hoch wie das Schild; die beiden Farben
  // sind die im Browser gemessenen Mittel der Textur (blaues Feld, Rest) – zusammen wieder das Mittel des ganzen
  // Schilds (0,58)
  let feldWeit = 0;
  const breit = [];
  for (const kind of TYPEN) for (const d of [1, -1]) {
    const ganz = rahmen(FAHRZEUG[kind].plate.geometry, (t) => t.nz * d > 0);
    const [b, h] = [TEIL.schildFeld, TEIL.schild].map((teil) => rahmen(FAHRZEUG[kind].fern[0].geometry, (t) => t.teil === teil && t.nz * d > 0));
    const w = (ganz[1] - ganz[0]) * SCHILD_FELD_ANTEIL;
    const soll = d > 0 ? [ganz[0], ganz[0] + w] : [ganz[1] - w, ganz[1]];
    feldWeit = Math.max(feldWeit, abstand(b, [...soll, ganz[2], ganz[3]], [0, 1, 2, 3]), d > 0 ? Math.abs(h[0] - soll[1]) + Math.abs(h[1] - ganz[1]) : Math.abs(h[1] - soll[0]) + Math.abs(h[0] - ganz[0]));
    breit.push(b[1] - b[0]);
  }
  const blau = paletteLesen(0xf2f3f0, TEIL.schildFeld);
  const hell = paletteLesen(0xf2f3f0, TEIL.schild);
  const alles = [0, 1, 2].map((i) => blau.f[i] * SCHILD_FELD_ANTEIL + hell.f[i] * (1 - SCHILD_FELD_ANTEIL));
  check(feldWeit < 0.001 && SCHILD_FELD_ANTEIL === 29 / 256 && blau.f[2] > 2.5 * blau.f[0] && blau.f[2] < 0.5 * hell.f[2] && alles.every((x) => Math.abs(x - 0.58) < 0.005),
    `Kennzeichen aller ${TYPEN.length} Typen, vorn und hinten: links das blaue Feld, ${[...new Set([Math.min(...breit), Math.max(...breit)].map((x) => f1(x * 100)))].join(' bis ')} cm breit wie in der Textur (Abweichung höchstens ${f1(feldWeit * 1000)} mm); Farben ${blau.f.map(f3).join(' / ')} und ${hell.f.map(f3).join(' / ')}, zusammen das Mittel der Textur (${alles.map(f3).join(' / ')})`);
}

// --- Genauigkeit und Ferne -----------------------------------------------------------------------------------------
console.log('Ferne: Lage der Flächen in der Tiefe');
{
  // Schritt der Tiefe im Abstand z: 24 Bit ab der nahen Ebene der Hauptkamera (src/main.js). Mit ihm rechnet die
  // Prüfung der Ferne unten, und auf ihn beziehen sich die Zentimeter in den Kommentaren von fernform.js und vehicles.js
  // (die nahe Ebene steht in src/main/kameras.js NAH: 0,25 m in den Szenen, 0,5 m während der Fahrt. Gerechnet wird mit der
  // näheren, da ist ein Schritt doppelt so groß)
  const quelle = (datei) => readFileSync(new URL(`../src/${datei}`, import.meta.url), 'utf8');
  const [, szene, fahrt] = /^export const NAH = \{ szene: ([\d.]+), fahrt: ([\d.]+) \};$/m.exec(quelle('main/kameras.js')) ?? [];
  const nahEbene = /const camera = new THREE\.PerspectiveCamera\(58, [^,]+, NAH\.szene, 3200\);/.test(quelle('main.js')) ? Math.min(szene, fahrt) : NaN;
  const schritt = (z) => (z * z) / (nahEbene * 2 ** 24);
  check(nahEbene === 0.25, `Tiefe des Bilds: 24 Bit ab der nahen Ebene ${nahEbene} m, ein Schritt auf ${FERN.ab} m ${f2(schritt(FERN.ab) * 100)} cm`);

  // Material: Der Shader der Palette rückt jede Ecke nach ihrer Lage in der Tiefe (fernform.js mitLage). Geprüft am
  // Shader von three.js selbst, falls der sich ändert oder src/curve.js anders projiziert
  {
    const shader = { vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, uniforms: {} };
    FAHRZEUG.kompakt.fernMats[0].onBeforeCompile(shader, null);
    const vs = shader.vertexShader;
    const zeile = /gl_Position = projectionMatrix \* mvPosition;\ngl_Position\.z -= lage\.x \* ([0-9.e+-]+) \* gl_Position\.w;/.exec(vs);
    const schluessel = new Set(TYPEN.flatMap((k) => [...FAHRZEUG[k].fernMats, FAHRZEUG[k].koerper.material].map((m) => m.customProgramCacheKey())));
    check(vs.startsWith('attribute vec4 lage;\n') && !!zeile && vs.split('gl_Position.z').length === 2 && Math.abs(Number(zeile[1]) / (LAGE_STUFEN * 2 ** -23) - 1) < 1e-12 && LAGE_STUFEN === 4
      && schluessel.size === 1 && [...schluessel][0].endsWith('|lage'),
      `Material der Palette: Sein Shader rückt jede Ecke nach der Projektion um ${LAGE_STUFEN} Schritte der Tiefe je Lage zum Auge (${LAGE_STUFEN} · 2⁻²³ von w), wo sie im Bild steht, bleibt; ein Programm („${[...schluessel][0]}“) für alle Autos in jeder Form`);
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
  // Stand am 23.12.2026 (neue Karosserien): Pkw, Transporter und Wohnmobil höchstens 12,5 (Wohnmobil auf 1.300 m),
  // Sattelzug 11,2. Gefunden und behoben beim Bau: Die Seitenverkleidung hinter dem Fahrerhaus begann sechs Zentimeter
  // weit in ihm, auf 300 m schien sie dort durch (27). Was bleibt, sind schmale Bänder, wo zwei Flächen des Grunds
  // aneinanderstoßen oder sich kreuzen. Die Gegenproben darunter liegen alle über der Grenze
  const WEIT = [300, 500, 1300];
  const FERNGRENZE = 15;
  // (der Schwertransport: Die Ladung hat keine Lagen, hinter dem Fahrerhaus ragt auf 300 m ein Streifen ihrer Stirnwand vor)
  const SONDERGRENZE = 25;
  const LACKE = [['hellem', 0xf2f3f0], ['dunklem', 0x2b2e34]];
  const FAELLE = ['die spätere Fläche gewinnt', 'die frühere bleibt'];
  const PPM_F = 20;
  const RASTER = 16;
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
   * ungünstigen Fälle und beide Lacke: [{ max, fall, lack, blick, hoch, ort (seine Mitte im Bild: quer, hoch in m) }, …].
   * raster: versetzte Raster je Bild.
   */
  const inDerFerne = (B, { raster = RASTER, weit = WEIT } = {}) => {
    const span = { start: 0, count: B.index.count };
    const Pos = B.attributes.position;
    // (Fall 0: genaue Tiefe; dann je Entfernung die beiden ungünstigen)
    const faelle = [{}, ...weit.flatMap((D) => [false, true].map((frueh) => ({ stufe: schritt(D), lagen: LAGE_STUFEN, frueh })))];
    // (um das Bild ein leerer Rand von der Größe des größten Felds: Fahrbahn)
    const rand = Math.round(bildpunkt(Math.max(...weit)) * PPM_F);
    const out = weit.map(() => ({ max: 0 }));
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
        weit.forEach((D, k) => {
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
                  if (d > out[k].max) out[k] = { max: d, fall, lack: c < 3 ? 0 : 1, blick, hoch, ort: [i0 - rand + i + feld / 2, j0 - rand + j + feld / 2].map((q) => q / PPM_F) };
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
  const woher = (x) => (x.max > 0 ? `${FAELLE[x.fall]}, in ${LACKE[x.lack][0]} Lack, Blick ${x.blick}°, ${x.hoch}° von oben, bei ${x.ort.map(f1).join(' / ')} m` : 'kein Unterschied');
  // Drei Gruppen: die Fernformen, die mittleren Formen am weitesten Punkt, an dem sie noch gelten (die Schwelle samt
  // Band), und die Sonderfahrzeuge, die ihre mittlere Form auf jede Entfernung behalten (in ihren festen Farben; weiter
  // als 500 m liegen sie im Dunst, dicht ist er ab 1.550 m)
  const lacke = (kind, v) => (kind in SONDER ? [v.farbe, v.farbe] : LACKE.map((l) => l[1]));
  const zuletzt = FERN.ab * (1 + FERN.band);
  for (const [was, form, wagen, weit, grenze] of [
    ['Das Bild jeder Fernform bleibt, wie es ist', 2, FAHRZEUG, WEIT, FERNGRENZE],
    ['Die mittlere Form hält bis zur Fernform', 1, FAHRZEUG, [zuletzt], FERNGRENZE],
    ['Polizei, Begleitfahrzeug und Schwertransport halten in der mittleren Form', 1, SONDER, WEIT.slice(0, 2), SONDERGRENZE],
  ]) {
    const alle = Object.entries(wagen).map(([kind, v]) => ({ kind, r: inDerFerne(formAls(v, form, ...lacke(kind, v)), { weit }) }));
    const groesstes = weit.map((_, k) => alle.reduce((a, b) => (b.r[k].max > a.r[k].max ? b : a)));
    const drueber = alle.filter((x) => x.r.some((m) => m.max > grenze)).map((x) => `${x.kind} ${x.r.map((m) => f1(m.max)).join(' / ')}`);
    check(drueber.length === 0,
      `${was} (grobe Tiefe, beide ungünstigen Fälle, heller und dunkler Lack, ${BLICKE.length * HOCH.length} Blicke, Felder in jeder Lage): größtes Feld ${weit.map((D, k) => `auf ${D} m ${f1(groesstes[k].r[k].max)} (${groesstes[k].kind}: ${woher(groesstes[k].r[k])})`).join(', ')}; Grenze ${grenze} von 255${drueber.length ? ' – darüber: ' + drueber.join('; ') : ''}`);
    if (process.env.FERN) for (const x of alle) console.log(`      ${x.kind.padEnd(12)} ${x.r.map((m) => `${f1(m.max).padStart(5)} (${woher(m)})`).join(' ')}`);
  }

  // Gegenproben: dieselbe Rechnung, wenn eine Gruppe von Flächen ihre Lage verliert (Grund statt aufgesetzt). Bis
  // Paket B2 fraß sich so im Spiel auf 400 m die Wand des Fahrerhauses in die Seitenscheibe des Sattelzugs; in
  // Paket B7 fand diese Rechnung Felgen, Alkoven und Seitenschutz des Sattelzugs, bevor sie aufgesetzt waren
  const ohneLage = (kind, passt) => {
    const v = FAHRZEUG[kind];
    return inDerFerne(alsBild(v, [verfaelscht(v.fern[0], { lage: (d) => (passt(d) ? 0 : undefined) }), ...v.fern.slice(1)], ...lacke(kind, v)), { raster: 4 });
  };
  const proben = [
    ['alle Flächen des Kombis ohne Lage', 'kombi', () => true],
    ['alle des Sattelzugs', 'lkw', () => true],
    ['der Seitenschutz des Sattelzugs nicht aufgesetzt', 'lkw', (d) => d.teil === TEIL.felge && d.lage > 0],
    ['die Räder des SUV nicht aufgesetzt', 'suv', (d) => d.teil === TEIL.reifen || d.teil === TEIL.felge],
    ['die Scheinwerfer des Kombis nicht aufgesetzt', 'kombi', (d) => d.teil === TEIL.linse],
  ];
  for (const [name, kind, passt] of proben) {
    const r = ohneLage(kind, passt);
    const weitestes = r.reduce((a, b) => (b.max > a.max ? b : a));
    const erkannt = weitestes.max > FERNGRENZE;
    check(erkannt, `Gegenprobe, ${name}: ${WEIT.map((D, k) => `${D} m ${f1(r[k].max)}`).join(', ')} (${woher(weitestes)}), ${erkannt ? 'erkannt' : `nicht erkannt (verlangt: über ${FERNGRENZE})`}`);
  }
}

// --- Lichter und Werte ---------------------------------------------------------------------------------------------
console.log('Lichter und Werte: Rück- und Bremslicht, Scheiben, Tiefenversatz');
{
  // Seit Paket B7 tragen Nah- und Fernform dieselbe Palette und dasselbe Material; die Werte der Palette standen bis
  // dahin gegen die Materialien der alten Nahform (Lack, Glas, Kleinteile) und sind seitdem nicht verändert
  const v = FAHRZEUG.kompakt;
  const lkw = FAHRZEUG.lkw;
  const farbe = farbeVon(v);
  const T = (name, brems = false) => paletteLesen(farbe, TEIL[name], brems);
  check(T('glas').m === METALL_MAX && T('glas').r < 0.2 && T('lack').f.every((w, i) => Math.abs(w - new THREE.Color(farbe).toArray()[i]) < 0.01),
    `Scheiben glänzend (Rauheit ${f2(T('glas').r)}, Metall ${f2(T('glas').m)}), Blech in der Wagenfarbe (Rauheit ${f2(T('lack').r)}, Metall ${f2(T('lack').m)})`);
  // Lichter: setBrake wechselt das Material beider Formen auf die zweite Zeile der Palette
  const ruck = v.fernMats[0];
  const stopp = v.fernMats[1];
  v.setBrake(true);
  const nahStopp = v.koerper.material;
  const fernStopp = v.fern[0].material;
  v.setBrake(false);
  check(nahStopp === stopp && fernStopp === stopp && v.koerper.material === ruck && v.fern[0].material === ruck && T('licht', true).f[0] > T('licht').f[0],
    'Rück- und Bremslicht: setBrake wechselt das Material beider Formen (dasselbe Paar), das Bremslicht ist heller');
  check(ruck.emissiveIntensity === LIGHTS.tail[0] && stopp.emissiveIntensity === LIGHTS.brake && ruck.emissive.equals(stopp.emissive),
    `… es leuchtet in derselben Farbe (Rücklicht ${ruck.emissiveIntensity}, Bremslicht ${stopp.emissiveIntensity})`);
  const leuchtet = (brems) => Object.keys(TEIL).filter((n) => T(n, brems).licht > 0).join();
  check(leuchtet(false) === 'licht,lichtGlas' && leuchtet(true) === 'licht,lichtGlas,bremse' && [false, true].every((b) => T('licht', b).licht === 1 && T('lichtGlas', b).licht > 0.3 && T('lichtGlas', b).licht < 0.6) && T('bremse', true).licht === 1,
    `… rot leuchten die Bänder des Rücklichts und schwächer das Glas darum (${f2(T('lichtGlas').licht)}), beim Bremsen dazu die Bremslichter, sonst nichts`);
  setVehicleLights(1);
  const trueb = [ruck.emissiveIntensity, lkw.fernMats[0].emissiveIntensity, stopp.emissiveIntensity];
  setVehicleLights(0);
  check(trueb[0] === LIGHTS.tail[1] && trueb[1] === trueb[0] && trueb[2] === LIGHTS.brake && ruck.emissiveIntensity === LIGHTS.tail[0],
    `… bei trübem Wetter leuchten die Rücklichter kräftiger (${trueb[0]} statt ${LIGHTS.tail[0]}), das Bremslicht bleibt`);
  // Im Bild von hinten und von vorn (1 cm je Bildpunkt): So viel Licht geben Rück- und Bremslicht und die Scheinwerfer
  // in jeder Form (leuchtende Fläche mal Leuchtstärke, cm²). Ein Wechsel der Form darf sie weder heller noch dunkler
  // machen, und sie bleiben groß genug für die Ferne. (Bis zum 23.12.2026 volle Rechtecke, Rücklicht 210 bis 430,
  // Bremslicht 660 bis 1.370, Scheinwerfer 116 bis 850; seitdem ein schmales Band in einem glimmenden Glas und Linsen in
  // einem Rand aus Chrom. Beim Bau gaben die Bänder allein nur 55 bis 125, und fern waren die Rückleuchten doppelt so
  // hell; die Scheinwerfer sprangen auf 40 m bis zum 1,6-fachen)
  const licht = (w, form, was) => {
    w.setBrake(was === 'Bremslicht');
    const g = formAls(w, form);
    w.setBrake(false);
    const n = g.attributes.position.count;
    const strahl = was === 'Scheinwerfer' ? new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => g.attributes.vorn.array[Math.floor(i / 3)]), 3) : g.attributes.leuchten;
    const [mit, ohneLicht] = [strahl, new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)].map((l) => {
      g.setAttribute('leuchten', l);
      const b = formbild(g, { start: 0, count: g.index.count }, { blick: was === 'Scheinwerfer' ? 180 : 0, hoch: 0, sonne: 45, box: [-1.4, 0, 1.4, w.height + 0.2], ppm: 100 });
      let summe = 0;
      for (let o = 0; o < b.tief.length; o++) if (b.tief[o] !== Infinity) summe += b.rgb[o * 3];
      return summe;
    });
    return mit - ohneLicht;
  };
  const LICHTER = { Rücklicht: 120, Bremslicht: 550, Scheinwerfer: 130 };
  const hell = Object.entries({ ...FAHRZEUG, ...SONDER }).map(([kind, w]) => ({ kind, w: Object.fromEntries(Object.keys(LICHTER).map((was) => [was, (w.fern ? [0, 1, 2] : [0, 1]).map((form) => licht(w, form, was))])) }));
  const ungleich = (L) => Math.max(...L) / Math.min(...L);
  const krumm = hell.flatMap(({ kind, w }) => Object.entries(LICHTER).filter(([was, mindestens]) => ungleich(w[was]) > 1.2 || Math.min(...w[was]) < mindestens || (was === 'Bremslicht' && Math.min(...w[was]) < 4 * Math.min(...w.Rücklicht) - 200)).map(([was]) => `${kind} ${was} ${w[was].map(Math.round).join('/')}`));
  const spanne = (was) => `${was} ${Math.round(Math.min(...hell.flatMap((h) => h.w[was])))} bis ${Math.round(Math.max(...hell.flatMap((h) => h.w[was])))}`;
  check(krumm.length === 0, `Leuchten von hinten und von vorn, in jeder Form gleich hell (höchstens das ${f2(Math.max(...hell.flatMap((h) => Object.values(h.w).map(ungleich))))}-fache): ${Object.keys(LICHTER).map(spanne).join(', ')} cm²${krumm.length ? ' – daneben: ' + krumm.join('; ') : ''}`);
  // Tiefenversatz (AUF in vehicles.js) für die eigenen Netze über dem Lack: Kennzeichen, Folie der Polizei und die Ladung
  // des Schwertransports, die Blinker mit mehr (sie liegen über Leuchten, die selbst bis zu fünf Lagen haben); die Netze
  // der Palette tragen in keiner Form einen, sie haben die Lage
  const versatz = (m) => (m.polygonOffset ? `${m.polygonOffsetFactor}/${m.polygonOffsetUnits}` : 'keiner');
  const aufgesetzt = [];
  const blinker = [];
  const ohne = [];
  for (const w of Object.values({ ...FAHRZEUG, ...SONDER })) {
    blinker.push(w.blinkL.material, w.blinkR.material);
    aufgesetzt.push(w.plate.material);
    ohne.push(w.koerper.material, ...w.fernMats, ...(w.fern ?? []).flatMap((o) => o.material));
  }
  const folie = SONDER.polizei.group.children.find((o) => o.material && o.material.transparent && o.material.depthWrite === false && o !== SONDER.polizei.ground);
  aufgesetzt.push(folie.material, SONDER.schwer.cargo.material);
  check(aufgesetzt.every((m) => versatz(m) === '0/-4') && blinker.every((m) => versatz(m) === `0/-${(LAGE_MAX + 1) * LAGE_STUFEN}`) && ohne.every((m) => versatz(m) === 'keiner'),
    `Tiefenversatz ${versatz(aufgesetzt[0])}: Kennzeichen, Folie der Polizei, Ladung des Schwertransports; ${versatz(blinker[0])}: Blinker (über jeder Lage der Palette); die Netze der Palette keinen`);
}

// --- Umschalten ----------------------------------------------------------------------------------------------------
console.log('Umschalten: Schwellen, Bänder, Zoom, Blinker, Räder, Sonderfahrzeuge');
/** Welche Form ein Fahrzeug gerade ganz zeigt: nah, mittel, fern (oder gemischt: dann stimmt etwas nicht). */
const formVon = (v) => {
  const netze = v.fern ? v.nah : [v.koerper, v.ground, v.plate];
  const [nah, keinNah] = [netze.every((o) => o.visible), netze.every((o) => !o.visible)];
  const [fern, keinFern] = [!!v.fern?.every((o) => o.visible), !v.fern?.some((o) => o.visible)];
  const blinker = (k) => v.blinkL.geometry === v.blinkNetze[k][0] && v.blinkR.geometry === v.blinkNetze[k][1];
  if (fern && keinNah && v.istFern && blinker(2)) return 'fern';
  if (nah && keinFern && !v.istFern && v.koerper.geometry === v.formenNah[v.stufe] && blinker(v.stufe)) return ['nah', 'mittel'][v.stufe];
  return 'gemischt';
};
/** Welche es auf d Metern sein muss, wenn das Fahrzeug frisch eingesetzt ist (zoom: Faktor der Schwellen). */
const formBei = (d, zoom = 1, fern = true) => (fern && d > FERN.ab * zoom ? 'fern' : d > MITTE.ab * zoom ? 'mittel' : 'nah');
{
  check(FERN.ab === 200 && FERN.band === 0.05 && MITTE.ab === 40 && MITTE.band === 0.08, `Schwellen ${MITTE.ab} m (Band ±${MITTE.band * 100} %) und ${FERN.ab} m (Entscheidung E2: Verkehr ab 200 m, Band ±${FERN.band * 100} %)`);
  const v = bau('kombi', 0x8a8f96);
  // ein Wagen entfernt sich, kommt zurück, entfernt sich wieder: Form nach jedem Schritt
  const fahrt = [[12, 'nah'], [39, 'nah'], [43.1, 'nah'], [43.3, 'mittel'], [120, 'mittel'], [36.9, 'mittel'], [36.7, 'nah'], [43, 'nah'], [44, 'mittel'],
    [199, 'mittel'], [209.9, 'mittel'], [210.1, 'fern'], [300, 'fern'], [205, 'fern'], [190.1, 'fern'], [189.9, 'mittel'], [209, 'mittel'], [211, 'fern'], [20, 'nah']];
  const verlauf = fahrt.map(([d]) => {
    v.formNach(d);
    return formVon(v);
  });
  const rand = ({ ab, band }) => [ab * (1 + band), ab * (1 - band)].map(f1).join(' und ');
  check(verlauf.join() === fahrt.map((f) => f[1]).join(), `ein Wagen, der sich entfernt und zurückkommt, wechselt bei ${rand(MITTE)} m zwischen naher und mittlerer Form, bei ${rand(FERN)} m zwischen mittlerer und ferner, dazwischen bleibt seine Form (${verlauf.join(', ')})`);
  // frisch eingesetzt: sofort die Form seiner Seite der Schwelle
  const frisch = [201, 199, 205, 195, 41, 39, 43, 37, 41].map((d) => {
    v.formNeu = true;
    v.formNach(d);
    return formVon(v) === formBei(d) && v.formNeu === false;
  });
  check(frisch.every(Boolean), 'ein frisch eingesetztes Fahrzeug nimmt sofort die Form seiner Seite der Schwelle (201 m fern, 199 m mittel, 39 m nah), ohne das Band abzuwarten');
  // Zoom: Die Schwellen wachsen mit der Brennweite
  const kamera = (fov) => {
    const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.25, 3200);
    c.updateProjectionMatrix();
    return c;
  };
  const z29 = fernZoom(kamera(29));
  check(Math.abs(fernZoom(kamera(58)) - 1) < 1e-9 && fernZoom(kamera(75)) === 1 && Math.abs(z29 - Math.tan((29 * Math.PI) / 180) / Math.tan((14.5 * Math.PI) / 180)) < 1e-9,
    `Zoom: Faktor 1 beim Blickwinkel der Fahrt (58°) und bei weiterem Winkel, ${f2(z29)} bei 29° (die Schwellen liegen dann bei ${Math.round(MITTE.ab * z29)} und ${Math.round(FERN.ab * z29)} m)`);
  const gezoomt = [70, 300, 450].map((d) => {
    v.formNeu = true;
    v.formNach(d, z29);
    return formVon(v);
  });
  check(gezoomt.join() === 'nah,mittel,fern', `… herangeholt zeigt ein Wagen auf 70 m die nahe Form, auf 300 m die mittlere und auf 450 m die ferne (${gezoomt.join(', ')})`);
  // Was die Fernform nicht zeigt und was bleibt
  v.setFern(true);
  check(v.ground.visible === false && v.blinkL.visible === false && v.blinkR.visible === false && v.fern.every((o) => o.castShadow === false) && v.koerper.castShadow === true,
    'in der Fernform: kein Bodenschatten, kein Schattenwurf; die Blinker bleiben eigene Netze (unsichtbar, solange sie nicht leuchten)');
  // Blinker: in jeder Form, links, rechts und beide (Warnblinker); nah mindestens so groß wie mittel, auf 300 m noch größer
  const taktet = (dir) => {
    v.setBlink(dir);
    const an = [0, 0];
    for (let i = 0; i < 40; i++) {
      v.updateLights(i * 0.05);
      an[0] += v.blinkL.visible;
      an[1] += v.blinkR.visible;
    }
    v.setBlink(0);
    return an.map((k) => (k === 0 ? '–' : k >= 10 && k <= 30 ? 'blinkt' : `${k} von 40`)).join('/');
  };
  const blink = [];
  const flaeche = [];
  for (const d of [20, 100, 300]) {
    v.formNeu = true;
    v.formNach(d);
    blink.push([-1, 1, 2].map(taktet).join(' '));
    // (von hinten gesehen, der linke: Fläche in cm²)
    const g = v.blinkL.geometry;
    const [P, I] = [g.attributes.position, g.index];
    let a = 0;
    for (let t = 0; t < (I ? I.count : P.count); t += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => (I ? I.getX(t + k) : t + k));
      const nz = (P.getX(q) - P.getX(p)) * (P.getY(r) - P.getY(p)) - (P.getY(q) - P.getY(p)) * (P.getX(r) - P.getX(p));
      if (P.getZ(p) > 0 && nz > 0) a += nz / 2;
    }
    flaeche.push(a * 1e4);
  }
  check(blink.every((b) => b === 'blinkt/– –/blinkt blinkt/blinkt') && v.blinkL.visible === false && flaeche[0] >= flaeche[1] && flaeche[1] > 500 && flaeche[2] > 1.5 * flaeche[0],
    `Blinker links, rechts und beide zugleich in jeder Form (${[...new Set(blink)].join('; ')}), von hinten ${flaeche.map((a) => Math.round(a)).join(', ')} cm² groß (nah, mittel, fern)`);
  v.setBrake(true);
  const bremstFern = formVon(v) === 'fern' && v.fern[0].material === v.fernMats[1];
  v.setFern(false);
  const bremstNah = v.koerper.material === v.fernMats[1];
  v.setBrake(false);
  check(bremstFern && bremstNah && v.fern[0].material === v.fernMats[0], 'das Bremslicht gilt für alle Formen zugleich (ein Wechsel der Form mitten im Bremsen zeigt es weiter)');
  // Räder: Sie rollen den Weg, den der Wagen fährt (nur nah; weiter weg stehen sie, dort sähe man es nicht). Der Winkel
  // geht von Speiche zu Speiche im Kreis und wächst je Bild höchstens um 0,3 davon, sonst schiene das Rad stehen zu bleiben
  // oder rückwärts zu laufen
  const { r: radius, teilung } = v.rad;
  const winkel = (d, wege) => {
    v.formNeu = true;
    v.radWinkel = 0;
    return wege.map((s) => {
      v.formNach(d, 1, s);
      return v.radWinkel;
    });
  };
  const langsam = winkel(20, [1000, 1000.05, 1000.1]);
  const schnell = winkel(20, [1000, 1001]);
  const rund = winkel(20, Array.from({ length: 200 }, (_, i) => 1000 + i * 0.03));
  const weiter = winkel(100, [1000, 1000.05]);
  const versetzt = [winkel(20, [1000, 1000.05])[1], (v.formNeu = true, v.formNach(20, 1, 5000), v.radWinkel)];
  check(Math.abs(langsam[1] - 0.05 / radius) < 1e-9 && Math.abs(langsam[2] - 0.1 / radius) < 1e-9 && Math.abs(schnell[1] - 0.3 * teilung) < 1e-9 && rund.every((w) => w >= 0 && w < teilung) && new Set(rund.map((w) => f2(w))).size > 20
    && weiter[1] === 0 && versetzt[0] === versetzt[1] && Math.abs(v.koerper.scale.x - 1 - RAD_MASS * v.radWinkel) < 1e-12 && RAD_MASS * teilung * v.width < 0.001,
  `Räder: auf 5 cm Weg ${f1((langsam[1] * 180) / Math.PI)}° bei ${f2(radius)} m Halbmesser, bei Autobahntempo höchstens ${f1((schnell[1] * 180) / Math.PI)}° je Bild; ab der mittleren Form stehen sie, wer versetzt wird, dreht sie nicht (der Winkel reist in der Breite des Netzes mit, höchstens ${f2(RAD_MASS * teilung * v.width * 1000)} mm)`);
  // Sonderfahrzeuge: dieselbe Schwelle zur mittleren Form, keine ferne
  const sonder = ['polizei', 'begleit', 'schwer'].map((kind) => {
    const s = new Vehicle(kind);
    const sicht = () => s.group.children.map((o) => o.visible).join();
    const vorher = sicht();
    const formen = [30, 60, 500].map((d) => {
      s.formNeu = true;
      s.formNach(d);
      return formVon(s);
    });
    s.setFern(true);
    return s.fern === null && s.istFern === false && sicht() === vorher && formen.join() === 'nah,mittel,mittel';
  });
  check(sonder.every(Boolean), `Polizei, Begleitfahrzeug und Schwertransport haben keine Fernform: Ab ${MITTE.ab} m zeigen sie die mittlere, auf jede Entfernung alle ihre Netze`);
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
  /** Zeigt v genau die Form, die ein frisch eingesetztes Fahrzeug bei diesem Stand des Auges (Stelle ez) zeigen muss? */
  const richtig = (v, ez = 0, zoom = 1) => formVon(v) === formBei(augenAbstand(v, 0, ez), zoom, !!v.fern);
  const zahl = (V) => ['nah', 'mittel', 'fern'].map((f) => V.filter((v) => formVon(v) === f).length);
  // Sechs stehen fest (die sechs entferntesten, umgesetzt): Wo die übrigen stehen, hängt an der Zufallsfolge (in der
  // Rüttel-Probe kamen beim Vorfahren unten mit einem Wurf mehr nur 3 Wechsel statt 7 zustande). Rückt das Auge 200 m
  // vor, wechseln vier davon genau einmal an der Schwelle zur Fernform (die beiden voraus bei 190 m, die beiden dahinter
  // bei 210 m), der fünfte kommt an 40 m heran und bleibt zurück, der sechste bleibt nur zurück
  const FEST = [[-3.6, -330], [3.6, -260], [-3.6, 120], [3.6, 170], [-3.6, -60], [3.6, -30]];
  const weitWeg = alle().filter((v) => v.fern).sort((a, b) => augenAbstand(b, 0, 0) - augenAbstand(a, 0, 0));
  weitWeg.slice(0, FEST.length).forEach((v, k) => v.group.position.set(FEST[k][0], v.group.position.y, FEST[k][1]));
  // Auge am Wagen des Spielers (Ursprung des Rahmens), 1,2 m über der Straße: Der Abstand zählt am Boden
  tr.formen(0, 0, 1);
  const V = alle();
  const mitFern = V.filter((v) => v.fern);
  const Z = zahl(V);
  check(V.length > FEST.length && Z[0] >= 1 && Z[1] >= 3 && Z[2] >= 2 && V.every((v) => richtig(v)),
    `${V.length} Fahrzeuge einer frisch befahrenen Autobahn (beide Richtungen, ${FEST.length} davon an festen Plätzen): jedes zeigt genau eine Form, ${Z[0]} bis ${MITTE.ab} m die nahe, ${Z[1]} die mittlere, ${Z[2]} jenseits von ${FERN.ab} m die ferne`);
  // Das Auge rückt in kleinen Schritten vor: Niemand wechselt innerhalb eines Bands, jeder spätestens an dessen Rand
  const wechsel = [0, 0];
  let imBand = 0;
  let falsch = 0;
  const seite = (d, { ab, band }, rand = 0) => (d > ab * (1 + band) + rand ? 1 : d < ab * (1 - band) - rand ? -1 : 0);
  for (let i = 1; i <= 400; i++) {
    const vorher = V.map((v) => [v.stufe, v.istFern]);
    tr.formen(0, -i * 0.5, 1);
    V.forEach((v, k) => {
      const d = augenAbstand(v, 0, -i * 0.5);
      for (const [j, W, an, vorhin] of [[0, MITTE, v.stufe > 0, vorher[k][0] > 0], [1, FERN, v.istFern, vorher[k][1]]]) {
        if (j === 1 && !v.fern) continue;
        if (an !== vorhin) {
          wechsel[j]++;
          if (seite(d, W, -0.6) === 0) imBand++;
        }
        if ((seite(d, W) > 0 && !an) || (seite(d, W) < 0 && an)) falsch++;
      }
    });
  }
  check(wechsel[0] >= 3 && wechsel[1] >= 4 && imBand === 0 && falsch === 0 && V.every((v) => formVon(v) !== 'gemischt'), `das Auge fährt 200 m vor: ${wechsel[0]} Wechsel an der ersten Schwelle, ${wechsel[1]} an der zweiten, keiner innerhalb des Bands, niemand außerhalb davon in der falschen Form`);
  // Zoom: herangeholt zeigen mehr Fahrzeuge die feineren Formen
  for (const v of V) v.formNeu = true;
  tr.formen(0, 0, 2);
  const Z2 = zahl(V);
  check(Z2[2] < Z[2] && Z2[0] > Z[0] && V.every((v) => richtig(v, 0, 2)), `mit doppelter Brennweite liegen die Schwellen bei ${2 * MITTE.ab} und ${2 * FERN.ab} m: ${Z2.join(', ')} statt ${Z.join(', ')} nah, mittel und fern`);
  // Räder: Wer nah ist, rollt den Weg, den er seit dem letzten Bild gefahren ist
  const nahe = [...tr.cars, ...tr.oncoming].filter((c) => formVon(c.v) === 'nah' && c.v.rad);
  const standen = nahe.map((c) => c.v.radWinkel);
  for (const c of nahe) c.s += tr.oncoming.includes(c) ? -0.04 : 0.04;
  tr.formen(0, 0, 2);
  check(nahe.length >= 1 && nahe.every((c, k) => Math.abs(((c.v.radWinkel - standen[k] + c.v.rad.teilung) % c.v.rad.teilung) - 0.04 / c.v.rad.r) < 1e-6), `die Räder der ${nahe.length} Wagen in der nahen Form rollen mit ihrer Stelle auf der Straße`);
  // Vorrat: Ein Fahrzeug, das in der Fernform ausgemustert wurde, kommt beim nächsten Einsatz frisch (formNeu)
  const weit = mitFern.find((v) => augenAbstand(v, 0, 0) > FERN.ab * (1 + FERN.band));
  for (const v of V) v.formNeu = true;
  tr.formen(0, 0, 1);
  const warFern = weit.istFern;
  tr.releaseVehicle(weit);
  const wieder = tr.acquire(weit.kind);
  // (195 m: im Band – ohne formNeu bliebe es dort in der Fernform, in der es zuletzt stand)
  wieder.group.position.set(0, 0, -195);
  const neu = wieder.formNeu;
  wieder.formNach(augenAbstand(wieder, 0, 0), 1);
  check(warFern && wieder === weit && neu === true && formVon(wieder) === 'mittel', 'ein Fahrzeug aus dem Vorrat nimmt beim Einsetzen sofort die Form seines neuen Platzes (195 m: mittel), auch wenn es zuletzt die ferne zeigte');
  // Nach einem Frontalunfall federt der Wagen zurück. Die Räder müssen die Richtung wechseln,
  // auch beim Durchgang durch null. In beiden Gegenverkehren wird die Streckenposition beim Vorfahren kleiner.
  for (const kind of ['kompakt', 'lkw']) {
    const v = bau(kind, 0x2f5fa8);
    const { r, teilung } = v.rad;
    const schritte = [...Array(15).fill(0.04), ...Array(10).fill(0), ...Array(15).fill(-0.04), 1, -1, 0.01, -0.01, 0, 0];
    // Ein Wagen hat sich entfernt und steht jetzt am Stauende. Wird er wieder groß im Bild, darf
    // sich sein Rad nicht um den ganzen Weg seit dem letzten Nahbild drehen. Auch die erste
    // Bewegung während des Wechsels zählt, z. B. vier Zentimeter zurück.
    const zurueck = [0, -0.04, 0.04].every((weg) => {
      v.formNeu = true;
      v.formNach(25, 1, 1000);
      const alt = v.radWinkel;
      v.formNach(50, 1, 1020);
      v.formNach(37, 1, 1030);
      if (!v.stufe || v.radWinkel !== alt) return false;
      v.formNach(36.7, 1, 1030 + weg);
      const delta = ((v.radWinkel - alt + 1.5 * teilung) % teilung) - teilung / 2;
      return !v.stufe && Math.abs(delta - weg / r) < 1e-7;
    });
    check(zurueck, `${kind}: beim Einholen zählt nur der Weg seit dem vorigen Bild`);
    for (const richtung of ['mit', 'entgegen', 'Landstraße']) {
      const c = { v, s: 100, rad: 100 };
      const ort = richtung === 'entgegen' ? { cars: [], oncoming: [c] } : { cars: [c], oncoming: [] };
      const formen = richtung === 'Landstraße' ? Gegenverkehr.prototype.formen : Traffic.prototype.formen;
      v.formNeu = true;
      v.radWinkel = 0;
      formen.call(ort, 0, 0, 1);
      const stimmt = schritte.every((weg) => {
        const alt = v.radWinkel;
        c.s += richtung === 'mit' ? weg : -weg;
        c.rad -= weg;
        formen.call(ort, 0, 0, 1);
        const drehung = ((v.radWinkel - alt + 1.5 * teilung) % teilung) - teilung / 2;
        const soll = Math.sign(weg) * Math.min(Math.abs(weg) / r, 0.3 * teilung);
        return Math.abs(drehung - soll) < 1e-7 && v.radWinkel >= 0 && v.radWinkel < teilung
          && Math.abs(v.koerper.scale.x - 1 - RAD_MASS * v.radWinkel) < 1e-12;
      });
      check(stimmt, `${kind} (${richtung}): Räder rollen vor, stehen und drehen beim Zurückfedern um`);
    }
  }
  // Gegenverkehr der Landstraße: derselbe Weg
  const G = new Gegenverkehr(null, { rnd: mulberry32(3) });
  const abstaende = [30, 42, 150, 195, 205, 260, 420];
  for (const d of abstaende) {
    const g = G.acquire(d % 2 ? 'kompakt' : 'transporter');
    g.group.position.set(-3.2, 0, -d);
    G.cars.push({ v: g, s: 100, rad: 100 }); // (rad: gefahrene Meter, danach rollen die Räder)
  }
  const neuG = G.cars.every((c) => c.v.formNeu === true);
  G.formen(0, 0, 1);
  const formenG = G.cars.map((c) => formVon(c.v));
  G.cars[0].rad -= 0.04;
  G.formen(0, 0, 1);
  check(neuG && G.cars.every((c) => richtig(c.v)) && G.cars.map((c) => c.v.radWinkel > 0).join() === abstaende.map((d) => d === 30).join(), `Gegenverkehr der Landstraße: Fahrzeuge auf ${abstaende.join(', ')} m zeigen nach formen die Form ihrer Seite der Schwellen (${formenG.join(', ')}), das nahe rollt`);
  // … und auch dort nimmt eins aus dem Vorrat sofort die Form seines neuen Platzes
  const letzter = G.cars.pop();
  const warFernG = letzter.v.istFern;
  G.release(letzter);
  const wiederG = G.acquire(letzter.v.kind);
  wiederG.group.position.set(-3.2, 0, -195);
  G.cars.push({ v: wiederG });
  G.formen(0, 0, 1);
  check(warFernG && wiederG === letzter.v && formVon(wiederG) === 'mittel', '… und eins aus dem Vorrat nimmt beim Einsetzen sofort die Form seines neuen Platzes (zuletzt 420 m in der fernen, jetzt 195 m: mittel)');
  Math.random = zufall;
}

console.log(fails ? `${fails} FEHLER (${checks} Prüfungen)` : `fernverkehr-test: alles in Ordnung (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);

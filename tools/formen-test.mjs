// Formen der Ferne von Bäumen und Büschen (src/world/kit/baeume.js, kit/shapes.js formen) ohne Grafik:
// node tools/formen-test.mjs
//
// Seit Paket B1 der Ausbaustufe (Stylized 3D) trägt jede Pflanze drei Formen in einer Geometrie: nah, mittel, fern.
// world/rowcull.js zeichnet je Reihe die Form, die zu ihrem Abstand passt (Hauptbild: mittel ab 120 m, fern ab 300 m;
// tools/reihen-test.mjs prüft, dass jede Instanz genau einmal und nie zu früh grob gezeichnet wird). Hier geht es um
// die Formen selbst. Der Wechsel soll im Bild nicht auffallen: Die gröbere Form muss dieselbe Fläche bedecken, gleich
// hell und gleich farbig sein wie die Nahform, aus jeder Richtung und bei jedem Stand der Sonne zum Blick.
// Verglichen wird die Pflanze in der Größe ihrer Geometrie. In der Welt stehen die meisten größer (bis zum 2,1-Fachen);
// ihre Reihe wechselt um diesen Maßstab später, im Bild ist beim Wechsel also keine größer als hier.
//   1. Bau: Dreieckszahlen, Bereiche im Index, die Nahform Bit für Bit die bisherige (Prüfsumme), Wind, Schattierung
//      (Paket B3: cwForm, organisch und Kontakt-AO am Fuß, src/curve.js WEICH).
//   2. Gleichwertigkeit: jede gröbere Form gegen die Nahform gezeichnet (tools/lib/formbild.mjs: Umriss und Licht wie
//      bei schönem Wetter, seit B3 mit der weichen Schattierung), aus 12 Richtungen, mit 6 Sonnenständen und 2
//      Blickhöhen; dazu die Gegenprobe, dass der Vergleich einen anderen Baum auch erkennt.
//   3. Maße: Höhe, Breite, Fuß.
//   4. Wo die Formen ankommen: die Netze des Bewuchses (xxl/forest.js) und des Autobahnrands (scenery.js).
//   5. Die Werkzeuge: formen() (doppelt genannte Geometrie, fehlende Form, ohne Index) und ohneWurf() (zusätzliche
//      Geometrien ziehen nicht aus der Zufallsfolge des Spiels; tools/PRUEFEN.md „Zufall“).
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { formbild, vergleich } from './lib/formbild.mjs';

let fails = 0;
const check = (ok, text) => {
  if (!ok) fails++;
  console.log((ok ? '  ✓ ' : '  ✗ ') + text);
};
const f2 = (v) => v.toFixed(2);
const f3 = (v) => v.toFixed(3);
const mean = (x) => x.reduce((p, c) => p + c, 0) / x.length;

// Zufall: Das Spiel ersetzt Math.random durch eine Folge mit Saat, und three.js zieht daraus die Kennung jeder neuen
// Geometrie. Hier wird mitgezählt, was der Bau der Pflanzen zieht (vor allem anderen: Die Geometrien entstehen einmal)
const random = Math.random;
let drawn = 0;
Math.random = () => (drawn++, random());
const { neuePflanze } = await import('../src/world/kit/baeume.js');
const { formen } = await import('../src/world/kit/shapes.js');
const { windGeo, WIND, PFLANZE_FUSS } = await import('../src/world/wind.js');
const { formWert, istWeich, weichheit, STANDBILD, NADEL, RINDE } = await import('../src/curve.js');
const { ohneWurf } = await import('../src/util.js');
// einmal vor dem Zählen gewürfelt: Die Rüttel-Probe (tools/lib/ruettel.mjs) lässt jeden neu zugewiesenen Würfel beim
// ersten Wurf K Zahlen wegwerfen. Bis Paket B3 zogen schon die Importe oben; seit lib/formbild.mjs curve.js lädt, bevor
// dieser Würfel liegt, zieht dort keiner mehr, und die K Zahlen fielen in den Bau des ersten Baums
Math.random();
const draws = {};
const GEO = {};
for (const name of ['decid', 'conifer', 'bush']) {
  const before = drawn;
  GEO[name] = neuePflanze(name);
  draws[name] = drawn - before;
}
Math.random = random;

const NAMEN = { decid: 'Laubbaum', conifer: 'Nadelbaum', bush: 'Busch' };
const FORM = ['nah', 'mittel', 'fern'];
// Dreiecke je Form (seit Paket B5). Laubbaum mit acht runden Büscheln im Diorama, sonst B5; mittel und fern
// entstehen aus denselben Polstern und Quirlen mit weniger Ringen und sind mit ihnen abgeglichen (baeume.js ANGLEICH,
// siehe unten). Wer hier etwas ändert, ändert die Last (tools/welt-probe.mjs) und das Bild an den Schwellen
const DREIECKE = { decid: [312, 136, 70], conifer: [154, 106, 46], bush: [240, 57, 19] };
// Prüfsumme der Nahform nach windGeo: ihr Index und alle Attribute ihrer Ecken (Lage, Normale, Farbe, Wind). Laubbaum:
// Referenz fürs Diorama 804267d7ecbadde3. Vorheriger Stand hinter __MA.baeume, wie ihn Gate 1 freigegeben hat (main d26eac4, dort mit demselben Verfahren
// gerechnet: 3c2f0eb3cca256ef). Zwei Abweichungen davon aus B5: Der Nadelbaum wendet die Dreiecke seiner Quirle richtig
// herum (sie zeigten die Innenseite der hinteren Hälfte; Gate 1: 3c9ed38c30adb386), und der Busch trägt andere Blüten
// (Gate 1: Oktaeder, debdb2f3600d545b; Michael: an der Außenkante etwas spitz; dann flache Kuppeln, bae28173fcc6e8da; seit
// „Grafik weiter verbessern“, Teil 17, fünf Blätter um eine gelbe Mitte); die Polster beider sind dieselben. cwForm (seit
// Paket B3) zählt nicht mit und hat unten eine eigene Prüfung. Seit dem 24.12.2026 haben die Büschel des Laubbaums nah
// fünf statt sieben Ecken rundum (vorher 804267d7ecbadde3, 408 Dreiecke).
const NAHFORM = { decid: 'bf87a1c1b783c7bc', conifer: 'df236626cbb0a5cd', bush: '41ac5ca21dedc5c4' };
// Zahlen aus Math.random beim Bau: keine (baeume.js baut in ohneWurf)
const WUERFE = { decid: 0, conifer: 0, bush: 0 };

/** Ecken eines Bereichs: [kleinste Höhe, größte Höhe, größter Abstand von der Hochachse, größtes Windgewicht]. */
function masse(g, span) {
  const p = g.attributes.position;
  const w = g.attributes.cwWind;
  let lo = Infinity;
  let hi = -Infinity;
  let r = 0;
  let wind = 0;
  for (let i = span.start; i < span.start + span.count; i++) {
    const v = g.index.getX(i);
    lo = Math.min(lo, p.getY(v));
    hi = Math.max(hi, p.getY(v));
    r = Math.max(r, Math.hypot(p.getX(v), p.getZ(v)));
    if (w) wind = Math.max(wind, w.getX(v));
  }
  return [lo, hi, r, wind];
}

console.log('Bau: drei Formen in einer Geometrie');
for (const name of Object.keys(GEO)) {
  const g = windGeo(GEO[name]);
  const F = g.userData.formen;
  const tris = F.map((f) => f.count / 3);
  // lückenlos hintereinander, zusammen der ganze Index; jede Form nur aus ihren eigenen Ecken
  let at = 0;
  let own = true;
  let end = 0;
  // (der Laubbaum hat dahinter noch eine feinste Form für ganz nah, geometry.userData.fein: tools/baumarten-test.mjs)
  for (const f of [...F, g.userData.fein].filter(Boolean)) {
    own &&= f.start === at && f.count % 3 === 0;
    at += f.count;
    let lo = Infinity;
    let hi = -1;
    for (let i = f.start; i < f.start + f.count; i++) {
      lo = Math.min(lo, g.index.getX(i));
      hi = Math.max(hi, g.index.getX(i));
    }
    own &&= lo === end;
    end = hi + 1;
  }
  check(F.length === 3 && tris.join() === DREIECKE[name].join() && own && at === g.index.count && end === g.attributes.position.count, `${NAMEN[name]}: ${tris.join(', ')} Dreiecke (nah, mittel, fern), Bereiche lückenlos hintereinander, jede Form aus eigenen Ecken`);
  // die Nahform: Index und alle Attribute ihrer Ecken
  const near = F[0];
  let nv = 0;
  for (let i = 0; i < near.count; i++) nv = Math.max(nv, g.index.getX(i) + 1);
  const h = createHash('sha1');
  h.update(Buffer.from(new Uint32Array(Array.from({ length: near.count }, (_, i) => g.index.getX(i))).buffer));
  check(g.attributes.cwZweig.itemSize === 4 && g.attributes.cwZweig.array.every(x => x === 0), 'Keine wachsenden Zweige bei ' + name);
  const keys = Object.keys(g.attributes).filter((k) => k !== 'cwForm' && k !== 'cwZweig').sort();
  for (const k of keys) {
    const a = g.attributes[k];
    h.update(k);
    h.update(Buffer.from(new Float32Array(a.array.subarray(0, nv * a.itemSize)).buffer));
  }
  const sum = h.digest('hex').slice(0, 16);
  check(sum === NAHFORM[name] && keys.join() === 'color,cwWind,normal,position', `… die Nahform ist Bit für Bit die Referenzform (Index und ${keys.join(', ')} ihrer ${nv} Ecken: ${sum})`);
  check(draws[name] === WUERFE[name], `… und der Bau zieht ${draws[name]} Zahlen aus Math.random (gebaut in ohneWurf)`);
  // Maße: gröber heißt etwas praller (weniger Buchten bei gleicher Fläche), aber nicht sichtbar größer
  const M = F.map((f) => masse(g, f));
  const tree = name !== 'bush';
  // (seit B5: Die gröberen Formen tragen weniger Zacken am Rand und werden für dieselbe Fläche breiter gestreckt;
  // ihre äußerste Spitze reicht daher bis 0,75 m weiter, eine schlankere Fernform darf bis 0,2 m schmaler sein)
  check(M.every((m) => m[1] - M[0][1] >= 0 && m[1] - M[0][1] <= 0.3 && m[2] - M[0][2] >= -0.2 && m[2] - M[0][2] <= 0.75), `… Höhe ${M.map((m) => f2(m[1])).join(' / ')} m, größte Breite ab der Achse ${M.map((m) => f2(m[2])).join(' / ')} m: gröber höchstens 0,3 m höher, 0,2 m schmaler bis 0,75 m breiter`);
  check(tree ? M.every((m) => m[0] <= -0.3 + 1e-6 && m[0] >= -0.31) : M.every((m) => m[0] <= 0.03 && m[0] >= -0.06), `… Fuß bei ${M.map((m) => f3(m[0])).join(' / ')} m (${tree ? 'jede Form steckt 0,3 bis 0,31 m im Boden: kein Spalt am Hang; die Wurzelfüße der Nahform reichen ein paar Millimeter tiefer' : 'der Busch sitzt auf: fern höchstens 3 cm über dem Boden, das sind ab 120 m keine 0,02 Bildpunkte'})`);
  // Wind: Die Nahform schwankt wie bisher (in der Prüfsumme). Alle drei Formen folgen derselben Kurve über die Höhe,
  // gemessen an der Höhe der Nahform: Auf gleicher Höhe schwanken sie gleich weit, und wo eine gröbere Form ein paar
  // Zentimeter höher ragt, bleibt ihr Gewicht beim Höchstwert der Nahform
  const top = M[0][1];
  const k = Math.min(Math.max(top / WIND.tall, 0.35), 1);
  const p = g.attributes.position;
  let curve = true;
  for (let v = 0; v < p.count; v++) curve &&= Math.abs(g.attributes.cwWind.getX(v) - Math.min(Math.max(p.getY(v), 0) / top, 1) ** 2 * k) < 1e-6;
  check(curve && M.every((m) => Math.abs(m[3] - k) < 1e-6), `… Wind: Gewicht jeder Ecke = (Höhe / ${f2(top)} m)² × ${f2(k)}, für alle drei Formen dieselbe Kurve; größtes Gewicht ${M.map((m) => f3(m[3])).join(' / ')} (die gröberen Formen schwanken nicht stärker als die Nahform)`);
  // Schattierung (Paket B3): Jede Ecke trägt ihre Höhe über dem Fuß in Bandbreiten des Kontakt-AO (PFLANZE_FUSS) und
  // ihre Weichheit. Organisch sind Laub und Blüten, nicht der Stamm: Die höchste Ecke jeder Form ist weich, die
  // tiefste eines Baums (Stamm, 0,3 m im Boden) hart, ein Busch ist ganz weich. Alles Weiche einer Form ist gleich
  // weich, die Nahform ganz (die gröberen so viel weniger, wie die Gleichwertigkeit unten verlangt)
  const cf = g.attributes.cwForm;
  let hoehe = !!cf;
  const org = F.map(() => [0, 0]);
  const grad = F.map(() => new Set());
  const rand = F.map(() => [null, null]);
  F.forEach((f, n) => {
    const seen = new Set();
    for (let i = f.start; cf && i < f.start + f.count; i++) {
      const v = g.index.getX(i);
      if (seen.has(v)) continue;
      seen.add(v);
      const w = weichheit(cf.getX(v));
      // (cwForm ist eine Zahl um 10⁵ in 32 Bit: auf knapp 0,01 genau, an einem Fuß von 0,25 m gut 2 mm)
      hoehe &&= Math.abs(cf.getX(v) - formWert(p.getY(v) / PFLANZE_FUSS, w)) < 1e-2;
      if (w > RINDE) {
        org[n][0]++;
        grad[n].add(w);
      }
      org[n][1]++;
      if (rand[n][0] === null || p.getY(v) > p.getY(rand[n][0])) rand[n][0] = v;
      if (rand[n][1] === null || p.getY(v) < p.getY(rand[n][1])) rand[n][1] = v;
    }
  });
  // (Eine gröbere Form darf ganz hart sein: Die Fernform des Buschs gleicht ohne Weichheit am besten, baeume.js
  // ANGLEICH w 0; dann ist sie ganz ohne weiche Ecken.)
  const hart = org.map(([a]) => a === 0);
  const oben = rand.every(([v], n) => hart[n] || istWeich(cf.getX(v)));
  const unten = rand.every(([, v], n) => hart[n] || istWeich(cf.getX(v)) === !tree);
  // (an ihrer Weichheit erkennt der Shader Blätter und Nadeln, als STANDBILD verlöre die Pflanze beides)
  const gleich = grad.every((s, n) => s.size === (hart[n] ? 0 : 1) && !s.has(STANDBILD)) && grad[0].has(name === 'conifer' ? NADEL : 1) && !hart[0];
  check(hoehe && oben && unten && gleich && (tree ? org.every(([a, b]) => a > 0 && a < b) : org.every(([a, b], n) => a === b || (n > 0 && a === 0))), `… Schattierung: cwForm jeder Ecke = Höhe / ${PFLANZE_FUSS} m (Kontakt-AO am Fuß); weich ${org.map(([a, b]) => `${a} von ${b}`).join(' / ')} Ecken (${tree ? 'Krone ja, Stamm nein' : 'ganz'}), Weichheit ${grad.map((s) => [...s].map(f2).join('+')).join(' / ')}`);
}

// --- Gleichwertigkeit ----------------------------------------------------------------------------------------------
// Bildausschnitt je Pflanze in Metern (quer und hoch), mit Rand
const BOX = { decid: [-4.5, -0.4, 4.5, 8.6], conifer: [-3.2, -0.4, 3.2, 9.6], bush: [-2, -0.2, 2, 1.8] };
// Sonne zum Blick: im Rücken der Kamera, schräg, seitlich, Gegenlicht – auf beiden Seiten
const SONNEN = [180, 120, 60, 0, 300, 240];
// Blickhöhen: aus dem Wagen fast waagrecht; die Drohne und Kuppen sehen ferne Bäume bis etwa 10° von oben
const HOCH = [2, 10];
/**
 * Form f gegen die Nahform: je Sonnenstand und Blickrichtung (alle 30°) Fläche, Anteil der Bildpunkte, die nur eine
 * der beiden belegt, Helligkeit und Farbe (Rot und Blau zu Grün), jeweils grob durch nah.
 */
function messen(g, name, f, hoch, other = g) {
  const F = g.userData.formen;
  const out = { fl: [], nur: [], he: [], rg: [], bg: [], sonne: [] };
  for (const sonne of SONNEN) {
    const he = [];
    for (let blick = 0; blick < 360; blick += 30) {
      const o = { blick, hoch, sonne, box: BOX[name], ppm: 16 };
      const v = vergleich(formbild(g, F[0], o), formbild(other, other.userData.formen[f], o));
      out.fl.push(v.flaeche);
      out.nur.push(v.nur);
      he.push(v.hell);
      out.rg.push(v.farbeB[0] / v.farbeB[1] / (v.farbeA[0] / v.farbeA[1]));
      out.bg.push(v.farbeB[2] / v.farbeB[1] / (v.farbeA[2] / v.farbeA[1]));
    }
    out.he.push(...he);
    out.sonne.push(mean(he));
  }
  return out;
}
// Erlaubt je Form: [mittlere Fläche ±, einzelner Blick ±, Punkte nur einer Form (Mittel), mittlere Helligkeit ±, je
// Sonnenstand ±, einzelner Blick von … bis, Farbe ±]. Die Mittelform wechselt bei 120 m (ein Baum in Normgröße ist
// dort gut 70 Bildpunkte hoch, bei 1080 Zeilen; ein größerer wechselt entsprechend später und ist dann ebenso hoch):
// eng. Die Fernform wechselt bei 300 m (knapp 30 Bildpunkte): Ihr Umriss darf gröber abweichen, im Mittel über die
// Richtungen müssen Fläche und Helligkeit trotzdem stimmen (ein Wald aus ihr soll nicht heller, dunkler oder lichter
// wirken).
// Seit Paket B5 (neue Pflanzen aus Polstern und Quirlen, geteilte Ecken) sind einige Grenzen weiter als in B1, offen
// und mit Grund: Die gröberen Formen entstehen aus denselben Polstern wie die Nahform, nur mit weniger Ringen; deren
// gezackte Ränder lassen sich mit den Dreiecken, die die Bilanz auf dem Laptop zulässt (Mittelform ein Drittel, Fernform
// ein Sechstel bis Achtel der Nahform), nicht Zacke für Zacke nachbilden. Deshalb: Umriss (nur) mittel 0,08 → 0,20 und
// fern bis 0,24 für alle; Fläche je Blick mittel ±0,05 → ±0,08, im Mittel ±0,02 → ±0,04; Helligkeit je Blick mittel
// 0,9…1,1 → 0,8…1,2 und je Sonnenstand fern ±0,07 → ±0,09. Helligkeit und Farbe im Mittel bleiben so eng wie in B1.
const GRENZE = {
  1: { fl: 0.04, flEin: 0.08, nur: 0.2, he: 0.02, heSonne: 0.05, heEin: [0.8, 1.2], farbe: 0.015 },
  2: { fl: 0.03, flEin: 0.15, nur: 0.24, he: 0.04, heSonne: 0.09, heEin: [0.8, 1.3], farbe: 0.02 },
};
const within = (m, name, f) => {
  const G = GRENZE[f];
  const nur = typeof G.nur === 'number' ? G.nur : G.nur[name];
  return (
    Math.abs(mean(m.fl) - 1) <= G.fl &&
    m.fl.every((v) => Math.abs(v - 1) <= G.flEin) &&
    mean(m.nur) <= nur &&
    Math.abs(mean(m.he) - 1) <= G.he &&
    m.sonne.every((v) => Math.abs(v - 1) <= G.heSonne) &&
    m.he.every((v) => v >= G.heEin[0] && v <= G.heEin[1]) &&
    Math.abs(mean(m.rg) - 1) <= G.farbe &&
    Math.abs(mean(m.bg) - 1) <= G.farbe
  );
};
const told = (m) => `Fläche ${f3(mean(m.fl))} (${f2(Math.min(...m.fl))} bis ${f2(Math.max(...m.fl))}), nur eine Form an ${(100 * mean(m.nur)).toFixed(1)} % der Punkte, Helligkeit ${f3(mean(m.he))} (je Sonnenstand ${m.sonne.map(f2).join(' ')}, einzeln ${f2(Math.min(...m.he))} bis ${f2(Math.max(...m.he))}), Rot/Grün ${f3(mean(m.rg))}, Blau/Grün ${f3(mean(m.bg))}`;

console.log('Gleichwertigkeit: jede gröbere Form gegen die Nahform, 12 Richtungen × 6 Sonnenstände');
for (const name of Object.keys(GEO)) {
  for (const f of [1, 2]) {
    for (const hoch of HOCH) {
      const m = messen(GEO[name], name, f, hoch);
      check(within(m, name, f), `${NAMEN[name]} ${FORM[f]}, Blick ${hoch}° von oben: ${told(m)}`);
    }
  }
}
{
  // Gegenprobe: Der Vergleich erkennt einen anderen Baum (Nadelbaum mittel im Ausschnitt des Laubbaums gegen dessen
  // Nahform) und eine Form, die 6 % zu breit geraten ist
  const other = messen(GEO.decid, 'decid', 1, 2, GEO.conifer);
  const wide = GEO.decid.clone();
  wide.userData.formen = GEO.decid.userData.formen;
  const F = wide.userData.formen[1];
  const p = wide.attributes.position;
  const seen = new Set();
  for (let i = F.start; i < F.start + F.count; i++) seen.add(wide.index.getX(i));
  for (const v of seen) p.setXYZ(v, p.getX(v) * 1.06, p.getY(v), p.getZ(v) * 1.06);
  const fat = messen(GEO.decid, 'decid', 1, 2, wide);
  check(!within(other, 'decid', 1) && !within(other, 'decid', 2) && !within(fat, 'decid', 1), `Gegenprobe: ein Nadelbaum fällt als Mittelform des Laubbaums durch (Fläche ${f3(mean(other.fl))}, nur eine Form an ${(100 * mean(other.nur)).toFixed(0)} % der Punkte), ebenso eine 6 % zu breite Mittelform (Fläche ${f3(mean(fat.fl))})`);
}

// --- Wo die Formen ankommen ----------------------------------------------------------------------------------------
console.log('Netze mit Formen');
{
  const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
  const { PropSet, TYPES, PROP, addProp } = await import('../src/world/xxl/forest.js');
  const { Scenery } = await import('../src/world/scenery.js');
  // Bewuchs der XXL-Welt: je Art ein Netz; Bäume und Busch mit drei Formen, der Farn nah und mittel derselbe und in
  // der Ferne keiner (ein Farn ist dort kleiner als ein Bildpunkt), alles andere ohne Formen
  const ps = new PropSet(new THREE.Group());
  const list = [];
  for (let t = 0; t < TYPES.length; t++) addProp(list, t, 20 + t, 10, 1, 1, 1, 0, 0xffffff);
  ps.fill([list], 0);
  const forms = (m) => {
    const F = m.geometry.userData.formen;
    return F ? F.map((f) => (f ? f.count / 3 : 0)).join('/') : '';
  };
  const got = TYPES.map((name, t) => (ps.meshes[t] && forms(ps.meshes[t]) ? `${name} ${forms(ps.meshes[t])}` : '')).filter(Boolean).join(', ');
  const fern = ps.meshes[PROP.fern].geometry.userData.formen;
  // (dahinter die Baumarten der Gegenden: ihre Formen prüft baumarten-test)
  check(got.startsWith('conifer 154/106/46, decid 312/136/70, bush 240/57/19, fern 56/56/0, ') && fern[0] === fern[1] && fern[2] === null, `Bewuchs (xxl/forest.js): ${got}; der Farn ist nah und mittel derselbe Bereich, fern gibt es ihn nicht`);
  check(ps.meshes[PROP.decid].geometry === GEO.decid && ps.meshes[PROP.conifer].geometry === GEO.conifer && ps.meshes[PROP.bush].geometry === GEO.bush, '… Bäume und Busch sind dieselben Geometrien wie oben geprüft');
  // Rand der Autobahn
  const sc = new Scenery(new THREE.Group());
  const withForms = Object.entries(sc.inst).filter(([, d]) => d.mesh.geometry.userData.formen).map(([name, d]) => `${name} ${forms(d.mesh)}`);
  const same = Object.values(sc.inst).filter((d) => Object.values(GEO).includes(d.mesh.geometry)).length;
  check(withForms.length === 3 && same === 3, `Rand der Autobahn (scenery.js): ${withForms.join(', ')}; dieselben Geometrien, alle übrigen ${Object.keys(sc.inst).length - 3} Netze ohne Formen`);
}

// --- Werkzeuge -------------------------------------------------------------------------------------------------------
console.log('formen() und ohneWurf()');
{
  const tri = (n, indexed = true) => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 9);
    for (let i = 0; i < pos.length; i++) pos[i] = (i * 7) % 5;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (indexed) g.setIndex(Array.from({ length: n * 3 }, (_, i) => i));
    return g;
  };
  const [a, b, c] = [tri(4), tri(2), tri(1)];
  const g = formen(a, b, c);
  const F = g.userData.formen;
  check(F.map((f) => `${f.start}+${f.count}`).join() === '0+12,12+6,18+3' && g.index.count === 21 && g.attributes.position.count === 21 && g.boundingSphere !== null, `drei Geometrien: Bereiche ${F.map((f) => `${f.start}+${f.count}`).join(', ')} im Index, Hüllkugel gerechnet`);
  // die erste Form bleibt, wie sie allein wäre: ihre Ecken am Anfang, ihr Index unverändert
  let first = true;
  for (let i = 0; i < 12; i++) first &&= g.index.getX(i) === a.index.getX(i);
  for (let i = 0; i < 36; i++) first &&= g.attributes.position.array[i] === a.attributes.position.array[i];
  check(first, 'die erste Form steht am Anfang: Ecken und Index wie allein');
  const two = tri(3);
  const twice = formen(two, two, null);
  const T = twice.userData.formen;
  check(twice === two && T[0] === T[1] && T[0].start === 0 && T[0].count === 9 && T[2] === null, 'dieselbe Geometrie zweimal und eine fehlende Form: ein Bereich für beide, null für die fehlende, nichts wird kopiert');
  const gap = formen(tri(2), null, tri(1));
  const G = gap.userData.formen;
  check(G[1] === null && `${G[0].start}+${G[0].count},${G[2].start}+${G[2].count}` === '0+6,6+3', 'eine Lücke in der Mitte: die Bereiche davor und dahinter schließen aneinander');
  const flat = formen(tri(2, false), tri(1, false));
  const P = flat.userData.formen;
  check(flat.index === null && `${P[0].start}+${P[0].count},${P[1].start}+${P[1].count}` === '0+6,6+3' && flat.attributes.position.count === 9, 'ohne Index: Bereiche in den Ecken');

  // ohneWurf: Was darin entsteht, zieht aus einer eigenen Folge; Math.random des Spiels bleibt, wo es war
  const game = Math.random;
  let n = 0;
  const stub = () => (n++, 0.123);
  Math.random = stub;
  // (zurückgelesen: In der Rüttel-Probe steht dort eine Hülle um den Stummel, tools/lib/ruettel.mjs)
  const wuerfel = Math.random;
  const made = ohneWurf(() => [Math.random(), Math.random(), new THREE.BufferGeometry().uuid]);
  const after = Math.random === wuerfel;
  let thrown = false;
  try {
    ohneWurf(() => {
      throw new Error('x');
    });
  } catch {
    thrown = true;
  }
  const afterThrow = Math.random === wuerfel;
  Math.random = game;
  check(n === 0 && made[0] !== 0.123 && made[0] !== made[1] && made[0] >= 0 && made[0] < 1 && made[2].length === 36 && after && thrown && afterThrow, 'ohneWurf: eigene Zufallsfolge für alles, was darin entsteht (auch Kennungen von three.js), kein Zug aus Math.random des Spiels; danach steht Math.random wieder da, auch nach einem Fehler');
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);

// Jeder Ort hat seinen eigenen Brunnen (der Besitzer, 24.12.2026: „jeder Ort sollte seinen eigenen Brunnen haben“). Dass kein
// Ort Art, Figur und Stein eines anderen hat, prüft brunnen-test. Hier zählt, was man sieht: Ein kleiner Zeichner
// (lib/formbild.mjs) malt den Brunnen jedes Orts aus zwei Richtungen, und je zwei werden Kasten für Kasten verglichen, nach
// Farbe und nach Kanten. Abstand 0: gleich, 2: so verschieden wie zwei beliebige Brunnen. Unter NAH sehen sie sich so ähnlich
// wie ein und derselbe Brunnen in zwei Sorten Stein.
// Was am 24.12.2026 schon zu ähnlich war, steht in lib/doppelgaenger-liste.mjs. Wer einen dieser Brunnen neu baut, streicht
// dort seine Paare. Neue kommen nicht dazu.
//   node tools/brunnengleich-test.mjs --liste      – alle Paare unter LISTE, die ähnlichsten zuerst, danach die Bauarten, die
//                                                    sich mehrere Orte teilen
//   node tools/brunnengleich-test.mjs --ort Perth  – die fünf Brunnen, die denen in diesem Ort am ähnlichsten sehen
import * as THREE from 'three';
import { formbild } from './lib/formbild.mjs';
import { stelleFest } from './lib/festkleider.mjs';
import { DOPPELGAENGER } from './lib/doppelgaenger-liste.mjs';

const ctx = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (s) => ({ width: String(s).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { ORTSBRUNNEN } = await import('../src/world/kit/brunnen-katalog.js');

const NAH = 0.6;
// Zwischen LISTE und FERN ist Luft, damit eine Kleinigkeit an einem Brunnen niemanden aufhält: Unter LISTE steht ein Paar in
// der Liste, ab FERN muss es heraus.
const LISTE = 0.63;
const FERN = 0.66;

const [B, H] = [144, 120]; // Bild in Bildpunkten, verglichen in Kästen von K × K
const K = 3;
const [q, h] = [B / K, H / K];
const BLICKE = [[34, 14], [149, 26]]; // Grad um die Hochachse und von oben herab
const PLATZ = [0.4, 0.36, 0.3]; // das Pflaster ringsum, linear
const WASSER = [0.2, 0.55, 0.8];
const HELL = [0.3, 0.59, 0.11];
// linear → sRGB in 1024 Stufen
const SRGB = Float32Array.from({ length: 1025 }, (_, i) => 255 * (i < 3.2 ? (i / 1024) * 12.92 : 1.055 * (i / 1024) ** (1 / 2.4) - 0.055));

/** Stein, Figuren und Wasser eines Brunnens (kit.geo) in einer Geometrie, dazu sein Kasten ohne das Wasser. */
function amStueck(g) {
  const teile = ['tint', 'fixed', 'gloss', 'roof', 'water'].filter((k) => g[k]);
  const n = teile.reduce((s, k) => s + g[k].attributes.position.count, 0);
  const geo = new THREE.BufferGeometry();
  const kasten = new THREE.Box3();
  for (const name of ['position', 'normal', 'color']) {
    const alle = new Float32Array(n * 3);
    let ab = 0;
    for (const k of teile) {
      const attr = g[k].attributes[name];
      if (k === 'water' && name === 'color') for (let i = 0; i < attr.array.length; i++) alle[ab + i] = WASSER[i % 3];
      else alle.set(attr.array, ab);
      if (k !== 'water' && name === 'position') kasten.union(new THREE.Box3().setFromBufferAttribute(attr));
      ab += attr.array.length;
    }
    geo.setAttribute(name, new THREE.BufferAttribute(alle, 3));
  }
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: n }, (_, i) => i), 1));
  return [geo, n, kasten];
}

/** Ein Brunnen, wie man ihn sieht: je Blick und Kasten die mittlere Farbe und wie viele Kanten dort laufen. */
function ansicht(kit, pass, key) {
  const obj = kit.forPlace(pass, key, 0);
  const [geo, n, kasten] = amStueck(kit.geo(obj.userData.info.def ?? pass.kind));
  obj.userData.unref?.();
  const [mitte, mass] = [kasten.getCenter(new THREE.Vector3()), kasten.getSize(new THREE.Vector3())];
  const r = 0.56 * Math.max(mass.x, mass.z, 1.1 * mass.y); // füllt das Bild
  const breit = (r * B) / H;
  const farbe = new Float32Array(BLICKE.length * q * h * 3);
  const kante = new Float32Array(BLICKE.length * q * h);
  BLICKE.forEach(([blick, hoch], nr) => {
    const [a, e] = [blick, hoch].map((w) => (w * Math.PI) / 180);
    const mx = mitte.x * Math.cos(a) - mitte.z * Math.sin(a);
    const my = mitte.y * Math.cos(e) - (mitte.x * Math.sin(a) + mitte.z * Math.cos(a)) * Math.sin(e);
    const { w, tief, rgb } = formbild(geo, { start: 0, count: n }, { blick, hoch, sonne: 220 - blick, box: [mx - breit, my - r, mx + breit, my + r], ppm: H / (2 * r) });
    const hell = new Float32Array(B * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
      const i = y * w + x;
      const feld = nr * q * h + Math.floor(y / K) * q + Math.floor(x / K);
      for (let c = 0; c < 3; c++) {
        const v = SRGB[Math.round(1024 * Math.min(1, tief[i] === Infinity ? PLATZ[c] : rgb[i * 3 + c]))];
        farbe[feld * 3 + c] += v / (K * K);
        hell[y * B + x] += v * HELL[c];
      }
    }
    const sprung = new Float32Array(q * h);
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < B - 1; x++) {
      const i = y * B + x;
      sprung[Math.floor(y / K) * q + Math.floor(x / K)] += Math.min(40, Math.abs(hell[i + 1] - hell[i]) + Math.abs(hell[i + B] - hell[i])) / (K * K);
    }
    // (die Kästen daneben bekommen etwas ab: Eine Kante ein Stück weiter ist fast dieselbe)
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < q - 1; x++) {
      const i = y * q + x;
      kante[nr * q * h + i] = sprung[i] / 2 + (sprung[i - 1] + sprung[i + 1] + sprung[i - q] + sprung[i + q]) / 8;
    }
  });
  return [farbe, kante];
}
const weit = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s;
};

stelleFest(''); // ohne Festschmuck
const kit = createCityKit(W).fountains;
const orte = places.map((p) => p.key);
const bilder = places.map((p) => ansicht(kit, passOf(p), p.key));
const paare = [];
for (let i = 0; i < orte.length; i++) for (let j = i + 1; j < orte.length; j++) paare.push([i, j, weit(bilder[i][0], bilder[j][0]), weit(bilder[i][1], bilder[j][1])]);
// der Unterschied der Farben und der der Kanten, je im Verhältnis zu dem zweier beliebiger Brunnen
const [farben, kanten] = [2, 3].map((s) => Float64Array.from(paare, (p) => p[s]).sort()[paare.length >> 1]);
const alle = paare.map(([i, j, a, b]) => ({ wer: [orte[i], orte[j]], abstand: a / farben + b / kanten })).sort((a, b) => a.abstand - b.abstand);
const zeile = ({ wer, abstand }) => `${abstand.toFixed(2)}  ${wer.join(' | ')}`;

const [was, ort] = process.argv.slice(2);
if (was === '--ort') {
  console.log(alle.filter((p) => p.wer.some((o) => o.startsWith(ort))).slice(0, 5).map(zeile).join('\n'));
  process.exit(0);
}
if (was === '--liste') {
  console.log(alle.filter((p) => p.abstand < LISTE).map(zeile).join('\n'));
  const arten = new Map();
  for (const p of places) {
    const typ = ORTSBRUNNEN[p.key]?.bau?.typ;
    if (typ) arten.set(typ, [...(arten.get(typ) ?? []), p.key]);
  }
  console.log('\nBauarten für mehrere Orte (bau.typ in brunnen-katalog.js):');
  for (const [typ, wo] of [...arten].filter(([, wo]) => wo.length > 1).sort((a, b) => b[1].length - a[1].length)) console.log(`${typ}: ${wo.length}  ${wo.join(', ')}`);
  process.exit(0);
}

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};

// Gegenprobe: Derselbe Brunnen in anderem Stein fällt auf
for (const name of ['Coburg', 'Haidt', 'Kleve', 'Rattenberg']) {
  const i = orte.indexOf(name);
  const pass = passOf(places[i]);
  const [a, b] = ansicht(kit, { ...pass, stone: pass.stone === 'rot' ? 'grau' : 'rot' }, `Probe ${name}`);
  const abstand = weit(a, bilder[i][0]) / farben + weit(b, bilder[i][1]) / kanten;
  ok(abstand > 0.02 && abstand < NAH, `Gegenprobe: ${name} in anderem Stein hat den Abstand ${abstand.toFixed(2)} (soll unter ${NAH} liegen)`);
}

const inListe = new Set(DOPPELGAENGER.map((p) => p.join(' | ')));
const abstand = new Map(alle.map((p) => [p.wer.join(' | '), p.abstand]));
ok(inListe.size === DOPPELGAENGER.length, 'In lib/doppelgaenger-liste.mjs steht ein Paar doppelt');
for (const p of inListe) {
  ok(abstand.has(p), `lib/doppelgaenger-liste.mjs: „${p}“ gibt es nicht (zwei Orte der Karte, in ihrer Reihenfolge)`);
  ok(!(abstand.get(p) >= FERN), `lib/doppelgaenger-liste.mjs: „${p}“ streichen, die beiden Brunnen sind jetzt verschieden (Abstand ${abstand.get(p)?.toFixed(2)})`);
}
for (const p of alle.filter((x) => x.abstand < NAH)) ok(inListe.has(p.wer.join(' | ')), `${p.wer.join(' und ')} haben zum Verwechseln ähnliche Brunnen (Abstand ${p.abstand.toFixed(2)}, soll mindestens ${NAH} sein)`);
// die beiden, mit denen es anfing
ok(abstand.get('Gersfeld | Perth (Schottland)') > 1.5, `Gersfeld und Perth haben wieder ähnliche Brunnen (Abstand ${abstand.get('Gersfeld | Perth (Schottland)')?.toFixed(2)})`);

const nah = alle.filter((p) => p.abstand < NAH);
console.log(`\nBrunnenvergleich: ${orte.length} Orte, ${nah.length} Paare zum Verwechseln ähnlich (${new Set(nah.flatMap((p) => p.wer)).size} Orte), alle bekannt: ${fails ? 'nein' : 'ja'}.`);
if (fails) {
  console.error(`${fails} von ${checks} Prüfungen fehlgeschlagen.`);
  process.exit(1);
}
console.log(`OK: ${checks} Prüfungen.`);

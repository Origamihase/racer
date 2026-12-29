// Jeder Ort hat seinen eigenen Brunnen (der Besitzer, 24.12.2026: „jeder Ort sollte seinen eigenen Brunnen haben“). Dass kein
// Ort Art, Figur und Stein eines anderen hat, prüft brunnen-test. Hier zählt, was man sieht: Ein kleiner Zeichner
// (lib/formbild.mjs) malt den Brunnen jedes Orts aus zwei Richtungen, alle aus demselben Ton und alle gleich breit. Je zwei
// werden Kasten für Kasten verglichen. Abstand 0: gleich gebaut, 1: nichts gemeinsam, zwei beliebige Brunnen haben um 0,75.
// Farbe, Größe und ein Hut machen aus einem Bauplan also keinen zweiten Brunnen. So stand der Nasenbrunnen aus Gersfeld auch
// in Perth, dort mit Hut und goldenen Ringen (Abstand 0,14).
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

const NAH = 0.16;
// Zwischen LISTE und FERN ist Luft, damit eine Kleinigkeit an einem Brunnen niemanden aufhält: Unter LISTE steht ein Paar in
// der Liste, ab FERN muss es heraus.
const LISTE = 0.17;
const FERN = 0.2;

const [B, H] = [144, 120]; // Bild in Bildpunkten, verglichen in Kästen von K × K
const K = 3;
const [q, h] = [B / K, H / K];
const BLICKE = [[34, 14], [149, 26]]; // Grad um die Hochachse und von oben herab
const BODEN = 0.15; // darunter liegt das Pflaster, das haben alle
const TON = 0.42;
const WASSER = [0.2, 0.55, 0.8];
const LICHT = 70; // so viele Stufen von 255 heller oder dunkler: eine Fläche, die in eine andere Richtung zeigt
// linear → sRGB in 1024 Stufen
const SRGB = Float32Array.from({ length: 1025 }, (_, i) => 255 * (i < 3.2 ? (i / 1024) * 12.92 : 1.055 * (i / 1024) ** (1 / 2.4) - 0.055));

/** Ein Brunnen (kit.geo) in einer Geometrie, alles aus Ton bis auf das Wasser, dazu sein Kasten über dem Pflaster. */
function amStueck(g) {
  const teile = ['tint', 'fixed', 'gloss', 'roof', 'water'].filter((k) => g[k]);
  const n = teile.reduce((s, k) => s + g[k].attributes.position.count, 0);
  const geo = new THREE.BufferGeometry();
  const kasten = new THREE.Box3();
  for (const name of ['position', 'normal', 'color']) {
    const alle = new Float32Array(n * 3);
    let ab = 0;
    for (const k of teile) {
      const { array } = g[k].attributes[name];
      if (name !== 'color') alle.set(array, ab);
      else for (let i = 0; i < array.length; i++) alle[ab + i] = k === 'water' ? WASSER[i % 3] : TON;
      ab += array.length;
    }
    geo.setAttribute(name, new THREE.BufferAttribute(alle, 3));
  }
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) if (p.fromBufferAttribute(geo.attributes.position, i).y > BODEN) kasten.expandByPoint(p);
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: n }, (_, i) => i), 1));
  return [geo, n, kasten];
}

/** Ein Brunnen, wie man ihn sieht: je Blick und Kasten, wie viel davon er füllt, wie viel davon Wasser und wie hell er ist. */
function ansicht(kit, pass, key) {
  const obj = kit.forPlace(pass, key, 0);
  const [geo, n, kasten] = amStueck(kit.geo(obj.userData.info.def ?? pass.kind));
  obj.userData.unref?.();
  const [mitte, mass] = [kasten.getCenter(new THREE.Vector3()), kasten.getSize(new THREE.Vector3())];
  const r = 0.56 * Math.max(mass.x, mass.z); // so breit wie das Bild, wie hoch er auch ist
  mitte.y = 0.72 * r;
  const breit = (r * B) / H;
  const bild = { voll: new Float32Array(BLICKE.length * q * h), nass: new Float32Array(BLICKE.length * q * h), hell: new Float32Array(BLICKE.length * q * h) };
  BLICKE.forEach(([blick, hoch], nr) => {
    const [a, e] = [blick, hoch].map((w) => (w * Math.PI) / 180);
    const mx = mitte.x * Math.cos(a) - mitte.z * Math.sin(a);
    const my = mitte.y * Math.cos(e) - (mitte.x * Math.sin(a) + mitte.z * Math.cos(a)) * Math.sin(e);
    const ppm = H / (2 * r);
    const { w, tief, rgb } = formbild(geo, { start: 0, count: n }, { blick, hoch, sonne: 220 - blick, box: [mx - breit, my - r, mx + breit, my + r], ppm });
    for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
      const i = y * w + x;
      if (tief[i] === Infinity || Math.cos(e) * (my - r + (y + 0.5) / ppm) - Math.sin(e) * tief[i] < BODEN) continue;
      const feld = nr * q * h + Math.floor(y / K) * q + Math.floor(x / K);
      bild.voll[feld] += 1 / (K * K);
      if (rgb[i * 3 + 2] > 1.6 * rgb[i * 3]) bild.nass[feld] += 1 / (K * K);
      bild.hell[feld] += SRGB[Math.round(1024 * Math.min(1, rgb[i * 3 + 1]))] / (K * K);
    }
  });
  for (let i = 0; i < bild.hell.length; i++) if (bild.voll[i]) bild.hell[i] /= bild.voll[i];
  return bild;
}
/** Wie viel von den Bildern zweier Brunnen verschieden aussieht: Dort steht nur einer, oder beide sehen anders aus. */
function weit(a, b) {
  let [anders, ganz] = [0, 0];
  for (let i = 0; i < a.voll.length; i++) {
    const [va, vb] = [a.voll[i], b.voll[i]];
    if (!va && !vb) continue;
    const beide = Math.min(va, vb);
    anders += Math.abs(va - vb) + Math.max(beide * Math.min(1, Math.abs(a.hell[i] - b.hell[i]) / LICHT), Math.min(beide, Math.abs(a.nass[i] - b.nass[i])));
    ganz += Math.max(va, vb);
  }
  return anders / ganz;
}

stelleFest(''); // ohne Festschmuck
const kit = createCityKit(W).fountains;
const orte = places.map((p) => p.key);
const bilder = places.map((p) => ansicht(kit, passOf(p), p.key));
const alle = [];
for (let i = 0; i < orte.length; i++) for (let j = i + 1; j < orte.length; j++) alle.push({ wer: [orte[i], orte[j]], abstand: weit(bilder[i], bilder[j]) });
alle.sort((a, b) => a.abstand - b.abstand);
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
    if (typ && typ !== 'original') arten.set(typ, [...(arten.get(typ) ?? []), p.key]);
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

// Gegenprobe: Derselbe Bauplan fällt auf, in anderem Stein und mit anderer Figur
for (const [name, anders] of [['Coburg', { stone: 'rot' }], ['Haidt', { stone: 'grau' }], ['Kleve', { stone: 'rot' }], ['Rattenberg', { stone: 'rot' }], ['Frankfurt am Main', { fig: 'neptun' }], ['Stuttgart', { fig: 'ritter', stone: 'rot' }]]) {
  const i = orte.indexOf(name);
  const abstand = weit(ansicht(kit, { ...passOf(places[i]), ...anders }, `Probe ${name}`), bilder[i]);
  ok(abstand < NAH, `Gegenprobe: ${name} mit ${JSON.stringify(anders)} hat den Abstand ${abstand.toFixed(2)} (soll unter ${NAH} liegen)`);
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
ok(abstand.get('Gersfeld | Perth (Schottland)') > 0.5, `Gersfeld und Perth haben wieder ähnliche Brunnen (Abstand ${abstand.get('Gersfeld | Perth (Schottland)')?.toFixed(2)})`);

const nah = alle.filter((p) => p.abstand < NAH);
console.log(`\nBrunnenvergleich: ${orte.length} Orte, ${nah.length} Paare zum Verwechseln ähnlich (${new Set(nah.flatMap((p) => p.wer)).size} Orte), alle bekannt: ${fails ? 'nein' : 'ja'}.`);
if (fails) {
  console.error(`${fails} von ${checks} Prüfungen fehlgeschlagen.`);
  process.exit(1);
}
console.log(`OK: ${checks} Prüfungen.`);

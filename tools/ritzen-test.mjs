// Prüfstand Ritzen an Brunnen (Audit 11, R84-A229 und A230; 2.1.2027): node tools/ritzen-test.mjs [Ort oder Figur …]
// Auf einem Bildschirmfoto vom Laptop des Eigentümers blitzte an der Taille einer Brunnenfigur der Himmel durch. Rock und
// Oberkörper endeten auf derselben Höhe, und dazwischen blieb rundum ein Spalt von 2 mm. So war es bei 33 Figuren. An elf
// Brunnen kam eine größere Lücke dazu: unten offene Ringe, die über ihren Sockel hinausstehen (Detroit, die Krone des Schönen
// Brunnens), und ein Dreieck, wo zwei Stäbe im Winkel zusammenkommen (kit/knie.js).
// durchsicht-test sieht ganze fehlende Wände, aus etwas Abstand und mit 72 Zeilen je Bild. Hier sieht man genau hin:
// 1. jede Figur auf einem Sockel aus vier Richtungen, 2 mm je Zeile, von unten und aus Augenhöhe
// 2. jeder Ortsbrunnen aus vier Richtungen, alles über 1,5 m, 1 bis 6 mm je Zeile, auch im Festschmuck
// 3. zwei Stäbe im Winkel, von 8° bis 96°, in jeder Lage: eine geschlossene Haut
// Gezählt wird, wo mitten im Umriss Himmel steht, obwohl dort eine (von hinten gesehene, also weggelassene) Fläche ist.
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { FIGURES, placeFigure } = await import('../src/world/kit/brunnenfiguren.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');
const { dreieckeVon, rastere, nurInnen } = await import('./lib/durchsicht.mjs');
const { jedesKleid } = await import('./lib/festkleider.mjs');
const THREE = await import('three');

const nur = process.argv.slice(2);
let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 25) console.error('  FEHLER: ' + msg);
  }
};
const BREIT = 360; // Bildpunkte: Eine Ritze ist meist lang und niedrig, darum sind die Spalten breiter als die Zeilen
const HOCH = 900;
const GRENZE = 9; // Bildpunkte aus allen vier Blicken zusammen
const core = createCityKit(W).fountains.core;

/** Blick aus o waagrecht auf die Achse (cx, cz), das Bild von y0 bis y1 und breite m breit. */
function schau(o, cx, cz, y0, y1, breite) {
  const ziel = [cx, (y0 + y1) / 2, cz];
  const f = ziel.map((x, k) => x - o[k]);
  const weit = Math.hypot(...f);
  const fw = f.map((x) => x / weit);
  const l = Math.hypot(fw[0], fw[2]);
  const r = [-fw[2] / l, 0, fw[0] / l];
  const up = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const th = (y1 - y0) / 2 / weit;
  return { o, fw, up, r: r.map((x) => (x * (y1 - y0) * (BREIT / HOCH)) / breite), th };
}
/** Himmel mitten im Umriss aus dem Blick v. Flache Scheiben (Augen, Wangen) fehlen von hinten zu Recht: Sie liegen in glanz. */
function ritzen(matt, glanz, v) {
  const vorn = glanz.filter(([a, b, c]) => {
    const [p, q, d] = [b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k]), a.map((x, k) => x - v.o[k])];
    return (p[1] * q[2] - p[2] * q[1]) * d[0] + (p[2] * q[0] - p[0] * q[2]) * d[1] + (p[0] * q[1] - p[1] * q[0]) * d[2] < 0;
  });
  return nurInnen(rastere([...matt, ...vorn], v, BREIT, HOCH, true).bild, BREIT, HOCH);
}
function grenzen(tris) {
  const b = new THREE.Box3();
  for (const t of tris) for (let k = 0; k < 3; k++) b.expandByPoint({ x: t[k][0], y: t[k][1], z: t[k][2] });
  return b;
}
const liste = [];
/** Vier Blicke rundum, abwechselnd aus den Höhen augen: die Summe der Ritzen. */
function rundum(wer, obj, von, abstand, augen, start) {
  const matt = dreieckeVon(obj, (o) => o.material === core.water || o.material === core.glossy);
  const glanz = dreieckeVon(obj, (o) => o.material !== core.glossy);
  const b = grenzen([...matt, ...glanz]);
  const [cx, cz] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
  const R = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
  const [y0, y1] = [Math.max(von, b.min.y), b.max.y];
  if (y1 - y0 < 0.3) return;
  const d = R + abstand;
  const je = [0, 1, 2, 3].map((k) => {
    const a = (k * Math.PI) / 2 + start;
    return ritzen(matt, glanz, schau([cx + Math.sin(a) * d, augen[k % augen.length], cz + Math.cos(a) * d], cx, cz, y0 - 0.02, y1 + 0.05, 2.1 * R));
  });
  const n = je.reduce((x, y) => x + y, 0);
  liste.push([n, `${wer} (${je.join(', ')})`]);
  return n;
}

// --- 1. Figuren --------------------------------------------------------------------------------------------------------
for (const id of Object.keys(FIGURES)) {
  if (nur.length && !nur.includes(id)) continue;
  const b = new Bau({ lod: 0, zu: true });
  placeFigure(b, id, 0, 0, 0);
  const obj = new THREE.Group();
  const teile = b.done({});
  for (const k of ['tint', 'fixed', 'light', 'gloss']) if (teile[k]) obj.add(new THREE.Mesh(teile[k], k === 'gloss' ? core.glossy : core.matte));
  // der Sockel, auf dem sie steht, so groß wie ihr Fuß: Ihre offene Unterseite ist nie zu sehen
  const fuss = new THREE.Box3();
  for (const t of dreieckeVon(obj)) for (const [x, y, z] of t.slice(0, 3)) if (y < 0.06) fuss.expandByPoint({ x, y: 0, z });
  const [lang, tief] = [fuss.max.x - fuss.min.x, fuss.max.z - fuss.min.z];
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(lang, 0.3, tief).translate((fuss.min.x + fuss.max.x) / 2, -0.15, (fuss.min.z + fuss.max.z) / 2), core.matte);
  obj.add(sockel);
  const n = rundum(id, obj, -0.1, 5.5, [-0.9, 0.4], 0.1);
  ok(!(n > GRENZE), `Figur ${id}: an ${n} Bildpunkten sieht man durch eine Ritze den Himmel`);
}
const figuren = liste.length;
// --- 2. Ortsbrunnen ----------------------------------------------------------------------------------------------------
const kit = createCityKit(W).fountains;
for (const p of jedesKleid(places)) {
  if (nur.length && !nur.includes(p.key)) continue;
  const obj = kit.forPlace(passOf(p), p.key, 0);
  const n = rundum(p.key, obj, 1.5, 7, [1.5], 0.13);
  obj.userData.unref?.();
  ok(!(n > GRENZE), `Brunnen in ${p.key}: an ${n} Bildpunkten sieht man durch eine Ritze den Himmel`);
}
// --- 3. Knie (kit/knie.js): Zwei Stäbe, auf Gehrung zusammengefügt, sind eine geschlossene Haut -------------------------
// Jede Kante gehört genau zwei Dreiecken. Bis zum 2.1.2027 bekam bei wenigen Ecken manchmal eine kein Gegenüber, und dort
// klaffte ein Dreieck: am Flügel des großen Raben in Frankfurt (Oder), an den Rohren in Neustadt-Glewe und Volkmarsen. Steht
// der erste Stab fast senkrecht, liegen die Ecken beider Stäbe gleich herum und der Fehler zeigt sich nie: darum auch liegende.
let knie = 0;
const offen = [];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eins = (a) => a.map((x) => x / Math.hypot(...a));
for (const von of [[0.2, -0.9, 0.1], [-0.9, -0.2, 0.15], [0.1, 0.3, -0.9], [0.6, -0.5, 0.6], [-0.5, 0.7, 0.5]])
for (const seg of [5, 6, 7, 8]) for (let w = 8; w <= 96; w += 11) for (let d = 0; d < 360; d += 24) {
  const b = new Bau({ lod: 0, zu: true });
  const [k, q] = [(w * Math.PI) / 180, (d * Math.PI) / 180];
  const u = eins(von.map((x) => -x));
  const q0 = eins(kreuz(u, [0, 1, 0]));
  const q1 = kreuz(u, q0);
  const hin = u.map((x, i) => x * Math.cos(k) + Math.sin(k) * (q0[i] * Math.cos(q) + q1[i] * Math.sin(q)));
  b.F.rod(von, [0, 0, 0], 0.1, 0x888888, { seg });
  b.F.rod([0, 0, 0], hin, 0.1, 0x888888, { r1: 0.05, seg });
  const [netz] = [b.done({}).fixed];
  const P = netz.attributes.position;
  const ecke = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((x) => Math.round(x * 1e4)).join();
  const kanten = new Map();
  const n = netz.index ? netz.index.count : P.count;
  for (let t = 0; t < n; t += 3) {
    const e = [0, 1, 2].map((j) => ecke(netz.index ? netz.index.getX(t + j) : t + j));
    if (new Set(e).size < 3) continue; // der Deckel im Inneren, auf einen Punkt zusammengezogen
    for (let j = 0; j < 3; j++) {
      const [x, y] = [e[j], e[(j + 1) % 3]];
      kanten.set(`${x}|${y}`, (kanten.get(`${x}|${y}`) ?? 0) + 1);
    }
  }
  knie++;
  for (const [kante, m] of kanten) if (kanten.get(kante.split('|').reverse().join('|')) !== m) {
    offen.push(`erster Stab von ${von.join(' ')}, ${seg} Ecken, Knick ${w}°, Richtung ${d}°`);
    break;
  }
}
ok(!offen.length, `${offen.length} von ${knie} Knien sind nicht dicht (zuerst ${offen[0]})`);

liste.sort((a, b) => b[0] - a[0]);
console.log('am meisten: ' + liste.slice(0, 40).filter((x) => x[0]).map(([n, w]) => `${n} ${w}`).join('; '));
console.log(`ritzen-test: ${checks} Prüfungen, ${figuren} Figuren und ${liste.length - figuren} Ortsbrunnen, ${knie} Knie, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

// Innenraum des Außenmodells: was man von außen durch Frontscheibe, Seitenfenster und Glasdach sieht
// (Kameraschwenk beim Start, Drohne, Titelbild, Blitzerfoto). Dieselben Dinge wie im Cockpit, nur in groben
// Zügen: flaches Armaturenbrett mit Holzleiste, Bildschirm mit seinen Leisten, Lenkrad mit drei Speichen,
// Sitze mit Kopfstützen, Konsole mit Bananensaft und Dampfcola, Pandamütze und Megafon auf dem Beifahrersitz
// und die Stream-Technik (Action-Cam mit roter REC-Lampe, Facecam, Bonding-Box mit Antennen).
// Alles mit Vertexfarben in einem Mesh – ein Zeichenaufruf, dazu der Bildschirm und die REC-Lampe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../curve.js';
import { pillow, rbox, lathe, place, skin, v3 } from '../cockpit/parts.js';
import { uToZ, kamm, form, haus, karosserie, seitenscheibe, dach } from './teslaForm.js';
import { Netz, lerp, stufe, seite, senkrecht, versetzt } from './teslaAussen.js';

const C = {
  pad: 0x34363b,
  low: 0x26282c,
  leather: 0x2f3136,
  seat: 0x303237,
  carpet: 0x1e1f22,
  wood: 0x8a5631,
  satin: 0xb6bac0,
  piano: 0x101114,
  rubber: 0x1a1b1e,
  himmel: 0x3a3d42,
};
const farbe = new THREE.Color();
const ort = new THREE.Vector3();

/** Geometrie auf Lage, Normale, Eckfarbe (mal shade(p)) und Index bringen: gemeinsame Ecken bleiben gemeinsam. */
function faerben(g, color, shade) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.clearGroups();
  const pos = g.attributes.position;
  const c = new Float32Array(pos.count * 3);
  farbe.set(color);
  for (let i = 0; i < pos.count; i++) {
    const f = shade ? shade(ort.fromBufferAttribute(pos, i)) : 1;
    c.set([farbe.r * f, farbe.g * f, farbe.b * f], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!g.index) g.setIndex(Array.from({ length: pos.count }, (_, i) => i));
  return g;
}

/** Farben des Mittelbildschirms bei Tag und im Dunkeln, dieselben wie im Cockpit (cockpit/screen.js LIGHT und DARK). */
export const ANZEIGE = {
  hell: { bg: '#eceef0', panel: '#f4f5f6', text: '#1d1f22', lane: '#c3c7cc', car: '#9aa0a8', dock: '#1b1c1f' },
  dunkel: { bg: '#141518', panel: '#1b1c20', text: '#f2f3f5', lane: '#4a4f57', car: '#6d737c', dock: '#0c0d0f' },
};

/**
 * Mittelbildschirm von außen: nur die Aufteilung des echten Bildschirms (cockpit/screen.js) in den Farben F – Fahrzeugspalte
 * mit Tempo und Spuren, Kopfleiste, dunkle Symbolleiste. Keine Karte: Das Navi zeigt nur, was die Welt wirklich hat, und
 * ein Kartenbild hier hätte mit der Strecke nichts zu tun.
 */
function screenTexture(F) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 156;
  const g = c.getContext('2d');
  // Kartenseite ohne Inhalt, oben die Kopfleiste mit Name und Uhrzeit als graue Zeilen
  g.fillStyle = F.bg;
  g.fillRect(0, 0, 256, 156);
  g.fillStyle = '#9097a1';
  g.fillRect(100, 5, 36, 3);
  g.fillRect(212, 5, 36, 3);
  // links die Fahrzeugspalte: Tempo oben, darunter drei Spuren mit dem eigenen Wagen
  g.fillStyle = F.panel;
  g.fillRect(0, 0, 93, 156);
  g.fillStyle = F.text;
  g.fillRect(12, 12, 30, 14);
  g.fillStyle = F.lane;
  for (const x of [22, 46, 70]) g.fillRect(x, 40, 2, 92);
  g.fillStyle = F.car;
  g.fillRect(52, 98, 12, 22);
  // unten die dunkle Symbolleiste
  g.fillStyle = F.dock;
  g.fillRect(0, 140, 256, 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * ctx: { R: Randkurven der Außenhaut (teslaAussen.js raender, nach bleche()), wheel: Object3D an der Lenkradmitte
 * (Achse = lokales z) }.
 * Gibt { group, recLed, seatMegaphone, setAnzeige } zurück; recLed ist die rote REC-Lampe vorn an der Action-Cam (blinkt in
 * tesla.update), setAnzeige(true) stellt den Bildschirm auf seine dunklen Farben.
 */
export function buildTeslaCabin({ R, wheel }) {
  const group = new THREE.Group();
  group.name = 'Innenraum';
  const parts = [];
  const add = (g, color, shade) => parts.push(faerben(g, color, shade));
  const at = (g, m) => g.applyMatrix4(m);

  // --- Wanne: Boden, Fußraum-Stirnwand, Türverkleidungen mit Holzleiste und einem gepolsterten Sims, der bis an den Fuß
  // der Seitenscheiben reicht (von außen sieht man ihn durchs Seitenfenster)
  const [u0, u1] = [1.46, 3.98];
  const [z0, z1] = [uToZ(1.56), uToZ(3.94)];
  const WX = 0.69;
  // (hinten passt der Boden zwischen die Radhäuser, und davor endet er vor ihrer Wand: Ragte er hinein, lag er neben oder vor
  // dem Reifen als heller Strich)
  const RADHAUS = uToZ(3.325);
  for (const [x, a, b] of [[WX, z0, RADHAUS], [0.61, RADHAUS, z1]]) add(skin([[v3(-x, 0.28, a), v3(x, 0.28, a)], [v3(-x, 0.28, b), v3(x, 0.28, b)]], { face: v3(0, 2, 0.5) }), C.carpet);
  add(skin([[v3(-WX, 0.28, -0.72), v3(WX, 0.28, -0.72)], [v3(-WX, 0.74, -0.72), v3(WX, 0.74, -0.72)]], { face: v3(0, 0.5, 1) }), C.low);
  const us = Array.from({ length: 23 }, (_, i) => lerp(u0, u1, i / 22));
  // Türen und Säulen laufen vorn und hinten unter den Scheiben aus: überall ein Stück unter dem Glas bleiben
  const unterGlas = (u, x, y, tief = 0.012) => Math.min(y, dach(u, x) - tief);
  for (const s of [-1, 1]) {
    add(skin(us.map((u) => [v3(s * WX, 0.28, uToZ(u)), v3(s * WX, unterGlas(u, WX, kamm(u) - 0.012), uToZ(u))]), { face: v3(0, 0.6, 0.3) }), C.low, (p) => 0.55 + 0.45 * Math.min(1, Math.max(0, (p.y - 0.3) / 0.6)));
    add(place(rbox(0.012, 0.03, 1.2, 0.004), s * (WX - 0.006), 0.79, -0.08), C.wood);
    add(skin(us.map((u) => {
      const [y, z] = [kamm(u), uToZ(u)];
      const xf = seitenscheibe(u, y) - lerp(0.013, 0.005, stufe(1.66, 1.8, u));
      // (außen taucht er unter den Fuß der Scheibe, von schräg oben lag dazwischen sonst ein heller Strich Straße. Innen steht er
      // so hoch wie draußen die Leiste, von der man durch die Fenster gegenüber nur die fehlende Rückseite sähe)
      return [[xf + 0.018, -0.022], [xf - 0.009, 0.014], [lerp(xf, 0.67, 0.5), 0.006], [0.67, 0.005], [0.645, -0.004], [0.634, -0.022], [0.634, -0.07]].map(([x, d]) => v3(s * x, unterGlas(u, x, y + d), z));
    }), { face: v3(0, 3, 0.3) }), C.pad);
  }
  // Verkleidung der Radhäuser neben der Rückbank und die Wand dahinter: Sonst sah man von oben ins Rad und von vorn neben der
  // Lehne durch den Kofferraum auf die Straße
  for (const s of [-1, 1]) {
    const [a, b] = [RADHAUS, uToZ(3.9)];
    add(skin([[0.612, 0.28], [0.612, 0.705], [WX, 0.715]].map(([x, y]) => [v3(s * x, y, a), v3(s * x, y, b)]), { face: v3(0, 3, 0.5) }), C.low);
    add(skin([[v3(s * 0.612, 0.28, a), v3(s * WX, 0.28, a)], [v3(s * 0.612, 0.705, a), v3(s * WX, 0.715, a)]], { face: v3(0, 0.6, -1) }), C.low);
  }
  add(skin([[0.612, 0.28], [0.612, 0.7], [WX, 0.71], [WX, 1.03]].map(([x, y]) => [v3(-x, y, uToZ(3.9)), v3(x, y, uToZ(3.9))]), { face: v3(0, 0.6, -1) }), C.low);
  // Ablage vom Armaturenbrett bis unter die Frontscheibe und hinten bis unter die Heckscheibe. Sie stößt von unten an den Rand
  // von Haube und Deckel, der ein Stück unter dem Glas liegt: Durch einen Spalt sähe man dort bis auf die Straße. Hinten geht
  // sie an beiden Enden noch weiter bis an die Schulter (|q| über 1)
  const quer = Array.from({ length: 15 }, (_, i) => i / 7 - 1);
  const D = R.dachRand[R.saeule];
  const E = R.glasRand[R.glasRand.length - 1];
  const ablage = (qs, rand, u2, y2) => skin([0, 0.3, 0.65, 1].map((t) => qs.map((q) => {
    const x = rand.x * Math.min(1, Math.abs(q));
    const u = lerp(rand.fuss(x) + 0.008 * Math.sign(u2 - rand.fuss(x)), u2, t);
    let y = lerp(senkrecht(karosserie, u, x).y - 0.001, y2, stufe(0, 1, t));
    if (t) y = unterGlas(u, x, y, 0.02);
    return v3(Math.sign(q) * (Math.abs(q) > 1 ? seite(form, u, y).x - 0.025 : x), y, uToZ(u));
  })), { face: v3(0, 3, 0) });
  add(ablage(quer, { x: D.x, fuss: R.fussV }, 1.63, 0.872), C.pad, (p) => 0.55 + 0.35 * stufe(-1.2, -0.75, p.z));
  add(ablage([-2, ...quer, 2], { x: E.x * 0.975, fuss: R.fussH }, 3.82, 1.04), C.low);
  // Verkleidung der Dachholme (Reihen 0, 2, 4, 5 des Blechs) und der C-Säulen dahinter (0, 2, 4, 6, 7) von innen: Die Bleche
  // darüber zeigen nur nach außen. An ihren Rändern liegt sie dicht darunter, dazwischen tiefer, weil sie weniger Ecken hat
  const [holm, flanke] = R.holme;
  // (über den Fenstern reicht sie so weit hinab wie draußen die Leiste)
  const oben = holm[0].map((p, i) => seite(p.u < 2.6 ? haus : form, p.u, p.y - 0.015 * (1 - stufe(0.9, 1, i / (holm[0].length - 1)))));
  const hinten = [flanke[0], flanke[2], ...[2, 4, 5].map((j, k) => [holm[j][holm[j].length - 1], ...flanke[[4, 6, 7][k]].slice(1)])];
  hinten[1] = [oben[oben.length - 1], ...hinten[1].slice(1)];
  for (const [G, tiefe] of [[[oben, holm[2], holm[4], holm[5]], [0, 1, 1, 0]], [hinten, [0, 1, 1, 1, 0]]]) {
    const n = new Netz();
    n.flaeche(G.map((z, j) => z.map((p, i) => {
      const t = G === hinten && j === 1 ? stufe(0, 2, i) : tiefe[j];
      const q = versetzt(p.u < 2.6 ? haus : form, p, (j === G.length - 1 ? -0.003 : -0.007) - t * (0.015 + 0.02 * stufe(3.4, 3.62, p.u)));
      if (t) q.y = unterGlas(q.u, q.x, q.y, 0.028 * t);
      return q;
    })), null, 1);
    add(n.spiegeln().geometrie(), C.himmel);
  }

  // --- Armaturenbrett: oberes Polster, Luftschlitz, Holzleiste mit heller Kante, unteres Polster
  const DZ = -0.605;
  add(place(pillow(1.3, 0.09, 0.42, 0.035, [0, 0.006, 0], 4), 0, 0.835, DZ), C.pad, (p) => 0.75 + 0.25 * Math.min(1, Math.max(0, (p.y - 0.82) / 0.05)));
  add(place(pillow(1.24, 0.09, 0.36, 0.035, 0, 4), 0, 0.745, DZ + 0.03), C.low, (p) => 0.55 + 0.45 * Math.min(1, Math.max(0, (p.y - 0.7) / 0.08)));
  add(place(rbox(1.22, 0.008, 0.012, 0.003), 0, 0.81, -0.39), 0x0c0d0f);
  add(place(rbox(1.2, 0.034, 0.012, 0.004), 0, 0.785, -0.388), C.wood);
  add(place(rbox(1.2, 0.004, 0.013, 0.0015), 0, 0.8035, -0.387), C.satin);

  // --- Mittelbildschirm: Rahmen, Fuß, Facecam oben drauf (schaut zum Fahrer)
  const sm = new THREE.Matrix4().compose(new THREE.Vector3(0, 1.0, uToZ(1.93)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0)), new THREE.Vector3(1, 1, 1));
  add(at(place(rbox(0.35, 0.216, 0.018, 0.008), 0, 0, -0.0095), sm), C.piano);
  add(at(place(new THREE.CylinderGeometry(0.018, 0.024, 0.13, 10), 0, -0.13, -0.03), sm), C.low);
  add(at(place(rbox(0.036, 0.022, 0.024, 0.006), 0, 0.119, -0.004), sm), 0x1d1f23);
  add(at(place(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 12).rotateX(Math.PI / 2), 0, 0.119, 0.0085), sm), 0x0a1420);
  const [hell, dunkel] = [screenTexture(ANZEIGE.hell), screenTexture(ANZEIGE.dunkel)];
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.2), W.basic({ map: hell }));
  screen.name = 'Mittelbildschirm';
  screen.applyMatrix4(sm);
  screen.position.addScaledVector(new THREE.Vector3(0, 0, 1).applyEuler(screen.rotation), 0.0005);
  group.add(screen);

  // --- Action-Cam auf dem Armaturenbrett (Saugfuß), Linse und REC-Lampe nach vorn durch die Frontscheibe.
  // Außen steht sie tief und rechts vom Bildschirm, ohne Innenspiegel: Alles, was an der Scheibe auf Kopfhöhe
  // hinge, säße aus irgendeinem Blickwinkel vor Mini Adams großem Gesicht.
  const am = new THREE.Matrix4().compose(new THREE.Vector3(0.24, 0.885, -0.64), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.12, 0)), new THREE.Vector3(1, 1, 1));
  add(at(new THREE.CylinderGeometry(0.02, 0.024, 0.008, 16).translate(0, 0.004, 0), am), C.rubber);
  add(at(new THREE.CylinderGeometry(0.0045, 0.0045, 0.024, 8).translate(0, 0.018, 0), am), C.satin);
  add(at(place(rbox(0.058, 0.04, 0.026, 0.007), 0, 0.05, 0), am), 0x26282d);
  add(at(place(lathe([[0, 0.012], [0.0128, 0.012], [0.0128, 0.003, 0.002], [0.009, 0]], 16), -0.011, 0.053, -0.013, -Math.PI / 2), am), 0x0d1a2c);
  const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 8), W.basic({ color: 0xff2a1e }));
  recLed.position.set(0.019, 0.062, -0.0135).applyMatrix4(am);
  group.add(recLed);

  // --- Bonding-Box auf dem Beifahrer-Armaturenbrett: gepolstert, drei Lämpchen, zwei Stummelantennen
  const em = new THREE.Matrix4().compose(new THREE.Vector3(0.42, 0.9, -0.58), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.6, 0)), new THREE.Vector3(1, 1, 1));
  add(at(pillow(0.15, 0.04, 0.09, 0.014, 0, 1), em), 0x2c2e33);
  [0x3ccf6a, 0x3ccf6a, 0xf0b23a].forEach((col, i) => add(at(place(new THREE.SphereGeometry(0.0035, 6, 4), -0.025 + i * 0.025, 0.017, 0.046), em), col));
  for (const s of [-1, 1]) add(at(place(new THREE.CylinderGeometry(0.0045, 0.006, 0.05, 8).translate(0, 0.025, 0), s * 0.06, 0.018, -0.03, 0.5, 0, -s * 0.3), em), C.rubber);

  // --- Lenkrad (Lage vom Aufrufer, an ihm hängen Mini Adams Hände): Kranz, Prallplatte, drei Speichen, Säule
  wheel.updateMatrix();
  const wm = wheel.matrix;
  add(at(new THREE.TorusGeometry(0.17, 0.024, 8, 36), wm), C.leather);
  add(at(place(rbox(0.11, 0.085, 0.034, 0.016), 0, -0.004, -0.012), wm), C.leather);
  for (const s of [-1, 1]) add(at(place(rbox(0.07, 0.024, 0.012, 0.005), s * 0.105, -0.006, -0.012), wm), C.low);
  add(at(place(rbox(0.024, 0.08, 0.012, 0.005), 0, -0.1, -0.012), wm), C.low);
  add(at(place(new THREE.CylinderGeometry(0.03, 0.036, 0.3, 10).rotateX(Math.PI / 2), 0, 0, -0.17), wm), C.low);

  // --- Sitze mit Kopfstützen (innen nicht weiter als |x| 0,52, siehe tesla.js), Rückbank, Konsole
  for (const s of [-1, 1]) {
    const x = s * 0.31;
    add(place(pillow(0.42, 0.12, 0.5, 0.04, [0, 0.01, 0], 2), x, 0.5, uToZ(2.72)), C.seat);
    add(place(pillow(0.42, 0.64, 0.12, 0.05, [0, 0, 0.01], 3), x, 0.86, uToZ(3.0), 0.2), C.seat, (p) => 0.8 + 0.2 * Math.min(1, Math.max(0, (p.y - 0.6) / 0.4)));
    add(place(pillow(0.27, 0.17, 0.1, 0.045, 0, 2), x, 1.24, uToZ(3.1), 0.1), C.seat);
  }
  // (die Rückbank passt zwischen die Radhäuser)
  add(place(pillow(1.2, 0.16, 0.5, 0.04, 0, 3), 0, 0.5, uToZ(3.55)), C.seat);
  add(place(pillow(1.12, 0.55, 0.12, 0.05, 0, 3), 0, 0.79, uToZ(3.8), 0.22), C.seat);
  add(place(pillow(0.22, 0.2, 0.8, 0.04, 0, 1), 0, 0.55, uToZ(2.6)), C.low);
  add(place(pillow(0.2, 0.05, 0.36, 0.02, 0, 1), 0, 0.665, uToZ(2.78)), C.leather);
  // Becherhalter mit Bananensaft (gelb, grüner Deckel) und Dampfcola (blau, Deckel silbern)
  const hz = uToZ(2.42);
  add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 14), -0.05, 0.652, hz), 0x111214);
  add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 14), 0.05, 0.652, hz), 0x111214);
  add(place(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 12), -0.05, 0.69, hz), 0xf3c53a);
  add(place(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10), -0.05, 0.748, hz), 0x2f9e44);
  add(place(new THREE.CylinderGeometry(0.027, 0.027, 0.07, 12), 0.05, 0.68, hz), 0x1d2f6e);
  add(place(new THREE.CylinderGeometry(0.023, 0.027, 0.006, 12), 0.05, 0.718, hz), 0xc4c8cf);
  // Beifahrersitz: Pandamütze (weiß, schwarze Ohren) und Megafon (weißer Trichter, roter Rand)
  const sy = 0.566;
  const hat = new THREE.SphereGeometry(0.08, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  add(place(hat, 0.38, sy, uToZ(2.84)), 0xf4f1ea);
  add(place(new THREE.TorusGeometry(0.079, 0.012, 6, 20).rotateX(Math.PI / 2), 0.38, sy + 0.008, uToZ(2.84)), 0xe9e5dc);
  for (const s of [-1, 1]) add(place(new THREE.SphereGeometry(0.024, 8, 6).scale(1, 1, 0.55), 0.38 + s * 0.055, sy + 0.068, uToZ(2.84), 0, 0.9, -s * 0.5), 0x1d1e21);
  // das Megafon steht auf seinem Trichter, oben das rote Mundstück
  add(place(new THREE.CylinderGeometry(0.03, 0.068, 0.15, 16, 1, true), 0.25, sy + 0.075, uToZ(2.62)), 0xf3f0ea);
  add(place(new THREE.TorusGeometry(0.067, 0.007, 5, 20).rotateX(Math.PI / 2), 0.25, sy + 0.006, uToZ(2.62)), 0xd8342c);
  add(place(new THREE.CylinderGeometry(0.03, 0.031, 0.03, 16), 0.25, sy + 0.165, uToZ(2.62)), 0xd8342c);
  // (das Megafon sind die letzten Dreiecke des Meshes: Hat Mini Adam es in der Hand, zeichnet seatMegaphone sie nicht)
  const megaN = parts.slice(-3).reduce((n, g) => n + g.index.count, 0);
  const mesh = new THREE.Mesh(mergeGeometries(parts), W.std({ vertexColors: true, roughness: 0.78, metalness: 0.05 }));
  for (const g of parts) g.dispose();
  group.add(mesh);
  const seatMegaphone = (show) => mesh.geometry.setDrawRange(0, show ? Infinity : mesh.geometry.index.count - megaN);
  const setAnzeige = (nachts) => {
    screen.material.map = nachts ? dunkel : hell;
  };
  return { group, recLed, seatMegaphone, setAnzeige };
}

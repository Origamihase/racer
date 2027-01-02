// Prüfstand Oberkante der Leitplanken (road.js RAIL_KANTE; 2.1.2027): node tools/leitplanke-test.mjs
// Auf einem Bildschirmfoto vom Laptop des Eigentümers lief an der Planke rechts neben dem Wagen eine Kette weißer Pünktchen
// entlang (Audit 11, R84-A228): Das obere Blech begann 1 cm über der Vorderseite. Durch den Schlitz sah man das Gras, und das
// sonnenhelle Blech stand darüber, dünner als ein Bildpunkt.
// Geprüft werden alle drei Planken des Spiels, wie sie in der Welt stehen (lib/xxlwelt.mjs): die der Autobahn (road.js), die der
// Rampen und Landstraßen (xxl/roadkit.js) und das abgesenkte Ende vor einer Ausfahrt (xxl/junction.js).
// 1. Das obere Blech beginnt genau auf der Oberkante der Vorderseite: kein Schlitz dazwischen.
// 2. Es liegt nie höher als diese Kante, und der Fahrer sieht nicht darauf: Es fällt hinter ihr steiler ab als sein Blick.
import { makeWorld } from './lib/xxlwelt.mjs';
import { installDebug } from '../src/world/xxl/debug.js';
import { EYE } from '../src/cockpit/cockpit.js';
import * as THREE from 'three';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 12) console.error('  FEHLER: ' + msg);
  }
};
const W = makeWorld({ traffic: false, gegen: false });
const M = {};
installDebug(M, W.xxl, () => W.p);
W.start();
const { mats } = W.xxl;
const NEBEN = 2; // so weit (m) neben dem Auge steht eine Planke mindestens, wenn der Wagen in seiner Spur fährt
const v = new THREE.Vector3();
// je Bauart: Stücke Blech, davon neben der Kante, höchstes über ihr, Ecken auf voller Höhe, davon zu sehen, wo zuerst ein Schlitz
const arten = new Map();

/** Die Planke eines Netzes: Ecken der senkrechten Vorderseiten und die Dreiecke des Blechs darüber. */
function planke(o, art, ort) {
  o.updateWorldMatrix(true, false);
  const { position: P } = o.geometry.attributes;
  const I = o.geometry.index;
  const ecke = (i) => v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld).toArray();
  const key = (p) => p.map((q) => Math.round(q * 1e4)).join();
  const kante = new Set(); // Ecken der Vorderseiten
  const blech = [];
  for (let t = 0; t + 2 < (I ? I.count : P.count); t += 3) {
    const d = [ecke(t), ecke(t + 1), ecke(t + 2)];
    const [a, b, c] = d.map((e) => new THREE.Vector3(...e));
    const n = b.sub(a).cross(c.sub(a));
    if (n.length() < 1e-9) continue;
    if (Math.abs(n.normalize().y) < 0.5) for (const e of d) kante.add(key(e));
    else blech.push(d);
  }
  if (!arten.has(art)) arten.set(art, { ecken: 0, schlitz: 0, hoch: 0, voll: 0, sicht: 0, wo: '' });
  const z = arten.get(art);
  for (const d of blech) {
    const vorn = d.filter((e) => kante.has(key(e)));
    z.ecken++;
    if (!vorn.length) {
      z.schlitz++;
      z.wo ||= `${ort}, x ${d[0][0].toFixed(2)}, ${(-d[0][2]).toFixed(0)} m voraus`;
      continue;
    }
    for (const e of d) {
      // die Ecke der Kante neben ihr (die Planke läuft längs, das Blech quer dazu)
      const k = vorn.includes(e) ? null : vorn.find((q) => Math.abs(q[2] - e[2]) < 1e-3);
      if (!k) continue;
      z.hoch = Math.max(z.hoch, e[1] - k[1]);
      // (wo die Planke im Boden versinkt, sieht er von oben darauf)
      const hinab = (k[1] - e[1]) / Math.hypot(e[0] - k[0], e[2] - k[2]);
      if (k[1] > 0.8) z.voll++;
      if (k[1] > 0.8 && !(hinab > (EYE.y - k[1]) / NEBEN)) z.sicht++;
    }
  }
}
let orte = 0;
function pruefe(ort) {
  orte++;
  W.scene.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    if (o === W.road.rails) planke(o, 'Autobahn', ort);
    else if (o.material === mats.rail) {
      let wer = 'Rampe und Landstraße';
      for (let q = o; q; q = q.parent) if (/^XXL-(Anschluss|Knoten)/.test(q.name)) wer = 'abgesenktes Ende';
      planke(o, wer, ort);
    }
  });
}
for (const [ziel, halte] of [['Darmstadt', ['exit', 'merge']], ['Schwangau', ['exit', 'land']], ['London', ['exit', 'end', 'begin']]]) {
  M.xxl.target(ziel);
  for (const halt of halte) if (M.xxl.warpTo(halt, 60, 4e5)) pruefe(`${ziel}, ${halt}`);
}
ok(orte >= 6, `Nur ${orte} der Stellen gefunden`);
for (const art of ['Autobahn', 'Rampe und Landstraße', 'abgesenktes Ende']) {
  const z = arten.get(art);
  ok(z?.ecken > 20, `${art}: nur ${z?.ecken} Stücke Blech gefunden`);
  if (!z) continue;
  ok(!z.schlitz, `${art}: ${z.schlitz} von ${z.ecken} Stücken des oberen Blechs beginnen nicht auf der Kante der Planke (zuerst ${z.wo})`);
  ok(z.hoch <= 1e-4, `${art}: Das obere Blech liegt bis ${(z.hoch * 1000).toFixed(1)} mm über der Kante`);
  ok(z.voll > 5 && !z.sicht, `${art}: Der Fahrer sieht an ${z.sicht} von ${z.voll} Ecken auf das obere Blech, es fällt zu flach ab`);
}
console.log(`leitplanke-test: ${checks} Prüfungen an ${orte} Stellen, ${[...arten].map(([a, z]) => `${a} ${z.ecken}`).join(', ')}, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

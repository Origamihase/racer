// Was liegt hier auf dem Boden? Alle waagrechten Flächen einer Szene rund um einen Punkt, nachzuschlagen von oben. Für
// Prüfstände, die wissen müssen, worauf etwas steht: tools/gras-test.mjs (Büschel nur auf Wiese), tools/flur-test.mjs
// (Feldfrüchte nur auf ihrem Acker).
//
//   const boden = flaechen(scene, cx, cz, 60);
//   boden(x, z);                  // [[Höhe, Netz], …], die höchste zuerst
//
// Nur sichtbare Netze ohne Instanzen; die Lagen in der Welt müssen stimmen (scene.updateMatrixWorld).
import * as THREE from 'three';

const Z = 4; // Raster (m)
const p3 = new THREE.Vector3();
const sichtbar = (o) => {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
};

/** Alle waagrechten Flächen im Umkreis R um (cx, cz), nachzuschlagen von oben: [[Höhe, Netz], …], höchste zuerst. */
export function flaechen(scene, cx, cz, R) {
  const gitter = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || !sichtbar(o)) return;
    const P = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const w = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) p3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(w, i * 3);
    const dr = o.geometry.drawRange;
    const n = Math.min(idx ? idx.count : P.count, dr.start + dr.count);
    for (let t = dr.start; t + 2 < n; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k) * 3);
      const x0 = Math.min(w[a], w[b], w[c]);
      const x1 = Math.max(w[a], w[b], w[c]);
      const z0 = Math.min(w[a + 2], w[b + 2], w[c + 2]);
      const z1 = Math.max(w[a + 2], w[b + 2], w[c + 2]);
      if (x1 < cx - R || x0 > cx + R || z1 < cz - R || z0 > cz + R) continue;
      const f = (w[b] - w[a]) * (w[c + 2] - w[a + 2]) - (w[c] - w[a]) * (w[b + 2] - w[a + 2]);
      if (Math.abs(f) < 1e-6) continue;
      const T = [w[a], w[a + 1], w[a + 2], w[b], w[b + 1], w[b + 2], w[c], w[c + 1], w[c + 2], f, o];
      for (let i = Math.floor(Math.max(x0, cx - R) / Z); i <= Math.floor(Math.min(x1, cx + R) / Z); i++) {
        for (let j = Math.floor(Math.max(z0, cz - R) / Z); j <= Math.floor(Math.min(z1, cz + R) / Z); j++) {
          const k = i * 100003 + j;
          if (!gitter.has(k)) gitter.set(k, []);
          gitter.get(k).push(T);
        }
      }
    }
  });
  return (x, z) => {
    const out = [];
    for (const T of gitter.get(Math.floor(x / Z) * 100003 + Math.floor(z / Z)) || []) {
      const w1 = ((T[3] - x) * (T[8] - z) - (T[6] - x) * (T[5] - z)) / T[9];
      const w2 = ((T[6] - x) * (T[2] - z) - (T[0] - x) * (T[8] - z)) / T[9];
      if (w1 < -1e-6 || w2 < -1e-6 || w1 + w2 > 1 + 1e-6) continue;
      out.push([w1 * T[1] + w2 * T[4] + (1 - w1 - w2) * T[7], T[10]]);
    }
    return out.sort((a, b) => b[0] - a[0]);
  };
}

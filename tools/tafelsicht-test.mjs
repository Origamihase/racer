// Prüft jede Texttafel des Stadt-Baukastens (extras: Ebene mit gemaltem Schild) gegen die Geometrie ihres Bausteins:
// Vor der Tafel (auf ihrer Schauseite, bis 0,6 m davor) darf nichts in ihrer Fläche stehen – kein Pfosten, der durch
// das Schild hindurch vor dem Bild steht (Michael 17.12.2026: der Pfosten verdeckte den Stecker der Ladepark-Tafel).
// Ein Rand von 12 % der Tafel bleibt frei für Rahmen, Halter und Schellen, die ein Stück überstehen dürfen.
// Dazu die Schriftfelder der SkylineTV-LIVE-Stadt (info.schrift, modellstadt-schrift.js: alle Tafeln der Stadt in einem
// Netz), auch gegen die Menschen, Bäume und Papphaufen ihrer Szene (info.zutaten).
// node tools/tafelsicht-test.mjs
import * as THREE from 'three';

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { schriftAspekt } = await import('../src/world/kit/modellstadt-schrift.js');
const city = createCityKit(W);

const RAND = 0.12;
const TIEFE = 0.6;
let tafeln = 0;
let felder = 0;
let stuecke = 0;
const fehler = [];
const v = new THREE.Vector3();
const a3 = new THREE.Vector3();
const b3 = new THREE.Vector3();
const c3 = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const istTafel = (o) => o.isMesh && o.geometry?.type === 'PlaneGeometry';
for (const kitName of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'modellstadt']) {
  const kit = city[kitName];
  for (const name of kit.list()) {
    if (kit.info(name)?.kind === 'part') continue;
    let group;
    try {
      group = kit.build(name, {});
    } catch {
      continue;
    }
    stuecke++;
    const panels = [];
    const koerper = [];
    const { schrift = [], zutaten = [] } = kit.info(name);
    for (const f of schrift) {
      const tafel = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h ?? f.w / schriftAspekt(f.key)));
      tafel.rotation.y = f.ry || 0;
      tafel.position.set(f.x, f.y, f.z);
      if (f.r) tafel.translateZ(f.r); // um einen Zylinder gelegt, (x, z) ist seine Achse
      group.add(tafel);
      felder++;
    }
    for (const [zutat, x, y, z, ry] of zutaten) {
      const bau = city.kitOf(zutat).build(zutat, {});
      bau.position.set(x, y, z);
      bau.rotation.y = ry || 0;
      group.add(bau);
    }
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      if (istTafel(o)) panels.push(o);
      else if (o.isMesh && o.geometry?.attributes?.position && !o.material?.transparent) koerper.push(o);
    });
    for (const p of panels) {
      tafeln++;
      const { width: w, height: h } = p.geometry.parameters;
      const inv = p.matrixWorld.clone().invert();
      const drin = (q) => q.z > 0.003 && q.z < TIEFE && Math.abs(q.x) < w * (0.5 - RAND) && Math.abs(q.y) < h * (0.5 - RAND);
      let treffer = 0;
      for (const k of koerper) {
        const geo = k.geometry;
        const a = geo.attributes.position.array;
        const idx = geo.index ? geo.index.array : null;
        const n = idx ? idx.length : a.length / 3;
        m4.multiplyMatrices(inv, k.matrixWorld);
        const at = (t, out) => {
          const j = (idx ? idx[t] : t) * 3;
          return out.set(a[j], a[j + 1], a[j + 2]).applyMatrix4(m4);
        };
        // Dreiecke abgetastet (ein Pfosten hat Ecken nur oben und unten, die Tafel liegt dazwischen)
        for (let t = 0; t + 2 < n; t += 3) {
          at(t, a3);
          at(t + 1, b3);
          at(t + 2, c3);
          if (Math.max(a3.z, b3.z, c3.z) <= 0.003 || Math.min(a3.z, b3.z, c3.z) >= TIEFE) continue;
          const S = 12;
          let hit = false;
          for (let i = 0; i <= S && !hit; i++) {
            for (let j = 0; j <= S - i && !hit; j++) {
              const u = i / S;
              const vv = j / S;
              v.set(0, 0, 0).addScaledVector(a3, 1 - u - vv).addScaledVector(b3, u).addScaledVector(c3, vv);
              hit = drin(v);
            }
          }
          if (hit) treffer++;
        }
      }
      const q = p.getWorldPosition(new THREE.Vector3());
      if (treffer) fehler.push(`${kitName}/${name}: ${treffer} Dreiecke vor der Tafel ${w} × ${h} m bei (${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)})`);
    }
  }
}
for (const f of fehler) console.log('FEHLER ' + f);
console.log(`Bausteine: ${stuecke}, Tafeln: ${tafeln} geprüft (davon ${felder} Schriftfelder der SkylineTV-LIVE-Stadt), ${fehler.length} mit Geometrie davor`);
const wenig = tafeln - felder < 10 || felder < 40;
if (wenig) console.log(`FEHLER nur ${tafeln} Tafeln gefunden, davon ${felder} Schriftfelder`);
process.exit(fehler.length || wenig ? 1 : 0);

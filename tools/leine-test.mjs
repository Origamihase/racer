// Prüft die Leine der Passantin mit Hund (people.js leinePunkte, layout.js planWalkers): node tools/leine-test.mjs
// Michael 17.12.2026, Bild einer gehenden Passantin mit schwarzem Hund, nur „Clippingfehler“: Die rote Leine endete in
// der Mitte des Halsbands (im Hals) und hing davor unter dem Halsband durch den Rücken des Hundes. Und wer mit Hund
// stehen blieb, hielt die Leine ins Leere: Der Hund saß da, wo ihn der Plan zuerst hingestellt hatte, hinter ihr.
// Seitdem gilt:
// - in jedem Bild des Gehens, im Stand und bei der stehenden Figur mit sitzendem Hund beginnt die Leine an der Hand,
//   endet außen am Halsband (auf dem Ring, nicht darin) und kein Stück von ihr liegt in Rumpf, Kopf, Schnauze oder Ohr;
// - in jedem Ort der Karte sitzt der Hund einer stehenden Figur genau dort, wo ihre Leine endet (DOG_AT, gedreht wie
//   die Figur), auf dem Gehweg und nicht in Auslage, Stufe oder Treppe eines Hauses (Audit 10 W2).
// Gegenprobe: Die alte Leine (Ende 4 cm innen im Halsband, Mitte 8 cm unter ihm) fällt durch.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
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
const { STREET, DOG_AT } = await import('../src/world/kit/layout.js');
const P = await import('../src/world/kit/people.js');
const dataPath = process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : new URL('../src/map/data.js', import.meta.url).href;
const { PLACES } = await import(dataPath).catch((e) => {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  console.log(`Kartendaten fehlen (${dataPath}): node tools/leine-test.mjs <Pfad zu data.js>`);
  process.exit(1);
});

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
const city = createCityKit(W);
const { HUND } = P;
const R = 0.012; // Dicke der Leine (Radius)

/** Figur-Koordinaten -> Hund-Koordinaten (der Hund bei DOG_AT, sitzend um HUND.sitzDreh gedreht). */
const lokal = (p, sitzt) => {
  const a = sitzt ? HUND.sitzDreh : 0;
  const dx = p[0] - DOG_AT[0];
  const dz = p[2] - DOG_AT[2];
  return [dx * Math.cos(a) - dz * Math.sin(a), p[1], dx * Math.sin(a) + dz * Math.cos(a)];
};
/** Wie tief ein Punkt in einem Ellipsoid liegt (< 1: drin), das Ellipsoid um die Dicke der Leine vergrößert. */
const tiefe = (q, e) => Math.hypot(...[0, 1, 2].map((i) => (q[i] - e.c[i]) / (e.r[i] + R)));

/** Fehler einer Leine (Punkte in Figur-Koordinaten) oder null. */
function pruefe(pts, hand, sitzt) {
  if (!pts || pts.length < 2) return 'keine Leine';
  if (hand && Math.hypot(...pts[0].map((v, i) => v - hand[i])) > 1e-6) return 'beginnt nicht an der Hand';
  const end = lokal(pts.at(-1), sitzt);
  const hb = HUND.halsband;
  const ring = Math.hypot(end[0] - hb.c[0], end[2] - hb.c[2]);
  if (Math.abs(ring - hb.r) > 0.004 || end[1] < hb.c[1] - 0.002 || end[1] > hb.c[1] + hb.h + 0.002) {
    return `endet nicht außen am Halsband (${ring.toFixed(3)} m von seiner Mitte, Ring ${hb.r} m, Höhe ${end[1].toFixed(3)})`;
  }
  for (let i = 1; i < pts.length; i++) {
    // das letzte Stück erst ab 2 cm vor dem Halsband: dort berührt es den Ring, und der sitzt am Fell
    const bis = i === pts.length - 1 ? 1 - 0.02 / Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k])) : 1;
    for (let k = 0; k <= 40; k++) {
      const t = (k / 40) * bis;
      const q = lokal(pts[i - 1].map((v, j) => v + (pts[i][j] - v) * t), sitzt);
      for (const [name, e] of [['Rumpf', HUND.rumpf], ['Kopf', HUND.kopf], ['Schnauze', HUND.schnauze], ['Ohr', HUND.ohr]]) {
        const d = tiefe(q, e);
        if (d < 0.999) return `Stück ${i} geht durch ${name} des Hundes (Tiefe ${d.toFixed(3)} bei ${q.map((v) => v.toFixed(3)).join(', ')})`;
      }
    }
  }
  return null;
}

// --- 1. Gehen: jedes Bild und der Stand ------------------------------------------------------------------------------
let leinen = 0;
for (const kind of P.WALK_KINDS) {
  const f = P.walkFrames(kind, 0x3a3f47);
  if (!f.dog) {
    ok(f.leine.length === 0, `${kind}: Leine ohne Hund`);
    continue;
  }
  ok(f.leine.length === P.WALK_FRAMES + 1, `${kind}: ${f.leine.length} Leinen statt ${P.WALK_FRAMES + 1} (Bilder und Stand)`);
  for (const [i, pts] of f.leine.entries()) {
    leinen++;
    const e = pruefe(pts, null, false);
    ok(!e, `${kind} ${i < P.WALK_FRAMES ? 'Bild ' + i : 'Stand'}: Leine ${e}`);
  }
}
ok(leinen >= P.WALK_FRAMES + 1, `nur ${leinen} Leinen geprüft`);

// --- 2. Stehen mit sitzendem Hund ------------------------------------------------------------------------------------
const mitHund = city.people.list().filter((n) => /^gassi_/.test(n));
ok(mitHund.length > 0, 'keine Figur mit Hund in der Liste');
for (const name of mitHund) {
  const e = pruefe(P.leineVon(name), null, true);
  ok(!e, `${name}: Leine ${e}`);
}

// --- 3. Gegenprobe: die alte Leine -----------------------------------------------------------------------------------
{
  const h = P.walkFrames('gassi').leine[0][0];
  const end = [DOG_AT[0] - 0.04, 0.31, DOG_AT[2] + 0.17];
  const mid = [(h[0] + end[0]) / 2, Math.min(h[1], end[1]) - 0.08, (h[2] + end[2]) / 2];
  ok(pruefe([h, mid, end], h, false), 'Gegenprobe: die alte Leine (durch den Rücken) fällt nicht durch');
}

// --- 4. Orte: der Hund sitzt, wo die Leine endet ---------------------------------------------------------------------
// … und nicht in dem, was ein Haus vor seiner Wand hat (Audit 10 W2: in der Auslage von Kiosk und Café). Gemessen an
// den Dreiecken der Nahform des Hauses (wie vorbau-test), nicht an dem Profil, mit dem der Plan ausweicht; flacher
// Boden (roter Teppich des Kinos, höchstens 2 cm über dem Gehweg) zählt nicht.
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const vorn = new Map();
function kaesten(name) {
  if (vorn.has(name)) return vorn.get(name);
  const g = city.kitOf(name).geo(name);
  const out = [];
  for (const k of ['tint', 'fixed', 'gloss', 'water', 'light', 'roof']) {
    const geo = g && g[k];
    if (!geo) continue;
    const p = geo.attributes.position.array;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : p.length / 3;
    for (let i = 0; i < n; i += 3) {
      const v = [0, 1, 2].map((j) => (idx ? idx[i + j] : i + j) * 3);
      const z1 = Math.max(...v.map((o) => p[o + 2]));
      if (z1 <= 0.05 || Math.max(...v.map((o) => p[o + 1])) <= STREET.top + 0.02) continue;
      out.push([Math.min(...v.map((o) => p[o])), Math.max(...v.map((o) => p[o])), Math.min(...v.map((o) => p[o + 1])), z1]);
    }
  }
  vorn.set(name, out);
  return out;
}
/** Das Haus, in dessen Vorbau der Grundriss von it steckt, oder null. */
function imVorbau(it, haeuser) {
  const f = it.fp;
  const hx = f.hw * Math.abs(Math.cos(f.ang)) + f.hd * Math.abs(Math.sin(f.ang));
  const hz = f.hw * Math.abs(Math.sin(f.ang)) + f.hd * Math.abs(Math.cos(f.ang));
  for (const h of haeuser) {
    if (Math.abs(h.z - it.z) > 25) continue;
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const e = [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].map(([dx, dz]) => [(f.cx + dx - h.x) * c - (f.cz + dz - h.z) * s, (f.cx + dx - h.x) * s + (f.cz + dz - h.z) * c]);
    const a = Math.min(...e.map((q) => q[0]));
    const b = Math.max(...e.map((q) => q[0]));
    const z0 = Math.min(...e.map((q) => q[1]));
    if (Math.max(...e.map((q) => q[1])) < 0 || z0 > 6) continue;
    for (const k of kaesten(h.name)) if (k[0] < b - 0.02 && k[1] > a + 0.02 && k[2] < it.y + f.h && k[3] > z0 + 0.02) return h.name;
  }
  return null;
}
let stehend = 0;
let hundVorbau = 0;
const places = PLACES.map((r) => ({ key: r[0], name: r[1], lat: r[2], lon: r[3], cc: r[4], n: r[5], pop: r[6] }));
for (const place of places) {
  for (const size of [undefined, 'dorf', 'gross']) {
    const plan = city.planTown(place, size ? { size } : {});
    const hunde = plan.items.filter((it) => it.name === 'dog');
    const haeuser = plan.items.filter((it) => HAUS.has(city.info(it.name).kind));
    for (const it of plan.items) {
      if (!/^gassi_/.test(it.name)) continue;
      stehend++;
      const ry = it.ry ?? 0;
      const want = [it.x + DOG_AT[0] * Math.cos(ry) + DOG_AT[2] * Math.sin(ry), it.z - DOG_AT[0] * Math.sin(ry) + DOG_AT[2] * Math.cos(ry)];
      const d = hunde.find((h) => Math.hypot(h.x - want[0], h.z - want[1]) < 0.01 && Math.abs((h.ry ?? 0) - ry) < 1e-6);
      ok(d, `${place.name} (${plan.size}): ${it.name} bei u ${(-it.z).toFixed(1)} hält die Leine, aber kein Hund sitzt an ihrem Ende`);
      if (!d) continue;
      const h = imVorbau(d, haeuser);
      if (h) hundVorbau++;
      ok(!h, `${place.name} (${plan.size}): Hund von ${it.name} bei u ${(-d.z).toFixed(1)} sitzt im Vorbau von ${h}`);
      for (const x of [it.x, d.x]) {
        const side = x > (STREET.curbL + STREET.curbR) / 2 ? 1 : -1;
        const r = side > 0 ? x - STREET.curbR : STREET.curbL - x;
        ok(r > STREET.strip + 0.2 && r < STREET.pave - 0.2, `${place.name} (${plan.size}): ${it.name} oder Hund nicht auf dem Gehweg (${r.toFixed(2)} m vom Bordstein)`);
      }
    }
  }
}
ok(stehend > 0, 'keine stehende Figur mit Hund in den Orten');

console.log(`Leine: ${leinen} Bilder beim Gehen, ${mitHund.length} stehende Bausteine, ${stehend} stehende Figuren mit Hund in den Orten (${hundVorbau} Hunde im Vorbau eines Hauses)`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log('Leine: alles in Ordnung');

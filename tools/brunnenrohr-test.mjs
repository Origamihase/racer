// Rohre, Hebel, Bögen und Geländer an den Brunnen sind im Knick zu (Testfahrt in Gersfeld, 24.12.2026, der Besitzer: „Bei
// diesem Brunnen ist das Rohr kaputt.“). Ein Stab (Part.rod, ein schlanker Part.cyl) ist an beiden Enden gerade
// abgeschnitten: Stoßen zwei im Winkel aneinander, klafft außen ein Keil bis zur Mitte des Rohrs. Das war an 73 Brunnen so,
// world/kit/knie.js schließt sie. Ohne Grafik, an der Geometrie des Spiels, für den Brunnen jedes Orts:
//   1. Von außen auf jeden Knick geschaut, ist dort Material, so dick wie der Stab.
//   2. Das Rohr des Nasenbrunnens in Gersfeld läuft vom Säulenrand in einem Bogen nach unten, überall gleich dick.
//   3. Die Säule eines Trinkbrunnens steht hinter dem Becken und nicht in seinem Rand.
import * as THREE from 'three';

const ctx = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (s) => ({ width: String(s).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { passOf, kleidKey } = await import('../src/world/kit/brunnenpass.js');
const { ORTSBRUNNEN } = await import('../src/world/kit/brunnen-katalog.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};

const { Vector3 } = THREE;
const grad = (rad) => (rad * 180) / Math.PI;

// Was die Modelle setzen, im Maß des fertigen Brunnens: je Stab seine beiden Enden, dazu Kugeln, Becken und Strahlen
let gebaut;
const neu = () => (gebaut = { staebe: [], kugeln: [], becken: [], strahlen: [] });
const { rod, cyl, ball, pool, jet } = new Bau().F.constructor.prototype;
const Part = new Bau().F.constructor.prototype;
const im = (bau, p) => new Vector3(...p).applyMatrix4(bau.m);
const mass = (bau) => bau.m.getMaxScaleOnAxis();
let imStab = false;
function stab(bau, p0, p1, r0, r1) {
  const [a, b] = [im(bau, p0), im(bau, p1)];
  if (a.distanceTo(b) < 0.5 * mass(bau) * Math.max(r0, r1)) return; // eine Scheibe
  const hin = b.clone().sub(a).normalize();
  gebaut.staebe.push([{ ort: a, hin: hin.clone().negate(), r: r0 * mass(bau) }, { ort: b, hin, r: r1 * mass(bau) }]);
}
Part.rod = function (p0, p1, r, col, o = {}) {
  stab(this.bau, p0, p1, r, o.r1 ?? r);
  imStab = true;
  rod.call(this, p0, p1, r, col, o);
  imStab = false;
  return this;
};
Part.cyl = function (x, y, z, r0, r1, h, col, o) {
  if (!imStab && h > 2.5 * Math.max(r0, r1) && !(o?.a1 || o?.sx || o?.sz)) stab(this.bau, [x, y, z], [x, y + h, z], r0, r1);
  return cyl.call(this, x, y, z, r0, r1, h, col, o);
};
Part.ball = function (x, y, z, r, col, o) {
  gebaut.kugeln.push({ ort: im(this.bau, [x, y, z]), r: r * Math.min(o?.sx ?? 1, o?.sy ?? 1, o?.sz ?? 1) * mass(this.bau) });
  return ball.call(this, x, y, z, r, col, o);
};
Part.pool = function (x, y, z, r, col, o) {
  gebaut.becken.push({ ort: im(this.bau, [x, y, z]), r: r * mass(this.bau) });
  return pool.call(this, x, y, z, r, col, o);
};
Part.jet = function (p0, ...rest) {
  gebaut.strahlen.push(im(this.bau, p0));
  return jet.call(this, p0, ...rest);
};

/** Die Dreiecke eines Bausteins (kit.geo), je neun Zahlen, ohne Wasser und Licht. */
function dreiecke(g) {
  const L = ['tint', 'fixed', 'gloss', 'roof'].map((k) => g[k]?.attributes.position.array).filter(Boolean);
  const T = new Float32Array(L.reduce((n, a) => n + a.length, 0));
  L.reduce((n, a) => (T.set(a, n), n + a.length), 0);
  return T;
}
/** Die Dreiecke (ab welcher Zahl) in einem Kasten um ziel, weit in jede Richtung. */
function nahe(T, ziel, weit) {
  const mitte = ziel.toArray();
  const out = [];
  for (let i = 0; i < T.length; i += 9) {
    let da = true;
    for (let c = 0; c < 3 && da; c++) da = Math.min(T[i + c], T[i + 3 + c], T[i + 6 + c]) < mitte[c] + weit[c] && Math.max(T[i + c], T[i + 3 + c], T[i + 6 + c]) > mitte[c] - weit[c];
    if (da) out.push(i);
  }
  return out;
}
const strahl = new THREE.Ray();
const [va, vb, vc, treffer] = Array.from({ length: 4 }, () => new Vector3());
const trifft = (T, i, vornNur) => strahl.intersectTriangle(va.fromArray(T, i), vb.fromArray(T, i + 3), vc.fromArray(T, i + 6), vornNur, treffer);

/** So weit vor ziel (m) trifft der Blick aus der Richtung aus auf das erste Material (nie: −∞). */
function material(T, wo, ziel, aus, weit) {
  strahl.origin.copy(ziel).addScaledVector(aus, weit);
  strahl.direction.copy(aus).negate();
  return wo.reduce((vor, i) => (trifft(T, i, true) ? Math.max(vor, weit - treffer.distanceTo(strahl.origin)) : vor), -Infinity);
}

/** Liegt p in einem Körper? Wer senkrecht nach oben geht, verlässt dann mehr Körper, als er betritt. */
function imKoerper(T, p) {
  strahl.origin.copy(p);
  strahl.direction.set(0, 1, 0);
  return nahe(T, p, [1e-6, 99, 1e-6]).reduce((n, i) => n + (trifft(T, i, true) ? -1 : trifft(T, i, false) ? 1 : 0), 0) > 0;
}

/** Alle Knicke zwischen zwei etwa gleich dicken Stäben: { ort, knick (rad), dick: außen, im Verhältnis zum Stab }. */
function knicke(T) {
  const { staebe, kugeln } = gebaut;
  const out = [];
  const paar = (a, b, weit) => a.ort.distanceTo(b.ort) < weit * Math.max(a.r, b.r) && Math.min(a.r, b.r) > 0.75 * Math.max(a.r, b.r);
  // (geht ein Stab genau hier weiter, ist ein Ende daneben ein Ast und kein Knick)
  const weiter = new Set(staebe.flatMap((s) => s.filter((a) => staebe.some((t) => t !== s && t.some((b) => paar(a, b, 0.05))))));
  for (let i = 0; i < staebe.length; i++) for (let j = i + 1; j < staebe.length; j++) for (const a of staebe[i]) for (const b of staebe[j]) {
    if (!paar(a, b, weiter.has(a) || weiter.has(b) ? 0.05 : 0.5)) continue;
    const [duenn, r] = [Math.min(a.r, b.r), Math.max(a.r, b.r)];
    const knick = Math.PI - a.hin.angleTo(b.hin);
    if (knick < 0.1 || knick > 2.9) continue;
    const ort = a.ort.clone().lerp(b.ort, 0.5);
    if (kugeln.some((k) => k.ort.distanceTo(ort) + 1.5 * r < k.r)) continue; // steckt ganz in einer Kugel
    const aus = a.hin.clone().add(b.hin).normalize();
    const quer = a.hin.clone().sub(b.hin).normalize();
    // (eine Spur neben der Mitte: Dort liegen Naht und Pol, und ein Blick genau auf eine Kante trifft keins der Dreiecke)
    const ziel = ort.clone().addScaledVector(quer.clone().cross(aus), 0.13 * r).addScaledVector(quer, 0.07 * r);
    const wo = nahe(T, ziel, [2.6 * r, 2.6 * r, 2.6 * r]);
    const blick = (w) => material(T, wo, ziel, aus.clone().multiplyScalar(Math.cos(w)).addScaledVector(quer, Math.sin(w)), 2.5 * r);
    out.push({ ort, knick, dick: Math.min(...[-knick / 4, 0, knick / 4].map(blick)) / duenn });
  }
  return out;
}
// So dick muss ein Knick außen mindestens sein: ein vierkantiger Stab hat zwischen seinen Kanten 0,71
const VOLL = 0.6;

// Gegenprobe: zwei Stäbe im rechten Winkel, ohne und mit Knie
for (const zu of [false, true]) {
  neu();
  const b = new Bau({ zu });
  b.F.rod([0, 0, 0], [0, 1, 0], 0.1, 0x888888, { caps: true });
  b.F.rod([0, 1, 0], [1, 1, 0], 0.1, 0x888888, { caps: true });
  const [{ knick, dick }] = knicke(dreiecke(b.done({})));
  ok(Math.round(grad(knick)) === 90 && dick > VOLL === zu, `Gegenprobe ${zu ? 'mit' : 'ohne'} Knie: ein Knick von ${grad(knick).toFixed(0)}°, außen ${dick.toFixed(2)}-mal so dick wie der Stab`);
}

const kit = createCityKit(W).fountains;
let zahl = 0;
let mit = 0;
let orte = 0;
let becken = 0;
for (const p of jedesKleid(places)) {
  const pass = passOf(p);
  neu();
  const obj = kit.forPlace(pass, p.key, 0);
  const T = dreiecke(kit.geo(obj.userData.info.def ?? pass.kind));
  const wer = kleidKey(p.key, pass);
  orte++;

  // --- 1. Jeder Knick ist außen zu ---
  const L = knicke(T);
  zahl += L.length;
  if (L.length) mit++;
  const offen = L.filter((k) => k.dick < VOLL).sort((x, y) => x.dick - y.dick);
  const s = offen[0];
  ok(!s, `${wer}: ${offen.length} Knicke klaffen, der schlimmste bei ${s?.ort.toArray().map((x) => x.toFixed(2)).join(' / ')} (${grad(s?.knick).toFixed(0)}°, außen nur ${s?.dick.toFixed(2)}-mal so dick wie der Stab)`);

  // --- 2. Gersfeld: ein Rohr aus einem Stück ---
  if (p.key === 'Gersfeld') {
    // vom Wasser zurück bis zur Säule
    const rohr = [];
    let ab = gebaut.strahlen[0];
    for (let teil; (teil = gebaut.staebe.find((st) => !rohr.some((e) => st.includes(e)) && st.some((e) => e.ort.distanceTo(ab) < 0.01))); ab = rohr.at(-1).ort) {
      const [a, b] = teil;
      rohr.push(...(b.ort.distanceTo(ab) < 0.01 ? [b, a] : [a, b]));
    }
    const ecken = rohr.slice(1, -1).flatMap((e, i) => (i % 2 ? [] : [grad(Math.PI - e.hin.angleTo(rohr[i + 2].hin))]));
    ok(gebaut.strahlen.length === 1 && rohr[0]?.hin.y < -0.95 && Math.abs(rohr.at(-1).hin.y) < 0.05, 'Gersfeld: Das Rohr geht waagerecht aus der Säule, und das Wasser kommt unten heraus');
    ok(ecken.length > 3 && Math.max(...ecken) < 20, `Gersfeld: Das Rohr hat eine Ecke von ${Math.max(...ecken).toFixed(0)}°`);
    ok(rohr.every((e) => Math.abs(e.r - rohr[0]?.r) < 0.002), 'Gersfeld: Das Rohr ist überall gleich dick');
  }

  // --- 3. Trinkbrunnen: Die Krone des Beckenrands ist rundum frei ---
  if (ORTSBRUNNEN[p.key]?.bau?.typ === 'trink') {
    becken++;
    const [{ ort, r }] = gebaut.becken;
    let drin = 0;
    for (let i = 0; i < 72; i++) if (imKoerper(T, new Vector3(ort.x + Math.sin(i * 0.0873 + 0.01) * (r + 0.15), ort.y + 0.13, ort.z + Math.cos(i * 0.0873 + 0.01) * (r + 0.15)))) drin++;
    ok(!drin, `${wer}: Die Säule steht im Beckenrand (auf ${drin * 5}° seines Umfangs)`);
  }
  obj.userData.unref?.();
}
ok(zahl > 2000 && mit > 90, `Es sind genug Knicke geprüft: ${zahl} an ${mit} Brunnen`);
ok(becken === 5, `Alle fünf Trinkbrunnen mit Becken sind geprüft: ${becken}`);

console.log(`\nBrunnenrohre: ${orte} Brunnen, ${zahl} Knicke an ${mit} davon, keiner klafft: ${fails ? 'nein' : 'ja'}.`);
if (fails) {
  console.error(`${fails} von ${checks} Prüfungen fehlgeschlagen.`);
  process.exit(1);
}
console.log(`OK: ${checks} Prüfungen.`);
